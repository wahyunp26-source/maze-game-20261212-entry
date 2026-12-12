// A* over the tile grid — powers click-to-move, sentry patrols and the
// solvability checks. Blocked tiles (closed doors/gates) are supplied by
// the caller so each actor can have its own idea of passable.
export function findTilePath(maze, from, to, isBlocked) {
  const { tileWidth, tileHeight, tiles } = maze;
  const startIndex = from.y * tileWidth + from.x;
  const goalIndex = to.y * tileWidth + to.x;
  if (startIndex === goalIndex) return [{ x: from.x, y: from.y }];
  const cameFrom = new Int32Array(tileWidth * tileHeight).fill(-2);
  const costSoFar = new Float32Array(tileWidth * tileHeight).fill(Infinity);
  const open = [{ index: startIndex, priority: 0 }];
  cameFrom[startIndex] = -1;
  costSoFar[startIndex] = 0;
  const heuristic = (index) => {
    const x = index % tileWidth;
    const y = (index / tileWidth) | 0;
    return Math.abs(x - to.x) + Math.abs(y - to.y);
  };
  while (open.length > 0) {
    let bestAt = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].priority < open[bestAt].priority) bestAt = i;
    }
    const current = open.splice(bestAt, 1)[0].index;
    if (current === goalIndex) break;
    const cx = current % tileWidth;
    const cy = (current / tileWidth) | 0;
    const neighbours = [
      [cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1],
    ];
    for (const [nx, ny] of neighbours) {
      if (nx < 0 || ny < 0 || nx >= tileWidth || ny >= tileHeight) continue;
      const nIndex = ny * tileWidth + nx;
      if (tiles[nIndex] === 1 || isBlocked(nx, ny)) continue;
      const newCost = costSoFar[current] + 1;
      if (newCost >= costSoFar[nIndex]) continue;
      costSoFar[nIndex] = newCost;
      cameFrom[nIndex] = current;
      open.push({ index: nIndex, priority: newCost + heuristic(nIndex) });
    }
  }
  if (cameFrom[goalIndex] === -2) return null;
  const path = [];
  let cursor = goalIndex;
  while (cursor !== -1) {
    path.push({ x: cursor % tileWidth, y: (cursor / tileWidth) | 0 });
    cursor = cameFrom[cursor];
  }
  path.reverse();
  return path;
}
