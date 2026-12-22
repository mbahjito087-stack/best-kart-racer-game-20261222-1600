// All the hand-drawn canvas art: karts seen from behind, item crates, mango peels
// and the roadside scenery. Pure shapes and gradients — no image assets anywhere.

const TAU = Math.PI * 2;
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

// A kart from behind: fat rear tyres, side pods, spoiler, exhausts and a driver
// whose helmet bobs with the road. `w` is the full width in pixels.
export function drawKart(ctx, cx, baseY, w, racer, o = {}) {
  const u = w / 100;                       // one design unit
  const lean = (o.lean || 0) * 0.16;
  const bounce = o.bounce || 0;
  ctx.save();
  ctx.translate(cx, baseY);
  // soft shadow first, it grounds the kart on the asphalt
  ctx.fillStyle = 'rgba(20,8,30,0.38)';
  ctx.beginPath(); ctx.ellipse(0, -2 * u, 52 * u, 9 * u, 0, 0, TAU); ctx.fill();
  ctx.rotate(lean);
  ctx.translate(0, bounce * u);
  if (o.star) {                            // senja star aura
    const g = ctx.createRadialGradient(0, -34 * u, 4 * u, 0, -34 * u, 62 * u);
    g.addColorStop(0, 'rgba(255,220,90,0.55)'); g.addColorStop(1, 'rgba(255,180,60,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -34 * u, 62 * u, 0, TAU); ctx.fill();
  }
  if (o.boost) drawFlames(ctx, u, o.flame || 1);
  // rear tyres with hubcaps and tread hint
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#1c1a26'; rr(ctx, s * 38 * u - 11 * u, -30 * u, 22 * u, 30 * u, 7 * u); ctx.fill();
    ctx.fillStyle = '#2c2940'; rr(ctx, s * 38 * u - 11 * u, -30 * u, 22 * u, 9 * u, 7 * u); ctx.fill();
    ctx.fillStyle = '#cfd4e6'; ctx.beginPath(); ctx.arc(s * 38 * u, -13 * u, 6.5 * u, 0, TAU); ctx.fill();
    ctx.fillStyle = racer.trim; ctx.beginPath(); ctx.arc(s * 38 * u, -13 * u, 3 * u, 0, TAU); ctx.fill();
    // front tyres peeking out ahead
    ctx.fillStyle = '#232030'; rr(ctx, s * 33 * u - 7 * u, -38 * u, 14 * u, 20 * u, 5 * u); ctx.fill();
  }
  // floor pan and side pods
  ctx.fillStyle = shade(racer.body, 0.62); rr(ctx, -40 * u, -26 * u, 80 * u, 16 * u, 6 * u); ctx.fill();
  for (const s of [-1, 1]) {
    const g = ctx.createLinearGradient(0, -40 * u, 0, -14 * u);
    g.addColorStop(0, shade(racer.body, 1.18)); g.addColorStop(1, shade(racer.body, 0.78));
    ctx.fillStyle = g; rr(ctx, s * 27 * u - 14 * u, -40 * u, 28 * u, 24 * u, 8 * u); ctx.fill();
    ctx.fillStyle = racer.trim; rr(ctx, s * 27 * u - 14 * u, -24 * u, 28 * u, 5 * u, 2 * u); ctx.fill();
  }
  // nose cone between the front wheels
  ctx.fillStyle = shade(racer.body, 1.05);
  ctx.beginPath(); ctx.moveTo(-13 * u, -34 * u); ctx.lineTo(13 * u, -34 * u);
  ctx.lineTo(7 * u, -52 * u); ctx.lineTo(-7 * u, -52 * u); ctx.closePath(); ctx.fill();
  // seat back with number roundel
  ctx.fillStyle = '#2e2a4f'; rr(ctx, -19 * u, -58 * u, 38 * u, 30 * u, 9 * u); ctx.fill();
  ctx.fillStyle = '#fff7ea'; ctx.beginPath(); ctx.arc(0, -43 * u, 10.5 * u, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2e2a4f'; ctx.font = `900 ${15 * u}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(o.number || 1), 0, -42 * u);
  // spoiler on two struts
  ctx.fillStyle = '#2e2a4f';
  ctx.fillRect(-26 * u, -66 * u, 5 * u, 14 * u); ctx.fillRect(21 * u, -66 * u, 5 * u, 14 * u);
  const wg = ctx.createLinearGradient(0, -74 * u, 0, -62 * u);
  wg.addColorStop(0, shade(racer.trim, 1.2)); wg.addColorStop(1, shade(racer.trim, 0.75));
  ctx.fillStyle = wg; rr(ctx, -42 * u, -74 * u, 84 * u, 11 * u, 5 * u); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.font = `900 ${8.5 * u}px "Trebuchet MS", sans-serif`;
  ctx.fillText('SENJA', -26 * u, -68 * u);
  ctx.fillText('GP ★', 27 * u, -68 * u);
  // exhaust pipes
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#9aa3bd'; rr(ctx, s * 14 * u - 4 * u, -20 * u, 8 * u, 12 * u, 3 * u); ctx.fill();
    ctx.fillStyle = '#3a3f55'; ctx.beginPath(); ctx.ellipse(s * 14 * u, -9 * u, 3.4 * u, 2.2 * u, 0, 0, TAU); ctx.fill();
  }
  // driver: shoulders, arms reaching for the wheel, big striped helmet
  ctx.fillStyle = shade(racer.trim, 0.9); rr(ctx, -17 * u, -66 * u, 34 * u, 18 * u, 8 * u); ctx.fill();
  ctx.strokeStyle = shade(racer.trim, 0.85); ctx.lineWidth = 7 * u; ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(s * 15 * u, -60 * u);
    ctx.quadraticCurveTo(s * 24 * u, -52 * u, s * 13 * u, -48 * u); ctx.stroke();
    ctx.fillStyle = racer.skin; ctx.beginPath(); ctx.arc(s * 13 * u, -48 * u, 4.4 * u, 0, TAU); ctx.fill();
  }
  const hx = (o.steer || 0) * 5 * u;
  const hg = ctx.createRadialGradient(hx - 6 * u, -88 * u, 3 * u, hx, -78 * u, 20 * u);
  hg.addColorStop(0, shade(racer.helmet, 1.15)); hg.addColorStop(1, shade(racer.helmet, 0.72));
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(hx, -78 * u, 17 * u, 0, TAU); ctx.fill();
  ctx.save();                              // racing stripe clipped to the helmet
  ctx.beginPath(); ctx.arc(hx, -78 * u, 17 * u, 0, TAU); ctx.clip();
  ctx.fillStyle = racer.body; ctx.fillRect(hx - 4.5 * u, -96 * u, 9 * u, 38 * u);
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(hx - 13 * u, -93 * u, 5 * u, 20 * u);
  ctx.restore();
  ctx.fillStyle = '#2e2a4f'; rr(ctx, hx - 15 * u, -66 * u, 30 * u, 5 * u, 2.5 * u); ctx.fill();
  if (o.shield) {                          // bubble shield shell
    ctx.strokeStyle = 'rgba(120,210,255,0.9)'; ctx.lineWidth = 2.6 * u;
    ctx.fillStyle = 'rgba(110,200,255,0.16)';
    ctx.beginPath(); ctx.arc(0, -42 * u, 47 * u, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3 * u;
    ctx.beginPath(); ctx.arc(0, -42 * u, 41 * u, Math.PI * 1.15, Math.PI * 1.5); ctx.stroke();
  }
  ctx.restore();
}

function drawFlames(ctx, u, flicker) {
  for (const s of [-1, 1]) {
    const len = (26 + flicker * 16) * u;
    const g = ctx.createLinearGradient(0, -10 * u, 0, -10 * u + len);
    g.addColorStop(0, 'rgba(255,240,170,0.95)');
    g.addColorStop(0.45, 'rgba(255,140,50,0.9)');
    g.addColorStop(1, 'rgba(230,50,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(s * 14 * u - 6 * u, -10 * u);
    ctx.quadraticCurveTo(s * 14 * u, -10 * u + len, s * 14 * u + 6 * u, -10 * u);
    ctx.closePath(); ctx.fill();
  }
}

// Floating item crate: a glowing cube with a question mark, bobbing over the road.
export function drawCrate(ctx, cx, cy, w, t) {
  const bob = Math.sin(t * 3.2) * w * 0.08;
  ctx.save(); ctx.translate(cx, cy + bob);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, w * 0.85);
  g.addColorStop(0, 'rgba(255,205,90,0.5)'); g.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, w * 0.85, 0, TAU); ctx.fill();
  ctx.rotate(Math.sin(t * 2.1) * 0.1);
  const body = ctx.createLinearGradient(0, -w / 2, 0, w / 2);
  body.addColorStop(0, '#ffe08a'); body.addColorStop(0.55, '#ffb03a'); body.addColorStop(1, '#e6762a');
  ctx.fillStyle = body; rr(ctx, -w / 2, -w / 2, w, w, w * 0.16); ctx.fill();
  ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = Math.max(1.5, w * 0.05);
  rr(ctx, -w / 2, -w / 2, w, w, w * 0.16); ctx.stroke();
  ctx.strokeStyle = 'rgba(146,64,14,0.55)'; ctx.lineWidth = Math.max(1, w * 0.035);
  ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0);
  ctx.moveTo(0, -w / 2); ctx.lineTo(0, w / 2); ctx.stroke();
  ctx.fillStyle = '#7a3405'; ctx.font = `900 ${w * 0.62}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, w * 0.04);
  ctx.restore();
}

export function drawPeel(ctx, cx, baseY, w) {
  ctx.save(); ctx.translate(cx, baseY);
  ctx.fillStyle = 'rgba(20,8,30,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.5, w * 0.13, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#ffb03a'; ctx.lineWidth = w * 0.16; ctx.lineCap = 'round';
  for (const a of [-0.9, -0.3, 0.35, 0.95]) {
    ctx.beginPath(); ctx.moveTo(0, -w * 0.08);
    ctx.quadraticCurveTo(Math.sin(a) * w * 0.42, -w * 0.42, Math.sin(a) * w * 0.55, -w * 0.1);
    ctx.stroke();
  }
  ctx.fillStyle = '#e6762a'; ctx.beginPath(); ctx.arc(0, -w * 0.14, w * 0.15, 0, TAU); ctx.fill();
  ctx.restore();
}

// Item icons for the HUD slot and floating labels.
export function drawItemIcon(ctx, key, cx, cy, s) {
  ctx.save(); ctx.translate(cx, cy);
  if (key === 'rocket') {
    ctx.rotate(0.5);
    ctx.fillStyle = '#e63b2e'; rr(ctx, -s * 0.22, -s * 0.5, s * 0.44, s * 0.8, s * 0.2); ctx.fill();
    ctx.fillStyle = '#fff4e0'; ctx.beginPath(); ctx.arc(0, -s * 0.18, s * 0.13, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffb03a';
    ctx.beginPath(); ctx.moveTo(-s * 0.22, s * 0.3); ctx.lineTo(-s * 0.48, s * 0.55); ctx.lineTo(-s * 0.1, s * 0.5); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(s * 0.22, s * 0.3); ctx.lineTo(s * 0.48, s * 0.55); ctx.lineTo(s * 0.1, s * 0.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath(); ctx.moveTo(-s * 0.13, s * 0.34); ctx.quadraticCurveTo(0, s * 0.85, s * 0.13, s * 0.34); ctx.closePath(); ctx.fill();
  } else if (key === 'star') {
    ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#e69a1c'; ctx.lineWidth = s * 0.05;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? s * 0.24 : s * 0.52, a = -Math.PI / 2 + i * Math.PI / 5;
      ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7a4a05';
    ctx.beginPath(); ctx.arc(-s * 0.13, -s * 0.05, s * 0.055, 0, TAU); ctx.arc(s * 0.13, -s * 0.05, s * 0.055, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#7a4a05'; ctx.lineWidth = s * 0.045;
    ctx.beginPath(); ctx.arc(0, s * 0.06, s * 0.15, 0.25, Math.PI - 0.25); ctx.stroke();
  } else if (key === 'shield') {
    ctx.strokeStyle = '#5cc8ff'; ctx.lineWidth = s * 0.09;
    ctx.fillStyle = 'rgba(110,200,255,0.3)';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.44, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = s * 0.07;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.34, Math.PI * 1.1, Math.PI * 1.55); ctx.stroke();
  } else if (key === 'mango') {
    ctx.strokeStyle = '#ffb03a'; ctx.lineWidth = s * 0.17; ctx.lineCap = 'round';
    for (const a of [-0.95, -0.32, 0.32, 0.95]) {
      ctx.beginPath(); ctx.moveTo(0, s * 0.32);
      ctx.quadraticCurveTo(Math.sin(a) * s * 0.5, -s * 0.3, Math.sin(a) * s * 0.58, s * 0.08);
      ctx.stroke();
    }
    ctx.fillStyle = '#e6762a'; ctx.beginPath(); ctx.arc(0, s * 0.3, s * 0.17, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
