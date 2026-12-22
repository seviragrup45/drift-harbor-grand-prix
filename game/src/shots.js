// Staged screenshot scenes (?shot=start|drift|item|finish). Each one
// arranges the real game state — karts, items, particles, HUD values —
// and lets the normal renderer draw it. Nothing is composited.
import { N, sampleAt } from './track.js';
import { burst } from './items.js';

function place(state, name, progress, lateral, speed) {
  const kart = state.karts.find((k) => k.name === name);
  const s = sampleAt(progress);
  kart.x = s.x + s.nx * lateral;
  kart.y = s.y + s.ny * lateral;
  kart.angle = Math.atan2(s.ty, s.tx);
  kart.vx = s.tx * speed;
  kart.vy = s.ty * speed;
  kart.speed = speed;
  kart.progress = progress;
  kart.lap = Math.floor(progress / N) + 1;
  return kart;
}

export function stageShot(state, shot) {
  state.time = 42;
  if (shot === 'start') {
    // Cover: the full grid, start/finish gantry, item row ahead, lap HUD.
    state.countdown = 2.6;
    state.camera = { x: 650, y: 1252, zoom: 0.7 };
    state.raceTime = 0;
    return;
  }
  if (shot === 'drift') {
    // Lap 2, player mid-drift on the harbour sweeper, orange sparks,
    // rivals around, item boxes and a boost pad in frame.
    state.raceTime = 24.6;
    const base = N + 196;
    const player = place(state, 'YOU', base, -18, 318);
    player.angle -= 0.52;
    player.drifting = true;
    player.driftDir = -1;
    player.driftCharge = 1.28;
    player.item = 'turbo';
    player.bestLap = 16.4; player.lastLap = 16.4;
    place(state, 'RUBY', base + 30, 30, 330);
    place(state, 'AZURE', base + 17, -44, 324);
    place(state, 'MINT', base - 15, 38, 312);
    place(state, 'VIOLET', base - 27, -30, 306);
    place(state, 'ORANGE', base + 44, -8, 336).boostTime = 1;
    place(state, 'PINK', base - 42, 12, 238);
    place(state, 'TEAL', base - 56, -40, 296);
    for (let i = 0; i < 46; i++) {
      const back = player.angle + Math.PI + (i % 7 - 3) * 0.16;
      state.particles.push({
        x: player.x + Math.cos(back) * (26 + i * 1.7),
        y: player.y + Math.sin(back) * (26 + i * 1.7),
        vx: Math.cos(back) * 120, vy: Math.sin(back) * 120,
        life: 0.34, maxLife: 0.34, size: 5,
        color: i % 3 ? '#ff8a1e' : '#ffd21f', kind: 'spark',
      });
      state.tireMarks.push({
        x: player.x - Math.cos(player.angle) * i * 7,
        y: player.y - Math.sin(player.angle) * i * 7 + Math.sin(i * 0.3) * 10,
        angle: player.angle, life: 5,
      });
    }
    state.banner = { text: 'ORANGE MINI-TURBO READY!', color: '#ff8a1e', until: 999, y: 196, size: 40 };
    state.camera = { x: player.x + 90, y: player.y - 30, zoom: 0.94 };
    return;
  }
  if (shot === 'item') {
    // Final lap at the shortcut mouth: seeker spark mid-hit spinning
    // the leader, slick barrel behind, shield up on another rival.
    state.raceTime = 39.8;
    const base = N * 2 + 262;
    const player = place(state, 'YOU', base, 6, 338);
    player.boostTime = 1.2;
    player.bestLap = 15.9; player.lastLap = 16.7;
    const ruby = place(state, 'RUBY', base + 21, -20, 150);
    ruby.spinTime = 0.8;
    ruby.spinAngle = 2.4;
    place(state, 'AZURE', base + 9, 42, 328).shieldTime = 6;
    place(state, 'MINT', base - 14, -38, 316);
    place(state, 'VIOLET', base - 26, 26, 310);
    place(state, 'ORANGE', base + 36, 18, 332);
    place(state, 'PINK', base - 40, -12, 304);
    place(state, 'TEAL', base - 54, 34, 298);
    state.seekers.push({
      x: ruby.x - 30, y: ruby.y + 16, vx: 560, vy: -140,
      target: ruby, owner: 0, life: 3,
    });
    state.oils.push({ x: player.x - 120, y: player.y + 52, life: 18, owner: 3, armTime: 0 });
    burst(state, ruby.x, ruby.y, '#ffe93d', 26);
    state.banner = { text: 'FINAL LAP!', color: '#ff8a1e', until: 999, y: 196, size: 56 };
    state.feed = { text: 'SEEKER SPARK HIT RUBY!', color: '#ffe93d', until: 999 };
    state.camera = { x: player.x + 55, y: player.y + 10, zoom: 0.9 };
    return;
  }
  if (shot === 'finish') {
    // Player crosses first: confetti, finish line, full results table.
    state.raceTime = 49.6;
    const base = N * 3 + 4;
    const player = place(state, 'YOU', base, 0, 238);
    player.finished = true;
    player.finishTime = 49.6;
    player.lap = 3;
    player.bestLap = 15.6; player.lastLap = 16.1;
    const names = ['RUBY', 'AZURE', 'ORANGE', 'MINT', 'VIOLET', 'PINK', 'TEAL'];
    names.forEach((name, i) => {
      const kart = place(state, name, base - 16 - i * 15, (i % 2 ? 40 : -40), 282);
      kart.lap = 3;
      if (i < 2) { kart.finished = true; kart.finishTime = 51.3 + i * 1.7; }
    });
    const colors = ['#ffd21f', '#e8323f', '#2f7df6', '#22c58b', '#ff7a1a', '#ff4fa3'];
    for (let i = 0; i < 120; i++) {
      state.particles.push({
        x: player.x + (i * 37 % 760) - 380,
        y: player.y - 240 + (i * 53 % 380),
        vx: 0, vy: 150, life: 2.6, maxLife: 2.6,
        size: 4 + (i % 5), color: colors[i % colors.length], kind: 'confetti',
      });
    }
    state.camera = { x: player.x + 40, y: player.y - 60, zoom: 0.86 };
  }
}
