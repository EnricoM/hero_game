import { describe, expect, it } from 'vitest';
import { LEVEL_DEFS } from '../src/levels';
import { Level } from '../src/level';
import { validateLevel } from '../src/validate';

describe('level data', () => {
  it('ships twenty levels with distinct names', () => {
    expect(LEVEL_DEFS).toHaveLength(20);
    expect(new Set(LEVEL_DEFS.map((d) => d.name)).size).toBe(20);
  });

  for (const def of LEVEL_DEFS) {
    describe(def.name, () => {
      const level = new Level(def);
      const report = validateLevel(level);

      it('is a whole number of 32x20 screens', () => {
        expect(level.width % 32).toBe(0);
        expect(level.height % 20).toBe(0);
      });

      it('is enclosed by rock', () => {
        for (let x = 0; x < level.width; x++) {
          expect(level.isSolid(x, 0)).toBe(true);
          expect(level.isSolid(x, level.height - 1)).toBe(true);
        }
        for (let y = 0; y < level.height; y++) {
          expect(level.isSolid(0, y)).toBe(true);
          expect(level.isSolid(level.width - 1, y)).toBe(true);
        }
      });

      it('is valid and the miner can be reached without touching lava', () => {
        expect(report.errors).toEqual([]);
      });

      it('needs a modest amount of dynamite', () => {
        expect(report.wallCost).toBeLessThanOrEqual(12);
      });
    });
  }
});
