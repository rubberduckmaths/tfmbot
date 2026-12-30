// pack_b.js -- per-card pictures (see pack_a.js for the conventions and exemplars).
import * as K from './kit.js';
const { W, H } = K;

// local helpers: a stroked ellipse; a tapered column of gradient (pillars, trunks, pipes); a jet airliner; a helicopter
const ring = (g, x, y, rx, ry, col, lw = 1, rot = 0, a0 = 0, a1 = 7) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.ellipse(x, y, rx, ry, rot, a0, a1); g.stroke(); };
const pillar = (g, x, y0, y1, w0, w1, col, lit = '#ffffff') => K.poly(g, [[x - w0 / 2, y0], [x + w0 / 2, y0], [x + w1 / 2, y1], [x - w1 / 2, y1]], K.lin(g, x - w1 / 2, 0, x + w1 / 2, 0, [[0, K.mix(col, lit, 0.4)], [0.35, col], [1, K.mix(col, '#000000', 0.55)]]));
function liner(g, x, y, L, rot = 0, col = '#e8eaf0', fin = '#c03a30') {
  const h = L * 0.055; g.save(); g.translate(x, y); g.rotate(rot);
  K.poly(g, [[-L * 0.05, 0], [-L * 0.3, -L * 0.15], [-L * 0.22, -L * 0.15], [L * 0.12, 0]], K.mix(col, '#000000', 0.45));
  K.poly(g, [[-L * 0.4, -h * 0.4], [-L * 0.53, -L * 0.15], [-L * 0.45, -L * 0.15], [-L * 0.3, -h]], fin);
  g.fillStyle = K.lin(g, 0, -h, 0, h, [[0, K.mix(col, '#ffffff', 0.6)], [0.55, col], [1, K.mix(col, '#000000', 0.6)]]);
  g.beginPath(); g.moveTo(-L * 0.5, -h * 0.5); g.lineTo(L * 0.36, -h); g.quadraticCurveTo(L * 0.5, -h * 0.7, L * 0.5, h * 0.15); g.quadraticCurveTo(L * 0.44, h, L * 0.3, h); g.lineTo(-L * 0.36, h); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,214,150,0.95)'; for (let i = 0; i < 22; i++) g.fillRect(-L * 0.3 + i * L * 0.028, -h * 0.35, L * 0.014, h * 0.4);
  g.fillStyle = 'rgba(120,200,255,0.9)'; g.fillRect(L * 0.4, -h * 0.6, L * 0.05, h * 0.4);
  K.poly(g, [[L * 0.12, h * 0.4], [-L * 0.3, L * 0.17], [-L * 0.2, L * 0.17], [-L * 0.06, h * 0.4]], K.mix(col, '#606878', 0.3));
  K.glow(g, -L * 0.14, L * 0.085, L * 0.07, 'rgba(150,210,255,A)', 0.9); g.fillStyle = '#50545e'; g.beginPath(); g.roundRect(-L * 0.12, L * 0.06, L * 0.1, h * 0.9, h * 0.4); g.fill();
  g.restore();
}
function heli(g, x, y, s, col = '#20242e') {
  K.disc(g, x, y, s * 0.5, col, s * 0.26); K.line(g, [[x - s * 0.4, y - s * 0.05], [x - s * 1.2, y - s * 0.2]], col, s * 0.1); K.line(g, [[x - s * 1.2, y - s * 0.4], [x - s * 1.2, y]], col, s * 0.06);
  K.line(g, [[x - s * 0.9, y - s * 0.36], [x + s * 0.9, y - s * 0.36]], 'rgba(200,210,230,0.6)', 0.8); K.line(g, [[x, y - s * 0.36], [x, y - s * 0.2]], col, 1); K.disc(g, x + s * 0.25, y, s * 0.16, 'rgba(160,220,255,0.9)', s * 0.12);
}

// a big side-on ant (hero of a macro shot), body length ~s
function ant(g, x, y, s, col = '#6a2412') {
  const dk = K.mix(col, '#000000', 0.45); g.save(); g.translate(x, y);
  for (const [hx, fx] of [[-0.06, -0.34], [0.02, 0.04], [0.1, 0.4]]) for (const off of [0.06, 0]) K.line(g, [[s * hx, 0], [s * ((hx + fx) / 2 + off), -s * 0.2], [s * (fx + off), s * 0.3]], off ? dk : col, s * 0.022);
  const seg = (cx, cy, rx, ry) => { g.fillStyle = K.rad(g, s * (cx - rx * 0.3), s * (cy - ry * 0.5), 0, s * cx, s * cy, s * rx, [[0, K.mix(col, '#ffd0a0', 0.55)], [0.5, col], [1, dk]]); g.beginPath(); g.ellipse(s * cx, s * cy, s * rx, s * ry, -0.15, 0, 7); g.fill(); };
  seg(-0.36, -0.04, 0.22, 0.14); seg(-0.13, 0, 0.04, 0.04); seg(0.02, -0.04, 0.13, 0.075); seg(0.24, -0.1, 0.09, 0.08);
  for (const o of [0, 0.03]) K.line(g, [[s * 0.28, -s * 0.16], [s * (0.36 + o), -s * 0.3], [s * (0.5 + o), -s * 0.25]], dk, s * 0.012);
  K.line(g, [[s * 0.31, -s * 0.06], [s * 0.37, -s * 0.03]], dk, s * 0.02); K.disc(g, s * 0.27, -s * 0.12, s * 0.018, '#0a0a0a');
  g.restore();
}
// a balloon gas collector with an intake funnel hanging into the clouds
function collector(g, r, x, y, R) {
  K.poly(g, [[x - R * 0.16, y + R * 1.3], [x + R * 0.16, y + R * 1.3], [x + R * 0.7, y + R * 3], [x - R * 0.7, y + R * 3]], K.lin(g, x - R, 0, x + R, 0, [[0, 'rgba(240,240,250,0.75)'], [0.5, 'rgba(150,160,180,0.55)'], [1, 'rgba(40,40,60,0.7)']]));
  for (let i = 1; i < 4; i++) ring(g, x, y + R * (1.3 + i * 0.42), R * (0.16 + i * 0.135), R * 0.05, 'rgba(255,255,255,0.5)', 0.7);
  K.glow(g, x, y + R * 3, R * 1.2, 'rgba(255,240,200,A)', 0.8); ring(g, x, y + R * 3, R * 0.7, R * 0.12, 'rgba(255,250,230,0.9)', 1.2);
  for (const d of [-1, 1]) K.line(g, [[x + d * R * 0.8, y + R * 0.5], [x + d * R * 0.3, y + R * 1.1]], '#30323a', 0.7);
  K.sphere(g, x, y, R, (gg) => { for (let i = 0; i < 4; i++) K.disc(gg, x, y, R * Math.cos(i * 0.42) * 1.02, i % 2 ? '#e8e0d0' : '#c8733a', R * 1.02); }, { light: [-0.5, -0.7], night: 0.6 });
  g.fillStyle = '#3a3e4a'; g.beginPath(); g.roundRect(x - R * 0.36, y + R * 1.05, R * 0.72, R * 0.3, 2); g.fill(); for (let i = 0; i < 4; i++) K.disc(g, x - R * 0.24 + i * R * 0.16, y + R * 1.2, Math.max(0.5, R * 0.04), 'rgba(255,214,150,0.95)');
}
// a metal "tree" with glowing leaf panels
function artTree(g, x, base, h) {
  pillar(g, x, base - h * 0.6, base, h * 0.035, h * 0.08, '#8a94a0', '#e0fff0');
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * (0.08 + i * 0.14), L = h * (0.3 + 0.12 * Math.sin(i * 2.1 + 1)), tx = x + Math.cos(a) * L, ty = base - h * 0.58 + Math.sin(a) * L;
    K.line(g, [[x, base - h * 0.58], [tx, ty]], '#6a7480', h * 0.014); K.glow(g, tx, ty, h * 0.16, 'rgba(120,255,150,A)', 0.5);
    g.save(); g.translate(tx, ty); g.rotate(a + 0.5); g.fillStyle = K.lin(g, 0, -h * 0.05, 0, h * 0.05, [[0, '#d0ffb0'], [0.5, '#40c060'], [1, '#106030']]); g.beginPath(); g.moveTo(-h * 0.1, 0); g.quadraticCurveTo(0, -h * 0.09, h * 0.12, 0); g.quadraticCurveTo(0, h * 0.09, -h * 0.1, 0); g.fill(); K.line(g, [[-h * 0.1, 0], [h * 0.12, 0]], 'rgba(230,255,220,0.8)', 0.6); g.restore();
  }
}

// a glass bioreactor column of glowing broth; a leafy bush with berries; a lab flask
function reactor(g, r, x, base, w, h, col = '#70f090') {
  K.glow(g, x, base - h * 0.4, h * 0.7, K.rgba(col, 1).replace(',1)', ',A)'), 0.45);
  g.fillStyle = K.lin(g, 0, base - h, 0, base, [[0, K.rgba(col, 0.15)], [0.3, K.rgba(col, 0.55)], [1, K.mix(col, '#0a4020', 0.5, 0.95)]]); g.beginPath(); g.roundRect(x - w / 2, base - h, w, h, w / 2); g.fill();
  for (let i = 0; i < 16; i++) K.disc(g, x + (r() - 0.5) * w * 0.7, base - 6 - r() * h * 0.8, 0.6 + r() * 1.4, 'rgba(235,255,240,0.7)');
  g.strokeStyle = 'rgba(235,250,255,0.7)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x - w / 2, base - h, w, h, w / 2); g.stroke(); K.line(g, [[x - w * 0.28, base - h * 0.85], [x - w * 0.28, base - h * 0.3]], 'rgba(255,255,255,0.55)', 1.6);
  pillar(g, x, base - 5, base + 3, w * 1.1, w * 1.4, '#4a505c'); pillar(g, x, base - h - 4, base - h + 4, w * 0.5, w * 0.8, '#4a505c');
}
function bush(g, r, x, base, s, col = '#3a7a34', berry = '#d02838') {
  const dk = K.mix(col, '#0a2a14', 0.4), big = s > 30;
  K.disc(g, x + s * 0.08, base, s * 0.66, 'rgba(0,0,0,0.25)', s * 0.07);
  for (let i = 0; i < 3; i++) K.line(g, [[x + (i - 1) * s * 0.05, base], [x + (i - 1) * s * 0.2, base - s * 0.22]], '#2a1a12', Math.max(0.6, s * 0.03));
  K.blob(g, r, x, base - s * 0.2, s * 0.5, s * 0.2, dk, 0.15, 11);
  const n = big ? 22 : 12;
  for (let i = 0; i < n; i++) {                                                      // leaf clumps: dark and low at the back, light and high in front
    const t = i / (n - 1), a = r() * Math.PI, d = (1 - t * 0.5) * s * 0.42, cx = x + Math.cos(a) * d * 1.05 - t * s * 0.1, cy = base - s * 0.26 - Math.sin(a) * d * 0.72 - t * s * 0.1, q = s * (0.2 - t * 0.05);
    K.blob(g, r, cx, cy, q * 1.15, q * 0.85, K.mix(K.hexMix(col, '#0a2a14', 0.5), '#c8e870', t * 0.75), 0.25, 9);
    if (big) K.blob(g, r, cx - q * 0.3, cy - q * 0.35, q * 0.5, q * 0.28, K.mix(col, '#e8f890', 0.2 + t * 0.45, 0.4), 0.3, 7);
  }
  if (big) for (let i = 0; i < 40; i++) { const a = r() * 7, d = Math.sqrt(r()), lx = x + Math.cos(a) * d * s * 0.5 - s * 0.05, ly = base - s * 0.4 + Math.sin(a) * d * s * 0.3; g.fillStyle = K.mix(col, i % 2 ? '#e8f890' : '#0a2a10', 0.45, 0.6); g.beginPath(); g.ellipse(lx, ly, s * 0.035, s * 0.016, a, 0, 7); g.fill(); }
  for (let i = 0; i < 14; i++) { const a = r() * 7, d = Math.sqrt(r()), bx = x + Math.cos(a) * d * s * 0.46 - s * 0.03, by = base - s * 0.38 + Math.sin(a) * d * s * 0.27, br = Math.max(0.7, s * 0.032); K.disc(g, bx + br * 0.2, by + br * 0.25, br, 'rgba(0,0,0,0.3)'); K.disc(g, bx, by, br, berry); K.disc(g, bx - br * 0.3, by - br * 0.35, Math.max(0.3, br * 0.35), 'rgba(255,255,255,0.7)'); }
}
function flask(g, x, base, s, col) {
  g.fillStyle = K.rgba(col, 0.8); g.beginPath(); g.moveTo(x - s * 0.5, base); g.lineTo(x - s * 0.14, base - s * 0.6); g.lineTo(x + s * 0.14, base - s * 0.6); g.lineTo(x + s * 0.5, base); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(235,250,255,0.8)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x - s * 0.5, base); g.lineTo(x - s * 0.14, base - s * 0.6); g.lineTo(x - s * 0.14, base - s); g.moveTo(x + s * 0.14, base - s); g.lineTo(x + s * 0.14, base - s * 0.6); g.lineTo(x + s * 0.5, base); g.closePath(); g.stroke(); K.glow(g, x, base - s * 0.3, s, K.rgba(col, 1).replace(',1)', ',A)'), 0.4);
}

// a standing person as a dark silhouette with shoulders (o.rim = a light colour along the lit side, o.dir flips)
function person(g, x, base, s, col = '#0a0c14', o = {}) {
  g.save(); g.translate(x, base); g.scale(o.dir ?? 1, 1); g.fillStyle = col;
  g.beginPath(); g.moveTo(-s * 0.1, 0); g.lineTo(-s * 0.115, -s * 0.46); g.quadraticCurveTo(-s * 0.175, -s * 0.6, -s * 0.165, -s * 0.76); g.quadraticCurveTo(-s * 0.15, -s * 0.825, -s * 0.045, -s * 0.835);
  g.lineTo(s * 0.045, -s * 0.835); g.quadraticCurveTo(s * 0.15, -s * 0.825, s * 0.165, -s * 0.76); g.quadraticCurveTo(s * 0.175, -s * 0.6, s * 0.115, -s * 0.46); g.lineTo(s * 0.1, 0); g.lineTo(s * 0.012, 0); g.lineTo(0, -s * 0.4); g.lineTo(-s * 0.012, 0); g.closePath(); g.fill();
  g.fillRect(-s * 0.028, -s * 0.87, s * 0.056, s * 0.05); g.beginPath(); g.ellipse(s * 0.008, -s * 0.915, s * 0.06, s * 0.074, 0, 0, 7); g.fill();
  if (o.rim) { K.line(g, [[-s * 0.05, -s * 0.835], [-s * 0.15, -s * 0.82], [-s * 0.168, -s * 0.74], [-s * 0.165, -s * 0.6], [-s * 0.115, -s * 0.46]], o.rim, Math.max(0.6, s * 0.014), true); ring(g, s * 0.008, -s * 0.915, s * 0.06, s * 0.074, o.rim, Math.max(0.6, s * 0.014), 0, 2.6, 4.6); }
  g.restore();
}
// the kit stag and the kit suited figure, under the names the painters use
const deer = (g, r, x, base, s, col = '#8a5430', dir = 1, o = {}) => K.beast(g, r, x, base, s, col, { kind: 'stag', dir, ...o });
const astro = (g, x, base, s, col = '#e8e4dc', o = {}) => K.figure(g, x, base, s, col, o);

export default {
  'AI Central': (g, r) => {
    K.room(g, r, { wall: '#070b16', fy: 132, glow: '#40c0ff' });
    // server aisles converging on the core: P(side, depth, height)
    const P = (d, t, v) => { const s = 1 - 0.72 * t; return [180 + d * (178 - 128 * t), 90 + v * s]; };
    for (let i = 4; i >= 0; i--) for (const d of [-1, 1]) {
      const t0 = i / 5, t1 = (i + 0.78) / 5;
      K.poly(g, [P(d, t0, -84), P(d, t1, -84), P(d, t1, 62), P(d, t0, 62)], K.lin(g, 0, 0, 0, H, [[0, '#0b1222'], [1, '#1c2c4c']]), 'rgba(90,200,255,0.3)', 0.5);
      for (let k = 0; k < 10; k++) for (let j = 0; j < 4; j++) if (r() < 0.75) { const p = P(d, t0 + (t1 - t0) * (0.15 + j * 0.23), -74 + k * 14); K.disc(g, p[0], p[1], 1.2 * (1 - 0.6 * t0), r() < 0.15 ? 'rgba(255,170,80,0.9)' : 'rgba(90,220,255,0.9)'); }
    }
    for (const x of [-30, -12, 12, 30]) K.line(g, [[180 + x * 3, 0], [180 + x * 1.4, 36], [180 + x * 0.3, 60]], 'rgba(60,160,220,0.55)', 1.2, true);
    K.glow(g, 180, 82, 90, 'rgba(80,200,255,A)', 0.7); pillar(g, 180, 100, 150, 12, 30, '#1a2238', '#60d0ff');
    K.sphere(g, 180, 80, 22, (gg) => { gg.fillStyle = '#0c3050'; gg.fillRect(150, 50, 60, 60); }, { light: [-0.4, -0.7], night: 0.5, rim: '#a0e8ff' });
    for (let i = 4; i > 0; i--) ring(g, 180, 80, 10 + i * 7, (10 + i * 7) * 0.35, `rgba(140,230,255,${0.2 + i * 0.12})`, 1, i * 0.8);
    K.glow(g, 180, 80, 24, 'rgba(200,245,255,A)', 0.9); K.disc(g, 180, 80, 6, '#f0fcff');
    K.disc(g, 180, 156, 50, 'rgba(80,200,255,0.18)', 8); person(g, 180, 174, 36, '#03050a', { rim: 'rgba(140,225,255,0.7)' });
  },
  'Acquired Company': (g, r) => {
    K.backdrop(g, r, 'dusk', { hy: 0.85 }); K.sun(g, 92, 132, 8, '255,200,150'); K.planet(g, r, 292, 34, 9, 'moon');
    for (let i = 0; i < 18; i++) { const x = i * 21 + r() * 6 - 8, h = 30 + r() * 50; K.tower(g, r, x, 180, 12 + r() * 8, h, { col: '#1c2034', round: r() < 0.25, dens: 0.45 }); }
    K.tower(g, r, 146, 180, 68, 104, { col: '#2a3048', dens: 0.55 }); K.tower(g, r, 160, 76, 40, 44, { col: '#2e3450', spire: 18, dens: 0.6 });
    // the new owner's colours being unrolled down the face
    for (const x of [112, 250]) K.poly(g, [[x, 180], [(x + 180) / 2 - 12, 34], [(x + 180) / 2 + 16, 34]], 'rgba(255,240,200,0.09)'); K.glow(g, 180, 86, 70, 'rgba(255,200,100,A)', 0.4);
    g.fillStyle = K.lin(g, 164, 0, 196, 0, [[0, '#ffe070'], [0.25, '#e8a030'], [0.5, '#ffd868'], [0.75, '#d08a24'], [1, '#8a5010']]); g.beginPath(); g.moveTo(164, 40); g.lineTo(196, 40); g.lineTo(197, 134); g.lineTo(180, 122); g.lineTo(163, 134); g.closePath(); g.fill();
    K.poly(g, [[174, 40], [186, 40], [186, 126], [180, 122], [174, 126]], K.lin(g, 174, 0, 186, 0, [[0, '#3a4ab0'], [1, '#1a2468']])); K.line(g, [[162, 40], [198, 40]], '#fff0c0', 2);
    K.crane(g, 204, 76, 34, -30, '#d0a030'); heli(g, 96, 52, 14); K.poly(g, [[100, 56], [150, 110], [176, 96]], 'rgba(255,240,200,0.14)');
    K.lights(g, r, 0, W, 174, 70, '255,214,150', 8);
  },
  'Acquired Space Agency': (g, r) => {
    K.backdrop(g, r, 'day', { hy: 0.8 }); K.clouds(g, r, 34, 4, '#ffffff', 0.5); K.water(g, r, 136, 150, '#3a7aa8', { all: true, n: 30, sky: '#cfe6f4' });
    const hy = K.ground(g, r, 0.82, '#5a7a50', { far: false, lit: '#fff0d0' });
    K.block(g, r, 54, hy + 4, 50, 58, '#c8ccd0', { roof: 'slope', stripe: '#3060c0' }); K.dish(g, 304, hy + 6, 34, -0.9); K.mast(g, 226, hy + 4, 112, '#8a8f9a');
    for (const k of [0.3, 0.55, 0.8]) K.line(g, [[226, hy + 4 - 112 * k], [200, hy + 8 - 112 * k]], '#8a8f9a', 1.4);
    K.billow(g, r, 180, hy + 2, 150, 22, '#ffffff', 0.75, 14); K.billow(g, r, 180, hy - 6, 70, 26, '#ffe0b0', 0.7, 8);
    K.rocket(g, r, 180, 70, 84, -Math.PI / 2, { flame: 54, stripe: '#2050c0', fin: '#2050c0' }); K.glow(g, 180, 126, 46, 'rgba(255,220,150,A)', 0.8);
    K.flock(g, r, 96, 60, 8, 4); K.people(g, r, 290, hy + 20, 5, 12, '#1a2028');
  },
  'Adaptation Technology': (g, r) => {
    K.room(g, r, { wall: '#10141c', fy: 150, glow: '#80e0c0' });
    K.glow(g, 60, 86, 130, 'rgba(90,170,255,A)', 0.6); K.glow(g, 300, 86, 130, 'rgba(255,120,50,A)', 0.6);
    g.fillStyle = '#1c2636'; g.beginPath(); g.roundRect(28, 30, 20, 108, 5); g.fill(); g.fillStyle = '#2c1a12'; g.beginPath(); g.roundRect(306, 30, 30, 108, 5); g.fill();
    for (let i = 0; i < 5; i++) {                                                   // freezing jets on one wall, heater coils on the other
      const y = 44 + i * 20; K.line(g, [[310, y], [315, y + 6], [321, y], [327, y + 6], [332, y]], 'rgba(255,170,80,0.95)', 2, true); K.glow(g, 321, y + 3, 18, 'rgba(255,140,60,A)', 0.55);
      K.disc(g, 40, y + 3, 3.2, '#b8d8f0'); K.billow(g, r, 82, y + 3, 70, 7, '#d8f0ff', 0.2, 5);
    }
    // the test capsule: frost on one side, heat on the other, the plant thriving in both
    g.fillStyle = K.lin(g, 136, 0, 224, 0, [[0, 'rgba(120,190,255,0.4)'], [0.5, 'rgba(200,255,220,0.14)'], [1, 'rgba(255,150,80,0.4)']]); g.beginPath(); g.roundRect(136, 20, 88, 130, 42); g.fill();
    K.disc(g, 180, 138, 38, '#4a3020', 9); K.tree(g, r, 180, 138, 92, 'round', '#3a9a48', '#d8f080');
    for (let i = 0; i < 40; i++) K.disc(g, 138 + r() * 34, 30 + r() * 110, 0.5 + r(), 'rgba(235,248,255,0.8)');
    K.sparks(g, r, 206, 90, 34, 26, '255,170,90');
    g.strokeStyle = 'rgba(235,248,255,0.7)'; g.lineWidth = 1.4; g.beginPath(); g.roundRect(136, 20, 88, 130, 42); g.stroke(); K.line(g, [[150, 44], [146, 100]], 'rgba(255,255,255,0.5)', 3);
    pillar(g, 180, 146, 160, 100, 120, '#3a4254'); pillar(g, 180, 8, 22, 60, 80, '#3a4254');
    K.screen(g, r, 246, 100, 34, 22, 'chart', '120,240,160'); astro(g, 268, 172, 40, '#d8dce4', { dir: -1, visor: '#70e0c0' });
  },
  'Adapted Lichen': (g, r) => {
    K.backdrop(g, r, 'mars', { hy: 0.56 }); K.sun(g, 78, 52, 5, '255,240,220');
    const hy = K.ground(g, r, 0.6, '#8a4a30'); K.mesa(g, r, 286, hy + 4, 90, 38); K.rocks(g, r, 16, hy + 8, H);
    K.disc(g, 196, 162, 100, 'rgba(0,0,0,0.3)', 12);
    K.blob(g, r, 185, 122, 84, 46, '#4a2a22', 0.16, 11); K.blob(g, r, 172, 110, 64, 32, '#7a4a38', 0.2, 9); K.blob(g, r, 150, 94, 34, 11, 'rgba(255,200,150,0.35)');
    // lichen rosettes: a lobed rim, a darker heart, pale fruiting dots
    for (let i = 0; i < 20; i++) {
      const a = r() * 7, d = Math.sqrt(r()), x = 182 + Math.cos(a) * d * 66, y = 120 + Math.sin(a) * d * 34, s = 5 + r() * 9, c = ['#a8c84a', '#d8b030', '#7fae6a', '#d8dca8'][i % 4];
      K.blob(g, r, x, y, s, s * 0.7, K.mix(c, '#203010', 0.15, 0.9), 0.4, 11); K.blob(g, r, x, y, s * 0.6, s * 0.4, K.mix(c, '#203010', 0.45, 0.8), 0.4, 8); K.disc(g, x - 1, y - 1, s * 0.16, K.mix(c, '#ffffff', 0.6));
    }
    K.grass(g, r, 150, 172, 40, '#8aa84a');
  },
  'Advanced Alloys': (g, r) => {
    K.room(g, r, { wall: '#140e0c', fy: 140, glow: '#ff9040' }); K.glow(g, 214, 120, 150, 'rgba(255,130,50,A)', 0.5);
    K.line(g, [[150, 0], [158, 46]], '#50484a', 1.5); K.line(g, [[206, 0], [198, 40]], '#50484a', 1.5);
    K.beam(g, 208, 60, 214, 130, '255,170,70', 3.5);
    g.save(); g.translate(178, 62); g.rotate(0.4);                                   // the tilted ladle
    K.poly(g, [[-28, -20], [28, -20], [21, 24], [-21, 24]], K.lin(g, -28, 0, 28, 0, [[0, '#6a6470'], [0.4, '#3a3840'], [1, '#ff9a50']])); K.disc(g, 0, -20, 28, '#ffd870', 7); K.disc(g, 0, -20, 20, '#fff6d0', 4);
    g.restore();
    K.poly(g, [[186, 150], [192, 132], [238, 132], [244, 150]], '#2a2628'); K.disc(g, 215, 133, 22, '#ffe090', 3.5); K.glow(g, 214, 132, 46, 'rgba(255,200,110,A)', 0.9);
    g.fillStyle = '#2c2a30'; g.fillRect(40, 154, 150, 4);
    for (let i = 0; i < 4; i++) { const x = 150 - i * 34, c = K.mix('#ffd070', '#9aa6bc', i / 3); K.poly(g, [[x, 154], [x + 6, 138], [x + 30, 138], [x + 27, 154]], c); K.poly(g, [[x + 6, 138], [x + 30, 138], [x + 29, 143], [x + 4, 143]], 'rgba(255,255,255,0.4)'); K.poly(g, [[x + 27, 154], [x + 30, 138], [x + 33, 141], [x + 31, 154]], 'rgba(0,0,0,0.35)'); if (i < 3) K.glow(g, x + 15, 146, 26 - i * 5, 'rgba(255,170,80,A)', 0.7 - i * 0.2); }
    K.sparks(g, r, 214, 122, 50, 60); astro(g, 290, 172, 42, '#b8b0a0', { dir: -1, visor: '#ffb040', arm: true });
  },
  'Advanced Ecosystems': (g, r) => {
    g.fillStyle = K.lin(g, 0, 0, 0, H, [[0, '#e8f4b0'], [0.5, '#6aa858'], [1, '#143a22']]); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) K.billow(g, r, i * 44, 70 + r() * 30, 70, 50, i % 2 ? '#2f6a34' : '#4a8a40', 0.5, 5); K.haze(g, 30, 130, '#e0f4a8', 0.5);
    K.glow(g, 190, 60, 150, 'rgba(255,250,190,A)', 0.5); for (let i = 0; i < 5; i++) K.poly(g, [[150 + i * 30, 0], [172 + i * 30, 0], [120 + i * 34, H], [80 + i * 34, H]], 'rgba(255,250,200,0.1)');
    for (const [x, w] of [[120, 7], [226, 6], [262, 9]]) pillar(g, x, 0, 132, w * 0.8, w, '#3a5a38', '#c8e080');           // far trunks in the haze
    K.ridge(g, r, 0.74, 5, '#2a5a2a', { lit: '#e8f080', rim: 'rgba(230,250,150,0.4)' });
    for (const [x, w] of [[26, 26], [84, 12], [304, 16], [340, 30]]) { pillar(g, x, 0, 172, w * 0.8, w * 1.3, '#2a1c14', '#c8e080'); K.blob(g, r, x, 6, w * 2.2, 22, '#1c4a24', 0.3); }
    deer(g, r, 176, 162, 84, '#9a5c30'); K.bird(g, 84, 74, 16, '#c04030', 0, { perch: true }); K.line(g, [[84, 76], [110, 72]], '#2a1c14', 2.5);
    K.grass(g, r, 138, H, 240, '#4a8a3a');
    for (let i = 0; i < 7; i++) { const x = 100 + i * 28 + r() * 10, y = 164 + r() * 10, s = 3 + r() * 3; K.line(g, [[x, y], [x, y - s * 1.6]], '#e8e0c8', 1.4); K.glow(g, x, y - s * 1.8, s * 3, 'rgba(255,170,90,A)', 0.5); g.fillStyle = '#e0603a'; g.beginPath(); g.ellipse(x, y - s * 1.6, s, s * 0.7, 0, Math.PI, 0); g.fill(); }
    for (const [x, y, c] of [[130, 96, '#f0c040'], [268, 62, '#60c0f0'], [276, 122, '#f08060'], [112, 130, '#f0f0f0']]) K.bug(g, x, y, 9, 'butterfly', c, r() - 0.5);
  },
  'Aerobraked Ammonia Asteroid': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 110, starY: 1 }); K.planet(g, r, 50, 310, 262, 'mars', { light: [0.5, -1], atmW: 0.05 });
    for (const [x, y, a, b] of [[96, 132, 70, 12], [196, 166, 60, 14], [30, 96, 50, 9], [120, 176, 40, 8]]) K.blob(g, r, x, y, a, b, 'rgba(80,30,20,0.22)', 0.35, 10); K.crater(g, 150, 128, 16, '#8a4630', '#e8a070'); K.crater(g, 64, 160, 24, '#8a4630', '#e8a070');
    // skimming the top of the air: a long pale-green ammonia trail curving round the limb
    for (let i = 0; i < 9; i++) K.billow(g, r, 214 + i * 16, 74 + i * i * 0.9, 22 + i * 3, 10 + i, '#c8ffd8', 0.3 - i * 0.025, 5);
    K.comet(g, r, 200, 70, 170, -2.82, '190,255,210', 8); K.glow(g, 186, 76, 40, 'rgba(255,170,90,A)', 0.8);
    g.save(); g.lineCap = 'round'; for (let i = 0; i < 4; i++) ring(g, 202, 70, 31, 31, `rgba(255,${200 + i * 14},${140 + i * 26},${0.12 + i * 0.12})`, 9 - i * 2.4, 0, 2.2 + i * 0.05, 3.95 - i * 0.05); g.restore(); K.asteroid(g, r, 202, 70, 27, { col: '#7a8a80', light: [-0.8, 0.3] });
    K.sparks(g, r, 240, 80, 40, 24, '210,255,220');
  },
  'Air Raid': (g, r) => {
    K.backdrop(g, r, 'venus', { hy: 0.75 }); K.clouds(g, r, 126, 4, '#d8a050', 0.4); K.clouds(g, r, 158, 7, '#fff0c0', 0.65);
    K.blimp(g, 300, 60, 40, '#c8b890'); K.blimp(g, 196, 104, 130, '#d8d0c0');
    K.billow(g, r, 246, 66, 46, 40, '#3a2a20', 0.6, 9); K.fire(g, r, 222, 92, 26, 22); K.blast(g, r, 232, 90, 10);
    for (const [x, y, a] of [[86, 44, 0.42], [58, 86, 0.2], [128, 28, 0.62]]) {              // the raiders dive in, guns firing
      K.beam(g, x + 18 * Math.cos(a), y + 18 * Math.sin(a), x + 70 * Math.cos(a), y + 70 * Math.sin(a), '255,90,60', 1.1, 0.8); K.shuttle(g, x, y, 36, a, '#343846', { flame: 12 });
    }
    for (let i = 0; i < 5; i++) K.coin(g, 180 + i * 9 + r() * 4, 130 + i * 6 + r() * 8, 3.5);   // the loot spills out
  },
  'Airliners': (g, r) => {
    K.backdrop(g, r, 'dawn', { hy: 0.78 }); K.sun(g, 66, 120, 7); K.planet(g, r, 300, 30, 6, 'moon');
    K.poly(g, [[196, 150], [240, 116], [262, 112], [292, 114], [344, 150]], K.lin(g, 0, 110, 0, 150, [[0, '#a87a80'], [1, '#e8b8a8']]));   // Olympus above the cloud sea
    K.clouds(g, r, 142, 7, '#ffd8c8', 0.6); K.clouds(g, r, 166, 9, '#ffffff', 0.75);
    K.line(g, [[330, 44], [262, 52]], 'rgba(255,255,255,0.45)', 1.5); liner(g, 256, 52, 30, 0.1, '#d8dce8', '#3060c0');
    liner(g, 176, 88, 190, -0.07);
  },
  'Algae': (g, r) => {
    // seen from orbit: a green bloom wound into a great spiral by the current
    g.fillStyle = K.rad(g, 180, 92, 10, 180, 90, 240, [[0, '#2f8fa0'], [0.5, '#17587c'], [1, '#0a2844']]); g.fillRect(0, 0, W, H);
    for (let k = 0; k < 30; k++) {
      const pts = [], a0 = (k % 3) * 2.094 + (r() - 0.5) * 0.9, t0 = 0.2 + r() * 3, n = 8 + r() * 12 | 0, w = 0.92 + r() * 0.16;
      for (let i = 0; i < n; i++) { const t = t0 + i * 0.16, R = 9 * Math.exp(0.42 * t) * w; pts.push([180 + Math.cos(a0 + t * 1.5) * R * 1.5, 92 + Math.sin(a0 + t * 1.5) * R * 0.8]); }
      K.line(g, pts, K.mix('#2fc070', '#d0f060', r(), 0.14 + r() * 0.2), 3 + r() * 12, true); if (r() < 0.6) K.line(g, pts, 'rgba(225,255,170,0.45)', 0.6 + r() * 1.4, true);
    }
    K.glow(g, 180, 92, 44, 'rgba(210,255,160,A)', 0.55); K.cells(g, r, 180, 92, 120, 40, '#c8f080', 'round', 1.2);
    K.blob(g, r, 334, 190, 112, 62, '#d8c090', 0.2, 11); K.blob(g, r, 344, 196, 98, 50, '#5a8a3a', 0.2, 11); K.blob(g, r, 20, -6, 70, 30, '#d8c090', 0.25, 10); K.blob(g, r, 14, -12, 60, 26, '#6a8a44', 0.25, 10);
    K.line(g, [[96, 138], [80, 141]], 'rgba(255,255,255,0.5)', 0.8); K.line(g, [[96, 138], [82, 133]], 'rgba(255,255,255,0.5)', 0.8); K.disc(g, 98, 138, 2.6, '#f4f4f0', 1.1);
    K.billow(g, r, 90, 44, 80, 22, '#ffffff', 0.3); K.billow(g, r, 262, 146, 70, 18, '#ffffff', 0.28);
  },
  'Allied Bank': (g, r) => {
    K.room(g, r, { wall: '#1c1814', fy: 144, glow: '#ffc860' });
    for (const x of [34, 80, 286, 330]) { pillar(g, x, 10, 144, 13, 15, '#8a8070', '#ffe8b0'); pillar(g, x, 4, 10, 22, 16, '#a09480', '#ffe8b0'); }
    K.glow(g, 172, 86, 130, 'rgba(255,200,100,A)', 0.55);
    K.disc(g, 172, 84, 62, '#3a3e4a'); ring(g, 172, 84, 58, 58, '#8a90a0', 5);
    g.save(); g.beginPath(); g.arc(172, 84, 50, 0, 7); g.clip(); g.fillStyle = K.rad(g, 172, 90, 4, 172, 84, 52, [[0, '#fff0b0'], [0.6, '#e0a030'], [1, '#6a4010']]); g.fillRect(120, 30, 104, 108);
    for (let i = 0; i < 7; i++) K.coins(g, 132 + i * 13, 132 - (i % 3) * 5, 5 + (i * 3) % 5, 6); g.restore();
    // the vault door swung open, seen edge-on
    g.fillStyle = K.lin(g, 228, 0, 268, 0, [[0, '#c8ccd8'], [0.5, '#6a7080'], [1, '#2a2e38']]); g.beginPath(); g.ellipse(248, 84, 20, 60, 0, 0, 7); g.fill(); ring(g, 248, 84, 20, 60, 'rgba(255,230,170,0.6)', 1.2);
    ring(g, 252, 84, 7, 20, '#2a2e38', 2); for (let i = 0; i < 6; i++) K.line(g, [[252 - Math.cos(i * 0.524) * 10, 84 - Math.sin(i * 0.524) * 28], [252 + Math.cos(i * 0.524) * 10, 84 + Math.sin(i * 0.524) * 28]], '#2a2e38', 1.2);
    K.poly(g, [[124, 144], [220, 144], [260, H], [84, H]], 'rgba(255,210,120,0.22)'); person(g, 112, 172, 46, '#0c0a08', { rim: 'rgba(255,215,140,0.6)', dir: -1 }); person(g, 144, 176, 50, '#0c0a08', { rim: 'rgba(255,215,140,0.6)', dir: -1 }); K.coins(g, 200, 166, 6, 8); K.coins(g, 218, 170, 3, 8);
  },
  'Anti-Gravity Technology': (g, r) => {
    K.backdrop(g, r, 'night', { hy: 0.7 }); const hy = K.ground(g, r, 0.76, '#3a2c3c', { air: '#40507a', lit: '#80e0ff' });
    K.poly(g, [[120, hy + 16], [240, hy + 16], [214, 40], [146, 40]], K.lin(g, 0, 40, 0, hy + 16, [[0, 'rgba(120,230,255,0)'], [1, 'rgba(120,230,255,0.22)']]));
    for (let i = 0; i < 5; i++) ring(g, 180, hy + 16 - i * 16, 62 - i * 7, 9 - i, `rgba(140,235,255,${0.7 - i * 0.13})`, 1.4);
    K.glow(g, 180, hy + 16, 80, 'rgba(100,220,255,A)', 0.6);
    for (let i = 0; i < 12; i++) { const x = 126 + r() * 108, y = 40 + r() * 86, s = 2 + r() * 4; K.blob(g, r, x, y, s, s * 0.7, '#6a5a60', 0.3, 6); K.disc(g, x, y + s, s, 'rgba(140,235,255,0.35)', 1); }
    g.save(); g.translate(180, 70); g.rotate(-0.16); K.rover(g, 0, 16, 64, '#d8dce0'); K.disc(g, 0, 18, 30, 'rgba(140,235,255,0.5)', 2); g.restore();   // a ten-tonne rover, floating
    K.block(g, r, 40, hy + 8, 36, 16, '#2a3044', { win: 0.6, winCol: '140,230,255' }); astro(g, 96, hy + 22, 30, '#d0d4dc', { arm: true, visor: '#80e0ff' }); astro(g, 272, hy + 24, 32, '#d0d4dc', { dir: -1, visor: '#80e0ff' });
  },
  'Ants': (g, r) => {
    g.fillStyle = K.lin(g, 0, 0, 0, H, [[0, '#c8dc80'], [0.6, '#5a8a3a'], [1, '#2a4a20']]); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) K.billow(g, r, r() * W, r() * 110, 80, 40, i % 2 ? '#f0f4a8' : '#3a6a30', 0.3, 4);      // out-of-focus leaves
    K.poly(g, [[222, 150], [258, 98], [280, 84], [302, 96], [350, 150]], K.lin(g, 222, 0, 350, 0, [[0, '#b08050'], [0.4, '#8a5a38'], [1, '#4a2c1c']])); K.disc(g, 281, 89, 8, '#1a0e08', 3);
    K.ridge(g, r, 0.8, 4, '#6a4428', { lit: '#f0e0a0', rim: 'rgba(240,220,150,0.4)' });
    for (let i = 0; i < 6; i++) K.bug(g, 236 + i * 7.5, 140 - i * 8.6, 7, 'ant', '#3a140c', -0.85);
    ant(g, 158, 112, 150); K.glow(g, 216, 108, 22, 'rgba(150,255,160,A)', 0.7); K.cells(g, r, 216, 108, 7, 7, '#90f0a0', 'round', 4);   // carrying off a clump of microbes
    for (let i = 0; i < 9; i++) { const x = r() * W; K.line(g, [[x, H], [x + 6, H - 30], [x - 6 + r() * 20, H - 50 - r() * 30]], 'rgba(40,90,30,0.75)', 3 + r() * 3, true); }
  },
  'Aquifer Pumping': (g, r) => {
    K.backdrop(g, r, 'mars', { hy: 0.6 }); K.sun(g, 290, 40, 5, '255,240,220', 0.9);
    const hy = K.ground(g, r, 0.68, '#8a4a30'); K.mesa(g, r, 62, hy + 2, 84, 34);
    g.save(); g.beginPath(); g.ellipse(200, 160, 124, 15, 0, 0, 7); g.clip(); K.water(g, r, 142, H, '#3a6a9a', { lx: 200, sky: '#f0c890' }); g.restore();
    K.block(g, r, 92, hy + 18, 34, 22, '#5a5e6a', { roof: 'arc', win: 0.5 }); K.tank(g, 128, hy + 18, 14, 30, '#a8b0bc'); K.pipe(g, 110, 196, hy + 24, 4); K.mast(g, 160, hy + 22, 96, '#6a6e78');
    // the borehole blows: a column of water and steam
    g.fillStyle = K.lin(g, 0, 36, 0, 152, [[0, 'rgba(255,255,255,0)'], [0.3, 'rgba(225,242,255,0.85)'], [1, 'rgba(140,195,240,0.95)']]); g.beginPath(); g.moveTo(194, 152); g.quadraticCurveTo(198, 90, 184, 40); g.lineTo(224, 40); g.quadraticCurveTo(206, 90, 210, 152); g.fill();
    K.billow(g, r, 206, 44, 70, 30, '#ffffff', 0.7, 10); K.billow(g, r, 202, 152, 50, 10, '#ffffff', 0.7, 6); K.sparks(g, r, 206, 80, 46, 50, '225,242,255');
    astro(g, 262, hy + 34, 26, '#e0dcd4', { dir: -1, arm: true }); K.rocks(g, r, 8, hy + 30, H);
  },
  'Aquifer Turbines': (g, r) => {
    K.backdrop(g, r, 'dusk', { hy: 0.3 }); K.ridge(g, r, 0.22, 10, '#6a3a2c', { lit: '#ffb080', rim: 'rgba(255,190,140,0.5)', depth: 60 }); K.glow(g, 180, 44, 120, 'rgba(255,190,130,A)', 0.35);
    // an arch dam bowed between the canyon walls
    const dam = () => { g.beginPath(); g.moveTo(60, 44); g.quadraticCurveTo(180, 70, 300, 44); g.lineTo(252, 150); g.lineTo(108, 150); g.closePath(); };
    g.fillStyle = K.lin(g, 64, 0, 296, 0, [[0, '#2e2c3a'], [0.5, '#807c88'], [1, '#e0cdb8']]); dam(); g.fill(); g.fillStyle = K.lin(g, 0, 50, 0, 150, [[0, 'rgba(10,14,30,0)'], [1, 'rgba(10,14,30,0.55)']]); dam(); g.fill();
    for (let i = 1; i < 5; i++) { g.strokeStyle = 'rgba(0,0,10,0.2)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(60 + i * 9.6, 44 + i * 21); g.quadraticCurveTo(180, 68 + i * 20, 300 - i * 9.6, 44 + i * 21); g.stroke(); }
    g.strokeStyle = 'rgba(255,225,190,0.85)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(60, 44); g.quadraticCurveTo(180, 70, 300, 44); g.stroke();
    for (let i = 0; i < 13; i++) { const t = (i + 0.5) / 13; K.disc(g, 60 + t * 240, 44 + 52 * t * (1 - t) - 2, 0.8, 'rgba(255,240,200,0.9)'); }
    K.water(g, r, 146, H, '#2a5a8a', { lx: 180, n: 90 });
    K.poly(g, [[0, 6], [34, 14], [62, 40], [84, 84], [112, 146], [96, H], [0, H]], K.lin(g, 0, 0, 112, 0, [[0, '#30161a'], [0.7, '#6a3426'], [1, '#8a4a34']])); K.poly(g, [[360, 2], [330, 12], [298, 40], [276, 84], [248, 146], [268, H], [360, H]], K.lin(g, 248, 0, 360, 0, [[0, '#c0704a'], [0.5, '#9a4a32'], [1, '#6a3024']]));
    for (let i = 0; i < 5; i++) { K.line(g, [[0, 40 + i * 28], [56 + i * 10, 46 + i * 26]], 'rgba(0,0,0,0.22)', 1); K.line(g, [[360, 36 + i * 28], [304 - i * 10, 46 + i * 26]], 'rgba(60,20,10,0.3)', 1); }
    K.line(g, [[34, 14], [62, 40], [84, 84]], 'rgba(255,180,130,0.5)', 1, true); K.mast(g, 46, 24, 30, '#8a8f9a', { arms: true }); K.mast(g, 316, 22, 30, '#8a8f9a', { arms: true }); K.line(g, [[46, -2], [180, 22], [316, -4]], 'rgba(20,20,30,0.7)', 0.6, true);
    K.glow(g, 180, 134, 70, 'rgba(120,220,255,A)', 0.35);
    for (const x of [132, 180, 228]) {                                                                                 // three outfalls roaring
      K.disc(g, x, 98, 11, '#9a98a0', 10); K.disc(g, x, 98, 8.5, '#0c1016', 7.5);
      g.fillStyle = K.lin(g, 0, 96, 0, 152, [[0, 'rgba(200,230,255,0.95)'], [1, 'rgba(255,255,255,0.7)']]); g.beginPath(); g.moveTo(x - 6, 99); g.quadraticCurveTo(x - 5, 128, x - 13, 152); g.lineTo(x + 13, 152); g.quadraticCurveTo(x + 5, 128, x + 6, 99); g.fill();
      K.line(g, [[x - 2, 102], [x - 3, 146]], 'rgba(255,255,255,0.6)', 1.5); K.billow(g, r, x, 152, 44, 14, '#ffffff', 0.7, 7);
    }
    K.billow(g, r, 180, 160, 150, 10, '#ffffff', 0.3, 8);
  },
  'ArchaeBacteria': (g, r) => {
    K.backdrop(g, r, 'night', { hy: 0.25, stars: 60, starY: 0.26 });
    // a cutaway of the frozen ground: frost on top, ice veins below, a colony glowing in the dark
    K.ridge(g, r, 0.3, 6, '#3c2824', { rim: 'rgba(225,240,255,0.95)', rimW: 3.5, depth: 130, dark: '#0e0a10', lit: '#a0c0ff' });
    for (let i = 0; i < 4; i++) K.line(g, K.ridgePts(r, 0.45 + i * 0.14, 5), 'rgba(0,0,0,0.3)', 1.2, true);
    for (let i = 0; i < 7; i++) { const pts = []; let x = 30 + i * 50 + r() * 20; for (let y = 56; y < 180; y += 14) { pts.push([x, y]); x += (r() - 0.5) * 26; } K.line(g, pts, 'rgba(170,220,255,0.35)', 1 + r() * 2, true); }
    for (let i = 0; i < 6; i++) { const x = 40 + r() * 280, y = 90 + r() * 80; K.glow(g, x, y, 16, 'rgba(230,110,255,A)', 0.5); K.cells(g, r, x, y, 8, 6, '#f090ff', 'rod', 1.6); }
    K.rover(g, 86, 52, 22, '#c8ccd4', { beam: true }); K.snow(g, r, 30);
    K.line(g, [[180, 104], [262, 92]], 'rgba(200,230,255,0.5)', 0.7); K.disc(g, 264, 92, 2, '#ffffff');
    g.save(); g.beginPath(); g.arc(176, 112, 50, 0, 7); g.clip(); g.fillStyle = K.rad(g, 176, 112, 0, 176, 112, 50, [[0, '#3a1c4a'], [1, '#120a1e']]); g.fillRect(120, 60, 112, 104);
    K.cells(g, r, 176, 112, 44, 16, '#f090ff', 'rod', 9); K.cells(g, r, 176, 112, 40, 6, '#90e0ff', 'round', 5); g.restore(); ring(g, 176, 112, 50, 50, 'rgba(220,235,255,0.8)', 1.6); ring(g, 176, 112, 46, 46, 'rgba(255,255,255,0.35)', 3, 0, 3.6, 4.6);
  },
  'Arctic Algae': (g, r) => {
    K.backdrop(g, r, 'ice', { hy: 0.45, stars: 40, starY: 0.4 });
    for (let i = 0; i < 6; i++) { const x = 30 + i * 56 + r() * 20; K.poly(g, [[x, 4], [x + 26, 0], [x + 44, 70], [x + 8, 78]], K.lin(g, 0, 0, 0, 78, [[0, 'rgba(120,255,170,0)'], [0.5, 'rgba(120,255,170,0.22)'], [1, 'rgba(120,255,170,0)']])); }
    K.ridge(g, r, 0.48, 12, '#9fc0d8', { lit: '#ffffff', rough: 1.5, rim: 'rgba(255,255,255,0.7)' });
    K.water(g, r, 90, H, '#0f4a5a', { all: true, n: 40, sky: '#cfe6f4', glint: '200,255,230' });
    // floes with a green fringe of algae under and around them
    for (const [x, y, rx] of [[70, 100, 30], [250, 98, 36], [320, 120, 34], [40, 136, 40], [182, 132, 92], [300, 168, 50], [90, 172, 44]]) {
      K.blob(g, r, x, y + rx * 0.06, rx * 1.2, rx * 0.26, 'rgba(90,220,110,0.55)', 0.25, 12); K.blob(g, r, x, y + rx * 0.05, rx, rx * 0.2, '#7aaac8', 0.15, 12); K.blob(g, r, x, y, rx, rx * 0.17, '#f4fbff', 0.15, 12);
      for (let i = 0; i < 4; i++) K.blob(g, r, x + (r() - 0.5) * rx * 1.4, y + (r() - 0.5) * rx * 0.14, rx * 0.16, rx * 0.04, 'rgba(100,210,110,0.7)', 0.4, 7);
    }
    for (let i = 0; i < 6; i++) { const x = 60 + r() * 240, y = 110 + r() * 60; K.line(g, [[x, y], [x + 20, y + 3], [x + 44, y - 1]], 'rgba(120,230,120,0.4)', 2 + r() * 3, true); }
  },
  'Aridor': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 140 }); K.planet(g, r, 246, 58, 46, 'saturn', { light: [-0.8, -0.3] });
    const hy = K.ground(g, r, 0.72, '#7a8088', { air: '#30364a', lit: '#fff0d0', amp: 18 }); K.crater(g, 84, hy + 30, 44, '#5a6068', '#e8e8f0');
    // a brand-new colony on a far moon: domes, a hab, the ship that brought them, the company flag
    K.dome(g, 132, hy + 10, 22, { lit: 'rgba(255,210,140,A)', tint: '#ffe0b0' }); K.dome(g, 226, hy + 10, 18, { lit: 'rgba(160,255,170,A)', tint: '#c0ffc8' });
    K.dome(g, 178, hy + 10, 38, { lit: 'rgba(255,210,140,A)', tint: '#ffe0b0', inner: (gg) => { for (let i = 0; i < 6; i++) K.tower(gg, r, 152 + i * 9, hy + 10, 7, 10 + r() * 16, { dens: 0.6 }); } });
    K.hab(g, 240, hy + 16, 36, 8); K.rocket(g, r, 294, hy - 12, 56, -Math.PI / 2, { fin: '#e0a020', stripe: '#e0a020' });
    K.line(g, [[108, hy + 12], [108, hy - 22]], '#d8dce4', 1); K.poly(g, [[108, hy - 22], [126, hy - 18], [108, hy - 12]], '#f09020');
    K.lights(g, r, 110, 280, hy + 12, 40); K.rover(g, 150, hy + 34, 24, '#d8dce0', { beam: true }); astro(g, 204, hy + 36, 18);
  },
  'Arklight': (g, r) => {
    K.backdrop(g, r, 'night', { hy: 0.72 }); const hy = K.ground(g, r, 0.8, '#4a2a26', { air: '#40507a', lit: '#ffe0a0' });
    K.beam(g, 180, hy - 90, 180, 0, '255,236,180', 5, 0.6);                                                    // the ark's light
    K.dome(g, 180, hy + 6, 112, { h: 0.86, tint: '#ffe8b0', lit: 'rgba(255,225,150,A)', inner: (gg) => {
      gg.fillStyle = K.lin(gg, 0, 40, 0, hy, [[0, '#fff0b0'], [0.6, '#a8d890'], [1, '#3a7a3a']]); gg.fillRect(60, 40, 240, 120);
      K.ridge(gg, r, 0.66, 8, '#3f7a3a', { lit: '#fff0b0' }); K.tree(gg, r, 104, hy - 2, 46, 'round'); K.tree(gg, r, 262, hy, 40, 'palm', '#2f7a34'); K.tree(gg, r, 232, hy - 8, 30, 'round');
      deer(gg, r, 200, hy + 4, 46, '#a8683a'); deer(gg, r, 142, hy + 2, 30, '#c09a68', -1); K.bird(gg, 250, 96, 12, '#f0f0e8', -0.2); K.bird(gg, 128, 84, 10, '#f0d060', 0.2); K.flock(gg, r, 190, 70, 8, 4);
    } });
    K.block(g, r, 150, hy + 8, 60, 6, '#3a3f52', { win: 0.8 }); for (let i = 0; i < 3; i++) person(g, 70 + i * 11, hy + 26 + (i % 2) * 3, 22, '#0c0a10', { rim: 'rgba(255,225,160,0.6)', dir: -1 }); K.rocks(g, r, 8, hy + 16, H);
  },
  'Artificial Lake': (g, r) => {
    K.backdrop(g, r, 'dawn', { hy: 0.42 }); K.sun(g, 106, 62, 6); K.ground(g, r, 0.44, '#8a5a40', { lit: '#ffe0b0' });
    K.dome(g, 250, 82, 22, { tint: '#d0ffd8', lit: 'rgba(160,255,170,A)' }); K.dome(g, 286, 84, 14, { tint: '#d0ffd8' }); K.forest(g, r, 84, 12, 10, 'pine', '#3a6a44', 40, 150);
    // a dug basin with a raised lined rim, seen from the bank above
    K.disc(g, 180, 122, 148, '#b08a64', 50); K.disc(g, 180, 124, 138, '#5a3a2c', 44);
    g.save(); g.beginPath(); g.ellipse(180, 124, 130, 39, 0, 0, 7); g.clip(); K.water(g, r, 84, 164, '#3a7aa8', { lx: 110, sky: '#ffe2b8', n: 90 }); g.restore();
    ring(g, 180, 124, 130, 39, 'rgba(245,235,215,0.8)', 2);
    K.pipe(g, 290, 350, 118, 5); g.fillStyle = 'rgba(235,246,255,0.9)'; g.beginPath(); g.moveTo(290, 113); g.quadraticCurveTo(270, 114, 262, 136); g.lineTo(272, 136); g.quadraticCurveTo(276, 122, 290, 118); g.fill(); K.billow(g, r, 266, 136, 24, 8, '#ffffff', 0.7, 5);
    K.line(g, [[120, 160], [140, 146]], '#6a5a4a', 2.5); K.poly(g, [[138, 142], [156, 142], [152, 147], [141, 147]], '#f0f0e8'); astro(g, 110, 172, 20, '#e0dcd4');
  },
  'Artificial Photosynthesis': (g, r) => {
    K.backdrop(g, r, 'teal', { hy: 0.7 }); K.sun(g, 250, 34, 8, '230,255,240'); const hy = K.ground(g, r, 0.78, '#3a4a48', { air: '#7fc7b8', lit: '#d0fff0' });
    artTree(g, 84, hy + 8, 76); artTree(g, 290, hy + 10, 66); artTree(g, 180, hy + 22, 150);
    K.line(g, [[180, hy + 22], [220, hy + 30], [246, hy + 24]], '#20282c', 1.6, true); K.block(g, r, 244, hy + 28, 30, 16, '#3a4450', { win: 0.8, winCol: '140,255,170' });
    astro(g, 132, hy + 32, 28, '#d8e0e0', { arm: true, visor: '#70e0c0' }); K.sparks(g, r, 180, 70, 70, 30, '190,255,200');
  },
  'Asteroid Mining': (g, r) => {
    K.backdrop(g, r, 'space'); K.planet(g, r, 304, 38, 20, 'jupiter', { light: [-1, 0.3] });
    K.asteroid(g, r, 166, 104, 80, { col: '#6e625a' });
    K.headframe(g, 138, 56, 26, '#d0a030'); K.block(g, r, 160, 56, 26, 10, '#4a5060', { win: 0.8 }); K.mast(g, 204, 62, 26, '#9aa0aa');
    K.glow(g, 140, 58, 26, 'rgba(255,170,80,A)', 0.8); K.sparks(g, r, 140, 50, 26, 30); K.lights(g, r, 110, 230, 66, 30, '255,214,150', 14);
    K.beam(g, 120, 112, 146, 120, '255,120,60', 1.2); K.digger(g, 100, 116, 20, 122, 110, '#d8a020');
    K.line(g, [[214, 96], [262, 130]], 'rgba(200,210,230,0.5)', 0.6); K.ship(g, r, 282, 138, 74, { rad: false });
    for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#c07030' : '#8a94a8'; g.fillRect(262 + i * 7, 143, 6, 5); }                    // ore pods slung under the hauler
    for (let i = 0; i < 10; i++) K.asteroid(g, r, 220 + r() * 50, 96 + r() * 36, 1.5 + r() * 2);
  },
  'Asteroid Mining Consortium': (g, r) => {
    K.room(g, r, { wall: '#16121a', fy: 136, glow: '#ffb060' });
    // the wall-sized claim map of the belt: orbits round the sun, staked rocks linked into one holding
    K.glow(g, 180, 70, 150, 'rgba(255,170,80,A)', 0.35); g.fillStyle = 'rgba(255,170,80,0.07)'; g.beginPath(); g.roundRect(50, 10, 260, 116, 8); g.fill(); g.strokeStyle = 'rgba(255,190,110,0.6)'; g.lineWidth = 0.8; g.stroke();
    K.sun(g, 180, 68, 4, '255,210,140', 0.8); for (let i = 1; i < 5; i++) K.orbit(g, 180, 68, 26 * i, 11 * i, -0.1, 'rgba(255,190,110,0.4)');
    const pts = []; for (let i = 0; i < 9; i++) { const a = i * 0.7 + r(), k = 2.3 + r() * 1.6, x = 180 + Math.cos(a) * 26 * k, y = 68 + Math.sin(a) * 11 * k; pts.push([x, y]); }
    K.line(g, pts, 'rgba(255,220,150,0.7)', 0.8); for (const [x, y] of pts) { K.asteroid(g, r, x, y, 4 + r() * 3, { col: '#a08060' }); ring(g, x, y, 9, 9, 'rgba(255,220,150,0.9)', 0.8); }
    K.planet(g, r, 286, 36, 12, 'jupiter');
    g.fillStyle = K.lin(g, 0, 140, 0, 180, [[0, '#4a3a34'], [1, '#1a1210']]); g.beginPath(); g.ellipse(180, 170, 130, 22, 0, 0, 7); g.fill(); ring(g, 180, 170, 130, 22, 'rgba(255,190,110,0.4)', 1);
    for (let i = 0; i < 5; i++) person(g, 88 + i * 46, 166 - Math.sin(i / 4 * Math.PI) * 8, 50, '#0a080c', { rim: 'rgba(255,190,110,0.6)', dir: i < 2 ? -1 : 1 }); for (let i = 0; i < 4; i++) K.poly(g, [[150 + i * 16, 172], [153 + i * 16, 166], [163 + i * 16, 166], [162 + i * 16, 172]], i % 2 ? '#c8d0e0' : '#9aa6bc');
  },
  'Atmo Collectors': (g, r) => {
    g.fillStyle = K.lin(g, 0, 0, 0, H, [[0, '#2a2040'], [0.35, '#a86a58'], [0.7, '#f0d0a0'], [1, '#a86a48']]); g.fillRect(0, 0, W, H);
    K.stars(g, r, 30, 0.7, 0.25); K.planet(g, r, 70, 30, 8, 'io'); K.planet(g, r, 300, 22, 4, 'europa');
    K.clouds(g, r, 84, 5, '#e8b888', 0.45); collector(g, r, 76, 70, 10); collector(g, r, 300, 62, 13);
    K.clouds(g, r, 128, 6, '#fff0d8', 0.6); collector(g, r, 182, 52, 30); K.clouds(g, r, 166, 8, '#c88a60', 0.75);
    for (let i = 0; i < 3; i++) ring(g, 182, 146, 30 + i * 14, 5 + i * 2, `rgba(255,250,230,${0.5 - i * 0.14})`, 1.2, 0, i, i + 4.5);   // the clouds swirl into the intake
  },
  'Beam From A Thorium Asteroid': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 130, starY: 1 }); K.planet(g, r, 62, 44, 38, 'jupiter', { light: [1, 0.3] }); K.planet(g, r, 322, 196, 76, 'mars', { light: [-0.6, -0.8] });
    K.beam(g, 184, 92, 274, 142, '170,255,120', 4); K.glow(g, 276, 143, 26, 'rgba(255,230,160,A)', 0.9);
    K.asteroid(g, r, 160, 76, 42, { col: '#5e5e54' });
    for (const [x, y, a] of [[138, 84, 0.5], [158, 96, -0.3], [176, 66, 0.9], [150, 78, -0.8]]) { const c = Math.cos(a), sn = Math.sin(a), p = [[x - c * 9, y - sn * 9], [x - c * 3 - sn * 2, y - sn * 3 + c * 2], [x + c * 3 + sn * 2, y + sn * 3 - c * 2], [x + c * 9, y + sn * 9]]; K.line(g, p, 'rgba(150,255,110,0.25)', 3.5, true); K.line(g, p, 'rgba(210,255,170,0.9)', 0.9, true); }   // glowing thorium seams
    K.glow(g, 166, 78, 44, 'rgba(150,255,110,A)', 0.55); K.dome(g, 150, 62, 12, { lit: 'rgba(170,255,130,A)', tint: '#c0ffb0' }); K.dish(g, 184, 100, 22, 0.5); K.glow(g, 186, 92, 14, 'rgba(210,255,170,A)', 0.9);
    K.sparks(g, r, 230, 118, 30, 20, '190,255,150');
  },
  'Beginner Corporation': (g, r) => {
    K.backdrop(g, r, 'mars', { hy: 0.62 }); K.sun(g, 96, 92, 9, '255,236,200'); const hy = K.ground(g, r, 0.68, '#9a5434', { lit: '#ffe0a0' });
    K.rocket(g, r, 92, hy - 20, 60, -Math.PI / 2, { fin: '#30a060', stripe: '#30a060' }); K.hab(g, 244, hy + 12, 50, 12, '#e0e0e4', { stripe: '#30a060' }); K.panels(g, 250, hy + 22, 3, 13, 8);
    for (let i = 0; i < 7; i++) K.disc(g, 116 + i * 9 + (i % 2) * 4, hy + 10 + i * 5, 1 + i * 0.3, 'rgba(60,24,14,0.5)', 0.6 + i * 0.12);      // footprints from the lander
    // the first flag goes up
    K.line(g, [[201, 170], [201, 40]], '#d8dce4', 2); g.fillStyle = K.lin(g, 201, 0, 258, 0, [[0, '#48c878'], [0.4, '#1f8a48'], [0.7, '#40c070'], [1, '#1a7a40']]); g.beginPath(); K.curve(g, [[201, 42], [220, 38], [239, 48], [258, 44]]); K.curve(g, [[258, 74], [239, 78], [220, 68], [201, 72]], false); g.fill();
    K.line(g, [[201, 57], [220, 53], [239, 63], [258, 59]], 'rgba(255,255,255,0.8)', 3, true);
    K.disc(g, 186, 172, 44, 'rgba(40,14,8,0.4)', 5); astro(g, 176, 172, 88, '#f0ece4', { arm: true }); K.rocks(g, r, 8, hy + 20, H);
  },
  'Big Asteroid': (g, r) => {
    K.backdrop(g, r, 'storm', { hy: 0.7 }); K.glow(g, 180, 80, 190, 'rgba(255,150,60,A)', 0.65);
    const hy = K.ground(g, r, 0.78, '#4a2418', { lit: '#ff9040', air: '#a05030' });
    // seen from the ground, a second before it lands: it fills the sky
    for (const [x, y, l] of [[62, 46, 46], [300, 40, 40], [272, 96, 34], [96, 104, 30], [322, 112, 28]]) K.comet(g, r, x, y, l, -3.68, '255,180,100', 1.6);
    K.comet(g, r, 178, 78, 250, -3.68, '255,160,80', 22);
    g.save(); g.lineCap = 'round'; for (let i = 0; i < 7; i++) ring(g, 178, 78, 64 - i * 0.6, 64 - i * 0.6, `rgba(255,${190 + i * 9},${110 + i * 18},${0.07 + i * 0.035})`, 26 - i * 3.6, 0, 1.75 + i * 0.05, 3.55 - i * 0.05); g.restore();   // the shock wave piled up ahead of it
    K.asteroid(g, r, 178, 78, 58, { col: '#8a6652', light: [-0.75, 0.5] });
    K.glow(g, 138, 108, 60, 'rgba(255,225,160,A)', 0.75); K.sparks(g, r, 236, 46, 70, 40, '255,200,140');
    K.dome(g, 84, hy + 6, 22, { lit: 'rgba(255,170,90,A)' }); K.forest(g, r, hy + 6, 9, 16, 'round', '#2a3a20', 216, 330); K.people(g, r, 150, hy + 28, 3, 17, '#140806', 1.2);
    for (const x of [84, 150, 250]) K.poly(g, [[x - 8, hy + 10], [x + 8, hy + 10], [x - 60 + (x - 178) * 0.6, H], [x - 90 + (x - 178) * 0.6, H]], 'rgba(20,6,4,0.3)');     // long shadows
  },
  'Biofuels': (g, r) => {
    K.backdrop(g, r, 'mars', { hy: 0.62 }); const hy = K.ground(g, r, 0.72, '#8a4a30'); K.mesa(g, r, 316, hy, 80, 30);
    K.greenhouse(g, 26, hy + 10, 96, 24); K.pipe(g, 110, 290, hy + 22, 4, '#b8b0a0');
    reactor(g, r, 150, hy + 16, 20, 90); reactor(g, r, 184, hy + 18, 24, 112); reactor(g, r, 220, hy + 16, 20, 84);
    K.tank(g, 248, hy + 20, 30, 38, '#b0a890', { mark: '#e0a020' }); K.line(g, [[292, hy + 20], [292, hy - 44]], '#5a5e68', 2.5); K.fire(g, r, 286, hy - 44, 12, 22, 8);   // the flare burns off the excess
    astro(g, 120, hy + 34, 26, '#e0dcd4', { visor: '#80f0a0' }); K.rocks(g, r, 8, hy + 30, H);
  },
  'Biolab': (g, r) => {
    K.room(g, r, { wall: '#1c2e34', fy: 138, glow: '#80ffd0' });
    // grow shelves under pink lamps, a gene model in the air, cultures on the bench
    for (const y of [56, 104]) {
      K.glow(g, 96, y - 30, 80, 'rgba(255,120,220,A)', 0.4); g.fillStyle = 'rgba(255,150,230,0.9)'; g.fillRect(40, y - 36, 112, 1.6); g.fillStyle = '#4a5a64'; g.fillRect(36, y, 120, 3);
      for (let i = 0; i < 5; i++) { const x = 50 + i * 23; g.fillStyle = 'rgba(200,240,255,0.2)'; g.beginPath(); g.roundRect(x - 8, y - 26, 16, 26, 4); g.fill(); g.strokeStyle = 'rgba(230,248,255,0.6)'; g.lineWidth = 0.7; g.stroke(); K.tree(g, r, x, y - 2, 22, i % 2 ? 'round' : 'palm', '#3a9a48'); }
    }
    K.glow(g, 250, 66, 70, 'rgba(90,220,255,A)', 0.4); g.save(); g.translate(250, 70); g.rotate(-1.2); K.helix(g, -52, 52, 0, 13, '#60d0ff', '#ff70a0', 2.5); g.restore(); ring(g, 250, 124, 30, 5, 'rgba(120,230,255,0.8)', 1.2);
    astro(g, 190, 166, 78, '#f0f4f4', { visor: '#80e0d0', dir: -1, pose: 'stand', shadow: false });
    K.poly(g, [[20, 150], [340, 150], [360, 180], [0, 180]], K.lin(g, 0, 150, 0, 180, [[0, '#c8d4d8'], [1, '#5a6a70']]));
    K.petri(g, 120, 164, 30, (gg) => { K.cells(gg, r, 120, 164, 24, 16, '#3a9a50', 'round', 3); }); flask(g, 248, 172, 26, '#60d0ff'); flask(g, 276, 174, 20, '#ff80b0'); flask(g, 62, 172, 20, '#a0f080');
  },
  'Biomass Combustors': (g, r) => {
    K.backdrop(g, r, 'day', { hy: 0.66 }); K.clouds(g, r, 40, 4, '#d8d0c8', 0.5); const hy = K.ground(g, r, 0.72, '#5a7a3a', { air: '#a8c0c0', lit: '#fff0c0' });
    K.forest(g, r, hy - 2, 14, 18, 'pine', '#2f6a34', 0, 96);
    K.stack(g, r, 222, hy + 6, 18, 104, '#5a5048', '#4a4440', 44, 0.6); K.stack(g, r, 252, hy + 6, 15, 84, '#5a5048', '#6a6460', 36, 0.5);
    K.block(g, r, 150, hy + 12, 124, 48, '#4a4e5a', { roof: 'slope', lit: '#fff0c0' }); K.block(g, r, 136, hy + 12, 40, 30, '#3a3e48', { roof: 'arc' });
    g.fillStyle = '#ffc050'; g.beginPath(); g.ellipse(156, hy + 12, 13, 20, 0, Math.PI, 0); g.fill(); K.fire(g, r, 144, hy + 12, 24, 20, 8); K.glow(g, 156, hy, 44, 'rgba(255,160,60,A)', 0.8);   // the firebox
    K.line(g, [[52, hy + 22], [146, hy - 2]], '#2c2c32', 4); for (let i = 0; i < 5; i++) K.blob(g, r, 62 + i * 18, hy + 14 - i * 4.6, 6, 4.5, i % 2 ? '#5a9a3a' : '#7ab048', 0.2, 7);   // bales of cut growth ride up the belt
    for (let i = 0; i < 6; i++) { const x = 40 + r() * 280, y = hy + 26 + r() * 22; pillar(g, x, y - 5, y, 6, 7, '#6a4a30', '#f0d8a0'); K.disc(g, x, y - 5, 3, '#d8b888', 1.2); }   // stumps
    K.digger(g, 40, hy + 30, 22, 66, hy + 22, '#d8a020'); K.grass(g, r, hy + 14, H, 120);
  },
  'Biosphere Support': (g, r) => {
    K.backdrop(g, r, 'mars', { hy: 0.5 }); K.ground(g, r, 0.5, '#8a4a30'); g.fillStyle = 'rgba(205,240,255,0.3)'; g.fillRect(0, 0, W, H);
    // inside a long greenhouse: glass ribs running away, crop rows under grow lamps
    g.fillStyle = K.lin(g, 0, 100, 0, H, [[0, '#7a5a38'], [1, '#3a2616']]); g.fillRect(0, 104, W, H); for (let k = -5; k <= 5; k++) K.line(g, [[180 + k * 10, 108], [180 + k * 90, H]], 'rgba(30,16,8,0.5)', 2.5);
    for (let j = 0; j < 9; j++) for (let k = -5; k <= 5; k++) { const t = Math.pow(j / 8, 1.7), x = 180 + k * (10 + t * 78), y = 109 + t * 66, s = 1.6 + t * 9; K.blob(g, r, x, y, s * 1.5, s * 0.85, K.mix('#2a6a2a', '#6ab840', r() * 0.6), 0.3, 8); K.blob(g, r, x - s * 0.2, y - s * 0.55, s * 0.9, s * 0.6, K.mix('#58a83c', '#c8f078', r() * 0.6), 0.3, 7); }
    for (const k of [1.25, 0.86, 0.6, 0.42, 0.3, 0.22]) { ring(g, 180, 104, 190 * k, 112 * k, `rgba(40,50,60,${0.4 + k * 0.4})`, 5 * k, 0, Math.PI, Math.PI * 2); ring(g, 180, 104, 190 * k, 112 * k, 'rgba(235,248,255,0.6)', 1.1 * k, 0, Math.PI, Math.PI * 2); }
    for (let i = 1; i < 8; i++) { const a = Math.PI + i * Math.PI / 8; K.line(g, [[180 + Math.cos(a) * 42, 104 + Math.sin(a) * 25], [180 + Math.cos(a) * 240, 104 + Math.sin(a) * 140]], 'rgba(235,248,255,0.35)', 0.7); }
    for (const k of [1.05, 0.72, 0.5, 0.35]) { K.glow(g, 180, 104 - 112 * k, 50 * k, 'rgba(255,130,230,A)', 0.8); K.disc(g, 180, 104 - 112 * k + 3 * k, 14 * k, '#ffd0f4', 2 * k); }
    astro(g, 240, 170, 50, '#e8e4dc', { dir: -1, pose: 'work' });
  },
  'Black Polar Dust': (g, r) => {
    K.backdrop(g, r, 'ice', { hy: 0.42, stars: 0 }); K.sun(g, 300, 62, 6, '255,240,220'); K.ridge(g, r, 0.42, 12, '#c8dcea', { lit: '#ffffff', rough: 1.4 });
    K.ridge(g, r, 0.47, 3, '#eef6fc', { depth: 100, dark: '#9ab8d4', rim: 'rgba(255,255,255,0.8)' });
    // a swathe of soot laid across the ice cap, meltwater pooling where it has lain longest
    for (let i = 0; i < 90; i++) { const t = Math.pow(r(), 0.7), x = 66 + t * 130 + (r() - 0.5) * (16 + t * 170), s = 3 + t * 24; K.blob(g, r, x, 88 + t * 90, s * 1.7, s * 0.34, 'rgba(18,18,24,' + (0.22 + r() * 0.3) + ')', 0.35, 9); }
    for (const [x, y, s] of [[150, 128, 16], [216, 150, 26], [128, 158, 22], [176, 108, 9], [262, 170, 20]]) { K.blob(g, r, x, y, s, s * 0.24, '#2a6a9a', 0.25, 10); K.blob(g, r, x - s * 0.1, y - s * 0.04, s * 0.7, s * 0.12, 'rgba(150,210,245,0.8)', 0.25, 9); K.line(g, [[x - s * 0.5, y - s * 0.08], [x + s * 0.2, y - s * 0.1]], 'rgba(255,255,255,0.7)', 0.8); }
    for (let i = 0; i < 9; i++) K.billow(g, r, 168 - i * 13, 60 + i * 3.4, 22 + i * 4, 10 + i * 2, '#101014', 0.6 - i * 0.05, 5);
    K.shuttle(g, 200, 54, 66, -0.06, '#d8dce4', { flame: 8 }); K.line(g, [[176, 50], [214, 48]], 'rgba(255,255,255,0.7)', 1); K.sparks(g, r, 110, 84, 36, 40, '20,20,26');
  },
  'Breathing Filters': (g, r) => {
    K.backdrop(g, r, 'day', { hy: 0.72 }); K.sun(g, 312, 46, 7, '255,244,220'); K.clouds(g, r, 36, 4); const hy = K.ground(g, r, 0.76, '#7a7a44', { air: '#b0c8d0', lit: '#fff0c0' }); K.dome(g, 66, hy + 2, 26); K.forest(g, r, hy + 2, 10, 14, 'round', '#3a7a34', 250, 350);
    // out of doors with nothing but a filter mask: head and shoulders in profile, facing the sun
    g.fillStyle = K.lin(g, 66, 0, 284, 0, [[0, '#1a2a40'], [0.6, '#3a5a7a'], [1, '#7a9ab8']]); g.beginPath(); g.moveTo(60, 180); g.bezierCurveTo(74, 154, 116, 142, 152, 126); g.lineTo(194, 132); g.bezierCurveTo(234, 140, 268, 154, 288, 180); g.fill();
    K.poly(g, [[150, 124], [166, 142], [194, 136], [188, 120]], '#e8e4dc'); K.line(g, [[166, 142], [194, 136]], 'rgba(40,60,90,0.35)', 1);
    const skin = K.lin(g, 138, 0, 218, 0, [[0, '#5a3426'], [0.5, '#b87c58'], [1, '#f6d0a8']]); K.poly(g, [[152, 100], [190, 110], [191, 136], [152, 128]], skin);
    K.poly(g, [[152, 108], [192, 114], [191, 128], [160, 120]], K.lin(g, 0, 110, 0, 128, [[0, 'rgba(60,24,14,0.5)'], [1, 'rgba(60,24,14,0)']]));                       // the jaw's shadow on the neck
    const head = () => { g.beginPath(); g.moveTo(150, 116); g.quadraticCurveTo(138, 96, 140, 72); g.quadraticCurveTo(142, 40, 174, 36); g.quadraticCurveTo(200, 34, 208, 56); g.lineTo(210, 66); g.lineTo(207, 73); g.lineTo(218, 88); g.lineTo(210, 93); g.lineTo(212, 104); g.quadraticCurveTo(210, 119, 194, 121); g.lineTo(150, 116); };
    g.fillStyle = skin; head(); g.fill(); g.save(); head(); g.clip(); K.glow(g, 200, 58, 34, 'rgba(255,240,210,A)', 0.55); K.glow(g, 184, 96, 22, 'rgba(255,190,150,A)', 0.3); g.restore();
    g.save(); g.translate(167, 85); g.rotate(-0.15); K.disc(g, 0, 0, 5.5, '#b07452', 8.5); ring(g, 0.6, -0.5, 3, 5.6, '#6a3c28', 1.1, 0, 1.9, 5.2); K.disc(g, 1, 2, 1.6, '#7a4630', 2.4); g.restore();
    g.fillStyle = '#f8f4f0'; g.beginPath(); g.moveTo(195, 70.6); g.quadraticCurveTo(199, 66.8, 203.5, 69.6); g.quadraticCurveTo(199.5, 72.4, 195, 70.6); g.fill(); K.disc(g, 200.6, 69.8, 1.7, '#3a2a20'); K.disc(g, 200.1, 69.2, 0.5, '#ffffff');
    K.line(g, [[194.5, 70.2], [199, 67], [204, 69.4]], '#3a2620', 0.9, true); K.line(g, [[191, 63.4], [198, 60.4], [206, 62.4]], '#3a2620', 1.5, true);
    g.fillStyle = K.lin(g, 136, 0, 208, 0, [[0, '#140c0a'], [1, '#4a3226']]); g.beginPath(); g.moveTo(206, 50); g.quadraticCurveTo(198, 26, 166, 29); g.quadraticCurveTo(132, 34, 135, 78); g.quadraticCurveTo(136, 102, 150, 114); g.lineTo(158, 97); g.quadraticCurveTo(153, 76, 171, 70); g.quadraticCurveTo(188, 65, 192, 52); g.quadraticCurveTo(198, 45, 206, 50); g.fill();
    for (let i = 0; i < 4; i++) K.line(g, [[196 - i * 5, 40 + i * 1.5], [170 - i * 5, 38 + i * 5], [148 - i * 1.5, 62 + i * 9]], 'rgba(255,210,170,0.13)', 1.2, true);
    g.fillStyle = K.rad(g, 130, 61, 1, 132, 66, 12, [[0, '#4a3226'], [1, '#120a08']]); g.beginPath(); g.ellipse(132, 66, 9.5, 11.5, 0.1, 0, 7); g.fill();
    K.line(g, [[192, 88], [146, 80]], '#30343c', 2.6); K.line(g, [[192, 110], [150, 110]], '#30343c', 2.6);
    const mask = () => { g.beginPath(); g.moveTo(202, 75); g.quadraticCurveTo(222, 77, 226, 96); g.quadraticCurveTo(225, 117, 202, 124); g.quadraticCurveTo(185, 119, 187, 98); g.quadraticCurveTo(189, 81, 202, 75); };
    g.fillStyle = K.lin(g, 186, 0, 226, 0, [[0, '#4a5060'], [1, '#c0c8d4']]); mask(); g.fill();
    g.save(); mask(); g.clip(); for (let i = 0; i < 3; i++) K.line(g, [[190, 82 + i * 4], [208, 79 + i * 3], [226, 90 + i * 5]], 'rgba(20,24,34,0.22)', 0.8, true); K.glow(g, 222, 90, 16, 'rgba(255,255,255,A)', 0.45); g.restore();
    K.line(g, [[203, 75.5], [221, 79], [225.5, 96], [222, 110]], 'rgba(255,255,255,0.55)', 0.9, true);
    K.disc(g, 199, 104, 11, '#50586a'); K.disc(g, 199, 104, 7.5, '#20242e'); for (let i = -1; i < 2; i++) K.line(g, [[193.5, 104 + i * 3], [204.5, 104 + i * 3]], 'rgba(110,230,255,0.45)', 0.8); ring(g, 199, 104, 7.5, 7.5, 'rgba(110,230,255,0.9)', 1.2); K.glow(g, 199, 104, 15, 'rgba(110,230,255,A)', 0.5);
    K.line(g, [[204, 44], [208, 56], [210, 66]], 'rgba(255,246,225,0.7)', 1.2, true); K.billow(g, r, 250, 100, 34, 12, '#ffffff', 0.35, 5);
  },
  'Bribed Committee': (g, r) => {
    K.room(g, r, { wall: '#40201e', fy: 150, glow: '#ffb060' });
    for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(i * 45 - 1, 0, 2, 150); g.fillStyle = 'rgba(255,200,150,0.05)'; g.fillRect(i * 45 + 6, 24, 33, 100); }      // panelled wall
    for (const x of [96, 180, 264]) { K.line(g, [[x, 0], [x, 20]], '#1a0c0a', 1); K.poly(g, [[x - 5, 24], [x + 5, 24], [x + 62, 150], [x - 62, 150]], 'rgba(255,215,160,0.1)'); K.glow(g, x, 24, 46, 'rgba(255,215,150,A)', 0.8); K.disc(g, x, 22, 8, '#fff0c8', 3); }
    for (let i = 0; i < 5; i++) person(g, 84 + i * 48, 145 - Math.sin(i / 4 * Math.PI) * 12, 80, '#120a0c', { rim: 'rgba(255,205,150,0.55)', dir: i < 2 ? 1 : -1 });
    // the curved bench, a voting lamp for each member: all gone green
    g.fillStyle = K.lin(g, 0, 84, 0, 150, [[0, '#a05a3a'], [0.25, '#6a3222'], [1, '#2a1210']]); g.beginPath(); g.moveTo(30, 116); g.quadraticCurveTo(180, 76, 330, 116); g.lineTo(330, 158); g.quadraticCurveTo(180, 124, 30, 158); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,215,160,0.7)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(30, 116); g.quadraticCurveTo(180, 76, 330, 116); g.stroke();
    for (let i = 0; i < 5; i++) { const x = 84 + i * 48, y = 114 - Math.sin(i / 4 * Math.PI) * 15; K.glow(g, x, y, 12, 'rgba(110,255,140,A)', 0.9); K.disc(g, x, y, 2, '#e0ffe8'); }
    // on the table in front of them: the open case
    K.glow(g, 180, 150, 70, 'rgba(255,200,90,A)', 0.85); K.poly(g, [[140, 150], [220, 150], [228, 126], [148, 126]], K.lin(g, 0, 126, 0, 150, [[0, '#2a1c16'], [1, '#7a5434']]), 'rgba(255,220,150,0.5)', 0.8); K.poly(g, [[136, 174], [224, 174], [220, 150], [140, 150]], '#3a2418');
    for (let i = 0; i < 7; i++) K.coins(g, 150 + i * 10, 156 - (i % 2) * 2, 3, 6); K.poly(g, [[136, 174], [224, 174], [222, 162], [138, 162]], K.lin(g, 0, 162, 0, 174, [[0, '#5a3a24'], [1, '#24140c']]));
    K.disc(g, 180, 168, 3, '#e8c060', 2);
  },
  'Building Industries': (g, r) => {
    K.backdrop(g, r, 'mars', { hy: 0.66 }); const hy = K.ground(g, r, 0.76, '#7a4028'); K.billow(g, r, 180, hy, 300, 14, '#e0a878', 0.35, 10);
    K.stack(g, r, 74, hy + 6, 15, 76, '#4a4038', '#c8b8a8', 34, 0.5); K.block(g, r, 44, hy + 10, 74, 32, '#4a4650', { roof: 'arc' }); K.glow(g, 104, hy + 2, 26, 'rgba(255,160,70,A)', 0.9); g.fillStyle = '#ffd080'; g.fillRect(98, hy - 4, 12, 14);
    // a steel frame going up, floor by floor
    const col = (x, y0, y1, c) => K.line(g, [[x, y0], [x, y1]], c, 2.2);
    for (let i = 0; i < 6; i++) { const x = 140 + i * 22, top = hy + 10 - [88, 110, 110, 88, 66, 44][i]; col(x + 1, hy + 10, top, '#5a2416'); col(x, hy + 10, top, i < 2 ? '#e08a50' : '#b05a30'); }
    for (let f = 1; f < 6; f++) { const y = hy + 10 - f * 22, x1 = 140 + [5, 5, 4, 3, 2][f - 1] * 22; K.line(g, [[140, y], [x1, y]], '#b05a30', 2); for (let i = 0; i < 5 && 140 + (i + 1) * 22 <= x1; i++) if (r() < 0.6) K.line(g, [[140 + i * 22, y + 22], [162 + i * 22, y]], 'rgba(120,60,36,0.9)', 1); }
    K.crane(g, 276, hy + 10, 128, -62, '#d0a030'); K.line(g, [[212, hy - 50], [240, hy - 50]], '#e08a50', 2.5);
    for (const [x, y] of [[184, hy - 78], [228, hy - 34]]) { K.blast(g, r, x, y, 5, '170,220,255'); K.sparks(g, r, x, y + 8, 12, 16, '255,230,170'); }
    K.people(g, r, 166, hy - 12, 1, 9, '#201418'); K.people(g, r, 206, hy - 56, 1, 9, '#201418');
    for (let i = 0; i < 4; i++) K.poly(g, [[100 + i * 6, hy + 34 - i * 4], [170 + i * 6, hy + 34 - i * 4], [174 + i * 6, hy + 30 - i * 4], [104 + i * 6, hy + 30 - i * 4]], i % 2 ? '#c8ccd4' : '#8a90a0'); K.rover(g, 250, hy + 34, 30, '#d8a020');
  },
  'Bushes': (g, r) => {
    K.backdrop(g, r, 'day', { hy: 0.5 }); K.clouds(g, r, 30, 3); K.ridge(g, r, 0.5, 22, '#8a9aa0', { lit: '#ffffff', rim: 'rgba(255,255,255,0.8)', rimW: 3 });
    const hy = K.ground(g, r, 0.6, '#7a7a4a', { far: false, lit: '#fff0c0' });
    for (let i = 0; i < 9; i++) K.blob(g, r, r() * W, hy + 8 + r() * 60, 20 + r() * 26, 3 + r() * 4, 'rgba(240,248,255,0.85)', 0.3, 9);      // the last of the snow
    for (let i = 0; i < 12; i++) { const t = r(); bush(g, r, r() * W, hy + 4 + t * 26, 10 + t * 12, '#3a7a34'); }
    bush(g, r, 80, 150, 50, '#44803a'); bush(g, r, 296, 154, 46, '#35703a', '#e07020'); bush(g, r, 186, 170, 110);
    K.bird(g, 214, 100, 22, '#8a4a30', 0, { perch: true }); K.grass(g, r, 150, H, 80, '#6a9a3a');
  },
  'Business Contacts': (g, r) => {
    K.room(g, r, { wall: '#101624', fy: 142, glow: '#60a0ff' });
    g.save(); g.beginPath(); g.arc(180, 74, 64, 0, 7); g.clip(); K.backdrop(g, r, 'space'); K.planet(g, r, 180, 150, 116, 'earth', { light: [-0.3, -1], night: 0.7 });
    // who knows whom: the cities of Earth joined up
    const ns = []; for (let i = 0; i < 9; i++) ns.push([130 + r() * 100, 56 + r() * 70]);
    for (let i = 0; i < 9; i++) for (let j = i + 1; j < 9; j++) if (r() < 0.4) { const [a, b] = [ns[i], ns[j]]; K.line(g, [a, [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 14], b], 'rgba(255,220,130,0.7)', 0.8, true); }
    for (const [x, y] of ns) { K.glow(g, x, y, 7, 'rgba(255,225,150,A)', 0.9); K.disc(g, x, y, 1.3, '#ffffff'); } g.restore();
    ring(g, 180, 74, 64, 64, '#4a5670', 4); ring(g, 180, 74, 61, 61, 'rgba(160,200,255,0.5)', 1);
    person(g, 148, 176, 82, '#06080e', { rim: 'rgba(150,200,255,0.5)' }); person(g, 214, 176, 86, '#06080e', { rim: 'rgba(150,200,255,0.5)', dir: -1 }); K.line(g, [[158, 116], [166, 134], [181, 130]], '#06080e', 6.5, true); K.line(g, [[203, 113], [196, 133], [181, 130]], '#06080e', 6.5, true);      // the handshake
    for (const [x, d] of [[52, 1], [76, 1], [288, -1], [312, -1]]) person(g, x, 164, 44, '#0a0e18', { dir: d, rim: 'rgba(120,170,255,0.35)' });
    for (const [x, y, a] of [[100, 60, -0.2], [262, 52, 0.25], [276, 100, -0.1], [84, 104, 0.15]]) { g.save(); g.translate(x, y); g.rotate(a); K.screen(g, r, -12, -7, 24, 14, 'lines', '120,200,255'); K.disc(g, -6, -1, 2.4, 'rgba(160,220,255,0.9)'); g.restore(); }
  },
  'Business Empire': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 120, starY: 1 }); K.nebula(g, r, ['#5a4a1a', '#3a2a5a'], 4, 0.16);
    const L = [0.7, -0.6]; K.planet(g, r, 64, 158, 96, 'earth', { light: L }); K.planet(g, r, 300, 40, 24, 'mars', { light: L }); K.planet(g, r, 238, 138, 11, 'moon', { light: L });
    // one company's routes, tying the worlds together
    const lanes = [[[120, 96], [150, 60], [180, 62]], [[180, 62], [240, 30], [282, 38]], [[130, 130], [190, 150], [230, 140]], [[244, 130], [280, 100], [296, 62]]];
    for (const p of lanes) { K.line(g, p, 'rgba(255,200,90,0.22)', 5, true); K.line(g, p, 'rgba(255,230,150,0.9)', 0.9, true); }
    for (const [x, y] of [[120, 96], [130, 130], [100, 120], [86, 96], [282, 38], [296, 62], [230, 140]]) { K.glow(g, x, y, 9, 'rgba(255,215,120,A)', 0.9); K.disc(g, x, y, 1.4, '#ffffff'); }
    K.glow(g, 180, 62, 50, 'rgba(255,200,90,A)', 0.45); K.station(g, 180, 62, 30, { col: '#e0c890', rot: 0.2 });
    K.ship(g, r, 232, 42, 30, { flameCol: '255,210,120', rot: -0.2 }); K.ship(g, r, 184, 150, 26, { flameCol: '255,210,120', rot: 0.1 }); K.ship(g, r, 276, 104, 20, { flameCol: '255,210,120', rot: -1 });
  },
};
