import { describe, expect, it } from 'vitest';
import { calmZone, poseForCalm } from '../calm';
import { LEAD, SIM } from '../constants';
import { LOOP_WAYPOINTS } from '../facility';
import { dist, isPointInCorridor } from '../geometry';
import { buildSnapshot, createInitialState, step } from '../step';
import type { PressAction, State, Vec } from '../types';

function runSteps(
  start: State,
  seconds: number,
  move: Vec = { x: 0, y: 0 },
  run = false,
  firstActions: PressAction[] = [],
): State {
  const n = Math.max(1, Math.round(seconds / SIM.STEP_SEC));
  let s = start;
  for (let i = 0; i < n; i++) {
    s = step(s, {
      move,
      run,
      actions: i === 0 ? firstActions : [],
    });
  }
  return s;
}

describe('Симуляция Слоновника и учебной проводки Одри', () => {
  it('детерминирована по зерну: одинаковое состояние и ввод дают идентичный результат', () => {
    const a0 = createInitialState(777, { startLeading: true, openOuterGate: true });
    const b0 = createInitialState(777, { startLeading: true, openOuterGate: true });

    let a = a0;
    let b = b0;
    for (let i = 0; i < 160; i++) {
      const inp = {
        move: i < 80 ? { x: -1, y: 0 } : { x: 0, y: -1 },
        run: false,
        actions: i === 30 ? (['stand'] as PressAction[]) : i === 45 ? (['bridge'] as PressAction[]) : [],
      };
      a = step(a, inp);
      b = step(b, inp);
    }

    expect(a).toEqual(b);
    expect(buildSnapshot(a)).toEqual(buildSnapshot(b));
  });

  it('мост вовремя повышает внимание и доверие, а мост невпопад растит избалованность', () => {
    let s = createInitialState(101, { startLeading: true, openOuterGate: true });
    const initialSpoiled = s.lead.spoiled;

    // 1) Мост невпопад (окно 1,5 с закрыто, дистанция 0)
    s = step(s, { move: { x: 0, y: 0 }, run: false, actions: ['bridge'] });
    expect(s.lead.mistimedBridges).toBe(1);
    expect(s.lead.spoiled).toBeGreaterThan(initialSpoiled);

    // 2) Команда «Стоять» открывает окно 1,5 с -> мост вовремя
    const trustBefore = s.lead.trust;
    s.lead.attention = 50;
    s = step(s, { move: { x: 0, y: 0 }, run: false, actions: ['stand'] });
    s = runSteps(s, 0.4);
    s = step(s, { move: { x: 0, y: 0 }, run: false, actions: ['bridge'] });

    expect(s.lead.timelyBridges).toBe(1);
    expect(s.lead.trust).toBeGreaterThan(trustBefore);
    expect(s.lead.attention).toBeGreaterThan(50);
  });

  it('сброс через базу после красной зоны: нельзя вести сразу без R, отхода по диагонали, паузы и таргета + Q', () => {
    let s = createInitialState(202, { startLeading: true, openOuterGate: true });
    // Переводим в красную зону (< 30)
    s.lead.calm = 22;
    s = runSteps(s, 0.1);

    expect(calmZone(s.lead.calm)).toBe('red');
    expect(poseForCalm(s.lead.calm).trunk).toBe('curl');
    expect(poseForCalm(s.lead.calm).tail).toBe('raised');
    expect(s.lead.resetStage).toBe('need_stand');

    // Попытка просто идти вперёд НЕ двигает Одри
    const elephBefore = { x: s.elephant.x, y: s.elephant.y };
    s = runSteps(s, 1.5, { x: -1, y: 0 }, false);
    expect(dist(s.elephant, elephBefore)).toBeLessThan(0.05);
    expect(s.lead.resetStage).toBe('need_stand');

    // Шаг 1: R («Стоять»)
    s = step(s, { move: { x: 0, y: 0 }, run: false, actions: ['stand'] });
    expect(s.lead.resetStage).toBe('need_diagonal_step');

    // Шаг 2: отход по диагонали в сторону от плеча Одри (корпус смотрит на юг, отходим на юго-запад)
    s = runSteps(s, 1.2); // ждём окончания standLockUntil
    s = runSteps(s, 1.6, { x: -0.8, y: 0.6 }, false);
    expect(s.lead.resetStage).toBe('sensory_pause');

    // Шаг 3: пауза, пока уши и дыхание не успокоятся
    s = runSteps(s, LEAD.RED_PAUSE_SEC + 1.5);
    expect(s.lead.resetStage).toBe('need_target_touch');

    // Сразу вести ещё нельзя — Одри остаётся на месте до касания шара + Q
    const posBeforeTouch = { x: s.elephant.x, y: s.elephant.y };
    s = runSteps(s, 0.8, { x: -1, y: 0 }, false);
    expect(dist(s.elephant, posBeforeTouch)).toBeLessThan(0.05);

    // Шаг 4: подносим шар таргета в радиус касания и даём мост Q (крупный кусок)
    s.player.x = s.elephant.x - 1.6;
    s.player.y = s.elephant.y + 1.2;
    s.player.facing = Math.atan2(s.elephant.y - s.player.y, s.elephant.x - s.player.x);
    const pouchBefore = s.player.pouch;
    s = step(s, { move: { x: 0, y: 0 }, run: false, actions: ['bridge'] });

    expect(s.lead.resetStage).toBe('none');
    expect(s.lead.redRecoveries).toBe(1);
    expect(s.player.pouch).toBe(pouchBefore - 2);
  });

  it('попрошайничество у сумки (mugging): Q во время давления растит избалованность, а пауза + Q по возврату на шар снимает его', () => {
    let s = createInitialState(303, { startLeading: true, openOuterGate: true });
    // Ставим стажёра слишком близко к корпусу Одри в зелёной зоне
    s.lead.calm = 82;
    s.player.x = s.elephant.x - 1.3;
    s.player.y = s.elephant.y + 0.4;
    s = runSteps(s, 1.2);

    expect(s.lead.mugging.active).toBe(true);
    expect(s.lead.muggingCount).toBe(1);
    const spoiledBefore = s.lead.spoiled;

    // Неправильно: Q в момент попрошайничества подкрепляет его и растит избалованность
    s = step(s, { move: { x: 0, y: 0 }, run: false, actions: ['bridge'] });
    expect(s.lead.mugging.active).toBe(true);
    expect(s.lead.spoiled).toBeGreaterThan(spoiledBefore);
    expect(s.lead.muggingMistimed).toBe(1);

    // Правильно: замереть и дождаться возврата хобота на шар таргета, затем Q
    s = runSteps(s, LEAD.MUG_WAIT_SEC + 0.4);
    expect(s.lead.mugging.returnedToTarget).toBe(true);
    s = step(s, { move: { x: 0, y: 0 }, run: false, actions: ['bridge'] });
    expect(s.lead.mugging.active).toBe(false);
    expect(s.lead.muggingHandled).toBe(1);
  });

  it('слепая зона 40° сзади: подход без оклика вызывает предупреждающий выпад и шаг назад', () => {
    let s = createInitialState(404, { startLeading: false, openOuterGate: true });
    // Одри смотрит на юг (heading = PI/2), значит хвост и слепая зона — строго на севере (y < e.y)
    s.elephant.x = 15.5;
    s.elephant.y = 14.0;
    s.elephant.heading = Math.PI / 2;
    s.elephant.awareUntil = -1; // не знает о стажёре
    s.player.x = 15.5;
    s.player.y = 11.4; // строго сзади на дистанции 2.6 м

    const calmBefore = s.lead.calm;
    const elephYBefore = s.elephant.y;
    s = runSteps(s, 0.35);

    expect(s.lead.blindSpotWarnings).toBe(1);
    expect(s.lead.calm).toBeLessThan(calmBefore);
    expect(s.elephant.lungeTimer).toBeGreaterThan(0);
    // Шаг назад вдоль оси (на север -> y уменьшился)
    expect(s.elephant.y).toBeLessThan(elephYBefore);
  });

  it('уход стажёра с коридора: Одри ждёт на краю и не уходит с коридора', () => {
    let s = createInitialState(505, { startLeading: true, openOuterGate: true });
    s.elephant.x = 15.5;
    s.elephant.y = 14.0;
    // Уводим стажёра далеко на восток к бассейну (вне коридора)
    s.player.x = 34.0;
    s.player.y = 14.0;
    s.player.facing = 0;

    s = runSteps(s, 4.0);
    expect(s.player.onCorridor).toBe(false);
    expect(s.lead.offCorridorCount).toBeGreaterThanOrEqual(1);
    // Одри остаётся строго в пределах коридора
    expect(isPointInCorridor(s.elephant, LEAD.CORRIDOR_HALF_W + 0.2)).toBe(true);
  });

  it('характер Марго-матриарха: попытка дать еду во время монолита снижает доверие', () => {
    let s = createInitialState(606, {
      temperId: 'margo',
      startLeading: true,
      openOuterGate: true,
    });
    s.elephant.x = 15.5;
    s.elephant.y = 14.0;
    s.elephant.heading = Math.PI / 2;
    s.elephant.awareUntil = -1;
    s.player.x = 15.5;
    s.player.y = 11.5;
    s = runSteps(s, 0.1);
    expect(s.lead.monolith.active).toBe(true);

    const trustBefore = s.lead.trust;
    s = step(s, { move: { x: 0, y: 0 }, run: false, actions: ['bridge'] });
    expect(s.lead.trust).toBeLessThan(trustBefore);
  });

  it('любая стратегия (аккуратная, спам Q невпопад, или пассивная с восстановлением) доходит до конца круга за конечное время', () => {
    const runStrategy = (mode: 'good' | 'spam_q' | 'reckless_red') => {
      let s = createInitialState(808, { startLeading: true, openOuterGate: true });
      let redInjected = false;
      const maxSteps = 20 * 180; // максимум 180 игровых секунд

      for (let tick = 0; tick < maxSteps && s.lead.phase !== 'done'; tick++) {
        const actions: PressAction[] = [];

        // Для проверки «reckless_red» один раз провоцируем красную зону и выходим через базу
        if (mode === 'reckless_red' && !redInjected && s.lead.waypointIndex >= 2) {
          s.lead.calm = 20;
          redInjected = true;
        }

        if (s.lead.resetStage === 'need_stand') {
          actions.push('stand');
          s = step(s, { move: { x: 0, y: 0 }, run: false, actions });
          continue;
        }
        if (s.lead.resetStage === 'need_diagonal_step') {
          const perp = s.elephant.heading + Math.PI * 0.65;
          s = step(s, {
            move: { x: Math.cos(perp), y: Math.sin(perp) },
            run: false,
            actions: [],
          });
          continue;
        }
        if (s.lead.resetStage === 'sensory_pause') {
          s = step(s, { move: { x: 0, y: 0 }, run: false, actions: [] });
          continue;
        }
        if (s.lead.resetStage === 'need_target_touch') {
          const dx = s.elephant.x - s.player.x;
          const dy = s.elephant.y - s.player.y;
          const d = Math.hypot(dx, dy);
          if (d > 2.6) {
            s = step(s, { move: { x: dx / d, y: dy / d }, run: false, actions: [] });
          } else {
            s = step(s, { move: { x: 0, y: 0 }, run: false, actions: ['bridge'] });
          }
          continue;
        }

        // Попрошайничество у сумки
        if (s.lead.mugging.active) {
          if (s.lead.mugging.returnedToTarget) {
            s = step(s, { move: { x: 0, y: 0 }, run: false, actions: ['bridge'] });
          } else {
            s = step(s, { move: { x: 0, y: 0 }, run: false, actions: [] });
          }
          continue;
        }

        // Если сумка пуста — ждём Таранина (он подходит и делится из ведра)
        if (s.player.pouch <= 0) {
          s = step(s, { move: { x: 0, y: 0 }, run: false, actions: [] });
          continue;
        }

        // Стратегии моста
        if (mode === 'good' && s.t <= s.lead.goodWindowUntil) {
          actions.push('bridge');
        } else if (mode === 'spam_q' && tick % 70 === 0) {
          actions.push('bridge');
        }

        // Ведение к текущей контрольной точке круга
        const wp = LOOP_WAYPOINTS[Math.min(s.lead.waypointIndex, LOOP_WAYPOINTS.length - 1)];
        const dPlayerWp = dist(s.player, wp);
        const dElephPlayer = dist(s.elephant, s.player);

        let move: Vec = { x: 0, y: 0 };
        if (dElephPlayer < 4.8 && dPlayerWp > 0.6) {
          move = { x: (wp.x - s.player.x) / dPlayerWp, y: (wp.y - s.player.y) / dPlayerWp };
        }
        s = step(s, { move, run: false, actions });
      }
      return s;
    };

    const good = runStrategy('good');
    const spam = runStrategy('spam_q');
    const reckless = runStrategy('reckless_red');

    expect(good.lead.phase).toBe('done');
    expect(good.lead.timelyBridges).toBeGreaterThan(0);

    expect(spam.lead.phase).toBe('done');
    expect(spam.lead.mistimedBridges).toBeGreaterThan(0);

    expect(reckless.lead.phase).toBe('done');
    expect(reckless.lead.redZoneCount).toBeGreaterThanOrEqual(1);
    expect(reckless.lead.redRecoveries).toBeGreaterThanOrEqual(1);
  });
});
