import { LEVEL_DEFS } from '../src/levels';
import { Level } from '../src/level';
import { validateLevel } from '../src/validate';

const only = process.argv[2] ? Number(process.argv[2]) : null;
LEVEL_DEFS.forEach((def, i) => {
  if (only !== null && only !== i + 1) return;
  const level = new Level(def);
  const rep = validateLevel(level);
  console.log(`\n=== ${i + 1} ${def.name} ${level.width}x${level.height} wallCost=${rep.wallCost} errors=${rep.errors.join('; ')}`);
  def.rows.forEach((r, y) => console.log(String(y).padStart(2) + (y % 20 === 0 ? '|' : ' ') + r.replace(/#/g, '█')));
});
