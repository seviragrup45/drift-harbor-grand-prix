// Rendering: a sunset harbour island seen from above. Clear edges first
// (red-white kerbs, white lines), then colour: teal water, striped grass,
// dark asphalt, eight karts distinct by colour, items that read at speed.
import { TRACK_WIDTH, WORLD_W, WORLD_H } from './config.js';
import { SAMPLES, N, SHORTCUT, BOOST_PADS, OBSTACLES } from './track.js';

function ribbon(ctx, width, style, dash) {
  ctx.beginPath();
  SAMPLES.forEach((s, i) => { if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y); });
  ctx.closePath();
  ctx.lineWidth = width;
  ctx.strokeStyle = style;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.setLineDash(dash || []);
  ctx.stroke();
  ctx.setLineDash([]);
}

function offsetLine(ctx, off, style, width, dash) {
  ctx.beginPath();
  SAMPLES.forEach((s, i) => {
    const x = s.x + s.nx * off, y = s.y + s.ny * off;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.lineWidth = width;
  ctx.strokeStyle = style;
  ctx.setLineDash(dash || []);
  ctx.stroke();
  ctx.setLineDash([]);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawWorld(ctx, state) {
  const t = state.time;
  // Water with moving wave arcs.
  const grad = ctx.createLinearGradient(0, 0, WORLD_W, WORLD_H);
  grad.addColorStop(0, '#0b3d5c');
  grad.addColorStop(0.55, '#0e5a74');
  grad.addColorStop(1, '#08304d');
  ctx.fillStyle = grad;
  ctx.fillRect(-700, -700, WORLD_W + 1400, WORLD_H + 1400);
  ctx.strokeStyle = 'rgba(160,230,255,0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 46; i++) {
    const x = ((i * 397) % (WORLD_W + 400)) - 200 + Math.sin(t * 0.7 + i) * 14;
    const y = ((i * 271) % (WORLD_H + 300)) - 150;
    ctx.beginPath();
    ctx.arc(x, y, 26 + (i % 4) * 9, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  // Island: sand rim, then mown grass.
  ctx.fillStyle = '#e8cf96';
  ctx.beginPath();
  ctx.ellipse(1300, 850, 1290, 815, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(1300, 850, 1215, 745, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#3f9e4d';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  for (let x = -400; x < WORLD_W + 400; x += 170) {
    ctx.save();
    ctx.translate(x, 850);
    ctx.rotate(0.5);
    ctx.fillRect(-42, -1200, 84, 2400);
    ctx.restore();
  }
  ctx.restore();

  drawHarbour(ctx, t);

  // Shortcut alley under the main ribbon so its mouths tuck in cleanly.
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(SHORTCUT.ax, SHORTCUT.ay);
  ctx.lineTo(SHORTCUT.bx, SHORTCUT.by);
  ctx.lineWidth = SHORTCUT.halfWidth * 2 + 22;
  ctx.strokeStyle = '#f4f1e6';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(SHORTCUT.ax, SHORTCUT.ay);
  ctx.lineTo(SHORTCUT.bx, SHORTCUT.by);
  ctx.lineWidth = SHORTCUT.halfWidth * 2;
  ctx.strokeStyle = '#565d6e';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(SHORTCUT.ax, SHORTCUT.ay);
  ctx.lineTo(SHORTCUT.bx, SHORTCUT.by);
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(255,210,31,0.85)';
  ctx.setLineDash([26, 22]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Kerbs, asphalt, edge lines, faint racing line.
  ribbon(ctx, TRACK_WIDTH + 30, '#f4f1e6');
  ribbon(ctx, TRACK_WIDTH + 30, '#d92b3a', [46, 46]);
  ribbon(ctx, TRACK_WIDTH, '#333947');
  ribbon(ctx, TRACK_WIDTH - 14, '#3d4457');
  offsetLine(ctx, TRACK_WIDTH / 2 - 7, 'rgba(255,255,255,0.9)', 5);
  offsetLine(ctx, -TRACK_WIDTH / 2 + 7, 'rgba(255,255,255,0.9)', 5);
  offsetLine(ctx, 0, 'rgba(255,255,255,0.16)', 4, [30, 34]);

  drawStartLine(ctx);
  drawBoostPads(ctx, t);
  drawObstacles(ctx);
  drawShortcutSign(ctx, t);
  drawItemBoxes(ctx, state);
  drawOils(ctx, state);
  drawTireMarks(ctx, state);
}

function drawHarbour(ctx, t) {
  // Pit building + containers in the infield, lighthouse, grandstand.
  ctx.save();
  ctx.translate(1300, 1085);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, -218, -52, 450, 122, 14); ctx.fill();
  ctx.fillStyle = '#f2ede0';
  roundRect(ctx, -228, -64, 450, 122, 14); ctx.fill();
  ctx.fillStyle = '#173a5e';
  roundRect(ctx, -228, -64, 450, 44, 14); ctx.fill();
  ctx.fillStyle = '#ffd21f';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DRIFT HARBOR', 0, -31);
  ctx.fillStyle = '#9fd8ef';
  for (let i = 0; i < 7; i++) ctx.fillRect(-198 + i * 60, -6, 42, 34);
  ctx.restore();

  // Grandstand by the start straight: coloured seat rows, no crowd needed.
  ctx.save();
  ctx.translate(760, 1525);
  ctx.fillStyle = '#274b73';
  roundRect(ctx, -330, -58, 660, 116, 12); ctx.fill();
  const seatColors = ['#ffd21f', '#e8323f', '#2f7df6', '#22c58b', '#ff7a1a'];
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 34; i++) {
      ctx.fillStyle = seatColors[(i + row) % seatColors.length];
      ctx.fillRect(-312 + i * 19, -44 + row * 26, 13, 16);
    }
  }
  ctx.restore();

  // Lighthouse on the point, beam sweeping the water.
  ctx.save();
  ctx.translate(150, 240);
  ctx.rotate(Math.sin(t * 0.45) * 0.7 - 0.5);
  const beam = ctx.createLinearGradient(0, 0, 520, 0);
  beam.addColorStop(0, 'rgba(255,240,170,0.5)');
  beam.addColorStop(1, 'rgba(255,240,170,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(520, -64); ctx.lineTo(520, 64);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(150, 240);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#f4f1e6' : '#d92b3a';
    ctx.beginPath();
    ctx.arc(0, 0, 44 - i * 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd21f';
  ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Dock + boats bottom right (hulls only, faceless by nature).
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(2050, 1470, 430, 54);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  for (let i = 0; i < 12; i++) ctx.fillRect(2062 + i * 36, 1470, 5, 54);
  for (const [x, y, c, a] of [[2180, 1605, '#e8323f', 0.2], [2360, 1615, '#2f7df6', -0.15]]) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(a);
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(-78, 0); ctx.lineTo(60, -26); ctx.lineTo(92, 0); ctx.lineTo(60, 26); ctx.lineTo(-78, 18);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4f1e6';
    ctx.fillRect(-34, -15, 58, 30);
    ctx.restore();
  }
}

function drawStartLine(ctx) {
  const s = SAMPLES[2];
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(Math.atan2(s.ty, s.tx));
  const cell = TRACK_WIDTH / 8;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 2; c++) {
      ctx.fillStyle = (r + c) % 2 ? '#14161c' : '#ffffff';
      ctx.fillRect(-cell / 2 + c * cell / 1.4, -TRACK_WIDTH / 2 + r * cell, cell / 1.4, cell);
    }
  }
  ctx.restore();
  // Start gantry posts + banner.
  ctx.fillStyle = '#173a5e';
  ctx.fillRect(s.x - 14, s.y - TRACK_WIDTH / 2 - 66, 28, 66);
  ctx.fillRect(s.x - 14, s.y + TRACK_WIDTH / 2, 28, 66);
  ctx.save();
  ctx.translate(s.x, s.y - TRACK_WIDTH / 2 - 86);
  ctx.fillStyle = '#ffd21f';
  roundRect(ctx, -150, -26, 300, 52, 10); ctx.fill();
  ctx.fillStyle = '#14161c';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('START · FINISH', 0, 11);
  ctx.restore();
}

function drawBoostPads(ctx, t) {
  for (const pad of BOOST_PADS) {
    ctx.save();
    ctx.translate(pad.x, pad.y);
    ctx.rotate(pad.angle);
    const pulse = 0.75 + Math.sin(t * 6) * 0.25;
    ctx.fillStyle = 'rgba(20,22,28,0.75)';
    roundRect(ctx, -46, -34, 92, 68, 10); ctx.fill();
    ctx.strokeStyle = `rgba(255,210,31,${pulse})`;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    for (const off of [-22, 4, 30]) {
      ctx.beginPath();
      ctx.moveTo(off - 14, -20);
      ctx.lineTo(off + 8, 0);
      ctx.lineTo(off - 14, 20);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawObstacles(ctx) {
  for (const ob of OBSTACLES) {
    ctx.save();
    ctx.translate(ob.x, ob.y);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(5, 8, ob.r, ob.r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    if (ob.kind === 'tyres') {
      for (const [r, c] of [[34, '#22262f'], [25, '#f4f1e6'], [17, '#d92b3a'], [9, '#22262f']]) {
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      }
    } else if (ob.kind === 'crate') {
      ctx.rotate(0.4);
      ctx.fillStyle = '#b07a3a';
      roundRect(ctx, -25, -25, 50, 50, 5); ctx.fill();
      ctx.strokeStyle = '#7c5220';
      ctx.lineWidth = 5;
      ctx.strokeRect(-25, -25, 50, 50);
      ctx.beginPath();
      ctx.moveTo(-25, -25); ctx.lineTo(25, 25);
      ctx.moveTo(25, -25); ctx.lineTo(-25, 25);
      ctx.stroke();
    } else {
      ctx.rotate(ob.angle || 0);
      ctx.fillStyle = ob.color;
      roundRect(ctx, -72, -34, 144, 68, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 4;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath(); ctx.moveTo(i * 19, -34); ctx.lineTo(i * 19, 34); ctx.stroke();
      }
    }
    ctx.restore();
  }
  // Cones marking the shortcut mouth.
  for (const [x, y] of [[1590, 425], [1590, 565], [820, 440], [820, 585]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(14, 13); ctx.lineTo(-14, 13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-8, 0, 16, 6);
    ctx.restore();
  }
}

function drawShortcutSign(ctx, t) {
  ctx.save();
  ctx.translate(1635, 405);
  ctx.rotate(-0.06 + Math.sin(t * 2) * 0.015);
  ctx.fillStyle = '#5a3d1a';
  ctx.fillRect(-5, 18, 10, 52);
  ctx.fillStyle = '#ffd21f';
  roundRect(ctx, -104, -34, 208, 56, 9); ctx.fill();
  ctx.strokeStyle = '#14161c';
  ctx.lineWidth = 4;
  roundRect(ctx, -104, -34, 208, 56, 9); ctx.stroke();
  ctx.fillStyle = '#14161c';
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('◀ SHORTCUT', 0, 4);
  ctx.restore();
}

export function drawItemIcon(ctx, item, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 40;
  ctx.scale(s, s);
  if (item === 'turbo') {
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(0, -20); ctx.quadraticCurveTo(17, -2, 9, 13);
    ctx.quadraticCurveTo(4, 21, 0, 21); ctx.quadraticCurveTo(-4, 21, -9, 13);
    ctx.quadraticCurveTo(-17, -2, 0, -20); ctx.fill();
    ctx.fillStyle = '#ffd21f';
    ctx.beginPath();
    ctx.moveTo(0, -6); ctx.quadraticCurveTo(9, 4, 5, 13);
    ctx.quadraticCurveTo(0, 18, -5, 13); ctx.quadraticCurveTo(-9, 4, 0, -6); ctx.fill();
  } else if (item === 'slick') {
    ctx.fillStyle = '#22262f';
    roundRect(ctx, -13, -18, 26, 36, 6); ctx.fill();
    ctx.fillStyle = '#57d7ff';
    ctx.fillRect(-13, -7, 26, 6);
    ctx.fillRect(-13, 6, 26, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(-5, -11, 4, 7, 0.3, 0, Math.PI * 2); ctx.fill();
  } else if (item === 'seeker') {
    ctx.fillStyle = '#ffe93d';
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(6, -22); ctx.lineTo(-13, 4); ctx.lineTo(-1, 4);
    ctx.lineTo(-7, 22); ctx.lineTo(14, -5); ctx.lineTo(1, -5);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (item === 'shield') {
    ctx.strokeStyle = '#57d7ff';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(87,215,255,0.3)';
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(-6, -7, 5, 3, -0.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawItemBoxes(ctx, state) {
  for (const box of state.boxes) {
    if (box.taken > 0) continue;
    const bob = Math.sin(state.time * 3.4 + box.phase) * 5;
    ctx.save();
    ctx.translate(box.x, box.y + bob);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 26 - bob, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
    const squash = 0.82 + Math.abs(Math.sin(state.time * 2.6 + box.phase)) * 0.3;
    ctx.scale(squash, 1);
    const g = ctx.createLinearGradient(-24, -24, 24, 24);
    g.addColorStop(0, '#7fe7ff');
    g.addColorStop(0.5, '#2f9df6');
    g.addColorStop(1, '#8b46e8');
    ctx.fillStyle = g;
    roundRect(ctx, -25, -25, 50, 50, 10); ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    roundRect(ctx, -25, -25, 50, 50, 10); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 36px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', 0, 13);
    ctx.restore();
  }
}

function drawOils(ctx, state) {
  for (const oil of state.oils) {
    ctx.save();
    ctx.translate(oil.x, oil.y);
    ctx.fillStyle = 'rgba(12,13,18,0.92)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 25, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(120,200,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(-11, -8, 13, 6, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,120,200,0.4)';
    ctx.beginPath();
    ctx.ellipse(12, 7, 10, 5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawTireMarks(ctx, state) {
  ctx.strokeStyle = 'rgba(10,10,14,0.4)';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (const m of state.tireMarks) {
    ctx.globalAlpha = Math.min(1, m.life / 3);
    ctx.beginPath();
    ctx.moveTo(m.x - Math.cos(m.angle) * 9, m.y - Math.sin(m.angle) * 9);
    ctx.lineTo(m.x + Math.cos(m.angle) * 9, m.y + Math.sin(m.angle) * 9);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function drawKart(ctx, kart, state) {
  ctx.save();
  ctx.translate(kart.x, kart.y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(4, 9, 34, 22, kart.angle, 0, Math.PI * 2);
  ctx.fill();
  const spin = kart.spinTime > 0 ? kart.spinAngle : 0;
  ctx.rotate(kart.angle + spin);
  const tilt = kart.drifting ? kart.driftDir * 0.16 : 0;
  ctx.rotate(tilt);
  // Wheels with spinning spokes.
  for (const [wx, wy, big] of [[19, -21, 0], [19, 21, 0], [-19, -23, 1], [-19, 23, 1]]) {
    ctx.save();
    ctx.translate(wx, wy);
    ctx.fillStyle = '#14161c';
    roundRect(ctx, -11, -7 - big * 2, 22, 14 + big * 4, 5); ctx.fill();
    ctx.strokeStyle = '#c8ccd6';
    ctx.lineWidth = 3;
    ctx.rotate(kart.wheelSpin);
    ctx.beginPath();
    ctx.moveTo(-7, 0); ctx.lineTo(7, 0);
    ctx.moveTo(0, -6); ctx.lineTo(0, 6);
    ctx.stroke();
    ctx.restore();
  }
  // Body: nose, side pods, seat (empty — no driver, no face), spoiler.
  ctx.fillStyle = kart.color;
  ctx.beginPath();
  ctx.moveTo(36, 0);
  ctx.quadraticCurveTo(30, -17, 8, -19);
  ctx.lineTo(-24, -19);
  ctx.quadraticCurveTo(-34, -19, -34, 0);
  ctx.quadraticCurveTo(-34, 19, -24, 19);
  ctx.lineTo(8, 19);
  ctx.quadraticCurveTo(30, 17, 36, 0);
  ctx.fill();
  ctx.strokeStyle = kart.dark;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(35, 0);
  ctx.quadraticCurveTo(24, -7, 6, -8);
  ctx.lineTo(6, 8);
  ctx.quadraticCurveTo(24, 7, 35, 0);
  ctx.fill();
  ctx.fillStyle = '#1d212b';
  roundRect(ctx, -22, -13, 26, 26, 8); ctx.fill();
  ctx.fillStyle = kart.dark;
  roundRect(ctx, -18, -10, 17, 20, 6); ctx.fill();
  ctx.fillStyle = kart.color;
  roundRect(ctx, -40, -26, 11, 52, 4); ctx.fill();
  ctx.strokeStyle = kart.dark;
  ctx.strokeRect(-40, -26, 11, 52);
  // Number roundel.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(14, 0, 10.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14161c';
  ctx.font = '900 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(kart.id + 1), 14, 5);
  ctx.restore();

  if (kart.shieldTime > 0) {
    ctx.save();
    ctx.translate(kart.x, kart.y);
    ctx.strokeStyle = 'rgba(87,215,255,0.95)';
    ctx.lineWidth = 4;
    ctx.fillStyle = 'rgba(87,215,255,0.16)';
    ctx.beginPath(); ctx.arc(0, 0, 46 + Math.sin(state.time * 7) * 3, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  if (kart.spinTime > 0) {
    ctx.save();
    ctx.translate(kart.x, kart.y - 52);
    ctx.fillStyle = '#ffe93d';
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ ★ ★', 0, 0);
    ctx.restore();
  }
  // Name plate + player marker.
  ctx.save();
  ctx.translate(kart.x, kart.y - 48);
  ctx.font = '800 15px system-ui, sans-serif';
  const label = kart.isPlayer ? '▼ YOU' : kart.name;
  const w = ctx.measureText(label).width + 16;
  ctx.fillStyle = kart.isPlayer ? '#ffd21f' : 'rgba(10,14,22,0.72)';
  roundRect(ctx, -w / 2, -15, w, 22, 7); ctx.fill();
  ctx.fillStyle = kart.isPlayer ? '#14161c' : '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(label, 0, 1);
  ctx.restore();
}

export function drawSeekers(ctx, state) {
  for (const s of state.seekers) {
    ctx.save();
    ctx.translate(s.x, s.y);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 42);
    glow.addColorStop(0, 'rgba(255,233,61,0.95)');
    glow.addColorStop(1, 'rgba(255,233,61,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.fill();
    drawItemIcon(ctx, 'seeker', 0, 0, 46);
    ctx.restore();
  }
}

export function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (p.kind === 'flame' ? a : 1), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
export { roundRect };
