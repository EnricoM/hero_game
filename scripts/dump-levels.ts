import { LEVEL_DEFS } from '../src/levels';
import { Level } from '../src/level';
import { validateLevel } from '../src/validate';

// Usage: npx tsx scripts/dump-levels.ts [levelNumber] [--summary]
const args = process.argv.slice(2);
const summary = args.includes('--summary');
const only = args.find((a) => /^\d+$/.test(a));
const wanted = only ? Number(only) : null;

LEVEL_DEFS.forEach((def, i) => {
  if (wanted !== null && wanted !== i + 1) return;
  const level = new Level(def);
  const rep = validateLevel(level);
  console.log(`\n=== ${i + 1} ${def.name} ${level.width}x${level.height} wallCost=${rep.wallCost} errors=${rep.errors.join('; ') || 'none'}`);
  if (!summary) def.rows.forEach((r, y) => console.log(String(y).padStart(2) + (y % 20 === 0 ? '|' : ' ') + r.replace(/#/g, '█')));
});
