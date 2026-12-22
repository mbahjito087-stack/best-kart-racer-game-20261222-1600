// The Senja circuit: a loop of road slices built from straights, sweepers, hairpins
// and hills, dressed with palms, lamps, billboards and a grandstand at the start line.
// Item crates sit in rows across the road; boost pads reward the brave racing line.

import { ROAD, rng } from './config.js';

const easeIn = (a, b, t) => a + (b - a) * t * t;
const easeInOut = (a, b, t) => a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5);

export function buildTrack() {
  const segments = [];
  const addSegment = (curve, y) => {
    const n = segments.length;
    segments.push({
      index: n,
      curve,
      p1: { world: { x: 0, y: lastY(segments), z: n * ROAD.segment }, camera: {}, screen: {} },
      p2: { world: { x: 0, y, z: (n + 1) * ROAD.segment }, camera: {}, screen: {} },
      sprites: [], crates: [], pad: null, peel: null,
      fog: 0, clip: 0, looped: false,
      alt: Math.floor(n / ROAD.rumble) % 2 === 0,
    });
  };
  const lastY = (segs) => (segs.length === 0 ? 0 : segs[segs.length - 1].p2.world.y);

  // One stretch of road: ease the curve and the height in, hold, then ease out.
  const stretch = (enter, hold, leave, curve, y) => {
    const startY = lastY(segments);
    const total = enter + hold + leave;
    for (let n = 0; n < enter; n++) addSegment(easeIn(0, curve, n / enter), easeInOut(startY, y, n / total));
    for (let n = 0; n < hold; n++) addSegment(curve, easeInOut(startY, y, (enter + n) / total));
    for (let n = 0; n < leave; n++) addSegment(easeInOut(curve, 0, n / leave), easeInOut(startY, y, (enter + hold + n) / total));
  };
  const straight = (n) => stretch(n, n, n, 0, lastY(segments));
  const hill = (n, y) => stretch(n, n, n, 0, y);
  const bend = (n, curve, y = lastY(segments)) => stretch(n, n, n, curve, y);

  // The lap, in driving order from the start line. Senja = dusk: we start on the
  // festival straight, climb into palm sweepers, drop through the harbour esses,
  // thread the lantern hairpin and sprint home past the grandstand.
  straight(14);                 // festival straight, grandstand on the left
  bend(16, 2.2, 900);           // rising right sweeper
  hill(12, 2100);               // crest with the whole bay below
  bend(14, -3.4, 1500);         // fast left over the crest
  straight(8);
  bend(12, -5.2, 500);          // harbour esses, first flick
  bend(12, 5.6, 900);           // ...and back the other way
  hill(10, -700);               // dip under the lantern bridge
  bend(18, 3.0, 200);           // long beach curve, boost pad on the inside
  straight(10);
  bend(10, -6.4, 1200);         // lantern hairpin — drift country
  hill(12, 2600);               // climb to the lighthouse
  bend(16, 2.6, 1900);          // lighthouse sweeper
  bend(14, -2.8, 700);          // downhill left, crates on the exit
  straight(12);                 // home straight begins
  bend(12, 1.6, 0);             // gentle kink, flat out to the line
  straight(6);

  const total = segments.length;
  const trackLength = total * ROAD.segment;
  dressScenery(segments);
  placeCratesAndPads(segments);
  return { segments, trackLength, count: total, map: minimapPoints(segments) };
}

// Roadside dressing. Offsets are in road half-widths: |offset| > 1 is off the asphalt.
function dressScenery(segments) {
  const rand = rng(20261222);
  const total = segments.length;
  const put = (i, type, offset, scale = 1) =>
    segments[((i % total) + total) % total].sprites.push({ type, offset, scale });

  for (let i = 0; i < total; i += 4) {
    const side = i % 8 === 0 ? 1 : -1;
    const r = rand();
    if (r < 0.42) put(i, 'palm', side * (1.9 + rand() * 1.6), 0.85 + rand() * 0.5);
    else if (r < 0.62) put(i, 'lamp', side * 1.45, 1);
    else if (r < 0.76) put(i, 'rock', -side * (2.2 + rand() * 2), 0.7 + rand() * 0.8);
    else if (r < 0.88) put(i, 'bush', side * (1.7 + rand() * 1.2), 0.8 + rand() * 0.6);
    if (i % 36 === 12) put(i, 'billboard', (i % 72 === 12 ? -1 : 1) * 3.45, 0.8);
    if (i % 52 === 26) put(i, 'balloon', (rand() > 0.5 ? -1 : 1) * (3.4 + rand() * 2), 1);
    if (i % 24 === 6) put(i, 'flag', -1.5, 1), put(i, 'flag', 1.5, 1);
  }
  // Start-line furniture: banner arch over the road, grandstand and crowd flags.
  put(2, 'banner', 0, 1);
  put(6, 'grandstand', -4.3, 1.0);
  put(14, 'grandstand', 4.4, 0.85);
  put(0, 'flag', -1.5, 1.2); put(0, 'flag', 1.5, 1.2);
  // Lanterns crowd the hairpin and the dip so the tight bits glow.
  for (let i = 0; i < total; i++) {
    if (Math.abs(segments[i].curve) > 5.6 && i % 3 === 0) {
      put(i, 'lantern', -1.5, 1); put(i, 'lantern', 1.5, 1);
    }
  }
}

// Crate rows every ~55 slices (four across, so somebody always gets one) and boost
// pads tucked on corner insides and the home straight — the racing line pays.
function placeCratesAndPads(segments) {
  const total = segments.length;
  for (let base = 40; base < total; base += 56) {
    for (const x of [-0.66, -0.22, 0.22, 0.66]) {
      segments[base % total].crates.push({ x, taken: false, respawn: 0, spin: x * 4 });
    }
  }
  const pads = [0.30, 0.47, 0.63, 0.82, 0.94];
  for (const f of pads) {
    const i = Math.floor(total * f);
    const inside = segments[i].curve > 0 ? 0.55 : -0.55;
    segments[i].pad = { x: segments[i].curve === 0 ? 0 : inside };
    segments[(i + 1) % total].pad = { x: segments[i].pad.x };
  }
}

// Circuit outline for the minimap: a closed loop sketch whose lobes follow the
// lap's character — festival straight, harbour esses, hairpin, lighthouse climb.
// Point i sits at the same lap fraction as segment i, so kart dots track truly.
function minimapPoints(segments) {
  const pts = segments.map((seg, i) => {
    const t = (i / segments.length) * Math.PI * 2;
    const r = 1 + 0.24 * Math.sin(3 * t + 0.7) + 0.13 * Math.sin(5 * t + 2.1)
      + 0.1 * Math.cos(2 * t - 0.4);
    return { x: 0.5 + Math.cos(t - Math.PI / 2) * r * 0.36,
             y: 0.52 + Math.sin(t - Math.PI / 2) * r * 0.42 };
  });
  return pts;
}

export const segmentAt = (track, z) =>
  track.segments[Math.floor(z / ROAD.segment) % track.count];
