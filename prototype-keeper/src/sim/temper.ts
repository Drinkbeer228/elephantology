import type { TemperId, TemperProfile } from './types';

export const TEMPERS: Record<TemperId, TemperProfile> = {
  // Одри: молодая, любопытная, азартная; нужны частые мосты на дистанции
  audrey: {
    id: 'audrey',
    name: 'Одри',
    bridgeIntervalM: 4.5,
    distractionSensitivity: 1.0,
    calmVolatility: 1.0,
    muggingProne: 1.0,
    monolithOnMajor: false,
    monolithDurationSec: 0,
  },
  // Марго-матриарх: не отвлекается на мелочи, но при серьёзном триггере встаёт «монолитом»,
  // а попытка дать еду во время её проверки обстановки снижает доверие
  margo: {
    id: 'margo',
    name: 'Марго',
    bridgeIntervalM: 9.5,
    distractionSensitivity: 0.2,
    calmVolatility: 0.65,
    muggingProne: 0.15,
    monolithOnMajor: true,
    monolithDurationSec: 5.0,
  },
};

export function temperOf(id: TemperId): TemperProfile {
  return TEMPERS[id];
}
