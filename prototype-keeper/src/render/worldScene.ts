import Phaser from 'phaser';
import { LEAD, SIM } from '../sim/constants';
import {
  APPLE_TREES,
  BARN,
  BEDDING,
  CORRIDOR_POLYLINE,
  DUST_PIT,
  GATES,
  H,
  INSPECTION_WALL,
  LOOP_WAYPOINTS,
  MANURE_CONTAINER,
  PADDOCK,
  POOL,
  ROOMS,
  STALLS,
  STATIC_SOLIDS,
  TIRE,
  W,
  YARDS,
  isInsideBarnOrRooms,
} from '../sim/facility';
import type { State, Vec } from '../sim/types';
import { COL } from './colors';
import { drawElephant } from './elephantRenderer';
import { drawCat, drawNpc, drawPlayer } from './peopleRenderer';

const PPM = SIM.PPM;
const FACE_SCALE = 14; // высота фасада стены (px на метр высоты)

export interface WorldSceneHooks {
  getState: () => State;
  onPointerTarget: (worldPos: Vec | null) => void;
}

/**
 * Слой Phaser-рендера: только читает State и рисует мир в проекции 3/4 (32 px/м).
 * Не принимает игровых решений и не изменяет State.
 */
export class WorldScene extends Phaser.Scene {
  private hooks: WorldSceneHooks;
  private elephantGfx!: Phaser.GameObjects.Graphics;
  private elephantLabel!: Phaser.GameObjects.Text;
  private playerGfx!: Phaser.GameObjects.Graphics;
  private taraninGfx!: Phaser.GameObjects.Graphics;
  private keeperGfx!: Phaser.GameObjects.Graphics;
  private veraGfx!: Phaser.GameObjects.Graphics;
  private catGfx!: Phaser.GameObjects.Graphics;
  private taraninTag!: Phaser.GameObjects.Text;
  private keeperTag!: Phaser.GameObjects.Text;
  private veraTag!: Phaser.GameObjects.Text;

  private dynamicWorldGfx!: Phaser.GameObjects.Graphics;
  private waterRippleGfx!: Phaser.GameObjects.Graphics;
  private gatesGfx!: Phaser.GameObjects.Graphics;
  private roofContainer!: Phaser.GameObjects.Container;
  private roofAlpha = 0.08;
  private pointerDown = false;

  constructor(hooks: WorldSceneHooks) {
    super('WorldScene');
    this.hooks = hooks;
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#E8E4DA');
    this.cameras.main.setBounds(0, 0, W * PPM, H * PPM);

    this.drawStaticGround();
    this.drawStaticArchitecture();
    this.drawTrees();
    this.createRoofOverlay();

    this.waterRippleGfx = this.add.graphics().setDepth(3);
    this.gatesGfx = this.add.graphics().setDepth(20 * PPM + 12);
    this.dynamicWorldGfx = this.add.graphics().setDepth(15);

    this.elephantGfx = this.add.graphics();
    this.playerGfx = this.add.graphics();
    this.taraninGfx = this.add.graphics();
    this.keeperGfx = this.add.graphics();
    this.veraGfx = this.add.graphics();
    this.catGfx = this.add.graphics();

    const tagStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#2C302E',
      backgroundColor: '#F4F1EACC',
      padding: { x: 5, y: 2 },
    };

    this.elephantLabel = this.add.text(0, 0, '', tagStyle).setOrigin(0.5, 0.5).setVisible(false);
    this.taraninTag = this.add.text(0, 0, '', tagStyle).setOrigin(0.5, 0.5);
    this.keeperTag = this.add.text(0, 0, '', tagStyle).setOrigin(0.5, 0.5);
    this.veraTag = this.add.text(0, 0, '', tagStyle).setOrigin(0.5, 0.5);

    // Касание/клик по земле для движения на телефоне и мышью
    this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
      this.pointerDown = true;
      this.hooks.onPointerTarget({ x: ptr.worldX / PPM, y: ptr.worldY / PPM });
    });
    this.input.on('pointermove', (ptr: Phaser.Input.Pointer) => {
      if (this.pointerDown) {
        this.hooks.onPointerTarget({ x: ptr.worldX / PPM, y: ptr.worldY / PPM });
      }
    });
    this.input.on('pointerup', () => {
      this.pointerDown = false;
    });

    // Начальная позиция камеры на стажёре
    const st = this.hooks.getState();
    this.cameras.main.centerOn(st.player.x * PPM, st.player.y * PPM);
  }

  private drawStaticGround(): void {
    const g = this.add.graphics().setDepth(0);

    // Внешний фон станции
    g.fillStyle(COL.SAND, 1);
    g.fillRect(0, 0, W * PPM, H * PPM);

    // Выгул (уличная трава и земля)
    g.fillStyle(COL.GRASS_BASE, 1);
    g.fillRect(PADDOCK.x0 * PPM, PADDOCK.y0 * PPM, (PADDOCK.x1 - PADDOCK.x0) * PPM, (PADDOCK.y1 - PADDOCK.y0) * PPM);

    // Островки травы на выгуле (детерминированные позиции)
    g.fillStyle(COL.GRASS_PATCH, 0.65);
    const patches = [
      [5.5, 5.2, 110, 62],
      [19.5, 4.2, 140, 68],
      [33.5, 4.5, 130, 58],
      [42.2, 14.8, 120, 74],
      [21.4, 11.2, 150, 76],
      [11.8, 16.5, 110, 52],
    ];
    for (const [px, py, rw, rh] of patches) {
      g.fillEllipse(px * PPM, py * PPM, rw, rh);
    }

    // Дворы и дорожки
    for (const y of YARDS) {
      const c = y.floor === 'gravel' ? COL.GRAVEL_FLOOR : COL.CONCRETE_FLOOR;
      g.fillStyle(c, 1);
      g.fillRect(
        y.rect.x0 * PPM,
        y.rect.y0 * PPM,
        (y.rect.x1 - y.rect.x0) * PPM,
        (y.rect.y1 - y.rect.y0) * PPM,
      );
    }

    // Помещения (дежурка, кормокухня, инвентарная, сенник)
    for (const r of ROOMS) {
      const c =
        r.floor === 'tile'
          ? COL.TILE_FLOOR
          : r.floor === 'concrete'
            ? COL.CONCRETE_FLOOR
            : COL.SCREED_FLOOR;
      g.fillStyle(c, 1);
      g.fillRect(
        r.rect.x0 * PPM,
        r.rect.y0 * PPM,
        (r.rect.x1 - r.rect.x0) * PPM,
        (r.rect.y1 - r.rect.y0) * PPM,
      );
      if (r.floor === 'tile') {
        g.lineStyle(1, COL.INK, 0.08);
        for (let tx = r.rect.x0; tx <= r.rect.x1; tx += 1) {
          g.lineBetween(tx * PPM, r.rect.y0 * PPM, tx * PPM, r.rect.y1 * PPM);
        }
        for (let ty = r.rect.y0; ty <= r.rect.y1; ty += 1) {
          g.lineBetween(r.rect.x0 * PPM, ty * PPM, r.rect.x1 * PPM, ty * PPM);
        }
      }
      this.add
        .text(((r.rect.x0 + r.rect.x1) / 2) * PPM, (r.rect.y0 + 1.1) * PPM, r.label, {
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#5A605D',
        })
        .setOrigin(0.5, 0.5)
        .setDepth(2);
    }

    // Общий зал слоновника
    g.fillStyle(COL.BARN_FLOOR, 1);
    g.fillRect(
      BARN.x0 * PPM,
      BARN.y0 * PPM,
      (BARN.x1 - BARN.x0) * PPM,
      (BARN.y1 - BARN.y0) * PPM,
    );

    // Песчано-соломенная подстилка в северной половине зала и денниках
    g.fillStyle(COL.BEDDING, 1);
    g.fillRect(
      BEDDING.x0 * PPM,
      BEDDING.y0 * PPM,
      (BEDDING.x1 - BEDDING.x0) * PPM,
      (BEDDING.y1 - BEDDING.y0) * PPM,
    );
    g.lineStyle(1.5, COL.BEDDING_STRAW, 0.7);
    for (let i = 0; i < 48; i++) {
      const sx = (BEDDING.x0 + 0.6 + ((i * 3.7) % 18.8)) * PPM;
      const sy = (BEDDING.y0 + 0.5 + ((i * 2.3) % 5.8)) * PPM;
      g.lineBetween(sx, sy, sx + 9, sy + (i % 2 === 0 ? 3 : -2));
    }

    // Подписи денников на полу
    for (const st of STALLS) {
      this.add
        .text(st.center.x * PPM, (st.rect.y0 + 0.75) * PPM, st.name, {
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#6B5B45',
        })
        .setOrigin(0.5, 0.5)
        .setDepth(2);
    }

    // Пылевая яма на выгуле
    g.fillStyle(COL.DUST_RIM, 1);
    g.fillEllipse(DUST_PIT.x * PPM, DUST_PIT.y * PPM, DUST_PIT.rx * 2 * PPM + 12, DUST_PIT.ry * 2 * PPM + 10);
    g.fillStyle(COL.DUST_PIT, 1);
    g.fillEllipse(DUST_PIT.x * PPM, DUST_PIT.y * PPM, DUST_PIT.rx * 2 * PPM, DUST_PIT.ry * 2 * PPM);
    this.add
      .text(DUST_PIT.x * PPM, DUST_PIT.y * PPM, 'Пылевая яма', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '11px',
        color: '#5C4A33',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(2);

    // Бассейн на выгуле
    g.fillStyle(COL.WALL_FACE, 1);
    g.fillEllipse(POOL.x * PPM, POOL.y * PPM, POOL.rx * 2 * PPM + 14, POOL.ry * 2 * PPM + 12);
    g.fillStyle(COL.WATER_SHALLOW, 1);
    g.fillEllipse(POOL.x * PPM, POOL.y * PPM, POOL.rx * 2 * PPM, POOL.ry * 2 * PPM);
    g.fillStyle(COL.WATER_DEEP, 1);
    g.fillEllipse(POOL.x * PPM, POOL.y * PPM + 4, POOL.rx * 1.65 * PPM, POOL.ry * 1.55 * PPM);
    this.add
      .text(POOL.x * PPM, (POOL.y - POOL.ry - 0.55) * PPM, 'Бассейн', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#2E5A44',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(2);

    // Протоптанная тропа коридора учебного малого круга
    g.lineStyle(LEAD.CORRIDOR_HALF_W * 1.35 * PPM, COL.EARTH_PATH, 0.42);
    g.beginPath();
    CORRIDOR_POLYLINE.forEach((pt, idx) => {
      if (idx === 0) g.moveTo(pt.x * PPM, pt.y * PPM);
      else g.lineTo(pt.x * PPM, pt.y * PPM);
    });
    g.strokePath();

    // Пунктирная ось коридора
    g.lineStyle(2, COL.OCHRE, 0.25);
    g.beginPath();
    CORRIDOR_POLYLINE.forEach((pt, idx) => {
      if (idx === 0) g.moveTo(pt.x * PPM, pt.y * PPM);
      else g.lineTo(pt.x * PPM, pt.y * PPM);
    });
    g.strokePath();

    // Шина-игрушка в западной части зала
    g.fillStyle(COL.INK, 0.85);
    g.fillCircle(TIRE.x * PPM, TIRE.y * PPM, TIRE.r * PPM);
    g.fillStyle(COL.BEDDING, 1);
    g.fillCircle(TIRE.x * PPM, TIRE.y * PPM, TIRE.r * PPM * 0.45);
  }

  private drawStaticArchitecture(): void {
    // Каждый объект стены/мебели рисуется на своём слое глубины по y1 (сортировка по Y)
    for (const s of STATIC_SOLIDS) {
      const r = s.rect;
      const g = this.add.graphics();
      const x = r.x0 * PPM;
      const y = r.y0 * PPM;
      const w = (r.x1 - r.x0) * PPM;
      const h = (r.y1 - r.y0) * PPM;
      const elev = s.height * FACE_SCALE;
      g.setDepth(r.y1 * PPM);

      if (s.kind === 'wall') {
        // Тень на полу
        g.fillStyle(COL.INK, 0.14);
        g.fillRect(x, y + h, w, 6);
        // Южный фасад стены
        g.fillStyle(COL.WALL_FACE, 1);
        g.fillRect(x, y + h - elev, w, elev);
        // Верхняя грань
        g.fillStyle(COL.WALL_TOP, 1);
        g.fillRect(x, y - elev, w, h);
        // Контур
        g.lineStyle(1.6, COL.INK, 0.9);
        g.strokeRect(x, y - elev, w, h);
        g.strokeRect(x, y + h - elev, w, elev);
      } else if (s.kind === 'fence') {
        g.fillStyle(COL.FENCE_RAIL, 1);
        g.fillRect(x, y - elev * 0.65, w, h + elev * 0.65);
        g.lineStyle(1.5, COL.INK, 0.85);
        g.strokeRect(x, y - elev * 0.65, w, h + elev * 0.65);
        // Столбы ограды
        g.fillStyle(COL.FENCE_POST, 1);
        if (w >= h) {
          for (let px = x; px <= x + w; px += PPM * 2.5) {
            g.fillRect(px - 3, y - elev * 0.8, 6, elev * 0.85 + h);
          }
        } else {
          for (let py = y; py <= y + h; py += PPM * 2.5) {
            g.fillRect(x - 1, py - elev * 0.7, w + 2, 7);
          }
        }
      } else if (s.kind === 'stall') {
        // Стальные трубчатые перегородки денников
        g.fillStyle(COL.STEEL_STALL, 1);
        g.fillRect(x, y - elev * 0.75, w, h + elev * 0.75);
        g.fillStyle(COL.STEEL_LIGHT, 1);
        g.fillRect(x, y - elev * 0.75, w, Math.max(3, h * 0.5));
        g.lineStyle(1.4, COL.INK, 0.9);
        g.strokeRect(x, y - elev * 0.75, w, h + elev * 0.75);
      } else {
        // Мебель / кормушки / бревно / контейнер
        const isHay = s.label === 'Ясли' || s.label === 'Кормушка' || s.label === 'Тюки сена';
        const isWater = s.label === 'Поилка';
        const isLog = s.label === 'Бревно';
        const isBin = s.label === 'Контейнер';

        const topCol = isHay
          ? COL.HAY
          : isWater
            ? COL.WATER_SHALLOW
            : isLog
              ? COL.WOOD
              : isBin
                ? COL.SAGE
                : COL.OCHRE;
        const faceCol = isHay
          ? COL.HAY_DARK
          : isWater
            ? COL.STEEL_STALL
            : isLog
              ? COL.WOOD_DARK
              : isBin
                ? COL.INK
                : COL.WOOD_DARK;

        g.fillStyle(COL.INK, 0.16);
        g.fillRect(x + 2, y + h, w, 5);
        g.fillStyle(faceCol, 1);
        g.fillRect(x, y + h - elev, w, elev);
        g.fillStyle(topCol, 1);
        g.fillRect(x, y - elev, w, h);
        g.lineStyle(1.6, COL.INK, 0.9);
        g.strokeRect(x, y - elev, w, h);
        g.strokeRect(x, y + h - elev, w, elev);
      }
    }

    // Стенка осмотра врача (защитная стальная решётка с окнами для ног/ушей у денника 3)
    const ig = this.add.graphics().setDepth(INSPECTION_WALL.y1 * PPM + 3);
    const ix = INSPECTION_WALL.x0 * PPM;
    const iy = INSPECTION_WALL.y0 * PPM;
    const iw = (INSPECTION_WALL.x1 - INSPECTION_WALL.x0) * PPM;
    ig.lineStyle(3, COL.SAGE, 1);
    ig.strokeRect(ix, iy - 16, iw, 16);
    for (let px = ix + 10; px < ix + iw; px += 14) {
      ig.lineBetween(px, iy - 16, px, iy);
    }
    this.add
      .text(ix + iw / 2, iy + 8, 'Стенка осмотра', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#2E5A44',
      })
      .setOrigin(0.5, 0)
      .setDepth(INSPECTION_WALL.y1 * PPM + 4);

    // Подпись контейнера навоза
    this.add
      .text(
        ((MANURE_CONTAINER.x0 + MANURE_CONTAINER.x1) / 2) * PPM,
        (MANURE_CONTAINER.y1 + 0.5) * PPM,
        'Контейнер для навоза',
        {
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#2C302E',
        },
      )
      .setOrigin(0.5, 0)
      .setDepth(MANURE_CONTAINER.y1 * PPM + 5);
  }

  private drawTrees(): void {
    for (const tr of APPLE_TREES) {
      const sx = tr.x * PPM;
      const sy = tr.y * PPM;
      const g = this.add.graphics().setDepth(sy + 14);

      // Тень
      g.fillStyle(COL.INK, 0.16);
      g.fillEllipse(sx + 6, sy + 6, tr.canopyR * PPM * 1.9, tr.canopyR * PPM * 1.1);

      // Ствол
      g.fillStyle(COL.WOOD_DARK, 1);
      g.lineStyle(2, COL.INK, 1);
      g.fillRoundedRect(sx - 7, sy - 34, 14, 38, 4);
      g.strokeRoundedRect(sx - 7, sy - 34, 14, 38, 4);

      // Крона (многослойная 3/4)
      const cr = tr.canopyR * PPM;
      g.fillStyle(COL.TREE_CANOPY, 1);
      g.lineStyle(2.2, COL.INK, 1);
      g.fillCircle(sx, sy - 46, cr);
      g.strokeCircle(sx, sy - 46, cr);

      g.fillStyle(COL.TREE_LIGHT, 0.85);
      g.fillCircle(sx - cr * 0.25, sy - 54, cr * 0.62);
      g.fillCircle(sx + cr * 0.28, sy - 48, cr * 0.52);

      // Яблоки
      g.fillStyle(COL.APPLE, 1);
      const appleOffs = [
        [-22, -48],
        [14, -56],
        [24, -38],
        [-8, -32],
        [4, -44],
      ];
      for (const [ax, ay] of appleOffs) {
        g.fillCircle(sx + ax, sy + ay, 3.8);
      }
    }
  }

  private createRoofOverlay(): void {
    // Крыша зала плавно гаснет, когда стажёр внутри зала/помещений
    const g = this.add.graphics();
    const x = BARN.x0 * PPM - 6;
    const y = BARN.y0 * PPM - 36;
    const w = (BARN.x1 - BARN.x0) * PPM + 12;
    const h = (BARN.y1 - BARN.y0) * PPM + 12;

    g.fillStyle(COL.ROOF_MAIN, 1);
    g.lineStyle(3, COL.INK, 1);
    g.fillRoundedRect(x, y, w, h, 6);
    g.strokeRoundedRect(x, y, w, h, 6);

    // Конёк крыши
    g.fillStyle(COL.ROOF_RIDGE, 1);
    g.fillRect(x + 8, y + h * 0.44, w - 16, 16);
    g.lineStyle(2, COL.ROOF_TRIM, 0.7);
    for (let rx = x + 32; rx < x + w - 16; rx += 36) {
      g.lineBetween(rx, y + 6, rx, y + h - 6);
    }

    const title = this.add
      .text(x + w / 2, y + h * 0.34, 'СЛОНОВНИК', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#F4F1EA',
      })
      .setOrigin(0.5, 0.5);

    this.roofContainer = this.add.container(0, 0, [g, title]);
    this.roofContainer.setDepth(5000);
    this.roofContainer.setAlpha(this.roofAlpha);
  }

  update(_time: number, delta: number): void {
    const state = this.hooks.getState();

    // Плавное следование камеры за стажёром
    const cam = this.cameras.main;
    const targetScrollX = state.player.x * PPM - cam.width / 2;
    const targetScrollY = state.player.y * PPM - cam.height / 2;
    const lerp = Math.min(1, (delta / 1000) * 6.5);
    cam.scrollX += (targetScrollX - cam.scrollX) * lerp;
    cam.scrollY += (targetScrollY - cam.scrollY) * lerp;

    // Плавное гашение крыши, когда стажёр внутри слоновника или помещений
    const inside = isInsideBarnOrRooms(state.player);
    const desiredRoofAlpha = inside ? 0.0 : 0.92;
    this.roofAlpha += (desiredRoofAlpha - this.roofAlpha) * Math.min(1, (delta / 1000) * 5.5);
    this.roofContainer.setAlpha(this.roofAlpha);

    // Анимация ряби воды в бассейне
    this.drawWaterRipples(state.t);

    // Динамические ворота, калитки, предметы, навоз, отвлечения и метка маршрута
    this.drawGates(state);
    this.drawDynamicObjects(state);

    // Существа и люди
    drawElephant(this.elephantGfx, state, this.elephantLabel);
    drawPlayer(this.playerGfx, state);
    drawNpc(this.taraninGfx, state.taranin, this.taraninTag);
    drawNpc(this.keeperGfx, state.keeper, this.keeperTag);
    drawNpc(this.veraGfx, state.vera, this.veraTag);
    drawCat(this.catGfx, state.cat);
  }

  private drawWaterRipples(t: number): void {
    const g = this.waterRippleGfx;
    g.clear();
    g.lineStyle(1.6, COL.WATER_FOAM, 0.55);
    const wave = Math.sin(t * 2.0) * 6;
    g.strokeEllipse(POOL.x * PPM - 18, POOL.y * PPM - 6, 44 + wave, 20 + wave * 0.4);
    g.strokeEllipse(POOL.x * PPM + 24, POOL.y * PPM + 12, 34 - wave * 0.6, 14);
  }

  private drawGates(state: State): void {
    const g = this.gatesGfx;
    g.clear();
    for (const gate of GATES) {
      const open = state.gates[gate.id];
      const r = gate.rect;
      const x = r.x0 * PPM;
      const y = r.y0 * PPM;
      const w = (r.x1 - r.x0) * PPM;

      if (open) {
        // Распахнутая створка в сторону
        g.lineStyle(4, COL.GATE_OPEN, 0.9);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 8, y - w * 0.45);
        g.strokePath();
        g.fillStyle(COL.GATE_OPEN, 0.9);
        g.fillCircle(x, y, 4);
      } else {
        // Закрытые ворота/калитка
        g.fillStyle(COL.GATE_CLOSED, 0.95);
        g.lineStyle(2, COL.INK, 1);
        g.fillRect(x, y - 16, w, 16);
        g.strokeRect(x, y - 16, w, 16);
        g.lineStyle(1.5, COL.CREAM, 0.7);
        g.lineBetween(x + 4, y - 8, x + w - 4, y - 8);
      }
    }
  }

  private drawDynamicObjects(state: State): void {
    const g = this.dynamicWorldGfx;
    g.clear();

    // Подсветка следующей точки малого круга во время проводки
    if (state.lead.phase === 'leading' && state.lead.waypointIndex < LOOP_WAYPOINTS.length) {
      const wp = LOOP_WAYPOINTS[state.lead.waypointIndex];
      const pulse = Math.sin(state.t * 3.5) * 4;
      g.lineStyle(3, COL.SAGE, 0.72);
      g.strokeCircle(wp.x * PPM, wp.y * PPM, 24 + pulse);
      g.fillStyle(COL.SAGE, 0.14);
      g.fillCircle(wp.x * PPM, wp.y * PPM, 22 + pulse * 0.5);
    }

    // Отвлечения вдоль маршрута (ведро, охапка сена, упавшие яблоки)
    for (const d of state.distractions) {
      const dx = d.x * PPM;
      const dy = d.y * PPM;
      if (d.kind === 'bucket') {
        g.fillStyle(COL.STEEL_LIGHT, 1);
        g.lineStyle(1.8, COL.INK, 1);
        g.fillRoundedRect(dx - 7, dy - 12, 14, 14, 3);
        g.strokeRoundedRect(dx - 7, dy - 12, 14, 14, 3);
        g.fillStyle(COL.WATER_SHALLOW, 1);
        g.fillEllipse(dx, dy - 10, 11, 5);
      } else if (d.kind === 'hay') {
        g.fillStyle(COL.HAY, 1);
        g.lineStyle(1.6, COL.INK, 1);
        g.fillEllipse(dx, dy - 4, 28, 16);
        g.strokeEllipse(dx, dy - 4, 28, 16);
      } else if (d.kind === 'apples') {
        g.fillStyle(COL.APPLE, 1);
        g.lineStyle(1.2, COL.INK, 1);
        for (const [ox, oy] of [
          [-7, -2],
          [5, 3],
          [-1, -7],
          [9, -4],
        ]) {
          g.fillCircle(dx + ox, dy + oy, 3.8);
          g.strokeCircle(dx + ox, dy + oy, 3.8);
        }
      }
    }

    // Кучи навоза
    for (const dg of state.dung) {
      const x = dg.x * PPM;
      const y = dg.y * PPM;
      g.fillStyle(COL.DUNG, 1);
      g.lineStyle(1.5, COL.INK, 0.9);
      g.fillEllipse(x - 4, y, 13, 9);
      g.fillEllipse(x + 5, y + 1, 11, 8);
      g.fillEllipse(x, y - 4, 10, 7);
      g.strokeEllipse(x, y - 1, 18, 11);
    }

    // Предметы на земле (таргет, вилы, тачка)
    for (const it of state.items) {
      const x = it.x * PPM;
      const y = it.y * PPM;
      if (it.kind === 'targetStick') {
        g.lineStyle(3.2, COL.INK, 1);
        g.lineBetween(x - 14, y + 4, x + 12, y - 8);
        g.lineStyle(1.8, COL.CREAM, 1);
        g.lineBetween(x - 14, y + 4, x + 12, y - 8);
        g.fillStyle(COL.TERRACOTTA, 1);
        g.lineStyle(1.8, COL.INK, 1);
        g.fillCircle(x + 12, y - 8, 6);
        g.strokeCircle(x + 12, y - 8, 6);
      } else if (it.kind === 'pitchfork') {
        g.lineStyle(3, COL.WOOD_DARK, 1);
        g.lineBetween(x - 12, y + 6, x + 10, y - 6);
        g.lineStyle(2, COL.STEEL_STALL, 1);
        g.strokeCircle(x + 11, y - 7, 5);
      } else if (it.kind === 'wheelbarrow') {
        // Тачка
        g.fillStyle(COL.INK, 0.2);
        g.fillEllipse(x, y + 4, 28, 13);
        g.fillStyle(COL.SAGE, 1);
        g.lineStyle(1.8, COL.INK, 1);
        g.fillRoundedRect(x - 12, y - 10, 22, 13, 3);
        g.strokeRoundedRect(x - 12, y - 10, 22, 13, 3);
        g.fillStyle(COL.INK, 1);
        g.fillCircle(x + 12, y + 2, 4.5);
        if (it.load > 0) {
          g.fillStyle(COL.DUNG, 1);
          g.fillEllipse(x - 2, y - 9, 14, 8);
        }
      }
    }
  }
}
