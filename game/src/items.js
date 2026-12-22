// Item boxes, comeback odds, and the four items. Every hit is readable
// before it lands: the seeker spark glows and homes, the slick barrel
// sits dark and glossy, the bubble shield is a visible ring — and a
// shield pop or a spin always announces itself in the event feed.
import { ITEM_ODDS } from './config.js';
import { BOOST_PADS } from './track.js';

export function rollItem(position, rng) {
  const names = Object.keys(ITEM_ODDS);
  let total = 0;
  for (const n of names) total += ITEM_ODDS[n][position - 1];
  let roll = rng() * total;
  for (const n of names) {
    roll -= ITEM_ODDS[n][position - 1];
    if (roll <= 0) return n;
  }
  return 'turbo';
}

export function updatePickups(state, dt) {
  for (const box of state.boxes) {
    if (box.taken > 0) { box.taken -= dt; continue; }
    for (const kart of state.karts) {
      if (kart.item || kart.roulette > 0 || kart.finished) continue;
      if (Math.hypot(box.x - kart.x, box.y - kart.y) < 42) {
        box.taken = 6;
        kart.roulette = 0.75;
        kart.pendingItem = rollItem(kart.position, state.rng);
        burst(state, box.x, box.y, '#57d7ff', 14);
        if (kart.isPlayer) state.events.push({ type: 'pickup', kart });
        break;
      }
    }
  }
  for (const kart of state.karts) {
    if (kart.roulette > 0) {
      kart.roulette -= dt;
      if (kart.roulette <= 0) {
        kart.item = kart.pendingItem;
        kart.itemCooldown = 2.4 + state.rng() * 3.6;
        if (kart.isPlayer) state.events.push({ type: 'itemReady', kart, item: kart.item });
      }
    }
  }
  for (const pad of BOOST_PADS) {
    for (const kart of state.karts) {
      if (kart.padCooldown > 0 || kart.spinTime > 0) continue;
      if (Math.hypot(pad.x - kart.x, pad.y - kart.y) < 58) {
        kart.padCooldown = 1.4;
        kart.boostTime = Math.max(kart.boostTime, 0.8);
        kart.boostPower = 1.04;
        burst(state, kart.x, kart.y, '#ffd21f', 10);
        if (kart.isPlayer) state.events.push({ type: 'boostPad', kart });
      }
    }
  }
}

export function useItem(state, kart) {
  if (!kart.item || kart.spinTime > 0) return false;
  const item = kart.item;
  kart.item = null;
  if (item === 'turbo') {
    kart.boostTime = Math.max(kart.boostTime, 1.25);
    kart.boostPower = 1.1;
    burst(state, kart.x, kart.y, '#ff7a1a', 18);
  } else if (item === 'shield') {
    kart.shieldTime = 9;
    burst(state, kart.x, kart.y, '#57d7ff', 14);
  } else if (item === 'slick') {
    const back = kart.angle + Math.PI;
    state.oils.push({
      x: kart.x + Math.cos(back) * 52, y: kart.y + Math.sin(back) * 52,
      life: 22, owner: kart.id, armTime: 0.8,
    });
  } else if (item === 'seeker') {
    const ahead = state.karts
      .filter((k) => k !== kart && !k.finished && k.progress > kart.progress - 6)
      .sort((a, b) => a.progress - b.progress)[0]
      || state.karts.filter((k) => k !== kart).sort((a, b) => b.progress - a.progress)[0];
    state.seekers.push({
      x: kart.x + Math.cos(kart.angle) * 44, y: kart.y + Math.sin(kart.angle) * 44,
      vx: Math.cos(kart.angle) * 425, vy: Math.sin(kart.angle) * 425,
      target: ahead, owner: kart.id, life: 5,
    });
  }
  state.events.push({ type: 'useItem', kart, item });
  return true;
}

export function hitKart(state, kart, sourceLabel) {
  if (kart.finished || kart.spinTime > 0) return;
  if (kart.shieldTime > 0) {
    kart.shieldTime = 0;
    burst(state, kart.x, kart.y, '#57d7ff', 22);
    state.events.push({ type: 'shieldPop', kart, sourceLabel });
    return;
  }
  kart.spinTime = 1.1;
  kart.spinAngle = 0;
  kart.drifting = false;
  kart.driftCharge = 0;
  kart.boostTime = 0;
  burst(state, kart.x, kart.y, '#ffe93d', 24);
  state.events.push({ type: 'spin', kart, sourceLabel });
}

export function updateHazards(state, dt) {
  for (const oil of state.oils) {
    oil.life -= dt;
    oil.armTime -= dt;
    if (oil.armTime > 0) continue;
    for (const kart of state.karts) {
      if (kart.id === oil.owner && oil.life > 20.5) continue;
      if (Math.hypot(oil.x - kart.x, oil.y - kart.y) < 36) {
        oil.life = 0;
        hitKart(state, kart, 'SLICK BARREL');
        break;
      }
    }
  }
  state.oils = state.oils.filter((o) => o.life > 0);

  for (const s of state.seekers) {
    s.life -= dt;
    const t = s.target;
    if (t && !t.finished) {
      const want = Math.atan2(t.y - s.y, t.x - s.x);
      const cur = Math.atan2(s.vy, s.vx);
      let diff = want - cur;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const turn = Math.max(-3.4 * dt, Math.min(3.4 * dt, diff));
      const speed = Math.min(545, Math.hypot(s.vx, s.vy) + 220 * dt);
      const ang = cur + turn;
      s.vx = Math.cos(ang) * speed;
      s.vy = Math.sin(ang) * speed;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    state.particles.push({
      x: s.x, y: s.y, vx: -s.vx * 0.12, vy: -s.vy * 0.12,
      life: 0.3, maxLife: 0.3, size: 7, color: '#ffe93d', kind: 'spark',
    });
    for (const kart of state.karts) {
      if (kart.id === s.owner) continue;
      if (Math.hypot(s.x - kart.x, s.y - kart.y) < 40) {
        s.life = 0;
        hitKart(state, kart, 'SEEKER SPARK');
        break;
      }
    }
  }
  state.seekers = state.seekers.filter((s) => s.life > 0);
}

export function burst(state, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 260;
    state.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.45 + Math.random() * 0.3, maxLife: 0.7,
      size: 3 + Math.random() * 5, color, kind: 'spark',
    });
  }
}
