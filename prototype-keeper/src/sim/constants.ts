/**
 * Единый файл настраиваемых констант симуляции (тайминги, скорости, пороги, палитра).
 * Все временные значения — в секундах игрового времени (1 шаг = STEP_SEC = 1/20 с),
 * расстояния — в метрах (1 м = 32 px на экране).
 */

export const SIM = {
  STEP_SEC: 1 / 20, // фиксированный шаг симуляции: 0,05 с
  WORLD_W: 48,
  WORLD_H: 42,
  PPM: 32,
  START_CLOCK_MIN: 8 * 60, // смена начинается в 08:00
} as const;

export const PALETTE = {
  SAND: '#E8E4DA',
  CREAM: '#F4F1EA',
  INK: '#2C302E',
  SAGE: '#2E5A44',
  TERRACOTTA: '#C86D51',
  OCHRE: '#A96B3B',
} as const;

export const CALM_ZONES = {
  GREEN_MIN: 60, // >= 60 — зелёная зона
  YELLOW_MIN: 30, // 30..59 — жёлтая (насторожена), < 30 — красная (стресс)
  MAX: 100,
  MIN: 0,
} as const;

export const PLAYER = {
  RADIUS: 0.32,
  SPEED: 3.2, // м/с обычный шаг
  RUN_MULT: 1.5, // бег (Shift)
  BARROW_MULT: 0.82,
  REACH_GATE: 2.2,
  REACH_ITEM: 1.9,
  REACH_DUNG: 1.8,
  REACH_CONTAINER: 2.5,
  REACH_ELEPHANT: 4.8,
  POUCH_START: 12, // кусков моркови и веток ивы в поясной сумке
  TARANIN_SHARE: 6, // сколько кусков Таранин отсыпает из ведра, когда сумка пуста
  STAND_PAUSE_SEC: 1.1, // длительность спокойной остановки по R
  CALL_AWARE_SEC: 9.0, // сколько секунд после оклика [F] слониха помнит положение стажёра
} as const;

export const ELEPHANT_PHYS = {
  RADIUS: 0.9, // радиус тела (слониха ~1,8 м в ширину)
  BODY_LEN_M: 2.4, // условная длина корпуса для расчёта 1,5 корпуса (~3,5 м)
  SPEED_AMBLE: 0.95, // м/с в свободной жизни
  SPEED_LEAD: 1.55, // м/с следование за таргетом
  SPEED_HURRY: 2.05, // м/с при догоне или выпаде
  SPEED_BACK: 0.65, // м/с отступление
  TURN_RAD_SEC: 2.2, // поворот корпуса, рад/с
  HEAD_MAX_YAW: (50 * Math.PI) / 180, // ±50° поворот головы от корпуса
  TRUNK_SEGMENTS: 7, // сегментов хобота (6–8 по ТЗ)
  TRUNK_MAX_SEG_ANGLE: 0.42, // ограничение угла на каждом суставе хобота
} as const;

export const LEAD = {
  TARGET_DIST_M: 3.5, // ~1,5 корпуса позади-слева от плеча стажёра
  TARGET_SIDE_M: 1.05, // смещение к левому плечу
  STOP_DEADZONE_M: 0.52, // допуск остановки у точки таргета
  CORRIDOR_HALF_W: 2.9, // полуширина коридора малого круга, м
  BRIDGE_WINDOW_SEC: 1.5, // окно своевременного моста Q, с
  BRIDGE_ATTN_GAIN: 24,
  BRIDGE_CALM_GAIN: 9,
  BRIDGE_TRUST_GAIN: 0.04,
  MISTIMED_SPOIL_GAIN: 0.08,
  MONOLITH_BRIBE_TRUST_LOSS: 0.08,
  ATTN_START: 78,
  CALM_START: 76,
  TRUST_START: 0.48,
  ATTN_DECAY_BASE: 1.35, // в секунду
  ATTN_STEP_NEED_BRIDGE_M: 4.5, // Одри ждёт поощрение каждые ~4,5 м ровного шага
  DISTRACTION_RANGE_M: 4.6, // радиус реакции на отвлечение
  DISTRACTION_PULL: 6.5, // падение внимания в секунду около отвлечения
  DISTRACTION_RECOVER_SEC: 1.5, // пауза перед возвратом взгляда на таргет при внимании = 0
  BLIND_CONE_DEG: 40, // 40° сзади (±20° от оси хвоста)
  BLIND_DIST_M: 4.3,
  BLIND_CALM_LOSS: 24,
  BLIND_COOLDOWN_SEC: 6.5,
  RUN_SCARE_DIST_M: 7.5,
  RUN_CALM_LOSS: 10.0, // в секунду, когда стажёр бежит рядом
  YELLOW_CROWD_LOSS: 4.2, // давление слишком близко в жёлтой зоне
  CALM_RECOVER_STILL: 3.6, // в секунду, когда стажёр спокоен и не давит
  CALM_RECOVER_WALK: 1.5, // в секунду при ровном шаге в комфорте
  // Сброс через базу (красная зона < 30)
  RED_DIAG_LATERAL_M: 1.0, // отход по диагонали в сторону от плеча
  RED_DIAG_MIN_DIST_M: 2.0,
  RED_DIAG_MAX_DIST_M: 6.2,
  RED_PAUSE_SEC: 2.5, // сенсорная пауза: уши и дыхание успокаиваются
  RED_RECOVER_CALM_RATE: 8.0, // скорость подъёма спокойствия на паузе
  RED_TARGET_REACH_M: 3.8, // дистанция для базового касания шара таргета
  RED_POST_CALM: 65,
  RED_POST_ATTN: 72,
  // Попрошайничество у сумки (mugging)
  MUG_PROXIMITY_GAP_M: 1.05, // слишком близко к корпусу Одри (зазор между радиусами)
  MUG_CROWD_SEC: 0.85, // сколько секунд тесноты до начала попрошайничества
  MUG_OVERFEED_COUNT: 3, // частых выдач за короткое время
  MUG_OVERFEED_WINDOW_SEC: 12.0,
  MUG_ATTN_LOSS: 6.0, // в секунду, пока тянется к сумке
  MUG_WAIT_SEC: 2.0, // выдержка неподвижно до возврата хобота на шар таргета
  MUG_SPOIL_GAIN: 0.12,
  // Контрольные точки маршрута
  WAYPOINT_REACH_M: 3.1,
} as const;

export const ROUTINE = {
  DUNG_SPAWN_SEC: 42, // каждые N секунд появляется куча навоза
  DUNG_MAX: 6,
  VERA_VISIT_AT_SEC: 28, // во сколько секунд смены Вера Павловна выходит к стенке осмотра
  VERA_EXAM_DUR_SEC: 14,
  TARANIN_FOLLOW_DIST_M: 4.2,
  TARANIN_HINT_COOLDOWN_SEC: 4.5,
  STORAGE_KEY: 'ers_progress_v1:keeper',
} as const;
