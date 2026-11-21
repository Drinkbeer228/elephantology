export interface Vec {
  x: number;
  y: number;
}

export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface Circle {
  x: number;
  y: number;
  r: number;
}

export interface Ellipse {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export type CalmZone = 'green' | 'yellow' | 'red';
export type EarPose = 'flap' | 'stiff90' | 'tense';
export type TrunkPoseKind = 'free' | 'periscope' | 'curl' | 'reach';
export type TailPose = 'sway' | 'still' | 'raised';

export interface ElephantPose {
  zone: CalmZone;
  ears: EarPose;
  trunk: TrunkPoseKind;
  tail: TailPose;
  headLift: number; // 0..1
  backArch: number; // 0..1
  label: string;
}

export type GateId = 'outer' | 'stall1' | 'stall2' | 'stall3';

export type ItemKind = 'targetStick' | 'pitchfork' | 'wheelbarrow';

export interface WorldItem {
  id: string;
  kind: ItemKind;
  x: number;
  y: number;
  load: number; // вилы: 0/1; тачка: количество куч навоза
}

export interface DungPile {
  id: number;
  x: number;
  y: number;
}

export interface Distraction {
  id: string;
  kind: 'bucket' | 'hay' | 'cat' | 'apples' | 'log';
  label: string;
  x: number;
  y: number;
  strength: number;
}

export type TemperId = 'audrey' | 'margo';

export interface TemperProfile {
  id: TemperId;
  name: string;
  bridgeIntervalM: number;
  distractionSensitivity: number;
  calmVolatility: number;
  muggingProne: number;
  monolithOnMajor: boolean;
  monolithDurationSec: number;
}

export type LeadPhase = 'idle' | 'leading' | 'done';

export type RedResetStage =
  | 'none'
  | 'need_stand'
  | 'need_diagonal_step'
  | 'sensory_pause'
  | 'need_target_touch';

export type GoodBehaviorKind =
  | 'caught_up'
  | 'stopped_on_cue'
  | 'passed_distraction'
  | 'calm_settled'
  | 'steady_step'
  | 'target_touch'
  | 'mugging_return';

export interface LeadState {
  phase: LeadPhase;
  temperId: TemperId;
  attention: number; // 0..100
  calm: number; // 0..100
  trust: number; // 0..1
  spoiled: number; // 0..1
  waypointIndex: number;
  distSinceBridge: number;
  goodWindowUntil: number;
  goodWindowKind: GoodBehaviorKind | null;
  lastPassedDistractionId: string | null;
  distractionReachUntil: number;
  distractionCooldownUntil: number;
  distractionTargetId: string | null;
  resetStage: RedResetStage;
  resetPauseElapsed: number;
  resetStepBlockedAt: number;
  resetStepOrigin: Vec | null;
  prevCalmZone: CalmZone;
  mugging: {
    active: boolean;
    crowdTimer: number;
    waitTimer: number;
    returnedToTarget: boolean;
    recentFeedTimes: number[];
  };
  monolith: {
    active: boolean;
    until: number;
    triggerLabel: string;
  };
  startedAt: number;
  finishedAt: number | null;
  timelyBridges: number;
  mistimedBridges: number;
  redZoneCount: number;
  redRecoveries: number;
  muggingCount: number;
  muggingHandled: number;
  muggingMistimed: number;
  extraTreats: number;
  blindSpotWarnings: number;
  offCorridorCount: number;
  wasOffCorridor: boolean;
  emptyPouchStops: number;
}

export type ElephantAutoAct =
  | 'idle'
  | 'wander'
  | 'explore'
  | 'dust'
  | 'eat'
  | 'drink'
  | 'nap'
  | 'exam';

export interface ElephantState {
  id: 'audrey';
  name: string;
  x: number;
  y: number;
  heading: number;
  headYaw: number; // ±50° относительно корпуса
  speed: number;
  walkPhase: number;
  reachPoint: Vec | null;
  awareUntil: number;
  blindCooldownUntil: number;
  lungeTimer: number;
  stepBackTimer: number;
  autoAct: ElephantAutoAct;
  autoTarget: Vec | null;
  autoUntil: number;
  dustCoat: number; // 0..1 пыль на коже
  lastTreatAt: number; // для визуальной вспышки моста/лакомства
}

export interface PlayerState {
  x: number;
  y: number;
  facing: number;
  running: boolean;
  moving: boolean;
  held: ItemKind | null;
  forkLoad: number;
  barrowId: string | null;
  pouch: number;
  standLockUntil: number;
  onCorridor: boolean;
  lastCallAt: number;
}

export interface NpcPerson {
  id: 'taranin' | 'keeper' | 'vera';
  name: string;
  role: string;
  x: number;
  y: number;
  facing: number;
  walkPhase: number;
  moving: boolean;
  taskLabel: string;
  waypointIdx: number;
  waitUntil: number;
  examDoneToday: boolean;
  examStartedAt: number | null;
}

export interface CatState {
  x: number;
  y: number;
  facing: number;
  walkPhase: number;
  target: Vec;
  waitUntil: number;
}

export interface SimEvent {
  id: number;
  t: number;
  kind:
    | 'bridge_ok'
    | 'bridge_bad'
    | 'stand'
    | 'red_enter'
    | 'red_reset'
    | 'mugging'
    | 'blind_spot'
    | 'off_corridor'
    | 'pouch_empty'
    | 'hint'
    | 'clean'
    | 'gate'
    | 'exam'
    | 'monolith'
    | 'done';
  text: string;
}

export interface State {
  version: number;
  seed: number;
  rng: number;
  t: number;
  nextId: number;
  showCalmBar: boolean;
  player: PlayerState;
  elephant: ElephantState;
  lead: LeadState;
  taranin: NpcPerson;
  keeper: NpcPerson;
  vera: NpcPerson;
  cat: CatState;
  gates: Record<GateId, boolean>;
  items: WorldItem[];
  dung: DungPile[];
  nextDungAt: number;
  cleanedDung: number;
  distractions: Distraction[];
  hintText: string;
  hintUntil: number;
  lastHintAt: number;
  events: SimEvent[];
}

export type PressAction =
  | 'interact'
  | 'bridge'
  | 'stand'
  | 'call'
  | 'toggle_bar'
  | 'restart';

export interface StepInput {
  move: Vec;
  run: boolean;
  actions: PressAction[];
}

export interface WorldSnapshot {
  t: number;
  phase: LeadPhase;
  player: {
    x: number;
    y: number;
    facing: number;
    held: ItemKind | null;
    pouch: number;
    running: boolean;
    onCorridor: boolean;
  };
  elephant: {
    id: string;
    x: number;
    y: number;
    heading: number;
    headYaw: number;
    calm: number;
    calmZone: CalmZone;
    attention: number;
    trust: number;
    spoiled: number;
    pose: ElephantPose;
    autoAct: ElephantAutoAct;
    mugging: boolean;
    redResetStage: RedResetStage;
    monolith: boolean;
  };
  lead: {
    waypointIndex: number;
    totalWaypoints: number;
    timelyBridges: number;
    mistimedBridges: number;
    redZoneCount: number;
    redRecoveries: number;
    muggingCount: number;
    muggingHandled: number;
    muggingMistimed: number;
    extraTreats: number;
    blindSpotWarnings: number;
    offCorridorCount: number;
  };
  gates: Record<GateId, boolean>;
  events: SimEvent[];
}
