// Venusian Plants -- plants made for Venus's dim, heavy air: black-violet fronds to drink what light gets through,
// and amber gas bladders that hold the stalks up; a grove of them at twilight, spores drifting.
import * as K from '../kit.js';
const { W, H } = K;

// one plant: a curving stalk from (x, base) of height h leaning by lean, fronds down its length, bladders near the top
function plant(g, r, x, base, h, lean, col, a = 1) {
  const P = (t) => [x + lean * t * t, base - h * t];
  K.line(g, [P(0), P(0.35), P(0.7), P(1)], K.rgba(K.hexMix(col, '#000000', 0.4), a), Math.max(1, h * 0.035), true);
  for (let i = 1; i <= 6; i++) for (const d of [-1, 1]) {
    const [px, py] = P(0.18 + i * 0.12), L = h * (0.3 - i * 0.022), ang = d * (0.5 + i * 0.05) - Math.PI / 2 + d * 0.9;
    g.save(); g.translate(px, py); g.rotate(ang); g.fillStyle = K.lin(g, 0, -L * 0.12, 0, L * 0.12, [[0, K.mix(col, '#ff90c0', 0.3, a)], [1, K.mix(col, '#080010', 0.5, a)]]);
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.5, -L * 0.3, L, L * 0.12); g.quadraticCurveTo(L * 0.45, L * 0.14, 0, 0); g.fill(); g.restore();
  }
  for (const [t, k, dx] of [[1, 0.1, 0], [0.86, 0.065, -0.07], [0.78, 0.055, 0.08]]) { const [px, py] = P(t), s = h * k, bx = px + dx * h;
    K.line(g, [[px, py], [bx, py - s * 0.4]], K.rgba('#2a1420', a), 1); K.glow(g, bx, py - s, s * 2.6, 'rgba(255,190,90,A)', 0.4 * a);
    K.disc(g, bx, py - s, s, K.rad(g, bx - s * 0.3, py - s * 1.4, 0.5, bx, py - s, s, [[0, K.rgba('#fff4c0', a)], [0.5, K.rgba('#f0a030', a)], [1, K.rgba('#8a3410', a)]]), s * 1.2); }
}

export default (g, r) => {
  K.sky(g, [[0, '#1c1430'], [0.45, '#6a3c5a'], [0.72, '#e08a5a'], [1, '#f8d890']], 0.7, '#ffc890');
  K.sun(g, 250, 118, 9, '255,220,170', 0.7);
  K.ridge(g, r, 0.68, 14, '#5a3048', { lit: '#ffb080', rough: 1.1, depth: 30 });
  for (let i = 0; i < 9; i++) plant(g, r, 20 + i * 42 + r() * 14, 128 + r() * 4, 34 + r() * 26, (r() - 0.5) * 16, '#4a2a5a', 0.6);
  K.haze(g, 80, 132, '#f0a070', 0.35);
  g.fillStyle = K.lin(g, 0, 128, 0, H, [[0, '#4a2a34'], [1, '#12080e']]); K.poly(g, [[0, 132], [120, 128], [260, 131], [W, 127], [W, H], [0, H]], g.fillStyle);
  K.water(g, r, 150, 162, '#5a2c40', { lx: 250, n: 24, sky: '#ffb080' });                // a still pool catching the sun
  K.poly(g, [[0, 158], [130, 154], [240, 160], [W, 156], [W, H], [0, H]], '#160a12');
  for (const [x, b, h, l] of [[84, 160, 78, -12], [286, 160, 88, 14], [130, 166, 54, 8], [244, 168, 46, -8]]) plant(g, r, x, b, h, l, '#3c1e52');
  plant(g, r, 180, 176, 142, 10, '#5a2a78');
  K.sparks(g, r, 180, 80, 130, 46, '255,214,150');
};
