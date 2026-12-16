import { SCREEN_TH, SCREEN_TW, TILE } from './constants';

export const T_AIR = 0;
export const T_ROCK = 1;
export const T_WALL = 2;
export const T_LAVA = 3;
export const T_WATER = 4;

export type SpawnKind = 'start' | 'miner' | 'spider' | 'bat' | 'moth' | 'worm' | 'lantern' | 'raft';

export interface Spawn {
  kind: SpawnKind;
  tx: number;
  ty: number;
}

export interface LevelDef {
  name: string;
  theme: number;
  /** Multiplier applied to the power drain. */
  drain: number;
  rows: string[];
}

const SPAWN_CHARS: Record<string, SpawnKind> = {
  S: 'start',
  M: 'miner',
  s: 'spider',
  b: 'bat',
  o: 'moth',
  t: 'worm',
  l: 'lantern',
  r: 'raft',
};

export class Level {
  private static nextId = 1;
  /** Unique per instance: renderer caches are keyed on it so a rebuilt level never shows stale tiles. */
  readonly id = Level.nextId++;
  readonly name: string;
  readonly theme: number;
  readonly drain: number;
  readonly width: number;
  readonly height: number;
  readonly screensX: number;
  readonly screensY: number;
  readonly tiles: Uint8Array;
  readonly spawns: Spawn[] = [];
  /** Bumped whenever a tile on that screen changes, so renderers can refresh caches. */
  readonly screenRevision: number[];

  constructor(def: LevelDef) {
    const rows = def.rows;
    this.name = def.name;
    this.theme = def.theme;
    this.drain = def.drain;
    this.height = rows.length;
    this.width = rows[0]?.length ?? 0;
    if (this.width === 0 || this.width % SCREEN_TW !== 0 || this.height % SCREEN_TH !== 0) {
      throw new Error(`Level "${def.name}" must be a multiple of ${SCREEN_TW}x${SCREEN_TH} tiles`);
    }
    this.screensX = this.width / SCREEN_TW;
    this.screensY = this.height / SCREEN_TH;
    this.screenRevision = new Array(this.screensX * this.screensY).fill(0);
    this.tiles = new Uint8Array(this.width * this.height);

    rows.forEach((row, ty) => {
      if (row.length !== this.width) {
        throw new Error(`Level "${def.name}" row ${ty} has width ${row.length}, expected ${this.width}`);
      }
      for (let tx = 0; tx < this.width; tx++) {
        const ch = row[tx]!;
        let tile = T_AIR;
        switch (ch) {
          case '#':
            tile = T_ROCK;
            break;
          case 'D':
            tile = T_WALL;
            break;
          case 'L':
            tile = T_LAVA;
            break;
          case '~':
            tile = T_WATER;
            break;
          case '.':
          case ' ':
            break;
          default: {
            const kind = SPAWN_CHARS[ch];
            if (!kind) throw new Error(`Level "${def.name}": unknown tile "${ch}" at ${tx},${ty}`);
            this.spawns.push({ kind, tx, ty });
          }
        }
        this.tiles[ty * this.width + tx] = tile;
      }
    });
  }

  tileAt(tx: number, ty: number): number {
    if (tx < 0 || ty < 0 || tx >= this.width || ty >= this.height) return T_ROCK;
    return this.tiles[ty * this.width + tx]!;
  }

  isSolid(tx: number, ty: number): boolean {
    const t = this.tileAt(tx, ty);
    return t === T_ROCK || t === T_WALL;
  }

  setTile(tx: number, ty: number, tile: number): void {
    if (tx < 0 || ty < 0 || tx >= this.width || ty >= this.height) return;
    this.tiles[ty * this.width + tx] = tile;
    this.screenRevision[this.screenIndex(Math.floor(tx / SCREEN_TW), Math.floor(ty / SCREEN_TH))]!++;
  }

  screenIndex(sx: number, sy: number): number {
    return sy * this.screensX + sx;
  }

  get pixelWidth(): number {
    return this.width * TILE;
  }

  get pixelHeight(): number {
    return this.height * TILE;
  }

  spawnsOf(kind: SpawnKind): Spawn[] {
    return this.spawns.filter((s) => s.kind === kind);
  }
}

/** Small helper for authoring levels as carved-out rock. */
export class LevelBuilder {
  private readonly grid: string[][];
  readonly width: number;
  readonly height: number;

  constructor(
    screensX: number,
    screensY: number,
  ) {
    this.width = screensX * SCREEN_TW;
    this.height = screensY * SCREEN_TH;
    this.grid = Array.from({ length: this.height }, () => new Array<string>(this.width).fill('#'));
  }

  fill(x: number, y: number, w: number, h: number, ch: string): this {
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        if (i >= 0 && j >= 0 && i < this.width && j < this.height) this.grid[j]![i] = ch;
      }
    }
    return this;
  }

  /** Carve open air (x, y, width, height). */
  carve(x: number, y: number, w: number, h: number): this {
    return this.fill(x, y, w, h, '.');
  }

  rock(x: number, y: number, w: number, h: number): this {
    return this.fill(x, y, w, h, '#');
  }

  wall(x: number, y: number, w: number, h: number): this {
    return this.fill(x, y, w, h, 'D');
  }

  lava(x: number, y: number, w: number, h: number): this {
    return this.fill(x, y, w, h, 'L');
  }

  water(x: number, y: number, w: number, h: number): this {
    return this.fill(x, y, w, h, '~');
  }

  put(x: number, y: number, ch: string): this {
    return this.fill(x, y, 1, 1, ch);
  }

  rows(): string[] {
    return this.grid.map((r) => r.join(''));
  }
}
