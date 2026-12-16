// Dev tool: captures representative screens of every level into a directory.
//   npm run build && node scripts/shots.mjs /tmp/gloom-shots
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const outDir = path.resolve(process.argv[2] ?? '/tmp/gloom-shots');
const port = Number(process.env.SMOKE_PORT ?? 4174);
mkdirSync(outDir, { recursive: true });
const server = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
const stop = () => server.kill();
process.on('exit', stop);

for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(`http://localhost:${port}/hero_game/`)).ok) break;
  } catch {
    /* retry */
  }
  await sleep(250);
}

const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-gpu'] });
const page = await browser.newPage();
await page.setViewport({ width: 512, height: 384 });

for (let level = Number(process.env.FROM ?? 1); level <= Number(process.env.TO ?? 20); level++) {
  await page.goto(`http://localhost:${port}/hero_game/?nosound&level=${level}`, { waitUntil: 'networkidle0' });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__gloomshaft.game.mode === 'intro');
  await sleep(500);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__gloomshaft.game.mode === 'play', { timeout: 5000 });

  const spots = await page.evaluate(() => {
    const w = window.__gloomshaft.game.world;
    w.killHero = () => {};
    const pick = (kind) => w.level.spawnsOf(kind)[0];
    const out = [{ name: 'start', ...pick('start') }];
    for (const kind of ['raft', 'lantern', 'moth']) if (pick(kind)) out.push({ name: kind, ...pick(kind) });
    out.push({ name: 'miner', ...pick('miner') });
    return out;
  });
  for (const spot of spots) {
    await page.evaluate((s) => {
      const w = window.__gloomshaft.game.world;
      w.hero.x = s.tx * 8;
      w.hero.y = (s.ty + 1) * 8 - 14 - (s.name === 'raft' || s.name === 'lantern' || s.name === 'moth' ? 16 : 0);
      w.hero.vy = 0;
      w.power = 1000;
      if (s.name === 'lantern') w.dark = true;
    }, spot);
    await sleep(120);
    if (spot.name === 'lantern') await page.evaluate(() => { window.__gloomshaft.game.world.dark = true; });
    await sleep(60);
    await page.screenshot({ path: path.join(outDir, `l${level}-${spot.name}.png`) });
  }
}
await browser.close();
stop();
console.log('shots in', outDir);
