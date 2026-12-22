// Roadside scenery sprites, drawn from shapes: palms, lamps, lanterns, rocks,
// billboards, hot-air balloons, pennant flags, the grandstand and the start banner.
// Each takes a base point and a width; heights follow from the design proportions.

const TAU = Math.PI * 2;
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
const CROWD = ['#ffcf3f', '#ff7ac2', '#37e0c8', '#fff4e0', '#ff8a2a', '#8a5cf6', '#37c978', '#e63b2e'];

export function drawScenery(ctx, type, x, baseY, w, t = 0, seed = 0) {
  ctx.save(); ctx.translate(x, baseY);
  switch (type) {
    case 'palm': palm(ctx, w, seed); break;
    case 'lamp': lamp(ctx, w); break;
    case 'lantern': lantern(ctx, w, t, seed); break;
    case 'rock': rock(ctx, w, seed); break;
    case 'bush': bush(ctx, w, seed); break;
    case 'billboard': billboard(ctx, w, seed); break;
    case 'balloon': balloon(ctx, w, t, seed); break;
    case 'flag': flag(ctx, w, t, seed); break;
    case 'grandstand': grandstand(ctx, w, seed); break;
    case 'banner': banner(ctx, w); break;
  }
  ctx.restore();
}

function palm(ctx, w, seed) {
  const h = w * 1.7, lean = (seed % 3 - 1) * w * 0.14;
  ctx.strokeStyle = '#7a4a2c'; ctx.lineWidth = w * 0.09; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(lean * 0.4, -h * 0.6, lean, -h); ctx.stroke();
  ctx.strokeStyle = 'rgba(60,32,16,0.5)'; ctx.lineWidth = w * 0.03;
  for (let i = 1; i < 6; i++) {
    const y = -h * i / 6, x = lean * (i / 6) ** 2;
    ctx.beginPath(); ctx.moveTo(x - w * 0.05, y); ctx.lineTo(x + w * 0.05, y - w * 0.03); ctx.stroke();
  }
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.08 + i * 0.14);
    const ex = lean + Math.cos(a) * w * 0.62, ey = -h - Math.sin(a) * w * 0.34 + w * 0.16;
    ctx.strokeStyle = i % 2 ? '#1e7a4a' : '#2a9a5c'; ctx.lineWidth = w * 0.055;
    ctx.beginPath(); ctx.moveTo(lean, -h);
    ctx.quadraticCurveTo(lean + Math.cos(a) * w * 0.4, -h - Math.sin(a) * w * 0.42, ex, ey);
    ctx.stroke();
  }
  ctx.fillStyle = '#5c3a1e';
  ctx.beginPath(); ctx.arc(lean - w * 0.07, -h + w * 0.05, w * 0.07, 0, TAU);
  ctx.arc(lean + w * 0.07, -h + w * 0.06, w * 0.06, 0, TAU); ctx.fill();
}

function lamp(ctx, w) {
  const h = w * 2.6;
  ctx.strokeStyle = '#33304d'; ctx.lineWidth = w * 0.07; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
  const g = ctx.createRadialGradient(0, -h, 1, 0, -h, w * 0.55);
  g.addColorStop(0, 'rgba(255,224,150,0.95)'); g.addColorStop(0.35, 'rgba(255,190,90,0.45)');
  g.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -h, w * 0.55, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(0, -h, w * 0.13, 0, TAU); ctx.fill();
  ctx.fillStyle = '#33304d'; rr(ctx, -w * 0.2, -h - w * 0.24, w * 0.4, w * 0.12, w * 0.05); ctx.fill();
}

function lantern(ctx, w, t, seed) {
  const h = w * 2.1, sway = Math.sin(t * 1.7 + seed) * w * 0.05;
  ctx.strokeStyle = '#4a2c20'; ctx.lineWidth = w * 0.06; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.lineTo(w * 0.34, -h); ctx.stroke();
  const lx = w * 0.34 + sway, ly = -h + w * 0.34;
  const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, w * 0.6);
  g.addColorStop(0, 'rgba(255,170,80,0.8)'); g.addColorStop(1, 'rgba(255,120,50,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, w * 0.6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ff8a3c';
  ctx.beginPath(); ctx.ellipse(lx, ly, w * 0.24, w * 0.3, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(150,50,10,0.6)'; ctx.lineWidth = w * 0.025;
  for (const f of [-0.6, 0, 0.6]) {
    ctx.beginPath(); ctx.ellipse(lx, ly, Math.abs(f) * w * 0.24 + w * 0.02, w * 0.3, 0, 0, TAU); ctx.stroke();
  }
  ctx.fillStyle = '#7a2c10'; ctx.fillRect(lx - w * 0.1, ly - w * 0.36, w * 0.2, w * 0.07);
  ctx.fillRect(lx - w * 0.1, ly + w * 0.29, w * 0.2, w * 0.07);
}

function rock(ctx, w, seed) {
  ctx.fillStyle = '#6b5a78';
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0); ctx.lineTo(-w * 0.34, -w * 0.42); ctx.lineTo(-w * 0.05, -w * 0.58);
  ctx.lineTo(w * 0.3, -w * 0.44); ctx.lineTo(w * 0.5, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a779c';
  ctx.beginPath();
  ctx.moveTo(-w * 0.34, -w * 0.42); ctx.lineTo(-w * 0.05, -w * 0.58);
  ctx.lineTo(w * 0.12, -w * 0.3); ctx.lineTo(-w * 0.12, -w * 0.18); ctx.closePath(); ctx.fill();
  if (seed % 2) { ctx.fillStyle = '#2a9a5c'; ctx.beginPath(); ctx.arc(w * 0.22, -w * 0.4, w * 0.13, 0, TAU); ctx.fill(); }
}

function bush(ctx, w, seed) {
  const greens = ['#1e7a4a', '#2a9a5c', '#37b06a'];
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = greens[(i + seed) % 3];
    ctx.beginPath();
    ctx.arc((i - 2) * w * 0.19, -w * (0.22 + (i % 2) * 0.14), w * 0.24, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = '#ff7ac2';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc((i - 1.5) * w * 0.24, -w * (0.34 + (i % 2) * 0.16), w * 0.045, 0, TAU); ctx.fill();
  }
}

const BOARDS = [
  ['SENJA GP', '#e63b2e', '#fff4e0'], ['GO GO GO!', '#2ea8e0', '#ffffff'],
  ['DRIFT!', '#7a2ea0', '#ffd23f'], ['MANGO BAY', '#e6762a', '#fff7ea'],
];
function billboard(ctx, w, seed) {
  const [text, bg, fg] = BOARDS[seed % BOARDS.length];
  ctx.fillStyle = '#4a3a5c';
  ctx.fillRect(-w * 0.36, -w * 0.62, w * 0.09, w * 0.62);
  ctx.fillRect(w * 0.27, -w * 0.62, w * 0.09, w * 0.62);
  ctx.fillStyle = bg; rr(ctx, -w * 0.62, -w * 1.28, w * 1.24, w * 0.68, w * 0.07); ctx.fill();
  ctx.strokeStyle = '#fff4e0'; ctx.lineWidth = w * 0.035;
  rr(ctx, -w * 0.57, -w * 1.23, w * 1.14, w * 0.58, w * 0.05); ctx.stroke();
  ctx.fillStyle = fg; ctx.font = `900 ${w * 0.21}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, -w * 0.93);
}

function balloon(ctx, w, t, seed) {
  const bob = Math.sin(t * 0.7 + seed * 2) * w * 0.1;
  ctx.translate(0, -w * 2.4 + bob);
  const cols = ['#e63b2e', '#ffd23f', '#37e0c8', '#ff7ac2'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = cols[(i + seed) % 4];
    ctx.beginPath();
    ctx.ellipse(0, 0, w * (0.52 - i * 0.13), w * 0.62, 0, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(40,20,40,0.7)'; ctx.lineWidth = w * 0.03;
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, w * 0.5); ctx.lineTo(-w * 0.14, w * 0.86);
  ctx.moveTo(w * 0.3, w * 0.5); ctx.lineTo(w * 0.14, w * 0.86); ctx.stroke();
  ctx.fillStyle = '#8a5a33'; rr(ctx, -w * 0.17, w * 0.84, w * 0.34, w * 0.26, w * 0.04); ctx.fill();
}

function flag(ctx, w, t, seed) {
  const h = w * 2.2, wave = Math.sin(t * 5 + seed * 3) * w * 0.06;
  ctx.strokeStyle = '#e8e2f2'; ctx.lineWidth = w * 0.055; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
  ctx.fillStyle = CROWD[seed % CROWD.length];
  ctx.beginPath();
  ctx.moveTo(0, -h);
  ctx.quadraticCurveTo(w * 0.3, -h + wave, w * 0.58, -h + w * 0.1 + wave);
  ctx.quadraticCurveTo(w * 0.3, -h + w * 0.24 + wave, 0, -h + w * 0.3);
  ctx.closePath(); ctx.fill();
}

function grandstand(ctx, w, seed) {
  const rows = 5, rowH = w * 0.16;
  ctx.fillStyle = '#3a2c5c'; rr(ctx, -w * 0.55, -rows * rowH - w * 0.1, w * 1.1, rows * rowH + w * 0.1, w * 0.04); ctx.fill();
  for (let r = 0; r < rows; r++) {
    const y = -r * rowH;
    ctx.fillStyle = r % 2 ? '#4a3a72' : '#43336a';
    ctx.fillRect(-w * 0.52, y - rowH, w * 1.04, rowH);
    for (let i = 0; i < 14; i++) {
      const cx = -w * 0.47 + i * w * 0.072 + ((r * 7 + i * 13 + seed) % 3) * w * 0.008;
      ctx.fillStyle = CROWD[(i * 3 + r * 5 + seed) % CROWD.length];
      ctx.beginPath(); ctx.arc(cx, y - rowH * 0.55, w * 0.026, 0, TAU); ctx.fill();
      ctx.fillRect(cx - w * 0.024, y - rowH * 0.42, w * 0.048, rowH * 0.4);
    }
  }
  // roof on slim posts with a festival stripe
  ctx.strokeStyle = '#2c2148'; ctx.lineWidth = w * 0.035;
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, -rows * rowH); ctx.lineTo(-w * 0.5, -rows * rowH - w * 0.34);
  ctx.moveTo(w * 0.5, -rows * rowH); ctx.lineTo(w * 0.5, -rows * rowH - w * 0.34); ctx.stroke();
  ctx.fillStyle = '#e63b2e';
  ctx.beginPath();
  ctx.moveTo(-w * 0.62, -rows * rowH - w * 0.3); ctx.lineTo(0, -rows * rowH - w * 0.52);
  ctx.lineTo(w * 0.62, -rows * rowH - w * 0.3); ctx.lineTo(w * 0.62, -rows * rowH - w * 0.2);
  ctx.lineTo(-w * 0.62, -rows * rowH - w * 0.2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(-w * 0.62, -rows * rowH - w * 0.24, w * 1.24, w * 0.045);
}

// Start/finish arch spanning the road: w is the full span in pixels.
function banner(ctx, w) {
  const h = w * 0.34;
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#33304d'; rr(ctx, s * w * 0.5 - w * 0.018, -h, w * 0.036, h, w * 0.012); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(s * w * 0.5, -h - w * 0.02, w * 0.028, 0, TAU); ctx.fill();
  }
  const g = ctx.createLinearGradient(0, -h, 0, -h + w * 0.11);
  g.addColorStop(0, '#ff7a3c'); g.addColorStop(1, '#e63b2e');
  ctx.fillStyle = g; rr(ctx, -w * 0.53, -h, w * 1.06, w * 0.115, w * 0.02); ctx.fill();
  // checkered trim under the banner
  const sq = w * 0.026;
  for (let i = 0; i < Math.floor(w * 1.06 / sq); i++) {
    ctx.fillStyle = i % 2 ? '#221c38' : '#fff7ea';
    ctx.fillRect(-w * 0.53 + i * sq, -h + w * 0.115, sq, sq * 0.8);
  }
  ctx.fillStyle = '#fff7ea'; ctx.font = `900 ${w * 0.072}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('★ SENJA SPRINT GP ★', 0, -h + w * 0.058);
}
