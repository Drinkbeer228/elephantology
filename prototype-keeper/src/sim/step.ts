import { CALM_ZONES, ELEPHANT_PHYS, LEAD, PLAYER, ROUTINE, SIM } from './constants';
import { calmZone, poseForCalm } from './calm';
import { LOOP_WAYPOINTS, STALLS, VERA_HOME } from './facility';
import { dist, isPointInCorridor, resolveWorldCollisions } from './geometry';
import {
  handleBridgeCommand,
  handleStandCommand,
  pushEvent,
  setHint,
  triggerBlindSpotCheck,
  updateLead,
} from './lead';
import { clamp, moveTowardAngle } from './rng';
import { temperOf } from './temper';
import {
  handleInteractAction,
  startLeadIfReady,
  updateDungSpawning,
  updateElephantAutonomy,
  updateNpcs,
} from './worldLogic';
import type { State, StepInput, TemperId, WorldSnapshot } from './types';

export interface CreateStateOptions {
  temperId?: TemperId;
  startLeading?: boolean;
  openOuterGate?: boolean;
}

export function createInitialState(seed = 202604, opts: CreateStateOptions = {}): State {
  const temperId = opts.temperId ?? 'audrey';
  const temper = temperOf(temperId);
  const startLeading = opts.startLeading ?? false;

  const state: State = {
    version: 1,
    seed,
    rng: seed | 0,
    t: 0,
    nextId: 1,
    showCalmBar: false,
    player: {
      x: 18.6,
      y: 27.6,
      facing: -Math.PI / 2,
      running: false,
      moving: false,
      held: startLeading ? 'targetStick' : null,
      forkLoad: 0,
      barrowId: null,
      pouch: PLAYER.POUCH_START,
      standLockUntil: 0,
      onCorridor: true,
      lastCallAt: -10,
    },
    elephant: {
      id: 'audrey',
      name: temper.name,
      x: STALLS[0].center.x,
      y: 23.2,
      heading: Math.PI / 2,
      headYaw: 0,
      speed: 0,
      walkPhase: 0,
      reachPoint: null,
      awareUntil: 4.0,
      blindCooldownUntil: 0,
      lungeTimer: 0,
      stepBackTimer: 0,
      autoAct: 'idle',
      autoTarget: null,
      autoUntil: 2.5,
      dustCoat: 0.12,
      lastTreatAt: -10,
    },
    lead: {
      phase: startLeading ? 'leading' : 'idle',
      temperId,
      attention: LEAD.ATTN_START,
      calm: LEAD.CALM_START,
      trust: LEAD.TRUST_START,
      spoiled: 0,
      waypointIndex: 0,
      distSinceBridge: 0,
      goodWindowUntil: 0,
      goodWindowKind: null,
      lastPassedDistractionId: null,
      distractionReachUntil: 0,
      distractionCooldownUntil: 0,
      distractionTargetId: null,
      resetStage: 'none',
      resetPauseElapsed: 0,
      resetStepBlockedAt: -10,
      resetStepOrigin: null,
      prevCalmZone: 'green',
      mugging: {
        active: false,
        crowdTimer: 0,
        waitTimer: 0,
        returnedToTarget: false,
        recentFeedTimes: [],
      },
      monolith: {
        active: false,
        until: 0,
        triggerLabel: '',
      },
      startedAt: 0,
      finishedAt: null,
      timelyBridges: 0,
      mistimedBridges: 0,
      redZoneCount: 0,
      redRecoveries: 0,
      muggingCount: 0,
      muggingHandled: 0,
      muggingMistimed: 0,
      extraTreats: 0,
      blindSpotWarnings: 0,
      offCorridorCount: 0,
      wasOffCorridor: false,
      emptyPouchStops: 0,
    },
    taranin: {
      id: 'taranin',
      name: 'Дмитрий Викторович Таранин',
      role: 'Наставник',
      x: 16.0,
      y: 28.8,
      facing: 0,
      walkPhase: 0,
      moving: false,
      taskLabel: 'Наблюдает у прохода',
      waypointIdx: 0,
      waitUntil: 0,
      examDoneToday: false,
      examStartedAt: null,
    },
    keeper: {
      id: 'keeper',
      name: 'Дежурный кипер',
      role: 'Уход и кормление',
      x: 38.2,
      y: 34.8,
      facing: Math.PI,
      walkPhase: 0,
      moving: false,
      taskLabel: 'Берёт охапку сена',
      waypointIdx: 0,
      waitUntil: 1.5,
      examDoneToday: false,
      examStartedAt: null,
    },
    vera: {
      id: 'vera',
      name: 'Вера Павловна',
      role: 'Ветеринарный врач',
      x: VERA_HOME.x,
      y: VERA_HOME.y,
      facing: -Math.PI / 2,
      walkPhase: 0,
      moving: false,
      taskLabel: 'Готовит журнал осмотра',
      waypointIdx: 0,
      waitUntil: 0,
      examDoneToday: false,
      examStartedAt: null,
    },
    cat: {
      x: 19.5,
      y: 8.0,
      facing: 0,
      walkPhase: 0,
      target: { x: 24.0, y: 7.4 },
      waitUntil: 2.0,
    },
    gates: {
      outer: opts.openOuterGate ?? false,
      stall1: true,
      stall2: false,
      stall3: true,
    },
    items: [
      ...(startLeading
        ? []
        : [{ id: 'target_main', kind: 'targetStick' as const, x: 17.6, y: 27.1, load: 0 }]),
      { id: 'fork_main', kind: 'pitchfork', x: 25.4, y: 31.2, load: 0 },
      { id: 'barrow_main', kind: 'wheelbarrow', x: 27.6, y: 31.2, load: 0 },
    ],
    dung: [
      { id: 9001, x: 22.8, y: 26.2 },
      { id: 9002, x: 13.8, y: 15.2 },
    ],
    nextDungAt: ROUTINE.DUNG_SPAWN_SEC,
    cleanedDung: 0,
    distractions: [
      { id: 'bucket', kind: 'bucket', label: 'Ведро с водой', x: 12.6, y: 24.4, strength: 0.7 },
      { id: 'hay', kind: 'hay', label: 'Охапка свежего сена', x: 11.4, y: 15.4, strength: 0.85 },
      { id: 'apples', kind: 'apples', label: 'Упавшие яблоки', x: 22.8, y: 5.5, strength: 1.05 },
      { id: 'log', kind: 'log', label: 'Свежее бревно', x: 21.4, y: 11.2, strength: 0.75 },
      { id: 'cat', kind: 'cat', label: 'Станционный кот', x: 19.5, y: 8.0, strength: 0.9 },
    ],
    hintText: startLeading
      ? 'Таранин: «Таргет у левого плеча. Шаг ровный, мост [Q] каждые несколько метров».'
      : 'Таранин: «Взять таргет [E] у прохода — и пойдём с Одри на малый круг».',
    hintUntil: 12,
    lastHintAt: -10,
    events: [],
  };

  return state;
}

export function cloneState(s: State): State {
  return JSON.parse(JSON.stringify(s)) as State;
}

/**
 * Чистый детерминированный шаг симуляции на фиксированные 1/20 секунды.
 * Не мутирует переданный объект state.
 */
export function step(prevState: State, input: StepInput): State {
  const s = cloneState(prevState);
  const dt = SIM.STEP_SEC;
  s.t = Number((s.t + dt).toFixed(4));

  // 1) Обработка дискретных нажатий (actions)
  for (const act of input.actions) {
    if (act === 'restart') {
      return createInitialState(s.seed + 1, { temperId: s.lead.temperId });
    }
    if (act === 'toggle_bar') {
      s.showCalmBar = !s.showCalmBar;
    } else if (act === 'interact') {
      handleInteractAction(s);
    } else if (act === 'bridge') {
      handleBridgeCommand(s);
    } else if (act === 'stand') {
      handleStandCommand(s);
    } else if (act === 'call') {
      s.player.lastCallAt = s.t;
      s.elephant.awareUntil = Math.max(s.elephant.awareUntil, s.t + PLAYER.CALL_AWARE_SEC);
      pushEvent(s, 'hint', 'Спокойный оклик по имени — Одри знает, где стажёр');
    }
  }

  // 2) Перемещение стажёра
  updatePlayerMove(s, input, dt);

  // 3) Синхронизация тачки, если стажёр её везёт
  if (s.player.held === 'wheelbarrow' && s.player.barrowId) {
    const barrow = s.items.find((it) => it.id === s.player.barrowId);
    if (barrow) {
      barrow.x = s.player.x + Math.cos(s.player.facing) * 0.85;
      barrow.y = s.player.y + Math.sin(s.player.facing) * 0.85;
    }
  }

  // 4) Автостарт проводки, если стажёр держит таргет и подошёл к Одри
  if (
    s.lead.phase === 'idle' &&
    s.player.held === 'targetStick' &&
    dist(s.player, s.elephant) <= PLAYER.REACH_ELEPHANT
  ) {
    startLeadIfReady(s);
  }

  // 5) Таймеры выпада / шага назад (слепая зона)
  if (s.elephant.lungeTimer > 0) {
    s.elephant.lungeTimer = Math.max(0, s.elephant.lungeTimer - dt);
  }
  if (s.elephant.stepBackTimer > 0) {
    s.elephant.stepBackTimer = Math.max(0, s.elephant.stepBackTimer - dt);
    const backAng = s.elephant.heading + Math.PI;
    const next = resolveWorldCollisions(
      {
        x: s.elephant.x + Math.cos(backAng) * ELEPHANT_PHYS.SPEED_BACK * dt,
        y: s.elephant.y + Math.sin(backAng) * ELEPHANT_PHYS.SPEED_BACK * dt,
      },
      ELEPHANT_PHYS.RADIUS,
      s.gates,
      { blockPool: true },
    );
    s.elephant.x = next.x;
    s.elephant.y = next.y;
  }

  // 6) Проверка слепой зоны 40° сзади
  triggerBlindSpotCheck(s);

  // 7) Поведение Одри: учебная проводка или автономная жизнь
  if (s.lead.phase === 'leading') {
    updateLead(s, input, dt);
  } else {
    s.player.onCorridor = isPointInCorridor(s.player);
    // Мягкое восстановление спокойствия вне проводки
    s.lead.calm = clamp(s.lead.calm + 1.5 * dt, CALM_ZONES.MIN, CALM_ZONES.MAX);
    updateElephantAutonomy(s, dt);
  }

  // 8) Люди, кот, навоз
  updateNpcs(s, dt);
  updateDungSpawning(s);

  return s;
}

function updatePlayerMove(s: State, input: StepInput, dt: number): void {
  const p = s.player;
  let mx = input.move.x;
  let my = input.move.y;
  const len = Math.hypot(mx, my);

  if (len < 0.05 || s.t < p.standLockUntil) {
    p.moving = false;
    p.running = false;
    return;
  }

  if (len > 1) {
    mx /= len;
    my /= len;
  }

  p.moving = true;
  p.running = input.run && p.held !== 'wheelbarrow';
  let speed = PLAYER.SPEED;
  if (p.running) speed *= PLAYER.RUN_MULT;
  if (p.held === 'wheelbarrow') speed *= PLAYER.BARROW_MULT;

  const targetFacing = Math.atan2(my, mx);
  p.facing = moveTowardAngle(p.facing, targetFacing, 12.0 * dt);

  let next = resolveWorldCollisions(
    { x: p.x + mx * speed * dt, y: p.y + my * speed * dt },
    PLAYER.RADIUS,
    s.gates,
    { blockPool: true },
  );

  // Мягкое отталкивание от корпуса слонихи (чтобы стажёр не проходил сквозь неё)
  const dx = next.x - s.elephant.x;
  const dy = next.y - s.elephant.y;
  const minD = PLAYER.RADIUS + ELEPHANT_PHYS.RADIUS;
  const d = Math.hypot(dx, dy);
  if (d < minD && d > 1e-6) {
    next = resolveWorldCollisions(
      {
        x: s.elephant.x + (dx / d) * minD,
        y: s.elephant.y + (dy / d) * minD,
      },
      PLAYER.RADIUS,
      s.gates,
      { blockPool: true },
    );
  }

  p.x = next.x;
  p.y = next.y;
}

export function buildSnapshot(s: State): WorldSnapshot {
  const pose = poseForCalm(s.lead.calm, { reaching: s.elephant.reachPoint !== null });
  return {
    t: Number(s.t.toFixed(2)),
    phase: s.lead.phase,
    player: {
      x: Number(s.player.x.toFixed(2)),
      y: Number(s.player.y.toFixed(2)),
      facing: Number(s.player.facing.toFixed(2)),
      held: s.player.held,
      pouch: s.player.pouch,
      running: s.player.running,
      onCorridor: s.player.onCorridor,
    },
    elephant: {
      id: s.elephant.id,
      x: Number(s.elephant.x.toFixed(2)),
      y: Number(s.elephant.y.toFixed(2)),
      heading: Number(s.elephant.heading.toFixed(2)),
      headYaw: Number(s.elephant.headYaw.toFixed(2)),
      calm: Math.round(s.lead.calm),
      calmZone: calmZone(s.lead.calm),
      attention: Math.round(s.lead.attention),
      trust: Number(s.lead.trust.toFixed(2)),
      spoiled: Number(s.lead.spoiled.toFixed(2)),
      pose,
      autoAct: s.elephant.autoAct,
      mugging: s.lead.mugging.active,
      redResetStage: s.lead.resetStage,
      monolith: s.lead.monolith.active,
    },
    lead: {
      waypointIndex: s.lead.waypointIndex,
      totalWaypoints: LOOP_WAYPOINTS.length,
      timelyBridges: s.lead.timelyBridges,
      mistimedBridges: s.lead.mistimedBridges,
      redZoneCount: s.lead.redZoneCount,
      redRecoveries: s.lead.redRecoveries,
      muggingCount: s.lead.muggingCount,
      muggingHandled: s.lead.muggingHandled,
      muggingMistimed: s.lead.muggingMistimed,
      extraTreats: s.lead.extraTreats,
      blindSpotWarnings: s.lead.blindSpotWarnings,
      offCorridorCount: s.lead.offCorridorCount,
    },
    gates: { ...s.gates },
    events: s.events.slice(-8),
  };
}
