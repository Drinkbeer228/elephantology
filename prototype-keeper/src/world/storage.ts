import { ROUTINE } from '../sim/constants';
import type { State } from '../sim/types';

export interface KeeperProgress {
  version: 1;
  completedLoops: number;
  bestTimelyBridges: number;
  totalCleanedDung: number;
  showCalmBar: boolean;
  lastSummary: {
    timelyBridges: number;
    mistimedBridges: number;
    redZoneCount: number;
    redRecoveries: number;
    muggingCount: number;
    muggingHandled: number;
    durationSec: number;
  } | null;
}

const DEFAULT_PROGRESS: KeeperProgress = {
  version: 1,
  completedLoops: 0,
  bestTimelyBridges: 0,
  totalCleanedDung: 0,
  showCalmBar: false,
  lastSummary: null,
};

/**
 * Хранение прогресса строго под одним ключом localStorage: ers_progress_v1:keeper.
 */
export function loadProgress(): KeeperProgress {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_PROGRESS };
    }
    const raw = window.localStorage.getItem(ROUTINE.STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<KeeperProgress>;
    return {
      version: 1,
      completedLoops: typeof parsed.completedLoops === 'number' ? parsed.completedLoops : 0,
      bestTimelyBridges:
        typeof parsed.bestTimelyBridges === 'number' ? parsed.bestTimelyBridges : 0,
      totalCleanedDung: typeof parsed.totalCleanedDung === 'number' ? parsed.totalCleanedDung : 0,
      showCalmBar: Boolean(parsed.showCalmBar),
      lastSummary: parsed.lastSummary ?? null,
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: KeeperProgress): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(ROUTINE.STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Тихо игнорируем переполнение или запрет storage в песочнице
  }
}

export function recordLoopCompletion(state: State, current: KeeperProgress): KeeperProgress {
  const durationSec = Math.max(
    1,
    Math.round((state.lead.finishedAt ?? state.t) - state.lead.startedAt),
  );
  const next: KeeperProgress = {
    version: 1,
    completedLoops: current.completedLoops + 1,
    bestTimelyBridges: Math.max(current.bestTimelyBridges, state.lead.timelyBridges),
    totalCleanedDung: Math.max(current.totalCleanedDung, state.cleanedDung),
    showCalmBar: state.showCalmBar,
    lastSummary: {
      timelyBridges: state.lead.timelyBridges,
      mistimedBridges: state.lead.mistimedBridges,
      redZoneCount: state.lead.redZoneCount,
      redRecoveries: state.lead.redRecoveries,
      muggingCount: state.lead.muggingCount,
      muggingHandled: state.lead.muggingHandled,
      durationSec,
    },
  };
  saveProgress(next);
  return next;
}
