"use strict";
/* Postal Panic — game state, movement, dogs, pickups and screens.
   Ride the postie bike, collect every parcel, deliver to the POST office. */
window.PP = window.PP || {};

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");

const state = {
  screen: "title", level: 0, grid: [], w: 0, h: 0, explored: [],
  player: { x: 1, y: 1, px: 1, py: 1, facing: 1 },
  exit: { x: 1, y: 1 }, parcels: [], keys: [], gates: [],
  puddles: [], coffees: [], dogs: [], particles: [], floaters: [],
  keysHeld: 0, time: 0, steps: 0, score: 0, boost: 0, slow: 0,
  dogCooldown: 0, lastStars: 0, moveTimer: 0, heldDir: null,
};

function gateAt(x, y) { return state.gates.find(g => g.x === x && g.y === y && !g.open); }
function isBlocked(x, y) {
  if (x < 0 || y < 0 || x >= state.w || y >= state.h) return true;
  return state.grid[y][x] === 1 || !!gateAt(x, y);
}

function pickSpread(cells, count, minGap, taken) {
  const out = [];
  const sorted = cells.slice().sort((a, b) => b.d - a.d);
  for (const c of sorted) {
    if (out.length >= count) break;
    if (taken.some(t => t.x === c.x && t.y === c.y)) continue;
    if (out.some(o => Math.abs(o.x - c.x) + Math.abs(o.y - c.y) < minGap)) continue;
    out.push(c);
  }
  for (const c of sorted) {
    if (out.length >= count) break;
    if (!out.includes(c) && !taken.some(t => t.x === c.x && t.y === c.y)) out.push(c);
  }
  return out;
}

function loadLevel(index) {
  const lvl = PP.LEVELS[index];
  state.level = index;
  state.w = lvl.w; state.h = lvl.h;
  state.grid = PP.generateMaze(lvl.w, lvl.h, lvl.seed, lvl.loops);
  state.explored = state.grid.map(row => row.map(() => false));
  state.player = { x: 1, y: 1, px: 1, py: 1, facing: 1 };
  state.keysHeld = 0; state.time = 0; state.steps = 0;
  state.boost = 0; state.slow = 0; state.dogCooldown = 0;
  state.particles = []; state.floaters = []; state.heldDir = null;

  const dist = PP.bfsDistances(state.grid, 1, 1, null);
  const streets = [];
  let far = { x: 1, y: 1, d: 0 };
  for (let y = 1; y < lvl.h - 1; y++)
    for (let x = 1; x < lvl.w - 1; x++)
      if (state.grid[y][x] === 0 && dist[y][x] > 0) {
        streets.push({ x, y, d: dist[y][x] });
        if (dist[y][x] > far.d) far = { x, y, d: dist[y][x] };
      }
  state.exit = { x: far.x, y: far.y };
  const reserved = [{ x: 1, y: 1 }, state.exit];
  const dead = PP.deadEnds(state.grid)
    .map(([x, y]) => ({ x, y, d: dist[y][x] }))
    .filter(c => c.d > 4);

  /* Parcels love dead ends: wrong turns pay off, but cost time. */
  const parcelCells = pickSpread(dead.length >= lvl.parcels ? dead : streets, lvl.parcels, 5, reserved);
  state.parcels = parcelCells.map(c => ({ x: c.x, y: c.y, taken: false }));
  reserved.push(...state.parcels);

  /* Gates sit on busy streets; their keys wait in other dead ends. */
  const gateCells = pickSpread(streets.filter(c => c.d > 6 && c.d < far.d - 3), lvl.gates, 7, reserved);
  state.gates = gateCells.map(c => ({ x: c.x, y: c.y, open: false }));
  reserved.push(...state.gates);
  const keyCells = pickSpread(dead.length ? dead : streets, lvl.gates, 5, reserved);
  state.keys = keyCells.map(c => ({ x: c.x, y: c.y, taken: false }));
  reserved.push(...state.keys);

  const puddleCells = pickSpread(streets.filter(c => c.d > 3), lvl.puddles, 4, reserved);
  state.puddles = puddleCells.map(c => ({ x: c.x, y: c.y }));
  const coffeeCells = pickSpread(streets.filter(c => c.d > 5), lvl.coffee, 8, reserved);
  state.coffees = coffeeCells.map(c => ({ x: c.x, y: c.y, taken: false }));

  ensureSolvable();
  const dogCells = pickSpread(streets.filter(c => c.d > far.d * 0.45), lvl.dogs, 8, reserved);
  state.dogs = dogCells.map(c => ({
    x: c.x, y: c.y, px: c.x, py: c.y, facing: -1, timer: 0.6 + PP.hash2(c.x, c.y),
  }));
  markExplored();
}

/* A fence must never soft-lock the round: simulate key collection and
   fence opening; if parcels or the exit stay unreachable, drop fences
   (from the last placed) until the whole round is provably solvable. */
function roundSolvable() {
  const opened = new Set();
  const collected = new Set();
  for (let round = 0; round < 12; round++) {
    const dist = PP.bfsDistances(state.grid, 1, 1,
      (x, y) => state.gates.some(g => g.x === x && g.y === y && !opened.has(g)));
    let held = 0;
    state.keys.forEach((k, i) => { if (dist[k.y][k.x] >= 0) collected.add(i); });
    held = collected.size - opened.size;
    const parcelsOk = state.parcels.every(p => dist[p.y][p.x] >= 0);
    const exitOk = dist[state.exit.y][state.exit.x] >= 0;
    if (parcelsOk && exitOk) return true;
    const nextGate = state.gates.find(g => !opened.has(g) &&
      [[1,0],[-1,0],[0,1],[0,-1]].some(([dx, dy]) =>
        dist[g.y + dy] && dist[g.y + dy][g.x + dx] >= 0));
    if (held <= 0 || !nextGate) return false;
    opened.add(nextGate);
  }
  return false;
}
function ensureSolvable() {
  while (state.gates.length && !roundSolvable()) {
    state.gates.pop();
    if (state.keys.length > state.gates.length) state.keys.pop();
  }
}

function markExplored() {
  const { x, y } = state.player;
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < state.w && ny < state.h &&
          Math.abs(dx) + Math.abs(dy) <= 3)
        state.explored[ny][nx] = true;
    }
}

function burst(x, y, color, n) {
  for (let i = 0; i < (n || 14); i++) {
    const a = Math.random() * Math.PI * 2, v = 0.6 + Math.random() * 1.6;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.7,
      life: 0.7 + Math.random() * 0.5, size: 2.5 + Math.random() * 3.5, color,
    });
  }
}
function floater(x, y, str, color) {
  state.floaters.push({ x, y, str, color: color || "#33415c", life: 1.4 });
}

function tryMove(dx, dy) {
  const p = state.player;
  const nx = p.x + dx, ny = p.y + dy;
  if (dx) p.facing = dx;
  const gate = gateAt(nx, ny);
  if (gate) {
    if (state.keysHeld > 0) {
      state.keysHeld--; gate.open = true;
      PP.Audio.gate(); burst(nx, ny, "#ff8c42", 18);
      floater(nx, ny, "🔓 Fence open!", "#e86a00");
    } else {
      PP.Audio.bump(); floater(nx, ny, "🔒 Need a key!", "#c1272d");
      return false;
    }
  }
  if (isBlocked(nx, ny)) { PP.Audio.bump(); return false; }
  p.x = nx; p.y = ny; state.steps++;
  markExplored();
  onEnterCell(nx, ny);
  return true;
}

function onEnterCell(x, y) {
  for (const parcel of state.parcels)
    if (!parcel.taken && parcel.x === x && parcel.y === y) {
      parcel.taken = true; state.score += 100;
      PP.Audio.pickup(); burst(x, y, "#ffb03a", 18);
      const left = state.parcels.filter(p => !p.taken).length;
      floater(x, y, left ? "📦 +100 · " + left + " to go" : "📦 Last one! To POST! ✉️", "#b96a00");
    }
  for (const key of state.keys)
    if (!key.taken && key.x === x && key.y === y) {
      key.taken = true; state.keysHeld++;
      PP.Audio.key(); burst(x, y, "#ffd23f", 14);
      floater(x, y, "🔑 Brass key!", "#b96a00");
    }
  for (const coffee of state.coffees)
    if (!coffee.taken && coffee.x === x && coffee.y === y) {
      coffee.taken = true; state.boost = 4;
      PP.Audio.coffee(); burst(x, y, "#ff8c42", 16);
      floater(x, y, "☕ ZOOM!", "#e86a00");
    }
  if (state.puddles.some(p => p.x === x && p.y === y) && state.slow <= 0) {
    state.slow = 1.6; PP.Audio.splash();
    floater(x, y, "💧 Splash! Slowed", "#2470c2");
  }
  if (x === state.exit.x && y === state.exit.y) {
    if (state.parcels.every(p => p.taken)) finishLevel();
    else floater(x, y, "📦 Parcels first!", "#c1272d");
  }
}

function finishLevel() {
  const lvl = PP.LEVELS[state.level];
  const timeBonus = Math.max(0, Math.round((lvl.par * 1.6 - state.time) * 4));
  state.score += 250 + timeBonus;
  state.lastStars = state.time <= lvl.par ? 3 : state.time <= lvl.par * 1.5 ? 2 : 1;
  state.screen = "finish";
  PP.Audio.win(); setTimeout(() => PP.Audio.stamp(), 420);
  burst(state.exit.x, state.exit.y, "#ffd23f", 34);
  burst(state.exit.x, state.exit.y, "#2ec4b6", 26);
  burst(state.exit.x, state.exit.y, "#ff6b5e", 26);
}

function updateDogs(dt) {
  for (const dog of state.dogs) {
    dog.timer -= dt;
    if (dog.timer <= 0) {
      dog.timer = 0.52;
      const step = PP.nextStepToward(state.grid, dog.x, dog.y,
                                     state.player.x, state.player.y,
                                     (x, y) => !!gateAt(x, y));
      if (step) {
        if (step[0] !== dog.x) dog.facing = step[0] > dog.x ? 1 : -1;
        dog.x = step[0]; dog.y = step[1];
      }
    }
    dog.px += (dog.x - dog.px) * Math.min(1, dt * 9);
    dog.py += (dog.y - dog.py) * Math.min(1, dt * 9);
    if (dog.x === state.player.x && dog.y === state.player.y && state.dogCooldown <= 0) {
      state.dogCooldown = 2.5;
      state.time += 5; state.score = Math.max(0, state.score - 40);
      PP.Audio.bark(); burst(dog.x, dog.y, "#c98a4b", 16);
      floater(dog.x, dog.y, "🐕 Woof! +5s", "#c1272d");
      /* The dog trots back to its yard corner. */
      const dist = PP.bfsDistances(state.grid, 1, 1, null);
      let home = { x: dog.x, y: dog.y, d: -1 };
      for (let y = 1; y < state.h - 1; y++)
        for (let x = 1; x < state.w - 1; x++)
          if (state.grid[y][x] === 0 && dist[y][x] > home.d &&
              Math.abs(x - state.player.x) + Math.abs(y - state.player.y) > 6)
            home = { x, y, d: dist[y][x] };
      dog.x = home.x; dog.y = home.y; dog.px = home.x; dog.py = home.y;
    }
  }
}

const DIRS = {
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
};
addEventListener("keydown", e => {
  if (DIRS[e.code]) {
    e.preventDefault();
    PP.Audio.ensure();
    if (state.screen === "play" && !e.repeat) {
      state.heldDir = DIRS[e.code];
      state.moveTimer = 0;
      tryMove(DIRS[e.code][0], DIRS[e.code][1]);
    }
  } else if (e.code === "Enter" || e.code === "Space") {
    e.preventDefault(); advance();
  } else if (e.code === "KeyR" && state.screen === "play") {
    loadLevel(state.level);
  } else if (e.code === "KeyM") {
    PP.Audio.muted = !PP.Audio.muted;
  }
});
addEventListener("keyup", e => {
  if (DIRS[e.code] && state.heldDir === DIRS[e.code]) state.heldDir = null;
});

function advance() {
  PP.Audio.ensure();
  if (state.screen === "title") { loadLevel(0); state.screen = "play"; }
  else if (state.screen === "finish") {
    const next = state.level + 1 >= PP.LEVELS.length ? 0 : state.level + 1;
    if (next === 0) state.score = 0;
    loadLevel(next); state.screen = "play";
  }
}
canvas.addEventListener("pointerdown", advance);
let touchStart = null;
canvas.addEventListener("touchstart", e => {
  touchStart = [e.touches[0].clientX, e.touches[0].clientY];
}, { passive: true });
canvas.addEventListener("touchend", e => {
  if (!touchStart || state.screen !== "play") return;
  const dx = e.changedTouches[0].clientX - touchStart[0];
  const dy = e.changedTouches[0].clientY - touchStart[1];
  if (Math.max(Math.abs(dx), Math.abs(dy)) > 24)
    tryMove(Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0,
            Math.abs(dy) >= Math.abs(dx) ? Math.sign(dy) : 0);
  touchStart = null;
}, { passive: true });

function update(dt) {
  const p = state.player;
  p.px += (p.x - p.px) * Math.min(1, dt * 13);
  p.py += (p.y - p.py) * Math.min(1, dt * 13);
  for (const part of state.particles) {
    part.x += part.vx * dt; part.y += part.vy * dt;
    part.vy += 2.4 * dt; part.life -= dt;
  }
  state.particles = state.particles.filter(part => part.life > 0);
  for (const f of state.floaters) f.life -= dt;
  state.floaters = state.floaters.filter(f => f.life > 0);
  if (state.screen !== "play") return;
  state.time += dt;
  state.boost = Math.max(0, state.boost - dt);
  state.slow = Math.max(0, state.slow - dt);
  state.dogCooldown = Math.max(0, state.dogCooldown - dt);
  if (state.heldDir) {
    state.moveTimer -= dt;
    const interval = state.boost > 0 ? 0.085 : state.slow > 0 ? 0.30 : 0.16;
    if (state.moveTimer <= 0) {
      state.moveTimer = interval;
      tryMove(state.heldDir[0], state.heldDir[1]);
    }
  }
  updateDogs(dt);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  update(dt);
  PP.Render.drawBackground(ctx, t);
  if (state.screen === "title") {
    PP.Render.drawHud(ctx, state, t);
    PP.Render.drawSidePanel(ctx, state, t);
    PP.Render.drawTitle(ctx, state, t);
  } else if (state.screen === "finish") {
    PP.Render.drawHud(ctx, state, t);
    PP.Render.drawSidePanel(ctx, state, t);
    PP.Render.drawFinish(ctx, state, t);
  } else {
    PP.Render.drawHud(ctx, state, t);
    PP.Render.drawMaze(ctx, state, t);
    PP.Render.drawSidePanel(ctx, state, t);
  }
  requestAnimationFrame(frame);
}

/* Deterministic staged scenes for screenshots: ?shot=cover|action|map|finish */
function stageShot(kind) {
  loadLevel(kind === "cover" ? 3 : kind === "finish" ? 4 : 5);
  state.screen = "play";
  /* Walk a real BFS route partway so explored streets + steps look honest. */
  const dist = PP.bfsDistances(state.grid, 1, 1, null);
  let target = state.parcels[0];
  let path = [];
  let cx = target.x, cy = target.y;
  while (!(cx === 1 && cy === 1)) {
    path.push([cx, cy]);
    const step = PP.nextStepToward(state.grid, cx, cy, 1, 1, null);
    if (!step) break;
    cx = step[0]; cy = step[1];
  }
  path.reverse();
  const walk = kind === "finish" ? path.length : Math.max(4, Math.floor(path.length * 0.72));
  for (let i = 0; i < walk && i < path.length; i++) {
    state.player.x = path[i][0]; state.player.y = path[i][1];
    state.steps++; markExplored();
  }
  state.player.px = state.player.x; state.player.py = state.player.y;
  state.player.facing = 1;
  state.time = kind === "finish" ? 96 : 47;
  state.score = 420;
  if (kind !== "cover") {
    state.parcels[0].taken = true;
    if (state.parcels[1]) state.parcels[1].taken = true;
    state.keysHeld = 1;
  }
  if (kind === "finish") {
    state.parcels.forEach(p => { p.taken = true; });
    state.player.x = state.exit.x; state.player.y = state.exit.y;
    state.player.px = state.exit.x; state.player.py = state.exit.y;
    state.lastStars = 3; state.score = 1250; state.screen = "finish";
  }
  if (kind === "title") state.screen = "title";
}

if (SHOT) stageShot(SHOT);
else { loadLevel(3); state.screen = "title"; }
requestAnimationFrame(frame);
