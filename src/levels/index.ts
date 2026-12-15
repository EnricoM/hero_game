import { LevelBuilder, type LevelDef } from '../level';

/*
 * All levels are carved out of solid rock with the builder: coordinates are global tiles
 * (x, y, width, height). Each screen is 32x20 tiles.
 *
 * Legend for put(): S hero start, M trapped miner, s spider (thread anchor), b bat, o moth,
 * t worm, l lantern, r raft (the tile just above the water surface).
 */

function def(name: string, theme: number, drain: number, b: LevelBuilder): LevelDef {
  return { name, theme, drain, rows: b.rows() };
}

/** 1 - a gentle introduction: worm, spider, lava pit and a single dynamite plug. */
function firstDescent(): LevelDef {
  const b = new LevelBuilder(2, 2);
  b.carve(3, 3, 26, 14);
  b.rock(10, 10, 7, 2).rock(14, 3, 2, 3).rock(23, 3, 3, 2);
  b.put(5, 16, 'S').put(14, 16, 't');
  b.carve(20, 17, 6, 10);
  b.carve(4, 24, 26, 13);
  b.rock(6, 30, 6, 2).lava(12, 35, 8, 2);
  b.put(9, 24, 's');
  b.carve(30, 30, 5, 6).wall(33, 30, 2, 6);
  b.carve(35, 26, 20, 11);
  b.lava(41, 36, 5, 1);
  b.put(46, 29, 'b').put(52, 36, 'M');
  return def('FIRST DESCENT', 0, 0.8, b);
}

/** 2 - bats and moths over frozen halls. */
function batCavern(): LevelDef {
  const b = new LevelBuilder(2, 3);
  b.carve(3, 4, 24, 12);
  b.rock(12, 9, 4, 7).rock(6, 4, 3, 2).rock(19, 4, 4, 3);
  b.put(4, 15, 'S').put(20, 10, 'b').put(8, 8, 'b');
  b.carve(27, 10, 6, 6);
  b.carve(33, 4, 24, 12);
  b.rock(44, 4, 2, 4).lava(36, 15, 5, 1);
  b.put(38, 4, 's').put(48, 9, 'o');
  b.carve(50, 16, 6, 14);

  b.carve(34, 24, 24, 12);
  b.carve(6, 26, 30, 10);
  b.rock(18, 26, 3, 4).lava(22, 35, 6, 1);
  b.put(14, 26, 's').put(28, 30, 'b');
  b.carve(8, 36, 6, 14).wall(8, 38, 6, 2);

  b.carve(4, 44, 28, 12);
  b.carve(30, 48, 27, 8);
  b.rock(14, 44, 3, 4).lava(24, 55, 4, 1).lava(46, 55, 3, 1);
  b.put(18, 55, 't').put(40, 52, 'b').put(54, 55, 'M');
  return def('BAT CAVERN', 1, 0.9, b);
}

/** 3 - lanterns plunge the screen into darkness; moths hunt you in the gloom. */
function darkGallery(): LevelDef {
  const b = new LevelBuilder(3, 2);
  b.carve(3, 5, 90, 10);
  b.rock(20, 5, 3, 4).rock(40, 5, 4, 3).rock(58, 5, 3, 5).rock(76, 5, 5, 3);
  b.rock(30, 11, 5, 4).rock(66, 10, 4, 5);
  b.put(4, 14, 'S').put(14, 14, 't').put(48, 14, 't');
  b.put(26, 9, 'l').put(62, 8, 'l');
  b.put(36, 6, 's').put(52, 5, 's');
  b.put(34, 8, 'o').put(72, 9, 'o');
  b.carve(86, 15, 6, 14).wall(86, 17, 6, 2);

  b.carve(3, 24, 90, 10);
  b.rock(70, 24, 4, 4).rock(48, 24, 3, 3).rock(24, 24, 5, 4);
  b.lava(58, 33, 10, 1).lava(30, 33, 8, 1);
  b.put(66, 26, 'l').put(40, 28, 'l');
  b.put(76, 24, 's').put(12, 24, 's').put(54, 29, 'o').put(20, 29, 'b');
  b.put(4, 33, 'M');
  return def('DARK GALLERY', 2, 1.0, b);
}

/** 4 - flooded workings: cross the pools by raft (or fly over them). */
function floodedWorkings(): LevelDef {
  const b = new LevelBuilder(3, 3);
  b.carve(3, 4, 90, 12);
  b.rock(10, 4, 3, 3).rock(70, 4, 4, 4).rock(20, 12, 4, 4);
  b.water(28, 12, 26, 4).put(29, 11, 'r');
  b.lava(62, 15, 8, 1);
  b.put(4, 15, 'S').put(40, 7, 'b').put(76, 12, 'o').put(60, 4, 's');
  b.carve(86, 16, 6, 14).wall(86, 18, 6, 3);

  b.carve(3, 24, 90, 12);
  b.rock(14, 24, 4, 4).rock(80, 24, 3, 5);
  b.water(40, 32, 30, 4).put(41, 31, 'r');
  b.put(20, 24, 's').put(78, 35, 't').put(30, 29, 'o').put(60, 27, 'b');
  b.carve(6, 36, 6, 14).wall(6, 38, 6, 2);

  b.carve(3, 44, 90, 12);
  b.rock(46, 44, 3, 4).rock(10, 52, 3, 4);
  b.water(18, 52, 22, 4).put(19, 51, 'r');
  b.water(56, 52, 22, 4).put(57, 51, 'r');
  b.lava(42, 55, 8, 1);
  b.put(84, 55, 't').put(30, 47, 'b').put(66, 47, 'b').put(90, 55, 'M');
  return def('FLOODED WORKINGS', 6, 1.1, b);
}

/** 5 - a tall hollow dripping with spiders and stacked dynamite plugs. */
function spiderHollow(): LevelDef {
  const b = new LevelBuilder(2, 4);
  b.carve(3, 4, 58, 12);
  b.rock(20, 10, 6, 6).rock(36, 4, 4, 3);
  b.put(4, 15, 'S').put(12, 4, 's').put(28, 4, 's').put(44, 4, 's');
  b.carve(54, 16, 6, 14).wall(54, 18, 6, 2);

  b.carve(3, 24, 58, 12);
  b.rock(14, 30, 6, 6).rock(40, 24, 4, 4);
  b.put(10, 24, 's').put(22, 24, 's').put(34, 24, 's').put(48, 24, 's').put(30, 30, 'l');
  b.carve(4, 36, 6, 14).wall(4, 38, 6, 2);

  b.carve(3, 44, 58, 12);
  b.lava(14, 55, 8, 1).lava(36, 55, 8, 1);
  b.rock(26, 46, 4, 4);
  b.put(16, 44, 's').put(30, 52, 'b').put(44, 44, 's').put(50, 55, 't');
  b.carve(54, 56, 6, 14).wall(54, 58, 6, 3);

  b.carve(3, 64, 58, 12);
  b.rock(24, 64, 4, 5).rock(40, 70, 6, 6);
  b.lava(14, 75, 8, 1);
  b.put(34, 64, 's').put(46, 72, 'o').put(30, 75, 't').put(5, 75, 'M');
  return def('SPIDER HOLLOW', 3, 1.15, b);
}

/** 6 - magma veins: floors of lava with stone islands, and a lava-lined shaft. */
function magmaVeins(): LevelDef {
  const b = new LevelBuilder(3, 3);
  b.carve(3, 4, 90, 12);
  b.lava(3, 13, 90, 3);
  b.rock(3, 13, 10, 3).rock(26, 13, 8, 3).rock(50, 13, 6, 3).rock(70, 13, 7, 3).rock(84, 13, 9, 3);
  b.rock(40, 4, 4, 3).rock(62, 4, 5, 2);
  b.put(5, 12, 'S').put(30, 8, 'b').put(56, 7, 'b').put(74, 8, 'o').put(46, 4, 's');
  b.carve(86, 13, 6, 17).lava(90, 16, 2, 10).wall(86, 22, 4, 2);

  b.carve(3, 24, 90, 12);
  b.lava(3, 33, 90, 3);
  b.rock(80, 33, 13, 3).rock(56, 33, 8, 3).rock(34, 33, 8, 3).rock(3, 33, 12, 3);
  b.rock(46, 24, 4, 4).rock(20, 24, 6, 3);
  b.put(60, 30, 'l').put(72, 28, 'b').put(40, 29, 'o').put(24, 27, 's').put(10, 28, 'b');
  b.carve(6, 33, 6, 17).wall(6, 38, 6, 2);

  b.carve(3, 44, 90, 12);
  b.lava(3, 53, 90, 3);
  b.rock(3, 53, 12, 3).rock(30, 53, 7, 3).rock(52, 53, 6, 3).rock(72, 53, 8, 3);
  b.rock(40, 44, 4, 4);
  b.put(34, 50, 'l').put(60, 49, 'o').put(48, 48, 's').put(24, 48, 'b');
  b.carve(80, 45, 12, 11).rock(80, 53, 12, 3).lava(80, 55, 3, 1);
  b.wall(82, 48, 2, 5);
  b.put(90, 52, 'M');
  return def('MAGMA VEINS', 7, 1.2, b);
}

/** 7 - a maze of branching shafts: lava seals the false routes. */
function crystalMaze(): LevelDef {
  const b = new LevelBuilder(3, 4);
  // Row 0
  b.carve(3, 4, 90, 12);
  b.rock(16, 4, 4, 4).rock(34, 11, 5, 5).rock(56, 4, 5, 3).rock(74, 11, 4, 5);
  b.put(4, 15, 'S').put(26, 10, 'b').put(48, 8, 'o').put(66, 5, 's').put(46, 15, 't');
  b.carve(6, 16, 6, 14).lava(6, 22, 6, 3); // dead end: sealed by lava
  b.carve(84, 16, 6, 14).wall(84, 19, 6, 2);
  // Row 1
  b.carve(3, 24, 90, 12);
  b.rock(24, 24, 4, 4).rock(44, 31, 6, 5).rock(64, 24, 4, 5);
  b.put(30, 31, 'b').put(56, 28, 'o').put(76, 24, 's').put(36, 35, 't').put(50, 29, 'l');
  b.carve(6, 36, 6, 14).wall(6, 40, 6, 2);
  b.carve(84, 36, 6, 14).lava(84, 41, 6, 3);
  // Row 2
  b.carve(3, 44, 90, 12);
  b.rock(20, 44, 5, 4).rock(40, 51, 5, 5).rock(62, 44, 4, 4).rock(78, 51, 4, 5);
  b.lava(14, 55, 6, 1).lava(52, 55, 8, 1);
  b.put(16, 46, 's').put(34, 49, 'o').put(58, 49, 'b').put(70, 55, 't').put(84, 48, 'l');
  b.carve(84, 56, 6, 14).wall(84, 58, 6, 3);
  b.carve(6, 56, 6, 14).lava(6, 60, 6, 3);
  // Row 3
  b.carve(3, 64, 90, 12);
  b.rock(24, 64, 5, 5).rock(46, 71, 5, 5).rock(66, 64, 5, 4);
  b.lava(34, 75, 6, 1).lava(56, 75, 6, 1);
  b.put(30, 70, 'b').put(52, 68, 'o').put(74, 66, 's').put(40, 75, 't');
  b.carve(8, 70, 12, 6).wall(20, 70, 2, 6).rock(8, 74, 12, 2).put(10, 73, 'M');
  return def('CRYSTAL MAZE', 4, 1.3, b);
}

/** 8 - the deepest workings: every hazard, long halls, thick plugs. */
function theDeep(): LevelDef {
  const b = new LevelBuilder(4, 3);
  // Row 0
  b.carve(3, 4, 122, 12);
  b.rock(14, 4, 4, 4).rock(34, 11, 6, 5).rock(56, 4, 5, 4).rock(80, 11, 5, 5).rock(100, 4, 5, 3);
  b.water(60, 13, 14, 3).put(61, 12, 'r');
  b.lava(88, 15, 8, 1).lava(22, 15, 6, 1);
  b.put(4, 15, 'S').put(24, 9, 'b').put(46, 7, 'o').put(70, 5, 's').put(94, 9, 'b').put(108, 15, 't').put(44, 5, 's').put(86, 4, 's');
  b.put(76, 10, 'l');
  b.carve(116, 16, 6, 14).wall(116, 19, 6, 3);
  // Row 1
  b.carve(3, 24, 122, 12);
  b.rock(100, 24, 4, 5).rock(78, 31, 6, 5).rock(52, 24, 5, 4).rock(26, 31, 5, 5);
  b.water(36, 33, 16, 3).put(37, 32, 'r');
  b.lava(60, 35, 12, 1).lava(8, 35, 6, 1);
  b.put(110, 30, 'o').put(90, 28, 'b').put(66, 28, 'o').put(40, 28, 'b').put(20, 24, 's').put(72, 24, 's').put(94, 35, 't');
  b.put(62, 29, 'l');
  b.carve(4, 36, 6, 14).wall(4, 39, 6, 3);
  // Row 2
  b.carve(3, 44, 122, 12);
  b.rock(24, 44, 4, 4).rock(48, 51, 6, 5).rock(72, 44, 5, 4).rock(96, 51, 5, 5);
  b.water(60, 53, 22, 3).put(61, 52, 'r');
  b.lava(30, 55, 10, 1).lava(104, 55, 8, 1);
  b.put(16, 48, 'b').put(38, 49, 'o').put(66, 47, 's').put(90, 50, 'o').put(108, 48, 'b').put(44, 55, 't').put(84, 44, 's').put(58, 48, 'l');
  b.rock(114, 52, 10, 4).wall(112, 48, 2, 8).put(118, 51, 'M');
  return def('THE DEEP', 5, 1.4, b);
}

export const LEVEL_DEFS: LevelDef[] = [
  firstDescent(),
  batCavern(),
  darkGallery(),
  floodedWorkings(),
  spiderHollow(),
  magmaVeins(),
  crystalMaze(),
  theDeep(),
];
