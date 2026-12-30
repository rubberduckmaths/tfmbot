// kit_land.js -- skies, ground, water, weather and plants for the per-card pictures (see kit_base.js for the conventions:
// W x H logical space, `g` the 2D context, `r` a seeded random 0..1). Import through kit.js.
import { W, H, hexRGB, rgba, mix, lin, rad, sky, stars, glow, curve, ridge, billow } from './kit_base.js';

// ready skies: SKY.<name> = [gradient stops, haze colour]; backdrop(g, r, 'dusk', {hy, stars}) paints one
export const SKY = {
  day: [[[0, '#3f6fae'], [0.6, '#9cc3e0'], [1, '#e8eef0']], '#ffffff'],          // a terraformed blue sky
  mars: [[[0, '#6b4a3c'], [0.55, '#c98f62'], [1, '#f0c890']], '#ffd9a0'],         // butterscotch Mars day
  dusk: [[[0, '#141a3a'], [0.45, '#5b3a66'], [0.75, '#d0705a'], [1, '#ffc27a']], '#ffb070'],
  dawn: [[[0, '#22304f'], [0.5, '#7a6f96'], [0.8, '#f0a898'], [1, '#ffe2b8']], '#ffd0b0'],
  night: [[[0, '#05060f'], [0.6, '#101a35'], [1, '#27304f']], '#40507a'],
  storm: [[[0, '#1a1410'], [0.5, '#5a3a26'], [1, '#a8683c']], '#c07840'],
  space: [[[0, '#020308'], [0.5, '#070a18'], [1, '#0d1226']], null],
  teal: [[[0, '#06202a'], [0.6, '#1c5a66'], [1, '#7fc7b8']], '#9fe0d0'],          // lab / cool industrial
  venus: [[[0, '#5a3a10'], [0.5, '#c08a30'], [1, '#f6dc90']], '#ffe9a8'],
  ice: [[[0, '#0a1630'], [0.6, '#3a6a9a'], [1, '#cfe6f4']], '#e8f6ff'],
};
export function backdrop(g, r, name = 'dusk', o = {}) {
  const [stops, hz] = SKY[name] || SKY.dusk;
  sky(g, stops, o.hy ?? 0.62, o.haze === false ? null : hz);
  const ns = o.stars ?? ({ night: 90, space: 160, dusk: 30, ice: 25 }[name] || 0);
  if (ns) stars(g, r, ns, o.starA ?? 0.8, o.starY ?? 0.7);
}
// a mix of two '#rrggbb' colours as '#rrggbb' (mix() gives rgba(), which can't be mixed again)
export const hexMix = (h1, h2, t) => { const A = hexRGB(h1), B = hexRGB(h2); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
// basic shapes
export function poly(g, pts, fill, stroke, lw = 1) { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } }
export function disc(g, x, y, rr, fill, ry = rr) { g.beginPath(); g.ellipse(x, y, rr, ry, 0, 0, 7); g.fillStyle = fill; g.fill(); }
export function line(g, pts, col, lw = 1, smooth = false) { g.beginPath(); if (smooth) curve(g, pts); else pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
// an organic closed blob around (x, y)
export function blob(g, r, x, y, rx, ry, fill, wob = 0.25, n = 9) {
  const pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = 1 + (r() - 0.5) * wob * 2; pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
  g.beginPath(); g.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2);
  for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
  g.closePath(); g.fillStyle = fill; g.fill();
}
// the sun / a bright body with a wide halo; col like '255,220,160'
export function sun(g, x, y, rr, col = '255,226,170', a = 1) { glow(g, x, y, rr * 7, `rgba(${col},A)`, 0.35 * a); glow(g, x, y, rr * 2.6, `rgba(${col},A)`, 0.8 * a); disc(g, x, y, rr, `rgba(255,252,240,${a})`); }
// ground: a flat lit plain from y (fraction) down, with a few layered ridges behind; returns the horizon y in px
export function ground(g, r, y = 0.66, col = '#8a4a30', o = {}) {
  const lit = o.lit || '#ffc890';
  if (o.far !== false) ridge(g, r, y - 0.05, o.amp ?? 14, mix(col, o.air || '#d09070', 0.5), { lit, rough: 0.7, depth: 40 });
  ridge(g, r, y, o.amp2 ?? 5, col, { lit, rough: 0.5, rim: rgba(lit, 0.35), depth: H * (1 - y) });
  return H * y;
}
// a flat-topped mesa / butte standing on base y (px)
export function mesa(g, r, x, base, w, h, col = '#7a3c26', lit = '#ffb070') {
  const t = w * 0.32, pts = [[x - w / 2, base], [x - t - r() * 4, base - h * 0.55], [x - t, base - h], [x + t, base - h + r() * 3], [x + t + 4, base - h * 0.5], [x + w / 2, base]];
  poly(g, pts, lin(g, x - w / 2, 0, x + w / 2, 0, [[0, mix(col, lit, 0.4)], [0.4, col], [1, mix(col, '#000000', 0.45)]]));
  g.strokeStyle = rgba('#000000', 0.18); g.lineWidth = 0.6; for (let i = 1; i < 4; i++) { const yy = base - h * i / 4; g.beginPath(); g.moveTo(x - w * 0.4, yy); g.lineTo(x + w * 0.4, yy + r() * 2); g.stroke(); }
}
// an impact crater seen at a low angle, centre (x, y), half-width rx
export function crater(g, x, y, rx, col = '#6a3422', lit = '#ffc090') {
  const ry = rx * 0.28;
  disc(g, x, y, rx * 1.15, mix(col, lit, 0.25, 0.6), ry * 1.25);
  g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.clip();
  g.fillStyle = lin(g, x - rx, 0, x + rx, 0, [[0, mix(col, '#000000', 0.6)], [0.6, col], [1, mix(col, lit, 0.35)]]); g.fillRect(x - rx, y - ry, rx * 2, ry * 2); g.restore();
  g.strokeStyle = rgba(lit, 0.5); g.lineWidth = 0.9; g.beginPath(); g.ellipse(x, y, rx, ry, 0, Math.PI * 0.95, Math.PI * 2.05); g.stroke();
}
// scattered rocks on the ground between y0 and y1 (px)
export function rocks(g, r, n, y0, y1, col = '#5a2c1e', lit = '#ffb888') {
  for (let i = 0; i < n; i++) {
    const t = r(), y = y0 + (y1 - y0) * t, x = r() * W, s = 1.5 + t * 5 * r();
    disc(g, x + s * 0.4, y + s * 0.5, s * 1.3, 'rgba(0,0,0,0.25)', s * 0.35);
    blob(g, r, x, y, s, s * 0.7, col, 0.3, 6); blob(g, r, x - s * 0.25, y - s * 0.25, s * 0.55, s * 0.35, rgba(lit, 0.45), 0.3, 5);
  }
}
// water from y0 to y1 (px): gradient, a reflection column under a light at lx, and glints
export function water(g, r, y0, y1 = H, col = '#2a5a8a', o = {}) {
  g.fillStyle = lin(g, 0, y0, 0, y1, [[0, mix(col, o.sky || '#ffd0a0', 0.45)], [0.35, col], [1, mix(col, '#000010', 0.55)]]); g.fillRect(0, y0, W, y1 - y0);
  const lx = o.lx ?? W / 2, lc = o.glint || '255,236,200';
  for (let i = 0; i < (o.n ?? 70); i++) {
    const t = r(), y = y0 + (y1 - y0) * t * t, spread = 12 + t * 120, x = o.all ? r() * W : lx + (r() - 0.5) * spread, w = 2 + t * 10 * r();
    g.fillStyle = `rgba(${lc},${(0.15 + r() * 0.5) * (o.a ?? 1)})`; g.fillRect(x - w / 2, y, w, 0.5 + t);
  }
}
// rain / snow / dust streaks over the picture
export function rain(g, r, n = 120, col = '200,225,255', ang = 0.25, len = 9) { g.lineWidth = 0.5; for (let i = 0; i < n; i++) { const x = r() * W * 1.2, y = r() * H, l = len * (0.5 + r()); g.strokeStyle = `rgba(${col},${0.15 + r() * 0.35})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * ang, y + l); g.stroke(); } }
export function snow(g, r, n = 90) { for (let i = 0; i < n; i++) disc(g, r() * W, r() * H, 0.4 + r() * 1.1, `rgba(255,255,255,${0.3 + r() * 0.6})`); }
export function clouds(g, r, y, n = 4, col = '#ffffff', a = 0.5) { for (let i = 0; i < n; i++) { const x = r() * W, w = 50 + r() * 70; billow(g, r, x, y + (r() - 0.5) * 16, w, 9, col, a, 8); } }
// lightning from (x, y) down to y1
export function lightning(g, r, x, y, y1, col = '220,230,255') {
  const pts = [[x, y]]; let cx = x; for (let yy = y; yy < y1; yy += 6 + r() * 8) { cx += (r() - 0.5) * 16; pts.push([cx, yy]); }
  line(g, pts, `rgba(${col},0.25)`, 4); line(g, pts, `rgba(${col},0.95)`, 1); glow(g, cx, y1, 22, `rgba(${col},A)`, 0.6);
}
// plants. tree: kind 'pine' | 'round' | 'palm' | 'dead'
export function tree(g, r, x, base, h, kind = 'round', col = '#2f6a34', lit = '#b8e070') {
  g.fillStyle = '#2a1c14'; g.fillRect(x - h * 0.03, base - h * 0.45, h * 0.06, h * 0.45);
  if (kind === 'pine') for (let i = 0; i < 4; i++) { const yy = base - h * (0.25 + i * 0.19), w = h * (0.3 - i * 0.06); poly(g, [[x - w, yy], [x, yy - h * 0.3], [x + w, yy]], i % 2 ? col : mix(col, '#000000', 0.2)); poly(g, [[x - w, yy], [x, yy - h * 0.3], [x - w * 0.2, yy]], rgba(lit, 0.22)); }
  else if (kind === 'dead') { g.strokeStyle = '#2a1c14'; g.lineWidth = h * 0.03; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x, base - h * (0.4 + i * 0.12)); g.lineTo(x + (i % 2 ? 1 : -1) * h * 0.22, base - h * (0.6 + i * 0.1)); g.stroke(); } }
  else if (kind === 'palm') { g.strokeStyle = col; g.lineWidth = h * 0.05; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = -Math.PI * (0.1 + i * 0.16); g.beginPath(); g.moveTo(x, base - h * 0.45); g.quadraticCurveTo(x + Math.cos(a) * h * 0.3, base - h * 0.45 + Math.sin(a) * h * 0.4, x + Math.cos(a) * h * 0.45, base - h * 0.5 + Math.sin(a) * h * 0.12); g.stroke(); } }
  else { blob(g, r, x, base - h * 0.65, h * 0.3, h * 0.36, mix(col, '#000000', 0.25), 0.2); blob(g, r, x - h * 0.06, base - h * 0.72, h * 0.22, h * 0.25, col, 0.2); blob(g, r, x - h * 0.12, base - h * 0.8, h * 0.11, h * 0.1, rgba(lit, 0.5), 0.2); }
}
// a band of forest along base y (px), trees growing toward the viewer
export function forest(g, r, y, n = 30, h = 16, kind = 'pine', col = '#2f6a34', x0 = 0, x1 = W) { const xs = []; for (let i = 0; i < n; i++) xs.push([x0 + r() * (x1 - x0), r()]); xs.sort((a, b) => a[1] - b[1]); for (const [x, t] of xs) tree(g, r, x, y + t * h * 0.6, h * (0.6 + t * 0.6), kind, hexMix(col, '#103018', (1 - t) * 0.4)); }
// grass tufts / crop rows between y0 and y1 (px)
export function grass(g, r, y0, y1, n = 200, col = '#5c9a3a') { g.lineWidth = 0.7; for (let i = 0; i < n; i++) { const t = r(), x = r() * W, y = y0 + (y1 - y0) * t, h = 2 + t * 6; g.strokeStyle = mix(col, r() < 0.3 ? '#d8f080' : '#1a4020', r() * 0.5, 0.8); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 3, y - h * 0.6, x + (r() - 0.5) * 5, y - h); g.stroke(); } }
export function crops(g, r, y0, y1, col = '#6aa83a', vx = W / 2, rows = 14) { for (let i = 0; i <= rows; i++) { const xb = -W * 0.4 + (W * 1.8) * i / rows; g.strokeStyle = i % 2 ? col : mix(col, '#1a3a10', 0.45); g.lineWidth = 3; g.beginPath(); g.moveTo(vx + (xb - vx) * 0.08, y0); g.lineTo(xb, y1); g.stroke(); } g.fillStyle = lin(g, 0, y0, 0, y0 + 14, [[0, 'rgba(255,230,180,0.35)'], [1, 'rgba(255,230,180,0)']]); g.fillRect(0, y0, W, 14); }
