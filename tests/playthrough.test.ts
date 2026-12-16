import { describe, expect, it } from 'vitest';
import { START_DYNAMITE } from '../src/constants';
import { Level, type LevelDef } from '../src/level';
import { LEVEL_DEFS } from '../src/levels';
import { findRoute, hasWall } from '../src/validate';
import { NO_CONTROLS, World, type Controls } from '../src/world';

interface Result {
  rescued: boolean;
  frames: number;
  power: number;
  dynamiteUsed: number;
  reason: string;
}

/**
 * A simple autopilot that follows the planner's route through the real simulation using only
 * the player's controls (arrows/up/dynamite). Creatures are removed so this checks the layout,
 * the flight physics, the dynamite plugs and the power budget; lava, blasts and power still kill.
 */
function autopilot(def: LevelDef, maxFrames = 16000): Result {
  const level = new Level(def);
  const world = new World(level);
  for (const e of world.enemies) e.alive = false;
  let route = findRoute(level, 40, 3, 8);
  if (!route) return { rescued: false, frames: 0, power: 0, dynamiteUsed: 0, reason: 'no route' };
  let path = route.path;
  const centerOf = (w: readonly [number, number]): [number, number] => [(w[0] + 1) * 8, (w[1] + 1) * 8];

  const replan = (): boolean => {
    const tx = Math.round(world.heroCenterX / 8) - 1;
    const ty = Math.round(world.heroCenterY / 8) - 1;
    for (const [dx, dy] of [[0, 0], [0, -1], [-1, 0], [1, 0], [0, 1], [-1, -1], [1, -1]] as const) {
      const r = findRoute(level, 40, 3, 8, [tx + dx, ty + dy]);
      if (r) {
        route = r;
        path = r.path;
        return true;
      }
    }
    return false;
  };

  let i = 0;
  let mode: 'follow' | 'retreat' | 'wait' = 'follow';
  let retreatIdx = 0;
  let best = 0;
  let bestFrame = 0;
  let lastX = world.hero.x;
  let lastY = world.hero.y;
  let stillFrames = 0;

  const near = (w: readonly [number, number], tol: number) => {
    const [cx, cy] = centerOf(w);
    return Math.abs(cx - world.heroCenterX) < tol && Math.abs(cy - world.heroCenterY) < tol;
  };
  const steer = (w: readonly [number, number]): Controls => {
    const [cx, cy] = centerOf(w);
    const dx = cx - world.heroCenterX;
    // Aim a pixel high: the hero is 14px tall inside a 16px window.
    const dy = cy - 1 - world.heroCenterY;
    return {
      ...NO_CONTROLS,
      left: dx < -1.5,
      right: dx > 1.5,
      up: dy < -1 || (Math.abs(dy) <= 1 && world.hero.vy > 0.1),
    };
  };

  for (let frame = 0; frame < maxFrames; frame++) {
    if (world.state === 'rescued') {
      return { rescued: true, frames: frame, power: world.power, dynamiteUsed: START_DYNAMITE - world.dynamiteLeft, reason: 'ok' };
    }
    if (world.state === 'dead') {
      return { rescued: false, frames: frame, power: world.power, dynamiteUsed: START_DYNAMITE - world.dynamiteLeft, reason: `died: ${world.deathCause} at tile ${Math.floor(world.heroCenterX / 8)},${Math.floor(world.heroCenterY / 8)}` };
    }

    let c: Controls;
    if (mode === 'follow') {
      const nextBlocked = i + 1 < path.length && hasWall(level, path[i + 1]!);
      if (nextBlocked && near(path[i]!, 6)) {
        // Press against the wall (like a player would), then drop the stick once we stop moving.
        const horizontal = path[i + 1]![1] === path[i]![1];
        const moved = horizontal ? Math.abs(world.hero.x - lastX) : Math.abs(world.hero.y - lastY);
        stillFrames = moved < 0.05 ? stillFrames + 1 : 0;
        if (stillFrames > 6) {
          if (world.dynamiteLeft === 0) {
            return { rescued: false, frames: frame, power: world.power, dynamiteUsed: START_DYNAMITE, reason: `out of dynamite at window ${path[i]!.join(',')}` };
          }
          retreatIdx = Math.max(0, i - 7);
          i = retreatIdx;
          mode = 'retreat';
          stillFrames = 0;
          c = { ...NO_CONTROLS, bomb: true };
        } else {
          c = steer(path[i + 1]!);
        }
      } else if (near(path[i]!, 6)) {
        if (i < path.length - 1) i++;
        c = steer(path[i]!);
      } else {
        c = steer(path[i]!);
      }
    } else if (mode === 'retreat') {
      c = steer(path[retreatIdx]!);
      if (near(path[retreatIdx]!, 6)) mode = 'wait';
    } else {
      c = steer(path[retreatIdx]!);
      if (world.dynamites.length === 0) {
        mode = 'follow';
        if (replan()) {
          i = 0;
          best = 0;
          bestFrame = frame;
        }
      }
    }
    lastX = world.hero.x;
    lastY = world.hero.y;
    world.update(c);

    if (i > best) {
      best = i;
      bestFrame = frame;
    } else if (frame - bestFrame > 1500) {
      return { rescued: false, frames: frame, power: world.power, dynamiteUsed: START_DYNAMITE - world.dynamiteLeft, reason: `stuck at window ${path[i]!.join(',')} (mode ${mode}), hero at ${world.heroCenterX.toFixed(0)},${world.heroCenterY.toFixed(0)}` };
    }
  }
  return { rescued: false, frames: maxFrames, power: world.power, dynamiteUsed: START_DYNAMITE - world.dynamiteLeft, reason: 'timed out' };
}

describe('autopilot playthrough', () => {
  for (const [n, def] of LEVEL_DEFS.entries()) {
    it(`level ${n + 1} (${def.name}) can be flown to the miner within the power and dynamite budget`, () => {
      const r = autopilot(def);
      console.log(`L${n + 1} ${def.name}: ${r.reason} frames=${r.frames} power=${r.power.toFixed(0)} dynamite=${r.dynamiteUsed}`);
      expect(r.reason).toBe('ok');
      expect(r.dynamiteUsed).toBeLessThanOrEqual(START_DYNAMITE);
      expect(r.power).toBeGreaterThan(200);
    });
  }

  // Levels with two routes must be completable whichever way the player goes: seal the cheaper one.
  const sealed = (def: LevelDef, x: number, y: number, w: number, h: number): LevelDef => ({
    ...def,
    rows: def.rows.map((row, ty) => (ty >= y && ty < y + h ? row.slice(0, x) + '#'.repeat(w) + row.slice(x + w) : row)),
  });
  const find = (name: string) => LEVEL_DEFS.find((d) => d.name === name)!;
  const alternatives: Array<[string, LevelDef]> = [
    ['CLOCKWORK CRYPT through the plugs of floor A', sealed(find('CLOCKWORK CRYPT'), 64, 14, 6, 10)],
    ['TWIN FORGES through the flooded lower forge', sealed(find('TWIN FORGES'), 14, 15, 6, 7)],
  ];
  for (const [label, def] of alternatives) {
    it(`${label} can also be flown to the miner`, () => {
      const r = autopilot(def);
      console.log(`ALT ${label}: ${r.reason} frames=${r.frames} power=${r.power.toFixed(0)} dynamite=${r.dynamiteUsed}`);
      expect(r.reason).toBe('ok');
      expect(r.dynamiteUsed).toBeLessThanOrEqual(START_DYNAMITE);
      expect(r.power).toBeGreaterThan(100);
    });
  }
});
