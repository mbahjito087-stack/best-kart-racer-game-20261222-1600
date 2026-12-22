// Senja Sprint GP — shared numbers: screen, road geometry, the eight racers and the item set.
// Everything the other modules need to agree on lives here so tuning happens in one place.

export const VIEW = { w: 1280, h: 720 };
export const ROAD = {
  width: 2000,          // half-width of the asphalt, world units
  segment: 200,         // length of one road slice
  rumble: 3,            // slices per red/white rumble stripe
  lanes: 3,
  draw: 86,             // slices drawn ahead of the camera
  cameraHeight: 1180,
  cameraDepth: 0.84,    // 1 / tan(fieldOfView / 2)
  fog: 4.2,             // exponential fog density toward the horizon
};
export const PLAYER_Z = ROAD.cameraHeight * ROAD.cameraDepth;
export const LAPS = 3;
export const MAX_SPEED = 9800;          // world units per second, flat out
export const BOOST_SPEED = 13600;       // rocket / star / drift-release ceiling
export const OFFROAD_LIMIT = 3300;      // sand and grass drag you down to this

// The grid. `you` is the player; the other seven are original rivals with their own
// colours, helmets and temperaments (skill = share of top speed they can hold,
// nerve = how late they brake for curves, wobble = how much their line wanders).
export const RACERS = [
  { name: 'YOU',    you: true,  body: '#ffcf3f', trim: '#e63b2e', helmet: '#fff4e0', skin: '#f2b183', skill: 1.0,  nerve: 1.0,  wobble: 0 },
  { name: 'Kala',   you: false, body: '#e63b2e', trim: '#ffd23f', helmet: '#2e2a4f', skin: '#c97b4a', skill: 0.952, nerve: 0.92, wobble: 0.10 },
  { name: 'Bima',   you: false, body: '#2ea8e0', trim: '#ffffff', helmet: '#ffb03a', skin: '#8a5a33', skill: 0.943, nerve: 0.88, wobble: 0.14 },
  { name: 'Sinta',  you: false, body: '#ff7ac2', trim: '#7a2ea0', helmet: '#ffffff', skin: '#f2c49b', skill: 0.938,  nerve: 0.95, wobble: 0.08 },
  { name: 'Raka',   you: false, body: '#37c978', trim: '#123c2a', helmet: '#ffe45e', skin: '#a06a3b', skill: 0.928,  nerve: 0.82, wobble: 0.18 },
  { name: 'Dewi',   you: false, body: '#8a5cf6', trim: '#ffd23f', helmet: '#37e0c8', skin: '#e8a878', skill: 0.923, nerve: 0.9,  wobble: 0.12 },
  { name: 'Galih',  you: false, body: '#ff8a2a', trim: '#2e2a4f', helmet: '#e63b2e', skin: '#7c4f2c', skill: 0.913, nerve: 0.8,  wobble: 0.2 },
  { name: 'Nara',   you: false, body: '#37e0c8', trim: '#e63b2e', helmet: '#fff4e0', skin: '#d99a63', skill: 0.903, nerve: 0.86, wobble: 0.15 },
];

// Items that can come out of a floating crate. Weights favour the comeback tools
// when you are behind; the draw itself lives in main.js.
export const ITEMS = {
  rocket: { label: 'ROCKET BOOST', colour: '#ff5a3c', blurb: 'a firework strapped to your kart' },
  star:   { label: 'SENJA STAR',   colour: '#ffd23f', blurb: 'fast, glowing, untouchable' },
  shield: { label: 'BUBBLE SHIELD', colour: '#5cc8ff', blurb: 'blocks one nasty surprise' },
  mango:  { label: 'MANGO PEEL',   colour: '#ffb03a', blurb: 'drop it and watch them spin' },
};
export const ITEM_KEYS = Object.keys(ITEMS);

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const overlap = (x1, w1, x2, w2, pct = 1) => {
  const half = (w1 + w2) / 2 * pct;
  return Math.abs(x1 - x2) < half;
};
// Deterministic little rng so shot mode and scenery placement are stable.
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export function fmtTime(sec) {
  if (!isFinite(sec) || sec == null) return '--:--.-';
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
export const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][((n % 100) > 10 && (n % 100) < 14) ? 0 : Math.min(n % 10, 4)] || 'th');
