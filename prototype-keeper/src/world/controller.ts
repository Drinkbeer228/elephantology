import Phaser from 'phaser';
import { SIM } from '../sim/constants';
import { buildSnapshot, createInitialState, step } from '../sim/step';
import type { PressAction, State, StepInput, Vec, WorldSnapshot } from '../sim/types';
import { WorldScene } from '../render/worldScene';
import {
  type KeeperProgress,
  loadProgress,
  recordLoopCompletion,
  saveProgress,
} from './storage';

export interface ErsWorldHandle {
  readonly state: State;
  advance: (seconds: number, moveOverride?: Vec, runOverride?: boolean) => WorldSnapshot;
  press: (action: string) => WorldSnapshot;
  snapshot: () => WorldSnapshot;
}

declare global {
  interface Window {
    __ERS_WORLD__?: ErsWorldHandle;
  }
}

function normalizeAction(raw: string): PressAction | null {
  const k = raw.trim().toLowerCase();
  switch (k) {
    case 'e':
    case 'interact':
      return 'interact';
    case 'q':
    case 'bridge':
      return 'bridge';
    case 'r':
    case 'stand':
      return 'stand';
    case 'f':
    case 'call':
      return 'call';
    case 'toggle_bar':
    case 'bar':
      return 'toggle_bar';
    case 'restart':
      return 'restart';
    default:
      return null;
  }
}

function playSoftCue(kind: 'bridge_ok' | 'bridge_bad' | 'done'): void {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;
    if (kind === 'bridge_ok') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (kind === 'bridge_bad') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.13);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.09);
      osc.frequency.setValueAtTime(783.99, now + 0.18);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.start(now);
      osc.stop(now + 0.38);
    }
    setTimeout(() => {
      void ctx.close();
    }, 450);
  } catch {
    // Без звука, если браузер ограничил автозапуск аудио
  }
}

export class WorldController {
  private state: State;
  private progress: KeeperProgress;
  private game: Phaser.Game | null = null;
  private manualMode: boolean;
  private rafId: number | null = null;
  private lastFrameMs = 0;
  private accumulator = 0;

  private keysDown = new Set<string>();
  private queuedActions: PressAction[] = [];
  private pointerTarget: Vec | null = null;
  private listeners = new Set<(state: State, progress: KeeperProgress) => void>();
  private completionRecorded = false;
  private lastEventId = 0;

  constructor() {
    const params =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    this.manualMode = params?.get('manual') === '1';
    this.progress = loadProgress();
    this.state = createInitialState(202604);
    this.state.showCalmBar = this.progress.showCalmBar;
  }

  mount(parent: HTMLElement): void {
    const scene = new WorldScene({
      getState: () => this.state,
      onPointerTarget: (pos) => {
        this.pointerTarget = pos;
      },
    });

    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent,
      width: parent.clientWidth || window.innerWidth,
      height: parent.clientHeight || window.innerHeight,
      backgroundColor: '#E8E4DA',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [scene],
    });

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);

    // Ручка для автотестов: window.__ERS_WORLD__
    const self = this;
    window.__ERS_WORLD__ = {
      get state() {
        return self.state;
      },
      advance(seconds: number, moveOverride?: Vec, runOverride?: boolean) {
        return self.advance(seconds, moveOverride, runOverride);
      },
      press(action: string) {
        return self.press(action);
      },
      snapshot() {
        return buildSnapshot(self.state);
      },
    };

    if (!this.manualMode) {
      this.lastFrameMs = performance.now();
      this.rafId = requestAnimationFrame(this.tick);
    }

    this.notify();
  }

  destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    if (this.game) {
      this.game.destroy(true);
      this.game = null;
    }
    delete window.__ERS_WORLD__;
  }

  subscribe(fn: (state: State, progress: KeeperProgress) => void): () => void {
    this.listeners.add(fn);
    fn(this.state, this.progress);
    return () => {
      this.listeners.delete(fn);
    };
  }

  getState(): State {
    return this.state;
  }

  getProgress(): KeeperProgress {
    return this.progress;
  }

  isManualMode(): boolean {
    return this.manualMode;
  }

  press(rawAction: string): WorldSnapshot {
    const act = normalizeAction(rawAction);
    if (!act) return buildSnapshot(this.state);
    this.queuedActions.push(act);
    if (this.manualMode) {
      this.stepOnce({ move: { x: 0, y: 0 }, run: false, actions: this.flushActions() });
    }
    return buildSnapshot(this.state);
  }

  advance(seconds: number, moveOverride?: Vec, runOverride?: boolean): WorldSnapshot {
    const steps = Math.max(0, Math.round(seconds / SIM.STEP_SEC));
    for (let i = 0; i < steps; i++) {
      const input: StepInput = {
        move: moveOverride ? { ...moveOverride } : this.readMoveVector(),
        run: runOverride ?? this.isShiftDown(),
        actions: i === 0 ? this.flushActions() : [],
      };
      this.stepOnce(input);
    }
    this.notify();
    return buildSnapshot(this.state);
  }

  private tick = (nowMs: number): void => {
    const dt = Math.min(0.1, (nowMs - this.lastFrameMs) / 1000);
    this.lastFrameMs = nowMs;
    this.accumulator += dt;

    let stepped = false;
    while (this.accumulator >= SIM.STEP_SEC) {
      this.accumulator -= SIM.STEP_SEC;
      const input: StepInput = {
        move: this.readMoveVector(),
        run: this.isShiftDown(),
        actions: this.flushActions(),
      };
      this.stepOnce(input);
      stepped = true;
    }

    if (stepped) {
      this.notify();
    }
    this.rafId = requestAnimationFrame(this.tick);
  };

  private stepOnce(input: StepInput): void {
    const prevPhase = this.state.lead.phase;
    const prevBar = this.state.showCalmBar;
    const prevCleaned = this.state.cleanedDung;

    this.state = step(this.state, input);

    if (input.actions.includes('restart')) {
      this.state.showCalmBar = this.progress.showCalmBar;
      this.completionRecorded = false;
      this.pointerTarget = null;
    }

    if (this.state.showCalmBar !== prevBar) {
      this.progress = { ...this.progress, showCalmBar: this.state.showCalmBar };
      saveProgress(this.progress);
    }

    if (this.state.cleanedDung > prevCleaned) {
      this.progress = {
        ...this.progress,
        totalCleanedDung: this.progress.totalCleanedDung + (this.state.cleanedDung - prevCleaned),
      };
      saveProgress(this.progress);
    }

    if (prevPhase !== 'done' && this.state.lead.phase === 'done' && !this.completionRecorded) {
      this.completionRecorded = true;
      this.progress = recordLoopCompletion(this.state, this.progress);
      if (!this.manualMode) playSoftCue('done');
    }

    // Мягкие звуковые сигналы моста вне ручного тестового режима
    if (!this.manualMode && this.state.events.length > 0) {
      const last = this.state.events[this.state.events.length - 1];
      if (last.id !== this.lastEventId) {
        this.lastEventId = last.id;
        if (last.kind === 'bridge_ok' || last.kind === 'red_reset') {
          playSoftCue('bridge_ok');
        } else if (last.kind === 'bridge_bad') {
          playSoftCue('bridge_bad');
        }
      }
    }
  }

  private flushActions(): PressAction[] {
    if (this.queuedActions.length === 0) return [];
    const copy = this.queuedActions.slice();
    this.queuedActions.length = 0;
    return copy;
  }

  private isShiftDown(): boolean {
    return this.keysDown.has('ShiftLeft') || this.keysDown.has('ShiftRight');
  }

  private readMoveVector(): Vec {
    let mx = 0;
    let my = 0;
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) my -= 1;
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) my += 1;
    if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) mx -= 1;
    if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) mx += 1;

    if (mx !== 0 || my !== 0) {
      this.pointerTarget = null;
      return { x: mx, y: my };
    }

    if (this.pointerTarget) {
      const dx = this.pointerTarget.x - this.state.player.x;
      const dy = this.pointerTarget.y - this.state.player.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.35) {
        this.pointerTarget = null;
        return { x: 0, y: 0 };
      }
      return { x: dx / d, y: dy / d };
    }

    return { x: 0, y: 0 };
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    this.keysDown.add(e.code);

    if (e.code === 'KeyE') {
      this.queuedActions.push('interact');
    } else if (e.code === 'KeyQ') {
      this.queuedActions.push('bridge');
    } else if (e.code === 'KeyR') {
      this.queuedActions.push('stand');
    } else if (e.code === 'KeyF') {
      this.queuedActions.push('call');
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysDown.delete(e.code);
  };

  private onBlur = (): void => {
    this.keysDown.clear();
    this.pointerTarget = null;
  };

  private notify(): void {
    for (const fn of this.listeners) {
      fn(this.state, this.progress);
    }
  }
}
