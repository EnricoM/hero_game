import { PALETTE } from './palette';
import { SPRITES } from './spritedata';

export class Sprite {
  constructor(
    readonly canvas: HTMLCanvasElement,
    readonly w: number,
    readonly h: number,
  ) {}
}

function build(rows: readonly string[], flipX: boolean): Sprite {
  const h = rows.length;
  const w = rows[0]!.length;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = rows[y]![flipX ? w - 1 - x : x]!;
      if (ch === '.') continue;
      const idx = parseInt(ch, 16);
      if (!idx) continue;
      ctx.fillStyle = PALETTE[idx]!;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return new Sprite(canvas, w, h);
}

export class SpriteSheet {
  private readonly normal = new Map<string, Sprite>();
  private readonly flipped = new Map<string, Sprite>();

  constructor() {
    for (const [name, rows] of Object.entries(SPRITES)) {
      this.normal.set(name, build(rows, false));
      this.flipped.set(name, build(rows, true));
    }
  }

  get(name: string, flipX = false): Sprite {
    const s = (flipX ? this.flipped : this.normal).get(name);
    if (!s) throw new Error(`Unknown sprite ${name}`);
    return s;
  }
}
