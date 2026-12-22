// Senja Sprint GP — race logic: grid, countdown, driving, drifting, items, rival AI,
// laps, positions and the finish. Rendering lives in render.js, art in kartArt.js.

import { RACERS, ITEM_KEYS, LAPS, MAX_SPEED, BOOST_SPEED, OFFROAD_LIMIT, ROAD, clamp, rng } from './config.js';
import { buildTrack, segmentAt } from './track.js';
import { Renderer } from './render.js';
import { SoundBox } from './audio.js';

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);
const sound = new SoundBox();
const shot = new URLSearchParams(location.search).get('shot');

const state = {
  mode: 'menu', time: 0, raceTime: 0, lapTime: 0, bestLap: null,
  countdown: 0, lastBeep: 9, position: 8, standings: [],
  track: null, racers: [], player: null,
  particles: [], floaters: [], skyOffset: 0, hillOffset: 0,
  message: '', messageT: 0, roulette: 0, rouletteKey: 'rocket',
  boostFx: 0, muted: false, finalPlace: null, cameraSeg: 0, horizonY: 360,
};
const keys = new Set();
const rand = rng(987654321);

function makeRacer(def, i) {
  return {
    def, number: i + 1, dist: 0, x: 0, speed: 0, segIndex: 0, segPct: 0,
    lap: 1, item: null, itemTimer: 0, boostT: 0, starT: 0, shield: false,
    spinT: 0, lean: 0, steerVis: 0, driftCharge: 0, drifting: false,
    offroad: false, finished: false, finishTime: null, padCd: 0, bumpCd: 0,
    phase: rand() * Math.PI * 2, targetX: 0,
  };
}

// Fresh grid: you start last of eight, with seven rivals to hunt down.
function resetRace() {
  state.track = buildTrack();
  state.racers = RACERS.map(makeRacer);
  state.player = state.racers[0];
  const slots = [1, 2, 3, 4, 5, 6, 7, 0];           // racer index per grid slot
  slots.forEach((racerIdx, slot) => {
    const r = state.racers[racerIdx];
    r.dist = -520 - Math.floor(slot / 2) * 800 - (slot % 2) * 300;
    r.x = slot % 2 === 0 ? -0.55 : 0.55;
  });
  state.raceTime = 0; state.lapTime = 0; state.bestLap = null;
  state.particles = []; state.floaters = [];
  state.message = ''; state.roulette = 0; state.finalPlace = null;
  syncSegments(); updateStandings();
}

function syncSegments() {
  const len = state.track.trackLength;
  for (const r of state.racers) {
    const wrapped = ((r.dist % len) + len) % len;
    r.segIndex = Math.floor(wrapped / ROAD.segment) % state.track.count;
    r.segPct = (wrapped % ROAD.segment) / ROAD.segment;
    r.lap = clamp(Math.floor(r.dist / len) + 1, 1, LAPS);
  }
}

function updateStandings() {
  state.standings = [...state.racers].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.dist - a.dist;
  });
  state.position = state.standings.indexOf(state.player) + 1;
}

function say(text, colour = '#ffd23f', size = 34, x = 640, y = 300) {
  state.floaters.push({ text, colour, size, x, y, life: 1.6 });
}
function banner(text) { state.message = text; state.messageT = 2.2; }
function puff(x, y, colour, n, spread = 60, size = 9, up = -40) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x: x + (rand() - 0.5) * spread, y: y + (rand() - 0.5) * 14,
      vx: (rand() - 0.5) * 130, vy: up - rand() * 70,
      size: size * (0.6 + rand() * 0.9), colour, life: 0.55 + rand() * 0.5,
      maxLife: 1.05, alpha: 0.75,
    });
  }
}
function confetti(n = 160) {
  const cols = ['#ffd23f', '#ff7ac2', '#37e0c8', '#ff8a2a', '#8a5cf6', '#fff4e0'];
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x: rand() * 1280, y: -30 - rand() * 420,
      vx: (rand() - 0.5) * 90, vy: 130 + rand() * 190,
      size: 9 + rand() * 11, colour: cols[i % cols.length],
      life: 2.6 + rand() * 1.6, maxLife: 4.2, rect: true, rot: rand() * 6.3,
    });
  }
}

function startCountdown() {
  resetRace();
  state.mode = 'countdown';
  state.countdown = 3.6;
  state.lastBeep = 9;
  sound.wake();
}

// ---- items -----------------------------------------------------------------
function drawItem(place) {
  // Comeback weighting: the further back you are, the spicier the crate.
  const table = place <= 2
    ? [['mango', 0.42], ['shield', 0.34], ['rocket', 0.18], ['star', 0.06]]
    : place <= 5
      ? [['rocket', 0.36], ['shield', 0.26], ['mango', 0.24], ['star', 0.14]]
      : [['rocket', 0.42], ['star', 0.3], ['shield', 0.16], ['mango', 0.12]];
  let roll = rand();
  for (const [key, w] of table) { if (roll < w) return key; roll -= w; }
  return 'rocket';
}

function useItem(r) {
  if (!r.item || r.spinT > 0) return;
  const key = r.item; r.item = null;
  if (key === 'rocket') {
    r.boostT = Math.max(r.boostT, 1.7);
    if (r.def.you) { say('ROCKET BOOST!', '#ff8a5c', 40); sound.boost(); }
  } else if (key === 'star') {
    r.starT = 4.6; r.boostT = Math.max(r.boostT, 4.6);
    if (r.def.you) { say('SENJA STAR!', '#ffd23f', 40); sound.boost(); }
  } else if (key === 'shield') {
    r.shield = true;
    if (r.def.you) { say('BUBBLE SHIELD!', '#5cc8ff', 36); sound.shieldUp(); }
  } else if (key === 'mango') {
    const behind = segmentAt(state.track,
      ((r.dist - 560) % state.track.trackLength + state.track.trackLength) % state.track.trackLength);
    behind.peel = { x: clamp(r.x, -0.85, 0.85), owner: r };
    if (r.def.you) say('MANGO DROPPED!', '#ffb03a', 32);
  }
}

function hitPeel(r, seg) {
  seg.peel = null;
  if (r.starT > 0) return;
  if (r.shield) {
    r.shield = false;
    if (r.def.you) { say('SHIELD SAVED YOU!', '#5cc8ff', 34); sound.shieldUp(); }
    return;
  }
  r.spinT = 1.15; r.speed *= 0.22; r.boostT = 0;
  if (r.def.you) { say('MANGO SLIP!', '#ffb03a', 40); sound.spin(); }
}

// ---- per-racer updates -------------------------------------------------------
function sharedTrackEffects(r, dt) {
  const seg = state.track.segments[r.segIndex];
  r.offroad = Math.abs(r.x) > 1;
  if (seg.peel && seg.peel.owner !== r && Math.abs(r.x - seg.peel.x) < 0.3 && r.speed > 1200) hitPeel(r, seg);
  r.padCd = Math.max(0, r.padCd - dt);
  if (seg.pad && Math.abs(r.x - seg.pad.x) < 0.37 && r.padCd === 0 && r.speed > 1500) {
    r.boostT = Math.max(r.boostT, 0.9); r.padCd = 1.2;
    if (r.def.you) { say('BOOST PAD!', '#37e0c8', 34); sound.boost(); }
  }
  for (const crate of seg.crates) {
    if (!crate.taken && !r.item && Math.abs(r.x - crate.x) < 0.36 && r.speed > 800) {
      crate.taken = true; crate.respawn = 7;
      if (r.def.you) {
        if (state.roulette <= 0) { state.roulette = 0.95; sound.pickup(); }
      } else {
        r.item = drawItem(state.standings.indexOf(r) + 1);
        r.itemTimer = 0.8 + rand() * 3.2;
      }
    }
  }
  if (!r.finished && r.dist >= LAPS * state.track.trackLength) {
    r.finished = true; r.finishTime = state.raceTime;
    if (r.def.you) finishRace();
  }
}

function updatePlayer(dt) {
  const p = state.player;
  const seg = state.track.segments[p.segIndex];
  const speedPct = p.speed / MAX_SPEED;
  const left = keys.has('ArrowLeft') || keys.has('KeyA');
  const right = keys.has('ArrowRight') || keys.has('KeyD');
  const up = keys.has('ArrowUp') || keys.has('KeyW');
  const down = keys.has('ArrowDown') || keys.has('KeyS');
  const steer = (right ? 1 : 0) - (left ? 1 : 0);
  p.steerVis += (steer - p.steerVis) * Math.min(1, dt * 9);

  if (p.spinT > 0) {
    p.spinT -= dt;
    p.speed = Math.max(0, p.speed - 5200 * dt);
    p.lean = Math.sin(state.time * 16) * 1.4;
  } else {
    const wantDrift = (keys.has('ShiftLeft') || keys.has('ShiftRight')) && steer !== 0 && p.speed > MAX_SPEED * 0.42;
    if (wantDrift) {
      p.drifting = true;
      p.driftCharge = Math.min(1.3, p.driftCharge + dt / 1.05);
      p.speed -= 620 * dt;
      puff(640 - 118 + p.steerVis * 26, 706, 'rgba(240,230,255,0.85)', 2, 26, 12, -26);
      puff(640 + 118 + p.steerVis * 26, 706, 'rgba(240,230,255,0.85)', 2, 26, 12, -26);
      if (p.driftCharge >= 1 && p.driftCharge - dt / 1.05 < 1) say('DRIFT READY!', '#ff7ac2', 30, 640, 560);
    } else {
      if (p.drifting && p.driftCharge >= 0.5) {
        p.boostT = Math.max(p.boostT, 0.65 + p.driftCharge * 0.75);
        say('DRIFT BOOST!', '#ff7ac2', 36, 640, 540);
        sound.boost();
      }
      p.drifting = false; p.driftCharge = 0;
    }
    const steerPower = (p.drifting ? 2.15 : 1.55) * clamp(speedPct * 1.6, 0, 1);
    p.x += steer * steerPower * dt;
    p.x -= seg.curve * speedPct * dt * 0.082;      // centrifugal push
    p.lean += ((steer * (p.drifting ? 1.5 : 0.85)) - p.lean) * Math.min(1, dt * 7);

    const cap = p.boostT > 0 || p.starT > 0 ? BOOST_SPEED : MAX_SPEED;
    if (up) p.speed += (p.boostT > 0 ? 6800 : 5200) * dt;
    else if (down) p.speed -= (p.speed > 300 ? 9800 : 2600) * dt;
    else p.speed -= 1350 * dt;
    if (p.offroad && p.speed > OFFROAD_LIMIT) {
      p.speed -= 6800 * dt;
      puff(640, 712, 'rgba(216,164,110,0.8)', 3, 210, 13, -60);
    }
    p.speed = clamp(p.speed, -2600, cap + (p.speed > cap ? -9000 * dt : 0));
    if (p.speed > cap) p.speed = Math.max(cap, p.speed - 9000 * dt);
  }
  p.x = clamp(p.x, -2.35, 2.35);
  p.boostT = Math.max(0, p.boostT - dt);
  p.starT = Math.max(0, p.starT - dt);
  const lapBefore = p.lap;
  p.dist += p.speed * dt;
  syncSegments();
  if (p.lap > lapBefore && !p.finished) {
    if (state.bestLap == null || state.lapTime < state.bestLap) state.bestLap = state.lapTime;
    state.lapTime = 0;
    banner(p.lap >= LAPS ? 'FINAL LAP!' : `LAP ${p.lap}`);
    sound.lap();
  }
  sharedTrackEffects(p, dt);
  if (state.roulette > 0) {
    state.roulette -= dt;
    state.rouletteKey = ITEM_KEYS[Math.floor(state.time * 11) % ITEM_KEYS.length];
    if (state.roulette <= 0 && !p.item) {
      p.item = drawItem(state.position);
      say('ITEM GET!', '#ffd23f', 30, 640, 500);
    }
  }
}

// Rival AI: follow a wandering racing line, brake for curves by temperament,
// dodge peels and each other, grab crates and fire items back at you.
function updateAI(r, dt) {
  const track = state.track;
  const ahead = track.segments[(r.segIndex + 14) % track.count];
  const far = track.segments[(r.segIndex + 30) % track.count];
  if (r.spinT > 0) {
    r.spinT -= dt;
    r.speed = Math.max(0, r.speed - 5200 * dt);
    r.lean = Math.sin(state.time * 15 + r.phase) * 1.3;
  } else {
    const curveLoad = Math.max(Math.abs(ahead.curve), Math.abs(far.curve) * 0.8);
    let target = MAX_SPEED * r.def.skill * (1 - Math.min(0.4, curveLoad * 0.042 * (2 - r.def.nerve)));
    const gap = state.player.dist - r.dist;          // gentle rubber-banding
    if (gap > 7000) target *= 1.055;
    else if (gap < -11000) target *= 0.945;
    if (r.boostT > 0 || r.starT > 0) target = BOOST_SPEED * (0.92 + r.def.skill * 0.08);
    if (Math.abs(r.x) > 1) target = Math.min(target, OFFROAD_LIMIT + 600);
    const rate = r.speed < target ? 3900 : 7200;
    r.speed += clamp(target - r.speed, -rate * dt, rate * dt);

    let line = clamp(-ahead.curve * 0.085, -0.6, 0.6)
      + Math.sin(state.time * 0.55 + r.phase) * r.def.wobble;
    for (let k = 2; k < 16; k++) {                   // peel dodge
      const seg = track.segments[(r.segIndex + k) % track.count];
      if (seg.peel && Math.abs(r.x - seg.peel.x) < 0.5) line = seg.peel.x > 0 ? -0.62 : 0.62;
    }
    for (const o of state.racers) {                  // don't rear-end anyone
      if (o === r) continue;
      const dz = o.dist - r.dist;
      if (dz > 0 && dz < 900 && Math.abs(o.x - r.x) < 0.4) {
        line = clamp(r.x + (r.x <= o.x ? -0.55 : 0.55), -0.85, 0.85);
        if (dz < 430) r.speed = Math.min(r.speed, o.speed + 500);
      }
    }
    r.targetX = line;
    r.x += clamp(line - r.x, -1.25 * dt, 1.25 * dt);
    r.x = clamp(r.x, -1.25, 1.25);
    r.lean += (clamp((line - r.x) * 2.2, -1, 1) - r.lean) * Math.min(1, dt * 5);
    if (r.item) {
      r.itemTimer -= dt;
      if (r.itemTimer <= 0) useItem(r);
    }
  }
  r.boostT = Math.max(0, r.boostT - dt);
  r.starT = Math.max(0, r.starT - dt);
  r.dist += r.speed * dt;
  syncSegments();
  sharedTrackEffects(r, dt);
}

// Kart-to-kart contact: a shove, a speed scrub, and star power spins rivals out.
function collisions() {
  const p = state.player;
  for (const r of state.racers) {
    if (r.def.you) continue;
    const dz = r.dist - p.dist;
    if (Math.abs(dz) < 400 && Math.abs(r.x - p.x) < 0.36) {
      if (p.starT > 0 && r.spinT <= 0 && !r.shield) {
        r.spinT = 1.15; r.speed *= 0.25;
        say(`${r.def.name} SPUN OUT!`, '#ffd23f', 32);
        sound.spin();
      } else if (p.bumpCd <= 0 && Math.abs(p.speed - r.speed) > 500) {
        p.bumpCd = 0.45;
        p.speed *= 0.93;
        p.x += p.x <= r.x ? -0.1 : 0.1;
        r.x += r.x < p.x ? -0.08 : 0.08;
        sound.bump();
        puff(640 + (r.x - p.x) * 300, 640, 'rgba(255,220,150,0.9)', 7, 70, 7, -90);
      }
    }
  }
  p.bumpCd = Math.max(0, p.bumpCd - 1 / 60);
}

function finishRace() {
  updateStandings();
  state.finalPlace = state.position;
  state.mode = 'finished';
  if (state.bestLap == null || state.lapTime < state.bestLap) state.bestLap = state.lapTime;
  confetti(state.finalPlace === 1 ? 240 : 110);
  sound.fanfare(state.finalPlace === 1);
  say(state.finalPlace === 1 ? 'CHAMPION OF MANGO BAY!' : `P${state.finalPlace} — SO CLOSE!`,
      '#ffd23f', 36, 640, 252);
}

// ---- main loop ---------------------------------------------------------------
function tick(dt) {
  state.time += dt;
  const p = state.player;
  const seg = state.track.segments[p.segIndex];
  const speedPct = clamp(p.speed / MAX_SPEED, 0, 1.4);
  state.skyOffset += seg.curve * speedPct * dt * 26 + (state.mode === 'menu' ? dt * 3 : 0);
  state.hillOffset += seg.curve * speedPct * dt * 12;
  state.boostFx += (((p.boostT > 0 || p.starT > 0) && p.speed > MAX_SPEED * 0.9 ? 1 : 0) - state.boostFx) * Math.min(1, dt * 5);
  state.messageT = Math.max(0, state.messageT - dt);

  for (const seg2 of state.track.segments) {
    for (const crate of seg2.crates) {
      if (crate.taken) { crate.respawn -= dt; if (crate.respawn <= 0) crate.taken = false; }
    }
  }

  if (state.mode === 'countdown') {
    state.countdown -= dt;
    const n = Math.ceil(state.countdown);
    if (n !== state.lastBeep && n >= 1 && n <= 3) { state.lastBeep = n; sound.beep(false); }
    for (const r of state.racers) r.lean = Math.sin(state.time * 9 + r.phase) * 0.05;
    if (state.countdown <= 0) {
      state.mode = 'race';
      sound.beep(true);
      banner('GO!');
      if (keys.has('KeyW') || keys.has('ArrowUp')) {
        p.boostT = 0.55;
        say('LAUNCH BOOST!', '#37e0c8', 34, 640, 520);
      }
    }
  } else if (state.mode === 'race') {
    state.raceTime += dt;
    state.lapTime += dt;
    updatePlayer(dt);
    for (const r of state.racers) if (!r.def.you) updateAI(r, dt);
    collisions();
    updateStandings();
    if ((p.boostT > 0 || p.starT > 0) && p.speed > MAX_SPEED * 0.8) {
      puff(640 - 60, 716, 'rgba(255,160,80,0.8)', 2, 30, 10, 30);
      puff(640 + 60, 716, 'rgba(255,120,60,0.8)', 2, 30, 10, 30);
    }
  } else if (state.mode === 'finished') {
    state.raceTime += dt;
    p.speed = Math.max(2600, p.speed - 1600 * dt);
    p.dist += p.speed * dt;
    p.lean *= 0.95;
    for (const r of state.racers) if (!r.def.you) updateAI(r, dt);
    syncSegments();
    updateStandings();
    if (state.finalPlace === 1 && rand() < dt * 1.4) confetti(26);
  }

  for (const pt of state.particles) {
    pt.life -= dt;
    pt.x += (pt.vx || 0) * dt;
    pt.y += (pt.vy || 0) * dt;
    if (pt.rect) { pt.rot += dt * 4; pt.vx += Math.sin(state.time * 3 + pt.rot) * 30 * dt; }
  }
  state.particles = state.particles.filter(pt => pt.life > 0);
  for (const f of state.floaters) { f.life -= dt; f.y -= 34 * dt; }
  state.floaters = state.floaters.filter(f => f.life > 0);

  sound.setEngine(clamp(p.speed / BOOST_SPEED, 0, 1),
    state.mode === 'race' || state.mode === 'countdown');
}

// Deterministic scenes for screenshots: ?shot=cover|race|item|finish
function setupShot(kind) {
  resetRace();
  const len = state.track.trackLength;
  const place = (idx, dist, x, speed = MAX_SPEED * 0.88) => {
    const r = state.racers[idx];
    r.dist = dist; r.x = x; r.speed = speed;
    return r;
  };
  if (kind === 'cover') {
    state.mode = 'menu';
  } else if (kind === 'race') {
    state.mode = 'race';
    const base = len + 200 * ROAD.segment;         // lap 2, crates just ahead
    place(0, base, -0.28).item = 'rocket';
    place(1, base + 1150, 0.3); place(2, base + 2300, -0.45);
    place(3, base + 3400, 0.55); place(4, base - 900, 0.5);
    place(5, base - 2100, -0.55); place(6, base - 3400, 0.15);
    place(7, base - 4700, -0.3);
    state.raceTime = 21.4; state.lapTime = 6.9; state.bestLap = 14.6;
    banner('');
  } else if (kind === 'item') {
    state.mode = 'race';
    const base = len + 330 * ROAD.segment;         // lantern hairpin country
    const p = place(0, base, 0.34, MAX_SPEED * 1.12);
    p.boostT = 1.4; p.shield = true; p.item = 'star'; p.lean = 0.55;
    p.steerVis = 0.55; p.driftCharge = 0.82;
    place(1, base + 950, -0.4); place(2, base + 2600, 0.45);
    place(3, base - 800, -0.62); place(4, base - 2300, 0.2);
    place(5, base - 3600, -0.2); place(6, base - 5100, 0.6);
    place(7, base - 6600, -0.5);
    state.raceTime = 29.8; state.lapTime = 13.1; state.bestLap = 14.6;
    say('ROCKET BOOST!', '#ff8a5c', 42, 640, 300);
    puff(522, 706, 'rgba(240,230,255,0.9)', 16, 40, 13, -30);
    puff(758, 706, 'rgba(240,230,255,0.9)', 16, 40, 13, -30);
    puff(580, 716, 'rgba(255,160,80,0.9)', 12, 36, 11, 26);
    puff(700, 716, 'rgba(255,120,60,0.9)', 12, 36, 11, 26);
  } else if (kind === 'finish') {
    state.mode = 'finished';
    const line = LAPS * len;
    const p = place(0, line - 2150, 0.05, MAX_SPEED * 1.05);
    p.finished = true; p.finishTime = 44.6; p.boostT = 0.8;
    const gaps = [1900, 3300, 5200, 7600, 10200, 13100, 16500];
    gaps.forEach((g, i) => {
      const r = place(i + 1, line - 2150 - g, [-0.45, 0.5, -0.2, 0.62, -0.6, 0.25, -0.35][i]);
      r.finished = true; r.finishTime = 44.6 + g / 9200;
    });
    state.raceTime = 44.6; state.lapTime = 14.9; state.bestLap = 14.2;
    state.finalPlace = 1;
    confetti(330);
    for (const pt of state.particles) { pt.y += 160 + rand() * 460; pt.size *= 1.35; }
  }
  syncSegments();
  updateStandings();
  if (kind === 'finish') state.finalPlace = 1;
}

// ---- input ---------------------------------------------------------------------
addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  sound.wake();
  if (e.code === 'Enter' && state.mode === 'menu') startCountdown();
  else if (e.code === 'Enter' && state.mode === 'finished') startCountdown();
  else if ((e.code === 'Space' || e.code === 'KeyE') && state.mode === 'race') useItem(state.player);
  else if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
  else if (e.code === 'KeyR' && state.mode !== 'menu') startCountdown();
  else if (e.code === 'KeyM') state.muted = sound.toggleMute();
});
addEventListener('keyup', (e) => keys.delete(e.code));

function togglePause() {
  if (state.mode === 'race') state.mode = 'paused';
  else if (state.mode === 'paused') state.mode = 'race';
}
canvas.addEventListener('pointerdown', (e) => {
  sound.wake();
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width * 1280;
  const y = (e.clientY - rect.top) / rect.height * 720;
  const hit = renderer.buttons.find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (!hit) return;
  if (hit.id === 'start' || hit.id === 'again' || hit.id === 'restart') startCountdown();
  else if (hit.id === 'pause' || hit.id === 'resume') togglePause();
  else if (hit.id === 'mute') state.muted = sound.toggleMute();
});

resetRace();
if (shot) setupShot(shot);
window.__senja = state;                 // handy for play-testing in devtools

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (shot) {                            // frozen arrangement, living scene
    state.time += dt;
    for (const pt of state.particles) {
      pt.life -= dt; pt.x += (pt.vx || 0) * dt; pt.y += (pt.vy || 0) * dt;
      if (pt.rect) pt.rot += dt * 4;
    }
    state.particles = state.particles.filter(pt => pt.life > 0.4);
    for (const f of state.floaters) f.life = Math.max(f.life, 1.2);
    state.boostFx = state.player.boostT > 0 ? 0.8 : 0;
  } else if (state.mode !== 'paused') {
    tick(dt);
  }
  renderer.draw(state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
