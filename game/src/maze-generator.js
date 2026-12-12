// Seeded maze generation: recursive backtracker over cells, expanded to a
// tile grid, then "braided" by knocking out a few walls to create loops so
// wrong turns offer escape routes instead of pure dead ends.

export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}

export function hashTile(x, y, salt = 0) {
  let h = (x * 374761393 + y * 668265263 + salt * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

const DIRECTIONS = [
  { dx: 1, dy: 0 }, { dx: -1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: -1 },
];

// Returns { tiles, tileWidth, tileHeight, start, exit } where tiles is a
// row-major Uint8Array: 1 = wall, 0 = floor. Start/exit are tile coords.
export function generateMaze(cellsWide, cellsHigh, seed, braidChance) {
  const random = makeSeededRandom(seed);
  const visited = new Uint8Array(cellsWide * cellsHigh);
  const tileWidth = cellsWide * 2 + 1;
  const tileHeight = cellsHigh * 2 + 1;
  const tiles = new Uint8Array(tileWidth * tileHeight).fill(1);
  const carve = (tx, ty) => { tiles[ty * tileWidth + tx] = 0; };

  const stack = [{ cx: 0, cy: 0 }];
  visited[0] = 1;
  carve(1, 1);
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const neighbours = [];
    for (const dir of DIRECTIONS) {
      const nx = current.cx + dir.dx;
      const ny = current.cy + dir.dy;
      if (nx < 0 || ny < 0 || nx >= cellsWide || ny >= cellsHigh) continue;
      if (visited[ny * cellsWide + nx]) continue;
      neighbours.push({ nx, ny, dir });
    }
    if (neighbours.length === 0) { stack.pop(); continue; }
    const pick = neighbours[Math.floor(random() * neighbours.length)];
    carve(current.cx * 2 + 1 + pick.dir.dx, current.cy * 2 + 1 + pick.dir.dy);
    carve(pick.nx * 2 + 1, pick.ny * 2 + 1);
    visited[pick.ny * cellsWide + pick.nx] = 1;
    stack.push({ cx: pick.nx, cy: pick.ny });
  }

  // Braid: open some interior walls that separate two floors -> loops.
  for (let ty = 1; ty < tileHeight - 1; ty++) {
    for (let tx = 1; tx < tileWidth - 1; tx++) {
      if (tiles[ty * tileWidth + tx] !== 1) continue;
      const horizontal = tiles[ty * tileWidth + tx - 1] === 0 && tiles[ty * tileWidth + tx + 1] === 0;
      const vertical = tiles[(ty - 1) * tileWidth + tx] === 0 && tiles[(ty + 1) * tileWidth + tx] === 0;
      if ((horizontal || vertical) && random() < braidChance) tiles[ty * tileWidth + tx] = 0;
    }
  }

  const start = { x: 1, y: 1 };
  // Exit: the reachable floor tile farthest (by BFS) from the start, biased
  // toward the far corner so the golden portal is a real journey.
  const distances = bfsDistances(tiles, tileWidth, tileHeight, start, () => false);
  let exit = { x: tileWidth - 2, y: tileHeight - 2 };
  let bestScore = -1;
  for (let ty = 1; ty < tileHeight - 1; ty += 2) {
    for (let tx = 1; tx < tileWidth - 1; tx += 2) {
      const d = distances[ty * tileWidth + tx];
      if (d < 0) continue;
      const score = d + (tx + ty) * 0.35;
      if (score > bestScore) { bestScore = score; exit = { x: tx, y: ty }; }
    }
  }
  return { tiles, tileWidth, tileHeight, start, exit };
}

// Breadth-first distances over floor tiles. isBlocked(tx, ty) marks extra
// impassable tiles (closed doors/gates). Unreached tiles stay -1.
export function bfsDistances(tiles, tileWidth, tileHeight, from, isBlocked) {
  const distances = new Int32Array(tileWidth * tileHeight).fill(-1);
  const queue = [from.y * tileWidth + from.x];
  distances[queue[0]] = 0;
  for (let head = 0; head < queue.length; head++) {
    const index = queue[head];
    const x = index % tileWidth;
    const y = (index / tileWidth) | 0;
    for (const dir of DIRECTIONS) {
      const nx = x + dir.dx;
      const ny = y + dir.dy;
      if (nx < 0 || ny < 0 || nx >= tileWidth || ny >= tileHeight) continue;
      const nIndex = ny * tileWidth + nx;
      if (distances[nIndex] !== -1) continue;
      if (tiles[nIndex] === 1 || isBlocked(nx, ny)) continue;
      distances[nIndex] = distances[index] + 1;
      queue.push(nIndex);
    }
  }
  return distances;
}

export function isFloorTile(maze, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= maze.tileWidth || ty >= maze.tileHeight) return false;
  return maze.tiles[ty * maze.tileWidth + tx] === 0;
}

export function countFloorNeighbours(maze, tx, ty) {
  let count = 0;
  for (const dir of DIRECTIONS) if (isFloorTile(maze, tx + dir.dx, ty + dir.dy)) count++;
  return count;
}
