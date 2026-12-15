import type { Controls } from './world';

const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];
const UP = ['ArrowUp', 'KeyW'];
const DOWN = ['ArrowDown', 'KeyS'];
const FIRE = ['Space', 'KeyZ', 'KeyJ'];
const BOMB = ['KeyX', 'KeyK', 'ShiftLeft', 'ShiftRight'];
const START = ['Enter', 'Space', 'NumpadEnter'];
const PAUSE = ['KeyP', 'Escape'];
const MUTE = ['KeyM'];

const GAME_KEYS = new Set([...LEFT, ...RIGHT, ...UP, ...DOWN, ...FIRE, ...BOMB, ...START, ...PAUSE, ...MUTE]);

export interface MenuInput {
  start: boolean;
  pause: boolean;
  mute: boolean;
}

export class Input {
  private readonly held = new Set<string>();
  private pressed = new Set<string>();
  /** Edge presses captured for the current simulation step. */
  private step = new Set<string>();

  constructor(target: Window) {
    target.addEventListener('keydown', (e) => {
      if (!GAME_KEYS.has(e.code)) return;
      e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
    });
    target.addEventListener('keyup', (e) => {
      if (!GAME_KEYS.has(e.code)) return;
      e.preventDefault();
      this.held.delete(e.code);
    });
    target.addEventListener('blur', () => this.releaseAll());
  }

  releaseAll(): void {
    this.held.clear();
    this.pressed.clear();
    this.step.clear();
  }

  /** Call once at the start of every simulation step: freezes the key presses seen since the last step. */
  beginStep(): void {
    this.step = this.pressed;
    this.pressed = new Set();
  }

  /** Programmatic key control, used by the on-screen touch buttons. */
  setHeld(code: string, down: boolean): void {
    if (down) {
      if (!this.held.has(code)) this.pressed.add(code);
      this.held.add(code);
    } else {
      this.held.delete(code);
    }
  }

  private any(codes: string[]): boolean {
    return codes.some((c) => this.held.has(c));
  }

  private tapped(codes: string[]): boolean {
    return codes.some((c) => this.step.has(c));
  }

  controls(): Controls {
    return {
      left: this.any(LEFT),
      right: this.any(RIGHT),
      up: this.any(UP),
      down: this.any(DOWN),
      fire: this.any(FIRE) || this.tapped(FIRE),
      bomb: this.tapped(BOMB),
    };
  }

  menu(): MenuInput {
    return { start: this.tapped(START), pause: this.tapped(PAUSE), mute: this.tapped(MUTE) };
  }
}
