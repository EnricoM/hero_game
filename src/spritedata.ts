/**
 * Original pixel art for GLOOMSHAFT. Every character is a palette index in hex
 * ('.' = transparent, '0'-'9' and 'a'-'f' = MSX palette colours 0-15).
 */
export type SpriteRows = readonly string[];

const rotorA: SpriteRows = ['..ffffffff..', '....ee......'];
const rotorB: SpriteRows = ['....ffff....', '....ee......'];

const bodyStand: SpriteRows = [
  '...88888....',
  '..8888888f..',
  '..bbbbb1bb..',
  'ee.bbbbbbb..',
  'eee.44444...',
  'eee4444444..',
  'eee4444444b.',
  'eee4545454..',
  'ee.4444444..',
  '...1111111..',
  '...4444444..',
  '...44...44..',
  '...44...44..',
  '..111..111..',
];

const legsWalkA: SpriteRows = [
  '...4444444..',
  '..44.....44.',
  '..44.....44.',
  '.111.....111',
];

const legsWalkB: SpriteRows = [
  '....44444...',
  '....44444...',
  '...1111111..',
];

function hero(rotor: SpriteRows, legs?: SpriteRows): SpriteRows {
  const body = legs ? [...bodyStand.slice(0, 10), ...legs] : bodyStand;
  const rows = [...rotor, ...body];
  while (rows.length < 16) rows.push('............');
  return rows.slice(0, 16);
}

export const SPRITES: Record<string, SpriteRows> = {
  heroStand: hero(rotorB),
  heroWalkA: hero(rotorB, legsWalkA),
  heroWalkB: hero(rotorB, legsWalkB),
  heroFlyA: hero(rotorA),
  heroFlyB: hero(rotorB),

  spiderA: [
    '..e....e..',
    '.e..dd..e.',
    'e..dddd..e',
    '..d8dd8d..',
    'e.dddddd.e',
    '.e.d..d.e.',
    '..e....e..',
  ],
  spiderB: [
    'e........e',
    '..e.dd.e..',
    '.e.dddd.e.',
    'e.d8dd8d.e',
    '..dddddd..',
    'e..d..d..e',
    '.e......e.',
  ],

  batA: [
    '5....55....5',
    '55..5555..55',
    '555.5885.555',
    '.5555555555.',
    '..55.55.55..',
    '...5....5...',
  ],
  batB: [
    '....5555....',
    '55.558855.55',
    '555555555555',
    '.55..55..55.',
    '5..........5',
    '............',
  ],

  mothA: [
    'bb......bb',
    'bbb.aa.bbb',
    'bbbbaabbbb',
    '.bbbaabbb.',
    '..bbaabb..',
    '....aa....',
    '...a..a...',
  ],
  mothB: [
    '..........',
    '...b..b...',
    '..bbaabb..',
    '..bbaabb..',
    '...baab...',
    '....aa....',
    '...a..a...',
  ],

  wormA: [
    '...33...',
    '..3883..',
    '..3333..',
    '...33...',
    '...cc...',
    '..cc....',
    '..cc....',
    '...cc...',
    '...cc...',
    '..cc....',
    '..cc....',
    'ccccccc.',
  ],
  wormB: [
    '...33...',
    '..3883..',
    '..3333..',
    '...33...',
    '...cc...',
    '....cc..',
    '....cc..',
    '...cc...',
    '...cc...',
    '....cc..',
    '....cc..',
    '.ccccccc',
  ],

  lantern: [
    '...ee...',
    '..e..e..',
    '..aaaa..',
    '.abffba.',
    '.abffba.',
    '.abffba.',
    '.abbbba.',
    '..aaaa..',
  ],

  minerA: [
    'b........b',
    'd..aaaa..d',
    '.d.aaaa.d.',
    '..dbbbbd..',
    '...b1b1b..',
    '...bbbbb..',
    '...ddddd..',
    '..ddddddd.',
    '..ddddddd.',
    '..ddddddd.',
    '...ddddd..',
    '...dd.dd..',
    '...dd.dd..',
    '..111.111.',
  ],
  minerB: [
    '..........',
    '...aaaa...',
    '...aaaa...',
    '..dbbbbd..',
    '...b1b1b..',
    '...bbbbb..',
    '.d.ddddd.d',
    '.d.ddddd.d',
    '.b.ddddd.b',
    '..ddddddd.',
    '...ddddd..',
    '...dd.dd..',
    '...dd.dd..',
    '..111.111.',
  ],

  dynamite: ['..b.', '.a..', '8888', '8f88', '8888', '8f88', '8888', '6666'],

  lifeIcon: [
    '..8888..',
    '.88888f.',
    '.bbbb1b.',
    '.bbbbbb.',
    '..4444..',
    '.444444.',
    '.4.44.4.',
    '..1..1..',
  ],
};
