// The circuit: one closed spline, sampled once. Everything that needs
// "where am I on the lap" — progress, off-road, AI racing line, minimap —
// reads these samples. The shortcut alley cuts the S-bend; its mouth is
// signed, its floor has boost pads, and crates make it a skill shot.
import { TRACK_WIDTH } from './config.js';

const CONTROL = [
  [620, 1320], [1150, 1345], [1700, 1305], [2080, 1120], [2205, 820],
  [2020, 555], [1650, 465], [1380, 640], [1120, 765], [880, 620],
  [760, 375], [470, 295], [275, 520], [295, 885], [430, 1165],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export const SAMPLES = [];
{
  const per = 52;
  for (let i = 0; i < CONTROL.length; i++) {
    const p0 = CONTROL[(i - 1 + CONTROL.length) % CONTROL.length];
    const p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % CONTROL.length];
    const p3 = CONTROL[(i + 2) % CONTROL.length];
    for (let j = 0; j < per; j++) {
      const [x, y] = catmull(p0, p1, p2, p3, j / per);
      SAMPLES.push({ x, y, tx: 1, ty: 0, nx: 0, ny: 1 });
    }
  }
  for (let i = 0; i < SAMPLES.length; i++) {
    const a = SAMPLES[(i - 1 + SAMPLES.length) % SAMPLES.length];
    const b = SAMPLES[(i + 1) % SAMPLES.length];
    let dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    SAMPLES[i].tx = dx; SAMPLES[i].ty = dy;
    SAMPLES[i].nx = -dy; SAMPLES[i].ny = dx;
  }
}
export const N = SAMPLES.length;
export const START_INDEX = 0; // control point 0, heading east down the straight
export const LAP_LENGTH_PX = (() => {
  let sum = 0;
  for (let i = 0; i < N; i++) {
    const a = SAMPLES[i], b = SAMPLES[(i + 1) % N];
    sum += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return sum;
})();

export function sampleAt(progress) {
  const i = ((Math.round(progress) % N) + N) % N;
  return SAMPLES[i];
}

// Nearest sample inside a window around the kart's last progress, so
// cutting across the infield cannot teleport your lap position, while
// the signed shortcut (inside the window) still pays out.
export function nearestProgress(x, y, around) {
  let best = around, bestD = Infinity;
  const base = Math.round(around);
  for (let d = -46; d <= 110; d++) {
    const i = ((base + d) % N + N) % N;
    const s = SAMPLES[i];
    const dist = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
    if (dist < bestD) { bestD = dist; best = base + d; }
  }
  return { progress: best, dist: Math.sqrt(bestD) };
}

export function nearestAnywhere(x, y) {
  let best = 0, bestD = Infinity;
  for (let i = 0; i < N; i += 2) {
    const s = SAMPLES[i];
    const dist = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
    if (dist < bestD) { bestD = dist; best = i; }
  }
  return { progress: best, dist: Math.sqrt(bestD) };
}

// Shortcut alley: straight paved cut from the S-bend entry to its exit.
export const SHORTCUT = { ax: 1565, ay: 492, bx: 845, by: 512, halfWidth: 52 };
export function distToShortcut(x, y) {
  const { ax, ay, bx, by } = SHORTCUT;
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  const px = ax + dx * t, py = ay + dy * t;
  return { dist: Math.hypot(x - px, y - py), t };
}

// Surface under a point: 'asphalt' | 'shortcut' | 'grass'
export function surfaceAt(x, y, aroundProgress) {
  const near = aroundProgress == null ? nearestAnywhere(x, y) : nearestProgress(x, y, aroundProgress);
  if (near.dist <= TRACK_WIDTH / 2) return { kind: 'asphalt', ...near };
  const cut = distToShortcut(x, y);
  if (cut.dist <= SHORTCUT.halfWidth) return { kind: 'shortcut', ...near };
  return { kind: 'grass', ...near };
}

// Item box rows across the racing line (3 abreast, respawn in items.js).
export const ITEM_ROWS = [64, 205, 338, 468, 612];
export function itemBoxSpots() {
  const spots = [];
  for (const idx of ITEM_ROWS) {
    const s = SAMPLES[idx % N];
    for (const off of [-52, 0, 52]) {
      spots.push({ x: s.x + s.nx * off, y: s.y + s.ny * off, taken: 0, phase: (idx + off) * 0.37 });
    }
  }
  return spots;
}

// Boost pads: two on the main line, two inside the shortcut, one exit.
export const BOOST_PADS = [
  { x: 1180, y: 1342, angle: 0 },
  { x: 2192, y: 700, angle: -Math.PI / 2 },
  { x: 1330, y: 499, angle: Math.PI },
  { x: 1040, y: 507, angle: Math.PI },
  { x: 585, y: 455, angle: -2.25 },
];

// Solid scenery karts bounce off: tyre stacks, crates, containers.
export const OBSTACLES = [
  { x: 1330, y: 545, r: 24, kind: 'crate' },   // shortcut slalom
  { x: 1160, y: 462, r: 24, kind: 'crate' },
  { x: 985, y: 548, r: 24, kind: 'crate' },
  { x: 2285, y: 1010, r: 34, kind: 'tyres' },
  { x: 2315, y: 640, r: 34, kind: 'tyres' },
  { x: 190, y: 700, r: 34, kind: 'tyres' },
  { x: 205, y: 1080, r: 34, kind: 'tyres' },
  { x: 760, y: 205, r: 34, kind: 'tyres' },
  { x: 1420, y: 905, r: 46, kind: 'container', color: '#2f7df6', angle: 0.4 },
  { x: 1330, y: 1010, r: 46, kind: 'container', color: '#e8323f', angle: -0.2 },
  { x: 1560, y: 985, r: 46, kind: 'container', color: '#22c58b', angle: 0.9 },
];

// Grid slots behind the start line, two abreast, player last (comeback).
export function gridSlot(slot) {
  const row = Math.floor(slot / 2);
  const col = slot % 2;
  return { x: 548 - row * 86, y: 1282 + col * 84, angle: 0.03 };
}
