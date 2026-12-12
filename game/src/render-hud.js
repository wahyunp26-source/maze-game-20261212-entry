// The right-hand panel: depth name, big timer and step counter, gems/keys,
// stamina and compass gauges, the parchment minimap and the controls card.
// Text is deliberately large so the run reads clearly in a small screenshot.
import { VIEW_WIDTH, formatClock } from "./world.js";
import { drawParchmentMinimap, roundedRectPath } from "./minimap.js";

export const PANEL_X = VIEW_WIDTH;
export const PANEL_WIDTH = 1280 - VIEW_WIDTH;

export function drawSidePanel(ctx, world, campaign) {
  const panelGradient = ctx.createLinearGradient(PANEL_X, 0, 1280, 720);
  panelGradient.addColorStop(0, "#0d3038");
  panelGradient.addColorStop(1, "#071e26");
  ctx.fillStyle = panelGradient;
  ctx.fillRect(PANEL_X, 0, PANEL_WIDTH, 720);
  ctx.fillStyle = "#f5b041";
  ctx.fillRect(PANEL_X, 0, 4, 720);

  const centreX = PANEL_X + PANEL_WIDTH / 2;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffd98a";
  ctx.font = "bold 21px Georgia, serif";
  wrapCentredText(ctx, world.depth.name.toUpperCase(), centreX, 30, PANEL_WIDTH - 26, 24);

  // Timer + steps: the run is timed and counted, front and centre.
  drawStatCard(ctx, PANEL_X + 16, 66, 140, 78, "TIME", formatClock(world.elapsed), "#fff6da");
  drawStatCard(ctx, PANEL_X + 168, 66, 144, 78, "STEPS", String(world.steps), "#fff6da");

  drawStatCard(ctx, PANEL_X + 16, 156, 140, 66, "◆ GEMS",
    `${world.gemsCollected}/${world.gems.length}`, "#7df0e2");
  drawStatCard(ctx, PANEL_X + 168, 156, 144, 66, "KEYS",
    String(world.keysHeld), "#ffd166");

  drawGauge(ctx, PANEL_X + 16, 238, PANEL_WIDTH - 32, "DASH  (SHIFT)", world.stamina, "#7dd87d");
  const pingReady = world.pingCooldown <= 0;
  drawGauge(ctx, PANEL_X + 16, 278, PANEL_WIDTH - 32,
    pingReady ? "COMPASS READY  (Q)" : `COMPASS  ${Math.ceil(world.pingCooldown)}s`,
    pingReady ? 1 : 1 - world.pingCooldown / 8, "#ffd166");

  drawParchmentMinimap(ctx, world, PANEL_X + 14, 326, PANEL_WIDTH - 28, 252);

  ctx.fillStyle = "rgba(232,220,192,0.92)";
  ctx.font = "bold 16.5px Georgia, serif";
  const campaignLine = `Depth ${world.depthIndex + 1}/6   ★ ${campaign.totalStars}   best ${campaign.bestTime === null ? "—" : formatClock(campaign.bestTime)}`;
  ctx.fillText(campaignLine, centreX, 598);
  ctx.fillStyle = "rgba(190,220,215,0.88)";
  ctx.font = "15.5px Georgia, serif";
  ctx.fillText("WASD / arrows / click — move", centreX, 626);
  ctx.fillText("SPACE chalk · Q compass · SHIFT dash", centreX, 650);
  ctx.fillText("R restart · P pause · M mute", centreX, 674);
  ctx.fillStyle = "rgba(255,217,138,0.85)";
  ctx.font = "italic bold 15px Georgia, serif";
  ctx.fillText("Reach the golden EXIT portal!", centreX, 700);
}

function drawStatCard(ctx, x, y, width, height, label, value, valueColour) {
  ctx.fillStyle = "rgba(255,246,218,0.07)";
  roundedRectPath(ctx, x, y, width, height, 10);
  ctx.fill();
  ctx.strokeStyle = "rgba(245,176,65,0.4)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(190,220,215,0.9)";
  ctx.font = "bold 15px Georgia, serif";
  ctx.fillText(label, x + width / 2, y + 17);
  ctx.fillStyle = valueColour;
  ctx.font = "bold 37px Georgia, serif";
  ctx.fillText(value, x + width / 2, y + height / 2 + 14);
}

function drawGauge(ctx, x, y, width, label, fraction, colour) {
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(232,220,192,0.92)";
  ctx.font = "bold 14.5px Georgia, serif";
  ctx.fillText(label, x + 2, y + 8);
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  roundedRectPath(ctx, x, y + 17, width, 13, 6);
  ctx.fill();
  const filled = Math.max(0, Math.min(1, fraction)) * (width - 4);
  if (filled > 2) {
    ctx.fillStyle = colour;
    roundedRectPath(ctx, x + 2, y + 19, filled, 9, 4);
    ctx.fill();
  }
}

export function drawMessageBanner(ctx, world) {
  if (world.messageTimer <= 0 || !world.message) return;
  const alpha = Math.min(1, world.messageTimer / 0.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = "bold 21px Georgia, serif";
  const textWidth = ctx.measureText(world.message).width;
  const width = Math.min(VIEW_WIDTH - 60, textWidth + 52);
  const x = (VIEW_WIDTH - width) / 2;
  ctx.fillStyle = "rgba(6,26,32,0.88)";
  roundedRectPath(ctx, x, 16, width, 46, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(245,176,65,0.75)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#fff3d6";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(world.message, VIEW_WIDTH / 2, 40, width - 36);
  ctx.restore();
}

function wrapCentredText(ctx, text, centreX, firstY, maxWidth, lineHeight) {
  const words = text.split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  lines.forEach((entry, index) => ctx.fillText(entry, centreX, firstY + index * lineHeight));
}
