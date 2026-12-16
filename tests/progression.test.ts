import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Game } from '../src/game';
import type { Input } from '../src/input';
import { LEVEL_DEFS } from '../src/levels';
import type { Sound } from '../src/audio';
import { NO_CONTROLS } from '../src/world';

const played: string[] = [];
const sound = {
  play: (name: string) => played.push(name),
  unlock: () => undefined,
  setRotor: () => undefined,
  toggleMute: () => undefined,
} as unknown as Sound;
// Every frame counts as a tap of the start key, which skips intros, tallies and the victory screen.
const input = {
  beginStep: () => undefined,
  menu: () => ({ start: true, pause: false, mute: false }),
  controls: () => NO_CONTROLS,
} as unknown as Input;

beforeEach(() => {
  played.length = 0;
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
});

function runUntil(game: Game, done: () => boolean, limit = 5000): void {
  for (let i = 0; i < limit && !done(); i++) game.update(input);
  expect(done()).toBe(true);
}

/** Starts a game at the given level and rescues the miner as soon as play begins. */
function startAndRescue(game: Game): void {
  runUntil(game, () => game.mode === 'play');
  game.world.state = 'rescued';
  game.world.stateTimer = 1000;
}

describe('level progression', () => {
  it('advances from level 8 straight to level 9', () => {
    const game = new Game(sound, 7);
    game.update(input); // title -> intro
    expect(game.world.level.name).toBe('THE DEEP');
    startAndRescue(game);
    runUntil(game, () => game.mode === 'intro');
    expect(game.levelIndex).toBe(8);
    expect(game.loops).toBe(0);
    expect(game.world.level.name).toBe('WORM WARREN');
  });

  it('enters the requested level and clamps out-of-range requests to the last one', () => {
    const ninth = new Game(sound, 8);
    ninth.update(input);
    expect(ninth.levelIndex).toBe(8);
    expect(ninth.world.level.name).toBe('WORM WARREN');

    const far = new Game(sound, 99);
    far.update(input);
    expect(far.levelIndex).toBe(LEVEL_DEFS.length - 1);
  });

  it('walks through all twenty mines in order, celebrates, and only then starts the harder loop', () => {
    const game = new Game(sound, 0);
    game.update(input);
    for (let i = 0; i < LEVEL_DEFS.length; i++) {
      expect(game.levelIndex).toBe(i);
      expect(game.loops).toBe(0);
      expect(game.world.level.name).toBe(LEVEL_DEFS[i]!.name);
      startAndRescue(game);
      if (i < LEVEL_DEFS.length - 1) runUntil(game, () => game.mode === 'intro');
    }

    runUntil(game, () => game.mode === 'victory');
    expect(game.levelIndex).toBe(LEVEL_DEFS.length - 1);
    expect(game.loops).toBe(0);
    expect(played).toContain('victory');
    expect(game.score).toBeGreaterThanOrEqual(5000 + LEVEL_DEFS.length * 1000);

    runUntil(game, () => game.mode === 'intro');
    expect(game.levelIndex).toBe(0);
    expect(game.loops).toBe(1);
    expect(game.world.level.name).toBe(LEVEL_DEFS[0]!.name);
  });
});
