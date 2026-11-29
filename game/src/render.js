// render.js — draws the yard: a golden-hour sky, the crane and containers,
// every body with its material look, dust and sparks, zones and the aim
// guides. Canvas 2D only, no images.
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0;
  function resize(w, h) {
    W = w; H = h;
    canvas.width = Math.round(w * devicePixelRatio);
    canvas.height = Math.round(h * devicePixelRatio);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  }
  return { ctx, resize, get W() { return W; }, get H() { return H; } };
}

export function drawSky(ctx, W, H, time) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2a1650');
  g.addColorStop(0.35, '#7a3a6e');
  g.addColorStop(0.62, '#e86a3a');
  g.addColorStop(0.8, '#ffb347');
  g.addColorStop(1, '#ffd27a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Low sun, big and warm.
  const sx = W * 0.78, sy = H * 0.52;
  const sg = ctx.createRadialGradient(sx, sy, 10, sx, sy, 180);
  sg.addColorStop(0, 'rgba(255, 240, 180, 0.95)');
  sg.addColorStop(0.25, 'rgba(255, 200, 110, 0.55)');
  sg.addColorStop(1, 'rgba(255, 180, 80, 0)');
  ctx.fillStyle = sg;
  ctx.fillRect(sx - 200, sy - 200, 400, 400);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sx, sy, 42, 0, Math.PI * 2); ctx.fill();
  // Slow clouds.
  ctx.fillStyle = 'rgba(255, 220, 190, 0.28)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 340 + time * (6 + i * 2)) % (W + 300)) - 150;
    const cy = 60 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 90, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 50, cy + 6, 60, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant skyline: cranes and warehouses in silhouette.
  ctx.fillStyle = 'rgba(60, 25, 70, 0.55)';
  ctx.fillRect(0, H * 0.62, W, H * 0.38);
  ctx.fillStyle = 'rgba(40, 18, 55, 0.7)';
  for (let i = 0; i < 8; i++) {
    const bx = i * (W / 7) + 30;
    ctx.fillRect(bx, H * 0.62 - 40 - (i % 3) * 26, 70, 40 + (i % 3) * 26);
  }
}

export function drawGround(ctx, W, H, gap) {
  const groundY = H - 60;
  ctx.fillStyle = '#4a3423';
  if (gap) {
    // A real chasm: two slabs with a pit floor below the gap.
    ctx.fillRect(0, groundY, gap.x0, 60);
    ctx.fillRect(gap.x1, groundY, W - gap.x1, 60);
    ctx.fillStyle = '#3a2a1c';
    ctx.fillRect(gap.x0, H - 28, gap.x1 - gap.x0, 28);
    ctx.fillStyle = '#5d422c';
    ctx.fillRect(0, groundY, gap.x0, 8);
    ctx.fillRect(gap.x1, groundY, W - gap.x1, 8);
  } else {
    ctx.fillRect(0, groundY, W, 60);
    ctx.fillStyle = '#5d422c';
    ctx.fillRect(0, groundY, W, 8);
  }
  // Asphalt speckle.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = 0; x < W; x += 46) ctx.fillRect(x + 8, groundY + 22 + ((x * 7) % 26), 18, 3);
  ctx.fillStyle = 'rgba(255, 210, 122, 0.5)';
  if (gap) {
    ctx.fillRect(0, groundY, gap.x0, 2);
    ctx.fillRect(gap.x1, groundY, W - gap.x1, 2);
  } else {
    ctx.fillRect(0, groundY, W, 2);
  }
  return groundY;
}

export function drawBody(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  const crack = b.health < b.maxHealth * 0.5 ? 0.55 : 1;
  ctx.globalAlpha = Math.max(0.35, crack);
  if (b.shape === 'circle') {
    ctx.fillStyle = b.color;
    ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = b.stroke; ctx.stroke();
    // Material detail per shape.
    if (b.material === 'tire') {
      ctx.fillStyle = '#6a6a72';
      ctx.beginPath(); ctx.arc(0, 0, b.r * 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2b2b30';
      ctx.beginPath(); ctx.arc(0, 0, b.r * 0.2, 0, Math.PI * 2); ctx.fill();
    } else if (b.material === 'balloon') {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(-b.r * 0.3, -b.r * 0.35, b.r * 0.28, b.r * 0.18, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(60,30,40,0.6)';
      ctx.beginPath(); ctx.moveTo(0, b.r); ctx.lineTo(0, b.r + 14); ctx.stroke();
    } else if (b.material === 'barrel') {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(-b.r, -6, b.r * 2, 4);
      ctx.fillRect(-b.r, 6, b.r * 2, 4);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(-b.r * 0.3, -b.r * 0.35, b.r * 0.3, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.fillStyle = b.color;
    ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
    ctx.lineWidth = 2; ctx.strokeStyle = b.stroke;
    ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
    if (b.material === 'crate') {
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.moveTo(-b.w / 2, -b.h / 2); ctx.lineTo(b.w / 2, b.h / 2);
      ctx.moveTo(b.w / 2, -b.h / 2); ctx.lineTo(-b.w / 2, b.h / 2);
      ctx.stroke();
    } else if (b.material === 'glass') {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(-b.w / 2 + 4, -b.h / 2 + 1, b.w - 8, 2);
    } else if (b.material === 'beam' || b.material === 'plank' || b.material === 'seesaw') {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(-b.w / 2, -b.h / 2 + b.h * 0.32, b.w, 2);
      ctx.fillRect(-b.w / 2, -b.h / 2 + b.h * 0.62, b.w, 2);
    } else if (b.material === 'domino') {
      ctx.fillStyle = '#3a3a44';
      ctx.beginPath(); ctx.arc(0, -b.h / 4, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, b.h / 4, 3.5, 0, Math.PI * 2); ctx.fill();
    } else if (b.material === 'tnt') {
      ctx.fillStyle = '#f5e6c8';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('TNT', 0, 0);
    }
    if (b.label) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.label.toUpperCase().slice(0, 10), 0, -b.h / 2 - 9);
    }
  }
  ctx.restore();
}

export function drawCrane(ctx, W, H, crane) {
  // The gantry crane that carries the wrecking ball, on rails along the top.
  const railY = 92;
  ctx.strokeStyle = '#2e2138';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(0, railY); ctx.lineTo(W, railY); ctx.stroke();
  ctx.fillStyle = '#3a2a4a';
  ctx.fillRect(crane.x - 70, railY - 26, 140, 26);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('CRANE 07', crane.x, railY - 13);
  // Cable + ball.
  ctx.strokeStyle = '#1d1426';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(crane.x, railY); ctx.lineTo(crane.ball.x, crane.ball.y); ctx.stroke();
  ctx.fillStyle = '#8a7f74';
  ctx.beginPath(); ctx.arc(crane.ball.x, crane.ball.y, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d564f';
  ctx.beginPath(); ctx.arc(crane.ball.x, crane.ball.y, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.arc(crane.ball.x - 8, crane.ball.y - 9, 6, 0, Math.PI * 2); ctx.fill();
}

export function drawZone(ctx, zone) {
  ctx.save();
  ctx.fillStyle = zone.color || 'rgba(120, 255, 140, 0.18)';
  ctx.strokeStyle = zone.color ? zone.color.replace('0.18', '0.8') : 'rgba(120, 255, 140, 0.8)';
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 2;
  ctx.fillRect(zone.x - zone.w / 2, zone.y - zone.h / 2, zone.w, zone.h);
  ctx.strokeRect(zone.x - zone.w / 2, zone.y - zone.h / 2, zone.w, zone.h);
  ctx.setLineDash([]);
  if (zone.label) {
    ctx.fillStyle = '#eaffea';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText(zone.label, zone.x, zone.y - zone.h / 2 - 4);
  }
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawAim(ctx, from, to, kind) {
  ctx.save();
  ctx.strokeStyle = kind === 'bomb' ? 'rgba(255, 80, 60, 0.9)' : 'rgba(255, 210, 122, 0.9)';
  ctx.setLineDash([4, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(to.x, to.y, 8, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

export function drawBanner(ctx, W, text, sub) {
  ctx.save();
  ctx.fillStyle = 'rgba(26, 15, 46, 0.85)';
  const bw = Math.min(W - 40, 560);
  ctx.fillRect((W - bw) / 2, 120, bw, 92);
  ctx.strokeStyle = '#ffbe5a'; ctx.lineWidth = 2;
  ctx.strokeRect((W - bw) / 2, 120, bw, 92);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, W / 2, 152);
  ctx.fillStyle = '#fff7e6';
  ctx.font = '15px "Trebuchet MS", sans-serif';
  ctx.fillText(sub, W / 2, 184);
  ctx.restore();
}

