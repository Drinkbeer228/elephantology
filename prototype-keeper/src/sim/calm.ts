import { CALM_ZONES } from './constants';
import type { CalmZone, ElephantPose } from './types';

export function calmZone(calm: number): CalmZone {
  if (calm >= CALM_ZONES.GREEN_MIN) return 'green';
  if (calm >= CALM_ZONES.YELLOW_MIN) return 'yellow';
  return 'red';
}

export function poseForCalm(
  calm: number,
  opts: { reaching?: boolean } = {},
): ElephantPose {
  const zone = calmZone(calm);
  if (zone === 'green') {
    return {
      zone,
      ears: 'flap',
      trunk: opts.reaching ? 'reach' : 'free',
      tail: 'sway',
      headLift: 0,
      backArch: 0,
      label: 'Спокойна',
    };
  }
  if (zone === 'yellow') {
    return {
      zone,
      ears: 'stiff90',
      trunk: 'periscope',
      tail: 'still',
      headLift: 0.55,
      backArch: 0,
      label: 'Насторожена',
    };
  }
  return {
    zone,
    ears: 'tense',
    trunk: 'curl',
    tail: 'raised',
    headLift: 1.0,
    backArch: 1.0,
    label: 'Стресс',
  };
}
