import { describe, expect, it } from 'vitest';
import { Level, LevelBuilder, T_AIR, T_WALL } from '../src/level';
import { NO_CONTROLS, World, type Controls } from '../src/world';

/** One-screen (or wider) room with a floor on row 19; `setup` adds features. */
function room(setup: (b: LevelBuilder) => void, screensX = 1): World {
  const b = new LevelBuilder(screensX, 1);
  b.carve(1, 1, screensX * 32 - 4, 18);
  setup(b);
  // Seal a default miner inside the rock unless the test placed its own.
  if (!b.rows().some((r) => r.includes('M'))) b.put(screensX * 32 - 2, 2, 'M');
  return new World(new Level({ name: 'test', theme: 0, drain: 1, rows: b.rows() }));
}

function run(w: World, frames: number, c: Partial<Controls> = {}): void {
  for (let i = 0; i < frames; i++) w.update({ ...NO_CONTROLS, ...c });
}

describe('hero movement', () => {
  it('falls under gravity and lands on the floor', () => {
    const w = room((b) => b.put(5, 8, 'S'));
    run(w, 200);
    expect(w.hero.onGround).toBe(true);
    expect(w.hero.y + 14).toBe(19 * 8);
  });

  it('flies up while UP is held and burns extra power doing so', () => {
    const flying = room((b) => b.put(5, 18, 'S'));
    const idle = room((b) => b.put(5, 18, 'S'));
    const startY = flying.hero.y;
    run(flying, 60, { up: true });
    run(idle, 60);
    expect(flying.hero.y).toBeLessThan(startY - 20);
    expect(flying.power).toBeLessThan(idle.power);
  });

  it('walks on the ground and is stopped by rock', () => {
    const w = room((b) => b.put(5, 18, 'S').rock(9, 14, 1, 5));
    run(w, 200, { right: true });
    expect(w.hero.x + 8).toBe(9 * 8);
    expect(w.state).toBe('play');
  });
});

describe('laser', () => {
  it('kills a creature within range for points', () => {
    const w = room((b) => b.put(5, 18, 'S').put(12, 18, 't'));
    run(w, 1, { fire: true });
    run(w, 6);
    expect(w.enemies[0]!.dying).toBeGreaterThan(0);
    expect(w.events.some((e) => e.type === 'kill') || w.enemies[0]!.dying > 0).toBe(true);
  });

  it('is blocked by rock and cannot reach beyond its range', () => {
    const blocked = room((b) => b.put(5, 18, 'S').put(12, 18, 't').rock(8, 14, 1, 5));
    run(blocked, 1, { fire: true });
    run(blocked, 8);
    expect(blocked.enemies[0]!.dying).toBe(0);

    const far = room((b) => b.put(4, 18, 'S').put(20, 18, 't'));
    run(far, 1, { fire: true });
    run(far, 8);
    expect(far.enemies[0]!.dying).toBe(0);
  });

  it('costs power', () => {
    const w = room((b) => b.put(5, 18, 'S'));
    const before = w.power;
    run(w, 1, { fire: true });
    expect(before - w.power).toBeGreaterThan(2.5);
  });
});

describe('dynamite', () => {
  const walled = (b: LevelBuilder) => b.put(8, 18, 'S').wall(9, 15, 2, 4);

  it('destroys destructible walls, and the hero survives if he runs away', () => {
    const w = room(walled);
    expect(w.level.tileAt(9, 18)).toBe(T_WALL);
    run(w, 1, { bomb: true });
    expect(w.dynamiteLeft).toBe(5);
    run(w, 50, { left: true });
    run(w, 110);
    expect(w.level.tileAt(9, 18)).toBe(T_AIR);
    expect(w.level.tileAt(10, 17)).toBe(T_AIR);
    expect(w.state).toBe('play');
  });

  it('kills the hero if he stays at the blast', () => {
    const w = room(walled);
    run(w, 1, { bomb: true });
    run(w, 170);
    expect(w.state).toBe('dead');
    expect(w.deathCause).toBe('blast');
  });

  it('does not damage solid rock', () => {
    const w = room((b) => b.put(8, 18, 'S').rock(9, 15, 2, 4));
    run(w, 1, { bomb: true });
    run(w, 50, { left: true });
    run(w, 110);
    expect(w.state).toBe('play');
    expect(w.level.isSolid(9, 18)).toBe(true);
  });

  it('cannot drop more sticks than are left', () => {
    const w = room((b) => b.put(5, 18, 'S'));
    w.dynamiteLeft = 0;
    run(w, 1, { bomb: true });
    expect(w.dynamites).toHaveLength(0);
  });
});

describe('hazards', () => {
  it('lava kills on touch', () => {
    const w = room((b) => b.put(4, 18, 'S').lava(7, 18, 3, 1));
    run(w, 80, { right: true });
    expect(w.state).toBe('dead');
    expect(w.deathCause).toBe('lava');
  });

  it('running out of power costs a life', () => {
    const w = room((b) => b.put(5, 18, 'S'));
    w.power = 0.1;
    run(w, 5);
    expect(w.state).toBe('dead');
    expect(w.deathCause).toBe('power');
  });

  it('a spider on its thread kills the hero', () => {
    const w = room((b) => b.put(10, 8, 'S').rock(9, 9, 3, 1).put(10, 2, 's'));
    run(w, 200);
    expect(w.state).toBe('dead');
    expect(w.deathCause).toBe('enemy');
  });

  it('a lantern blacks out the screen until the hero changes screen', () => {
    const w = room((b) => b.put(3, 18, 'S').put(6, 18, 'l'), 2);
    run(w, 60, { right: true });
    expect(w.dark).toBe(true);
    run(w, 260, { right: true });
    expect(w.screenX).toBe(1);
    expect(w.dark).toBe(false);
  });
});

describe('rescue', () => {
  it('touching the miner rescues him and freezes the action', () => {
    const w = room((b) => b.put(4, 18, 'S').put(12, 18, 'M'));
    run(w, 120, { right: true });
    expect(w.state).toBe('rescued');
    expect(w.beam).toBeNull();
  });
});

describe('rafts', () => {
  it('carry the hero across the water', () => {
    const w = room((b) => b.put(12, 14, 'S').water(10, 16, 20, 3).put(11, 15, 'r'), 2);
    run(w, 30);
    expect(w.hero.onGround).toBe(true);
    const x0 = w.hero.x;
    run(w, 120);
    expect(w.hero.x).toBeGreaterThan(x0 + 30);
    expect(w.hero.inWater).toBe(false);
    expect(w.state).toBe('play');
  });
});
