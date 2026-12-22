// Kart physics and AI drivers. Velocity is a vector separate from
// heading, so a drift is real: hold SHIFT into a turn, the rear slides,
// sparks climb blue then orange, and releasing fires the mini-turbo.
// A hit spins you exactly once — one full 720° rotation, then grip.
import { PHYSICS, DRIFT_TIERS, RACERS } from './config.js';
import { SAMPLES, N, OBSTACLES, gridSlot, nearestProgress, surfaceAt, sampleAt } from './track.js';
import { clamp, angleWrap } from './random.js';

export function createKarts() {
  // Grid order: rivals front, player last — the comeback is the game.
  const order = [1, 2, 3, 4, 5, 6, 7, 0];
  return order.map((racerIdx, slot) => {
    const g = gridSlot(slot);
    const def = RACERS[racerIdx];
    return {
      id: racerIdx, name: def.name, color: def.color, dark: def.dark,
      skill: def.skill, isPlayer: racerIdx === 0,
      x: g.x, y: g.y, vx: 0, vy: 0, angle: g.angle, wheelSpin: 0,
      progress: -14 - Math.floor(slot / 2) * 11, // samples behind the line
      lap: 1, position: slot + 1, finished: false, finishTime: null,
      lapStart: 0, lastLap: null, bestLap: null, lapTimes: [],
      driftCharge: 0, drifting: false, driftDir: 0, boostTime: 0, boostPower: 1,
      spinTime: 0, spinAngle: 0, shieldTime: 0, item: null, roulette: 0,
      itemCooldown: 2 + slot, padCooldown: 0, bumpCooldown: 0,
      aiOffset: (slot % 2 ? 34 : -34), aiWobble: slot * 1.7, takesShortcut: slot % 3 === 1, aiDriftUntil: 0,
      surface: 'asphalt', speed: 0, wrongWay: false, revShake: 0,
    };
  });
}

export function driftTier(kart) {
  let tier = -1;
  DRIFT_TIERS.forEach((t, i) => { if (kart.driftCharge >= t.after) tier = i; });
  return tier;
}

function applyDrive(kart, control, dt, state) {
  const P = PHYSICS;
  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  let fSpeed = kart.vx * fx + kart.vy * fy;
  let lSpeed = -kart.vx * fy + kart.vy * fx;
  const surf = surfaceAt(kart.x, kart.y, kart.progress);
  kart.surface = surf.kind;
  const offroad = surf.kind === 'grass';
  const boosting = kart.boostTime > 0;
  let top = P.maxSpeed * (kart.isPlayer ? 1 : kart.skill * state.aiPace);
  if (offroad && !boosting) top *= P.offroadFactor;
  if (boosting) top = P.boostSpeed * kart.boostPower;

  const wantDrift = control.drift && Math.abs(control.steer) > 0.25 && fSpeed > 148 && kart.spinTime <= 0;
  if (wantDrift && !kart.drifting) { kart.drifting = true; kart.driftDir = Math.sign(control.steer); }
  if (kart.drifting) {
    if (!control.drift || fSpeed < 102) {
      const tier = driftTier(kart);
      if (tier >= 0) {
        kart.boostTime = Math.max(kart.boostTime, DRIFT_TIERS[tier].boost);
        kart.boostPower = tier === 1 ? 1.06 : 0.98;
        state.events.push({ type: 'miniturbo', kart, tier });
      }
      kart.drifting = false; kart.driftCharge = 0;
    } else {
      kart.driftCharge += dt;
      if (Math.random() < 0.9) state.particles.push(spark(kart, driftTier(kart)));
      if ((state.frame & 1) === 0) state.tireMarks.push({ x: kart.x, y: kart.y, angle: kart.angle, life: 5 });
    }
  }

  if (kart.spinTime > 0) {
    kart.spinTime -= dt;
    kart.spinAngle += dt * Math.PI * 4 / 1.1; // exactly two turns over the spin
    fSpeed *= Math.pow(0.12, dt);
    lSpeed *= Math.pow(0.12, dt);
  } else {
    const steerAuthority = clamp(Math.abs(fSpeed) / 240, 0, 1) * (fSpeed < 0 ? -1 : 1);
    const rate = kart.drifting ? P.driftSteerRate : P.steerRate;
    kart.angle += control.steer * rate * steerAuthority * dt * (kart.drifting ? 1 : clamp(1.25 - Math.abs(fSpeed) / 900, 0.72, 1.25));
    if (control.gas || boosting) fSpeed += (boosting ? P.accel * 1.9 : P.accel) * dt;
    if (control.brake) fSpeed -= (fSpeed > 12 ? P.brake : P.accel * 0.55) * dt;
    if (!control.gas && !boosting) fSpeed *= Math.pow(P.drag, dt);
    fSpeed = clamp(fSpeed, -P.reverseMax, top);
    if (offroad && !boosting) fSpeed = clamp(fSpeed, -P.reverseMax, Math.max(top, fSpeed - 420 * dt));
  }

  const grip = kart.drifting ? P.driftGrip : P.grip;
  lSpeed *= Math.exp(-grip * dt);
  const nfx = Math.cos(kart.angle), nfy = Math.sin(kart.angle);
  kart.vx = nfx * fSpeed - nfy * lSpeed;
  kart.vy = nfy * fSpeed + nfx * lSpeed;
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.speed = fSpeed;
  kart.wheelSpin += fSpeed * dt / 11;
  if (kart.boostTime > 0) {
    kart.boostTime -= dt;
    state.particles.push(flame(kart));
  }
  if (offroad && Math.abs(fSpeed) > 90 && Math.random() < 0.55) state.particles.push(dust(kart));
  kart.shieldTime = Math.max(0, kart.shieldTime - dt);
  kart.padCooldown = Math.max(0, kart.padCooldown - dt);
  kart.bumpCooldown = Math.max(0, kart.bumpCooldown - dt);

  const near = nearestProgress(kart.x, kart.y, kart.progress);
  kart.progress = near.progress;
  const tangent = sampleAt(kart.progress);
  kart.wrongWay = fSpeed > 90 && (fx * tangent.tx + fy * tangent.ty) < -0.45;
}

function spark(kart, tier) {
  const back = kart.angle + Math.PI + (Math.random() - 0.5) * 0.9;
  return {
    x: kart.x + Math.cos(back) * 24, y: kart.y + Math.sin(back) * 24,
    vx: Math.cos(back) * (90 + Math.random() * 160), vy: Math.sin(back) * (90 + Math.random() * 160),
    life: 0.34, maxLife: 0.34, size: tier >= 1 ? 5 : 4,
    color: tier >= 1 ? '#ff8a1e' : tier === 0 ? '#57d7ff' : '#e8f6ff', kind: 'spark',
  };
}
function flame(kart) {
  const back = kart.angle + Math.PI;
  return {
    x: kart.x + Math.cos(back) * 30, y: kart.y + Math.sin(back) * 30,
    vx: Math.cos(back) * 240 + (Math.random() - 0.5) * 70,
    vy: Math.sin(back) * 240 + (Math.random() - 0.5) * 70,
    life: 0.26, maxLife: 0.26, size: 13 + Math.random() * 10,
    color: Math.random() < 0.5 ? '#ff7a1a' : '#ffd21f', kind: 'flame',
  };
}
function dust(kart) {
  return {
    x: kart.x + (Math.random() - 0.5) * 34, y: kart.y + (Math.random() - 0.5) * 34,
    vx: -kart.vx * 0.25, vy: -kart.vy * 0.25, life: 0.6, maxLife: 0.6,
    size: 9 + Math.random() * 9, color: '#c9e7a8', kind: 'dust',
  };
}

// AI: chase a point on the racing line ahead, brake for curvature,
// drift the fast corners, some take the shortcut, all avoid slicks a
// little. Rubber-banding is mild and capped so skill still decides.
export function aiControl(kart, state, dt) {
  const look = 26 + Math.abs(kart.speed) * 0.055;
  let target;
  const idx = ((Math.round(kart.progress) % N) + N) % N;
  const inShortcutWindow = idx > 268 && idx < 330;
  if (kart.takesShortcut && inShortcutWindow && kart.x > 900) {
    target = { x: 845, y: 512 };
  } else {
    const s = sampleAt(kart.progress + look);
    const wobble = Math.sin(state.time * 0.35 + kart.aiWobble) * 16;
    target = { x: s.x + s.nx * (kart.aiOffset + wobble), y: s.y + s.ny * (kart.aiOffset + wobble) };
  }
  for (const oil of state.oils) {
    const d = Math.hypot(oil.x - kart.x, oil.y - kart.y);
    if (d < 130 && kart.skill > 0.97) { target.x += (kart.x - oil.x) * 0.6; target.y += (kart.y - oil.y) * 0.6; }
  }
  const want = Math.atan2(target.y - kart.y, target.x - kart.x);
  const diff = angleWrap(want - kart.angle);
  const ahead = sampleAt(kart.progress + 44);
  const here = sampleAt(kart.progress);
  const curve = Math.abs(angleWrap(Math.atan2(ahead.ty, ahead.tx) - Math.atan2(here.ty, here.tx)));
  const cornerSpeed = clamp(362 - curve * 258, 188, 362);
  // Commit to the drift: hold it long enough to charge a mini-turbo,
  // exactly what the player is taught to do, then release on the exit.
  if (Math.abs(diff) > 0.34 && kart.speed > 238 && curve > 0.5 && state.time > kart.aiDriftUntil) {
    kart.aiDriftUntil = state.time + 0.8 + (kart.id % 3) * 0.25;
  }
  return {
    steer: clamp(diff * 2.4, -1, 1),
    gas: kart.speed < cornerSpeed || Math.abs(diff) < 0.5,
    brake: kart.speed > cornerSpeed + 55 && Math.abs(diff) > 0.35,
    drift: state.time < kart.aiDriftUntil && kart.speed > 170,
  };
}

export function stepKart(kart, control, dt, state) {
  applyDrive(kart, control, dt, state);
  for (const ob of OBSTACLES) {
    const dx = kart.x - ob.x, dy = kart.y - ob.y;
    const d = Math.hypot(dx, dy), min = ob.r + PHYSICS.kartRadius - 6;
    if (d > 0.01 && d < min) {
      kart.x = ob.x + dx / d * min;
      kart.y = ob.y + dy / d * min;
      const push = (kart.vx * dx + kart.vy * dy) / d;
      if (push < 0) { kart.vx -= dx / d * push * 1.55; kart.vy -= dy / d * push * 1.55; }
      if (kart.bumpCooldown <= 0) {
        kart.bumpCooldown = 0.5;
        state.events.push({ type: 'bump', kart, x: kart.x, y: kart.y });
      }
    }
  }
}

export function collideKarts(karts, state) {
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy), min = PHYSICS.kartRadius * 2 - 8;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2, ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
        if (rel < 0) {
          a.vx += ux * rel * 0.62; a.vy += uy * rel * 0.62;
          b.vx -= ux * rel * 0.62; b.vy -= uy * rel * 0.62;
          if (a.bumpCooldown <= 0 && b.bumpCooldown <= 0) {
            a.bumpCooldown = b.bumpCooldown = 0.45;
            state.events.push({ type: 'bump', kart: a.isPlayer ? a : b, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
          }
        }
      }
    }
  }
}
export { SAMPLES };
