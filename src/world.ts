import {
  BASE_DRAIN,
  BLAST_HERO_RADIUS,
  BLAST_KILL_RADIUS,
  BLAST_TILE_RADIUS,
  DIVE_FALL,
  DYNAMITE_COST,
  FUSE_FRAMES,
  GRAVITY,
  HERO_H,
  HERO_W,
  LASER_COOLDOWN,
  LASER_COST,
  LASER_LIFE,
  LASER_RANGE,
  MAX_FALL,
  MAX_POWER,
  MAX_RISE,
  AIR_SPEED,
  SCREEN_PH,
  SCREEN_PW,
  START_DYNAMITE,
  THRUST,
  THRUST_DRAIN,
  TILE,
  WALK_SPEED,
  WATER_DRAIN,
} from './constants';
import { Level, T_AIR, T_LAVA, T_WALL, T_WATER } from './level';

export interface Controls {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  /** Held: the laser auto-fires while the cooldown allows. */
  fire: boolean;
  /** Edge-triggered: true only on the frame the key went down. */
  bomb: boolean;
}

export const NO_CONTROLS: Controls = { left: false, right: false, up: false, down: false, fire: false, bomb: false };

export type EventType =
  | 'laser'
  | 'bomb'
  | 'fuse'
  | 'explode'
  | 'brick'
  | 'kill'
  | 'die'
  | 'rescue'
  | 'lantern'
  | 'lowpower'
  | 'splash';

export interface GameEvent {
  type: EventType;
  points?: number;
}

export type EnemyKind = 'spider' | 'bat' | 'moth' | 'worm';

export interface Enemy {
  kind: EnemyKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  alive: boolean;
  /** Frames since death (0 while alive); used for the pop animation. */
  dying: number;
  sx: number;
  sy: number;
  points: number;
  anchorX: number;
  anchorY: number;
  minY: number;
  maxY: number;
  dir: number;
  pause: number;
  baseY: number;
  phase: number;
}

export interface Lantern {
  x: number;
  y: number;
  taken: boolean;
  sx: number;
  sy: number;
}

export interface Raft {
  x: number;
  y: number;
  w: number;
  h: number;
  dir: number;
  dx: number;
  sx: number;
  sy: number;
}

export interface Miner {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Hero {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  onGround: boolean;
  thrusting: boolean;
  inWater: boolean;
  anim: number;
}

export interface Beam {
  x: number;
  y: number;
  dir: 1 | -1;
  len: number;
  age: number;
}

export interface Dynamite {
  x: number;
  y: number;
  vy: number;
  fuse: number;
  landed: boolean;
}

export interface Explosion {
  x: number;
  y: number;
  age: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: number;
}

export type WorldState = 'play' | 'dead' | 'rescued';
export type DeathCause = 'lava' | 'enemy' | 'blast' | 'power';

const EPS = 0.001;
const MAX_ACTIVE_DYNAMITE = 2;
const KILL_POINTS: Record<EnemyKind, number> = { spider: 50, bat: 75, moth: 100, worm: 100 };

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function overlap(ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export class World {
  readonly level: Level;
  readonly hero: Hero;
  readonly enemies: Enemy[] = [];
  readonly lanterns: Lantern[] = [];
  readonly rafts: Raft[] = [];
  readonly miner: Miner;
  readonly dynamites: Dynamite[] = [];
  readonly explosions: Explosion[] = [];
  readonly particles: Particle[] = [];
  readonly events: GameEvent[] = [];
  beam: Beam | null = null;

  state: WorldState = 'play';
  stateTimer = 0;
  deathCause: DeathCause | null = null;
  power = MAX_POWER;
  dynamiteLeft = START_DYNAMITE;
  dark = false;
  frame = 0;
  screenX = 0;
  screenY = 0;
  screenTime = 0;

  private beamCooldown = 0;
  private readonly rng: () => number;
  private readonly drainScale: number;

  constructor(level: Level, options: { seed?: number; drainScale?: number } = {}) {
    this.level = level;
    this.rng = mulberry32(options.seed ?? 1337);
    this.drainScale = options.drainScale ?? 1;

    const start = level.spawnsOf('start')[0];
    const miner = level.spawnsOf('miner')[0];
    if (!start || !miner) throw new Error(`Level "${level.name}" needs a start (S) and a miner (M)`);
    this.hero = {
      x: start.tx * TILE,
      y: (start.ty + 1) * TILE - HERO_H,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      thrusting: false,
      inWater: false,
      anim: 0,
    };
    this.miner = { x: miner.tx * TILE - 1, y: (miner.ty + 1) * TILE - 14, w: 10, h: 14 };

    for (const s of level.spawns) {
      const sx = Math.floor(s.tx / 32);
      const sy = Math.floor(s.ty / 20);
      switch (s.kind) {
        case 'spider':
          this.enemies.push(this.makeSpider(s.tx, s.ty, sx, sy));
          break;
        case 'bat':
          this.enemies.push(this.makeEnemy('bat', s.tx * TILE, s.ty * TILE + 1, 12, 6, sx, sy, { vx: 0.7, baseY: s.ty * TILE + 1, phase: this.rng() * 6 }));
          break;
        case 'moth':
          this.enemies.push(this.makeEnemy('moth', s.tx * TILE - 1, s.ty * TILE, 10, 7, sx, sy));
          break;
        case 'worm':
          this.enemies.push(this.makeEnemy('worm', s.tx * TILE + 1, (s.ty + 1) * TILE - 12, 6, 12, sx, sy));
          break;
        case 'lantern':
          this.lanterns.push({ x: s.tx * TILE, y: s.ty * TILE, taken: false, sx, sy });
          break;
        case 'raft':
          this.rafts.push({ x: s.tx * TILE, y: (s.ty + 1) * TILE - 2, w: 24, h: 4, dir: 1, dx: 0, sx, sy });
          break;
        default:
          break;
      }
    }
    this.updateScreen(true);
  }

  private makeEnemy(
    kind: EnemyKind,
    x: number,
    y: number,
    w: number,
    h: number,
    sx: number,
    sy: number,
    extra: Partial<Enemy> = {},
  ): Enemy {
    return {
      kind,
      x,
      y,
      w,
      h,
      vx: 0,
      vy: 0,
      alive: true,
      dying: 0,
      sx,
      sy,
      points: KILL_POINTS[kind],
      anchorX: x,
      anchorY: y,
      minY: y,
      maxY: y,
      dir: 1,
      pause: 0,
      baseY: y,
      phase: 0,
      ...extra,
    };
  }

  private makeSpider(tx: number, ty: number, sx: number, sy: number): Enemy {
    let row = ty + 1;
    while (row < ty + 9 && !this.level.isSolid(tx, row) && this.level.tileAt(tx, row) !== T_LAVA) row++;
    const minY = ty * TILE + 6;
    const maxY = Math.max(minY, row * TILE - 8);
    return this.makeEnemy('spider', tx * TILE - 1, minY, 10, 7, sx, sy, { anchorX: tx * TILE + 4, anchorY: ty * TILE, minY, maxY });
  }

  /** Whether an axis-aligned box overlaps any solid tile. */
  boxHitsSolid(x: number, y: number, w: number, h: number): boolean {
    const x0 = Math.floor(x / TILE);
    const x1 = Math.floor((x + w - EPS) / TILE);
    const y0 = Math.floor(y / TILE);
    const y1 = Math.floor((y + h - EPS) / TILE);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (this.level.isSolid(tx, ty)) return true;
      }
    }
    return false;
  }

  private boxHitsTile(x: number, y: number, w: number, h: number, tile: number): boolean {
    const x0 = Math.floor(x / TILE);
    const x1 = Math.floor((x + w - EPS) / TILE);
    const y0 = Math.floor(y / TILE);
    const y1 = Math.floor((y + h - EPS) / TILE);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (this.level.tileAt(tx, ty) === tile) return true;
      }
    }
    return false;
  }

  get heroCenterX(): number {
    return this.hero.x + HERO_W / 2;
  }

  get heroCenterY(): number {
    return this.hero.y + HERO_H / 2;
  }

  update(c: Controls): void {
    this.frame++;
    this.events.length = 0;
    this.updateParticles();
    this.updateExplosions();
    this.updateDynamites();

    if (this.state === 'dead') {
      this.stateTimer++;
      this.updateDeadHero();
      return;
    }
    if (this.state === 'rescued') {
      this.stateTimer++;
      return;
    }

    this.updateRafts();
    this.updateHero(c);
    this.updateWeapons(c);
    this.updateScreen(false);
    this.updateEnemies();
    this.checkHazards();
    this.updatePower();
  }

  // ---------------------------------------------------------------- hero

  private supportingRaft(): Raft | null {
    const h = this.hero;
    if (h.vy < 0) return null;
    for (const r of this.rafts) {
      if (h.x + HERO_W > r.x + 1 && h.x < r.x + r.w - 1 && Math.abs(h.y + HERO_H - r.y) <= 1) return r;
    }
    return null;
  }

  private moveHeroX(dx: number): boolean {
    const h = this.hero;
    if (dx === 0) return false;
    const nx = h.x + dx;
    if (!this.boxHitsSolid(nx, h.y, HERO_W, HERO_H)) {
      h.x = nx;
      return false;
    }
    h.x = dx > 0 ? Math.floor((nx + HERO_W - EPS) / TILE) * TILE - HERO_W : (Math.floor(nx / TILE) + 1) * TILE;
    h.vx = 0;
    return true;
  }

  private moveHeroY(dy: number): boolean {
    const h = this.hero;
    if (dy === 0) return false;
    const ny = h.y + dy;
    let raftTop: number | null = null;
    if (dy > 0) {
      const bottom = h.y + HERO_H;
      for (const r of this.rafts) {
        if (h.x + HERO_W > r.x + 1 && h.x < r.x + r.w - 1 && bottom <= r.y + 0.5 && bottom + dy >= r.y) {
          raftTop = raftTop === null ? r.y : Math.min(raftTop, r.y);
        }
      }
    }
    if (!this.boxHitsSolid(h.x, ny, HERO_W, HERO_H)) {
      if (raftTop !== null) {
        h.y = raftTop - HERO_H;
        h.vy = 0;
        return true;
      }
      h.y = ny;
      return false;
    }
    h.y = dy > 0 ? Math.floor((ny + HERO_H - EPS) / TILE) * TILE - HERO_H : (Math.floor(ny / TILE) + 1) * TILE;
    h.vy = 0;
    return true;
  }

  private updateHero(c: Controls): void {
    const h = this.hero;

    const carrier = this.supportingRaft();
    if (carrier) this.moveHeroX(carrier.dx);

    const wasInWater = h.inWater;
    h.inWater = this.level.tileAt(Math.floor(this.heroCenterX / TILE), Math.floor(this.heroCenterY / TILE)) === T_WATER;
    if (h.inWater && !wasInWater) this.events.push({ type: 'splash' });
    const wet = h.inWater;

    const groundBelow = this.boxHitsSolid(h.x, h.y + 1, HERO_W, HERO_H) || this.supportingRaft() !== null;
    h.onGround = h.vy >= 0 && groundBelow;

    const dir = (c.right ? 1 : 0) - (c.left ? 1 : 0);
    if (dir !== 0) h.facing = dir > 0 ? 1 : -1;
    const speedMul = wet ? 0.6 : 1;
    if (h.onGround) {
      h.vx = dir * WALK_SPEED * speedMul;
    } else {
      const target = dir * AIR_SPEED * speedMul;
      h.vx += Math.max(-0.25, Math.min(0.25, target - h.vx));
    }

    h.thrusting = c.up;
    let ay = GRAVITY * (wet ? 0.5 : 1);
    if (c.up) {
      if (h.onGround) h.vy = -0.6;
      ay -= THRUST * (wet ? 0.7 : 1);
    }
    if (c.down && !h.onGround) ay += 0.1;
    h.vy += ay;
    const maxFall = wet ? 0.9 : c.down ? DIVE_FALL : MAX_FALL;
    h.vy = Math.max(-MAX_RISE, Math.min(maxFall, h.vy));

    this.moveHeroX(h.vx);
    this.moveHeroY(h.vy);

    h.onGround = h.vy >= 0 && (this.boxHitsSolid(h.x, h.y + 1, HERO_W, HERO_H) || this.supportingRaft() !== null);
    if (h.onGround && h.vx !== 0) h.anim += 0.18;
    if (h.thrusting) h.anim += 0.5;
  }

  private updateDeadHero(): void {
    const h = this.hero;
    h.thrusting = false;
    h.vy = Math.min(MAX_FALL, h.vy + 0.1);
    h.vx *= 0.9;
    this.moveHeroX(h.vx);
    this.moveHeroY(h.vy);
  }

  killHero(cause: DeathCause): void {
    if (this.state !== 'play') return;
    this.state = 'dead';
    this.stateTimer = 0;
    this.deathCause = cause;
    this.hero.vy = -1.6;
    this.hero.vx = this.hero.facing * -0.6;
    this.beam = null;
    this.events.push({ type: 'die' });
    this.burst(this.heroCenterX, this.heroCenterY, 14, [15, 9, 8]);
  }

  // ------------------------------------------------------------- weapons

  private updateWeapons(c: Controls): void {
    const h = this.hero;
    if (this.beamCooldown > 0) this.beamCooldown--;

    if (c.fire && !this.beam && this.beamCooldown <= 0) {
      this.power -= LASER_COST;
      this.beam = { x: 0, y: 0, dir: h.facing, len: 0, age: 0 };
      this.beamCooldown = LASER_COOLDOWN;
      this.events.push({ type: 'laser' });
    }

    if (this.beam) {
      const b = this.beam;
      b.age++;
      b.x = b.dir > 0 ? h.x + HERO_W : h.x;
      b.y = h.y + 2;
      let reach = 0;
      while (reach < LASER_RANGE && !this.level.isSolid(Math.floor((b.x + b.dir * (reach + 1)) / TILE), Math.floor(b.y / TILE))) {
        reach++;
      }
      b.len = Math.min(reach, b.age * 14);
      const bx = b.dir > 0 ? b.x : b.x - b.len;
      for (const e of this.enemies) {
        if (!e.alive || e.dying > 0 || !this.onActiveScreen(e)) continue;
        if (overlap(bx, b.y - 1, b.len, 3, e.x, e.y, e.w, e.h)) this.killEnemy(e);
      }
      if (b.age > LASER_LIFE) this.beam = null;
    }

    if (c.bomb && this.dynamiteLeft > 0 && this.dynamites.filter((d) => d.fuse > 0).length < MAX_ACTIVE_DYNAMITE) {
      this.dynamiteLeft--;
      this.power -= DYNAMITE_COST;
      this.dynamites.push({ x: h.x + 2, y: h.y + HERO_H - 8, vy: 0, fuse: FUSE_FRAMES, landed: false });
      this.events.push({ type: 'bomb' });
    }
  }

  private updateDynamites(): void {
    for (let i = this.dynamites.length - 1; i >= 0; i--) {
      const d = this.dynamites[i]!;
      if (!d.landed) {
        d.vy = Math.min(2, d.vy + 0.1);
        const ny = d.y + d.vy;
        if (this.boxHitsSolid(d.x, ny, 4, 8)) {
          d.y = Math.floor((ny + 8 - EPS) / TILE) * TILE - 8;
          d.vy = 0;
          d.landed = true;
        } else {
          d.y = ny;
        }
      }
      d.fuse--;
      if (d.fuse > 0 && d.fuse % 30 === 0) this.events.push({ type: 'fuse' });
      if (d.fuse <= 0) {
        this.dynamites.splice(i, 1);
        this.explode(d.x + 2, d.y + 4);
      }
    }
  }

  private explode(cx: number, cy: number): void {
    const r = BLAST_TILE_RADIUS;
    let bricks = 0;
    for (let ty = Math.floor((cy - r) / TILE); ty <= Math.floor((cy + r) / TILE); ty++) {
      for (let tx = Math.floor((cx - r) / TILE); tx <= Math.floor((cx + r) / TILE); tx++) {
        if (this.level.tileAt(tx, ty) !== T_WALL) continue;
        const dx = tx * TILE + TILE / 2 - cx;
        const dy = ty * TILE + TILE / 2 - cy;
        if (dx * dx + dy * dy <= r * r) {
          this.level.setTile(tx, ty, T_AIR);
          bricks++;
          this.burst(tx * TILE + 4, ty * TILE + 4, 4, [14, 10, 6]);
        }
      }
    }
    if (bricks > 0) this.events.push({ type: 'brick' });

    for (const e of this.enemies) {
      if (!e.alive || e.dying > 0) continue;
      const dx = e.x + e.w / 2 - cx;
      const dy = e.y + e.h / 2 - cy;
      if (dx * dx + dy * dy <= BLAST_KILL_RADIUS * BLAST_KILL_RADIUS) this.killEnemy(e);
    }

    this.explosions.push({ x: cx, y: cy, age: 0 });
    this.burst(cx, cy, 26, [15, 11, 10, 9, 8]);
    this.events.push({ type: 'explode' });

    if (this.state === 'play') {
      const dx = this.heroCenterX - cx;
      const dy = this.heroCenterY - cy;
      if (dx * dx + dy * dy <= BLAST_HERO_RADIUS * BLAST_HERO_RADIUS) this.killHero('blast');
    }
  }

  private updateExplosions(): void {
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const e = this.explosions[i]!;
      e.age++;
      if (e.age > 28) this.explosions.splice(i, 1);
    }
  }

  private burst(x: number, y: number, count: number, colors: number[]): void {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2;
      const s = 0.4 + this.rng() * 1.6;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 0.5,
        life: 20 + Math.floor(this.rng() * 25),
        color: colors[Math.floor(this.rng() * colors.length)]!,
      });
    }
  }

  private updateParticles(): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]!;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.06;
      if (--p.life <= 0) this.particles.splice(i, 1);
    }
  }

  // ------------------------------------------------------------- enemies

  private onActiveScreen(e: { sx: number; sy: number }): boolean {
    return e.sx === this.screenX && e.sy === this.screenY;
  }

  private killEnemy(e: Enemy): void {
    e.dying = 1;
    this.events.push({ type: 'kill', points: e.points });
    this.burst(e.x + e.w / 2, e.y + e.h / 2, 10, [15, 11, 9]);
  }

  private updateRafts(): void {
    const carrier = this.supportingRaft();
    for (const r of this.rafts) {
      r.dx = 0;
      const sx = Math.floor((r.x + r.w / 2) / SCREEN_PW);
      const sy = Math.floor(r.y / SCREEN_PH);
      if (r !== carrier && (sx !== this.screenX || sy !== this.screenY)) continue;
      const speed = 0.5;
      const nx = r.x + r.dir * speed;
      const lead = r.dir > 0 ? nx + r.w : nx;
      const col = Math.floor((lead - (r.dir < 0 ? 0 : EPS)) / TILE);
      const row = Math.floor((r.y - 1) / TILE);
      const blocked = this.level.isSolid(col, row) || this.level.tileAt(col, row + 1) !== T_WATER;
      if (blocked) {
        r.dir = -r.dir;
      } else {
        r.dx = nx - r.x;
        r.x = nx;
      }
    }
  }

  private updateEnemies(): void {
    const sxMin = this.screenX * SCREEN_PW;
    const syMin = this.screenY * SCREEN_PH;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i]!;
      if (!e.alive) continue;
      if (e.dying > 0) {
        if (++e.dying > 18) e.alive = false;
        continue;
      }
      if (!this.onActiveScreen(e)) continue;
      switch (e.kind) {
        case 'spider':
          if (e.pause > 0) {
            e.pause--;
          } else {
            e.y += e.dir * 0.5;
            if (e.y >= e.maxY) {
              e.y = e.maxY;
              e.dir = -1;
              e.pause = 24;
            } else if (e.y <= e.minY) {
              e.y = e.minY;
              e.dir = 1;
              e.pause = 24;
            }
          }
          break;
        case 'bat': {
          const nx = e.x + e.vx;
          if (this.boxHitsSolid(nx, e.y, e.w, e.h) || nx < sxMin || nx + e.w > sxMin + SCREEN_PW) {
            e.vx = -e.vx;
          } else {
            e.x = nx;
          }
          const ny = e.baseY + Math.sin(this.frame * 0.07 + e.phase) * 7;
          if (!this.boxHitsSolid(e.x, ny, e.w, e.h)) e.y = ny;
          break;
        }
        case 'moth': {
          if (this.screenTime < 45) break;
          const dx = this.heroCenterX - (e.x + e.w / 2);
          const dy = this.heroCenterY - (e.y + e.h / 2);
          const dist = Math.hypot(dx, dy) || 1;
          e.vx += (dx / dist) * 0.03 + (this.rng() - 0.5) * 0.12;
          e.vy += (dy / dist) * 0.03 + (this.rng() - 0.5) * 0.12;
          e.vx *= 0.96;
          e.vy *= 0.96;
          const sp = Math.hypot(e.vx, e.vy);
          if (sp > 0.85) {
            e.vx *= 0.85 / sp;
            e.vy *= 0.85 / sp;
          }
          const nx = e.x + e.vx;
          if (this.boxHitsSolid(nx, e.y, e.w, e.h) || nx < sxMin || nx + e.w > sxMin + SCREEN_PW) e.vx = -e.vx * 0.5;
          else e.x = nx;
          const ny = e.y + e.vy;
          if (this.boxHitsSolid(e.x, ny, e.w, e.h) || ny < syMin || ny + e.h > syMin + SCREEN_PH) e.vy = -e.vy * 0.5;
          else e.y = ny;
          break;
        }
        default:
          break;
      }
    }
  }

  // ------------------------------------------------------------- hazards

  private checkHazards(): void {
    const h = this.hero;

    if (this.boxHitsTile(h.x + 1, h.y + 2, HERO_W - 2, HERO_H - 3, T_LAVA)) {
      this.killHero('lava');
      return;
    }

    for (const e of this.enemies) {
      if (!e.alive || e.dying > 0 || !this.onActiveScreen(e)) continue;
      if (overlap(h.x + 1, h.y + 1, HERO_W - 2, HERO_H - 2, e.x + 1, e.y + 1, e.w - 2, e.h - 2)) {
        this.killHero('enemy');
        return;
      }
    }

    for (const l of this.lanterns) {
      if (!l.taken && overlap(h.x, h.y, HERO_W, HERO_H, l.x, l.y, 8, 8)) {
        l.taken = true;
        this.dark = true;
        this.events.push({ type: 'lantern' });
      }
    }

    const m = this.miner;
    if (overlap(h.x, h.y, HERO_W, HERO_H, m.x, m.y, m.w, m.h)) {
      this.state = 'rescued';
      this.stateTimer = 0;
      this.beam = null;
      this.hero.vx = 0;
      this.events.push({ type: 'rescue' });
    }
  }

  private updatePower(): void {
    if (this.state !== 'play') return;
    let drain = BASE_DRAIN;
    if (this.hero.thrusting) drain += THRUST_DRAIN;
    if (this.hero.inWater) drain += WATER_DRAIN;
    this.power -= drain * this.level.drain * this.drainScale;
    if (this.power <= 0) {
      this.power = 0;
      this.killHero('power');
      return;
    }
    if (this.power < MAX_POWER * 0.15 && this.frame % 40 === 0) this.events.push({ type: 'lowpower' });
  }

  private updateScreen(initial: boolean): void {
    const sx = Math.min(this.level.screensX - 1, Math.max(0, Math.floor(this.heroCenterX / SCREEN_PW)));
    const sy = Math.min(this.level.screensY - 1, Math.max(0, Math.floor(this.heroCenterY / SCREEN_PH)));
    if (initial || sx !== this.screenX || sy !== this.screenY) {
      this.screenX = sx;
      this.screenY = sy;
      this.screenTime = 0;
      this.dark = false;
    } else {
      this.screenTime++;
    }
  }
}
