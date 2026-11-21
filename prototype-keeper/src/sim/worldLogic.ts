import { ELEPHANT_PHYS, PLAYER, ROUTINE } from './constants';
import {
  DUST_PIT,
  GATES,
  INSPECTION_ELEPHANT_POS,
  INSPECTION_VET_POS,
  KEEPER_ROUTE,
  MANURE_CONTAINER,
  STALLS,
  TIRE,
  VERA_HOME,
  VERA_ROUTE_TO_EXAM,
} from './facility';
import { dist, rectCenter, resolveWorldCollisions } from './geometry';
import { pushEvent, setHint, updateHeadAndReach } from './lead';
import { clamp, moveTowardAngle, random, range } from './rng';
import type { GateId, NpcPerson, State, Vec } from './types';

function moveNpcToward(
  s: State,
  npc: NpcPerson,
  target: Vec,
  speed: number,
  dt: number,
  stopDist = 0.35,
): boolean {
  const d = dist(npc, target);
  if (d <= stopDist) {
    npc.moving = false;
    return true;
  }
  const angle = Math.atan2(target.y - npc.y, target.x - npc.x);
  npc.facing = moveTowardAngle(npc.facing, angle, 7.0 * dt);
  const stepLen = Math.min(speed * dt, d);
  const next = resolveWorldCollisions(
    { x: npc.x + Math.cos(angle) * stepLen, y: npc.y + Math.sin(angle) * stepLen },
    PLAYER.RADIUS,
    s.gates,
    { blockPool: true },
  );
  const moved = dist(npc, next);
  npc.x = next.x;
  npc.y = next.y;
  npc.moving = moved > 0.005;
  if (npc.moving) {
    npc.walkPhase += moved * 3.4;
  }
  return dist(npc, target) <= stopDist;
}

export function updateNpcs(s: State, dt: number): void {
  // 1) Дмитрий Викторович Таранин — наставник, работает рядом и делится из ведра
  const tar = s.taranin;
  if (s.player.pouch <= 0) {
    tar.taskLabel = 'Несёт ведро с лакомством';
    moveNpcToward(s, tar, s.player, 2.7, dt, 1.4);
  } else if (s.lead.phase === 'leading') {
    tar.taskLabel = 'Сопровождает проводку';
    const rightAngle = s.player.facing + Math.PI / 2;
    const followPos: Vec = {
      x: s.player.x + Math.cos(rightAngle) * 2.5 - Math.cos(s.player.facing) * 1.4,
      y: s.player.y + Math.sin(rightAngle) * 2.5 - Math.sin(s.player.facing) * 1.4,
    };
    const safeTarget = resolveWorldCollisions(followPos, PLAYER.RADIUS, s.gates, {
      blockPool: true,
    });
    if (dist(tar, safeTarget) > 1.2) {
      moveNpcToward(s, tar, safeTarget, 2.55, dt, 1.0);
    } else {
      tar.moving = false;
      tar.facing = Math.atan2(s.elephant.y - tar.y, s.elephant.x - tar.x);
    }
  } else {
    tar.taskLabel = 'Наблюдает у прохода';
    const homePos: Vec = { x: 15.8, y: 28.8 };
    const atHome = moveNpcToward(s, tar, homePos, 2.0, dt, 0.5);
    if (atHome) {
      tar.facing = Math.atan2(s.player.y - tar.y, s.player.x - tar.x);
    }
  }

  // 2) Дежурный кипер — рутина (сено, вода, уборка)
  const kp = s.keeper;
  if (s.t >= kp.waitUntil) {
    const wp = KEEPER_ROUTE[kp.waypointIdx % KEEPER_ROUTE.length];
    kp.taskLabel = wp.task;
    const arrived = moveNpcToward(s, kp, wp, 1.85, dt, 0.45);
    if (arrived) {
      kp.waitUntil = s.t + wp.pauseSec;
      kp.waypointIdx = (kp.waypointIdx + 1) % KEEPER_ROUTE.length;
    }
  } else {
    kp.moving = false;
  }

  // 3) Вера Павловна — врач, раз в день осматривает слониху у стенки (денник 3)
  const vera = s.vera;
  if (!vera.examDoneToday && s.t >= ROUTINE.VERA_VISIT_AT_SEC) {
    if (vera.examStartedAt !== null) {
      vera.moving = false;
      vera.facing = -Math.PI / 2;
      vera.taskLabel = 'Осмотр Одри у стенки';
      if (s.t - vera.examStartedAt >= ROUTINE.VERA_EXAM_DUR_SEC) {
        vera.examDoneToday = true;
        vera.examStartedAt = null;
        vera.waypointIdx = VERA_ROUTE_TO_EXAM.length - 1;
        vera.taskLabel = 'Возвращается в дежурку';
        pushEvent(s, 'exam', 'Вера Павловна завершила дневной осмотр у стенки');
      }
    } else {
      vera.taskLabel = 'Идёт к стенке осмотра';
      const target = VERA_ROUTE_TO_EXAM[Math.min(vera.waypointIdx, VERA_ROUTE_TO_EXAM.length - 1)];
      const arrived = moveNpcToward(s, vera, target, 1.75, dt, 0.4);
      if (arrived) {
        if (vera.waypointIdx < VERA_ROUTE_TO_EXAM.length - 1) {
          vera.waypointIdx++;
        } else if (dist(s.elephant, INSPECTION_ELEPHANT_POS) < 4.5 || s.lead.phase !== 'idle') {
          // Начинает осмотр (или фиксирует готовность у стенки)
          vera.examStartedAt = s.t;
          pushEvent(s, 'exam', 'Вера Павловна проводит осмотр у стенки');
        } else {
          vera.moving = false;
          vera.facing = -Math.PI / 2;
          vera.taskLabel = 'Ждёт Одри у стенки осмотра';
        }
      }
    }
  } else if (vera.examDoneToday) {
    if (dist(vera, VERA_HOME) > 0.6) {
      vera.taskLabel = 'Возвращается в дежурку';
      const idx = Math.max(0, vera.waypointIdx);
      const target = VERA_ROUTE_TO_EXAM[idx];
      if (moveNpcToward(s, vera, target, 1.75, dt, 0.45)) {
        if (vera.waypointIdx > 0) vera.waypointIdx--;
      }
    } else {
      vera.moving = false;
      vera.taskLabel = 'Записывает итоги осмотра';
    }
  } else {
    vera.moving = false;
    vera.taskLabel = 'Готовит журнал осмотра';
  }

  // 4) Станционный кот — живое мелкое отвлечение на выгуле/дворе
  updateCat(s, dt);
}

function updateCat(s: State, dt: number): void {
  const c = s.cat;
  if (s.t >= c.waitUntil) {
    const d = dist(c, c.target);
    if (d < 0.35) {
      c.waitUntil = s.t + range(s, 3.0, 7.0);
      c.target = {
        x: range(s, 11.5, 29.0),
        y: range(s, 5.5, 16.5),
      };
    } else {
      const ang = Math.atan2(c.target.y - c.y, c.target.x - c.x);
      c.facing = moveTowardAngle(c.facing, ang, 6.0 * dt);
      const stepLen = Math.min(1.4 * dt, d);
      c.x += Math.cos(ang) * stepLen;
      c.y += Math.sin(ang) * stepLen;
      c.walkPhase += stepLen * 5.0;
    }
  }
  // Обновляем координаты отвлечения «Кот»
  const catDist = s.distractions.find((x) => x.id === 'cat');
  if (catDist) {
    catDist.x = c.x;
    catDist.y = c.y;
  }
}

/**
 * Автономная жизнь Одри, когда она не на учебной проводке:
 * дремлет стоя, обследует выгул/зал, пылится в яме, тянется к ведру и предметам,
 * подходит к стенке осмотра, когда пришла Вера Павловна.
 */
export function updateElephantAutonomy(s: State, dt: number): void {
  const e = s.elephant;

  // Если Вера Павловна ждёт у стенки осмотра и калитка 3 открыта — Одри подходит на осмотр
  if (
    !s.vera.examDoneToday &&
    dist(s.vera, INSPECTION_VET_POS) < 1.2 &&
    s.gates.stall3 &&
    s.gates.stall1
  ) {
    e.autoAct = 'exam';
    e.autoTarget = INSPECTION_ELEPHANT_POS;
  } else if (s.t >= e.autoUntil || !e.autoTarget) {
    chooseNextAutoAct(s);
  }

  if (e.autoAct === 'nap' || e.autoAct === 'idle') {
    e.speed = 0;
    updateHeadAndReach(s, dt);
    return;
  }

  const target = e.autoTarget;
  if (!target) {
    e.speed = 0;
    updateHeadAndReach(s, dt);
    return;
  }

  const d = dist(e, target);
  if (d > 0.75) {
    const ang = Math.atan2(target.y - e.y, target.x - e.x);
    e.heading = moveTowardAngle(e.heading, ang, ELEPHANT_PHYS.TURN_RAD_SEC * 0.7 * dt);
    const stepLen = Math.min(ELEPHANT_PHYS.SPEED_AMBLE * dt, d);
    const prev = { x: e.x, y: e.y };
    const next = resolveWorldCollisions(
      { x: e.x + Math.cos(ang) * stepLen, y: e.y + Math.sin(ang) * stepLen },
      ELEPHANT_PHYS.RADIUS,
      s.gates,
      { blockPool: true },
    );
    const moved = dist(prev, next);
    e.x = next.x;
    e.y = next.y;
    e.speed = moved / dt;
    e.walkPhase += moved * 2.1;
    // Если упёрлись в закрытую калитку — выберем цель в доступной зоне
    if (moved < 0.004) {
      e.autoUntil = s.t;
    }
  } else {
    e.speed = 0;
    if (e.autoAct === 'dust') {
      e.dustCoat = clamp(e.dustCoat + 0.14 * dt, 0, 1);
    } else if (e.autoAct === 'drink') {
      e.dustCoat = clamp(e.dustCoat - 0.12 * dt, 0, 1);
    }
  }

  updateHeadAndReach(s, dt);
}

function chooseNextAutoAct(s: State): void {
  const e = s.elephant;
  const r = random(s);
  const canGoPaddock = s.gates.outer && s.gates.stall1;

  if (canGoPaddock && r < 0.28) {
    e.autoAct = 'dust';
    e.autoTarget = { x: DUST_PIT.x + range(s, -1.2, 1.2), y: DUST_PIT.y + range(s, -0.8, 0.8) };
    e.autoUntil = s.t + range(s, 7, 12);
    return;
  }
  if (canGoPaddock && r < 0.5) {
    e.autoAct = 'explore';
    e.autoTarget = { x: range(s, 11, 30), y: range(s, 6, 17) };
    e.autoUntil = s.t + range(s, 7, 11);
    return;
  }
  if (r < 0.68) {
    e.autoAct = 'nap';
    e.autoTarget = { x: e.x, y: e.y };
    e.autoUntil = s.t + range(s, 5, 9);
    return;
  }
  if (s.gates.stall1 && r < 0.86) {
    e.autoAct = 'eat';
    e.autoTarget = { x: 13.0, y: 30.8 };
    e.autoUntil = s.t + range(s, 6, 10);
    return;
  }
  if (s.gates.stall1) {
    e.autoAct = 'explore';
    e.autoTarget = { x: TIRE.x + 1.4, y: TIRE.y + 0.8 };
    e.autoUntil = s.t + range(s, 6, 9);
  } else {
    e.autoAct = 'wander';
    e.autoTarget = {
      x: STALLS[0].center.x + range(s, -0.7, 0.7),
      y: STALLS[0].center.y + range(s, -0.8, 0.8),
    };
    e.autoUntil = s.t + range(s, 4, 7);
  }
}

export function updateDungSpawning(s: State): void {
  if (s.t < s.nextDungAt) return;
  s.nextDungAt = s.t + ROUTINE.DUNG_SPAWN_SEC;
  if (s.dung.length >= ROUTINE.DUNG_MAX) return;
  const backAngle = s.elephant.heading + Math.PI;
  const px = s.elephant.x + Math.cos(backAngle) * 1.15;
  const py = s.elephant.y + Math.sin(backAngle) * 1.15;
  s.dung.push({ id: s.nextId++, x: px, y: py });
}

/**
 * Обработка клавиши [E]:
 * 1) Открыть/закрыть ближайшую калитку или ворота
 * 2) Убрать кучу навоза вилами / переложить в тачку / выгрузить в контейнер
 * 3) Взять/положить предмет (таргет, вилы, тачка)
 * 4) Начать учебную проводку, если таргет уже в руках и Одри рядом
 */
export function handleInteractAction(s: State): void {
  const p = s.player;

  // 1) Ворота / калитки
  let nearestGate: { id: GateId; label: string; d: number } | null = null;
  for (const g of GATES) {
    const c = rectCenter(g.rect);
    const d = dist(p, c);
    if (d <= PLAYER.REACH_GATE && (!nearestGate || d < nearestGate.d)) {
      nearestGate = { id: g.id, label: g.label, d };
    }
  }
  if (nearestGate) {
    s.gates[nearestGate.id] = !s.gates[nearestGate.id];
    const openWord = s.gates[nearestGate.id] ? 'открыты' : 'закрыты';
    pushEvent(s, 'gate', `${nearestGate.label}: ${openWord}`);
    return;
  }

  // 2) Уборка навоза вилами и выгрузка тачки в контейнер
  if (p.held === 'pitchfork') {
    if (p.forkLoad === 0) {
      const dungIdx = s.dung.findIndex((dg) => dist(p, dg) <= PLAYER.REACH_DUNG);
      if (dungIdx >= 0) {
        s.dung.splice(dungIdx, 1);
        p.forkLoad = 1;
        pushEvent(s, 'clean', 'Куча навоза подцеплена на вилы');
        return;
      }
    } else {
      // Переложить в тачку или прямо в контейнер
      const barrow = s.items.find((it) => it.kind === 'wheelbarrow');
      if (barrow && dist(p, barrow) <= PLAYER.REACH_ITEM + 0.4) {
        barrow.load++;
        p.forkLoad = 0;
        pushEvent(s, 'clean', `Навоз переложен в тачку (в тачке: ${barrow.load})`);
        return;
      }
      if (dist(p, rectCenter(MANURE_CONTAINER)) <= PLAYER.REACH_CONTAINER) {
        p.forkLoad = 0;
        s.cleanedDung++;
        pushEvent(s, 'clean', 'Навоз сброшен в контейнер');
        return;
      }
    }
  }

  if (p.held === 'wheelbarrow') {
    if (dist(p, rectCenter(MANURE_CONTAINER)) <= PLAYER.REACH_CONTAINER) {
      const barrow = s.items.find((it) => it.id === p.barrowId);
      if (barrow && barrow.load > 0) {
        s.cleanedDung += barrow.load;
        pushEvent(s, 'clean', `Тачка выгружена в контейнер (+${barrow.load})`);
        barrow.load = 0;
        return;
      }
    }
  }

  // 3) Взять предмет рядом (если руки пустые)
  if (!p.held) {
    let bestIdx = -1;
    let bestDist: number = PLAYER.REACH_ITEM;
    for (let i = 0; i < s.items.length; i++) {
      const d = dist(p, s.items[i]);
      if (d <= bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    if (bestIdx >= 0) {
      const item = s.items[bestIdx];
      p.held = item.kind;
      if (item.kind === 'wheelbarrow') {
        p.barrowId = item.id;
      } else {
        s.items.splice(bestIdx, 1);
        p.forkLoad = item.kind === 'pitchfork' ? item.load : 0;
      }
      if (item.kind === 'targetStick') {
        startLeadIfReady(s);
      } else if (item.kind === 'pitchfork') {
        pushEvent(s, 'clean', 'Взяты вилы для уборки');
      } else if (item.kind === 'wheelbarrow') {
        pushEvent(s, 'clean', 'Взята тачка');
      }
      return;
    }
  }

  // 4) Если в руках таргет и рядом Одри (проводка ещё не начата) — начать проводку
  if (p.held === 'targetStick' && s.lead.phase === 'idle' && dist(p, s.elephant) <= PLAYER.REACH_ELEPHANT) {
    startLeadIfReady(s);
    return;
  }

  // 5) Положить предмет на землю
  if (p.held) {
    const dropPos: Vec = {
      x: p.x + Math.cos(p.facing) * 0.7,
      y: p.y + Math.sin(p.facing) * 0.7,
    };
    if (p.held === 'wheelbarrow') {
      const barrow = s.items.find((it) => it.id === p.barrowId);
      if (barrow) {
        barrow.x = dropPos.x;
        barrow.y = dropPos.y;
      }
      p.barrowId = null;
    } else {
      s.items.push({
        id: `${p.held}_${s.nextId++}`,
        kind: p.held,
        x: dropPos.x,
        y: dropPos.y,
        load: p.held === 'pitchfork' ? p.forkLoad : 0,
      });
      p.forkLoad = 0;
    }
    p.held = null;
  }
}

export function startLeadIfReady(s: State): void {
  if (s.lead.phase !== 'idle') return;
  s.lead.phase = 'leading';
  s.lead.startedAt = s.t;
  s.lead.waypointIndex = 0;
  s.lead.distSinceBridge = 0;
  s.elephant.awareUntil = s.t + 6.0;
  pushEvent(s, 'hint', 'Начата учебная проводка Одри по малому кругу');
  setHint(
    s,
    'Таранин: «Таргет у левого плеча. Шаг ровный, мост [Q] каждые несколько метров».',
    true,
  );
}
