// Freyja Biodomes -- glass domes on a shoulder of the Freyja mountains, above the thinning murk: green inside, animals
// grazing under the lamps, the peaks behind bright with Venus's metal frost.
import * as K from '../kit.js';
const { H } = K;

// a jagged peak with a frosted, shining cap
function peak(g, r, x, base, w, h, col) {
  const L = [], R = [], n = 6, spur = [[x, base - h]];
  for (let i = 0; i <= n; i++) { const t = i / n, j = i && i < n; L.push([x - w / 2 * (1 - t) - (j ? r() * w * 0.05 : 0), base - h * t ** 0.8 + (j ? (r() - 0.5) * h * 0.1 : 0)]); }
  for (let i = n - 1; i >= 0; i--) { const t = i / n; R.push([x + w / 2 * (1 - t) + (i ? r() * w * 0.06 : 0), base - h * t ** 0.9 + (i ? (r() - 0.5) * h * 0.1 : 0)]); }
  for (let i = 1; i <= 4; i++) spur.push([x + (r() - 0.25) * w * 0.07 * i, base - h + h * i / 4]);
  const pts = [...L, ...R];
  K.poly(g, pts, K.lin(g, 0, base - h, 0, base, [[0, K.mix(col, "#f0e0a0", 0.5)], [1, col]]));
  g.save(); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.clip();
  K.poly(g, [[x + w, base], [x + w, base - h], ...spur], "rgba(10,14,10,0.4)");
  for (let i = 0; i < 9; i++) { const gx = x + (r() - 0.5) * w * 0.7, gy = base - h * (0.2 + r() * 0.6), d = gx < x ? -1 : 1; K.line(g, [[gx, gy], [gx + d * (3 + r() * 5), gy + h * 0.12], [gx + d * (8 + r() * 8), gy + h * 0.3]], gx < x ? "rgba(40,34,20,0.3)" : "rgba(160,150,110,0.2)", 0.8 + r() * 1.4, true); }
  g.fillStyle = K.lin(g, 0, base - h, 0, base - h * 0.42, [[0, "rgba(255,252,232,0.98)"], [0.55, "rgba(238,240,228,0.75)"], [1, "rgba(232,236,224,0)"]]); g.fillRect(x - w, base - h, w * 2, h * 0.6);
  K.poly(g, [[x + w, base - h * 0.4], [x + w, base - h], ...spur.slice(0, 3)], "rgba(30,40,56,0.35)");
  g.restore();
}

export default (g, r) => {
  K.sky(g, [[0, '#2a3c3c'], [0.45, '#8a9a70'], [0.75, '#e8d890'], [1, '#f8eab0']], 0.6, '#fff0b0');
  K.sun(g, 60, 40, 6, '255,246,210', 0.8);
  peak(g, r, 250, 120, 150, 96, '#5a5244'); peak(g, r, 118, 124, 170, 78, '#6a604c'); peak(g, r, 330, 126, 110, 62, '#4e483c');
  K.haze(g, 60, 128, '#f0e0a0', 0.5);
  for (let i = 0; i < 8; i++) K.billow(g, r, i * 50 + r() * 30, 122 + r() * 8, 100, 14, '#fff2c4', 0.5, 6);       // cloud lying in the valleys
  // the shoulder the domes stand on
  K.ridge(g, r, 0.76, 6, '#4a4234', { lit: '#fff0b0', rough: 0.8, rim: 'rgba(255,240,180,0.5)', depth: 50 });
  const b = 142;
  g.fillStyle = K.lin(g, 0, b - 2, 0, b + 8, [[0, '#c8c0a8'], [1, '#4a4438']]); g.beginPath(); g.roundRect(58, b - 2, 246, 9, 3); g.fill();
  // the tubes between, then the three domes: woodland, the big pasture dome, crops
  for (const [x0, x1] of [[100, 130], [232, 262]]) { g.fillStyle = K.lin(g, 0, b - 12, 0, b - 2, [[0, '#f0f4f0'], [1, '#6a7068']]); g.fillRect(x0, b - 12, x1 - x0, 9); g.fillStyle = 'rgba(190,255,170,0.9)'; for (let x = x0 + 4; x < x1 - 2; x += 6) g.fillRect(x, b - 9, 3, 2); }
  K.dome(g, 82, b - 2, 34, { tint: '#d0ffd0', lit: 'rgba(170,255,150,A)', h: 0.78, inner: (gg) => { gg.fillStyle = '#2f6a34'; gg.fillRect(40, b - 8, 84, 8); K.forest(gg, r, b - 6, 12, 16, 'pine', '#2f7a3a', 54, 110); } });
  K.dome(g, 280, b - 2, 32, { tint: '#d0ffd0', lit: 'rgba(170,255,150,A)', h: 0.74, inner: (gg) => { gg.fillStyle = '#5a8a30'; gg.fillRect(240, b - 8, 80, 8); for (let i = 0; i < 7; i++) K.tree(gg, r, 256 + i * 8, b - 3, 9 + (i % 2) * 3, 'palm', '#6aa83a'); } });
  K.dome(g, 180, b - 2, 62, { tint: '#d8ffe0', lit: 'rgba(190,255,170,A)', h: 0.8, inner: (gg) => {
    gg.fillStyle = K.lin(gg, 0, b - 20, 0, b, [[0, '#7ab850'], [1, '#2f6a30']]); gg.beginPath(); gg.ellipse(180, b + 4, 70, 20, 0, 0, 7); gg.fill();
    for (const [x, h, k] of [[134, 26, 'round'], [150, 18, 'round'], [222, 30, 'round'], [236, 18, 'pine']]) K.tree(gg, r, x, b - 8, h, k, '#3a8a40', '#d8f090');
    K.beast(gg, r, 172, b - 4, 22, '#e8dcc8', { fat: 0.42, neck: 0.3, graze: true }); K.beast(gg, r, 200, b - 6, 16, '#8a5a34', { fat: 0.42, neck: 0.32, dir: -1 });
    for (const x of [160, 180, 200]) { K.line(gg, [[x, b - 52], [x, b - 44]], '#a8b0a8', 0.6); K.glow(gg, x, b - 43, 9, 'rgba(255,250,210,A)', 0.9); }
  } });
  K.figure(g, 120, 166, 22, '#e8e0d0', { visor: '#90f0a0' }); K.rover(g, 252, 168, 30, '#d8d4c4'); K.rocks(g, r, 10, 152, H, '#2a261e', '#f0e0a0');
};
