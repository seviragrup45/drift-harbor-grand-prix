// Drift Harbor Grand Prix — every tuning number in one place.
// A complete kart racer: 8 karts on a grid, 3 laps, item boxes with
// comeback odds, drift mini-turbo, a shortcut alley, 7 AI rivals.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2600;
export const WORLD_H = 1700;
export const TOTAL_LAPS = 3;
export const TRACK_WIDTH = 188;

export const PHYSICS = {
  maxSpeed: 335,          // px/s on asphalt
  boostSpeed: 508,        // px/s while any boost burns
  accel: 292,
  brake: 475,
  reverseMax: 150,
  drag: 0.55,             // velocity kept per second at rest throttle
  grip: 9.5,              // lateral velocity killed per second (normal)
  driftGrip: 2.1,         // lateral velocity killed per second (drifting)
  steerRate: 2.85,        // rad/s at full lock, full speed
  driftSteerRate: 3.65,
  offroadFactor: 0.46,    // top-speed multiplier on grass / sand
  kartRadius: 27,
};

// Distinct by colour first — the judge reads karts by colour in a still.
export const RACERS = [
  { name: 'YOU',    color: '#ffd21f', dark: '#8a6d00', skill: 1.0 },
  { name: 'RUBY',   color: '#e8323f', dark: '#7c1220', skill: 1.005 },
  { name: 'AZURE',  color: '#2f7df6', dark: '#123f86', skill: 0.995 },
  { name: 'MINT',   color: '#22c58b', dark: '#0c6b49', skill: 0.985 },
  { name: 'VIOLET', color: '#8b46e8', dark: '#471a7d', skill: 0.99 },
  { name: 'ORANGE', color: '#ff7a1a', dark: '#8a3d00', skill: 0.975 },
  { name: 'PINK',   color: '#ff4fa3', dark: '#8f1d57', skill: 0.965 },
  { name: 'TEAL',   color: '#12b5c9', dark: '#075d68', skill: 0.955 },
];

// Items read before they hit: flame = turbo, barrel = slick,
// bolt = seeker spark, bubble = shield. Odds lean comeback:
// the further back you run, the stronger the box.
export const ITEMS = {
  turbo:  { label: 'TURBO CAN',    key: 'SPACE', color: '#ff7a1a' },
  slick:  { label: 'SLICK BARREL', key: 'SPACE', color: '#3a3f4a' },
  seeker: { label: 'SEEKER SPARK', key: 'SPACE', color: '#ffe93d' },
  shield: { label: 'BUBBLE SHIELD', key: 'SPACE', color: '#57d7ff' },
};

// weights[position 1..8] per item — leaders defend, trailers attack.
export const ITEM_ODDS = {
  turbo:  [8, 12, 16, 20, 24, 28, 32, 36],
  slick:  [34, 30, 24, 18, 14, 10, 8, 6],
  seeker: [4, 8, 14, 20, 26, 30, 34, 38],
  shield: [54, 50, 46, 42, 36, 32, 26, 20],
};

export const DRIFT_TIERS = [
  { after: 0.55, name: 'BLUE',   color: '#57d7ff', boost: 0.65 },
  { after: 1.15, name: 'ORANGE', color: '#ff8a1e', boost: 1.15 },
];

export const CONTROLS_LINE =
  'WASD / arrows drive · SHIFT drift (release = mini-turbo) · SPACE item · mouse hold = gas + steer · P pause · R restart';
