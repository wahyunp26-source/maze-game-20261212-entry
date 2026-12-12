[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/wahyunp26-source/maze-game-20261212-entry/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/wahyunp26-source/maze-game-20261212-entry/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

# 🏮 Lantern Depths — The Sunken Cartographer

A complete maze game for [make.fun's Best Maze Game bounty](https://make.fun/bounty/best-maze-game-20261212-1200).
You are a lantern-bearing cartographer charting six drowned ruins. Every depth is a
procedurally generated maze (seeded recursive-backtracker + braided loops): find the
**golden EXIT portal**, gather gems, and ink your parchment map as you go — the map
fills in only where your lantern has been.

## How to play

- **WASD / arrow keys** — move (smooth, with wall sliding) · **click** — chart a route (A\* pathfinding)
- **SHIFT** — dash, draining the stamina gauge
- **SPACE** — drop a chalk mark to remember your trail
- **Q** — compass ping: briefly reveals an arrow toward the EXIT (8s cooldown)
- **R** restart depth · **P** pause · **M** mute

Every run is **timed and step-counted**; depth-complete screens award 1–3 stars for
swift, thorough charting. Wrong turns cost time and steps — and worse:

- ⚿ **Brass keys & locked doors** (Depth II+) — the key always hides in reachable ground
- 🪸 **Coral sentry wisps** (Depth III+) — patrol, chase on sight, and banish you to the
  entrance with a **+10s** penalty on touch
- 🔮 **Violet teleport runes** (Depth IV+) — linked pairs fold the ruins
- ◆ **Pressure plates & iron gates** (Depth V+) — and the dark presses closer
- 🏆 **Depth VI** combines everything in the Cartographer's Tomb

## Features

- 6-depth campaign with progressive mechanics, title/pause/complete/victory screens
- Fog-of-war **parchment minimap** that fills as you explore (gems, keys, doors, runes,
  chalk, sentries and the EXIT ink themselves in once charted)
- Rich canvas art, zero assets: beveled brick walls, vines, flickering torches, cracked
  mossy floors, lantern-reflecting puddles, swirling golden portal with a light shaft
- Lantern darkness with warm flicker, particles (dust, sparkles, portal swirl, chalk
  puffs), screen shake, hit flash, vignette
- Fully synthesised WebAudio: ambient pad, footsteps, gem chimes, key/door, sentry
  alarm, teleport, compass ping, portal arpeggio — no audio files
- Pure static `game/` — no network, no libraries, no build step

## Structure

- `game/index.html`, `game/style.css` — shell
- `game/src/main.js` — loop + screen state machine + screenshot staging
- `game/src/maze-generator.js` — seeded maze generation, BFS distances
- `game/src/levels.js` — the six depths
- `game/src/world.js` — state, placement with solvability guarantees, rules, tools
- `game/src/pathfinding.js` — A\* (click-to-move, sentry patrols)
- `game/src/render-maze.js` — ruins, entities, lantern light
- `game/src/render-hud.js` — timer/steps/gems/keys panel and gauges
- `game/src/minimap.js` — fog-of-war parchment chart
- `game/src/screens.js` — title, pause, complete, victory
- `game/src/input.js`, `game/src/audio.js`, `game/src/particles.js`
- `main.ts` — copies `game/` + `screenshots/` to the output dir, writes `dossier.json`
