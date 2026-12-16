import { LevelBuilder, type LevelDef } from '../level';
import { def } from './shared';

/*
 * Levels 9-20: the second half of the mine. Same legend as levels 1-8 (see index.ts).
 * Every level is checked by tests/levels.test.ts (reachability, spawn sanity) and flown end to end
 * by tests/playthrough.test.ts within the normal dynamite and power budget.
 */

/** 9 - low tunnels cut by stalactite gates; worms squat under the tight ones so the laser matters. */
function wormWarren(): LevelDef {
  const b = new LevelBuilder(3, 2);
  // Upper warren (rows 9-15) running right, then a plugged shaft down to the lower warren running left.
  b.carve(3, 9, 90, 7);
  b.rock(16, 9, 2, 4).rock(30, 9, 2, 3).rock(44, 9, 2, 4).rock(58, 12, 2, 4).rock(72, 9, 2, 4);
  b.put(4, 15, 'S');
  b.put(16, 15, 't').put(31, 15, 't').put(44, 15, 't').put(48, 15, 't').put(73, 15, 't');
  b.put(38, 11, 'b').put(66, 11, 'b').put(60, 9, 's').put(52, 12, 'l').put(80, 12, 'o');
  b.carve(86, 16, 6, 10).wall(86, 19, 6, 2);

  b.carve(3, 26, 90, 10);
  b.rock(28, 26, 2, 6).rock(56, 26, 2, 5);
  b.lava(40, 35, 5, 1).lava(64, 35, 6, 1);
  b.put(20, 35, 't').put(28, 35, 't').put(50, 35, 't').put(72, 35, 't');
  b.put(14, 26, 's').put(68, 26, 's').put(36, 30, 'o');
  b.put(4, 35, 'M');
  return def('WORM WARREN', 8, 1.1, b);
}

/** 10 - the great well: zig-zag down past shelves, lava drips and spiders to a vault door above the lava lake. */
function cinderWell(): LevelDef {
  const b = new LevelBuilder(2, 4);
  b.carve(3, 4, 18, 10);
  b.carve(20, 4, 40, 64);
  // Stalactites and a lava drip hanging over the first stage.
  b.rock(26, 4, 4, 10).lava(36, 4, 3, 10);
  // Shelves force a zig-zag: gap on the right, then the left, then the right again.
  b.rock(20, 20, 32, 2).rock(28, 32, 32, 2).rock(20, 44, 20, 2);
  // The lava lake, the porch in front of the vault door and the sealed miner's cell.
  b.lava(40, 58, 20, 10).lava(30, 60, 10, 8);
  b.rock(30, 56, 10, 4).rock(20, 56, 10, 12).rock(20, 40, 10, 12);
  b.wall(28, 52, 2, 4);
  b.put(5, 13, 'S').put(13, 13, 't');
  b.put(31, 4, 's').put(44, 4, 's').put(55, 4, 's');
  b.put(40, 26, 'b').put(46, 28, 'o');
  b.put(34, 34, 's').put(50, 34, 's').put(46, 38, 'l');
  b.put(35, 55, 't').put(50, 50, 'o');
  b.put(24, 55, 'M');
  return def('CINDER WELL', 9, 1.15, b);
}

/** 11 - a drowned vault: a raft pool, a long swim through a flooded gallery, then the sealed vault. */
function sunkenVault(): LevelDef {
  const b = new LevelBuilder(3, 3);
  b.carve(3, 6, 90, 10);
  b.water(24, 12, 34, 4).put(25, 11, 'r');
  b.rock(40, 6, 4, 3);
  b.put(4, 15, 'S').put(36, 9, 'b').put(66, 15, 't').put(70, 6, 's').put(76, 11, 'b');
  b.carve(86, 16, 6, 12).wall(86, 19, 6, 2);

  b.carve(3, 28, 90, 8);
  b.water(30, 28, 36, 8);
  b.rock(40, 28, 2, 4).rock(54, 32, 2, 4);
  b.put(12, 35, 't').put(20, 31, 'l').put(76, 35, 't');
  b.carve(4, 36, 6, 12).wall(4, 39, 6, 2);

  b.carve(3, 48, 90, 8);
  b.lava(20, 55, 6, 1);
  b.water(30, 52, 26, 4).put(31, 51, 'r');
  b.put(14, 48, 's').put(44, 50, 'b').put(62, 52, 'o').put(70, 55, 't').put(74, 50, 'l');
  b.wall(80, 48, 2, 8);
  b.put(88, 55, 'M');
  return def('SUNKEN VAULT', 10, 1.2, b);
}

/** 12 - nine tomb cells, one per screen. Every route to the miner needs two plugs; the dark cells guard both. */
function catacombs(): LevelDef {
  const b = new LevelBuilder(3, 3);
  for (const y of [4, 24, 44]) for (const x of [4, 35, 66]) b.carve(x, y, 26, 10);
  // Tunnels between neighbours (row y0+6..y0+9) and shafts between floors.
  b.carve(30, 10, 5, 4); // A-B
  b.carve(61, 10, 5, 4).wall(63, 10, 2, 4); // B-C plugged
  b.carve(30, 30, 5, 4); // D-E
  b.carve(30, 50, 5, 4); // G-H
  b.carve(61, 50, 5, 4).wall(63, 50, 2, 4); // H-I plugged
  b.carve(8, 14, 6, 10); // A-D
  b.carve(52, 14, 6, 10); // B-E
  b.carve(80, 14, 6, 10); // C-F
  b.carve(40, 34, 6, 10).wall(40, 37, 6, 2); // E-H plugged
  b.carve(72, 34, 6, 10).wall(72, 37, 6, 2); // F-I plugged
  // Furniture.
  b.rock(17, 10, 2, 4).rock(46, 4, 2, 5).rock(20, 24, 2, 5).rock(80, 24, 2, 4).rock(48, 30, 2, 4).rock(56, 44, 2, 5).rock(20, 50, 2, 4);
  b.put(5, 13, 'S').put(24, 13, 't');
  b.put(41, 8, 'b').put(54, 4, 's');
  b.put(70, 8, 'l').put(86, 9, 'o').put(88, 13, 't');
  b.put(12, 28, 's').put(26, 33, 't');
  b.put(38, 28, 'o').put(54, 24, 's').put(44, 31, 'l');
  b.put(70, 28, 'b').put(88, 33, 't');
  b.put(10, 52, 'o').put(24, 52, 'b');
  b.put(44, 48, 'o').put(60, 53, 't');
  b.put(88, 53, 'M');
  return def('CATACOMBS', 11, 1.25, b);
}

/** 13 - a river of lava along the floor of two long galleries; low ceilings squeeze the flight path. */
function lavaRiver(): LevelDef {
  const b = new LevelBuilder(4, 2);
  b.carve(3, 6, 122, 10);
  b.lava(3, 13, 122, 3);
  b.rock(3, 13, 16, 3).rock(34, 13, 5, 3).rock(58, 13, 8, 3).rock(84, 13, 5, 3).rock(106, 13, 19, 3);
  b.rock(40, 6, 12, 4).rock(70, 6, 12, 3).lava(24, 6, 2, 3).lava(96, 6, 2, 3);
  b.put(6, 12, 'S');
  b.put(28, 6, 's').put(58, 6, 's').put(90, 6, 's');
  b.put(62, 9, 'b').put(104, 9, 'b').put(76, 10, 'o').put(112, 10, 'o');
  b.carve(118, 13, 6, 13).wall(118, 19, 6, 2);

  b.carve(3, 26, 122, 10);
  b.lava(3, 33, 122, 3);
  b.rock(100, 33, 25, 3).rock(80, 33, 6, 3).rock(58, 33, 10, 3).rock(36, 33, 6, 3).rock(3, 33, 20, 3);
  b.rock(86, 26, 12, 4).rock(44, 26, 10, 3).lava(70, 26, 2, 3).lava(28, 26, 2, 2);
  b.put(74, 29, 'l').put(40, 29, 'l');
  b.put(56, 26, 's').put(104, 26, 's').put(20, 26, 's');
  b.put(110, 29, 'b').put(64, 29, 'b').put(48, 30, 'o').put(18, 29, 'o');
  b.put(8, 32, 'M');
  return def('LAVA RIVER', 13, 1.25, b);
}

/** 14 - a tall belfry crowded with bats; each ledge pushes the hero to the opposite wall. */
function batBelfry(): LevelDef {
  const b = new LevelBuilder(3, 3);
  b.carve(3, 4, 33, 10);
  b.carve(36, 4, 24, 51);
  b.rock(36, 18, 16, 2).rock(44, 30, 16, 2).rock(36, 42, 16, 2);
  b.carve(60, 44, 32, 11);
  b.wall(76, 44, 2, 11);
  b.put(5, 13, 'S').put(22, 13, 't').put(28, 4, 's');
  b.put(40, 8, 'b').put(54, 12, 'b');
  b.put(46, 24, 'b').put(54, 26, 'b').put(40, 20, 's');
  b.put(48, 36, 'b').put(56, 38, 'b').put(56, 32, 's');
  b.put(40, 44, 's').put(54, 50, 'o');
  b.put(66, 54, 't').put(70, 48, 'l').put(68, 49, 'b').put(82, 54, 't');
  b.put(88, 54, 'M');
  return def('BAT BELFRY', 2, 1.25, b);
}

/** 15 - a canal under lava ceilings (fly the narrow band or ride a raft), then a dark gallery of plugs. */
function tidalTunnels(): LevelDef {
  const b = new LevelBuilder(4, 2);
  b.carve(3, 4, 122, 12);
  b.water(10, 11, 100, 5);
  b.rock(48, 11, 2, 5).rock(74, 11, 2, 5);
  b.lava(22, 4, 22, 4).lava(54, 4, 16, 4).lava(82, 4, 22, 4);
  b.put(5, 15, 'S').put(12, 10, 'r').put(52, 10, 'r').put(80, 10, 'r');
  b.put(46, 9, 'b').put(60, 9, 'b').put(92, 9, 'b').put(34, 9, 'o').put(104, 9, 'o').put(116, 15, 't');
  b.carve(118, 16, 6, 10).wall(118, 19, 6, 2);

  b.carve(3, 26, 122, 10);
  b.wall(100, 26, 2, 10).wall(52, 26, 2, 10);
  b.water(70, 32, 22, 4).put(71, 31, 'r');
  b.lava(12, 35, 6, 1);
  b.rock(44, 26, 2, 5).rock(84, 26, 2, 4).rock(112, 26, 2, 4);
  b.put(112, 31, 'l').put(86, 30, 'l').put(30, 29, 'l');
  b.put(108, 35, 't').put(92, 26, 's').put(64, 26, 's').put(78, 29, 'b');
  b.put(40, 30, 'o').put(24, 35, 't').put(14, 29, 'b');
  b.put(6, 35, 'M');
  return def('TIDAL TUNNELS', 1, 1.3, b);
}

/** 16 - an ascent: climb lava-slalom chimneys up through three plugged halls to the miner at the top. */
function updraft(): LevelDef {
  const b = new LevelBuilder(2, 4);
  b.carve(3, 66, 58, 10);
  b.carve(44, 56, 16, 10);
  b.carve(3, 46, 58, 10);
  b.carve(4, 36, 16, 10);
  b.carve(3, 26, 58, 10);
  b.carve(44, 16, 16, 10);
  b.carve(3, 6, 58, 10);
  b.lava(20, 75, 6, 1).lava(38, 75, 5, 1);
  b.lava(44, 58, 6, 1).lava(54, 63, 6, 1);
  b.lava(4, 38, 6, 1).lava(14, 43, 6, 1);
  b.lava(44, 18, 6, 1).lava(54, 23, 6, 1);
  b.wall(24, 46, 2, 10).wall(34, 26, 2, 10).wall(30, 6, 2, 10);
  b.rock(14, 70, 3, 6).rock(44, 66, 2, 5);
  b.put(5, 75, 'S').put(14, 69, 'l').put(30, 75, 't').put(34, 70, 'b');
  b.put(40, 46, 's').put(32, 46, 's').put(44, 50, 'l').put(30, 51, 'o');
  b.put(20, 30, 'b').put(44, 29, 'b').put(24, 35, 't').put(38, 26, 's');
  b.put(44, 10, 'o').put(20, 9, 'o').put(38, 12, 'b').put(12, 15, 't').put(26, 10, 'l');
  b.put(5, 15, 'M');
  return def('UPDRAFT', 5, 1.3, b);
}

/** 17 - a plug maze: two plugs open a short way through floor A, or a long free detour runs through floor B. */
function clockworkCrypt(): LevelDef {
  const b = new LevelBuilder(3, 3);
  // Floor A: three bays split by two plugs (the short way).
  b.carve(3, 4, 90, 10);
  b.wall(26, 4, 2, 10).wall(56, 4, 2, 10);
  b.rock(38, 4, 3, 4).rock(44, 10, 3, 4).rock(70, 4, 3, 4);
  // The long way: down a shaft into floor B, east under both plugs, then up into the third bay.
  b.carve(12, 14, 6, 10);
  b.carve(3, 24, 74, 10);
  b.carve(64, 14, 6, 10);
  b.lava(28, 32, 8, 2);
  b.rock(46, 24, 3, 5).rock(52, 29, 3, 5);
  // Both ways meet at the right-hand shaft: one plug, then a drop to floor C.
  b.carve(84, 14, 6, 30).wall(84, 19, 6, 2);
  // Floor C: two more plugs stand between the shaft and the miner.
  b.carve(3, 44, 90, 10);
  b.wall(62, 44, 2, 10).wall(34, 44, 2, 10);
  b.rock(48, 44, 3, 4).rock(22, 49, 3, 5).rock(76, 44, 3, 4);
  b.lava(40, 52, 7, 2).lava(10, 52, 6, 2);
  b.put(5, 13, 'S').put(21, 13, 't');
  b.put(34, 4, 's').put(48, 8, 'b').put(60, 4, 's').put(66, 8, 'b').put(78, 8, 'o');
  b.put(20, 24, 's').put(40, 28, 'l').put(52, 24, 's').put(58, 28, 'o').put(70, 33, 't').put(24, 30, 'b');
  b.put(70, 44, 's').put(74, 53, 't').put(54, 53, 't').put(80, 49, 'l').put(46, 50, 'o').put(28, 50, 'b').put(14, 44, 's');
  b.put(6, 53, 'M');
  return def('CLOCKWORK CRYPT', 4, 1.35, b);
}

/** 18 - a dark plunge: lava-capped ledges alternate down a deep shaft, then a flooded-with-lava hall and a double plug. */
function emberShaft(): LevelDef {
  const b = new LevelBuilder(2, 5);
  b.carve(3, 6, 30, 10);
  b.carve(24, 16, 32, 64);
  // Ledges capped with lava jut from alternating walls.
  b.rock(24, 31, 20, 2).lava(24, 30, 20, 1);
  b.rock(36, 45, 20, 2).lava(36, 44, 20, 1);
  b.rock(24, 59, 20, 2).lava(24, 58, 20, 1);
  b.rock(36, 71, 20, 2).lava(36, 70, 20, 1);
  // The bottom hall: a lava pool, then two plugs in front of the miner.
  b.carve(3, 80, 56, 12);
  b.lava(24, 88, 32, 4);
  b.wall(16, 80, 2, 12).wall(8, 80, 2, 12);
  b.put(5, 15, 'S').put(14, 15, 't');
  b.put(36, 22, 'l').put(30, 25, 'b').put(28, 34, 's').put(48, 38, 'l').put(50, 41, 'b');
  b.put(44, 47, 's').put(36, 52, 'l').put(30, 55, 'b').put(28, 61, 's').put(48, 64, 'l').put(50, 66, 'b').put(44, 73, 's');
  b.put(36, 80, 's').put(44, 84, 'b').put(20, 91, 't');
  b.put(5, 91, 'M');
  return def('EMBER SHAFT', 6, 1.4, b);
}

/** 19 - twin forges: a lava-floored upper forge (no plugs) or a flooded lower forge (two plugs); one last plug is shared. */
function twinForges(): LevelDef {
  const b = new LevelBuilder(4, 3);
  b.carve(3, 22, 40, 12);
  // Upper forge: moths and bats over a lava floor.
  b.carve(3, 4, 122, 11);
  b.carve(14, 15, 6, 7);
  b.carve(108, 15, 6, 7);
  b.lava(34, 15, 70, 3);
  b.rock(48, 13, 8, 5).rock(74, 13, 8, 5);
  b.rock(40, 4, 4, 5).rock(60, 4, 4, 6).rock(88, 4, 4, 6).lava(70, 4, 3, 4);
  // Lower forge: a flooded hall between two plugs.
  b.carve(14, 34, 6, 10);
  b.carve(3, 44, 110, 12);
  b.wall(24, 44, 2, 12).wall(92, 44, 2, 12);
  b.water(30, 50, 56, 6);
  b.rock(56, 44, 3, 4).rock(10, 52, 3, 4);
  b.carve(100, 34, 6, 10);
  // The shared hall: one last plug, then the miner.
  b.carve(96, 22, 30, 12);
  b.wall(116, 22, 2, 12);
  b.put(5, 33, 'S').put(36, 33, 't').put(30, 22, 's');
  b.put(30, 4, 's').put(50, 8, 'o').put(66, 10, 'b').put(84, 8, 'l').put(80, 10, 'o').put(96, 8, 'b').put(112, 4, 's');
  b.put(28, 55, 't').put(31, 49, 'r').put(40, 44, 's').put(45, 47, 'b').put(50, 47, 'l').put(70, 47, 'b').put(76, 44, 's').put(88, 55, 't').put(100, 50, 'o');
  b.put(104, 22, 's').put(110, 28, 'b').put(112, 30, 'o');
  b.put(122, 33, 'M');
  return def('TWIN FORGES', 3, 1.45, b);
}

/** 20 - the finale: gate, dark vault, drowned hall, then a lava lake around the sealed pillar cell. */
function theHeart(): LevelDef {
  const b = new LevelBuilder(3, 4);
  // 1. The gate: low stalactite gates, worms underneath, and a plugged way down.
  b.carve(3, 4, 84, 10);
  b.rock(20, 4, 2, 5).rock(34, 8, 2, 6).rock(48, 4, 2, 6).rock(62, 9, 2, 5).rock(74, 4, 2, 6);
  b.lava(40, 13, 6, 1).lava(66, 13, 6, 1);
  b.carve(80, 14, 6, 10).wall(80, 17, 6, 2);
  // 2. The dark vault: lanterns and moths, lava on the floor, a free way down at the far end.
  b.carve(4, 24, 84, 10);
  b.rock(66, 28, 2, 6).rock(40, 24, 2, 5).rock(22, 29, 2, 5);
  b.lava(50, 32, 8, 2).lava(70, 32, 6, 2);
  b.carve(4, 34, 6, 10);
  // 3. The drowned hall: a long swim (or a raft ride) under bats.
  b.carve(4, 44, 84, 10);
  b.water(20, 48, 56, 6);
  b.rock(46, 44, 3, 4);
  b.carve(82, 54, 6, 10);
  // 4. The heart: a lava lake around a rock pillar that holds the sealed cell behind two plugs.
  b.carve(30, 64, 62, 12);
  b.rock(30, 69, 30, 7);
  b.lava(60, 72, 18, 4);
  b.wall(54, 64, 2, 5).wall(46, 64, 2, 5);
  b.rock(78, 64, 3, 4).rock(66, 64, 3, 3);
  b.put(5, 13, 'S').put(21, 13, 't').put(28, 4, 's').put(36, 13, 't').put(42, 4, 's').put(50, 13, 't');
  b.put(56, 4, 's').put(64, 13, 't').put(70, 4, 's').put(68, 7, 'b');
  b.put(70, 28, 'l').put(62, 30, 'o').put(50, 28, 'l').put(46, 24, 's').put(38, 30, 'o').put(30, 27, 'l').put(18, 30, 'o').put(74, 26, 'o');
  b.put(70, 46, 'b').put(56, 46, 'l').put(50, 46, 'b').put(34, 44, 's').put(64, 44, 's').put(30, 46, 'b').put(14, 53, 't').put(79, 53, 't');
  b.put(74, 68, 'b').put(66, 67, 'b').put(84, 70, 'o').put(70, 64, 's').put(86, 64, 's').put(90, 75, 't');
  b.put(34, 68, 'M');
  return def('THE HEART', 12, 1.45, b);
}

export const deeperLevels: LevelDef[] = [
  wormWarren(),
  cinderWell(),
  sunkenVault(),
  catacombs(),
  lavaRiver(),
  batBelfry(),
  tidalTunnels(),
  updraft(),
  clockworkCrypt(),
  emberShaft(),
  twinForges(),
  theHeart(),
];
