// Venus Soils -- the first true soil on Venus: down at ground level, a seedling stands in dark, seeded earth laid
// over the bare orange rock, more shoots along the furrows, the spreader working on toward the horizon.
import * as K from '../kit.js';
const { W, H } = K;

// a leaf from (x, y) out along angle a, length L
function leaf(g, x, y, a, L, col) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = K.lin(g, 0, -L * 0.2, 0, L * 0.2, [[0, K.mix(col, '#f4ffb0', 0.5)], [1, K.mix(col, '#0a2a10', 0.45)]]); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.45, -L * 0.34, L, 0); g.quadraticCurveTo(L * 0.45, L * 0.3, 0, 0); g.fill(); K.line(g, [[0, 0], [L * 0.9, 0]], 'rgba(230,255,190,0.6)', 0.6); g.restore(); }
function sprout(g, x, y, s) { K.line(g, [[x, y], [x + s * 0.06, y - s * 0.5], [x, y - s]], '#7ab04a', Math.max(0.8, s * 0.07), true); leaf(g, x, y - s, -0.5, s * 0.75, '#5aa838'); leaf(g, x, y - s, Math.PI + 0.45, s * 0.7, '#4a9a34'); leaf(g, x, y - s, -1.5, s * 0.34, '#8ad050'); }

export default (g, r) => {
  K.sky(g, [[0, '#4a3418'], [0.3, '#a8842e'], [0.52, '#e8d488'], [1, '#c8a050']], 0.5, '#fff0b0');
  K.sun(g, 112, 52, 9, '255,244,200', 0.55);
  K.ridge(g, r, 0.5, 16, '#b0703a', { lit: '#ffe0a0', rough: 1.2, depth: 30 }); K.mesa(g, r, 290, 96, 70, 30, '#9a5a30', '#ffd890');
  g.fillStyle = K.lin(g, 0, 92, 0, 110, [[0, '#c87a3c'], [1, '#8a4a24']]); g.fillRect(0, 92, W, 20);        // bare rock still, far off
  g.fillStyle = K.lin(g, 0, 104, 0, H, [[0, '#4a3020'], [0.5, '#2c1c14'], [1, '#150d0a']]); K.poly(g, [[-10, 110], [120, 103], [W + 10, 106], [W + 10, H], [-10, H]], g.fillStyle);
  for (let i = 0; i <= 12; i++) { const xb = -220 + 800 * i / 12; K.line(g, [[180 + (xb - 180) * 0.1, 105], [xb, H]], i % 2 ? 'rgba(96,66,44,0.8)' : 'rgba(12,8,6,0.6)', 2.5); }
  // the spreader, far up the field, dark soil pouring from its boom, dust behind
  K.billow(g, r, 262, 100, 44, 12, '#e8c888', 0.5, 6); K.rover(g, 236, 108, 26, '#e0d8c8', { glass: 'rgba(160,240,220,0.9)' }); K.line(g, [[224, 96], [206, 94], [204, 104]], '#b0a898', 1.4); K.poly(g, [[201, 104], [207, 104], [211, 110], [197, 110]], '#2a1a12');
  for (let i = 0; i < 26; i++) { const t = r(), y = 112 + t * 54; sprout(g, 180 + (r() - 0.5) * (120 + t * 420), y, 3 + t * 9); }
  for (let i = 0; i < 50; i++) K.disc(g, r() * W, 120 + r() * 60, 0.5 + r() * 0.8, `rgba(120,240,200,${0.25 + r() * 0.5})`);   // the microbes that make it soil
  // the seedling: a mound, a pale stem, two broad leaves to the light
  K.blob(g, r, 180, 166, 46, 12, '#20140e', 0.15, 12); K.blob(g, r, 172, 161, 26, 5, 'rgba(110,76,50,0.7)', 0.2, 9);
  K.glow(g, 176, 96, 60, 'rgba(255,250,200,A)', 0.25); sprout(g, 180, 162, 64);
};
