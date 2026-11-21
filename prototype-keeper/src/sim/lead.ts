import { CALM_ZONES, ELEPHANT_PHYS, LEAD, PLAYER, ROUTINE, SIM } from './constants';
import { calmZone } from './calm';
import { LOOP_WAYPOINTS } from './facility';
import {
  clampToCorridor,
  dist,
  isInBlindSpot,
  isPointInCorridor,
  resolveWorldCollisions,
} from './geometry';
import { angleDiff, clamp, moveTowardAngle } from './rng';
import { temperOf } from './temper';
import type { GoodBehaviorKind, SimEvent, State, StepInput, Vec } from './types';

export function pushEvent(s: State, kind: SimEvent['kind'], text: string): void {
  s.events.push({ id: s.nextId++, t: Number(s.t.toFixed(2)), kind, text });
  if (s.events.length > 36) {
    s.events.shift();
  }
}

export function setHint(s: State, text: string, force = false): void {
  if (!force && s.t - s.lastHintAt < ROUTINE.TARANIN_HINT_COOLDOWN_SEC && s.hintText === text) {
    return;
  }
  s.hintText = text;
  s.hintUntil = s.t + 6.5;
  s.lastHintAt = s.t;
}

export function openGoodWindow(s: State, kind: GoodBehaviorKind): void {
  s.lead.goodWindowUntil = s.t + LEAD.BRIDGE_WINDOW_SEC;
  s.lead.goodWindowKind = kind;
}

/**
 * Вычисляет положение шара таргета в руке стажёра.
 */
export function getTargetBallPos(s: State): Vec {
  const f = s.player.facing;
  // Таргет вынесен немного вперёд-влево от стажёра
  const left = f - Math.PI / 2;
  return {
    x: s.player.x + Math.cos(f) * 0.75 + Math.cos(left) * 0.65,
    y: s.player.y + Math.sin(f) * 0.75 + Math.sin(left) * 0.65,
  };
}

/**
 * Точка ведения: ~1,5 корпуса (3,5 м) позади-слева от плеча стажёра,
 * строго внутри коридора.
 */
export function desiredLeadSpot(s: State): Vec {
  const f = s.player.facing;
  const leftAngle = f - Math.PI / 2;
  const backX = -Math.cos(f);
  const backY = -Math.sin(f);
  const raw: Vec = {
    x: s.player.x + backX * (LEAD.TARGET_DIST_M - 0.65) + Math.cos(leftAngle) * LEAD.TARGET_SIDE_M,
    y: s.player.y + backY * (LEAD.TARGET_DIST_M - 0.65) + Math.sin(leftAngle) * LEAD.TARGET_SIDE_M,
  };
  return clampToCorridor(raw);
}

export function triggerBlindSpotCheck(s: State): void {
  const e = s.elephant;
  const p = s.player;
  const d = dist(e, p);
  if (d > LEAD.BLIND_DIST_M) return;

  // Если стажёр спереди или сбоку, слониха видит его и запоминает
  if (!isInBlindSpot(e, e.heading, p)) {
    if (d < 6.0) {
      e.awareUntil = Math.max(e.awareUntil, s.t + 3.5);
    }
    return;
  }

  // Заход в слепую зону 40° сзади без оклика/осведомлённости
  if (s.t >= e.awareUntil && s.t >= e.blindCooldownUntil) {
    e.blindCooldownUntil = s.t + LEAD.BLIND_COOLDOWN_SEC;
    e.lungeTimer = 0.65;
    e.stepBackTimer = 0.8;
    e.awareUntil = s.t + 4.0;
    const temper = temperOf(s.lead.temperId);
    s.lead.calm = clamp(
      s.lead.calm - LEAD.BLIND_CALM_LOSS * temper.calmVolatility,
      CALM_ZONES.MIN,
      CALM_ZONES.MAX,
    );
    s.lead.blindSpotWarnings++;
    pushEvent(s, 'blind_spot', 'Заход в слепую зону сзади без оклика — предупреждающий выпад');
    setHint(s, 'Таранин: «Сзади слепая зона — сначала оклик [F], потом подход».', true);

    // Мгновенный шаг стажёра назад от выпада
    const awayAngle = Math.atan2(p.y - e.y, p.x - e.x);
    p.x += Math.cos(awayAngle) * 0.7;
    p.y += Math.sin(awayAngle) * 0.7;
    const fixed = resolveWorldCollisions(p, PLAYER.RADIUS, s.gates, { blockPool: true });
    p.x = fixed.x;
    p.y = fixed.y;

    // Если характер матриарха (Марго), сильный испуг может включить режим «монолит»
    if (temper.monolithOnMajor && !s.lead.monolith.active) {
      s.lead.monolith.active = true;
      s.lead.monolith.until = s.t + temper.monolithDurationSec;
      s.lead.monolith.triggerLabel = 'Проверка после подхода сзади';
      pushEvent(s, 'monolith', 'Встала монолитом и проверяет обстановку');
    }
  }
}

export function handleStandCommand(s: State): void {
  const p = s.player;
  const l = s.lead;
  p.standLockUntil = s.t + PLAYER.STAND_PAUSE_SEC;
  s.elephant.awareUntil = Math.max(s.elephant.awareUntil, s.t + PLAYER.CALL_AWARE_SEC);
  pushEvent(s, 'stand', 'Команда «Стоять»');

  if (l.phase === 'leading') {
    if (l.resetStage === 'need_stand') {
      l.resetStage = 'need_diagonal_step';
      l.resetStepOrigin = { x: p.x, y: p.y };
      p.standLockUntil = s.t + 0.15;
      setHint(s, 'Таранин: «Верно. Теперь спокойный шаг по диагонали в сторону от плеча».', true);
    } else if (l.resetStage === 'none' && !l.mugging.active) {
      openGoodWindow(s, 'stopped_on_cue');
      setHint(s, 'Таранин: «Остановилась ровно — можно дать мост [Q]».', false);
    }
  }
}

export function handleBridgeCommand(s: State): void {
  const p = s.player;
  const l = s.lead;
  const e = s.elephant;
  const temper = temperOf(l.temperId);

  if (p.pouch <= 0) {
    l.emptyPouchStops++;
    pushEvent(s, 'pouch_empty', 'Сумка пуста — нужен запас от Таранина');
    setHint(s, 'Таранин: «Сумка пуста, сейчас отсыплю моркови из ведра».', true);
    return;
  }

  // Режим «монолит» (Марго): подкуп едой во время проверки снижает доверие
  if (l.monolith.active) {
    p.pouch = Math.max(0, p.pouch - 1);
    l.mistimedBridges++;
    l.trust = clamp(l.trust - LEAD.MONOLITH_BRIBE_TRUST_LOSS, 0, 1);
    pushEvent(s, 'bridge_bad', 'Попытка дать лакомство во время проверки — доверие снизилось');
    setHint(s, 'Таранин: «Пока идёт проверка обстановки, еда не нужна — нужно дождаться».', true);
    return;
  }

  // Попрошайничество у сумки (mugging)
  if (l.mugging.active) {
    p.pouch = Math.max(0, p.pouch - 1);
    e.lastTreatAt = s.t;
    l.mugging.recentFeedTimes.push(s.t);

    if (l.mugging.returnedToTarget) {
      // Правильно: подкреплён возврат хобота на шар таргета!
      l.mugging.active = false;
      l.mugging.crowdTimer = 0;
      l.mugging.waitTimer = 0;
      l.mugging.returnedToTarget = false;
      l.muggingHandled++;
      l.timelyBridges++;
      l.attention = clamp(l.attention + LEAD.BRIDGE_ATTN_GAIN, 0, 100);
      l.trust = clamp(l.trust + LEAD.BRIDGE_TRUST_GAIN, 0, 1);
      l.distSinceBridge = 0;
      l.goodWindowUntil = 0;
      pushEvent(s, 'bridge_ok', 'Мост вовремя: подкреплён возврат хобота на шар таргета');
      setHint(s, 'Таранин: «Точно! Вернула хобот на шар — и сразу поощрение».', true);
      return;
    }

    // Ошибка: Q во время попрошайничества подкрепляет давление на сумку
    l.mistimedBridges++;
    l.muggingMistimed++;
    l.spoiled = clamp(l.spoiled + LEAD.MUG_SPOIL_GAIN, 0, 1);
    l.mugging.waitTimer = 0;
    pushEvent(s, 'bridge_bad', 'Мост во время попрошайничества — избалованность выросла');
    setHint(s, 'Таранин: «Не кормить, пока тянется к сумке! Замереть и дождаться возврата на шар».', true);
    return;
  }

  // Сброс через базу после красной зоны: завершается касанием шара + Q (крупный кусок = 2)
  if (l.resetStage === 'need_target_touch') {
    const ballPos = getTargetBallPos(s);
    const dBall = dist(e, ballPos);
    if (dBall <= LEAD.RED_TARGET_REACH_M && p.held === 'targetStick') {
      const pieceCost = Math.min(p.pouch, 2);
      p.pouch -= pieceCost;
      e.lastTreatAt = s.t;
      l.resetStage = 'none';
      l.resetPauseElapsed = 0;
      l.calm = Math.max(l.calm, LEAD.RED_POST_CALM);
      l.attention = Math.max(l.attention, LEAD.RED_POST_ATTN);
      l.trust = clamp(l.trust + LEAD.BRIDGE_TRUST_GAIN * 1.5, 0, 1);
      l.timelyBridges++;
      l.redRecoveries++;
      l.distSinceBridge = 0;
      l.goodWindowUntil = 0;
      pushEvent(s, 'red_reset', 'Сброс через базу завершён: касание таргета + крупный кусок');
      setHint(s, 'Таранин: «Отличный сброс через базу. Теперь можно спокойно идти дальше».', true);
      return;
    }
    setHint(s, 'Таранин: «Подойти с таргетом на касание шара, потом дать мост [Q]».', true);
    return;
  }

  // Если ещё идёт красная зона (до этапа таргета) — Q не вовремя
  if (l.resetStage !== 'none') {
    p.pouch = Math.max(0, p.pouch - 1);
    l.mistimedBridges++;
    l.spoiled = clamp(l.spoiled + LEAD.MISTIMED_SPOIL_GAIN, 0, 1);
    pushEvent(s, 'bridge_bad', 'Мост невпопад во время стресса — сначала пауза и база');
    setHint(s, 'Таранин: «Сначала [R] «Стоять», отход в сторону и пауза, потом таргет».', true);
    return;
  }

  // Обычная проводка (или свободный режим рядом со слонихой)
  p.pouch = Math.max(0, p.pouch - 1);
  e.lastTreatAt = s.t;

  // Учёт частой раздачи лакомства (провоцирует mugging у Одри)
  l.mugging.recentFeedTimes = l.mugging.recentFeedTimes.filter(
    (ft) => s.t - ft <= LEAD.MUG_OVERFEED_WINDOW_SEC,
  );
  l.mugging.recentFeedTimes.push(s.t);

  const inGoodWindow = s.t <= l.goodWindowUntil;
  const steadyReady = l.phase === 'leading' && l.distSinceBridge >= temper.bridgeIntervalM * 0.55;

  if (inGoodWindow || steadyReady) {
    l.timelyBridges++;
    l.attention = clamp(l.attention + LEAD.BRIDGE_ATTN_GAIN, 0, 100);
    l.calm = clamp(l.calm + LEAD.BRIDGE_CALM_GAIN, CALM_ZONES.MIN, CALM_ZONES.MAX);
    l.trust = clamp(l.trust + LEAD.BRIDGE_TRUST_GAIN, 0, 1);
    l.distSinceBridge = 0;
    const reason = l.goodWindowKind;
    l.goodWindowUntil = 0;
    l.goodWindowKind = null;
    pushEvent(s, 'bridge_ok', bridgeSuccessText(reason));
  } else {
    l.mistimedBridges++;
    l.spoiled = clamp(l.spoiled + LEAD.MISTIMED_SPOIL_GAIN, 0, 1);
    l.attention = clamp(l.attention + 4, 0, 100);
    pushEvent(s, 'bridge_bad', 'Мост невпопад — избалованность немного выросла');
    setHint(s, 'Таранин: «Мост нужен в течение полутора секунд после ровного шага или остановки».', false);
  }

  // Слишком частая раздача лакомства без дистанции запускает попрошайничество у сумки
  if (
    l.phase === 'leading' &&
    calmZone(l.calm) === 'green' &&
    temper.muggingProne >= 0.5 &&
    l.mugging.recentFeedTimes.length >= LEAD.MUG_OVERFEED_COUNT &&
    l.distSinceBridge < 2.0
  ) {
    activateMugging(s, 'Частая раздача лакомства вызвала попрошайничество у сумки');
  }
}

function bridgeSuccessText(kind: GoodBehaviorKind | null): string {
  switch (kind) {
    case 'stopped_on_cue':
      return 'Мост вовремя: ровная остановка по команде «Стоять»';
    case 'passed_distraction':
      return 'Мост вовремя: спокойный проход мимо отвлечения';
    case 'calm_settled':
      return 'Мост вовремя: уши опустились, напряжение спало';
    case 'caught_up':
      return 'Мост вовремя: догнала и выровняла шаг';
    default:
      return 'Мост вовремя: спокойный шаг за таргетом';
  }
}

function activateMugging(s: State, msg: string): void {
  const l = s.lead;
  if (l.mugging.active) return;
  l.mugging.active = true;
  l.mugging.waitTimer = 0;
  l.mugging.returnedToTarget = false;
  l.muggingCount++;
  pushEvent(s, 'mugging', msg);
  setHint(
    s,
    'Таранин: «Теснит плечом к сумке! Замереть без [Q], подкрепить только возврат хобота на шар».',
    true,
  );
}

/**
 * Основной шаг системы учебной проводки (вызывается на каждом шаге 1/20 с, когда phase === 'leading').
 */
export function updateLead(s: State, input: StepInput, dt: number): void {
  const l = s.lead;
  const e = s.elephant;
  const p = s.player;
  const temper = temperOf(l.temperId);

  p.onCorridor = isPointInCorridor(p);
  if (!p.onCorridor) {
    if (!l.wasOffCorridor) {
      l.wasOffCorridor = true;
      l.offCorridorCount++;
      pushEvent(s, 'off_corridor', 'Уход с коридора — Одри ждёт на краю');
      setHint(s, 'Таранин: «Слониха идёт только по коридору — возврат на тропу».', false);
    }
  } else {
    l.wasOffCorridor = false;
  }

  // Если сумка пуста — слониха встаёт, Таранин делится из ведра
  if (p.pouch <= 0) {
    e.speed = 0;
    const dTar = dist(s.taranin, p);
    if (dTar < 2.2) {
      p.pouch = PLAYER.TARANIN_SHARE;
      l.extraTreats += PLAYER.TARANIN_SHARE;
      pushEvent(s, 'hint', 'Таранин отсыпал лакомство из ведра (+6 кусков)');
      setHint(s, 'Таранин: «Вот ещё морковь и ива из ведра, можно продолжать».', true);
    } else {
      setHint(s, 'Таранин: «Сумка пуста — сейчас подойду и отсыплю из ведра».', false);
    }
    updateHeadAndReach(s, dt);
    return;
  }

  // Проверка окончания режима «монолит» (для Марго)
  if (l.monolith.active) {
    e.speed = 0;
    if (s.t >= l.monolith.until) {
      l.monolith.active = false;
      openGoodWindow(s, 'calm_settled');
      pushEvent(s, 'hint', 'Проверка обстановки завершена, шаг восстановлен');
    }
    updateHeadAndReach(s, dt);
    return;
  }

  // Воздействие бега рядом со слонихой
  const dPlayer = dist(e, p);
  if (p.running && p.moving && dPlayer < LEAD.RUN_SCARE_DIST_M) {
    l.calm = clamp(
      l.calm - LEAD.RUN_CALM_LOSS * temper.calmVolatility * dt,
      CALM_ZONES.MIN,
      CALM_ZONES.MAX,
    );
    setHint(s, 'Таранин: «Без бега рядом со слонихой — спокойный шаг».', false);
  }

  // Проверка входа в красную зону (< 30)
  const curZone = calmZone(l.calm);
  if (curZone === 'red' && l.resetStage === 'none') {
    l.resetStage = 'need_stand';
    l.resetPauseElapsed = 0;
    l.mugging.active = false;
    l.redZoneCount++;
    pushEvent(s, 'red_enter', 'Красная зона: уши напряжены, хобот поджат, хвост задран');
    setHint(
      s,
      'Таранин: «Красная зона! Команда [R] «Стоять», затем отход по диагонали от плеча».',
      true,
    );
  }

  // Постепенный выход из жёлтой зоны в зелёную открывает окно моста (уши опустились)
  if (l.prevCalmZone === 'yellow' && curZone === 'green') {
    openGoodWindow(s, 'calm_settled');
  }
  l.prevCalmZone = curZone;

  // --- ВЕТКА СБРОСА ЧЕРЕЗ БАЗУ (КРАСНАЯ ЗОНА) ---
  if (l.resetStage !== 'none') {
    updateRedReset(s, input, dt);
    updateHeadAndReach(s, dt);
    return;
  }

  // --- ВЕТКА ПОПРОШАЙНИЧЕСТВА У СУМКИ (MUGGING) ---
  if (l.mugging.active) {
    updateMugging(s, dt);
    updateHeadAndReach(s, dt);
    return;
  }

  // Проверка сближения с корпусом (провокация mugging в зелёной зоне)
  const gap = dPlayer - (ELEPHANT_PHYS.RADIUS + PLAYER.RADIUS);
  if (curZone === 'green' && gap < LEAD.MUG_PROXIMITY_GAP_M && temper.muggingProne >= 0.5) {
    l.mugging.crowdTimer += dt * temper.muggingProne;
    if (l.mugging.crowdTimer >= LEAD.MUG_CROWD_SEC) {
      activateMugging(s, 'Слишком близко к корпусу — Одри тянется хоботом к поясной сумке');
      updateHeadAndReach(s, dt);
      return;
    }
  } else {
    l.mugging.crowdTimer = Math.max(0, l.mugging.crowdTimer - dt * 1.5);
  }

  // В жёлтой зоне теснота давит, а спокойная пауза успокаивает
  if (curZone === 'yellow') {
    if (gap < 1.35) {
      l.calm = clamp(l.calm - LEAD.YELLOW_CROWD_LOSS * dt, CALM_ZONES.MIN, CALM_ZONES.MAX);
    } else if (!p.moving || !p.running) {
      l.calm = clamp(l.calm + LEAD.CALM_RECOVER_STILL * dt, CALM_ZONES.MIN, CALM_ZONES.MAX);
    }
  } else if (curZone === 'green' && !p.running) {
    const rate = p.moving ? LEAD.CALM_RECOVER_WALK : LEAD.CALM_RECOVER_STILL * 0.6;
    l.calm = clamp(l.calm + rate * dt, CALM_ZONES.MIN, CALM_ZONES.MAX);
  }

  // Проверка отвлечений рядом со слонихой
  let activeDistraction: { id: string; label: string; x: number; y: number; strength: number } | null = null;
  for (const d of s.distractions) {
    const dd = dist(e, d);
    if (dd < LEAD.DISTRACTION_RANGE_M) {
      activeDistraction = d;
      break;
    }
  }

  // Динамика внимания
  let attnDecay = LEAD.ATTN_DECAY_BASE * temper.distractionSensitivity;
  if (l.distSinceBridge > temper.bridgeIntervalM) {
    attnDecay *= 1.8;
  }
  if (activeDistraction) {
    attnDecay += LEAD.DISTRACTION_PULL * activeDistraction.strength * temper.distractionSensitivity;
  }
  if (l.spoiled > 0.25) {
    attnDecay *= 1 + l.spoiled * 0.6;
  }
  l.attention = clamp(l.attention - attnDecay * dt, 0, 100);

  // Прошла мимо отвлечения, сохраняя внимание -> окно моста!
  if (
    activeDistraction &&
    l.attention >= 35 &&
    l.lastPassedDistractionId !== activeDistraction.id &&
    e.speed > 0.4
  ) {
    l.lastPassedDistractionId = activeDistraction.id;
    openGoodWindow(s, 'passed_distraction');
  }

  // Если внимание упало до нуля рядом с отвлечением — Одри тянется хоботом на короткую паузу,
  // а после паузы отходит от отвлечения (без бесконечного зависания)
  if (
    l.attention <= 5 &&
    activeDistraction &&
    s.t >= l.distractionReachUntil &&
    s.t >= l.distractionCooldownUntil
  ) {
    l.distractionReachUntil = s.t + LEAD.DISTRACTION_RECOVER_SEC;
    l.distractionCooldownUntil = l.distractionReachUntil + 5.0;
    l.distractionTargetId = activeDistraction.id;
    setHint(
      s,
      `Таранин: «Отвлеклась на «${activeDistraction.label}» — подкрепить [Q], когда снова пойдёт за таргетом».`,
      false,
    );
  }

  // Движение Одри за таргетом (только по коридору, с учётом ворот, внимания и жёлтой зоны)
  const hasTarget = p.held === 'targetStick';
  const playerStopped = s.t < p.standLockUntil;
  const distractedNow = s.t < l.distractionReachUntil;

  if (!hasTarget || playerStopped || distractedNow || curZone === 'yellow') {
    e.speed = 0;
    if (curZone === 'yellow') {
      setHint(s, 'Таранин: «Уши в стороны, хобот перископом — насторожена. Не спешить».', false);
    }
    updateHeadAndReach(s, dt);
    return;
  }

  // Проверяем, нужно ли открыть ворота на пути к следующей точке
  const spot = desiredLeadSpot(s);
  const dSpot = dist(e, spot);

  // Если стажёр ушёл с коридора — слониха идёт лишь до края коридора и ждёт там
  if (!p.onCorridor && dSpot <= LEAD.STOP_DEADZONE_M + 0.35) {
    e.speed = 0;
    updateHeadAndReach(s, dt);
    return;
  }

  if (dSpot > LEAD.STOP_DEADZONE_M) {
    // Скорость зависит от внимания (даже при низком внимании не «мёртвая» блокировка, а медленный шаг с паузами)
    const attnFactor = l.attention >= 25 ? 1.0 : 0.48;
    const baseSpeed = dSpot > 5.5 ? ELEPHANT_PHYS.SPEED_HURRY : ELEPHANT_PHYS.SPEED_LEAD;
    const moveSpeed = baseSpeed * attnFactor;

    const targetAngle = Math.atan2(spot.y - e.y, spot.x - e.x);
    e.heading = moveTowardAngle(e.heading, targetAngle, ELEPHANT_PHYS.TURN_RAD_SEC * dt);

    const prevX = e.x;
    const prevY = e.y;
    const stepLen = Math.min(moveSpeed * dt, dSpot);
    const nextPos = clampToCorridor({
      x: e.x + Math.cos(targetAngle) * stepLen,
      y: e.y + Math.sin(targetAngle) * stepLen,
    });
    const resolved = resolveWorldCollisions(nextPos, ELEPHANT_PHYS.RADIUS, s.gates, {
      blockPool: true,
    });
    const moved = dist({ x: prevX, y: prevY }, resolved);
    e.x = resolved.x;
    e.y = resolved.y;
    e.speed = moved / dt;
    e.walkPhase += moved * 2.1;

    l.distSinceBridge += moved;
    if (l.distSinceBridge >= temper.bridgeIntervalM && s.t > l.goodWindowUntil) {
      openGoodWindow(s, 'steady_step');
    }

    // Если упёрлись в закрытые ворота на выгул — подсказать открыть [E]
    if (moved < 0.005 && !s.gates.outer && Math.abs(e.y - 20.5) < 2.8) {
      setHint(s, 'Таранин: «Ворота на выгул закрыты — открыть клавишей [E]».', false);
    }

    // Если догнала точку — окно моста
    if (dist(e, spot) <= LEAD.STOP_DEADZONE_M + 0.15 && dSpot > LEAD.STOP_DEADZONE_M + 0.4) {
      openGoodWindow(s, 'caught_up');
    }
  } else {
    e.speed = 0;
  }

  // Прохождение контрольных точек учебного малого круга
  advanceWaypoints(s);
  updateHeadAndReach(s, dt);
}

function updateRedReset(s: State, input: StepInput, dt: number): void {
  const l = s.lead;
  const e = s.elephant;
  const p = s.player;

  // В красной зоне и на всех этапах сброса слониха НЕ идёт вперёд за таргетом
  e.speed = 0;

  // Фиксация попытки вести дальше без сброса
  if (
    l.resetStage !== 'need_diagonal_step' &&
    Math.hypot(input.move.x, input.move.y) > 0.25 &&
    s.t - l.resetStepBlockedAt > 2.5
  ) {
    l.resetStepBlockedAt = s.t;
    if (l.resetStage === 'need_stand') {
      setHint(s, 'Таранин: «Вести дальше нельзя! Сначала [R] «Стоять»».', true);
    } else if (l.resetStage === 'sensory_pause') {
      setHint(s, 'Таранин: «Пауза на месте — дать ушам и дыханию успокоиться».', true);
    } else if (l.resetStage === 'need_target_touch') {
      setHint(s, 'Таранин: «Сначала таргет на месте: касание шара и мост [Q]».', true);
    }
  }

  if (l.resetStage === 'need_stand') {
    // Ждём нажатия R (обрабатывается в handleStandCommand)
    return;
  }

  if (l.resetStage === 'need_diagonal_step') {
    // Игрок должен сделать спокойный шаг по диагонали в сторону от плеча Одри
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy);
    const fwdX = Math.cos(e.heading);
    const fwdY = Math.sin(e.heading);
    const lateral = Math.abs(dx * -fwdY + dy * fwdX);
    const movedFromOrigin = l.resetStepOrigin ? dist(p, l.resetStepOrigin) : 1.0;
    if (
      movedFromOrigin >= 0.75 &&
      d >= LEAD.RED_DIAG_MIN_DIST_M &&
      lateral >= LEAD.RED_DIAG_LATERAL_M
    ) {
      l.resetStage = 'sensory_pause';
      l.resetPauseElapsed = 0;
      l.resetStepOrigin = null;
      setHint(
        s,
        'Таранин: «Хорошо. Теперь пауза — дождаться, пока уши и дыхание успокоятся».',
        true,
      );
    }
    return;
  }

  if (l.resetStage === 'sensory_pause') {
    // Если стажёр не бежит, спокойствие и таймер паузы растут
    if (!p.running) {
      l.resetPauseElapsed += dt;
      l.calm = clamp(
        l.calm + LEAD.RED_RECOVER_CALM_RATE * dt,
        CALM_ZONES.MIN,
        CALM_ZONES.MAX,
      );
    }
    if (l.resetPauseElapsed >= LEAD.RED_PAUSE_SEC && l.calm >= CALM_ZONES.YELLOW_MIN + 8) {
      l.resetStage = 'need_target_touch';
      openGoodWindow(s, 'target_touch');
      setHint(
        s,
        'Таранин: «Уши опустились. Вести сразу нельзя: сначала таргет на месте → касание шара → [Q]».',
        true,
      );
    }
    return;
  }

  if (l.resetStage === 'need_target_touch') {
    // Поддерживаем спокойствие, пока стажёр подносит шар и нажимает Q
    l.calm = clamp(l.calm + 2.5 * dt, CALM_ZONES.MIN, CALM_ZONES.MAX);
    const ball = getTargetBallPos(s);
    if (dist(e, ball) <= LEAD.RED_TARGET_REACH_M && p.held === 'targetStick') {
      openGoodWindow(s, 'target_touch');
    }
  }
}

function updateMugging(s: State, dt: number): void {
  const l = s.lead;
  const e = s.elephant;
  const p = s.player;

  // В попрошайничестве спокойствие остаётся высоким, а внимание к таргету падает
  l.attention = clamp(l.attention - LEAD.MUG_ATTN_LOSS * dt, 0, 100);
  e.speed = 0;

  // Одри мягко разворачивается к поясной сумке стажёра
  const toPlayer = Math.atan2(p.y - e.y, p.x - e.x);
  e.heading = moveTowardAngle(e.heading, toPlayer, ELEPHANT_PHYS.TURN_RAD_SEC * 0.8 * dt);

  if (!p.moving) {
    l.mugging.waitTimer += dt;
    if (l.mugging.waitTimer >= LEAD.MUG_WAIT_SEC && !l.mugging.returnedToTarget) {
      l.mugging.returnedToTarget = true;
      openGoodWindow(s, 'mugging_return');
      setHint(
        s,
        'Таранин: «Хобот вернулся на шар таргета — вот теперь мост [Q]!».',
        true,
      );
    }
  } else {
    // Если стажёр суетится/отталкивает — таймер возврата копится медленнее
    l.mugging.waitTimer = Math.max(0, l.mugging.waitTimer - dt * 0.4);
  }
}

function advanceWaypoints(s: State): void {
  const l = s.lead;
  const e = s.elephant;
  if (l.waypointIndex >= LOOP_WAYPOINTS.length) return;

  const wp = LOOP_WAYPOINTS[l.waypointIndex];
  const dEleph = dist(e, wp);
  const dPlayer = dist(s.player, wp);
  if (dEleph <= LEAD.WAYPOINT_REACH_M || (dPlayer <= LEAD.WAYPOINT_REACH_M - 0.6 && dEleph <= 5.0)) {
    l.waypointIndex++;
    if (l.waypointIndex >= LOOP_WAYPOINTS.length) {
      l.phase = 'done';
      l.finishedAt = s.t;
      e.speed = 0;
      pushEvent(s, 'done', 'Учебный малый круг пройден');
      setHint(s, 'Таранин: «Малый круг завершён спокойно. Смотри короткий итог».', true);
    } else {
      const nextWp = LOOP_WAYPOINTS[l.waypointIndex];
      if (l.waypointIndex === 1 && !s.gates.outer) {
        setHint(s, 'Таранин: «Открыть ворота [E] и вывести Одри во двор и на выгул».', false);
      } else {
        setHint(s, `Таранин: «Дальше по коридору — ${nextWp.label.toLowerCase()}».`, false);
      }
    }
  }
}

export function updateHeadAndReach(s: State, dt: number): void {
  const e = s.elephant;
  const p = s.player;
  const l = s.lead;

  let lookTarget: Vec | null = null;
  e.reachPoint = null;

  if (l.phase === 'leading') {
    if (l.mugging.active) {
      if (l.mugging.returnedToTarget && p.held === 'targetStick') {
        lookTarget = getTargetBallPos(s);
        e.reachPoint = lookTarget;
      } else {
        // Тянется хоботом к поясной сумке стажёра
        lookTarget = { x: p.x, y: p.y };
        e.reachPoint = lookTarget;
      }
    } else if (l.resetStage === 'need_target_touch' && p.held === 'targetStick') {
      const ball = getTargetBallPos(s);
      lookTarget = ball;
      if (dist(e, ball) <= LEAD.RED_TARGET_REACH_M) {
        e.reachPoint = ball;
      }
    } else if (s.t < l.distractionReachUntil && l.distractionTargetId) {
      const dObj = s.distractions.find((d) => d.id === l.distractionTargetId);
      if (dObj) {
        lookTarget = { x: dObj.x, y: dObj.y };
        e.reachPoint = lookTarget;
      }
    } else if (p.held === 'targetStick') {
      lookTarget = getTargetBallPos(s);
      if (dist(e, lookTarget) < 2.8) {
        e.reachPoint = lookTarget;
      }
    } else {
      lookTarget = { x: p.x, y: p.y };
    }
  } else if (e.autoTarget) {
    lookTarget = e.autoTarget;
    if ((e.autoAct === 'eat' || e.autoAct === 'drink' || e.autoAct === 'explore' || e.autoAct === 'dust') && dist(e, e.autoTarget) < 2.2) {
      e.reachPoint = e.autoTarget;
    }
  }

  let desiredYaw = 0;
  if (lookTarget) {
    const worldAngle = Math.atan2(lookTarget.y - e.y, lookTarget.x - e.x);
    desiredYaw = clamp(
      angleDiff(e.heading, worldAngle),
      -ELEPHANT_PHYS.HEAD_MAX_YAW,
      ELEPHANT_PHYS.HEAD_MAX_YAW,
    );
  }
  const yawSpeed = 3.2 * dt;
  const diff = desiredYaw - e.headYaw;
  if (Math.abs(diff) <= yawSpeed) {
    e.headYaw = desiredYaw;
  } else {
    e.headYaw += Math.sign(diff) * yawSpeed;
  }
}
