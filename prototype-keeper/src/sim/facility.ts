import type { Circle, Ellipse, GateId, Rect, Vec } from './types';
import { SIM } from './constants';

export const W = SIM.WORLD_W;
export const H = SIM.WORLD_H;

const WALL = 0.4;
const FENCE = 0.3;

function hline(
  x0: number,
  x1: number,
  y: number,
  th: number,
  gaps: [number, number][] = [],
): Rect[] {
  const out: Rect[] = [];
  let x = x0;
  for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0])) {
    if (a > x) out.push({ x0: x, y0: y - th / 2, x1: a, y1: y + th / 2 });
    x = Math.max(x, b);
  }
  if (x < x1) out.push({ x0: x, y0: y - th / 2, x1, y1: y + th / 2 });
  return out;
}

function vline(
  x: number,
  y0: number,
  y1: number,
  th: number,
  gaps: [number, number][] = [],
): Rect[] {
  const out: Rect[] = [];
  let y = y0;
  for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0])) {
    if (a > y) out.push({ x0: x - th / 2, y0: y, x1: x + th / 2, y1: a });
    y = Math.max(y, b);
  }
  if (y < y1) out.push({ x0: x - th / 2, y0: y, x1: x + th / 2, y1 });
  return out;
}

// Основные зоны комплекса (1 единица = 1 метр, ось Y вниз)
export const PADDOCK: Rect = { x0: 2, y0: 2, x1: 46, y1: 20 };
export const BARN: Rect = { x0: 10, y0: 20, x1: 30, y1: 33 };
export const BEDDING: Rect = { x0: 10, y0: 20, x1: 30, y1: 26.8 };

export interface RoomDef {
  id: string;
  label: string;
  rect: Rect;
  floor: 'tile' | 'concrete' | 'gravel' | 'screed';
}

export const ROOMS: RoomDef[] = [
  { id: 'duty', label: 'Дежурка', rect: { x0: 2, y0: 33, x1: 12, y1: 40 }, floor: 'screed' },
  { id: 'kitchen', label: 'Кормокухня', rect: { x0: 12, y0: 33, x1: 24, y1: 40 }, floor: 'tile' },
  { id: 'equipment', label: 'Инвентарная', rect: { x0: 24, y0: 33, x1: 35, y1: 40 }, floor: 'concrete' },
  { id: 'store', label: 'Сенник', rect: { x0: 35, y0: 33, x1: 46, y1: 40 }, floor: 'screed' },
];

export const YARDS: RoomDef[] = [
  { id: 'westYard', label: 'Западный двор', rect: { x0: 2, y0: 20, x1: 10, y1: 30 }, floor: 'gravel' },
  { id: 'eastYard', label: 'Восточный двор', rect: { x0: 30, y0: 20, x1: 46, y1: 30 }, floor: 'gravel' },
  { id: 'walkW', label: 'Дорожка', rect: { x0: 2, y0: 30, x1: 10, y1: 33 }, floor: 'concrete' },
  { id: 'walkE', label: 'Дорожка', rect: { x0: 30, y0: 30, x1: 46, y1: 33 }, floor: 'concrete' },
];

// Три денника в северо-восточной части общего зала (не ломают проходы к воротам и дверям)
export interface StallDef {
  id: 'stall1' | 'stall2' | 'stall3';
  name: string;
  rect: Rect;
  gateRect: Rect;
  center: Vec;
}

export const STALLS: StallDef[] = [
  {
    id: 'stall1',
    name: 'Денник 1',
    rect: { x0: 18.6, y0: 20.2, x1: 22.3, y1: 24.8 },
    gateRect: { x0: 19.35, y0: 24.66, x1: 21.65, y1: 24.94 },
    center: { x: 20.45, y: 22.5 },
  },
  {
    id: 'stall2',
    name: 'Денник 2',
    rect: { x0: 22.3, y0: 20.2, x1: 26.0, y1: 24.8 },
    gateRect: { x0: 23.05, y0: 24.66, x1: 25.35, y1: 24.94 },
    center: { x: 24.15, y: 22.5 },
  },
  {
    id: 'stall3',
    name: 'Денник 3',
    rect: { x0: 26.0, y0: 20.2, x1: 29.8, y1: 24.8 },
    gateRect: { x0: 26.75, y0: 24.66, x1: 29.05, y1: 24.94 },
    center: { x: 27.9, y: 22.5 },
  },
];

// Стенка осмотра врача у 3-го денника
export const INSPECTION_WALL: Rect = { x0: 26.4, y0: 24.95, x1: 29.4, y1: 25.3 };
export const INSPECTION_ELEPHANT_POS: Vec = { x: 27.9, y: 22.9 };
export const INSPECTION_VET_POS: Vec = { x: 27.9, y: 26.0 };

export interface GateDef {
  id: GateId;
  label: string;
  rect: Rect;
}

export const GATES: GateDef[] = [
  { id: 'outer', label: 'Ворота на выгул', rect: { x0: 13.5, y0: 19.75, x1: 17.5, y1: 20.25 } },
  { id: 'stall1', label: 'Калитка денника 1', rect: STALLS[0].gateRect },
  { id: 'stall2', label: 'Калитка денника 2', rect: STALLS[1].gateRect },
  { id: 'stall3', label: 'Калитка денника 3', rect: STALLS[2].gateRect },
];

// Стены и ограждения
const barnNorth = hline(10, 30, 20, WALL, [[13.5, 17.5]]);
const barnWest = vline(10, 20, 33, WALL, [[26.8, 28.4]]);
const barnEast = vline(30, 20, 33, WALL, [[26.8, 28.4]]);

const paddockFence = [
  ...hline(2, 46, 2, FENCE),
  ...vline(2, 2, 20, FENCE),
  ...vline(46, 2, 20, FENCE),
  ...hline(2, 10, 20, FENCE),
  ...hline(30, 46, 20, FENCE, [[40.9, 42.4]]),
];

const outerWalls = [
  ...vline(2, 20, 40, WALL),
  ...vline(46, 20, 40, WALL),
  ...hline(2, 46, 40, WALL),
];

const roomsNorth = hline(2, 46, 33, WALL, [
  [6.0, 7.6],
  [15.2, 16.8],
  [25.2, 26.8],
  [31.0, 32.6],
  [38.5, 41.0],
]);

const partitions = [
  ...vline(12, 33, 40, WALL),
  ...vline(24, 33, 40, WALL),
  ...vline(35, 33, 40, WALL),
];

const stallWalls: Rect[] = [
  ...vline(18.6, 20.2, 24.8, 0.24),
  ...vline(22.3, 20.2, 24.8, 0.22),
  ...vline(26.0, 20.2, 24.8, 0.22),
  ...hline(18.6, 29.8, 24.8, 0.24, [
    [19.35, 21.65],
    [23.05, 25.35],
    [26.75, 29.05],
  ]),
];

export interface SolidDef {
  rect: Rect;
  kind: 'wall' | 'fence' | 'stall' | 'furniture';
  height: number; // высота для 3/4 фасада, м
  label?: string;
}

export const FURNITURE_RECTS: SolidDef[] = [
  // Кормушки и поилки в общем зале
  { rect: { x0: 10.4, y0: 32.1, x1: 14.2, y1: 32.8 }, kind: 'furniture', height: 0.7, label: 'Ясли' },
  { rect: { x0: 20.2, y0: 32.1, x1: 24.0, y1: 32.8 }, kind: 'furniture', height: 0.7, label: 'Ясли' },
  { rect: { x0: 17.2, y0: 32.1, x1: 19.2, y1: 32.8 }, kind: 'furniture', height: 0.55, label: 'Поилка' },
  { rect: { x0: 27.2, y0: 32.1, x1: 29.5, y1: 32.8 }, kind: 'furniture', height: 0.55, label: 'Поилка' },
  // Выгул: кормушка и поилка
  { rect: { x0: 33.2, y0: 18.9, x1: 37.2, y1: 19.75 }, kind: 'furniture', height: 0.75, label: 'Кормушка' },
  { rect: { x0: 3.6, y0: 18.9, x1: 7.4, y1: 19.75 }, kind: 'furniture', height: 0.6, label: 'Поилка' },
  // Контейнер для навоза на восточном дворе
  { rect: { x0: 41.0, y0: 26.2, x1: 44.4, y1: 28.4 }, kind: 'furniture', height: 1.0, label: 'Контейнер' },
  // Рабочий стол в дежурке
  { rect: { x0: 3.0, y0: 35.0, x1: 6.2, y1: 36.2 }, kind: 'furniture', height: 0.75, label: 'Стол' },
  // Разделочный стол и бочки в кормокухне
  { rect: { x0: 13.0, y0: 36.8, x1: 18.2, y1: 38.2 }, kind: 'furniture', height: 0.85, label: 'Стол кормов' },
  { rect: { x0: 20.6, y0: 36.5, x1: 23.0, y1: 38.8 }, kind: 'furniture', height: 0.9, label: 'Ведра' },
  // Стеллаж в инвентарной
  { rect: { x0: 31.8, y0: 34.4, x1: 34.2, y1: 38.8 }, kind: 'furniture', height: 1.3, label: 'Стеллаж' },
  // Тюки сена в сеннике
  { rect: { x0: 36.4, y0: 36.0, x1: 44.6, y1: 39.0 }, kind: 'furniture', height: 1.15, label: 'Тюки сена' },
  // Бревно на выгуле (внутри петли коридора)
  { rect: { x0: 19.4, y0: 10.6, x1: 23.4, y1: 11.7 }, kind: 'furniture', height: 0.65, label: 'Бревно' },
];

export const MANURE_CONTAINER: Rect = { x0: 41.0, y0: 26.2, x1: 44.4, y1: 28.4 };

// Природные объекты на выгуле
export const DUST_PIT: Ellipse = { x: 6.8, y: 10.2, rx: 3.1, ry: 2.3 };
export const POOL: Ellipse = { x: 37.5, y: 9.2, rx: 4.4, ry: 3.1 };
export const TIRE: Circle = { x: 11.8, y: 22.0, r: 0.65 };

export interface TreeDef {
  x: number;
  y: number;
  trunkR: number;
  canopyR: number;
}

export const APPLE_TREES: TreeDef[] = [
  { x: 22.0, y: 3.8, trunkR: 0.42, canopyR: 2.1 },
  { x: 31.2, y: 4.0, trunkR: 0.44, canopyR: 2.25 },
  { x: 42.2, y: 4.5, trunkR: 0.4, canopyR: 2.0 },
];

// Все статические препятствия (без закрытых ворот — они добавляются динамически)
export const STATIC_SOLIDS: SolidDef[] = [
  ...barnNorth.map((rect): SolidDef => ({ rect, kind: 'wall', height: 2.5 })),
  ...barnWest.map((rect): SolidDef => ({ rect, kind: 'wall', height: 2.5 })),
  ...barnEast.map((rect): SolidDef => ({ rect, kind: 'wall', height: 2.5 })),
  ...outerWalls.map((rect): SolidDef => ({ rect, kind: 'wall', height: 2.3 })),
  ...roomsNorth.map((rect): SolidDef => ({ rect, kind: 'wall', height: 2.3 })),
  ...partitions.map((rect): SolidDef => ({ rect, kind: 'wall', height: 2.3 })),
  ...paddockFence.map((rect): SolidDef => ({ rect, kind: 'fence', height: 1.55 })),
  ...stallWalls.map((rect): SolidDef => ({ rect, kind: 'stall', height: 1.65 })),
  ...FURNITURE_RECTS,
];

// Учебный малый круг: зал → двор у ворот → выгул → обратно в зал
export interface WaypointDef {
  x: number;
  y: number;
  label: string;
  zoneName: string;
}

export const LOOP_WAYPOINTS: WaypointDef[] = [
  { x: 15.5, y: 27.6, label: 'Проход зала к воротам', zoneName: 'Общий зал' },
  { x: 15.5, y: 17.2, label: 'Выход во двор и на выгул', zoneName: 'Двор у ворот' },
  { x: 10.6, y: 12.6, label: 'Мимо пылевой ямы', zoneName: 'Выгул (запад)' },
  { x: 16.0, y: 6.8, label: 'Северная дуга выгула', zoneName: 'Выгул (север)' },
  { x: 26.8, y: 6.8, label: 'Мимо яблонь и бассейна', zoneName: 'Выгул (восток)' },
  { x: 26.8, y: 14.8, label: 'Поворот к дому', zoneName: 'Выгул (юг)' },
  { x: 15.5, y: 17.4, label: 'Ворота слоновника', zoneName: 'Двор у ворот' },
  { x: 15.5, y: 27.6, label: 'Возвращение в зал', zoneName: 'Общий зал' },
];

// Осевая линия безопасного коридора проводки (включая выход из денника 1)
export const CORRIDOR_POLYLINE: Vec[] = [
  { x: 20.45, y: 22.5 },
  { x: 20.45, y: 27.6 },
  ...LOOP_WAYPOINTS.map((w) => ({ x: w.x, y: w.y })),
];

export const KEEPER_ROUTE: { x: number; y: number; task: string; pauseSec: number }[] = [
  { x: 39.5, y: 34.8, task: 'Берёт охапку сена', pauseSec: 4.5 },
  { x: 31.8, y: 31.5, task: 'Несёт сено в зал', pauseSec: 0.5 },
  { x: 29.0, y: 27.6, task: 'Проходит в общий зал', pauseSec: 0.5 },
  { x: 22.0, y: 31.2, task: 'Раскладывает сено в ясли', pauseSec: 5.0 },
  { x: 18.0, y: 31.2, task: 'Проверяет поилку', pauseSec: 4.0 },
  { x: 16.0, y: 34.8, task: 'Готовит морковь в кормокухне', pauseSec: 5.0 },
  { x: 31.8, y: 27.6, task: 'Осматривает восточный двор', pauseSec: 3.5 },
  { x: 39.8, y: 27.5, task: 'Проверяет контейнер', pauseSec: 4.0 },
];

export const VERA_ROUTE_TO_EXAM: Vec[] = [
  { x: 6.8, y: 36.2 },
  { x: 6.8, y: 31.6 },
  { x: 9.2, y: 27.6 },
  { x: 14.0, y: 27.6 },
  { x: 27.9, y: 27.6 },
  INSPECTION_VET_POS,
];

export const VERA_HOME: Vec = { x: 6.8, y: 36.2 };

export function getZoneNameAt(p: Vec): string {
  if (p.y < 20) return 'Уличный выгул';
  if (p.x >= BARN.x0 && p.x <= BARN.x1 && p.y >= BARN.y0 && p.y <= BARN.y1) {
    for (const st of STALLS) {
      if (p.x >= st.rect.x0 && p.x <= st.rect.x1 && p.y >= st.rect.y0 && p.y <= st.rect.y1) {
        return `Общий зал · ${st.name}`;
      }
    }
    return 'Общий зал слоновника';
  }
  for (const r of ROOMS) {
    if (p.x >= r.rect.x0 && p.x <= r.rect.x1 && p.y >= r.rect.y0 && p.y <= r.rect.y1) {
      return r.label;
    }
  }
  for (const y of YARDS) {
    if (p.x >= y.rect.x0 && p.x <= y.rect.x1 && p.y >= y.rect.y0 && p.y <= y.rect.y1) {
      return y.label;
    }
  }
  return 'Территория станции';
}

export function isInsideBarnOrRooms(p: Vec): boolean {
  if (p.x >= BARN.x0 && p.x <= BARN.x1 && p.y >= BARN.y0 && p.y <= BARN.y1) return true;
  return p.y >= 33 && p.y <= 40 && p.x >= 2 && p.x <= 46;
}
