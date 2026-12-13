"use strict";
/* Maze generation + pathfinding for Postal Panic.
   A maze is a grid of cells: 1 = house block (wall), 0 = street. */
window.PP = window.PP || {};

PP.makeRng = function (seed) {
  let s = (seed >>> 0) || 1;
  return function () {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
};

PP.generateMaze = function (w, h, seed, loops) {
  const rnd = PP.makeRng(seed);
  const grid = [];
  for (let y = 0; y < h; y++) grid.push(new Array(w).fill(1));
  const stack = [[1, 1]];
  grid[1][1] = 0;
  const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]];
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const options = dirs.filter(([dx, dy]) => {
      const nx = cx + dx, ny = cy + dy;
      return nx > 0 && ny > 0 && nx < w - 1 && ny < h - 1 && grid[ny][nx] === 1;
    });
    if (!options.length) { stack.pop(); continue; }
    const [dx, dy] = options[Math.floor(rnd() * options.length)];
    grid[cy + dy / 2][cx + dx / 2] = 0;
    grid[cy + dy][cx + dx] = 0;
    stack.push([cx + dx, cy + dy]);
  }
  /* Knock a few extra walls down so routes can loop and dogs can be dodged. */
  let knocked = 0, guard = 0;
  while (knocked < loops && guard++ < 400) {
    const x = 1 + Math.floor(rnd() * (w - 2));
    const y = 1 + Math.floor(rnd() * (h - 2));
    if (grid[y][x] !== 1) continue;
    const horiz = grid[y][x - 1] === 0 && grid[y][x + 1] === 0;
    const vert = grid[y - 1][x] === 0 && grid[y + 1][x] === 0;
    if (horiz !== vert) { grid[y][x] = 0; knocked++; }
  }
  return grid;
};

PP.bfsDistances = function (grid, sx, sy, blocked) {
  const h = grid.length, w = grid[0].length;
  const dist = [];
  for (let y = 0; y < h; y++) dist.push(new Array(w).fill(-1));
  const queue = [[sx, sy]];
  dist[sy][sx] = 0;
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (dist[ny][nx] !== -1 || grid[ny][nx] === 1) continue;
      if (blocked && blocked(nx, ny)) continue;
      dist[ny][nx] = dist[y][x] + 1;
      queue.push([nx, ny]);
    }
  }
  return dist;
};

PP.nextStepToward = function (grid, sx, sy, tx, ty, blocked) {
  if (sx === tx && sy === ty) return null;
  const dist = PP.bfsDistances(grid, tx, ty, blocked);
  if (dist[sy][sx] < 0) return null;
  let best = null, bestD = dist[sy][sx];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = sx + dx, ny = sy + dy;
    if (ny < 0 || nx < 0 || ny >= grid.length || nx >= grid[0].length) continue;
    const d = dist[ny][nx];
    if (d >= 0 && d < bestD) { bestD = d; best = [nx, ny]; }
  }
  return best;
};

PP.deadEnds = function (grid) {
  const out = [];
  for (let y = 1; y < grid.length - 1; y++)
    for (let x = 1; x < grid[0].length - 1; x++) {
      if (grid[y][x] !== 0) continue;
      let open = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
        if (grid[y + dy][x + dx] === 0) open++;
      if (open === 1) out.push([x, y]);
    }
  return out;
};

PP.hash2 = function (x, y) {
  let n = (x * 374761393 + y * 668265263) >>> 0;
  n = (n ^ (n >> 13)) >>> 0;
  return ((n * 1274126177) >>> 0) / 4294967295;
};
