import { STEP_MS } from './constants';
import { Game } from './game';
import { Input } from './input';
import { Renderer } from './render';
import { Sound } from './audio';

declare global {
  interface Window {
    __gloomshaft?: { game: Game; input: Input };
  }
}

const canvas = document.getElementById('game') as HTMLCanvasElement;
const params = new URLSearchParams(location.search);
const startLevel = Math.max(0, (Number(params.get('level')) || 1) - 1);

const renderer = new Renderer(canvas);
const input = new Input(window);
const sound = new Sound(params.get('nosound') === null);
const game = new Game(sound, startLevel);
window.__gloomshaft = { game, input };

canvas.focus();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    game.autoPause();
    sound.setRotor(false);
  }
});
window.addEventListener('blur', () => game.autoPause());

setupTouchControls(input);

let last = performance.now();
let acc = 0;

function frame(now: number): void {
  acc += Math.min(250, now - last);
  last = now;
  let steps = 0;
  while (acc >= STEP_MS && steps < 6) {
    game.update(input);
    acc -= STEP_MS;
    steps++;
  }
  game.draw(renderer);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/** On-screen buttons, shown only on touch devices. */
function setupTouchControls(inp: Input): void {
  if (!window.matchMedia('(pointer: coarse)').matches) return;
  const layout: Array<[string, string, string]> = [
    ['◀', 'ArrowLeft', 'left:2%;bottom:20%'],
    ['▶', 'ArrowRight', 'left:16%;bottom:20%'],
    ['▲', 'ArrowUp', 'left:9%;bottom:34%'],
    ['⚡', 'Space', 'right:16%;bottom:28%'],
    ['✹', 'KeyX', 'right:2%;bottom:20%'],
    ['⏎', 'Enter', 'right:2%;bottom:46%'],
  ];
  for (const [label, code, pos] of layout) {
    const b = document.createElement('button');
    b.textContent = label;
    b.setAttribute('aria-label', code);
    b.style.cssText = `position:fixed;${pos};width:56px;height:56px;border-radius:50%;border:2px solid #fff8;background:#0008;color:#fff;font-size:22px;touch-action:none;user-select:none;`;
    const set = (down: boolean) => (e: Event) => {
      e.preventDefault();
      inp.setHeld(code, down);
      if (down) sound.unlock();
    };
    b.addEventListener('pointerdown', set(true));
    b.addEventListener('pointerup', set(false));
    b.addEventListener('pointercancel', set(false));
    b.addEventListener('pointerleave', set(false));
    document.body.appendChild(b);
  }
}
