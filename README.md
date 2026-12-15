# GLOOMSHAFT

An original retro arcade game for the browser, built with HTML5 Canvas and TypeScript, in the look and feel of an 8-bit MSX game: 256×192 pixels, the 16-colour MSX1 palette, and chiptune sound effects.

**Play it: <https://enricom.github.io/hero_game/>**

![GLOOMSHAFT, level 1](docs/screenshot-level1.png)

You are **Pip**, a mine rescue pilot with a propeller backpack, a helmet laser and a bag of dynamite. Dive down the shaft, screen by screen, and reach the trapped miner at the bottom before your power runs out.

> GLOOMSHAFT is an original game *inspired by* the classic mine-rescue arcade genre. All names, sprites, sounds, music and level layouts are original.

## Controls

| Action | Keys |
| --- | --- |
| Walk / fly left & right | `←` `→` or `A` `D` |
| Propeller (hold to fly up) | `↑` or `W` |
| Dive faster | `↓` or `S` |
| Helmet laser (hold to auto-fire) | `Space`, `Z` or `J` |
| Drop dynamite | `X`, `K` or `Shift` |
| Start / confirm | `Enter` or `Space` |
| Pause | `P` or `Esc` (also pauses when the tab loses focus) |
| Mute | `M` |

Touch devices get on-screen buttons.

## How to play

- **Fly and land**: hold UP to climb, release to sink; land on ledges to walk and save power.
- **Laser**: short-range, horizontal, stopped by rock. It kills spiders, bats, moths and worms for points.
- **Dynamite**: 6 sticks per life. The fuse is about 2.5 seconds and the blast destroys cracked brick walls (`D`) and every creature nearby, **including you**, so run or fly clear.
- **Power**: the meter drains constantly (faster while the propeller runs or when you are in water). Run dry and you lose a life.
- **Hazards**: lava kills on touch; lanterns plunge the screen into darkness until you move on; water drains power and slows you, but rafts will ferry you across.
- **Scoring**: kills 50-100, rescue 1000, plus leftover power and 50 per unused dynamite stick. An extra life every 20,000 points.
- 8 levels with growing difficulty. Finish them all and the mine starts over, tougher.

## Development

```bash
npm install
npm run dev        # local dev server
npm test           # unit tests, level validation and the autopilot playthrough
npm run build      # type-check + production build into dist/
npm run smoke      # headless Chrome smoke test (needs a prior build and Chrome)
```

`CHROME_PATH` overrides the Chrome binary used by `npm run smoke`. `?level=N` in the URL starts a new game at level N, and `?nosound` disables audio.

### Project layout

| Path | Purpose |
| --- | --- |
| `src/world.ts` | Pure simulation: hero physics, laser, dynamite, enemies, hazards (no DOM) |
| `src/level.ts`, `src/levels/` | Tile map model and the eight hand-built levels |
| `src/validate.ts` | Route planner / validator (every level must be winnable without touching lava) |
| `src/render.ts`, `src/sprites.ts`, `src/spritedata.ts`, `src/font.ts` | Canvas renderer, pixel art and bitmap font |
| `src/audio.ts` | Web Audio chiptune sound effects |
| `src/game.ts`, `src/main.ts`, `src/input.ts` | Game states (title, play, tally...), loop and input |
| `tests/` | Vitest suites, including an autopilot that flies every level |

Pushing to `main` runs the tests and deploys to GitHub Pages (`.github/workflows/pages.yml`).
