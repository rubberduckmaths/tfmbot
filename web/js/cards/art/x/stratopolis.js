// Stratopolis -- a whole city afloat in the stratosphere of Venus at dusk: towers under a wide glass dome on a
// lens-shaped hull, hung beneath its ring of lifting cells, ferries coming in over the darkening cloud sea.
import * as K from '../kit.js';
const { W, H } = K;

export default (g, r) => {
  K.sky(g, [[0, '#1c1c3c'], [0.38, '#6a4466'], [0.66, '#e08a5c'], [0.8, '#f8cf86'], [1, '#8a5430']], 0, null);
  K.stars(g, r, 40, 0.6, 0.3); K.sun(g, 66, 128, 6, '255,220,160', 0.9);
  for (let i = 0; i < 7; i++) K.billow(g, r, i * 60 + r() * 30, 142 + r() * 8, 120, 20, '#ffe0a4', 0.5, 7);        // the cloud sea, lit from the left
  for (let i = 0; i < 6; i++) K.billow(g, r, i * 72 + r() * 30, 168 + r() * 8, 130, 22, '#7a4a34', 0.6, 7);
  // lifting cells behind the city, then the hull: a lens with a keel, rows of ports along it
  for (const [x, y, s] of [[112, 62, 20], [150, 44, 23], [212, 42, 24], [252, 60, 20]]) { K.line(g, [[x, y + s], [180 + (x - 180) * 0.7, 100]], 'rgba(30,24,40,0.7)', 0.6); K.disc(g, x, y, s, K.rad(g, x - s * 0.4, y - s * 0.4, 1, x, y, s, [[0, '#fff0d0'], [0.55, '#d89a70'], [1, '#4a2c48']]), s * 0.86); }
  K.poly(g, [[84, 104], [276, 104], [214, 126], [186, 142], [174, 142], [146, 126]], K.lin(g, 84, 0, 276, 0, [[0, '#f0c8a0'], [0.35, '#8a6a78'], [1, '#2a2038']]));
  K.disc(g, 180, 104, 98, K.lin(g, 82, 0, 278, 0, [[0, '#ffe2b8'], [0.4, '#a08090'], [1, '#3a2c48']]), 9);
  K.lights(g, r, 100, 260, 109, 46, '255,214,150', 3); K.lights(g, r, 150, 210, 124, 16, '255,214,150', 6); K.glow(g, 180, 142, 8, 'rgba(255,90,60,A)', 0.9);
  // the towers under the dome
  for (let i = 0; i < 11; i++) { const x = 112 + i * 12.4, h = 14 + (1 - Math.abs(i - 5) / 6) * 34 * (0.6 + r() * 0.5); K.tower(g, r, x, 102, 8 + r() * 4, h, { round: i % 3 === 0, col: '#30284a', dens: 0.6, lit: '#ffb080' }); }
  K.tower(g, r, 173, 102, 14, 56, { spire: 12, col: '#3a3054', dens: 0.7 });
  K.dome(g, 180, 102, 86, { h: 0.84, tint: '#ffd8b0', lit: 'rgba(255,200,140,A)' });
  K.blimp(g, 300, 86, 36, '#e8d8c0'); K.blimp(g, 48, 70, 22, '#c8b0a8'); K.shuttle(g, 290, 122, 18, Math.PI + 0.1, '#e8e0d8', { flame: 5 });
};
