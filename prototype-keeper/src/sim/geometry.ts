import { APPLE_TREES, CORRIDOR_POLYLINE, GATES, POOL, STATIC_SOLIDS, TIRE, W, H } from './facility';
import { LEAD } from './constants';
import { angleDiff, clamp } from './rng';
import type { GateId, Rect, Vec } from './types';

export function dist(a: Vec, b: Vec): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function rectCenter(r: Rect): Vec {
  return { x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2 };
}

export function pointInRect(p: Vec, r: Rect): boolean {
  return p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1;
}

export function resolveCircleRect(p: Vec, radius: number, r: Rect): Vec {
  const cx = clamp(p.x, r.x0, r.x1);
  const cy = clamp(p.y, r.y0, r.y1);
  const dx = p.x - cx;
  const dy = p.y - cy;
  const d2 = dx * dx + dy * dy;
  if (d2 >= radius * radius) return p;

  if (d2 > 1e-8) {
    const d = Math.sqrt(d2);
    const push = radius - d;
    return { x: p.x + (dx / d) * push, y: p.y + (dy / d) * push };
  }

  // Центр внутри прямоугольника — выталкиваем к ближайшему краю
  const left = p.x - r.x0;
  const right = r.x1 - p.x;
  const top = p.y - r.y0;
  const bottom = r.y1 - p.y;
  const m = Math.min(left, right, top, bottom);
  if (m === left) return { x: r.x0 - radius, y: p.y };
  if (m === right) return { x: r.x1 + radius, y: p.y };
  if (m === top) return { x: p.x, y: r.y0 - radius };
  return { x: p.x, y: r.y1 + radius };
}

export function resolveCircleCircle(p: Vec, r1: number, c: Vec, r2: number): Vec {
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  const minD = r1 + r2;
  const d2 = dx * dx + dy * dy;
  if (d2 >= minD * minD) return p;
  if (d2 < 1e-8) return { x: p.x + minD, y: p.y };
  const d = Math.sqrt(d2);
  const push = minD - d;
  return { x: p.x + (dx / d) * push, y: p.y + (dy / d) * push };
}

export function resolveCircleEllipse(
  p: Vec,
  radius: number,
  ex: number,
  ey: number,
  rx: number,
  ry: number,
): Vec {
  const arx = rx + radius;
  const ary = ry + radius;
  const nx = (p.x - ex) / arx;
  const ny = (p.y - ey) / ary;
  const len = Math.hypot(nx, ny);
  if (len >= 1) return p;
  if (len < 1e-6) return { x: ex - arx, y: ey };
  return { x: ex + (nx / len) * arx, y: ey + (ny / len) * ary };
}

export function resolveWorldCollisions(
  pos: Vec,
  radius: number,
  gates: Record<GateId, boolean>,
  opts: { blockPool?: boolean } = {},
): Vec {
  let p = {
    x: clamp(pos.x, 2 + radius, W - 2 - radius),
    y: clamp(pos.y, 2 + radius, H - 2 - radius),
  };

  for (let pass = 0; pass < 3; pass++) {
    for (const solid of STATIC_SOLIDS) {
      p = resolveCircleRect(p, radius, solid.rect);
    }
    for (const gate of GATES) {
      if (!gates[gate.id]) {
        p = resolveCircleRect(p, radius, gate.rect);
      }
    }
    for (const tree of APPLE_TREES) {
      p = resolveCircleCircle(p, radius, tree, tree.trunkR);
    }
    p = resolveCircleCircle(p, radius, TIRE, TIRE.r);
    if (opts.blockPool) {
      p = resolveCircleEllipse(p, radius, POOL.x, POOL.y, POOL.rx - 0.3, POOL.ry - 0.3);
    }
  }

  return p;
}

export function closestPointOnSegment(p: Vec, a: Vec, b: Vec): Vec {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const len2 = abx * abx + aby * aby;
  if (len2 < 1e-8) return { x: a.x, y: a.y };
  const t = clamp(((p.x - a.x) * abx + (p.y - a.y) * aby) / len2, 0, 1);
  return { x: a.x + abx * t, y: a.y + aby * t };
}

export function nearestCorridorPoint(p: Vec): { point: Vec; distance: number; segIndex: number } {
  let bestPoint: Vec = CORRIDOR_POLYLINE[0];
  let bestDist = Infinity;
  let bestSeg = 0;

  for (let i = 0; i < CORRIDOR_POLYLINE.length - 1; i++) {
    const q = closestPointOnSegment(p, CORRIDOR_POLYLINE[i], CORRIDOR_POLYLINE[i + 1]);
    const d = dist(p, q);
    if (d < bestDist) {
      bestDist = d;
      bestPoint = q;
      bestSeg = i;
    }
  }
  return { point: bestPoint, distance: bestDist, segIndex: bestSeg };
}

export function isPointInCorridor(p: Vec, halfWidth: number = LEAD.CORRIDOR_HALF_W): boolean {
  return nearestCorridorPoint(p).distance <= halfWidth;
}

export function clampToCorridor(p: Vec, halfWidth: number = LEAD.CORRIDOR_HALF_W - 0.35): Vec {
  const near = nearestCorridorPoint(p);
  if (near.distance <= halfWidth) return p;
  if (near.distance < 1e-6) return near.point;
  const dx = (p.x - near.point.x) / near.distance;
  const dy = (p.y - near.point.y) / near.distance;
  return {
    x: near.point.x + dx * halfWidth,
    y: near.point.y + dy * halfWidth,
  };
}

/**
 * Проверка слепой зоны 40° сзади (±20° от направления хвоста).
 */
export function isInBlindSpot(elephantPos: Vec, heading: number, viewerPos: Vec): boolean {
  const d = dist(elephantPos, viewerPos);
  if (d > LEAD.BLIND_DIST_M || d < 0.2) return false;
  const tailAngle = heading + Math.PI;
  const angleToViewer = Math.atan2(viewerPos.y - elephantPos.y, viewerPos.x - elephantPos.x);
  const halfConeRad = ((LEAD.BLIND_CONE_DEG / 2) * Math.PI) / 180;
  return Math.abs(angleDiff(tailAngle, angleToViewer)) <= halfConeRad;
}
