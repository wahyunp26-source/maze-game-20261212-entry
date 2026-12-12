// Tiny particle pool in tile-space coordinates: lantern dust, gem sparkle,
// portal swirl, chalk puffs and sentry embers all live here.
export function spawnParticle(pool, particle) {
  if (pool.length > 420) pool.splice(0, pool.length - 420);
  pool.push({
    x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1,
    size: 0.05, color: "#ffd98a", gravity: 0, drag: 0, swirl: 0,
    ...particle,
  });
}

export function burstSparkles(pool, x, y, color, count, speed = 1.6) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = speed * (0.35 + Math.random() * 0.85);
    spawnParticle(pool, {
      x, y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - 0.35,
      life: 0, maxLife: 0.45 + Math.random() * 0.55,
      size: 0.035 + Math.random() * 0.05,
      color, gravity: 1.4, drag: 2.2,
    });
  }
}

export function spawnLanternDust(pool, x, y) {
  spawnParticle(pool, {
    x: x + (Math.random() - 0.5) * 3.4,
    y: y + (Math.random() - 0.5) * 3.4,
    vx: (Math.random() - 0.5) * 0.14,
    vy: -0.05 - Math.random() * 0.12,
    life: 0, maxLife: 2.4 + Math.random() * 2,
    size: 0.02 + Math.random() * 0.035,
    color: "rgba(255,214,150,0.85)",
  });
}

export function spawnPortalSwirl(pool, x, y) {
  const angle = Math.random() * Math.PI * 2;
  const radius = 0.42 + Math.random() * 0.2;
  spawnParticle(pool, {
    x: x + Math.cos(angle) * radius,
    y: y + Math.sin(angle) * radius,
    vx: -Math.sin(angle) * 1.5,
    vy: Math.cos(angle) * 1.5 - 0.55,
    life: 0, maxLife: 0.8 + Math.random() * 0.5,
    size: 0.04 + Math.random() * 0.05,
    color: Math.random() < 0.5 ? "#ffd166" : "#fff3c4",
    swirl: 1,
  });
}

export function updateParticles(pool, dt) {
  for (let i = pool.length - 1; i >= 0; i--) {
    const p = pool[i];
    p.life += dt;
    if (p.life >= p.maxLife) { pool.splice(i, 1); continue; }
    if (p.drag) {
      const keep = Math.max(0, 1 - p.drag * dt);
      p.vx *= keep; p.vy *= keep;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
}

export function drawParticles(ctx, pool, camera, tileSize) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const p of pool) {
    const fade = 1 - p.life / p.maxLife;
    const sx = (p.x - camera.x) * tileSize;
    const sy = (p.y - camera.y) * tileSize;
    ctx.globalAlpha = Math.min(1, fade * 1.4);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(1, p.size * tileSize * (0.5 + fade * 0.7)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
