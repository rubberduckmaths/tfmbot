// pack_a.js -- per-card pictures (the exemplars: one of each kind of subject). A painter is (g, r) => {...}: g the 2D
// context in the W x H space, r the card's seeded random. Keep the subject in the middle (the card crops the edges).
import * as K from './kit.js';
const { W, H } = K;

// a gull in flight seen side-on, body length s, heading right: both wings raised (far one greyer), dark wingtips,
// a white body shaded below, tail fan, hooked yellow bill
function gull(g, x, y, s, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  const wing = (near) => {
    const ox = near ? 0 : 0.13, tx = (near ? -0.44 : -0.2) + ox, ty = near ? -0.72 : -0.66;
    g.fillStyle = K.lin(g, 0.05 + ox, -0.05, tx, ty, near ? [[0, '#eef0f4'], [0.5, '#c2c8d4'], [0.78, '#30343f'], [1, '#14161c']] : [[0, '#aab0be'], [0.55, '#8a90a0'], [0.8, '#262a34'], [1, '#14161c']]);
    g.beginPath(); g.moveTo(0.22 + ox, -0.05); g.bezierCurveTo(0.23 + ox, -0.3, 0.1 + ox + (tx + 0.44 - ox) * 0.6, -0.52, tx, ty);
    g.bezierCurveTo(tx + 0.2, ty + 0.24, -0.3 + ox, -0.25, -0.2 + ox, 0.0); g.closePath(); g.fill();
    if (near) { g.strokeStyle = 'rgba(30,40,60,0.2)'; g.lineWidth = 0.006; for (let k = 0; k < 7; k++) { const t = 0.12 + k * 0.11, px = -0.2 - t * 0.2, py = -t * 0.66; g.beginPath(); g.moveTo(px, py); g.lineTo(px + 0.2 * (1 - t * 0.6), py - 0.13 * (1 - t * 0.4)); g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 0.012; g.beginPath(); g.moveTo(0.22, -0.07); g.bezierCurveTo(0.23, -0.3, 0.1, -0.5, -0.24, -0.645); g.stroke(); }
  };
  wing(false);
  K.poly(g, [[-0.36, -0.02], [-0.62, -0.07], [-0.66, 0.0], [-0.62, 0.07], [-0.36, 0.05]], K.lin(g, -0.36, 0, -0.66, 0, [[0, '#e8eaf0'], [1, '#9aa0b0']]));
  g.fillStyle = K.lin(g, 0, -0.12, 0, 0.13, [[0, '#ffffff'], [0.5, '#f0f0f2'], [1, '#8a94ac']]);
  g.beginPath(); g.moveTo(-0.44, 0.0); g.bezierCurveTo(-0.2, -0.12, 0.14, -0.14, 0.3, -0.1); g.bezierCurveTo(0.36, -0.17, 0.48, -0.15, 0.47, -0.06); g.bezierCurveTo(0.46, 0.0, 0.38, 0.01, 0.34, 0.03); g.bezierCurveTo(0.2, 0.14, -0.16, 0.13, -0.44, 0.0); g.fill();
  g.fillStyle = K.lin(g, 0.45, 0, 0.6, 0, [[0, '#f4c030'], [1, '#e08a18']]); g.beginPath(); g.moveTo(0.455, -0.1); g.quadraticCurveTo(0.56, -0.085, 0.6, -0.035); g.quadraticCurveTo(0.585, -0.025, 0.57, -0.04); g.lineTo(0.46, -0.035); g.closePath(); g.fill();
  K.disc(g, 0.55, -0.05, 0.012, '#d8402a'); K.disc(g, 0.415, -0.095, 0.016, '#14161c'); K.disc(g, 0.419, -0.099, 0.005, '#ffffff');
  for (const lx of [-0.2, -0.14]) { g.fillStyle = '#e8a040'; g.beginPath(); g.ellipse(lx, 0.085, 0.05, 0.012, 0.25, 0, 7); g.fill(); }   // feet tucked back
  wing(true);
  g.restore();
}
// a person in a suit seen from behind/three-quarter: sloped shoulders, neck, head, a warm rim of light on side d
function suit(g, x, base, h, col = '#141a28', d = 1, rim = '255,200,140') {
  g.fillStyle = K.lin(g, x - h * 0.24, 0, x + h * 0.24, 0, d > 0 ? [[0, col], [0.7, col], [1, K.hexMix(col, '#ffc890', 0.45)]] : [[0, K.hexMix(col, '#ffc890', 0.45)], [0.3, col], [1, col]]);
  g.beginPath(); g.moveTo(x - h * 0.2, base); g.lineTo(x - h * 0.24, base - h * 0.52); g.quadraticCurveTo(x - h * 0.23, base - h * 0.68, x - h * 0.06, base - h * 0.72); g.lineTo(x + h * 0.06, base - h * 0.72); g.quadraticCurveTo(x + h * 0.23, base - h * 0.68, x + h * 0.24, base - h * 0.52); g.lineTo(x + h * 0.2, base); g.closePath(); g.fill();
  g.fillStyle = K.hexMix(col, '#000000', 0.2); g.beginPath(); g.ellipse(x, base - h * 0.84, h * 0.095, h * 0.12, 0, 0, 7); g.fill(); g.fillRect(x - h * 0.04, base - h * 0.76, h * 0.08, h * 0.06);
  g.strokeStyle = `rgba(${rim},0.75)`; g.lineWidth = h * 0.022; g.beginPath(); g.ellipse(x, base - h * 0.84, h * 0.095, h * 0.12, 0, d > 0 ? -1.3 : 1.84, d > 0 ? 1.3 : 4.44); g.stroke();
  K.line(g, [[x + d * h * 0.07, base - h * 0.715], [x + d * h * 0.22, base - h * 0.66], [x + d * h * 0.238, base - h * 0.5], [x + d * h * 0.21, base - h * 0.1]], `rgba(${rim},0.55)`, h * 0.02, true);
}

// a person in a suit seen side-on, facing d, reaching a hand out to (hx, hy): jacket, collar, head in profile, hair
function banker(g, x, base, h, col, d, skin, hair, hx, hy) {
  const lt = K.hexMix(col, '#ffd0a0', 0.4), dk = K.hexMix(col, '#000000', 0.4);
  g.save(); g.translate(x, base); g.scale(d * h, h);
  g.fillStyle = K.lin(g, -0.24, 0, 0.22, 0, [[0, dk], [0.55, col], [1, lt]]);
  g.beginPath(); g.moveTo(-0.2, 0); g.bezierCurveTo(-0.27, -0.3, -0.27, -0.6, -0.12, -0.7); g.lineTo(0.03, -0.72); g.bezierCurveTo(0.17, -0.66, 0.22, -0.45, 0.19, 0); g.closePath(); g.fill();
  K.poly(g, [[-0.02, -0.73], [0.075, -0.7], [0.1, -0.56], [0.04, -0.62]], '#f4f0ea'); K.poly(g, [[0.06, -0.66], [0.095, -0.58], [0.075, -0.44], [0.05, -0.6]], '#b03a30');   // collar and tie
  g.fillStyle = K.lin(g, -0.08, 0, 0.14, 0, [[0, K.hexMix(skin, '#000000', 0.35)], [1, K.hexMix(skin, '#ffe0c0', 0.25)]]); g.fillRect(-0.055, -0.79, 0.1, 0.1);
  g.beginPath(); g.moveTo(-0.085, -0.87); g.bezierCurveTo(-0.09, -1.0, 0.09, -1.02, 0.105, -0.9); g.lineTo(0.145, -0.845); g.lineTo(0.11, -0.835); g.quadraticCurveTo(0.125, -0.775, 0.07, -0.755); g.quadraticCurveTo(-0.06, -0.75, -0.085, -0.87); g.fill();
  g.fillStyle = hair; g.beginPath(); g.moveTo(-0.095, -0.83); g.bezierCurveTo(-0.14, -1.03, 0.08, -1.07, 0.11, -0.93); g.quadraticCurveTo(0.02, -0.95, -0.01, -0.88); g.quadraticCurveTo(-0.03, -0.83, -0.095, -0.83); g.fill();
  K.disc(g, 0.075, -0.875, 0.011, '#1a1410');
  g.restore();
  const sx = x + d * h * 0.0, sy = base - h * 0.6, ex = (sx + hx) / 2 - d * h * 0.03, ey = (sy + hy) / 2 + h * 0.07;   // the near arm: shoulder, elbow, cuff, hand
  K.line(g, [[sx, sy], [ex, ey], [hx - d * h * 0.09, hy]], dk, h * 0.125, true); K.line(g, [[sx, sy - h * 0.012], [ex, ey - h * 0.012], [hx - d * h * 0.09, hy - h * 0.012]], K.hexMix(col, '#ffd0a0', 0.18), h * 0.085, true);
  K.line(g, [[hx - d * h * 0.1, hy], [hx - d * h * 0.06, hy]], '#f4f0ea', h * 0.095); g.fillStyle = skin; g.beginPath(); g.ellipse(hx - d * h * 0.01, hy, h * 0.06, h * 0.042, 0, 0, 7); g.fill();
}

export default {
  // living things on a terraformed Mars: one hero animal, big and close, the herd/flock behind
  'Birds': (g, r) => {
    K.backdrop(g, r, 'dawn'); K.sun(g, 262, 100, 7); K.clouds(g, r, 46, 4, '#ffe8d8', 0.4);
    K.ground(g, r, 0.74, '#3f6a3a', { air: '#b8c8c0', lit: '#ffe0b0' }); K.water(g, r, 150, H, '#3a6a9a', { lx: 262, n: 50 });
    K.flock(g, r, 86, 52, 10, 5); K.flock(g, r, 300, 44, 6, 4);
    K.bird(g, 282, 54, 44, '#e8e4dc', -0.3); K.bird(g, 70, 100, 32, '#e8e4dc', 0.7);
    gull(g, 176, 114, 124, -0.1);
    for (let i = 0; i < 12; i++) { const x = 20 + r() * 320; K.line(g, [[x, H], [x + 2, 166 - r() * 12]], 'rgba(30,60,30,0.8)', 1.2); }   // reeds
  },
  'Livestock': (g, r) => {
    K.backdrop(g, r, 'day'); K.sun(g, 60, 34, 7, '255,244,200'); K.clouds(g, r, 40, 5); const hy = K.ground(g, r, 0.62, '#5a8a3a', { air: '#a8c8d0', lit: '#fff0c0' });
    K.dome(g, 300, hy + 2, 34, { tint: '#d8f0ff' }); K.grass(g, r, hy + 6, H, 260);
    K.beast(g, r, 82, hy + 20, 28, '#f0ece4', { kind: 'cattle', dir: -1, fat: 0.54, legs: 0.72, head: 0.17, snout: 0.02 }); K.beast(g, r, 268, hy + 24, 32, '#3a302c', { kind: 'cattle', graze: true, dir: -1, fat: 0.54, legs: 0.72, head: 0.17, snout: 0.02 });
    for (const [x, s] of [[130, 14], [226, 12]]) K.beast(g, r, x, hy + 14, s, '#f0ece4', { fat: 0.42, neck: 0.3, graze: true, dir: x < 180 ? 1 : -1 });
    { const x = 172, base = 164, s = 112, fat = 0.56, legs = 0.72, ry = s * fat * 0.5, by = base - s * 0.34 * legs - ry;   // the hero cow: the kit beast, plus its hide patches (clipped inside the body) and udder
      K.disc(g, x - s * 0.2, by + ry * 0.98, s * 0.075, '#e8b0a4', s * 0.06);
      K.beast(g, r, x, base, s, '#8a5230', { kind: 'cattle', fat, legs, head: 0.18, snout: 0.02, neck: 0.15 });
      g.save(); g.beginPath(); g.ellipse(x - s * 0.03, by - ry * 0.12, s * 0.4, ry * 0.8, 0, 0, 7); g.clip();
      K.blob(g, r, x - s * 0.16, by - ry * 0.45, s * 0.15, ry * 0.5, 'rgba(246,238,224,0.94)'); K.blob(g, r, x + s * 0.2, by - ry * 0.1, s * 0.1, ry * 0.42, 'rgba(246,238,224,0.94)'); K.blob(g, r, x - s * 0.42, by - ry * 0.3, s * 0.08, ry * 0.5, 'rgba(246,238,224,0.94)'); g.restore(); }
    K.grass(g, r, 158, H, 60);
  },
  'Fish': (g, r) => {
    g.fillStyle = K.lin(g, 0, 0, 0, H, [[0, '#7fd0e0'], [0.4, '#1f7a9a'], [1, '#062a44']]); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(220,250,255,0.08)'; K.poly(g, [[60 + i * 40, 0], [80 + i * 40, 0], [40 + i * 46, H], [10 + i * 46, H]], g.fillStyle); }
    K.ridge(g, r, 0.92, 8, '#0c3a40', { rough: 1.2 }); for (let i = 0; i < 14; i++) { const x = r() * W; K.line(g, [[x, H], [x + 4, H - 16], [x - 3, H - 30 - r() * 14]], 'rgba(40,140,90,0.8)', 2, true); }
    for (let i = 0; i < 11; i++) { const a = i * 0.57 + r() * 0.3, d = 0.75 + r() * 0.3; K.fish(g, 180 + Math.cos(a) * 132 * d, 88 + Math.sin(a) * 58 * d, 10 + r() * 8, '#c8d8e0', { dir: -1 }); }   // the shoal passes behind
    K.fish(g, 182, 92, 132, '#f08a2a');
    for (let i = 0; i < 12; i++) K.disc(g, 258 + r() * 20, 84 - i * 7 - r() * 4, 1 + r() * 1.6, 'rgba(230,250,255,0.5)');
  },
  'Tardigrades': (g, r) => {
    K.scope(g, W / 2, H / 2 + 6, 82, (gg) => {
      K.cells(gg, r, W / 2, H / 2, 80, 16, '#70c0a0', 'rod', 4);
      const x = 178, y = 98, c = '#d8c8a0', dk = K.hexMix(c, '#3a2a18', 0.55);   // the water bear: a plump body in soft folds, eight stubby clawed legs, a blunt snout
      const seg = [[-52, 6, 17], [-30, -2, 22], [-4, -5, 24], [22, -2, 22], [44, 5, 17]];
      const leg = (i, far) => { const [sx, sy, R] = seg[i], lx = x + sx + (far ? 7 : -3), ly = y + sy + R * 0.45, fx = lx + (i < 2 ? -5 : 4) * (far ? 0.4 : 1), fy = y + 27 + (far ? -4 : 0);
        K.line(gg, [[lx, ly], [fx, fy]], far ? dk : K.hexMix(c, '#3a2a18', 0.25), far ? 11 : 14); if (!far) K.line(gg, [[lx - 1.5, ly], [fx - 1.5, fy - 1]], K.hexMix(c, '#ffffff', 0.25), 4);
        for (const k of [-3, 0, 3]) K.line(gg, [[fx + k, fy + 3], [fx + k * 1.5 + (i < 2 ? -1.5 : 1.5), fy + 8]], '#4a3420', 1.1); };
      for (let i = 0; i < 4; i++) leg(i, true);
      for (const i of [0, 4, 1, 3, 2]) { const [sx, sy, R] = seg[i]; gg.fillStyle = K.rad(gg, x + sx - R * 0.3, y + sy - R * 0.45, 1, x + sx, y + sy, R * 1.15, [[0, K.hexMix(c, '#ffffff', 0.5)], [0.5, c], [1, dk]]); gg.beginPath(); gg.ellipse(x + sx, y + sy, R * 1.02, R * 0.84, 0, 0, 7); gg.fill(); }
      for (let i = 0; i < 4; i++) leg(i, false);
      gg.fillStyle = K.rad(gg, x + 62, y + 2, 1, x + 66, y + 8, 15, [[0, K.hexMix(c, '#ffffff', 0.4)], [0.6, c], [1, dk]]); gg.beginPath(); gg.ellipse(x + 64, y + 9, 13, 11, 0.3, 0, 7); gg.fill();
      K.disc(gg, x + 76, y + 13, 4, '#6a4c34', 3.4); K.disc(gg, x + 76.5, y + 13, 1.6, '#2a1c12'); K.disc(gg, x + 66, y + 4, 1.8, '#101010'); K.disc(gg, x + 66.5, y + 3.5, 0.6, '#ffffff');
      K.glow(gg, x - 10, y - 10, 30, 'rgba(255,255,240,A)', 0.25);
    }, '#0a2a30');
  },
  // space events: the body huge and close, the planet below
  'Asteroid': (g, r) => {
    K.backdrop(g, r, 'space'); K.planet(g, r, 180, 330, 190, 'mars', { light: [-0.3, -1] });
    K.comet(g, r, 170, 88, 220, 2.3, '255,170,90', 13); K.sparks(g, r, 236, 34, 60, 30, '255,200,140');   // falling in, its fire trailing back up
    K.asteroid(g, r, 170, 88, 36, { glow: true, gx: -0.5, gy: 0.6 });
    for (const [R, a] of [[44, 0.5], [52, 0.22]]) { g.strokeStyle = `rgba(255,224,170,${a})`; g.lineWidth = 2.2; g.beginPath(); g.arc(176, 82, R, 1.4, 3.2); g.stroke(); }   // the shock front ahead of it
    K.glow(g, 140, 150, 40, 'rgba(255,170,90,A)', 0.35);
  },
  'Space Elevator': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 120 }); K.planet(g, r, 180, 520, 400, 'mars', { light: [-0.5, -1] });
    K.glow(g, 180, 152, 50, 'rgba(255,200,140,A)', 0.5); K.lights(g, r, 140, 220, 153, 44, '255,214,150', 7);
    K.beam(g, 180, 152, 180, 40, '255,220,170', 2.2, 0.9); K.station(g, 180, 42, 46, { rot: -0.06, tilt: 0.3 });
    for (const [y, k] of [[98, 1], [134, 0.55]]) { g.fillStyle = K.lin(g, 180 - 8 * k, 0, 180 + 8 * k, 0, [[0, '#f4f6fa'], [1, '#5a6070']]); g.beginPath(); g.roundRect(180 - 8 * k, y - 11 * k, 16 * k, 22 * k, 4 * k); g.fill();   // the climber cars
      g.fillStyle = 'rgba(255,214,150,0.95)'; for (let i = 0; i < 3; i++) g.fillRect(180 - 5 * k, y - 7 * k + i * 5 * k, 10 * k, 2 * k); K.glow(g, 180, y + 12 * k, 14 * k, 'rgba(255,220,150,A)', 0.8); }
    K.ship(g, r, 276, 66, 50, { dir: -1 }); K.satellite(g, 70, 96, 7, 0.4);
  },
  // industry: one landmark machine, lit, with the works around it
  'Nuclear Power': (g, r) => {
    K.backdrop(g, r, 'dusk'); const hy = K.ground(g, r, 0.76, '#5a2e22');
    K.cooling(g, r, 132, hy + 4, 62, 78, '#b8aea0'); K.cooling(g, r, 206, hy + 6, 50, 62, '#a89e92');
    K.dome(g, 266, hy + 4, 24, { tint: '#9fe8ff', lit: 'rgba(120,230,255,A)' }); K.block(g, r, 236, hy + 6, 60, 12, '#3a4050', { win: 0.6, winCol: '140,230,255' });
    K.mast(g, 60, hy + 4, 50, '#8a8f9a', { arms: true }); K.line(g, [[60, hy - 38], [100, hy - 22], [132, hy - 30]], 'rgba(20,20,30,0.7)', 0.5, true);
    K.rocks(g, r, 14, hy + 10, H);
  },
  'Mass Converter': (g, r) => {
    K.room(g, r, { wall: '#0c1020', fy: 150, glow: '#b070ff' });
    for (const x of [70, 290]) { K.tank(g, x - 16, 150, 32, 96, '#3a3f58', { mark: 'rgba(190,120,255,0.7)' }); K.beam(g, x, 62, 180, 84, '200,140,255', 2.2); }
    for (let i = 5; i > 0; i--) { g.strokeStyle = `rgba(200,150,255,${0.15 + i * 0.1})`; g.lineWidth = 1.2; g.beginPath(); g.ellipse(180, 86, i * 13, i * 5, i * 0.5, 0, 7); g.stroke(); }
    K.glow(g, 180, 86, 60, 'rgba(210,160,255,A)', 0.9); K.disc(g, 180, 86, 7, '#ffffff'); K.sparks(g, r, 180, 86, 60, 40, '230,200,255');
    K.consoleDesk(g, r, 120, 172, 120, 12, '#1a1830', '200,150,255'); K.figure(g, 150, 170, 26, '#c8c8d8', { visor: '#c090ff' });
  },
  // cities: a skyline with one signature building
  'Capital': (g, r) => {
    K.backdrop(g, r, 'dusk'); K.sun(g, 180, 104, 6); const hy = K.ground(g, r, 0.7, '#3a5a4a', { air: '#c08a80' }); K.water(g, r, 138, H, '#3a5a8a', { lx: 180 });
    for (let i = 0; i < 16; i++) { const x = 40 + i * 18 + r() * 6, h = 18 + r() * 34 * (1 - Math.abs(i - 8) / 10); K.tower(g, r, x, hy + 12, 9 + r() * 6, h, { round: r() < 0.3, dens: 0.5 }); }
    K.tower(g, r, 168, hy + 12, 24, 84, { spire: 16, col: '#2c3048', dens: 0.6 }); K.dome(g, 180, hy + 12, 46, { h: 0.45, tint: '#ffe0c0' });
    K.train(g, 0, W, hy + 14, 60, 70); K.lights(g, r, 30, 330, hy + 12, 60);
  },
  // money, deals and media: an interior with people, screens and a view of Mars
  'Media Group': (g, r) => {
    K.room(g, r, { wall: '#141826', fy: 146 });
    const ks = ['map', 'lines', 'chart', 'bars', 'lines', 'map', 'bars', 'chart'];
    for (let i = 0; i < 8; i++) K.screen(g, r, 62 + (i % 4) * 60, 24 + Math.floor(i / 4) * 48, 54, 42, ks[i], i === 1 || i === 6 ? '255,150,90' : '90,220,255');
    K.planet(g, r, 149, 45, 14, 'mars'); K.asteroid(g, r, 329 - 60, 93, 9, { glow: true });
    K.glow(g, 180, 80, 170, 'rgba(110,200,255,A)', 0.22); for (const [x, d] of [[128, 1], [180, 1], [232, -1]]) suit(g, x, 174, 46, '#0e1220', d, '120,220,255'); K.consoleDesk(g, r, 80, 180, 200, 12);
    g.fillStyle = 'rgba(255,60,50,0.95)'; g.fillRect(64, 26, 12, 5);                                               // "live" tally light
  },
  'Sponsors': (g, r) => {
    K.backdrop(g, r, 'mars'); const hy = K.ground(g, r, 0.72, '#8a4a30');
    K.rocket(g, r, 180, hy - 44, 96, -Math.PI / 2, { stripe: '#e04030', fin: '#2050c0' });
    for (const [c, y] of [['#f0c030', 0], ['#30a0e0', 10], ['#e04090', 20]]) { g.fillStyle = c; g.fillRect(174, hy - 60 + y, 12, 7); }   // sponsor decals
    K.crane(g, 214, hy + 4, 92, -26, '#70747e'); K.block(g, r, 70, hy + 6, 50, 22, '#3a3f52', { win: 0.5 });
    for (const [x, c] of [[250, '#f0c030'], [272, '#30a0e0'], [294, '#e04090']]) { K.line(g, [[x, hy + 6], [x, hy - 30]], '#c8ccd4', 1); K.poly(g, [[x, hy - 30], [x + 16, hy - 26], [x, hy - 20]], c); }   // flags
    K.people(g, r, 120, hy + 16, 6, 14, '#1a1418'); K.billow(g, r, 180, hy + 4, 60, 8, '#ffe8d0', 0.5);
  },
  'Investment Loan': (g, r) => {
    K.room(g, r, { wall: '#2a3048', fy: 140, win: [60, 14, 240, 92], mullions: 4, glow: '#ffc890' }, (gg) => { K.backdrop(gg, r, 'night'); K.planet(gg, r, 180, 200, 130, 'earth', { light: [-0.2, -1], night: 0.6 }); K.lights(gg, r, 100, 260, 100, 50, '255,220,160', 12); });
    K.glow(g, 180, 150, 150, 'rgba(255,200,130,A)', 0.5);
    banker(g, 122, 162, 110, '#2c3a5c', 1, '#e0b090', '#3a2a20', 184, 122); banker(g, 240, 162, 106, '#4a3c44', -1, '#b07a58', '#c8c4c0', 177, 122);   // lender and borrower shake on it across the table
    K.poly(g, [[50, 148], [310, 148], [340, 180], [20, 180]], K.lin(g, 0, 146, 0, 180, [[0, '#a87850'], [1, '#4a2e1c']])); K.line(g, [[50, 148], [310, 148]], 'rgba(255,220,170,0.6)', 1);
    K.screen(g, r, 154, 36, 52, 28, 'chart', '120,240,160');
    K.coins(g, 180, 166, 8, 13); K.coins(g, 212, 170, 5, 12); K.coins(g, 148, 171, 3, 12); K.coin(g, 240, 174, 10); K.coin(g, 120, 172, 9); K.glow(g, 180, 150, 40, 'rgba(255,230,150,A)', 0.5); K.sparks(g, r, 184, 150, 40, 12, '255,236,170');
  },
};
