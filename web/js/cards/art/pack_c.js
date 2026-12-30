// pack_c.js -- per-card pictures (see pack_a.js for the conventions and exemplars).
import * as K from './kit.js';
const { W, H } = K;

// a civilian (no suit) standing on base, height h: tapered trousers and shoes, a shaded top, bent arms with hands, a head
// with hair, a soft ground shadow. o.arm = [dx, dy] hand position (in h) of the near (right) arm, o.arm2 the same for
// the left arm (dx negative), o.hair colour, o.long = long hair, o.kid = a child's bigger head, o.legs = trouser colour
const folk = (g, x, base, h, col, skin = '#e8c0a0', o = {}) => {
  const dk = K.mix(col, '#000000', 0.42), lt = K.mix(col, '#fff4e0', 0.3), tr = o.legs || '#343a52', hk = o.kid ? 1.22 : 1, hy = base - h * (0.9 + (hk - 1) * 0.05);
  const P = (dx, dy) => [x + dx * h, base - dy * h];
  K.disc(g, x + h * 0.05, base, h * 0.24, 'rgba(0,0,0,0.2)', h * 0.035);
  for (const s of [-1, 1]) {                                                                                 // legs and shoes
    K.poly(g, [P(s * 0.01, 0.5), P(s * 0.125, 0.5), P(s * 0.1, 0.03), P(s * 0.03, 0.03)], s < 0 ? K.mix(tr, '#000000', 0.35) : tr);
    g.fillStyle = '#1c1a1e'; g.beginPath(); g.ellipse(x + s * h * 0.07 + h * 0.012, base - h * 0.018, h * 0.058, h * 0.026, 0, 0, 7); g.fill();
  }
  const arm = (s, to, c) => { const sh = P(s * 0.135, 0.775), hd = to ? P(to[0], to[1]) : P(s * 0.165, 0.45), el = to ? [(sh[0] + hd[0]) / 2 + s * h * 0.03, (sh[1] + hd[1]) / 2 + h * 0.05] : P(s * 0.175, 0.61);
    K.line(g, [sh, el, hd], c, h * 0.07); K.disc(g, hd[0], hd[1], h * 0.034, skin); };
  arm(-1, o.arm2, dk);
  g.fillStyle = K.lin(g, x - h * 0.16, 0, x + h * 0.16, 0, [[0, lt], [0.45, col], [1, dk]]);                  // the top
  g.beginPath(); g.moveTo(x - h * 0.04, base - h * 0.835); g.quadraticCurveTo(x - h * 0.17, base - h * 0.83, x - h * 0.165, base - h * 0.72); g.quadraticCurveTo(x - h * 0.12, base - h * 0.58, x - h * 0.13, base - h * 0.44);
  g.lineTo(x + h * 0.13, base - h * 0.44); g.quadraticCurveTo(x + h * 0.12, base - h * 0.58, x + h * 0.165, base - h * 0.72); g.quadraticCurveTo(x + h * 0.17, base - h * 0.83, x + h * 0.04, base - h * 0.835); g.closePath(); g.fill();
  arm(1, o.arm, K.mix(col, '#000000', 0.12));
  g.fillStyle = K.mix(skin, '#000000', 0.2); g.fillRect(x - h * 0.028, base - h * 0.86, h * 0.056, h * 0.05);   // neck, head, hair
  const hair = o.hair || '#3a2a20', rx = h * 0.07 * hk, ry = h * 0.082 * hk;
  if (o.long) { g.fillStyle = hair; g.beginPath(); g.ellipse(x, hy + ry * 0.35, rx * 1.18, ry * 1.25, 0, 0, 7); g.fill(); }
  g.fillStyle = K.lin(g, x - rx, 0, x + rx, 0, [[0, K.mix(skin, '#ffffff', 0.25)], [0.6, skin], [1, K.mix(skin, '#000000', 0.25)]]); g.beginPath(); g.ellipse(x, hy, rx, ry, 0, 0, 7); g.fill();
  g.fillStyle = hair; g.beginPath(); g.ellipse(x, hy - ry * 0.18, rx * 1.1, ry * 0.92, 0, Math.PI * 1.02, Math.PI * 1.98); g.quadraticCurveTo(x, hy - ry * 0.75, x - rx * 1.08, hy - ry * 0.2); g.fill();
};
// a person as a dark silhouette: head, shoulders, hanging arms, two legs; o.arm = [dx, dy] (in h) raises an arm to that point
const sil = (g, x, base, h, col, o = {}) => {
  g.fillStyle = col; g.beginPath(); g.ellipse(x, base - h * 0.915, h * 0.062, h * 0.078, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - h * 0.028, base - h * 0.85);
  for (const s of [-1, 1]) { if (s > 0) g.lineTo(x, base - h * 0.42); const P = [[0.1, 0.84, 0.15, 0.8], [0.175, 0.76, 0.165, 0.6]]; const L = [[0.15, 0.47], [0.115, 0.5], [0.1, 0], [0.02, 0]];
    if (s < 0) { for (const [cx, cy, px, py] of P) g.quadraticCurveTo(x - cx * h, base - cy * h, x - px * h, base - py * h); for (const [px, py] of L) g.lineTo(x - px * h, base - py * h); }
    else { for (const [px, py] of L.slice().reverse()) g.lineTo(x + px * h, base - py * h); g.quadraticCurveTo(x + 0.175 * h, base - 0.76 * h, x + 0.15 * h, base - 0.8 * h); g.quadraticCurveTo(x + 0.1 * h, base - 0.84 * h, x + 0.028 * h, base - 0.85 * h); } }
  g.closePath(); g.fill();
  if (o.arm) K.line(g, [[x + Math.sign(o.arm[0]) * h * 0.13, base - h * 0.78], [x + o.arm[0] * h, base - o.arm[1] * h]], col, h * 0.075);
};
// n silhouettes standing in a row centred on x
const people = K.people;
// a glowing arc from a to b bulging up by k of the distance
const arc = (g, a, b, col, k = 0.4, lw = 1) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - d * k; for (const [w, al] of [[lw * 4, 0.12], [lw, 0.85]]) { g.strokeStyle = `rgba(${col},${al})`; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(mx, my, b[0], b[1]); g.stroke(); } };

export default {
  'Business Network': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 90 }); K.planet(g, r, 180, 232, 160, 'earth', { light: [-1, -0.45], night: 0.93 });
    const N = [[92, 124], [128, 96], [178, 84], [230, 92], [270, 120], [150, 134], [214, 130], [250, 152]];
    for (const [x, y] of N) K.lights(g, r, x - 12, x + 12, y + 3, 14, '255,210,140', 9);
    for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 4], [1, 6], [2, 5], [3, 7], [6, 7], [0, 3]]) arc(g, N[i], N[j], '120,220,255', 0.35);   // trade links
    for (const [x, y] of N) { K.glow(g, x, y, 9, 'rgba(160,235,255,A)', 0.9); K.disc(g, x, y, 1.6, '#ffffff'); }
    K.satellite(g, 266, 40, 9, -0.4); arc(g, [266, 44], N[3], '255,220,150', 0.05, 0.6);
  },
  "CEO's Favorite Project": (g, r) => {
    K.room(g, r, { wall: '#241a14', fy: 138, win: [46, 12, 268, 98], glow: '#ffb060', mullions: 2 }, (gg) => { K.backdrop(gg, r, 'mars'); K.sun(gg, 96, 40, 6); K.ground(gg, r, 0.5, '#8a4a30'); K.mesa(gg, r, 250, 94, 70, 26); K.rover(gg, 120, 104, 16); });
    K.poly(g, [[40, 156], [320, 156], [350, 180], [10, 180]], K.lin(g, 0, 154, 0, 180, [[0, '#7a5230'], [1, '#2a1a10']]));   // the desk
    K.poly(g, [[188, 0], [212, 0], [262, 158], [138, 158]], K.lin(g, 0, 0, 0, 158, [[0, 'rgba(255,224,160,0.05)'], [1, 'rgba(255,224,160,0.3)']])); K.glow(g, 200, 126, 76, 'rgba(255,210,130,A)', 0.55);
    K.poly(g, [[146, 150], [254, 150], [262, 162], [138, 162]], K.lin(g, 138, 0, 262, 0, [[0, '#e8c070'], [0.5, '#a87830'], [1, '#4a3010']]));   // the pet project: a scale model city under glass
    K.dome(g, 200, 150, 48, { h: 0.82, tint: '#fff0d0', lit: 'rgba(255,224,150,A)', inner: (gg) => {
      for (let i = 0; i < 9; i++) { const d = Math.abs(i - 4); K.tower(gg, r, 162 + i * 8.4, 150, 7, 30 - d * 5 + r() * 5, { col: '#f4dca0', win: '255,255,236', dens: 0.5, lit: '#ffffff', round: i % 3 === 1 }); } K.line(gg, [[200, 120], [200, 110]], '#fff0c0', 1); } });
    K.sparks(g, r, 200, 110, 50, 22, '255,236,180'); K.disc(g, 200, 109, 1.6, '#ffffff');
    people(g, () => 0.5, 100, 182, 1, 100, '#0a0806'); people(g, () => 0.5, 288, 174, 1, 58, '#120e0c'); people(g, () => 0.32, 310, 176, 1, 62, '#120e0c');
    g.fillStyle = '#0a0806'; g.beginPath(); g.moveTo(108, 100); g.quadraticCurveTo(128, 104, 143, 119); g.lineTo(140, 124); g.quadraticCurveTo(124, 116, 106, 112); g.closePath(); g.fill(); g.beginPath(); g.ellipse(144, 122.5, 4.6, 3, 0.7, 0, 7); g.fill();   // he points at it
  },
  'Callisto Penal Mines': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 110 }); K.planet(g, r, 246, 44, 54, 'jupiter', { light: [-1, -0.3] });
    const hy = K.ground(g, r, 0.62, '#4c4842', { air: '#1c1c24', lit: '#e8e8f0' }); K.mesa(g, r, 92, hy + 10, 150, 50, '#44403c', '#e8e8f0');
    K.glow(g, 100, hy + 2, 40, 'rgba(255,150,70,A)', 0.7); g.fillStyle = K.lin(g, 0, hy - 22, 0, hy + 12, [[0, '#1a0c08'], [1, '#c05a20']]); g.beginPath(); g.moveTo(80, hy + 12); g.lineTo(80, hy - 8); g.quadraticCurveTo(100, hy - 30, 120, hy - 8); g.lineTo(120, hy + 12); g.fill();   // the adit
    K.line(g, [[78, hy + 12], [78, hy - 8], [100, hy - 24], [122, hy - 8], [122, hy + 12]], '#8a8478', 2.4); K.headframe(g, 150, hy + 4, 40, '#9a948a');
    for (const k of [-3, 3]) K.line(g, [[100 + k, hy + 12], [150 + k * 3, 180]], 'rgba(20,20,26,0.8)', 1);
    K.poly(g, [[300, hy - 40], [150, hy + 34], [250, hy + 62]], K.lin(g, 300, hy - 40, 200, hy + 50, [[0, 'rgba(255,244,210,0.5)'], [1, 'rgba(255,244,210,0.05)']]));   // searchlight from the guard tower
    K.mast(g, 300, hy + 20, 62, '#8a8f9a', { beacon: '255,60,40' }); g.fillStyle = '#2c2e36'; g.fillRect(290, hy - 46, 20, 12); K.disc(g, 292, hy - 40, 3, '#fff8e0', 6);
    for (let x = 150; x < 350; x += 18) K.line(g, [[x, hy + 22], [x, hy + 6]], 'rgba(20,20,26,0.9)', 1); for (const k of [9, 14, 19]) K.line(g, [[150, hy + k], [352, hy + k]], 'rgba(20,20,26,0.7)', 0.5);
    for (let i = 0; i < 5; i++) { const x = 150 + i * 24, y = 160 + (i % 2) * 3 - i * 2; K.figure(g, x, y, 30 - i, '#e07a28', { dir: -1, visor: '#40464e' }); if (i) K.line(g, [[x - 22, y - 1 + 2], [x - 12, y + 2], [x - 2, y - 1]], '#20222a', 0.8, true); }   // the chain gang
    K.rover(g, 118, 172, 24, '#8a8478', { dish: false }); for (let i = 0; i < 5; i++) K.blob(g, r, 108 + i * 5, 158 - (i % 2) * 2, 4, 3, '#b8b4ac', 0.3, 6);
  },
  'Carbonate Processing': (g, r) => {
    K.sky(g, [[0, '#3c3044'], [0.5, '#a86040'], [1, '#f6b878']], 0.7, '#ffc890'); K.sun(g, 60, 70, 6, '255,226,180', 0.7); const hy = K.ground(g, r, 0.7, '#864a2e', { lit: '#ffb878' });
    K.stack(g, r, 268, hy + 4, 15, 92, '#6a5a50', '#f0e8e0', 34, 0.6); K.stack(g, r, 296, hy + 4, 11, 66, '#6a5a50', '#f0e8e0', 28, 0.5);
    const ca = Math.cos(-0.12), sa = Math.sin(-0.12), kx = 150, ky = hy - 24;
    for (const lx of [-58, 0, 58]) { const x = kx + lx * ca, y = ky + lx * sa + 10; K.poly(g, [[x - 7, y], [x + 7, y], [x + 11, hy + 12], [x - 11, hy + 12]], K.lin(g, x - 11, 0, x + 11, 0, [[0, '#d8c4ac'], [0.35, '#9a8674'], [1, '#3c302a']])); }   // concrete piers
    g.save(); g.translate(kx, ky); g.rotate(-0.12);                                                          // the rotary kiln, white-hot at its low end
    g.fillStyle = K.lin(g, 0, -14, 0, 14, [[0, '#f0e0c8'], [0.3, '#b8a48e'], [0.7, '#6a5a4e'], [1, '#2c2420']]); g.fillRect(-96, -14, 200, 28);
    g.fillStyle = K.lin(g, -96, 0, 10, 0, [[0, 'rgba(255,180,70,0.85)'], [1, 'rgba(255,120,40,0)']]); g.fillRect(-96, -14, 106, 28);
    g.fillStyle = 'rgba(255,248,232,0.35)'; g.fillRect(-96, -10.5, 200, 2.6);
    for (const x of [-58, 0, 58]) { g.fillStyle = K.lin(g, 0, -17, 0, 17, [[0, '#c8bcae'], [0.35, '#7a6e64'], [1, '#1c1816']]); g.beginPath(); g.roundRect(x - 4.5, -17, 9, 34, 3.5); g.fill(); }   // riding rings
    for (let x = -84; x < 96; x += 13) K.line(g, [[x, -14], [x - 1.5, 14]], 'rgba(30,20,16,0.22)', 0.6);
    K.disc(g, -96, 0, 6, '#fff0c0', 14); K.disc(g, -96, 0, 3.6, '#ffffff', 9); K.glow(g, -98, 0, 30, 'rgba(255,200,110,A)', 0.9); g.restore();
    K.block(g, r, 222, hy + 8, 90, 44, '#5a5250', { roof: 'slope', lit: '#ffb878', win: 0.25, winCol: '255,170,90' });
    K.glow(g, 50, hy + 4, 60, 'rgba(255,170,70,A)', 0.7); K.fire(g, r, 34, hy + 8, 22, 16);                       // glowing clinker spills out
    for (let i = 0; i < 9; i++) K.blob(g, r, 28 + r() * 36, hy + 6 + r() * 8 - (i % 3) * 2, 7, 4, K.mix('#ff8a28', '#fff0a0', r()), 0.3, 6);
    for (let i = 0; i < 11; i++) { const x = 276 + r() * 62, y = hy + 26 + r() * 14 - i; K.blob(g, r, x, y, 12, 7, K.mix('#f4f0e8', '#b0a698', r() * 0.6), 0.3, 7); K.blob(g, r, x - 3, y - 2.5, 6, 2.5, 'rgba(255,255,255,0.5)', 0.3, 6); }   // pale carbonate rock
    K.digger(g, 236, hy + 42, 26, 274, hy + 24); K.rocks(g, r, 8, hy + 14, H);
  },
  'Caretaker Contract': (g, r) => {
    K.sky(g, [[0, '#4a7aa8'], [0.6, '#bcd8e0'], [1, '#f4f0d8']], 0.58, '#ffffff'); K.clouds(g, r, 34, 3, '#ffffff', 0.55); K.sun(g, 80, 44, 6, '255,250,225', 0.7);
    const hy = K.ground(g, r, 0.58, '#4f7a3c', { air: '#a8c8c8', lit: '#fff0c0' }); K.water(g, r, hy + 8, hy + 30, '#3a7aa0', { all: true, n: 40, sky: '#d0e8f0' });
    K.ridge(g, r, 0.76, 5, '#5a8a3a', { lit: '#fff0c0', depth: 50 }); K.tree(g, r, 64, 146, 58, 'round'); K.tree(g, r, 312, 142, 36, 'round'); K.turbine(g, 284, 140, 50, 0.3);
    g.fillStyle = K.lin(g, 0, 130, 0, 146, [[0, '#f0ece0'], [0.4, '#b0aca0'], [1, '#4a4840']]); g.fillRect(-4, 130, W + 8, 16); g.fillStyle = '#4a4840'; for (let x = 20; x < W; x += 62) g.fillRect(x, 127, 5, 22);   // the heat main
    g.fillStyle = K.lin(g, 184, 0, 250, 0, [[0, '#f4f0e4'], [0.35, '#c8c4b8'], [1, '#5a584e']]); g.beginPath(); g.roundRect(184, 92, 66, 68, 7); g.fill();   // the exchanger he keeps running
    K.glow(g, 217, 118, 50, 'rgba(255,130,60,A)', 0.55); for (let i = 0; i < 6; i++) { g.fillStyle = K.lin(g, 192, 0, 242, 0, [[0, '#ffd070'], [0.5, '#ff7a30'], [1, '#c03a18']]); g.fillRect(192, 101 + i * 7, 50, 3.4); }
    K.disc(g, 232, 148, 6, '#f4f4ec'); K.line(g, [[232, 148], [235, 144]], '#c03020', 1.2); g.fillStyle = '#8a887c'; g.fillRect(208, 80, 10, 12);
    for (let i = 0; i < 4; i++) K.billow(g, r, 214 + i * 7, 74 - i * 10, 14 + i * 9, 8 + i * 3, '#ffffff', 0.5 - i * 0.09, 6);
    K.line(g, [[168, 132], [168, 116]], '#6a685e', 4); g.strokeStyle = '#d83a28'; g.lineWidth = 3.4; g.beginPath(); g.arc(168, 114, 15, 0, 7); g.stroke();   // the valve wheel
    for (let i = 0; i < 3; i++) K.line(g, [[168 + Math.cos(i * 1.047 + 0.3) * 15, 114 + Math.sin(i * 1.047 + 0.3) * 15], [168 - Math.cos(i * 1.047 + 0.3) * 15, 114 - Math.sin(i * 1.047 + 0.3) * 15]], '#d83a28', 2); K.disc(g, 168, 114, 3.4, '#f0e8d8');
    K.grass(g, r, 150, H, 200);
    K.figure(g, 134, 170, 62, '#f08a30', { arm: true, visor: '#9fd8ff' }); g.fillStyle = '#c03a2a'; g.fillRect(160, 160, 20, 10); K.line(g, [[164, 160], [164, 156], [176, 156], [176, 160]], '#3a3a3a', 1.4);
  },
  'Cartel': (g, r) => {
    g.fillStyle = K.rad(g, 180, 60, 10, 180, 90, 230, [[0, '#80402a'], [1, '#160b0a']]); g.fillRect(0, 0, W, H);
    K.poly(g, [[164, 0], [196, 0], [310, 136], [50, 136]], K.lin(g, 0, 0, 0, 136, [[0, 'rgba(255,190,110,0.34)'], [1, 'rgba(255,190,110,0)']])); K.poly(g, [[168, 0], [192, 0], [206, 12], [154, 12]], '#140c0a'); K.disc(g, 180, 12, 14, '#ffe8b0', 3);   // one hanging lamp
    people(g, r, 180, 128, 5, 50, '#0c0808', 0.95); K.billow(g, r, 236, 56, 60, 30, '#c0a090', 0.12);
    K.disc(g, 180, 142, 126, K.lin(g, 0, 120, 0, 166, [[0, '#a06a3c'], [1, '#2a1610']]), 24);
    K.poly(g, [[166, 142], [194, 142], [220, 100], [140, 100]], 'rgba(120,210,255,0.16)'); K.glow(g, 180, 96, 64, 'rgba(120,210,255,A)', 0.55);
    K.planet(g, r, 180, 94, 33, 'earth', { light: [-0.4, -1], night: 0.5 }); K.orbit(g, 180, 94, 50, 11, -0.2, 'rgba(150,220,255,0.7)');   // the world they carve up
    K.coins(g, 112, 146, 5, 7); K.coins(g, 250, 148, 7, 7); K.coins(g, 232, 152, 3, 7);
    people(g, () => 0.5, 62, 200, 1, 104, '#050304'); people(g, () => 0.32, 300, 204, 1, 108, '#050304');
  },
  'Cheung Shing MARS': (g, r) => {
    K.backdrop(g, r, 'mars'); K.sun(g, 92, 52, 6, '255,236,200', 0.8); const hy = K.ground(g, r, 0.76, '#8a4a30');
    for (const [x, w, h] of [[82, 40, 66], [240, 46, 80]]) {                                                 // steel frames going up either side
      K.block(g, r, x, hy + 6, w, h * 0.45, '#4a4652', { win: 0.4 }); g.strokeStyle = 'rgba(50,34,32,0.85)'; g.lineWidth = 0.8;
      for (let yy = hy + 6 - h; yy < hy + 6 - h * 0.45; yy += 6) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); } for (let xx = x; xx <= x + w + 0.1; xx += w / 5) { g.beginPath(); g.moveTo(xx, hy + 6 - h); g.lineTo(xx, hy + 6 - h * 0.45); g.stroke(); }
      K.crane(g, x < 180 ? x - 6 : x + w + 6, hy + 6, h + 20, x < 180 ? 34 : -34);
    }
    for (let i = 0; i < 6; i++) {                                                                            // the company's tiered tower
      const w = 62 - i * 8, y = hy + 6 - i * 17; K.block(g, r, 180 - w / 2 + 4, y, w - 8, 13, '#d8c8a8', { win: 0.7, winCol: '255,200,120' });
      K.poly(g, [[180 - w / 2 - 9, y - 11], [180 - w / 2 + 3, y - 17], [180 + w / 2 - 3, y - 17], [180 + w / 2 + 9, y - 11], [180 + w / 2 + 2, y - 12.5], [180 - w / 2 - 2, y - 12.5]], K.lin(g, 150, 0, 210, 0, [[0, '#d84a30'], [1, '#7a2014']]));
    }
    K.line(g, [[180, hy - 96], [180, hy - 116]], '#f0c850', 1.6); K.glow(g, 180, hy - 116, 10, 'rgba(255,220,120,A)', 0.9);
    people(g, r, 196, hy + 30, 6, 17, '#1a1418', 0.8); K.digger(g, 116, hy + 28, 24, 146, hy + 14); K.rocks(g, r, 8, hy + 16, H);
  },
  'Cloud Seeding': (g, r) => {
    K.backdrop(g, r, 'day'); K.sun(g, 306, 28, 6, '255,250,230', 0.7); K.ridge(g, r, 0.74, 10, '#4a7a3a', { lit: '#fff0c0', depth: 30 }); K.water(g, r, 146, H, '#2a6a9a', { all: true, sky: '#c0e0f0', n: 60 });
    for (let i = 0; i < 9; i++) K.billow(g, r, 66 + i * 29, 116, 54, 70, '#3c4e70', 0.3, 5);   // the rain curtain under the deck
    g.save(); g.beginPath(); g.rect(44, 90, 272, 90); g.clip(); K.rain(g, r, 320, '225,240,255', 0.3, 14); g.restore();
    const P = []; for (let i = 0; i < 26; i++) P.push([48 + i * 10.6 + r() * 8, 76 + (r() - 0.5) * 10, 13 + r() * 14 * Math.sin(Math.PI * (i + 0.5) / 26)]);
    for (let i = 0; i < 6; i++) K.billow(g, r, 66 + i * 46, 92, 76, 16, '#46526c', 0.5, 6);                 // the dark, raining base
    const hull = () => { g.beginPath(); for (const [x, y, R] of P) { g.moveTo(x + R, y - R * 0.25); g.ellipse(x, y - R * 0.25, R, R * 0.92, 0, 0, 7); } g.rect(56, 72, 250, 16); };
    g.save(); hull(); g.fillStyle = K.lin(g, 0, 44, 0, 96, [[0, '#ffffff'], [0.5, '#eef2f8'], [0.8, '#aab6cc'], [1, '#66738e']]); g.fill(); g.clip();   // one cumulus body: bright crown, grey belly
    for (const [x, y, R] of P) if (R > 15) { g.fillStyle = K.rad(g, x - R * 0.3, y - R * 0.75, 1, x - R * 0.1, y - R * 0.4, R * 1.05, [[0, 'rgba(255,255,255,0.95)'], [0.6, 'rgba(255,255,255,0.3)'], [1, 'rgba(120,136,168,0.22)']]); g.beginPath(); g.ellipse(x, y - R * 0.25, R, R * 0.92, 0, 0, 7); g.fill(); }
    g.fillStyle = K.lin(g, 0, 78, 0, 100, [[0, 'rgba(70,84,112,0)'], [1, 'rgba(70,84,112,0.75)']]); g.fillRect(40, 78, 290, 24); g.restore();
    for (let i = 0; i < 6; i++) K.billow(g, r, 70 + i * 44, 95, 60, 8, '#55627c', 0.5, 6);
    for (let i = 0; i < 7; i++) K.sparks(g, r, 160 - i * 18, 42 + i * 4, 5 + i * 3, 12, '255,255,255');       // the seeding trail sinking into the cloud
    K.line(g, [[172, 40], [44, 56]], 'rgba(255,255,255,0.4)', 3); K.shuttle(g, 212, 36, 88, -0.06, '#e8eaee');
  },
  'Colonizer Training Camp': (g, r) => {
    K.backdrop(g, r, 'mars'); const hy = K.ground(g, r, 0.68, '#96522f'); K.mesa(g, r, 300, hy + 2, 80, 30);
    K.hab(g, 206, hy + 8, 72, 16); K.hab(g, 258, hy + 14, 62, 15, '#c8ccd4', { stripe: '#e04030' });
    const cy = hy - 40, tl = 0.06;                                                                         // the g-force centrifuge
    K.disc(g, 122, hy + 13, 30, 'rgba(30,14,8,0.3)', 5); K.poly(g, [[100, hy + 12], [111, cy + 8], [133, cy + 8], [144, hy + 12]], K.lin(g, 100, 0, 144, 0, [[0, '#e4e6ec'], [0.3, '#b4b8c4'], [1, '#4c505c']]));
    for (const k of [0.3, 0.62]) K.line(g, [[103 + k * 8, hy + 12 - k * 48], [141 - k * 8, hy + 12 - k * 48]], 'rgba(40,44,56,0.45)', 0.8); g.fillStyle = 'rgba(255,214,150,0.9)'; g.fillRect(117, hy - 2, 10, 14);
    g.strokeStyle = 'rgba(255,255,255,0.13)'; g.lineWidth = 12; g.beginPath(); g.ellipse(122, cy, 74, 14, tl, 0, 7); g.stroke(); K.orbit(g, 122, cy, 74, 14, tl, 'rgba(255,255,255,0.4)');
    const ex = 74 * Math.cos(tl), ey = 74 * Math.sin(tl), A = [122 - ex, cy - ey], B = [122 + ex * 0.62, cy + ey * 0.62];
    for (const d of [-3, 3]) K.line(g, [[A[0], A[1] + d], [B[0], B[1] + d]], d < 0 ? '#eceef4' : '#7c8290', 1.3);                 // truss arm
    for (let i = 0; i < 12; i++) { const t0 = i / 12, t1 = (i + 1) / 12, s0 = i % 2 ? 3 : -3; K.line(g, [[A[0] + (B[0] - A[0]) * t0, A[1] + (B[1] - A[1]) * t0 + s0], [A[0] + (B[0] - A[0]) * t1, A[1] + (B[1] - A[1]) * t1 - s0]], 'rgba(200,204,214,0.85)', 0.7); }
    g.fillStyle = K.lin(g, 0, cy - 7, 0, cy + 8, [[0, '#d8dce4'], [1, '#585c68']]); g.fillRect(B[0] - 4, B[1] - 8, 16, 16); g.fillStyle = '#e0a030'; g.fillRect(B[0] - 4, B[1] - 2, 16, 3);   // counterweight
    g.fillStyle = K.lin(g, 0, cy - 9, 0, cy + 6, [[0, '#f0f2f6'], [1, '#6c7080']]); g.beginPath(); g.ellipse(122, cy, 13, 6, 0, 0, 7); g.fill(); g.fillRect(109, cy, 26, 8); g.beginPath(); g.ellipse(122, cy + 8, 13, 5, 0, 0, 3.15); g.fill(); K.disc(g, 122, cy - 1, 4, '#3c404c', 1.8);
    for (let i = 1; i < 6; i++) { g.strokeStyle = `rgba(255,255,255,${0.3 - i * 0.045})`; g.lineWidth = 16 - i * 2; g.lineCap = 'round'; g.beginPath(); g.ellipse(122, cy, 74, 14, tl, 3.14 + i * 0.09, 3.14 + i * 0.09 + 0.1); g.stroke(); }   // motion trail
    g.save(); g.translate(A[0], A[1] + 1); g.rotate(tl);                                                    // the rider's capsule
    g.fillStyle = K.lin(g, 0, -10, 0, 10, [[0, '#ffffff'], [0.45, '#d0d4dc'], [1, '#70768a']]); g.beginPath(); g.roundRect(-19, -10, 38, 20, 10); g.fill();
    g.fillStyle = '#e04030'; g.fillRect(-4, -10, 4, 20); g.fillStyle = K.lin(g, 0, -6, 0, 3, [[0, '#9ad4f4'], [1, '#2a5a8a']]); g.beginPath(); g.roundRect(3, -6, 12, 8, 4); g.fill(); K.disc(g, 8, -1.5, 2.4, '#f0a030', 2.6); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(5, -5, 5, 1.2);
    g.restore();
    for (let i = 0; i < 6; i++) K.figure(g, 160 + i * 23, 160 + (i % 2) * 3, 30, '#e8e4dc', { dir: -1 });       // recruits fall in before the instructor
    K.figure(g, 112, 166, 40, '#f0a030', { arm: true }); K.line(g, [[322, hy + 10], [322, hy - 30]], '#c8ccd4', 1); K.poly(g, [[322, hy - 30], [304, hy - 25], [322, hy - 20]], '#e04030');
    K.rocks(g, r, 10, hy + 14, H);
  },
  'Comet': (g, r) => {
    K.backdrop(g, r, 'night', { stars: 120 }); K.comet(g, r, 236, 84, 250, 0.42, '170,225,255', 14); K.glow(g, 236, 84, 40, 'rgba(230,246,255,A)', 0.7); K.blob(g, r, 236, 84, 12, 9, '#f2faff', 0.3, 8);
    K.sparks(g, r, 190, 62, 46, 26, '210,240,255');
    const hy = K.ground(g, r, 0.78, '#4a2a2c', { air: '#3a4a70', lit: '#bfe0ff' }); K.mesa(g, r, 96, hy + 2, 70, 38, '#3a2228', '#bfe0ff');
    K.glow(g, 250, hy + 6, 90, 'rgba(170,220,255,A)', 0.25); K.rover(g, 150, 170, 34, '#a8b0bc', { dish: false }); K.figure(g, 196, 174, 36, '#c8d0dc', { arm: true, visor: '#bfe8ff' }); K.figure(g, 224, 176, 32, '#b8c0cc', { visor: '#bfe8ff' });
  },
  'Commercial District': (g, r) => {
    K.sky(g, [[0, '#0a0818'], [0.5, '#2a1a4a'], [1, '#5a2a6a']]); K.stars(g, r, 30, 0.6, 0.3);
    const neon = ['255,70,150', '70,230,255', '255,200,70', '150,255,120', '190,110,255'], vy = 96;
    g.fillStyle = K.lin(g, 0, vy, 0, H, [[0, '#3a2a5a'], [1, '#0c0818']]); g.fillRect(0, vy, W, H - vy);
    for (const s of [-1, 1]) for (let i = 5; i >= 0; i--) {                                                  // shopfronts running to a vanishing point
      const d0 = 16 + i * 32, d1 = d0 + 31, hk = 0.5 + r() * 0.3, X = (d) => 180 + s * d, c = neon[(i + (s > 0 ? 2 : 0)) % 5];
      K.poly(g, [[X(d0), vy - d0 * hk], [X(d1), vy - d1 * hk], [X(d1), vy + d1 * 0.36], [X(d0), vy + d0 * 0.36]], K.lin(g, X(d0), 0, X(d1), 0, [[0, '#141026'], [1, '#2a2244']]));
      for (const t of [0.25, 0.55, 0.85]) if (r() < 0.8) { const cc = t > 0.8 ? c : neon[Math.floor(r() * 5)], y = (d) => vy - d * hk + (d * hk + d * 0.36) * t; K.poly(g, [[X(d0 + 3), y(d0 + 3)], [X(d1 - 3), y(d1 - 3)], [X(d1 - 3), y(d1 - 3) + d1 * 0.07], [X(d0 + 3), y(d0 + 3) + d0 * 0.07]], `rgba(${cc},0.9)`); K.glow(g, X(d0 + 16), y(d0 + 16), d1 * 0.3, `rgba(${cc},A)`, 0.3); }
    }
    K.glow(g, 180, vy - 4, 40, 'rgba(255,220,170,A)', 0.8); K.tower(g, r, 174, vy + 4, 12, 46, { spire: 8, dens: 0.7 });
    for (let i = 0; i < 40; i++) { const y = vy + 6 + r() * 78, x = 180 + (r() - 0.5) * (y - vy) * 3.2; g.fillStyle = `rgba(${neon[i % 5]},${0.12 + r() * 0.2})`; g.fillRect(x, y, 3 + r() * 14, 1); }   // wet-floor reflections
    for (let i = 0; i < 16; i++) { const d = 8 + r() * r() * 90, x = 180 + (r() - 0.5) * d * 2.2; people(g, r, x, vy + d * 0.8, 1, 5 + d * 0.36, '#07050e'); }
  },
  'Community Services': (g, r) => {
    K.sky(g, [[0, '#5a86b8'], [0.55, '#f0c890'], [1, '#ffe8b8']], 0.62, '#ffe0b0'); K.sun(g, 292, 66, 7); K.clouds(g, r, 36, 3, '#fff0e0', 0.4);
    const hy = K.ground(g, r, 0.62, '#5a8a40', { air: '#d0c0a0', lit: '#fff0c0' });
    K.block(g, r, 96, hy + 12, 150, 46, '#b89878', { roof: 'arc', lit: '#fff4d8' }); g.fillStyle = 'rgba(255,224,160,0.95)'; for (let i = 0; i < 7; i++) if (i !== 3) { g.beginPath(); g.roundRect(106 + i * 19.5, hy - 10, 12, 14, [6, 6, 0, 0]); g.fill(); }
    g.beginPath(); g.roundRect(162, hy - 14, 18, 26, [9, 9, 0, 0]); g.fill(); K.glow(g, 171, hy + 4, 30, 'rgba(255,220,150,A)', 0.5);
    K.tree(g, r, 274, hy + 20, 78, 'round'); K.tree(g, r, 70, hy + 14, 44, 'round'); K.disc(g, 180, 160, 170, K.lin(g, 0, 138, 0, 182, [[0, '#f4e8cc'], [1, '#c4ae88']]), 22); g.strokeStyle = 'rgba(255,250,235,0.5)'; g.lineWidth = 1; for (const k of [0.97, 0.62]) { g.beginPath(); g.ellipse(180, 160, 170 * k, 22 * k, 0, 0, 7); g.stroke(); }
    K.disc(g, 118, 156, 22, '#8a8f9a', 6); K.disc(g, 118, 154, 19, '#6ab8e0', 5); for (const k of [-1, 0, 1]) arc(g, [118, 152], [118 + k * 14, 154], '230,248,255', k ? 1.2 : 0, 1);   // fountain
    K.line(g, [[118, 154], [118, 132]], 'rgba(230,248,255,0.8)', 1.4);
    const cs = ['#d04848', '#3a78c8', '#e8b030', '#48a868', '#9a58c0', '#e07838'];
    const F = [[168, 166, 42, 0, { arm: [0.2, 0.5], hair: '#2a2018' }], [150, 170, 22, 4, { kid: true, arm2: [-0.3, 0.7], hair: '#6a4a20' }], [204, 168, 40, 1, { long: true, hair: '#7a4a24', arm2: [-0.2, 0.5] }], [186, 174, 24, 2, { kid: true, arm: [0.22, 0.7], bal: '#e04848' }],
      [236, 168, 38, 3, { hair: '#c8c0b0', legs: '#5a5048' }], [272, 170, 40, 4, { long: true, hair: '#201814', arm2: [-0.22, 0.5] }], [254, 175, 21, 5, { kid: true, arm: [0.24, 0.72], bal: '#3a98e0', hair: '#8a5a28' }]];
    for (const [x, base, h, i, o] of F) {                                                                    // families out on the square, children with balloons
      if (o.bal) { const hx = x + o.arm[0] * h, hy2 = base - o.arm[1] * h, bx = hx + 4, by = hy2 - h * 1.25; K.line(g, [[hx, hy2], [hx + 3, (hy2 + by) / 2], [bx, by + 7]], 'rgba(70,60,60,0.7)', 0.5, true);
        K.disc(g, bx, by, 6.5, K.rad(g, bx - 2, by - 3, 0.5, bx, by, 8, [[0, K.mix(o.bal, '#ffffff', 0.6)], [0.5, o.bal], [1, K.mix(o.bal, '#000000', 0.35)]]), 7.5); K.poly(g, [[bx - 1.2, by + 8.6], [bx + 1.2, by + 8.6], [bx, by + 7]], o.bal); }
      folk(g, x, base, h, cs[i], i % 2 ? '#c89878' : '#e8c0a0', o);
    }
  },
  'Conscription': (g, r) => {
    K.sky(g, [[0, '#2a3450'], [0.55, '#8a8a9c'], [1, '#f0c898']], 0.6, '#ffe8c0'); K.sun(g, 180, 104, 9, '255,220,170', 0.8);
    g.globalAlpha = 0.45; for (let i = 0; i < 14; i++) K.tower(g, r, 10 + i * 26 + r() * 8, 116, 10 + r() * 8, 24 + r() * 40, { col: '#5a6678', dens: 0.15 }); g.globalAlpha = 1;
    K.ground(g, r, 0.63, '#5a6068', { far: false, lit: '#fff0d8', amp2: 1 });
    for (const [x, dx] of [[66, 50], [306, -60]]) K.poly(g, [[x, 116], [x + dx - 8, 0], [x + dx + 12, 0]], K.lin(g, 0, 116, 0, 0, [[0, 'rgba(255,250,220,0.35)'], [1, 'rgba(255,250,220,0)']]));
    for (const x of [196, 262]) K.line(g, [[x, 108], [x - 4, 124]], '#30343c', 2.4);
    K.shuttle(g, 236, 94, 160, 0, '#b4bac2'); K.line(g, [[162, 99], [296, 99]], '#a83030', 1.8); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(40,50,70,0.8)'; g.fillRect(176 + i * 11, 88, 5, 3); } K.poly(g, [[158, 104], [176, 106], [150, 134], [116, 134]], K.lin(g, 0, 104, 0, 134, [[0, '#30343c'], [1, '#70747c']]));   // the troop lander and its ramp
    K.glow(g, 166, 104, 16, 'rgba(255,220,150,A)', 0.8);
    for (let row = 0; row < 5; row++) people(g, r, 150 - row * 6, 134 + row * 11, 8 + row, 13 + row * 4.5, K.mix('#3a4638', '#0c100c', row / 5), 0.62);   // ranks of conscripts
    for (const x of [40, 320]) { K.line(g, [[x, 132], [x, 70]], '#c8ccd4', 1.2); K.poly(g, [[x, 70], [x + 22, 74], [x + 20, 86], [x, 84]], '#b03030'); }
  },
  'Convoy From Europa': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 130 }); K.planet(g, r, 60, 46, 17, 'jupiter', { light: [1, 0.2] });
    K.sphere(g, 300, 168, 96, (gg) => {                                                                      // Europa: pale ice, fine rust-red lineae
      gg.fillStyle = K.lin(gg, 0, 72, 0, 264, [[0, '#e6e8e2'], [1, '#b8b4a8']]); gg.fillRect(204, 72, 192, 192); gg.lineCap = 'round';
      for (let i = 0; i < 14; i++) K.blob(gg, r, 300 + (r() - 0.5) * 180, 168 + (r() - 0.5) * 180, 14 + r() * 26, 8 + r() * 16, r() < 0.5 ? 'rgba(170,150,130,0.25)' : 'rgba(210,228,244,0.4)', 0.4, 8);
      for (let i = 0; i < 36; i++) { const x0 = 300 + (r() - 0.5) * 200, y0 = 168 + (r() - 0.5) * 200, a = r() * 3.14, L = 40 + r() * 90, b = (r() - 0.5) * 30; gg.strokeStyle = `rgba(150,84,56,${0.18 + r() * 0.3})`; gg.lineWidth = 0.5 + r() * 1.1; gg.beginPath(); gg.moveTo(x0, y0); gg.quadraticCurveTo(x0 + Math.cos(a) * L / 2 - Math.sin(a) * b, y0 + Math.sin(a) * L / 2 + Math.cos(a) * b, x0 + Math.cos(a) * L, y0 + Math.sin(a) * L); gg.stroke(); }
    }, { light: [-0.8, -0.6] });
    for (const [x, y, L] of [[232, 40, 40], [96, 116, 60], [164, 76, 104]]) {                                // each tug hauls a block of Europa's ice
      K.line(g, [[x - L * 0.2, y], [x, y + L * 0.26], [x + L * 0.2, y]], 'rgba(200,210,220,0.7)', 0.6); K.asteroid(g, r, x, y + L * 0.3, L * 0.2, { ice: true });
      K.glow(g, x, y + L * 0.3, L * 0.34, 'rgba(180,230,255,A)', 0.35); K.ship(g, r, x, y, L, { dir: -1, rad: L > 80 });
    }
  },
  'Corona Extractor': (g, r) => {
    g.fillStyle = '#060208'; g.fillRect(0, 0, W, H); K.stars(g, r, 40, 0.5, 1); const sx = 20, sy = 214;
    K.glow(g, sx, sy, 340, 'rgba(255,130,40,A)', 0.6); K.disc(g, sx, sy, 170, K.rad(g, sx, sy, 80, sx, sy, 170, [[0, '#fff6c8'], [0.75, '#ffb836'], [1, '#f05a10']]));
    for (let i = 0; i < 30; i++) { const a = -Math.PI / 2 + (r() - 0.3) * 1.3, d = 104 + r() * 62; K.blob(g, r, sx + Math.cos(a) * d, sy + Math.sin(a) * d, 8 + r() * 10, 4 + r() * 5, r() < 0.3 ? 'rgba(200,70,10,0.35)' : 'rgba(255,250,210,0.3)', 0.4, 7); }
    for (const [a, b, k] of [[[70, 52], [110, 66], 0.9], [[10, 44], [44, 46], 1.2], [[176, 142], [186, 168], -0.9]]) arc(g, a, b, '255,170,70', k, 2.5);   // prominences
    g.save(); g.translate(250, 66); g.rotate(2.57);                                                          // the extractor, mouth to the sun (+x)
    K.poly(g, [[112, -22], [38, -5], [38, 5], [112, 22]], K.lin(g, 112, 0, 38, 0, [[0, 'rgba(255,170,70,0.15)'], [1, 'rgba(255,236,180,0.85)']]));   // plasma drawn off the corona
    for (const ph of [0, 2.1, 4.2]) K.line(g, Array.from({ length: 20 }, (_, i) => { const x = 112 - i * 3.9; return [x, Math.sin(x * 0.22 + ph) * (4 + (x - 38) * 0.2)]; }), 'rgba(255,244,200,0.75)', 0.9);
    for (const [x, ry] of [[74, 34], [60, 29], [47, 25]]) { g.strokeStyle = 'rgba(130,210,255,0.85)'; g.lineWidth = 1.3; g.beginPath(); g.ellipse(x, 0, ry * 0.16, ry, 0, 0, 7); g.stroke(); }   // magnetic funnel
    for (const d of [-1, 1]) K.poly(g, [[-40, d * 7], [-32, d * 42], [-6, d * 42], [-12, d * 7]], K.lin(g, 0, d * 7, 0, d * 42, [[0, '#ff8a40'], [1, '#6a2018']]), 'rgba(255,200,130,0.6)', 0.6);   // radiators run red-hot
    g.fillStyle = K.lin(g, 0, -9, 0, 9, [[0, '#3a2c30'], [0.5, '#9a8478'], [1, '#e8c8a8']]); g.beginPath(); g.roundRect(-50, -9, 60, 18, 6); g.fill(); K.disc(g, -52, 0, 5, '#5a4a48', 12);
    K.poly(g, [[36, -23], [6, -8], [6, 8], [36, 23]], K.lin(g, 6, 0, 36, 0, [[0, '#4a3838'], [1, '#ffc880']])); K.disc(g, 36, 0, 4.5, '#fff4d0', 23);
    g.fillStyle = 'rgba(140,220,255,0.9)'; for (let i = 0; i < 5; i++) g.fillRect(-40 + i * 8, -2, 3, 2); g.restore();
    K.glow(g, 222, 84, 34, 'rgba(255,220,140,A)', 0.8); K.sparks(g, r, 196, 100, 30, 26, '255,230,160');
  },
  'Corporate Stronghold': (g, r) => {
    K.sky(g, [[0, '#1a1020'], [0.5, '#6a2a30'], [1, '#e08040']], 0.7, '#ff9050'); K.stars(g, r, 30, 0.6, 0.35);
    const hy = K.ground(g, r, 0.84, '#4a2420', { lit: '#ff9050' }), b = hy - 14, lit = '#ff9a60';
    K.mesa(g, r, 180, hy + 10, 290, 24, '#5a2c22', lit);
    const bat = (x, base, w, h, col) => K.poly(g, [[x - w / 2, base], [x - w / 2 + h * 0.2, base - h], [x + w / 2 - h * 0.2, base - h], [x + w / 2, base]], K.lin(g, x - w / 2, 0, x + w / 2, 0, [[0, K.mix(col, lit, 0.45)], [0.3, col], [1, K.mix(col, '#000000', 0.6)]]));
    for (const [x, y] of [[150, 30], [214, 24]]) K.poly(g, [[x, b - 76], [x - 40 + r() * 80, 0], [x - 20 + r() * 80, 0]], K.lin(g, 0, b - 76, 0, 0, [[0, 'rgba(255,230,190,0.3)'], [1, 'rgba(255,230,190,0)']]));
    bat(180, b - 28, 80, 50, '#443c4e'); bat(180, b - 78, 34, 14, '#50485c'); K.mast(g, 180, b - 92, 18, '#8a8f9a');   // the keep
    bat(180, b, 176, 34, '#524a5a'); bat(102, b, 40, 54, '#4a4254'); bat(258, b, 40, 54, '#4a4254');             // curtain wall and corner bastions
    g.fillStyle = 'rgba(255,110,60,0.95)'; for (let i = 0; i < 9; i++) g.fillRect(124 + i * 14, b - 22, 1.6, 7); for (const x of [102, 258]) for (let i = 0; i < 3; i++) g.fillRect(x - 6 + i * 6, b - 44, 1.4, 6);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6 - j; i++) if (r() < 0.7) g.fillRect(160 + j * 2 + i * 7, b - 40 - j * 10, 3, 1.6);
    g.fillStyle = '#ffd890'; g.beginPath(); g.roundRect(172, b - 16, 16, 16, [8, 8, 0, 0]); g.fill(); K.glow(g, 180, b - 6, 22, 'rgba(255,200,120,A)', 0.8);   // the gate
    K.poly(g, [[174, b], [186, b], [214, H], [150, H]], 'rgba(30,16,16,0.55)'); K.rover(g, 198, 174, 24, '#8a8f9a', { beam: true }); K.rocks(g, r, 8, hy + 12, H, '#3a1c18', lit);
  },
  'CrediCor': (g, r) => {
    g.fillStyle = K.lin(g, 0, 0, 0, H, [[0, '#23262e'], [0.8, '#12141a'], [1, '#08080c']]); g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1; for (let x = 20; x < W; x += 46) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 152); g.stroke(); }
    K.glow(g, 164, 92, 130, 'rgba(255,205,110,A)', 0.5); K.disc(g, 164, 90, 72, K.lin(g, 92, 0, 236, 0, [[0, '#9aa0aa'], [1, '#30343c']]));
    K.disc(g, 164, 90, 62, K.rad(g, 164, 100, 4, 164, 90, 62, [[0, '#fff2b8'], [0.55, '#d8982c'], [1, '#4a2e0c']]));
    g.save(); g.beginPath(); g.arc(164, 90, 62, 0, 7); g.clip();                                             // the vault: stacked gold
    for (let j = 0; j < 3; j++) for (let i = 0; i < 9 - j * 2; i++) K.coins(g, 112 + j * 12 + i * 13 + r() * 3, 132 + j * 8, 5 + Math.floor(r() * 9) - j, 6 + j, K.mix('#f0c040', '#fff0a0', r() * 0.4));
    g.restore();
    K.poly(g, [[110, 152], [218, 152], [270, H], [60, H]], K.lin(g, 0, 152, 0, H, [[0, 'rgba(255,205,110,0.4)'], [1, 'rgba(255,205,110,0)']]));
    g.fillStyle = '#40444e'; g.fillRect(232, 60, 26, 8); g.fillRect(232, 112, 26, 8);                       // hinges, then the door swung open
    K.disc(g, 276, 90, 30, K.lin(g, 246, 0, 306, 0, [[0, '#d8dce4'], [0.4, '#8a909c'], [1, '#2a2e36']]), 72); K.disc(g, 274, 90, 23, K.lin(g, 250, 0, 300, 0, [[0, '#a8aeb8'], [1, '#3a3e48']]), 58);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; K.disc(g, 276 + Math.cos(a) * 26.5, 90 + Math.sin(a) * 65, 1.6, '#e8ecf0', 2.4); }
    g.strokeStyle = '#d8b050'; g.lineWidth = 2; g.beginPath(); g.ellipse(272, 90, 9, 22, 0, 0, 7); g.stroke(); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; K.line(g, [[272, 90], [272 + Math.cos(a) * 9, 90 + Math.sin(a) * 22]], '#d8b050', 1.3); } K.disc(g, 272, 90, 2.6, '#f0d080', 6);
    people(g, r, 76, 172, 1, 70, '#07080c'); people(g, r, 104, 168, 1, 58, '#0c0e14');
  },
  'Cryo-Sleep': (g, r) => {
    g.fillStyle = K.lin(g, 0, 0, 0, H, [[0, '#050a16'], [0.7, '#10263c'], [1, '#060c16']]); g.fillRect(0, 0, W, H);
    for (const y of [14, 22]) K.line(g, [[0, y], [W, y]], 'rgba(90,120,150,0.5)', 3);
    const pod = (x, base, w, h) => {
      g.fillStyle = K.lin(g, x - w / 2, 0, x + w / 2, 0, [[0, '#8a96a8'], [0.5, '#4a5466'], [1, '#1a202c']]); g.beginPath(); g.roundRect(x - w / 2, base - h, w, h, w * 0.45); g.fill();
      g.save(); g.beginPath(); g.roundRect(x - w * 0.36, base - h * 0.93, w * 0.72, h * 0.78, w * 0.34); g.clip();
      g.fillStyle = K.lin(g, 0, base - h, 0, base, [[0, '#d0f2ff'], [0.5, '#4aa0d0'], [1, '#12405e']]); g.fillRect(x - w, base - h, w * 2, h);
      people(g, () => 0.5, x, base - h * 0.1, 1, h * 0.72, 'rgba(10,36,60,0.72)');   // the sleeper
      for (let i = 0; i < 26; i++) K.disc(g, x + (r() - 0.5) * w * 0.8, base - h * (0.2 + r() * 0.75), 0.3 + r() * 1.1, 'rgba(240,252,255,0.7)');
      K.poly(g, [[x - w * 0.3, base - h * 0.85], [x - w * 0.16, base - h * 0.9], [x - w * 0.24, base - h * 0.3], [x - w * 0.32, base - h * 0.3]], 'rgba(255,255,255,0.3)'); g.restore();
      K.glow(g, x, base - h * 0.5, w * 1.1, 'rgba(120,210,255,A)', 0.35); g.fillStyle = 'rgba(110,255,170,0.95)'; g.fillRect(x - w * 0.2, base - h * 0.09, w * 0.12, 2); g.fillStyle = 'rgba(120,220,255,0.9)'; g.fillRect(x, base - h * 0.09, w * 0.22, 2);
    };
    pod(48, 146, 30, 84); pod(312, 146, 30, 84); pod(104, 154, 40, 108); pod(256, 154, 40, 108); pod(180, 164, 58, 138);
    K.billow(g, r, 180, 168, 340, 18, '#bfe8ff', 0.22, 12); people(g, r, 226, 172, 1, 40, '#04080e'); K.screen(g, r, 208, 142, 10, 7, 'blank', '120,230,255');
  },
  'Cupola City': (g, r) => {
    K.backdrop(g, r, 'night', { stars: 110 }); K.disc(g, 70, 40, 4, '#c8c0b8'); K.disc(g, 300, 28, 2, '#b0a8a0');
    const hy = K.ground(g, r, 0.78, '#3a2026', { air: '#2a2a4a', lit: '#ffb880' }), b = hy + 6;
    K.glow(g, 180, b - 20, 150, 'rgba(255,180,100,A)', 0.4);
    for (let i = 0; i < 17; i++) { const x = 104 + i * 9, k = Math.sqrt(1 - ((x + 4 - 180) / 88) ** 2), h = k * 74 * (0.45 + r() * 0.5); K.tower(g, r, x, b, 7 + r() * 3, h, { round: i % 3 === 0, dens: 0.6, col: '#2a2638' }); }
    K.tower(g, r, 173, b, 14, 70, { spire: 10, dens: 0.7, col: '#34304a' });
    K.dome(g, 180, b, 96, { h: 0.9, tint: '#ffd8a0', lit: 'rgba(255,190,110,A)' });
    K.disc(g, 180, b - 87, 6, '#d8dce4', 3); K.glow(g, 180, b - 90, 12, 'rgba(255,240,200,A)', 0.9);         // the lantern on the crown
    g.fillStyle = K.lin(g, 0, b - 5, 0, b + 2, [[0, '#8a8f9a'], [1, '#2a2c34']]); g.fillRect(80, b - 5, 200, 7); K.hab(g, 276, b + 6, 44, 10, '#9aa0aa'); K.lights(g, r, 84, 276, b - 1, 40);
    K.rover(g, 110, 170, 24, '#9aa0aa', { beam: true });
  },
  'Decomposers': (g, r) => {
    g.fillStyle = K.rad(g, 220, 30, 10, 180, 90, 250, [[0, '#8aa84a'], [0.45, '#2e5028'], [1, '#0a160c']]); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 16; i++) K.disc(g, r() * W, r() * 90, 5 + r() * 12, `rgba(${r() < 0.5 ? '230,255,170' : '150,220,120'},${0.05 + r() * 0.1})`);
    K.ridge(g, r, 0.84, 4, '#2a1c12', { lit: '#9a7a40', depth: 30 });
    g.save(); g.translate(176, 132); g.rotate(-0.05);                                                        // the rotting log
    g.fillStyle = K.lin(g, 0, -24, 0, 24, [[0, '#8a6a44'], [0.4, '#5a3c24'], [1, '#1c120a']]); g.beginPath(); g.roundRect(-150, -24, 280, 48, 10); g.fill();
    for (let i = 0; i < 26; i++) { const x = -146 + r() * 260, y = -20 + r() * 40; K.line(g, [[x, y], [x + 10 + r() * 20, y + (r() - 0.5) * 3]], 'rgba(20,12,6,0.5)', 0.8); }
    K.disc(g, 130, 0, 10, '#c8a070', 24); for (const k of [0.75, 0.5, 0.25]) { g.strokeStyle = 'rgba(90,60,30,0.7)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(130, 0, 10 * k, 24 * k, 0, 0, 7); g.stroke(); }
    for (let i = 0; i < 9; i++) K.blob(g, r, -140 + r() * 250, -22 + r() * 5, 10 + r() * 14, 4, K.mix('#4a8a2a', '#a0d050', r() * 0.6), 0.4, 7); g.restore();
    const mush = (x, base, h, w, col) => { K.line(g, [[x + w * 0.1, base], [x - w * 0.05, base - h * 0.5], [x, base - h]], '#e8dcc0', w * 0.22, true); g.fillStyle = K.lin(g, x - w, 0, x + w, 0, [[0, K.mix(col, '#fff0c0', 0.5)], [0.4, col], [1, K.mix(col, '#000000', 0.5)]]); g.beginPath(); g.ellipse(x, base - h, w, w * 0.62, 0, Math.PI, 0); g.fill(); K.disc(g, x, base - h, w, 'rgba(60,30,20,0.55)', w * 0.1); for (let i = 0; i < 5; i++) K.disc(g, x + (r() - 0.5) * w * 1.3, base - h - w * (0.15 + r() * 0.3), w * 0.07, 'rgba(255,245,220,0.8)'); };
    mush(118, 112, 26, 15, '#c85028'); mush(206, 110, 22, 12, '#d8a040'); mush(160, 112, 50, 28, '#d05a28'); mush(232, 112, 12, 8, '#d8a040'); mush(92, 114, 13, 9, '#c85028');
    for (const [x, y, s] of [[60, 138, 13], [74, 148, 10], [270, 142, 12]]) { g.fillStyle = K.lin(g, 0, y - s * 0.5, 0, y, [[0, '#f0e0b0'], [1, '#a87840']]); g.beginPath(); g.ellipse(x, y, s, s * 0.5, 0, Math.PI, 0); g.fill(); }   // bracket fungi
    K.sparks(g, r, 170, 62, 90, 40, '235,255,190'); K.bug(g, 252, 106, 13, 'beetle', '#3a2a58', 0.1);
  },
  'Deep Well Heating': (g, r) => {
    K.backdrop(g, r, 'mars'); const sy = 74;
    for (let i = 0; i < 6; i++) K.ridge(g, r, (sy + i * 17) / H, i ? 4 : 2, K.hexMix('#b4623a', '#4a1c14', i / 5), { rough: 0.6, depth: 22, lit: '#ffc890', rim: i ? 'rgba(0,0,0,0.25)' : 'rgba(255,210,160,0.6)' });   // the ground in section
    K.ridge(g, r, 0.93, 6, '#ff8a28', { lit: '#fff0a0', dark: '#c02a08', depth: 16, rough: 1.4 }); K.glow(g, 180, 172, 150, 'rgba(255,130,40,A)', 0.6);
    g.fillStyle = '#140a08'; g.fillRect(173, sy, 14, 96); g.fillStyle = K.lin(g, 0, sy, 0, sy + 96, [[0, '#ffe8a8'], [1, '#ff5018']]); g.fillRect(177, sy - 2, 6, 98);   // the well, hot all the way up
    for (let i = 0; i < 6; i++) K.glow(g, 180, sy + 10 + i * 16, 10 + i * 3, 'rgba(255,140,60,A)', 0.35);
    K.mast(g, 180, sy + 1, 54, '#d8dce4', { beacon: '255,200,90' }); K.block(g, r, 196, sy + 2, 56, 24, '#4a4e5c', { win: 0.5, roof: 'slope' }); K.tank(g, 256, sy + 2, 15, 28, '#b0b4bc');
    for (let i = 0; i < 4; i++) K.billow(g, r, 150 - i * 8, sy - 10 - i * 9, 14 + i * 9, 8 + i * 3, '#ffffff', 0.5 - i * 0.09, 6);
    K.pipe(g, 60, 176, sy, 3, '#c8a890'); K.block(g, r, 138, sy + 1, 22, 10, '#5a4a40'); K.rover(g, 96, sy + 1, 16);
  },
  'Deimos Down': (g, r) => {
    K.sky(g, [[0, '#1a0808'], [0.4, '#6a1c10'], [0.72, '#e06020'], [1, '#ffd080']], 0.7, '#ffb050'); K.stars(g, r, 30, 0.5, 0.3);
    const hy = 128; K.glow(g, 180, hy, 210, 'rgba(255,150,60,A)', 0.8);
    for (let i = 0; i < 7; i++) K.billow(g, r, 180 + (r() - 0.5) * 10 * i, hy - 20 - i * 13, 44 + i * 16, 18, K.mix('#ffd070', '#a03a18', i / 7), 0.55, 7);   // the column of fire and dust
    K.disc(g, 180, hy, 84, K.rad(g, 180, hy, 6, 180, hy, 84, [[0, '#ffffff'], [0.45, 'rgba(255,236,150,0.95)'], [1, 'rgba(255,120,30,0)']]), 60);
    K.blast(g, r, 180, hy - 6, 50); g.strokeStyle = 'rgba(255,240,210,0.6)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(180, hy, 150, 30, 0, Math.PI, 0); g.stroke();   // the shock front
    for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.12 + 0.76 * (i + r() * 0.6) / 9), d = 70 + r() * 70, x = 180 + Math.cos(a) * d * 1.2, y = hy + Math.sin(a) * d; K.comet(g, r, x, y, d * 0.5, a, '255,170,80', 1.4 + r() * 2); K.blob(g, r, x, y, 2.5 + r() * 3, 2 + r() * 2, '#2a120c', 0.3, 6); }   // ejecta
    K.ridge(g, r, hy / H, 3, '#3a1810', { lit: '#ffb060', rim: 'rgba(255,220,150,0.8)', rough: 0.5, depth: 50 });
    for (let i = 0; i < 8; i++) K.billow(g, r, 40 + i * 40, hy + 3, 50, 9, '#ffb870', 0.3, 5);
    K.crater(g, 90, 162, 26, '#2a100c', '#ffb060'); K.rocks(g, r, 12, hy + 12, H, '#2a100c', '#ffc080');
    g.fillStyle = 'rgba(0,0,0,0.4)'; K.poly(g, [[240, 164], [254, 164], [330, 184], [270, 184]], g.fillStyle); K.rover(g, 246, 164, 30, '#c0a090', { glass: 'rgba(255,230,160,0.95)' });
  },
  'Designed Microorganisms': (g, r) => {
    g.fillStyle = K.lin(g, 0, 0, 0, H, [[0, '#04101a'], [0.6, '#0a2832'], [1, '#04121a']]); g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(120,220,255,0.06)'; g.fillRect(64, 18, 232, 58); for (let y = 20; y < 76; y += 4) K.line(g, [[64, y], [296, y]], 'rgba(120,220,255,0.07)', 0.5);
    K.helix(g, 76, 284, 46, 17, '#60d0ff', '#a0ff80', 3); K.glow(g, 180, 46, 90, 'rgba(120,230,255,A)', 0.25);
    for (const x of [112, 180, 248]) { K.glow(g, x, 46, 8, 'rgba(255,220,120,A)', 0.9); K.disc(g, x, 46, 2, '#fff0c0'); }   // the edited sites
    K.petri(g, 180, 128, 104, (gg) => {
      K.glow(gg, 180, 128, 90, 'rgba(90,255,200,A)', 0.35);
      for (let i = 0; i < 26; i++) { const a = r() * 7, d = 90 * Math.sqrt(r()), x = 180 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * 0.44, s = 5 + r() * 6, pts = []; for (let k = 0; k < 6; k++) pts.push([x + Math.cos(k * 1.047) * s, y + Math.sin(k * 1.047) * s * 0.6]);   // engineered cells: neat hexagons
        K.poly(gg, pts, 'rgba(80,240,190,0.28)', 'rgba(150,255,220,0.95)', 0.8); K.disc(gg, x, y, s * 0.28, i % 5 ? 'rgba(220,255,240,0.9)' : '#ffd070', s * 0.18); }
    }, '#1a5058');
    K.line(g, [[300, 40], [262, 96]], '#c8d4dc', 4); K.line(g, [[262, 96], [256, 106]], '#e8f4fc', 1.5); K.disc(g, 254, 112, 2.4, 'rgba(120,255,210,0.95)'); K.glow(g, 254, 112, 9, 'rgba(120,255,210,A)', 0.8);
    K.snow(g, r, 40);
  },
  'Development Center': (g, r) => {
    K.room(g, r, { wall: '#0c181e', fy: 144, glow: '#50d8c8' });
    K.screen(g, r, 64, 22, 46, 30, 'chart', '90,240,200'); K.screen(g, r, 250, 22, 46, 30, 'bars', '255,170,80'); K.screen(g, r, 118, 16, 30, 20, 'lines', '90,240,200'); K.screen(g, r, 212, 16, 30, 20, 'map', '90,240,200');
    K.disc(g, 180, 152, 84, '#1a2c34', 14); g.strokeStyle = 'rgba(110,250,225,0.9)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(180, 152, 78, 12, 0, 0, 7); g.stroke();
    K.poly(g, [[110, 150], [250, 150], [270, 50], [90, 50]], K.lin(g, 0, 150, 0, 50, [[0, 'rgba(90,240,220,0.22)'], [1, 'rgba(90,240,220,0)']]));
    g.save(); g.translate(180, 96); g.rotate(-0.16); g.strokeStyle = 'rgba(140,255,235,0.95)'; g.lineWidth = 1;   // the prototype, still a wireframe
    g.beginPath(); g.moveTo(-64, 0); g.quadraticCurveTo(-40, -15, 30, -13); g.quadraticCurveTo(62, -8, 70, 0); g.quadraticCurveTo(62, 8, 30, 12); g.quadraticCurveTo(-40, 14, -64, 0); g.stroke();
    for (const x of [-44, -22, 0, 22, 44]) { g.beginPath(); g.ellipse(x, 0, 3.5, 13 - Math.abs(x) * 0.07, 0, 0, 7); g.stroke(); }
    g.beginPath(); g.moveTo(-10, 12); g.lineTo(-44, 40); g.lineTo(-26, 40); g.lineTo(22, 12); g.moveTo(-8, -13); g.lineTo(-36, -30); g.lineTo(-24, -30); g.lineTo(16, -13); g.moveTo(-58, -4); g.lineTo(-70, -26); g.lineTo(-56, -26); g.lineTo(-40, -10); g.stroke();
    g.restore(); K.glow(g, 180, 96, 70, 'rgba(90,240,220,A)', 0.3);
    for (const d of [-1, 1]) { K.line(g, [[180 + d * 112, 146], [180 + d * 100, 84], [180 + d * 64, 100]], '#aab2bc', 5); K.disc(g, 180 + d * 100, 84, 4, '#e0e4ea'); K.disc(g, 180 + d * 112, 146, 7, '#50586a', 3); K.glow(g, 180 + d * 62, 100, 12, 'rgba(255,220,150,A)', 0.9); K.sparks(g, r, 180 + d * 62, 102, 10, 10); }   // assembly arms
    people(g, r, 150, 178, 1, 50, '#04090c'); people(g, r, 226, 180, 1, 44, '#04090c');
  },
  'Dome Farming': (g, r) => {
    K.backdrop(g, r, 'mars'); K.sun(g, 262, 34, 6, '255,236,200', 0.9); K.ridge(g, r, 0.5, 18, '#a86040', { lit: '#ffd0a0', rough: 1.3, depth: 40 }); K.mesa(g, r, 92, 100, 70, 26);
    g.fillStyle = 'rgba(190,230,255,0.15)'; g.fillRect(0, 0, W, 100); K.poly(g, [[236, 0], [264, 0], [150, 100], [96, 100]], 'rgba(255,255,255,0.08)');
    g.strokeStyle = 'rgba(235,248,255,0.5)'; g.lineWidth = 1.2; for (let i = 1; i <= 6; i++) { g.beginPath(); g.ellipse(180, 104, 300 * i / 6, 150, 0, Math.PI, 0); g.stroke(); }   // the dome seen from inside
    for (const k of [0.45, 0.75, 0.93]) { g.beginPath(); g.ellipse(180, 104 - 150 * k, 300 * Math.sqrt(1 - k * k), 12 * (1 - k), 0, 0, Math.PI); g.stroke(); }
    g.fillStyle = K.lin(g, 0, 100, 0, H, [[0, '#4a2e1a'], [1, '#22140c']]); g.fillRect(0, 100, W, 80); K.crops(g, r, 100, H, '#4a8a2c', 180, 18);
    for (let k = 0; k < 8; k++) for (let i = 0; i <= 18; i++) {                                              // leafy heads along every row
      const t = (k + r()) / 8, xb = -W * 0.4 + W * 1.8 * i / 18, x = 180 + (xb - 180) * (0.08 + 0.92 * t), y = 101 + 79 * t, s = 1.5 + t * 7;
      if (x > -10 && x < W + 10) { K.blob(g, r, x, y - s * 0.4, s, s * 0.7, K.mix('#2f7a2a', '#8ad048', r()), 0.35, 6); K.blob(g, r, x - s * 0.3, y - s * 0.7, s * 0.45, s * 0.3, 'rgba(220,255,150,0.45)', 0.3, 5); }
    }
    for (const x of [112, 250]) { K.line(g, [[x, 126], [x, 104]], '#c8ccd4', 1.4); for (const k of [-1, 1]) arc(g, [x, 104], [x + k * 30, 120], '220,245,255', 0.35 * k, 0.8); K.sparks(g, r, x, 112, 26, 14, '230,250,255'); }   // sprinklers
    folk(g, 272, 136, 22, '#e07838'); K.disc(g, 160, 171, 44, 'rgba(0,0,0,0.3)', 5);
    folk(g, 152, 170, 62, '#3a78c8', '#e0b090', { arm: [0.38, 0.42] }); K.disc(g, 152, 113, 14, '#c8a050', 3.6); g.fillStyle = '#e0bc68'; g.beginPath(); g.ellipse(152, 112, 7.5, 8, 0, Math.PI, 0); g.fill();
    g.fillStyle = K.lin(g, 174, 0, 218, 0, [[0, '#a87a44'], [1, '#5a3c1c']]); g.fillRect(174, 150, 44, 20); for (const y of [156, 163]) K.line(g, [[174, y], [218, y]], 'rgba(40,24,10,0.6)', 0.8);
    for (let i = 0; i < 11; i++) { const x = 179 + (i % 6) * 7 + (i > 5 ? 3.5 : 0), y = 149 - (i > 5 ? 5 : 0), c = ['#e85030', '#f0a030', '#e85030', '#d8d040'][i % 4]; K.disc(g, x, y, 4.2, c); K.disc(g, x - 1.2, y - 1.4, 1.4, 'rgba(255,255,255,0.5)'); }   // the first harvest
  },
  'Domed Crater': (g, r) => {
    K.backdrop(g, r, 'mars'); K.ground(g, r, 0.36, '#9a5632', { amp: 10 }); K.rocks(g, r, 14, 80, H);
    K.crater(g, 180, 112, 128); g.save(); g.beginPath(); g.ellipse(180, 114, 112, 30, 0, 0, 7); g.clip();
    g.fillStyle = K.lin(g, 0, 84, 0, 144, [[0, '#2f6a34'], [1, '#6aa840']]); g.fillRect(60, 80, 240, 70); K.disc(g, 210, 124, 34, '#3a8ac0', 8); K.disc(g, 206, 122, 20, 'rgba(200,235,255,0.5)', 3);   // green crater floor, a lake
    K.forest(g, r, 100, 26, 10, 'round', '#2f6a34', 84, 276); for (let i = 0; i < 6; i++) K.tower(g, r, 112 + i * 11, 123 + (i % 3) * 3, 8, 12 + r() * 16, { dens: 0.6, col: '#e4dccc', lit: '#ffffff' });
    g.restore();
    K.dome(g, 180, 112, 116, { h: 0.5, tint: '#c8f0ff' });
    g.strokeStyle = 'rgba(235,248,255,0.6)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(180, 112, 116, 31, 0, 0, Math.PI); g.stroke();
    g.strokeStyle = K.mix('#9a5632', '#ffc890', 0.5); g.lineWidth = 5; g.beginPath(); g.ellipse(180, 114, 126, 36, 0, 0.15, Math.PI - 0.15); g.stroke();   // near rim in front of the glass
    K.hab(g, 150, 162, 40, 9); K.rover(g, 220, 166, 20);
  },
  'Donation': (g, r) => {
    K.backdrop(g, r, 'dawn'); const hy = K.ground(g, r, 0.76, '#8a4a30', { lit: '#ffd8b0' });
    K.hab(g, 52, hy + 8, 60, 14); K.dome(g, 300, hy + 6, 26, { lit: 'rgba(255,210,140,A)' });
    for (let i = 0; i < 7; i++) K.line(g, [[122 + i * 19.3, 62 + Math.abs(i - 3) * 1.5], [180, 112]], 'rgba(60,50,60,0.7)', 0.5);
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#f4f0e8' : '#e0503a'; g.beginPath(); g.ellipse(180, 64, 60 * (1 - i / 6), 40, 0, Math.PI, 0); g.fill(); }   // the parachute's gores
    g.fillStyle = K.lin(g, 120, 0, 240, 0, [[0, 'rgba(255,255,255,0.25)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.4)']]); g.beginPath(); g.ellipse(180, 64, 60, 40, 0, Math.PI, 0); g.fill();
    K.glow(g, 180, 124, 46, 'rgba(255,215,120,A)', 0.7); g.fillStyle = K.lin(g, 162, 0, 198, 0, [[0, '#ffe08a'], [0.4, '#e8b030'], [1, '#8a5a10']]); g.fillRect(162, 110, 36, 28);   // the gift, gold and ribboned
    g.fillStyle = '#c03a30'; g.fillRect(177, 110, 6, 28); g.fillRect(162, 121, 36, 5); K.sparks(g, r, 180, 124, 40, 26, '255,235,160');
    for (const [x, d] of [[128, 1], [152, 1], [214, -1], [238, -1]]) K.figure(g, x, 166 + (x % 3), 28, '#e8e4dc', { arm: true, dir: d });
    K.rocks(g, r, 8, hy + 14, H);
  },
  'Dust Seals': (g, r) => {
    K.backdrop(g, r, 'storm'); K.ridge(g, r, 0.8, 5, '#6a3a22', { lit: '#ffa860' });
    K.poly(g, [[76, H], [98, 16], [W, 6], [W, H]], K.lin(g, 0, 10, 0, H, [[0, '#b8ae9c'], [0.6, '#7a7266'], [1, '#3a342e']]));   // the habitat wall
    for (const x of [150, 262]) K.line(g, [[x, 12], [x - 6, H]], 'rgba(0,0,0,0.25)', 1); K.line(g, [[92, 40], [W, 34]], 'rgba(0,0,0,0.2)', 1);
    const cx = 206, cy = 98; K.disc(g, cx + 3, cy + 4, 64, 'rgba(0,0,0,0.35)');
    for (const [R, c] of [[62, '#16130f'], [56, '#e07a20'], [53, '#16130f'], [48, '#8a8478'], [45, '#16130f']]) K.disc(g, cx, cy, R, c);   // rings of gasket round the hatch
    K.disc(g, cx, cy, 42, K.lin(g, cx - 42, cy - 42, cx + 42, cy + 42, [[0, '#d8d0c0'], [0.5, '#8a8276'], [1, '#3a362e']]));
    K.glow(g, cx, cy - 10, 24, 'rgba(255,210,140,A)', 0.8); K.disc(g, cx, cy - 10, 12, '#ffdc9a'); g.strokeStyle = '#2a2620'; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy - 10, 12, 0, 7); g.stroke();
    K.line(g, [[cx - 20, cy + 20], [cx + 20, cy + 20]], '#2a2620', 4); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; K.disc(g, cx + Math.cos(a) * 37, cy + Math.sin(a) * 37, 1.8, '#3a362e'); }
    K.figure(g, 128, 168, 60, '#e0d8c8', { arm: true, visor: '#ffb040' }); K.line(g, [[148, 112], [158, 100]], '#e07a20', 3);
    K.rain(g, r, 170, '240,180,120', 5, 3.5); for (let i = 0; i < 5; i++) K.billow(g, r, 40 + i * 70, 168, 110, 26, '#c8804a', 0.3, 6);
  },
  'Early Settlement': (g, r) => {
    K.backdrop(g, r, 'dawn'); K.sun(g, 262, 104, 7, '255,226,190'); const hy = K.ground(g, r, 0.66, '#8a4a30', { lit: '#ffd0a0' }); K.mesa(g, r, 316, hy + 2, 80, 24);
    K.rocket(g, r, 84, hy - 34, 86, -Math.PI / 2, { fin: '#3a5a9a' }); for (const d of [-1, 1]) K.line(g, [[84 + d * 7, hy + 6], [84 + d * 19, hy + 18]], '#50545e', 1.6);
    K.glow(g, 196, hy, 70, 'rgba(255,214,150,A)', 0.5); K.block(g, r, 176, hy + 16, 26, 20, '#d8d0c4', { win: 0.7, lit: '#fff0d0' }); K.tree(g, r, 216, hy + 16, 22); K.tree(g, r, 166, hy + 16, 14);
    K.dome(g, 196, hy + 16, 52, { tint: '#ffe8c8', lit: 'rgba(255,210,140,A)' });                           // the first dome: one house, two trees
    K.hab(g, 104, hy + 22, 52, 15); K.hab(g, 250, hy + 24, 58, 15, '#c8ccd4', { stripe: '#e07030' }); K.panels(g, 290, hy + 44, 3, 16, 9);
    K.line(g, [[150, 168], [150, 128]], '#c8ccd4', 1.2); K.poly(g, [[150, 128], [172, 133], [150, 140]], '#f4f4f4');   // the first flag
    K.figure(g, 134, 172, 36, '#e8e4dc', { arm: true }); K.figure(g, 176, 174, 32, '#e8e4dc', { dir: -1 }); K.rocks(g, r, 10, hy + 26, H);
  },
  'Earth Catapult': (g, r) => {
    K.backdrop(g, r, 'day'); K.clouds(g, r, 60, 4, '#ffffff', 0.5); K.ridge(g, r, 0.62, 22, '#7a94aa', { rough: 1.3, lit: '#ffffff', depth: 50 });
    K.poly(g, [[96, 150], [226, 50], [246, 46], [268, 62], [350, 150]], K.lin(g, 96, 0, 350, 0, [[0, '#8a9a8a'], [0.5, '#5a6a60'], [1, '#2a3a38']]));   // the mountain it climbs
    K.poly(g, [[204, 67], [226, 50], [246, 46], [268, 62], [258, 72], [244, 62], [230, 74], [220, 64]], '#f4f8fc'); K.forest(g, r, 138, 40, 14, 'pine', '#2f6a44', 80, 350);
    K.water(g, r, 150, H, '#2a6aa0', { all: true, sky: '#c0e0f0', n: 50 }); K.ridge(g, r, 0.9, 5, '#4a8a3a', { lit: '#fff0c0' });
    const P = (t) => [36 + 196 * t, 146 - 94 * t * t - 4 * t];                                               // the launch rail, sweeping up the flank
    for (let i = 0; i <= 9; i++) { const [x, y] = P(i / 9); K.line(g, [[x, y], [x, Math.min(150, y + 10 + i * 5)]], 'rgba(60,70,80,0.8)', 1); }
    K.line(g, Array.from({ length: 13 }, (_, i) => P(i / 12)), '#e0e4ea', 3.2, true);
    for (let i = 1; i <= 10; i++) { const [x, y] = P(i / 10.5); K.glow(g, x, y, 7, 'rgba(120,220,255,A)', 0.7); K.disc(g, x, y, 2.6, '#30609a', 4.5); }
    K.comet(g, r, 268, 22, 46, -1.2, '255,236,190', 3); K.block(g, r, 40, 152, 34, 16, '#d8dce4', { win: 0.5, lit: '#ffffff' }); K.dish(g, 90, 152, 18, -0.9);
  },
  'Earth Elevator': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 110 }); K.planet(g, r, 318, 118, 9, 'luna', { light: [-1, -0.2] });
    K.planet(g, r, 40, 222, 170, 'earth', { light: [0.5, -0.8] }); K.lights(g, r, 150, 190, 114, 20, '255,225,160', 8);
    K.beam(g, 170, 111, 268, 29, '255,230,180', 2, 1);                                                   // the cable, ground anchor to counterweight
    K.station(g, 221, 68, 30, { rot: 0.87, tilt: 0.3 }); K.asteroid(g, r, 272, 28, 17); K.lights(g, r, 262, 282, 30, 10, '255,220,150', 10);
    for (const t of [0.22, 0.75]) { const x = 170 + 98 * t, y = 111 - 82 * t; K.glow(g, x, y, 9, 'rgba(255,220,150,A)', 0.9); K.disc(g, x, y, 2.4, '#ffffff'); }
    K.ship(g, r, 286, 82, 40, { dir: -1, rot: 0.3 }); K.satellite(g, 120, 40, 7, 0.5);
  },
  'Earth Office': (g, r) => {
    K.room(g, r, { wall: '#3a4050', fy: 134, win: [36, 10, 288, 106], glow: '#b8d8ff', mullions: 4, frame: '#6a7490' }, (gg) => {
      K.backdrop(gg, r, 'day'); K.clouds(gg, r, 30, 3, '#ffffff', 0.6);
      for (let i = 0; i < 16; i++) K.tower(gg, r, 40 + i * 18 + r() * 5, 118, 10 + r() * 7, 24 + r() * 56, { col: '#56688a', lit: '#ffffff', win: '225,240,255', dens: 0.35, round: i % 4 === 1 });
      K.beam(gg, 232, 116, 240, 0, '255,255,255', 0.7, 0.7); K.shuttle(gg, 110, 34, 22, -0.3);
    });
    K.poly(g, [[60, 148], [300, 148], [334, H], [26, H]], K.lin(g, 0, 148, 0, H, [[0, '#b89068'], [1, '#5a3c24']]));   // the desk
    K.line(g, [[236, 152], [236, 140]], '#c8a050', 2); K.disc(g, 236, 153, 9, '#c8a050', 2.5); K.planet(g, r, 236, 124, 18, 'mars', { light: [-0.3, -1] });   // a Mars globe
    K.screen(g, r, 150, 118, 44, 28, 'chart', '120,220,255'); people(g, r, 112, 170, 1, 78, '#161a24');
    g.fillStyle = '#8a5a3a'; g.fillRect(296, 136, 14, 14); K.tree(g, r, 303, 140, 48, 'palm', '#3a8a48');
  },
  'Eccentric Sponsor': (g, r) => {
    K.backdrop(g, r, 'dusk'); const hy = K.ground(g, r, 0.8, '#6a3428');
    K.hab(g, 60, hy + 8, 50, 12); K.dome(g, 296, hy + 6, 22, { lit: 'rgba(255,200,130,A)' });
    for (const [x, c] of [[150, '255,90,200'], [210, '90,230,255']]) K.poly(g, [[x + (180 - x) * 0.4, 96], [x - 50, hy + 10], [x + 10, hy + 10]], K.lin(g, 0, 96, 0, hy + 10, [[0, `rgba(${c},0.45)`], [1, `rgba(${c},0)`]]));
    K.blimp(g, 180, 62, 200, '#8a3ab8'); g.save(); g.beginPath(); g.ellipse(180, 62, 100, 34, 0, 0, 7); g.clip();   // his private airship, purple and gold
    for (let i = 0; i < 9; i++) K.poly(g, [[92 + i * 24, 28], [102 + i * 24, 28], [90 + i * 24, 62], [102 + i * 24, 96], [92 + i * 24, 96], [80 + i * 24, 62]], 'rgba(255,205,90,0.85)');
    g.fillStyle = K.lin(g, 0, 28, 0, 96, [[0, 'rgba(255,255,255,0.3)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(20,0,40,0.6)']]); g.fillRect(80, 28, 200, 68); g.restore();
    for (let i = 0; i < 34; i++) { const y = 104 + r() * 52, x = 180 + (r() - 0.5) * (30 + (y - 100) * 1.6); K.coin(g, x, y, 2 + r() * 1.6, '#f8cc48', 1 + r() * 2.4); }   // and it rains money
    K.sparks(g, r, 180, 126, 50, 30, '255,235,150'); K.glow(g, 180, 100, 30, 'rgba(255,220,140,A)', 0.6);
    for (const [x, d] of [[140, 1], [166, 1], [198, -1], [224, -1]]) K.figure(g, x, 170 + (x % 4), 24, '#e8e4dc', { arm: true, dir: d });
  },
  'EcoLine': (g, r) => {
    K.backdrop(g, r, 'day'); K.clouds(g, r, 40, 4, '#ffffff', 0.5); const hy = K.ground(g, r, 0.74, '#4f8a3a', { air: '#a8c8d0', lit: '#fff0c0' });
    K.forest(g, r, hy + 2, 34, 16, 'round', '#2f7a3a'); K.turbine(g, 296, hy + 8, 64, 0.5); K.greenhouse(g, 40, hy + 16, 64, 16);
    g.fillStyle = K.lin(g, 166, 0, 194, 0, [[0, '#ffffff'], [0.4, '#d4e0e0'], [1, '#6a7c84']]); g.beginPath(); g.moveTo(166, hy + 12); g.lineTo(172, hy - 96); g.lineTo(188, hy - 96); g.lineTo(194, hy + 12); g.fill();   // the HQ's stem
    for (let y = hy + 4; y > hy - 92; y -= 5) K.line(g, [[174, y], [186, y]], 'rgba(120,210,235,0.75)', 1.4);
    for (let i = 0; i < 5; i++) {                                                                            // garden decks stacked like the crown of a tree
      const y = hy - 6 - i * 20, rx = 60 - i * 10, ry = 6.5 - i * 0.6, n = Math.round(rx / 4.2);
      for (let j = 0; j <= n; j++) { const x = 180 + (j / n * 2 - 1) * rx * 0.86; K.blob(g, r, x, y - 8 - r() * 3, 6.5, 6, K.mix('#1f5a2a', '#3f8a3a', r()), 0.25, 7); }   // the far rim's planting
      K.disc(g, 180, y + 2.5, rx, '#56666c', ry); K.disc(g, 180, y, rx, K.lin(g, 180 - rx, 0, 180 + rx, 0, [[0, '#ffffff'], [0.5, '#dfe8e8'], [1, '#8a9aa0']]), ry);
      K.disc(g, 180, y - 0.5, rx * 0.9, K.lin(g, 180 - rx, 0, 180 + rx, 0, [[0, '#7ac850'], [1, '#2f6a30']]), ry * 0.72);
      for (let j = 0; j <= n; j++) { const t = j / n, a = Math.PI * (0.06 + 0.88 * t), x = 180 + Math.cos(a) * rx * 0.94, yy = y + Math.sin(a) * ry * 0.7, sz = 4.6 + Math.sin(a) * 1.8 + r() * 1.2, c = K.mix('#8fdc58', '#2a7030', t * 0.8 + r() * 0.2);
        if (j % 3 === 1) K.line(g, [[x, yy + 2], [x + (r() - 0.5) * 2, yy + 7 + r() * 5]], 'rgba(70,150,60,0.9)', 1.1);   // trailing vines
        K.blob(g, r, x, yy - sz * 0.55, sz, sz * 0.85, c, 0.25, 7); K.blob(g, r, x - sz * 0.3, yy - sz * 0.9, sz * 0.45, sz * 0.3, 'rgba(225,255,170,0.5)', 0.3, 5); }
    }
    K.dome(g, 180, hy - 92, 15, { tint: '#d8ffe0' }); K.tree(g, r, 180, hy - 92, 18, 'round');
    K.grass(g, r, hy + 10, H, 200); K.poly(g, [[174, hy + 12], [186, hy + 12], [232, H], [148, H]], K.lin(g, 0, hy + 12, 0, H, [[0, 'rgba(240,232,208,0.9)'], [1, 'rgba(214,200,168,0.9)']]));
    folk(g, 200, 168, 22, '#3a8a50', '#c89878', { arm: [0.2, 0.5] }); folk(g, 172, 174, 26, '#e8e8e0', '#e8c0a0', { long: true, hair: '#6a3a1c' });
  },
  'Ecological Zone': (g, r) => {
    K.sky(g, [[0, '#3a6a5a'], [0.45, '#a8d0a0'], [1, '#f0f0c0']], 0.5, '#ffffd0'); K.sun(g, 214, 60, 8, '255,250,210', 0.8);
    K.forest(g, r, 84, 36, 34, 'pine', '#3a6a4a'); K.haze(g, 40, 100, '#e8f4c8', 0.45); K.ridge(g, r, 0.53, 4, '#4a8a3a', { lit: '#f0ffc0', depth: 90 });
    for (let i = 0; i < 5; i++) K.poly(g, [[200 + i * 8, 40], [212 + i * 8, 40], [130 + i * 44, H], [90 + i * 44, H]], 'rgba(255,255,220,0.07)');   // light through the trees
    g.beginPath(); K.curve(g, [[206, 98], [190, 112], [226, 128], [200, 150], [230, H + 4]]); K.curve(g, [[300, H + 4], [250, 150], [262, 128], [212, 112], [214, 98]], false); g.closePath(); g.fillStyle = K.lin(g, 0, 98, 0, H, [[0, '#d8f0f0'], [1, '#4a90b8']]); g.fill();   // a stream
    K.beast(g, r, 106, 132, 26, '#a87a4c', { kind: 'deer', dir: -1, graze: true }); K.beast(g, r, 262, 126, 20, '#b08458', { kind: 'deer', dir: -1 });
    K.beast(g, r, 160, 164, 60, '#8a5a34', { kind: 'stag' });
    for (const x of [30, 334]) {                                                                             // old trees frame the glade
      K.poly(g, [[x - 11, H], [x - 5, 50], [x + 5, 50], [x + 12, H]], K.lin(g, x - 11, 0, x + 12, 0, x < 180 ? [[0, '#1c120a'], [1, '#6a4a2c']] : [[0, '#6a4a2c'], [1, '#1c120a']]));
      for (let i = 0; i < 11; i++) K.blob(g, r, x + (r() - 0.5) * 110, 4 + r() * 56, 24 + r() * 18, 15 + r() * 12, K.mix('#16381c', '#3a7a34', r()), 0.3, 8);
      for (let i = 0; i < 9; i++) K.blob(g, r, x + (r() - 0.5) * 100 + (180 - x) * 0.1, 8 + r() * 44, 12 + r() * 10, 6 + r() * 5, 'rgba(170,220,100,0.16)', 0.4, 7);
    }
    K.grass(g, r, 120, H, 240, '#5c9a3a'); for (let i = 0; i < 16; i++) K.disc(g, 60 + r() * 240, 134 + r() * 44, 1.4, ['#fff0a0', '#ffffff', '#f0a0c0'][i % 3]);
    K.bug(g, 250, 96, 9, 'butterfly', '#f0a030', 0.3); K.bug(g, 122, 84, 6, 'butterfly', '#60a0f0', -0.4); K.bird(g, 236, 44, 16, '#2a3030', 0.6);
  },
  'Ecology Experts': (g, r) => {
    K.sky(g, [[0, '#2a4a6a'], [0.6, '#8ab8b0'], [1, '#e8e0b0']], 0.56, '#fff0c0'); K.clouds(g, r, 34, 3, '#ffffff', 0.35);
    const hy = K.ground(g, r, 0.56, '#7a5a3a', { air: '#9ab0a0', lit: '#fff0c0' }); K.dome(g, 300, hy + 4, 30, { tint: '#d8ffe0' });
    for (let i = 0; i < 22; i++) K.blob(g, r, r() * W, hy + 10 + r() * 70, 8 + r() * 20, 2 + r() * 4, K.mix('#4a8a3a', '#a0c050', r(), 0.55), 0.4, 7);   // the first green taking hold
    K.poly(g, [[168, 60], [192, 60], [206, 156], [154, 156]], K.lin(g, 0, 60, 0, 156, [[0, 'rgba(140,255,170,0.4)'], [1, 'rgba(140,255,170,0.03)']]));   // a survey drone scans the sapling
    K.disc(g, 180, 56, 10, '#d8dce4', 3.4); K.line(g, [[160, 52], [200, 52]], '#50545e', 1.2); for (const d of [-1, 1]) K.disc(g, 180 + d * 20, 51, 9, 'rgba(230,240,250,0.45)', 1.6); K.disc(g, 180, 59, 2, '#80ffb0');
    K.blob(g, r, 180, 160, 30, 6, '#4a3020', 0.2); K.line(g, [[180, 160], [178, 136], [181, 112]], '#5a7a30', 2.2, true);
    for (const [y, d, s] of [[146, -1, 12], [138, 1, 13], [126, -1, 10], [120, 1, 9], [110, 0, 7]]) { g.save(); g.translate(180 + d * s * 0.8, y - (d ? 0 : 3)); g.rotate(d ? d * -0.5 : -1.57); g.fillStyle = K.lin(g, 0, -s * 0.4, 0, s * 0.4, [[0, '#b8f070'], [1, '#3a8a30']]); g.beginPath(); g.ellipse(0, 0, s, s * 0.42, 0, 0, 7); g.fill(); g.restore(); }
    K.figure(g, 106, 170, 68, '#e8e4dc', { visor: '#9fe0c0' }); K.screen(g, r, 120, 122, 16, 11, 'bars', '130,255,170');
    K.figure(g, 254, 168, 58, '#f0c040', { dir: -1, arm: true, visor: '#9fe0c0' }); K.line(g, [[234, 113], [222, 150]], '#c8ccd4', 1.4); K.glow(g, 222, 150, 7, 'rgba(140,255,170,A)', 0.9);
    K.grass(g, r, 150, H, 70, '#6aa040');
  },
  'Ecology Research': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 120 }); K.planet(g, r, 84, 56, 44, 'gas', { light: [0.9, -0.3], ring: true, ringCol: '#b8d8f0' });
    const hy = K.ground(g, r, 0.74, '#7a90a8', { air: '#182434', lit: '#e8f6ff' }), b = hy + 6;
    K.glow(g, 196, b - 20, 120, 'rgba(140,255,170,A)', 0.3);
    K.dome(g, 196, b, 72, { h: 0.85, tint: '#b8ffd0', lit: 'rgba(150,255,170,A)', inner: (gg) => {              // a sealed forest on an ice moon
      gg.fillStyle = K.lin(gg, 0, b - 30, 0, b, [[0, '#2f7a3a'], [1, '#6ab040']]); gg.fillRect(120, b - 16, 160, 16); K.forest(gg, r, b - 12, 16, 30, 'round', '#2f8a3a', 136, 256); K.tree(gg, r, 196, b - 2, 52, 'round', '#3a9a40'); K.flock(gg, r, 200, b - 50, 4, 3, 'rgba(20,40,30,0.8)'); } });
    g.fillStyle = K.lin(g, 0, b - 4, 0, b + 2, [[0, '#c8d4e0'], [1, '#3a4658']]); g.fillRect(122, b - 4, 148, 6);
    K.hab(g, 264, b + 8, 56, 13, '#c8d4e0', { win: 'rgba(150,255,190,0.95)' }); K.dish(g, 310, b + 2, 16, -1.9); K.mast(g, 108, b + 4, 36, '#9aa8b8', { beacon: '140,255,170' });
    K.rocks(g, r, 12, hy + 14, H, '#5a708a', '#ffffff'); K.figure(g, 150, 170, 24, '#e8f0f4', { visor: '#80ffb0' }); K.rover(g, 232, 172, 22, '#d8e4ee', { glass: 'rgba(150,255,190,0.9)' });
  },
  'Electro Catapult': (g, r) => {
    K.backdrop(g, r, 'night', { stars: 90 }); const hy = K.ground(g, r, 0.76, '#4a2622', { air: '#2a2440', lit: '#9fc8ff' });
    const P = (t) => [44 + 230 * t, hy + 14 - 104 * t];
    for (let i = 0; i <= 6; i++) { const [x, y] = P(i / 6); K.line(g, [[x, y], [x - 5, hy + 16 + i], [x, y], [x + 7, hy + 16 + i]], 'rgba(120,128,146,0.9)', 1.1); }   // trestles
    K.line(g, [P(0), P(1)], '#aab2c0', 3.4); K.glow(g, 160, hy - 36, 130, 'rgba(100,170,255,A)', 0.22);
    for (let i = 0; i < 9; i++) {                                                                            // accelerator coils, arcing as they fire in turn
      const [x, y] = P((i + 0.4) / 9.2), s = 15 - i * 0.8; g.strokeStyle = '#d0d8e8'; g.lineWidth = 2.6; g.beginPath(); g.ellipse(x, y - 1, s * 0.34, s, -0.42, 0, 7); g.stroke();
      g.strokeStyle = 'rgba(120,200,255,0.9)'; g.lineWidth = 0.9; g.beginPath(); g.ellipse(x, y - 1, s * 0.34, s, -0.42, 0, 7); g.stroke(); K.glow(g, x, y, s * (0.8 + i * 0.12), 'rgba(110,190,255,A)', 0.25 + i * 0.06);
      if (i > 3) { const [x2, y2] = P((i + 1.4) / 9.2), pts = [[x, y - s]]; for (let k = 1; k < 5; k++) pts.push([x + (x2 - x) * k / 5 + (r() - 0.5) * 5, y - s + (y2 - y) * k / 5 + (r() - 0.5) * 7]); K.line(g, pts, 'rgba(200,235,255,0.95)', 0.8); }
    }
    K.comet(g, r, 300, 30, 44, -0.425, '160,215,255', 3.4); g.save(); g.translate(300, 30); g.rotate(-0.425); g.fillStyle = '#e8ecf4'; g.beginPath(); g.roundRect(-9, -3.5, 18, 7, 3.5); g.fill(); g.restore();
    K.block(g, r, 40, hy + 22, 48, 20, '#34384a', { win: 0.5, winCol: '140,210,255', lit: '#9fc8ff' }); for (const x of [96, 112]) K.tank(g, x, hy + 24, 12, 22, '#6a7488', { lit: '#9fc8ff', mark: 'rgba(120,200,255,0.8)' });
    K.figure(g, 150, 172, 22, '#c8d0dc', { visor: '#9fd0ff' }); K.rocks(g, r, 8, hy + 16, H, '#2a1618', '#9fc8ff');
  },
  'Energy Saving': (g, r) => {
    K.sky(g, [[0, '#0a1626'], [0.6, '#1c4a54'], [1, '#58b094']], 0.62, '#a0ffd0'); K.stars(g, r, 60, 0.8, 0.45); K.sun(g, 262, 30, 7, '210,255,230', 0.9); const hy = K.ground(g, r, 0.62, '#2c3040', { air: '#2a5a58', lit: '#80ffc0' });
    for (let i = 0; i < 20; i++) { const x = 30 + i * 15 + r() * 5, h = 14 + r() * 40 * (1 - Math.abs(i - 10) / 14); K.tower(g, r, x, hy + 4, 8 + r() * 5, h, { col: '#161a28', win: '120,255,190', dens: 0.1, lit: '#60ffb0', round: i % 5 === 2 }); }   // a city with most of its lights out
    K.glow(g, 180, hy, 150, 'rgba(90,255,170,A)', 0.15);
    K.mast(g, 44, 150, 64, '#70788a', { arms: true, beacon: '110,255,170' }); K.mast(g, 318, 146, 56, '#70788a', { arms: true, beacon: '110,255,170' });
    for (const k of [0, 8]) K.line(g, [[32, 104 - k], [100, 122 - k], [180, 118 - k], [260, 120 - k], [308, 106 - k]], 'rgba(130,255,190,0.45)', 0.7, true);
    for (let i = 0; i < 5; i++) {                                                                            // the storage bank, every cell topped up
      const x = 76 + i * 44; K.tank(g, x, 170, 32, 62, '#3c4454', { lit: '#a0ffd0' }); K.glow(g, x + 16, 140, 26, 'rgba(100,255,170,A)', 0.4);
      for (let k = 0; k < 6; k++) { g.fillStyle = k < 3 + ((i * 2) % 4) ? 'rgba(110,255,170,0.95)' : 'rgba(40,80,70,0.8)'; g.fillRect(x + 11, 158 - k * 7, 10, 5); }
    }
    K.pipe(g, 60, 310, 176, 3, '#586070'); K.figure(g, 300, 176, 26, '#c8d0d8', { dir: -1, visor: '#80ffb0' });
  },
};
