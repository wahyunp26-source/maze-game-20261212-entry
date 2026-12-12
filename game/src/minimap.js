// The parchment map: fog-of-war that fills in as the cartographer explores.
// Explored corridors are inked, walls sketched, chalk marks noted, and the
// golden exit appears once seen or compass-pinged.
export function drawParchmentMinimap(ctx, world, panelX, panelY, panelWidth, panelHeight) {
  const { maze } = world;
  drawParchmentSheet(ctx, panelX, panelY, panelWidth, panelHeight);
  const scale = Math.min((panelWidth - 28) / maze.tileWidth, (panelHeight - 82) / maze.tileHeight);
  const mapWidth = maze.tileWidth * scale;
  const mapHeight = maze.tileHeight * scale;
  const originX = panelX + (panelWidth - mapWidth) / 2;
  const originY = panelY + 42 + (panelHeight - 82 - mapHeight) / 2;
  const at = (tx, ty) => [originX + tx * scale, originY + ty * scale];

  ctx.fillStyle = "#5a4028";
  ctx.font = "bold 19px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("✦  CHART OF THE DEPTH  ✦", panelX + panelWidth / 2, panelY + 21);

  // Unexplored parchment stays blank (with a faint compass rose).
  drawCompassRose(ctx, panelX + panelWidth / 2, panelY + panelHeight / 2 + 12, Math.min(panelWidth, panelHeight) * 0.30);

  for (let ty = 0; ty < maze.tileHeight; ty++) {
    for (let tx = 0; tx < maze.tileWidth; tx++) {
      if (!world.explored.has(ty * 4096 + tx)) continue;
      const [x, y] = at(tx, ty);
      if (maze.tiles[ty * maze.tileWidth + tx] === 1) {
        ctx.fillStyle = "rgba(84,60,38,0.88)";
        ctx.fillRect(x, y, Math.ceil(scale), Math.ceil(scale));
      } else {
        ctx.fillStyle = "rgba(250,240,214,0.95)";
        ctx.fillRect(x, y, Math.ceil(scale), Math.ceil(scale));
      }
    }
  }
  // Ink outline around charted ground.
  ctx.strokeStyle = "rgba(90,64,40,0.35)";
  ctx.lineWidth = 1;
  ctx.strokeRect(originX, originY, mapWidth, mapHeight);

  const exploredDot = (tx, ty) => world.explored.has(ty * 4096 + tx);
  for (const gem of world.gems) {
    if (gem.taken || !exploredDot(gem.x, gem.y)) continue;
    const [x, y] = at(gem.x + 0.5, gem.y + 0.5);
    ctx.fillStyle = gem.colour;
    ctx.beginPath();
    ctx.moveTo(x, y - 4); ctx.lineTo(x + 3.4, y); ctx.lineTo(x, y + 4); ctx.lineTo(x - 3.4, y);
    ctx.closePath();
    ctx.fill();
  }
  for (const key of world.keysOnFloor) {
    if (key.taken || !exploredDot(key.x, key.y)) continue;
    const [x, y] = at(key.x + 0.5, key.y + 0.5);
    ctx.fillStyle = "#b8860b";
    ctx.font = "bold 13px Georgia, serif";
    ctx.fillText("K", x, y);
  }
  for (const door of world.doors) {
    if (!exploredDot(door.x, door.y)) continue;
    const [x, y] = at(door.x, door.y);
    ctx.fillStyle = door.open ? "rgba(120,170,90,0.9)" : "#8a5a2a";
    ctx.fillRect(x, y, Math.ceil(scale), Math.ceil(scale));
  }
  for (const gate of world.gates) {
    if (!exploredDot(gate.x, gate.y)) continue;
    const [x, y] = at(gate.x, gate.y);
    ctx.fillStyle = gate.open ? "rgba(120,170,90,0.9)" : "#4a5560";
    ctx.fillRect(x, y, Math.ceil(scale), Math.ceil(scale));
  }
  for (const rune of world.runes) {
    if (!exploredDot(rune.x, rune.y)) continue;
    const [x, y] = at(rune.x + 0.5, rune.y + 0.5);
    ctx.strokeStyle = "#7a4fc9";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 4.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = "#7a5a34";
  ctx.lineWidth = 1.8;
  for (const mark of world.chalkMarks) {
    const [x, y] = at(mark.x + 0.5, mark.y + 0.5);
    ctx.beginPath();
    ctx.moveTo(x - 3.4, y - 3.4); ctx.lineTo(x + 3.4, y + 3.4);
    ctx.moveTo(x + 3.4, y - 3.4); ctx.lineTo(x - 3.4, y + 3.4);
    ctx.stroke();
  }
  // Start and (once known) the golden exit.
  const [startX, startY] = at(maze.start.x + 0.5, maze.start.y + 0.5);
  ctx.fillStyle = "#2e6b62";
  ctx.font = "bold 12px Georgia, serif";
  ctx.fillText("S", startX, startY);
  if (world.exitSeen) {
    const [exitX, exitY] = at(maze.exit.x + 0.5, maze.exit.y + 0.5);
    const pulse = 1 + 0.22 * Math.sin(world.time * 4);
    ctx.fillStyle = "#e8a812";
    ctx.beginPath();
    for (let point = 0; point < 10; point++) {
      const angle = (point / 10) * Math.PI * 2 - Math.PI / 2;
      const radius = (point % 2 === 0 ? 8.5 : 3.8) * pulse;
      const px = exitX + Math.cos(angle) * radius;
      const py = exitY + Math.sin(angle) * radius;
      if (point === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#7a5410";
    ctx.font = "bold 11px Georgia, serif";
    ctx.fillText("EXIT", exitX, exitY - 15);
  }
  // Sentries only ink themselves when close enough to sense.
  for (const sentry of world.sentries) {
    const distance = Math.hypot(sentry.x - world.player.x, sentry.y - world.player.y);
    if (distance > 5) continue;
    const [x, y] = at(sentry.x, sentry.y);
    ctx.fillStyle = "#e04a30";
    ctx.beginPath();
    ctx.arc(x, y, 4.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // The cartographer: a lantern dot with a heading tick.
  const [playerX, playerY] = at(world.player.x, world.player.y);
  const halo = ctx.createRadialGradient(playerX, playerY, 1, playerX, playerY, 13);
  halo.addColorStop(0, "rgba(255,190,80,0.85)");
  halo.addColorStop(1, "rgba(255,190,80,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(playerX, playerY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#175e5c";
  ctx.strokeStyle = "#fff6da";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(playerX, playerY, 5.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const charted = Math.round((world.explored.size / (maze.tileWidth * maze.tileHeight)) * 100);
  ctx.fillStyle = "#6b4e2e";
  ctx.font = "italic bold 16px Georgia, serif";
  ctx.fillText(`charted ${charted}%`, panelX + panelWidth / 2, panelY + panelHeight - 14);
}

function drawParchmentSheet(ctx, x, y, width, height) {
  const sheet = ctx.createLinearGradient(x, y, x + width, y + height);
  sheet.addColorStop(0, "#f0dfb8");
  sheet.addColorStop(0.55, "#e6d0a2");
  sheet.addColorStop(1, "#d9bd85");
  ctx.fillStyle = sheet;
  roundedRectPath(ctx, x, y, width, height, 12);
  ctx.fill();
  ctx.strokeStyle = "#a07c46";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = "rgba(140,105,58,0.55)";
  ctx.lineWidth = 1.6;
  roundedRectPath(ctx, x + 7, y + 7, width - 14, height - 14, 9);
  ctx.stroke();
  // Age spots.
  ctx.fillStyle = "rgba(160,120,64,0.13)";
  for (let i = 0; i < 9; i++) {
    const sx = x + ((i * 67) % Math.max(1, width - 40)) + 20;
    const sy = y + ((i * 97) % Math.max(1, height - 40)) + 20;
    ctx.beginPath();
    ctx.arc(sx, sy, 9 + (i % 4) * 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCompassRose(ctx, x, y, radius) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "rgba(130,95,52,0.30)";
  ctx.fillStyle = "rgba(130,95,52,0.20)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  for (let point = 0; point < 8; point++) {
    const angle = (point / 8) * Math.PI * 2;
    const length = point % 2 === 0 ? radius : radius * 0.55;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle - 0.1) * length * 0.32, Math.sin(angle - 0.1) * length * 0.32);
    ctx.lineTo(Math.cos(angle) * length, Math.sin(angle) * length);
    ctx.lineTo(Math.cos(angle + 0.1) * length * 0.32, Math.sin(angle + 0.1) * length * 0.32);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function roundedRectPath(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
