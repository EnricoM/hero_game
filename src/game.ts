import { EXTRA_LIFE_EVERY, H, HUD_Y, MAX_LIVES, MAX_POWER, SCREEN_PH, START_DYNAMITE, START_LIVES, TILE, W } from './constants';
import type { Input } from './input';
import { Level } from './level';
import { LEVEL_DEFS } from './levels';
import { C, THEMES } from './palette';
import type { HudState, Renderer } from './render';
import type { Sound } from './audio';
import { NO_CONTROLS, World } from './world';

export type Mode = 'title' | 'intro' | 'play' | 'paused' | 'tally' | 'victory' | 'gameover';

const INTRO_FRAMES = 110;
const DEATH_FRAMES = 110;
const RESCUE_FRAMES = 90;
const RESCUE_POINTS = 1000;
const DYNAMITE_POINTS = 50;
const VICTORY_POINTS = 5000;
const HI_KEY = 'gloomshaft.hi';

interface Tally {
  power: number;
  dynamite: number;
  phase: 'rescue' | 'power' | 'dynamite' | 'done';
  timer: number;
  powerPaid: number;
  dynamitePaid: number;
}

export class Game {
  mode: Mode = 'title';
  world: World;
  levelIndex = 0;
  loops = 0;
  lives = START_LIVES;
  score = 0;
  hi = 0;
  frame = 0;
  private introTimer = 0;
  private nextExtra = EXTRA_LIFE_EVERY;
  private tally: Tally | null = null;
  private resumeMode: Mode = 'play';
  private readonly startLevel: number;

  constructor(
    private readonly sound: Sound,
    startLevel = 0,
  ) {
    this.startLevel = Math.max(0, Math.min(LEVEL_DEFS.length - 1, startLevel));
    this.hi = Number(localStorage.getItem(HI_KEY) ?? 0) || 0;
    this.world = this.buildWorld();
  }

  private buildWorld(): World {
    const def = LEVEL_DEFS[this.levelIndex % LEVEL_DEFS.length]!;
    return new World(new Level(def), { seed: 1000 + this.levelIndex * 17 + this.loops, drainScale: 1 + this.loops * 0.25 });
  }

  private newGame(): void {
    this.score = 0;
    this.lives = START_LIVES;
    this.loops = 0;
    this.levelIndex = this.startLevel;
    this.nextExtra = EXTRA_LIFE_EVERY;
    this.beginLevel();
    this.sound.play('start');
  }

  private beginLevel(): void {
    this.world = this.buildWorld();
    this.mode = 'intro';
    this.introTimer = 0;
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.hi) {
      this.hi = this.score;
      localStorage.setItem(HI_KEY, String(this.hi));
    }
    while (this.score >= this.nextExtra) {
      this.nextExtra += EXTRA_LIFE_EVERY;
      if (this.lives < MAX_LIVES) this.lives++;
      this.sound.play('extra');
    }
  }

  /** Pause when the tab loses focus. */
  autoPause(): void {
    if (this.mode === 'play') {
      this.resumeMode = 'play';
      this.mode = 'paused';
    }
  }

  update(input: Input): void {
    this.frame++;
    input.beginStep();
    const menu = input.menu();
    if (menu.mute) this.sound.toggleMute();
    if (menu.start || menu.pause) this.sound.unlock();

    switch (this.mode) {
      case 'title':
        this.world.update(NO_CONTROLS);
        if (menu.start) this.newGame();
        break;

      case 'intro':
        this.introTimer++;
        if (menu.start && this.introTimer > 20) this.introTimer = INTRO_FRAMES;
        if (this.introTimer >= INTRO_FRAMES) this.mode = 'play';
        break;

      case 'play':
        if (menu.pause) {
          this.mode = 'paused';
          this.sound.play('pause');
          this.sound.setRotor(false);
          break;
        }
        this.stepWorld(input);
        break;

      case 'paused':
        if (menu.pause || menu.start) {
          this.mode = this.resumeMode;
          this.sound.play('pause');
        }
        break;

      case 'tally':
        this.updateTally(menu.start);
        break;

      case 'victory':
        this.introTimer++;
        if (menu.start && this.introTimer > 90) this.nextLevel();
        break;

      case 'gameover':
        this.introTimer++;
        if (menu.start && this.introTimer > 60) {
          this.mode = 'title';
          this.world = this.buildWorld();
        }
        break;
    }
  }

  private stepWorld(input: Input): void {
    const w = this.world;
    w.update(input.controls());
    this.sound.setRotor(w.state === 'play' && w.hero.thrusting);
    for (const ev of w.events) {
      this.sound.play(ev.type);
      if (ev.type === 'kill' && ev.points) this.addScore(ev.points);
    }

    if (w.state === 'dead' && w.stateTimer > DEATH_FRAMES) {
      this.lives--;
      if (this.lives <= 0) {
        this.mode = 'gameover';
        this.introTimer = 0;
        this.sound.play('gameover');
      } else {
        this.beginLevel();
      }
    } else if (w.state === 'rescued' && w.stateTimer > RESCUE_FRAMES) {
      this.mode = 'tally';
      this.tally = {
        power: Math.floor(w.power),
        dynamite: w.dynamiteLeft,
        phase: 'rescue',
        timer: 0,
        powerPaid: 0,
        dynamitePaid: 0,
      };
      this.addScore(RESCUE_POINTS);
    }
  }

  private updateTally(skip: boolean): void {
    const t = this.tally!;
    t.timer++;
    switch (t.phase) {
      case 'rescue':
        if (t.timer > 45 || skip) t.phase = 'power';
        break;
      case 'power': {
        const step = skip ? t.power : Math.min(t.power - t.powerPaid, 8);
        t.powerPaid += step;
        this.addScore(step);
        if (t.timer % 3 === 0) this.sound.play('tick');
        if (t.powerPaid >= t.power) {
          t.phase = 'dynamite';
          t.timer = 0;
        }
        break;
      }
      case 'dynamite':
        if (skip) {
          this.addScore((t.dynamite - t.dynamitePaid) * DYNAMITE_POINTS);
          t.dynamitePaid = t.dynamite;
        } else if (t.timer % 10 === 0 && t.dynamitePaid < t.dynamite) {
          t.dynamitePaid++;
          this.addScore(DYNAMITE_POINTS);
          this.sound.play('tick');
        }
        if (t.dynamitePaid >= t.dynamite) {
          t.phase = 'done';
          t.timer = 0;
        }
        break;
      case 'done':
        if (t.timer > 70 || (skip && t.timer > 10)) {
          if (this.levelIndex === LEVEL_DEFS.length - 1) this.beginVictory();
          else this.nextLevel();
        }
        break;
    }
  }

  /** The last mine is cleared: award the bonus, then the harder replay loop starts from the victory screen. */
  private beginVictory(): void {
    this.mode = 'victory';
    this.introTimer = 0;
    this.addScore(VICTORY_POINTS);
    this.sound.setRotor(false);
    this.sound.play('victory');
  }

  private nextLevel(): void {
    this.levelIndex++;
    if (this.levelIndex >= LEVEL_DEFS.length) {
      this.levelIndex = 0;
      this.loops++;
    }
    this.beginLevel();
  }

  // ------------------------------------------------------------ drawing

  private hud(): HudState {
    const w = this.world;
    return {
      power: w.power,
      dynamite: w.dynamiteLeft,
      lives: this.lives,
      level: this.levelIndex + 1 + this.loops * LEVEL_DEFS.length,
      score: this.score,
      hi: this.hi,
      levelName: w.level.name,
      frame: this.frame,
    };
  }

  draw(r: Renderer): void {
    switch (this.mode) {
      case 'title':
        this.drawTitle(r);
        break;
      case 'intro':
        this.drawIntro(r);
        break;
      case 'play':
      case 'paused':
        r.clear();
        r.drawWorld(this.world);
        r.drawHud(this.hud());
        if (this.mode === 'paused') this.drawPause(r);
        break;
      case 'tally':
        this.drawTally(r);
        break;
      case 'victory':
        this.drawVictory(r);
        break;
      case 'gameover':
        this.drawGameOver(r);
        break;
    }
  }

  private blink(period = 40): boolean {
    return this.frame % period < period / 2;
  }

  private drawRockBand(r: Renderer, x: number, y: number, w: number, h: number): void {
    const theme = THEMES[0]!;
    r.rect(x, y, w, h, theme.rock);
    for (let j = 0; j < h; j += TILE) {
      for (let i = 0; i < w; i += TILE) {
        const k = (i * 7 + j * 13 + x) % 5;
        r.rect(x + i + k, y + j + ((k * 3) % 7), 2, 1, theme.shade);
        r.rect(x + i + ((k * 5) % 7), y + j + 4, 1, 1, theme.edge);
      }
    }
  }

  private drawTitle(r: Renderer): void {
    r.clear();
    this.drawRockBand(r, 0, 0, 30, H);
    this.drawRockBand(r, W - 30, 0, 30, H);
    this.drawRockBand(r, 30, 0, W - 60, 12);
    this.drawRockBand(r, 30, 126, W - 60, 66);
    r.rect(30, 126, W - 60, 1, THEMES[0]!.edge);

    r.shadowText('GLOOMSHAFT', 18, C.lightYellow, C.red, 3);
    r.textCenter('A MINE RESCUE ARCADE GAME', 46, C.cyan);
    r.textCenter(`${LEVEL_DEFS.length} MINES TO CLEAR`, 58, C.lightRed);

    const bob = Math.sin(this.frame * 0.06) * 4;
    r.rect(58, 88 + bob, 0, 0, C.black);
    r.sprite(this.frame & 4 ? 'heroFlyA' : 'heroFlyB', 122, 76 + bob);
    if (this.blink(30)) r.rect(130, 94 + bob, 2, 0, C.black);
    r.sprite((this.frame >> 4) & 1 ? 'minerA' : 'minerB', 124, 112);
    r.text('HELP!', 138, 108, this.blink(50) ? C.lightRed : C.red);

    if (this.blink(50)) r.textCenter('PRESS ENTER OR SPACE', 134, C.white);
    r.textCenter('ARROWS/WASD  MOVE + FLY (UP)', 146, C.gray);
    r.textCenter('SPACE/Z  LASER    X/SHIFT  DYNAMITE', 155, C.gray);
    r.textCenter('P  PAUSE    M  MUTE', 164, C.gray);
    r.textCenter(`HI-SCORE ${String(this.hi).padStart(6, '0')}`, 173, C.lightYellow);
    r.textCenter('AN ORIGINAL GAME', 183, C.green);
  }

  private drawIntro(r: Renderer): void {
    r.clear();
    const n = this.levelIndex + 1 + this.loops * LEVEL_DEFS.length;
    r.shadowText(`LEVEL ${n}`, 54, C.lightYellow, C.red, 3);
    r.shadowText(this.world.level.name, 82, C.white, C.blue, 1);
    r.textCenter(`MINE ${this.levelIndex + 1} OF ${LEVEL_DEFS.length}`, 97, C.lightYellow);
    r.textCenter('RESCUE THE TRAPPED MINER', 110, C.cyan);
    r.textCenter(`POWER ${Math.round(MAX_POWER / 10)}%   DYNAMITE ${START_DYNAMITE}`, 124, C.gray);
    if (this.loops > 0) r.textCenter(`LOOP ${this.loops + 1}: THE MINE FIGHTS BACK`, 138, C.lightRed);
    for (let i = 0; i < Math.min(5, this.lives); i++) r.sprite('lifeIcon', W / 2 - 20 + i * 8, 154);
    if (this.blink(40) && this.introTimer > 20) r.textCenter('GET READY', 170, C.lightGreen);
  }

  private drawPause(r: Renderer): void {
    r.rect(70, 60, 116, 36, C.black);
    r.rect(70, 60, 116, 1, C.gray);
    r.rect(70, 95, 116, 1, C.gray);
    r.rect(70, 60, 1, 36, C.gray);
    r.rect(185, 60, 1, 36, C.gray);
    r.textCenter('PAUSED', 68, C.lightYellow, 2);
    r.textCenter('P OR ESC TO RESUME', 86, C.gray);
  }

  private drawTally(r: Renderer): void {
    const t = this.tally!;
    r.clear();
    r.drawWorld(this.world);
    r.rect(0, 0, W, SCREEN_PH, C.black);
    r.shadowText('MINER RESCUED!', 24, C.lightGreen, C.darkGreen, 2);
    r.sprite('heroStand', 100, 52);
    r.sprite((this.frame >> 4) & 1 ? 'minerA' : 'minerB', 138, 54);
    const row = (label: string, value: string, y: number) => {
      r.text(label, 56, y, C.lightYellow);
      r.text(value, 200 - value.length * 6, y, C.white);
    };
    row('RESCUE BONUS', String(RESCUE_POINTS), 84);
    row('POWER BONUS', String(t.powerPaid), 98);
    row('DYNAMITE BONUS', String(t.dynamitePaid * DYNAMITE_POINTS), 112);
    r.textCenter(`SCORE ${String(this.score).padStart(6, '0')}`, 134, C.white);
    if (t.phase === 'done' && this.blink(30)) r.textCenter('NEXT LEVEL...', 148, C.cyan);
    r.drawHud(this.hud());
  }

  private drawVictory(r: Renderer): void {
    r.clear();
    const t = this.introTimer;
    // Sparks drifting up out of the shaft.
    for (let i = 0; i < 28; i++) {
      const x = (i * 37 + 11) % W;
      const y = H - ((t * (1 + (i % 3)) * 0.6 + i * 23) % H);
      r.rect(x, y, 1, 1, [C.lightYellow, C.lightRed, C.white][i % 3]!);
    }
    r.shadowText('ALL MINES CLEARED!', 22, C.lightYellow, C.red, 2);
    r.textCenter(`ALL ${LEVEL_DEFS.length} MINERS ARE SAFE`, 52, C.lightGreen);
    r.sprite('heroStand', 100, 70);
    r.sprite((this.frame >> 4) & 1 ? 'minerA' : 'minerB', 138, 72);
    r.text('YOU DID IT!', 104, 96, this.blink(40) ? C.white : C.lightYellow);
    r.textCenter(`CLEAR BONUS ${VICTORY_POINTS}`, 116, C.cyan);
    r.textCenter(`SCORE ${String(this.score).padStart(6, '0')}`, 130, C.white);
    r.textCenter(`HI-SCORE ${String(this.hi).padStart(6, '0')}`, 142, C.lightYellow);
    if (t > 90 && this.blink(50)) r.textCenter('ENTER: THE MINE FIGHTS BACK', 162, C.lightRed);
  }

  private drawGameOver(r: Renderer): void {
    r.clear();
    r.shadowText('GAME OVER', 56, C.red, C.darkRed, 3);
    r.textCenter(`SCORE ${String(this.score).padStart(6, '0')}`, 96, C.white);
    r.textCenter(`HI-SCORE ${String(this.hi).padStart(6, '0')}`, 110, C.lightYellow);
    if (this.score > 0 && this.score >= this.hi) r.textCenter('NEW HIGH SCORE!', 126, C.lightGreen);
    if (this.introTimer > 60 && this.blink(50)) r.textCenter('PRESS ENTER TO TRY AGAIN', 150, C.cyan);
    r.rect(0, HUD_Y, W, 0, C.black);
  }
}
