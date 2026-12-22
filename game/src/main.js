// Drift Harbor Grand Prix — race direction. Countdown on the grid,
// three laps against seven AI rivals, live positions from lap progress,
// final-lap and finish banners, results table, instant restart.
// Camera follows the player with look-ahead; the whole island, the
// shortcut and every rival stay readable on the minimap.
import { VIEW_W, VIEW_H, TOTAL_LAPS } from './config.js';
import { N, itemBoxSpots, sampleAt } from './track.js';
import { createKarts, stepKart, aiControl, collideKarts } from './kart.js';
import { updatePickups, updateHazards, useItem, burst } from './items.js';
import { drawWorld, drawKart, drawSeekers, drawParticles } from './render.js';
import { drawHud } from './hud.js';
import { createInput } from './input.js';
import { makeRng, clamp, fmtTime, ordinal } from './random.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

export function createState() {
  const karts = createKarts();
  return {
    karts,
    player: karts.find((k) => k.isPlayer),
    boxes: itemBoxSpots(),
    oils: [], seekers: [], particles: [], tireMarks: [], events: [],
    rng: makeRng(seed),
    phase: 'countdown', countdown: 3.4,
    time: 0, raceTime: 0, frame: 0,
    aiPace: 0.955, banner: null, feed: null,
    camera: { x: 480, y: 1310, zoom: 0.92 }, prevPlayerPosition: 8, overtakeFeedAt: 0,
    itemSlotRect: null, finishedCount: 0,
  };
}

let state = createState();
const input = createInput(canvas);

function announce(text, color, seconds, y, size) {
  state.banner = { text, color: color || '#ffd21f', until: state.time + (seconds || 2), y, size };
}
function feed(text, color) {
  state.feed = { text, color: color || '#ffffff', until: state.time + 2.4 };
}

function updatePositions() {
  const ranked = [...state.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  ranked.forEach((kart, i) => { kart.position = i + 1; });
  // Overtake feedback: every place gained announces itself, throttled
  // so a three-kart shuffle does not spam the feed.
  const now = state.player.position;
  if (state.phase === 'race' && state.raceTime > 3 && now < state.prevPlayerPosition
      && state.time - state.overtakeFeedAt > 2.5) {
    state.overtakeFeedAt = state.time;
    feed('P' + now + ' — place gained!', '#22c58b');
  }
  state.prevPlayerPosition = now;
}

function updateLaps(kart) {
  const lapFloat = kart.progress / N;
  const newLap = Math.floor(lapFloat) + 1;
  if (newLap > kart.lap && !kart.finished) {
    const lapTime = state.raceTime - kart.lapStart;
    if (kart.lap >= 1 && lapTime > 5) {
      kart.lastLap = lapTime;
      kart.lapTimes.push(lapTime);
      if (kart.bestLap == null || lapTime < kart.bestLap) kart.bestLap = lapTime;
    }
    kart.lapStart = state.raceTime;
    kart.lap = newLap;
    if (kart.isPlayer) {
      if (newLap === TOTAL_LAPS) announce('FINAL LAP!', '#ff8a1e', 2.2);
      else if (newLap < TOTAL_LAPS) feed('LAP ' + newLap + ' — ' + fmtTime(lapTime), '#9fd8ef');
    }
    // Difficulty rises: rivals find pace on laps 2 and 3.
    state.aiPace = 0.955 + 0.028 * Math.min(2, state.player.lap - 1);
  }
  if (!kart.finished && kart.progress >= N * TOTAL_LAPS) {
    kart.finished = true;
    kart.finishTime = state.raceTime;
    state.finishedCount++;
    burst(state, kart.x, kart.y, kart.color, 30);
    if (kart.isPlayer) {
      state.phase = 'finished';
      announce(kart.position === 1 ? '🏆 YOU WIN!' : 'FINISH — ' + ordinal(kart.position).toUpperCase(), '#ffd21f', 4, 150, 60);
      confetti();
      statusEl.textContent = 'Race finished. You placed ' + ordinal(kart.position) + ' of 8.';
    } else if (state.finishedCount === 1) {
      feed(kart.name + ' finished first — fight for your place!', '#ff8a1e');
    }
  }
}

function confetti() {
  const colors = ['#ffd21f', '#e8323f', '#2f7df6', '#22c58b', '#ff7a1a', '#ff4fa3'];
  for (let i = 0; i < 130; i++) {
    state.particles.push({
      x: state.player.x + (Math.random() - 0.5) * 700,
      y: state.player.y - 260 - Math.random() * 240,
      vx: (Math.random() - 0.5) * 90, vy: 120 + Math.random() * 190,
      life: 2.6, maxLife: 2.6, size: 4 + Math.random() * 5,
      color: colors[i % colors.length], kind: 'confetti',
    });
  }
}

function handleEvents() {
  for (const ev of state.events.splice(0)) {
    if (ev.type === 'miniturbo' && ev.kart.isPlayer) {
      feed(ev.tier === 1 ? 'ORANGE MINI-TURBO!' : 'MINI-TURBO!', ev.tier === 1 ? '#ff8a1e' : '#57d7ff');
    } else if (ev.type === 'itemReady') {
      feed('ITEM: ' + ev.item.toUpperCase() + ' — SPACE to use', '#ffd21f');
    } else if (ev.type === 'pickup') {
      feed('ITEM BOX!', '#57d7ff');
    } else if (ev.type === 'boostPad') {
      feed('BOOST PAD!', '#ffd21f');
    } else if (ev.type === 'spin') {
      if (ev.kart.isPlayer) announce('SPUN OUT!', '#e8323f', 1.3, 210, 48);
      else feed(ev.kart.name + ' spun out — ' + ev.sourceLabel + '!', '#ffe93d');
    } else if (ev.type === 'shieldPop') {
      feed(ev.kart.isPlayer ? 'SHIELD SAVED YOU!' : ev.kart.name + "'s shield popped!", '#57d7ff');
    } else if (ev.type === 'useItem' && !ev.kart.isPlayer && ev.item === 'seeker') {
      feed(ev.kart.name + ' fired a SEEKER SPARK!', '#ffe93d');
    } else if (ev.type === 'bump' && ev.kart.isPlayer) {
      feed('BUMP!', '#ffffff');
    }
  }
}

function step(dt) {
  state.time += dt;
  state.frame++;
  const pressed = input.poll();
  if (pressed.pause && state.phase !== 'finished') {
    state.phase = state.phase === 'paused' ? 'race' : 'paused';
  }
  if (pressed.restart && state.phase !== 'countdown') {
    state = createState();
    return;
  }
  for (const click of pressed.clicks) {
    const r = state.itemSlotRect;
    if (state.phase === 'finished') { state = createState(); return; }
    if (r && click.x >= r.x && click.x <= r.x + r.w && click.y >= r.y && click.y <= r.y + r.h) {
      useItem(state, state.player);
    }
  }
  if (state.phase === 'paused') return;

  if (state.phase === 'countdown') {
    state.countdown -= dt;
    for (const kart of state.karts) kart.revShake = Math.random() * 2 - 1;
    if (state.countdown <= 0) {
      state.phase = 'race';
      announce('GO!', '#22c58b', 1.1, 300, 110);
      statusEl.textContent = 'Race started. Three laps, eight karts.';
    }
  } else if (state.phase === 'race' || state.phase === 'finished') {
    state.raceTime += dt;
    const playerControl = {
      steer: input.steer, gas: input.gas, brake: input.brake, drift: input.drift,
    };
    if (pressed.item && state.phase === 'race') useItem(state, state.player);
    for (const kart of state.karts) {
      if (kart.finished) {
        stepKart(kart, { steer: 0, gas: false, brake: kart.speed > 24, drift: false }, dt, state);
      } else if (kart.isPlayer) {
        stepKart(kart, state.phase === 'race' ? playerControl : { steer: 0, gas: false, brake: kart.speed > 24, drift: false }, dt, state);
      } else {
        // Mild capped rubber-band: trailing rivals breathe, leaders ease.
        const gap = (state.player.progress - kart.progress) / N;
        state.aiPaceKart = clamp(1 + gap * 0.05, 0.965, 1.035);
        const pace = state.aiPace;
        state.aiPace = pace * state.aiPaceKart;
        stepKart(kart, aiControl(kart, state, dt), dt, state);
        state.aiPace = pace;
        kart.itemCooldown -= dt;
        if (kart.item && kart.itemCooldown <= 0 && (kart.position > 1 || kart.item !== 'seeker')) {
          useItem(state, kart);
        }
      }
      updateLaps(kart);
    }
    collideKarts(state.karts, state);
    updatePickups(state, dt);
    updateHazards(state, dt);
    updatePositions();
  }

  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'confetti') p.vx += Math.sin(state.time * 6 + p.y * 0.05) * 60 * dt;
    else { p.vx *= Math.exp(-2.4 * dt); p.vy *= Math.exp(-2.4 * dt); }
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const m of state.tireMarks) m.life -= dt;
  state.tireMarks = state.tireMarks.filter((m) => m.life > 0);
  if (state.tireMarks.length > 900) state.tireMarks.splice(0, state.tireMarks.length - 900);
  handleEvents();

  // Camera: follow with velocity look-ahead, ease the zoom with speed.
  const p = state.player;
  const tx = p.x + p.vx * 0.42;
  const ty = p.y + p.vy * 0.42;
  const k = 1 - Math.exp(-4.2 * dt);
  state.camera.x += (tx - state.camera.x) * k;
  state.camera.y += (ty - state.camera.y) * k;
  const targetZoom = state.phase === 'countdown' ? 0.8 : clamp(1.02 - Math.abs(p.speed) / 2600, 0.8, 1.02);
  state.camera.zoom += (targetZoom - state.camera.zoom) * (1 - Math.exp(-2 * dt));
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#08304d';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cam = state.camera;
  ctx.translate(VIEW_W / 2, VIEW_H / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  drawWorld(ctx, state);
  const sorted = [...state.karts].sort((a, b) => a.y - b.y);
  for (const kart of sorted) drawKart(ctx, kart, state);
  drawSeekers(ctx, state);
  drawParticles(ctx, state);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // Sunset vignette.
  const v = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  v.addColorStop(0, 'rgba(255,140,60,0)');
  v.addColorStop(1, 'rgba(30,10,40,0.34)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawHud(ctx, state);
}

function resize() {
  const scale = Math.min(innerWidth / VIEW_W, innerHeight / VIEW_H);
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  canvas.style.width = Math.floor(VIEW_W * scale) + 'px';
  canvas.style.height = Math.floor(VIEW_H * scale) + 'px';
}
addEventListener('resize', resize);
resize();

if (shot) {
  stageShot(state, shot);
  state.phase = shot === 'start' ? 'countdown' : shot === 'finish' ? 'finished' : 'race';
  updatePositions();
  draw();
  document.title = 'Drift Harbor Grand Prix — ' + shot;
} else {
  let last = performance.now();
  const loop = (now) => {
    const dt = clamp((now - last) / 1000, 0, 1 / 30);
    last = now;
    step(dt);
    draw();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
export { sampleAt };
