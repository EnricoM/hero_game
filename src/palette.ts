/** TMS9918 (MSX1) 16-colour palette. Index 0 is transparent. */
export const PALETTE: readonly string[] = [
  'rgba(0,0,0,0)',
  '#000000',
  '#3eb849',
  '#74d07d',
  '#5955e0',
  '#8076f1',
  '#b95e51',
  '#65dbef',
  '#db6559',
  '#ff897d',
  '#ccc35e',
  '#ded087',
  '#3aa241',
  '#b766b5',
  '#cccccc',
  '#ffffff',
];

export const C = {
  clear: 0,
  black: 1,
  green: 2,
  lightGreen: 3,
  blue: 4,
  lightBlue: 5,
  darkRed: 6,
  cyan: 7,
  red: 8,
  lightRed: 9,
  yellow: 10,
  lightYellow: 11,
  darkGreen: 12,
  magenta: 13,
  gray: 14,
  white: 15,
} as const;

export interface Theme {
  name: string;
  rock: number;
  shade: number;
  edge: number;
  wall: number;
  wallLine: number;
}

export const THEMES: readonly Theme[] = [
  { name: 'ember', rock: C.darkRed, shade: C.black, edge: C.lightRed, wall: C.gray, wallLine: C.black },
  { name: 'frost', rock: C.blue, shade: C.black, edge: C.cyan, wall: C.gray, wallLine: C.blue },
  { name: 'moss', rock: C.darkGreen, shade: C.black, edge: C.lightGreen, wall: C.yellow, wallLine: C.black },
  { name: 'violet', rock: C.magenta, shade: C.blue, edge: C.gray, wall: C.lightYellow, wallLine: C.darkRed },
  { name: 'dune', rock: C.yellow, shade: C.darkRed, edge: C.lightYellow, wall: C.darkRed, wallLine: C.black },
  { name: 'slate', rock: C.gray, shade: C.blue, edge: C.white, wall: C.yellow, wallLine: C.darkRed },
  { name: 'abyss', rock: C.blue, shade: C.magenta, edge: C.lightBlue, wall: C.lightYellow, wallLine: C.darkRed },
  { name: 'periwinkle', rock: C.lightBlue, shade: C.blue, edge: C.white, wall: C.yellow, wallLine: C.darkRed },
  { name: 'jade', rock: C.green, shade: C.darkGreen, edge: C.lightGreen, wall: C.lightYellow, wallLine: C.darkRed },
  { name: 'ash', rock: C.gray, shade: C.black, edge: C.white, wall: C.darkRed, wallLine: C.black },
  { name: 'glacier', rock: C.cyan, shade: C.blue, edge: C.white, wall: C.gray, wallLine: C.blue },
  { name: 'rose', rock: C.lightRed, shade: C.darkRed, edge: C.white, wall: C.cyan, wallLine: C.blue },
  { name: 'sulfur', rock: C.lightYellow, shade: C.yellow, edge: C.white, wall: C.darkRed, wallLine: C.black },
  { name: 'midnight', rock: C.blue, shade: C.black, edge: C.lightBlue, wall: C.yellow, wallLine: C.darkRed },
];
