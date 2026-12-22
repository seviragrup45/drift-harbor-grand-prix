// HUD: position and lap huge, standings, minimap with every kart,
// item slot with its name, drift charge bar, speedometer, banners,
// countdown and the finish table. All feedback, all the time.
import { VIEW_W, VIEW_H, TOTAL_LAPS, ITEMS, CONTROLS_LINE, WORLD_W, WORLD_H } from './config.js';
import { SAMPLES, SHORTCUT } from './track.js';
import { drawItemIcon, roundRect } from './render.js';
import { driftTier } from './kart.js';
import { fmtTime, ordinal } from './random.js';

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill || 'rgba(9,14,24,0.78)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
}

export function drawHud(ctx, state) {
  const player = state.player;
  // Top-left: position + lap, the two numbers that decide the race.
  panel(ctx, 18, 16, 238, 104);
  ctx.fillStyle = '#ffd21f';
  ctx.font = '900 58px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(ordinal(player.position), 36, 78);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText('/ 8', 150, 78);
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText('LAP ' + Math.min(player.lap, TOTAL_LAPS) + '/' + TOTAL_LAPS, 36, 110);
  if (player.lap === TOTAL_LAPS && state.phase === 'race') {
    ctx.fillStyle = '#ff8a1e';
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.fillText('FINAL LAP', 150, 110);
  }

  // Top-centre: title + race clock + lap times.
  panel(ctx, VIEW_W / 2 - 215, 16, 430, 74);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillText('DRIFT HARBOR GRAND PRIX', VIEW_W / 2, 48);
  ctx.fillStyle = '#9fd8ef';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText(
    'TIME ' + fmtTime(state.raceTime) +
    '   BEST LAP ' + fmtTime(player.bestLap) +
    '   LAST ' + fmtTime(player.lastLap),
    VIEW_W / 2, 76);

  drawStandings(ctx, state);
  drawMinimap(ctx, state);
  drawItemSlot(ctx, state);
  drawSpeedAndDrift(ctx, state);

  // Controls strip.
  ctx.fillStyle = 'rgba(9,14,24,0.66)';
  ctx.fillRect(0, VIEW_H - 30, VIEW_W, 30);
  ctx.fillStyle = '#d7e6f5';
  ctx.font = '600 15.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(CONTROLS_LINE, VIEW_W / 2, VIEW_H - 9);

  if (player.wrongWay && state.phase === 'race') banner(ctx, '⚠ WRONG WAY ⚠', '#e8323f', 150);
  if (state.banner && state.banner.until > state.time) {
    banner(ctx, state.banner.text, state.banner.color, state.banner.y || 190, state.banner.size || 54);
  }
  if (state.feed && state.feed.until > state.time) {
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(9,14,24,0.8)';
    const w = ctx.measureText(state.feed.text).width + 44;
    roundRect(ctx, VIEW_W / 2 - w / 2, 104, w, 40, 12); ctx.fill();
    ctx.fillStyle = state.feed.color || '#ffffff';
    ctx.fillText(state.feed.text, VIEW_W / 2, 132);
  }
  if (state.phase === 'countdown') drawCountdown(ctx, state);
  if (state.phase === 'paused') banner(ctx, 'PAUSED — P to resume', '#ffffff', 330, 44);
  if (state.phase === 'finished') drawResults(ctx, state);
}

function banner(ctx, text, color, y, size) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 ' + (size || 54) + 'px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(9,14,24,0.9)';
  ctx.strokeText(text, VIEW_W / 2, y);
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW_W / 2, y);
  ctx.restore();
}

function drawCountdown(ctx, state) {
  const n = Math.ceil(state.countdown);
  const label = state.countdown > 0.15 ? String(Math.min(3, n)) : 'GO!';
  const frac = 1 - (state.countdown % 1);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.translate(VIEW_W / 2, 212);
  const scale = 1 + (1 - frac) * 0.35;
  ctx.scale(scale, scale);
  ctx.font = '900 104px system-ui, sans-serif';
  ctx.lineWidth = 18;
  ctx.strokeStyle = 'rgba(9,14,24,0.92)';
  ctx.strokeText(label, 0, 52);
  ctx.fillStyle = label === 'GO!' ? '#22c58b' : '#ffd21f';
  ctx.fillText(label, 0, 52);
  ctx.restore();
  banner(ctx, 'DRIFT THE CORNERS · GRAB A ? BOX · FIND THE SHORTCUT', '#ffffff', 486, 26);
}

function drawStandings(ctx, state) {
  const rows = [...state.karts].sort((a, b) => a.position - b.position);
  panel(ctx, 18, 134, 168, 8 * 27 + 16);
  ctx.textAlign = 'left';
  rows.forEach((kart, i) => {
    const y = 162 + i * 27;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(255,210,31,0.24)';
      roundRect(ctx, 26, y - 19, 152, 25, 7); ctx.fill();
    }
    ctx.fillStyle = kart.color;
    roundRect(ctx, 34, y - 15, 20, 15, 4); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText((i + 1) + '  ' + kart.name, 62, y);
    if (kart.finished) {
      ctx.fillStyle = '#22c58b';
      ctx.font = '900 14px system-ui, sans-serif';
      ctx.fillText('FIN', 140, y);
    }
  });
}

function drawMinimap(ctx, state) {
  const x = VIEW_W - 292, y = 16, w = 274, h = 196;
  panel(ctx, x, y, w, h);
  const sx = (wx) => x + 14 + (wx / WORLD_W) * (w - 28);
  const sy = (wy) => y + 14 + (wy / WORLD_H) * (h - 28);
  ctx.beginPath();
  SAMPLES.forEach((s, i) => { if (i === 0) ctx.moveTo(sx(s.x), sy(s.y)); else ctx.lineTo(sx(s.x), sy(s.y)); });
  ctx.closePath();
  ctx.lineWidth = 13;
  ctx.strokeStyle = '#3d4457';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sx(SHORTCUT.ax), sy(SHORTCUT.ay));
  ctx.lineTo(sx(SHORTCUT.bx), sy(SHORTCUT.by));
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#ffd21f';
  ctx.setLineDash([6, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sx(640) - 3, sy(1320) - 8, 6, 16);
  for (const kart of state.karts) {
    ctx.fillStyle = kart.color;
    ctx.strokeStyle = kart.isPlayer ? '#ffffff' : 'rgba(0,0,0,0.6)';
    ctx.lineWidth = kart.isPlayer ? 3.5 : 2;
    ctx.beginPath();
    ctx.arc(sx(kart.x), sy(kart.y), kart.isPlayer ? 8.5 : 6.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#9fd8ef';
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TRACK · - - shortcut', x + 14, y + h - 8);
}

function drawItemSlot(ctx, state) {
  const player = state.player;
  const x = 18, y = VIEW_H - 158;
  panel(ctx, x, y, 196, 116, player.item ? 'rgba(20,32,52,0.92)' : undefined);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fd8ef';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText('ITEM — SPACE / CLICK', x + 98, y + 24);
  if (player.roulette > 0) {
    const names = Object.keys(ITEMS);
    const shown = names[Math.floor(state.time * 14) % names.length];
    drawItemIcon(ctx, shown, x + 98, y + 66, 58);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.fillText('ROLLING…', x + 98, y + 106);
  } else if (player.item) {
    drawItemIcon(ctx, player.item, x + 98, y + 62, 62);
    ctx.fillStyle = '#ffd21f';
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillText(ITEMS[player.item].label, x + 98, y + 106);
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 7]);
    roundRect(ctx, x + 62, y + 34, 72, 58, 10); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText('?', x + 98, y + 74);
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('grab a ? box', x + 98, y + 106);
  }
  state.itemSlotRect = { x, y, w: 196, h: 116 };
}

function drawSpeedAndDrift(ctx, state) {
  const player = state.player;
  const x = VIEW_W - 262, y = VIEW_H - 158;
  panel(ctx, x, y, 244, 116);
  const kmh = Math.round(Math.abs(player.speed) * 0.38);
  ctx.textAlign = 'right';
  ctx.fillStyle = player.boostTime > 0 ? '#ff8a1e' : '#ffffff';
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText(String(kmh), x + 168, y + 58);
  ctx.fillStyle = '#9fd8ef';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText('km/h', x + 226, y + 58);
  if (player.boostTime > 0) {
    ctx.fillStyle = '#ff8a1e';
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('BOOST!', x + 18, y + 30);
  }
  // Drift charge: blue at 0.55s, orange at 1.15s, release to fire.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fd8ef';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(player.drifting ? 'RELEASE = MINI-TURBO!' : 'DRIFT (SHIFT) = MINI-TURBO', x + 18, y + 82);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x + 18, y + 90, 208, 15, 7); ctx.fill();
  const tier = driftTier(player);
  const frac = Math.min(1, player.driftCharge / 1.15);
  if (frac > 0) {
    ctx.fillStyle = tier >= 1 ? '#ff8a1e' : tier === 0 ? '#57d7ff' : '#cfe9ff';
    roundRect(ctx, x + 18, y + 90, 208 * frac, 15, 7); ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 18 + 208 * (0.55 / 1.15) - 1.5, y + 88, 3, 19);
}

function drawResults(ctx, state) {
  const rows = [...state.karts].sort((a, b) => a.position - b.position);
  const w = 540, h = 470, x = VIEW_W / 2 - w / 2 + 185, y = 108;
  panel(ctx, x, y, w, h, 'rgba(9,14,24,0.94)');
  ctx.textAlign = 'center';
  const won = state.player.position === 1;
  ctx.fillStyle = won ? '#ffd21f' : '#ffffff';
  ctx.font = '900 46px system-ui, sans-serif';
  ctx.fillText(won ? '🏆 YOU WIN!' : 'FINISH — ' + ordinal(state.player.position).toUpperCase(), x + w / 2, y + 58);
  ctx.fillStyle = '#9fd8ef';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('DRIFT HARBOR GRAND PRIX · 3 LAPS · BEST LAP ' + fmtTime(state.player.bestLap), x + w / 2, y + 88);
  rows.forEach((kart, i) => {
    const ry = y + 128 + i * 38;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(255,210,31,0.22)';
      roundRect(ctx, x + 26, ry - 27, w - 52, 36, 9); ctx.fill();
    }
    ctx.fillStyle = kart.color;
    roundRect(ctx, x + 44, ry - 21, 34, 22, 5); ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 23px system-ui, sans-serif';
    ctx.fillText(ordinal(i + 1) + '   ' + kart.name, x + 94, ry);
    ctx.textAlign = 'right';
    ctx.font = '700 21px system-ui, sans-serif';
    ctx.fillStyle = '#d7e6f5';
    ctx.fillText(kart.finishTime != null ? fmtTime(kart.finishTime) : '+' + Math.max(0, (rows[0].progress - kart.progress) * 0.055).toFixed(1) + 's', x + w - 44, ry);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd21f';
  ctx.font = '900 23px system-ui, sans-serif';
  ctx.fillText('Press R or click to race again', x + w / 2, y + h - 24);
}
