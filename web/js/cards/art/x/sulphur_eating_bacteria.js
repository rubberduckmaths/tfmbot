// Sulphur-Eating Bacteria -- very close in: fat violet rod bacteria crawl over a cluster of yellow sulphur crystals
// and eat pits into them, each cell packed with the bright sulphur grains it has swallowed.
import * as K from '../kit.js';
const { W, H } = K;

// a faceted crystal: a lit left face, a dark right face, a pale top
function crystal(g, x, base, w, h, lean) {
  const tx = x + lean, ty = base - h;
  K.poly(g, [[x - w / 2, base], [tx - w * 0.3, ty + w * 0.3], [tx, ty], [x, base]], K.lin(g, 0, ty, 0, base, [[0, '#fff6a0'], [1, '#c89a10']]));
  K.poly(g, [[x, base], [tx, ty], [tx + w * 0.34, ty + w * 0.36], [x + w / 2, base]], K.lin(g, 0, ty, 0, base, [[0, '#d8a818'], [1, '#5a3c04']]));
  K.line(g, [[x, base], [tx, ty]], 'rgba(255,255,220,0.7)', 0.8);
}
// a bacterium: a translucent capsule with sulphur grains inside and trailing flagella
function germ(g, r, x, y, L, rot, col) {
  g.save(); g.translate(x, y); g.rotate(rot);
  for (const k of [-0.5, 0, 0.5]) K.line(g, [[-L / 2, k * 4], [-L * 0.75, k * 10 + 4], [-L, k * 14 - 3], [-L * 1.25, k * 18 + 3]], K.rgba(col, 0.55), 0.8, true);
  K.glow(g, 0, 0, L * 0.7, 'rgba(220,150,255,A)', 0.25);
  g.fillStyle = K.lin(g, 0, -L * 0.2, 0, L * 0.2, [[0, K.mix(col, '#ffffff', 0.55, 0.85)], [0.5, K.rgba(col, 0.7)], [1, K.mix(col, '#100020', 0.5, 0.85)]]);
  g.beginPath(); g.roundRect(-L / 2, -L * 0.19, L, L * 0.38, L * 0.19); g.fill(); g.strokeStyle = K.mix(col, '#ffffff', 0.6, 0.9); g.lineWidth = 0.8; g.stroke();
  for (let i = 0; i < 7; i++) K.disc(g, -L * 0.36 + i * L * 0.12, (r() - 0.5) * L * 0.16, L * (0.035 + r() * 0.03), 'rgba(255,236,110,0.95)');
  g.restore();
}

export default (g, r) => {
  g.fillStyle = K.rad(g, 180, 96, 10, 180, 96, 220, [[0, '#4a3a14'], [0.6, '#1c1608'], [1, '#080604']]); g.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) K.glow(g, r() * W, r() * H, 8 + r() * 16, 'rgba(255,220,110,A)', 0.07 + r() * 0.08);     // out-of-focus grains
  germ(g, r, 84, 50, 30, 0.5, '#7a4ac0'); germ(g, r, 296, 132, 26, -2.6, '#7a4ac0');
  K.glow(g, 180, 120, 110, 'rgba(255,224,90,A)', 0.3);
  for (const [x, w, h, l] of [[112, 30, 50, -12], [248, 34, 58, 14], [146, 40, 86, -8], [216, 42, 96, 8], [180, 50, 118, 0], [92, 22, 30, -8], [276, 22, 32, 10]]) crystal(g, x, 170, w, h, l);
  g.fillStyle = K.lin(g, 0, 160, 0, H, [[0, '#8a6a10'], [1, '#2a1e04']]); K.blob(g, r, 180, 180, 150, 16, g.fillStyle, 0.12, 14);
  for (const [x, y, s] of [[166, 104, 6], [200, 124, 5], [150, 136, 4], [226, 110, 4]]) K.disc(g, x, y, s, 'rgba(60,36,4,0.6)', s * 0.7);   // eaten pits
  germ(g, r, 186, 78, 54, -0.5, '#b060e0'); germ(g, r, 142, 116, 40, 0.9, '#9a58d8'); germ(g, r, 232, 132, 36, -1.0, '#c070e8'); germ(g, r, 206, 154, 28, 0.2, '#9a58d8');
};
