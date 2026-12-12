// Title, pause, depth-complete and campaign-victory screens. Each returns
// its clickable buttons so the main loop can route mouse clicks.
import { generateMaze } from "./maze-generator.js";
import { DEPTHS } from "./levels.js";
import { formatClock } from "./world.js";
import { roundedRectPath } from "./minimap.js";

let titleMazeCache = null;

function drawAnimatedTitleMaze(ctx, time) {
  if (!titleMazeCache) titleMazeCache = generateMaze(24, 14, 777001, 0.12);
  const maze = titleMazeCache;
  const tile = 54;
  const offsetX = -((time * 16) % tile) - tile;
  const offsetY = Math.sin(time * 0.24) * 18 - 30;
  ctx.fillStyle = "#08262e";
  ctx.fillRect(0, 0, 1280, 720);
  for (let ty = 0; ty < maze.tileHeight; ty++) {
    for (let tx = 0; tx < maze.tileWidth; tx++) {
      const x = offsetX + tx * tile;
      const y = offsetY + ty * tile;
      if (maze.tiles[ty * maze.tileWidth + tx] === 1) {
        const gradient = ctx.createLinearGradient(x, y, x, y + tile);
        gradient.addColorStop(0, "#356166");
        gradient.addColorStop(1, "#1e4249");
        ctx.fillStyle = gradient;
        ctx.fillRect(x, y - 5, tile, tile);
        ctx.fillStyle = "rgba(255,255,240,0.13)";
        ctx.fillRect(x, y - 5, tile, 4);
      } else {
        ctx.fillStyle = (tx + ty) % 2 === 0 ? "#174043" : "#143a3e";
        ctx.fillRect(x, y, tile, tile);
      }
    }
  }
  // A roaming lantern glow + a distant golden portal.
  const lanternX = 640 + Math.cos(time * 0.4) * 330;
  const lanternY = 360 + Math.sin(time * 0.63) * 190;
  const glow = ctx.createRadialGradient(lanternX, lanternY, 8, lanternX, lanternY, 340);
  glow.addColorStop(0, "rgba(255,200,110,0.34)");
  glow.addColorStop(1, "rgba(255,180,90,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1280, 720);
  const portalX = 1085;
  const portalY = 128 + Math.sin(time * 1.8) * 6;
  const portalGlow = ctx.createRadialGradient(portalX, portalY, 4, portalX, portalY, 130);
  portalGlow.addColorStop(0, "rgba(255,224,140,0.8)");
  portalGlow.addColorStop(1, "rgba(255,180,70,0)");
  ctx.fillStyle = portalGlow;
  ctx.beginPath();
  ctx.arc(portalX, portalY, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(portalX, portalY + 22, 42, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = "#fff3c4";
  ctx.font = "bold 24px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("EXIT", portalX, portalY - 58);
  const shade = ctx.createRadialGradient(640, 360, 240, 640, 360, 760);
  shade.addColorStop(0, "rgba(3,16,21,0.18)");
  shade.addColorStop(1, "rgba(3,16,21,0.78)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 1280, 720);
}

export function drawButton(ctx, button, mouse, time) {
  const hovered = mouse.x >= button.x && mouse.x <= button.x + button.w &&
    mouse.y >= button.y && mouse.y <= button.y + button.h;
  const pulse = button.primary ? 0.5 + 0.5 * Math.sin(time * 3.2) : 0;
  const gradient = ctx.createLinearGradient(button.x, button.y, button.x, button.y + button.h);
  if (button.primary) {
    gradient.addColorStop(0, hovered ? "#ffc95e" : "#f5b041");
    gradient.addColorStop(1, hovered ? "#e89a26" : "#d98a1d");
  } else {
    gradient.addColorStop(0, hovered ? "#1d5560" : "#143f49");
    gradient.addColorStop(1, hovered ? "#143f49" : "#0d3038");
  }
  ctx.fillStyle = gradient;
  roundedRectPath(ctx, button.x, button.y, button.w, button.h, 14);
  ctx.fill();
  ctx.strokeStyle = button.primary
    ? `rgba(255,243,196,${0.65 + pulse * 0.35})`
    : "rgba(245,176,65,0.65)";
  ctx.lineWidth = button.primary ? 3.4 : 2.2;
  ctx.stroke();
  ctx.fillStyle = button.primary ? "#3d2806" : "#fff3d6";
  ctx.font = `bold ${button.primary ? 27 : 21}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(button.label, button.x + button.w / 2, button.y + button.h / 2 + 1);
  return button;
}

function drawPanel(ctx, x, y, width, height) {
  ctx.fillStyle = "rgba(6,28,34,0.92)";
  roundedRectPath(ctx, x, y, width, height, 20);
  ctx.fill();
  ctx.strokeStyle = "rgba(245,176,65,0.8)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = "rgba(245,176,65,0.3)";
  ctx.lineWidth = 1.6;
  roundedRectPath(ctx, x + 8, y + 8, width - 16, height - 16, 15);
  ctx.stroke();
}

export function drawTitleScreen(ctx, mouse, time, campaign) {
  drawAnimatedTitleMaze(ctx, time);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(255,217,138,0.95)";
  ctx.font = "bold 25px Georgia, serif";
  ctx.fillText("✦  T H E   S U N K E N   C A R T O G R A P H E R  ✦", 640, 74);
  ctx.shadowColor = "rgba(245,176,65,0.55)";
  ctx.shadowBlur = 34;
  ctx.fillStyle = "#fff3d6";
  ctx.font = "bold 104px Georgia, serif";
  ctx.fillText("LANTERN DEPTHS", 640, 152);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#bfe3da";
  ctx.font = "italic 24px Georgia, serif";
  ctx.fillText("Chart six drowned mazes. Outrun the sentries. Reach the golden portal.", 640, 216);

  drawPanel(ctx, 118, 252, 620, 330);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 27px Georgia, serif";
  ctx.fillText("HOW TO PLAY", 152, 288);
  const instructions = [
    ["WASD / arrows / click", "move — click charts a route"],
    ["SHIFT", "dash (watch the stamina gauge)"],
    ["SPACE", "drop a chalk mark on your trail"],
    ["Q", "compass ping — reveals the EXIT arrow"],
    ["◆ gems · brass keys", "collect gems, unlock brass doors"],
    ["coral sentries", "their touch banishes you (+10s)"],
    ["violet runes · plates", "teleport pairs · gates that grind open"],
  ];
  ctx.font = "20px Georgia, serif";
  instructions.forEach(([keys, meaning], index) => {
    const y = 328 + index * 36;
    ctx.fillStyle = "#ffe9b0";
    ctx.font = "bold 20px Georgia, serif";
    ctx.fillText(keys, 152, y);
    ctx.fillStyle = "#d7ece6";
    ctx.font = "20px Georgia, serif";
    ctx.fillText(`— ${meaning}`, 152 + ctx.measureText(keys).width + 34, y);
  });

  drawPanel(ctx, 772, 252, 390, 330);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 27px Georgia, serif";
  ctx.fillText("THE SIX DEPTHS", 806, 288);
  ctx.font = "19.5px Georgia, serif";
  DEPTHS.forEach((depth, index) => {
    const y = 324 + index * 35;
    const done = campaign.completedDepths.has(index);
    ctx.fillStyle = done ? "#9be15d" : "#d7ece6";
    ctx.fillText(`${done ? "✓" : "·"} ${depth.name.split("—")[1].trim()}`, 806, y);
  });
  ctx.fillStyle = "#bfe3da";
  ctx.font = "italic 18px Georgia, serif";
  ctx.fillText(`★ ${campaign.totalStars}/18 · parchment map fills`, 806, 324 + 6 * 35 - 2);
  ctx.fillText("in as you explore →", 806, 324 + 6 * 35 + 22);

  const buttons = [
    { id: "start", label: campaign.completedDepths.size > 0 ? "▶  CONTINUE THE DESCENT" : "▶  BEGIN THE DESCENT", x: 430, y: 612, w: 420, h: 66, primary: true },
  ];
  for (const button of buttons) drawButton(ctx, button, mouse, time);
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(215,236,230,0.85)";
  ctx.font = "17px Georgia, serif";
  ctx.fillText("Every run is timed and step-counted · stars reward swift, thorough charting · M mute", 640, 700);
  return buttons;
}

export function drawStars(ctx, centreX, y, earned, scale = 1) {
  for (let i = 0; i < 3; i++) {
    const x = centreX + (i - 1) * 86 * scale;
    const filled = i < earned;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    if (filled) {
      ctx.shadowColor = "rgba(255,209,102,0.8)";
      ctx.shadowBlur = 22;
    }
    ctx.fillStyle = filled ? "#ffd166" : "rgba(160,170,170,0.35)";
    ctx.strokeStyle = filled ? "#fff3c4" : "rgba(200,210,210,0.4)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let point = 0; point < 10; point++) {
      const angle = (point / 10) * Math.PI * 2 - Math.PI / 2;
      const radius = point % 2 === 0 ? 34 : 15;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (point === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawStatRows(ctx, rows, centreX, firstY) {
  rows.forEach(([label, value], index) => {
    const y = firstY + index * 44;
    ctx.textAlign = "right";
    ctx.fillStyle = "#bfe3da";
    ctx.font = "21px Georgia, serif";
    ctx.fillText(label, centreX - 18, y);
    ctx.textAlign = "left";
    ctx.fillStyle = "#fff6da";
    ctx.font = "bold 27px Georgia, serif";
    ctx.fillText(value, centreX + 18, y);
  });
}

export function drawDepthCompleteScreen(ctx, mouse, time, stats, isFinalDepth) {
  ctx.fillStyle = "rgba(3,16,21,0.62)";
  ctx.fillRect(0, 0, 1280, 720);
  drawPanel(ctx, 340, 74, 600, 572);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 23px Georgia, serif";
  ctx.fillText(DEPTHS[stats.depthIndex].name.toUpperCase(), 640, 122);
  ctx.fillStyle = "#fff3d6";
  ctx.font = "bold 54px Georgia, serif";
  ctx.fillText("DEPTH CHARTED!", 640, 176);
  drawStars(ctx, 640, 248, stats.stars, 1);
  drawStatRows(ctx, [
    ["time", formatClock(stats.time)],
    ["steps", String(stats.steps)],
    ["◆  gems", `${stats.gems}/${stats.gemsTotal}`],
    ["✕  chalk marks", String(stats.chalk)],
    ["coral sentry hits", String(stats.sentryHits)],
  ], 640, 330);
  const buttons = [
    { id: "next", label: isFinalDepth ? "★  CLAIM THE DAWN" : "▼  DESCEND DEEPER", x: 450, y: 566, w: 380, h: 60, primary: true },
  ];
  for (const button of buttons) drawButton(ctx, button, mouse, time);
  return buttons;
}

export function drawVictoryScreen(ctx, mouse, time, campaign) {
  drawAnimatedTitleMaze(ctx, time);
  drawPanel(ctx, 290, 62, 700, 596);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 24px Georgia, serif";
  ctx.fillText("✦  THE RUINS ARE CHARTED  ✦", 640, 112);
  ctx.shadowColor = "rgba(245,176,65,0.6)";
  ctx.shadowBlur = 28;
  ctx.fillStyle = "#fff3d6";
  ctx.font = "bold 66px Georgia, serif";
  ctx.fillText("DAWN CLAIMED!", 640, 172);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#bfe3da";
  ctx.font = "italic 22px Georgia, serif";
  ctx.fillText("Six depths mapped by lantern-light. The sunken city keeps your name.", 640, 224);
  drawStars(ctx, 640, 292, Math.min(3, Math.round(campaign.totalStars / 6)), 1.15);
  drawStatRows(ctx, [
    ["★  total stars", `${campaign.totalStars}/18`],
    ["campaign time", formatClock(campaign.totalTime)],
    ["campaign steps", String(campaign.totalSteps)],
    ["◆  gems gathered", String(campaign.totalGems)],
  ], 640, 382);
  const buttons = [
    { id: "again", label: "↺  CHART THEM AGAIN", x: 450, y: 566, w: 380, h: 60, primary: true },
  ];
  for (const button of buttons) drawButton(ctx, button, mouse, time);
  return buttons;
}

export function drawPauseScreen(ctx, mouse, time) {
  ctx.fillStyle = "rgba(3,16,21,0.66)";
  ctx.fillRect(0, 0, 1280, 720);
  drawPanel(ctx, 440, 196, 400, 328);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff3d6";
  ctx.font = "bold 52px Georgia, serif";
  ctx.fillText("PAUSED", 640, 258);
  ctx.fillStyle = "#bfe3da";
  ctx.font = "italic 20px Georgia, serif";
  ctx.fillText("The lantern waits, patient as stone.", 640, 306);
  const buttons = [
    { id: "resume", label: "▶  RESUME", x: 520, y: 342, w: 240, h: 56, primary: true },
    { id: "restart", label: "↺  RESTART DEPTH", x: 520, y: 414, w: 240, h: 50, primary: false },
    { id: "title", label: "⌂  TITLE", x: 520, y: 476, w: 240, h: 50, primary: false },
  ];
  // Panel is 196..524 tall; shift the last button inside it.
  buttons[2].y = 470;
  for (const button of buttons) drawButton(ctx, button, mouse, time);
  return buttons;
}
