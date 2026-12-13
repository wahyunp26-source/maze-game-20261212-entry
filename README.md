# 📬 Postal Panic — Paper Town Maze

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/wahyunp26-source/maze-game-20261212-entry/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/wahyunp26-source/maze-game-20261212-entry/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

Entry for the [make.fun bounty](https://make.fun/bounty/best-maze-game-20261212-1200):
**Make the best maze game.**

Ride the postie bike through a bright paper town where every wall is a
colourful house and every corridor is a cream street — the maze reads
instantly, even at thumbnail size.

## How to play

- 🚲 **Arrows / WASD** ride, swipe on touch, **R** restarts, **M** mutes.
- 📦 Collect **every parcel** hiding in the dead ends.
- ✉️ Deliver them to the glowing red **POST office** — the way out.
- 🔑 Brass keys open orange fences; 🐕 yard dogs hunt you and cost 5 seconds.
- 💧 Puddles slow your bike; ☕ coffee makes you zoom.
- 🗺️ The town map **fills in as you ride**; every run is **timed and counted**
  (time, steps, parcels, score, 1–3 stars against par).

## The town

8 districts, each bigger and meaner: Sunny Lane → Bakery Row → Kite Hill →
Market Square → Harbour Steps → Clocktower Maze → Rainbow Heights →
Grand Post Round. Mazes are generated with loops so dogs can be dodged and
routes re-planned; parcels reward exploring dead ends, but the clock and the
dogs make every wrong turn cost something.

## Structure

- `game/index.html` + `game/style.css` — the static page (no network, no build).
- `game/src/maze.js` — maze generation, BFS distances, dead ends.
- `game/src/levels.js` — the 8 districts and the paper-town palette.
- `game/src/render.js` — all drawing: houses, streets, postie, dogs, HUD, map.
- `game/src/main.js` — game state, movement, pickups, dogs, screens.
- `game/src/audio.js` — WebAudio jingles, no audio files.
- `main.ts` — copies `game/` + `screenshots/` to `/output`, writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

Play locally: `python3 -m http.server -d game`, then open the page.
Hand in locally: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
