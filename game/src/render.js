"use strict";
/* All drawing for Postal Panic: bright paper town, houses are walls,
   cream streets are corridors — readable at a glance, even thumbnail-size. */
window.PP = window.PP || {};

const R = PP.Render = {};
const FONT = '"Trebuchet MS","Segoe UI",system-ui,sans-serif';

function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
R.rr = rr;

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.font = (weight || 700) + " " + size + "px " + FONT;
  ctx.fillStyle = color;
  ctx.textAlign = align || "left";
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}
R.text = text;

R.layout = function (state) {
  const mazeW = 892, mazeH = 636, ox = 24, oy = 132;
  const cell = Math.floor(Math.min(mazeW / state.w, mazeH / state.h));
  const gw = cell * state.w, gh = cell * state.h;
  return { cell, ox: ox + (mazeW - gw) / 2, oy: oy + (mazeH - gh) / 2, gw, gh };
};

R.drawBackground = function (ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 800);
  g.addColorStop(0, "#fff8e1"); g.addColorStop(0.55, "#ffedb8"); g.addColorStop(1, "#ffe0a1");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 800);
  /* sun + drifting paper clouds */
  ctx.fillStyle = "rgba(255,210,63,.35)";
  ctx.beginPath(); ctx.arc(1246, 18, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffd23f";
  ctx.beginPath(); ctx.arc(1246, 18, 36, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.85)";
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 317 + t * (6 + i * 2)) % 1420) - 70;
    const cy = 34 + (i % 3) * 26;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 5, 38, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  /* confetti dots on the paper */
  for (let i = 0; i < 70; i++) {
    const x = PP.hash2(i, 7) * 1280, y = PP.hash2(i, 13) * 800;
    ctx.fillStyle = PP.ROOFS[i % PP.ROOFS.length] + "33";
    ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill();
  }
};

function drawHouse(ctx, x, y, s, gx, gy) {
  const roof = PP.ROOFS[Math.floor(PP.hash2(gx, gy) * PP.ROOFS.length)];
  const wall = PP.WALLS[Math.floor(PP.hash2(gy, gx + 40) * PP.WALLS.length)];
  const pad = Math.max(1.5, s * 0.045);
  /* drop shadow */
  ctx.fillStyle = "rgba(160,90,0,.20)";
  rr(ctx, x + pad + 2, y + pad + 3, s - pad * 2, s - pad * 2, s * 0.16); ctx.fill();
  /* walls */
  ctx.fillStyle = wall;
  rr(ctx, x + pad, y + pad, s - pad * 2, s - pad * 2, s * 0.16); ctx.fill();
  /* roof: bright cap with a ridge line */
  ctx.fillStyle = roof;
  rr(ctx, x + pad, y + pad, s - pad * 2, (s - pad * 2) * 0.52, s * 0.16); ctx.fill();
  ctx.fillRect(x + pad, y + pad + (s - pad * 2) * 0.34, s - pad * 2, (s - pad * 2) * 0.18);
  ctx.strokeStyle = "rgba(0,0,0,.14)"; ctx.lineWidth = Math.max(1, s * 0.035);
  ctx.beginPath();
  ctx.moveTo(x + s * 0.18, y + pad + (s - pad * 2) * 0.26);
  ctx.lineTo(x + s * 0.82, y + pad + (s - pad * 2) * 0.26);
  ctx.stroke();
  /* window + door */
  if (s >= 20) {
    ctx.fillStyle = "#bfe6ff";
    rr(ctx, x + s * 0.16, y + s * 0.60, s * 0.24, s * 0.24, 3); ctx.fill();
    ctx.strokeStyle = "rgba(90,60,0,.35)"; ctx.lineWidth = 1.4;
    rr(ctx, x + s * 0.16, y + s * 0.60, s * 0.24, s * 0.24, 3); ctx.stroke();
    ctx.fillStyle = "#8a5a2b";
    rr(ctx, x + s * 0.60, y + s * 0.58, s * 0.24, s * 0.36, 3); ctx.fill();
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath(); ctx.arc(x + s * 0.66, y + s * 0.76, Math.max(1.6, s * 0.035), 0, Math.PI * 2); ctx.fill();
  }
}

function drawStreet(ctx, x, y, s, gx, gy, state) {
  ctx.fillStyle = (gx + gy) % 2 ? "#fffaf0" : "#fff3da";
  ctx.fillRect(x, y, s, s);
  /* dashed centre line where the street runs */
  ctx.fillStyle = "rgba(240,180,80,.55)";
  const horiz = state.grid[gy][gx - 1] === 0 || state.grid[gy][gx + 1] === 0;
  const vert = (state.grid[gy - 1] && state.grid[gy - 1][gx] === 0) ||
               (state.grid[gy + 1] && state.grid[gy + 1][gx] === 0);
  if (horiz) ctx.fillRect(x + s * 0.18, y + s / 2 - 1.5, s * 0.64, 3);
  if (vert) ctx.fillRect(x + s / 2 - 1.5, y + s * 0.18, 3, s * 0.64);
  if (state.explored[gy][gx]) {
    ctx.fillStyle = "rgba(46,196,182,.13)";
    ctx.fillRect(x, y, s, s);
  }
}

function drawParcel(ctx, cx, cy, s, t, i) {
  const bob = Math.sin(t * 3.2 + i * 1.7) * s * 0.05;
  const w = s * 0.62, h = s * 0.52, x = cx - w / 2, y = cy - h / 2 + bob;
  ctx.fillStyle = "rgba(160,90,0,.25)";
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.30, w * 0.42, s * 0.09, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#c98a4b"; rr(ctx, x, y, w, h, 4); ctx.fill();
  ctx.fillStyle = "#e0a55e"; rr(ctx, x, y, w, h * 0.42, 4); ctx.fill();
  ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = Math.max(1.6, s * 0.045);
  ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx, y + h); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y + h * 0.42); ctx.lineTo(x + w, y + h * 0.42); ctx.stroke();
  /* stamp */
  ctx.fillStyle = "#ff6b5e"; ctx.fillRect(x + w * 0.66, y + h * 0.10, w * 0.24, h * 0.26);
  ctx.fillStyle = "#fff"; ctx.font = "900 " + Math.max(8, s * 0.22) + "px " + FONT;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("✉", x + w * 0.78, y + h * 0.24);
}

function drawKey(ctx, cx, cy, s, t) {
  const bob = Math.sin(t * 4) * s * 0.05;
  ctx.save(); ctx.translate(cx, cy + bob); ctx.rotate(-0.6);
  ctx.strokeStyle = "#e8a100"; ctx.lineWidth = Math.max(3, s * 0.10); ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(-s * 0.16, 0, s * 0.17, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 0.34, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s * 0.24, 0); ctx.lineTo(s * 0.24, s * 0.16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s * 0.34, 0); ctx.lineTo(s * 0.34, s * 0.20); ctx.stroke();
  ctx.restore();
}

function drawGate(ctx, x, y, s) {
  ctx.fillStyle = "#fff3da"; ctx.fillRect(x, y, s, s);
  ctx.fillStyle = "#ff8c42";
  const bars = 4;
  for (let i = 0; i < bars; i++)
    ctx.fillRect(x + s * (0.10 + i * 0.23), y + s * 0.12, s * 0.11, s * 0.76);
  ctx.fillRect(x + s * 0.05, y + s * 0.24, s * 0.90, s * 0.11);
  ctx.fillRect(x + s * 0.05, y + s * 0.64, s * 0.90, s * 0.11);
  /* padlock */
  ctx.fillStyle = "#5b4a2f";
  rr(ctx, x + s * 0.36, y + s * 0.40, s * 0.28, s * 0.26, 4); ctx.fill();
  ctx.strokeStyle = "#5b4a2f"; ctx.lineWidth = Math.max(2.4, s * 0.07);
  ctx.beginPath(); ctx.arc(x + s * 0.50, y + s * 0.40, s * 0.11, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = "#ffd23f";
  ctx.beginPath(); ctx.arc(x + s * 0.50, y + s * 0.52, s * 0.045, 0, Math.PI * 2); ctx.fill();
}

function drawPostOffice(ctx, x, y, s, t, unlocked) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);
  if (unlocked) {
    ctx.fillStyle = "rgba(255,210,63," + (0.25 + pulse * 0.30) + ")";
    ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, s * (0.72 + pulse * 0.10), 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "rgba(160,40,0,.28)";
  rr(ctx, x + 3, y + 5, s - 4, s - 4, s * 0.14); ctx.fill();
  ctx.fillStyle = "#e63946"; rr(ctx, x + 1, y + 1, s - 2, s - 2, s * 0.14); ctx.fill();
  ctx.fillStyle = "#c1272d"; rr(ctx, x + 1, y + 1, s - 2, s * 0.40, s * 0.14); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "900 " + Math.max(11, s * 0.30) + "px " + FONT;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("POST", x + s / 2, y + s * 0.22);
  /* envelope slot + flag */
  ctx.fillStyle = "#fff8e1"; rr(ctx, x + s * 0.18, y + s * 0.50, s * 0.64, s * 0.34, 4); ctx.fill();
  ctx.strokeStyle = "#e63946"; ctx.lineWidth = Math.max(1.8, s * 0.05);
  ctx.beginPath();
  ctx.moveTo(x + s * 0.18, y + s * 0.50); ctx.lineTo(x + s * 0.50, y + s * 0.72);
  ctx.lineTo(x + s * 0.82, y + s * 0.50); ctx.stroke();
  ctx.strokeStyle = "#5b4a2f"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(x + s * 0.86, y + s * 0.06); ctx.lineTo(x + s * 0.86, y - s * 0.22); ctx.stroke();
  ctx.fillStyle = unlocked ? "#2ec4b6" : "#ffb03a";
  ctx.beginPath();
  ctx.moveTo(x + s * 0.86, y - s * 0.22);
  ctx.lineTo(x + s * 1.14, y - s * 0.15);
  ctx.lineTo(x + s * 0.86, y - s * 0.07);
  ctx.closePath(); ctx.fill();
}

function drawDog(ctx, cx, cy, s, t, i, facing) {
  const wag = Math.sin(t * 14 + i * 2) * 0.5;
  const hop = Math.abs(Math.sin(t * 9 + i)) * s * 0.06;
  ctx.save(); ctx.translate(cx, cy - hop); ctx.scale(facing || 1, 1);
  ctx.fillStyle = "rgba(120,70,0,.22)";
  ctx.beginPath(); ctx.ellipse(0, s * 0.34 + hop, s * 0.34, s * 0.09, 0, 0, Math.PI * 2); ctx.fill();
  /* tail */
  ctx.strokeStyle = "#a9713d"; ctx.lineWidth = s * 0.09; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-s * 0.30, -s * 0.05);
  ctx.quadraticCurveTo(-s * 0.48, -s * 0.28, -s * 0.42 + wag * s * 0.10, -s * 0.42); ctx.stroke();
  /* body + legs */
  ctx.fillStyle = "#c98a4b";
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.34, s * 0.25, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-s * 0.26, s * 0.16, s * 0.11, s * 0.20);
  ctx.fillRect(s * 0.14, s * 0.16, s * 0.11, s * 0.20);
  /* head, ear, snout */
  ctx.beginPath(); ctx.arc(s * 0.34, -s * 0.20, s * 0.24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#8a5a2b";
  ctx.beginPath(); ctx.ellipse(s * 0.24, -s * 0.34, s * 0.10, s * 0.20, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e8c39a";
  ctx.beginPath(); ctx.ellipse(s * 0.52, -s * 0.12, s * 0.15, s * 0.11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#333";
  ctx.beginPath(); ctx.arc(s * 0.64, -s * 0.16, s * 0.045, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.40, -s * 0.26, s * 0.045, 0, Math.PI * 2); ctx.fill();
  /* collar */
  ctx.strokeStyle = "#e63946"; ctx.lineWidth = s * 0.07;
  ctx.beginPath(); ctx.arc(s * 0.26, -s * 0.08, s * 0.17, 0.4, 2.4); ctx.stroke();
  ctx.restore();
}

function drawPostie(ctx, cx, cy, s, t, facing, boost) {
  const pedal = Math.sin(t * (boost ? 22 : 13)) * s * 0.05;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(facing || 1, 1);
  if (boost) {
    ctx.strokeStyle = "rgba(255,140,66,.75)"; ctx.lineWidth = 3; ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.55, -s * 0.10 + i * s * 0.16);
      ctx.lineTo(-s * 0.95 - (i % 2) * s * 0.18, -s * 0.10 + i * s * 0.16);
      ctx.stroke();
    }
  }
  ctx.fillStyle = "rgba(120,70,0,.22)";
  ctx.beginPath(); ctx.ellipse(0, s * 0.42, s * 0.42, s * 0.10, 0, 0, Math.PI * 2); ctx.fill();
  /* bike wheels + frame */
  ctx.strokeStyle = "#33415c"; ctx.lineWidth = Math.max(2.6, s * 0.07);
  for (const wx of [-s * 0.30, s * 0.32]) {
    ctx.beginPath(); ctx.arc(wx, s * 0.28, s * 0.17, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath(); ctx.arc(wx, s * 0.28, s * 0.045, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = "#e63946"; ctx.lineWidth = Math.max(3, s * 0.085); ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-s * 0.30, s * 0.28); ctx.lineTo(-s * 0.02, s * 0.02);
  ctx.lineTo(s * 0.32, s * 0.28); ctx.moveTo(-s * 0.02, s * 0.02);
  ctx.lineTo(s * 0.10, -s * 0.14); ctx.lineTo(s * 0.32, s * 0.28);
  ctx.stroke();
  /* legs pedalling */
  ctx.strokeStyle = "#33415c"; ctx.lineWidth = s * 0.10;
  ctx.beginPath(); ctx.moveTo(-s * 0.10, -s * 0.18); ctx.lineTo(s * 0.02, s * 0.10 + pedal); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-s * 0.10, -s * 0.18); ctx.lineTo(-s * 0.06, s * 0.12 - pedal); ctx.stroke();
  /* body: teal uniform, satchel of parcels */
  ctx.strokeStyle = "#2ec4b6"; ctx.lineWidth = s * 0.20;
  ctx.beginPath(); ctx.moveTo(-s * 0.12, -s * 0.16); ctx.lineTo(s * 0.06, -s * 0.48); ctx.stroke();
  ctx.fillStyle = "#c98a4b"; rr(ctx, -s * 0.42, -s * 0.46, s * 0.34, s * 0.30, 4); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.font = "900 " + Math.max(9, s * 0.20) + "px " + FONT;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("✉", -s * 0.25, -s * 0.30);
  /* arm to handlebar */
  ctx.strokeStyle = "#2ec4b6"; ctx.lineWidth = s * 0.09;
  ctx.beginPath(); ctx.moveTo(s * 0.04, -s * 0.44); ctx.lineTo(s * 0.30, -s * 0.20); ctx.stroke();
  /* head + cap */
  ctx.fillStyle = "#ffcf9e";
  ctx.beginPath(); ctx.arc(s * 0.12, -s * 0.66, s * 0.20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e63946";
  ctx.beginPath(); ctx.arc(s * 0.12, -s * 0.70, s * 0.21, Math.PI, 0); ctx.fill();
  ctx.fillRect(s * 0.12, -s * 0.73, s * 0.30, s * 0.07);
  ctx.fillStyle = "#333";
  ctx.beginPath(); ctx.arc(s * 0.20, -s * 0.64, s * 0.035, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

R.drawMaze = function (ctx, state, t) {
  const L = R.layout(state), s = L.cell;
  /* board frame */
  ctx.fillStyle = "rgba(160,90,0,.28)";
  rr(ctx, L.ox - 12, L.oy - 8, L.gw + 24, L.gh + 24, 20); ctx.fill();
  ctx.fillStyle = "#fffdf4";
  rr(ctx, L.ox - 12, L.oy - 14, L.gw + 24, L.gh + 24, 20); ctx.fill();

  for (let y = 0; y < state.h; y++)
    for (let x = 0; x < state.w; x++) {
      const px = L.ox + x * s, py = L.oy + y * s;
      if (state.grid[y][x] === 1) drawHouse(ctx, px, py, s, x, y);
      else drawStreet(ctx, px, py, s, x, y, state);
    }

  for (const p of state.puddles) {
    const cx = L.ox + (p.x + 0.5) * s, cy = L.oy + (p.y + 0.55) * s;
    ctx.fillStyle = "rgba(78,168,255,.55)";
    ctx.beginPath(); ctx.ellipse(cx, cy, s * 0.38, s * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.75)";
    ctx.beginPath(); ctx.ellipse(cx - s * 0.12, cy - s * 0.05, s * 0.14, s * 0.06, -0.4, 0, Math.PI * 2); ctx.fill();
  }
  for (const g of state.gates) if (!g.open) drawGate(ctx, L.ox + g.x * s, L.oy + g.y * s, s);
  state.parcels.forEach((p, i) => {
    if (!p.taken) drawParcel(ctx, L.ox + (p.x + 0.5) * s, L.oy + (p.y + 0.5) * s, s, t, i);
  });
  for (const k of state.keys)
    if (!k.taken) drawKey(ctx, L.ox + (k.x + 0.5) * s, L.oy + (k.y + 0.5) * s, s, t);
  for (const c of state.coffees) {
    if (c.taken) continue;
    const cx = L.ox + (c.x + 0.5) * s, cy = L.oy + (c.y + 0.5) * s + Math.sin(t * 3.6) * 2;
    ctx.fillStyle = "#fff"; rr(ctx, cx - s * 0.20, cy - s * 0.20, s * 0.40, s * 0.44, 5); ctx.fill();
    ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 2.4;
    rr(ctx, cx - s * 0.20, cy - s * 0.20, s * 0.40, s * 0.44, 5); ctx.stroke();
    ctx.fillStyle = "#6f4e37"; ctx.fillRect(cx - s * 0.20, cy - s * 0.20, s * 0.40, s * 0.14);
    ctx.fillStyle = "#ffb03a"; ctx.font = "900 " + Math.max(10, s * 0.30) + "px " + FONT;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("⚡", cx, cy + s * 0.08);
  }

  const unlocked = state.parcels.every(p => p.taken);
  drawPostOffice(ctx, L.ox + state.exit.x * s, L.oy + state.exit.y * s, s, t, unlocked);
  if (!unlocked) {
    const left = state.parcels.filter(p => !p.taken).length;
    const bx = L.ox + (state.exit.x + 0.5) * s, by = L.oy + state.exit.y * s - s * 0.42;
    ctx.fillStyle = "#33415c"; rr(ctx, bx - 34, by - 15, 68, 30, 15); ctx.fill();
    text(ctx, "📦 × " + left, bx, by + 1, 17, "#fff", "center", 900);
  }

  state.dogs.forEach((d, i) =>
    drawDog(ctx, L.ox + (d.px + 0.5) * s, L.oy + (d.py + 0.5) * s, s, t, i, d.facing));
  drawPostie(ctx, L.ox + (state.player.px + 0.5) * s, L.oy + (state.player.py + 0.5) * s,
             s, t, state.player.facing, state.boost > 0);

  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(L.ox + (p.x + 0.5) * s, L.oy + (p.y + 0.5) * s, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    text(ctx, f.str, L.ox + (f.x + 0.5) * s, L.oy + (f.y + 0.5) * s - (1.4 - f.life) * 34,
         24, f.color, "center", 900);
  }
  ctx.globalAlpha = 1;
  return L;
};

function chip(ctx, x, y, w, label, value, color) {
  ctx.fillStyle = "rgba(160,90,0,.22)"; rr(ctx, x, y + 4, w, 58, 16); ctx.fill();
  ctx.fillStyle = "#fffdf4"; rr(ctx, x, y, w, 58, 16); ctx.fill();
  ctx.fillStyle = color; rr(ctx, x, y, 12, 58, 6); ctx.fill();
  text(ctx, label, x + 24, y + 17, 14, "#9a7b4f", "left", 800);
  text(ctx, value, x + 24, y + 40, value.length > 13 ? 21 : 26, "#33415c", "left", 900);
}

R.fmtTime = function (sec) {
  sec = Math.max(0, Math.floor(sec));
  return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
};

R.drawHud = function (ctx, state, t) {
  const lvl = PP.LEVELS[state.level];
  /* title ribbon */
  ctx.fillStyle = "#e63946"; rr(ctx, 24, 20, 372, 66, 18); ctx.fill();
  ctx.fillStyle = "#c1272d"; rr(ctx, 24, 62, 372, 24, 12); ctx.fill();
  text(ctx, "📬 POSTAL PANIC", 44, 48, 32, "#fff", "left", 900);
  text(ctx, "Paper Town Maze", 46, 74, 16, "#ffe3e3", "left", 700);
  chip(ctx, 410, 20, 228, "DISTRICT " + (state.level + 1) + " / 8", lvl.name, "#ffb03a");
  const got = state.parcels.filter(p => p.taken).length;
  chip(ctx, 652, 20, 158, "PARCELS", "📦 " + got + " / " + state.parcels.length, "#2ec4b6");
  chip(ctx, 824, 20, 142, "TIME", "⏱ " + R.fmtTime(state.time), "#4ea8ff");
  chip(ctx, 980, 20, 142, "STEPS", "👣 " + state.steps, "#9b7bff");
  chip(ctx, 1136, 20, 120, "KEYS", "🔑 " + state.keysHeld, "#e8a100");

  /* objective banner */
  const left = state.parcels.length - got;
  const msg = left > 0
    ? "🎯 Collect " + left + " more parcel" + (left > 1 ? "s" : "") + " — then ride to the red POST office!"
    : "🎉 All parcels aboard — deliver them to the red POST office!";
  ctx.fillStyle = left > 0 ? "#33415c" : "#1d9e75";
  rr(ctx, 24, 96, 892, 30, 15); ctx.fill();
  text(ctx, msg, 470, 112, 19, "#fff", "center", 800);
};

R.drawSidePanel = function (ctx, state, t) {
  const x = 940, y = 132, w = 316;
  ctx.fillStyle = "rgba(160,90,0,.22)"; rr(ctx, x, y + 5, w, 636, 20); ctx.fill();
  ctx.fillStyle = "#fffdf4"; rr(ctx, x, y, w, 636, 20); ctx.fill();
  text(ctx, "🗺️ TOWN MAP", x + 24, y + 32, 24, "#33415c", "left", 900);
  text(ctx, "live", x + w - 24, y + 33, 15, "#1d9e75", "right", 800);

  /* minimap: explored streets bright, unknown streets faint */
  const mw = w - 48, mh = 250;
  const cell = Math.min(mw / state.w, mh / state.h);
  const ox = x + (w - cell * state.w) / 2, oy = y + 56 + (mh - cell * state.h) / 2;
  ctx.fillStyle = "#ffedb8"; rr(ctx, x + 24, y + 56, mw, mh, 14); ctx.fill();
  for (let gy = 0; gy < state.h; gy++)
    for (let gx = 0; gx < state.w; gx++) {
      const px = ox + gx * cell, py = oy + gy * cell;
      if (state.grid[gy][gx] === 1) {
        ctx.fillStyle = PP.ROOFS[Math.floor(PP.hash2(gx, gy) * PP.ROOFS.length)];
        ctx.fillRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
      } else if (state.explored[gy][gx]) {
        ctx.fillStyle = "#2ec4b6"; ctx.fillRect(px, py, cell, cell);
      } else {
        ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.fillRect(px, py, cell, cell);
      }
    }
  for (const p of state.parcels) if (!p.taken) {
    ctx.fillStyle = "#8a5a2b";
    ctx.beginPath(); ctx.arc(ox + (p.x + .5) * cell, oy + (p.y + .5) * cell, Math.max(3.4, cell * .32), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.6; ctx.stroke();
  }
  ctx.fillStyle = "#e63946";
  ctx.fillRect(ox + state.exit.x * cell - 1, oy + state.exit.y * cell - 1, cell + 2, cell + 2);
  ctx.fillStyle = "#fff"; ctx.font = "900 " + Math.max(9, cell * .8) + "px " + FONT;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("✉", ox + (state.exit.x + .5) * cell, oy + (state.exit.y + .5) * cell + 1);
  const pulse = 3 + Math.sin(t * 5) * 1.2;
  ctx.fillStyle = "#33415c";
  ctx.beginPath(); ctx.arc(ox + (state.player.px + .5) * cell, oy + (state.player.py + .5) * cell, Math.max(4.5, cell * .42), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.strokeStyle = "rgba(255,210,63,.6)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ox + (state.player.px + .5) * cell, oy + (state.player.py + .5) * cell, Math.max(4.5, cell * .42) + pulse, 0, Math.PI * 2); ctx.stroke();

  let explored = 0, streets = 0;
  for (let gy = 0; gy < state.h; gy++)
    for (let gx = 0; gx < state.w; gx++)
      if (state.grid[gy][gx] === 0) { streets++; if (state.explored[gy][gx]) explored++; }
  text(ctx, "Streets mapped: " + Math.round(explored / streets * 100) + "%", x + w / 2, y + 330, 18, "#33415c", "center", 800);

  /* legend */
  const rows = [
    ["📦", "Parcel — collect them all"],
    ["✉️", "POST office — the way out"],
    ["🔑", "Brass key opens orange fences"],
    ["🐕", "Yard dog — costs you 5 seconds"],
    ["💧", "Puddle — slows your bike"],
    ["☕", "Coffee — zoom for 4 seconds"],
  ];
  rows.forEach((row, i) => {
    const ry = y + 372 + i * 34;
    text(ctx, row[0], x + 30, ry, 21, "#33415c", "left", 700);
    text(ctx, row[1], x + 66, ry, 17, "#5b4a2f", "left", 700);
  });

  ctx.fillStyle = "#fff3da"; rr(ctx, x + 24, y + 584, w - 48, 38, 12); ctx.fill();
  text(ctx, "⌨️ Arrows / WASD · R restart · M mute", x + w / 2, y + 604, 16, "#8a6a3b", "center", 800);
};

R.drawTitle = function (ctx, state, t) {
  R.drawMaze(ctx, state, t);
  ctx.fillStyle = "rgba(51,65,92,.45)"; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = "rgba(160,90,0,.35)"; rr(ctx, 290, 158, 700, 484, 30); ctx.fill();
  ctx.fillStyle = "#fffdf4"; rr(ctx, 290, 150, 700, 484, 30); ctx.fill();
  ctx.fillStyle = "#e63946"; rr(ctx, 290, 150, 700, 118, 30); ctx.fill();
  ctx.fillRect(290, 228, 700, 40);
  text(ctx, "📬 POSTAL PANIC", 640, 202, 58, "#fff", "center", 900);
  text(ctx, "The Paper Town Maze", 640, 246, 24, "#ffe3e3", "center", 700);
  const lines = [
    "🚲  Ride the postie bike through 8 paper-town districts.",
    "📦  Grab every parcel hiding in the dead ends.",
    "🔑  Brass keys open orange fences. Dogs cost you time.",
    "✉️  Deliver it all to the red POST office — fast!",
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 322 + i * 44, 23, "#33415c", "center", 700));
  const bob = Math.sin(t * 3.4) * 4;
  ctx.fillStyle = "#1d9e75"; rr(ctx, 490, 508 + bob, 300, 64, 32); ctx.fill();
  text(ctx, "▶  START ROUND", 640, 541 + bob, 28, "#fff", "center", 900);
  text(ctx, "Arrows / WASD to ride · swipe on touch", 640, 606, 18, "#9a7b4f", "center", 700);
};

R.drawFinish = function (ctx, state, t) {
  R.drawMaze(ctx, state, t);
  ctx.fillStyle = "rgba(51,65,92,.45)"; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = "#fffdf4"; rr(ctx, 340, 150, 600, 500, 30); ctx.fill();
  const last = state.level >= PP.LEVELS.length - 1;
  text(ctx, last ? "🏆 GRAND ROUND DONE!" : "🎉 DELIVERED!", 640, 216, 46, "#e63946", "center", 900);
  text(ctx, PP.LEVELS[state.level].name + " complete", 640, 258, 22, "#9a7b4f", "center", 700);
  for (let i = 0; i < 3; i++) {
    const on = i < state.lastStars;
    const pop = on ? 1 + Math.max(0, Math.sin(t * 4 - i * 0.7)) * 0.12 : 1;
    ctx.save(); ctx.translate(560 + i * 80, 330); ctx.scale(pop, pop);
    text(ctx, "★", 0, 0, 72, on ? "#ffb03a" : "#e5d9bd", "center", 900);
    ctx.restore();
  }
  const rows = [
    ["⏱ Time", R.fmtTime(state.time) + "  (par " + R.fmtTime(PP.LEVELS[state.level].par) + ")"],
    ["👣 Steps", String(state.steps)],
    ["📦 Parcels", state.parcels.length + " / " + state.parcels.length],
    ["⭐ Score", String(state.score)],
  ];
  rows.forEach((row, i) => {
    text(ctx, row[0], 470, 410 + i * 42, 23, "#5b4a2f", "left", 700);
    text(ctx, row[1], 810, 410 + i * 42, 23, "#33415c", "right", 900);
  });
  const bob = Math.sin(t * 3.4) * 4;
  ctx.fillStyle = "#1d9e75"; rr(ctx, 470, 584 + bob, 340, 58, 29); ctx.fill();
  text(ctx, last ? "▶  RIDE AGAIN" : "▶  NEXT DISTRICT", 640, 614 + bob, 26, "#fff", "center", 900);
};
