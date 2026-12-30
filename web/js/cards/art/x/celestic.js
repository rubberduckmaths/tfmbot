// Celestic -- the floater builders' sky dock: a lens-shaped platform high above the cloud deck, where the air goes
// blue, with a mooring spire and the company's white airships nosed in to it at every level.
import * as K from '../kit.js';

// a moored airship: white envelope with a blue band, nose toward the spire (d = side it lies on)
function moored(g, x, y, L, d) {
  K.blimp(g, x, y, L, '#eef0f4', { fins: false });
  g.fillStyle = 'rgba(40,110,200,0.85)'; g.beginPath(); g.ellipse(x, y, L * 0.5, L * 0.17, 0, d > 0 ? -0.45 : Math.PI - 0.45, d > 0 ? 0.45 : Math.PI + 0.45); g.fill();
  K.poly(g, [[x + d * L * 0.5, y], [x + d * L * 0.62, y - L * 0.12], [x + d * L * 0.42, y - L * 0.05]], '#2a6ac0');
  K.line(g, [[x - d * L * 0.5, y], [180, y]], 'rgba(220,230,255,0.7)', 0.7);
}

export default (g, r) => {
  K.sky(g, [[0, '#081028'], [0.42, '#35609a'], [0.7, '#bcd0d8'], [0.86, '#f4e2a4'], [1, '#d8a850']], 0, null);
  K.stars(g, r, 40, 0.7, 0.3);
  for (let i = 0; i < 9; i++) K.billow(g, r, i * 46 + r() * 20, 160 + (r() - 0.5) * 10, 110, 26, i % 3 ? '#fff0c0' : '#d8a860', 0.65, 7);
  // the spire: a tapering lattice tower with ring galleries, a beacon on top
  K.poly(g, [[173, 122], [177.5, 20], [182.5, 20], [187, 122]], K.lin(g, 173, 0, 187, 0, [[0, '#f4f6fa'], [0.4, '#a8b0c0'], [1, '#48506a']]));
  for (const y of [40, 62, 86, 108]) { K.disc(g, 180, y, 10 + (y - 40) * 0.06, '#586078', 2.4); K.disc(g, 180, y - 0.8, 10 + (y - 40) * 0.06, '#dfe4ec', 1.6); g.fillStyle = 'rgba(255,220,150,0.95)'; for (let x = 173; x < 188; x += 3) g.fillRect(x, y - 1, 1.4, 1); }
  K.line(g, [[180, 20], [180, 9]], '#d8dce4', 0.8); K.glow(g, 180, 9, 8, 'rgba(120,200,255,A)', 1);
  moored(g, 112, 40, 70, -1); moored(g, 252, 62, 84, 1); moored(g, 104, 86, 92, -1); moored(g, 262, 106, 60, 1);
  // the platform: a lens seen from just above, lights round its rim, the lift engines glowing underneath
  for (const x of [128, 180, 232]) K.glow(g, x, 139, 16, 'rgba(120,200,255,A)', 0.7);
  K.disc(g, 180, 131, 92, K.lin(g, 88, 0, 272, 0, [[0, '#c8d0dc'], [0.4, '#6a7890'], [1, '#262c44']]), 11);
  K.disc(g, 180, 126, 92, K.lin(g, 88, 0, 272, 0, [[0, '#ffffff'], [0.35, '#c4ccd8'], [1, '#5a647c']]), 9);
  K.disc(g, 180, 125, 60, 'rgba(40,60,100,0.35)', 5.5);
  for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI; g.fillStyle = `rgba(255,224,160,${0.6 + r() * 0.4})`; g.fillRect(180 + Math.cos(a) * 91, 130.5 + Math.sin(a) * 9.5, 1.5, 1.2); }
  for (const [x, w, h] of [[134, 9, 12], [148, 8, 18], [200, 9, 16], [214, 10, 11]]) K.tower(g, r, x, 127, w, h, { col: '#55607a', lit: '#ffffff', round: true, dens: 0.6 });
  K.shuttle(g, 60, 128, 16, -0.2, '#e8eaee', { flame: 5 });
};
