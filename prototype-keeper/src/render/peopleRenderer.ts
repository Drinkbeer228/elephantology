import Phaser from 'phaser';
import { SIM } from '../sim/constants';
import { getTargetBallPos } from '../sim/lead';
import type { CatState, NpcPerson, PlayerState, State } from '../sim/types';
import { COL } from './colors';

const PPM = SIM.PPM;

function drawHumanBase(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  facing: number,
  walkPhase: number,
  moving: boolean,
  shirtCol: number,
  opts: {
    hasHat?: boolean;
    hatCol?: number;
    hasPouch?: boolean;
    hasBucket?: boolean;
    coatLong?: boolean;
  } = {},
): void {
  const sx = x * PPM;
  const sy = y * PPM;
  const stride = moving ? Math.sin(walkPhase) * 5.5 : 0;
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 2.0 : 0;
  const side = Math.cos(facing) >= 0 ? 1 : -1;

  // Тень
  g.fillStyle(COL.INK, 0.2);
  g.fillEllipse(sx, sy + 2, 20, 10);

  // Ноги кодом
  g.lineStyle(4, COL.PANTS, 1);
  g.beginPath();
  g.moveTo(sx - 3.5, sy - 11 - bob);
  g.lineTo(sx - 4 + stride * 0.7, sy + 1);
  g.moveTo(sx + 3.5, sy - 11 - bob);
  g.lineTo(sx + 4 - stride * 0.7, sy + 1);
  g.strokePath();

  // Контур обуви
  g.fillStyle(COL.INK, 1);
  g.fillCircle(sx - 4 + stride * 0.7, sy + 1.5, 2.3);
  g.fillCircle(sx + 4 - stride * 0.7, sy + 1.5, 2.3);

  // Торс / куртка / врачебный халат
  const torsoH = opts.coatLong ? 19 : 15;
  g.fillStyle(shirtCol, 1);
  g.lineStyle(1.8, COL.INK, 1);
  g.fillRoundedRect(sx - 7, sy - 25 - bob, 14, torsoH, 4);
  g.strokeRoundedRect(sx - 7, sy - 25 - bob, 14, torsoH, 4);

  // Поясная сумка с лакомством у стажёра
  if (opts.hasPouch) {
    g.fillStyle(COL.OCHRE, 1);
    g.lineStyle(1.4, COL.INK, 1);
    g.fillRoundedRect(sx - 6, sy - 13 - bob, 12, 5, 2);
    g.strokeRoundedRect(sx - 6, sy - 13 - bob, 12, 5, 2);
  }

  // Ведро с лакомством в руке у Таранина
  if (opts.hasBucket) {
    const bx = sx + side * 9;
    const by = sy - 11 - bob;
    g.fillStyle(COL.STEEL_LIGHT, 1);
    g.lineStyle(1.5, COL.INK, 1);
    g.fillRoundedRect(bx - 4, by - 4, 8, 9, 2);
    g.strokeRoundedRect(bx - 4, by - 4, 8, 9, 2);
    g.fillStyle(COL.TERRACOTTA, 1);
    g.fillCircle(bx, by - 4, 2.5);
  }

  // Голова
  g.fillStyle(COL.SKIN, 1);
  g.lineStyle(1.8, COL.INK, 1);
  g.fillCircle(sx, sy - 31 - bob, 6.2);
  g.strokeCircle(sx, sy - 31 - bob, 6.2);

  // Волосы / кепка
  if (opts.hasHat) {
    g.fillStyle(opts.hatCol ?? COL.OCHRE, 1);
    g.fillEllipse(sx, sy - 35 - bob, 13, 5.5);
    g.strokeEllipse(sx, sy - 35 - bob, 13, 5.5);
  } else {
    g.fillStyle(COL.INK, 0.82);
    g.fillEllipse(sx, sy - 35 - bob, 11, 5);
  }

  // Направление взгляда (глаза)
  if (Math.sin(facing) > -0.55) {
    const ex = sx + Math.cos(facing) * 2.5;
    g.fillStyle(COL.INK, 1);
    g.fillCircle(ex - 2, sy - 30.5 - bob, 1.1);
    g.fillCircle(ex + 2, sy - 30.5 - bob, 1.1);
  }
}

export function drawPlayer(g: Phaser.GameObjects.Graphics, state: State): void {
  g.clear();
  const p: PlayerState = state.player;
  const sx = p.x * PPM;
  const sy = p.y * PPM;
  g.setDepth(sy + 2);

  // Волна оклика [F]
  const callAge = state.t - p.lastCallAt;
  if (callAge >= 0 && callAge < 0.8) {
    const k = callAge / 0.8;
    g.lineStyle(2, COL.SAGE, (1 - k) * 0.85);
    g.strokeCircle(sx, sy - 26, 8 + k * 26);
  }

  // Если стажёр держит таргет — рисуем шест и яркий шар на конце
  if (p.held === 'targetStick') {
    const ball = getTargetBallPos(state);
    const bx = ball.x * PPM;
    const by = ball.y * PPM - 14;
    const handX = sx + Math.cos(p.facing - 0.6) * 7;
    const handY = sy - 16;

    g.lineStyle(3, COL.INK, 1);
    g.beginPath();
    g.moveTo(handX, handY);
    g.lineTo(bx, by);
    g.strokePath();

    g.lineStyle(1.6, COL.CREAM, 0.9);
    g.beginPath();
    g.moveTo(handX, handY);
    g.lineTo(bx, by);
    g.strokePath();

    // Шар таргета
    g.fillStyle(COL.TERRACOTTA, 1);
    g.lineStyle(2, COL.INK, 1);
    g.fillCircle(bx, by, 6.2);
    g.strokeCircle(bx, by, 6.2);
    g.fillStyle(COL.CREAM, 0.65);
    g.fillCircle(bx - 1.8, by - 1.8, 1.8);
  }

  drawHumanBase(g, p.x, p.y, p.facing, state.t * (p.running ? 14 : 9), p.moving, COL.PLAYER_SHIRT, {
    hasPouch: true,
    hasHat: true,
    hatCol: COL.SAGE,
  });

  // Вилы в руках
  if (p.held === 'pitchfork') {
    const dx = Math.cos(p.facing);
    const dy = Math.sin(p.facing);
    const x0 = sx + dx * 4;
    const y0 = sy - 15 + dy * 4;
    const x1 = sx + dx * 26;
    const y1 = sy - 10 + dy * 18;
    g.lineStyle(2.5, COL.WOOD_DARK, 1);
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.strokePath();
    // Зубья
    g.lineStyle(2, COL.STEEL_STALL, 1);
    g.strokeCircle(x1, y1, 4.5);
    if (p.forkLoad > 0) {
      g.fillStyle(COL.DUNG, 1);
      g.fillCircle(x1, y1, 5.5);
    }
  }
}

export function drawNpc(
  g: Phaser.GameObjects.Graphics,
  npc: NpcPerson,
  nameTag: Phaser.GameObjects.Text,
): void {
  g.clear();
  const sx = npc.x * PPM;
  const sy = npc.y * PPM;
  g.setDepth(sy + 1);

  if (npc.id === 'taranin') {
    drawHumanBase(g, npc.x, npc.y, npc.facing, npc.walkPhase, npc.moving, COL.TARANIN_SHIRT, {
      hasHat: true,
      hatCol: COL.WOOD_DARK,
      hasBucket: true,
    });
    nameTag.setText('Д. В. Таранин');
  } else if (npc.id === 'keeper') {
    drawHumanBase(g, npc.x, npc.y, npc.facing, npc.walkPhase, npc.moving, COL.KEEPER_SHIRT, {
      hasHat: true,
      hatCol: COL.SAGE,
    });
    nameTag.setText('Кипер');
  } else {
    drawHumanBase(g, npc.x, npc.y, npc.facing, npc.walkPhase, npc.moving, COL.VERA_COAT, {
      coatLong: true,
    });
    nameTag.setText('Вера Павловна');
  }

  nameTag.setPosition(sx, sy - 44);
  nameTag.setDepth(sy + 10);
}

export function drawCat(g: Phaser.GameObjects.Graphics, cat: CatState): void {
  g.clear();
  const sx = cat.x * PPM;
  const sy = cat.y * PPM;
  g.setDepth(sy);
  const dx = Math.cos(cat.facing);

  g.fillStyle(COL.INK, 0.18);
  g.fillEllipse(sx, sy + 2, 14, 6);

  // Хвост
  g.lineStyle(2.2, COL.CAT, 1);
  g.beginPath();
  g.moveTo(sx - dx * 6, sy - 4);
  g.lineTo(sx - dx * 11, sy - 11);
  g.strokePath();

  // Тело и голова
  g.fillStyle(COL.CAT, 1);
  g.lineStyle(1.5, COL.INK, 1);
  g.fillEllipse(sx, sy - 4, 13, 8);
  g.strokeEllipse(sx, sy - 4, 13, 8);
  g.fillCircle(sx + dx * 6, sy - 7, 4.2);
  g.strokeCircle(sx + dx * 6, sy - 7, 4.2);
}
