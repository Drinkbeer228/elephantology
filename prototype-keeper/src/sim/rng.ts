import type { State } from './types';

/**
 * Детерминированный генератор псевдослучайных чисел (Mulberry32) от зерна состояния.
 * Без Math.random.
 */
export function random(s: Pick<State, 'rng'>): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function range(s: Pick<State, 'rng'>, min: number, max: number): number {
  return min + random(s) * (max - min);
}

export function clamp(v: number, lo = 0, hi = 1): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function normalizeAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

export function angleDiff(from: number, to: number): number {
  return normalizeAngle(to - from);
}

export function moveTowardAngle(current: number, target: number, maxDelta: number): number {
  const diff = angleDiff(current, target);
  if (Math.abs(diff) <= maxDelta) return normalizeAngle(target);
  return normalizeAngle(current + Math.sign(diff) * maxDelta);
}
