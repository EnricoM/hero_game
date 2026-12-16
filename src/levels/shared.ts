import type { LevelBuilder, LevelDef } from '../level';

export function def(name: string, theme: number, drain: number, b: LevelBuilder): LevelDef {
  return { name, theme, drain, rows: b.rows() };
}
