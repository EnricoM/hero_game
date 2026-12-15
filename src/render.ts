import { H, HUD_Y, MAX_POWER, SCREEN_PH, SCREEN_PW, SCREEN_TH, SCREEN_TW, TILE, W, HERO_H, HERO_W } from './constants';
import { GLYPH_ADVANCE, GLYPH_H, GLYPH_W, glyphRows, textWidth } from './font';
import { Level, T_LAVA, T_ROCK, T_WALL, T_WATER } from './level';
import { C, PALETTE, THEMES, type Theme } from './palette';
import { SpriteSheet } from './sprites';
import type { Enemy, World } from './world';

export interface HudState {
  power: number;
  dynamite: number;
  lives: number;
  level: number;
  score: number;
  hi: number;
  levelName: string;
  frame: number;
}

function hash(x: number, y: number): number {
  let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0;
  return h ^ (h >>> 15);
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d')!];
}

export class Renderer {
  readonly ctx: CanvasRenderingContext2D;
  readonly sprites = new SpriteSheet();
  private readonly glyphs = new Map<string, HTMLCanvasElement>();
  private readonly screenCache = new Map<string, { rev: number; canvas: HTMLCanvasElement }>();

  constructor(readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D is not available');
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;
    this.fit();
    window.addEventListener('resize', () => this.fit());
  }

  /** Integer-scale the 256x192 canvas to the window so pixels stay crisp. */
  fit(): void {
    const dpr = window.devicePixelRatio || 1;
    const px = Math.max(1, Math.floor(Math.min((window.innerWidth * dpr) / W, (window.innerHeight * dpr) / H)));
    this.canvas.style.width = `${(W * px) / dpr}px`;
    this.canvas.style.height = `${(H * px) / dpr}px`;
  }

  clear(color: number = C.black): void {
    this.rect(0, 0, W, H, color);
  }

  rect(x: number, y: number, w: number, h: number, color: number): void {
    this.ctx.fillStyle = PALETTE[color]!;
    this.ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  sprite(name: string, x: number, y: number, flipX = false): void {
    this.ctx.drawImage(this.sprites.get(name, flipX).canvas, Math.round(x), Math.round(y));
  }

  spriteFlipY(name: string, x: number, y: number, flipX = false): void {
    const s = this.sprites.get(name, flipX);
    this.ctx.save();
    this.ctx.translate(Math.round(x), Math.round(y) + s.h);
    this.ctx.scale(1, -1);
    this.ctx.drawImage(s.canvas, 0, 0);
    this.ctx.restore();
  }

  private glyph(ch: string, color: number): HTMLCanvasElement {
    const key = `${ch}${color}`;
    let g = this.glyphs.get(key);
    if (!g) {
      const [canvas, ctx] = makeCanvas(GLYPH_W, GLYPH_H);
      ctx.fillStyle = PALETTE[color]!;
      glyphRows(ch).forEach((row, y) => {
        for (let x = 0; x < GLYPH_W; x++) if (row[x] === '#') ctx.fillRect(x, y, 1, 1);
      });
      g = canvas;
      this.glyphs.set(key, g);
    }
    return g;
  }

  text(str: string, x: number, y: number, color: number = C.white, scale = 1): void {
    let cx = Math.round(x);
    for (const ch of str) {
      if (ch !== ' ') this.ctx.drawImage(this.glyph(ch, color), cx, Math.round(y), GLYPH_W * scale, GLYPH_H * scale);
      cx += GLYPH_ADVANCE * scale;
    }
  }

  textCenter(str: string, y: number, color: number = C.white, scale = 1, cx = W / 2): void {
    this.text(str, cx - textWidth(str, scale) / 2, y, color, scale);
  }

  shadowText(str: string, y: number, color: number, shadow: number, scale = 1, cx = W / 2): void {
    this.textCenter(str, y + scale, shadow, scale, cx + scale);
    this.textCenter(str, y, color, scale, cx);
  }

  // ------------------------------------------------------------ tiles

  private paintRock(ctx: CanvasRenderingContext2D, level: Level, tx: number, ty: number, x: number, y: number, theme: Theme): void {
    ctx.fillStyle = PALETTE[theme.rock]!;
    ctx.fillRect(x, y, TILE, TILE);
    const h = hash(tx, ty);
    ctx.fillStyle = PALETTE[theme.shade]!;
    for (let i = 0; i < 3; i++) {
      const px = (h >> (i * 5)) & 7;
      const py = (h >> (i * 5 + 3)) & 7;
      ctx.fillRect(x + px, y + py, 1 + ((h >> (20 + i)) & 1), 1);
    }
    const open = (dx: number, dy: number) => !level.isSolid(tx + dx, ty + dy);
    if (open(0, 1)) {
      ctx.fillStyle = PALETTE[theme.shade]!;
      ctx.fillRect(x, y + TILE - 1, TILE, 1);
    }
    if (open(-1, 0)) ctx.fillRect(x, y, 1, TILE);
    if (open(1, 0)) ctx.fillRect(x + TILE - 1, y, 1, TILE);
    if (open(0, -1)) {
      ctx.fillStyle = PALETTE[theme.edge]!;
      ctx.fillRect(x, y, TILE, 1);
      ctx.fillRect(x + (h & 3), y + 1, 2, 1);
    }
  }

  private paintWall(ctx: CanvasRenderingContext2D, tx: number, ty: number, x: number, y: number, theme: Theme): void {
    ctx.fillStyle = PALETTE[theme.wall]!;
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = PALETTE[theme.wallLine]!;
    ctx.fillRect(x, y + 3, TILE, 1);
    ctx.fillRect(x, y + 7, TILE, 1);
    const off = (tx + ty) & 1 ? 0 : 4;
    ctx.fillRect(x + ((off + 3) & 7), y, 1, 3);
    ctx.fillRect(x + ((off + 7) & 7), y + 4, 1, 3);
    ctx.fillStyle = PALETTE[C.white]!;
    ctx.fillRect(x + 1, y + 1, 1, 1);
  }

  private staticLayer(level: Level, sx: number, sy: number): HTMLCanvasElement {
    const key = `${level.name}:${sx}:${sy}`;
    const rev = level.screenRevision[level.screenIndex(sx, sy)]!;
    const cached = this.screenCache.get(key);
    if (cached && cached.rev === rev) return cached.canvas;
    const [canvas, ctx] = cached ? [cached.canvas, cached.canvas.getContext('2d')!] : makeCanvas(SCREEN_PW, SCREEN_PH);
    ctx.fillStyle = PALETTE[C.black]!;
    ctx.fillRect(0, 0, SCREEN_PW, SCREEN_PH);
    const theme = THEMES[level.theme % THEMES.length]!;
    for (let j = 0; j < SCREEN_TH; j++) {
      for (let i = 0; i < SCREEN_TW; i++) {
        const tx = sx * SCREEN_TW + i;
        const ty = sy * SCREEN_TH + j;
        const t = level.tileAt(tx, ty);
        if (t === T_ROCK) this.paintRock(ctx, level, tx, ty, i * TILE, j * TILE, theme);
        else if (t === T_WALL) this.paintWall(ctx, tx, ty, i * TILE, j * TILE, theme);
      }
    }
    this.screenCache.set(key, { rev, canvas });
    return canvas;
  }

  private drawLiquids(level: Level, sx: number, sy: number, frame: number): void {
    const ctx = this.ctx;
    for (let j = 0; j < SCREEN_TH; j++) {
      for (let i = 0; i < SCREEN_TW; i++) {
        const tx = sx * SCREEN_TW + i;
        const ty = sy * SCREEN_TH + j;
        const t = level.tileAt(tx, ty);
        const x = i * TILE;
        const y = j * TILE;
        if (t === T_LAVA) {
          ctx.fillStyle = PALETTE[C.red]!;
          ctx.fillRect(x, y, TILE, TILE);
          const surface = level.tileAt(tx, ty - 1) !== T_LAVA;
          const phase = (frame >> 3) + tx;
          if (surface) {
            ctx.fillStyle = PALETTE[C.yellow]!;
            ctx.fillRect(x, y, TILE, 2);
            ctx.fillStyle = PALETTE[C.lightYellow]!;
            ctx.fillRect(x + ((phase * 3) & 7), y, 2, 1);
          }
          const h = hash(tx, ty);
          ctx.fillStyle = PALETTE[C.lightRed]!;
          ctx.fillRect(x + (((h & 7) + (frame >> 4)) & 7), y + 3 + ((h >> 3) & 3), 2, 1);
          ctx.fillStyle = PALETTE[C.darkRed]!;
          ctx.fillRect(x + (((h >> 6) + (frame >> 5)) & 7), y + 5 + ((h >> 9) & 1), 1, 1);
        } else if (t === T_WATER) {
          ctx.fillStyle = PALETTE[C.blue]!;
          ctx.fillRect(x, y, TILE, TILE);
          if (level.tileAt(tx, ty - 1) !== T_WATER) {
            ctx.fillStyle = PALETTE[C.cyan]!;
            for (let k = 0; k < TILE; k += 4) ctx.fillRect(x + ((k + (frame >> 3)) & 7), y, 2, 1);
          }
          const h = hash(tx, ty);
          ctx.fillStyle = PALETTE[C.lightBlue]!;
          ctx.fillRect(x + (((h & 7) + (frame >> 5)) & 7), y + 3 + ((h >> 4) & 3), 2, 1);
        }
      }
    }
  }

  // ------------------------------------------------------------ world

  drawWorld(world: World): void {
    const ctx = this.ctx;
    const level = world.level;
    const camX = world.screenX * SCREEN_PW;
    const camY = world.screenY * SCREEN_PH;
    const frame = world.frame;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, SCREEN_PW, SCREEN_PH);
    ctx.clip();
    ctx.translate(-camX, -camY);

    ctx.drawImage(this.staticLayer(level, world.screenX, world.screenY), camX, camY);
    ctx.save();
    ctx.translate(camX, camY);
    this.drawLiquids(level, world.screenX, world.screenY, frame);
    ctx.restore();

    for (const l of world.lanterns) {
      if (!l.taken) this.sprite('lantern', l.x, l.y + ((frame >> 5) & 1));
    }

    const m = world.miner;
    this.sprite((frame >> 4) & 1 ? 'minerA' : 'minerB', m.x, m.y);

    for (const r of world.rafts) {
      this.rect(r.x, r.y, r.w, 2, C.yellow);
      this.rect(r.x + 1, r.y + 2, r.w - 2, 2, C.darkRed);
      this.rect(r.x + 4, r.y, 1, 2, C.darkRed);
      this.rect(r.x + 12, r.y, 1, 2, C.darkRed);
      this.rect(r.x + 19, r.y, 1, 2, C.darkRed);
    }

    for (const e of world.enemies) this.drawEnemy(e, world);

    for (const d of world.dynamites) {
      this.sprite('dynamite', d.x, d.y);
      if (d.fuse % 8 < 4) this.rect(d.x + 2, d.y - 1, 1, 1, C.white);
    }

    this.drawHero(world);

    if (world.beam) {
      const b = world.beam;
      const bx = b.dir > 0 ? b.x : b.x - b.len;
      this.rect(bx, b.y - 1, b.len, 2, world.frame & 1 ? C.white : C.lightRed);
      this.rect(bx, b.y, b.len, 1, C.white);
    }

    for (const e of world.explosions) this.drawExplosion(e.x, e.y, e.age);
    for (const p of world.particles) this.rect(p.x, p.y, p.life > 8 ? 2 : 1, p.life > 8 ? 2 : 1, p.color);

    if (world.dark) this.drawDarkness(world, camX, camY);

    ctx.restore();
  }

  private drawHero(world: World): void {
    const h = world.hero;
    const flip = h.facing < 0;
    const x = h.x - 2;
    const y = h.y - 2;
    if (world.state === 'dead') {
      if (world.stateTimer % 6 < 3) this.spriteFlipY('heroFlyA', x, y, flip);
      return;
    }
    let name = 'heroStand';
    if (!h.onGround) name = (world.frame >> (h.thrusting ? 1 : 3)) & 1 ? 'heroFlyA' : 'heroFlyB';
    else if (h.vx !== 0) name = Math.floor(h.anim) & 1 ? 'heroWalkA' : 'heroWalkB';
    this.sprite(name, x, y, flip);
    if (world.state === 'rescued') this.sprite('heroStand', x, y, flip);
  }

  private drawEnemy(e: Enemy, world: World): void {
    if (!e.alive) return;
    if (e.sx !== world.screenX || e.sy !== world.screenY) return;
    if (e.dying > 0) {
      const r = 2 + e.dying * 0.7;
      const cx = e.x + e.w / 2;
      const cy = e.y + e.h / 2;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        this.rect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2, 2, e.dying % 4 < 2 ? C.white : C.lightYellow);
      }
      return;
    }
    const f = world.frame;
    switch (e.kind) {
      case 'spider':
        this.rect(e.anchorX, e.anchorY, 1, e.y - e.anchorY + 1, C.gray);
        this.sprite((f >> 3) & 1 ? 'spiderA' : 'spiderB', e.x, e.y);
        break;
      case 'bat':
        this.sprite((f >> 3) & 1 ? 'batA' : 'batB', e.x, e.y, e.vx < 0);
        break;
      case 'moth':
        this.sprite((f >> 2) & 1 ? 'mothA' : 'mothB', e.x, e.y);
        break;
      case 'worm':
        this.sprite('wormA', e.x - 1, e.y, (f >> 4) & 1 ? true : false);
        break;
    }
  }

  private drawExplosion(cx: number, cy: number, age: number): void {
    const colors = [C.white, C.lightYellow, C.yellow, C.lightRed, C.red, C.darkRed];
    const outer = Math.min(30, 6 + age * 2.2);
    const fade = Math.min(colors.length - 1, Math.floor(age / 5));
    const disc = (r: number, color: number) => {
      for (let dy = -r; dy <= r; dy++) {
        const w = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)));
        this.rect(cx - w, cy + dy, w * 2, 1, color);
      }
    };
    disc(Math.round(outer), colors[Math.min(colors.length - 1, fade + 2)]!);
    disc(Math.round(outer * 0.72), colors[Math.min(colors.length - 1, fade + 1)]!);
    disc(Math.round(outer * 0.42), colors[fade]!);
  }

  private drawDarkness(world: World, camX: number, camY: number): void {
    const h = world.hero;
    const cx = h.x + HERO_W / 2;
    const cy = h.y + HERO_H / 2;
    const R = 26 + Math.sin(world.frame * 0.15) * 2;
    for (let j = 0; j < SCREEN_TH; j++) {
      for (let i = 0; i < SCREEN_TW; i++) {
        const tx = camX / TILE + i;
        const ty = camY / TILE + j;
        const x = camX + i * TILE;
        const y = camY + j * TILE;
        if (world.level.tileAt(tx, ty) === T_LAVA) continue;
        const d = Math.hypot(x + 4 - cx, y + 4 - cy);
        if (d > R + 9) {
          this.rect(x, y, TILE, TILE, C.black);
        } else if (d > R) {
          this.rect(x, y, 4, 4, C.black);
          this.rect(x + 4, y + 4, 4, 4, C.black);
          if (d > R + 5) {
            this.rect(x + 4, y, 4, 4, C.black);
          }
        }
      }
    }
  }

  // -------------------------------------------------------------- hud

  drawHud(s: HudState): void {
    this.rect(0, HUD_Y, W, H - HUD_Y, C.black);
    this.rect(0, HUD_Y, W, 1, C.blue);

    this.text('POWER', 8, 162, C.lightYellow);
    const barX = 50;
    const barW = 124;
    this.rect(barX - 1, 161, barW + 2, 9, C.gray);
    this.rect(barX, 162, barW, 7, C.black);
    const frac = Math.max(0, Math.min(1, s.power / MAX_POWER));
    const color = frac > 0.35 ? C.lightGreen : frac > 0.15 ? C.lightYellow : s.frame % 20 < 10 ? C.red : C.darkRed;
    this.rect(barX, 162, Math.round(barW * frac), 7, color);
    this.rect(barX, 162, Math.round(barW * frac), 1, C.white);

    this.text('SCORE', 182, 162, C.lightYellow);
    this.text(String(s.score).padStart(6, '0'), 214, 162, C.white);

    this.text('DYNAMITE', 8, 173, C.lightYellow);
    for (let i = 0; i < s.dynamite; i++) this.sprite('dynamite', 62 + i * 6, 171);
    this.text('LIVES', 108, 173, C.lightYellow);
    for (let i = 0; i < Math.min(5, s.lives); i++) this.sprite('lifeIcon', 142 + i * 8, 171);
    this.text('LEVEL', 188, 173, C.lightYellow);
    this.text(String(s.level), 224, 173, C.white);

    this.text(s.levelName, 8, 183, C.cyan);
    this.text(`HI ${String(s.hi).padStart(6, '0')}`, 190, 183, C.gray);
  }
}
