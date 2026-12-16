// Headless-Chrome smoke test: serves the production build, plays a few seconds of
// level 1 with real key events, asserts core mechanics, checks the ?level=N entry point
// (level 9 and the level 20 finale, including the victory screen) and saves screenshots.
//
//   npm run build && node scripts/smoke.mjs [outputDir]
//   SMOKE_URL=https://enricom.github.io/hero_game/ node scripts/smoke.mjs [outputDir]   (a deployed copy)
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const outDir = path.resolve(process.argv[2] ?? 'artifacts');
const chromePath = process.env.CHROME_PATH ?? '/usr/bin/google-chrome';
const port = Number(process.env.SMOKE_PORT ?? 4173);
mkdirSync(outDir, { recursive: true });

const remoteUrl = process.env.SMOKE_URL;
const baseUrl = remoteUrl ?? `http://localhost:${port}/hero_game/`;
const server = remoteUrl ? null : spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
const cleanup = () => server?.kill();
process.on('exit', cleanup);

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(baseUrl);
      if (res.ok) return;
    } catch {
      /* retry */
    }
    await sleep(250);
  }
  throw new Error('preview server did not start');
}

const failures = [];
const check = (cond, msg) => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`);
  if (!cond) failures.push(msg);
};

try {
  await waitForServer();
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--autoplay-policy=no-user-gesture-required'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 768, height: 576, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto(`${baseUrl}?nosound`, { waitUntil: 'networkidle0' });
  const state = () =>
    page.evaluate(() => {
      const { game } = window.__gloomshaft;
      const w = game.world;
      return {
        mode: game.mode,
        x: w.hero.x,
        y: w.hero.y,
        onGround: w.hero.onGround,
        power: w.power,
        dynamite: w.dynamiteLeft,
        beam: !!w.beam,
        dynamites: w.dynamites.length,
        screen: [w.screenX, w.screenY],
        state: w.state,
        score: game.score,
      };
    });

  await sleep(300);
  check((await state()).mode === 'title', 'boots into the title screen');
  await page.screenshot({ path: path.join(outDir, 'gloomshaft-title.png') });

  await page.keyboard.press('Enter');
  await sleep(250);
  check((await state()).mode === 'intro', 'Enter starts a game (level intro card)');
  await page.screenshot({ path: path.join(outDir, 'gloomshaft-intro.png') });

  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__gloomshaft.game.mode === 'play', { timeout: 5000 });
  await sleep(300);
  const s0 = await state();
  check(s0.mode === 'play', 'level 1 is in play');
  check(s0.onGround, 'hero starts standing on the ground');

  await page.keyboard.down('ArrowRight');
  await sleep(700);
  await page.keyboard.up('ArrowRight');
  const s1 = await state();
  check(s1.x > s0.x + 20, `hero walks right (${s0.x.toFixed(0)} -> ${s1.x.toFixed(0)})`);
  check(s1.power < s0.power, 'power drains over time');

  await page.keyboard.down('ArrowUp');
  await sleep(500);
  await page.keyboard.up('ArrowUp');
  const s2 = await state();
  check(s2.y < s1.y - 10, `propeller lifts the hero (${s1.y.toFixed(0)} -> ${s2.y.toFixed(0)})`);

  await page.keyboard.press('Space');
  await sleep(60);
  check((await state()).beam, 'Space fires the laser');
  await sleep(400);

  await page.keyboard.press('KeyX');
  await sleep(60);
  const s3 = await state();
  check(s3.dynamite === s0.dynamite - 1 && s3.dynamites === 1, 'X drops a stick of dynamite');

  // Screenshot of level 1 in play: laser firing, dynamite lit, HUD counting down.
  await page.keyboard.down('Space');
  await sleep(90);
  await page.screenshot({ path: path.join(outDir, 'gloomshaft-level1.png') });
  await page.keyboard.up('Space');

  await page.keyboard.press('KeyP');
  await sleep(100);
  check((await state()).mode === 'paused', 'P pauses');
  await page.keyboard.press('KeyP');
  await sleep(100);
  check((await state()).mode === 'play', 'P resumes');
  // Let the dynamite blow up next to the hero: the hero must lose a life.
  await sleep(3200);
  const s4 = await state();
  check(s4.state === 'dead' || s4.mode === 'intro', 'standing next to a dynamite blast is fatal');

  // ?level=9 is the first of the new mines: Enter, skip the intro card, and the level is in play.
  const enterLevel = async (n, shot) => {
    const p = await browser.newPage();
    await p.setViewport({ width: 768, height: 576, deviceScaleFactor: 1 });
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await p.goto(`${baseUrl}?level=${n}&nosound`, { waitUntil: 'networkidle0' });
    await sleep(250);
    await p.keyboard.press('Enter');
    await sleep(250);
    const info = () =>
      p.evaluate(() => {
        const { game } = window.__gloomshaft;
        return { mode: game.mode, index: game.levelIndex, loops: game.loops, name: game.world.level.name, score: game.score };
      });
    const intro = await info();
    await p.screenshot({ path: path.join(outDir, `gloomshaft-level${n}-intro.png`) });
    await p.keyboard.press('Enter');
    await p.waitForFunction(() => window.__gloomshaft.game.mode === 'play', { timeout: 5000 });
    await sleep(500);
    await p.screenshot({ path: path.join(outDir, `gloomshaft-${shot}.png`) });
    return { p, intro, info };
  };

  const nine = await enterLevel(9, 'level9');
  check(nine.intro.mode === 'intro' && nine.intro.index === 8 && nine.intro.name === 'WORM WARREN', `?level=9 opens mine 9 (${nine.intro.name})`);
  check((await nine.info()).mode === 'play', 'level 9 is in play');
  await nine.p.close();

  // The finale: rescue the miner on mine 20, watch the victory screen, then the harder loop starts.
  const last = await enterLevel(20, 'level20');
  check(last.intro.index === 19 && last.intro.name === 'THE HEART', `?level=20 opens the finale (${last.intro.name})`);
  await last.p.evaluate(() => {
    const { game } = window.__gloomshaft;
    game.world.state = 'rescued';
    game.world.stateTimer = 1000;
  });
  await last.p.waitForFunction(() => window.__gloomshaft.game.mode === 'tally', { timeout: 5000 });
  for (let i = 0; i < 80 && (await last.info()).mode !== 'victory'; i++) {
    await last.p.keyboard.press('Enter');
    await sleep(60);
  }
  const won = await last.info();
  check(won.mode === 'victory' && won.index === 19 && won.loops === 0, 'clearing mine 20 shows the victory screen before any replay');
  await sleep(1700);
  await last.p.screenshot({ path: path.join(outDir, 'gloomshaft-victory.png') });
  await last.p.keyboard.press('Enter');
  await sleep(250);
  const again = await last.info();
  check(again.mode === 'intro' && again.index === 0 && again.loops === 1, 'Enter after the victory screen starts the harder loop at mine 1');
  await last.p.close();

  check(errors.length === 0, `no console/page errors${errors.length ? `: ${errors.join(' | ')}` : ''}`);
  await browser.close();
} finally {
  cleanup();
}

if (failures.length) {
  console.error(`\n${failures.length} smoke check(s) failed`);
  process.exit(1);
}
console.log('\nSmoke test passed. Screenshots in', outDir);
