import Phaser from 'phaser';
import { poseForCalm } from '../sim/calm';
import { ELEPHANT_PHYS, SIM } from '../sim/constants';
import { clamp } from '../sim/rng';
import type { State } from '../sim/types';
import { COL } from './colors';

const PPM = SIM.PPM;

interface ViewAngles {
  dirIdx: number; // 0..7
  viewMode: 'front' | 'frontDiag' | 'side' | 'backDiag' | 'back';
  flipX: number; // 1 или -1 (4 ракурса + зеркало)
}

/**
 * Раскладывает угол корпуса (0 = восток, PI/2 = юг) в 8 направлений:
 * 4 базовых ракурса + горизонтальное зеркалирование.
 */
function resolveEightDir(heading: number): ViewAngles {
  let a = heading % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  const dirIdx = Math.round(a / (Math.PI / 4)) % 8;
  // 0: E, 1: SE, 2: S, 3: SW, 4: W, 5: NW, 6: N, 7: NE
  switch (dirIdx) {
    case 2:
      return { dirIdx, viewMode: 'front', flipX: 1 };
    case 1:
      return { dirIdx, viewMode: 'frontDiag', flipX: 1 };
    case 3:
      return { dirIdx, viewMode: 'frontDiag', flipX: -1 };
    case 0:
      return { dirIdx, viewMode: 'side', flipX: 1 };
    case 4:
      return { dirIdx, viewMode: 'side', flipX: -1 };
    case 7:
      return { dirIdx, viewMode: 'backDiag', flipX: 1 };
    case 5:
      return { dirIdx, viewMode: 'backDiag', flipX: -1 };
    default:
      return { dirIdx, viewMode: 'back', flipX: 1 };
  }
}

function blendColor(c1: number, c2: number, t: number): number {
  const k = clamp(t, 0, 1);
  const r1 = (c1 >> 16) & 0xff;
  const g1 = (c1 >> 8) & 0xff;
  const b1 = c1 & 0xff;
  const r2 = (c2 >> 16) & 0xff;
  const g2 = (c2 >> 8) & 0xff;
  const b2 = c2 & 0xff;
  const r = Math.round(r1 + (r2 - r1) * k);
  const g = Math.round(g1 + (g2 - g1) * k);
  const b = Math.round(b1 + (b2 - b1) * k);
  return (r << 16) | (g << 8) | b;
}

/**
 * Составной процедурный рендер слонихи Одри (без покадровых спрайтов):
 * корпус (8 направлений = 4 ракурса + зеркало), 4 ноги с циклом шага,
 * голова (±50°), 2 независимых уха, 7-сегментный хобот с ограничением угла, хвост.
 * Стыки без швов: шея под контуром головы, основание ушей перекрыто плечом/головой,
 * хобот выходит из-под лба.
 */
export function drawElephant(
  g: Phaser.GameObjects.Graphics,
  state: State,
  labelObj: Phaser.GameObjects.Text,
): void {
  g.clear();
  const e = state.elephant;
  const l = state.lead;
  const pose = poseForCalm(l.calm, { reaching: e.reachPoint !== null });

  const sx = e.x * PPM;
  const sy = e.y * PPM;
  g.setDepth(sy + 4);

  const view = resolveEightDir(e.heading);
  const fx = view.flipX;
  const hideCol = blendColor(COL.ELEPHANT_HIDE, COL.ELEPHANT_DUST, e.dustCoat * 0.55);
  const darkCol = blendColor(COL.ELEPHANT_DARK, COL.ELEPHANT_DUST, e.dustCoat * 0.35);
  const lightCol = blendColor(COL.ELEPHANT_LIGHT, COL.ELEPHANT_DUST, e.dustCoat * 0.45);

  const cosH = Math.cos(e.heading);
  const sinH = Math.sin(e.heading);
  const headWorldAngle = e.heading + e.headYaw;

  // Дыхание и шаг
  const breathe = Math.sin(state.t * (pose.zone === 'red' ? 5.2 : 1.9)) * 1.4;
  const walkAmp = e.speed > 0.08 ? 1 : 0;
  const lungeOffset = e.lungeTimer > 0 ? Math.sin((e.lungeTimer / 0.65) * Math.PI) * 7 : 0;

  // 1) Тень на земле
  g.fillStyle(COL.INK, 0.22);
  g.fillEllipse(sx, sy + 6, 72, 34);

  // Вспышка моста / поощрения (если только что дали Q)
  const treatAge = state.t - e.lastTreatAt;
  if (treatAge >= 0 && treatAge < 0.75) {
    const k = treatAge / 0.75;
    g.lineStyle(3, COL.SAGE, (1 - k) * 0.85);
    g.strokeCircle(sx, sy - 10, 26 + k * 28);
  }

  // Геометрия корпуса по ракурсу (в локальных экранных смещениях от sx, sy)
  const isSide = view.viewMode === 'side';
  const isDiag = view.viewMode === 'frontDiag' || view.viewMode === 'backDiag';
  const isBack = view.viewMode === 'back' || view.viewMode === 'backDiag';

  const bodyW = isSide ? 66 : isDiag ? 58 : 48;
  const bodyH = isSide ? 42 : isDiag ? 42 : 44;
  const archLift = pose.backArch * 6; // выгнутая спина в красной зоне
  const bodyY = sy - 26 - archLift * 0.5 + breathe * 0.4;
  const bodyX = sx + cosH * lungeOffset;

  // Координаты 4 ног (задние и передние)
  const legSwing1 = Math.sin(e.walkPhase) * 6.5 * walkAmp;
  const legSwing2 = Math.sin(e.walkPhase + Math.PI) * 6.5 * walkAmp;
  const legLift1 = Math.max(0, Math.cos(e.walkPhase)) * 4.0 * walkAmp;
  const legLift2 = Math.max(0, Math.cos(e.walkPhase + Math.PI)) * 4.0 * walkAmp;

  const drawLeg = (lx: number, ly: number, lift: number, darker: boolean) => {
    const footY = ly - lift;
    g.fillStyle(darker ? darkCol : hideCol, 1);
    g.lineStyle(2, COL.INK, 1);
    g.fillRoundedRect(lx - 7, footY - 22, 14, 24, 5);
    g.strokeRoundedRect(lx - 7, footY - 22, 14, 24, 5);
    // Ногти
    g.fillStyle(COL.CREAM, 0.75);
    g.fillCircle(lx - 3, footY, 1.8);
    g.fillCircle(lx + 1, footY + 0.5, 1.8);
    g.fillCircle(lx + 4, footY - 0.5, 1.5);
  };

  // Смещение головы и крупа в 3/4 проекции
  const headBaseX = bodyX + cosH * (isSide ? 24 : isDiag ? 18 : 6);
  const headBaseY =
    bodyY + sinH * (isSide ? 5 : 13) - 6 - pose.headLift * 10 + breathe * 0.6;
  const rumpX = bodyX - cosH * (isSide ? 26 : isDiag ? 19 : 5);
  const rumpY = bodyY - sinH * (isSide ? 4 : 12) + 2;

  // Расчёт ушей (левое и правое — независимые фазы)
  const earFlapL =
    pose.ears === 'flap'
      ? Math.sin(state.t * 2.3) * 0.28 + 0.15
      : pose.ears === 'stiff90'
        ? 0.98
        : 0.78 + Math.sin(state.t * 14) * 0.06;
  const earFlapR =
    pose.ears === 'flap'
      ? Math.sin(state.t * 2.3 + 0.55) * 0.28 + 0.15
      : pose.ears === 'stiff90'
        ? 0.98
        : 0.78 - Math.sin(state.t * 14) * 0.06;

  // Хвост (3-точечная кривая + кисточка)
  const drawTail = () => {
    const tailSway =
      pose.tail === 'sway'
        ? Math.sin(state.t * 2.8) * 5
        : pose.tail === 'still'
          ? 0
          : Math.sin(state.t * 9) * 2;
    const tailLift = pose.tail === 'raised' ? -20 : 12;
    const tx0 = rumpX;
    const ty0 = rumpY - 4;
    const tx1 = tx0 - cosH * 10 + tailSway * 0.5;
    const ty1 = ty0 + tailLift * 0.5;
    const tx2 = tx0 - cosH * (pose.tail === 'raised' ? 18 : 13) + tailSway;
    const ty2 = ty0 + tailLift;

    g.lineStyle(4, COL.INK, 1);
    g.beginPath();
    g.moveTo(tx0, ty0);
    g.lineTo(tx1, ty1);
    g.lineTo(tx2, ty2);
    g.strokePath();
    g.lineStyle(2.2, darkCol, 1);
    g.beginPath();
    g.moveTo(tx0, ty0);
    g.lineTo(tx1, ty1);
    g.lineTo(tx2, ty2);
    g.strokePath();
    // Кисточка хвоста
    g.fillStyle(COL.INK, 1);
    g.fillEllipse(tx2, ty2, 6, 8);
  };

  // Отрисовка одного уха (перекрывается головой/плечом без швов)
  const drawEar = (side: -1 | 1, spread: number, behind: boolean) => {
    const perpX = -Math.sin(headWorldAngle) * side;
    const perpY = Math.cos(headWorldAngle) * side * 0.55;
    const rootX = headBaseX + perpX * 10;
    const rootY = headBaseY - 2 + perpY * 6;
    const earLen = 17 + spread * 10;
    const earW = 14 + spread * 4;
    const tipX = rootX + perpX * (8 + spread * 14) - Math.cos(headWorldAngle) * (6 - spread * 4);
    const tipY =
      rootY +
      perpY * (6 + spread * 8) +
      (pose.ears === 'tense' ? -6 : pose.ears === 'stiff90' ? -2 : 5);

    const earColor = behind ? darkCol : hideCol;
    g.fillStyle(earColor, 1);
    g.lineStyle(2, COL.INK, 1);
    g.beginPath();
    g.moveTo(rootX, rootY - 7);
    g.lineTo(tipX, tipY - earLen * 0.45);
    g.lineTo(tipX + perpX * 4, tipY + earLen * 0.35);
    g.lineTo(rootX, rootY + 9);
    g.closePath();
    g.fillPath();
    g.strokePath();

    // Внутренний мягкий блик уха (при расправленных ушах)
    if (!behind && spread > 0.35) {
      g.fillStyle(COL.ELEPHANT_EAR_INNER, 0.35);
      g.fillEllipse((rootX + tipX) * 0.5, (rootY + tipY) * 0.5, earW * 0.42, earLen * 0.42);
    }
  };

  // 7-сегментный хобот с ограничением угла на каждом суставе
  const drawTrunk = () => {
    const segCount = ELEPHANT_PHYS.TRUNK_SEGMENTS;
    const maxAngle = ELEPHANT_PHYS.TRUNK_MAX_SEG_ANGLE;
    const baseLen = 4.6;

    // Старт из-под лба (без шва)
    const startX = headBaseX + Math.cos(headWorldAngle) * 11;
    const startY = headBaseY + Math.sin(headWorldAngle) * 5 + 3;

    // Целевое направление в экранных координатах
    const dirScreenX = Math.cos(headWorldAngle);
    const dirScreenY = Math.sin(headWorldAngle) * 0.55;

    const pts: { x: number; y: number; r: number }[] = [{ x: startX, y: startY, r: 6.2 }];

    let curAng = Math.atan2(dirScreenY + 0.6, dirScreenX);
    if (pose.trunk === 'periscope') {
      curAng = Math.atan2(dirScreenY * 0.4 - 0.12, dirScreenX);
    } else if (pose.trunk === 'curl') {
      curAng = Math.atan2(0.9, dirScreenX * 0.4);
    } else if (pose.trunk === 'reach' && e.reachPoint) {
      curAng = Math.atan2(e.reachPoint.y * PPM - 10 - startY, e.reachPoint.x * PPM - startX);
    }

    let x = startX;
    let y = startY;

    for (let i = 1; i <= segCount; i++) {
      const k = i / segCount;
      let delta = 0;

      if (pose.trunk === 'free') {
        // Свободная мягкая петля с лёгким покачиванием
        const sway = Math.sin(state.t * 2.1 + k * 2.2) * 0.14;
        delta = (k < 0.55 ? 0.22 : -0.26) * (dirScreenX >= 0 ? 1 : -1) + sway;
      } else if (pose.trunk === 'periscope') {
        // Горизонтальный «перископ» вперёд и чуть вверх на кончике
        delta = (k > 0.6 ? -0.18 : 0.04) * (dirScreenX >= 0 ? 1 : -1);
      } else if (pose.trunk === 'curl') {
        // Поджат под нижнюю челюсть (стресс)
        delta = 0.42 * (dirScreenX >= 0 ? 1 : -1);
      } else if (pose.trunk === 'reach' && e.reachPoint) {
        const tx = e.reachPoint.x * PPM;
        const ty = e.reachPoint.y * PPM - 8;
        const want = Math.atan2(ty - y, tx - x);
        let diff = want - curAng;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        delta = diff;
      }

      delta = clamp(delta, -maxAngle, maxAngle);
      curAng += delta;
      const segLen = pose.trunk === 'curl' ? baseLen * 0.72 : baseLen * (pose.trunk === 'reach' ? 1.12 : 0.95);
      x += Math.cos(curAng) * segLen;
      y += Math.sin(curAng) * segLen;
      pts.push({ x, y, r: 6.0 - k * 3.1 });
    }

    // Сначала внешний контур (бесшовный силуэт), затем тело хобота
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      g.lineStyle(a.r * 2 + 3.6, COL.INK, 1);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.strokePath();
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      g.lineStyle(a.r * 2, hideCol, 1);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.strokePath();
    }
    // Складки на хоботе
    g.lineStyle(1.1, darkCol, 0.55);
    for (let i = 1; i < pts.length - 1; i += 2) {
      g.strokeCircle(pts[i].x, pts[i].y, pts[i].r * 0.55);
    }
  };

  // Отрисовка головы (перекрывает шею и основания ушей)
  const drawHeadAndFace = () => {
    // Соединительная шея — прячется под общим контуром корпуса и головы
    g.fillStyle(hideCol, 1);
    g.fillEllipse((bodyX + headBaseX) * 0.5, (bodyY + headBaseY) * 0.5, 28, 24);

    // Дальнее ухо
    drawEar(-1, earFlapL, true);

    // Череп / купол лба
    g.fillStyle(hideCol, 1);
    g.lineStyle(2.2, COL.INK, 1);
    g.fillEllipse(headBaseX, headBaseY - 2, 30, 27);
    g.strokeEllipse(headBaseX, headBaseY - 2, 30, 27);

    // Светлый блик на лбу
    g.fillStyle(lightCol, 0.55);
    g.fillEllipse(headBaseX - 2, headBaseY - 8, 16, 10);

    // Ближнее ухо (основание перекрыто боковой линией головы)
    drawEar(1, earFlapR, false);

    // Перекрывающая накладка лба, прячущая стык ушей и начала хобота
    g.fillStyle(hideCol, 1);
    g.fillEllipse(headBaseX + Math.cos(headWorldAngle) * 4, headBaseY, 22, 19);

    // Глаза (если не смотрит строго спиной)
    if (!isBack) {
      const eyeOffX = Math.cos(headWorldAngle) * 7 + fx * 3;
      const eyeOffY = Math.sin(headWorldAngle) * 2 - 2;
      g.fillStyle(COL.INK, 1);
      g.fillCircle(headBaseX + eyeOffX, headBaseY + eyeOffY, 2.2);
      if (view.viewMode === 'front') {
        g.fillCircle(headBaseX - 6, headBaseY + eyeOffY, 2.2);
      }
      // Маленькие бивни-коротышки молодой слонихи
      g.fillStyle(COL.CREAM, 1);
      g.lineStyle(1.3, COL.INK, 1);
      const tx = headBaseX + Math.cos(headWorldAngle) * 11;
      const ty = headBaseY + 6;
      g.fillTriangle(tx - 3, ty, tx + 2, ty, tx + Math.cos(headWorldAngle) * 5, ty + 6);
      g.strokeTriangle(tx - 3, ty, tx + 2, ty, tx + Math.cos(headWorldAngle) * 5, ty + 6);
    }

    // Хобот из-под лба
    if (!isBack) {
      drawTrunk();
    }
  };

  // --- ПОРЯДОК СЛОЁВ ПО РАКУРСУ ---
  const backLegSpread = isSide ? 18 : 13;
  const frontLegSpread = isSide ? 16 : 12;

  // 1) Дальние ноги
  drawLeg(bodyX - fx * backLegSpread + legSwing2 * 0.6, sy + 1, legLift2, true);
  drawLeg(bodyX + fx * frontLegSpread + legSwing1 * 0.6, sy + 1, legLift1, true);

  // Если смотрит на север (спиной), голова и хобот частично за корпусом
  if (isBack) {
    drawTrunk();
    drawHeadAndFace();
  }

  // Хвост позади корпуса, если не вид со спины
  if (!isBack) {
    drawTail();
  }

  // 2) Основной корпус (с выгибом спины в красной зоне)
  g.fillStyle(hideCol, 1);
  g.lineStyle(2.4, COL.INK, 1);
  g.fillEllipse(bodyX, bodyY, bodyW, bodyH);
  g.strokeEllipse(bodyX, bodyY, bodyW, bodyH);

  // Выгнутая холка/спина в красной зоне
  if (pose.backArch > 0.2) {
    g.fillStyle(hideCol, 1);
    g.lineStyle(2.2, COL.INK, 1);
    g.fillEllipse(bodyX - cosH * 4, bodyY - 12 * pose.backArch, bodyW * 0.62, 18);
    g.strokeEllipse(bodyX - cosH * 4, bodyY - 12 * pose.backArch, bodyW * 0.62, 18);
  }

  // Блик на спине и пылевой налёт
  g.fillStyle(lightCol, 0.45);
  g.fillEllipse(bodyX, bodyY - 9 - archLift * 0.3, bodyW * 0.66, bodyH * 0.36);

  // 3) Ближние ноги (перекрывают нижний контур живота)
  drawLeg(bodyX - fx * (backLegSpread - 4) + legSwing1, sy + 7, legLift1, false);
  drawLeg(bodyX + fx * (frontLegSpread - 4) + legSwing2, sy + 7, legLift2, false);

  // 4) Голова, уши, хобот (если смотрит на юг/восток/запад) или хвост поверх крупа (если спиной)
  if (!isBack) {
    drawHeadAndFace();
  } else {
    drawTail();
  }

  // 5) Необязательная тонкая полоска спокойствия над слонихой (выключается в HUD)
  if (state.showCalmBar) {
    const barW = 54;
    const barH = 6;
    const bx = sx - barW / 2;
    const by = bodyY - 38;
    const barColor =
      pose.zone === 'green' ? COL.SAGE : pose.zone === 'yellow' ? COL.OCHRE : COL.TERRACOTTA;

    g.fillStyle(COL.CREAM, 0.92);
    g.lineStyle(1.5, COL.INK, 1);
    g.fillRoundedRect(bx - 2, by - 2, barW + 4, barH + 4, 3);
    g.strokeRoundedRect(bx - 2, by - 2, barW + 4, barH + 4, 3);
    g.fillStyle(barColor, 1);
    g.fillRoundedRect(bx, by, Math.max(2, (barW * l.calm) / 100), barH, 2);

    labelObj.setVisible(true);
    labelObj.setText(`${e.name} · ${pose.label}`);
    labelObj.setPosition(sx, by - 12);
    labelObj.setDepth(sy + 12);
  } else {
    labelObj.setVisible(false);
  }
}
