[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/seviragrup45/drift-harbor-grand-prix/rank.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/seviragrup45/drift-harbor-grand-prix/reward.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

# Drift Harbor Grand Prix

A complete kart racer in the browser: eight karts on a starting grid, three laps around a sunset harbour island, seven AI rivals, item boxes with comeback odds, drift mini-turbo, boost pads, and a signed shortcut alley through the S-bend. You start last. Cross the finish first.

Built for [make.fun's best kart racer game bounty](https://make.fun/c/best-kart-racer-game-20261222-1600) ($100).

![Starting grid](screenshots/1-start-grid.jpg)

## How to play

- **WASD / arrow keys** — drive. **SHIFT** — drift: hold it into a corner, sparks climb blue then orange, release for a mini-turbo.
- **SPACE / E / right-click / click the item slot** — use your item.
- **Mouse hold** — gas, and the pointer's offset from centre steers.
- **P** pause, **R** restart.

## The race

- **Items read before they hit.** Flame = Turbo Can, dark barrel = Slick Barrel dropped behind you, glowing bolt = Seeker Spark that homes into the kart ahead, ring = Bubble Shield that pops to save you once. A hit spins a kart exactly once. Boxes favour the back of the field, so comebacks are always live — leaders mostly draw shields and slicks, trailers draw seekers and turbos.
- **The shortcut.** A yellow sign marks a narrow alley cutting the S-bend: two boost pads inside, crates to slalom. Some rivals take it, some don't.
- **Rivals with intent.** Seven AI karts by colour (Ruby, Azure, Mint, Violet, Orange, Pink, Teal) chase the racing line, brake for curvature, commit to drifts for their own mini-turbos, dodge slicks, fire items, and find pace on laps 2 and 3. Rubber-banding is mild and capped.
- **Feedback everywhere.** Live position, lap counter, standings, minimap with every kart and the shortcut, speedometer, drift charge bar, item roulette, wrong-way warning, final-lap banner, lap times, and a full results table.

## Run it

Static files, no build step, no network request:

```bash
node serve.ts        # then open http://localhost:8080
```

Handing in (what the grader runs):

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library in `vendor/makefun-game.ts`.

## Source layout

| File | Job |
| --- | --- |
| `game/src/config.js` | every tuning number, racers, items, comeback odds |
| `game/src/track.js` | the circuit spline, shortcut, item rows, boost pads, grid |
| `game/src/kart.js` | kart physics, drift mini-turbo, AI drivers, collisions |
| `game/src/items.js` | item boxes, roulette, seeker/slick/shield/turbo, hits |
| `game/src/render.js` | harbour island, track, karts, items, particles |
| `game/src/hud.js` | position, lap, standings, minimap, banners, results |
| `game/src/input.js` | keyboard + mouse |
| `game/src/shots.js` | staged screenshot scenes using the real renderer |
| `game/src/main.js` | race direction: countdown, laps, positions, camera |

Original art, names and items. No music, no network, no dependencies. MIT licensed.
