// Top-down rendering of the drowned ruins: beveled stone walls, cracked
// mossy floors, puddles, torches, the golden exit portal, every entity,
// lantern darkness and the compass arrow. Pure canvas, no image assets.
import { hashTile } from "./maze-generator.js";
import { TILE_SIZE, VIEW_WIDTH, VIEW_HEIGHT } from "./world.js";
import { drawParticles } from "./particles.js";

const PALETTE = {
  floorA: "#1d4a4a", floorB: "#1a4245", floorEdge: "#123336",
  wallTop: "#3d6b6e", wallTopLight: "#4d8282", wallFace: "#26494e",
  wallShadow: "#0c262b", mortar: "rgba(8,30,34,0.55)",
  moss: "rgba(104,176,96,0.5)", gold: "#ffd166", goldBright: "#fff3c4",
};

export function drawMazeWorld(ctx, world) {
  const { maze, camera } = world;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.clip();
  if (world.screenShake > 0) {
    const shake = world.screenShake * 9;
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }
  drawWaterBackdrop(ctx, world);
  const firstTileX = Math.max(0, Math.floor(camera.x) - 1);
  const lastTileX = Math.min(maze.tileWidth - 1, Math.ceil(camera.x + VIEW_WIDTH / TILE_SIZE) + 1);
  const firstTileY = Math.max(0, Math.floor(camera.y) - 1);
  const lastTileY = Math.min(maze.tileHeight - 1, Math.ceil(camera.y + VIEW_HEIGHT / TILE_SIZE) + 1);
  for (let ty = firstTileY; ty <= lastTileY; ty++) {
    for (let tx = firstTileX; tx <= lastTileX; tx++) {
      if (maze.tiles[ty * maze.tileWidth + tx] === 0) drawFloorTile(ctx, world, tx, ty);
    }
  }
  drawChalkMarks(ctx, world);
  drawRunesAndPlates(ctx, world);
  drawExitPortal(ctx, world);
  drawGemsAndKeys(ctx, world);
  for (let ty = firstTileY; ty <= lastTileY; ty++) {
    for (let tx = firstTileX; tx <= lastTileX; tx++) {
      if (maze.tiles[ty * maze.tileWidth + tx] === 1) drawWallTile(ctx, world, tx, ty);
    }
  }
  drawDoorsAndGates(ctx, world);
  drawSentries(ctx, world);
  drawCartographer(ctx, world);
  drawParticles(ctx, world.particles, camera, TILE_SIZE);
  drawLanternDarkness(ctx, world);
  drawTorchGlows(ctx, world, firstTileX, lastTileX, firstTileY, lastTileY);
  if (world.pingReveal > 0) drawCompassArrow(ctx, world);
  if (world.hitFlash > 0) {
    ctx.fillStyle = `rgba(255,90,60,${world.hitFlash * 0.34})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }
  drawVignette(ctx);
  ctx.restore();
}

function screenX(world, tileX) { return (tileX - world.camera.x) * TILE_SIZE; }
function screenY(world, tileY) { return (tileY - world.camera.y) * TILE_SIZE; }

function drawWaterBackdrop(ctx, world) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  gradient.addColorStop(0, "#0a2e35");
  gradient.addColorStop(1, "#061e26");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.strokeStyle = "rgba(120,210,200,0.07)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const y = ((i * 113 + world.time * 14) % (VIEW_HEIGHT + 60)) - 30;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_WIDTH; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.02 + world.time + i) * 5);
    }
    ctx.stroke();
  }
}

function drawFloorTile(ctx, world, tx, ty) {
  const x = screenX(world, tx);
  const y = screenY(world, ty);
  const size = TILE_SIZE;
  ctx.fillStyle = (tx + ty) % 2 === 0 ? PALETTE.floorA : PALETTE.floorB;
  ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = PALETTE.floorEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, size - 2, size - 2);
  const detail = hashTile(tx, ty, world.depthIndex + 3);
  if (detail < 0.30) { // crack
    ctx.strokeStyle = "rgba(6,24,27,0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    let px = x + size * (0.2 + detail);
    let py = y + size * 0.15;
    ctx.moveTo(px, py);
    for (let step = 0; step < 3; step++) {
      px += (hashTile(tx, ty, step + 20) - 0.5) * size * 0.5;
      py += size * 0.26;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else if (detail < 0.52) { // moss tufts
    ctx.fillStyle = PALETTE.moss;
    for (let i = 0; i < 5; i++) {
      const mx = x + size * (0.15 + hashTile(tx, ty, i + 40) * 0.7);
      const my = y + size * (0.15 + hashTile(tx, ty, i + 60) * 0.7);
      ctx.beginPath();
      ctx.arc(mx, my, 3 + hashTile(tx, ty, i + 80) * 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (detail < 0.68) { // puddle catching the lantern
    const px = x + size * 0.5;
    const py = y + size * 0.55;
    const shimmer = 0.10 + 0.05 * Math.sin(world.time * 2.4 + tx * 1.7 + ty);
    const puddle = ctx.createRadialGradient(px, py, 2, px, py, size * 0.4);
    puddle.addColorStop(0, `rgba(190,235,225,${shimmer + 0.14})`);
    puddle.addColorStop(0.7, `rgba(90,170,175,${shimmer})`);
    puddle.addColorStop(1, "rgba(90,170,175,0)");
    ctx.fillStyle = puddle;
    ctx.beginPath();
    ctx.ellipse(px, py, size * 0.4, size * 0.27, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (tx === world.maze.start.x && ty === world.maze.start.y) {
    ctx.strokeStyle = "rgba(232,220,192,0.75)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size * 0.32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(232,220,192,0.9)";
    ctx.font = `bold ${Math.round(size * 0.3)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("S", x + size / 2, y + size / 2 + 1);
  }
}

function isFloor(world, tx, ty) {
  const { maze } = world;
  if (tx < 0 || ty < 0 || tx >= maze.tileWidth || ty >= maze.tileHeight) return false;
  return maze.tiles[ty * maze.tileWidth + tx] === 0;
}

function drawWallTile(ctx, world, tx, ty) {
  const x = screenX(world, tx);
  const y = screenY(world, ty);
  const size = TILE_SIZE;
  const floorBelow = isFloor(world, tx, ty + 1);
  const lift = floorBelow ? 9 : 3;
  // Drop shadow + front face, then the beveled top slab.
  ctx.fillStyle = PALETTE.wallShadow;
  ctx.fillRect(x, y + size - lift, size, lift);
  ctx.fillStyle = PALETTE.wallFace;
  ctx.fillRect(x, y + size - lift - 4, size, lift + 4);
  const topGradient = ctx.createLinearGradient(x, y - lift, x, y + size - lift);
  topGradient.addColorStop(0, PALETTE.wallTopLight);
  topGradient.addColorStop(1, PALETTE.wallTop);
  ctx.fillStyle = topGradient;
  ctx.fillRect(x, y - lift, size, size);
  ctx.fillStyle = "rgba(255,255,240,0.16)";
  ctx.fillRect(x, y - lift, size, 4);
  ctx.fillStyle = "rgba(4,20,24,0.35)";
  ctx.fillRect(x, y + size - lift - 4, size, 4);
  // Brick courses, offset per row, deterministic per tile.
  ctx.strokeStyle = PALETTE.mortar;
  ctx.lineWidth = 2;
  const rowHeight = size / 3;
  for (let row = 1; row < 3; row++) {
    ctx.beginPath();
    ctx.moveTo(x, y - lift + row * rowHeight);
    ctx.lineTo(x + size, y - lift + row * rowHeight);
    ctx.stroke();
  }
  const jointOffset = (ty % 2 === 0 ? 0.5 : 0.22) * size;
  ctx.beginPath();
  ctx.moveTo(x + jointOffset, y - lift);
  ctx.lineTo(x + jointOffset, y - lift + rowHeight);
  ctx.moveTo(x + size - jointOffset, y - lift + rowHeight);
  ctx.lineTo(x + size - jointOffset, y - lift + rowHeight * 2);
  ctx.moveTo(x + jointOffset, y - lift + rowHeight * 2);
  ctx.lineTo(x + jointOffset, y - lift + size);
  ctx.stroke();
  const detail = hashTile(tx, ty, 99);
  if (detail < 0.16 && floorBelow) { // hanging vines
    ctx.strokeStyle = "rgba(92,168,92,0.85)";
    ctx.lineWidth = 3;
    for (let vine = 0; vine < 3; vine++) {
      const vx = x + size * (0.2 + vine * 0.3 + hashTile(tx, ty, vine) * 0.12);
      const length = size * (0.35 + hashTile(tx, ty, vine + 7) * 0.45);
      ctx.beginPath();
      ctx.moveTo(vx, y + size - lift);
      ctx.quadraticCurveTo(vx + 5, y + size - lift + length * 0.6, vx - 3, y + size - lift + length);
      ctx.stroke();
      ctx.fillStyle = "rgba(120,200,110,0.9)";
      ctx.beginPath();
      ctx.arc(vx - 3, y + size - lift + length, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (hasTorch(world, tx, ty)) drawTorch(ctx, world, tx, ty);
}

function hasTorch(world, tx, ty) {
  return isFloor(world, tx, ty + 1) && hashTile(tx, ty, 1234) < 0.055;
}

function drawTorch(ctx, world, tx, ty) {
  const x = screenX(world, tx) + TILE_SIZE / 2;
  const y = screenY(world, ty) + TILE_SIZE - 6;
  const flicker = Math.sin(world.time * 11 + tx * 3.1 + ty * 1.7) * 2.2;
  ctx.strokeStyle = "#5a3d22";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, y + 12);
  ctx.lineTo(x, y - 8);
  ctx.stroke();
  const flame = ctx.createRadialGradient(x, y - 16 + flicker * 0.3, 1, x, y - 16, 15 + flicker);
  flame.addColorStop(0, "#fff3c4");
  flame.addColorStop(0.45, "#ffb84d");
  flame.addColorStop(1, "rgba(255,110,40,0)");
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.ellipse(x, y - 16 + flicker * 0.3, 8 + flicker * 0.4, 14 + flicker, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawTorchGlows(ctx, world, firstX, lastX, firstY, lastY) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let ty = firstY; ty <= lastY; ty++) {
    for (let tx = firstX; tx <= lastX; tx++) {
      if (world.maze.tiles[ty * world.maze.tileWidth + tx] !== 1) continue;
      if (!hasTorch(world, tx, ty)) continue;
      const x = screenX(world, tx) + TILE_SIZE / 2;
      const y = screenY(world, ty) + TILE_SIZE - 18;
      const radius = TILE_SIZE * (1.7 + 0.14 * Math.sin(world.time * 9 + tx));
      const glow = ctx.createRadialGradient(x, y, 4, x, y, radius);
      glow.addColorStop(0, "rgba(255,180,80,0.34)");
      glow.addColorStop(1, "rgba(255,150,60,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawChalkMarks(ctx, world) {
  ctx.strokeStyle = "rgba(244,234,210,0.92)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  for (const mark of world.chalkMarks) {
    const x = screenX(world, mark.x) + TILE_SIZE / 2;
    const y = screenY(world, mark.y) + TILE_SIZE / 2;
    const arm = TILE_SIZE * 0.2;
    ctx.beginPath();
    ctx.moveTo(x - arm, y - arm); ctx.lineTo(x + arm, y + arm);
    ctx.moveTo(x + arm, y - arm); ctx.lineTo(x - arm, y + arm);
    ctx.stroke();
  }
}

function drawRunesAndPlates(ctx, world) {
  for (const rune of world.runes) {
    const x = screenX(world, rune.x) + TILE_SIZE / 2;
    const y = screenY(world, rune.y) + TILE_SIZE / 2;
    const pulse = 0.75 + 0.25 * Math.sin(world.time * 3.4 + rune.pair * 2);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(world.time * 0.7 + rune.pair);
    ctx.strokeStyle = `rgba(195,155,255,${0.95 * pulse})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, TILE_SIZE * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(230,210,255,${0.8 * pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let point = 0; point < 5; point++) {
      const angle = (point / 5) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(angle) * TILE_SIZE * 0.26;
      const py = Math.sin(angle) * TILE_SIZE * 0.26;
      if (point === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "#e6d2ff";
    ctx.font = `bold ${Math.round(TILE_SIZE * 0.3)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(rune.pair + 1), x, y + 1);
  }
  for (const plate of world.plates) {
    const x = screenX(world, plate.x);
    const y = screenY(world, plate.y);
    const inset = plate.pressed ? 7 : 5;
    ctx.fillStyle = plate.pressed ? "#4d7a52" : "#7a8a5a";
    ctx.fillRect(x + inset, y + inset, TILE_SIZE - inset * 2, TILE_SIZE - inset * 2);
    ctx.strokeStyle = plate.pressed ? "#9be15d" : "#d8e6a0";
    ctx.lineWidth = 3;
    ctx.strokeRect(x + inset + 3, y + inset + 3, TILE_SIZE - inset * 2 - 6, TILE_SIZE - inset * 2 - 6);
    ctx.fillStyle = plate.pressed ? "#dff5c8" : "#f2f7d8";
    ctx.font = `bold ${Math.round(TILE_SIZE * 0.34)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(plate.pressed ? "✓" : "◆", x + TILE_SIZE / 2, y + TILE_SIZE / 2 + 1);
  }
}

function drawExitPortal(ctx, world) {
  const { exit } = world.maze;
  const x = screenX(world, exit.x) + TILE_SIZE / 2;
  const y = screenY(world, exit.y) + TILE_SIZE / 2;
  const pulse = 0.5 + 0.5 * Math.sin(world.time * 3);
  // Light shaft rising from the portal — the way out advertises itself.
  const shaft = ctx.createLinearGradient(x, y - TILE_SIZE * 2.6, x, y);
  shaft.addColorStop(0, "rgba(255,209,102,0)");
  shaft.addColorStop(1, `rgba(255,209,102,${0.30 + pulse * 0.14})`);
  ctx.fillStyle = shaft;
  ctx.beginPath();
  ctx.moveTo(x - TILE_SIZE * 0.16, y - TILE_SIZE * 2.6);
  ctx.lineTo(x + TILE_SIZE * 0.16, y - TILE_SIZE * 2.6);
  ctx.lineTo(x + TILE_SIZE * 0.48, y + TILE_SIZE * 0.3);
  ctx.lineTo(x - TILE_SIZE * 0.48, y + TILE_SIZE * 0.3);
  ctx.closePath();
  ctx.fill();
  const halo = ctx.createRadialGradient(x, y, 4, x, y, TILE_SIZE * (1.5 + pulse * 0.25));
  halo.addColorStop(0, "rgba(255,224,140,0.75)");
  halo.addColorStop(0.5, "rgba(255,190,80,0.30)");
  halo.addColorStop(1, "rgba(255,180,70,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, TILE_SIZE * 1.75, 0, Math.PI * 2);
  ctx.fill();
  // Golden arch with a swirling core.
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(x, y + TILE_SIZE * 0.28, TILE_SIZE * 0.42, Math.PI, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - TILE_SIZE * 0.42, y + TILE_SIZE * 0.28);
  ctx.lineTo(x - TILE_SIZE * 0.42, y + TILE_SIZE * 0.46);
  ctx.moveTo(x + TILE_SIZE * 0.42, y + TILE_SIZE * 0.28);
  ctx.lineTo(x + TILE_SIZE * 0.42, y + TILE_SIZE * 0.46);
  ctx.stroke();
  const core = ctx.createRadialGradient(x, y, 2, x, y, TILE_SIZE * 0.4);
  core.addColorStop(0, PALETTE.goldBright);
  core.addColorStop(0.65, "rgba(255,190,80,0.85)");
  core.addColorStop(1, "rgba(255,160,50,0.15)");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.ellipse(x, y + TILE_SIZE * 0.08, TILE_SIZE * 0.34, TILE_SIZE * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,243,196,0.9)";
  ctx.lineWidth = 3;
  for (let arm = 0; arm < 3; arm++) {
    const baseAngle = world.time * 2.6 + arm * (Math.PI * 2 / 3);
    ctx.beginPath();
    for (let step = 0; step <= 10; step++) {
      const t = step / 10;
      const angle = baseAngle + t * 2.4;
      const radius = TILE_SIZE * 0.34 * t;
      const px = x + Math.cos(angle) * radius;
      const py = y + TILE_SIZE * 0.08 + Math.sin(angle) * radius * 1.2;
      if (step === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = `bold ${Math.round(TILE_SIZE * 0.34)}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.fillText("EXIT", x, y - TILE_SIZE * 0.62);
}

function drawGemsAndKeys(ctx, world) {
  for (const gem of world.gems) {
    if (gem.taken) continue;
    const x = screenX(world, gem.x) + TILE_SIZE / 2;
    const bob = Math.sin(world.time * 3 + gem.phase) * 4;
    const y = screenY(world, gem.y) + TILE_SIZE / 2 + bob;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, TILE_SIZE * 0.55);
    glow.addColorStop(0, gem.colour + "66");
    glow.addColorStop(1, gem.colour + "00");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, TILE_SIZE * 0.55, 0, Math.PI * 2);
    ctx.fill();
    const w = TILE_SIZE * 0.24;
    const h = TILE_SIZE * 0.34;
    ctx.fillStyle = gem.colour;
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x + w, y - h * 0.25);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x - w, y - h * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x + w * 0.55, y - h * 0.25);
    ctx.lineTo(x, y + h * 0.25);
    ctx.lineTo(x - w * 0.55, y - h * 0.25);
    ctx.closePath();
    ctx.fill();
    const sparkle = 0.5 + 0.5 * Math.sin(world.time * 5 + gem.phase * 3);
    ctx.strokeStyle = `rgba(255,255,255,${sparkle})`;
    ctx.lineWidth = 2;
    const arm = 6 + sparkle * 6;
    ctx.beginPath();
    ctx.moveTo(x + w, y - h - arm); ctx.lineTo(x + w, y - h + arm);
    ctx.moveTo(x + w - arm, y - h); ctx.lineTo(x + w + arm, y - h);
    ctx.stroke();
  }
  for (const key of world.keysOnFloor) {
    if (key.taken) continue;
    const x = screenX(world, key.x) + TILE_SIZE / 2;
    const y = screenY(world, key.y) + TILE_SIZE / 2 + Math.sin(world.time * 2.6) * 3;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, TILE_SIZE * 0.7);
    glow.addColorStop(0, "rgba(255,209,102,0.5)");
    glow.addColorStop(1, "rgba(255,209,102,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, TILE_SIZE * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(x - 9, y - 4, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 2, y + 2);
    ctx.lineTo(x + 18, y + 16);
    ctx.moveTo(x + 11, y + 10);
    ctx.lineTo(x + 17, y + 3);
    ctx.moveTo(x + 17, y + 15);
    ctx.lineTo(x + 23, y + 8);
    ctx.stroke();
    ctx.fillStyle = PALETTE.goldBright;
    ctx.font = `bold ${Math.round(TILE_SIZE * 0.26)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.fillText("KEY", x, y - TILE_SIZE * 0.42);
  }
}

function drawDoorsAndGates(ctx, world) {
  for (const door of world.doors) {
    const x = screenX(world, door.x);
    const y = screenY(world, door.y);
    const slide = door.openAmount * TILE_SIZE * 0.92;
    ctx.fillStyle = "#3a2a1a";
    ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, TILE_SIZE, TILE_SIZE);
    ctx.clip();
    ctx.translate(0, -slide);
    const wood = ctx.createLinearGradient(x, y, x + TILE_SIZE, y);
    wood.addColorStop(0, "#7a5230");
    wood.addColorStop(0.5, "#96683c");
    wood.addColorStop(1, "#6e4a2a");
    ctx.fillStyle = wood;
    ctx.fillRect(x + 4, y + 2, TILE_SIZE - 8, TILE_SIZE - 2);
    ctx.strokeStyle = "rgba(50,32,16,0.8)";
    ctx.lineWidth = 2;
    for (let plank = 1; plank < 4; plank++) {
      ctx.beginPath();
      ctx.moveTo(x + 4 + plank * (TILE_SIZE - 8) / 4, y + 2);
      ctx.lineTo(x + 4 + plank * (TILE_SIZE - 8) / 4, y + TILE_SIZE);
      ctx.stroke();
    }
    ctx.fillStyle = "#4a4f57";
    ctx.fillRect(x + 4, y + TILE_SIZE * 0.2, TILE_SIZE - 8, 6);
    ctx.fillRect(x + 4, y + TILE_SIZE * 0.72, TILE_SIZE - 8, 6);
    if (!door.open) {
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE * 0.48, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#5a3d12";
      ctx.beginPath();
      ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE * 0.45, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x + TILE_SIZE / 2 - 2.5, y + TILE_SIZE * 0.45, 5, 9);
    }
    ctx.restore();
  }
  for (const gate of world.gates) {
    const x = screenX(world, gate.x);
    const y = screenY(world, gate.y);
    const lift = gate.openAmount * TILE_SIZE * 0.94;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, TILE_SIZE, TILE_SIZE);
    ctx.clip();
    ctx.translate(0, -lift);
    ctx.fillStyle = "#39424c";
    for (let bar = 0; bar < 5; bar++) {
      const barX = x + 6 + bar * (TILE_SIZE - 12) / 4;
      ctx.fillRect(barX - 3, y, 6, TILE_SIZE - 8);
      ctx.beginPath();
      ctx.moveTo(barX - 5, y + TILE_SIZE - 8);
      ctx.lineTo(barX + 5, y + TILE_SIZE - 8);
      ctx.lineTo(barX, y + TILE_SIZE + 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillRect(x + 2, y + TILE_SIZE * 0.16, TILE_SIZE - 4, 7);
    ctx.fillRect(x + 2, y + TILE_SIZE * 0.62, TILE_SIZE - 4, 7);
    ctx.restore();
    if (!gate.open) {
      ctx.fillStyle = "#cfe3ee";
      ctx.font = `bold ${Math.round(TILE_SIZE * 0.24)}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.fillText("GATE", x + TILE_SIZE / 2, y - 4);
    }
  }
}

function drawSentries(ctx, world) {
  for (const sentry of world.sentries) {
    const x = screenX(world, sentry.x);
    const y = screenY(world, sentry.y) + Math.sin(sentry.phase) * 4;
    const alert = sentry.alert;
    const glow = ctx.createRadialGradient(x, y, 3, x, y, TILE_SIZE * (0.85 + alert * 0.5));
    glow.addColorStop(0, `rgba(255,${Math.round(120 - alert * 40)},90,${0.5 + alert * 0.3})`);
    glow.addColorStop(1, "rgba(255,110,80,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, TILE_SIZE * 1.35, 0, Math.PI * 2);
    ctx.fill();
    // Wispy coral body with a tattered tail.
    const body = ctx.createRadialGradient(x - 6, y - 10, 4, x, y, TILE_SIZE * 0.42);
    body.addColorStop(0, "#ffb59d");
    body.addColorStop(0.6, "#ff7a5c");
    body.addColorStop(1, "rgba(214,64,44,0.85)");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y - 4, TILE_SIZE * 0.34, Math.PI, 0);
    for (let point = 0; point <= 4; point++) {
      const px = x + TILE_SIZE * 0.34 - point * TILE_SIZE * 0.17;
      const py = y + TILE_SIZE * 0.34 + Math.sin(sentry.phase * 1.6 + point * 1.8) * 6;
      ctx.lineTo(px, py);
      if (point < 4) ctx.lineTo(px - TILE_SIZE * 0.085, y + TILE_SIZE * 0.16);
    }
    ctx.closePath();
    ctx.fill();
    // Angry eyes track the cartographer.
    const lookX = Math.sign(world.player.x - sentry.x) * 3;
    const lookY = Math.sign(world.player.y - sentry.y) * 2;
    for (const side of [-1, 1]) {
      ctx.fillStyle = "#fff7e8";
      ctx.beginPath();
      ctx.ellipse(x + side * 10 + lookX, y - 8 + lookY, 6.5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#40160e";
      ctx.beginPath();
      ctx.arc(x + side * 10 + lookX * 1.7, y - 7 + lookY * 1.6, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#7a2415";
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(x + side * 17, y - 20);
      ctx.lineTo(x + side * 4, y - 14);
      ctx.stroke();
    }
    if (alert > 0.25) {
      ctx.fillStyle = "#ffe3d6";
      ctx.font = `bold ${Math.round(TILE_SIZE * 0.44)}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.fillText("!", x, y - TILE_SIZE * 0.62);
    }
  }
}

function drawCartographer(ctx, world) {
  const { player } = world;
  const x = screenX(world, player.x);
  const bob = player.moving ? Math.abs(Math.sin(player.walkPhase)) * 4 : Math.sin(world.time * 2) * 1.4;
  const y = screenY(world, player.y) - bob;
  if (world.invulnerable > 0 && Math.floor(world.time * 10) % 2 === 0) ctx.globalAlpha = 0.45;
  // Soft shadow.
  ctx.fillStyle = "rgba(2,14,17,0.45)";
  ctx.beginPath();
  ctx.ellipse(x, screenY(world, player.y) + TILE_SIZE * 0.34, TILE_SIZE * 0.3, TILE_SIZE * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  const sway = player.moving ? Math.sin(player.walkPhase) * 3 : 0;
  const cloak = ctx.createLinearGradient(x, y - 22, x, y + 24);
  cloak.addColorStop(0, "#2e8f86");
  cloak.addColorStop(1, "#175e5c");
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(x, y - 24);
  ctx.quadraticCurveTo(x + 19, y - 12, x + 16 + sway, y + 22);
  ctx.quadraticCurveTo(x, y + 28, x - 16 + sway, y + 22);
  ctx.quadraticCurveTo(x - 19, y - 12, x, y - 24);
  ctx.fill();
  ctx.strokeStyle = "#f5b041";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 13 + sway * 0.6, y + 18);
  ctx.quadraticCurveTo(x, y + 24, x + 13 + sway * 0.6, y + 18);
  ctx.stroke();
  // Satchel with rolled maps.
  ctx.fillStyle = "#8a5a33";
  ctx.fillRect(x - player.facing * 20 - 6, y + 2, 13, 15);
  ctx.strokeStyle = "#e8dcc0";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - player.facing * 20 - 3, y + 2);
  ctx.lineTo(x - player.facing * 20 - 7, y - 9);
  ctx.moveTo(x - player.facing * 20 + 3, y + 2);
  ctx.lineTo(x - player.facing * 20 + 1, y - 10);
  ctx.stroke();
  // Head + wide cartographer hat.
  ctx.fillStyle = "#f2c79b";
  ctx.beginPath();
  ctx.arc(x, y - 22, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#123f46";
  ctx.beginPath();
  ctx.ellipse(x, y - 29, 21, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - 36, 12, 9, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "#f5b041";
  ctx.fillRect(x - 12, y - 32, 24, 4);
  ctx.fillStyle = "#243b3f";
  ctx.beginPath();
  ctx.arc(x + player.facing * 5 - 4, y - 21, 1.9, 0, Math.PI * 2);
  ctx.arc(x + player.facing * 5 + 4, y - 21, 1.9, 0, Math.PI * 2);
  ctx.fill();
  // Swinging lantern in the leading hand.
  const swing = player.moving ? Math.sin(player.walkPhase) * 5 : Math.sin(world.time * 2.2) * 2.4;
  const lanternX = x + player.facing * 24 + swing * 0.5;
  const lanternY = y + 8 + Math.abs(swing) * 0.4;
  ctx.strokeStyle = "#f2c79b";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + player.facing * 10, y - 4);
  ctx.lineTo(lanternX, lanternY - 12);
  ctx.stroke();
  const flameGlow = ctx.createRadialGradient(lanternX, lanternY, 2, lanternX, lanternY, 30);
  flameGlow.addColorStop(0, "rgba(255,230,160,0.95)");
  flameGlow.addColorStop(0.4, "rgba(255,180,80,0.45)");
  flameGlow.addColorStop(1, "rgba(255,160,60,0)");
  ctx.fillStyle = flameGlow;
  ctx.beginPath();
  ctx.arc(lanternX, lanternY, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#3d2c16";
  ctx.lineWidth = 3;
  ctx.strokeRect(lanternX - 7, lanternY - 11, 14, 20);
  ctx.fillStyle = "#ffd98a";
  ctx.fillRect(lanternX - 4.5, lanternY - 8, 9, 14);
  ctx.fillStyle = "#fff6da";
  ctx.beginPath();
  ctx.ellipse(lanternX, lanternY - 1, 3, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawLanternDarkness(ctx, world) {
  const x = screenX(world, world.player.x);
  const y = screenY(world, world.player.y);
  const radius = world.depth.lanternRadius * TILE_SIZE;
  const flicker = 1 + Math.sin(world.time * 9.3) * 0.012 + Math.sin(world.time * 23.7) * 0.008;
  const darkness = ctx.createRadialGradient(x, y, radius * 0.32, x, y, radius * flicker);
  darkness.addColorStop(0, "rgba(3,14,20,0)");
  darkness.addColorStop(0.62, `rgba(3,14,20,${world.depth.darkness * 0.35})`);
  darkness.addColorStop(1, `rgba(2,10,16,${world.depth.darkness})`);
  ctx.fillStyle = darkness;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // Warm lantern tint at the centre of the light.
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const warm = ctx.createRadialGradient(x, y, 6, x, y, radius * 0.85);
  warm.addColorStop(0, "rgba(255,190,100,0.20)");
  warm.addColorStop(1, "rgba(255,170,80,0)");
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.restore();
}

function drawCompassArrow(ctx, world) {
  const { player, maze } = world;
  const x = screenX(world, player.x);
  const y = screenY(world, player.y) - TILE_SIZE * 1.38;
  const angle = Math.atan2(maze.exit.y + 0.5 - player.y, maze.exit.x + 0.5 - player.x);
  const fade = Math.min(1, world.pingReveal);
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = fade;
  ctx.fillStyle = "rgba(10,34,40,0.78)";
  ctx.beginPath();
  ctx.arc(0, 0, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-6, -9);
  ctx.lineTo(-1, 0);
  ctx.lineTo(-6, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = "bold 17px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("EXIT →", x, y - 36);
  ctx.restore();
}

function drawVignette(ctx) {
  const vignette = ctx.createRadialGradient(
    VIEW_WIDTH / 2, VIEW_HEIGHT / 2, VIEW_HEIGHT * 0.42,
    VIEW_WIDTH / 2, VIEW_HEIGHT / 2, VIEW_HEIGHT * 0.95,
  );
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,8,12,0.42)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
}
