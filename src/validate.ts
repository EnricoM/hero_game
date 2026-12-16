import { Level, T_LAVA, T_WALL, T_WATER } from './level';

export interface ValidationReport {
  errors: string[];
  /** Number of destructible-wall windows crossed on the route that crosses the fewest. */
  wallCost: number;
}

export type Window = readonly [number, number];

const ENEMY_KINDS = new Set(['spider', 'bat', 'moth', 'worm']);

const DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

interface WindowInfo {
  walls: number;
  water: number;
  /** Lava within one tile of the window (two above it: the hero overshoots upward when climbing). */
  nearLava: boolean;
}

/**
 * A 2x2 tile window is the smallest area the hero (8x14 px) can always fit through.
 * Returns null when blocked (rock or lava), otherwise how many wall/water tiles it holds.
 */
function windowInfo(level: Level, tx: number, ty: number): WindowInfo | null {
  let walls = 0;
  let water = 0;
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 2; i++) {
      const x = tx + i;
      const y = ty + j;
      if (x < 0 || y < 0 || x >= level.width || y >= level.height) return null;
      const t = level.tileAt(x, y);
      if (t === T_LAVA) return null;
      if (t === T_WALL) walls++;
      else if (level.isSolid(x, y)) return null;
      else if (t === T_WATER) water++;
    }
  }
  let nearLava = false;
  for (let j = ty - 2; j <= ty + 2 && !nearLava; j++) {
    for (let i = tx - 1; i <= tx + 2; i++) {
      if (level.tileAt(i, j) === T_LAVA) {
        nearLava = true;
        break;
      }
    }
  }
  return { walls, water, nearLava };
}

export function hasWall(level: Level, win: Window): boolean {
  const info = windowInfo(level, win[0], win[1]);
  return !!info && info.walls > 0;
}

/** Tiny binary min-heap used by the route planner. */
class Heap {
  private readonly items: Array<[number, number]> = [];

  get size(): number {
    return this.items.length;
  }

  push(cost: number, node: number): void {
    const a = this.items;
    a.push([cost, node]);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p]![0] <= a[i]![0]) break;
      [a[p], a[i]] = [a[i]!, a[p]!];
      i = p;
    }
  }

  pop(): [number, number] {
    const a = this.items;
    const top = a[0]!;
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l]![0] < a[m]![0]) m = l;
        if (r < a.length && a[r]![0] < a[m]![0]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i]!, a[m]!];
        i = m;
      }
    }
    return top;
  }
}

/**
 * Cheapest route of 2x2 windows from the start to the miner (walls and water have extra cost,
 * lava and rock are impassable). Returns null if the miner is unreachable.
 */
export function findRoute(
  level: Level,
  wallPenalty = 40,
  waterPenalty = 3,
  lavaPenalty = 0,
  from?: Window,
): { path: Window[]; cost: number } | null {
  const start = level.spawnsOf('start')[0];
  const miner = level.spawnsOf('miner')[0];
  if (!start || !miner) return null;
  const origin: Window = from ?? [start.tx, start.ty - 1];

  const idx = (x: number, y: number) => y * level.width + x;
  const dist = new Float64Array(level.width * level.height).fill(Infinity);
  const prev = new Int32Array(level.width * level.height).fill(-1);
  if (!windowInfo(level, origin[0], origin[1])) return null;
  const s = idx(origin[0], origin[1]);
  dist[s] = 0;
  const heap = new Heap();
  heap.push(0, s);

  const goals = new Set([idx(miner.tx, miner.ty - 1), idx(miner.tx - 1, miner.ty - 1)]);
  let goal = -1;
  while (heap.size) {
    const [d, node] = heap.pop();
    if (d > dist[node]!) continue;
    if (goals.has(node)) {
      goal = node;
      break;
    }
    const x = node % level.width;
    const y = (node - x) / level.width;
    for (const [dx, dy] of DIRS) {
      const info = windowInfo(level, x + dx, y + dy);
      if (!info) continue;
      const nd = d + 1 + (info.walls ? wallPenalty : 0) + info.water * waterPenalty + (info.nearLava ? lavaPenalty : 0);
      const n = idx(x + dx, y + dy);
      if (nd < dist[n]!) {
        dist[n] = nd;
        prev[n] = node;
        heap.push(nd, n);
      }
    }
  }
  if (goal < 0) return null;

  const path: Window[] = [];
  for (let n = goal; n >= 0; n = prev[n]!) {
    const x = n % level.width;
    path.push([x, (n - x) / level.width]);
  }
  path.reverse();
  return { path, cost: dist[goal]! };
}

export function validateLevel(level: Level): ValidationReport {
  const errors: string[] = [];
  const starts = level.spawnsOf('start');
  const miners = level.spawnsOf('miner');
  if (starts.length !== 1) errors.push(`expected exactly one start, found ${starts.length}`);
  if (miners.length !== 1) errors.push(`expected exactly one miner, found ${miners.length}`);
  if (errors.length) return { errors, wallCost: Infinity };

  const start = starts[0]!;
  const miner = miners[0]!;

  if (!level.isSolid(start.tx, start.ty + 1)) errors.push('start has no floor beneath it');
  if (!level.isSolid(miner.tx, miner.ty + 1)) errors.push('miner has no floor beneath it');

  for (const s of level.spawns) {
    const t = level.tileAt(s.tx, s.ty);
    if (t === T_LAVA) errors.push(`${s.kind} at ${s.tx},${s.ty} sits in lava`);
    if (level.isSolid(s.tx, s.ty)) errors.push(`${s.kind} at ${s.tx},${s.ty} is buried in rock`);
    if (s.kind === 'raft' && level.tileAt(s.tx + 1, s.ty + 1) !== T_WATER) errors.push(`raft at ${s.tx},${s.ty} has no water below`);
    if (s.kind === 'worm' && !level.isSolid(s.tx, s.ty + 1)) errors.push(`worm at ${s.tx},${s.ty} floats`);
    if (s.kind === 'spider') {
      for (let k = 1; k <= 3; k++) {
        if (level.isSolid(s.tx, s.ty + k)) errors.push(`spider at ${s.tx},${s.ty} has no room to hang`);
      }
    }
    if (ENEMY_KINDS.has(s.kind)) {
      if (Math.hypot(s.tx - start.tx, s.ty - start.ty) < 6) errors.push(`${s.kind} at ${s.tx},${s.ty} is too close to the start`);
      if (Math.hypot(s.tx - miner.tx, s.ty - miner.ty) < 3) errors.push(`${s.kind} at ${s.tx},${s.ty} is too close to the miner`);
    }
  }

  // A huge wall penalty makes the planner cross as few wall windows as possible.
  const route = findRoute(level, 1000, 0);
  if (!route) {
    errors.push('miner is unreachable from the start');
    return { errors, wallCost: Infinity };
  }
  return { errors, wallCost: route.path.filter((w) => hasWall(level, w)).length };
}
