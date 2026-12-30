// pack_d.js -- per-card pictures (see pack_a.js for the conventions and exemplars).
import * as K from './kit.js';
const { W, H } = K;

// a glowing cable / stream through points: a wide soft stroke under a bright core; col like '120,220,255'
const cable = (g, pts, col, w = 1.4) => { K.line(g, pts, `rgba(${col},0.22)`, w * 4, true); K.line(g, pts, `rgba(${col},0.95)`, w, true); };
// a mushroom on base y: pale stem, domed cap with spots, a glow under the cap
const shroom = (g, x, base, h, cw, col, lean = 0) => {
  const tx = x + lean * h;
  g.fillStyle = K.lin(g, x - h * 0.1, 0, x + h * 0.1, 0, [[0, '#f4f0e0'], [1, '#8a9aa8']]);
  g.beginPath(); g.moveTo(x - h * 0.09, base); g.quadraticCurveTo(x - h * 0.03, base - h * 0.5, tx - h * 0.05, base - h); g.lineTo(tx + h * 0.05, base - h); g.quadraticCurveTo(x + h * 0.06, base - h * 0.5, x + h * 0.1, base); g.fill();
  K.glow(g, tx, base - h + 3, cw * 1.3, 'rgba(120,255,220,A)', 0.4);
  g.fillStyle = K.lin(g, 0, base - h - cw * 0.6, 0, base - h + 2, [[0, K.mix(col, '#ffffff', 0.45)], [0.6, col], [1, K.mix(col, '#000000', 0.5)]]);
  g.beginPath(); g.ellipse(tx, base - h, cw, cw * 0.62, 0, Math.PI, 0); g.quadraticCurveTo(tx, base - h + cw * 0.22, tx - cw, base - h); g.fill();
  for (const [dx, dy, s] of [[-0.5, -0.25, 0.09], [0.1, -0.42, 0.11], [0.5, -0.2, 0.07], [-0.15, -0.14, 0.06]]) K.disc(g, tx + dx * cw, base - h + dy * cw, s * cw, 'rgba(235,255,250,0.75)', s * cw * 0.6);
};
// a band of trees along base y between x0..x1, nearer ones larger (hex colours only, picked from cols)
const woods = (g, r, y, n, h, kind, cols, x0, x1) => { const xs = []; for (let i = 0; i < n; i++) xs.push([x0 + r() * (x1 - x0), r()]); xs.sort((a, b) => a[1] - b[1]); for (const [x, t] of xs) K.tree(g, r, x, y + t * h * 0.5, h * (0.6 + t * 0.6), kind, cols[Math.floor(r() * cols.length)]); };
// a round research balloon with an instrument gondola hanging under it
const balloon = (g, x, y, R, col) => {
  for (const k of [-0.7, -0.25, 0.25, 0.7]) K.line(g, [[x + k * R, y + R * 0.7], [x + k * R * 0.22, y + R * 1.6]], 'rgba(30,30,40,0.7)', 0.6);
  g.fillStyle = K.rad(g, x - R * 0.35, y - R * 0.4, R * 0.05, x, y, R, [[0, K.mix(col, '#ffffff', 0.7)], [0.55, col], [1, K.mix(col, '#000000', 0.6)]]);
  g.beginPath(); g.moveTo(x - R, y); g.bezierCurveTo(x - R, y - R * 1.3, x + R, y - R * 1.3, x + R, y); g.bezierCurveTo(x + R, y + R * 0.7, x + R * 0.3, y + R * 1.05, x, y + R * 1.12); g.bezierCurveTo(x - R * 0.3, y + R * 1.05, x - R, y + R * 0.7, x - R, y); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 0.6; for (const k of [0.35, 0.7]) { g.beginPath(); g.ellipse(x, y, R * k, R * 0.98, 0, 0, 7); g.stroke(); }
  g.fillStyle = '#3a3e4a'; g.beginPath(); g.roundRect(x - R * 0.26, y + R * 1.6, R * 0.52, R * 0.3, 2); g.fill();
  K.disc(g, x, y + R * 1.75, R * 0.07, '#ffe0a0'); K.glow(g, x, y + R * 1.75, R * 0.4, 'rgba(255,220,150,A)', 0.8);
};
// a glass bioreactor column on base y: liquid of colour col with rising bubbles, steel caps
const vat = (g, r, x, base, w, h, col) => {
  g.fillStyle = K.lin(g, x, 0, x + w, 0, [[0, K.mix(col, '#ffffff', 0.5, 0.85)], [0.3, K.rgba(col, 0.75)], [1, K.mix(col, '#000000', 0.6, 0.9)]]); g.beginPath(); g.roundRect(x, base - h, w, h, w * 0.2); g.fill();
  K.glow(g, x + w / 2, base - h / 2, w * 1.5, K.rgba(col, 0).replace(',0)', ',A)'), 0.35);
  for (let i = 0; i < w * 0.9; i++) K.disc(g, x + w * (0.15 + r() * 0.7), base - h * (0.08 + r() * 0.84), 0.5 + r() * w * 0.045, 'rgba(240,255,240,0.55)');
  g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x + w * 0.12, base - h * 0.9, w * 0.1, h * 0.8);
  for (const y of [base - h - 3, base - 4]) { g.fillStyle = K.lin(g, x, 0, x + w, 0, [[0, '#c8ccd4'], [1, '#3a3e48']]); g.fillRect(x - 2, y, w + 4, 7); }
};
// a rising column of steam / smoke from (x, y): n puffs growing as they climb and drift by dx
const plume = (g, r, x, y, n, col, a, dx = 5, up = 15) => { for (let i = 0; i < n; i++) K.billow(g, r, x + i * dx, y - i * up, 12 + i * 9, 10 + i * 5, col, a * (1 - i / (n + 1)), 6); };
// one tapered leaf blade growing from (x, base), height h, bending by lean
const blade = (g, x, base, h, lean, w, col) => { g.fillStyle = K.lin(g, 0, base - h, 0, base, [[0, K.mix(col, '#f0ffb0', 0.5)], [0.5, col], [1, K.mix(col, '#102008', 0.6)]]); g.beginPath(); g.moveTo(x - w, base); g.quadraticCurveTo(x - w * 0.6 + lean * 0.3, base - h * 0.6, x + lean, base - h); g.quadraticCurveTo(x + w * 0.9 + lean * 0.35, base - h * 0.55, x + w, base); g.fill(); };
// a flat-topped savanna tree on base y
const acacia = (g, r, x, base, h) => { K.line(g, [[x, base], [x + h * 0.04, base - h * 0.5], [x - h * 0.2, base - h * 0.82]], '#2a1c14', h * 0.06, true); K.line(g, [[x + h * 0.04, base - h * 0.5], [x + h * 0.28, base - h * 0.8]], '#2a1c14', h * 0.045); K.blob(g, r, x, base - h * 0.84, h * 0.62, h * 0.13, '#2c3a1c', 0.2, 11); K.blob(g, r, x - h * 0.1, base - h * 0.9, h * 0.42, h * 0.08, '#56682c', 0.2, 9); };
// an antelope: the kit's deer with a pair of ringed lyre horns set behind its head (same head anchor as K.beast). o: {dir, graze}
const antelope = (g, r, x, base, s, col, o = {}) => {
  const d = o.dir ?? 1, nk = 0.8, by = base - s * 0.558, hx = s * (0.48 + (o.graze ? 0.12 : nk * 0.12)), hy = o.graze ? by + s * 0.2 : by - s * (0.12 + nk * 0.4), hs = s * 0.13;
  g.save(); g.translate(x + d * hx, hy); g.scale(d, 1); g.rotate(o.graze ? 1.0 : 0.3); g.lineCap = 'round';
  for (const [k, c] of [[0.34, '#1c1410'], [0, '#3e2c20']]) { g.strokeStyle = c; g.lineWidth = Math.max(0.7, hs * 0.19); g.beginPath(); g.moveTo(hs * (0.08 + k), -hs * 0.5); g.bezierCurveTo(hs * (-0.75 + k), -hs * 1.5, hs * (0.35 + k), -hs * 2.3, hs * (-0.55 + k), -hs * 3.3); g.stroke(); }
  g.restore(); K.beast(g, r, x, base, s, col, { kind: 'deer', neck: nk, ...o });
};
// a rock wall from x0 to x1 standing on base with an uneven rim near y = top; o.l / o.r = the fraction of its width that
// slopes down at that end, o.flip = lit from the right; strata and gullies on its face
const crag = (g, r, x0, x1, top, base, col, lit, o = {}) => {
  const n = 16, pts = [[x0, base]], dark = K.mix(col, '#100408', 0.55), lt = K.mix(col, lit, 0.5);
  for (let i = 0; i <= n; i++) { const t = i / n, sl = Math.max(0, Math.min(1, o.l ? t / o.l : 9, o.r ? (1 - t) / o.r : 9)), k = sl * sl * (3 - 2 * sl); pts.push([x0 + (x1 - x0) * t + (r() - 0.5) * 4, base - (base - top) * k + (r() - 0.5) * (o.rough ?? 8) * k]); }
  pts.push([x1, base]);
  g.save(); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.clip();
  g.fillStyle = K.lin(g, x0, 0, x1, 0, o.flip ? [[0, dark], [0.55, col], [1, lt]] : [[0, lt], [0.45, col], [1, dark]]); g.fillRect(x0 - 6, top - 14, x1 - x0 + 12, base - top + 16);
  g.fillStyle = K.lin(g, 0, top, 0, base, [[0, K.rgba(lit, 0.25)], [0.4, 'rgba(0,0,0,0)'], [1, 'rgba(10,4,8,0.45)']]); g.fillRect(x0 - 6, top - 14, x1 - x0 + 12, base - top + 16);
  for (let x = x0 + 4; x < x1; x += 12 + r() * 16) { const w = 5 + r() * 9, dx = (r() - 0.5) * 10, y1 = top + (base - top) * (0.45 + r() * 0.5); K.line(g, [[x, top - 8], [x + dx * 0.5, (top + y1) / 2], [x + dx, y1]], 'rgba(20,6,8,0.11)', w, true); K.line(g, [[x + (o.flip ? w : -w) * 0.7, top - 8], [x + dx * 0.5 + (o.flip ? w : -w) * 0.7, (top + y1) / 2], [x + dx, y1]], K.rgba(lit, 0.09), w * 0.5, true); }
  for (let y = top + 10 + r() * 6; y < base; y += 13 + r() * 14) { const xa = x0 + r() * (x1 - x0) * 0.3, xb = x1 - r() * (x1 - x0) * 0.3; K.line(g, [[xa, y + r() * 3], [(xa + xb) / 2, y + r() * 4], [xb, y + r() * 3]], r() < 0.5 ? K.rgba(lit, 0.13) : 'rgba(20,6,8,0.16)', 0.7 + r() * 1.2, true); }
  g.restore();
};
// soft flat streaks of high cloud around height y (px); col like '255,230,210'
const streaks = (g, r, y, n, col, a = 0.5) => { for (let i = 0; i < n; i++) { const w = 50 + r() * 70; g.save(); g.translate(r() * W, y + (r() - 0.5) * 30); g.scale(1, 0.1 + r() * 0.06); K.glow(g, 0, 0, w, `rgba(${col},A)`, a); g.restore(); } };

export default {
  'Energy Tapping': (g, r) => {
    K.backdrop(g, r, 'night'); const hy = K.ground(g, r, 0.74, '#3a3048', { air: '#505680', lit: '#a0b0e0' });
    K.dome(g, 290, hy + 2, 32, { tint: '#ffd9a0', lit: 'rgba(255,200,120,A)' }); K.lights(g, r, 250, 330, hy + 2, 30);   // the neighbour's city
    K.mast(g, 240, hy + 4, 46, '#7a80a0', { arms: true }); K.mast(g, 168, hy + 14, 104, '#aab0c8', { arms: true });
    K.line(g, [[300, hy - 6], [270, hy - 22], [240, hy - 36], [212, hy - 50], [187, hy - 76]], 'rgba(255,220,160,0.8)', 0.9, true);
    K.line(g, [[149, hy - 76], [90, hy - 50], [30, hy - 64]], 'rgba(200,210,240,0.35)', 0.6, true);
    K.glow(g, 150, hy - 62, 70, 'rgba(110,230,255,A)', 0.45); cable(g, [[150, hy - 62], [132, hy - 22], [112, hy + 4], [98, hy + 12]], '110,230,255', 2.4);     // the tap
    K.blast(g, r, 150, hy - 62, 9, '140,230,255'); K.sparks(g, r, 150, hy - 52, 26, 30, '170,240,255');
    K.hab(g, 30, hy + 32, 88, 21, '#9aa0b8', { win: 'rgba(120,235,255,0.95)' }); K.glow(g, 84, hy + 16, 50, 'rgba(110,230,255,A)', 0.5);
    K.figure(g, 140, hy + 36, 26, '#d0d4e0', { visor: '#70e0ff', arm: true, dir: 1 }); K.rocks(g, r, 10, hy + 14, H, '#1c1824', '#8090c0');
  },
  'Eos Chasma National Park': (g, r) => {
    K.backdrop(g, r, 'dawn'); K.sun(g, 188, 66, 7); streaks(g, r, 36, 5, '255,228,216', 0.45);
    crag(g, r, 110, 270, 74, 122, '#b88e80', '#ffe4d0', { l: 0.45, r: 0.45, rough: 4 }); K.haze(g, 56, 124, '#ffd8c4', 0.5);            // the far wall, in haze
    crag(g, r, -30, 156, 12, 134, '#8a4a30', '#ffc098', { r: 0.42, flip: true }); crag(g, r, 214, 392, 24, 134, '#7c3e2a', '#ffc098', { l: 0.4 });
    K.ridge(g, r, 0.66, 4, '#4a7a3a', { lit: '#ffe8b0', depth: 70 }); woods(g, r, 120, 14, 15, 'pine', ['#2f6a34', '#3f7a3a'], 60, 150); woods(g, r, 122, 12, 15, 'round', ['#3a7a34', '#5a9a3a'], 228, 310);
    g.fillStyle = K.lin(g, 0, 112, 0, H, [[0, '#ffe0c0'], [0.25, '#5a9ac8'], [1, '#1c4a7a']]);                            // the river down the chasm floor
    g.beginPath(); K.curve(g, [[184, 114], [180, 124], [204, 138], [176, 156], [140, 182]]); K.curve(g, [[262, 182], [230, 158], [232, 140], [194, 124], [190, 114]], false); g.fill();
    for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(255,240,220,0.5)'; g.fillRect(186 + (r() - 0.5) * 30 + i * 1.2, 122 + i * 4, 4 + r() * 8, 0.8); }
    K.flock(g, r, 190, 40, 8, 4); K.grass(g, r, 136, H, 160);
    K.beast(g, r, 262, 152, 26, '#a87a4c', { kind: 'deer', graze: true, dir: -1 }); K.beast(g, r, 234, 147, 19, '#b08458', { kind: 'deer', dir: -1 });
    K.beast(g, r, 100, 172, 62, '#9a6238', { kind: 'stag' }); K.grass(g, r, 164, H, 60, '#6aa040');
  },
  'Equatorial Magnetizer': (g, r) => {
    K.backdrop(g, r, 'mars'); const hy = K.ground(g, r, 0.7, '#7a3e28');
    for (let k = 5; k > 0; k--) { g.strokeStyle = `rgba(190,150,255,${0.1 + k * 0.05})`; g.lineWidth = 1; g.beginPath(); g.ellipse(180, hy + 20, 30 + k * 30, 14 + k * 21, 0, Math.PI, 0); g.stroke(); }   // field lines
    for (let i = 4; i >= 0; i--) {                                                                                       // the line of coil arches along the equator
      const s = Math.pow(0.7, i), x = 118 + (1 - s) * 190, base = hy + 34 - (1 - s) * 40, R = 66 * s;
      g.strokeStyle = K.lin(g, x - R, 0, x + R, 0, [[0, '#f0b080'], [0.4, '#a05a38'], [1, '#3a1c14']]); g.lineWidth = R * 0.2; g.lineCap = 'butt'; g.beginPath(); g.ellipse(x, base, R, R * 1.05, 0, Math.PI, 0); g.stroke();
      g.strokeStyle = 'rgba(210,170,255,0.9)'; g.lineWidth = Math.max(0.6, R * 0.03); g.beginPath(); g.ellipse(x, base, R * 0.88, R * 0.93, 0, Math.PI, 0); g.stroke();
      K.glow(g, x, base - R, R * 0.5, 'rgba(200,160,255,A)', 0.5);
      g.fillStyle = '#2a2026'; g.fillRect(x - R * 1.16, base - R * 0.12, R * 0.32, R * 0.14); g.fillRect(x + R * 0.84, base - R * 0.12, R * 0.32, R * 0.14);
    }
    K.pipe(g, 0, 60, hy + 30, 3); K.figure(g, 204, hy + 40, 18, '#e8e4dc'); K.rocks(g, r, 10, hy + 12, H);
  },
  'Experimental Forest': (g, r) => {
    K.backdrop(g, r, 'mars'); K.sun(g, 300, 40, 5, '255,236,200', 0.8); const hy = K.ground(g, r, 0.74, '#8a4a30');
    K.dome(g, 176, hy + 6, 96, { h: 0.86, tint: '#c8f0ff', inner: (gg) => {
      gg.fillStyle = K.lin(gg, 0, 40, 0, hy, [[0, 'rgba(120,180,230,0.55)'], [1, 'rgba(220,240,230,0.6)']]); gg.fillRect(60, 30, 240, 120);
      gg.fillStyle = '#3a6a2c'; gg.fillRect(60, hy - 8, 240, 20); woods(gg, r, hy - 14, 10, 44, 'pine', ['#2a6a3a', '#3a7a44'], 100, 252); woods(gg, r, hy - 8, 12, 46, 'round', ['#3f8a34', '#5a9a3a', '#2f7a3a'], 104, 250);
      woods(gg, r, hy, 14, 14, 'round', ['#6aa83a', '#8ac04a'], 92, 262);
    } });
    K.hab(g, 262, hy + 14, 44, 11, '#d8dce0', { stripe: '#50a050' }); K.figure(g, 96, hy + 26, 22, '#e8e4dc', { arm: true }); K.figure(g, 76, hy + 28, 20, '#d8d8e0', { dir: 1 });
    K.rover(g, 296, hy + 30, 26); K.rocks(g, r, 12, hy + 12, H);
  },
  'Extreme-Cold Fungus': (g, r) => {
    K.backdrop(g, r, 'ice', { stars: 50 }); K.ridge(g, r, 0.6, 16, '#7a9ab8', { lit: '#e8f6ff', depth: 50 });
    K.ridge(g, r, 0.8, 6, '#c8dcea', { lit: '#ffffff', dark: '#5a7a9a', rim: 'rgba(255,255,255,0.7)', depth: 40 });
    for (const [x, y, s] of [[120, 150, 20], [236, 152, 26], [180, 160, 34]]) K.blob(g, r, x, y, s, s * 0.4, '#8aa8c4', 0.25);   // frosted rock
    shroom(g, 130, 148, 46, 22, '#5ab0a0', -0.1); shroom(g, 240, 150, 54, 26, '#4a9ab0', 0.12); shroom(g, 216, 156, 26, 13, '#70c0b0', 0.05);
    shroom(g, 180, 160, 96, 44, '#3aa898'); shroom(g, 152, 164, 30, 15, '#80d0c0', -0.15);
    K.sparks(g, r, 180, 80, 90, 40, '170,255,230'); K.snow(g, r, 70);
  },
  'Farming': (g, r) => {
    K.sky(g, [[0, '#3f78b4'], [0.5, '#a8cfe4'], [1, '#fff0c4']], 0.56, '#fff4d0'); K.sun(g, 96, 40, 8); streaks(g, r, 30, 6, '255,255,255', 0.6);
    const hy = K.ground(g, r, 0.56, '#6a9a40', { air: '#a8c8c0', lit: '#fff0c0', amp: 10 }), hx = 146, hb = 160;
    K.crops(g, r, hy + 6, H, '#d0b040', 200, 18);
    K.tank(g, 262, hy + 8, 14, 44, '#c8ccd0', { mark: '#c04030' }); K.tank(g, 278, hy + 8, 12, 34, '#b8bcc4');
    K.block(g, r, 210, hy + 8, 50, 30, '#a03a2c', { roof: 'arc', lit: '#fff0c0' }); g.fillStyle = '#3a1c14'; g.fillRect(228, hy - 8, 14, 16);
    K.turbine(g, 310, hy + 6, 62, 0.3); K.turbine(g, 336, hy + 4, 40, 1.2); K.flock(g, r, 230, 30, 6, 3);
    g.fillStyle = 'rgba(90,70,20,0.3)'; K.poly(g, [[hx - 56, hb + 2], [hx + 40, hb + 2], [hx + 10, H + 4], [hx - 140, H + 4]], g.fillStyle);   // the combine: a cut swath and chaff behind it
    for (let i = 0; i < 150; i++) { const x = hx + 96 + r() * 130, y = hb - 10 + r() * 22, h = 12 + r() * 8; K.line(g, [[x, y], [x + (r() - 0.5) * 3, y - h]], r() < 0.5 ? '#e8c858' : '#b89030', 1.1); }   // the standing crop ahead of the header
    K.billow(g, r, hx - 92, hb - 22, 60, 22, '#f0e0a0', 0.4, 9); K.disc(g, hx + 8, hb + 1, 86, 'rgba(24,30,8,0.32)', 5);
    K.line(g, [[hx - 4, hb - 66], [hx - 76, hb - 78]], '#8a2414', 7); K.line(g, [[hx - 4, hb - 67.5], [hx - 76, hb - 79.5]], '#f89070', 2.2); K.line(g, [[hx - 76, hb - 78], [hx - 80, hb - 70]], '#8a2414', 6);   // the unloading auger, folded back
    const red = K.lin(g, 0, hb - 64, 0, hb - 12, [[0, '#f8866a'], [0.3, '#d84a30'], [0.75, '#a82c1c'], [1, '#5a1810']]);
    K.poly(g, [[hx + 34, hb - 38], [hx + 48, hb - 40], [hx + 80, hb - 15], [hx + 62, hb - 8]], '#7a2012');                  // the feeder house down to the header
    g.fillStyle = red; g.beginPath(); g.moveTo(hx - 64, hb - 24); g.bezierCurveTo(hx - 70, hb - 48, hx - 60, hb - 58, hx - 42, hb - 60); g.lineTo(hx + 10, hb - 64); g.quadraticCurveTo(hx + 22, hb - 64, hx + 26, hb - 50); g.lineTo(hx + 46, hb - 34); g.lineTo(hx + 42, hb - 13); g.lineTo(hx - 54, hb - 13); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,240,220,0.85)'; g.beginPath(); g.moveTo(hx - 62, hb - 37); g.lineTo(hx + 38, hb - 40); g.lineTo(hx + 42, hb - 36); g.lineTo(hx - 63, hb - 33); g.fill();
    for (const x of [hx - 44, hx - 22]) K.line(g, [[x, hb - 58], [x, hb - 16]], 'rgba(60,10,6,0.3)', 0.8); for (let i = 0; i < 4; i++) K.line(g, [[hx - 58 + i * 4, hb - 30], [hx - 58 + i * 4, hb - 18]], 'rgba(40,8,4,0.45)', 1.2);
    g.fillStyle = K.lin(g, hx + 12, hb - 88, hx + 50, hb - 52, [[0, '#f4fcff'], [0.45, '#9ad0ec'], [1, '#2c5c7c']]); g.beginPath(); g.moveTo(hx + 12, hb - 86); g.lineTo(hx + 40, hb - 86); g.quadraticCurveTo(hx + 50, hb - 70, hx + 50, hb - 50); g.lineTo(hx + 12, hb - 54); g.closePath(); g.fill();   // the cab
    K.line(g, [[hx + 18, hb - 82], [hx + 30, hb - 58]], 'rgba(255,255,255,0.45)', 3); K.line(g, [[hx + 26, hb - 86], [hx + 27, hb - 53]], '#8a2414', 1.6);
    g.fillStyle = K.lin(g, 0, hb - 92, 0, hb - 85, [[0, '#ffa088'], [1, '#b03020']]); g.beginPath(); g.roundRect(hx + 8, hb - 92, 38, 7, 3); g.fill();
    K.poly(g, [[hx + 58, hb - 15], [hx + 98, hb - 13], [hx + 108, hb - 2], [hx + 56, hb - 2]], K.lin(g, 0, hb - 15, 0, hb - 2, [[0, '#f4d058'], [1, '#8a6410']]));   // the header and its reel
    K.line(g, [[hx + 62, hb - 24], [hx + 92, hb - 22]], '#8a2414', 2.4); g.strokeStyle = '#f0c840'; g.lineWidth = 1.6; g.beginPath(); g.arc(hx + 92, hb - 22, 14, 0, 7); g.stroke();
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3, c = Math.cos(a), s = Math.sin(a); K.line(g, [[hx + 92, hb - 22], [hx + 92 + c * 14, hb - 22 + s * 14]], '#d8a828', 1); K.disc(g, hx + 92 + c * 14, hb - 22 + s * 14, 2, '#fff0a0'); } K.disc(g, hx + 92, hb - 22, 2.6, '#5a3c10');
    for (const [x, y, R] of [[hx + 16, hb - 17, 19], [hx - 42, hb - 10, 11.5]]) {                                           // deep-lugged tyres on yellow rims
      K.disc(g, x, y, R, K.rad(g, x - R * 0.3, y - R * 0.4, R * 0.2, x, y, R, [[0, '#4a4640'], [0.7, '#221e1a'], [1, '#0e0c0a']]));
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = R * 0.09; for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; g.beginPath(); g.moveTo(x + Math.cos(a) * R * 0.66, y + Math.sin(a) * R * 0.66); g.lineTo(x + Math.cos(a + 0.2) * R * 0.98, y + Math.sin(a + 0.2) * R * 0.98); g.stroke(); }
      K.disc(g, x, y, R * 0.52, K.rad(g, x - R * 0.15, y - R * 0.2, 0, x, y, R * 0.52, [[0, '#ffe890'], [0.7, '#e0a828'], [1, '#8a6010']])); K.disc(g, x, y, R * 0.17, '#4a3410');
    }
  },
  'Floater Leasing': (g, r) => {
    K.backdrop(g, r, 'venus'); K.sun(g, 60, 46, 6, '255,244,210', 0.8); streaks(g, r, 60, 6, '255,244,210', 0.4);
    for (let i = 0; i < 4; i++) K.billow(g, r, r() * W, 126 + i * 12, 220, 12, ['#f8e4b0', '#c88a48', '#e8c080'][i % 3], 0.5, 9);                      // the cloud deck below
    for (const [x, y, L, c, mx, my] of [[322, 64, 44, '#d8a0a0', 322, 75], [238, 44, 70, '#a0c0d8', 273, 44], [138, 80, 126, '#f0e4d0', 201, 80]]) {   // the fleet for hire, moored to the platform's mast
      K.line(g, [[mx, my], [(mx + 282) / 2, (my + 106) / 2 + 5], [282, 106]], 'rgba(40,30,30,0.6)', 0.7, true); K.blimp(g, x, y, L, c); g.fillStyle = '#c04030'; g.fillRect(x - L * 0.5, y - L * 0.02, L * 0.14, L * 0.04);
    }
    K.poly(g, [[140, 170], [250, 170], [228, H + 2], [162, H + 2]], K.lin(g, 0, 172, 0, H, [[0, '#3a3440'], [1, '#1a1820']]));                        // the landing deck on its stem
    g.fillStyle = K.lin(g, 40, 0, 350, 0, [[0, '#6a6470'], [0.5, '#3a3640'], [1, '#1c1a22']]); g.beginPath(); g.ellipse(194, 169, 150, 13, 0, 0, 7); g.fill();
    g.fillStyle = K.lin(g, 40, 0, 350, 0, [[0, '#c0b8b8'], [0.45, '#857e88'], [1, '#4a4450']]); g.beginPath(); g.ellipse(194, 163, 150, 13, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,240,200,0.6)'; g.lineWidth = 1; g.beginPath(); g.ellipse(194, 163, 149, 12.4, 0, Math.PI, 0); g.stroke();
    g.strokeStyle = 'rgba(255,224,150,0.35)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(194, 163, 104, 8.6, 0, 0, 7); g.stroke();
    for (let i = 0; i <= 12; i++) { const a = Math.PI * (0.06 + 0.88 * i / 12), x = 194 + Math.cos(a) * 146, y = 164 + Math.sin(a) * 12.4; K.glow(g, x, y, 6, 'rgba(255,214,140,A)', 0.7); K.disc(g, x, y, 1.1, '#fff0c0'); }
    K.mast(g, 282, 160, 54, '#3a3640', { beacon: '255,220,120' });
    K.figure(g, 158, 168, 34, '#c8502c', { arm: true, visor: '#ffe090', pose: 'stand' }); K.figure(g, 208, 168, 34, '#4a5a80', { dir: -1, visor: '#a0e0ff', pose: 'ease' }); K.coins(g, 183, 168, 6, 6); K.coins(g, 232, 169, 3, 6);   // the lease is struck
  },
  'Floater Prototypes': (g, r) => {
    K.room(g, r, { wall: '#1a2230', fy: 148, glow: '#70c0e0' });
    for (let i = 0; i < 7; i++) { K.line(g, [[30 + i * 50, 0], [30 + i * 50, 148]], 'rgba(90,110,140,0.25)', 2); } K.line(g, [[0, 22], [W, 22]], 'rgba(90,110,140,0.4)', 3);   // hangar ribs
    for (const x of [110, 250]) { K.glow(g, x, 22, 60, 'rgba(200,235,255,A)', 0.35); K.poly(g, [[x - 5, 22], [x + 5, 22], [x + 46, 148], [x - 46, 148]], 'rgba(200,235,255,0.06)'); }
    K.blimp(g, 180, 78, 190, '#e8ecf0'); g.fillStyle = '#f08030'; for (const k of [-0.3, 0.3]) g.fillRect(180 + k * 190 - 4, 78 - 27, 8, 54);
    for (const x of [110, 150, 210, 250]) { K.line(g, [[x, 148], [x, 112]], '#d0a030', 1.4); K.line(g, [[x - 8, 148], [x, 130], [x + 8, 148]], '#d0a030', 0.8); }   // cradle
    K.line(g, [[104, 114], [256, 114]], '#d0a030', 1.6);
    K.screen(g, r, 34, 96, 36, 26, 'chart'); K.consoleDesk(g, r, 28, 150, 50, 10); balloon(g, 312, 96, 16, '#f0b060');
    K.figure(g, 90, 166, 26, '#e0e4ea', { visor: '#80d8ff', arm: true }); K.figure(g, 276, 168, 24, '#f0a040', { dir: -1, visor: '#80d8ff' });
  },
  'Floater Technology': (g, r) => {
    K.sky(g, [[0, '#0c0a18'], [0.35, '#5a3428'], [0.7, '#d09458'], [1, '#f4dcae']]); K.stars(g, r, 50, 0.8, 0.3); K.planet(g, r, 300, 30, 9, 'io');
    for (let i = 0; i < 5; i++) K.billow(g, r, r() * W, 118 + i * 14, 220, 14, ['#f8e8c8', '#c07a48', '#e8c090'][i % 3], 0.5, 9);   // cloud bands below
    K.beam(g, 176, 108, 150, 176, '255,230,170', 5, 0.35); balloon(g, 176, 56, 44, '#e8e4dc');
    g.fillStyle = '#e06030'; g.beginPath(); g.ellipse(176, 56, 43, 8, 0, 0, Math.PI); g.fill();
    K.line(g, [[190, 130], [204, 142]], '#9096a0', 0.8); K.disc(g, 205, 143, 2, '#ff5040'); balloon(g, 70, 96, 9, '#d8c8b0'); balloon(g, 280, 84, 6, '#d8c8b0');
  },
  'Flooding': (g, r) => {
    K.backdrop(g, r, 'storm'); const hy = K.ground(g, r, 0.72, '#7a4630', { lit: '#e0a070' });
    K.hab(g, 236, hy + 24, 70, 18, '#d0d4d8', { win: 'rgba(255,220,150,0.95)' }); K.mast(g, 306, hy + 16, 34, '#8a8f9a'); K.rover(g, 292, hy + 44, 30, '#d8dce0', { beam: true });
    g.fillStyle = K.lin(g, 0, 30, 0, H, [[0, '#b8dce4'], [0.3, '#4a8aa8'], [0.75, '#2a4a66'], [1, '#4a3a34']]);      // the wall of water, curling over the camp
    g.beginPath(); K.curve(g, [[-10, 62], [60, 46], [130, 34], [196, 40], [226, 66], [214, 98], [198, 80], [180, 98], [188, 128], [224, 150], [290, 166], [372, 172]]); g.lineTo(372, H + 2); g.lineTo(-10, H + 2); g.fill();
    for (let i = 0; i < 9; i++) K.line(g, [[10 + i * 20, 70 + i * 2], [40 + i * 20, 110 + i * 6], [90 + i * 18, 160 + i * 3]], 'rgba(200,235,245,0.18)', 1.5, true);
    K.billow(g, r, 210, 62, 50, 30, '#ffffff', 0.7, 10); K.billow(g, r, 120, 40, 150, 12, '#ffffff', 0.55, 12); K.billow(g, r, 196, 160, 60, 10, '#f0f8ff', 0.45, 8);
    K.sparks(g, r, 226, 70, 46, 50, '235,248,255'); K.figure(g, 258, hy + 48, 24, '#e8e4dc', { arm: true, dir: 1 }); K.rain(g, r, 60, '220,235,255', 0.5, 8);
  },
  'Food Factory': (g, r) => {
    K.room(g, r, { wall: '#2c2a26', fy: 130, glow: '#e0b070' });
    for (const x of [130, 230]) { K.glow(g, x, 4, 70, 'rgba(255,236,200,A)', 0.4); K.poly(g, [[x - 8, 0], [x + 8, 0], [x + 50, 130], [x - 50, 130]], 'rgba(255,236,200,0.05)'); }
    for (const [x, w, h] of [[44, 38, 86], [92, 30, 70], [248, 30, 70], [286, 38, 90]]) { K.tank(g, x, 130, w, h, '#a8b0b8', { mark: '#5aa040' }); K.billow(g, r, x + w / 2, 130 - h - 8, 26, 12, '#ffffff', 0.3, 5); }
    for (let x = 20; x < W; x += 40) K.line(g, [[x, 0], [x, 130]], 'rgba(255,230,190,0.05)', 1.5); K.line(g, [[0, 96], [W, 96]], 'rgba(0,0,0,0.25)', 2); K.pipe(g, 122, 248, 62, 4, '#b8bcc4');
    K.poly(g, [[-4, 170], [366, 150], [366, 160], [-4, 181]], '#16171c'); K.poly(g, [[6, 146], [350, 132], [366, 150], [-4, 170]], K.lin(g, 0, 132, 0, 170, [[0, '#7a7e88'], [1, '#30323a']]));   // the line
    K.line(g, [[-4, 170], [366, 150]], 'rgba(255,236,200,0.5)', 1.2); for (let i = 0; i < 24; i++) K.line(g, [[10 + i * 15, 146 - i * 0.6], [2 + i * 16, 169 - i * 0.85]], 'rgba(0,0,0,0.16)', 1);
    for (let i = 0; i < 7; i++) { const x = 36 + i * 48, y = 160 - i * 2; if (i !== 3) { K.disc(g, x + 11, y, 12, 'rgba(0,0,0,0.3)', 3); K.tank(g, x, y, 19, 27, i % 3 ? '#58a848' : '#e8a030', { mark: '#f4f0e0', ladder: false }); } }
    K.tank(g, 186, 128, 19, 27, '#e8a030', { mark: '#f4f0e0', ladder: false });
    for (const [w, c] of [[8, '#8a4c10'], [5, '#f09a28'], [1.4, '#ffd080']]) K.line(g, [[180, 0], [180, 36], [208, 66], [196, 94]], c, w);                      // the packing arm and its grip
    for (const [x, y] of [[180, 36], [208, 66]]) { K.disc(g, x, y, 6, '#3a3e48'); K.disc(g, x - 1, y - 1, 2.4, '#a0a6b2'); }
    g.fillStyle = '#3a3e48'; g.fillRect(187, 92, 18, 5); for (const x of [186, 204]) K.line(g, [[x, 95], [x, 106]], '#50545e', 2.6);
    K.figure(g, 318, 178, 38, '#f0f0ec', { dir: -1, visor: '#a0e0ff', pose: 'work' });
  },
  'Fuel Factory': (g, r) => {
    K.sky(g, [[0, '#161428'], [0.45, '#5a3040'], [0.8, '#c8703c'], [1, '#ffc070']], 0.74, '#ffb060'); K.stars(g, r, 40, 0.6, 0.35); const hy = K.ground(g, r, 0.76, '#4a2a1e', { lit: '#ff9a50', air: '#7a4630' });
    K.stack(g, r, 306, hy + 4, 7, 66, '#4a4038', null); K.fire(g, r, 299, hy - 62, 14, 26, 14); K.billow(g, r, 320, hy - 96, 36, 12, '#2a1c18', 0.5);   // the flare
    K.tank(g, 36, hy + 10, 50, 50, '#b8bcc4', { ball: true }); K.tank(g, 84, hy + 12, 38, 38, '#a8acb4', { ball: true });
    K.tank(g, 128, hy + 6, 22, 106, '#8a8478', { lit: '#ffb070' }); K.tank(g, 154, hy + 6, 16, 74, '#7a7468', { lit: '#ffb070' }); K.line(g, [[139, hy - 100], [162, hy - 68]], '#5a5650', 2.5);   // cracking columns
    for (const k of [0.3, 0.55, 0.8]) { g.fillStyle = '#2a2826'; g.fillRect(124, hy + 6 - 106 * k, 30, 1.8); } K.lights(g, r, 126, 172, hy - 50, 14, '255,200,130', 70);
    K.mast(g, 268, hy + 8, 112, '#6a6660', { beacon: '255,200,120' }); for (const k of [0.3, 0.62]) K.line(g, [[268, hy + 8 - 112 * k], [244, hy + 8 - 112 * k]], '#6a6660', 2);   // the gantry
    K.rocket(g, r, 232, hy - 48, 116, -Math.PI / 2, { stripe: '#e0a030' }); K.billow(g, r, 232, hy + 6, 70, 12, '#ffffff', 0.5, 10); K.billow(g, r, 218, hy - 30, 16, 20, '#ffffff', 0.3, 5);
    K.pipe(g, 40, 214, hy + 14, 4, '#b0a898'); K.line(g, [[196, hy + 11], [208, hy - 14], [222, hy - 20]], '#d8d0c0', 2.2, true);                                         // the fuel line in
    K.lights(g, r, 40, 300, hy + 6, 34, '255,190,120', 6); K.figure(g, 188, hy + 34, 20, '#e8c8a0', { arm: true }); K.rocks(g, r, 8, hy + 20, H, '#2a1810', '#ff9a60');
  },
  'Fueled Generators': (g, r) => {
    K.sky(g, [[0, '#8a6a6a'], [0.55, '#e0a888'], [1, '#ffe0b8']], 0.7, '#fff0d0'); K.sun(g, 60, 70, 7); const hy = K.ground(g, r, 0.72, '#8a5038');
    K.mast(g, 304, hy + 10, 76, '#6a6e78', { arms: true }); K.line(g, [[250, hy - 8], [270, hy - 30], [289, hy - 45]], 'rgba(30,30,40,0.8)', 0.9, true); K.line(g, [[319, hy - 45], [345, hy - 38], [370, hy - 44]], 'rgba(30,30,40,0.8)', 0.7, true);
    K.tank(g, 46, hy + 26, 30, 50, '#c8b8a0', { mark: '#d04030' }); K.pipe(g, 70, 110, hy + 22, 3, '#b0a898');
    for (const [x, by, s] of [[230, hy + 12, 0.55], [164, hy + 34, 1]]) {                                              // engine housings: ribbed drum, glowing fan end, twin exhausts
      const w = 120 * s, h = 52 * s, y = by - h - 6 * s;
      for (const k of [0.25, 0.5]) { g.fillStyle = '#3a3634'; g.fillRect(x - w / 2 + w * k, y - 22 * s, 5 * s, 24 * s); K.billow(g, r, x - w / 2 + w * k + 12 * s, y - 34 * s, 30 * s, 16 * s, '#3a302c', 0.55, 6); K.billow(g, r, x - w / 2 + w * k + 34 * s, y - 56 * s, 46 * s, 20 * s, '#5a4a44', 0.3, 6); }
      g.fillStyle = '#2a2826'; g.fillRect(x - w * 0.46, by - 7 * s, w * 0.92, 7 * s);
      g.fillStyle = K.lin(g, 0, y, 0, y + h, [[0, '#b8d090'], [0.4, '#5a7a48'], [1, '#1c2a1c']]); g.beginPath(); g.roundRect(x - w / 2, y, w, h, h * 0.3); g.fill();
      for (let i = 1; i < 7; i++) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x - w / 2 + w * i / 9, y + 2, 2 * s, h - 4); }
      K.disc(g, x + w * 0.36, y + h / 2, h * 0.36, '#2a2420', h * 0.4); K.glow(g, x + w * 0.36, y + h / 2, h * 0.7, 'rgba(255,150,60,A)', 0.8); K.disc(g, x + w * 0.36, y + h / 2, h * 0.2, '#ffd890', h * 0.24);
    }
    K.figure(g, 252, hy + 38, 22, '#e8e4dc', { dir: -1 }); K.rocks(g, r, 8, hy + 30, H);
  },
  'Fusion Power': (g, r) => {
    K.room(g, r, { wall: '#0a1622', fy: 152, glow: '#60c0ff' });
    const cx = 180, cy = 84, rx = 112, ry = 42, tube = (a0, a1) => { g.strokeStyle = K.lin(g, 0, cy - ry - 20, 0, cy + ry + 20, [[0, '#5a6478'], [0.5, '#aab4c4'], [1, '#2a3040']]); g.lineWidth = 36; g.lineCap = 'butt'; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, a0, a1); g.stroke(); };
    const coil = (a) => { const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry; g.strokeStyle = K.lin(g, 0, y - 24, 0, y + 24, [[0, '#ffb070'], [1, '#6a3018']]); g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, 5 + 5 * Math.abs(Math.sin(a)), 23, 0, 0, 7); g.stroke(); };
    tube(Math.PI, Math.PI * 2); for (let i = 1; i < 8; i++) coil(Math.PI + i * Math.PI / 8);
    g.strokeStyle = 'rgba(120,200,255,0.35)'; g.lineWidth = 20; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.stroke();                                    // the plasma ring
    g.strokeStyle = 'rgba(235,250,255,0.95)'; g.lineWidth = 5; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.stroke(); K.glow(g, cx, cy + ry, 60, 'rgba(140,210,255,A)', 0.8);
    tube(0.02, Math.PI * 0.36); tube(Math.PI * 0.64, Math.PI * 0.98); for (const a of [0.1, 0.3, 0.7, 0.9]) coil(a * Math.PI);                                     // near side, cut away
    K.sparks(g, r, cx, cy + ry, 40, 30, '200,235,255'); K.consoleDesk(g, r, 40, 178, 90, 12, '#162030'); K.figure(g, 236, 176, 26, '#d8e0e8', { visor: '#80d8ff', dir: -1 }); K.figure(g, 100, 170, 22, '#d8e0e8', { visor: '#80d8ff' });
  },
  'GHG Factories': (g, r) => {
    K.sky(g, [[0, '#2c2a1c'], [0.5, '#7a6234'], [1, '#e8a84c']], 0.74, '#ffc878'); K.sun(g, 290, 118, 6, '255,200,120', 0.7); const hy = K.ground(g, r, 0.8, '#4a2e20', { lit: '#ffb060' });
    for (let i = 0; i < 6; i++) K.stack(g, r, 250 + i * 16, hy + 2, 5, 26 - i * 2, '#3a3028', '#6a6a48', 14, 0.35);                                              // more works to the horizon
    K.block(g, r, 50, hy + 10, 210, 26, '#4a4440', { win: 0.35, winCol: '255,170,90', lit: '#ffb060' }); K.block(g, r, 90, hy + 10, 60, 40, '#544c46', { roof: 'slope', lit: '#ffb060' });
    K.stack(g, r, 226, hy + 8, 22, 84, '#5a4a40', '#7a7a50', 46, 0.6); K.stack(g, r, 164, hy + 8, 26, 104, '#64544a', '#84844e', 50, 0.65); K.stack(g, r, 96, hy + 8, 30, 122, '#6e5e52', '#8a8a56', 56, 0.7);
    K.billow(g, r, 220, 26, 240, 30, '#5a5a3a', 0.4, 12); K.pipe(g, 30, 330, hy + 14, 3, '#8a8070'); K.rover(g, 290, hy + 30, 22); K.rocks(g, r, 8, hy + 18, H, '#2a1810');
  },
  'GHG Producing Bacteria': (g, r) => {
    K.room(g, r, { wall: '#0e1c18', fy: 148, glow: '#60e090' });
    vat(g, r, 62, 148, 30, 80, '#3a9a5a'); vat(g, r, 268, 148, 30, 80, '#3a9a5a'); vat(g, r, 146, 150, 68, 122, '#48c068');
    K.cells(g, r, 180, 92, 28, 12, '#d8ffd0', 'rod', 6);                                                               // the culture, seen large through the glass
    K.line(g, [[77, 62], [77, 14], [283, 14], [283, 62]], '#6a7078', 4); K.line(g, [[180, 24], [180, 14]], '#6a7078', 5);
    for (let i = 0; i < 4; i++) K.billow(g, r, 180 + (r() - 0.5) * 20, 12 - i * 2, 60 + i * 20, 10, '#ff9a60', 0.3, 5);                                         // warm gas venting
    K.screen(g, r, 228, 96, 30, 22, 'chart', '255,170,90'); K.figure(g, 116, 174, 30, '#e8ece8', { visor: '#90ffb0', arm: true }); K.consoleDesk(g, r, 222, 176, 90, 12, '#12201c', '120,255,170');
  },
  'Galilean Mining': (g, r) => {
    K.backdrop(g, r, 'space'); K.planet(g, r, 270, 52, 62, 'jupiter', { light: [-0.9, -0.2] }); K.planet(g, r, 160, 22, 5, 'io');
    const hy = K.ground(g, r, 0.7, '#6a6a76', { air: '#2a2a36', lit: '#f0e0d0', amp: 12 }); K.crater(g, 290, hy + 34, 34, '#4a4a56', '#e0d8d0');
    K.glow(g, 152, hy + 10, 60, 'rgba(255,200,120,A)', 0.7); K.disc(g, 152, hy + 16, 22, '#16161c', 5);                                                                 // the shaft, floodlit
    for (const [x0, x1, w] of [[122, 152, 3.4], [164, 152, 3.4], [206, 152, 3]]) K.line(g, [[x0, hy + 16], [x1, hy - 76]], '#d8c8b0', w); K.line(g, [[136, hy - 30], [180, hy - 30]], '#d8c8b0', 2.4); K.line(g, [[129, hy - 6], [193, hy - 6]], '#d8c8b0', 2);
    g.strokeStyle = '#f0e4d0'; g.lineWidth = 2.4; g.beginPath(); g.arc(152, hy - 76, 10, 0, 7); g.stroke(); K.disc(g, 152, hy - 76, 2.4, '#f0e4d0'); K.line(g, [[152, hy - 66], [152, hy + 14]], 'rgba(255,230,180,0.85)', 1);
    K.blob(g, r, 60, hy + 22, 34, 12, '#3e3e4a', 0.25); K.blob(g, r, 54, hy + 17, 20, 7, '#8a8894', 0.25); K.digger(g, 100, hy + 38, 40, 76, hy + 16);                    // the ore heap
    K.hab(g, 204, hy + 18, 50, 13, '#d0d4dc'); K.tank(g, 258, hy + 16, 13, 22, '#a8a4a0', { mark: '#e0a030' });
    K.figure(g, 226, hy + 44, 24, '#e8e4dc', { arm: true, dir: 1 }); K.line(g, [[236, hy + 24], [236, hy - 8]], '#c8ccd4', 1.2); K.poly(g, [[236, hy - 8], [254, hy - 3], [236, hy + 3]], '#e04a30');   // the claim flag
    K.rocks(g, r, 12, hy + 16, H, '#3a3a44', '#e0d8d0');
  },
  'Galilean Waystation': (g, r) => {
    K.backdrop(g, r, 'space'); K.planet(g, r, 20, 190, 190, 'jupiter', { light: [0.7, -0.6] });
    K.orbit(g, 20, 190, 250, 120, -0.2); K.orbit(g, 20, 190, 330, 170, -0.2);
    K.planet(g, r, 292, 40, 10, 'europa'); K.planet(g, r, 318, 132, 14, 'ganymede'); K.planet(g, r, 232, 22, 5, 'callisto');
    K.station(g, 196, 84, 50, { tilt: 0.42, rot: -0.3 }); K.ship(g, r, 268, 104, 44, { dir: -1 }); K.shuttle(g, 128, 60, 20, 0.5, '#e8eaee', { flame: 8 });
    K.ship(g, r, 110, 130, 30, { dir: 1, flameCol: '255,190,120' }); K.sparks(g, r, 196, 84, 60, 14, '255,220,160');
  },
  'Ganymede Colony': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 120 }); K.planet(g, r, 92, 96, 86, 'jupiter', { light: [0.8, -0.5] });
    const hy = K.ground(g, r, 0.74, '#7a8ca6', { air: '#34425c', lit: '#e4f2ff', amp: 10 }); K.crater(g, 70, hy + 30, 30, '#56667e', '#e4f2ff');
    for (let i = 0; i < 9; i++) { const x = 150 + i * 12 + r() * 4, h = 16 + r() * 30 * (1 - Math.abs(i - 4) / 6); K.tower(g, r, x, hy + 10, 8 + r() * 4, h, { col: '#2a3654', win: '170,230,255', lit: '#c0e0ff', round: r() < 0.4, dens: 0.55 }); }
    K.tower(g, r, 196, hy + 10, 14, 58, { col: '#33405e', win: '170,230,255', lit: '#c0e0ff', spire: 10, dens: 0.6 });
    K.dome(g, 204, hy + 10, 74, { h: 0.92, tint: '#a8dcff', lit: 'rgba(140,210,255,A)' }); K.dome(g, 300, hy + 12, 24, { tint: '#a8dcff', lit: 'rgba(255,220,160,A)' }); K.dome(g, 116, hy + 12, 16, { tint: '#a8dcff', lit: 'rgba(255,220,160,A)' });
    K.pipe(g, 126, 290, hy + 14, 2.5, '#c0c8d4'); K.shuttle(g, 286, 50, 30, 2.4, '#e8eaee', { flame: 10 }); K.lights(g, r, 130, 280, hy + 12, 40, '170,230,255'); K.rocks(g, r, 10, hy + 18, H, '#4a5a72', '#e4f2ff');
  },
  'Gene Repair': (g, r) => {
    K.room(g, r, { wall: '#161028', fy: 152, glow: '#a070ff' });
    K.poly(g, [[156, 152], [204, 152], [310, 30], [50, 30]], 'rgba(170,130,255,0.07)'); K.disc(g, 180, 153, 30, '#3a3458', 6); K.glow(g, 180, 150, 40, 'rgba(180,140,255,A)', 0.6);   // the holo table
    K.helix(g, 56, 304, 84, 34, '#60d0ff', '#ff70a0', 2.5);
    K.glow(g, 176, 84, 40, 'rgba(255,225,130,A)', 0.95); g.strokeStyle = 'rgba(255,235,170,0.9)'; g.lineWidth = 1; g.beginPath(); g.arc(176, 84, 24, 0, 7); g.stroke();                // the mended break
    for (const d of [-1, 1]) { K.line(g, [[176 + d * 70, 0], [176 + d * 52, 34], [176 + d * 14, 70]], '#b8bcc8', 3); K.disc(g, 176 + d * 52, 34, 3.5, '#60646e'); K.beam(g, 176 + d * 14, 70, 176 + d * 3, 82, '255,230,150', 1.2); }
    K.sparks(g, r, 176, 84, 26, 26, '255,240,190'); K.screen(g, r, 22, 60, 40, 30, 'lines', '200,150,255'); K.screen(g, r, 300, 60, 40, 30, 'bars', '120,240,160');
    K.people(g, r, 76, 176, 2, 40, '#0a0814', 0.7); K.people(g, r, 292, 176, 1, 42, '#0a0814');
  },
  'Geothermal Power': (g, r) => {
    K.backdrop(g, r, 'dawn'); streaks(g, r, 28, 4, '255,224,214', 0.4);
    g.fillStyle = K.lin(g, 130, 0, 350, 0, [[0, '#a88088'], [1, '#5a4050']]); g.beginPath(); K.curve(g, [[110, 124], [190, 98], [234, 52], [250, 49], [264, 53], [302, 94], [374, 124]]); g.fill(); plume(g, r, 250, 45, 3, '#d8c0c0', 0.3, 8, 9);   // the old volcano
    const hy = K.ground(g, r, 0.68, '#5a3830', { air: '#b09090', lit: '#ffd0b0' }), py = hy + 26;
    K.block(g, r, 216, hy + 14, 90, 38, '#4a5262', { roof: 'arc', win: 0.4, lit: '#ffd0b0' }); K.mast(g, 328, hy + 12, 62, '#7a7f8a', { arms: true }); K.line(g, [[290, hy - 20], [313, hy - 37]], 'rgba(30,30,40,0.8)', 0.8); K.line(g, [[343, hy - 37], [372, hy - 30]], 'rgba(30,30,40,0.8)', 0.8);
    for (const [x, s] of [[158, 0.7], [92, 1.25]]) {                                                                   // wellheads: a valve tree over the bore, steam roaring out
      plume(g, r, x, hy + 16 - 36 * s, 6, '#ffffff', 0.7, 5 * s, 13 * s); K.tank(g, x - 7 * s, hy + 22, 14 * s, 34 * s, '#b8b0a8', { mark: '#d05030' });
      K.line(g, [[x - 13 * s, hy + 22 - 12 * s], [x + 13 * s, hy + 22 - 12 * s]], '#8a8480', 3.4 * s); K.disc(g, x, hy + 22 - 24 * s, 9 * s, '#d05030', 3 * s);
    }
    K.line(g, [[100, py], [124, py], [124, py - 10], [138, py - 10], [138, py], [178, py], [178, py - 10], [192, py - 10], [192, py], [220, py]], '#3a3430', 6); K.line(g, [[100, py - 1], [124, py - 1], [124, py - 11], [138, py - 11], [138, py - 1], [178, py - 1], [178, py - 11], [192, py - 11], [192, py - 1], [220, py - 1]], '#e0d8d0', 3.4);   // the steam main, with its expansion loops
    cable(g, [[20, 176], [70, 162], [110, 170], [170, 160], [230, 172], [300, 162], [350, 174]], '255,150,60', 2); K.glow(g, 170, 164, 80, 'rgba(255,120,40,A)', 0.3);   // a glowing fissure
    K.figure(g, 244, hy + 44, 24, '#e8e4dc', { dir: -1 }); K.rocks(g, r, 10, hy + 26, H, '#3a2420', '#ffb080');
  },
  'Giant Ice Asteroid': (g, r) => {
    K.backdrop(g, r, 'night', { stars: 50 }); K.glow(g, 150, 80, 190, 'rgba(150,215,255,A)', 0.4);
    for (const [x, y, L, s] of [[236, 96, 110, 4], [92, 54, 90, 3], [200, 40, 70, 2.5], [262, 60, 60, 2]]) { K.comet(g, r, x, y, L, -3.72, '170,225,255', s); K.asteroid(g, r, x, y, s * 1.6, { ice: true }); }   // fragments breaking away
    K.comet(g, r, 150, 82, 260, -3.72, '170,225,255', 16); K.asteroid(g, r, 150, 82, 40, { ice: true }); K.glow(g, 132, 96, 46, 'rgba(235,250,255,A)', 0.85);
    K.sparks(g, r, 190, 60, 70, 40, '210,240,255');
    const hy = K.ground(g, r, 0.84, '#3a3040', { air: '#5a7090', lit: '#b8e4ff', amp: 8 }); K.dome(g, 258, hy + 4, 16, { tint: '#a8dcff', lit: 'rgba(255,220,160,A)' }); K.lights(g, r, 236, 290, hy + 4, 16);
    K.people(g, r, 110, 176, 3, 16, '#0c0a14', 0.8);
  },
  'Giant Space Mirror': (g, r) => {
    K.backdrop(g, r, 'space'); K.planet(g, r, 290, 262, 170, 'mars', { light: [-0.5, -0.9] }); K.sun(g, 34, 26, 5, '255,244,220');
    g.fillStyle = K.lin(g, 150, 80, 262, 150, [[0, 'rgba(255,240,190,0.75)'], [1, 'rgba(255,240,190,0.2)']]); K.poly(g, [[84, 96], [216, 62], [300, 140], [236, 156]], g.fillStyle); K.glow(g, 266, 146, 46, 'rgba(255,230,170,A)', 0.6);   // sunlight thrown down
    g.save(); g.translate(150, 80); g.rotate(-0.28);
    g.fillStyle = K.lin(g, -90, -30, 90, 30, [[0, '#fff8e0'], [0.3, '#c8d8f0'], [0.6, '#5a6a9a'], [1, '#1a2040']]); g.beginPath(); g.ellipse(0, 0, 92, 34, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(20,24,40,0.45)'; g.lineWidth = 0.6; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 92, Math.sin(a) * 34); g.stroke(); } for (const k of [0.35, 0.68]) { g.beginPath(); g.ellipse(0, 0, 92 * k, 34 * k, 0, 0, 7); g.stroke(); }
    g.strokeStyle = '#e8ecf4'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, 0, 92, 34, 0, 0, 7); g.stroke(); K.glow(g, -52, -12, 40, 'rgba(255,250,230,A)', 0.95);
    g.restore(); K.line(g, [[150, 80], [176, 124]], '#9096a0', 1.4); K.satellite(g, 180, 130, 7, 0.4); K.ship(g, r, 70, 150, 34, { dir: 1 });
  },
  'Grass': (g, r) => {
    K.sky(g, [[0, '#56789c'], [0.55, '#c8b4a4'], [1, '#f6dab0']], 0.56, '#ffe8c8'); K.sun(g, 250, 78, 7); K.ridge(g, r, 0.52, 18, '#a86a4a', { lit: '#ffd8b0', depth: 40 });
    K.ridge(g, r, 0.62, 5, '#7a6a3a', { lit: '#fff0c0', depth: 80 }); for (let i = 0; i < 9; i++) K.blob(g, r, r() * W, 118 + r() * 30, 30 + r() * 30, 5 + r() * 5, 'rgba(96,150,60,0.55)', 0.3);   // first green on the red soil
    K.grass(g, r, 112, 150, 320, '#6aa040');
    for (let i = 0; i < 46; i++) { const x = -10 + i * 8.4 + r() * 8, h = 50 + r() * 86; blade(g, x, H + 6, h, (r() - 0.45) * h * 0.5, 2.5 + r() * 3, ['#3f8a30', '#5aa83a', '#2f6a2c', '#78b848'][i % 4]); }
    for (const [x, y] of [[118, 92], [172, 70], [226, 104], [204, 132], [88, 128]]) { K.disc(g, x, y, 2.6, 'rgba(210,240,255,0.75)'); K.disc(g, x - 0.8, y - 0.9, 0.9, '#ffffff'); }   // dew
    K.bug(g, 150, 108, 12, 'beetle', '#d83a2a', -0.9);
  },
  'Great Aquifer': (g, r) => {
    K.sky(g, [[0, '#6a5a70'], [0.55, '#d0a084'], [1, '#f8e2c0']], 0.68, '#ffe8c8'); K.sun(g, 306, 54, 6); const hy = K.ground(g, r, 0.7, '#8a4a30'), by = hy + 20, wx = 172;
    K.blob(g, r, 180, hy + 25, 152, 14, K.lin(g, 0, hy + 10, 0, hy + 40, [[0, '#a8d0e4'], [1, '#2a5a8a']]), 0.14, 16);                             // the flood spreading from the bore
    g.fillStyle = K.lin(g, 0, hy + 30, 0, H, [[0, '#3a6c9a'], [1, '#24486e']]); g.beginPath(); K.curve(g, [[150, hy + 34], [170, hy + 44], [150, hy + 52], [120, H + 4]]); K.curve(g, [[214, H + 4], [206, hy + 52], [216, hy + 42], [204, hy + 34]], false); g.fill();
    for (let i = 0; i < 34; i++) { g.fillStyle = 'rgba(235,248,255,0.5)'; g.fillRect(50 + r() * 260, hy + 16 + r() * 20, 3 + r() * 8, 0.8); }
    K.mast(g, wx + 30, by + 2, 44, '#4a4644', { beacon: '255,200,80' }); K.glow(g, wx + 10, 50, 130, 'rgba(225,244,255,A)', 0.4);
    g.fillStyle = K.lin(g, 0, 24, 0, by + 8, [[0, 'rgba(240,250,255,0.5)'], [1, 'rgba(240,250,255,0.03)']]);                                           // veils of spray falling downwind
    K.poly(g, [[wx - 26, 26], [wx - 4, 30], [wx - 30, by + 8], [wx - 96, by + 8]], g.fillStyle); K.poly(g, [[wx + 6, 30], [wx + 54, 20], [wx + 156, by + 8], [wx + 40, by + 8]], g.fillStyle);
    for (let i = 0; i < 13; i++) { const k = i < 4 ? -(0.3 + r() * 0.7) : 0.2 + r() * 1.3, x0 = wx + 8 + k * 22, x1 = wx + k * 96; K.line(g, [[x0, 24 + r() * 10], [(x0 + x1) / 2 + k * 12, 50 + r() * 20], [x1, by + r() * 10]], `rgba(225,244,255,${0.16 + r() * 0.2})`, 1.5 + r() * 3.5, true); }
    g.fillStyle = K.lin(g, 0, 14, 0, by, [[0, 'rgba(255,255,255,0.98)'], [0.55, 'rgba(214,238,250,0.95)'], [1, 'rgba(120,180,220,0.95)']]);            // the column: tight at the bore, flaring as it climbs, leaning on the wind
    g.beginPath(); g.moveTo(wx - 5, by); g.bezierCurveTo(wx - 8, 100, wx - 16, 60, wx - 26, 24); g.quadraticCurveTo(wx + 8, 6, wx + 46, 20); g.bezierCurveTo(wx + 22, 56, wx + 10, 100, wx + 6, by); g.fill();
    for (const [k, a] of [[-0.5, 0.5], [0.1, 0.35], [0.6, 0.45]]) K.line(g, [[wx + k * 4, by - 4], [wx + k * 9 - 2, 90], [wx + k * 26 + 4, 34]], `rgba(110,170,210,${a})`, 1.2, true);
    K.billow(g, r, wx + 12, 20, 110, 26, '#ffffff', 0.75, 14); K.billow(g, r, wx + 60, 38, 80, 24, '#ffffff', 0.35, 9); K.billow(g, r, wx, by + 2, 80, 12, '#ffffff', 0.6, 12); K.billow(g, r, wx + 90, by + 6, 90, 10, '#ffffff', 0.3, 8);
    K.rain(g, r, 90, '225,242,255', 0.3, 10); K.sparks(g, r, wx + 20, 60, 100, 60, '230,246,255');
    K.rover(g, 30, hy + 36, 28); K.figure(g, 96, hy + 46, 28, '#e8e4dc', { arm: true }); K.figure(g, 276, hy + 48, 26, '#e0d0c0', { arm: true, dir: -1 }); K.rocks(g, r, 8, hy + 44, H);
  },
  'Great Dam': (g, r) => {
    K.backdrop(g, r, 'day'); streaks(g, r, 24, 6, '255,255,255', 0.6); K.ridge(g, r, 0.3, 8, '#7a9a78', { lit: '#fff0c0', depth: 30 });
    g.fillStyle = K.lin(g, 0, 54, 0, 66, [[0, '#8ac0e0'], [1, '#2f6aa0']]); g.fillRect(40, 54, 280, 12);                    // the lake behind
    crag(g, r, -40, 150, 24, 172, '#8a5438', '#ffe0b0', { r: 0.55 }); crag(g, r, 210, 400, 30, 172, '#7a4830', '#ffe0b0', { l: 0.55 });
    g.fillStyle = K.lin(g, 70, 0, 290, 0, [[0, '#e8e4dc'], [0.5, '#b0aca4'], [1, '#5a5852']]); g.beginPath(); g.moveTo(62, 58); g.quadraticCurveTo(180, 72, 298, 58); g.lineTo(256, 152); g.quadraticCurveTo(180, 160, 104, 152); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(62, 58); g.quadraticCurveTo(180, 72, 298, 58); g.lineTo(297, 62); g.quadraticCurveTo(180, 76, 63, 62); g.fill();
    for (let i = 0; i < 9; i++) K.line(g, [[86 + i * 23.5, 64 + Math.sin(i / 8 * Math.PI) * 6], [118 + i * 15.5, 153]], 'rgba(0,0,0,0.13)', 1);                      // buttress joints
    g.fillStyle = K.lin(g, 0, 60, 0, 156, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(20,30,50,0.3)']]); g.fillRect(60, 60, 240, 96);
    for (let i = 0; i < 4; i++) { const x = 138 + i * 28; g.fillStyle = '#2a2a2e'; g.fillRect(x - 4, 92, 8, 6); g.fillStyle = K.lin(g, 0, 94, 0, 152, [[0, 'rgba(255,255,255,0.95)'], [1, 'rgba(200,230,250,0.7)']]); K.poly(g, [[x - 3, 95], [x + 3, 95], [x + 8, 154], [x - 8, 154]], g.fillStyle); }
    K.water(g, r, 152, H, '#2a6a9a', { sky: '#ffffff', all: true, n: 40 }); K.billow(g, r, 180, 152, 150, 10, '#ffffff', 0.45, 16);
    K.block(g, r, 232, 158, 36, 15, '#8a8e96', { win: 0.6, lit: '#fff0d0' }); K.mast(g, 290, 50, 26, '#5a5f6a', { arms: true }); K.lights(g, r, 80, 280, 64, 24, '255,240,200', 5); K.flock(g, r, 150, 30, 6, 4);
  },
  'Great Escarpment Consortium': (g, r) => {
    K.backdrop(g, r, 'dusk'); K.sun(g, 324, 96, 6);
    crag(g, r, -40, 318, 18, 134, '#8e4a32', '#ffb888', { r: 0.2, flip: true, rough: 10 });                               // the scarp
    const hy = K.ground(g, r, 0.72, '#5a2e26', { far: false, lit: '#ffb080' });
    for (const [x, y, w, c] of [[70, 100, 70, '255,214,150'], [162, 76, 80, '140,220,255'], [246, 108, 62, '255,150,110']]) {   // each partner's cut: a lit shelf in the rock, a spoil fan and a chute down
      K.poly(g, [[x - 9, y + 5], [x + 9, y + 5], [x + 30, hy + 4], [x - 16, hy + 4]], 'rgba(255,196,150,0.13)'); K.line(g, [[x, y + 5], [x + 12, hy + 2]], `rgba(${c},0.55)`, 1.4);
      K.poly(g, [[x - w / 2, y + 4], [x + w / 2, y + 4], [x + w / 2 - 6, y + 22], [x - w / 2 + 6, y + 22]], K.lin(g, 0, y + 4, 0, y + 22, [[0, 'rgba(24,8,10,0.6)'], [1, 'rgba(24,8,10,0)']]));
      K.poly(g, [[x - w / 2 + 3, y - 3], [x + w / 2 + 3, y - 3], [x + w / 2, y + 4], [x - w / 2, y + 4]], K.lin(g, x - w / 2, 0, x + w / 2, 0, [[0, '#a86a50'], [1, '#f0c098']])); K.lights(g, r, x - w / 2, x + w / 2, y + 2, 12, c, 2);
    }
    K.headframe(g, 66, 98, 48, '#f0e0c8'); K.crane(g, 150, 74, 46, 34, '#e8b830'); K.digger(g, 238, 106, 34, 272, 92);
    K.block(g, r, 116, hy + 14, 64, 17, '#3a3f52', { win: 0.6 }); for (let i = 0; i < 5; i++) { g.fillStyle = K.lin(g, 0, hy + 22 + i * 3, 0, hy + 25 + i * 3, [[0, '#e4e8f0'], [1, '#5a5e68']]); g.fillRect(204 + i * 3, hy + 22 + i * 3 - 6, 54, 2.6); }   // steel stock
    K.rover(g, 86, hy + 32, 30, '#d8a020', { beam: true }); K.figure(g, 190, hy + 40, 22, '#e8e4dc', { arm: true, dir: -1 }); K.rocks(g, r, 10, hy + 16, H, '#2a1414', '#ffb080');
  },
  'Greenhouses': (g, r) => {
    K.sky(g, [[0, '#0c1030'], [0.5, '#3a2a5a'], [0.85, '#a85a6a'], [1, '#e8a080']], 0.66, '#e09080'); K.stars(g, r, 50, 0.7, 0.4);
    const hy = K.ground(g, r, 0.66, '#4a2a2c', { lit: '#ffa080', air: '#6a4a5a' });
    for (let i = 0; i < 8; i++) K.tower(g, r, 236 + i * 11, hy + 4, 8, 12 + r() * 26, { round: r() < 0.4, dens: 0.5 }); K.dome(g, 280, hy + 4, 50, { h: 0.6, tint: '#ffd0c0' });   // the city they feed
    for (const [x, b, w, h] of [[150, hy + 8, 76, 15], [96, hy + 24, 130, 25], [36, hy + 52, 220, 42]]) {                 // glass barrels, grow-lights on
      K.glow(g, x + w / 2, b, w * 0.7, 'rgba(150,255,150,A)', 0.3); K.greenhouse(g, x, b, w, h);
      for (let i = 0; i < w / 9; i++) K.blob(g, r, x + 8 + i * 9, b - h * 0.16, 4.5, h * 0.2, i % 2 ? '#2f8a3a' : '#5ab04a', 0.3, 6);
      g.fillStyle = 'rgba(255,240,255,0.8)'; for (let i = 1; i < 6; i++) g.fillRect(x + w * i / 6 - 3, b - h * 0.82, 6, 1);
    }
    K.figure(g, 276, hy + 54, 26, '#e8e4dc', { dir: -1 }); g.fillStyle = '#6a9a3a'; g.fillRect(259, hy + 34, 12, 8); K.rocks(g, r, 6, hy + 40, H, '#2a1418', '#ffa080');
  },
  'Hackers': (g, r) => {
    K.room(g, r, { wall: '#0a120e', fy: 152, glow: '#40ff90' });
    for (const [x, y, w, h, k, c] of [[30, 44, 62, 44, 'lines', '90,255,150'], [98, 26, 74, 54, 'map', '90,255,150'], [178, 26, 74, 54, 'chart', '255,80,70'], [258, 44, 62, 44, 'lines', '90,255,150'], [54, 94, 50, 30, 'bars', '90,255,150'], [252, 94, 50, 30, 'bars', '255,190,80']]) K.screen(g, r, x, y, w, h, k, c);
    K.chart(g, r, 182, 34, 66, 40, 'rgba(255,90,80,0.95)', -1); K.coins(g, 276, 122, 4, 5);                             // the victim's account draining
    K.consoleDesk(g, r, 40, 166, 280, 16, '#0e1812', '90,255,150');
    g.fillStyle = K.lin(g, 120, 0, 240, 0, [[0, '#123a24'], [0.25, '#060a08'], [0.75, '#060a08'], [1, '#3a1414']]);      // the hooded figure, lit by the screens
    g.beginPath(); g.moveTo(112, 182); g.quadraticCurveTo(116, 130, 152, 120); g.quadraticCurveTo(150, 82, 180, 78); g.quadraticCurveTo(210, 82, 208, 120); g.quadraticCurveTo(244, 130, 248, 182); g.fill();
    K.line(g, [[116, 150], [124, 132], [152, 121], [153, 96], [166, 82]], 'rgba(90,255,150,0.5)', 1, true); K.line(g, [[244, 150], [236, 132], [208, 121], [207, 96], [194, 82]], 'rgba(255,90,80,0.4)', 1, true);
    cable(g, [[20, 176], [60, 170], [84, 178]], '90,255,150', 1); cable(g, [[340, 174], [300, 170], [280, 178]], '90,255,150', 1);
  },
  'Heat Trappers': (g, r) => {
    K.backdrop(g, r, 'ice', { stars: 40 }); const hy = K.ground(g, r, 0.7, '#8aa2ba', { lit: '#eef8ff', air: '#52728e', amp: 10 }), cx = 150, cy = hy - 34, R = 50;
    for (let i = 0; i < 5; i++) K.tower(g, r, 282 + i * 9, hy + 6, 7, 8 + r() * 12, { col: '#28324a', win: '120,150,220', dens: 0.15 });                 // the neighbour's town, going cold and dark
    K.dome(g, 300, hy + 6, 30, { tint: '#9ab8e0', lit: 'rgba(110,150,255,A)' });
    for (const [y0, k] of [[hy - 2, -0.25], [hy + 2, 0.1], [hy + 6, 0.45]]) cable(g, [[276, y0], [244, y0 - 4 + k * 10], [214, cy + k * R + 8], [cx + R * 0.9, cy + k * R]], '255,130,60', 2.6);   // its heat, drawn across
    for (const d of [-1, 1]) K.line(g, [[cx + d * 26, cy + 40], [cx + d * 40, hy + 22]], '#20222c', 5); g.fillStyle = '#20222c'; g.fillRect(cx - 46, hy + 20, 92, 4);
    plume(g, r, cx, cy - R - 6, 4, '#ffffff', 0.4, 6, 12); g.fillStyle = '#3a3e4c'; g.fillRect(cx - 7, cy - R - 8, 14, 12); K.glow(g, cx, cy, R * 2, 'rgba(255,130,50,A)', 0.55);
    K.disc(g, cx, cy, R, K.rad(g, cx - 18, cy - 20, 4, cx, cy, R, [[0, '#7a8098'], [0.5, '#34384a'], [1, '#12131c']]));     // the trap: a dark insulated sphere, the stored heat glowing through its seams
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.lineCap = 'butt';
    for (let i = -3; i <= 3; i++) { const k = i / 4, w = R * Math.sqrt(1 - k * k); for (const [lw, c] of [[7, 'rgba(255,120,40,0.3)'], [2.4, `rgba(255,${190 - Math.abs(i) * 20},90,0.95)`]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.ellipse(cx, cy + k * R - 5, w, 9, 0, 0, Math.PI); g.stroke(); } }
    g.restore();
    K.hab(g, 28, hy + 28, 56, 15, '#c8d0dc', { win: 'rgba(255,190,110,0.95)' }); K.pipe(g, 80, cx - 30, hy + 22, 3, '#b8a8a0'); K.glow(g, 56, hy + 20, 30, 'rgba(255,170,90,A)', 0.4);
    K.figure(g, 222, hy + 40, 24, '#e8e4dc', { dir: -1, arm: true }); K.rocks(g, r, 8, hy + 20, H, '#5a7088', '#eef8ff'); K.snow(g, r, 60);
  },
  'Heather': (g, r) => {
    K.sky(g, [[0, '#566a8c'], [0.6, '#b4b8cc'], [1, '#f2e2dc']], 0.5, '#ffffff'); K.sun(g, 250, 52, 6, '255,244,230', 0.7); streaks(g, r, 30, 6, '244,240,250', 0.6);
    K.ridge(g, r, 0.42, 20, '#7a7a96', { lit: '#f0e0e0', depth: 40 }); K.ridge(g, r, 0.54, 14, '#8a5a8c', { lit: '#ffd8f0', depth: 50 }); K.haze(g, 70, 110, '#f0e8f0', 0.4);
    K.ridge(g, r, 0.66, 8, '#5a6a44', { lit: '#f0e0c0', depth: 70 });
    for (let i = 0; i < 40; i++) { const t = r(); K.blob(g, r, r() * W, 116 + t * 60, 14 + t * 26, 3 + t * 6, ['rgba(176,96,180,0.7)', 'rgba(210,130,200,0.6)', 'rgba(130,70,150,0.7)'][i % 3], 0.35); }   // the moor in bloom
    K.rocks(g, r, 7, 124, 160, '#5a5a66', '#f0e8f0');
    for (const [cx, n, hh] of [[118, 13, 58], [246, 13, 62], [54, 17, 80], [306, 17, 88], [180, 25, 118]]) for (let i = 0; i < n; i++) {   // near clumps: wiry stems fanning out, bells up each one
      const a = (i / (n - 1) - 0.5) * 1.7 + (r() - 0.5) * 0.2, h = hh * (0.65 + r() * 0.35) * Math.cos(a * 0.6), x0 = cx + a * 12, tx = x0 + Math.sin(a) * h, ty = H + 6 - Math.cos(a) * h;
      K.line(g, [[x0, H + 6], [x0 + (tx - x0) * 0.3, H + 6 - h * 0.55], [tx, ty]], '#34482a', 1.3, true);
      for (let k = 0; k < 5; k++) { const t = 0.12 + k * 0.07; K.line(g, [[x0 + (tx - x0) * t * t, H + 6 - (H + 6 - ty) * t], [x0 + (tx - x0) * t * t + (k % 2 ? 4 : -4), H + 3 - (H + 6 - ty) * t]], '#5a7a3a', 1); }
      for (let k = 0; k < 15; k++) { const t = 0.4 + k / 15 * 0.62; K.disc(g, x0 + (tx - x0) * t * t + (k % 2 ? 2.2 : -2.2), H + 6 - (H + 6 - ty) * t, 2.7 - t * 1.3, ['#c070c8', '#e8a4e2', '#9a4aa8', '#d488d4'][(i + k) % 4]); }
    }
    K.bug(g, 222, 76, 13, 'bee', '#e8b020', 0.3);
  },
  'Heavy Taxation': (g, r) => {
    K.room(g, r, { wall: '#2c2822', fy: 142, glow: '#e0c070', win: [26, 20, 92, 74], mullions: 2, round: 46 }, (gg) => { K.backdrop(gg, r, 'space', { stars: 40 }); K.planet(gg, r, 72, 62, 30, 'earth'); });
    for (const x of [8, 126, 330]) { g.fillStyle = K.lin(g, x, 0, x + 16, 0, [[0, '#d8d0c0'], [0.4, '#a8a090'], [1, '#4a443c']]); g.fillRect(x, 0, 16, 142); g.fillRect(x - 3, 134, 22, 8); }   // marble columns
    K.disc(g, 238, 80, 60, K.lin(g, 180, 0, 300, 0, [[0, '#c8c4b8'], [1, '#4a4840']])); K.disc(g, 238, 80, 50, K.rad(g, 238, 86, 4, 238, 80, 50, [[0, '#fff4c0'], [0.6, '#e0a830'], [1, '#6a4410']])); K.glow(g, 238, 84, 90, 'rgba(255,210,110,A)', 0.5);   // the treasury vault, open
    for (const [x, n] of [[212, 6], [228, 9], [246, 11], [262, 7]]) K.coins(g, x, 122, n, 8);
    K.disc(g, 310, 80, 15, K.lin(g, 296, 0, 324, 0, [[0, '#b8b4a8'], [1, '#3a3832']]), 60); for (let i = 0; i < 3; i++) K.line(g, [[310 - 9 * Math.cos(i * 1.05), 80 - 30 * Math.sin(i * 1.05)], [310 + 9 * Math.cos(i * 1.05), 80 + 30 * Math.sin(i * 1.05)]], '#e8e4d8', 1.6);
    g.fillStyle = K.lin(g, 0, 148, 0, 162, [[0, '#5a4630'], [1, '#2a2016']]); K.poly(g, [[40, 150], [196, 150], [206, 166], [30, 166]], g.fillStyle);       // the collector's bench
    K.coins(g, 70, 150, 3, 7); K.coins(g, 100, 150, 5, 7); K.coins(g, 130, 150, 7, 7); K.coins(g, 160, 150, 9, 7); K.people(g, r, 100, 150, 2, 42, '#16120e', 1.3); K.people(g, r, 178, 179, 3, 40, '#0e0c0a', 0.7);
  },
  'Helion': (g, r) => {
    const sx = 26, sy = 100, R = 118; K.backdrop(g, r, 'space', { stars: 50 }); K.glow(g, sx, sy, 320, 'rgba(255,150,50,A)', 0.6);
    for (let i = 0; i < 16; i++) { const a = -1.35 + i * 0.18 + (r() - 0.5) * 0.1, l = R + 40 + r() * 70; K.line(g, [[sx + Math.cos(a) * R, sy + Math.sin(a) * R], [sx + Math.cos(a) * l, sy + Math.sin(a) * l]], 'rgba(255,190,110,0.09)', 5 + r() * 12); }   // corona
    for (const [a, s] of [[-0.85, 26], [-0.2, 15], [0.55, 30], [1.0, 14]]) for (const [lw, c] of [[6, 'rgba(255,120,40,0.35)'], [1.8, 'rgba(255,220,150,0.95)']]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.ellipse(sx + Math.cos(a) * (R - 4), sy + Math.sin(a) * (R - 4), s, s * 0.5, a, 0, 7); g.stroke(); }   // prominences looping off the limb
    K.disc(g, sx, sy, R, K.rad(g, sx + 40, sy - 10, 10, sx, sy, R, [[0, '#fffbe0'], [0.5, '#ffd060'], [0.85, '#ff8a20'], [1, '#c8400c']]));
    g.save(); g.beginPath(); g.arc(sx, sy, R, 0, 7); g.clip();
    for (let i = 0; i < 150; i++) { const a = -1.5 + r() * 3, d = Math.sqrt(r()) * R; K.blob(g, r, sx + Math.cos(a) * d, sy + Math.sin(a) * d, 2 + r() * 4, 1.5 + r() * 2.5, r() < 0.4 ? 'rgba(190,70,10,0.13)' : 'rgba(255,252,210,0.16)', 0.4, 6); }   // granulation
    for (const [x, y, s] of [[88, 70, 6], [100, 78, 3.5], [70, 138, 5]]) { K.blob(g, r, x, y, s * 1.7, s * 1.2, 'rgba(170,60,10,0.5)', 0.3, 8); K.blob(g, r, x, y, s, s * 0.7, 'rgba(60,14,4,0.8)', 0.3, 8); }
    g.restore();
    g.fillStyle = K.lin(g, 216, 0, 350, 0, [[0, 'rgba(0,0,6,0.55)'], [1, 'rgba(0,0,6,0)']]); K.poly(g, [[218, 42], [360, 14], [360, 158], [218, 130]], g.fillStyle);   // the harvester ship rides in its shield's shadow
    K.ship(g, r, 276, 86, 112, { dir: -1, col: '#d8c8c0', flameCol: '140,200,255' }); K.line(g, [[214, 86], [222, 86]], '#6a6468', 4);
    g.fillStyle = K.lin(g, 204, 0, 222, 0, [[0, '#fffad8'], [0.5, '#ffb848'], [1, '#7a3410']]); g.beginPath(); g.ellipse(214, 86, 10, 48, 0, 0, 7); g.fill(); K.glow(g, 204, 86, 40, 'rgba(255,230,160,A)', 0.7);   // the collector shield, face-on to the sun
    K.shuttle(g, 160, 150, 22, -0.5, '#f0e0d0', { flame: 8 });
  },
  'Herbivores': (g, r) => {
    K.sky(g, [[0, '#3a4a8a'], [0.5, '#e08a58'], [1, '#ffdc98']], 0.62, '#ffd8a0'); K.sun(g, 92, 98, 10, '255,224,160'); streaks(g, r, 46, 7, '255,196,160', 0.5);
    const hy = K.ground(g, r, 0.64, '#8c8a3c', { air: '#c8a070', lit: '#ffe4a8' }); acacia(g, r, 288, hy + 12, 78); acacia(g, r, 40, hy + 4, 34); acacia(g, r, 222, hy + 2, 22);
    K.grass(g, r, hy + 4, H, 300, '#b0a444');
    for (const [x, b, s, d, gz] of [[62, hy + 20, 26, 1, true], [100, hy + 12, 17, -1, false], [128, hy + 16, 21, 1, true], [258, hy + 22, 28, -1, true], [300, hy + 30, 34, -1, false]]) antelope(g, r, x, b, s, '#b08a58', { graze: gz, dir: d });
    antelope(g, r, 172, 170, 88, '#b06c36');                              // the lead antelope, head up
    K.grass(g, r, 160, H, 90, '#c8b850'); K.flock(g, r, 220, 40, 7, 4);
  },
  'Hired Raiders': (g, r) => {
    K.backdrop(g, r, 'night', { stars: 40 }); const hy = K.ground(g, r, 0.68, '#3a2228', { lit: '#ff7a5a', air: '#4a3040' }), ly = hy - 12;
    K.block(g, r, 20, hy + 10, 104, 46, '#3a3e4e', { roof: 'arc', lit: '#ff8a6a' }); g.fillStyle = K.lin(g, 0, hy - 18, 0, hy + 10, [[0, '#ffe0a0'], [1, '#c07a30']]); g.fillRect(58, hy - 18, 36, 28); K.glow(g, 76, hy, 46, 'rgba(255,210,140,A)', 0.45);   // the depot, doors forced
    K.mast(g, 136, hy + 10, 64, '#6a6e78'); K.glow(g, 136, hy - 54, 54, 'rgba(255,60,40,A)', 0.8);
    for (const x of [216, 318]) { g.fillStyle = K.lin(g, 0, ly, 0, hy + 24, [[0, 'rgba(190,225,255,0.95)'], [1, 'rgba(120,170,255,0)']]); K.poly(g, [[x - 5, ly - 4], [x + 5, ly - 4], [x + 11, hy + 24], [x - 11, hy + 24]], g.fillStyle); K.glow(g, x, hy + 22, 28, 'rgba(150,190,255,A)', 0.6); g.fillStyle = '#1c1c26'; g.fillRect(x - 8, ly - 12, 16, 10); }   // their dropship, hovering on its jets
    K.poly(g, [[202, ly - 40], [186, ly - 72], [206, ly - 72], [234, ly - 48]], '#2a2a38');
    g.fillStyle = K.lin(g, 0, ly - 54, 0, ly, [[0, '#6a6a84'], [0.45, '#30303e'], [1, '#101016']]); g.beginPath(); g.moveTo(194, ly - 6); g.quadraticCurveTo(202, ly - 46, 250, ly - 52); g.lineTo(300, ly - 48); g.quadraticCurveTo(340, ly - 36, 342, ly - 14); g.lineTo(326, ly - 2); g.lineTo(204, ly - 2); g.closePath(); g.fill();
    K.line(g, [[200, ly - 30], [222, ly - 47], [252, ly - 52], [300, ly - 48]], 'rgba(255,110,80,0.55)', 1.2, true); K.poly(g, [[298, ly - 40], [326, ly - 32], [332, ly - 25], [300, ly - 31]], 'rgba(255,80,56,0.95)'); K.glow(g, 316, ly - 32, 16, 'rgba(255,80,56,A)', 0.6);
    K.poly(g, [[240, ly - 3], [270, ly - 3], [262, hy + 30], [218, hy + 30]], K.lin(g, 0, ly - 2, 0, hy + 30, [[0, '#ffe0a0'], [0.3, '#8a8478'], [1, '#3a3640']])); K.glow(g, 255, ly - 2, 24, 'rgba(255,210,140,A)', 0.8);   // the ramp down from its lit hold
    for (const [x, b, c] of [[276, hy + 36, '#7a6a58'], [292, hy + 36, '#6a5c4c'], [284, hy + 24, '#857460']]) { g.fillStyle = c; g.fillRect(x, b - 12, 15, 12); g.fillStyle = 'rgba(255,220,170,0.3)'; g.fillRect(x, b - 12, 15, 1.5); }   // loot
    K.figure(g, 158, hy + 40, 30, '#4a4a5e', { visor: '#ff4030' }); K.figure(g, 200, hy + 34, 28, '#4a4a5e', { visor: '#ff4030' }); K.line(g, [[146, hy + 17], [212, hy + 12]], '#5a5e6c', 4.2); K.line(g, [[146, hy + 15.6], [212, hy + 10.6]], '#c8ccd8', 1.2);   // two carrying off a steel beam
    K.figure(g, 112, hy + 50, 38, '#50506a', { visor: '#ff4030', dir: -1 }); K.line(g, [[108, hy + 28], [88, hy + 24]], '#0c0c10', 3); K.glow(g, 86, hy + 24, 8, 'rgba(255,120,80,A)', 0.9);   // the lookout, gun on the depot
    K.rocks(g, r, 8, hy + 30, H, '#1c1014', '#ff7a5a');
  },
  'House Printing': (g, r) => {
    K.sky(g, [[0, '#7486a6'], [0.6, '#e0b890'], [1, '#f8e2bc']], 0.7, '#ffe8c8'); K.sun(g, 60, 44, 6); const hy = K.ground(g, r, 0.7, '#9a5a3a'), base = hy + 34;
    for (const [x, s] of [[60, 16], [296, 20], [326, 14]]) { K.disc(g, x, hy + 8, s, K.lin(g, x - s, 0, x + s, 0, [[0, '#e0a078'], [1, '#6a3420']]), s * 0.8); g.fillStyle = '#9a5a3a'; g.fillRect(x - s, hy + 8, s * 2, s); g.fillStyle = '#ffd890'; g.fillRect(x - 2, hy + 1, 4, 5); }   // finished homes
    for (let i = 0; i < 10; i++) { const hw = 64 * Math.sqrt(1 - Math.pow(i * 5.5 / 78, 2)), y = base - (i + 1) * 5.5; g.fillStyle = K.lin(g, 180 - hw, 0, 180 + hw, 0, [[0, i % 2 ? '#f0b488' : '#e8a678'], [0.5, '#b8683e'], [1, '#5a2c1c']]); g.beginPath(); g.roundRect(180 - hw, y, hw * 2, 6, 3); g.fill(); }   // the shell, layer on layer
    g.fillStyle = '#3a1c14'; g.beginPath(); g.moveTo(168, base); g.lineTo(168, base - 20); g.quadraticCurveTo(180, base - 32, 192, base - 20); g.lineTo(192, base); g.fill();
    for (const x of [98, 262]) { K.line(g, [[x, base + 4], [x, 26]], '#e0b030', 4); K.line(g, [[x - 10, base + 4], [x, base - 20], [x + 10, base + 4]], '#b08820', 1.5); } K.line(g, [[92, 28], [268, 28]], '#e0b030', 5);
    g.fillStyle = '#50545e'; g.fillRect(196, 22, 22, 16); K.line(g, [[207, 38], [207, base - 60]], '#8a8f9a', 3); K.glow(g, 207, base - 58, 14, 'rgba(255,170,80,A)', 0.95); K.disc(g, 207, base - 58, 2, '#fff0c0');   // the print head
    K.line(g, [[218, 30], [262, 40], [300, hy + 20]], '#4a4640', 1.6, true); K.rover(g, 306, hy + 36, 30, '#c8b090'); K.figure(g, 76, hy + 40, 22, '#e8e4dc'); K.rocks(g, r, 8, hy + 30, H);
  },
  'Huge Asteroid': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 80 }); K.planet(g, r, 180, 330, 250, 'mars', { light: [0.1, -1] });
    K.comet(g, r, 176, 112, 170, -0.75 - Math.PI, '255,180,100', 10);
    for (const [k, a] of [[1, 0.5], [1.7, 0.3], [2.5, 0.16]]) { g.strokeStyle = `rgba(255,220,170,${a})`; g.lineWidth = 3 / k + 0.6; g.beginPath(); g.ellipse(176, 116, 40 * k, 13 * k, 0, 0, 7); g.stroke(); }   // shock rings racing out
    K.disc(g, 176, 118, 60, 'rgba(60,20,10,0.35)', 16); K.blast(g, r, 176, 112, 38, '255,170,90'); K.billow(g, r, 176, 96, 50, 30, '#ffb060', 0.45, 9); K.billow(g, r, 176, 78, 34, 20, '#5a2a1c', 0.4, 7);
    for (let i = 0; i < 12; i++) { const a = -Math.PI * (0.12 + r() * 0.76), l = 40 + r() * 50; K.line(g, [[176 + Math.cos(a) * 16, 112 + Math.sin(a) * 10], [176 + Math.cos(a) * l, 112 + Math.sin(a) * l * 0.8]], 'rgba(255,200,130,0.5)', 1 + r()); K.asteroid(g, r, 176 + Math.cos(a) * l, 112 + Math.sin(a) * l * 0.8, 1.5 + r() * 2.5, { glow: true }); }   // ejecta
    K.sparks(g, r, 176, 100, 90, 50, '255,210,150');
  },
  'Ice Asteroid': (g, r) => {
    K.backdrop(g, r, 'space'); K.nebula(g, r, ['#1a3a6a', '#2a5a7a'], 5, 0.16); K.planet(g, r, 40, 160, 78, 'mars', { light: [0.9, -0.4] });
    K.orbit(g, 40, 160, 190, 96, -0.35, 'rgba(150,210,255,0.45)', -1.4, 0.1);
    K.comet(g, r, 196, 84, 170, -0.35 - Math.PI, '190,230,255', 14);                                                    // vapour boiling off in the sunlight
    K.asteroid(g, r, 196, 84, 50, { ice: true });
    K.glow(g, 170, 66, 30, 'rgba(235,250,255,A)', 0.6);
    K.ship(g, r, 268, 60, 40, { dir: -1 }); K.ship(g, r, 276, 122, 34, { dir: -1 }); K.line(g, [[248, 60], [226, 70]], 'rgba(220,230,240,0.6)', 0.6); K.line(g, [[259, 122], [228, 104]], 'rgba(220,230,240,0.6)', 0.6);   // tugs steering it in
  },
  'Ice Cap Melting': (g, r) => {
    K.sky(g, [[0, '#2a6a9c'], [0.55, '#9ad0e2'], [1, '#fff2d4']], 0.5, '#ffffff'); K.sun(g, 262, 34, 10); K.ridge(g, r, 0.4, 12, '#a86a50', { lit: '#ffe0c0', depth: 30 });
    const top = K.ridge(g, r, 0.36, 12, '#eef8ff', { dark: '#5a9ac8', rim: '#ffffff', depth: 62, rough: 1.6, pts: K.ridgePts(r, 0.36, 12, 1.6).map(([x, y]) => [x, y + Math.max(0, x - 200) * 0.32]) });   // the retreating ice front
    for (let i = 0; i < 16; i++) { const x = 6 + i * 16 + r() * 8, y = K.ridgeY(top, x); K.line(g, [[x, y + 4], [x + 2, y + 24], [x - 1, 122]], 'rgba(60,130,190,0.35)', 1 + r() * 2, true); }
    K.water(g, r, 120, H, '#2a7aa8', { sky: '#e8f8ff', lx: 262, n: 80 });
    for (const x of [70, 128, 176]) { const y = K.ridgeY(top, x); K.line(g, [[x, y + 6], [x + 1, 120]], 'rgba(255,255,255,0.85)', 2.4); K.billow(g, r, x, 121, 22, 6, '#ffffff', 0.8, 6); }   // meltwater falls
    for (const [x, y, s] of [[96, 146, 30], [214, 134, 18], [262, 160, 36], [166, 166, 14], [300, 132, 10]]) { K.blob(g, r, x, y + s * 0.12, s, s * 0.22, '#4a90c0', 0.2, 8); K.blob(g, r, x, y, s, s * 0.2, '#f4fbff', 0.2, 8); }   // floes
    K.billow(g, r, 232, 118, 40, 10, '#ffffff', 0.7, 8); K.flock(g, r, 110, 36, 6, 4, 'rgba(240,250,255,0.9)');
  },
};
