// pack_f.js -- per-card pictures (see pack_a.js for the conventions and exemplars).
import * as K from './kit.js';
const { W, H } = K;
// a stroked ellipse arc (field lines, rings, rims)
const arc = (g, x, y, rx, ry, col, lw = 1, a0 = 0, a1 = 7, rot = 0) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.ellipse(x, y, rx, ry, rot, a0, a1); g.stroke(); };
// a coil tower: a tapered core wrapped in glowing rings, standing on base
const coil = (g, x, base, w, h, col = '120,200,255') => {
  K.poly(g, [[x - w * 0.5, base], [x - w * 0.3, base - h], [x + w * 0.3, base - h], [x + w * 0.5, base]], K.lin(g, x - w / 2, 0, x + w / 2, 0, [[0, '#8a90a8'], [0.4, '#4a5068'], [1, '#1a1c2a']]));
  for (let i = 1; i < 7; i++) { const yy = base - h * i / 7, ww = w * (0.62 - i * 0.03); arc(g, x, yy, ww, ww * 0.22, `rgba(${col},0.3)`, 4); arc(g, x, yy, ww, ww * 0.22, `rgba(${col},0.95)`, 1.2); }
  K.disc(g, x, base - h - w * 0.2, w * 0.36, '#dff4ff'); K.glow(g, x, base - h - w * 0.2, w * 1.6, `rgba(${col},A)`, 0.9);
};

// a pointed crystal prism standing on (x, b), leaning by `lean`: a lit face and a dark face
const crystal = (g, x, b, w, h, lean, c1, c2) => { const tx = x + lean * h, ty = b - h;
  K.poly(g, [[x - w, b], [tx - w * 0.6, ty + w * 1.2], [tx, ty], [x + w * 0.15, b]], c1); K.poly(g, [[x + w * 0.15, b], [tx, ty], [tx + w * 0.6, ty + w * 1.4], [x + w, b]], c2); K.line(g, [[x + w * 0.15, b], [tx, ty]], 'rgba(255,255,255,0.7)', 0.6); };
// a shaded ball (tanks, balloons): centre (x, y), radius R
const ball = (g, x, y, R, col, dark = '#20242e') => K.disc(g, x, y, R, K.rad(g, x - R * 0.35, y - R * 0.4, R * 0.05, x, y, R * 1.05, [[0, '#ffffff'], [0.45, col], [1, dark]]));

export default {
  'Magnetic Field Dome': (g, r) => {
    K.backdrop(g, r, 'night', { stars: 110 }); K.nebula(g, r, ['#3a2a7a', '#1a4a7a'], 3, 0.14); const hy = K.ground(g, r, 0.8, '#4a2a26', { air: '#3a3050', lit: '#a0b0ff' });
    K.hab(g, 92, hy + 6, 60, 15); K.block(g, r, 204, hy + 6, 40, 24, '#3a4058', { win: 0.7, roof: 'arc' }); K.greenhouse(g, 240, hy + 8, 46, 14); K.tree(g, r, 254, hy + 7, 10, 'round'); K.tree(g, r, 270, hy + 7, 9, 'round');
    g.fillStyle = K.lin(g, 160, 0, 200, 0, [[0, '#8a90b0'], [1, '#20243a']]); K.poly(g, [[158, hy + 8], [166, hy - 6], [194, hy - 6], [202, hy + 8]], g.fillStyle); coil(g, 180, hy - 4, 26, 76, '150,170,255');
    // the field: nested translucent shells over the base, brightest at the rim, the solar wind sliding off it
    for (let i = 0; i < 5; i++) arc(g, 180, hy + 6, 132 - i * 22, 122 - i * 18, `rgba(150,${170 + i * 14},255,${0.55 - i * 0.07})`, 1.6 - i * 0.2, Math.PI, Math.PI * 2);
    g.save(); g.beginPath(); g.ellipse(180, hy + 6, 132, 122, 0, Math.PI, 0); g.clip(); K.glow(g, 180, hy - 110, 140, 'rgba(120,150,255,A)', 0.4); K.glow(g, 180, hy, 160, 'rgba(160,120,255,A)', 0.28); g.restore();
    for (let i = 0; i < 5; i++) { const R = 1.07 + i * 0.07; arc(g, 180, hy + 6, 132 * R, 122 * R, `rgba(255,${190 - i * 12},140,${0.42 - i * 0.07})`, 1, Math.PI + 0.3 + i * 0.06, Math.PI + 1.25 - i * 0.1); }
    K.glow(g, 96, 44, 40, 'rgba(255,180,150,A)', 0.3); K.sparks(g, r, 180, hy - 110, 70, 30, '200,220,255'); K.figure(g, 140, hy + 14, 16, '#d8dcf0'); K.rocks(g, r, 10, hy + 10, H, '#2a1a20', '#a0b0ff');
  },
  'Magnetic Field Generators': (g, r) => {
    K.backdrop(g, r, 'dusk', { stars: 50 });
    for (let i = 0; i < 5; i++) { g.fillStyle = K.lin(g, 0, 10, 0, 100, [[0, 'rgba(90,255,180,0)'], [0.5, `rgba(${90 + i * 30},255,${200 - i * 20},0.16)`], [1, 'rgba(90,255,180,0)']]); K.poly(g, [[30 + i * 62, 8], [70 + i * 62, 14], [56 + i * 66, 104], [20 + i * 60, 96]], g.fillStyle); }   // aurora curtains
    const hy = K.ground(g, r, 0.8, '#4a2620');
    for (let i = 1; i < 6; i++) arc(g, 180, 62, 70, 12 + i * 13, `rgba(140,220,255,${0.75 - i * 0.11})`, 1.1, Math.PI, Math.PI * 2);   // field loops between the two poles
    coil(g, 110, hy + 8, 34, 84); coil(g, 250, hy + 8, 34, 84, '255,150,210');
    K.pipe(g, 126, 234, hy + 12, 4, '#7a8090'); K.block(g, r, 160, hy + 8, 40, 14, '#30364a', { win: 0.7, winCol: '140,220,255' });
    K.figure(g, 206, hy + 22, 15); K.rocks(g, r, 10, hy + 12, H);
  },
  'Mangrove': (g, r) => {
    K.backdrop(g, r, 'day'); K.clouds(g, r, 34, 4, '#ffffff', 0.55); K.ridge(g, r, 0.5, 8, '#4a7a52', { lit: '#fff0c0', depth: 30 });
    K.forest(g, r, 88, 26, 14, 'round', '#3a7a44'); K.water(g, r, 96, H, '#2f7a78', { sky: '#bfe4e0', all: true, n: 90, glint: '230,255,240' });
    // mangroves: a crown on a short trunk that splays into arching stilt roots, mirrored in the water
    for (const [x, b, s] of [[84, 118, 0.7], [286, 124, 0.8], [184, 146, 1.5]]) {
      for (let i = -4; i <= 4; i++) { if (!i) continue; K.line(g, [[x + i * 1.5 * s, b - 24 * s], [x + i * 6 * s, b - 14 * s], [x + i * 8 * s, b + 2]], '#3a2618', 1.8 * s, true); K.line(g, [[x + i * 8 * s, b + 3], [x + i * 8.6 * s, b + 14 * s]], 'rgba(20,40,40,0.3)', 1.6 * s); }
      K.line(g, [[x, b - 20 * s], [x - 2 * s, b - 42 * s]], '#3a2618', 4 * s);
      for (let i = 0; i < 7; i++) K.blob(g, r, x + (r() - 0.5) * 44 * s, b - 46 * s - r() * 16 * s, 15 * s, 9 * s, K.mix('#2a6a34', i > 3 ? '#9ad060' : '#103a20', 0.4), 0.3);
    }
    K.bird(g, 250, 60, 22, '#f4f4f0', 0.6, { beak: '#e0a030' }); K.fish(g, 120, 160, 12, '#c0d8d0');
  },
  'Market Manipulation': (g, r) => {
    K.room(g, r, { wall: '#0c101c', fy: 150, glow: '#40c090' });
    // a wall of market screens, one colony's price pushed up as the other falls; the trader in a high-backed chair, a hand on each
    for (const [x, c, t] of [[22, '90,240,150', 1], [188, '255,90,80', -1]]) {
      K.screen(g, r, x, 12, 150, 104, 'blank', c);
      for (let i = 1; i < 5; i++) K.line(g, [[x, 12 + i * 20.8], [x + 150, 12 + i * 20.8]], `rgba(${c},0.14)`, 0.5);
      for (let i = 0; i < 20; i++) { const h = 4 + r() * 14; g.fillStyle = `rgba(${c},0.4)`; g.fillRect(x + 6 + i * 7, 112 - h, 4, h); }
      K.chart(g, r, x + 8, 22, 124, 70, `rgba(${c},0.3)`, t, 18); K.chart(g, r, x + 8, 22, 124, 70, t > 0 ? 'rgba(130,255,170,1)' : 'rgba(255,120,100,1)', t, 18);
    }
    K.planet(g, r, 44, 32, 10, 'europa'); K.planet(g, r, 316, 92, 10, 'io');
    K.consoleDesk(g, r, 50, 152, 260, 18, '#181c2c', '110,255,160'); K.coins(g, 84, 140, 6, 8); K.coins(g, 100, 142, 3, 8); K.coins(g, 272, 142, 1, 8);
    const ink = '#05070e';
    for (const d of [-1, 1]) { K.line(g, [[180 + d * 30, 112], [180 + d * 52, 134], [180 + d * 78, 137]], ink, 9, true); K.line(g, [[180 + d * 52, 134], [180 + d * 78, 137]], ink, 6.5); K.disc(g, 180 + d * 80, 137, 4.2, ink, 3.2);
      K.line(g, [[180 + d * 34, 110], [180 + d * 54, 130], [180 + d * 76, 133.5]], d < 0 ? 'rgba(110,255,160,0.5)' : 'rgba(255,120,100,0.5)', 0.9, true); }
    g.fillStyle = ink; g.beginPath(); g.moveTo(134, 126); g.bezierCurveTo(136, 106, 158, 102, 172, 98); g.lineTo(188, 98); g.bezierCurveTo(202, 102, 224, 106, 226, 126); g.closePath(); g.fill();   // shoulders
    g.fillRect(172, 86, 16, 14); g.beginPath(); g.ellipse(180, 79, 13.5, 15, 0, 0, 7); g.fill();
    arc(g, 180, 79, 13.5, 15, 'rgba(120,255,170,0.6)', 1, 2.5, 4.2); arc(g, 180, 79, 13.5, 15, 'rgba(255,120,100,0.6)', 1, 5.2, 6.9);
    const chair = () => { g.beginPath(); g.moveTo(148, 190); g.lineTo(150, 118); g.bezierCurveTo(151, 100, 164, 96, 180, 96); g.bezierCurveTo(196, 96, 209, 100, 210, 118); g.lineTo(212, 190); g.closePath(); };
    chair(); g.fillStyle = K.lin(g, 148, 0, 212, 0, [[0, '#1c3034'], [0.2, '#141a2a'], [0.8, '#161626'], [1, '#34202a']]); g.fill();
    g.save(); chair(); g.clip(); for (let y = 112; y < 180; y += 13) K.line(g, [[150, y + 2], [180, y], [210, y + 2]], 'rgba(0,0,0,0.45)', 1.2, true); K.line(g, [[180, 98], [180, 180]], 'rgba(0,0,0,0.3)', 1); g.restore();
    chair(); g.strokeStyle = K.lin(g, 148, 0, 212, 0, [[0, 'rgba(110,255,160,0.7)'], [0.45, 'rgba(160,200,200,0.25)'], [1, 'rgba(255,110,90,0.7)']]); g.lineWidth = 1.2; g.stroke();
  },
  'Mars University': (g, r) => {
    K.backdrop(g, r, 'dawn'); K.sun(g, 70, 96, 6, '255,220,190'); K.clouds(g, r, 40, 3, '#ffd8c8', 0.35); const hy = K.ground(g, r, 0.7, '#7a4a38', { air: '#d0a8a0', lit: '#ffe0c0' });
    // the great hall: an observatory dome over a colonnade and pediment, wings either side, students on the steps
    for (const x of [58, 244]) { K.block(g, r, x, hy + 10, 58, 30, '#6a5458', { roof: 'arc', lit: '#ffe0c0' }); for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(255,214,150,0.85)'; g.beginPath(); g.roundRect(x + 6 + i * 10, hy - 12, 5, 16, 2.5); g.fill(); } }
    K.dome(g, 180, hy - 58, 28, { tint: '#ffe8c8', lit: 'rgba(255,220,160,A)' }); K.line(g, [[180, hy - 62], [200, hy - 92]], '#2a2430', 5); K.line(g, [[199, hy - 90], [202, hy - 95]], '#8a90a0', 6);
    g.fillStyle = K.lin(g, 116, 0, 244, 0, [[0, '#f0d8c0'], [0.4, '#a88a80'], [1, '#4a3a44']]); g.fillRect(116, hy - 46, 128, 56);
    for (let i = 0; i < 9; i++) { const x = 121 + i * 14; g.fillStyle = 'rgba(255,206,130,0.8)'; g.fillRect(x + 6, hy - 36, 8, 46); g.fillStyle = K.lin(g, x, 0, x + 6, 0, [[0, '#fff4e4'], [1, '#806a70']]); g.fillRect(x, hy - 38, 6, 48); g.fillRect(x - 1, hy - 40, 8, 3); }
    g.fillStyle = K.lin(g, 0, hy - 48, 0, hy - 40, [[0, '#fff0dc'], [1, '#9a8078']]); g.fillRect(112, hy - 48, 136, 8);
    K.poly(g, [[108, hy - 48], [180, hy - 72], [252, hy - 48]], K.lin(g, 108, 0, 252, 0, [[0, '#f8e4cc'], [1, '#6a5458']])); K.poly(g, [[124, hy - 50], [180, hy - 68], [236, hy - 50]], 'rgba(60,40,50,0.25)');
    for (let i = 0; i < 4; i++) { g.fillStyle = K.lin(g, 0, hy + 10 + i * 4, 0, hy + 14 + i * 4, [[0, '#f0dcc8'], [1, '#8a7068']]); g.fillRect(112 - i * 7, hy + 10 + i * 4, 136 + i * 14, 4); }
    K.poly(g, [[140, H], [156, hy + 26], [204, hy + 26], [220, H]], 'rgba(240,210,180,0.3)'); K.tree(g, r, 44, hy + 22, 40, 'round'); K.tree(g, r, 318, hy + 24, 46, 'round');
    for (const [x, y, d] of [[150, 20, 1], [170, 26, -1], [200, 22, 1], [226, 38, -1], [128, 40, 1]]) K.figure(g, x, hy + y, 15, r() < 0.5 ? '#d8d0e8' : '#e8d8c0', { dir: d });
  },
  'Martian Industries': (g, r) => {
    K.backdrop(g, r, 'mars'); K.sun(g, 300, 44, 5, '255,236,200', 0.8); K.ridge(g, r, 0.66, 10, '#a86a48', { lit: '#ffe0b0', depth: 30 }); const hy = K.ground(g, r, 0.76, '#7a4028');
    // the works: tall stacks over a long furnace hall, its door open on the fire, power coming in on the line
    K.stack(g, r, 104, hy + 4, 17, 108, '#6a5650', '#e0d0c0', 60); K.stack(g, r, 140, hy + 4, 14, 84, '#5a4a46', '#d0c0b0', 50);
    K.block(g, r, 70, hy + 8, 136, 48, '#6a5c60', { roof: 'slope', win: 0.35, winCol: '255,170,80', lit: '#ffd8b0' });
    K.block(g, r, 200, hy + 8, 62, 30, '#4e484e', { win: 0.5, lit: '#ffd0a0' }); K.tank(g, 268, hy + 8, 24, 44, '#b0b0b8'); K.tank(g, 294, hy + 8, 18, 32, '#9098a0');
    g.fillStyle = '#1a1014'; g.beginPath(); g.roundRect(118, hy - 22, 42, 30, [8, 8, 0, 0]); g.fill(); K.glow(g, 139, hy - 4, 50, 'rgba(255,150,50,A)', 0.95); K.disc(g, 139, hy + 2, 15, '#ffe9a0', 5); K.sparks(g, r, 139, hy - 6, 30, 34);
    K.poly(g, [[122, hy + 8], [156, hy + 8], [190, H], [80, H]], 'rgba(255,170,80,0.22)');
    K.mast(g, 40, hy + 6, 64, '#8a8f9a', { arms: true }); K.line(g, [[40, hy - 50], [58, hy - 38], [72, hy - 36]], 'rgba(30,20,20,0.7)', 0.7, true);
    K.rover(g, 226, hy + 30, 34, '#d8a030'); K.figure(g, 178, hy + 30, 24, '#e0d8c8', { dir: -1 }); K.rocks(g, r, 10, hy + 16, H);
  },
  'Martian Rails': (g, r) => {
    K.backdrop(g, r, 'mars', { hy: 0.5 }); K.sun(g, 150, 34, 5, '255,236,200', 0.8); K.ridge(g, r, 0.47, 14, '#b87a58', { lit: '#ffe0b0', depth: 40 });
    K.mesa(g, r, 190, 100, 120, 40, '#9a5434'); const hy = K.ground(g, r, 0.54, '#8a4a2e', { far: false });
    K.dome(g, 316, hy + 3, 26, { tint: '#d8f0ff', lit: 'rgba(255,220,160,A)', inner: (gg) => { for (let i = 0; i < 5; i++) K.block(gg, r, 296 + i * 8, hy + 3, 6, 8 + r() * 12, '#5a4a50', { win: 0.8 }); } });
    // the maglev coming at us along its raised guideway; everything runs back to one vanishing point
    const vx = 276, vy = 94, P = (t, y) => [vx + (100 - vx) * t, vy + (y - vy) * t];
    for (const t of [0.22, 0.4, 0.62, 0.9, 1.3]) { const p = P(t, 158); g.fillStyle = K.lin(g, p[0] - 4 * t, 0, p[0] + 4 * t, 0, [[0, '#e8d0b8'], [1, '#4a3a34']]); g.fillRect(p[0] - 4 * t, p[1], 8 * t, 46 * t); }
    K.poly(g, [[vx, vy], P(1.8, 150), P(1.8, 164)], K.lin(g, 0, 94, 0, 180, [[0, '#d8c4b0'], [1, '#4a3c38']]));
    K.poly(g, [[vx, vy], P(1, 82), P(1, 150)], K.lin(g, 0, 82, 0, 150, [[0, '#ffffff'], [0.5, '#d0d4dc'], [1, '#5a5e6c']]));
    K.poly(g, [P(0.1, 106), P(0.98, 106), P(0.98, 122), P(0.1, 122)], '#1c222e');
    for (let t = 0.16; t < 0.95; t += 0.064) K.poly(g, [P(t, 108), P(t + 0.044, 108), P(t + 0.044, 120), P(t, 120)], 'rgba(255,222,160,0.9)');
    K.poly(g, [P(0.05, 134), P(1, 134), P(1, 139), P(0.05, 139)], '#d04030'); for (const t of [0.36, 0.62, 0.84]) K.line(g, [P(t, 82), P(t, 150)], 'rgba(20,20,30,0.45)', 0.5 + t);
    g.fillStyle = K.lin(g, 44, 0, 100, 0, [[0, '#ffffff'], [1, '#b8bcc8']]); g.beginPath(); g.moveTo(100, 82); g.bezierCurveTo(70, 84, 46, 110, 42, 138); g.quadraticCurveTo(44, 151, 100, 150); g.closePath(); g.fill();
    K.poly(g, [[94, 92], [74, 97], [58, 120], [92, 122]], K.lin(g, 58, 92, 94, 122, [[0, '#7ac8f0'], [0.5, '#1a2a40'], [1, '#0c1420']])); K.line(g, [[44, 136], [100, 136]], '#d04030', 4);
    K.line(g, [[vx, vy], P(1, 82), [86, 84]], 'rgba(255,255,255,0.9)', 1); K.glow(g, 50, 142, 22, 'rgba(255,244,210,A)', 0.95); K.disc(g, 52, 142, 2.4, '#ffffff');
    K.billow(g, r, 150, 160, 160, 10, '#f0c8a0', 0.3); K.rocks(g, r, 10, 150, H);
  },
  'Martian Survey': (g, r) => {
    K.backdrop(g, r, 'mars', { hy: 0.6 }); K.sun(g, 70, 44, 5, '255,230,190', 0.8); K.ridge(g, r, 0.56, 14, '#b0704e', { lit: '#ffe0b0', depth: 40 }); const hy = K.ground(g, r, 0.68, '#7a4028', { amp: 14, far: false });
    K.mesa(g, r, 292, hy + 2, 96, 50); K.crater(g, 286, hy + 34, 50); K.rover(g, 74, hy + 16, 32, '#d8dce0', { glass: 'rgba(140,220,255,0.9)' });
    // the surveyor at a tripod instrument, its laser fanning out and drawing contours on the ground
    for (const [x, y] of [[306, 136], [326, 156], [272, 124]]) K.beam(g, 216, 98, x, y, '110,255,170', 1, 0.85);
    g.strokeStyle = 'rgba(110,255,170,0.5)'; g.lineWidth = 0.8; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(292, 142, 12 + i * 10, 3 + i * 2.6, -0.06, 0, 7); g.stroke(); }
    for (const [x, w] of [[184, 2], [218, 2], [203, 1.4]]) K.line(g, [[201, 106], [x, 166]], x === 203 ? '#7a808c' : '#d0d4dc', w);
    g.fillStyle = K.lin(g, 0, 90, 0, 106, [[0, '#ffe070'], [1, '#a07a18']]); g.beginPath(); g.roundRect(188, 90, 26, 16, 3); g.fill(); K.disc(g, 216, 98, 4, '#1c2a2a'); K.disc(g, 216, 98, 2.4, '#b0ffd0'); K.glow(g, 216, 98, 12, 'rgba(110,255,170,A)', 0.9);
    K.figure(g, 168, 172, 62, '#e8e4dc', { dir: 1, arm: true, visor: '#8fd8ff' });
    K.line(g, [[112, 150], [112, 128]], '#c8ccd4', 1.2); K.poly(g, [[112, 128], [126, 132], [112, 137]], '#e05030'); K.rocks(g, r, 12, hy + 12, H);
  },
  'Martian Zoo': (g, r) => {
    K.backdrop(g, r, 'day'); K.clouds(g, r, 30, 3);
    // inside the zoo dome: struts overhead, a city beyond the glass, giraffe and zebra in the paddock
    for (let i = 0; i < 9; i++) arc(g, 180, 190, 40 + i * 34, 60 + i * 22, 'rgba(240,250,255,0.4)', 1, Math.PI, Math.PI * 2);
    for (let i = -6; i <= 6; i++) K.line(g, [[180 + i * 8, 0], [180 + i * 50, 120]], 'rgba(240,250,255,0.28)', 0.8);
    for (let i = 0; i < 9; i++) K.tower(g, r, 40 + i * 34 + r() * 8, 112, 10 + r() * 6, 20 + r() * 26, { col: '#6a7a98', lit: '#ffffff', dens: 0.3, round: r() < 0.4 });
    K.haze(g, 60, 114, '#e8f4ff', 0.5); const hy = K.ground(g, r, 0.62, '#6a9a44', { far: false, lit: '#fff0c0' });
    K.tree(g, r, 296, hy + 18, 64, 'round'); K.tree(g, r, 52, hy + 12, 44, 'palm', '#3a8a40'); K.grass(g, r, hy + 4, H, 200);
    K.beast(g, r, 244, 154, 40, '#f0ece4', { stripes: '#20202a', neck: 0.6, fat: 0.4, dir: -1, tail: 'tuft' });
    K.beast(g, r, 150, 164, 64, '#d8a850', { kind: 'giraffe' });
    g.save(); g.beginPath(); g.ellipse(150, 117.6, 29, 11, 0, 0, 7); g.moveTo(166, 120); g.lineTo(187, 70); g.lineTo(197, 76); g.lineTo(180, 122); g.clip();   // patches only on the body and neck
    for (let i = 0; i < 26; i++) K.blob(g, r, 122 + r() * 56, 108 + r() * 20, 3.6, 2.8, 'rgba(120,70,30,0.75)', 0.3, 6);
    for (let i = 0; i < 9; i++) K.blob(g, r, 174 + i * 2.2 + r() * 3, 112 - i * 4.6, 2.6, 2.4, 'rgba(120,70,30,0.75)', 0.3, 6); g.restore();
    g.fillStyle = '#e8e0d0'; g.fillRect(40, 160, 280, 1.4); g.fillRect(40, 167, 280, 1); for (let x = 40; x <= 320; x += 20) g.fillRect(x, 152, 1.6, 20); K.people(g, r, 286, 182, 3, 26, '#182028', 0.7);
  },
  'Media Archives': (g, r) => {
    K.room(g, r, { wall: '#0c1018', fy: 150, glow: '#50b0ff' });
    // an aisle of archive stacks running to a vanishing point, each shelf a row of glowing records
    for (const d of [-1, 1]) for (let i = 0; i < 6; i++) {
      const t0 = i / 6, t1 = (i + 0.72) / 6, X = (t) => 180 + d * (150 - 126 * t), T = (t) => 6 + 62 * t, B = (t) => 178 - 60 * t;
      K.poly(g, [[X(t0), T(t0)], [X(t1), T(t1)], [X(t1), B(t1)], [X(t0), B(t0)]], K.mix('#1a2438', '#000000', i * 0.08));
      for (let k = 1; k < 9; k++) { const f = k / 9, y0 = T(t0) + (B(t0) - T(t0)) * f, y1 = T(t1) + (B(t1) - T(t1)) * f; K.line(g, [[X(t0), y0], [X(t1), y1]], `rgba(${r() < 0.2 ? '255,170,90' : '90,200,255'},${0.75 - i * 0.09})`, 1.6 - i * 0.2); }
    }
    K.glow(g, 180, 94, 46, 'rgba(120,200,255,A)', 0.7); K.planet(g, r, 180, 78, 15, 'earth', { light: [-0.4, -0.6] });
    for (const [x, y, k, c] of [[118, 62, 'map', '90,220,255'], [214, 60, 'lines', '255,170,90'], [124, 102, 'chart', '255,170,90'], [212, 100, 'bars', '90,220,255']]) K.screen(g, r, x, y, 30, 22, k, c);   // old broadcasts called up in the air
    K.figure(g, 180, 172, 38, '#c8d0e0', { visor: '#70d0ff', arm: true });
  },
  'Medical Lab': (g, r) => {
    K.room(g, r, { wall: '#16222a', fy: 136, glow: '#70e0d0', win: [208, 20, 110, 64], mullions: 2 }, (gg) => { K.backdrop(gg, r, 'mars'); K.ridge(gg, r, 0.4, 8, '#8a4a30'); });
    // a patient in a scanner ring, a medic beside, vitals on the wall
    K.screen(g, r, 40, 22, 70, 46, 'blank', '110,255,190'); K.line(g, [[46, 46], [58, 46], [62, 34], [67, 58], [72, 46], [86, 46], [90, 38], [94, 52], [98, 46], [106, 46]], 'rgba(130,255,200,0.95)', 1.3);
    K.screen(g, r, 120, 22, 60, 46, 'bars', '90,220,255'); K.helix(g, 44, 176, 88, 7, '#60d0ff', '#ff80b0', 4);
    g.fillStyle = K.lin(g, 0, 128, 0, 150, [[0, '#f0f4f8'], [1, '#6a7a88']]); g.beginPath(); g.roundRect(100, 128, 170, 12, 5); g.fill(); g.fillStyle = '#39485a'; g.fillRect(176, 140, 18, 26);
    g.fillStyle = K.lin(g, 0, 120, 0, 129, [[0, '#ffffff'], [1, '#b8c8d8']]); g.beginPath(); g.roundRect(104, 120, 26, 9, 4); g.fill();   // pillow, then the patient under a sheet
    K.disc(g, 119, 119, 6.6, '#3a2a24', 6); K.disc(g, 121, 119.6, 5.6, K.rad(g, 122, 116, 1, 121, 120, 6, [[0, '#f8dcc0'], [1, '#c89878']]), 5.4); g.fillStyle = '#e0b898'; g.fillRect(125, 120, 6, 4.5);
    g.fillStyle = K.lin(g, 0, 112, 0, 129, [[0, '#dff6fa'], [0.5, '#9fd8e8'], [1, '#5a98b0']]); g.beginPath(); g.moveTo(129, 129); g.bezierCurveTo(129, 119, 140, 113, 156, 115); g.bezierCurveTo(180, 118, 214, 121, 236, 119); g.bezierCurveTo(240, 112, 250, 113, 251, 129); g.closePath(); g.fill();
    K.line(g, [[134, 121], [150, 117], [190, 121], [236, 121]], 'rgba(255,255,255,0.6)', 0.8, true);
    arc(g, 196, 122, 13, 34, '#dfe8f0', 7); arc(g, 196, 122, 13, 34, 'rgba(110,255,220,0.95)', 1.6); K.glow(g, 196, 122, 44, 'rgba(110,255,220,A)', 0.5);
    K.figure(g, 290, 172, 62, '#f4f6f8', { dir: -1, visor: '#70e8d8' }); g.fillStyle = '#e04040'; g.fillRect(286, 126, 9, 3); g.fillRect(289, 123, 3, 9);
  },
  'Metal-Rich Asteroid': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 90 }); K.planet(g, r, 70, 250, 190, 'mars', { light: [0.6, -0.8] });
    K.comet(g, r, 196, 90, 190, -3.75, '255,190,110', 16);
    // a lump of nickel-iron coming in: cratered rock shot through with bright facets of metal, its leading side white-hot
    K.glow(g, 176, 106, 70, 'rgba(255,150,60,A)', 0.8);
    K.asteroid(g, r, 204, 84, 50, { col: '#9aa0b0', light: [0.55, -0.6] });
    g.save(); g.beginPath(); g.ellipse(206, 82, 33, 26, 0, 0, 7); g.clip();
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + r(), d = 8 + r() * 20, x = 206 + Math.cos(a) * d, y = 80 + Math.sin(a) * d * 0.75, w = 8 + r() * 7; K.poly(g, [[x, y], [x + w, y - 4], [x + w + 4, y + 4 + r() * 3], [x + 3, y + 7]], K.lin(g, x, y - 4, x + w, y + 8, [[0, '#ffffff'], [0.5, i % 3 ? '#c4dcf4' : '#f0c860'], [1, '#5a6070']])); K.glow(g, x + w * 0.4, y, 5, 'rgba(255,255,255,A)', 0.6); }
    g.restore(); g.save(); g.beginPath(); g.ellipse(204, 86, 47, 38, 0, 0, 7); g.clip();
    g.fillStyle = K.rad(g, 170, 112, 3, 178, 106, 50, [[0, 'rgba(255,250,220,0.95)'], [0.45, 'rgba(255,160,60,0.5)'], [1, 'rgba(255,120,40,0)']]); g.fillRect(140, 40, 130, 100); g.restore();
    K.glow(g, 166, 108, 34, 'rgba(255,236,190,A)', 0.95); K.glow(g, 178, 118, 24, 'rgba(255,200,120,A)', 0.8); K.sparks(g, r, 256, 46, 70, 36, '255,220,160'); K.sparks(g, r, 204, 84, 50, 10, '255,255,255');
  },
  'Metals Company': (g, r) => {
    // inside the foundry: a great ladle on its chains pouring a white-hot stream, ingots cooling in a row
    g.fillStyle = K.lin(g, 0, 0, 0, H, [[0, '#0e0c14'], [0.6, '#3a1c16'], [1, '#160c0c']]); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 5; i++) K.poly(g, [[36 + i * 72, 0], [66 + i * 72, 0], [50 + i * 72, 120], [i * 72 - 6, 120]], `rgba(255,${170 + i * 8},110,0.07)`);   // light through the roof vents
    K.glow(g, 210, 126, 170, 'rgba(255,130,40,A)', 0.8);
    g.fillStyle = K.lin(g, 0, 136, 0, H, [[0, '#5a2a18'], [1, '#100808']]); g.fillRect(0, 136, W, 44);
    g.fillStyle = '#1c1c26'; g.fillRect(0, 16, W, 7); for (let x = 0; x < W; x += 30) K.line(g, [[x, 16], [x + 15, 4], [x + 30, 16]], '#1c1c26', 1.6);
    g.fillStyle = '#3a3c48'; g.fillRect(150, 22, 44, 9); K.line(g, [[158, 30], [150, 56]], '#9a9ea8', 1.6); K.line(g, [[186, 30], [198, 60]], '#9a9ea8', 1.6);
    g.save(); g.translate(172, 78); g.rotate(0.4); g.fillStyle = K.lin(g, -30, 0, 30, 0, [[0, '#b89c88'], [0.4, '#6a5048'], [1, '#1c1416']]);
    g.beginPath(); g.moveTo(-30, -22); g.lineTo(30, -22); g.quadraticCurveTo(30, 24, 16, 28); g.lineTo(-16, 28); g.quadraticCurveTo(-30, 24, -30, -22); g.fill();
    for (const y of [-8, 10]) K.line(g, [[-29, y], [29, y]], 'rgba(0,0,0,0.35)', 2.4); K.disc(g, 0, -22, 30, '#c05a20', 7); K.disc(g, 0, -22, 26, '#fff4b8', 5); g.restore();
    K.glow(g, 180, 58, 44, 'rgba(255,200,110,A)', 0.8);
    K.line(g, [[207, 68], [216, 92], [218, 138]], 'rgba(255,150,50,0.45)', 9, true); K.line(g, [[207, 68], [216, 92], [218, 138]], '#ffc050', 4.5, true); K.line(g, [[207, 68], [216, 92], [218, 138]], '#fffbe6', 1.8, true);
    K.poly(g, [[192, 150], [198, 136], [240, 136], [246, 150]], '#2a2228'); K.disc(g, 219, 137, 20, '#ffe9a0', 3); K.glow(g, 219, 136, 40, 'rgba(255,244,210,A)', 1); K.sparks(g, r, 219, 124, 60, 90); K.sparks(g, r, 219, 134, 26, 40, '255,250,220');
    for (let i = 0; i < 6; i++) { const x = 40 + i * 24, hot = i / 5; g.fillStyle = K.lin(g, 0, 150, 0, 160, [[0, K.mix('#c8ccd8', '#ffd070', hot)], [1, K.mix('#4a5060', '#a03a10', hot)]]); K.poly(g, [[x, 160], [x + 4, 150], [x + 18, 150], [x + 22, 160]], g.fillStyle); if (hot > 0.5) K.glow(g, x + 11, 154, 14, 'rgba(255,170,70,A)', 0.4 * hot); }
    K.figure(g, 286, 172, 50, '#b8a890', { dir: -1, visor: '#ffb040', arm: true }); K.line(g, [[270, 126], [236, 132]], '#8a8f9a', 1.6); K.figure(g, 110, 150, 26, '#8a8078', { visor: '#ff9a40' });
  },
  'Methane From Titan': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 110 }); K.planet(g, r, 296, 142, 15, 'saturn', { light: [-0.8, -0.3] });
    // Titan: a ball of orange haze with a thin blue upper atmosphere; a tanker of spherical methane tanks climbing out of it
    K.sphere(g, 96, 180, 122, (gg) => { gg.fillStyle = K.rad(gg, 140, 96, 10, 96, 180, 132, [[0, '#f8c468'], [0.6, '#d88a2c'], [1, '#8a4a14']]); gg.fillRect(-30, 50, 260, 140); for (let i = 0; i < 10; i++) K.billow(gg, r, 10 + r() * 190, 76 + r() * 96, 120, 9, i % 2 ? '#ffdc98' : '#b06a20', 0.15, 6); }, { light: [0.6, -0.7], atm: '#ffb050', atmW: 0.1, night: 0.75 });
    arc(g, 96, 180, 125, 125, 'rgba(140,185,255,0.35)', 1.3, -2.3, -0.3);
    K.billow(g, r, 150, 108, 90, 14, '#ffb850', 0.3);
    g.save(); g.translate(208, 80); g.rotate(-0.36);
    K.ship(g, r, 0, 0, 170, { col: '#d8dee8', rad: false });
    for (const [x, y, c] of [[-52, -10, '#e8a850'], [-29, -10, '#d8dee8'], [-6, -10, '#e8a850'], [-52, 10, '#d8dee8'], [-29, 10, '#e8a850'], [-6, 10, '#d8dee8']].sort((a, b) => a[1] - b[1])) { ball(g, x, y, 11.5, c); arc(g, x, y, 11.5, 3, 'rgba(30,34,46,0.4)', 1, 0, Math.PI); }
    g.fillStyle = '#5a6070'; g.fillRect(-64, -1.6, 70, 3.2);
    g.restore();
  },
  'Micro-Mills': (g, r) => {
    K.backdrop(g, r, 'mars', { hy: 0.5 }); K.sun(g, 60, 44, 5, '255,236,200', 0.8); K.ridge(g, r, 0.46, 12, '#b07050', { lit: '#ffe0b0', depth: 30 });
    const pts = K.ridge(g, r, 0.62, 16, '#8a4a30', { lit: '#ffc890', rim: 'rgba(255,220,170,0.4)', depth: 80 });
    // hundreds of tiny windmills carpeting the hillside, three big enough to read
    for (let i = 0; i < 70; i++) { const x = r() * W, t = r(), y = K.ridgeY(pts, x) + 2 + t * 46; K.turbine(g, x, y, 5 + t * 9, r() * 2, '#f0e8e0'); }
    for (const [x, b, h, a] of [[110, 172, 62, 0.3], [196, 178, 96, 1.0], [272, 168, 50, 0.6]]) { K.disc(g, x + h * 0.2, b, h * 0.3, 'rgba(0,0,0,0.25)', 2.5); K.turbine(g, x, b, h, a, '#f4f0ec'); }
    for (let i = 0; i < 14; i++) K.line(g, [[r() * W, 30 + r() * 110], [0, 0]].map((p, k, q) => k ? [q[0][0] + 26, q[0][1] - 2] : p), 'rgba(255,236,210,0.3)', 0.7);   // wind streaks
    K.pipe(g, 150, 330, 178, 2.5, '#c06040'); K.glow(g, 196, 82, 12, 'rgba(255,170,90,A)', 0.6);
  },
  'Mine': (g, r) => {
    K.backdrop(g, r, 'dusk', { stars: 30 }); K.sun(g, 44, 60, 5, '255,200,150', 0.7);
    // a hillside adit: a timbered arch with lamps running in, rails and a loaded ore cart coming out
    const pts = K.ridge(g, r, 0.3, 26, '#5e3022', { lit: '#ff9a60', rough: 1.4, depth: 120, rim: 'rgba(255,170,110,0.5)' });
    for (let i = 0; i < 5; i++) K.line(g, pts.map(([x, y]) => [x, y + 14 + i * 14 + Math.sin(x * 0.05 + i) * 3]), 'rgba(0,0,0,0.16)', 1.2, true);
    K.headframe(g, 284, K.ridgeY(pts, 284) + 5, 44, '#8a7060'); K.ridge(g, r, 0.77, 4, '#4a261c', { lit: '#ffb080', depth: 50, rim: 'rgba(255,190,130,0.4)' });
    const mouth = () => { g.beginPath(); g.moveTo(138, 144); g.lineTo(138, 100); g.quadraticCurveTo(180, 58, 222, 100); g.lineTo(222, 144); };
    mouth(); g.fillStyle = '#08060a'; g.fill(); g.save(); mouth(); g.clip(); K.glow(g, 180, 118, 50, 'rgba(255,190,90,A)', 0.8); for (let i = 0; i < 5; i++) { K.disc(g, 180, 84 + i * 7, 2.4 - i * 0.4, '#fff0c0'); arc(g, 180, 140, 40 - i * 7, 58 - i * 10, 'rgba(120,80,50,0.5)', 2.5 - i * 0.4, Math.PI, Math.PI * 2); } g.restore();
    mouth(); g.strokeStyle = '#8a6a4a'; g.lineWidth = 7; g.stroke(); mouth(); g.strokeStyle = 'rgba(255,210,150,0.5)'; g.lineWidth = 1; g.stroke();
    K.poly(g, [[146, 144], [214, 144], [270, 182], [90, 182]], 'rgba(255,180,90,0.2)');
    K.poly(g, [[166, 144], [171, 144], [140, H], [116, H]], '#7a7a84'); K.poly(g, [[189, 144], [194, 144], [244, H], [220, H]], '#7a7a84');
    g.fillStyle = K.lin(g, 0, 146, 0, 168, [[0, '#c06a2e'], [1, '#3a1c10']]); K.poly(g, [[150, 146], [210, 146], [202, 168], [158, 168]], g.fillStyle);
    for (let i = 0; i < 10; i++) K.blob(g, r, 156 + i * 5.4, 144 - r() * 6, 5.5, 4.2, i % 3 ? '#8a8f9a' : '#dfe4f0', 0.3, 6); K.disc(g, 164, 170, 4.4, '#1a1a20'); K.disc(g, 196, 170, 4.4, '#1a1a20');
    K.block(g, r, 36, 146, 46, 20, '#3a3038', { win: 0.6, roof: 'slope' }); K.figure(g, 104, 170, 32, '#d8c8a0', { visor: '#ffd060' }); K.glow(g, 106, 142, 12, 'rgba(255,240,180,A)', 0.9); K.rocks(g, r, 8, 150, H);
  },
  'Mineral Deposit': (g, r) => {
    K.backdrop(g, r, 'mars', { hy: 0.6 }); K.sun(g, 64, 40, 5, '255,236,200', 0.8); K.ridge(g, r, 0.55, 16, '#b0704e', { lit: '#ffe0b0', depth: 40 }); const hy = K.ground(g, r, 0.7, '#7a3c26', { far: false });
    // an outcrop split open: a burst of steel-blue and gold crystals standing out of the red rock
    K.blob(g, r, 180, 156, 120, 26, '#3a1a12', 0.2, 12); K.blob(g, r, 172, 150, 104, 20, '#6a3220', 0.2, 12); K.glow(g, 180, 96, 110, 'rgba(190,225,255,A)', 0.5);
    for (const i of [-5, 5, -4, 4, -3, 3, -2, 2, -1, 1, 0]) { const gold = (i + 6) % 4 === 0, h = 100 - Math.abs(i) * 12 + r() * 14;
      crystal(g, 180 + i * 15, 152 + r() * 4, 9 + r() * 4 - Math.abs(i) * 0.7, h, i * 0.11 + (r() - 0.5) * 0.08, gold ? '#ffe9a0' : '#e4f0ff', gold ? '#8a5a18' : '#46587e'); }
    for (let i = 0; i < 10; i++) crystal(g, 96 + r() * 170, 158 + r() * 6, 3 + r() * 2, 10 + r() * 14, (r() - 0.5) * 0.9, '#cfe0f8', '#3a4a6e');
    K.sparks(g, r, 180, 92, 70, 26, '255,255,255'); K.rocks(g, r, 12, 160, H);
    K.rover(g, 50, hy + 12, 24, '#d8dce0'); K.figure(g, 300, 172, 40, '#e0d8c8', { dir: -1, arm: true, visor: '#8fd8ff' });
    K.line(g, [[286, 134], [280, 124]], '#6a5040', 2); K.poly(g, [[274, 124], [284, 119], [286, 124], [277, 128]], '#b0b4be');
  },
  'Mining Area': (g, r) => {
    K.backdrop(g, r, 'mars', { hy: 0.3 }); K.ridge(g, r, 0.3, 10, '#a86a48', { lit: '#ffe0b0', depth: 30 }); K.ridge(g, r, 0.36, 4, '#8a4a30', { lit: '#ffc890', depth: 140 });
    // an open pit seen from its rim: terraces stepping down, lit on the far wall, a bright ore floor, haul trucks on the ramps
    for (let i = 0; i < 7; i++) { const rx = 150 - i * 19, ry = 54 - i * 6.6, y = 112 + i * 5;
      g.fillStyle = K.lin(g, 180 - rx, 0, 180 + rx, 0, [[0, K.mix('#3a1a12', '#000000', i * 0.06)], [0.55, K.mix('#8a4a2c', '#000000', i * 0.07)], [1, K.mix('#e09a60', '#000000', i * 0.07)]]); g.beginPath(); g.ellipse(180, y, rx, ry, 0, 0, 7); g.fill();
      arc(g, 180, y, rx, ry, 'rgba(255,214,160,0.35)', 0.8, -0.9, 0.9); }
    K.disc(g, 180, 146, 30, '#39405a', 9); for (let i = 0; i < 12; i++) K.blob(g, r, 158 + r() * 44, 142 + r() * 8, 5, 2.6, i % 3 ? '#8a94b8' : '#e4ecff', 0.3, 6); K.glow(g, 180, 144, 30, 'rgba(190,220,255,A)', 0.5); K.sparks(g, r, 180, 144, 24, 12, '255,255,255');
    for (const [x, y, s, d] of [[92, 104, 17, 1], [262, 128, 22, -1], [150, 78, 11, 1], [226, 152, 13, -1]]) { g.save(); g.translate(x, y); g.scale(d, 1); K.rover(g, 0, 0, s, '#e0a820', { dish: false }); g.restore(); }
    K.digger(g, 306, 100, 30, 274, 96); K.billow(g, r, 266, 90, 40, 12, '#f0c8a0', 0.4); K.crane(g, 52, 80, 40, 22, '#c8a040'); K.figure(g, 120, 172, 30, '#e0d8c8', { arm: true });
  },
  'Mining Colony': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 140 }); K.planet(g, r, 84, 42, 56, 'jupiter', { light: [0.8, -0.3] }); K.planet(g, r, 170, 22, 5, 'io');
    // a small grey moon's close horizon; a lit dome, the drill tower sunk in its crater, a lander
    K.ridge(g, r, 0.68, 10, '#6a6c76', { lit: '#ffffff', rim: 'rgba(255,255,255,0.6)', depth: 80, dark: '#14151c' });
    K.crater(g, 210, 156, 44, '#4a4c56', '#e8e8f0'); K.crater(g, 60, 168, 24, '#4a4c56', '#e8e8f0');
    K.dome(g, 118, 132, 38, { tint: '#ffe0b0', lit: 'rgba(255,200,120,A)', inner: (gg) => { for (let i = 0; i < 4; i++) K.block(gg, r, 94 + i * 13, 132, 10, 10 + r() * 16, '#5a4a44', { win: 0.8 }); } }); K.hab(g, 146, 138, 36, 10, '#b8bcc8');
    K.mast(g, 210, 150, 112, '#c8ccd8', { beacon: '255,200,90' }); g.fillStyle = K.lin(g, 205, 0, 215, 0, [[0, '#f0f0f4'], [1, '#40424e']]); g.fillRect(206, 56, 8, 96); K.poly(g, [[202, 150], [210, 166], [218, 150]], '#8a8f9c');
    K.glow(g, 210, 158, 26, 'rgba(180,220,255,A)', 0.7); K.sparks(g, r, 210, 158, 24, 30, '200,220,255');
    for (let i = 0; i < 6; i++) K.blob(g, r, 240 + i * 7, 150 - Math.sin(i * 0.7) * 6, 6, 4, i % 2 ? '#aab4d0' : '#dfe6f8', 0.3, 6);   // the titanium ore pile
    K.rocket(g, r, 296, 126, 52, -Math.PI / 2, { fin: '#c8a030' }); K.figure(g, 168, 166, 28, '#f0f0f4', { arm: true }); K.rocks(g, r, 12, 150, H, '#30323a', '#ffffff');
  },
  'Mining Expedition': (g, r) => {
    K.backdrop(g, r, 'storm'); K.billow(g, r, 180, 60, 380, 60, '#c08050', 0.4, 14); K.sun(g, 286, 44, 6, '255,200,140', 0.7);
    K.ridge(g, r, 0.56, 20, '#7a4630', { lit: '#ffb070', depth: 40 });
    // a convoy of crawlers coming down a dune toward us through the dust, headlamps cutting the haze
    g.fillStyle = K.lin(g, 0, 90, 0, H, [[0, '#a0603a'], [1, '#3a1a10']]); K.poly(g, [[-10, 126], [120, 104], [250, 92], [370, 86], [370, 190], [-10, 190]], g.fillStyle);
    for (const [x, y, s] of [[300, 90, 16], [246, 96, 24], [176, 106, 36]]) { g.save(); g.translate(x, y); g.scale(-1, 1); K.rover(g, 0, 0, s, '#c88a30', { beam: true }); g.restore(); K.billow(g, r, x + s, y - 2, s * 1.4, s * 0.4, '#e0a878', 0.5); }
    g.save(); g.translate(96, 146); g.scale(-1, 1); K.digger(g, 0, 0, 62, -52, -8, '#d89820'); g.restore();
    K.glow(g, 58, 118, 30, 'rgba(255,240,200,A)', 0.9); K.beam(g, 60, 118, 6, 140, '255,236,190', 5, 0.35);
    K.figure(g, 200, 170, 34, '#e0d0b8', { dir: -1, arm: true, visor: '#ffd080' }); K.rocks(g, r, 12, 150, H, '#4a2416', '#ffb070');
    K.rain(g, r, 90, '255,210,160', 2.4, 5);
  },
  'Mining Guild': (g, r) => {
    K.backdrop(g, r, 'dawn', { hy: 0.7 }); K.sun(g, 300, 118, 7, '255,214,170'); const hy = K.ground(g, r, 0.78, '#5a3024', { lit: '#ffd0a0' });
    K.tower(g, r, 318, hy + 6, 18, 46, { col: '#2a2a3a', spire: 8 }); K.block(g, r, 8, hy + 6, 34, 18, '#30303e', { win: 0.6 });
    const truss = (x0, y0, x1, y1, w, col) => { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / (w * 1.1)), a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a) * w / 2, ny = Math.cos(a) * w / 2, zig = [];
      K.poly(g, [[x0 + nx, y0 + ny], [x1 + nx * 0.6, y1 + ny * 0.6], [x1 - nx * 0.6, y1 - ny * 0.6], [x0 - nx, y0 - ny]], 'rgba(60,40,10,0.55)');
      for (let i = 0; i <= n; i++) { const t = i / n, k = (i % 2 ? 1 : -1) * (1 - t * 0.4); zig.push([x0 + (x1 - x0) * t + nx * k, y0 + (y1 - y0) * t + ny * k]); } K.line(g, zig, K.mix(col, '#000000', 0.25), 0.9);
      K.line(g, [[x0 - nx, y0 - ny], [x1 - nx * 0.6, y1 - ny * 0.6]], K.mix(col, '#ffffff', 0.35), 1.6); K.line(g, [[x0 + nx, y0 + ny], [x1 + nx * 0.6, y1 + ny * 0.6]], K.mix(col, '#000000', 0.3), 1.6); };
    // the guild's bucket-wheel excavator: a toothed wheel on a long boom, a counterweight behind, tracks below
    g.fillStyle = '#1a1a22'; g.beginPath(); g.roundRect(150, hy - 6, 100, 16, 8); g.fill(); for (let i = 0; i < 7; i++) K.disc(g, 160 + i * 13.4, hy + 2, 5, '#5a5e6a');
    K.line(g, [[200, hy - 36], [200, hy - 96], [112, hy - 50]], '#8a7a50', 1); K.line(g, [[200, hy - 96], [286, hy - 56]], '#8a7a50', 1);
    truss(204, hy - 30, 290, hy - 54, 9, '#b88818'); truss(200, hy - 28, 200, hy - 98, 7, '#d8a020'); truss(206, hy - 30, 110, hy - 48, 12, '#d8a020');
    g.fillStyle = K.lin(g, 0, hy - 66, 0, hy - 44, [[0, '#8a8690'], [1, '#2a2830']]); g.beginPath(); g.roundRect(276, hy - 66, 28, 22, 3); g.fill();
    g.fillStyle = K.lin(g, 168, 0, 230, 0, [[0, '#f4c448'], [0.5, '#c89020'], [1, '#6a4a10']]); g.beginPath(); g.roundRect(168, hy - 34, 62, 30, [6, 6, 2, 2]); g.fill(); g.fillStyle = 'rgba(40,26,6,0.4)'; g.fillRect(168, hy - 12, 62, 2); for (let i = 0; i < 5; i++) g.fillRect(196 + i * 6, hy - 28, 2.4, 10);
    g.fillStyle = K.lin(g, 0, hy - 30, 0, hy - 16, [[0, '#bfe8ff'], [1, '#2a4a6a']]); g.beginPath(); g.roundRect(172, hy - 30, 16, 13, 3); g.fill();
    K.disc(g, 104, hy - 46, 36, K.rad(g, 90, hy - 62, 4, 104, hy - 46, 38, [[0, '#7a7a8a'], [1, '#22222c']])); K.disc(g, 104, hy - 46, 28, K.rad(g, 94, hy - 58, 2, 104, hy - 46, 30, [[0, '#ffe078'], [0.6, '#c89020'], [1, '#5a3a0c']])); arc(g, 104, hy - 46, 35, 35, 'rgba(255,230,190,0.5)', 1, 3.3, 5.2);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + 0.2; K.line(g, [[104, hy - 46], [104 + Math.cos(a) * 30, hy - 46 + Math.sin(a) * 30]], 'rgba(40,30,20,0.6)', 1.4); K.poly(g, [[104 + Math.cos(a) * 30, hy - 46 + Math.sin(a) * 30], [104 + Math.cos(a + 0.12) * 41, hy - 46 + Math.sin(a + 0.12) * 41], [104 + Math.cos(a + 0.34) * 33, hy - 46 + Math.sin(a + 0.34) * 33]], '#c8ccd8'); }
    K.disc(g, 104, hy - 46, 7, '#2a2a34'); K.disc(g, 103, hy - 47, 3, '#8a8a98'); K.billow(g, r, 96, hy + 2, 60, 12, '#e8b890', 0.5); K.figure(g, 264, hy + 14, 18, '#e0d8c8', { dir: -1 }); K.rocks(g, r, 10, hy + 10, H);
  },
  'Mining Operations': (g, r) => {
    K.backdrop(g, r, 'mars'); K.clouds(g, r, 40, 3, '#ffe0c0', 0.25); const hy = K.ground(g, r, 0.7, '#8a4a2e');
    K.mesa(g, r, 300, hy + 4, 110, 52);
    // first ore: a conveyor climbing from the pit to pour a growing heap, a digger feeding it
    K.poly(g, [[176, hy + 12], [236, hy - 52], [296, hy + 12]], K.lin(g, 176, 0, 296, 0, [[0, '#b8bcc8'], [0.45, '#6a6e7c'], [1, '#2a2c36']]));
    for (let i = 0; i < 16; i++) K.disc(g, 214 + r() * 44, hy - 30 + r() * 38, 1 + r() * 1.4, 'rgba(240,244,255,0.7)');
    K.line(g, [[60, hy + 14], [236, hy - 66]], '#3a3c46', 6); K.line(g, [[60, hy + 12], [236, hy - 68]], '#9a9ea8', 1.4);
    for (const t of [0.3, 0.62, 0.92]) K.line(g, [[60 + 176 * t, hy + 12 - 80 * t], [60 + 176 * t, hy + 10]], '#5a5e6a', 1.6);
    for (let i = 0; i < 9; i++) K.blob(g, r, 74 + i * 18, hy + 3 - i * 8.2, 4, 3, '#8a8f9c', 0.3, 6);
    for (let i = 0; i < 8; i++) K.disc(g, 236 + (r() - 0.5) * 5, hy - 62 + i * 3, 1.2, '#c8ccd8'); K.billow(g, r, 236, hy - 50, 26, 12, '#e8d8c8', 0.35);
    K.digger(g, 62, hy + 30, 44, 30, hy + 14); K.headframe(g, 130, hy + 6, 30, '#6a5448'); K.figure(g, 150, hy + 36, 24, '#e8e0d0', { arm: true }); K.rocks(g, r, 10, hy + 16, H);
  },
  'Mining Rights': (g, r) => {
    K.backdrop(g, r, 'night', { stars: 80, hy: 0.6 }); K.planet(g, r, 290, 34, 5, 'moon', { light: [-1, 0] }); const hy = K.ground(g, r, 0.62, '#4a2c2a', { air: '#3a3454', lit: '#c0b0e0', amp: 18 });
    // a staked claim: four beacon posts joined by lines of amber light around an ore outcrop, the claimant planting the flag
    const P = [[92, 122], [222, 112], [290, 148], [120, 166]];
    g.fillStyle = 'rgba(255,180,70,0.1)'; K.poly(g, P, g.fillStyle);
    for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; for (const k of [10, 18]) K.beam(g, a[0], a[1] - k, b[0], b[1] - k, '255,180,70', 0.7, 0.8); }
    K.blob(g, r, 200, 150, 44, 9, '#2a1c22', 0.2, 10); for (const i of [-3, 3, -2, 2, -1, 1, 0]) crystal(g, 200 + i * 10, 150 + r() * 3, 5 + r() * 2, 34 - Math.abs(i) * 5 + r() * 6, i * 0.13, i % 3 ? '#e4f0ff' : '#ffe9a0', i % 3 ? '#46587e' : '#8a5a18');
    K.glow(g, 200, 134, 40, 'rgba(190,220,255,A)', 0.4); K.sparks(g, r, 200, 130, 30, 14, '220,235,255');
    for (const [x, y] of P) { K.line(g, [[x, y], [x, y - 24]], '#b0b4c0', 1.8); K.glow(g, x, y - 24, 12, 'rgba(255,180,70,A)', 0.95); K.disc(g, x, y - 24, 1.6, '#fff4d0'); }
    K.figure(g, 136, 164, 42, '#d8d4e0', { arm: true, visor: '#ffc060' }); K.line(g, [[150, 164], [152, 104]], '#d0d4dc', 1.4); K.poly(g, [[152, 104], [176, 109], [166, 114], [176, 120], [152, 118]], '#e04838');
    K.rover(g, 70, 150, 26, '#c8ccd4'); K.rocks(g, r, 10, hy + 10, H, '#2a1c22', '#c0b0e0');
  },
  'Minority Refuge': (g, r) => {
    K.backdrop(g, r, 'ice', { stars: 50 }); K.planet(g, r, 290, 40, 30, 'gas', { ring: true, light: [-0.8, -0.3], ringCol: '#cfe0ff' });
    K.ridge(g, r, 0.56, 22, '#7aa0c0', { lit: '#ffffff', depth: 40 }); const hy = K.ground(g, r, 0.68, '#a8c4d8', { far: false, lit: '#ffffff' });
    // a warm-lit dome on a cold moon, a line of people walking to its open door from the ship that brought them
    K.shuttle(g, 296, hy + 6, 78, -0.05, '#d8dce4'); K.line(g, [[272, hy + 12], [268, hy + 22]], '#70747e', 1.6); K.line(g, [[314, hy + 12], [318, hy + 22]], '#70747e', 1.6);
    K.glow(g, 124, hy - 10, 110, 'rgba(255,190,110,A)', 0.4);
    K.dome(g, 124, hy + 6, 68, { tint: '#ffe0b0', lit: 'rgba(255,190,110,A)', inner: (gg) => { for (let i = 0; i < 7; i++) K.block(gg, r, 74 + i * 15, hy + 6, 12, 14 + r() * 26 * (1 - Math.abs(i - 3) / 5), '#5a4a40', { win: 0.8, roof: i % 2 ? 'slope' : 'flat' }); K.tree(gg, r, 100, hy + 6, 14, 'round'); K.tree(gg, r, 150, hy + 6, 12, 'round'); } });
    g.fillStyle = '#3a4250'; g.beginPath(); g.roundRect(182, hy - 12, 20, 20, [6, 6, 0, 0]); g.fill(); g.fillStyle = '#ffe0a8'; g.fillRect(187, hy - 7, 10, 15); K.glow(g, 192, hy, 22, 'rgba(255,220,150,A)', 0.95);
    K.poly(g, [[186, hy + 8], [198, hy + 8], [236, H], [176, H]], 'rgba(255,214,150,0.25)');
    for (let i = 0; i < 9; i++) { const t = i / 8, x = 204 + t * 84, y = hy + 16 + Math.sin(t * 3) * 8 + t * 22; K.figure(g, x, y, 14 + t * 14 + (i % 3 ? 0 : -5), ['#d8a070', '#5a6a90', '#7a9a60', '#c080a0'][i % 4], { dir: -1 }); }
    K.snow(g, r, 40);
  },
  'Miranda Resort': (g, r) => {
    // from the resort's pool terrace: a glass wall onto Uranus, hanging over Miranda's ice cliffs
    K.backdrop(g, r, 'space', { stars: 120 }); K.nebula(g, r, ['#1a4a6a', '#2a3a7a'], 3, 0.12);
    arc(g, 196, 58, 80, 20, 'rgba(200,245,250,0.5)', 1.4, 0, 7, 1.25); arc(g, 196, 58, 70, 16, 'rgba(200,245,250,0.28)', 3, 0, 7, 1.25);
    K.sphere(g, 196, 58, 46, (gg) => { gg.fillStyle = K.rad(gg, 180, 44, 4, 196, 58, 50, [[0, '#dffcfa'], [0.6, '#8fdce0'], [1, '#4aa0b8']]); gg.fillRect(140, 0, 120, 120); }, { light: [-0.7, -0.4], atm: '#9fe8e8', spec: 0.1, night: 0.8 });
    arc(g, 196, 58, 80, 20, 'rgba(220,250,255,0.75)', 1.4, 0.1, Math.PI - 0.1, 1.25); arc(g, 196, 58, 70, 16, 'rgba(220,250,255,0.4)', 3, 0.1, Math.PI - 0.1, 1.25);
    K.ridge(g, r, 0.56, 44, '#6a88a8', { lit: '#e8ffff', rough: 3, depth: 60, rim: 'rgba(230,255,255,0.6)' }); K.ridge(g, r, 0.7, 16, '#3a4c68', { lit: '#bfe8f8', rough: 2, depth: 40 });
    g.fillStyle = '#10141e'; g.fillRect(0, 0, W, 7); for (const x of [56, 304]) g.fillRect(x - 1.5, 0, 3, 132);
    g.fillStyle = K.lin(g, 0, 130, 0, H, [[0, '#5a4038'], [1, '#18100e']]); g.fillRect(0, 130, W, 50); g.fillStyle = '#c8d0dc'; g.fillRect(0, 129, W, 1.6);
    K.disc(g, 190, 156, 104, '#0c3a48', 17); K.disc(g, 190, 155, 100, K.rad(g, 190, 150, 6, 190, 155, 100, [[0, '#aef4f0'], [0.6, '#3ab8c0'], [1, '#14707c']]), 15); K.glow(g, 190, 152, 110, 'rgba(120,240,235,A)', 0.4);
    for (let i = 0; i < 26; i++) { const a = r() * 7, d = Math.sqrt(r()); g.fillStyle = 'rgba(240,255,255,0.6)'; g.fillRect(190 + Math.cos(a) * 90 * d, 155 + Math.sin(a) * 12 * d, 4 + r() * 8, 0.8); }
    for (const [x, d] of [[60, 1], [316, -1]]) { K.line(g, [[x - d * 22, 150], [x + d * 6, 150], [x + d * 22, 138]], '#f4ecdc', 3.4); K.line(g, [[x - d * 16, 151], [x - d * 16, 157]], '#8a8478', 1.2); K.line(g, [[x + d * 6, 151], [x + d * 6, 157]], '#8a8478', 1.2);
      K.line(g, [[x - d * 18, 147], [x + d * 4, 147], [x + d * 14, 140]], '#c88a60', 4.4); K.disc(g, x + d * 18, 135, 3.6, '#c88a60'); K.glow(g, x - d * 34, 146, 14, 'rgba(255,190,110,A)', 0.9); K.line(g, [[x - d * 34, 146], [x - d * 34, 158]], '#3a3430', 1.2); }
    K.tree(g, r, 110, 142, 70, 'palm', '#3a9a50'); K.tree(g, r, 268, 140, 56, 'palm', '#2f8a48');
  },
  'Mohole': (g, r) => {
    K.backdrop(g, r, 'mars', { hy: 0.5 }); K.ridge(g, r, 0.5, 14, '#a86a4a', { lit: '#ffe0b0', depth: 40 }); K.ridge(g, r, 0.56, 4, '#7a4028', { lit: '#ffc890', depth: 120 });
    // the shaft: a vast round hole, its far wall lit from below, a column of hot air standing over it
    K.disc(g, 180, 128, 118, 'rgba(60,24,14,0.6)', 34); K.disc(g, 180, 128, 106, '#1a0806', 29);
    g.save(); g.beginPath(); g.ellipse(180, 128, 106, 29, 0, 0, 7); g.clip();
    for (let i = 0; i < 6; i++) arc(g, 180, 132 + i * 7, 104 - i * 9, 27 - i * 2, `rgba(255,${120 + i * 20},50,${0.25 + i * 0.1})`, 5, Math.PI, Math.PI * 2);
    K.glow(g, 180, 156, 90, 'rgba(255,170,60,A)', 1); g.restore();
    arc(g, 180, 128, 106, 29, 'rgba(255,214,160,0.6)', 1.2, 0, Math.PI);
    g.fillStyle = K.lin(g, 0, 10, 0, 140, [[0, 'rgba(255,200,130,0)'], [1, 'rgba(255,200,130,0.4)']]); K.poly(g, [[100, 128], [130, 0], [240, 0], [260, 128]], g.fillStyle);
    for (let i = 0; i < 5; i++) K.billow(g, r, 180 + (r() - 0.5) * 30, 100 - i * 22, 60 + i * 14, 20, '#fff0dc', 0.3 - i * 0.04);
    K.crane(g, 60, 132, 46, 40, '#d0a030'); K.block(g, r, 276, 122, 36, 14, '#4a4650', { win: 0.6 }); K.lights(g, r, 80, 280, 157, 26, '255,230,170', 3);
    K.figure(g, 300, 166, 28, '#e8e0d0', { dir: -1 }); K.rocks(g, r, 8, 160, H);
  },
  'Mohole Area': (g, r) => {
    // a cutaway through the crust: the works on a dry sea-bed above, the bore running down to the glowing mantle
    K.backdrop(g, r, 'dusk', { hy: 0.2 }); K.ridge(g, r, 0.2, 6, '#5a3040', { lit: '#ffb080', depth: 20 });
    const cols = ['#8a5234', '#6a3a28', '#7a4a3a', '#4a2a24', '#5a2a1c', '#3a1814'];
    for (let i = 0; i < 6; i++) K.ridge(g, r, 0.27 + i * 0.1, 4, cols[i], { rough: 1.6, depth: 26, rim: 'rgba(0,0,0,0.25)' });
    g.fillStyle = K.lin(g, 0, 130, 0, H, [[0, 'rgba(255,120,30,0)'], [0.5, 'rgba(255,130,40,0.75)'], [1, '#ffe090']]); g.fillRect(0, 130, W, 50);
    for (let i = 0; i < 12; i++) K.blob(g, r, r() * W, 160 + r() * 20, 30, 7, 'rgba(255,240,170,0.35)', 0.4);
    g.fillStyle = K.lin(g, 164, 0, 196, 0, [[0, '#1a0c0c'], [0.5, '#3a1a14'], [1, '#0c0606']]); K.poly(g, [[164, 48], [196, 48], [190, 156], [170, 156]], g.fillStyle);
    g.fillStyle = K.lin(g, 0, 48, 0, 160, [[0, 'rgba(255,170,70,0.1)'], [1, 'rgba(255,220,120,0.95)']]); K.poly(g, [[170, 48], [190, 48], [187, 158], [173, 158]], g.fillStyle); K.glow(g, 180, 156, 46, 'rgba(255,220,130,A)', 0.9);
    for (let y = 60; y < 150; y += 14) { g.fillStyle = 'rgba(200,205,220,0.6)'; g.fillRect(165, y, 30, 1.2); }
    K.stack(g, r, 180, 50, 26, 22, '#5a5660', '#ffd8b0', 26, 0.6); K.block(g, r, 120, 50, 40, 14, '#4a4a58', { win: 0.7 }); K.dome(g, 226, 50, 16, { lit: 'rgba(255,210,140,A)' }); K.pipe(g, 196, 300, 50, 3, '#c07050'); K.mast(g, 98, 50, 30);
  },
  'Mohole Excavation': (g, r) => {
    K.backdrop(g, r, 'dusk', { stars: 40, hy: 0.7 }); const hy = K.ground(g, r, 0.74, '#3e2018', { lit: '#ff9a60' });
    // the dig: a derrick straddling the shaft mouth, its drill string running down into the glow, spoil piling up beside
    K.poly(g, [[250, hy + 14], [302, hy - 26], [352, hy + 14]], K.lin(g, 250, 0, 352, 0, [[0, '#a05a3a'], [0.4, '#5a2e20'], [1, '#1c0c0a']])); K.line(g, [[226, hy + 18], [302, hy - 32]], '#2a2a34', 3.4); K.line(g, [[226, hy + 17], [302, hy - 33]], '#8a8f9a', 0.8);
    K.disc(g, 180, hy + 22, 96, 'rgba(90,40,24,0.7)', 18); K.disc(g, 180, hy + 22, 88, '#140806', 14); K.glow(g, 180, hy + 26, 100, 'rgba(255,150,50,A)', 0.95); arc(g, 180, hy + 22, 88, 14, 'rgba(255,214,150,0.8)', 1.2, 0, Math.PI);
    g.fillStyle = K.lin(g, 0, 0, 0, hy + 20, [[0, 'rgba(255,190,120,0)'], [1, 'rgba(255,190,120,0.35)']]); K.poly(g, [[130, hy + 20], [150, 0], [210, 0], [230, hy + 20]], g.fillStyle);
    for (let i = 0; i < 4; i++) K.billow(g, r, 180 + (r() - 0.5) * 30, 104 - i * 26, 50 + i * 12, 16, '#ffe0c0', 0.22 - i * 0.03);
    const L = (d, t) => [180 + d * (88 - 80 * t), hy + 20 - (hy + 4) * t];
    for (let i = 0; i < 6; i++) for (const d of [-1, 1]) { K.line(g, [L(d, i / 6), L(-d, (i + 1) / 6)], '#4a3c40', 1.3); if (d > 0) K.line(g, [L(-1, (i + 1) / 6), L(1, (i + 1) / 6)], '#4a3c40', 1.6); }
    for (const d of [-1, 1]) { K.line(g, [L(d, 0), L(d, 1)], '#241c22', 5.5); K.line(g, [[L(d, 0)[0] - 2, L(d, 0)[1]], [L(d, 1)[0] - 2, L(d, 1)[1]]], `rgba(255,180,110,${d < 0 ? 0.75 : 0.3})`, 1); }
    g.fillStyle = K.lin(g, 175, 0, 185, 0, [[0, '#f0f0f4'], [0.5, '#9a9eac'], [1, '#30323c']]); g.fillRect(175, 22, 10, hy + 6); for (let y = 40; y < hy + 20; y += 16) { g.fillStyle = '#4a4e5a'; g.fillRect(173.5, y, 13, 3); }
    g.fillStyle = K.lin(g, 160, 0, 200, 0, [[0, '#f0c040'], [1, '#7a5010']]); g.beginPath(); g.roundRect(160, 60, 40, 16, 4); g.fill(); g.fillStyle = '#2a2228'; g.fillRect(164, 10, 32, 10); K.glow(g, 180, 8, 9, 'rgba(255,80,60,A)', 0.9); K.disc(g, 180, 8, 1.2, '#ffffff');
    for (const d of [-1, 1]) { const p = L(d, 0.5); g.fillStyle = K.lin(g, p[0], p[1], 180, hy + 20, [[0, 'rgba(255,244,210,0.4)'], [1, 'rgba(255,244,210,0)']]); K.poly(g, [p, [180 - d * 20, hy + 26], [180 + d * 40, hy + 26]], g.fillStyle); K.glow(g, p[0], p[1], 12, 'rgba(255,250,225,A)', 1); }
    K.sparks(g, r, 180, hy + 16, 50, 40); K.block(g, r, 20, hy + 12, 40, 16, '#3a3440', { win: 0.7 }); K.rover(g, 86, hy + 40, 30, '#d8a020', { dish: false }); K.figure(g, 286, hy + 42, 26, '#d8c8a8', { dir: -1, arm: true }); K.rocks(g, r, 8, hy + 30, H, '#241210', '#ff9a60');
  },
  'Molecular Printing': (g, r) => {
    K.room(g, r, { wall: '#0c1a20', fy: 138, glow: '#50e0d0' });
    K.screen(g, r, 28, 30, 56, 40, 'lines', '90,240,220'); K.screen(g, r, 276, 30, 56, 40, 'map', '90,240,220');
    // the printer: a gantry of emitters whose beams knit a little habitat out of points of light, atom by atom
    g.fillStyle = K.lin(g, 0, 14, 0, 30, [[0, '#8a98a8'], [1, '#2a3440']]); g.beginPath(); g.roundRect(96, 14, 168, 14, 5); g.fill(); g.fillRect(100, 26, 6, 114); g.fillRect(254, 26, 6, 114);
    g.fillStyle = K.lin(g, 0, 136, 0, 150, [[0, '#5a6a78'], [1, '#1a222a']]); g.beginPath(); g.ellipse(180, 142, 70, 12, 0, 0, 7); g.fill(); arc(g, 180, 142, 62, 9, 'rgba(110,255,230,0.9)', 1);
    const at = (x, y, c, s = 2) => { K.glow(g, x, y, s * 3, `rgba(${c},A)`, 0.6); K.disc(g, x, y, s, `rgb(${c})`); };
    for (let j = 0; j < 8; j++) for (let i = 0; i < 9; i++) { const x = 148 + i * 8, y = 134 - j * 8, dx = (x - 180) / 34, top = 134 - Math.sqrt(Math.max(0, 1 - dx * dx)) * 54;   // a dome shape, built up to a ragged top edge
      if (y < top || (i > 4 && j > 9 - i)) continue; if (i < 8) K.line(g, [[x, y], [x + 8, y]], 'rgba(150,255,240,0.5)', 0.7); if (j) K.line(g, [[x, y], [x, y + 8]], 'rgba(150,255,240,0.5)', 0.7); at(x, y, (i + j) % 3 ? '120,255,230' : '255,200,110'); }
    for (const [x, tx] of [[130, 156], [180, 180], [230, 204]]) { K.poly(g, [[x - 6, 28], [x + 6, 28], [x + 2, 38], [x - 2, 38]], '#aab4c0'); K.beam(g, x, 38, tx, 96, '110,255,230', 1.1, 0.8); }
    K.sparks(g, r, 180, 98, 34, 30, '200,255,245'); K.figure(g, 304, 174, 48, '#d0dce0', { dir: -1, visor: '#70f0e0' }); K.consoleDesk(g, r, 20, 178, 90, 14, '#14242c', '110,255,230');
  },
  'Moss': (g, r) => {
    K.backdrop(g, r, 'ice', { stars: 0, hy: 0.4 }); K.clouds(g, r, 26, 5, '#e8f0f4', 0.5); K.ridge(g, r, 0.42, 16, '#6a7a80', { lit: '#ffffff', depth: 30 });
    K.water(g, r, 76, H, '#3a6a7a', { sky: '#d8ecf0', all: true, n: 60, glint: '240,250,255' }); K.haze(g, 50, 96, '#e8f4f4', 0.6);
    // a wet rock shore seen from ground level, the first green on Mars: cushions of moss over every stone
    const moss = (x, y, s) => K.disc(g, x, y, s, K.rad(g, x - s * 0.3, y - s * 0.4, 0, x, y, s, [[0, '#cfe470'], [0.45, '#5c9a34'], [1, '#234a1e']]), s * 0.55);
    for (const [x, y, rx] of [[256, 100, 22], [108, 104, 15]]) { for (let i = 0; i < 3; i++) arc(g, x, y + 5, rx + 3 + i * 7, 2.6 + i * 1.5, `rgba(240,252,255,${0.5 - i * 0.14})`, 0.8); K.blob(g, r, x, y + 2, rx, rx * 0.36, '#2a1c1a', 0.16, 10); for (let i = 0; i < 7; i++) moss(x - rx * 0.7 + i * rx * 0.23, y - 2 - Math.sin(i / 6 * Math.PI) * rx * 0.22, rx * 0.26); }
    const pts = K.ridgePts(r, 0.68, 18, 0.7); K.ridge(g, r, 0, 0, '#6a4434', { pts, lit: '#b89a80', depth: 80, dark: '#2a1814', rim: 'rgba(230,245,250,0.6)' });
    for (let k = 0; k < 4; k++) for (let x = -8; x < W + 8; x += 8) { if (r() < k * 0.27) continue; const px = x + r() * 6; moss(px, K.ridgeY(pts, px) + k * 10 + r() * 5 - 1, 7 + r() * 7 - k); }
    for (let i = 0; i < 80; i++) { const x = 70 + r() * 220, y = K.ridgeY(pts, x) + r() * 22; K.line(g, [[x, y], [x + (r() - 0.5) * 2, y - 5 - r() * 6]], 'rgba(226,244,140,0.9)', 0.7); K.disc(g, x, y - 9, 1.1, '#f0c858'); }   // spore stalks
    for (let i = 0; i < 16; i++) K.disc(g, 60 + r() * 240, 126 + r() * 34, 1.1, 'rgba(240,255,255,0.8)'); K.rocks(g, r, 8, 166, H, '#1c1212', '#8a6a58');
  },
  'Natural Preserve': (g, r) => {
    K.backdrop(g, r, 'mars'); K.sun(g, 182, 78, 7, '255,240,210'); K.ridge(g, r, 0.56, 12, '#c08a62', { lit: '#fff0c8', depth: 30 }); K.mesa(g, r, 320, 116, 64, 30, '#a05a3a');
    const hy = K.ground(g, r, 0.66, '#9a5232', { far: false, lit: '#ffe0b0' });
    // untouched Mars: a great weathered rock arch with the sun through it, seen from a small viewing gallery
    const j = (p) => p.map(([x, y]) => [x + (r() - 0.5) * 7, y + (r() - 0.5) * 6]), out = j([[70, 104], [80, 72], [100, 46], [122, 34], [150, 24], [184, 20], [220, 24], [248, 34], [268, 52], [282, 76], [290, 104]]), inn = j([[250, 110], [240, 86], [222, 70], [202, 62], [180, 58], [156, 62], [136, 74], [124, 92], [118, 112]]);
    const shape = [[60, 140], ...out, [302, 140], [256, 140], ...inn, [110, 140]];
    K.glow(g, 182, 82, 80, 'rgba(255,230,180,A)', 0.45); K.poly(g, shape, K.lin(g, 60, 0, 300, 0, [[0, '#d88a54'], [0.45, '#9a4c2a'], [1, '#3a160c']]));
    g.save(); g.beginPath(); shape.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.clip();
    for (let y = 26; y < 140; y += 7 + r() * 5) K.line(g, [[50, y + r() * 6], [130, y - 3 + r() * 6], [220, y + r() * 6], [310, y + 2 + r() * 6]], y % 3 < 1 ? 'rgba(255,200,150,0.22)' : 'rgba(40,10,0,0.22)', 1 + r() * 2.4, true);
    g.fillStyle = K.lin(g, 0, 20, 0, 70, [[0, 'rgba(255,224,170,0.45)'], [1, 'rgba(255,224,170,0)']]); g.fillRect(50, 14, 260, 60); g.restore();
    K.line(g, [[110, 140], ...inn.slice().reverse().slice(0, 6)], 'rgba(255,226,170,0.7)', 1.4); K.poly(g, [[112, 140], [254, 140], [300, 152], [150, 152]], 'rgba(40,14,6,0.3)');
    K.crater(g, 184, 136, 26, '#7a3c24'); K.rocks(g, r, 14, hy + 8, 152);
    g.fillStyle = K.lin(g, 0, 152, 0, H, [[0, '#4a4e5c'], [1, '#14161e']]); K.poly(g, [[40, 160], [320, 160], [340, 180], [20, 180]], g.fillStyle); g.fillStyle = '#c8d0dc'; g.fillRect(40, 148, 280, 1.4); for (let x = 40; x <= 320; x += 28) g.fillRect(x, 148, 1.4, 12);
    K.people(g, r, 150, 174, 3, 26, '#12141c', 0.8); K.people(g, r, 240, 176, 2, 22, '#12141c', 0.8);
  },
  'Nitrite Reducing Bacteria': (g, r) => {
    K.scope(g, W / 2, H / 2 + 4, 84, (gg) => {
      K.cells(gg, r, 180, 94, 84, 12, '#7a60c0', 'round', 9); K.cells(gg, r, 180, 94, 80, 26, '#f0a040', 'rod', 6);
      // one big bacterium in the middle, flagella trailing, giving off bubbles of nitrogen
      for (let i = 0; i < 4; i++) K.line(gg, [[146, 104 + i * 3], [128, 112 + i * 7], [112, 104 + i * 9], [98, 116 + i * 8]], 'rgba(255,200,120,0.7)', 1, true);
      gg.save(); gg.translate(184, 94); gg.rotate(-0.3); gg.fillStyle = K.lin(gg, 0, -18, 0, 18, [[0, '#ffd890'], [0.5, '#e88a30'], [1, '#8a3a10']]); gg.beginPath(); gg.roundRect(-44, -17, 88, 34, 17); gg.fill();
      gg.strokeStyle = 'rgba(255,240,200,0.8)'; gg.lineWidth = 1.2; gg.stroke(); for (let i = 0; i < 7; i++) K.disc(gg, -30 + i * 10, (i % 2 ? 4 : -4), 3.4, 'rgba(120,40,20,0.55)'); K.disc(gg, -24, -8, 14, 'rgba(255,255,240,0.25)', 4); gg.restore();
      for (let i = 0; i < 14; i++) { const x = 214 + r() * 34, y = 84 - i * 5 - r() * 6, s = 2 + r() * 4; K.disc(gg, x, y, s, 'rgba(170,220,255,0.3)'); arc(gg, x, y, s, s, 'rgba(210,240,255,0.9)', 0.7); }
    }, '#1c1436');
  },
  'Nitrogen Shipment': (g, r) => {
    K.backdrop(g, r, 'mars', { hy: 0.7 }); K.clouds(g, r, 36, 3, '#fff0e0', 0.3); K.sun(g, 56, 52, 5, '255,236,200', 0.7); const hy = K.ground(g, r, 0.74, '#8a4c30');
    // a freighter down on the pad, frosted nitrogen tanks rolling off its ramp, cold vapour boiling away
    K.disc(g, 180, hy + 22, 140, '#5a5a62', 15); arc(g, 180, hy + 22, 128, 12, 'rgba(255,220,120,0.7)', 1);
    const hull = (x, w, h, b) => { g.beginPath(); g.moveTo(x - w, b); g.lineTo(x - w, b - h * 0.5); g.quadraticCurveTo(x - w, b - h * 0.86, x, b - h); g.quadraticCurveTo(x + w, b - h * 0.86, x + w, b - h * 0.5); g.lineTo(x + w, b); g.closePath();
      g.fillStyle = K.lin(g, x - w, 0, x + w, 0, [[0, '#ffffff'], [0.4, '#c0c4cc'], [1, '#343844']]); g.fill(); K.poly(g, [[x - w * 0.7, b], [x - w * 0.9, b + 7], [x + w * 0.9, b + 7], [x + w * 0.7, b]], '#2a2c36'); };
    for (const d of [-1, 1]) { K.line(g, [[180 + d * 30, hy - 16], [180 + d * 74, hy + 22]], '#5a5e6a', 3); K.disc(g, 180 + d * 76, hy + 23, 7, '#3a3c46', 2); hull(180 + d * 46, 12, 58, hy + 2); }
    hull(180, 36, 108, hy + 4); K.glow(g, 180, hy + 14, 40, 'rgba(255,170,90,A)', 0.35);
    g.fillStyle = '#2a6ad0'; g.fillRect(144, hy - 34, 72, 6); for (const y of [-12, -56]) arc(g, 180, hy + y, 36, 5, 'rgba(20,24,34,0.35)', 0.8, 0, Math.PI);
    for (let i = 0; i < 5; i++) { const x = 156 + i * 12, y = hy - 68 - (2 - Math.abs(i - 2)) * -1.2; g.fillStyle = '#2a3040'; g.beginPath(); g.roundRect(x - 3.6, y - 3, 7.2, 6, 2); g.fill(); g.fillStyle = K.lin(g, 0, y - 2, 0, y + 2, [[0, '#bfeaff'], [1, '#3a78b0']]); g.beginPath(); g.roundRect(x - 2.6, y - 2, 5.2, 4, 1.4); g.fill(); }
    arc(g, 180, hy - 84, 27, 4, 'rgba(20,24,34,0.3)', 0.8, 0, Math.PI); for (const x of [160, 200]) K.line(g, [[x, hy - 54], [x, hy + 2]], 'rgba(20,24,34,0.18)', 0.7);
    g.fillStyle = '#ffd890'; g.beginPath(); g.roundRect(186, hy - 22, 18, 24, 3); g.fill(); K.glow(g, 195, hy - 8, 22, 'rgba(255,220,150,A)', 0.6); K.poly(g, [[186, hy + 2], [204, hy + 2], [252, hy + 26], [224, hy + 26]], '#4a4e5a');
    for (const [x, y, w] of [[234, hy + 24, 24], [264, hy + 30, 30], [84, hy + 26, 26]]) { K.tank(g, x, y, w, w * 1.3, '#dfeaf4', { mark: '#2a6ad0' }); K.billow(g, r, x + w / 2, y - w * 1.5, w * 1.4, w, '#e8f6ff', 0.45); }
    K.billow(g, r, 180, hy + 14, 170, 12, '#eef8ff', 0.4); K.figure(g, 300, hy + 44, 28, '#e8e4dc', { dir: -1, arm: true }); K.grass(g, r, hy + 34, H, 40, '#6aa040');
  },
  'Nitrogen from Titan': (g, r) => {
    K.backdrop(g, r, 'venus', { hy: 0.6 }); K.planet(g, r, 250, 50, 40, 'saturn', { light: [-0.7, -0.5], night: 0.3, tilt: -0.2 }); K.haze(g, 0, 120, '#e8a040', 0.55);
    K.ridge(g, r, 0.62, 14, '#8a5a20', { lit: '#ffe0a0', depth: 30 }); g.fillStyle = K.lin(g, 0, 118, 0, H, [[0, '#c08a30'], [0.3, '#5a3a14'], [1, '#1c1008']]); g.fillRect(0, 118, W, 62);
    for (let i = 0; i < 40; i++) { const t = r(); g.fillStyle = `rgba(255,220,140,${0.2 + r() * 0.4})`; g.fillRect(100 + r() * 220, 120 + t * 56, 4 + t * 16, 0.6 + t); }   // a methane sea
    // an extraction rig on the shore of the sea, balloon-floaters lifting the gas away into the smog
    K.ridge(g, r, 0.9, 6, '#2a1a0c', { lit: '#c08030' }); K.tank(g, 74, 164, 22, 40, '#a08a60', { lit: '#ffe0a0' }); K.tank(g, 100, 164, 16, 28, '#8a7850', { lit: '#ffe0a0' }); K.mast(g, 124, 164, 80, '#3a2a18', { beacon: '140,220,255' }); K.pipe(g, 40, 130, 166, 3, '#6a5030');
    for (const [x, y, s] of [[150, 108, 30], [176, 62, 44], [112, 40, 24], [214, 98, 18]]) { K.line(g, [[x - s * 0.2, y + s * 0.4], [x, y + s * 0.8], [x + s * 0.2, y + s * 0.4]], 'rgba(40,24,10,0.8)', 0.7); g.fillStyle = '#3a2a1c'; g.fillRect(x - s * 0.1, y + s * 0.78, s * 0.2, s * 0.14);
      K.disc(g, x, y, s * 0.5, K.rad(g, x - s * 0.2, y - s * 0.22, 1, x, y, s * 0.55, [[0, '#f4fbff'], [0.5, '#9ac8e8'], [1, '#2a4a70']]), s * 0.56); K.glow(g, x, y + s * 0.84, s * 0.3, 'rgba(140,220,255,A)', 0.8); }
  },
  'Nitrogen-Rich Asteroid': (g, r) => {
    K.backdrop(g, r, 'night', { stars: 70, hy: 0.7 }); K.clouds(g, r, 100, 4, '#6a70a0', 0.3);
    // seen from the ground: the bolide crossing the whole sky, breaking up, its blue-green light on the first meadows
    K.comet(g, r, 118, 76, 300, -0.42 - Math.PI, '150,255,220', 13); K.comet(g, r, 156, 104, 130, -0.5 - Math.PI, '170,220,255', 4); K.comet(g, r, 190, 78, 110, -0.36 - Math.PI, '190,255,200', 3);
    K.asteroid(g, r, 118, 76, 20, { ice: true }); K.glow(g, 112, 78, 60, 'rgba(200,255,235,A)', 0.9); K.sparks(g, r, 190, 60, 70, 40, '200,255,230');
    const hy = K.ground(g, r, 0.76, '#2a4a3a', { air: '#3a5a6a', lit: '#b0ffe0', amp: 16 }); K.grass(g, r, hy + 2, H, 260, '#4a9a6a');
    K.tree(g, r, 286, hy + 14, 38, 'pine', '#1f5a44', '#b0ffe0'); K.tree(g, r, 310, hy + 20, 50, 'pine', '#1f5a44', '#b0ffe0'); K.dome(g, 66, hy + 6, 22, { lit: 'rgba(255,210,140,A)' });
    K.people(g, r, 222, hy + 30, 2, 26, '#081410', 0.9); K.figure(g, 196, hy + 31, 30, '#16302a', { dir: -1, arm: true, visor: '#7adcc0' });   // someone pointing up at it
  },
  'Nitrophilic Moss': (g, r) => {
    K.backdrop(g, r, 'dusk', { stars: 0, hy: 0.36 }); K.sun(g, 250, 60, 6, '255,210,170'); K.clouds(g, r, 30, 4, '#ffc0a0', 0.4); K.ridge(g, r, 0.36, 12, '#5a4a6a', { lit: '#ffc0a0', depth: 30 });
    // a tundra plain quilted with moss in lime, ochre and crimson, a meltwater stream winding through to the sea
    g.fillStyle = K.lin(g, 0, 66, 0, H, [[0, '#7a6a4a'], [1, '#2a2a14']]); g.fillRect(0, 66, W, 114);
    const cs = ['#8ab830', '#b89a28', '#a03a48', '#4a8a2c', '#d0c040', '#7a2a50'];
    for (let i = 0; i < 90; i++) { const t = (i / 90) ** 1.6, y = 70 + t * 112; K.blob(g, r, r() * W, y, 12 + t * 46, 3 + t * 13, K.mix(cs[i % 6], '#ffd0a0', (1 - t) * 0.4, 0.9), 0.3, 8); }
    g.beginPath(); K.curve(g, [[244, 66], [236, 78], [262, 90], [200, 108], [150, 126], [214, 150], [130, 184]]); g.strokeStyle = '#1c3a4a'; g.lineWidth = 9; g.lineCap = 'round'; g.stroke(); g.strokeStyle = 'rgba(255,200,150,0.7)'; g.lineWidth = 3.5; g.stroke();
    g.fillStyle = K.lin(g, 0, 60, 0, 68, [[0, '#ffc090'], [1, '#5a6a8a']]); g.fillRect(0, 62, W, 5);
    for (let i = 0; i < 40; i++) { const x = r() * W, y = 130 + r() * 50; K.line(g, [[x, y], [x + 1, y - 5 - r() * 5]], 'rgba(240,220,140,0.8)', 0.7); K.disc(g, x + 1, y - 9, 1.1, i % 2 ? '#ff7a60' : '#ffe080'); }
    K.flock(g, r, 110, 40, 7, 4);
  },
  'Noctis City': (g, r) => {
    K.backdrop(g, r, 'dusk', { hy: 0.5, stars: 50 }); K.ridge(g, r, 0.5, 6, '#6a3a40', { lit: '#ffb080', depth: 30 }); K.glow(g, 180, 110, 150, 'rgba(255,170,110,A)', 0.4);
    // the city fills the floor of a canyon maze: towers between the walls, bridges strung across, a little mist at their feet
    for (const [d, c] of [[-1, '#6a3226'], [1, '#4a2220']]) { g.fillStyle = K.lin(g, 180 + d * 180, 0, 180 + d * 40, 0, [[0, K.mix(c, '#000000', 0.45)], [1, K.mix(c, '#ff9a60', d < 0 ? 0.4 : 0.12)]]); K.poly(g, [[180 + d * 190, -4], [180 + d * 124, 18], [180 + d * 108, 56], [180 + d * 84, 84], [180 + d * 78, 130], [180 + d * 60, 190], [180 + d * 190, 190]], g.fillStyle);
      for (let i = 0; i < 5; i++) K.line(g, [[180 + d * (126 + i * 12), 26 + i * 4], [180 + d * (82 + i * 16), 150 + i * 6]], 'rgba(0,0,0,0.2)', 1.5); K.lights(g, r, 180 + d * 125 - 30, 180 + d * 125 + 30, 100, 26, '255,200,130', 60); }
    for (let i = 0; i < 15; i++) { const x = 104 + i * 10.2 + r() * 4, h = 34 + r() * 60 * (1 - Math.abs(i - 7) / 10); K.tower(g, r, x, 172, 7 + r() * 6, h, { round: r() < 0.3, dens: 0.65, col: '#2e3350', lit: '#ffb890' }); }
    K.tower(g, r, 169, 172, 22, 128, { spire: 20, col: '#343a60', dens: 0.75, win: '160,230,255', lit: '#ffc0a0' }); K.glow(g, 180, 24, 16, 'rgba(160,230,255,A)', 0.9);
    for (const [y, a] of [[66, 0.9], [100, 0.6]]) { K.line(g, [[84, y], [180, y + 8], [276, y]], `rgba(225,230,245,${a})`, 2, true); K.lights(g, r, 92, 268, y + 5, 26, '255,236,180', 3); }
    K.billow(g, r, 180, 178, 150, 8, '#e0a098', 0.2, 8); K.lights(g, r, 100, 260, 164, 60, '255,214,150', 12);
  },
  'Noctis Farming': (g, r) => {
    K.backdrop(g, r, 'mars', { hy: 0.3 }); K.sun(g, 246, 26, 5, '255,240,210', 0.8);
    K.mesa(g, r, 296, 72, 170, 44, '#a8623e'); K.mesa(g, r, 84, 70, 160, 34, '#b87a52'); K.haze(g, 20, 74, '#f4c898', 0.55);   // the far walls of the canyon
    // contour terraces stepping down the canyon side like paddies: green beds, red risers, a thread of water on each
    const base = K.ridgePts(r, 0.36, 13, 0.5), tops = []; let y = 0;
    for (let i = 0; i < 5; i++) { const th = 12 + i * 4.5, sh = (dy) => base.map(([x, yy]) => [x, yy + dy]);
      K.ridge(g, r, 0, 0, i % 2 ? '#5c9a3a' : '#6eac44', { pts: sh(y), lit: '#e8ffb0', depth: th + 6, dark: '#2f6a2c', rim: 'rgba(170,225,255,0.75)', rimW: 1 + i * 0.3 }); tops.push([y, th]);
      for (let x = 4; x < W; x += 7 + i * 2.4) { const yy = K.ridgeY(base, x) + y; K.line(g, [[x, yy + 3], [x - 2 - i, yy + th - 1]], 'rgba(20,70,24,0.35)', 0.8 + i * 0.2); }
      y += th; K.ridge(g, r, 0, 0, '#9a5230', { pts: sh(y), lit: '#ffc890', depth: 10, dark: '#4a2012' }); y += 4 + i * 1.6; }
    const at = (x, i, f) => K.ridgeY(base, x) + tops[i][0] + tops[i][1] * f;
    K.greenhouse(g, 196, at(226, 2, 0.8), 64, 11); K.greenhouse(g, 40, at(60, 1, 0.85), 44, 8); K.tank(g, 300, at(308, 2, 0.8), 14, 20, '#c8d4e0', { mark: '#3a8ad0' });
    K.figure(g, 150, at(150, 3, 0.85), 22, '#e8e4dc', { arm: true }); K.figure(g, 110, at(110, 2, 0.9), 15, '#e0d8c0', { dir: -1 }); K.rover(g, 262, at(262, 3, 0.9), 28, '#d8c060', { dish: false });
    K.haze(g, 60, 110, '#f8d0a0', 0.22);
  },
  'Nuclear Zone': (g, r) => {
    K.backdrop(g, r, 'storm', { hy: 0.74 }); const hy = K.ground(g, r, 0.78, '#3a1c14', { lit: '#ffb060', amp: 10 });
    K.glow(g, 180, hy, 230, 'rgba(255,150,50,A)', 0.6);
    // the mushroom cloud: stem, a boiling cap lit from the fire beneath it, a shock ring racing out along the ground
    g.fillStyle = K.lin(g, 150, 0, 210, 0, [[0, '#ffd890'], [0.5, '#c0602a'], [1, '#3a1810']]); g.beginPath(); g.moveTo(132, hy + 4); g.quadraticCurveTo(170, hy - 16, 164, 60); g.lineTo(196, 60); g.quadraticCurveTo(190, hy - 16, 228, hy + 4); g.fill();
    const puffs = []; for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = Math.sqrt(r()); puffs.push([180 + Math.cos(a) * 66 * d, 46 + Math.sin(a) * 22 * d - (1 - d) * 8, 11 + r() * 9 + (1 - d) * 6]); }
    for (const [x, y, s] of puffs.sort((a, b) => a[1] - b[1])) { const t = Math.min(1, Math.abs(x - 180) / 70); K.disc(g, x, y, s, K.rad(g, x + (180 - x) * 0.2, y + s * 0.55, 1, x, y, s, [[0, K.mix('#fff4c8', '#f0a060', t)], [0.55, K.mix('#d87030', '#8a3a1c', t)], [1, '#34160e']])); }
    for (let i = 0; i < 9; i++) { const x = 124 + i * 14 + (r() - 0.5) * 8, s = 7 + r() * 9; K.disc(g, x, 68 + Math.cos((i - 4) * 0.4) * -4 + 4, s, K.rad(g, x, 72, 1, x, 66, s, [[0, '#fff0c0'], [0.6, '#e07a38'], [1, '#5a2414']])); }   // the curling underside
    K.glow(g, 180, 74, 60, 'rgba(255,220,130,A)', 0.7); arc(g, 180, 104, 44, 7, 'rgba(255,200,150,0.5)', 5); K.billow(g, r, 180, hy, 160, 14, '#ffd0a0', 0.6, 12);
    for (const [rx, a] of [[120, 0.8], [158, 0.4]]) arc(g, 180, hy + 6, rx, rx * 0.11, `rgba(255,230,180,${a})`, 2);
    K.glow(g, 180, hy, 44, 'rgba(255,255,230,A)', 1); K.sparks(g, r, 180, 80, 120, 40, '255,200,130');
    K.mesa(g, r, 316, hy + 6, 60, 26, '#2a120c', '#ffb060'); K.block(g, r, 40, hy + 8, 22, 12, '#1c0c0a', { win: 0 }); K.tree(g, r, 78, hy + 8, 18, 'dead', '#1c0c0a'); K.rocks(g, r, 12, hy + 12, H, '#1c0c08', '#ffb060');
  },
};
