// World state and rules: entity placement with guaranteed solvability,
// smooth movement with wall sliding, sentries, tools (chalk, compass ping,
// dash), pickups, doors, runes, plates, timer/steps and star scoring.
import { generateMaze, bfsDistances, countFloorNeighbours, makeSeededRandom } from "./maze-generator.js";
import { findTilePath } from "./pathfinding.js";
import { DEPTHS } from "./levels.js";
import { burstSparkles, spawnLanternDust, spawnPortalSwirl, updateParticles } from "./particles.js";
import * as sound from "./audio.js";

export const TILE_SIZE = 56;
export const VIEW_WIDTH = 952;   // maze viewport; the rest is the parchment panel
export const VIEW_HEIGHT = 720;

const PLAYER_RADIUS = 0.30;
const WALK_SPEED = 4.6;          // tiles per second
const DASH_SPEED = 8.4;
const SENTRY_SPEED = 2.05;
const SENTRY_CHASE_SPEED = 2.85;

export function formatClock(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function tileKey(x, y) { return y * 4096 + x; }

export function createWorld(depthIndex) {
  const depth = DEPTHS[depthIndex];
  const maze = generateMaze(depth.cellsWide, depth.cellsHigh, depth.seed, depth.braid);
  const random = makeSeededRandom(depth.seed * 7 + 13);
  const world = {
    depthIndex, depth, maze,
    player: {
      x: maze.start.x + 0.5, y: maze.start.y + 0.5,
      vx: 0, vy: 0, facing: 1, walkPhase: 0, moving: false,
    },
    camera: { x: 0, y: 0 },
    gems: [], keysOnFloor: [], doors: [], gates: [], plates: [],
    runes: [], sentries: [], chalkMarks: [], particles: [],
    explored: new Set(), chalkSet: new Set(),
    keysHeld: 0, gemsCollected: 0, chalkDropped: 0, sentryHits: 0,
    elapsed: 0, steps: 0, distanceWalked: 0, lastTile: { ...maze.start },
    stamina: 1, pingCooldown: 0, pingReveal: 0, exitSeen: false,
    invulnerable: 0, teleportCooldown: 0, screenShake: 0, hitFlash: 0,
    message: depth.intro, messageTimer: 6, gemCombo: 0, gemComboTimer: 0,
    clickPath: null, finished: false, finishStats: null, time: 0,
    footstepTimer: 0, lockedDoorTimer: 0, dustTimer: 0, portalTimer: 0,
  };
  placeDoorsKeysAndGates(world, random);
  placeGems(world, random);
  placeRunes(world, random);
  placeSentries(world, random);
  revealAroundPlayer(world);
  snapCameraToPlayer(world);
  return world;
}

// Doors/gates sit ON the solution path; their key/plate is placed in the
// region reachable before them, so every depth is provably solvable.
function placeDoorsKeysAndGates(world, random) {
  const { maze, depth } = world;
  const blockedTiles = new Set();
  const isBlocked = (x, y) => blockedTiles.has(tileKey(x, y));
  const totalBarriers = depth.keys + depth.plates;
  for (let barrier = 0; barrier < totalBarriers; barrier++) {
    const isGate = barrier >= depth.keys;
    const path = findTilePath(maze, maze.start, maze.exit, isBlocked);
    if (!path || path.length < 14) break;
    const fraction = totalBarriers === 1 ? 0.55 : 0.38 + barrier * 0.3;
    let doorTile = null;
    for (let probe = Math.floor(path.length * fraction); probe < path.length - 3; probe++) {
      const candidate = path[probe];
      if (countFloorNeighbours(maze, candidate.x, candidate.y) === 2) { doorTile = candidate; break; }
    }
    if (!doorTile) doorTile = path[Math.floor(path.length * fraction)];
    const entry = { x: doorTile.x, y: doorTile.y, open: false, openAmount: 0 };
    if (isGate) world.gates.push(entry); else world.doors.push(entry);
    blockedTiles.add(tileKey(doorTile.x, doorTile.y));

    // Key/plate: a far dead-end reachable without crossing this barrier.
    const distances = bfsDistances(maze.tiles, maze.tileWidth, maze.tileHeight, maze.start, isBlocked);
    const candidates = [];
    for (let ty = 1; ty < maze.tileHeight - 1; ty++) {
      for (let tx = 1; tx < maze.tileWidth - 1; tx++) {
        const d = distances[ty * maze.tileWidth + tx];
        if (d < 8) continue;
        if (tx === maze.exit.x && ty === maze.exit.y) continue;
        const alreadyUsed = [...world.keysOnFloor, ...world.plates]
          .some((item) => item.x === tx && item.y === ty);
        if (alreadyUsed) continue;
        const deadEndBonus = countFloorNeighbours(maze, tx, ty) === 1 ? 26 : 0;
        candidates.push({ x: tx, y: ty, score: d + deadEndBonus + random() * 10 });
      }
    }
    candidates.sort((a, b) => b.score - a.score);
    const spot = candidates[Math.floor(random() * Math.min(6, candidates.length))] || { x: 1, y: 3 };
    if (isGate) world.plates.push({ x: spot.x, y: spot.y, pressed: false });
    else world.keysOnFloor.push({ x: spot.x, y: spot.y, taken: false });
  }
}

function occupiedTiles(world) {
  const occupied = new Set([tileKey(world.maze.start.x, world.maze.start.y),
    tileKey(world.maze.exit.x, world.maze.exit.y)]);
  for (const list of [world.doors, world.gates, world.plates, world.keysOnFloor, world.runes]) {
    for (const item of list) occupied.add(tileKey(item.x, item.y));
  }
  return occupied;
}

function placeGems(world, random) {
  const { maze, depth } = world;
  const occupied = occupiedTiles(world);
  const distances = bfsDistances(maze.tiles, maze.tileWidth, maze.tileHeight, maze.start, () => false);
  const candidates = [];
  for (let ty = 1; ty < maze.tileHeight - 1; ty++) {
    for (let tx = 1; tx < maze.tileWidth - 1; tx++) {
      if (maze.tiles[ty * maze.tileWidth + tx] === 1) continue;
      if (occupied.has(tileKey(tx, ty))) continue;
      const d = distances[ty * maze.tileWidth + tx];
      if (d < 5) continue;
      const deadEndBonus = countFloorNeighbours(maze, tx, ty) === 1 ? 30 : 0;
      candidates.push({ x: tx, y: ty, score: d + deadEndBonus + random() * 22 });
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  const colours = ["#57e6d9", "#ff8fb3", "#9be15d", "#c39bff", "#ffd166"];
  for (const candidate of candidates) {
    if (world.gems.length >= depth.gems) break;
    const tooClose = world.gems.some((gem) => Math.abs(gem.x - candidate.x) + Math.abs(gem.y - candidate.y) < 4);
    if (tooClose) continue;
    world.gems.push({
      x: candidate.x, y: candidate.y, taken: false,
      colour: colours[world.gems.length % colours.length],
      phase: random() * Math.PI * 2,
    });
  }
}

function placeRunes(world, random) {
  const { maze, depth } = world;
  if (depth.runePairs === 0) return;
  const occupied = occupiedTiles(world);
  const distances = bfsDistances(maze.tiles, maze.tileWidth, maze.tileHeight, maze.start, () => false);
  const floors = [];
  for (let ty = 1; ty < maze.tileHeight - 1; ty++) {
    for (let tx = 1; tx < maze.tileWidth - 1; tx++) {
      if (maze.tiles[ty * maze.tileWidth + tx] === 1 || occupied.has(tileKey(tx, ty))) continue;
      if (distances[ty * maze.tileWidth + tx] >= 6) floors.push({ x: tx, y: ty });
    }
  }
  for (let pair = 0; pair < depth.runePairs && floors.length > 4; pair++) {
    const first = floors[Math.floor(random() * floors.length)];
    let farthest = floors[0];
    let bestDistance = -1;
    for (const tile of floors) {
      const d = Math.abs(tile.x - first.x) + Math.abs(tile.y - first.y);
      if (d > bestDistance) { bestDistance = d; farthest = tile; }
    }
    world.runes.push({ x: first.x, y: first.y, pair, partner: world.runes.length + 1 });
    world.runes.push({ x: farthest.x, y: farthest.y, pair, partner: world.runes.length - 1 });
  }
}

function placeSentries(world, random) {
  const { maze, depth } = world;
  const distances = bfsDistances(maze.tiles, maze.tileWidth, maze.tileHeight, maze.start, () => false);
  const farFloors = [];
  for (let ty = 1; ty < maze.tileHeight - 1; ty++) {
    for (let tx = 1; tx < maze.tileWidth - 1; tx++) {
      if (maze.tiles[ty * maze.tileWidth + tx] === 1) continue;
      if (distances[ty * maze.tileWidth + tx] > 16) farFloors.push({ x: tx, y: ty });
    }
  }
  for (let i = 0; i < depth.sentries && farFloors.length > 0; i++) {
    const spawn = farFloors[Math.floor(random() * farFloors.length)];
    world.sentries.push({
      x: spawn.x + 0.5, y: spawn.y + 0.5, home: spawn,
      path: null, pathIndex: 0, waitTimer: random() * 1.5,
      phase: random() * Math.PI * 2, chasing: false, alert: 0,
    });
  }
}

export function isTileSolidForPlayer(world, tx, ty) {
  const { maze } = world;
  if (tx < 0 || ty < 0 || tx >= maze.tileWidth || ty >= maze.tileHeight) return true;
  if (maze.tiles[ty * maze.tileWidth + tx] === 1) return true;
  for (const door of world.doors) if (!door.open && door.x === tx && door.y === ty) return true;
  for (const gate of world.gates) if (!gate.open && gate.x === tx && gate.y === ty) return true;
  return false;
}

function circleHitsWall(world, x, y) {
  const minTx = Math.floor(x - PLAYER_RADIUS);
  const maxTx = Math.floor(x + PLAYER_RADIUS);
  const minTy = Math.floor(y - PLAYER_RADIUS);
  const maxTy = Math.floor(y + PLAYER_RADIUS);
  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (!isTileSolidForPlayer(world, tx, ty)) continue;
      const nearestX = Math.max(tx, Math.min(x, tx + 1));
      const nearestY = Math.max(ty, Math.min(y, ty + 1));
      const dx = x - nearestX;
      const dy = y - nearestY;
      if (dx * dx + dy * dy < PLAYER_RADIUS * PLAYER_RADIUS) return true;
    }
  }
  return false;
}

export function revealAroundPlayer(world) {
  const { player, maze } = world;
  const radius = 4.6;
  const centreX = Math.floor(player.x);
  const centreY = Math.floor(player.y);
  for (let ty = centreY - 5; ty <= centreY + 5; ty++) {
    for (let tx = centreX - 5; tx <= centreX + 5; tx++) {
      if (tx < 0 || ty < 0 || tx >= maze.tileWidth || ty >= maze.tileHeight) continue;
      const dx = tx + 0.5 - player.x;
      const dy = ty + 0.5 - player.y;
      if (dx * dx + dy * dy <= radius * radius) world.explored.add(tileKey(tx, ty));
    }
  }
  const exitDx = maze.exit.x + 0.5 - player.x;
  const exitDy = maze.exit.y + 0.5 - player.y;
  if (exitDx * exitDx + exitDy * exitDy < 30) world.exitSeen = true;
}

export function snapCameraToPlayer(world) {
  const viewTilesX = VIEW_WIDTH / TILE_SIZE;
  const viewTilesY = VIEW_HEIGHT / TILE_SIZE;
  world.camera.x = clampCamera(world.player.x - viewTilesX / 2, world.maze.tileWidth, viewTilesX);
  world.camera.y = clampCamera(world.player.y - viewTilesY / 2, world.maze.tileHeight, viewTilesY);
}

function clampCamera(value, worldTiles, viewTiles) {
  if (worldTiles <= viewTiles) return (worldTiles - viewTiles) / 2;
  return Math.max(0, Math.min(value, worldTiles - viewTiles));
}

function showMessage(world, text, seconds = 3.2) {
  world.message = text;
  world.messageTimer = seconds;
}

export function dropChalkMark(world) {
  const tx = Math.floor(world.player.x);
  const ty = Math.floor(world.player.y);
  if (world.chalkSet.has(tileKey(tx, ty))) { showMessage(world, "Chalk already marks this stone."); return; }
  world.chalkSet.add(tileKey(tx, ty));
  world.chalkMarks.push({ x: tx, y: ty });
  world.chalkDropped++;
  burstSparkles(world.particles, world.player.x, world.player.y - 0.1, "#f4ead2", 8, 0.8);
  sound.playChalkDrop();
  showMessage(world, `Chalk mark #${world.chalkDropped} — your trail is charted.`, 1.8);
}

export function fireCompassPing(world) {
  if (world.pingCooldown > 0) {
    showMessage(world, `Compass recharging… ${Math.ceil(world.pingCooldown)}s`, 1.4);
    return;
  }
  world.pingCooldown = 8;
  world.pingReveal = 3.2;
  world.exitSeen = true;
  burstSparkles(world.particles, world.player.x, world.player.y - 0.35, "#ffd166", 16, 1.3);
  sound.playCompassPing();
  showMessage(world, "The compass needle swings toward the golden portal!", 2.4);
}

export function setClickDestination(world, tileX, tileY) {
  const from = { x: Math.floor(world.player.x), y: Math.floor(world.player.y) };
  const blocked = (x, y) => {
    for (const door of world.doors) {
      if (!door.open && door.x === x && door.y === y) return world.keysHeld === 0;
    }
    for (const gate of world.gates) if (!gate.open && gate.x === x && gate.y === y) return true;
    return false;
  };
  const path = findTilePath(world.maze, from, { x: tileX, y: tileY }, blocked);
  if (path && path.length > 1) {
    world.clickPath = path.slice(1);
    burstSparkles(world.particles, tileX + 0.5, tileY + 0.5, "#ffe9b0", 6, 0.7);
  } else {
    showMessage(world, "No charted route there — yet.", 1.6);
  }
}

function tryOpenAdjacentDoor(world) {
  const playerTileX = Math.floor(world.player.x);
  const playerTileY = Math.floor(world.player.y);
  for (const door of world.doors) {
    if (door.open) continue;
    const near = Math.abs(door.x - playerTileX) + Math.abs(door.y - playerTileY) <= 1;
    if (!near) continue;
    if (world.keysHeld > 0) {
      world.keysHeld--;
      door.open = true;
      burstSparkles(world.particles, door.x + 0.5, door.y + 0.5, "#ffd166", 22, 1.8);
      sound.playDoorUnlock();
      showMessage(world, "Brass key turns… the locked door swings open!");
    } else if (world.lockedDoorTimer <= 0) {
      world.lockedDoorTimer = 2.5;
      sound.playDoorLocked();
      showMessage(world, "Locked. A brass key hides somewhere in this depth.");
    }
  }
}

function updateSentries(world, dt) {
  const { player, maze } = world;
  const blocked = (x, y) => isTileSolidForPlayer(world, x, y);
  for (const sentry of world.sentries) {
    sentry.phase += dt * 3;
    const dx = player.x - sentry.x;
    const dy = player.y - sentry.y;
    const distance = Math.hypot(dx, dy);
    const canSee = distance < 4.2 && world.invulnerable <= 0;
    sentry.chasing = canSee;
    sentry.alert = Math.max(0, Math.min(1, sentry.alert + (canSee ? dt * 3 : -dt * 1.5)));

    if (canSee) {
      // Chase along a fresh path a few times a second.
      sentry.repathTimer = (sentry.repathTimer || 0) - dt;
      if (sentry.repathTimer <= 0) {
        sentry.repathTimer = 0.45;
        const path = findTilePath(maze,
          { x: Math.floor(sentry.x), y: Math.floor(sentry.y) },
          { x: Math.floor(player.x), y: Math.floor(player.y) }, blocked);
        if (path) { sentry.path = path.slice(1); sentry.pathIndex = 0; }
      }
    } else if (!sentry.path || sentry.pathIndex >= sentry.path.length) {
      sentry.waitTimer -= dt;
      if (sentry.waitTimer <= 0) {
        sentry.waitTimer = 0.6 + Math.random() * 1.4;
        const wander = randomFloorNear(world, sentry, 9);
        if (wander) {
          const path = findTilePath(maze,
            { x: Math.floor(sentry.x), y: Math.floor(sentry.y) }, wander, blocked);
          if (path) { sentry.path = path.slice(1); sentry.pathIndex = 0; }
        }
      }
    }

    if (sentry.path && sentry.pathIndex < sentry.path.length) {
      const waypoint = sentry.path[sentry.pathIndex];
      const wx = waypoint.x + 0.5 - sentry.x;
      const wy = waypoint.y + 0.5 - sentry.y;
      const waypointDistance = Math.hypot(wx, wy);
      const speed = sentry.chasing ? SENTRY_CHASE_SPEED : SENTRY_SPEED;
      if (waypointDistance < 0.09) sentry.pathIndex++;
      else {
        sentry.x += (wx / waypointDistance) * speed * dt;
        sentry.y += (wy / waypointDistance) * speed * dt;
      }
    }
    if (Math.random() < dt * 6) {
      burstSparkles(world.particles, sentry.x, sentry.y + 0.15, "#ff8a70", 1, 0.35);
    }

    if (distance < 0.52 && world.invulnerable <= 0 && !world.finished) {
      world.sentryHits++;
      world.elapsed += 10;
      world.hitFlash = 1;
      world.screenShake = 0.55;
      world.invulnerable = 2.4;
      burstSparkles(world.particles, player.x, player.y, "#ff7a5c", 30, 2.4);
      sound.playSentryAlarm();
      player.x = maze.start.x + 0.5;
      player.y = maze.start.y + 0.5;
      player.vx = 0; player.vy = 0;
      world.clickPath = null;
      showMessage(world, "A sentry banishes you to the entrance! +10 seconds.", 3.6);
      snapCameraToPlayer(world);
    }
  }
}

function randomFloorNear(world, sentry, radius) {
  const { maze } = world;
  for (let attempt = 0; attempt < 24; attempt++) {
    const tx = Math.floor(sentry.x) + Math.floor((Math.random() - 0.5) * radius * 2);
    const ty = Math.floor(sentry.y) + Math.floor((Math.random() - 0.5) * radius * 2);
    if (tx < 1 || ty < 1 || tx >= maze.tileWidth - 1 || ty >= maze.tileHeight - 1) continue;
    if (maze.tiles[ty * maze.tileWidth + tx] === 0 && !isTileSolidForPlayer(world, tx, ty)) {
      return { x: tx, y: ty };
    }
  }
  return null;
}

function checkPickupsAndTriggers(world) {
  const { player, maze } = world;
  for (const gem of world.gems) {
    if (gem.taken) continue;
    if (Math.hypot(gem.x + 0.5 - player.x, gem.y + 0.5 - player.y) < 0.48) {
      gem.taken = true;
      world.gemsCollected++;
      world.gemCombo = world.gemComboTimer > 0 ? world.gemCombo + 1 : 0;
      world.gemComboTimer = 4;
      burstSparkles(world.particles, gem.x + 0.5, gem.y + 0.5, gem.colour, 18, 1.7);
      sound.playGemChime(world.gemCombo);
      showMessage(world, `Gem charted! ${world.gemsCollected}/${world.gems.length} in this depth.`, 1.8);
    }
  }
  for (const key of world.keysOnFloor) {
    if (key.taken) continue;
    if (Math.hypot(key.x + 0.5 - player.x, key.y + 0.5 - player.y) < 0.52) {
      key.taken = true;
      world.keysHeld++;
      burstSparkles(world.particles, key.x + 0.5, key.y + 0.5, "#ffd166", 20, 1.7);
      sound.playKeyPickup();
      showMessage(world, "Brass key claimed! Find the locked door.");
    }
  }
  for (const plate of world.plates) {
    if (plate.pressed) continue;
    if (Math.floor(player.x) === plate.x && Math.floor(player.y) === plate.y) {
      plate.pressed = true;
      for (const gate of world.gates) gate.open = true;
      burstSparkles(world.particles, plate.x + 0.5, plate.y + 0.5, "#9be15d", 24, 1.9);
      sound.playPlatePress();
      showMessage(world, "The pressure plate sinks — an iron gate grinds open!");
    }
  }
  if (world.teleportCooldown <= 0) {
    for (const rune of world.runes) {
      if (Math.hypot(rune.x + 0.5 - player.x, rune.y + 0.5 - player.y) < 0.36) {
        const partner = world.runes[rune.partner];
        burstSparkles(world.particles, player.x, player.y, "#c39bff", 26, 2);
        player.x = partner.x + 0.5;
        player.y = partner.y + 0.5;
        world.teleportCooldown = 1.6;
        world.clickPath = null;
        burstSparkles(world.particles, player.x, player.y, "#c39bff", 26, 2);
        sound.playTeleport();
        showMessage(world, "The rune folds the ruins — you emerge elsewhere!");
        revealAroundPlayer(world);
        snapCameraToPlayer(world);
        break;
      }
    }
  }
  const exitDistance = Math.hypot(maze.exit.x + 0.5 - player.x, maze.exit.y + 0.5 - player.y);
  if (exitDistance < 0.46 && !world.finished) finishDepth(world);
}

export function computeStars(world) {
  const { depth } = world;
  let stars = 1;
  if (world.elapsed <= depth.parSeconds * 1.35) stars++;
  if (world.elapsed <= depth.parSeconds && world.steps <= depth.parSteps) stars++;
  if (world.gemsCollected === world.gems.length && world.sentryHits === 0 && stars < 3) stars = 3;
  return Math.min(3, stars);
}

function finishDepth(world) {
  world.finished = true;
  world.finishStats = {
    depthIndex: world.depthIndex,
    time: world.elapsed,
    steps: world.steps,
    gems: world.gemsCollected,
    gemsTotal: world.gems.length,
    chalk: world.chalkDropped,
    sentryHits: world.sentryHits,
    stars: computeStars(world),
  };
  burstSparkles(world.particles, world.maze.exit.x + 0.5, world.maze.exit.y + 0.5, "#ffd166", 60, 3);
  sound.playPortalWin();
}

// input: { moveX, moveY, dash } in -1..1. Returns nothing; mutates world.
export function updateWorld(world, input, dt) {
  world.time += dt;
  if (world.finished) { updateParticles(world.particles, dt); return; }
  world.elapsed += dt;
  world.messageTimer = Math.max(0, world.messageTimer - dt);
  world.pingCooldown = Math.max(0, world.pingCooldown - dt);
  world.pingReveal = Math.max(0, world.pingReveal - dt);
  world.invulnerable = Math.max(0, world.invulnerable - dt);
  world.teleportCooldown = Math.max(0, world.teleportCooldown - dt);
  world.lockedDoorTimer = Math.max(0, world.lockedDoorTimer - dt);
  world.gemComboTimer = Math.max(0, world.gemComboTimer - dt);
  world.hitFlash = Math.max(0, world.hitFlash - dt * 2.2);
  world.screenShake = Math.max(0, world.screenShake - dt * 1.6);
  for (const door of world.doors) door.openAmount = Math.min(1, door.openAmount + (door.open ? dt * 2.4 : 0));
  for (const gate of world.gates) gate.openAmount = Math.min(1, gate.openAmount + (gate.open ? dt * 1.8 : 0));

  const player = world.player;
  let moveX = input.moveX;
  let moveY = input.moveY;
  if (moveX !== 0 || moveY !== 0) world.clickPath = null;
  else if (world.clickPath && world.clickPath.length > 0) {
    const waypoint = world.clickPath[0];
    const dx = waypoint.x + 0.5 - player.x;
    const dy = waypoint.y + 0.5 - player.y;
    if (Math.hypot(dx, dy) < 0.1) world.clickPath.shift();
    else { moveX = dx; moveY = dy; }
  }
  const moveLength = Math.hypot(moveX, moveY);
  const dashing = input.dash && moveLength > 0 && world.stamina > 0.02;
  if (dashing) world.stamina = Math.max(0, world.stamina - dt * 0.42);
  else world.stamina = Math.min(1, world.stamina + dt * 0.24);

  const targetSpeed = dashing ? DASH_SPEED : WALK_SPEED;
  const desiredVx = moveLength > 0 ? (moveX / moveLength) * targetSpeed : 0;
  const desiredVy = moveLength > 0 ? (moveY / moveLength) * targetSpeed : 0;
  const responsiveness = 1 - Math.exp(-dt * 14);
  player.vx += (desiredVx - player.vx) * responsiveness;
  player.vy += (desiredVy - player.vy) * responsiveness;
  if (Math.abs(player.vx) > 0.25) player.facing = player.vx > 0 ? 1 : -1;
  player.moving = Math.hypot(player.vx, player.vy) > 0.4;
  if (player.moving) player.walkPhase += dt * Math.hypot(player.vx, player.vy) * 2.1;

  // Axis-separated movement gives clean wall sliding.
  const nextX = player.x + player.vx * dt;
  if (!circleHitsWall(world, nextX, player.y)) player.x = nextX;
  else player.vx = 0;
  const nextY = player.y + player.vy * dt;
  if (!circleHitsWall(world, player.x, nextY)) player.y = nextY;
  else player.vy = 0;

  const tileNow = { x: Math.floor(player.x), y: Math.floor(player.y) };
  if (tileNow.x !== world.lastTile.x || tileNow.y !== world.lastTile.y) {
    world.steps++;
    world.lastTile = tileNow;
  }
  world.distanceWalked += Math.hypot(player.vx, player.vy) * dt;
  if (player.moving) {
    world.footstepTimer -= dt * Math.hypot(player.vx, player.vy);
    if (world.footstepTimer <= 0) { world.footstepTimer = 1.7; sound.playFootstep(); }
    if (dashing && Math.random() < dt * 22) {
      burstSparkles(world.particles, player.x, player.y + 0.2, "#ffe2a8", 1, 0.5);
    }
  }

  tryOpenAdjacentDoor(world);
  checkPickupsAndTriggers(world);
  updateSentries(world, dt);
  revealAroundPlayer(world);

  world.dustTimer -= dt;
  if (world.dustTimer <= 0) { world.dustTimer = 0.12; spawnLanternDust(world.particles, player.x, player.y); }
  world.portalTimer -= dt;
  if (world.portalTimer <= 0) {
    world.portalTimer = 0.05;
    spawnPortalSwirl(world.particles, world.maze.exit.x + 0.5, world.maze.exit.y + 0.5);
  }
  updateParticles(world.particles, dt);

  // Smooth camera with a slight look-ahead toward movement.
  const viewTilesX = VIEW_WIDTH / TILE_SIZE;
  const viewTilesY = VIEW_HEIGHT / TILE_SIZE;
  const targetCameraX = clampCamera(player.x + player.vx * 0.22 - viewTilesX / 2, world.maze.tileWidth, viewTilesX);
  const targetCameraY = clampCamera(player.y + player.vy * 0.22 - viewTilesY / 2, world.maze.tileHeight, viewTilesY);
  const cameraEase = 1 - Math.exp(-dt * 6);
  world.camera.x += (targetCameraX - world.camera.x) * cameraEase;
  world.camera.y += (targetCameraY - world.camera.y) * cameraEase;
}
