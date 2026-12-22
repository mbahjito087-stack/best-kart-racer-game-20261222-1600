// The pseudo-3D renderer: a dusk sky with parallax hills, the road projected slice
// by slice, karts and scenery sorted back-to-front, then the HUD and overlays.

import { VIEW, ROAD, PLAYER_Z, LAPS, MAX_SPEED, ITEMS, clamp, fmtTime, ordinal } from './config.js';
import { drawKart, drawCrate, drawPeel, drawItemIcon } from './kartArt.js';
import { drawScenery } from './scenery.js';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';
const SPRITE_WORLD_W = {
  palm: 920, lamp: 340, lantern: 390, rock: 1020, bush: 860,
  billboard: 1950, balloon: 1750, flag: 300, grandstand: 3500,
};

export class Renderer {
  constructor(canvas) {
    this.ctx = canvas.getContext('2d');
    this.buttons = [];
  }

  draw(s) {
    const ctx = this.ctx;
    this.buttons = [];
    this.sky(s);
    this.road(s);
    this.actors(s);
    this.particles(s);
    if (s.boostFx > 0) this.speedLines(s);
    this.hud(s);
    if (s.mode === 'menu') this.menu(s);
    if (s.mode === 'countdown') this.countdown(s);
    if (s.mode === 'paused') this.paused(s);
    if (s.mode === 'finished') this.finish(s);
    if (s.message && s.mode === 'race') this.centerMessage(s);
    // gentle vignette to seat the scene
    const v = ctx.createRadialGradient(640, 360, 420, 640, 360, 820);
    v.addColorStop(0, 'rgba(20,6,36,0)'); v.addColorStop(1, 'rgba(20,6,36,0.34)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }

  // ---- sky, sun, hills -------------------------------------------------
  sky(s) {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, 0, 0, 430);
    g.addColorStop(0, '#2a1450'); g.addColorStop(0.38, '#6d2760');
    g.addColorStop(0.66, '#c94b63'); g.addColorStop(0.88, '#ff8a4a');
    g.addColorStop(1, '#ffc46b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    // early stars up top
    ctx.fillStyle = 'rgba(255,244,220,0.8)';
    for (let i = 0; i < 46; i++) {
      const x = (i * 173 + 41) % VIEW.w, y = (i * 67 + 13) % 170;
      ctx.globalAlpha = 0.25 + ((i * 29) % 10) / 16;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    // the big low sun, banded like a festival poster
    const sunX = 640 - (s.skyOffset * 0.35 % 900), sunY = 356;
    const sg = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 210);
    sg.addColorStop(0, 'rgba(255,226,150,0.95)'); sg.addColorStop(0.5, 'rgba(255,160,80,0.55)');
    sg.addColorStop(1, 'rgba(255,120,70,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sunX, sunY, 210, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe3a1'; ctx.beginPath(); ctx.arc(sunX, sunY, 86, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(201,75,99,0.55)';
    for (let i = 0; i < 4; i++) ctx.fillRect(sunX - 88, sunY + 16 + i * 19, 176, 5 + i * 2);
    // drifting dusk clouds
    ctx.fillStyle = 'rgba(255,170,150,0.5)';
    for (let i = 0; i < 7; i++) {
      const cx = ((i * 331 + 90 - s.skyOffset * 0.12 - s.time * 4) % 1500 + 1500) % 1500 - 110;
      const cy = 58 + (i * 53) % 190, cw = 90 + (i * 47) % 130;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw, cw * 0.16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + cw * 0.4, cy + 8, cw * 0.6, cw * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    this.hills(s.hillOffset, 392, 66, '#4a2560', 0.9);
    this.hills(s.skyOffset, 420, 44, '#351a4a', 1.7);
  }
  hills(offset, baseY, amp, colour, seedK) {
    const ctx = this.ctx;
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.moveTo(0, VIEW.h);
    for (let x = 0; x <= VIEW.w; x += 16) {
      const t = (x + offset) * 0.004 * seedK;
      const y = baseY - (Math.sin(t) * 0.55 + Math.sin(t * 2.7 + 1.3) * 0.3 + Math.sin(t * 5.1) * 0.15 + 1) * amp * 0.5;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(VIEW.w, VIEW.h); ctx.closePath(); ctx.fill();
  }

  // ---- road projection ---------------------------------------------------
  project(p, cameraX, cameraY, cameraZ) {
    p.camera.x = p.world.x - cameraX;
    p.camera.y = p.world.y - cameraY;
    p.camera.z = p.world.z - cameraZ;
    p.screen.scale = ROAD.cameraDepth / Math.max(1, p.camera.z);
    p.screen.x = Math.round(VIEW.w / 2 + p.screen.scale * p.camera.x * VIEW.w / 2);
    p.screen.y = Math.round(VIEW.h / 2 - p.screen.scale * p.camera.y * VIEW.h / 2);
    p.screen.w = Math.round(p.screen.scale * ROAD.width * VIEW.w / 2);
  }

  road(s) {
    const ctx = this.ctx, track = s.track;
    // The camera trails the player's kart by PLAYER_Z; `position` is the camera.
    const camDist = s.player.dist - PLAYER_Z;
    const position = ((camDist % track.trackLength) + track.trackLength) % track.trackLength;
    const base = track.segments[Math.floor(position / ROAD.segment) % track.count];
    const basePct = (position % ROAD.segment) / ROAD.segment;
    const playerSeg = track.segments[Math.floor((position + PLAYER_Z) / ROAD.segment) % track.count];
    const playerPct = ((position + PLAYER_Z) % ROAD.segment) / ROAD.segment;
    const playerY = playerSeg.p1.world.y + (playerSeg.p2.world.y - playerSeg.p1.world.y) * playerPct;
    s.cameraSeg = base.index;
    let maxY = VIEW.h, x = 0, dx = -(base.curve * basePct);
    for (let n = 0; n < ROAD.draw; n++) {
      const seg = track.segments[(base.index + n) % track.count];
      seg.looped = seg.index < base.index;
      seg.fog = 1 - Math.exp(-((n / ROAD.draw) ** 2) * ROAD.fog);
      seg.clip = maxY;
      const camZ = position - (seg.looped ? track.trackLength : 0);
      this.project(seg.p1, s.player.x * ROAD.width - x, ROAD.cameraHeight + playerY, camZ);
      this.project(seg.p2, s.player.x * ROAD.width - x - dx, ROAD.cameraHeight + playerY, camZ);
      x += dx; dx += seg.curve;
      if (seg.p1.camera.z <= ROAD.cameraDepth || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
      this.roadSlice(s, seg);
      maxY = seg.p1.screen.y;
    }
    s.horizonY = maxY;
  }

  poly(x1, y1, x2, y2, x3, y3, x4, y4, colour) {
    const ctx = this.ctx;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
    ctx.closePath(); ctx.fill();
  }

  roadSlice(s, seg) {
    const ctx = this.ctx;
    const { p1, p2 } = seg;
    const r1 = p1.screen.w * 0.14, r2 = p2.screen.w * 0.14;   // rumble width
    const l1 = p1.screen.w * 0.022, l2 = p2.screen.w * 0.022; // lane paint
    // festival grass, warm in the dusk light
    ctx.fillStyle = seg.alt ? '#2f7d4b' : '#2a7344';
    ctx.fillRect(0, p2.screen.y, VIEW.w, p1.screen.y - p2.screen.y);
    // sandy shoulder beyond the rumble strips
    this.poly(p1.screen.x - p1.screen.w - r1 * 2.6, p1.screen.y, p1.screen.x + p1.screen.w + r1 * 2.6, p1.screen.y,
              p2.screen.x + p2.screen.w + r2 * 2.6, p2.screen.y, p2.screen.x - p2.screen.w - r2 * 2.6, p2.screen.y,
              seg.alt ? '#c98d54' : '#bf834e');
    this.poly(p1.screen.x - p1.screen.w - r1, p1.screen.y, p1.screen.x - p1.screen.w, p1.screen.y,
              p2.screen.x - p2.screen.w, p2.screen.y, p2.screen.x - p2.screen.w - r2, p2.screen.y,
              seg.alt ? '#e63b2e' : '#fff4e0');
    this.poly(p1.screen.x + p1.screen.w + r1, p1.screen.y, p1.screen.x + p1.screen.w, p1.screen.y,
              p2.screen.x + p2.screen.w, p2.screen.y, p2.screen.x + p2.screen.w + r2, p2.screen.y,
              seg.alt ? '#e63b2e' : '#fff4e0');
    this.poly(p1.screen.x - p1.screen.w, p1.screen.y, p1.screen.x + p1.screen.w, p1.screen.y,
              p2.screen.x + p2.screen.w, p2.screen.y, p2.screen.x - p2.screen.w, p2.screen.y,
              seg.alt ? '#4d4664' : '#48415e');
    // start/finish checkers across the line
    if (seg.index < 2) {
      const cols = 10;
      for (let i = 0; i < cols; i++) {
        const f1 = -1 + (i / cols) * 2, f2 = -1 + ((i + 1) / cols) * 2;
        this.poly(p1.screen.x + f1 * p1.screen.w, p1.screen.y, p1.screen.x + f2 * p1.screen.w, p1.screen.y,
                  p2.screen.x + f2 * p2.screen.w, p2.screen.y, p2.screen.x + f1 * p2.screen.w, p2.screen.y,
                  (i + seg.index) % 2 ? '#221c38' : '#fff7ea');
      }
    } else if (seg.alt) {
      for (const lane of [-1 / 3, 1 / 3]) {
        this.poly(p1.screen.x + lane * p1.screen.w - l1, p1.screen.y, p1.screen.x + lane * p1.screen.w + l1, p1.screen.y,
                  p2.screen.x + lane * p2.screen.w + l2, p2.screen.y, p2.screen.x + lane * p2.screen.w - l2, p2.screen.y,
                  'rgba(255,233,176,0.85)');
      }
    }
    // boost pad: glowing chevrons on the racing line
    if (seg.pad) {
      const px1 = p1.screen.x + seg.pad.x * p1.screen.w, px2 = p2.screen.x + seg.pad.x * p2.screen.w;
      const pw1 = p1.screen.w * 0.34, pw2 = p2.screen.w * 0.34;
      this.poly(px1 - pw1, p1.screen.y, px1 + pw1, p1.screen.y, px2 + pw2, p2.screen.y, px2 - pw2, p2.screen.y,
                'rgba(55,224,200,0.35)');
      ctx.strokeStyle = 'rgba(140,255,235,0.95)';
      ctx.lineWidth = Math.max(1, p1.screen.w * 0.03);
      ctx.beginPath();
      ctx.moveTo(px1 - pw1 * 0.7, p1.screen.y);
      ctx.lineTo((px1 + px2) / 2, (p1.screen.y + p2.screen.y) / 2);
      ctx.lineTo(px1 + pw1 * 0.7, p1.screen.y);
      ctx.stroke();
    }
    if (seg.fog > 0.02) {
      ctx.fillStyle = `rgba(255,150,105,${(seg.fog * 0.82).toFixed(3)})`;
      ctx.fillRect(0, p2.screen.y, VIEW.w, p1.screen.y - p2.screen.y);
    }
  }

  // ---- karts, crates, scenery, back to front ------------------------------
  actors(s) {
    const ctx = this.ctx, track = s.track;
    for (let n = ROAD.draw - 1; n >= 0; n--) {
      const seg = track.segments[(s.cameraSeg + n) % track.count];
      const sc = seg.p1.screen;
      if (!sc.scale || sc.y < 0) continue;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, VIEW.w, seg.clip); ctx.clip();
      for (const spr of seg.sprites) {
        const destX = sc.x + spr.offset * sc.w;
        const destW = spr.type === 'banner' ? sc.w * 2.42 : sc.w * (SPRITE_WORLD_W[spr.type] / ROAD.width) * spr.scale;
        if (destX + destW < -80 || destX - destW > VIEW.w + 80) continue;
        drawScenery(ctx, spr.type, destX, sc.y, destW, s.time, seg.index);
      }
      for (const crate of seg.crates) {
        if (crate.taken) continue;
        const w = sc.w * 0.3;
        drawCrate(ctx, sc.x + crate.x * sc.w, sc.y - w * 0.85, Math.max(6, w), s.time + crate.spin);
      }
      if (seg.peel) drawPeel(ctx, sc.x + seg.peel.x * sc.w, sc.y, Math.max(8, sc.w * 0.34));
      ctx.restore();
      // rival karts standing on this slice
      for (const r of s.racers) {
        if (r.def.you || r.segIndex !== seg.index) continue;
        const pct = r.segPct;
        const kx = sc.x + (seg.p2.screen.x - sc.x) * pct + r.x * (sc.w + (seg.p2.screen.w - sc.w) * pct);
        const ky = sc.y + (seg.p2.screen.y - sc.y) * pct;
        const kw = (sc.w + (seg.p2.screen.w - sc.w) * pct) * 0.36;
        if (kw < 7 || kx < -kw || kx > VIEW.w + kw) continue;
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, VIEW.w, seg.clip + kw * 0.1); ctx.clip();
        drawKart(ctx, kx, ky, kw, r.def, {
          number: r.number, lean: r.lean, steer: r.lean,
          boost: r.boostT > 0, flame: 0.6 + Math.abs(Math.sin(s.time * 22 + r.number)) * 0.7,
          shield: r.shield, star: r.starT > 0,
          bounce: Math.sin(s.time * 17 + r.number * 3) * (r.speed / MAX_SPEED) * 1.6,
        });
        if (kw > 46) this.nameTag(r.def.name, kx, ky - kw * 1.02, r.def.body);
        ctx.restore();
      }
    }
    // your own kart, big at the bottom, leaning with your steering
    const p = s.player;
    const shake = p.offroad && p.speed > 900 ? Math.sin(s.time * 61) * 2.4 : 0;
    const kw = 336 + clamp(p.speed / MAX_SPEED, 0, 1.4) * 14;
    drawKart(ctx, VIEW.w / 2 + p.steerVis * 26 + shake, VIEW.h + 26, kw, p.def, {
      number: p.number, lean: p.lean, steer: p.steerVis,
      boost: p.boostT > 0 || p.starT > 0,
      flame: 0.7 + Math.abs(Math.sin(s.time * 26)) * 0.8,
      shield: p.shield, star: p.starT > 0,
      bounce: Math.sin(s.time * 19) * (p.speed / MAX_SPEED) * 1.8,
    });
  }

  nameTag(name, x, y, colour) {
    const ctx = this.ctx;
    ctx.font = `800 15px ${FONT}`;
    const w = ctx.measureText(name).width + 16;
    ctx.fillStyle = 'rgba(24,10,40,0.72)';
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 11, w, 22, 11); ctx.fill();
    ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(x - w / 2 + 11, y, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff7ea'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(name, x - w / 2 + 20, y + 1);
  }

  particles(s) {
    const ctx = this.ctx;
    for (const pt of s.particles) {
      const a = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.globalAlpha = a * (pt.alpha ?? 1);
      ctx.fillStyle = pt.colour;
      if (pt.rect) {
        ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(pt.rot || 0);
        ctx.fillRect(-pt.size / 2, -pt.size / 4, pt.size, pt.size / 2);
        ctx.restore();
      } else {
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size * (1.6 - a * 0.6), 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    for (const f of s.floaters) {
      ctx.globalAlpha = clamp(f.life, 0, 1);
      ctx.font = `900 ${f.size || 30}px ${FONT}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(36,12,52,0.85)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.colour || '#ffd23f';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  speedLines(s) {
    const ctx = this.ctx;
    ctx.strokeStyle = `rgba(255,240,210,${0.24 * s.boostFx})`;
    ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + s.time * 2.4;
      const r0 = 330 + ((i * 97 + s.time * 900) % 190);
      const x0 = 640 + Math.cos(a) * r0 * 1.5, y0 = 380 + Math.sin(a) * r0 * 0.72;
      ctx.beginPath(); ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + Math.cos(a) * 54, y0 + Math.sin(a) * 30); ctx.stroke();
    }
  }

  // ---- HUD ------------------------------------------------------------------
  panel(x, y, w, h, alpha = 0.62) {
    const ctx = this.ctx;
    ctx.fillStyle = `rgba(24,10,40,${alpha})`;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,176,102,0.45)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
  }
  text(str, x, y, size, colour = '#fff7ea', align = 'left', weight = 800) {
    const ctx = this.ctx;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.fillStyle = colour;
    ctx.fillText(str, x, y);
  }

  hud(s) {
    const ctx = this.ctx, p = s.player;
    const full = s.mode !== 'menu' && s.mode !== 'finished';
    // lap + clocks, top left
    this.panel(18, 16, 252, 104);
    this.text('LAP', 36, 42, 17, '#ffb066');
    this.text(`${clamp(p.lap, 1, LAPS)} / ${LAPS}`, 36, 82, 46, '#fff7ea', 'left', 900);
    this.text(`TIME ${fmtTime(s.raceTime)}`, 158, 46, 17, '#ffe9c9');
    this.text(`BEST ${fmtTime(s.bestLap)}`, 158, 74, 17, '#9fe8d8');
    this.text(p.lap >= LAPS ? 'FINAL LAP!' : `LAP TIME ${fmtTime(s.lapTime)}`, 158, 100, 15,
              p.lap >= LAPS ? '#ffd23f' : '#cdbfe8');
    // live standings under the lap panel
    if (full) {
    this.panel(18, 130, 196, 8 * 21 + 14, 0.5);
    s.standings.forEach((r, i) => {
      const y = 130 + 17 + i * 21;
      if (r.def.you) {
        ctx.fillStyle = 'rgba(255,207,63,0.24)';
        ctx.beginPath(); ctx.roundRect(24, y - 10, 184, 20, 7); ctx.fill();
      }
      ctx.fillStyle = r.def.body;
      ctx.beginPath(); ctx.arc(40, y, 6, 0, Math.PI * 2); ctx.fill();
      this.text(`${i + 1}. ${r.def.name}`, 54, y, 15.5, r.def.you ? '#ffd23f' : '#f3e9ff');
      if (r.finished) this.text('FIN', 196, y, 12, '#9fe8d8', 'right');
    });
    }
    // big position, top centre
    if (s.mode !== 'finished') {
      this.panel(556, 16, 168, 92);
      this.text('POSITION', 640, 38, 15, '#ffb066', 'center');
      this.text(`${ordinal(s.position)}`, 622, 78, 48, '#ffd23f', 'center', 900);
      this.text(`/ 8`, 690, 88, 22, '#cdbfe8', 'left');
    }
    // minimap, top right
    if (s.mode !== 'finished') this.minimap(s, 1052, 16, 210, 168);
    if (!full) return;
    // item slot, bottom left
    this.panel(18, 588, 236, 116);
    this.text('ITEM  [SPACE]', 36, 612, 15, '#ffb066');
    ctx.strokeStyle = 'rgba(255,244,224,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(36, 628, 62, 62, 12); ctx.stroke();
    if (s.roulette > 0) {
      drawItemIcon(ctx, s.rouletteKey, 67, 659, 52);
    } else if (p.item) {
      drawItemIcon(ctx, p.item, 67, 659, 54);
      this.text(ITEMS[p.item].label, 110, 646, 16.5, ITEMS[p.item].colour);
      this.text('press SPACE', 110, 672, 14, '#cdbfe8');
    } else {
      this.text('?', 67, 660, 34, 'rgba(255,244,224,0.45)', 'center', 900);
      this.text('grab a crate!', 110, 659, 15.5, '#cdbfe8');
    }
    if (p.shield) this.text('● SHIELD UP', 170, 612, 13, '#5cc8ff');
    // speedometer, bottom right
    this.speedo(s);
    // sound + pause buttons, under the minimap
    this.button('mute', 1052, 196, 100, 36, s.muted ? 'SOUND OFF' : 'SOUND ON', 14);
    this.button('pause', 1162, 196, 100, 36, s.mode === 'paused' ? 'RESUME' : 'PAUSE', 14);
    if (s.mode === 'race' && s.raceTime < 9) {
      this.panel(390, 664, 500, 40, 0.55);
      this.text('W/↑ drive · A D steer · SHIFT drift · SPACE item', 640, 685, 17, '#ffe9c9', 'center');
    }
  }

  minimap(s, x, y, w, h) {
    const ctx = this.ctx;
    this.panel(x, y, w, h);
    this.text('MANGO BAY CIRCUIT', x + w / 2, y + 20, 13.5, '#ffb066', 'center');
    const pts = s.track.map;
    const px = (p) => x + 18 + p.x * (w - 36), py = (p) => y + 36 + p.y * (h - 50);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,244,224,0.9)'; ctx.lineWidth = 7;
    ctx.beginPath();
    pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](px(p), py(p)));
    ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = '#4d4664'; ctx.lineWidth = 4;
    ctx.beginPath();
    pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](px(p), py(p)));
    ctx.closePath(); ctx.stroke();
    // start tick
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(px(pts[0]) - 4, py(pts[0]) - 4, 8, 8);
    for (const r of s.racers) {
      const idx = ((r.segIndex % s.track.count) + s.track.count) % s.track.count;
      const p = pts[idx];
      ctx.fillStyle = r.def.body;
      ctx.beginPath(); ctx.arc(px(p), py(p), r.def.you ? 6 : 4.4, 0, Math.PI * 2); ctx.fill();
      if (r.def.you) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(px(p), py(p), 7.5, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }

  speedo(s) {
    const ctx = this.ctx, p = s.player;
    const cx = 1168, cy = 636, r = 66;
    this.panel(1052, 556, 210, 148);
    const frac = clamp(p.speed / (MAX_SPEED * 1.42), 0, 1);
    ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,244,224,0.18)';
    ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.85, Math.PI * 2.15); ctx.stroke();
    ctx.strokeStyle = p.boostT > 0 || p.starT > 0 ? '#37e0c8' : '#ffb03a';
    ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.85, Math.PI * (0.85 + 1.3 * frac)); ctx.stroke();
    const kmh = Math.round(p.speed / MAX_SPEED * 118);
    this.text(String(kmh), cx, cy - 4, 44, '#fff7ea', 'center', 900);
    this.text('km/h', cx, cy + 30, 15, '#ffb066', 'center');
    if (p.driftCharge > 0.05) {
      ctx.fillStyle = 'rgba(255,244,224,0.2)';
      ctx.beginPath(); ctx.roundRect(1072, 678, 170, 12, 6); ctx.fill();
      ctx.fillStyle = p.driftCharge >= 1 ? '#37e0c8' : '#ff7ac2';
      ctx.beginPath(); ctx.roundRect(1072, 678, 170 * clamp(p.driftCharge, 0, 1), 12, 6); ctx.fill();
      this.text('DRIFT', 1072, 664, 12, '#ff7ac2', 'left');
    }
  }

  button(id, x, y, w, h, label, size = 20) {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#ff9a4a'); g.addColorStop(1, '#e63b2e');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 13); ctx.fill();
    ctx.strokeStyle = 'rgba(255,247,234,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 13); ctx.stroke();
    this.text(label, x + w / 2, y + h / 2 + 1, size, '#fff7ea', 'center', 900);
    this.buttons.push({ id, x, y, w, h });
  }

  centerMessage(s) {
    const ctx = this.ctx;
    const a = clamp(s.messageT, 0, 1);
    ctx.globalAlpha = a;
    ctx.font = `900 58px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(36,12,52,0.9)';
    ctx.strokeText(s.message, 640, 196);
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(s.message, 640, 196);
    ctx.globalAlpha = 1;
  }

  countdown(s) {
    const ctx = this.ctx;
    const n = Math.ceil(s.countdown);
    const label = s.countdown > 0.55 ? String(clamp(n, 1, 3)) : 'GO!';
    const frac = 1 - (s.countdown % 1);
    ctx.save();
    ctx.translate(640, 250);
    const scale = s.countdown > 0.55 ? 1 + frac * 0.25 : 1.25;
    ctx.scale(scale, scale);
    ctx.font = `900 ${label === 'GO!' ? 104 : 128}px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(36,12,52,0.92)';
    ctx.strokeText(label, 0, 0);
    ctx.fillStyle = label === 'GO!' ? '#37e0c8' : '#ffd23f';
    ctx.fillText(label, 0, 0);
    ctx.restore();
    this.panel(430, 352, 420, 46, 0.6);
    this.text('Hold W to rev — launch on GO!', 640, 376, 19, '#ffe9c9', 'center');
  }

  menu(s) {
    const ctx = this.ctx;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 70px ${FONT}`;
    ctx.lineWidth = 13; ctx.strokeStyle = 'rgba(36,12,52,0.92)';
    ctx.strokeText('SENJA SPRINT GP', 640, 148);
    const g = ctx.createLinearGradient(0, 112, 0, 184);
    g.addColorStop(0, '#ffe9a8'); g.addColorStop(0.55, '#ffb03a'); g.addColorStop(1, '#ff5a3c');
    ctx.fillStyle = g;
    ctx.fillText('SENJA SPRINT GP', 640, 148);
    this.panel(386, 192, 508, 40, 0.6);
    this.text('8 karts · 3 laps · items, drifts & a sunset finish', 640, 213, 19, '#ffe9c9', 'center');
    // controls card, bottom left above the item slot
    this.panel(18, 438, 252, 196, 0.66);
    this.text('HOW TO RACE', 38, 464, 17, '#ffb066');
    const lines = [
      'W / ↑ — accelerate', 'S / ↓ — brake & reverse',
      'A D / ← → — steer', 'SHIFT — hold to drift,',
      '   release for a mini-boost', 'SPACE / E — use item',
      'P pause · R restart · M mute',
    ];
    lines.forEach((l, i) => this.text(l, 38, 494 + i * 21, 15.5, '#f3e9ff'));
    this.panel(1010, 438, 252, 196, 0.66);
    this.text('ITEM CRATES', 1030, 464, 17, '#ffb066');
    const items = [['rocket', 'Rocket boost'], ['star', 'Senja star'], ['shield', 'Bubble shield'], ['mango', 'Mango peel']];
    items.forEach(([key, label], i) => {
      drawItemIcon(ctx, key, 1058, 500 + i * 34, 34);
      this.text(label, 1088, 500 + i * 34, 16, '#f3e9ff');
    });
    this.button('start', 488, 638, 304, 58, '▶  START RACE', 27);
    this.text('or press ENTER', 640, 712, 14, 'rgba(255,233,201,0.85)', 'center');
  }

  paused(s) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(18,6,34,0.55)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    this.panel(440, 220, 400, 280, 0.88);
    this.text('PAUSED', 640, 282, 52, '#ffd23f', 'center', 900);
    this.text('The sunset waits for no kart… well, just this once.', 640, 330, 16, '#cdbfe8', 'center');
    this.button('resume', 520, 366, 240, 54, 'RESUME', 22);
    this.button('restart', 520, 434, 240, 54, 'RESTART RACE', 22);
  }

  finish(s) {
    const ctx = this.ctx;
    const place = s.finalPlace;
    ctx.font = `900 76px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 13; ctx.strokeStyle = 'rgba(36,12,52,0.92)';
    ctx.strokeText(place === 1 ? '🏆 YOU WIN!' : 'FINISH!', 640, 120);
    ctx.fillStyle = place === 1 ? '#ffd23f' : '#fff7ea';
    ctx.fillText(place === 1 ? '🏆 YOU WIN!' : 'FINISH!', 640, 120);
    this.panel(466, 162, 348, 44, 0.7);
    this.text(`You crossed the line ${ordinal(place)} of 8 · ${fmtTime(s.raceTime)}`, 640, 185, 19, '#ffe9c9', 'center');
    // podium with the top three karts
    const top = s.standings.slice(0, 3);
    const steps = [{ x: 150, h: 120, r: top[1] }, { x: 300, h: 176, r: top[0] }, { x: 450, h: 88, r: top[2] }];
    for (const st of steps) {
      if (!st.r) continue;
      const baseY = 690;
      ctx.fillStyle = st.h === 176 ? '#e6a83c' : '#5c4a8a';
      ctx.beginPath(); ctx.roundRect(st.x - 72, baseY - st.h, 144, st.h, 8); ctx.fill();
      ctx.fillStyle = 'rgba(255,247,234,0.16)';
      ctx.fillRect(st.x - 72, baseY - st.h, 144, 12);
      const rank = s.standings.indexOf(st.r) + 1;
      this.text(String(rank), st.x, baseY - st.h / 2 + 8, 54, '#fff7ea', 'center', 900);
      drawKart(ctx, st.x, baseY - st.h + 6, 128, st.r.def, { number: st.r.number });
      this.nameTag(st.r.def.name, st.x, baseY - st.h - 118, st.r.def.body);
    }
    // full results, right side
    this.panel(806, 250, 400, 322, 0.85);
    this.text('RESULTS', 1006, 282, 24, '#ffb066', 'center', 900);
    s.standings.forEach((r, i) => {
      const y = 322 + i * 30;
      if (r.def.you) {
        ctx.fillStyle = 'rgba(255,207,63,0.22)';
        ctx.beginPath(); ctx.roundRect(822, y - 14, 368, 28, 8); ctx.fill();
      }
      ctx.fillStyle = r.def.body;
      ctx.beginPath(); ctx.arc(848, y, 8, 0, Math.PI * 2); ctx.fill();
      this.text(`${i + 1}. ${r.def.name}`, 866, y, 19, r.def.you ? '#ffd23f' : '#f3e9ff');
      this.text(r.finishTime != null ? fmtTime(r.finishTime) : 'racing…', 1172, y, 17, '#9fe8d8', 'right');
    });
    this.button('again', 866, 592, 280, 58, 'RACE AGAIN', 24);
  }
}
