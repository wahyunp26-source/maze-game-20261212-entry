// Lantern Depths — main loop and screen state machine.
// Title → six depths (timed, step-counted, fog-of-war parchment map) →
// depth-complete stars → campaign victory. ?shot=cover|title|action|finish
// stages deterministic scenes for screenshots.
import { createInput } from "./input.js";
import {
  createWorld, updateWorld, dropChalkMark, fireCompassPing,
  setClickDestination, revealAroundPlayer, snapCameraToPlayer,
  TILE_SIZE, VIEW_WIDTH,
} from "./world.js";
import { drawMazeWorld } from "./render-maze.js";
import { drawSidePanel, drawMessageBanner } from "./render-hud.js";
import {
  drawTitleScreen, drawDepthCompleteScreen, drawVictoryScreen, drawPauseScreen,
} from "./screens.js";
import { DEPTHS } from "./levels.js";
import { findTilePath } from "./pathfinding.js";
import * as sound from "./audio.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const input = createInput(canvas);

const game = {
  screen: "title",           // title | playing | paused | complete | victory
  world: null,
  campaign: freshCampaign(),
  buttons: [],
  time: 0,
  completeDelay: 0,
  frozenShot: false,
};

function freshCampaign() {
  return {
    completedDepths: new Set(), totalStars: 0, totalTime: 0,
    totalSteps: 0, totalGems: 0, bestTime: null, nextDepth: 0,
  };
}

function startDepth(depthIndex) {
  game.world = createWorld(depthIndex);
  game.screen = "playing";
  game.completeDelay = 0;
}

function recordDepthCompletion(stats) {
  const campaign = game.campaign;
  if (!campaign.completedDepths.has(stats.depthIndex)) {
    campaign.completedDepths.add(stats.depthIndex);
    campaign.totalStars += stats.stars;
    campaign.totalTime += stats.time;
    campaign.totalSteps += stats.steps;
    campaign.totalGems += stats.gems;
  }
  if (campaign.bestTime === null || stats.time < campaign.bestTime) {
    campaign.bestTime = stats.time;
  }
  campaign.nextDepth = Math.min(DEPTHS.length - 1, stats.depthIndex + 1);
}

function handleButton(buttonId) {
  sound.ensureAudio();
  sound.playButtonClick();
  if (buttonId === "start") startDepth(game.campaign.nextDepth);
  else if (buttonId === "next") {
    if (game.world.depthIndex >= DEPTHS.length - 1) game.screen = "victory";
    else startDepth(game.world.depthIndex + 1);
  } else if (buttonId === "again") {
    game.campaign = freshCampaign();
    startDepth(0);
  } else if (buttonId === "resume") game.screen = "playing";
  else if (buttonId === "restart") startDepth(game.world ? game.world.depthIndex : 0);
  else if (buttonId === "title") game.screen = "title";
}

function handlePressedActions() {
  for (const action of input.drainPressed()) {
    if (action === "mute") {
      sound.ensureAudio();
      const nowMuted = sound.toggleMute();
      if (game.world) {
        game.world.message = nowMuted ? "Sound muted. (M to restore)" : "Sound on.";
        game.world.messageTimer = 1.8;
      }
      continue;
    }
    if (game.screen === "title" && action === "confirm") { handleButton("start"); continue; }
    if (game.screen === "complete" && action === "confirm") { handleButton("next"); continue; }
    if (game.screen === "victory" && action === "confirm") { handleButton("again"); continue; }
    if (action === "pause") {
      if (game.screen === "playing") game.screen = "paused";
      else if (game.screen === "paused") game.screen = "playing";
      continue;
    }
    if (game.screen !== "playing" || !game.world) continue;
    sound.ensureAudio();
    if (action === "chalk") dropChalkMark(game.world);
    else if (action === "ping") fireCompassPing(game.world);
    else if (action === "restart") startDepth(game.world.depthIndex);
  }
}

function handleMouseClick() {
  if (!input.mouse.clicked) return;
  input.mouse.clicked = false;
  sound.ensureAudio();
  const { clickX, clickY } = input.mouse;
  for (const button of game.buttons) {
    if (clickX >= button.x && clickX <= button.x + button.w &&
        clickY >= button.y && clickY <= button.y + button.h) {
      handleButton(button.id);
      return;
    }
  }
  if (game.screen === "playing" && game.world && clickX < VIEW_WIDTH) {
    const tileX = Math.floor(clickX / TILE_SIZE + game.world.camera.x);
    const tileY = Math.floor(clickY / TILE_SIZE + game.world.camera.y);
    setClickDestination(game.world, tileX, tileY);
  }
}

function update(dt) {
  game.time += dt;
  if (game.frozenShot) {
    if (game.world) game.world.time += dt;
    return;
  }
  handlePressedActions();
  handleMouseClick();
  if (game.screen === "playing" && game.world) {
    updateWorld(game.world, input.movementVector(), dt);
    if (game.world.finished) {
      game.completeDelay += dt;
      if (game.completeDelay > 1.15) {
        recordDepthCompletion(game.world.finishStats);
        game.screen = "complete";
      }
    }
  } else if (game.world && game.screen === "complete") {
    game.world.time += dt; // keep portal/particles shimmering behind the panel
  }
}

function render() {
  game.buttons = [];
  if (game.screen === "title") {
    game.buttons = drawTitleScreen(ctx, input.mouse, game.time, game.campaign);
    return;
  }
  if (game.screen === "victory") {
    game.buttons = drawVictoryScreen(ctx, input.mouse, game.time, game.campaign);
    return;
  }
  if (!game.world) {
    game.buttons = drawTitleScreen(ctx, input.mouse, game.time, game.campaign);
    return;
  }
  drawMazeWorld(ctx, game.world);
  drawSidePanel(ctx, game.world, game.campaign);
  drawMessageBanner(ctx, game.world);
  if (game.screen === "paused") {
    game.buttons = drawPauseScreen(ctx, input.mouse, game.time);
  } else if (game.screen === "complete") {
    game.buttons = drawDepthCompleteScreen(
      ctx, input.mouse, game.time, game.world.finishStats,
      game.world.depthIndex >= DEPTHS.length - 1,
    );
  }
}

let lastTimestamp = performance.now();
function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

// --- Deterministic screenshot staging (?shot=...) -------------------------
// Scenes are real renders of the real game, posed mid-run: explored map,
// collected gems, a sentry nearby, the compass arrow up.
function stageShotScene(shotName) {
  if (shotName === "title") {
    game.campaign.completedDepths = new Set([0, 1]);
    game.campaign.totalStars = 5;
    game.screen = "title";
    game.time = 4.2;
    return;
  }
  if (shotName === "finish") {
    startDepth(5);
    const world = game.world;
    world.elapsed = 154;
    world.steps = 438;
    world.gemsCollected = 13;
    world.gems.forEach((gem, index) => { gem.taken = index < 13; });
    world.chalkDropped = 9;
    world.sentryHits = 1;
    const solution = findTilePath(world.maze, world.maze.start, world.maze.exit, () => false);
    for (let i = 0; i < solution.length; i += 2) {
      world.player.x = solution[i].x + 0.5;
      world.player.y = solution[i].y + 0.5;
      revealAroundPlayer(world);
      if (i % 16 === 0 && i > 0) {
        world.chalkMarks.push({ x: solution[i].x, y: solution[i].y });
        world.chalkSet.add(solution[i].y * 4096 + solution[i].x);
      }
    }
    world.exitSeen = true;
    world.messageTimer = 0;
    world.player.x = world.maze.exit.x + 0.5;
    world.player.y = world.maze.exit.y + 0.5;
    revealAroundPlayer(world);
    snapCameraToPlayer(world);
    world.finished = true;
    world.finishStats = {
      depthIndex: 5, time: 154, steps: 438, gems: 13,
      gemsTotal: world.gems.length, chalk: 9, sentryHits: 1, stars: 3,
    };
    game.campaign.totalStars = 16;
    game.campaign.bestTime = 154;
    game.screen = "complete";
    return;
  }
  const depthIndex = shotName === "action" ? 4 : 3;
  startDepth(depthIndex);
  const world = game.world;
  const solution = findTilePath(world.maze, world.maze.start, world.maze.exit, () => false);
  // Walk the solution in the data: explored map + chalk trail fill in.
  const walkFraction = shotName === "action" ? 0.78 : 0.94;
  const walkUntil = Math.floor(solution.length * walkFraction);
  for (let i = 0; i < walkUntil; i += 2) {
    world.player.x = solution[i].x + 0.5;
    world.player.y = solution[i].y + 0.5;
    revealAroundPlayer(world);
    if (i % 14 === 0 && i > 0) {
      world.chalkMarks.push({ x: solution[i].x, y: solution[i].y });
      world.chalkSet.add(solution[i].y * 4096 + solution[i].x);
    }
  }
  const poseTile = solution[walkUntil];
  world.player.x = poseTile.x + 0.5;
  world.player.y = poseTile.y + 0.5;
  world.player.facing = 1;
  revealAroundPlayer(world);
  // Pose a sentry a few tiles away so the threat reads in frame.
  if (world.sentries.length > 0) {
    const sentryTile = solution[Math.max(0, walkUntil - 5)];
    world.sentries[0].x = sentryTile.x + 0.5;
    world.sentries[0].y = sentryTile.y + 0.5;
    world.sentries[0].alert = 1;
    world.sentries[0].chasing = true;
  }
  world.gemsCollected = shotName === "action" ? 8 : 7;
  world.gems.forEach((gem, index) => { gem.taken = index < world.gemsCollected; });
  world.keysHeld = 1;
  world.elapsed = shotName === "action" ? 97 : 83;
  world.steps = shotName === "action" ? 286 : 214;
  world.chalkDropped = world.chalkMarks.length;
  world.stamina = 0.72;
  world.pingReveal = 3;
  world.pingCooldown = 5;
  world.exitSeen = true;
  world.message = shotName === "action"
    ? "The compass needle swings toward the golden portal!"
    : "A sentry hunts — dash, cartographer!";
  world.messageTimer = 9;
  game.campaign.totalStars = shotName === "action" ? 11 : 5;
  game.campaign.bestTime = 71;
  // Pose one untaken gem (and, on the action depth, a rune) in frame.
  const nearFloor = solution[Math.max(0, walkUntil - 3)];
  const spareGem = world.gems.find((gem) => !gem.taken);
  if (spareGem && nearFloor) { spareGem.x = nearFloor.x; spareGem.y = nearFloor.y; }
  if (shotName === "action" && world.runes.length > 0) {
    const runeTile = solution[Math.min(solution.length - 2, walkUntil + 3)];
    world.runes[0].x = runeTile.x; world.runes[0].y = runeTile.y;
  }
  snapCameraToPlayer(world);
  game.screen = "playing";
}

const shotName = new URLSearchParams(window.location.search).get("shot");
if (shotName) { stageShotScene(shotName); game.frozenShot = true; }

// Headless test hook: lets scripted checks drive the real game logic.
window.__lanternDepths = {
  game, startDepth, createWorld, updateWorld, DEPTHS,
  dropChalkMark, fireCompassPing, setClickDestination,
};

requestAnimationFrame(frame);
