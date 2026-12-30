// pack_e.js -- per-card pictures (see pack_a.js for the conventions and exemplars).
import * as K from './kit.js';
const { W, H } = K;

// local helpers
// a shaded ball (pressure tank, balloon, lamp)
const ball = (g, x, y, R, col, hi = '#ffffff') => { g.fillStyle = K.rad(g, x - R * 0.35, y - R * 0.4, R * 0.05, x, y, R, [[0, K.mix(col, hi, 0.7)], [0.5, col], [1, K.mix(col, '#000000', 0.65)]]); g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); };
// a striped parachute at (x, y) width s carrying a venting canister
const chute = (g, r, x, y, s, gas) => {
  for (let i = -2; i <= 2; i++) K.line(g, [[x + i * s * 0.24, y], [x, y + s * 0.95]], 'rgba(240,235,225,0.55)', 0.5);
  for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#e8e2d8' : '#d8552e'; g.beginPath(); g.moveTo(x - s / 2 + i * s / 5, y); g.quadraticCurveTo(x - s / 2 + i * s / 5 + (i - 2) * s * 0.02, y - s * 0.5, x, y - s * 0.52); g.quadraticCurveTo(x - s / 2 + (i + 1) * s / 5 + (i - 2) * s * 0.02, y - s * 0.5, x - s / 2 + (i + 1) * s / 5, y); g.fill(); }
  g.fillStyle = K.lin(g, 0, y - s * 0.5, 0, y, [[0, 'rgba(255,255,255,0.25)'], [1, 'rgba(0,0,0,0.3)']]); g.beginPath(); g.ellipse(x, y, s / 2, s * 0.52, 0, Math.PI, 0); g.fill();
  K.billow(g, r, x + s * 0.3, y + s * 0.8, s * 1.1, s * 0.5, gas, 0.5, 7);
  g.fillStyle = K.lin(g, x - s * 0.1, 0, x + s * 0.1, 0, [[0, '#e8ecf0'], [1, '#50545e']]); g.beginPath(); g.roundRect(x - s * 0.09, y + s * 0.9, s * 0.18, s * 0.4, s * 0.06); g.fill(); g.fillStyle = '#e8c020'; g.fillRect(x - s * 0.09, y + s * 1.02, s * 0.18, s * 0.07);
};
// a regular hexagon
const hex = (g, x, y, R, fill, stroke) => { const p = []; for (let i = 0; i < 6; i++) p.push([x + Math.cos(i * Math.PI / 3) * R, y + Math.sin(i * Math.PI / 3) * R]); K.poly(g, p, fill, stroke, 0.6); };
// a flower on a stem
const flower = (g, x, base, h, col) => { K.line(g, [[x, base], [x + 2, base - h * 0.5], [x, base - h]], '#3f8a3a', Math.max(0.8, h * 0.05), true); for (let i = 0; i < 6; i++) K.disc(g, x + Math.cos(i * 1.047) * h * 0.16, base - h + Math.sin(i * 1.047) * h * 0.16, h * 0.13, col); K.disc(g, x, base - h, h * 0.1, '#f8d040'); };

// a standing person in silhouette (curved shoulders, waist, legs, feet, jointed arms). o: {dir, arm: raise the dir-side arm
// (hand at x + dir*0.27h, base - h), rim: colour of an edge light, rimSide: 1 right | -1 left}
const person = (g, x, base, h, col = '#0c0a0e', o = {}) => {
  const d = o.dir ?? 1;
  const body = (c, dx) => {
    g.save(); g.translate(x + dx, base); g.scale(h, h); g.fillStyle = c;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(-s * 0.006, -0.845); g.lineTo(s * 0.036, -0.845); g.bezierCurveTo(s * 0.06, -0.826, s * 0.13, -0.822, s * 0.152, -0.782);
      g.bezierCurveTo(s * 0.166, -0.74, s * 0.128, -0.66, s * 0.116, -0.58); g.bezierCurveTo(s * 0.11, -0.52, s * 0.124, -0.48, s * 0.127, -0.43);
      g.lineTo(s * 0.12, -0.22); g.lineTo(s * 0.104, -0.035); g.lineTo(s * 0.142, 0); g.lineTo(s * 0.036, 0); g.lineTo(s * 0.036, -0.04); g.lineTo(s * 0.012, -0.4); g.lineTo(-s * 0.006, -0.42); g.closePath(); g.fill();
      K.line(g, o.arm && s === d ? [[s * 0.128, -0.775], [s * 0.225, -0.86], [s * 0.27, -1.0]] : [[s * 0.128, -0.775], [s * 0.168, -0.62], [s * 0.156, -0.465]], c, 0.066);
    }
    g.fillStyle = c; g.fillRect(-0.03, -0.875, 0.06, 0.05); g.beginPath(); g.ellipse(d * 0.008, -0.918, 0.07, 0.082, 0, 0, 7); g.fill();
    g.restore();
  };
  if (o.rim) body(o.rim, (o.rimSide ?? 1) * h * 0.022);
  body(col, 0);
};

export default {
  'Ice Moon Colony': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 110 }); K.planet(g, r, 258, 50, 56, 'jupiter', { light: [-0.9, -0.2] });
    K.ridge(g, r, 0.62, 18, '#6f97b8', { lit: '#ffffff', rough: 1.6, rim: 'rgba(255,255,255,0.55)' });
    const hy = K.ground(g, r, 0.72, '#a6c6dc', { far: false, lit: '#ffffff' });
    K.disc(g, 200, 154, 84, '#0b2c48', 11); K.disc(g, 194, 152, 68, 'rgba(60,140,190,0.55)', 7);              // the melt-water pool cut in the ice
    for (let i = 0; i < 14; i++) g.fillStyle = 'rgba(230,248,255,0.6)', g.fillRect(146 + r() * 104, 148 + r() * 10, 3 + r() * 8, 0.8);
    K.billow(g, r, 232, 132, 26, 40, '#e8f6ff', 0.3, 6);
    K.dome(g, 164, hy + 6, 50, { tint: '#bfe6ff', lit: 'rgba(255,214,140,A)' }); K.tower(g, r, 150, hy + 6, 12, 26, { round: true, dens: 0.7, col: '#4a6078', lit: '#ffffff' }); K.tower(g, r, 166, hy + 6, 14, 18, { dens: 0.7, col: '#40546c', lit: '#ffffff' }); K.tower(g, r, 180, hy + 6, 10, 12, { dens: 0.7, col: '#4a6078', lit: '#ffffff' });
    K.hab(g, 216, hy + 8, 46, 11, '#d4dae2'); K.hab(g, 70, hy + 8, 42, 10, '#c4ccd6'); K.mast(g, 96, hy + 2, 40, '#b0b8c4', { beacon: '120,220,255' });
    K.figure(g, 112, 160, 20, '#f0f0ec', { visor: '#70d0ff' });
  },
  'Immigrant City': (g, r) => {
    K.backdrop(g, r, 'mars'); K.sun(g, 92, 34, 5, '255,236,200', 0.7); K.clouds(g, r, 44, 3, '#ffe4c8', 0.25); const hy = K.ground(g, r, 0.64, '#8a4a30');
    for (let i = 0; i < 16; i++) { const t = Math.abs(i - 7.5) / 8; K.tower(g, r, 66 + i * 13 + r() * 3, hy + 8, 9 + r() * 5, (22 + r() * 46) * (1 - t * 0.65), { col: ['#4a3a3a', '#3a4050', '#5a4638'][i % 3], round: r() < 0.35, dens: 0.6 }); }
    K.haze(g, hy - 40, hy + 8, '#e0a070', 0.3); K.dome(g, 172, hy + 8, 116, { h: 0.62, tint: '#ffe8c8' });
    g.fillStyle = K.lin(g, 0, hy + 8, 0, H, [[0, 'rgba(255,216,170,0.4)'], [1, 'rgba(255,216,170,0.08)']]); K.poly(g, [[166, hy + 8], [178, hy + 8], [262, H], [96, H]], g.fillStyle);   // the road in
    g.fillStyle = '#2a2026'; g.beginPath(); g.roundRect(160, hy - 12, 24, 20, [10, 10, 0, 0]); g.fill(); g.fillStyle = 'rgba(255,226,160,0.95)'; g.beginPath(); g.roundRect(164, hy - 8, 16, 16, [8, 8, 0, 0]); g.fill(); K.glow(g, 172, hy, 26, 'rgba(255,214,140,A)', 0.7);   // the gate
    for (const k of [-0.3, 0.25]) K.line(g, [[296 + k * 50, hy + 2], [296 + k * 58, hy + 12]], '#50545e', 1.4); g.save(); g.translate(296, hy - 2); g.scale(-1, 1); K.shuttle(g, 0, 0, 56, 0, '#e8eaee'); g.restore(); K.billow(g, r, 292, hy + 12, 60, 6, '#f0c8a0', 0.3);
    g.save(); g.translate(262, 30); g.scale(-1, 1); K.shuttle(g, 0, 0, 24, 0.4, '#d8dce4', { flame: 8 }); g.restore();
    for (let i = 0; i < 12; i++) { const t = i / 11, y = hy + 11 + t * t * 58, h = 6 + t * t * 40, x = 172 + (i % 2 ? 1 : -1) * (2 + t * 34) + (r() - 0.5) * 6 + t * 6;   // the newcomers walking up to the gate
      person(g, x, y, h, K.mix('#3a2428', '#120c10', t), { dir: i % 2 ? -1 : 1, rim: 'rgba(255,214,170,' + (0.25 + t * 0.4) + ')', rimSide: -1 }); if (i % 3 === 1) { g.fillStyle = K.mix('#6a4a3a', '#2a1c18', t); g.beginPath(); g.roundRect(x + h * 0.2, y - h * 0.3, h * 0.2, h * 0.24, h * 0.04); g.fill(); } }
  },
  'Immigration Shuttles': (g, r) => {
    K.backdrop(g, r, 'space'); K.planet(g, r, 64, 176, 124, 'earth', { light: [0.7, -0.7] }); K.planet(g, r, 306, 34, 9, 'luna', { light: [-0.7, 0.4] });
    K.shuttle(g, 96, 96, 30, -0.3, '#c8ccd4', { flame: 12 }); K.shuttle(g, 136, 128, 44, -0.3, '#d8dce4', { flame: 18 });
    K.shuttle(g, 206, 86, 118, -0.3, '#eceef2', { flame: 46 });
    g.save(); g.translate(206, 86); g.rotate(-0.3); for (let i = 0; i < 11; i++) { g.fillStyle = 'rgba(255,220,150,0.95)'; g.fillRect(-46 + i * 6.4, -2, 3.4, 2.6); } g.fillStyle = '#d04030'; g.fillRect(-58, 5, 88, 1.6); g.restore();   // a long row of cabin windows
    K.sparks(g, r, 120, 120, 60, 14, '255,220,170');
  },
  'Impactor Swarm': (g, r) => {
    K.backdrop(g, r, 'night', { stars: 70 }); K.nebula(g, r, ['#6a2a3a', '#3a2a5a'], 4, 0.18);
    const hy = K.ground(g, r, 0.76, '#4a2a22', { lit: '#ff9a60', air: '#6a3a4a' });
    for (let i = 0; i < 11; i++) { const x = 40 + r() * 280, y = 16 + r() * 100; K.comet(g, r, x, y, 40 + r() * 60, 2.15, '255,170,90', 1.2 + r() * 2); }
    K.comet(g, r, 184, 86, 170, 2.15, '255,180,100', 11); K.asteroid(g, r, 184, 86, 24, { glow: true, gx: -0.5, gy: 0.6 });
    K.blast(g, r, 96, hy - 2, 20); K.blast(g, r, 262, hy + 2, 12); K.billow(g, r, 96, hy - 14, 50, 22, '#c07050', 0.4); K.rocks(g, r, 10, hy + 8, H, '#2a1614', '#ff9a60');
  },
  'Import of Advanced GHG': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 120 }); K.sun(g, 40, 24, 3, '255,240,210', 0.8); K.planet(g, r, 180, 356, 252, 'mars', { light: [-0.3, -0.95] });
    K.billow(g, r, 180, 124, 200, 14, '#7fffb0', 0.2, 10);                                                         // the gas spreading through the upper air
    for (let i = 0; i < 8; i++) K.billow(g, r, 214 - i * 5 + (r() - 0.5) * 6, 78 + i * 6, 10 + i * 6, 9 + i * 1.5, '#8fffc0', 0.26, 5);
    K.ship(g, r, 186, 52, 216, { dir: -1, rot: -0.07, rad: false, dish: false });                                  // the tanker, venting as it skims the planet
    g.save(); g.translate(186, 52); g.rotate(-0.07);
    for (let i = 0; i < 3; i++) { const x = -10 + i * 27; g.fillStyle = K.lin(g, 0, -23, 0, 23, [[0, '#f4f8f4'], [0.4, '#b0bab4'], [1, '#2c3832']]); g.beginPath(); g.roundRect(x, -23, 24, 46, 10); g.fill();
      g.fillStyle = K.lin(g, 0, -8, 0, 8, [[0, '#a0ffc8'], [0.45, '#30c878'], [1, '#0c4a2c']]); g.fillRect(x, -7, 24, 14); g.strokeStyle = 'rgba(20,40,30,0.45)'; g.lineWidth = 0.8; for (const k of [-15, 15]) { g.beginPath(); g.moveTo(x + 1, k); g.lineTo(x + 23, k); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.roundRect(x + 4, -20, 16, 3, 1.5); g.fill(); K.glow(g, x + 12, 0, 17, 'rgba(120,255,170,A)', 0.45); }
    g.restore();
  },
  'Imported GHG': (g, r) => {
    K.backdrop(g, r, 'dusk', { stars: 20 }); K.clouds(g, r, 46, 3, '#e0a0a0', 0.25);
    const hy = K.ground(g, r, 0.8, '#5a2e26', { amp: 20 }); K.mesa(g, r, 62, hy + 2, 70, 34, '#5a2a22'); K.mesa(g, r, 316, hy + 2, 60, 24, '#5a2a22');
    K.billow(g, r, 180, hy + 4, 300, 22, '#d8e060', 0.28, 14);
    chute(g, r, 96, 62, 30, '#d8e060'); chute(g, r, 270, 48, 24, '#d8e060'); chute(g, r, 184, 66, 62, '#e0e870');
    K.rocks(g, r, 10, hy + 6, H);
  },
  'Imported Hydrogen': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 100 });
    K.sphere(g, 300, 196, 150, (gg) => { gg.fillStyle = '#b5532f'; gg.fillRect(140, 40, 320, 320); for (let i = 0; i < 9; i++) K.blob(gg, r, 180 + r() * 200, 60 + r() * 90, 20 + r() * 40, 8 + r() * 14, i % 3 ? 'rgba(40,100,170,0.85)' : 'rgba(150,70,40,0.6)', 0.4); }, { atm: '#9fc8ff', light: [-0.5, -0.9] });
    { const p = []; for (let i = 0; i <= 28; i++) p.push([80 + i * 6, i % 2 ? 85 : 76]); K.line(g, p, '#555a68', 1.1); K.line(g, [[80, 76], [250, 76]], '#9aa0ae', 1.2); K.line(g, [[80, 85], [250, 85]], '#3a3e4a', 1.2); }   // the tanker's truss spine
    K.glow(g, 56, 80.5, 30, 'rgba(150,210,255,A)', 0.9); for (const [w, l, c] of [[15, 62, 'rgba(120,180,255,0.45)'], [9, 46, 'rgba(190,230,255,0.75)'], [3.5, 30, 'rgba(255,255,255,0.95)']]) { g.fillStyle = K.lin(g, 58, 0, 58 - l, 0, [[0, c], [1, 'rgba(120,180,255,0)']]); K.poly(g, [[58, 80.5 - w], [58 - l, 80.5], [58, 80.5 + w]], g.fillStyle); }
    g.fillStyle = K.lin(g, 0, 62, 0, 99, [[0, '#b4bac6'], [0.45, '#5a606c'], [1, '#1c1e26']]); g.beginPath(); g.moveTo(80, 75); g.bezierCurveTo(72, 74, 64, 69, 58, 62); g.lineTo(58, 99); g.bezierCurveTo(64, 92, 72, 87, 80, 86); g.closePath(); g.fill(); g.beginPath(); g.roundRect(79, 68, 5, 25, 1.5); g.fill();
    for (let i = 0; i < 4; i++) { ball(g, 104 + i * 36, 62, 17, '#dfe8f2'); ball(g, 104 + i * 36, 99, 17, '#cfd8e6'); g.fillStyle = 'rgba(80,150,220,0.8)'; g.fillRect(100 + i * 36, 77, 8, 7); for (const y of [62, 99]) { g.strokeStyle = 'rgba(60,80,110,0.45)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(104 + i * 36, y, 17, 4.5, 0, 0, Math.PI); g.stroke(); g.beginPath(); g.ellipse(104 + i * 36, y, 6, 17, 0, -1.57, 1.57); g.stroke(); } }
    K.glow(g, 160, 80, 110, 'rgba(150,200,255,A)', 0.14);
    g.fillStyle = K.lin(g, 0, 68, 0, 94, [[0, '#f0f2f6'], [1, '#5a606c']]); g.beginPath(); g.moveTo(246, 68); g.lineTo(268, 70); g.quadraticCurveTo(286, 80, 268, 92); g.lineTo(246, 94); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,220,150,0.95)'; for (let i = 0; i < 4; i++) g.fillRect(250 + i * 5, 83, 3, 2.4);
    g.fillStyle = 'rgba(40,80,130,0.95)'; g.beginPath(); g.moveTo(262, 71.5); g.quadraticCurveTo(274, 73, 279, 79.5); g.lineTo(270, 79.5); g.quadraticCurveTo(267, 76, 260, 75); g.closePath(); g.fill(); K.line(g, [[264, 72.5], [272, 74.5], [276.5, 78.5]], 'rgba(190,230,255,0.8)', 0.6, true);
  },
  'Imported Nitrogen': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 130 }); K.nebula(g, r, ['#203a6a', '#2a5a6a'], 4, 0.16); K.sun(g, 40, 30, 3, '255,240,210', 0.8);
    K.planet(g, r, 318, 150, 46, 'mars', { light: [-0.9, -0.4] });
    K.comet(g, r, 150, 96, 150, -0.25, '200,235,255', 12); K.asteroid(g, r, 150, 96, 40, { ice: true });
    for (const [x, y] of [[250, 58], [262, 108]]) { K.line(g, [[170, 86 + (y - 80) * 0.25], [x - 14, y]], 'rgba(230,240,255,0.7)', 0.6); K.ship(g, r, x, y, 40, { rad: false, flameCol: '255,190,120' }); }   // two tugs hauling the ice block on cables
    K.sparks(g, r, 110, 100, 60, 30, '220,240,255');
  },
  'Indentured Workers': (g, r) => {
    K.room(g, r, { wall: '#2e1c14', fy: 142, glow: '#e08848' });
    for (let i = 0; i < 6; i++) { const k = 1 - i * 0.14; g.strokeStyle = 'rgba(170,100,56,' + (0.3 + i * 0.1) + ')'; g.lineWidth = 6 * k; g.beginPath(); g.ellipse(180, 142, 186 * k, 130 * k, 0, Math.PI, 0); g.stroke(); K.glow(g, 180, 142 - 130 * k, 18 * k, 'rgba(255,180,100,A)', 0.6); }   // the mine gallery's ribs and lamps
    K.glow(g, 180, 126, 84, 'rgba(255,170,90,A)', 0.6); g.fillStyle = 'rgba(255,214,160,0.4)'; g.beginPath(); g.ellipse(180, 142, 30, 26, 0, Math.PI, 0); g.fill();
    for (const k of [-1, 1]) K.line(g, [[180 + k * 7, 142], [180 + k * 74, 184]], '#7a5640', 1.8); for (let i = 0; i < 6; i++) { const t = (i + 1) / 6, y = 142 + t * t * 40; K.line(g, [[180 - 10 - t * t * 66, y], [180 + 10 + t * t * 66, y]], 'rgba(20,10,8,0.5)', 1 + t * 2); }
    K.poly(g, [[238, 74], [350, 66], [350, 72], [238, 80]], '#1c1214'); for (let x = 244; x < 350; x += 12) K.line(g, [[x, 74], [x, 58]], '#2c2020', 1); K.line(g, [[238, 60], [350, 52]], '#2c2020', 1.4);
    K.screen(g, r, 256, 28, 34, 22, 'bars', '255,90,60'); person(g, 310, 72, 42, '#08060a', { dir: -1, rim: 'rgba(255,110,70,0.7)', rimSide: -1 });             // the overseer on his gantry
    K.poly(g, [[150, 132], [210, 132], [203, 158], [157, 158]], K.lin(g, 150, 0, 210, 0, [[0, '#4a3a34'], [0.5, '#8a6a58'], [1, '#2a1c18']])); for (const x of [165, 195]) { K.disc(g, x, 160, 6, '#140c0a'); K.disc(g, x, 160, 2.2, '#8a6a58'); }   // the ore cart
    for (let i = 0; i < 7; i++) K.blob(g, r, 158 + i * 7.4, 131 - Math.sin(i / 6 * Math.PI) * 7, 7, 5, i % 2 ? '#c8803a' : '#8a5630', 0.3, 6); K.glow(g, 180, 126, 22, 'rgba(255,200,120,A)', 0.4);
    for (const [x, b, h] of [[62, 170, 50], [116, 176, 58], [246, 176, 58], [300, 170, 50]]) { const f = x < 180 ? 1 : -1; g.save(); g.translate(x, b); g.rotate(f * 0.1);   // a file of miners trudging in, picks on their shoulders
      K.line(g, [[f * 0.17 * h, -h * 0.5], [-f * 0.3 * h, -h * 1.04]], '#8a6444', h * 0.035); g.strokeStyle = '#a89c94'; g.lineWidth = h * 0.05; g.lineCap = 'round'; g.beginPath(); g.arc(-f * 0.16 * h, -h * 0.9, h * 0.21, f > 0 ? Math.PI * 0.93 : Math.PI * 1.57, f > 0 ? Math.PI * 1.43 : Math.PI * 2.07); g.stroke();
      person(g, 0, 0, h, '#1e1410', { dir: f, rim: 'rgba(255,190,120,0.85)', rimSide: f });
      K.line(g, [[f * 0.128 * h, -h * 0.775], [f * 0.2 * h, -h * 0.62], [f * 0.17 * h, -h * 0.5]], '#1e1410', h * 0.066);
      K.glow(g, f * h * 0.08, -h * 0.95, h * 0.3, 'rgba(255,230,170,A)', 0.8); K.disc(g, f * h * 0.075, -h * 0.95, 1.4, '#fff8e0'); g.restore(); }
  },
  'Industrial Center': (g, r) => {
    K.backdrop(g, r, 'storm'); K.glow(g, 250, 110, 190, 'rgba(255,150,80,A)', 0.4); K.sun(g, 290, 58, 6, '255,200,140', 0.9); const hy = K.ground(g, r, 0.74, '#6e4028', { lit: '#ffb070' });
    for (let i = 0; i < 9; i++) K.tower(g, r, 20 + i * 11, hy + 2, 8, 12 + r() * 26, { col: '#5a4038', dens: 0.4 }); K.dome(g, 60, hy + 2, 44, { h: 0.5, tint: '#ffd8b0' }); K.haze(g, hy - 50, hy + 4, '#c07840', 0.4);
    K.stack(g, r, 150, hy + 6, 12, 82, '#7a6658', '#d8c0a8', -46, 0.5); K.stack(g, r, 182, hy + 6, 14, 98, '#86705e', '#e0c8b0', -56, 0.55); K.stack(g, r, 250, hy + 6, 11, 70, '#7a6658', '#c8b098', -40, 0.4);
    for (let i = 0; i < 4; i++) K.block(g, r, 128 + i * 26, hy + 8, 26, 34, '#74686c', { roof: 'slope', win: 0.35, lit: '#ffc890' });     // saw-tooth factory hall
    K.block(g, r, 232, hy + 8, 50, 22, '#5a5a68', { win: 0.6, stripe: 'rgba(255,170,60,0.8)', lit: '#ffc890' }); K.tank(g, 92, hy + 8, 18, 30, '#b8b0a0'); K.tank(g, 112, hy + 8, 14, 22, '#a8a090');
    K.pipe(g, 60, 300, hy + 16, 3.5, '#9a8a78'); K.crane(g, 296, hy + 8, 52, -30, '#c89030'); K.glow(g, 180, hy, 90, 'rgba(255,140,60,A)', 0.45); for (let i = 0; i < 4; i++) K.glow(g, 141 + i * 26, hy - 4, 12, 'rgba(255,190,110,A)', 0.6); K.rover(g, 214, hy + 30, 26, '#c8a040', { beam: true }); K.rocks(g, r, 8, hy + 22, H, '#2a1814', '#ffb070');
  },
  'Industrial Microbes': (g, r) => {
    K.room(g, r, { wall: '#0c1c1c', fy: 152, glow: '#60e0a0' });
    const vat = (x, w, h) => {                                                                              // a glass fermenter full of glowing broth
      g.save(); g.beginPath(); g.roundRect(x - w / 2, 152 - h, w, h, w * 0.22); g.clip();
      g.fillStyle = K.lin(g, x - w / 2, 0, x + w / 2, 0, [[0, '#2f8a58'], [0.3, '#7ff0a0'], [1, '#0e3a28']]); g.fillRect(x - w / 2, 152 - h, w, h);
      g.fillStyle = 'rgba(8,24,22,0.85)'; g.fillRect(x - w / 2, 152 - h, w, h * 0.16); K.cells(g, r, x, 152 - h * 0.42, h * 0.42, Math.round(w / 2.5), '#eaffc0', 'rod', w * 0.07);
      for (let i = 0; i < w / 3; i++) K.disc(g, x + (r() - 0.5) * w * 0.8, 152 - r() * h * 0.8, 0.6 + r() * 1.4, 'rgba(240,255,240,0.6)'); g.restore();
      g.fillStyle = K.lin(g, x - w / 2, 0, x + w / 2, 0, [[0, '#c8d0d0'], [1, '#3a4444']]); g.fillRect(x - w * 0.56, 152 - h - 5, w * 1.12, 7); g.fillRect(x - w * 0.56, 148, w * 1.12, 6);
      K.line(g, [[x - w * 0.34, 152 - h * 0.8], [x - w * 0.34, 152 - h * 0.2]], 'rgba(255,255,255,0.45)', w * 0.06);
    };
    K.line(g, [[84, 70], [84, 30], [276, 30], [276, 70]], '#5a6a6a', 4); K.line(g, [[180, 30], [180, 40]], '#5a6a6a', 4);
    vat(84, 38, 76); vat(276, 38, 76); K.glow(g, 180, 96, 100, 'rgba(120,255,170,A)', 0.4); vat(180, 70, 114);
    for (let i = 0; i < 4; i++) { g.fillStyle = K.lin(g, 0, 160, 0, 170, [[0, '#d0d8e0'], [1, '#50586a']]); g.fillRect(112 + (i % 2) * 5, 166 - i * 4, 22, 3.4); }   // steel ingots
    K.figure(g, 238, 172, 32, '#e4e8e4', { visor: '#80ffb0', dir: -1 }); K.screen(g, r, 222, 96, 26, 18, 'chart', '120,255,170');
  },
  'Insects': (g, r) => {
    K.backdrop(g, r, 'day'); K.clouds(g, r, 30, 3, '#ffffff', 0.5); K.ridge(g, r, 0.6, 14, '#4a8a4a', { lit: '#fff0b0', depth: 40 }); K.forest(g, r, 104, 26, 16, 'round', '#3a7a3a');
    K.ridge(g, r, 0.7, 5, '#5a9a3a', { lit: '#fff0b0' }); K.haze(g, 90, 130, '#d8f0c0', 0.35); K.grass(g, r, 130, H, 240, '#5aa03a');
    const cs = ['#f06090', '#f8f0f0', '#f0a030', '#b070e0']; for (let i = 0; i < 16; i++) flower(g, 20 + r() * 320, 150 + r() * 34, 14 + r() * 26, cs[i % 4]);
    flower(g, 252, 186, 70, '#f06090');
    for (const [x, y, k, c] of [[70, 60, 'butterfly', '#f0a030'], [300, 84, 'butterfly', '#60b0f0'], [110, 104, 'bee', '#e8b020'], [270, 44, 'bee', '#e8b020'], [50, 120, 'fly', '#404850']]) K.bug(g, x, y, k === 'butterfly' ? 16 : 9, k, c, r() - 0.5);
    for (const k of [-1, 1]) { g.fillStyle = 'rgba(235,248,255,0.6)'; g.beginPath(); g.ellipse(160, 70 + k * 3, 34, 13, k * 0.5 - 0.9, 0, 7); g.fill(); }                 // the hero bee, side on: wings, striped abdomen, thorax, head
    for (const [x, y] of [[168, 104], [178, 106], [188, 104]]) K.line(g, [[x, 94], [x + 4, y + 4], [x + 10, y + 10]], '#181410', 1.6);
    g.save(); g.beginPath(); g.ellipse(142, 96, 30, 17, 0.25, 0, 7); g.clip(); g.fillStyle = K.lin(g, 0, 78, 0, 114, [[0, '#ffd850'], [1, '#b07810']]); g.fillRect(100, 70, 90, 60); g.strokeStyle = '#1a140e'; g.lineWidth = 7; for (let i = 0; i < 4; i++) { const sx = 119 + i * 15; g.beginPath(); g.ellipse(sx + 10, 96 + (sx - 142) * 0.255, 10, 30, 0.25, Math.PI / 2, Math.PI * 1.5); g.stroke(); } g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.ellipse(138, 86, 22, 4, 0.25, 0, 7); g.fill(); g.restore();
    K.disc(g, 180, 90, 16, '#3a2c14', 14); K.disc(g, 176, 86, 10, 'rgba(240,200,90,0.5)', 7); K.disc(g, 201, 94, 10, '#1a140e', 9); K.disc(g, 205, 92, 4, '#6a3020');
    K.line(g, [[206, 86], [216, 76], [224, 78]], '#181410', 1.2, true); K.line(g, [[203, 85], [208, 72], [216, 70]], '#181410', 1.2, true);
  },
  'Insulation': (g, r) => {
    K.backdrop(g, r, 'night', { stars: 70 }); K.ridge(g, r, 0.62, 16, '#2a3450', { lit: '#a0c0ff', rough: 1.3 }); const hy = K.ground(g, r, 0.76, '#3a3c50', { far: false, lit: '#b0c8ff' });
    g.save(); g.beginPath(); g.ellipse(180, hy + 8, 96, 84, 0, Math.PI, 0); g.closePath(); g.clip();                 // a habitat wrapped in quilted gold foil
    g.fillStyle = K.rad(g, 140, hy - 56, 4, 180, hy, 110, [[0, '#fff2b8'], [0.35, '#e2aa34'], [1, '#5a380c']]); g.fillRect(80, hy - 80, 200, 90);
    g.strokeStyle = 'rgba(80,44,8,0.45)'; g.lineWidth = 0.7; for (let i = -12; i < 24; i++) { g.beginPath(); g.moveTo(80 + i * 12, hy + 8); g.lineTo(80 + i * 12 + 70, hy - 80); g.moveTo(80 + i * 12, hy + 8); g.lineTo(80 + i * 12 - 70, hy - 80); g.stroke(); }
    K.poly(g, [[212, hy - 44], [240, hy - 32], [246, hy - 6], [214, hy - 12]], '#3a1408'); K.glow(g, 228, hy - 24, 26, 'rgba(255,110,40,A)', 0.95); g.restore();   // one panel still open: the heat shows
    K.billow(g, r, 236, hy - 46, 20, 30, '#ff9060', 0.22, 5);
    K.block(g, r, 150, hy + 8, 26, 24, '#50545e', { roof: 'arc', lit: '#b0c8ff' }); g.fillStyle = 'rgba(255,214,140,0.95)'; g.fillRect(158, hy - 8, 10, 14); K.glow(g, 163, hy, 22, 'rgba(255,200,120,A)', 0.5);
    K.line(g, [[252, hy + 10], [240, hy - 24]], '#9098a4', 1); K.line(g, [[260, hy + 10], [248, hy - 24]], '#9098a4', 1); K.figure(g, 250, hy - 2, 20, '#e8e4dc', { dir: -1, arm: true });
    K.poly(g, [[262, hy + 14], [296, hy + 10], [298, hy + 18], [264, hy + 22]], '#d8a030'); K.disc(g, 264, hy + 18, 4.5, '#f0c860', 5); K.snow(g, r, 70);
  },
  'Interplanetary Cinematics': (g, r) => {
    K.backdrop(g, r, 'dusk', { stars: 40 }); const hy = K.ground(g, r, 0.68, '#6a3426'); K.mesa(g, r, 300, hy + 2, 80, 40, '#5a2a22');
    K.rocket(g, r, 236, hy - 26, 76, -Math.PI / 2, { col: '#d8c8b0', fin: '#c04030' });                              // the set: a prop rocket and the star in the lights
    for (const [x, y] of [[92, 40], [304, 52]]) { g.fillStyle = K.lin(g, x, y, 200, hy + 20, [[0, 'rgba(255,244,200,0.55)'], [1, 'rgba(255,244,200,0.04)']]); K.poly(g, [[x, y], [170, hy + 34], [232, hy + 34]], g.fillStyle); K.line(g, [[x, y], [x, hy + 30]], '#30323a', 1.6); K.disc(g, x, y, 6, '#30323a'); K.glow(g, x, y, 16, 'rgba(255,244,200,A)', 1); }
    K.disc(g, 200, hy + 34, 40, 'rgba(255,240,200,0.25)', 7); K.figure(g, 200, hy + 36, 44, '#f4efe6', { arm: true, visor: '#ffc040' });
    K.line(g, [[196, hy + 36], [196, hy - 30]], '#c8ccd4', 1.2); K.poly(g, [[196, hy - 30], [176, hy - 25], [196, hy - 18]], '#e04040');
    for (const dx of [-14, 0, 14]) K.line(g, [[112, 128], [112 + dx, 176]], '#101016', 2);                           // the film camera on its tripod, crew in silhouette
    g.fillStyle = '#14141c'; g.beginPath(); g.roundRect(92, 108, 40, 24, 3); g.fill(); K.poly(g, [[132, 114], [150, 110], [150, 130], [132, 126]], '#22222c'); K.disc(g, 151, 120, 4, '#6090c0', 10);
    K.disc(g, 102, 100, 11, '#14141c'); K.disc(g, 124, 98, 13, '#14141c'); K.disc(g, 102, 100, 3, '#50505c'); K.disc(g, 124, 98, 3, '#50505c'); g.fillStyle = 'rgba(255,60,50,0.95)'; g.fillRect(95, 112, 4, 3);
    person(g, 62, 182, 58, '#0c0c12', { dir: 1, rim: 'rgba(255,200,150,0.4)', rimSide: 1 }); person(g, 88, 184, 52, '#0c0c12', { dir: 1, arm: true });
  },
  'Interplanetary Colony Ship': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 140 }); K.nebula(g, r, ['#2a2a5a', '#40305a'], 3, 0.14); K.planet(g, r, 300, 150, 40, 'saturn', { light: [-0.8, -0.4] }); K.planet(g, r, 52, 36, 7, 'titan');
    const wheel = (x, ry, back) => { g.strokeStyle = K.lin(g, 0, 90 - ry, 0, 90 + ry, [[0, '#f0f2f6'], [0.5, '#a8aeb8'], [1, '#3a3e4a']]); g.lineWidth = 7; g.beginPath(); g.ellipse(x, 90, ry * 0.3, ry, 0, back ? Math.PI / 2 : -Math.PI / 2, back ? Math.PI * 1.5 : Math.PI / 2); g.stroke(); g.strokeStyle = 'rgba(255,214,150,0.9)'; g.lineWidth = 1.2; g.setLineDash([2, 3]); g.stroke(); g.setLineDash([]); };
    wheel(150, 50, true); wheel(204, 38, true);                                                                    // two spin-gravity wheels around the spine
    K.glow(g, 56, 90, 36, 'rgba(150,200,255,A)', 1); K.poly(g, [[70, 82], [10, 90], [70, 98]], 'rgba(190,225,255,0.7)');
    g.fillStyle = K.lin(g, 0, 80, 0, 100, [[0, '#eef0f4'], [0.5, '#a0a6b2'], [1, '#3a3e4a']]); K.poly(g, [[66, 76], [84, 84], [84, 96], [66, 104]], g.fillStyle); g.fillRect(84, 85, 180, 10);
    for (const x of [104, 122]) { ball(g, x, 78, 9, '#c8a060'); ball(g, x, 102, 9, '#b89050'); } g.fillStyle = K.lin(g, 0, 78, 0, 102, [[0, '#eef0f4'], [0.5, '#a0a6b2'], [1, '#3a3e4a']]); g.beginPath(); g.moveTo(256, 78); g.quadraticCurveTo(300, 90, 256, 102); g.closePath(); g.fill();
    for (const [x, ry] of [[150, 50], [204, 38]]) { K.line(g, [[x, 90 - ry], [x, 90 + ry]], '#70768a', 1.4); wheel(x, ry, false); }
    g.fillStyle = 'rgba(255,220,150,0.95)'; for (let i = 0; i < 8; i++) g.fillRect(226 + i * 5, 88, 2.6, 2);
    K.shuttle(g, 250, 44, 20, -0.2, '#d8dce4', { flame: 6 });
  },
  'Interstellar Colony Ship': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 220, starY: 1 }); K.nebula(g, r, ['#6a2a8a', '#1a6a8a', '#8a2a5a', '#2a3a9a'], 9, 0.26);
    K.sun(g, 40, 160, 2.5, '255,240,200', 0.9); for (const [rx, a] of [[26, 0.5], [50, 0.4], [84, 0.3]]) K.orbit(g, 40, 160, rx, rx * 0.3, -0.5, `rgba(255,230,190,${a})`);   // home, already small behind
    g.save(); g.translate(170, 94); g.rotate(-0.42); g.scale(0.92, 0.92);
    K.glow(g, -96, 0, 50, 'rgba(170,210,255,A)', 1); for (const [w, l, c] of [[26, 150, 'rgba(120,170,255,0.3)'], [12, 110, 'rgba(200,230,255,0.7)'], [4, 70, 'rgba(255,255,255,0.95)']]) { g.fillStyle = K.lin(g, -90, 0, -90 - l, 0, [[0, c], [1, 'rgba(120,170,255,0)']]); K.poly(g, [[-90, -w / 2], [-90 - l, 0], [-90, w / 2]], g.fillStyle); }
    const hull = K.lin(g, 0, -16, 0, 16, [[0, '#f4f6fa'], [0.45, '#a8b0bc'], [1, '#2a2e3a']]);
    K.poly(g, [[-92, -15], [-74, -8], [-74, 8], [-92, 15]], hull); g.fillStyle = hull; g.beginPath(); g.roundRect(-76, -11, 150, 22, 6); g.fill();
    for (const x of [-50, -14, 22]) { g.beginPath(); g.roundRect(x, -19, 18, 38, 5); g.fill(); g.fillStyle = 'rgba(255,220,150,0.9)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) if (r() < 0.75) g.fillRect(x + 2.5 + i * 3.6, -14 + j * 5.4, 1.8, 1.6); g.fillStyle = hull; }   // habitat drums
    g.fillStyle = 'rgba(120,200,255,0.85)'; for (let i = 0; i < 20; i++) g.fillRect(-70 + i * 7, -1, 3, 1.6);
    g.strokeStyle = 'rgba(210,225,245,0.8)'; g.lineWidth = 1; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(74, k * 6); g.lineTo(112, k * 34); g.stroke(); } g.lineWidth = 2.5; g.beginPath(); g.ellipse(112, 0, 9, 34, 0, 0, 7); g.stroke(); K.glow(g, 112, 0, 30, 'rgba(160,120,255,A)', 0.35);   // the ram-scoop ahead
    g.restore();
  },
  'Invention Contest': (g, r) => {
    K.room(g, r, { wall: '#1c1728', fy: 128, glow: '#ffd890' });
    for (const [x, a] of [[92, 0.3], [180, 0.5], [268, 0.3]]) { g.fillStyle = K.lin(g, 0, 0, 0, 128, [[0, `rgba(255,236,190,${a})`], [1, 'rgba(255,236,190,0.03)']]); K.poly(g, [[x - 5, 0], [x + 5, 0], [x + 34, 128], [x - 34, 128]], g.fillStyle); K.disc(g, x, 128, 34, `rgba(255,236,190,${a * 0.5})`, 6);
      g.fillStyle = K.lin(g, x - 16, 0, x + 16, 0, [[0, '#8a7a9a'], [1, '#2a2438']]); g.fillRect(x - 16, 106, 32, 24); g.fillStyle = '#a898b8'; g.fillRect(x - 19, 103, 38, 4); }
    g.fillStyle = K.lin(g, 78, 0, 106, 0, [[0, '#e8ecf0'], [1, '#5a6070']]); g.beginPath(); g.roundRect(80, 76, 24, 27, 5); g.fill(); ball(g, 92, 66, 10, '#c8d0dc'); K.disc(g, 88, 65, 2.2, '#40e0ff'); K.disc(g, 96, 65, 2.2, '#40e0ff');   // a robot
    K.line(g, [[80, 82], [70, 94]], '#9aa2b0', 3); K.line(g, [[104, 82], [114, 72]], '#9aa2b0', 3); K.line(g, [[92, 56], [92, 48]], '#9aa2b0', 1); K.disc(g, 92, 47, 1.8, '#ff5040');
    K.glow(g, 180, 74, 44, 'rgba(120,230,255,A)', 0.8); for (let i = 0; i < 3; i++) { g.strokeStyle = ['#ffe090', '#80e0ff', '#ffffff'][i]; g.lineWidth = 1.6; g.beginPath(); g.ellipse(180, 74, 22, 8, i * 1.05, 0, 7); g.stroke(); } ball(g, 180, 74, 7, '#60d0ff');   // the winner: a hovering reactor core
    K.disc(g, 180, 118, 6, '#3060d0'); K.disc(g, 180, 118, 3, '#f0c040');
    K.rocket(g, r, 268, 78, 48, -Math.PI / 2, { fin: '#3050c0' }); K.line(g, [[252, 103], [284, 103]], '#50505c', 2);
    for (let i = 0; i < 9; i++) { const x = 22 + i * 40 + r() * 8; person(g, x, 212 + r() * 8, 60 + r() * 14, '#06060c', { dir: x < 180 ? 1 : -1, arm: i === 2 || i === 6, rim: 'rgba(255,230,180,0.3)', rimSide: x < 180 ? 1 : -1 }); }   // the audience
  },
  "Inventors' Guild": (g, r) => {
    K.room(g, r, { wall: '#34241a', fy: 138, glow: '#ffb060' });
    for (const y of [36, 64]) { g.fillStyle = '#3a2a1e'; g.fillRect(30, y, 300, 3); for (let x = 36; x < 326; x += 10 + r() * 14) { const h = 6 + r() * 16; g.fillStyle = K.mix('#5a4030', ['#806040', '#40607a', '#7a5040'][Math.floor(r() * 3)], r()); g.fillRect(x, y - h, 5 + r() * 6, h); } }   // shelves of parts
    for (const x of [90, 270]) { K.line(g, [[x, 0], [x, 22]], '#1a1210', 1); K.poly(g, [[x - 10, 30], [x - 4, 20], [x + 4, 20], [x + 10, 30]], '#5a4630'); K.glow(g, x, 34, 46, 'rgba(255,190,110,A)', 0.5); }
    g.fillStyle = K.lin(g, 0, 138, 0, 160, [[0, '#7a5638'], [1, '#2e1e14']]); K.poly(g, [[70, 140], [290, 140], [318, 166], [42, 166]], g.fillStyle);
    K.glow(g, 180, 92, 70, 'rgba(90,220,255,A)', 0.5); g.fillStyle = 'rgba(90,220,255,0.12)'; K.poly(g, [[160, 142], [200, 142], [236, 60], [124, 60]], g.fillStyle);
    g.strokeStyle = 'rgba(140,235,255,0.95)'; g.lineWidth = 1.3; const gear = (x, y, R, n, ph) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a0 = ph + i * Math.PI / n, a1 = a0 + Math.PI / n, k = i % 2 ? 1 : 0.8; g.lineTo(x + Math.cos(a0) * R * k, y + Math.sin(a0) * R * k); g.lineTo(x + Math.cos(a1) * R * k, y + Math.sin(a1) * R * k); } g.closePath(); g.stroke(); g.beginPath(); g.arc(x, y, R * 0.35, 0, 7); g.stroke(); };
    gear(168, 92, 30, 10, 0); gear(212, 74, 17, 7, 0.2); gear(214, 112, 12, 6, 0.1); K.sparks(g, r, 180, 92, 54, 20, '160,240,255');   // the blueprint, in light above the bench
    person(g, 98, 168, 74, '#0e0907', { dir: 1, arm: true, rim: 'rgba(140,235,255,0.75)', rimSide: 1 }); person(g, 256, 166, 66, '#0e0907', { dir: -1, rim: 'rgba(140,235,255,0.7)', rimSide: -1 }); person(g, 290, 170, 72, '#0a0605', { dir: -1, rim: 'rgba(255,190,110,0.5)', rimSide: 1 });
    for (const [x, c] of [[130, '#c8ccd4'], [146, '#d8a030'], [232, '#c8ccd4']]) { g.fillStyle = c; g.fillRect(x, 148, 10, 2.4); }
  },
  'Inventrix': (g, r) => {
    K.backdrop(g, r, 'teal', { stars: 30 }); K.clouds(g, r, 120, 3, '#bff0e0', 0.2); const hy = K.ground(g, r, 0.78, '#1c3a3c', { air: '#5aa09a', lit: '#bff0e0' });
    for (let i = 0; i < 8; i++) K.tower(g, r, 50 + i * 34 + r() * 8, hy + 6, 12 + r() * 8, 16 + r() * 22, { col: '#1e3440', lit: '#9fe0d0', win: '160,255,230', round: i % 3 === 0 });
    K.dome(g, 104, hy + 6, 30, { tint: '#9fffe0', lit: 'rgba(140,255,220,A)' }); K.dome(g, 262, hy + 6, 24, { tint: '#9fffe0', lit: 'rgba(140,255,220,A)' });
    g.fillStyle = K.lin(g, 160, 0, 200, 0, [[0, '#8fd0c8'], [0.4, '#2a4a54'], [1, '#0e1c24']]); g.beginPath(); g.moveTo(156, hy + 8); g.quadraticCurveTo(174, hy - 30, 174, 88); g.lineTo(186, 88); g.quadraticCurveTo(186, hy - 30, 204, hy + 8); g.closePath(); g.fill();   // the stem of the head office
    for (let y = 96; y < hy; y += 7) { g.fillStyle = 'rgba(160,255,230,0.85)'; g.fillRect(177, y, 6, 2); }
    K.glow(g, 180, 60, 70, 'rgba(140,255,220,A)', 0.55); ball(g, 180, 60, 34, '#1c5a5c', '#bfffee');                 // a glass globe with a turning model inside
    for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(200,255,240,${0.9 - i * 0.15})`; g.lineWidth = 1.2; g.beginPath(); g.ellipse(180, 60, 26, 9, i * 1.05 + 0.3, 0, 7); g.stroke(); K.disc(g, 180 + Math.cos(i * 2.2) * 24, 60 + Math.sin(i * 2.2 + i) * 9, 2, '#ffffff'); }
    K.glow(g, 180, 60, 14, 'rgba(255,255,240,A)', 1); K.disc(g, 180, 60, 4, '#ffffff'); g.strokeStyle = 'rgba(220,255,245,0.7)'; g.lineWidth = 1; g.beginPath(); g.arc(180, 60, 34, 0, 7); g.stroke();
    K.dish(g, 300, hy + 6, 22, -1.1); K.mast(g, 60, hy + 6, 40, '#7aa0a0', { beacon: '140,255,220' }); K.lights(g, r, 60, 300, hy + 10, 40, '160,255,230');
  },
  'Io Mining Industries': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 60 }); K.planet(g, r, 232, -4, 118, 'jupiter', { light: [-0.8, 0.45], night: 0.7 });
    K.ridge(g, r, 0.6, 16, '#6a4c18', { lit: '#fff0a0', rough: 1.5, rim: 'rgba(255,236,160,0.5)' });
    K.billow(g, r, 50, 62, 20, 46, '#d8e4ff', 0.15, 7); K.poly(g, [[22, 116], [43, 90], [57, 90], [80, 116]], K.lin(g, 22, 0, 80, 0, [[0, '#3a280c'], [1, '#8a6a20']])); K.glow(g, 50, 90, 13, 'rgba(255,150,50,A)', 0.9);        // a volcano venting on the horizon
    const hy = K.ground(g, r, 0.7, '#b08a28', { far: false, lit: '#fff4b0' });
    for (let i = 0; i < 4; i++) { const k = 1 - i * 0.21; g.fillStyle = K.lin(g, 180 - 140 * k, 0, 180 + 140 * k, 0, [[0, K.mix('#5a3c10', '#1a0c06', i * 0.25)], [1, K.mix('#d8b040', '#7a4a14', i * 0.3)]]); g.beginPath(); g.ellipse(184, hy + 30 + i * 5, 140 * k, 26 * k, 0, 0, 7); g.fill(); }   // the strip pit, molten at the bottom
    K.glow(g, 184, hy + 46, 60, 'rgba(255,120,40,A)', 0.9); K.disc(g, 184, hy + 47, 34, '#ffb040', 5); K.disc(g, 180, hy + 46, 18, '#fff0b0', 2.4);
    K.block(g, r, 196, hy + 8, 64, 26, '#4a4450', { roof: 'slope', win: 0.5, lit: '#fff0a0' }); K.stack(g, r, 250, hy + 8, 11, 58, '#4a4038', '#f0e8a0', 34, 0.4); K.tank(g, 174, hy + 8, 18, 30, '#a89868', { lit: '#fff4b0' });
    g.lineCap = 'butt'; K.headframe(g, 118, hy + 10, 78, '#2c2630'); K.line(g, [[118, hy - 68], [122, hy + 10]], 'rgba(20,16,20,0.9)', 0.8); K.glow(g, 118, hy - 68, 9, 'rgba(255,90,60,A)', 0.9);
    K.line(g, [[140, hy + 2], [196, hy - 8]], '#5a5058', 3); K.line(g, [[140, hy], [196, hy - 10]], '#c8a040', 1);   // the ore conveyor
    K.digger(g, 132, hy + 50, 40, 172, hy + 44, '#e0a020'); K.rover(g, 252, hy + 46, 26, '#c8a040', { beam: true, dish: false });
    K.rocket(g, r, 306, 52, 34, -1.25, { flame: 46, col: '#d8dce4', fin: '#c08a30' }); K.rocks(g, r, 8, hy + 20, H, '#6a4a14', '#fff0a0');
  },
  'Io Research Outpost': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 90 }); K.planet(g, r, 276, 44, 62, 'jupiter', { light: [-0.5, 0.85], night: 0.94 });
    K.ridge(g, r, 0.6, 12, '#a06a20', { lit: '#fff0a0', rough: 1.4 });
    g.fillStyle = K.lin(g, 20, 0, 130, 0, [[0, '#d8b440'], [0.45, '#9a7420'], [1, '#3a240c']]); g.beginPath(); g.moveTo(-4, 118); g.quadraticCurveTo(44, 100, 58, 62); g.lineTo(74, 62); g.quadraticCurveTo(88, 100, 140, 118); g.fill(); K.line(g, [[64, 62], [58, 84], [66, 100], [56, 116]], 'rgba(255,150,50,0.85)', 1.6, true); K.glow(g, 66, 62, 16, 'rgba(255,150,50,A)', 0.9);   // a sulphur volcano and its umbrella plume
    for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.15 + i * 0.0875); K.line(g, [[66, 60], [66 + Math.cos(a) * 26, 22], [66 + Math.cos(a) * 62, 60 + Math.abs(Math.cos(a)) * 30]], 'rgba(190,220,255,0.22)', 4, true); }
    const hy = K.ground(g, r, 0.7, '#b8962c', { far: false, lit: '#fff4b0' }); for (let i = 0; i < 7; i++) K.blob(g, r, r() * W, hy + 10 + r() * 40, 20 + r() * 26, 3 + r() * 4, i % 2 ? 'rgba(200,90,30,0.4)' : 'rgba(250,240,200,0.35)', 0.4);
    K.hab(g, 150, hy + 12, 70, 18, '#d8dce2', { stripe: '#d06030' }); K.dome(g, 238, hy + 12, 22, { tint: '#ffe8a0', lit: 'rgba(255,220,140,A)' }); K.dish(g, 136, hy + 10, 30, -0.9); K.mast(g, 226, hy - 4, 30, '#b0b4be', { beacon: '120,255,160' });
    K.line(g, [[196, 172], [200, 154], [204, 172]], '#30323a', 1.2); K.disc(g, 200, 152, 3, '#e0e4ea'); K.figure(g, 184, 174, 26, '#f0ece0', { visor: '#ffd060' }); K.rocks(g, r, 8, hy + 14, H, '#6a4a14', '#fff0a0');
  },
  'Ironworks': (g, r) => {
    K.room(g, r, { wall: '#1c1412', fy: 152, glow: '#ff8030' });
    for (let x = 30; x < W; x += 60) { K.line(g, [[x, 0], [x, 152]], '#2c2220', 5); K.line(g, [[x, 30], [x + 60, 0]], '#2c2220', 2); } g.fillStyle = '#2c2220'; g.fillRect(0, 26, W, 5);
    K.poly(g, [[34, 152], [44, 50], [58, 30], [100, 30], [114, 50], [124, 152]], K.lin(g, 34, 0, 124, 0, [[0, '#3a2c28'], [0.7, '#6a4a3a'], [1, '#8a5a40']]));   // the blast furnace, its mouth white-hot
    g.fillStyle = K.rad(g, 79, 126, 2, 79, 126, 26, [[0, '#fffbe0'], [0.5, '#ff9a30'], [1, '#7a2008']]); g.beginPath(); g.ellipse(79, 130, 20, 22, 0, Math.PI, 0); g.fill(); K.glow(g, 79, 126, 60, 'rgba(255,140,50,A)', 0.6);
    for (const x of [176, 228]) K.line(g, [[x, 30], [x, 62]], '#50484a', 1.6);
    g.save(); g.translate(202, 82); g.rotate(0.42); g.fillStyle = K.lin(g, -30, 0, 30, 0, [[0, '#5a504c'], [0.6, '#2c2624'], [1, '#6a3a20']]); K.poly(g, [[-30, -22], [30, -22], [22, 24], [-22, 24]], g.fillStyle); K.disc(g, 0, -22, 30, '#ffb040', 5); K.disc(g, 0, -22, 22, '#fff4c0', 3); g.restore();   // the tilted ladle
    K.glow(g, 232, 80, 40, 'rgba(255,170,70,A)', 0.8); for (const [w, c] of [[9, 'rgba(255,120,30,0.5)'], [5, '#ffb040'], [2, '#fffbe0']]) K.line(g, [[226, 74], [244, 92], [248, 146]], c, w, true);
    g.fillStyle = '#2a2220'; K.poly(g, [[214, 160], [284, 160], [292, 146], [206, 146]], g.fillStyle); K.disc(g, 249, 148, 34, '#ffc050', 3.5); K.glow(g, 249, 146, 70, 'rgba(255,150,60,A)', 0.7); K.sparks(g, r, 249, 136, 50, 60, '255,220,140');
    person(g, 148, 174, 54, '#0a0706', { dir: 1, arm: true, rim: 'rgba(255,170,80,0.85)', rimSide: 1 }); K.line(g, [[163, 120], [212, 148]], '#0a0706', 1.6); person(g, 312, 172, 48, '#0a0706', { dir: -1, rim: 'rgba(255,170,80,0.8)', rimSide: -1 });
  },
  'Jovian Lanterns': (g, r) => {
    K.sky(g, [[0, '#07050f'], [0.45, '#2a1420'], [0.8, '#70381e'], [1, '#b06a30']]); K.stars(g, r, 50, 0.7, 0.35);
    for (const [y, c, a] of [[70, '#4a2418', 0.5], [104, '#7a3e20', 0.5], [136, '#a85a2a', 0.55], [166, '#d08a48', 0.5]]) { K.clouds(g, r, y, 6, c, a); g.fillStyle = K.rgba(c, 0.25); g.fillRect(0, y, W, 40); }   // the night-side cloud bands
    const lamp = (x, y, s) => { K.glow(g, x, y, s * 3.4, 'rgba(255,190,90,A)', 0.55); K.line(g, [[x - s * 0.5, y + s * 0.8], [x, y + s * 1.9], [x + s * 0.5, y + s * 0.8]], 'rgba(40,20,10,0.8)', 0.6);
      g.fillStyle = K.rad(g, x, y + s * 0.2, s * 0.1, x, y, s * 1.1, [[0, '#fffbe0'], [0.5, '#ffb840'], [1, '#c8501a']]); g.beginPath(); g.ellipse(x, y, s * 0.82, s, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(120,40,10,0.5)'; g.lineWidth = 0.6; for (const k of [0.35, 0.7]) { g.beginPath(); g.ellipse(x, y, s * 0.82 * k, s, 0, 0, 7); g.stroke(); } g.fillStyle = '#2a1a14'; g.fillRect(x - s * 0.22, y + s * 1.8, s * 0.44, s * 0.3); };
    for (let i = 0; i < 16; i++) lamp(20 + r() * 320, 30 + r() * 120, 2 + r() * 5);
    lamp(110, 104, 13); lamp(262, 70, 16); lamp(184, 78, 30);
  },
  'Jupiter Floating Station': (g, r) => {
    K.sky(g, [[0, '#2c4a7a'], [0.45, '#b8a898'], [1, '#f2dcc0']]); K.sun(g, 300, 34, 4, '255,246,220', 0.9);
    for (const [x, y, w, c] of [[60, 150, 150, '#e8c8a0'], [310, 140, 140, '#f6e6cc'], [180, 176, 240, '#d0a070']]) { K.billow(g, r, x, y, w, 60, c, 0.75, 14); K.billow(g, r, x, y - 30, w * 0.5, 50, '#fff6e8', 0.6, 8); }   // cloud towers below
    for (const [x, y, L] of [[112, 52, 74], [248, 52, 74], [180, 40, 96]]) { K.line(g, [[x - L * 0.3, y + 8], [180 + (x - 180) * 0.7 - 10, 104]], 'rgba(40,40,50,0.7)', 0.6); K.line(g, [[x + L * 0.3, y + 8], [180 + (x - 180) * 0.7 + 10, 104]], 'rgba(40,40,50,0.7)', 0.6); K.blimp(g, x, y, L, '#e8e0d0', { fins: false }); }
    K.disc(g, 180, 112, 92, '#2a2e3a', 13); K.disc(g, 180, 106, 92, '#c8ccd4', 13); K.disc(g, 180, 104, 80, '#8a909c', 10);              // the platform, hung under three gas cells
    for (let i = 0; i < 9; i++) K.tower(g, r, 122 + i * 13, 106 + (i % 2) * 3, 9, 10 + r() * 22 * (1 - Math.abs(i - 4) / 6), { col: '#3a4258', lit: '#fff0d0', round: i % 2 === 0, dens: 0.6 });
    K.dome(g, 180, 108, 26, { h: 0.6, tint: '#d8f0ff' }); K.lights(g, r, 100, 260, 114, 40, '255,220,150', 3);
    K.line(g, [[180, 122], [180, 160]], '#50545e', 1.4); K.disc(g, 180, 162, 4, '#e8c040'); K.glow(g, 180, 162, 10, 'rgba(255,220,120,A)', 0.8); K.shuttle(g, 70, 96, 24, 0.1, '#e8eaee', { flame: 6 });
  },
  'Kelp Farming': (g, r) => {
    g.fillStyle = K.lin(g, 0, 0, 0, H, [[0, '#a8ecc8'], [0.35, '#2f9a80'], [1, '#04302c']]); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(235,255,230,0.09)'; K.poly(g, [[40 + i * 52, 0], [66 + i * 52, 0], [30 + i * 60, H], [-10 + i * 60, H]], g.fillStyle); }
    K.line(g, [[0, 10], [W, 14]], 'rgba(20,50,40,0.8)', 1.2); for (let x = 20; x < W; x += 44) ball(g, x, 11, 4.5, '#f08030');   // the farm's float line at the surface
    K.ridge(g, r, 0.93, 6, '#0a3a30', { rough: 1.2 });
    const kelp = (x, top, s, c) => { const pts = []; for (let y = H; y >= top; y -= 12) pts.push([x + Math.sin(y * 0.05 + x) * 7 * s, y]); K.line(g, pts, c, 2 * s, true);
      for (const [px, py] of pts) for (const k of [-1, 1]) { g.fillStyle = K.mix(c, '#e8e080', 0.2 + r() * 0.3, 0.9); g.beginPath(); g.ellipse(px + k * 8 * s, py - 4 * s, 9 * s, 2.6 * s, k * (0.5 + r() * 0.4), 0, 7); g.fill(); } };
    for (let i = 0; i < 9; i++) kelp(16 + i * 42 + r() * 10, 30 + r() * 30, 0.45, '#1f6a58');
    for (const x of [58, 124, 248, 310]) kelp(x, 20 + r() * 16, 1, '#7a8a2a');
    K.glow(g, 222, 100, 50, 'rgba(255,240,170,A)', 0.5); g.fillStyle = K.lin(g, 0, 78, 0, 112, [[0, '#ffe060'], [1, '#a86a10']]); g.beginPath(); g.roundRect(150, 80, 64, 30, 15); g.fill();   // the harvester sub
    K.poly(g, [[150, 88], [136, 80], [136, 110], [150, 102]], '#c8901c'); g.fillRect(172, 72, 16, 9); ball(g, 200, 94, 9, '#8fe0ff'); K.poly(g, [[212, 96], [290, 80], [290, 124]], 'rgba(255,245,190,0.16)');
    K.line(g, [[190, 110], [204, 122], [226, 124]], '#50545e', 2); for (let i = 0; i < 9; i++) K.disc(g, 138 - r() * 16, 90 - i * 8, 1 + r() * 1.5, 'rgba(235,255,250,0.55)');
    for (let i = 0; i < 7; i++) K.fish(g, 40 + r() * 280, 40 + r() * 100, 7 + r() * 5, '#d8e8d0', { dir: -1 });
  },
  'Lagrange Observatory': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 200, starY: 1 }); K.nebula(g, r, ['#1a3a7a', '#3a2a7a', '#1a5a6a'], 6, 0.2);
    K.planet(g, r, 48, 150, 7, 'earth', { light: [1, -0.2] }); K.planet(g, r, 66, 142, 2, 'luna', { light: [1, -0.2] });
    g.save(); g.translate(180, 104); g.rotate(-0.16); g.scale(1.3, 1.3);
    for (let i = 0; i < 5; i++) { const k = 1 - i * 0.07; K.poly(g, [[-84 * k, 30 + i * 3], [0, 14 + i * 3], [84 * k, 30 + i * 3], [0, 50 + i * 2]], K.lin(g, -100, 0, 100, 0, [[0, i % 2 ? '#f0c8e0' : '#d8dcf0'], [1, '#5a4a7a']]), 'rgba(255,255,255,0.4)', 0.5); }   // the layered sun shield
    K.poly(g, [[-8, 30], [8, 30], [5, 4], [-5, 4]], '#3a3e4a');
    for (const [q, p] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1], [2, -1], [-2, 1], [1, 1], [-1, -1], [2, 0], [-2, 0], [2, -2], [-2, 2], [0, 2], [0, -2], [1, -2], [-1, 2]]) { const x = q * 16.5, y = -30 + (p + q / 2) * 13.3; if (Math.abs(y + 30) < 34) { g.save(); g.translate(x, y); g.scale(1, 0.7); hex(g, 0, 0, 10.6, K.lin(g, -10, -10, 10, 10, [[0, '#fff0a0'], [0.5, '#e0a020'], [1, '#7a4a08']]), 'rgba(60,30,0,0.7)'); g.restore(); } }   // gold mirror segments
    for (const x of [-34, 34, 0]) K.line(g, [[x, x ? -10 : -56], [0, -74]], '#9aa2b0', 0.9); K.disc(g, 0, -74, 4.5, '#d8dce4'); K.glow(g, -12, -36, 40, 'rgba(255,240,180,A)', 0.3);
    g.restore(); K.sparks(g, r, 180, 60, 120, 16, '200,220,255');
  },
  'Lake Marineris': (g, r) => {
    K.sky(g, [[0, '#4a78b0'], [0.5, '#b8cfe0'], [1, '#f6dcc0']], 0.5, '#fff0d8'); K.sun(g, 184, 70, 5, '255,244,214', 0.9); K.clouds(g, r, 34, 3, '#ffffff', 0.5);
    const wall = (pts, c, a) => { K.poly(g, pts, K.lin(g, 0, 20, 0, 150, [[0, K.mix(c, '#ffd8a0', 0.35)], [1, K.mix(c, '#000000', 0.4)]])); g.save(); g.clip(); const x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0])), d = x0 < 180 ? 1 : -1; for (let y = 30; y < 156; y += 7 + r() * 6) { const q = []; for (let i = 0; i <= 8; i++) q.push([x0 + (x1 - x0) * i / 8, y + (r() - 0.5) * 5 + d * (i - 4) * 1.2]); K.line(g, q, 'rgba(60,20,10,0.2)', 0.6 + r() * 1.6, true); K.line(g, q.map((p) => [p[0], p[1] + 1.6]), 'rgba(255,220,180,0.1)', 0.8, true); }
      for (let i = 0; i < 12; i++) { const x = x0 + r() * (x1 - x0), w = 3 + r() * 6; K.poly(g, [[x, 16 + r() * 30], [x + w, 160], [x - w * 1.6, 160]], 'rgba(40,10,6,0.13)'); } if (a) K.haze(g, 40, 130, '#e8d0c0', a); g.restore(); };
    g.save(); g.beginPath(); g.rect(0, 0, W, 112); g.clip();                                                         // canyon walls stepping back into the haze
    wall([[130, 112], [138, 70], [160, 66], [176, 112]], '#b0705a'); wall([[190, 112], [204, 64], [232, 68], [240, 112]], '#b0705a', 0.5);
    g.restore(); K.water(g, r, 108, H, '#2f6fa0', { lx: 184, sky: '#f6e6d0', n: 90 });
    wall([[-10, 150], [-10, 26], [56, 22], [84, 44], [108, 40], [128, 86], [150, 112], [96, 126], [40, 150]], '#9a4a30'); wall([[370, 156], [370, 18], [306, 24], [286, 52], [258, 48], [240, 92], [214, 112], [270, 128], [330, 156]], '#8a4028');
    for (let i = 0; i < 26; i++) { const lft = i % 2, t = r(), x = lft ? 150 - t * 120 : 214 + t * 120, y = 112 + t * 40; K.blob(g, r, x, y, 7 + t * 9, 3 + t * 3, K.mix('#3f8a3a', '#b8d860', r() * 0.5, 0.9), 0.4); }   // green along the new shore
    K.line(g, [[268, 62], [266, 118]], 'rgba(235,248,255,0.8)', 3); K.billow(g, r, 266, 120, 20, 8, '#ffffff', 0.6, 5);
    K.poly(g, [[170, 140], [198, 140], [192, 146], [174, 146]], '#f0f0ec'); K.poly(g, [[184, 140], [184, 118], [198, 138]], '#ffffff'); K.line(g, [[166, 147], [140, 152]], 'rgba(255,255,255,0.6)', 1);
  },
  'Land Claim': (g, r) => {
    K.backdrop(g, r, 'dawn', { stars: 12 }); K.sun(g, 70, 100, 6, '255,220,190'); const hy = K.ground(g, r, 0.64, '#8a4630', { lit: '#ffd0b0', air: '#c898a0', amp: 18 });
    K.mesa(g, r, 286, hy + 2, 90, 30, '#7a3a2a', '#ffc0a0'); K.crater(g, 96, hy + 20, 34, '#6a3424', '#ffc8a8');
    for (let i = 0; i < 7; i++) { const t = i / 6, x0 = 150 - t * 120, x1 = 210 + t * 130, y = hy + 8 + t * t * 56, h = 5 + t * 16; for (const x of [x0, x1]) { K.line(g, [[x, y], [x, y - h]], '#e8e4dc', 0.8 + t * 1.4); K.disc(g, x, y - h, 0.8 + t * 1.6, '#ff5030'); } }   // survey stakes marking out the plot
    K.line(g, [[150, hy + 8], [30, hy + 64]], 'rgba(255,220,60,0.8)', 1); K.line(g, [[210, hy + 8], [340, hy + 64]], 'rgba(255,220,60,0.8)', 1); K.line(g, [[150, hy + 8], [210, hy + 8]], 'rgba(255,220,60,0.7)', 0.7);
    K.rover(g, 252, hy + 26, 34, '#d8dce0'); K.disc(g, 180, 160, 44, 'rgba(60,24,14,0.4)', 6);
    K.line(g, [[180, 160], [180, 36]], '#e0e4ea', 2.2); g.fillStyle = K.lin(g, 180, 0, 250, 0, [[0, '#f0b040'], [0.5, '#c88420'], [1, '#f4bc50']]);
    g.beginPath(); g.moveTo(181, 38); g.bezierCurveTo(204, 28, 222, 50, 250, 40); g.lineTo(250, 78); g.bezierCurveTo(222, 88, 204, 66, 181, 76); g.closePath(); g.fill();   // the flag
    g.fillStyle = '#24406e'; g.beginPath(); g.moveTo(181, 51); g.bezierCurveTo(204, 41, 222, 63, 250, 53); g.lineTo(250, 65); g.bezierCurveTo(222, 75, 204, 53, 181, 63); g.closePath(); g.fill();
    K.figure(g, 160, 164, 50, '#ece8e0', { arm: true, visor: '#ffb040' });
  },
  'Large Convoy': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 120 }); K.nebula(g, r, ['#2a3a6a', '#4a2a5a'], 4, 0.16);
    K.sphere(g, 300, 30, 52, (gg) => { gg.fillStyle = '#b5532f'; gg.fillRect(240, -30, 120, 120); for (let i = 0; i < 7; i++) K.blob(gg, r, 255 + r() * 90, r() * 70, 8 + r() * 16, 4 + r() * 8, i % 2 ? 'rgba(40,100,170,0.85)' : 'rgba(70,130,70,0.7)', 0.4); }, { atm: '#9fc8ff', light: [-0.7, 0.6] });
    const cs = ['#d04a30', '#3070c0', '#e0b030', '#40a070', '#c8ccd4'];
    const freighter = (x, y, L) => { K.ship(g, r, x, y, L, { rot: -0.42, rad: false, col: '#c0c6d0' }); g.save(); g.translate(x, y); g.rotate(-0.42); for (let i = 0; i < 5; i++) for (const k of [-1, 1]) { g.fillStyle = K.lin(g, 0, -L * 0.12, 0, L * 0.12, [[0, K.mix(cs[(i + (k > 0 ? 2 : 0)) % 5], '#ffffff', 0.25)], [1, K.mix(cs[(i + (k > 0 ? 2 : 0)) % 5], '#000000', 0.5)]]); g.fillRect(-L * 0.32 + i * L * 0.075, k > 0 ? L * 0.025 : -L * 0.105, L * 0.066, L * 0.08); } g.restore(); };   // container freighters in line astern
    freighter(262, 66, 30); freighter(236, 96, 40); freighter(206, 64, 46); freighter(176, 118, 64); freighter(128, 78, 78); freighter(96, 138, 110);
  },
  'Lava Flows': (g, r) => {
    K.backdrop(g, r, 'storm', { haze: false }); g.fillStyle = 'rgba(10,4,6,0.22)'; g.fillRect(0, 0, W, H); K.glow(g, 180, 60, 170, 'rgba(255,110,40,A)', 0.45);
    for (let i = 0; i < 6; i++) K.billow(g, r, 190 + i * 16, 44 - i * 6, 60 + i * 26, 30 + i * 6, i < 2 ? '#c8502a' : '#3a2826', 0.55 - i * 0.05, 8);
    K.glow(g, 180, 62, 80, 'rgba(255,110,40,A)', 0.7); for (let i = 0; i < 11; i++) { const dx = (i - 5) * 7 + (r() - 0.5) * 6, hh = 30 + r() * 26 - Math.abs(i - 5) * 3; for (const [w, c] of [[3.2, 'rgba(255,110,30,0.55)'], [1.3, '#ffc860']]) K.line(g, [[181 + dx * 0.1, 66], [181 + dx * 0.55, 66 - hh], [181 + dx * 1.25, 66 - hh * 0.35]], c, w, true); } K.glow(g, 181, 58, 24, 'rgba(255,230,160,A)', 1);
    K.poly(g, [[-20, 150], [70, 112], [150, 66], [168, 62], [196, 63], [214, 68], [300, 116], [380, 150], [380, H], [-20, H]], K.lin(g, 0, 60, 0, H, [[0, '#7a3420'], [0.5, '#3c1a12'], [1, '#1a0c0a']]));   // the shield volcano
    K.poly(g, [[150, 66], [168, 62], [176, 64], [120, 142], [60, 184], [-20, 184], [-20, 150], [70, 112]], 'rgba(255,150,80,0.1)'); for (let i = 0; i < 9; i++) { const x = 30 + r() * 300; K.line(g, [[180 + (x - 180) * 0.3, 84], [x, 150 + r() * 30]], 'rgba(10,4,4,0.25)', 1.5 + r() * 2); }
    const flow = (pts, w) => { for (const [k, c] of [[4, 'rgba(255,90,20,0.2)'], [1.8, 'rgba(255,110,30,0.75)'], [1, '#ffb040'], [0.4, '#fff4c0']]) K.line(g, pts, c, w * k, true); };
    flow([[176, 64], [160, 84], [176, 104], [150, 126], [120, 142], [130, 184]], 7.5); flow([[188, 64], [206, 84], [198, 100], [232, 122], [262, 140], [250, 184]], 6); flow([[176, 104], [196, 128], [186, 150], [196, 184]], 4.5);
    K.glow(g, 140, 160, 70, 'rgba(255,110,40,A)', 0.35); K.glow(g, 250, 160, 60, 'rgba(255,110,40,A)', 0.3); K.sparks(g, r, 180, 44, 60, 50, '255,190,90');
    K.rocks(g, r, 8, 150, H, '#1a0c0a', '#ff8a40'); K.rover(g, 300, 160, 20, '#8a8f9a', { beam: false });
  },
  'Lava Tube Settlement': (g, r) => {
    K.backdrop(g, r, 'dusk', { hy: 0.16, stars: 0 }); K.sun(g, 60, 22, 4, '255,200,150', 0.8);
    g.fillStyle = K.lin(g, 0, 30, 0, H, [[0, '#6a3424'], [0.25, '#3a1c16'], [1, '#120808']]); g.beginPath(); K.curve(g, K.ridgePts(r, 0.2, 5)); g.lineTo(W + 20, H); g.lineTo(-20, H); g.fill();   // a cut through the rock
    for (let i = 0; i < 14; i++) K.blob(g, r, r() * W, 50 + r() * 130, 30 + r() * 50, 4 + r() * 6, 'rgba(0,0,0,0.22)', 0.4);
    K.poly(g, [[166, 28], [196, 28], [204, 70], [160, 70]], '#f0b890');                                              // the collapsed skylight
    g.save(); g.beginPath(); g.ellipse(180, 112, 152, 54, 0, 0, 7); g.clip();
    g.fillStyle = K.rad(g, 180, 120, 10, 180, 112, 150, [[0, '#ffd8a0'], [0.5, '#a0583a'], [1, '#2a1410']]); g.fillRect(0, 50, W, 130);
    for (let i = 0; i < 5; i++) { g.strokeStyle = `rgba(40,16,10,${0.5 - i * 0.08})`; g.lineWidth = 3; g.beginPath(); g.ellipse(180, 118, 150 - i * 26, 56 - i * 9, 0, Math.PI, 0); g.stroke(); }
    g.fillStyle = K.lin(g, 0, 60, 0, 150, [[0, 'rgba(255,236,200,0.5)'], [1, 'rgba(255,236,200,0.05)']]); K.poly(g, [[164, 56], [200, 56], [236, 150], [130, 150]], g.fillStyle);
    g.fillStyle = '#2a1612'; g.fillRect(0, 144, W, 40);
    for (let i = 0; i < 17; i++) { const x = 56 + i * 15 + r() * 4, h = 12 + r() * 34 * (1 - Math.abs(i - 8) / 11); K.tower(g, r, x, 146, 8 + r() * 5, h, { round: r() < 0.4, dens: 0.6, col: '#2c2430' }); }
    K.train(g, 30, 330, 150, 200, 54); K.lights(g, r, 50, 310, 148, 50); for (let i = 0; i < 6; i++) K.glow(g, 70 + i * 44, 64 + Math.abs(i - 2.5) * 7, 9, 'rgba(255,220,160,A)', 0.8);
    g.restore(); g.strokeStyle = 'rgba(255,170,110,0.35)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(180, 112, 152, 54, 0, 0, 7); g.stroke();
    K.rover(g, 250, 32, 16, '#d8dce0'); K.mast(g, 150, 30, 20);
  },
  'Lichen': (g, r) => {
    K.sky(g, [[0, '#33466a'], [0.5, '#a89aa0'], [1, '#f0d2b4']], 0.52, '#ffe8d0'); K.sun(g, 280, 60, 4, '255,236,210', 0.8);
    const hy = K.ground(g, r, 0.56, '#8a5440', { lit: '#ffe0c0', air: '#b0a0a8', amp: 16 }); for (let i = 0; i < 12; i++) K.blob(g, r, r() * W, hy + 6 + r() * 60, 14 + r() * 30, 2 + r() * 4, 'rgba(240,246,255,0.4)', 0.4);   // frost
    K.rocks(g, r, 12, hy + 8, 140, '#5a3428', '#ffd8b8');
    K.disc(g, 190, 168, 140, 'rgba(0,0,0,0.35)', 12);
    const rock = (x, y, rx, ry) => { g.save(); K.blob(g, r, x, y, rx, ry, '#000000', 0.12, 11); g.clip(); g.fillStyle = K.lin(g, x - rx, y - ry, x + rx * 0.6, y + ry, [[0, '#c8a898'], [0.45, '#8a6a60'], [1, '#2e2020']]); g.fillRect(x - rx * 1.3, y - ry * 1.3, rx * 2.6, ry * 2.6); for (let i = 0; i < 9; i++) K.line(g, [[x + (r() - 0.5) * rx * 2, y - ry], [x + (r() - 0.5) * rx * 2, y + ry]], 'rgba(30,16,14,0.18)', 0.7); };
    const patch = (x, y, R, c) => { K.blob(g, r, x, y, R, R * 0.7, K.mix(c, '#3a3020', 0.35, 0.95), 0.4, 13); K.blob(g, r, x, y, R * 0.78, R * 0.54, c, 0.4, 13); K.blob(g, r, x, y, R * 0.45, R * 0.3, K.mix(c, '#ffffe0', 0.4), 0.4, 11); for (let i = 0; i < R; i++) K.disc(g, x + (r() - 0.5) * R * 1.3, y + (r() - 0.5) * R * 0.9, 0.5 + r(), K.mix(c, '#20140c', 0.5, 0.7)); };
    rock(186, 114, 112, 56); for (const [x, y, R, c] of [[150, 96, 30, '#e09a28'], [214, 118, 34, '#9ab858'], [118, 132, 20, '#c8d0b0'], [252, 94, 20, '#e8c040'], [182, 142, 16, '#e07a30'], [268, 132, 14, '#a8c070'], [198, 80, 13, '#d0d8c0']]) patch(x, y, R, c);   // crusts of lichen on a boulder
    g.fillStyle = K.lin(g, 60, 60, 300, 170, [[0, 'rgba(255,240,220,0.18)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.45)']]); g.fillRect(60, 50, 260, 130); g.restore();
    rock(60, 156, 40, 22); patch(56, 152, 14, '#9ab858'); patch(78, 160, 8, '#e09a28'); g.restore();
  },
  'Lightning Harvest': (g, r) => {
    K.sky(g, [[0, '#141030'], [0.5, '#3a3262'], [1, '#806c98']]);
    for (let i = 0; i < 7; i++) K.billow(g, r, i * 60, 16 + r() * 22, 110, 36, i % 2 ? '#3a3458' : '#181428', 0.8, 8);
    const hy = K.ground(g, r, 0.8, '#2a1c2a', { lit: '#a0a0ff', air: '#4a3a60' });
    const bolt = (x0, y0, x1, y1, w) => { const pts = [[x0, y0]]; for (let i = 1; i < 8; i++) pts.push([x0 + (x1 - x0) * i / 8 + (r() - 0.5) * 22, y0 + (y1 - y0) * i / 8]); pts.push([x1, y1]); K.line(g, pts, 'rgba(170,190,255,0.25)', w * 5); K.line(g, pts, 'rgba(210,225,255,0.95)', w); const m = pts[4]; K.line(g, [m, [m[0] + 18 + r() * 14, m[1] + 14], [m[0] + 24, m[1] + 30]], 'rgba(210,225,255,0.6)', w * 0.5); };
    const rod = (x, h, s) => { K.poly(g, [[x - 7 * s, hy + 6], [x - 1.5 * s, hy + 6 - h], [x + 1.5 * s, hy + 6 - h], [x + 7 * s, hy + 6]], K.lin(g, x - 7 * s, 0, x + 7 * s, 0, [[0, '#b8c0e0'], [1, '#1c1c30']])); for (let i = 1; i < 6; i++) { g.strokeStyle = 'rgba(190,210,255,0.8)'; g.lineWidth = 1.2 * s; g.beginPath(); g.ellipse(x, hy + 6 - h * (0.45 + i * 0.09), (10 - i) * s, (3.4 - i * 0.3) * s, 0, 0, 7); g.stroke(); } K.glow(g, x, hy + 6 - h, 26 * s, 'rgba(190,210,255,A)', 1); ball(g, x, hy + 6 - h, 5 * s, '#d8e0ff'); };
    K.glow(g, 180, 24, 130, 'rgba(170,180,255,A)', 0.6); bolt(140, 0, 180, hy - 86, 2.6); bolt(236, 2, 180, hy - 86, 1.1); bolt(84, 26, 92, hy - 56, 0.9);            // strikes drawn down onto the collector masts
    rod(92, 62, 0.6); rod(276, 54, 0.55); rod(180, 92, 1);
    for (let i = 0; i < 5; i++) { K.tank(g, 130 + i * 21, hy + 10, 16, 22, '#4a5078', { mark: 'rgba(140,200,255,0.9)' }); K.glow(g, 138 + i * 21, hy - 2, 12, 'rgba(140,200,255,A)', 0.6); }   // capacitor bank
    K.lights(g, r, 250, 330, hy + 6, 24, '160,200,255'); K.rain(g, r, 90, '190,200,255', 0.3, 8);
  },
  'Loan': (g, r) => {
    K.room(g, r, { wall: '#1c2230', fy: 148, glow: '#ffd070' });
    for (let x = 20; x < W; x += 40) { g.fillStyle = 'rgba(255,255,255,0.03)'; g.fillRect(x, 0, 20, 148); }
    g.fillStyle = K.rad(g, 196, 96, 6, 196, 86, 64, [[0, '#fff2b0'], [0.6, '#c88a28'], [1, '#4a2c08']]); g.beginPath(); g.arc(196, 86, 60, 0, 7); g.fill();   // the open vault, gold inside
    g.save(); g.beginPath(); g.arc(196, 86, 60, 0, 7); g.clip(); for (let i = 0; i < 9; i++) K.coins(g, 148 + i * 12, 134 - (i % 3) * 3, 5 + ((i * 7) % 6), 6.5); for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) { g.fillStyle = K.lin(g, 0, 84, 0, 110, [[0, '#ffe890'], [1, '#b07818']]); K.poly(g, [[172 + i * 14 + j * 7, 106 - j * 7], [184 + i * 14 + j * 7, 106 - j * 7], [182 + i * 14 + j * 7, 100 - j * 7], [174 + i * 14 + j * 7, 100 - j * 7]], g.fillStyle, 'rgba(90,50,0,0.6)', 0.5); } g.restore();
    g.strokeStyle = K.lin(g, 136, 26, 256, 146, [[0, '#d8e0ec'], [1, '#3a4254']]); g.lineWidth = 8; g.beginPath(); g.arc(196, 86, 62, 0, 7); g.stroke();
    g.fillStyle = K.lin(g, 82, 0, 134, 0, [[0, '#3a4254'], [0.5, '#c8d0dc'], [1, '#5a6478']]); g.beginPath(); g.ellipse(108, 86, 26, 64, 0, 0, 7); g.fill(); g.strokeStyle = '#2a3040'; g.lineWidth = 1.5; g.stroke();   // the vault door swung aside
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; K.line(g, [[108, 86], [108 + Math.cos(a) * 14, 86 + Math.sin(a) * 34]], '#2a3040', 2); K.disc(g, 108 + Math.cos(a) * 20, 86 + Math.sin(a) * 50, 2.4, '#e8ecf4'); } K.disc(g, 108, 86, 5, '#e8ecf4', 9);
    person(g, 232, 174, 64, '#07080c', { dir: 1, rim: 'rgba(255,214,120,0.8)', rimSide: -1 }); person(g, 276, 174, 68, '#07080c', { dir: -1, rim: 'rgba(255,214,120,0.6)', rimSide: -1 }); g.fillStyle = '#3a2a1a'; g.beginPath(); g.roundRect(243, 140, 22, 15, 2); g.fill(); K.glow(g, 254, 142, 16, 'rgba(255,220,130,A)', 0.7); g.fillStyle = '#ffe080'; g.fillRect(245, 140, 18, 2);   // a case of credits changes hands
  },
  'Local Heat Trapping': (g, r) => {
    K.backdrop(g, r, 'ice', { stars: 0 }); K.sun(g, 180, 30, 5, '255,250,230'); K.ridge(g, r, 0.5, 16, '#8aa0c0', { lit: '#ffffff', rough: 1.3, rim: 'rgba(255,255,255,0.5)' });
    const hy = K.ground(g, r, 0.6, '#b8a8a8', { far: false, lit: '#ffffff' }); for (let i = 0; i < 16; i++) K.blob(g, r, r() * W, hy + 4 + r() * 60, 16 + r() * 40, 3 + r() * 5, 'rgba(245,250,255,0.6)', 0.4);   // snow all around
    K.disc(g, 180, hy + 38, 116, '#6a4034', 24); K.glow(g, 180, hy + 30, 120, 'rgba(255,130,60,A)', 0.4);
    for (const [x, d] of [[52, 1], [308, -1]]) { g.fillStyle = 'rgba(255,244,200,0.2)'; K.poly(g, [[x, hy - 22], [180 - d * 40, hy + 30], [180 + d * 20, hy + 36]], g.fillStyle); K.poly(g, [[180, 30], [x - d * 4, hy - 30], [x + d * 4, hy - 14]], 'rgba(255,244,200,0.1)'); K.line(g, [[x, hy + 14], [x, hy - 16]], '#50545e', 2); K.poly(g, [[x - d * 12, hy - 40], [x + d * 4, hy - 34], [x + d * 12, hy - 6], [x - d * 4, hy - 12]], K.lin(g, x - 12, 0, x + 12, 0, [[0, '#ffffff'], [1, '#a8c0e0']]), '#70788a', 0.6); }   // mirrors turn the sunlight into the hollow
    K.dome(g, 180, hy + 42, 96, { h: 0.58, tint: '#ffd8b0', lit: 'rgba(255,170,90,A)', inner: (gg) => { K.disc(gg, 180, hy + 44, 96, '#3f7a34', 22); K.forest(gg, r, hy + 24, 18, 26, 'round', '#3a8a3a', 104, 258); K.grass(gg, r, hy + 24, hy + 42, 90, '#6ab040'); for (let i = 0; i < 4; i++) K.line(gg, [[130 + i * 32, hy + 16], [134 + i * 32, hy + 2], [128 + i * 32, hy - 14]], 'rgba(255,190,120,0.5)', 1.4, true); } });
    K.beast(g, r, 200, hy + 42, 30, '#8a5a34', { kind: 'cattle', graze: true }); K.figure(g, 290, hy + 58, 24, '#e8e8f0', { dir: -1, visor: '#ff9040' }); K.snow(g, r, 50);
  },
  'Luna Governor': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 110 }); K.planet(g, r, 86, 46, 30, 'earth', { light: [0.8, -0.5] });
    K.ridge(g, r, 0.66, 12, '#5a5c66', { lit: '#ffffff', rough: 1.5 }); const hy = K.ground(g, r, 0.76, '#8a8c94', { far: false, lit: '#ffffff' }); K.crater(g, 300, hy + 22, 30, '#5a5c66', '#ffffff');
    const st = (x, w, c) => K.lin(g, x, 0, x + w, 0, [[0, '#f4f4f0'], [0.4, c], [1, '#3a3c48']]);
    g.fillStyle = st(148, 64, '#b8bcc4'); g.beginPath(); g.ellipse(180, hy - 40, 34, 40, 0, Math.PI, 0); g.fill(); g.fillRect(172, hy - 96, 16, 18); K.line(g, [[180, hy - 96], [180, hy - 112]], '#d8dce4', 1.2); K.glow(g, 180, hy - 112, 8, 'rgba(255,220,150,A)', 0.9);   // the governor's palace: dome, colonnade, wings
    g.fillStyle = st(150, 60, '#c8ccd4'); g.fillRect(150, hy - 48, 60, 10); g.fillStyle = st(96, 168, '#a8acb6'); g.fillRect(96, hy - 30, 168, 8); K.poly(g, [[130, hy - 38], [180, hy - 52], [230, hy - 38]], st(130, 100, '#d0d4dc'));
    g.fillStyle = 'rgba(255,214,140,0.9)'; g.fillRect(100, hy - 22, 160, 24); K.glow(g, 180, hy - 10, 100, 'rgba(255,200,120,A)', 0.35);
    for (let x = 98; x < 262; x += 11) { g.fillStyle = st(x, 6, '#d8dce4'); g.fillRect(x, hy - 23, 6, 26); } for (let i = 0; i < 4; i++) { g.fillStyle = st(90 - i * 6, 180 + i * 12, '#b0b4be'); g.fillRect(90 - i * 6, hy + 2 + i * 3, 180 + i * 12, 3); }
    for (const [x, c] of [[70, '#3060c0'], [290, '#c04040']]) { K.line(g, [[x, hy + 14], [x, hy - 30]], '#d8dce4', 1); K.poly(g, [[x, hy - 30], [x + 16, hy - 27], [x + 16, hy - 19], [x, hy - 21]], c); }
    person(g, 180, hy + 17, 24, '#14161e', { dir: 1, arm: true, rim: 'rgba(255,214,140,0.8)', rimSide: -1 }); for (const x of [146, 214]) person(g, x, hy + 28, 18, '#14161e', { rim: 'rgba(255,214,140,0.6)', rimSide: x < 180 ? 1 : -1 }); K.rover(g, 236, hy + 30, 22, '#e0e4ea');
  },
  'Lunar Beam': (g, r) => {
    K.backdrop(g, r, 'night', { stars: 100 }); K.ridge(g, r, 0.68, 14, '#3a2228', { lit: '#ffc890', rough: 1.2 }); const hy = K.ground(g, r, 0.8, '#4a2a22', { far: false, lit: '#ffd0a0' });
    K.glow(g, 236, 14, 10, 'rgba(160,200,255,A)', 0.9); K.disc(g, 236, 14, 2, '#bfe0ff'); K.disc(g, 242, 11, 0.9, '#f0f0f0');                 // Earth and its Moon, where the beam comes from
    K.beam(g, 236, 14, 180, 92, '255,236,190', 4, 0.9); K.glow(g, 180, 92, 70, 'rgba(255,200,120,A)', 0.8);
    K.poly(g, [[168, hy + 6], [174, 112], [186, 112], [192, hy + 6]], K.lin(g, 168, 0, 192, 0, [[0, '#c8a890'], [1, '#2a2024']])); for (const d of [-1, 1]) K.line(g, [[180 + d * 40, hy + 6], [180 + d * 8, 116]], '#6a5a58', 1.4);
    g.fillStyle = K.lin(g, 110, 0, 250, 0, [[0, '#f4e8d8'], [0.5, '#a89a94'], [1, '#3a3038']]); g.beginPath(); g.ellipse(180, 96, 70, 30, 0, 0, Math.PI); g.fill();   // the receiving bowl, white-hot at its focus
    g.fillStyle = K.rad(g, 180, 96, 4, 180, 96, 70, [[0, '#fffbe8'], [0.4, '#ffb050'], [1, '#6a2c14']]); g.beginPath(); g.ellipse(180, 96, 70, 13, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,240,210,0.7)'; g.lineWidth = 1; g.stroke();
    K.disc(g, 180, 92, 6, '#ffffff', 3); K.sparks(g, r, 180, 84, 50, 30, '255,230,170');
    for (let i = 0; i < 4; i++) { K.poly(g, [[60 + i * 16, hy + 8], [64 + i * 16, hy - 20], [72 + i * 16, hy - 20], [70 + i * 16, hy + 8]], K.lin(g, 0, hy - 20, 0, hy + 8, [[0, '#ff8a40'], [1, '#6a2414']])); } K.glow(g, 90, hy - 8, 40, 'rgba(255,120,50,A)', 0.4);   // radiator fins shedding the heat
    K.hab(g, 240, hy + 10, 50, 12, '#b8bcc4'); K.mast(g, 300, hy + 6, 34, '#8a8f9a', { arms: true }); K.rocks(g, r, 8, hy + 10, H, '#2a1614', '#ffb080');
  },
  'Lunar Exports': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 100 }); K.planet(g, r, 292, 42, 30, 'earth', { light: [-0.8, -0.4] });
    K.ridge(g, r, 0.6, 14, '#50525c', { lit: '#ffffff', rough: 1.6 }); const hy = K.ground(g, r, 0.7, '#84868e', { far: false, lit: '#ffffff' });
    K.crater(g, 304, hy + 34, 26, '#5a5c66', '#ffffff'); K.greenhouse(g, 66, hy + 14, 46, 18); K.greenhouse(g, 118, hy + 10, 40, 15);   // lunar farms feed the launcher
    K.block(g, r, 262, hy + 18, 44, 16, '#50545e', { win: 0.6, lit: '#ffffff' });
    for (const t of [0.22, 0.42, 0.62, 0.82, 1]) { const x = 30 + 206 * t, y = 172 - 98 * t, f = Math.max(y + 10, 150 + (1 - t) * 22); for (const k of [-1, 1]) K.line(g, [[x, y], [x + k * (4 + t * 5), f]], k < 0 ? '#9a9ea8' : '#30323c', 2.2 - t * 0.6); K.line(g, [[x - 3 - t * 3, (y + f) / 2 + 3], [x + 3 + t * 3, (y + f) / 2 + 3]], '#50525c', 1); }   // pylons
    g.save(); g.translate(30, 172); g.rotate(-0.444);                                                                // the mass driver: a rail ramp aimed at Earth
    g.fillStyle = K.lin(g, 0, -7, 0, 3, [[0, '#f0f2f6'], [0.5, '#9aa0ac'], [1, '#30323c']]); g.fillRect(-10, -6, 240, 8); g.fillStyle = '#20222a'; g.fillRect(-10, -1.5, 240, 1.2);
    for (let i = 0; i < 9; i++) { const x = 14 + i * 26; K.glow(g, x, -3, 12, 'rgba(120,200,255,A)', 0.5); g.strokeStyle = K.lin(g, 0, -15, 0, 9, [[0, '#c8ecff'], [1, '#2a70b0']]); g.lineWidth = 2.2; g.beginPath(); g.ellipse(x, -3, 3.6, 12, 0, 0, 7); g.stroke(); }
    const pod = (x, s) => { g.fillStyle = K.lin(g, 0, -12 * s, 0, -3 * s, [[0, '#f4f8f4'], [1, '#4a6a50']]); g.beginPath(); g.roundRect(x - 14 * s, -8 - 5 * s, 28 * s, 10 * s, 4 * s); g.fill(); g.fillStyle = '#50c060'; g.fillRect(x - 4 * s, -8 - 5 * s, 8 * s, 10 * s); };
    pod(92, 1); K.glow(g, 232, -6, 34, 'rgba(160,220,255,A)', 1); for (const [x, s] of [[262, 0.8], [294, 0.5]]) { g.fillStyle = K.lin(g, x, 0, x - 50 * s, 0, [[0, 'rgba(180,230,255,0.7)'], [1, 'rgba(180,230,255,0)']]); K.poly(g, [[x, -8 - 4 * s], [x - 50 * s, -8], [x, -8 + 4 * s]], g.fillStyle); pod(x, s); }   // cargo pods flung toward Earth
    g.restore();
    K.rover(g, 236, 172, 26, '#e0e4ea'); K.figure(g, 176, 176, 22, '#f0f0f0', { visor: '#80c8ff' });
  },
  'Lunar Mining': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 60, starY: 0.4 }); K.sun(g, 60, 26, 5, '255,250,240');
    K.ridge(g, r, 0.4, 20, '#6a6c76', { lit: '#ffffff', rough: 1.8, rim: 'rgba(255,255,255,0.5)' }); const hy = K.ground(g, r, 0.5, '#9a9ca4', { far: false, lit: '#ffffff', amp2: 3 });
    for (let i = 0; i < 5; i++) { const k = 1 - i * 0.17; g.fillStyle = K.lin(g, 180 - 150 * k, 0, 180 + 150 * k, 0, [[0, K.mix('#3a3c46', '#000000', i * 0.12)], [1, K.mix('#b8bac2', '#50525c', i * 0.2)]]); g.beginPath(); g.ellipse(190, 132 + i * 5, 150 * k, 42 * k, 0, 0, 7); g.fill(); }   // the terraced open pit
    for (let i = 0; i < 14; i++) K.disc(g, 110 + r() * 150, 138 + r() * 26, 0.8 + r() * 1.6, 'rgba(150,200,255,0.8)');
    K.headframe(g, 300, hy + 10, 44, '#70747e'); K.block(g, r, 258, hy + 10, 34, 14, '#50545e', { win: 0.5, lit: '#ffffff' }); K.mast(g, 60, hy + 8, 40, '#a0a4ae', { beacon: '255,240,200' });
    K.poly(g, [[60, hy - 30], [150, 150], [110, 156]], 'rgba(255,250,230,0.1)');
    K.billow(g, r, 214, 132, 40, 22, '#d8dae0', 0.4, 6); K.digger(g, 150, 150, 62, 214, 140, '#e0a020');
    K.rover(g, 252, 160, 30, '#c8ccd4', { dish: false });
    K.figure(g, 100, 170, 22, '#f0f0f0', { visor: '#ffc040' }); K.rocks(g, r, 8, 150, H, '#50525c', '#ffffff');
  },
};
