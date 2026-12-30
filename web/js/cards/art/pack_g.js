// pack_g.js -- per-card pictures (see pack_a.js for the conventions and exemplars).
import * as K from './kit.js';
const { W, H } = K;
const PI = Math.PI;
// a tent / small shelter: a lit front triangle and a darker side
const tent = (g, x, base, w, h, col, lamp) => { K.poly(g, [[x + w * 0.8, base], [x + w * 0.45, base - h], [x + w * 1.15, base - h * 0.92], [x + w * 1.5, base - h * 0.12]], K.mix(col, '#000000', 0.45)); K.poly(g, [[x, base], [x + w * 0.45, base - h], [x + w * 0.8, base]], col); if (lamp) { K.poly(g, [[x + w * 0.32, base], [x + w * 0.45, base - h * 0.5], [x + w * 0.56, base]], 'rgba(255,200,110,0.9)'); K.glow(g, x + w * 0.45, base - h * 0.2, w * 0.7, 'rgba(255,190,100,A)', 0.5); } };
// a lattice truss between two points
const truss = (g, x0, y0, x1, y1, th, col = '#9aa0ac') => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / (th * 1.4))), dx = (x1 - x0) / n, dy = (y1 - y0) / n, l = Math.hypot(dx, dy), nx = -dy / l * th / 2, ny = dx / l * th / 2; g.strokeStyle = col; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x0 + nx, y0 + ny); g.lineTo(x1 + nx, y1 + ny); g.moveTo(x0 - nx, y0 - ny); g.lineTo(x1 - nx, y1 - ny); for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; g.moveTo(x0 + dx * i + nx * s, y0 + dy * i + ny * s); g.lineTo(x0 + dx * (i + 1) - nx * s, y0 + dy * (i + 1) - ny * s); } g.stroke(); };

// a city tower in daylight: a lit front, a shaded side face, bands of glass; o.top 'flat' | 'round' | 'step' | 'spire'
const bldg = (g, r, x, base, w, h, col, o = {}) => { const sw = w * 0.32, top = o.top || 'flat', y = base - h, ry = top === 'round' ? w / 2 : 0; K.poly(g, [[x + w, base], [x + w, y + ry], [x + w + sw, y + ry + sw * 0.6], [x + w + sw, base]], K.mix(col, o.shade || '#1c2c48', 0.5)); g.fillStyle = K.lin(g, 0, y, 0, base, [[0, K.mix(col, o.lit || '#fffaf0', 0.6)], [1, col]]); g.beginPath(); if (ry) g.roundRect(x, y, w, h, [ry, ry, 0, 0]); else g.rect(x, y, w, h); g.fill(); if (top === 'step') g.fillRect(x + w * 0.2, y - h * 0.12, w * 0.6, h * 0.12 + 1); if (top === 'spire') { K.poly(g, [[x, y], [x + w / 2, y - w * 0.9], [x + w, y]], K.mix(col, '#ffffff', 0.4)); K.line(g, [[x + w / 2, y - w * 0.9], [x + w / 2, y - w * 1.9]], '#e8eef4', 0.8); } g.fillStyle = o.glass || 'rgba(50,100,150,0.32)'; for (let yy = y + 4 + ry; yy < base - 3; yy += 4.5) g.fillRect(x + 1.5, yy, w - 3, 1.5); };
// a person walking (no suit): striding legs, a leaning body, a swinging arm
const walker = (g, x, base, h, col = '#2a3040', d = 1, skin = col) => { K.line(g, [[x, base - h * 0.5], [x - d * h * 0.12, base]], col, h * 0.09); K.line(g, [[x, base - h * 0.5], [x + d * h * 0.14, base]], col, h * 0.09); K.line(g, [[x, base - h * 0.48], [x + d * h * 0.03, base - h * 0.8]], col, h * 0.2); K.line(g, [[x + d * h * 0.02, base - h * 0.76], [x + d * h * 0.16, base - h * 0.52]], col, h * 0.07); K.disc(g, x + d * h * 0.05, base - h * 0.91, h * 0.085, skin); };
// a tapering limb through points, w0 wide at the start to w1 at the end
const limb = (g, pts, w0, w1, col) => { for (let i = 1; i < pts.length; i++) K.line(g, [pts[i - 1], pts[i]], col, w0 + (w1 - w0) * (i - 0.5) / (pts.length - 1)); };
// a small rocky moon: an irregular body with blotches and craters [[cx, cy, cr] in units of rx/ry], shaded from o.light
const rock = (g, r, x, y, rx, ry, col, o = {}) => { const L = o.light || [-0.7, -0.6], n = 11, p = [], a0 = Math.atan2(-L[1], -L[0]); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, k = 1 + (r() - 0.5) * (o.wob ?? 0.16) * 2; p.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); } g.save(); g.beginPath(); g.moveTo((p[0][0] + p[n - 1][0]) / 2, (p[0][1] + p[n - 1][1]) / 2); for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } g.closePath(); g.clip(); g.fillStyle = col; g.fillRect(x - rx * 1.4, y - ry * 1.4, rx * 2.8, ry * 2.8); for (let i = 0; i < 12; i++) K.blob(g, r, x + (r() - 0.5) * rx * 1.8, y + (r() - 0.5) * ry * 1.8, rx * (0.1 + r() * 0.25), ry * (0.08 + r() * 0.2), i % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.08)', 0.3, 7); for (const [cx, cy, cr] of o.craters || []) { K.disc(g, x + cx * rx, y + cy * ry, cr * rx, 'rgba(0,0,0,0.4)', cr * rx * 0.62); g.strokeStyle = 'rgba(255,240,225,0.4)'; g.lineWidth = 1.1; g.beginPath(); g.ellipse(x + cx * rx, y + cy * ry, cr * rx, cr * rx * 0.62, 0, a0 - 1.3, a0 + 1.3); g.stroke(); } g.fillStyle = K.lin(g, x + L[0] * rx, y + L[1] * ry, x - L[0] * rx, y - L[1] * ry, [[0, 'rgba(255,240,220,0.22)'], [0.4, 'rgba(0,0,0,0)'], [0.72, 'rgba(2,3,10,0.7)'], [1, 'rgba(2,3,10,0.92)']]); g.fillRect(x - rx * 1.4, y - ry * 1.4, rx * 2.8, ry * 2.8); g.restore(); };
// a cargo crate standing on base: a lit top, a front and a shaded side
const crate = (g, x, base, w, h, c) => { K.poly(g, [[x, base - h], [x + w * 0.25, base - h - w * 0.22], [x + w * 1.25, base - h - w * 0.22], [x + w, base - h]], K.mix(c, '#ffffff', 0.45)); K.poly(g, [[x + w, base - h], [x + w * 1.25, base - h - w * 0.22], [x + w * 1.25, base - w * 0.22], [x + w, base]], K.mix(c, '#000000', 0.5)); g.fillStyle = K.lin(g, 0, base - h, 0, base, [[0, c], [1, K.mix(c, '#000000', 0.3)]]); g.fillRect(x, base - h, w, h); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x, base - h * 0.55, w, 1); };
// a sagging cable between two points, with n glowing pulses travelling along it (col like '255,220,120')
const cable = (g, x0, y0, x1, y1, sag, col = 'rgba(20,16,20,0.9)', n = 0, pc = '255,220,120') => { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + sag * 2; g.strokeStyle = col; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); for (let i = 1; i <= n; i++) { const t = i / (n + 1), u = 1 - t, px = u * u * x0 + 2 * t * u * cx + t * t * x1, py = u * u * y0 + 2 * t * u * cy + t * t * y1; K.glow(g, px, py, 6, `rgba(${pc},A)`, 0.9); K.disc(g, px, py, 1, '#ffffff'); } };
// a seated person as a dark bust (shoulders, neck, head), with an optional rim of light (a colour string)
const bust = (g, x, base, h, col, rim) => {
  const sh = (k) => { g.moveTo(x + k * h * 0.44, base); g.bezierCurveTo(x + k * h * 0.44, base - h * 0.3, x + k * h * 0.37, base - h * 0.45, x + k * h * 0.15, base - h * 0.52); g.quadraticCurveTo(x + k * h * 0.065, base - h * 0.55, x + k * h * 0.065, base - h * 0.66); };
  g.fillStyle = col; g.beginPath(); sh(-1); g.lineTo(x + h * 0.065, base - h * 0.66); g.quadraticCurveTo(x + h * 0.065, base - h * 0.55, x + h * 0.15, base - h * 0.52); g.bezierCurveTo(x + h * 0.37, base - h * 0.45, x + h * 0.44, base - h * 0.3, x + h * 0.44, base); g.closePath(); g.fill();
  K.disc(g, x, base - h * 0.8, h * 0.15, col, h * 0.19); g.beginPath(); g.ellipse(x, base - h * 0.84, h * 0.165, h * 0.16, 0, PI, 2 * PI); g.fill();
  if (rim) { g.strokeStyle = rim; g.lineWidth = 1.1; g.lineCap = 'round'; g.beginPath(); g.ellipse(x, base - h * 0.82, h * 0.16, h * 0.18, 0, PI * 1.05, PI * 1.9); g.stroke(); for (const k of [-1, 1]) { g.beginPath(); sh(k); g.stroke(); } }
};
// a scientist in a lab coat, facing d; o.arm raises the near arm, o.hair / o.skin colours
const sci = (g, x, base, h, d = 1, o = {}) => {
  const sk = o.skin || '#e8b890', X = (k) => x + d * k * h, Y = (k) => base - k * h;
  const coat = K.lin(g, X(-0.17), 0, X(0.17), 0, [[0, '#8f9cac'], [0.55, '#eef2f6'], [1, '#ffffff']]);
  for (const k of [-1, 1]) { limb(g, [[x + k * h * 0.055, Y(0.44)], [x + k * h * 0.06, Y(0.2)], [x + k * h * 0.065, Y(0.03)]], h * 0.085, h * 0.06, k * d < 0 ? '#1a202c' : '#262e3e'); g.fillStyle = '#12141a'; g.beginPath(); g.ellipse(x + k * h * 0.065 + d * h * 0.02, Y(0.015), h * 0.055, h * 0.02, 0, 0, 7); g.fill(); }
  limb(g, [[X(-0.12), Y(0.77)], [X(-0.155), Y(0.6)], [X(-0.14), Y(0.46)]], h * 0.065, h * 0.05, '#aab4c2'); K.disc(g, X(-0.14), Y(0.44), h * 0.028, sk);                // far arm
  g.fillStyle = coat; g.beginPath(); g.moveTo(X(-0.05), Y(0.82)); g.bezierCurveTo(X(-0.15), Y(0.81), X(-0.165), Y(0.74), X(-0.15), Y(0.62)); g.bezierCurveTo(X(-0.14), Y(0.5), X(-0.17), Y(0.38), X(-0.165), Y(0.28)); g.lineTo(X(0.165), Y(0.28)); g.bezierCurveTo(X(0.17), Y(0.38), X(0.14), Y(0.5), X(0.15), Y(0.62)); g.bezierCurveTo(X(0.165), Y(0.74), X(0.15), Y(0.81), X(0.05), Y(0.82)); g.closePath(); g.fill();
  K.line(g, [[X(0.02), Y(0.74)], [X(0.03), Y(0.29)]], 'rgba(60,80,100,0.35)', Math.max(0.5, h * 0.01)); K.poly(g, [[X(-0.035), Y(0.82)], [X(0.02), Y(0.72)], [X(0.06), Y(0.82)]], '#4a6a8a');                                    // the coat's opening, a shirt
  g.fillStyle = sk; g.fillRect(x - h * 0.032, Y(0.86), h * 0.064, h * 0.06);
  if (o.arm) { limb(g, [[X(0.11), Y(0.77)], [X(0.22), Y(0.83)], [X(0.31), Y(0.94)]], h * 0.075, h * 0.05, '#f4f7fa'); K.disc(g, X(0.325), Y(0.96), h * 0.032, sk); }
  else { limb(g, [[X(0.12), Y(0.77)], [X(0.16), Y(0.6)], [X(0.15), Y(0.46)]], h * 0.07, h * 0.052, '#dfe6ee'); K.disc(g, X(0.15), Y(0.44), h * 0.03, sk); }
  K.disc(g, X(0.008), Y(0.915), h * 0.078, sk, h * 0.092); g.fillStyle = o.hair || '#2a1c18'; g.beginPath(); g.ellipse(X(-0.012), Y(0.935), h * 0.088, h * 0.085, 0, PI * 0.98, PI * 2.02); g.fill(); g.beginPath(); g.ellipse(X(-0.06), Y(0.915), h * 0.035, h * 0.07, 0, 0, 7); g.fill();
};
export default {
  'Olympus Conference': (g, r) => {
    K.room(g, r, { wall: '#1a1620', fy: 132, win: [40, 12, 280, 96], mullions: 5, glow: '#ffb080' }, (gg) => {
      K.backdrop(gg, r, 'mars', { hy: 0.5 }); K.sun(gg, 250, 40, 5, '255,230,190');
      K.poly(gg, [[20, 108], [110, 62], [150, 48], [168, 51], [190, 47], [214, 50], [250, 66], [345, 108]], K.lin(gg, 60, 0, 300, 0, [[0, '#5a2c20'], [0.6, '#8a4830'], [1, '#c07a50']]));   // the shield volcano
      K.disc(gg, 180, 50, 16, 'rgba(60,28,22,0.7)', 2.5); K.haze(gg, 90, 110, '#f0c090', 0.3); K.line(gg, [[110, 62], [150, 48], [168, 51], [190, 47], [214, 50]], 'rgba(255,220,180,0.7)', 1); K.clouds(gg, r, 70, 3, '#ffe8d0', 0.35);
    });
    K.screen(g, r, 156, 92, 64, 34, 'chart', '120,220,255'); K.poly(g, [[112, 136], [116, 118], [132, 118], [136, 136]], '#3a3044'); sci(g, 142, 136, 36, 1, { arm: true });   // the speaker and the findings
    for (let i = 0; i < 8; i++) bust(g, 44 + i * 39 + r() * 6, 164, 30 + r() * 4, '#1c1826', 'rgba(255,190,140,0.55)');
    for (let i = 0; i < 6; i++) bust(g, 62 + i * 48 + r() * 8, 190, 44 + r() * 5, '#0b0a12', 'rgba(255,190,140,0.4)');
  },
  'Open City': (g, r) => {
    K.backdrop(g, r, 'day', { hy: 0.58 }); K.sun(g, 84, 36, 7, '255,246,220', 0.9); K.clouds(g, r, 30, 4, '#ffffff', 0.5);
    K.ridge(g, r, 0.56, 14, '#b89684', { lit: '#fff0e0', rough: 0.8, depth: 40 });
    for (let i = 0; i < 17; i++) bldg(g, r, 30 + i * 18 + r() * 6, 112, 8 + r() * 5, 12 + r() * 30 * (1 - Math.abs(i - 8) / 12), '#a9bccb', { glass: 'rgba(255,255,255,0.12)' });   // the far districts, pale with distance
    K.haze(g, 70, 114, '#e8f0f4', 0.4); g.fillStyle = K.lin(g, 0, 110, 0, H, [[0, '#8fc070'], [0.4, '#5a9a44'], [1, '#2f6a2c']]); g.fillRect(0, 111, W, H);
    for (let i = 0; i < 9; i++) { const c = Math.abs(i - 4); bldg(g, r, 56 + i * 28 + r() * 5, 124, 15 + r() * 6, 30 + r() * 18 + (4 - c) * 10, i % 3 ? '#e4e8ec' : '#bccdd8', { top: ['round', 'flat', 'step', 'flat', 'spire', 'step', 'round', 'flat', 'step'][i] }); }   // towers under an open sky: no dome
    g.fillStyle = K.lin(g, 0, 124, 0, H, [[0, '#cfe8f8'], [1, '#3a7ab0']]); K.poly(g, [[170, 124], [194, 124], [262, H], [102, H]], g.fillStyle);   // the canal into the heart of the city
    for (let i = 0; i < 14; i++) { const t = r(), y = 126 + t * 52; g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(182 + (r() - 0.5) * (16 + t * 100), y, 4 + t * 10, 0.8); }
    for (let j = 0; j < 5; j++) for (const k of [-1, 1]) { const t = j / 4; K.tree(g, r, 182 + k * (22 + t * 92), 128 + t * t * 46, 12 + t * 26, 'round', K.hexMix('#3f8a3c', '#57a84a', t)); }   // trees line both banks
    K.people(g, r, 92, 174, 2, 20, '#8a3e36'); K.people(g, r, 262, 158, 1, 15, '#3a4a6a'); K.flock(g, r, 250, 34, 7, 4); K.grass(g, r, 150, H, 120);
  },
  'Optimal Aerobraking': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 90 }); K.planet(g, r, 150, 470, 340, 'mars', { light: [0.5, -1] });
    K.haze(g, 110, 150, '#ffb080', 0.35);
    g.save(); g.translate(196, 96); g.rotate(0.22);                                    // the craft rides a bow shock of plasma, heat shield first
    for (const [w, c, a] of [[60, '255,90,40', 0.35], [40, '255,160,70', 0.55], [22, '255,240,200', 0.8]]) { g.fillStyle = K.lin(g, 30, 0, -170, 0, [[0, `rgba(${c},${a})`], [1, `rgba(${c},0)`]]); g.beginPath(); g.moveTo(34, 0); g.quadraticCurveTo(28, -w * 0.7, -170, -w); g.lineTo(-170, w); g.quadraticCurveTo(28, w * 0.7, 34, 0); g.fill(); }
    K.poly(g, [[-34, -9], [4, -11], [4, 11], [-34, 9]], K.lin(g, 0, -11, 0, 11, [[0, '#f0f2f6'], [1, '#585c68']])); K.poly(g, [[-34, -9], [-46, -5], [-46, 5], [-34, 9]], '#3a3e4a');
    g.fillStyle = '#2a1a14'; g.beginPath(); g.ellipse(6, 0, 9, 22, 0, -PI / 2, PI / 2); g.fill(); g.strokeStyle = 'rgba(255,230,180,0.95)'; g.lineWidth = 2; g.beginPath(); g.ellipse(7, 0, 9, 22, 0, -PI / 2, PI / 2); g.stroke();
    g.restore(); K.glow(g, 208, 99, 46, 'rgba(255,200,120,A)', 0.7); K.sparks(g, r, 120, 78, 60, 40, '255,190,120');
  },
  'Orbital Construction Yard': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 110 }); K.planet(g, r, 318, 196, 120, 'earth', { light: [-1, -0.6] });
    for (const y of [48, 132]) truss(g, 56, y, 300, y, 8); for (const x of [56, 138, 220, 300]) truss(g, x, 48, x, 132, 6, '#7a808c');   // the dock cage
    g.save(); g.beginPath(); g.rect(0, 0, 214, H); g.clip(); K.ship(g, r, 176, 92, 150, { flame: false, col: '#b8bcc8' }); g.restore();
    for (let i = 0; i < 6; i++) { g.strokeStyle = '#d8b060'; g.lineWidth = 1.1; g.beginPath(); g.ellipse(216 + i * 7, 92, 2.4, 16 * (1 - i / 7.5), 0, 0, 7); g.stroke(); } for (const k of [-1, 0, 1]) K.line(g, [[214, 92 + k * 16], [238, 92 + k * 12], [257, 92]], '#d8b060', 1, true);   // bare ribs where the bow is unbuilt
    for (const x of [104, 258]) { g.fillStyle = K.lin(g, 0, 52, 0, 116, [[0, 'rgba(255,240,200,0.3)'], [1, 'rgba(255,240,200,0)']]); K.poly(g, [[x, 52], [x - 30, 116], [x + 30, 116]], g.fillStyle); K.disc(g, x, 52, 2, '#fff8e0'); K.glow(g, x, 52, 8, 'rgba(255,240,200,A)', 0.9); }   // floodlights
    for (const [x, y] of [[216, 78], [140, 70], [244, 102]]) { K.blast(g, r, x, y, 5, '150,210,255'); K.sparks(g, r, x, y + 4, 9, 10, '200,230,255'); }
    for (const [x, y, d] of [[124, 60, 1], [262, 118, -1]]) K.figure(g, x, y, 12, '#f0f0f0', { dir: d, arm: true }); K.lights(g, r, 60, 296, 136, 26, '255,200,120', 2); K.shuttle(g, 96, 150, 30, -0.2, '#e8eaee', { flame: 8 });
  },
  'Ore Processor': (g, r) => {
    K.backdrop(g, r, 'mars'); K.sun(g, 80, 44, 5, '255,236,200', 0.8); const hy = K.ground(g, r, 0.74, '#7a4028'); K.mesa(g, r, 60, hy, 90, 30, '#8a5038');
    K.block(g, r, 150, hy + 6, 76, 52, '#5a4a44', { roof: 'slope', lit: '#ffd0a0' }); K.block(g, r, 226, hy + 6, 40, 30, '#4a3e3c', { win: 0.3 });
    K.stack(g, r, 242, hy - 22, 9, 44, '#3a3230', '#e8e0d8', 34, 0.55); K.tank(g, 270, hy + 6, 20, 40, '#a8a4a0', { mark: 'rgba(90,170,255,0.8)' });
    K.poly(g, [[70, hy + 8], [152, hy - 30], [152, hy - 25], [76, hy + 10]], '#2c2a2e'); for (let i = 0; i < 9; i++) K.disc(g, 78 + i * 8.5, hy + 3 - i * 4.1, 2.2, i % 2 ? '#a05a38' : '#70381f');   // conveyor carrying ore up
    K.blob(g, r, 62, hy + 8, 30, 12, '#70381f', 0.3); K.digger(g, 40, hy + 14, 22, 62, hy);
    g.fillStyle = '#ffb040'; g.beginPath(); g.roundRect(170, hy - 12, 26, 18, [9, 9, 0, 0]); g.fill(); K.glow(g, 183, hy - 2, 38, 'rgba(255,150,50,A)', 0.9); K.fire(g, r, 172, hy + 6, 22, 14, 8);   // furnace mouth
    for (const [x, y] of [[204, hy + 10], [213, hy + 10], [208, hy + 5]]) K.poly(g, [[x, y], [x + 2, y - 4], [x + 8, y - 4], [x + 10, y]], '#d8dce8');   // titanium ingots
  },
  'Permafrost Extraction': (g, r) => {
    K.backdrop(g, r, 'dawn'); K.sun(g, 96, 100, 6); const hy = K.ground(g, r, 0.62, '#7a5a50', { air: '#e8b8a8' });
    for (let i = 0; i < 16; i++) K.blob(g, r, r() * W, hy + 6 + r() * 60, 20 + r() * 26, 3 + r() * 4, 'rgba(235,245,255,0.5)', 0.3);   // frost on the ground
    K.disc(g, 190, 151, 100, '#eef6ff', 20); K.disc(g, 190, 152.5, 95, '#5a4038', 17.5); K.disc(g, 190, 153, 88, K.lin(g, 0, 136, 0, 166, [[0, '#f0c8b0'], [0.35, '#8ac0e0'], [1, '#24588a']]), 13.5);   // the meltwater pool in its thawed pit
    g.fillStyle = K.lin(g, 0, 140, 0, 164, [[0, 'rgba(255,180,90,0.75)'], [1, 'rgba(255,180,90,0)']]); g.fillRect(186, 140, 8, 24); for (let i = 0; i < 22; i++) g.fillStyle = 'rgba(255,250,240,0.6)', g.fillRect(120 + r() * 130, 142 + r() * 18, 3 + r() * 8, 0.8);
    truss(g, 168, 132, 190, 44, 9, '#b0b4bc'); truss(g, 212, 132, 190, 44, 9, '#8a8e98'); K.line(g, [[190, 44], [190, 140]], '#e8a030', 3); K.glow(g, 190, 140, 26, 'rgba(255,170,80,A)', 0.9);   // heated drill
    K.block(g, r, 176, 130, 28, 10, '#50545e', { win: 0.6 }); K.glow(g, 190, 44, 8, 'rgba(255,90,60,A)', 0.9);
    for (const x of [150, 190, 232]) K.billow(g, r, x, 124 - r() * 30, 30, 26, '#ffffff', 0.4, 6); K.billow(g, r, 200, 66, 60, 30, '#fff0e8', 0.35, 7);
    K.rover(g, 286, 142, 30); K.figure(g, 96, 164, 24, '#e8e4dc', { arm: true });
  },
  'Peroxide Power': (g, r) => {
    K.backdrop(g, r, 'teal', { stars: 30 }); const hy = K.ground(g, r, 0.72, '#3a3a40', { air: '#4f8a88', lit: '#a0f0e0' });
    for (const [x, s] of [[92, 46], [146, 60], [214, 52]]) { K.tank(g, x, hy + 8, s, s, '#d8e4e8', { ball: true }); g.strokeStyle = 'rgba(60,200,220,0.9)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x + s / 2, hy + 8 - s * 0.55, s * 0.48, s * 0.1, 0, 0, PI); g.stroke(); }   // peroxide spheres
    K.pipe(g, 70, 300, hy + 12, 4, '#9ab0b8'); K.block(g, r, 260, hy + 8, 46, 34, '#2c3440', { roof: 'arc', win: 0.5, winCol: '120,240,230' });
    K.stack(g, r, 276, hy - 26, 7, 22, '#30343c', '#e8ffff', 20, 0.5); K.glow(g, 283, hy - 10, 40, 'rgba(110,240,230,A)', 0.6);
    K.mast(g, 326, hy + 8, 56, '#8a98a0', { arms: true, beacon: '120,255,230' }); K.line(g, [[300, hy - 20], [314, hy - 30], [326, hy - 40]], 'rgba(10,20,24,0.8)', 0.6, true);
    K.figure(g, 60, hy + 22, 18, '#e0e8e8', { visor: '#70f0e0' }); K.rocks(g, r, 10, hy + 14, H, '#22262a', '#90e0d0');
  },
  'Pets': (g, r) => {
    K.room(g, r, { wall: '#3a2a24', fy: 126, win: [186, 14, 144, 86], mullions: 2, round: 42, glow: '#ffc890', frame: '#7a5a48' }, (gg) => { K.backdrop(gg, r, 'mars', { hy: 0.5 }); K.sun(gg, 300, 40, 5, '255,236,200', 0.8); K.ground(gg, r, 0.46, '#8a4a30'); K.dome(gg, 236, 84, 34); for (let i = 0; i < 5; i++) K.tower(gg, r, 212 + i * 10, 84, 7, 12 + r() * 14); });
    g.fillStyle = '#5a4034'; g.fillRect(180, 100, 156, 5); g.fillStyle = K.rad(g, 180, 150, 10, 180, 150, 150, [[0, '#a05a3a'], [1, '#4a2a22']]); g.beginPath(); g.ellipse(180, 156, 150, 22, 0, 0, 7); g.fill();   // sill, rug
    { const x = 286, b = 100, c = '#2a2026'; K.line(g, [[x + 9, b - 3], [x + 20, b + 6], [x + 15, b + 20]], c, 3.6, true); K.disc(g, x, b - 13, 11, c, 14); K.disc(g, x - 4, b - 31, 7.5, c, 7); K.poly(g, [[x - 11, b - 33], [x - 10, b - 44], [x - 4, b - 37]], c); K.poly(g, [[x - 3, b - 37], [x + 3, b - 44], [x + 3, b - 33]], c); g.strokeStyle = 'rgba(255,200,150,0.7)'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, b - 13, 11, 14, 0, PI * 0.9, PI * 1.5); g.stroke(); g.beginPath(); g.arc(x - 4, b - 31, 7.5, PI * 0.8, PI * 1.4); g.stroke(); }   // the cat on the sill, watching the city
    const dc = '#c89a58', dd = '#8a6030';                                             // the dog, sitting, waiting for the ball
    K.disc(g, 176, 168, 44, 'rgba(20,10,8,0.35)', 6); K.line(g, [[194, 160], [216, 156], [226, 144]], dd, 5, true); K.disc(g, 188, 150, 20, dd, 16); g.save(); g.translate(172, 134); g.rotate(-0.3); K.disc(g, 0, 0, 19, K.lin(g, -19, 0, 19, 0, [[0, '#e8c080'], [0.4, dc], [1, dd]]), 30); g.restore();
    for (const x of [156, 168]) K.line(g, [[x, 136], [x - 2, 164]], x < 160 ? dc : dd, 6); K.disc(g, 152, 166, 6, '#e8c080', 3); K.disc(g, 164, 166, 6, dc, 3);
    K.disc(g, 164, 100, 15, dc, 14); K.disc(g, 150, 96, 10, '#e8c080', 6); K.disc(g, 142, 94, 2.6, '#1a1210'); K.disc(g, 160, 95, 1.8, '#1a1210'); K.disc(g, 159.4, 94.4, 0.6, '#ffffff'); g.save(); g.translate(174, 106); g.rotate(0.3); K.disc(g, 0, 0, 6, dd, 13); g.restore(); K.line(g, [[158, 116], [176, 118]], '#d03030', 3.5); K.disc(g, 166, 120, 2.4, '#f0d040');
    K.disc(g, 98, 164, 8, 'rgba(20,10,8,0.3)', 2.5); K.disc(g, 96, 158, 7, K.rad(g, 93, 155, 1, 96, 158, 7, [[0, '#fff0a0'], [1, '#d0a020']])); K.line(g, [[90, 156], [102, 160]], '#ffffff', 1.2, true);   // the ball
    K.poly(g, [[236, 170], [240, 160], [268, 160], [272, 170]], K.lin(g, 236, 0, 272, 0, [[0, '#e05a4a'], [1, '#8a2a24']])); K.disc(g, 254, 160, 14, '#6a3a20', 2.6);   // the bowl
  },
  'PhoboLog': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 100 }); K.planet(g, r, 40, 6, 150, 'mars', { light: [0.9, -0.3] });
    g.save(); g.translate(196, 98); g.scale(1, 0.76); K.asteroid(g, r, 0, 0, 106, { light: [0.8, -0.55], col: '#8a7c72' }); g.restore();   // Phobos, with its great crater
    for (let i = 0; i < 5; i++) K.line(g, [[120 + i * 8, 62 + i * 4], [190 + i * 10, 74 + i * 9], [262 + i * 4, 70 + i * 12]], 'rgba(30,24,22,0.22)', 0.8, true);   // its grooves
    K.dome(g, 204, 108, 15, { tint: '#bfe6ff', lit: 'rgba(255,214,150,A)' }); K.hab(g, 222, 112, 30, 8); K.lights(g, r, 170, 262, 112, 46, '255,214,150', 16);
    truss(g, 186, 100, 300, 44, 6, '#d8dce4'); K.beam(g, 186, 100, 300, 44, '120,200,255', 1, 0.6);                    // the mass driver flings ore pods home
    for (const t of [0.45, 0.8, 1.14]) { const x = 186 + 114 * t, y = 100 - 56 * t; K.glow(g, x, y, 10, 'rgba(255,190,90,A)', 0.8); K.poly(g, [[x - 6, y - 1], [x + 3, y - 6], [x + 7, y - 1], [x - 2, y + 4]], '#f0b040'); K.poly(g, [[x - 6, y - 1], [x + 3, y - 6], [x + 4, y - 4], [x - 4, y]], '#ffe090'); }
    K.ship(g, r, 112, 152, 84, { col: '#c8ccd4', rad: false });   // a freighter stacked with titanium
    K.shuttle(g, 288, 136, 24, -2.6, '#e8eaee', { flame: 6 });
  },
  'Phobos Space Haven': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 80, starY: 0.5 }); K.planet(g, r, 180, 34, 150, 'mars', { light: [0.7, -0.5] });
    K.ridge(g, r, 0.74, 10, '#4a4644', { lit: '#ffd8c0', rough: 1.4, rim: 'rgba(255,220,200,0.5)' }); K.crater(g, 80, 162, 40, '#2a2826', '#b0a8a0'); K.crater(g, 300, 150, 22, '#2a2826', '#b0a8a0');
    K.dome(g, 180, 140, 62, { h: 0.6, tint: '#c8f0ff', lit: 'rgba(255,220,160,A)', inner: (gg) => { for (let i = 0; i < 12; i++) K.tower(gg, r, 126 + i * 9, 140, 7, 10 + r() * 24 * (1 - Math.abs(i - 6) / 8), { dens: 0.6 }); K.forest(gg, r, 138, 12, 7, 'round', '#3a8a40', 124, 236); } });
    K.hab(g, 96, 146, 34, 10); K.hab(g, 232, 146, 30, 9); K.dish(g, 258, 142, 18, -1.2); K.rocket(g, r, 284, 112, 34, -PI / 2, { flame: 22 });
    K.lights(g, r, 100, 262, 146, 30); K.rocks(g, r, 12, 150, H, '#1c1a1a', '#c0b0a8');
  },
  'Physics Complex': (g, r) => {
    K.backdrop(g, r, 'night', { stars: 70 }); const hy = K.ground(g, r, 0.5, '#3c2c44', { air: '#4a4a78', lit: '#9ab0ff' }); K.glow(g, 180, 128, 170, 'rgba(90,140,255,A)', 0.4);
    for (const [w, c, a] of [[12, '60,120,255', 0.3], [5, '110,190,255', 0.7], [1.4, '235,245,255', 1]]) { g.strokeStyle = `rgba(${c},${a})`; g.lineWidth = w; g.beginPath(); g.ellipse(180, 128, 138, 34, 0, 0, 7); g.stroke(); }   // the accelerator ring, seen from a hill
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, x = 180 + Math.cos(a) * 138, y = 128 + Math.sin(a) * 34, s = 5 + Math.sin(a) * 2.5; K.block(g, r, x - s, y + 2, s * 2, s * 1.4, '#4a5270', { lit: '#b8d0ff' }); }
    K.dome(g, 180, 124, 32, { h: 0.7, tint: '#9fc8ff', lit: 'rgba(160,200,255,A)' }); K.tower(g, r, 168, 126, 24, 46, { col: '#343c5c', lit: '#b8d0ff', spire: 10, dens: 0.7 });
    K.beam(g, 180, 70, 180, 6, '160,200,255', 2, 0.8); K.glow(g, 180, 70, 22, 'rgba(180,215,255,A)', 0.8); K.blast(g, r, 300, 140, 8, '190,220,255'); K.sparks(g, r, 300, 140, 26, 26, '210,230,255');
    K.block(g, r, 84, 132, 34, 14, '#3c4460', { win: 0.7, winCol: '170,210,255' }); K.rover(g, 232, 168, 22, '#c8d0e0', { beam: true }); K.figure(g, 120, 172, 20, '#d8e0f0', { arm: true });
  },
  'Pioneer Settlement': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 80, starY: 0.4 }); K.planet(g, r, 262, 22, 112, 'jupiter', { light: [-1, -0.3] });   // Jupiter fills the sky of its moon
    K.ridge(g, r, 0.6, 12, '#7a6a34', { lit: '#fff0b0', rough: 1.5 }); for (let i = 0; i < 5; i++) K.billow(g, r, 52 - i * 3, 100 - i * 13, 8 + i * 8, 10, '#bfe0ff', 0.45 - i * 0.07, 5);   // a sulfur volcano venting on the horizon
    K.ridge(g, r, 0.72, 5, '#b8a040', { lit: '#fff8c0', rim: 'rgba(255,250,200,0.5)', depth: 60 }); K.crater(g, 296, 158, 34, '#7a6424', '#fff0b0');
    for (const k of [-1, 1]) K.line(g, [[152 + k * 7, 136], [152 + k * 24, 150]], '#8a8e98', 2); K.rocket(g, r, 152, 96, 86, -PI / 2, { fin: '#c8a030', stripe: '#c8a030' });   // the lander that brought them: now the town hall
    K.hab(g, 176, 152, 74, 20, '#e0e4ea', { stripe: '#e07030' }); K.panels(g, 56, 152, 3, 18, 12); K.dish(g, 268, 146, 16, -0.9); K.glow(g, 206, 140, 50, 'rgba(255,214,150,A)', 0.4);
    K.line(g, [[116, 162], [116, 122]], '#d0d4dc', 1.2); K.poly(g, [[116, 122], [136, 127], [116, 133]], '#e05030'); K.figure(g, 102, 168, 26, '#f0f0f0', { arm: true }); K.figure(g, 232, 170, 24, '#f0f0f0', { dir: -1 });
    K.rocks(g, r, 8, 156, H, '#4a3c14', '#fff0b0');
  },
  'Plantation': (g, r) => {
    K.backdrop(g, r, 'day', { hy: 0.5 }); K.sun(g, 290, 36, 7, '255,244,210'); K.clouds(g, r, 30, 4, '#ffffff', 0.5); const hy = K.ground(g, r, 0.52, '#8a5a3a', { air: '#b8c8d0', lit: '#fff0c0' });
    g.fillStyle = K.lin(g, 0, hy, 0, H, [[0, '#5a7a34'], [1, '#2f5a22']]); g.fillRect(0, hy + 3, W, H); K.crops(g, r, hy + 3, H, '#5a9a34', 180, 12);
    for (let j = 0; j < 4; j++) for (let i = -4; i <= 4; i++) { const t = (j + 1) / 4, y = hy + 8 + t * t * 86, x = 180 + (i + 0.5) * (20 + t * 70); if (x > -20 && x < W + 20) K.tree(g, r, x, y, 12 + t * 44, 'palm', K.mix('#2f6a2a', '#4f9a34', t)); }   // rows of palms toward the viewer
    K.greenhouse(g, 40, hy + 5, 70, 12); K.figure(g, 190, 156, 26, '#e8dcc0', { arm: true, visor: '#f0c890' }); K.rover(g, 150, 120, 16, '#e0b040');
  },
  'Point Luna': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 120, starY: 0.6 }); K.planet(g, r, 96, 52, 34, 'earth', { light: [1, -0.3] });
    K.ridge(g, r, 0.62, 16, '#55585f', { lit: '#ffffff', rough: 1.6 }); K.ridge(g, r, 0.74, 5, '#9a9ca2', { lit: '#ffffff', rim: 'rgba(255,255,255,0.6)', depth: 60 });
    K.crater(g, 70, 160, 34, '#55585f', '#ffffff'); K.crater(g, 310, 148, 20, '#55585f', '#ffffff');
    truss(g, 120, 138, 300, 70, 6, '#c8ccd4'); for (const x of [160, 205, 250]) K.line(g, [[x, 138], [x, 138 - (x - 120) * 0.378]], '#70747e', 1.5);   // the launch rail aimed at Earth
    K.shuttle(g, 284, 70, 30, -0.36, '#f0f0f4', { flame: 14 });
    K.dome(g, 150, 140, 30, { h: 0.7, tint: '#cfe8ff', lit: 'rgba(255,220,160,A)' }); K.tower(g, r, 142, 140, 16, 26, { col: '#3a4058', lit: '#ffffff', dens: 0.6 }); K.hab(g, 186, 146, 44, 12); K.hab(g, 86, 148, 36, 11);
    K.dish(g, 240, 142, 18, -2.3); K.lights(g, r, 80, 250, 148, 30); K.figure(g, 270, 164, 20, '#f0f0f0', { dir: -1 }); K.rover(g, 210, 166, 22);
  },
  'Polar Industries': (g, r) => {
    K.backdrop(g, r, 'ice', { stars: 40 }); for (let i = 0; i < 5; i++) { g.fillStyle = K.lin(g, 0, 10, 0, 80, [[0, 'rgba(90,255,180,0)'], [0.5, 'rgba(90,255,180,0.22)'], [1, 'rgba(90,255,180,0)']]); K.poly(g, [[30 + i * 60, 8], [70 + i * 60, 12], [50 + i * 66, 82], [20 + i * 62, 78]], g.fillStyle); }   // aurora
    K.ridge(g, r, 0.56, 16, '#b8d0e4', { lit: '#ffffff', rough: 1.4 }); K.ridge(g, r, 0.68, 5, '#e4eef6', { lit: '#ffffff', depth: 30 }); K.water(g, r, 132, H, '#2a5a8a', { sky: '#cfe6f4', lx: 190, glint: '255,190,120', n: 60 });
    for (let i = 0; i < 9; i++) K.blob(g, r, r() * W, 142 + r() * 34, 10 + r() * 22, 2 + r() * 3, 'rgba(240,250,255,0.85)', 0.3);   // floes in the new sea
    K.block(g, r, 142, 128, 84, 30, '#4a4e5c', { roof: 'slope', win: 0.4, winCol: '255,170,90', lit: '#cfe6ff' });
    for (const [x, h] of [[156, 52], [182, 62], [208, 48]]) K.stack(g, r, x, 104, 10, h - 20, '#3a3c48', '#ffe0c8', 26, 0.5);
    K.glow(g, 186, 128, 70, 'rgba(255,150,70,A)', 0.55); K.pipe(g, 226, 300, 130, 3, '#c8a080'); K.tank(g, 110, 130, 26, 26, '#d8a070', { ball: true }); K.fire(g, r, 150, 132, 70, 8, 12);
  },
  'Polyphemos': (g, r) => {
    K.backdrop(g, r, 'dusk', { stars: 50 }); const hy = K.ground(g, r, 0.78, '#4a2a2a');
    for (let i = 0; i < 18; i++) K.tower(g, r, 14 + i * 19 + r() * 6, hy + 2, 8 + r() * 4, 8 + r() * 16, { col: '#6a4858', dens: 0.25 }); K.haze(g, hy - 44, hy + 4, '#d08a78', 0.4);
    for (let i = 0; i < 12; i++) K.tower(g, r, 44 + i * 25 + r() * 10, hy + 6, 9 + r() * 8, 10 + r() * 30, { dens: 0.5, round: i % 3 === 0, spire: i % 4 === 1 ? 6 : 0 });
    K.poly(g, [[146, hy + 8], [160, 62], [200, 62], [214, hy + 8]], K.lin(g, 146, 0, 214, 0, [[0, '#6a5a50'], [0.4, '#3a3038'], [1, '#1a1620']]));   // the one-eyed tower
    K.disc(g, 180, 58, 40, K.rad(g, 168, 46, 4, 180, 58, 40, [[0, '#7a6a60'], [1, '#221c26']])); K.disc(g, 180, 58, 27, '#0c0a10');
    K.disc(g, 180, 58, 24, K.rad(g, 180, 58, 2, 180, 58, 24, [[0, '#fff8d0'], [0.35, '#ffc040'], [1, '#c05a10']])); K.disc(g, 180, 58, 8, '#1a0c08', 13); K.glow(g, 180, 58, 80, 'rgba(255,190,70,A)', 0.6);
    g.fillStyle = K.lin(g, 180, 60, 180, 180, [[0, 'rgba(255,200,90,0.28)'], [1, 'rgba(255,200,90,0)']]); K.poly(g, [[164, 76], [196, 76], [270, 180], [90, 180]], g.fillStyle);   // its gaze over the city
    for (let y = 100; y < hy; y += 7) g.fillStyle = 'rgba(255,200,110,0.7)', g.fillRect(160 - (y - 62) * 0.1, y, 40 + (y - 62) * 0.2, 1.2);
    K.train(g, 0, W, hy + 8, 210, 60); K.lights(g, r, 30, 330, hy + 8, 60);
  },
  'Poseidon': (g, r) => {
    g.fillStyle = K.lin(g, 0, 0, 0, H, [[0, '#bfeaf0'], [0.14, '#2f9ab0'], [0.6, '#0a4a6a'], [1, '#031826']]); g.fillRect(0, 0, W, H);
    { const ice = [[0, 0]]; for (let x = 0; x <= W; x += 12) ice.push([x, 8 + r() * 12]); ice.push([W, 0]); K.poly(g, ice, '#e8f8ff'); } for (let i = 0; i < 6; i++) { g.fillStyle = K.lin(g, 0, 10, 0, 150, [[0, 'rgba(210,250,255,0.2)'], [1, 'rgba(210,250,255,0)']]); K.poly(g, [[40 + i * 56, 10], [58 + i * 56, 10], [44 + i * 60, 150], [0 + i * 60, 150]], g.fillStyle); }   // light through the ice roof
    K.ridge(g, r, 0.86, 10, '#072a38', { lit: '#60d0e0', rough: 1.3 });
    for (const [x, s] of [[110, 26], [180, 44], [250, 30]]) { K.dome(g, x, 156, s, { h: 0.85, tint: '#a0f0ff', lit: 'rgba(255,220,140,A)' }); K.lights(g, r, x - s * 0.7, x + s * 0.7, 152, 14, '255,224,150', 6); }
    K.pipe(g, 110, 250, 158, 4, '#5a8a98'); K.glow(g, 180, 56, 40, 'rgba(255,230,140,A)', 0.55); K.line(g, [[180, 114], [180, 44]], '#c8a850', 3.2); K.line(g, [[179, 114], [179, 44]], '#fff0b0', 0.9);   // the golden trident over the colony
    for (const k of [-1, 1]) { K.line(g, [[180, 86], [180 + k * 13, 82], [180 + k * 17, 68], [180 + k * 16, 50]], '#e0c060', 2.8, true); K.poly(g, [[180 + k * 16 - 4, 53], [180 + k * 16, 37], [180 + k * 16 + 4, 53]], '#fff0b0'); } K.poly(g, [[175, 47], [180, 26], [185, 47]], '#fff0b0');
    K.poly(g, [[236, 100], [222, 89], [227, 100], [222, 111]], '#806a20'); K.line(g, [[220, 92], [220, 108]], '#d8e8ec', 1.4); g.fillStyle = '#b89830'; g.beginPath(); g.roundRect(262, 82, 18, 10, 3); g.fill(); K.line(g, [[272, 82], [272, 74], [277, 74]], '#b89830', 1.4);   // the supply submarine
    g.fillStyle = K.lin(g, 0, 88, 0, 112, [[0, '#ffe680'], [0.5, '#d8b040'], [1, '#6a5418']]); g.beginPath(); g.ellipse(268, 100, 36, 11.5, 0, 0, 7); g.fill(); K.line(g, [[240, 94], [268, 90.5], [296, 94]], 'rgba(255,255,230,0.6)', 1, true); for (const x of [252, 266, 280]) { K.disc(g, x, 100, 3, '#3a2c08'); K.disc(g, x, 100, 2.1, '#bff4ff'); } K.disc(g, 297, 100, 5, '#bff4ff', 7);
    g.fillStyle = K.lin(g, 302, 0, 356, 0, [[0, 'rgba(255,250,200,0.45)'], [1, 'rgba(255,250,200,0)']]); K.poly(g, [[302, 100], [356, 86], [356, 122]], g.fillStyle);
    for (let i = 0; i < 16; i++) K.disc(g, 100 + r() * 160, 30 + r() * 110, 0.8 + r() * 1.6, 'rgba(220,250,255,0.45)'); for (let i = 0; i < 7; i++) K.fish(g, 50 + r() * 80, 56 + r() * 56, 9 + r() * 4, '#9ad8e0');
  },
  'Power Generation': (g, r) => {
    K.backdrop(g, r, 'dawn', { hy: 0.56 }); K.sun(g, 180, 92, 10, '255,236,180'); const hy = K.ground(g, r, 0.58, '#7a4630', { air: '#f0b8a0' });
    for (let j = 0; j < 5; j++) { const t = (j + 1) / 5, y = hy + 6 + t * t * 70, w = 14 + t * 40, n = Math.ceil(W / (w + 3)) + 1; K.panels(g, -10 - j * 7, y, n, w, w * 0.6, '#20408a'); }   // the first great solar field, tilted to the sunrise
    for (let i = 0; i < 9; i++) g.fillStyle = 'rgba(255,230,170,0.5)', g.fillRect(120 + r() * 120, hy + 8 + r() * 70, 14, 1);
    K.mast(g, 262, hy + 6, 66, '#3a3038', { arms: true }); K.mast(g, 318, hy + 3, 40, '#3a3038', { arms: true }); K.line(g, [[262, hy - 42], [292, hy - 22], [318, hy - 26]], 'rgba(30,20,24,0.8)', 0.6, true);
    K.figure(g, 112, 150, 30, '#f0e8e0', { arm: true }); K.figure(g, 90, 152, 26, '#e0d8d0'); K.glow(g, 180, 92, 120, 'rgba(255,220,150,A)', 0.35);
  },
  'Power Grid': (g, r) => {
    K.backdrop(g, r, 'night', { stars: 110 }); K.planet(g, r, 300, 30, 9, 'moon'); const hy = K.ground(g, r, 0.7, '#2a1a20', { air: '#3a3a60', lit: '#8aa0e0' });
    const P = [[36, 158, 132], [118, 148, 96], [176, 140, 66], [218, 135, 44], [248, 131, 30], [270, 129, 20]];   // pylons marching to the far city
    for (let i = P.length - 1; i >= 0; i--) { const [x, b, h] = P[i]; K.mast(g, x, b, h, K.mix('#9aa4c0', '#3a4060', i / 6), { arms: true, beacon: '120,200,255' }); if (i) for (const k of [-1, 1]) for (const f of [0.72, 0.86]) { const [x0, b0, h0] = P[i - 1]; g.strokeStyle = 'rgba(140,210,255,0.75)'; g.lineWidth = 0.4 + (6 - i) * 0.12; g.beginPath(); g.moveTo(x0 + k * h0 * 0.2, b0 - h0 * f); g.quadraticCurveTo((x0 + x) / 2 + k * (h0 + h) * 0.1, (b0 - h0 * f + b - h * f) / 2 + h0 * 0.12, x + k * h * 0.2, b - h * f); g.stroke(); } }
    for (const [x, b, h] of P.slice(0, 3)) for (const k of [-1, 1]) K.glow(g, x + k * h * 0.2, b - h * 0.86, 6, 'rgba(140,220,255,A)', 0.8);
    K.dome(g, 306, 128, 26, { h: 0.6, tint: '#bfe0ff', lit: 'rgba(255,220,150,A)' }); for (let i = 0; i < 6; i++) K.tower(g, r, 288 + i * 6, 128, 5, 6 + r() * 10); K.lights(g, r, 270, 345, 128, 40, '255,220,150', 5);
    K.block(g, r, 70, 164, 30, 14, '#2a3044', { win: 0.5, winCol: '140,220,255' }); K.rocks(g, r, 10, 150, H, '#140c10', '#8aa0e0');
  },
  'Power Infrastructure': (g, r) => {
    K.backdrop(g, r, 'storm'); K.billow(g, r, 180, 18, 320, 26, '#2a1c18', 0.6, 12); K.lightning(g, r, 292, 14, 66); const hy = K.ground(g, r, 0.74, '#5a3020', { air: '#8a5a3a' });
    K.lights(g, r, 14, 110, hy - 1, 34, '255,214,150', 4); K.mast(g, 40, hy + 6, 72, '#9a9498', { arms: true }); K.mast(g, 322, hy + 6, 66, '#9a9498', { arms: true });
    K.block(g, r, 120, hy + 16, 120, 52, '#5a6274', { lit: '#ffd0a0' }); for (let x = 126; x < 238; x += 6) { g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x, hy - 30, 2.4, 40); g.fillStyle = 'rgba(255,220,180,0.14)'; g.fillRect(x + 2.4, hy - 30, 1, 40); }   // the great transformer and its cooling fins
    K.poly(g, [[116, hy - 36], [244, hy - 36], [238, hy - 43], [122, hy - 43]], '#7a8294'); g.fillStyle = 'rgba(255,200,60,0.85)'; g.fillRect(120, hy + 9, 120, 3);
    for (const x of [146, 180, 214]) { for (let i = 0; i < 8; i++) K.disc(g, x, hy - 45 - i * 5.5, 8.5 - i * 0.55, K.lin(g, x - 8, 0, x + 8, 0, [[0, '#f0d8c0'], [0.4, '#b0745a'], [1, '#4a2a22']]), 2.8); K.glow(g, x, hy - 88, 16, 'rgba(255,220,120,A)', 0.9); K.disc(g, x, hy - 88, 2.2, '#fffbe0'); }   // ribbed insulators, humming
    cable(g, 146, hy - 88, 26, hy - 56, 9, 'rgba(20,16,20,0.9)', 3); cable(g, 180, hy - 88, 54, hy - 46, 12, 'rgba(20,16,20,0.9)', 3); cable(g, 214, hy - 88, 309, hy - 51, 9, 'rgba(20,16,20,0.9)', 2); cable(g, 180, hy - 88, 335, hy - 42, 16, 'rgba(20,16,20,0.9)', 3);   // power going out to the towns that pay for it
    K.glow(g, 180, hy - 80, 110, 'rgba(255,210,90,A)', 0.3); K.blast(g, r, 180, hy - 88, 5, '255,230,130');
    K.figure(g, 96, 170, 24, '#e8d8c0', { arm: true }); K.rover(g, 276, 172, 26, '#d8dce0', { beam: true }); K.rocks(g, r, 8, hy + 20, H);
  },
  'Power Plant': (g, r) => {
    K.backdrop(g, r, 'dusk'); K.clouds(g, r, 46, 3, '#e08a70', 0.3); const hy = K.ground(g, r, 0.74, '#4a2a26');
    K.block(g, r, 112, hy + 8, 110, 46, '#4a4654', { roof: 'arc', lit: '#ffb080' }); for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(255,190,100,0.9)'; g.beginPath(); g.roundRect(122 + i * 19, hy - 22, 11, 22, [5, 5, 0, 0]); g.fill(); }   // the turbine hall, lit from inside
    K.glow(g, 166, hy - 10, 80, 'rgba(255,170,80,A)', 0.5); K.stack(g, r, 236, hy + 8, 14, 92, '#5a5058', '#d8c8c8', 40, 0.5); K.stack(g, r, 258, hy + 8, 12, 74, '#4a444c', '#c8b8b8', 34, 0.45);
    K.block(g, r, 62, hy + 8, 44, 18, '#3a3a48', { win: 0.5 }); for (const x of [70, 82, 94]) { K.line(g, [[x, hy - 10], [x, hy - 20]], '#c8ccd4', 2); K.disc(g, x, hy - 21, 2, '#f0f4ff'); }
    K.mast(g, 36, hy + 6, 60, '#9a8f9a', { arms: true }); K.line(g, [[36, hy - 46], [56, hy - 30], [70, hy - 21]], 'rgba(20,16,24,0.9)', 0.7, true);
    K.pipe(g, 222, 330, hy + 12, 3); K.rover(g, 300, hy + 26, 24, '#d8dce0', { beam: true }); K.rocks(g, r, 8, hy + 14, H);
  },
  'Power Supply Consortium': (g, r) => {
    K.room(g, r, { wall: '#1c1814', fy: 128, win: [36, 14, 288, 84], mullions: 6, glow: '#ffd070', frame: '#5a4a38' }, (gg) => { K.backdrop(gg, r, 'night', { hy: 0.4 }); K.ground(gg, r, 0.44, '#241820', { lit: '#8090c0' }); for (let i = 0; i < 6; i++) K.mast(gg, 60 + i * 50, 92, 50 - (i % 2) * 8, '#aab0c8', { arms: true, beacon: '255,210,90' }); for (let i = 0; i < 5; i++) K.line(gg, [[60 + i * 50, 54 + (i % 2) * 7], [85 + i * 50, 66], [110 + i * 50, 61 - (i % 2) * 7]], 'rgba(255,220,120,0.7)', 0.7, true); K.lights(gg, r, 40, 320, 94, 70, '255,214,150', 6); });
    for (const x of [88, 120, 240, 272]) bust(g, x, 142, 42, '#120e10', 'rgba(255,214,130,0.5)'); bust(g, 180, 138, 54, '#18121a', 'rgba(255,214,130,0.6)');
    K.line(g, [[164, 110], [146, 122], [130, 124]], '#18121a', 5, true); K.line(g, [[196, 110], [214, 122], [230, 124]], '#18121a', 5, true);       // the chairman's arms spread: a deal
    K.poly(g, [[70, 138], [290, 138], [334, 180], [26, 180]], K.lin(g, 0, 138, 0, 180, [[0, '#7a5c40'], [1, '#2a1c12']]));                       // the long table
    K.poly(g, [[150, 146], [210, 146], [222, 168], [138, 168]], 'rgba(255,214,110,0.22)'); for (let i = 0; i < 5; i++) K.line(g, [[156 + i * 12, 150], [152 + i * 15, 165]], 'rgba(255,220,120,0.8)', 0.7);
    K.disc(g, 180, 157, 3, '#fff0b0'); K.glow(g, 180, 157, 46, 'rgba(255,210,100,A)', 0.7); bust(g, 62, 196, 60, '#070506', 'rgba(255,214,130,0.35)'); bust(g, 300, 196, 60, '#070506', 'rgba(255,214,130,0.35)');
  },
  'Predators': (g, r) => {
    K.backdrop(g, r, 'dusk', { hy: 0.56 }); K.sun(g, 304, 84, 9, '255,200,140'); const hy = K.ground(g, r, 0.56, '#4a5a2c', { air: '#c08a70', lit: '#ffc080' });
    K.forest(g, r, hy + 2, 12, 16, 'round', '#2a4a24', 0, 100); for (let i = 0; i < 4; i++) K.beast(g, r, 262 + i * 22 + r() * 6, hy + 12 + r() * 6, 15, '#4a3828', { kind: i < 2 ? 'stag' : 'deer', graze: i === 2, dir: -1 });   // the herd, unaware
    K.grass(g, r, hy + 6, H, 200, '#7a8a3a');
    K.beast(g, r, 166, 158, 104, '#75706e', { kind: 'wolf', neck: -0.12, legs: 0.86, head: 0.15, snout: 0.34, ear: false });
    g.save(); g.translate(214.4, 104.5); g.rotate(0.3); K.poly(g, [[-9, -5], [-8, -21], [1, -8]], '#3a3636'); K.poly(g, [[-3, -6], [0, -23], [8, -7]], '#6a6462'); K.poly(g, [[-0.5, -8], [0.8, -18], [5, -8]], '#2a2224'); g.restore();   // pricked ears                                   // the wolf, stalking, head low
    K.grass(g, r, 150, H, 170, '#8a9a40');
  },
  'Productive Outpost': (g, r) => {
    K.backdrop(g, r, 'venus', { hy: 0.6 }); K.planet(g, r, 78, 48, 44, 'saturn', { light: [1, -0.4] }); K.haze(g, 0, 112, '#f6c870', 0.55);   // Titan: Saturn dim through the smog
    const hy = K.ground(g, r, 0.62, '#6a4a1c', { air: '#e0b050', lit: '#fff0b0' }); K.water(g, r, 162, H, '#3a2c14', { sky: '#e0b050', lx: 176, glint: '255,230,150', n: 40 });
    K.dome(g, 176, hy + 16, 46, { h: 0.78, tint: '#fff0c0', lit: 'rgba(255,230,150,A)', inner: (gg) => { for (let i = 0; i < 8; i++) K.tower(gg, r, 144 + i * 8.5, hy + 16, 7, 10 + r() * 24 * (1 - Math.abs(i - 3.5) / 6), { dens: 0.6 }); } });
    K.hab(g, 62, hy + 18, 70, 18, '#e8e0d0', { stripe: '#e07030' }); K.tank(g, 230, hy + 18, 20, 46, '#c8c0a8', { mark: 'rgba(230,110,40,0.8)' }); K.tank(g, 252, hy + 18, 20, 36, '#c8c0a8', { mark: 'rgba(60,150,230,0.8)' });
    K.crane(g, 306, hy + 18, 66, -36, '#d8b040'); K.lights(g, r, 60, 300, hy + 18, 30, '255,240,190', 3);
    for (let i = 0; i < 6; i++) K.billow(g, r, 268 - i * 3, hy - 6 - i * 9, 14 - i, 10, '#fff4d0', 0.4 - i * 0.05, 5); K.shuttle(g, 262, 46, 50, -1.1, '#f0ece0', { flame: 18 });   // another full load leaves
    for (const [x, y, c] of [[222, 156, '#e07030'], [246, 158, '#3a90d0'], [232, 143, '#d8c040'], [272, 156, '#50b060'], [98, 158, '#b060c0']]) crate(g, x, y, 20, 13, c);   // crates of every colony's goods
    K.figure(g, 196, 164, 28, '#f0e8d8', { arm: true }); K.rocks(g, r, 6, 150, 162, '#3a2a10', '#fff0b0');
  },
  'Protected Habitats': (g, r) => {
    K.backdrop(g, r, 'storm'); const hy = K.ground(g, r, 0.76, '#6a3820', { air: '#9a6038' });
    K.dome(g, 180, hy + 6, 112, { h: 0.78, tint: '#a8e8ff', lit: 'rgba(170,255,200,A)', inner: (gg) => { gg.fillStyle = K.lin(gg, 0, 40, 0, hy + 6, [[0, '#6fb0e0'], [1, '#d8f0e0']]); gg.fillRect(60, 30, 240, 120); K.ridge(gg, r, 0.68, 6, '#3a7a3a', { lit: '#d8f080' }); K.forest(gg, r, 118, 22, 30, 'round', '#3a8a3c', 80, 280); K.water(gg, r, 132, 150, '#3a7ab0', { sky: '#bfe8ff', n: 16 }); K.beast(gg, r, 190, 140, 34, '#8a5a34', { neck: 1, antler: true, legs: 1.2, fat: 0.3 }); K.bird(gg, 150, 70, 22, '#f0f0f0', 0.4); K.bird(gg, 222, 86, 14, '#f0f0f0', -0.3); } });
    g.strokeStyle = 'rgba(150,240,255,0.35)'; g.lineWidth = 0.6; for (let i = 1; i < 7; i++) { g.beginPath(); g.ellipse(180, hy + 6, 112 * Math.cos(i * 0.22), 87, 0, PI, 0); g.stroke(); g.beginPath(); g.ellipse(180, hy + 6, 112, 87 * Math.sin(i * 0.22), 0, PI, 0); g.stroke(); }   // the shield lattice
    for (let i = 0; i < 4; i++) K.billow(g, r, 20 + r() * 60 + (i % 2) * 250, 60 + r() * 70, 80, 18, '#c08050', 0.4, 6); K.rain(g, r, 140, '230,170,110', 2.2, 5);   // the dust storm breaks on it
    K.blast(g, r, 82, 74, 5, '170,240,255'); K.blast(g, r, 268, 58, 4, '170,240,255');
  },
  'Protected Valley': (g, r) => {
    K.backdrop(g, r, 'day', { hy: 0.5 }); K.clouds(g, r, 28, 3, '#ffffff', 0.5); K.ridge(g, r, 0.5, 10, '#b89080', { lit: '#fff0e0', rough: 0.8 });
    g.fillStyle = K.lin(g, 0, 84, 0, H, [[0, '#a8d088'], [0.3, '#6aa850'], [1, '#2f6a2c']]); K.poly(g, [[150, 86], [214, 86], [330, H], [30, H]], g.fillStyle);                    // the sheltered floor
    const wl = [[0, 0], [0, H], [40, H], [66, 156], [92, 136], [120, 112], [150, 90], [143, 78], [133, 71], [128, 58], [113, 51], [96, 40], [89, 26], [73, 15], [66, 0]], wr = [[W, 0], [W, H], [320, H], [296, 158], [268, 134], [240, 112], [212, 90], [220, 76], [231, 68], [234, 55], [250, 47], [266, 38], [272, 22], [285, 10], [290, 0]];
    K.poly(g, wl, K.lin(g, 0, 0, 150, 0, [[0, '#4a2014'], [0.7, '#8a4a30'], [1, '#a8684e']])); K.poly(g, wr, K.lin(g, 212, 0, W, 0, [[0, '#f0b080'], [0.4, '#c88458'], [1, '#8a4a30']]));   // canyon walls, left in shade, right in sun
    for (const [w, k] of [[wl, -1], [wr, 1]]) { g.save(); g.beginPath(); w.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.clip();
      for (let i = 0; i < 9; i++) { const y0 = -150 + i * 62 + r() * 20, ex = 181 + k * 221; K.poly(g, [[181, 88], [ex, y0], [ex, y0 + 14 + r() * 12]], i % 2 ? 'rgba(50,18,10,0.16)' : 'rgba(255,225,190,0.12)'); }   // strata
      for (let i = 0; i < 7; i++) { const t = (i + 0.3 + r() * 0.5) / 7, x = 181 + k * (36 + t * 150), wd = 5 + t * 16, yb = 90 + (Math.abs(x - 181) - 31) * 0.82; K.poly(g, [[x, -4], [x + k * wd, -4], [x + k * wd * 0.35, yb + 6]], 'rgba(40,14,8,0.3)'); K.poly(g, [[x + k * wd, -4], [x + k * wd * 1.5, -4], [x + k * wd * 0.6, yb * 0.8]], k > 0 ? 'rgba(255,232,200,0.22)' : 'rgba(255,200,160,0.1)'); }   // gullies and buttresses
      for (let i = 0; i < 9; i++) { const t = i / 8, x = 181 + k * (34 + t * 150), yb = 90 + (Math.abs(x - 181) - 31) * 0.82; K.blob(g, r, x, yb + 3, 10 + t * 16, 5 + t * 9, k > 0 ? 'rgba(150,84,52,0.9)' : 'rgba(74,36,24,0.9)', 0.3, 7); }   // talus at the foot
      g.restore(); }
    K.line(g, wr.slice(6), 'rgba(255,236,200,0.8)', 1.2); K.glow(g, 182, 86, 60, 'rgba(235,245,255,A)', 0.55);
    K.line(g, [[182, 88], [176, 110], [196, 132], [170, 180]], '#7ac0e8', 7, true); K.line(g, [[182, 88], [176, 110], [196, 132], [170, 180]], 'rgba(255,255,255,0.5)', 1.5, true);
    for (let i = 0; i < 18; i++) { const t = r(), y = 96 + t * 70, x = 180 + (r() - 0.5) * (50 + t * 190); if (Math.abs(x - 185) > 14) { K.disc(g, x + 3 + t * 6, y, 5 + t * 9, 'rgba(10,40,20,0.3)', 1.5 + t * 2); K.tree(g, r, x, y, 10 + t * 24, r() < 0.5 ? 'round' : 'pine', '#2f7a34'); } }
    K.beast(g, r, 222, 148, 22, '#8a5a34', { neck: 1, antler: true, legs: 1.2, fat: 0.3, dir: -1 }); K.beast(g, r, 240, 154, 18, '#9a6a44', { graze: true, legs: 1.1, fat: 0.32, dir: -1 }); K.flock(g, r, 190, 50, 6, 4); K.grass(g, r, 140, H, 90);
  },
  'Psychrophiles': (g, r) => {
    K.backdrop(g, r, 'ice', { hy: 0.55 }); K.ridge(g, r, 0.5, 18, '#a8cce4', { lit: '#ffffff', rough: 1.6 }); K.ground(g, r, 0.62, '#d0e6f4', { lit: '#ffffff' }); K.snow(g, r, 60); g.fillStyle = 'rgba(8,22,48,0.4)'; g.fillRect(0, 0, W, H);   // the frozen ground they live in
    const X = 176, Y = 88, R = 76; K.line(g, [[X + R * 0.72, Y + R * 0.72], [336, 186]], '#141820', 11); K.line(g, [[X + R * 0.72 - 2, Y + R * 0.72 - 2], [334, 184]], 'rgba(160,180,200,0.4)', 2); K.disc(g, X + 3, Y + 4, R + 5, 'rgba(0,0,0,0.4)');
    g.save(); g.beginPath(); g.arc(X, Y, R, 0, 7); g.clip(); g.fillStyle = K.rad(g, X, Y, 0, X, Y, R, [[0, '#2a5a84'], [1, '#0c2c4c']]); g.fillRect(X - R, Y - R, R * 2, R * 2);   // under the lens
    for (let i = 0; i < 9; i++) { const x = X - 70 + r() * 140, y = Y - 64 + r() * 130, s = 14 + r() * 22, a = r() * 3; K.poly(g, [0, 1, 2, 3, 4, 5].map((k) => [x + Math.cos(a + k * 1.047) * s, y + Math.sin(a + k * 1.047) * s * (0.7 + (k % 2) * 0.3)]), 'rgba(200,240,255,0.16)', 'rgba(230,250,255,0.6)', 0.7); }   // ice crystal plates
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; K.line(g, [[X, Y], [X + Math.cos(a) * 70, Y + Math.sin(a) * 70]], 'rgba(235,250,255,0.5)', 1.2); for (const t of [0.4, 0.65]) for (const k of [-1, 1]) K.line(g, [[X + Math.cos(a) * 70 * t, Y + Math.sin(a) * 70 * t], [X + Math.cos(a) * 70 * t + Math.cos(a + k) * 14, Y + Math.sin(a) * 70 * t + Math.sin(a + k) * 14]], 'rgba(235,250,255,0.45)', 0.9); }
    K.cells(g, r, X, Y, 70, 22, '#60ffd0', 'rod', 7); K.cells(g, r, X, Y, 64, 8, '#a0b0ff', 'round', 7); K.glow(g, X - 20, Y - 14, 50, 'rgba(120,255,220,A)', 0.35); g.fillStyle = K.rad(g, X, Y, R * 0.6, X, Y, R, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.5)']]); g.fillRect(X - R, Y - R, R * 2, R * 2); g.restore();
    for (const [w, c, k] of [[6, '#1c2028', 0], [1.2, 'rgba(220,240,250,0.8)', -3.5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(X, Y, R + k, 0, 7); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2.5; g.beginPath(); g.arc(X, Y, R - 10, PI * 1.1, PI * 1.4); g.stroke();
  },
  'Quantum Communications': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 120 }); K.nebula(g, r, ['#3a2a8a', '#1a5a8a'], 5, 0.2);
    const N = [[70, 120, 30, 'earth'], [292, 56, 24, 'mars'], [286, 146, 15, 'europa'], [96, 40, 12, 'titan']];
    for (const [x, y, R, k] of N) { K.planet(g, r, x, y, R, k, { light: [0.4, -1] }); for (let i = 0; i < 9; i++) { const t = i / 8, wob = Math.sin(t * PI * 5) * 5 * Math.sin(t * PI); K.disc(g, x + (180 - x) * t - wob * (y - 92) / 90, y + (92 - y) * t + wob, 1 + Math.sin(t * PI) * 1.6, `rgba(200,150,255,${0.35 + 0.5 * Math.sin(t * PI)})`); } K.beam(g, x, y, 180, 92, '170,120,255', 0.8, 0.45); }   // entangled links: no delay between worlds
    for (let i = 3; i > 0; i--) { g.strokeStyle = `rgba(190,150,255,${0.25 + i * 0.12})`; g.lineWidth = 1; g.beginPath(); g.ellipse(180, 92, i * 12, i * 5, i * 1.1, 0, 7); g.stroke(); }
    K.poly(g, [[180, 68], [196, 92], [180, 116], [164, 92]], K.lin(g, 164, 0, 196, 0, [[0, '#f0e0ff'], [0.5, '#a070f0'], [1, '#3a2080']]), 'rgba(240,225,255,0.9)', 0.8); K.line(g, [[164, 92], [196, 92]], 'rgba(240,225,255,0.7)', 0.6); K.line(g, [[180, 68], [174, 92], [180, 116]], 'rgba(240,225,255,0.5)', 0.6);   // the crystal relay
    K.glow(g, 180, 92, 54, 'rgba(190,140,255,A)', 0.7); K.sparks(g, r, 180, 92, 44, 26, '225,200,255');
  },
  'Quantum Extractor': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 80 }); K.planet(g, r, 300, 250, 170, 'mars', { light: [-0.8, -1] });
    K.station(g, 168, 86, 66, { rot: 0.35, tilt: 0.5, col: '#aab4c8' }); K.glow(g, 168, 86, 80, 'rgba(110,240,255,A)', 0.45);
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + r() * 0.3, d = 90 + r() * 50, x = 168 + Math.cos(a) * d, y = 86 + Math.sin(a) * d * 0.7; g.strokeStyle = K.lin(g, x, y, 168, 86, [[0, 'rgba(120,240,255,0)'], [1, 'rgba(190,250,255,0.75)']]); g.lineWidth = 0.9; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(168 + Math.cos(a + 0.7) * d * 0.5, 86 + Math.sin(a + 0.7) * d * 0.35, 168, 86); g.stroke(); }   // energy spiralling in out of the vacuum
    K.disc(g, 168, 86, 9, '#ffffff'); K.glow(g, 168, 86, 30, 'rgba(220,255,255,A)', 1); K.sparks(g, r, 168, 86, 70, 40, '190,250,255');
    K.beam(g, 168, 86, 300, 150, '120,240,255', 1.6, 0.7); K.lights(g, r, 270, 330, 152, 16, '150,240,255', 8); K.ship(g, r, 72, 150, 46, { flameCol: '120,240,255' });
  },
  'Rad-Chem Factory': (g, r) => {
    K.backdrop(g, r, 'night', { stars: 40 }); for (let i = 0; i < 4; i++) K.billow(g, r, 120 + i * 50, 30 + r() * 20, 110, 20, '#9ad030', 0.22, 7); const hy = K.ground(g, r, 0.74, '#2a2a1c', { air: '#5a6a2a', lit: '#c8f060' });
    K.block(g, r, 96, hy + 8, 90, 40, '#3a3e34', { roof: 'slope', win: 0.35, winCol: '190,255,90', lit: '#c8f060' }); K.cooling(g, r, 226, hy + 8, 50, 62, '#7a8070', false);
    for (let i = 0; i < 4; i++) K.billow(g, r, 232 + i * 12, hy - 58 - i * 12, 20 + i * 12, 10 + i * 5, '#b8f040', 0.5 - i * 0.08, 6); K.glow(g, 226, hy - 54, 30, 'rgba(190,255,80,A)', 0.8);
    K.stack(g, r, 120, hy - 26, 8, 30, '#2c2e28', '#d0e870', -30, 0.4); K.stack(g, r, 150, hy - 30, 8, 24, '#2c2e28', '#d0e870', -26, 0.4);
    for (const x of [276, 294]) { K.tank(g, x, hy + 10, 14, 22, '#e0c020'); K.poly(g, [[x + 7, hy - 6], [x + 3, hy + 1], [x + 11, hy + 1]], '#1a1a10'); }   // drums with a warning mark
    K.pipe(g, 186, 276, hy + 10, 3, '#8a9070'); K.blob(g, r, 190, 166, 60, 7, 'rgba(170,255,60,0.6)', 0.3, 12); K.glow(g, 190, 166, 60, 'rgba(170,255,60,A)', 0.4); K.figure(g, 80, hy + 28, 24, '#e0d020', { visor: '#b0ff60' });
  },
  'Rad-Suits': (g, r) => {
    K.backdrop(g, r, 'mars', { hy: 0.66 }); K.sun(g, 268, 32, 9, '255,250,220'); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; K.line(g, [[268 + Math.cos(a) * 16, 32 + Math.sin(a) * 16], [268 + Math.cos(a) * (60 + (i % 2) * 40), 32 + Math.sin(a) * (60 + (i % 2) * 40)]], 'rgba(255,240,200,0.14)', 3); }   // a hard, unshielded sun
    const hy = K.ground(g, r, 0.66, '#8a4a30'); K.dome(g, 58, hy + 4, 40, { lit: 'rgba(255,220,160,A)' }); K.dome(g, 316, hy + 4, 32, { lit: 'rgba(255,220,160,A)' }); for (let i = 0; i < 4; i++) { K.tower(g, r, 38 + i * 11, hy + 4, 8, 12 + r() * 14); K.tower(g, r, 300 + i * 10, hy + 4, 7, 10 + r() * 12); }
    K.figure(g, 92, 158, 38, '#c8a020', { visor: '#30262a' }); K.figure(g, 282, 154, 32, '#c8a020', { dir: -1, visor: '#30262a', arm: true });
    K.figure(g, 176, 206, 178, '#d8b024', { visor: '#3a2a20', pose: 'stand' });   // the lead-lined suit, close
    g.fillStyle = '#3a342c'; g.beginPath(); g.roundRect(170, 86, 20, 11, 2.5); g.fill(); K.disc(g, 175.5, 91.5, 2.6, '#30ff70'); K.glow(g, 175.5, 91.5, 9, 'rgba(60,255,120,A)', 0.8); for (let i = 0; i < 2; i++) K.disc(g, 182 + i * 4, 91.5, 1.1, i ? '#f0c040' : '#ff6040');   // chest dosimeter
  },
  'Red Spot Observatory': (g, r) => {
    g.fillStyle = '#05060c'; g.fillRect(0, 0, W, H); K.stars(g, r, 40, 0.8, 0.2); K.planet(g, r, 180, 520, 500, 'jupiter', { light: [-0.2, -1] });
    g.save(); g.translate(196, 128); g.rotate(-0.06); for (let i = 6; i > 0; i--) { g.fillStyle = K.mix('#f0c8a0', '#b03a20', 1 - i / 7, 0.85); g.beginPath(); g.ellipse(0, 0, i * 15, i * 5.4, 0, 0, 7); g.fill(); } g.strokeStyle = 'rgba(255,230,200,0.5)'; g.lineWidth = 0.8; for (let i = 1; i < 5; i++) { g.beginPath(); g.ellipse(i * 2, 0, i * 20, i * 7, 0, 0.4 * i, 0.4 * i + 4); g.stroke(); } g.restore();   // the storm
    K.haze(g, 10, 60, '#f0c090', 0.25);
    K.blimp(g, 150, 62, 130, '#e8e0d0'); K.blimp(g, 150, 44, 60, '#c8c0b0', { fins: false }); truss(g, 150, 86, 150, 106, 6, '#c8ccd4');
    K.poly(g, [[136, 106], [164, 106], [176, 128], [124, 128]], K.lin(g, 124, 0, 176, 0, [[0, '#f0f0f4'], [1, '#5a5e6a']])); g.fillStyle = '#0c1020'; g.beginPath(); g.ellipse(150, 128, 26, 5, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(140,220,255,0.9)'; g.lineWidth = 1; g.stroke();   // the telescope hangs under the gasbag, looking down
    g.fillStyle = K.lin(g, 0, 128, 0, 180, [[0, 'rgba(140,220,255,0.3)'], [1, 'rgba(140,220,255,0)']]); K.poly(g, [[126, 130], [174, 130], [220, 180], [140, 180]], g.fillStyle);
    K.blimp(g, 286, 40, 36, '#d8d0c0'); K.shuttle(g, 250, 84, 22, 0.3, '#f0f0f0', { flame: 6 });
  },
  'Refugee Camps': (g, r) => {
    K.backdrop(g, r, 'dusk', { hy: 0.5, stars: 60 }); const hy = K.ground(g, r, 0.52, '#5a3830', { air: '#b07060' }); K.mesa(g, r, 300, hy, 80, 26, '#4a2a2a');
    K.disc(g, 78, hy + 9, 34, 'rgba(20,8,10,0.35)', 3); K.line(g, [[60, hy + 3], [57, hy + 9]], '#70747e', 1.5); K.line(g, [[94, hy + 3], [97, hy + 9]], '#70747e', 1.5); K.shuttle(g, 78, hy - 1, 60, -0.03, '#b8bcc8');
    for (let j = 0; j < 4; j++) { const t = (j + 1) / 4, w = 10 + t * 22, y = hy + 10 + t * 62; for (let x = -10 + (j % 2) * w * 1.3 + r() * 6; x < W; x += w * (2.4 + r() * 0.5)) if (j < 2 || x < 100 || x > 262) { K.disc(g, x + w * 0.7, y, w * 0.9, 'rgba(20,8,10,0.3)', w * 0.12); tent(g, x, y, w, w * 0.62, K.hexMix(['#a88c70', '#b47a5a', '#8c8a70', '#b89c80'][Math.floor(r() * 4)], '#3a2c30', (1 - t) * 0.4), r() < 0.7); } }   // rows of tents, lamps inside
    K.block(g, r, 226, 154, 30, 20, '#d8d0c0', { roof: 'arc' }); g.fillStyle = '#2f9a6a'; g.fillRect(237, 140, 8, 2.4); g.fillRect(239.8, 137, 2.4, 8); K.glow(g, 236, 148, 44, 'rgba(255,220,170,A)', 0.5);   // the aid post
    K.people(g, r, 176, 156, 9, 17, '#3c3040', 0.6);   // and the queue for it
    K.people(g, r, 112, 178, 2, 36, '#84584a', 0.5); K.sparks(g, r, 180, 120, 150, 14, '255,200,120');
  },
  'Regolith Eaters': (g, r) => {
    K.backdrop(g, r, 'mars', { hy: 0.2 }); K.ridge(g, r, 0.2, 5, '#8a4a30', { lit: '#ffc890', depth: H });                          // a cut through the soil
    g.fillStyle = K.lin(g, 0, 36, 0, H, [[0, '#7a3c26'], [1, '#2a1410']]); g.fillRect(0, 42, W, H);
    for (let i = 0; i < 26; i++) { const x = r() * W, y = 52 + r() * 130; K.blob(g, r, x, y, 10 + r() * 22, 8 + r() * 14, K.mix('#9a5434', '#4a2418', r()), 0.35, 8); K.blob(g, r, x - 3, y - 3, 5 + r() * 8, 3 + r() * 5, 'rgba(255,190,140,0.18)', 0.3); }   // regolith grains
    for (const [x, y, R] of [[120, 120, 34], [220, 100, 40], [180, 156, 26]]) { K.glow(g, x, y, R * 1.5, 'rgba(120,255,150,A)', 0.4); K.cells(g, r, x, y, R, 12, '#70ff90', 'rod', 7); K.cells(g, r, x, y, R, 5, '#d0ff70', 'round', 6); }
    for (let i = 0; i < 34; i++) { const x = 90 + r() * 180, y = 10 + r() * 130, s = 1 + r() * 3.4; g.strokeStyle = 'rgba(220,245,255,0.8)'; g.lineWidth = 0.6; g.beginPath(); g.arc(x, y, s, 0, 7); g.stroke(); K.disc(g, x - s * 0.3, y - s * 0.3, s * 0.3, 'rgba(255,255,255,0.7)'); }   // oxygen bubbling up and out
  },
  'Release of Inert Gases': (g, r) => {
    K.backdrop(g, r, 'dawn', { hy: 0.7 }); const hy = K.ground(g, r, 0.76, '#6a3a2c', { air: '#e0a898' });
    for (const [x, s] of [[70, 40], [250, 46], [300, 34]]) K.tank(g, x, hy + 8, s, s, '#c8d0d8', { ball: true }); K.pipe(g, 60, 320, hy + 12, 4, '#b0b4bc');
    for (const [x, h, k] of [[140, 150, 1], [196, 170, 1.25], [176, 110, 0.8]]) { for (const [w, a] of [[1, 0.22], [0.6, 0.35], [0.28, 0.6]]) { g.fillStyle = K.lin(g, 0, hy, 0, hy - h, [[0, `rgba(240,250,255,${a + 0.3})`], [0.5, `rgba(200,225,255,${a})`], [1, 'rgba(200,225,255,0)']]); K.poly(g, [[x - 4, hy], [x + 4, hy], [x + 40 * k * w, hy - h], [x - 40 * k * w, hy - h]], g.fillStyle); } for (let i = 0; i < 6; i++) K.billow(g, r, x + (r() - 0.5) * 20 * i * k, hy - 26 - i * 24 * k, 26 + i * 16, 12 + i * 6, '#eef4ff', 0.45 - i * 0.05, 6); }   // the valves blow: three great jets
    for (const x of [140, 176, 196]) { K.poly(g, [[x - 8, hy + 10], [x - 5, hy - 8], [x + 5, hy - 8], [x + 8, hy + 10]], K.lin(g, x - 8, 0, x + 8, 0, [[0, '#d8dce4'], [1, '#4a4e5a']])); g.fillStyle = '#e04030'; g.fillRect(x - 6, hy - 3, 12, 2); K.glow(g, x, hy - 10, 14, 'rgba(255,255,255,A)', 0.8); }
    K.figure(g, 100, hy + 26, 24, '#f0e8e0', { arm: true }); K.rover(g, 282, hy + 30, 26); K.rocks(g, r, 8, hy + 14, H);
  },
  'Research': (g, r) => {
    K.room(g, r, { wall: '#0e1c24', fy: 140, win: [220, 20, 100, 70], mullions: 2, glow: '#70e0d0' }, (gg) => { K.backdrop(gg, r, 'mars', { hy: 0.4 }); K.ground(gg, r, 0.4, '#8a4a30'); K.dome(gg, 270, 76, 22); });
    K.helix(g, 60, 190, 66, 22, '#60e0ff', '#ff80b0', 2.5); K.glow(g, 125, 66, 80, 'rgba(100,230,255,A)', 0.35); K.poly(g, [[70, 138], [180, 138], [150, 104], [100, 104]], 'rgba(100,230,255,0.08)');   // a holo of the genome over the bench
    K.poly(g, [[30, 180], [50, 138], [330, 138], [350, 180]], K.lin(g, 0, 138, 0, 180, [[0, '#3a4a54'], [1, '#141c22']]));
    for (const [x, c, h] of [[212, '90,255,160', 20], [226, '255,170,80', 26], [240, '120,180,255', 16]]) { g.fillStyle = 'rgba(220,240,255,0.25)'; g.beginPath(); g.roundRect(x, 150 - 26, 8, 30, [0, 0, 4, 4]); g.fill(); g.fillStyle = `rgba(${c},0.85)`; g.beginPath(); g.roundRect(x + 1, 153 - h, 6, h, [0, 0, 3, 3]); g.fill(); K.glow(g, x + 4, 146, 12, `rgba(${c},A)`, 0.5); }   // test tubes
    K.petri(g, 280, 160, 22, (gg) => K.cells(gg, r, 280, 160, 18, 10, '#40a060', 'round', 4)); K.screen(g, r, 256, 100, 44, 28, 'bars', '120,240,200');
    sci(g, 132, 176, 70, -1, { arm: true }); sci(g, 62, 170, 54, 1, { hair: '#8a4a20', skin: '#c89070' });
  },
  'Research Colony': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 110, starY: 0.55 }); K.planet(g, r, 104, 56, 46, 'saturn', { light: [1, -0.3] });
    K.ridge(g, r, 0.6, 14, '#7a98b4', { lit: '#ffffff', rough: 1.6 }); K.ridge(g, r, 0.74, 5, '#c8dcec', { lit: '#ffffff', rim: 'rgba(255,255,255,0.6)', depth: 60 });
    for (const x of [272, 300, 322]) for (let i = 0; i < 5; i++) K.billow(g, r, x + i * 2, 104 - i * 13, 5 + i * 5, 8, '#e8f4ff', 0.5 - i * 0.08, 4);   // ice geysers on the horizon
    K.dish(g, 200, 140, 64, -2.2, '#e8ecf4'); K.dome(g, 136, 142, 26, { tint: '#cfe8ff', lit: 'rgba(120,230,255,A)' }); K.hab(g, 228, 146, 50, 13, '#e0e6ee', { stripe: '#30a0e0', win: 'rgba(140,230,255,0.95)' }); K.hab(g, 80, 148, 40, 11, '#e0e6ee', { win: 'rgba(140,230,255,0.95)' });
    K.mast(g, 290, 144, 44, '#aab4c0', { beacon: '120,220,255' }); K.lights(g, r, 80, 280, 148, 26, '150,230,255', 3);
    K.figure(g, 170, 166, 22, '#f0f4f8', { visor: '#70d0ff' }); K.line(g, [[184, 166], [188, 150]], '#c8ccd4', 1); K.disc(g, 188, 149, 2.4, '#30323a'); K.figure(g, 198, 166, 20, '#f0f4f8', { dir: -1, visor: '#70d0ff' });   // a surveyor's instrument between them
  },
  'Research Coordination': (g, r) => {
    K.room(g, r, { wall: '#241c40', fy: 134, glow: '#ffb060' }); for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(150,140,220,0.07)'; g.fillRect(8 + i * 52, 10, 34, 112); }
    g.fillStyle = K.lin(g, 0, 132, 0, 160, [[0, '#5a5480'], [1, '#1a1830']]); g.beginPath(); g.ellipse(180, 146, 96, 18, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,200,120,0.8)'; g.lineWidth = 1; g.beginPath(); g.ellipse(180, 144, 70, 12, 0, 0, 7); g.stroke();   // the round holo table
    g.fillStyle = K.lin(g, 0, 40, 0, 144, [[0, 'rgba(255,200,120,0)'], [1, 'rgba(255,200,120,0.2)']]); K.poly(g, [[110, 144], [250, 144], [280, 30], [80, 30]], g.fillStyle);
    const C = ['120,230,255', '120,255,150', '255,120,170', '255,210,90', '190,140,255', '255,150,70'];              // one hub joining every discipline
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 - 0.5, x = 180 + Math.cos(a) * 84, y = 74 + Math.sin(a) * 40; K.line(g, [[180, 74], [x, y]], `rgba(${C[i]},0.8)`, 1.2); K.glow(g, x, y, 20, `rgba(${C[i]},A)`, 0.9); K.disc(g, x, y, 7, `rgba(${C[i]},0.95)`); K.disc(g, x - 2, y - 2, 2.6, 'rgba(255,255,255,0.8)'); }
    for (let i = 3; i > 0; i--) { g.strokeStyle = 'rgba(255,240,210,0.55)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(180, 74, 24, 24 * i / 3.2, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(180, 74, 24 * i / 3.2, 24, 0, 0, 7); g.stroke(); } K.glow(g, 180, 74, 50, 'rgba(255,230,180,A)', 0.8); K.disc(g, 180, 74, 6, '#ffffff');
    bust(g, 58, 164, 50, '#0e0a1c', 'rgba(120,230,255,0.6)'); bust(g, 92, 158, 44, '#120e24', 'rgba(120,255,150,0.5)'); bust(g, 302, 164, 50, '#0e0a1c', 'rgba(255,120,170,0.6)'); bust(g, 268, 158, 44, '#120e24', 'rgba(255,210,90,0.5)');
    for (const x of [130, 180, 230]) bust(g, x, 196, 48, '#06040c', 'rgba(255,220,160,0.5)');
  },
  'Research Network': (g, r) => {
    K.backdrop(g, r, 'night', { hy: 0.6, stars: 120 }); K.nebula(g, r, ['#2a3a8a', '#6a2a7a'], 4, 0.16); const hy = K.ground(g, r, 0.66, '#2c1c24', { air: '#4a3a6a', lit: '#a0b0ff' });
    const S = [[70, 150, 22], [180, 136, 30], [292, 152, 20], [128, 122, 11], [242, 120, 10]];                       // field stations, each beaming its findings to the others
    for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { const [x0, y0, s0] = S[i], [x1, y1, s1] = S[j]; g.strokeStyle = 'rgba(130,220,255,0.55)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x0, y0 - s0); g.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - 60 - Math.abs(x1 - x0) * 0.22, x1, y1 - s1); g.stroke(); }
    for (const [x, y, s] of S) { K.dome(g, x, y, s, { tint: '#bfe0ff', lit: 'rgba(130,220,255,A)' }); K.dish(g, x + s * 0.9, y, s * 0.7, -1.2); K.line(g, [[x, y - s * 0.8], [x, y - s * 1.4]], '#c8d0e0', 1); K.glow(g, x, y - s * 1.4, s * 0.7, 'rgba(150,230,255,A)', 0.9); K.disc(g, x, y - s * 1.4, 1.5, '#ffffff'); K.lights(g, r, x - s, x + s, y + 1, 8, '170,230,255', 2); }
    K.satellite(g, 180, 30, 9, -0.2); K.beam(g, 180, 36, 180, 94, '130,220,255', 0.8, 0.5); K.rover(g, 230, 170, 22, '#c8d0e0', { beam: true }); K.rocks(g, r, 8, 150, H, '#140c14', '#90a0e0');
  },
};
