// pack_i.js -- per-card pictures (see pack_a.js for the conventions and exemplars).
import * as K from './kit.js';
const { W, H } = K;

// a mushroom standing on base: pale curved stalk, dark gills, a shaded spotted cap of half-width w
function shroom(g, r, x, base, h, w, col) {
  g.fillStyle = K.lin(g, x - w * 0.2, 0, x + w * 0.2, 0, [[0, '#f4ead8'], [1, '#8a7a68']]);
  g.beginPath(); g.moveTo(x - w * 0.16, base); g.quadraticCurveTo(x - w * 0.06, base - h * 0.5, x - w * 0.1, base - h); g.lineTo(x + w * 0.1, base - h); g.quadraticCurveTo(x + w * 0.08, base - h * 0.5, x + w * 0.2, base); g.fill();
  K.disc(g, x, base - h, w, K.mix(col, '#000000', 0.55), w * 0.16);
  g.fillStyle = K.rad(g, x - w * 0.3, base - h - w * 0.4, 0, x, base - h, w, [[0, K.mix(col, '#ffffff', 0.45)], [0.6, col], [1, K.mix(col, '#000000', 0.4)]]);
  g.beginPath(); g.ellipse(x, base - h, w, w * 0.62, 0, Math.PI, 0); g.fill();
  for (let i = 0; i < 6; i++) K.disc(g, x + (r() - 0.5) * w * 1.1, base - h - w * (0.1 + r() * 0.34), w * (0.04 + r() * 0.05), 'rgba(255,245,220,0.75)');
}
// a virus particle: a shaded ball bristling with knobbed spikes
function virion(g, r, x, y, R, col) {
  for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283 + r() * 0.2, c = Math.cos(a), s = Math.sin(a), l = R * (1.28 + r() * 0.12); K.line(g, [[x + c * R * 0.9, y + s * R * 0.9], [x + c * l, y + s * l]], K.mix(col, '#000000', 0.2), R * 0.07); K.disc(g, x + c * l, y + s * l, R * 0.09, K.mix(col, '#ffffff', 0.3)); }
  K.disc(g, x, y, R, K.rad(g, x - R * 0.35, y - R * 0.4, 0, x, y, R, [[0, K.mix(col, '#ffffff', 0.5)], [0.5, col], [1, K.mix(col, '#000000', 0.7)]]));
  for (let i = 0; i < 9; i++) { const a = r() * 7, d = R * 0.7 * Math.sqrt(r()); K.disc(g, x + Math.cos(a) * d, y + Math.sin(a) * d, R * 0.1, 'rgba(40,0,10,0.3)'); }
}
// clip to a circle and paint inside it
function inDisc(g, x, y, R, paint) { g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip(); paint(); g.restore(); }

// a broad-crowned tree: tapered trunk, two boughs, a canopy built from shadow, leaf and sunlit clumps
function oak(g, r, x, base, h, col = '#3a8a34') {
  const dk = K.hexMix(col, '#0a2010', 0.55), lt = K.hexMix(col, '#e8f080', 0.5);
  K.poly(g, [[x - h * 0.06, base], [x - h * 0.03, base - h * 0.5], [x + h * 0.03, base - h * 0.5], [x + h * 0.07, base]], K.lin(g, x - h * 0.06, 0, x + h * 0.07, 0, [[0, '#8a6a46'], [1, '#2a1a10']]));
  for (const s of [-1, 1]) K.line(g, [[x, base - h * 0.38], [x + s * h * 0.1, base - h * 0.52], [x + s * h * 0.2, base - h * 0.62]], '#3a2616', h * 0.03, true);
  for (const [c, n, k] of [[dk, 10, 1], [col, 10, 0.82], [K.rgba(lt, 0.55), 7, 0.5]]) for (let i = 0; i < n; i++) { const a = r() * 7, d = Math.sqrt(r()) * h * 0.25 * k, s = h * 0.12 * (0.55 + k * 0.45);
    K.blob(g, r, x + Math.cos(a) * d - (1 - k) * h * 0.14, base - h * (0.7 + (1 - k) * 0.14) + Math.sin(a) * d * 0.7, s, s * 0.8, c, 0.25, 8); }
}
// a robed envoy standing on base, height h, offering a hand toward d (1 right, -1 left)
function envoy(g, x, base, h, col, d, skin = '#d8a880') {
  const dk = K.hexMix(col, '#000000', 0.5), lt = K.hexMix(col, '#ffd8a0', 0.4);
  g.fillStyle = K.lin(g, x - h * 0.2, 0, x + h * 0.2, 0, d > 0 ? [[0, dk], [0.7, col], [1, lt]] : [[0, lt], [0.3, col], [1, dk]]);
  g.beginPath(); g.moveTo(x - h * 0.21, base); g.quadraticCurveTo(x - h * 0.17, base - h * 0.5, x - h * 0.15, base - h * 0.74); g.quadraticCurveTo(x, base - h * 0.84, x + h * 0.15, base - h * 0.74); g.quadraticCurveTo(x + h * 0.17, base - h * 0.5, x + h * 0.21, base); g.fill();
  K.line(g, [[x + d * h * 0.03, base - h * 0.77], [x - d * h * 0.1, base]], 'rgba(240,208,128,0.8)', h * 0.035);
  K.line(g, [[x + d * h * 0.1, base - h * 0.68], [x + d * h * 0.24, base - h * 0.56], [x + d * h * 0.4, base - h * 0.58]], col, h * 0.09);
  K.disc(g, x + d * h * 0.42, base - h * 0.58, h * 0.04, skin);
  K.disc(g, x + d * h * 0.01, base - h * 0.87, h * 0.085, skin, h * 0.1); K.disc(g, x - d * h * 0.025, base - h * 0.915, h * 0.09, dk, h * 0.065);
}

export default {
  'Symbiotic Fungus': (g, r) => {
    K.backdrop(g, r, 'teal'); K.glow(g, 180, 60, 120, 'rgba(190,255,210,A)', 0.25); K.ridge(g, r, 0.82, 8, '#1c3a2a', { lit: '#9fe0b0', rough: 1.2 });
    for (let i = 0; i < 11; i++) K.line(g, [[180, 152], [180 + (i - 5) * 26, 158 + r() * 10], [180 + (i - 5) * 40, 178]], 'rgba(235,245,200,0.4)', 0.8, true);   // mycelium threads
    for (const [x, b, h, w, c] of [[92, 152, 46, 24, '#c8703a'], [268, 154, 58, 28, '#b05a8a'], [232, 160, 24, 14, '#d8a050'], [128, 162, 18, 11, '#d8a050'], [180, 160, 92, 56, '#e0863c']]) shroom(g, r, x, b, h, w, c);
    K.sparks(g, r, 180, 60, 130, 60, '210,255,200'); K.grass(g, r, 156, H, 90, '#3a8a5a');
  },
  'Technology Demonstration': (g, r) => {
    K.backdrop(g, r, 'space'); K.planet(g, r, 50, 240, 150, 'earth', { light: [0.6, -1] });
    K.satellite(g, 62, 56, 15, 0.3); K.beam(g, 74, 60, 196, 88, '255,90,70', 2.4, 0.8);                    // a laser pushes the prototype light sail
    const c = [200, 88], P = [[214, 14], [276, 96], [190, 160], [138, 78]];
    for (const p of P) K.line(g, [p, [312, 92]], 'rgba(220,230,255,0.3)', 0.5);
    P.forEach((p, i) => { const q = P[(i + 1) % 4], m = [(p[0] + q[0]) / 2 * 0.86 + c[0] * 0.14, (p[1] + q[1]) / 2 * 0.86 + c[1] * 0.14];   // four billowing gores, each catching the light differently
      g.fillStyle = K.lin(g, c[0], c[1], m[0], m[1], [[0, ['#fff8dc', '#e8c070', '#8a6a48', '#d8b060'][i]], [1, ['#f0d088', '#b08040', '#4a3a34', '#a88048'][i]]]);
      g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(p[0], p[1]); g.quadraticCurveTo(m[0], m[1], q[0], q[1]); g.closePath(); g.fill(); });
    for (const p of P) { K.line(g, [c, p], 'rgba(60,40,30,0.6)', 0.9); K.disc(g, p[0], p[1], 1.6, '#f4f6fa'); }
    g.save(); g.globalCompositeOperation = 'overlay'; for (let i = 0; i < 9; i++) K.line(g, [[150 + i * 13, 40 + r() * 20], [146 + i * 13, 130 - r() * 20]], 'rgba(255,255,255,0.18)', 3, true); g.restore();   // foil sheen
    K.glow(g, 196, 88, 40, 'rgba(255,150,110,A)', 0.9); K.disc(g, 196, 88, 3, '#fff0e0', 2); K.sparks(g, r, 196, 88, 30, 20, '255,200,170');
    g.fillStyle = K.lin(g, 0, 84, 0, 100, [[0, '#f4f6fa'], [1, '#6a7080']]); g.beginPath(); g.roundRect(304, 85, 18, 13, 4); g.fill(); K.disc(g, 318, 91, 2, '#80e0ff'); K.glow(g, 318, 91, 7, 'rgba(120,220,255,A)', 0.8);
  },
  'Tectonic Stress Power': (g, r) => {
    K.backdrop(g, r, 'dusk'); K.sun(g, 292, 40, 4, '255,200,150', 0.6); K.clouds(g, r, 34, 4, '#ffb080', 0.3); const hy = K.ground(g, r, 0.5, '#8a4630', { air: '#c08060', lit: '#ffb070' }); K.mesa(g, r, 48, hy + 2, 84, 30); K.mesa(g, r, 324, hy + 2, 64, 22);
    const cl = [[176, hy + 2], [166, hy + 12], [152, hy + 26], [144, hy + 44], [112, hy + 66], [70, H]], cr = [[182, hy + 2], [194, hy + 12], [204, hy + 26], [228, hy + 46], [248, hy + 66], [296, H]];   // the fault, opening toward us
    K.glow(g, 180, hy + 56, 150, 'rgba(255,120,40,A)', 0.5); K.poly(g, [...cl, ...cr.slice().reverse()], K.lin(g, 70, 0, 296, 0, [[0, '#2a0c06'], [0.5, '#4a1608'], [1, '#8a3414']]));
    const ml = cl.map(([x, y], i) => [x * 0.6 + cr[i][0] * 0.4, y]), mr = cr.map(([x, y], i) => [x * 0.72 + cl[i][0] * 0.28, y]);
    K.poly(g, [...ml, ...mr.slice().reverse()], K.lin(g, 0, hy, 0, H, [[0, '#ffe08a'], [0.5, '#ff8a28'], [1, '#d8400c']]));   // magma light far below
    K.billow(g, r, 182, hy - 6, 26, 40, '#ffb070', 0.22, 6);
    K.block(g, r, 84, hy + 38, 64, 42, '#585c70', { win: 0.5, roof: 'arc', lit: '#ffb070' }); K.block(g, r, 214, hy + 38, 62, 34, '#4c4e5c', { win: 0.5, roof: 'slope', lit: '#ffb070' });
    for (const x of [164, 181, 198]) { K.line(g, [[x, hy + 22], [x, hy + 60]], '#22242c', 4.5); K.beam(g, x, hy + 44, x, hy + 68, '255,190,110', 1.6); K.glow(g, x, hy + 68, 12, 'rgba(255,220,150,A)', 0.9); }   // strain rods down into the rift
    K.pipe(g, 146, 216, hy + 26, 8, '#9a9aa8'); for (let x = 148; x < 214; x += 11) K.line(g, [[x, hy + 18], [x + 5.5, hy + 10], [x + 11, hy + 18]], '#8a8a98', 1); K.line(g, [[148, hy + 10], [214, hy + 10]], '#b0b0bc', 1.4);
    for (const x of [40, 326]) K.mast(g, x, hy + 20, 52, '#8a8f9a', { arms: true }); K.line(g, [[40, hy - 22], [62, hy - 10], [86, hy - 2]], 'rgba(20,14,12,0.8)', 0.5, true); K.line(g, [[326, hy - 22], [300, hy - 6], [276, hy + 6]], 'rgba(20,14,12,0.8)', 0.5, true);
    K.sparks(g, r, 182, hy + 50, 60, 40, '255,200,120'); K.rocks(g, r, 8, hy + 40, H);
  },
  'Teractor': (g, r) => {
    K.sky(g, [[0, '#1c3a6a'], [0.5, '#6a9ac8'], [0.82, '#f0c8a0'], [1, '#ffe8c0']], 0.7, '#fff0d8'); K.sun(g, 92, 114, 8, '255,230,180'); K.disc(g, 296, 28, 8, 'rgba(255,255,255,0.5)'); K.clouds(g, r, 30, 4, '#ffffff', 0.4);
    K.ridge(g, r, 0.72, 6, '#4a6a84', { lit: '#ffe0c0', depth: 30 });
    for (let i = 0; i < 26; i++) { const x = 8 + i * 13.5 + r() * 4; if (x > 134 && x < 214) continue; K.tower(g, r, x, 137, 7 + r() * 6, 12 + r() * 34 * (1 - Math.abs(x - 180) / 260), { col: '#3e4c68', win: '255,224,170', lit: '#ffd0a0', round: r() < 0.3, dens: 0.5 }); }
    const T = (w, top, bot, c) => { g.fillStyle = K.lin(g, 180 - w, 0, 180 + w, 0, [[0, '#ffe8c8'], [0.25, c], [1, K.hexMix(c, '#000010', 0.6)]]); g.beginPath(); g.moveTo(180 - w, bot); g.quadraticCurveTo(180 - w * 0.8, (top + bot) / 2, 180 - w * 0.25, top); g.lineTo(180 + w * 0.25, top); g.quadraticCurveTo(180 + w * 0.8, (top + bot) / 2, 180 + w, bot); g.fill(); };
    T(42, 72, 138, '#5a76a0'); T(27, 36, 138, '#7a98c4'); T(13, 10, 122, '#a8c2e4');                              // the headquarters: a tapering blade of glass, set back twice
    for (let y = 18; y < 134; y += 4.5) { const w = y < 36 ? 2 + (y - 10) * 0.25 : y < 72 ? 8 + (y - 36) * 0.3 : 22 + (y - 72) * 0.24; for (let x = 180 - w; x < 180 + w; x += 3.6) if (r() < 0.42) { g.fillStyle = `rgba(255,232,186,${0.35 + r() * 0.55})`; g.fillRect(x, y, 1.9, 1.5); } }
    for (const [y, w] of [[72, 13], [36, 6]]) for (const s of [-1, 1]) K.blob(g, r, 180 + s * (w + 5), y + 3, 6, 2.5, '#58b060', 0.3, 6);   // roof gardens on the setbacks
    K.line(g, [[180, 10], [180, -4]], '#e8eef4', 1); K.glow(g, 180, 4, 8, 'rgba(255,90,70,A)', 0.9); K.billow(g, r, 176, 84, 170, 7, '#ffffff', 0.4, 9);
    K.water(g, r, 137, H, '#2a5a8a', { lx: 92, sky: '#ffd8b0', glint: '255,236,200' }); K.poly(g, [[140, 137], [220, 137], [196, H], [164, H]], 'rgba(20,40,80,0.3)');
    K.shuttle(g, 268, 56, 34, -0.6, '#f0f0f4', { flame: 14 }); K.flock(g, r, 96, 56, 7, 4);
  },
  'Terraforming Ganymede': (g, r) => {
    K.backdrop(g, r, 'space'); g.globalAlpha = 0.8; K.planet(g, r, 20, 44, 130, 'jupiter', { light: [0.8, -0.4] }); g.globalAlpha = 1;
    const x = 206, y = 96, R = 62;
    K.sphere(g, x, y, R, (gg) => { gg.fillStyle = '#a09a8e'; gg.fillRect(x - R, y - R, R * 2, R * 2);
      for (let i = 0; i < 12; i++) K.blob(gg, r, x + (r() - 0.5) * R * 1.8, y + (r() - 0.5) * R * 1.8, R * (0.1 + r() * 0.2), R * (0.06 + r() * 0.12), i % 2 ? 'rgba(70,64,58,0.5)' : 'rgba(228,224,216,0.45)', 0.4);
      for (let i = 0; i < 7; i++) { const bx = x + (r() - 0.35) * R * 1.3, by = y + (r() - 0.5) * R * 1.4, s = R * (0.16 + r() * 0.2); K.blob(gg, r, bx, by, s * 1.3, s * 0.95, 'rgba(70,160,80,0.85)', 0.4); K.blob(gg, r, bx, by, s, s * 0.65, '#2a6ac0', 0.35); }   // young seas with green shores
      for (let i = 0; i < 7; i++) K.billow(gg, r, x + (r() - 0.5) * R * 1.6, y + (r() - 0.5) * R * 1.5, R * 0.7, 5, '#ffffff', 0.45, 5);
    }, { light: [0.7, -0.5], atm: '#8ac8ff', night: 0.8 });
    K.orbit(g, x, y, 112, 34, -0.3); K.satellite(g, 306, 38, 14, 0.5); K.beam(g, 298, 44, 252, 74, '255,240,180', 3, 0.5); K.glow(g, 250, 76, 16, 'rgba(255,240,190,A)', 0.6);
  },
  'Tharsis Republic': (g, r) => {
    K.backdrop(g, r, 'mars'); K.sun(g, 92, 36, 5, '255,240,210');
    for (const [x, w, h] of [[84, 220, 44], [262, 260, 62]]) K.poly(g, [[x - w / 2, 122], [x - 16, 122 - h], [x - 6, 125 - h], [x + 8, 124 - h], [x + 16, 122 - h], [x + w / 2, 122]], K.lin(g, x - w / 2, 0, x + w / 2, 0, [[0, '#d09a6a'], [1, '#8a5a40']]));   // the Tharsis shield volcanoes
    K.haze(g, 70, 124, '#f0c890', 0.5); const hy = K.ground(g, r, 0.68, '#8a4a30', { far: false });
    K.dome(g, 180, hy + 14, 72, { h: 0.6, tint: '#d8f0ff', lit: 'rgba(255,220,160,A)', inner: (gg) => { for (let i = 0; i < 11; i++) K.tower(gg, r, 122 + i * 11, hy + 14, 9, 10 + r() * 10 + 22 * (1 - Math.abs(i - 5) / 6), { dens: 0.5 }); } });
    K.dome(g, 86, hy + 12, 26, { tint: '#d8f0ff' }); K.dome(g, 272, hy + 14, 30, { tint: '#d8f0ff' });
    K.line(g, [[180, hy - 29], [180, hy - 60]], '#e0e0e0', 1.2); K.poly(g, [[180, hy - 60], [204, hy - 56], [200, hy - 50], [180, hy - 47]], '#e8602a'); K.poly(g, [[180, hy - 53], [202, hy - 53], [200, hy - 50], [180, hy - 47]], '#f4f0e8');
    K.rover(g, 230, hy + 34, 26); K.figure(g, 120, hy + 38, 20, '#e8e4dc', { arm: true }); K.rocks(g, r, 10, hy + 20, H);
  },
  'Thorgate': (g, r) => {
    K.backdrop(g, r, 'night'); const hy = K.ground(g, r, 0.74, '#2a2434', { air: '#3a3a5a', lit: '#80c0ff' });
    K.glow(g, 180, hy - 40, 150, 'rgba(80,180,255,A)', 0.6); K.block(g, r, 108, hy + 8, 144, 22, '#3a4054', { win: 0.6, winCol: '120,220,255', lit: '#80c0ff' });
    K.tank(g, 138, hy - 6, 84, 84, '#76829a', { ball: true });
    inDisc(g, 180, hy - 52, 40, () => { K.glow(g, 180, hy - 52, 50, 'rgba(150,240,255,A)', 0.9); K.disc(g, 180, hy - 52, 40, 'rgba(210,250,255,0.95)', 3.5); for (let i = -3; i < 4; i++) K.line(g, [[180 + i * 11, hy - 92], [180 + i * 12.5, hy - 12]], 'rgba(20,30,50,0.35)', 0.8); });   // plasma through the equatorial port
    for (const k of [0.55, 0.78, 1]) { g.strokeStyle = `rgba(140,230,255,${0.8 * k})`; g.lineWidth = 1.8; g.beginPath(); g.ellipse(180, hy - 52, 58 * k, 13 * k, 0, 0, 7); g.stroke(); }   // the reactor's field coils
    for (const [x, h] of [[38, 62], [84, 50], [276, 50], [322, 62]]) { K.mast(g, x, hy + 8, h, '#8a8f9a', { arms: true, beacon: '120,220,255' }); K.line(g, [[x, hy + 8 - h * 0.8], [(x + 180) / 2, hy - 30], [180, hy - 46]], 'rgba(150,220,255,0.35)', 0.6, true); }
    K.lightning(g, r, 176, 4, hy - 92, '170,220,255'); K.lights(g, r, 20, 340, hy + 16, 40, '120,220,255'); K.sparks(g, r, 180, hy - 52, 70, 26, '190,240,255');
  },
  'Titan Air-scrapping': (g, r) => {
    K.backdrop(g, r, 'space'); K.planet(g, r, 300, 38, 22, 'saturn', { light: [-1, 0.3] }); K.planet(g, r, 150, 430, 300, 'titan', { light: [0.3, -1] });
    for (let i = 0; i < 5; i++) { g.strokeStyle = `rgba(255,170,70,${0.22 - i * 0.04})`; g.lineWidth = 9; g.beginPath(); g.arc(150, 430, 303 + i * 8, 0, 7); g.stroke(); }   // the deep orange haze
    K.comet(g, r, 262, 104, 190, 0, '255,190,110', 7);                                                    // the wake it cuts through the haze
    K.ship(g, r, 196, 102, 120, { dir: 1 }); K.poly(g, [[252, 98], [276, 86], [276, 120], [252, 108]], K.lin(g, 252, 0, 276, 0, [[0, '#8a909c'], [1, '#e8eaf0']]));
    K.glow(g, 278, 103, 22, 'rgba(255,200,120,A)', 0.9); K.sparks(g, r, 286, 103, 22, 24, '255,220,160');
  },
  'Titan Floating Launch-pad': (g, r) => {
    K.backdrop(g, r, 'venus'); g.globalAlpha = 0.3; K.planet(g, r, 276, 40, 26, 'saturn', { light: [-1, -0.5] }); g.globalAlpha = 1;
    K.clouds(g, r, 60, 4, '#fff0c0', 0.35); K.clouds(g, r, 164, 7, '#8a5220', 0.6);
    for (const x of [100, 260]) { for (const d of [-26, 0, 26]) K.line(g, [[x + d, 74], [x + d * 0.5, 128]], 'rgba(40,30,20,0.7)', 0.6); K.blimp(g, x, 64, 92, '#e8dcc0', { fins: false }); }
    K.poly(g, [[84, 126], [276, 126], [262, 138], [98, 138]], K.lin(g, 0, 126, 0, 138, [[0, '#c0c4cc'], [1, '#3a3e4a']])); K.poly(g, [[130, 138], [230, 138], [200, 152], [160, 152]], '#2a2c36');   // the deck and its keel
    K.lights(g, r, 90, 270, 128, 30, '255,230,170', 1); K.crane(g, 214, 126, 46, -20, '#70747e');
    K.billow(g, r, 180, 124, 60, 12, '#fff4e0', 0.7); K.rocket(g, r, 180, 84, 44, -Math.PI / 2, { flame: 22, stripe: '#e07030' });
  },
  'Titan Shuttles': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 100 }); K.planet(g, r, 264, 50, 56, 'saturn', { light: [-1, 0.2] }); K.planet(g, r, 50, 204, 110, 'titan', { light: [0.9, -0.5] });
    for (let i = 0; i < 4; i++) { g.strokeStyle = `rgba(255,170,70,${0.2 - i * 0.045})`; g.lineWidth = 7; g.beginPath(); g.arc(50, 204, 113 + i * 6, 0, 7); g.stroke(); }
    K.orbit(g, 50, 204, 250, 120, -0.2, 'rgba(255,200,140,0.4)');
    K.shuttle(g, 92, 142, 24, -0.45, '#c8ccd4', { flame: 12 }); K.shuttle(g, 132, 100, 36, -0.45, '#d8dce0', { flame: 16 }); K.shuttle(g, 206, 110, 96, -0.45, '#eceef2', { flame: 34 });
  },
  'Titanium Mine': (g, r) => {
    K.backdrop(g, r, 'dawn'); const hy = K.ground(g, r, 0.5, '#7a4634', { air: '#c8a0a0' });
    for (let i = 0; i < 5; i++) { const k = 1 - i * 0.17;                                                    // the open pit, terrace by terrace
      K.disc(g, 180, 124 + i * 8, 136 * k, K.lin(g, 180 - 136 * k, 0, 180 + 136 * k, 0, [[0, '#2a1c1c'], [0.55, K.mix('#6a4638', '#8a98b0', i * 0.18)], [1, K.mix('#c09078', '#d8e4f4', i * 0.18)]]), 36 * k); }
    K.glow(g, 186, 156, 40, 'rgba(190,220,255,A)', 0.5); K.sparks(g, r, 184, 156, 34, 40, '220,236,255');   // titanium ore catching the light
    K.digger(g, 150, 160, 26, 186, 152); K.rover(g, 252, 136, 18, '#d8a020'); K.rover(g, 96, 128, 14, '#d8a020');
    K.headframe(g, 292, hy + 12, 44); K.block(g, r, 40, hy + 12, 44, 20, '#4a4650', { win: 0.5, roof: 'slope' }); K.stack(g, r, 76, hy + 12, 5, 34, '#4a4038', '#d8c8c0', 24);
    K.tank(g, 22, hy + 12, 14, 18, '#aab4c4'); K.lights(g, r, 60, 300, hy + 16, 24, '255,230,170', 3);
  },
  'Toll Station': (g, r) => {
    K.backdrop(g, r, 'space'); K.nebula(g, r, ['#3a2a7a', '#2a5a8a'], 5, 0.16); K.planet(g, r, 330, 220, 130, 'mars', { light: [-0.6, -0.8] });
    K.station(g, 226, 70, 46, { rot: -0.15, tilt: 0.5 }); K.glow(g, 226, 70, 14, 'rgba(255,220,150,A)', 0.8);
    for (let i = 0; i < 6; i++) { const t = i / 5, x = 190 - t * 150, y = 86 + t * 70, d = 10 + t * 26;       // the buoyed lane the queue must take
      for (const s of [-1, 1]) { K.glow(g, x + s * d * 0.3, y + s * d, 5 + t * 5, i ? 'rgba(90,255,140,A)' : 'rgba(255,70,60,A)', 0.9); K.disc(g, x + s * d * 0.3, y + s * d, 1 + t, '#ffffff'); } }
    K.beam(g, 187, 76, 193, 96, '255,70,60', 1.2, 0.9);
    K.ship(g, r, 150, 104, 34, { rot: -0.42 }); K.ship(g, r, 96, 130, 62, { rot: -0.42 });
  },
  'Towing A Comet': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 110 }); K.planet(g, r, 322, 156, 50, 'mars', { light: [-1, -0.5] });
    K.comet(g, r, 140, 74, 210, 0.3, '190,230,255', 14); K.asteroid(g, r, 140, 74, 30, { ice: true });
    for (const [x, y] of [[236, 84], [222, 126]]) { K.beam(g, 150, 78, x - 14, y - 3, '120,220,255', 1.4, 0.8); K.ship(g, r, x, y, 44, { rot: 0.3 }); }   // two tugs on tractor tethers
    K.sparks(g, r, 120, 66, 50, 40, '220,240,255');
  },
  'Trade Envoys': (g, r) => {
    K.room(g, r, { wall: '#3c2a2c', fy: 138, win: [84, 10, 192, 98], mullions: 1, glow: '#ffc080', round: 48, frame: '#8a6a4a' }, (gg) => { K.backdrop(gg, r, 'space'); K.planet(gg, r, 232, 62, 44, 'jupiter', { light: [-0.8, -0.4] }); K.ship(gg, r, 144, 48, 70); K.planet(gg, r, 122, 86, 7, 'europa'); });
    K.glow(g, 180, 120, 160, 'rgba(255,200,140,A)', 0.32);
    for (const x of [48, 312]) { K.poly(g, [[x - 13, 14], [x + 13, 14], [x + 13, 98], [x, 110], [x - 13, 98]], K.lin(g, 0, 14, 0, 110, [[0, x < 180 ? '#d0443a' : '#3a7ac8'], [1, x < 180 ? '#6a1818' : '#143260']])); K.line(g, [[x - 15, 14], [x + 15, 14]], '#e8c070', 2); }   // each side's banner
    K.poly(g, [[140, 138], [222, 138], [276, H], [86, H]], K.lin(g, 0, 138, 0, H, [[0, '#a8343a'], [1, '#4a1216']])); for (const s of [-1, 1]) K.line(g, [[181 + s * 37, 139], [181 + s * 88, H]], 'rgba(240,200,120,0.6)', 1.5);
    K.people(g, r, 78, 160, 2, 34, '#2a1a20', 0.7); K.people(g, r, 286, 160, 2, 34, '#16223a', 0.7);
    for (const [x, y, c] of [[102, 166, '#c8703a'], [116, 166, '#d8b040'], [108, 157, '#8a5a3a'], [246, 166, '#4a90c0'], [260, 166, '#50a070'], [252, 157, '#8090a8']]) K.block(g, r, x, y, 13, 9, c);   // the goods on offer
    envoy(g, 148, 174, 80, '#a83a34', 1); envoy(g, 214, 174, 80, '#2a5aa0', -1, '#b88860'); K.glow(g, 181, 127, 18, 'rgba(255,236,180,A)', 0.7);
  },
  'Trading Colony': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 120 }); K.planet(g, r, 84, 30, 84, 'gas', { light: [0.8, -0.2] });
    const hy = K.ground(g, r, 0.68, '#6a7a8c', { air: '#2a3a5a', lit: '#e8f6ff' });
    K.dome(g, 96, hy + 8, 30, { lit: 'rgba(255,220,160,A)' }); K.hab(g, 30, hy + 10, 44, 12);
    K.disc(g, 214, hy + 26, 64, '#2a303c', 11); K.lights(g, r, 154, 274, hy + 26, 20, '255,90,70', 16);       // the pad, a freighter just down on it
    K.billow(g, r, 214, hy + 22, 70, 8, '#dfe8f4', 0.35); K.rocket(g, r, 214, hy - 14, 72, -Math.PI / 2, { stripe: '#30a0e0', fin: '#e0a020' });
    K.crane(g, 262, hy + 22, 52, -30, '#d0a030');
    for (const [x, y, c] of [[280, 0, '#e04a30'], [292, 0, '#30a0e0'], [286, -8, '#f0c030'], [306, 0, '#40b070'], [136, 6, '#e04a30'], [148, 6, '#f0c030']]) K.block(g, r, x, hy + 30 + y, 11, 8, c);
    K.rover(g, 168, hy + 40, 24); K.figure(g, 120, hy + 44, 18);
  },
  'Trans-Neptune Probe': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 220, starY: 1 }); K.sun(g, 52, 34, 1.4, '255,250,230', 0.8);          // the Sun, just the brightest star out here
    K.sphere(g, 270, 122, 52, (gg) => { gg.fillStyle = K.lin(gg, 0, 70, 0, 174, [[0, '#4a7af0'], [0.5, '#2a4ac8'], [1, '#1a2a8a']]); gg.fillRect(210, 60, 120, 120);
      for (let i = 0; i < 6; i++) K.billow(gg, r, 270, 84 + i * 14, 110, 3, i % 2 ? '#9ac0ff' : '#10206a', 0.3, 6); K.disc(gg, 252, 132, 9, 'rgba(10,20,80,0.6)', 5); }, { light: [-1, -0.45], atm: '#5a90ff' });
    K.beam(g, 132, 80, 56, 36, '120,220,255', 0.8, 0.25); K.satellite(g, 150, 90, 42, -0.3);
    K.asteroid(g, r, 70, 146, 7, { ice: true }); K.asteroid(g, r, 322, 36, 4, { ice: true });
  },
  'Trees': (g, r) => {
    K.backdrop(g, r, 'day'); K.sun(g, 66, 36, 7, '255,244,200'); K.clouds(g, r, 44, 4);
    K.mesa(g, r, 296, 110, 100, 36, '#a85a3a'); K.mesa(g, r, 40, 110, 70, 22, '#a85a3a'); K.haze(g, 60, 112, '#e8eef0', 0.45);
    const hy = K.ground(g, r, 0.6, '#4a8a3a', { far: false, lit: '#fff0b0' }); K.forest(g, r, hy + 2, 46, 24, 'pine');
    for (const [x, b, h] of [[84, 150, 62], [286, 154, 74]]) { K.disc(g, x + 10, b, h * 0.4, 'rgba(10,30,10,0.3)', 4); oak(g, r, x, b, h, '#3f8a3a'); }
    K.disc(g, 198, 164, 66, 'rgba(10,30,10,0.38)', 8); oak(g, r, 180, 166, 150, '#3a8a34'); K.grass(g, r, hy + 14, H, 240); K.flock(g, r, 262, 36, 6, 4);
    for (let i = 0; i < 14; i++) K.disc(g, 110 + r() * 150, 162 + r() * 14, 1, i % 2 ? '#fff0a0' : '#ffffff');   // flowers in the shade
  },
  'Tropical Resort': (g, r) => {
    K.backdrop(g, r, 'dusk', { stars: 20 }); K.sun(g, 172, 98, 12, '255,200,130'); K.clouds(g, r, 58, 4, '#ff9a80', 0.35);
    K.water(g, r, 106, H, '#3a5a9a', { lx: 172, sky: '#ffb080', n: 110 });
    K.poly(g, [[204, 110], [300, 106], [W, 110], [W, 122], [220, 118]], '#3a3040');                             // the hotel on its spit
    for (const [x, w, h] of [[232, 16, 44], [250, 20, 62], [272, 16, 50], [292, 14, 30]]) K.tower(g, r, x, 112, w, h, { round: true, dens: 0.75, col: '#3a3450' }); K.dome(g, 316, 112, 22, { lit: 'rgba(255,220,160,A)' });
    for (const x of [60, 92, 122]) { K.line(g, [[x - 8, 122], [x - 8, 110]], '#2a1c14', 1); K.line(g, [[x + 8, 122], [x + 8, 110]], '#2a1c14', 1); K.poly(g, [[x - 13, 112], [x, 98], [x + 13, 112]], '#4a3020'); g.fillStyle = 'rgba(255,214,150,0.9)'; g.fillRect(x - 3, 113, 6, 3); }   // huts on stilts
    K.ridge(g, r, 0.9, 7, '#c89868', { lit: '#fff0c0', rough: 0.6 }); K.people(g, r, 196, 166, 3, 13, '#2a1a1c');
    K.tree(g, r, 66, 172, 150, 'palm', '#14301c'); K.tree(g, r, 296, 174, 104, 'palm', '#183a22'); K.tree(g, r, 30, 168, 90, 'palm', '#102818');
  },
  'Tundra Farming': (g, r) => {
    K.backdrop(g, r, 'ice'); K.ridge(g, r, 0.52, 30, '#e4eef6', { lit: '#ffffff', dark: '#6a84a4', rough: 1.5, depth: 50 });
    const hy = 108; g.fillStyle = K.lin(g, 0, hy, 0, H, [[0, '#dfeaf2'], [1, '#9ab0c4']]); g.fillRect(0, hy, W, H - hy);
    K.crops(g, r, hy, H, '#5a9a4a', 170, 18); K.greenhouse(g, 40, hy + 6, 90, 18); K.hab(g, 250, hy + 6, 56, 14); K.tank(g, 312, hy + 6, 12, 20);
    K.rover(g, 196, 156, 54, '#d8602a', { beam: true }); K.figure(g, 132, 160, 24, '#e8e4dc');
    K.snow(g, r, 70);
  },
  'UNMI Contractor': (g, r) => {
    K.backdrop(g, r, 'mars'); K.sun(g, 300, 30, 5, '255,236,200'); K.clouds(g, r, 30, 4, '#ffd8b8', 0.3); K.ridge(g, r, 0.7, 12, '#a86a4c', { lit: '#ffd0a0', depth: 20 });
    const hy = K.ground(g, r, 0.74, '#8a4a30'); K.mesa(g, r, 318, hy + 2, 60, 24); K.mesa(g, r, 36, hy + 2, 50, 16);
    K.billow(g, r, 170, hy + 24, 150, 8, '#f0c098', 0.35, 10);
    K.hab(g, 244, hy + 16, 62, 22, '#c8ced8', { stripe: '#3a8ad8' });                                             // the module already standing, and the one being set down beside it
    const bx = 216, by = hy + 26, h = 116, top = by - h, tip = 96, cx = 132;                                      // the contractor's crane: lattice mast, jib out over the load, counterweight
    for (const dx of [-5, 5]) K.line(g, [[bx + dx, by], [bx + dx, top]], '#e0b030', 1.6);
    for (let y = by; y > top + 6; y -= 10) K.line(g, [[bx - 5, y], [bx + 5, y - 10], [bx - 5, y - 10]], '#b88a20', 0.8);
    K.line(g, [[bx + 34, top + 3], [bx, top], [tip, top + 3]], '#e0b030', 2.6); K.line(g, [[bx + 34, top + 3], [bx, top - 18], [tip, top + 3]], '#b88a20', 0.9); K.line(g, [[bx, top], [bx, top - 18]], '#e0b030', 1.6);
    for (let x = tip + 12; x < bx - 8; x += 14) K.line(g, [[x, top + 2.5], [x + 7, top + 2 - 18 * (x + 7 - tip) / (bx - tip) * 0.9]], '#b88a20', 0.6);
    g.fillStyle = '#5a5e6a'; g.fillRect(bx + 26, top + 3, 14, 10); g.fillStyle = '#e8eaf0'; g.fillRect(bx - 8, top + 3, 16, 10); g.fillStyle = '#80d0ff'; g.fillRect(bx - 6, top + 5, 7, 5);
    g.fillStyle = '#3a3c46'; g.fillRect(bx - 13, by - 4, 26, 5);
    const mw = 100, mx = cx - mw / 2, mb = by - 24;                                                               // the load on its slings
    g.fillStyle = '#3a3c46'; g.fillRect(cx - 4, top + 3, 8, 4); K.line(g, [[cx, top + 6], [cx, mb - 50]], '#22242a', 1); for (const dx of [-36, 36]) K.line(g, [[cx, mb - 50], [cx + dx, mb - 32]], '#22242a', 0.9);
    K.disc(g, cx, by + 6, 52, 'rgba(40,14,8,0.35)', 6); K.hab(g, mx, mb, mw, 30, '#e4e8ee', { stripe: '#3a8ad8' });
    K.figure(g, 58, by + 8, 30, '#f0d8a0', { pose: 'work' }); K.figure(g, 196, by + 10, 30, '#e8e4dc', { arm: true, dir: -1 }); K.rover(g, 268, hy + 36, 30, '#e8e8f0');
    K.line(g, [[330, hy + 16], [330, hy - 24]], '#d8d8d8', 1); K.poly(g, [[330, hy - 24], [312, hy - 21], [330, hy - 14]], '#5aa8e8'); K.rocks(g, r, 7, hy + 38, H);
  },
  'Underground City': (g, r) => {
    K.backdrop(g, r, 'mars'); K.ridge(g, r, 0.2, 3, '#8a4a30', { dark: '#140c12', depth: 130, rim: 'rgba(255,200,140,0.5)' });
    for (let i = 0; i < 5; i++) K.line(g, K.ridgePts(r, 0.3 + i * 0.16, 5), 'rgba(0,0,0,0.22)', 1.5, true);   // rock strata
    for (const x of [112, 250]) { g.fillStyle = '#0a080e'; g.fillRect(x - 4, 36, 8, 44); K.beam(g, x, 40, x, 76, '255,214,150', 1, 0.7); K.dome(g, x, 38, 15, { lit: 'rgba(255,220,160,A)' }); }
    g.save(); g.beginPath(); g.ellipse(180, 120, 138, 50, 0, 0, 7); g.clip();                                 // the cavern and the city inside it
    g.fillStyle = K.rad(g, 180, 156, 10, 180, 120, 150, [[0, '#ffcf90'], [0.45, '#6a4658'], [1, '#1a1626']]); g.fillRect(0, 60, W, 120);
    for (let i = 0; i < 17; i++) K.tower(g, r, 62 + i * 14, 154, 10, 12 + r() * 14 + 34 * (1 - Math.abs(i - 8) / 9), { dens: 0.6, round: i % 4 === 1, spire: i === 8 ? 8 : 0 });
    g.fillStyle = '#120e16'; g.fillRect(0, 154, W, 30); K.train(g, 40, 320, 157, 150, 44); K.lights(g, r, 60, 300, 160, 50);
    for (const x of [110, 180, 250]) K.glow(g, x, 74, 26, 'rgba(255,240,200,A)', 0.6); g.restore();
    g.strokeStyle = 'rgba(255,200,150,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(180, 120, 138, 50, 0, 0, 7); g.stroke();
  },
  'Underground Detonations': (g, r) => {
    K.backdrop(g, r, 'dusk'); const hy = K.ground(g, r, 0.56, '#4a2420', { air: '#8a5050' }); K.headframe(g, 54, hy + 10, 36); K.block(g, r, 76, hy + 10, 26, 10, '#3a3440', { win: 0.5 });
    for (const [x, s] of [[116, 0.45], [284, 0.5]]) { K.glow(g, x, hy + 14, 60 * s, 'rgba(255,120,40,A)', 0.7); K.billow(g, r, x, hy - 12, 26 * s, 64 * s, '#3a2a2c', 0.7, 8); K.fire(g, r, x - 8 * s, hy + 14, 16 * s, 34 * s, 8); }   // earlier charges, further off
    const x = 184, y = hy + 46; K.glow(g, x, y, 150, 'rgba(255,110,40,A)', 0.55);
    K.disc(g, x, y + 2, 108, K.rad(g, x, y, 4, x, y, 108, [[0, '#ffb060'], [0.3, '#8a3a22'], [1, 'rgba(74,36,32,0)']]), 27);   // the ground heaves over the buried charge
    for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 + r() * 0.3, c = Math.cos(a), s = Math.sin(a) * 0.27, L = 60 + r() * 46, p = [[x + c * 6, y + s * 6], [x + c * L * 0.5 + (r() - 0.5) * 10, y + s * L * 0.5 + (r() - 0.5) * 3], [x + c * L, y + s * L]];
      K.line(g, p, 'rgba(255,130,40,0.35)', 5); K.line(g, p, 'rgba(255,225,150,0.95)', 1.4); }
    K.billow(g, r, x, y - 64, 60, 90, '#2e2224', 0.6, 12);
    for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.2 + (r() - 0.5) * 0.1, L = 60 + r() * 50, ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L; K.poly(g, [[x - 6 + i, y], [x + 2 + i, y], [ex + 7, ey], [ex - 7, ey]], K.lin(g, 0, y, 0, y - L, [[0, 'rgba(255,220,140,0.4)'], [1, 'rgba(255,160,60,0)']])); }   // light bursting up through the cracks
    K.fire(g, r, x - 20, y, 40, 70); K.blast(g, r, x, y - 4, 16);
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 2.2, d = 40 + r() * 60, c = Math.cos(a), s = Math.sin(a) * 0.9; K.line(g, [[x + c * d * 0.6, y + s * d * 0.6], [x + c * d, y + s * d]], 'rgba(255,170,90,0.35)', 1); K.blob(g, r, x + c * d, y + s * d, 2 + r() * 3, 2 + r() * 2, '#1c1012', 0.3, 6); }   // flung rock
    K.sparks(g, r, x, y - 30, 70, 40, '255,190,120'); K.rover(g, 304, 172, 30, '#c8ccd0'); K.figure(g, 278, 174, 22, '#e8e4dc', { dir: -1, arm: true });
  },
  'United Nations Mars Initiative': (g, r) => {
    K.backdrop(g, r, 'dawn'); K.glow(g, 290, 28, 9, 'rgba(150,200,255,A)', 0.8); K.disc(g, 290, 28, 1.6, '#cfe6ff');   // Earth, watching
    const hy = K.ground(g, r, 0.7, '#8a4a30', { air: '#d0a0a0' }); K.disc(g, 180, hy + 30, 160, '#4a8a4a', 17); K.disc(g, 180, hy + 34, 56, '#5a90c0', 6);
    K.tower(g, r, 200, hy + 14, 36, 92, { col: '#7a98b8', win: '235,245,255', lit: '#ffffff', dens: 0.85 });                  // the secretariat slab and the assembly dome
    K.block(g, r, 92, hy + 14, 150, 12, '#d8dce4', { lit: '#ffffff', win: 0.6, winCol: '60,100,150' });
    g.fillStyle = K.lin(g, 104, 0, 196, 0, [[0, '#ffffff'], [0.5, '#d0d6e0'], [1, '#7a8498']]); g.beginPath(); g.ellipse(150, hy + 2, 44, 28, 0, Math.PI, 0); g.fill();
    ['#e04a30', '#f0c030', '#40b070', '#30a0e0', '#f4f0e8', '#e07030', '#9a50c0', '#30c0c0', '#e04090'].forEach((c, i) => { const x = 72 + i * 27; K.line(g, [[x, hy + 30], [x, hy + 4]], '#e8e8e8', 0.8); K.poly(g, [[x, hy + 4], [x + 11, hy + 6], [x, hy + 11]], c); });
    K.people(g, r, 180, hy + 44, 7, 12, '#1a1418', 1.6);
  },
  'Urban Decomposers': (g, r) => {
    K.backdrop(g, r, 'day'); K.clouds(g, r, 26, 3); const hy = K.ground(g, r, 0.54, '#5a7a4a', { air: '#b0c0c0' });
    for (let i = 0; i < 15; i++) K.tower(g, r, 36 + i * 20, hy + 4, 10 + r() * 6, 14 + r() * 36, { col: '#5a647a', win: '230,240,255', lit: '#ffffff' }); K.dome(g, 180, hy + 4, 160, { h: 0.4 }); K.haze(g, 30, hy + 8, '#e8eef0', 0.35);
    K.ridge(g, r, 0.78, 14, '#3a2c20', { lit: '#a0c060', rough: 1.6 });                                         // the city's waste heap, going green
    for (let i = 0; i < 14; i++) K.blob(g, r, r() * W, 146 + r() * 30, 4 + r() * 8, 2 + r() * 4, ['#7a5a40', '#8a8a90', '#5a4a3a', '#a0623a'][i % 4], 0.4, 6);
    K.cells(g, r, 110, 170, 70, 26, '#80e070', 'round', 3); K.grass(g, r, 138, H, 110, '#6ac04a'); K.billow(g, r, 96, 118, 30, 36, '#ffffff', 0.22);
    K.line(g, [[268, 138], [306, 172]], '#2a2c34', 7); K.disc(g, 236, 106, 48, '#d8dce4');                     // under the glass: the microbes at work
    inDisc(g, 236, 106, 43, () => { g.fillStyle = '#0c2a1c'; g.fillRect(190, 60, 92, 92); K.cells(g, r, 236, 106, 42, 16, '#80f090', 'rod', 7); K.cells(g, r, 236, 106, 40, 8, '#f0d060', 'round', 7); K.glow(g, 222, 90, 40, 'rgba(255,255,255,A)', 0.25); });
  },
  'Urbanized Area': (g, r) => {
    K.backdrop(g, r, 'dusk'); K.clouds(g, r, 40, 4, '#ffb890', 0.3); const hy = K.ground(g, r, 0.54, '#2a2238', { air: '#6a4a6a', lit: '#ffb080' });
    for (let i = 0; i < 13; i++) { const xb = -240 + i * 70; K.line(g, [[180 + (xb - 180) * 0.06, hy + 3], [xb, H]], 'rgba(255,190,110,0.3)', 1.4); }   // avenues running out to the neighbours
    for (let j = 0; j < 6; j++) K.lights(g, r, 0, W, hy + 8 + j * j * 3.2, 50 + j * 14, j % 2 ? '150,220,255' : '255,214,150', 2 + j);
    for (const [x, R] of [[52, 36], [310, 32]]) K.dome(g, x, hy + 6, R, { lit: 'rgba(255,200,140,A)', inner: (gg) => { for (let i = 0; i < 7; i++) K.tower(gg, r, x - R + 6 + i * R * 0.26, hy + 6, 7, 8 + r() * R * 0.5, { dens: 0.6 }); } });
    K.glow(g, 180, hy - 10, 110, 'rgba(255,190,120,A)', 0.35);
    for (let i = 0; i < 16; i++) K.tower(g, r, 100 + i * 10 + r() * 3, hy + 22, 9 + r() * 5, 16 + r() * 16 + 46 * (1 - Math.abs(i - 7.5) / 9), { dens: 0.65, win: i % 3 ? '255,214,150' : '150,220,255', round: i % 5 === 2, spire: i === 8 ? 12 : 0 });
    K.train(g, 0, W, hy + 30, 236, 54);
  },
  'Valley Trust': (g, r) => {
    K.backdrop(g, r, 'day'); K.sun(g, 284, 40, 8, '255,240,200'); K.clouds(g, r, 26, 3);
    K.ridge(g, r, 0.44, 30, '#6a8aa4', { lit: '#ffffff', rough: 1.4, depth: 40 }); K.ridge(g, r, 0.54, 12, '#4a7a54', { lit: '#fff0b0' });
    const hy = K.ground(g, r, 0.62, '#5a9a4a', { far: false, lit: '#fff0b0' }); K.forest(g, r, hy, 26, 14, 'round', '#2f7a34');
    K.disc(g, 184, 146, 116, 'rgba(10,30,10,0.35)', 32);                                                        // the ring campus: glass wall, white roof, a garden court
    K.disc(g, 180, 142, 110, '#3a5a7a', 30); g.fillStyle = K.lin(g, 70, 0, 290, 0, [[0, '#cfe6f4'], [0.5, '#5a8ab0'], [1, '#2a4a6a']]); g.fillRect(70, 128, 220, 14);
    K.disc(g, 180, 128, 110, K.lin(g, 70, 0, 290, 0, [[0, '#ffffff'], [1, '#a8b0bc']]), 30); K.disc(g, 180, 128, 84, '#2a4a6a', 22); K.disc(g, 180, 131, 80, '#4a9a4a', 19);
    for (let i = 0; i < 24; i++) { const x = 76 + i * 9; g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x, 131 + 28 * Math.sqrt(Math.max(0, 1 - ((x - 180) / 110) ** 2)) - 1, 1, 11); }
    for (const [x, y, h] of [[150, 136, 16], [176, 142, 20], [204, 134, 15], [224, 140, 14]]) K.tree(g, r, x, y, h, 'round'); K.disc(g, 190, 128, 9, '#7ac0e8', 3);
    K.dish(g, 316, hy + 14, 16, -1.1); K.people(g, r, 110, 174, 3, 10, '#1a2418', 1.4);
  },
  'Vesta Shipyard': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 140 }); K.planet(g, r, 318, 30, 9, 'jupiter'); K.asteroid(g, r, 50, 176, 110);
    K.line(g, [[110, 150], [140, 118]], '#6a707c', 2); K.lights(g, r, 60, 130, 140, 14, '255,214,150', 10);
    for (const y of [56, 122]) K.line(g, [[108, y], [304, y]], '#8a909c', 2.4);                                 // the dock truss around the hull on the slip
    for (let x = 108; x <= 304; x += 28) { K.line(g, [[x, 56], [x, 122]], 'rgba(138,144,156,0.55)', 1); if (x < 304) K.line(g, [[x, 56], [x + 28, 66]], 'rgba(138,144,156,0.5)', 0.7), K.line(g, [[x, 122], [x + 28, 112]], 'rgba(138,144,156,0.5)', 0.7); }
    K.ship(g, r, 200, 90, 150); for (let i = 0; i < 5; i++) K.line(g, [[268 + i * 7, 78 + i * 2], [268 + i * 7, 102 - i * 2]], '#c8ccd4', 1);   // bare ribs at the unfinished bow
    K.line(g, [[262, 78], [300, 88], [262, 102]], '#c8ccd4', 1);
    for (const [x, y] of [[158, 76], [236, 100], [286, 82]]) { K.glow(g, x, y, 12, 'rgba(160,220,255,A)', 1); K.sparks(g, r, x, y, 12, 14, '200,235,255'); }
    for (const [x, y] of [[140, 40], [250, 140]]) { K.disc(g, x, y, 4, '#d8a020'); K.disc(g, x + 1, y - 1, 1.5, '#80e0ff'); }
  },
  'Viral Enhancers': (g, r) => {
    g.fillStyle = K.lin(g, 0, 0, 0, H, [[0, '#0a1430'], [1, '#0c3a30']]); g.fillRect(0, 0, W, H); K.cells(g, r, 180, 70, 190, 12, '#5080d0', 'virus', 5);
    K.blob(g, r, 180, 222, 210, 88, '#1f6a34', 0.05, 16); K.blob(g, r, 180, 228, 200, 84, '#3a9a4a', 0.05, 16);     // a plant cell, about to be improved
    for (let i = 0; i < 9; i++) K.disc(g, 50 + i * 33 + r() * 8, 160 + r() * 14, 9, i % 2 ? '#7ad060' : '#5ab850', 5);
    const x = 180, y = 54, hex = [0, 1, 2, 3, 4, 5].map((i) => [x + Math.sin(i * Math.PI / 3) * 26, y - Math.cos(i * Math.PI / 3) * 30]);
    K.glow(g, x, y + 80, 44, 'rgba(210,160,255,A)', 0.7); g.save(); g.translate(x, y + 78); g.rotate(Math.PI / 2); K.helix(g, 0, 70, 0, 6, '#e0b0ff', '#80f0c0', 3); g.restore();   // its payload goes in
    for (const s of [-1, 1]) for (const k of [1, 2, 3]) K.line(g, [[x + s * 6, y + 74], [x + s * (12 + k * 12), y + 56 + k * 3], [x + s * (18 + k * 17), y + 86 - k]], '#d8b0ff', 1.5);
    g.fillStyle = K.lin(g, x - 5, 0, x + 5, 0, [[0, '#e8d0ff'], [1, '#6a3aa0']]); g.fillRect(x - 5, y + 28, 10, 46); g.fillRect(x - 12, y + 72, 24, 5);
    for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(40,10,70,0.4)'; g.fillRect(x - 5, y + 32 + i * 6, 10, 1.5); }
    K.poly(g, hex, K.lin(g, x - 26, y - 30, x + 26, y + 30, [[0, '#f0d8ff'], [0.5, '#a868e0'], [1, '#4a2080']]), 'rgba(255,255,255,0.7)', 0.8);
    for (const i of [0, 2, 4]) K.line(g, [hex[i], [x, y]], 'rgba(255,255,255,0.35)', 0.7);
  },
  'Virus': (g, r) => {
    g.fillStyle = K.rad(g, 180, 70, 10, 180, 90, 230, [[0, '#6a1826'], [0.6, '#2a0a14'], [1, '#0a0406']]); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) K.glow(g, r() * W, r() * 130, 10 + r() * 14, 'rgba(255,90,90,A)', 0.18);                 // more of them, out of focus
    K.ridge(g, r, 0.86, 5, '#140808', { rim: 'rgba(255,110,90,0.35)' }); for (let i = 0; i < 9; i++) K.tree(g, r, 30 + i * 38 + r() * 14, 158 + r() * 6, 26 + r() * 22, 'dead');
    K.beast(g, r, 248, 166, 30, '#1c0c0c', { graze: true, fat: 0.3, neck: 0.4 });
    virion(g, r, 84, 52, 15, '#b03048'); virion(g, r, 292, 96, 19, '#b83a40'); virion(g, r, 262, 30, 9, '#a02a48'); virion(g, r, 124, 122, 8, '#a02a48');
    K.glow(g, 180, 76, 70, 'rgba(255,80,80,A)', 0.4); virion(g, r, 180, 76, 38, '#d8404a');
  },
  'Vitor': (g, r) => {
    K.room(g, r, { wall: '#1e1612', fy: 136, glow: '#ffc060' });
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = 180 + s * (110 + i * 16); g.fillStyle = K.lin(g, x - 8, 0, x + 8, 0, [[0, '#8a1c24'], [0.5, '#c8343a'], [1, '#4a0c12']]); g.fillRect(x - 8, 0, 16, 136 + i * 3); }   // stage curtains
    for (const x0 of [70, 180, 290]) K.poly(g, [[x0 - 5, 0], [x0 + 5, 0], [214, 136], [146, 136]], 'rgba(255,230,160,0.09)');
    K.screen(g, r, 92, 44, 46, 32, 'chart', '255,200,90'); K.screen(g, r, 222, 44, 46, 32, 'bars', '255,200,90'); K.glow(g, 180, 82, 60, 'rgba(255,220,130,A)', 0.7);
    K.poly(g, [[163, 112], [197, 112], [206, 142], [154, 142]], K.lin(g, 154, 0, 206, 0, [[0, '#6a6470'], [1, '#1c1a22']]));
    g.strokeStyle = '#e8b030'; g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.arc(180 + s * 19, 74, 9, s > 0 ? -1.4 : 1.74, s > 0 ? 1.4 : 4.54); g.stroke(); }   // the award cup
    g.fillStyle = K.lin(g, 160, 0, 200, 0, [[0, '#fff2a8'], [0.45, '#e8b030'], [1, '#7a4c0c']]); g.beginPath(); g.moveTo(159, 60); g.lineTo(201, 60); g.quadraticCurveTo(200, 92, 184, 96); g.lineTo(184, 105); g.lineTo(196, 112); g.lineTo(164, 112); g.lineTo(176, 105); g.lineTo(176, 96); g.quadraticCurveTo(160, 92, 159, 60); g.fill();
    K.disc(g, 180, 60, 21, '#9a6814', 3.5); K.line(g, [[167, 66], [169, 86]], 'rgba(255,255,255,0.7)', 2.5); K.sparks(g, r, 180, 70, 44, 22, '255,240,180');
    K.coins(g, 138, 142, 4, 7); K.coins(g, 224, 142, 6, 7); K.people(g, r, 180, 186, 9, 40, '#0a0806', 0.95);
  },
  'Warp Drive': (g, r) => {
    g.fillStyle = '#03040c'; g.fillRect(0, 0, W, H); const vx = 262, vy = 62, rot = -0.26, ax = Math.cos(rot), ay = Math.sin(rot);
    for (let i = 0; i < 170; i++) { const a = r() * 7, c = Math.cos(a), s = Math.sin(a) * 0.75, d0 = 8 + r() * 70, d1 = d0 * (1.7 + r() * 3.5); K.line(g, [[vx + c * d0, vy + s * d0], [vx + c * d1, vy + s * d1]], `rgba(${r() < 0.5 ? '140,190,255' : '225,205,255'},${0.15 + r() * 0.6})`, 0.4 + r() * 1.3); }   // starlight smeared into a tunnel
    K.glow(g, vx, vy, 70, 'rgba(200,225,255,A)', 0.95); K.disc(g, vx, vy, 4, '#ffffff');
    const ring = (t, R, a0, a1) => { for (const [w, al] of [[6, 0.2], [2, 0.95]]) { g.strokeStyle = `rgba(120,230,255,${al})`; g.lineWidth = w; g.beginPath(); g.ellipse(150 + ax * t, 108 + ay * t, R * 0.3, R, rot, a0, a1); g.stroke(); } };
    ring(-22, 34, -Math.PI / 2, Math.PI / 2); ring(26, 28, -Math.PI / 2, Math.PI / 2);                                // the field rings: far halves, the ship, near halves
    K.ship(g, r, 150, 108, 130, { rot }); ring(-22, 34, Math.PI / 2, Math.PI * 1.5); ring(26, 28, Math.PI / 2, Math.PI * 1.5);
    K.glow(g, 150, 108, 60, 'rgba(120,220,255,A)', 0.25);
  },
  'Water Import From Europa': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 100 }); K.planet(g, r, 262, 66, 100, 'jupiter', { light: [-0.8, -0.5] });
    const hy = K.ground(g, r, 0.66, '#b4c8de', { air: '#5a6a8a', lit: '#ffffff' });
    for (let i = 0; i < 8; i++) { const x = r() * W; K.line(g, [[x, hy + 3], [x + (r() - 0.5) * 80, hy + 24], [x + (r() - 0.5) * 200, H]], 'rgba(150,84,64,0.4)', 0.8 + r() * 1.5, true); }   // Europa's rusty cracks
    K.billow(g, r, 98, hy - 34, 22, 60, '#e8f6ff', 0.4); K.headframe(g, 92, hy + 18, 52, '#5a6470'); K.glow(g, 94, hy + 18, 18, 'rgba(120,220,255,A)', 0.9); K.pipe(g, 100, 168, hy + 20, 4, '#a8b4c0');
    for (const x of [176, 250]) K.line(g, [[x + 6, hy + 14], [x - 6, hy + 30]], '#3a404c', 2), K.line(g, [[x + 16, hy + 14], [x + 28, hy + 30]], '#3a404c', 2);   // the tanker lander, filling up
    K.poly(g, [[208, hy - 24], [219, hy - 46], [230, hy - 24]], K.lin(g, 208, 0, 230, 0, [[0, '#f0f2f6'], [1, '#6a7080']])); K.disc(g, 219, hy - 30, 3, '#80e0ff');
    for (const x of [166, 202, 238]) K.tank(g, x, hy + 16, 36, 36, '#d4e0ee', { ball: true, mark: 'rgba(90,170,255,0.85)' });
    g.fillStyle = '#4a505e'; g.fillRect(166, hy + 14, 108, 5); K.figure(g, 136, hy + 44, 22); K.lights(g, r, 160, 280, hy + 34, 14, '120,220,255', 2);
  },
  'Water Splitting Plant': (g, r) => {
    K.sky(g, [[0, '#2a4a7a'], [0.6, '#8ab0c8'], [1, '#f0d8c0']], 0.6, '#ffffff'); K.clouds(g, r, 36, 3, '#ffffff', 0.35);
    K.ground(g, r, 0.66, '#7a4a38', { air: '#b0a0a0' }); K.water(g, r, 140, H, '#2a6a8a', { lx: 180, sky: '#cfe6f4', all: true });
    for (const [x, c, tx] of [[124, '#50a8ff', 56], [200, '#ffe08a', 274]]) {                                           // the two electrolysis cells: oxygen one side, hydrogen the other
      K.line(g, [[x + 18, 58], [x + 18, 44], [tx + 15, 44], [tx + 15, 100]], '#8a909c', 2.5); K.tank(g, tx, 138, 30, 30, '#c8d4e0', { ball: true, mark: K.rgba(c, 0.9) });
      K.line(g, [[x + 18, 132], [x + 18, 80]], '#22242c', 3); K.glow(g, x + 18, 96, 24, K.rgba(c, 1).replace(',1)', ',A)'), 0.8);
      g.fillStyle = K.lin(g, x, 0, x + 36, 0, [[0, K.rgba(c, 0.6)], [0.5, K.rgba(c, 0.22)], [1, K.rgba(c, 0.55)]]); g.beginPath(); g.roundRect(x, 56, 36, 78, [18, 18, 2, 2]); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 0.9; g.stroke();
      for (let i = 0; i < 30; i++) K.disc(g, x + 5 + r() * 26, 64 + r() * 66, 0.6 + r() * 2, 'rgba(255,255,255,0.75)'); K.line(g, [[x + 6, 70], [x + 6, 120]], 'rgba(255,255,255,0.5)', 2);
    }
    K.block(g, r, 84, 146, 192, 13, '#4a4e5c', { win: 0.4, winCol: '120,220,255' }); K.beam(g, 160, 124, 200, 124, '170,225,255', 1.2);
    K.pipe(g, 150, 210, 160, 3, '#a8a090'); K.mast(g, 322, 122, 44, '#8a8f9a', { arms: true });
  },
  'Wave Power': (g, r) => {
    K.sky(g, [[0, '#24364e'], [0.55, '#6f8fa6'], [1, '#f0dcb8']], 0.42, '#fff0d0'); K.sun(g, 252, 60, 7, '255,236,200', 0.9); K.clouds(g, r, 26, 6, '#34445a', 0.5); K.clouds(g, r, 56, 3, '#ffe4c8', 0.3);
    K.poly(g, [[0, 78], [44, 74], [84, 82], [100, 90], [0, 92]], '#2a3038'); K.block(g, r, 24, 78, 28, 12, '#4a5062', { win: 0.6 }); K.mast(g, 60, 78, 26);
    for (let i = 0; i < 5; i++) {
      const pts = K.ridge(g, r, 0.46 + i * 0.12, 5 + i * 4, K.hexMix('#62a6b6', '#0e3454', i / 4), { lit: '#fff0d0', rim: 'rgba(245,252,255,0.2)', rimW: 0.6 + i * 0.25, rough: 1.4, depth: 44 });
      if (i === 0) K.sparks(g, r, 252, 96, 40, 40, '255,240,200');
      if (i === 2) for (let x = 70; x < 270; x += 42) {                                                                 // the hinged tube rides the swell, flexing at each joint
        const y0 = K.ridgeY(pts, x) - 3, y1 = K.ridgeY(pts, x + 36) - 3; K.line(g, [[x, y0], [x + 36, y1]], '#6a1410', 14); K.line(g, [[x, y0 - 1.5], [x + 36, y1 - 1.5]], '#e04a2c', 10); K.line(g, [[x + 2, y0 - 5], [x + 34, y1 - 5]], 'rgba(255,214,180,0.8)', 2);
        K.line(g, [[x + 18, (y0 + y1) / 2 - 7], [x + 18, (y0 + y1) / 2 + 5]], '#f0c030', 3); K.glow(g, x + 18, (y0 + y1) / 2 - 9, 7, 'rgba(255,230,120,A)', 0.9); K.disc(g, x + 18, (y0 + y1) / 2 - 9, 1.3, '#ffffff'); }
    }
    K.sparks(g, r, 180, 150, 150, 70, '240,250,255'); K.rain(g, r, 36, '230,240,255', 0.5, 7);
  },
  'Windmills': (g, r) => {
    K.backdrop(g, r, 'mars'); for (let i = 0; i < 7; i++) { const x = r() * W - 40, y = 16 + r() * 60; K.line(g, [[x, y], [x + 70, y - 5], [x + 150, y + 2]], 'rgba(255,244,228,0.22)', 2 + r() * 4, true); }   // thin wind-drawn cloud
    const far = K.ridge(g, r, 0.6, 18, '#a8684a', { lit: '#ffe0b0' }); for (const x of [36, 70, 290, 326]) K.turbine(g, x, K.ridgeY(far, x) + 2, 30, r() * 2, '#f0e4d8');
    const pts = K.ridge(g, r, 0.8, 12, '#7a3e28', { lit: '#ffc890', rim: 'rgba(255,200,150,0.4)' });
    K.turbine(g, 104, K.ridgeY(pts, 104) + 2, 66, 1.3); K.turbine(g, 268, K.ridgeY(pts, 268) + 2, 76, 0.1); K.turbine(g, 186, K.ridgeY(pts, 186) + 3, 112, 0.6);
    K.block(g, r, 204, K.ridgeY(pts, 214) + 4, 22, 10, '#4a4650', { win: 0.5 }); for (let i = 0; i < 6; i++) K.blob(g, r, r() * W, 156 + r() * 20, 10 + r() * 14, 3, 'rgba(110,140,70,0.4)');
    K.rocks(g, r, 10, 150, H); K.billow(g, r, 60, 150, 120, 10, '#f0c8a0', 0.3);
  },
  'Worms': (g, r) => {
    K.backdrop(g, r, 'day'); K.ridge(g, r, 0.2, 3, '#5a3a22', { dark: '#1c100a', depth: 150, rim: '#5aa040', rimW: 4 }); K.grass(g, r, 32, 40, 160);
    for (const x of [64, 196, 304]) for (let i = 0; i < 4; i++) K.line(g, [[x, 38], [x + (i - 1.5) * 8, 58 + r() * 10], [x + (i - 1.5) * 22 + r() * 8, 76 + r() * 26]], 'rgba(230,210,170,0.5)', 1, true);   // roots
    for (let i = 0; i < 16; i++) K.blob(g, r, r() * W, 60 + r() * 120, 3 + r() * 6, 2 + r() * 4, K.mix('#7a6a5a', '#2a1c14', r()), 0.3, 6);
    const P = (t) => [66 + t * 226, 112 + Math.sin(t * 7.2 + 0.4) * 34];
    for (let i = 0; i <= 40; i++) K.disc(g, ...P(i / 40 * 0.9), 15, 'rgba(12,6,3,0.5)');                                 // its burrow, then the worm, segment by segment
    for (let i = 0; i <= 110; i++) { const t = 0.12 + i / 110 * 0.86, [x, y] = P(t), k = Math.min(1, i / 8, (110 - i) / 14), sad = t > 0.66 && t < 0.76, R = (sad ? 11.5 : 9.5) * (0.35 + 0.65 * k);
      K.disc(g, x, y, R, sad ? '#f0b4a0' : i % 4 ? '#d87f78' : '#b8605c'); K.disc(g, x - 1, y - R * 0.45, R * 0.5, 'rgba(255,225,215,0.35)', R * 0.3); }
    K.cells(g, r, 300, 150, 30, 8, '#a0e080', 'round', 2); K.cells(g, r, 60, 150, 26, 7, '#a0e080', 'rod', 2);
  },
  'Zeppelins': (g, r) => {
    K.backdrop(g, r, 'dawn'); K.sun(g, 54, 112, 6); K.clouds(g, r, 108, 5, '#ffe0d0', 0.4);
    const hy = K.ground(g, r, 0.76, '#7a4634', { air: '#c8a0a0', amp: 22 });
    for (const [x, R] of [[112, 30], [262, 22], [186, 14]]) K.dome(g, x, hy + 6, R, { h: 0.6, lit: 'rgba(255,220,160,A)', inner: (gg) => { for (let i = 0; i < 7; i++) K.tower(gg, r, x - R + 5 + i * R * 0.26, hy + 6, 6, 5 + r() * R * 0.45, { dens: 0.6 }); } });
    K.blimp(g, 66, 44, 44, '#d8c8b8'); K.blimp(g, 306, 70, 30, '#d0c0b0');
    K.blimp(g, 186, 62, 200, '#ece4d4'); g.save(); g.beginPath(); g.ellipse(186, 62, 100, 34, 0, 0, 7); g.clip(); g.fillStyle = 'rgba(200,70,40,0.85)'; g.fillRect(86, 58, 200, 7); g.fillRect(86, 28, 26, 68); g.restore();   // livery band and tail
    for (const x of [140, 232]) { K.disc(g, x, 94, 6, '#4a4e5a', 3.5); K.disc(g, x - 8, 94, 1.5, 'rgba(255,255,255,0.5)', 8); }
    K.poly(g, [[180, 110], [192, 110], [130, hy + 6], [96, hy + 6]], 'rgba(255,240,200,0.12)'); K.flock(g, r, 280, 110, 5, 3);
  },
};
