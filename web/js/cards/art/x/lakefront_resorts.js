// Lakefront Resorts -- a terraced white hotel on the shore of a Martian crater lake in the late afternoon: palms and
// parasols on the beach, a jetty, sailing boats, the red crater wall across the blue water.
import * as K from '../kit.js';
const { W, H } = K;

function boat(g, x, y, s, col = '#ffffff') { K.poly(g, [[x - s * 0.5, y], [x + s * 0.5, y], [x + s * 0.34, y + s * 0.16], [x - s * 0.36, y + s * 0.16]], '#3a3040'); K.line(g, [[x, y], [x, y - s]], '#d8d8d8', 0.6); K.poly(g, [[x + 1, y - s], [x + s * 0.46, y - s * 0.1], [x + 1, y - s * 0.1]], col); K.poly(g, [[x - 1, y - s * 0.85], [x - s * 0.34, y - s * 0.1], [x - 1, y - s * 0.1]], K.mix(col, '#806080', 0.3)); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x - s * 0.3, y + s * 0.2, s * 0.6, s * 0.5); }

export default (g, r) => {
  K.sky(g, [[0, '#2f66b0'], [0.45, '#8fc0e4'], [0.62, '#ffe6c8'], [1, '#ffd0a0']], 0.56, '#fff4e0');
  K.clouds(g, r, 30, 5, '#ffffff', 0.55); K.sun(g, 300, 50, 8, '255,244,214', 0.9);
  K.ridge(g, r, 0.54, 16, '#b8684a', { lit: '#ffd8b0', rough: 1.3, depth: 28 });           // the far crater wall, still red
  K.ridge(g, r, 0.6, 5, '#4a8a4a', { lit: '#e8f0a0', rough: 0.6, depth: 14 });
  K.water(g, r, 108, H, '#2a78b8', { lx: 300, n: 90, sky: '#d8ecff', glint: '255,250,230' });
  // the spit the hotel stands on, and its beach
  K.blob(g, r, 170, 124, 128, 9, '#e8d0a0', 0.1, 14); K.blob(g, r, 150, 119, 96, 5, '#5a9a4a', 0.12, 12);
  // the hotel: five stepped terraces, each a white deck with a band of glass, a glass crown; lower wings either side
  for (const [x, w, h] of [[84, 44, 16], [208, 50, 13]]) { K.block(g, r, x, 118, w, h, '#f4ece0', { lit: '#ffffff', roof: 'arc', win: 0.7, winCol: '255,200,120' }); }
  for (let i = 0; i < 5; i++) { const w = 92 - i * 15, x = 170 - w / 2 - i * 3, y = 118 - i * 12;
    g.fillStyle = K.lin(g, x, 0, x + w, 0, [[0, '#ffffff'], [0.5, '#ece2d4'], [1, '#a89aa0']]); g.beginPath(); g.roundRect(x, y - 12, w, 12, [6, 6, 0, 0]); g.fill();
    g.fillStyle = K.lin(g, x, 0, x + w, 0, [[0, '#8fd0f0'], [1, '#2a5a8a']]); g.fillRect(x + 3, y - 8.5, w - 6, 4.5);
    for (let k = 0; k < w / 7; k++) if (r() < 0.45) { g.fillStyle = 'rgba(255,214,140,0.95)'; g.fillRect(x + 4 + k * 6.6, y - 8.5, 3, 4.5); }
    g.fillStyle = 'rgba(70,150,70,0.9)'; for (let k = 0; k < 3; k++) g.fillRect(x + w - 10 + k * 3, y - 14, 2, 2.5); }
  K.dome(g, 158, 58, 13, { tint: '#d8f4ff', h: 0.9 });
  for (const [x, h] of [[66, 22], [108, 26], [226, 24], [262, 20], [282, 26], [46, 18]]) K.tree(g, r, x, 122, h, 'palm', '#2f7a3a');
  for (const [x, c] of [[122, '#e84a5a'], [136, '#f0c030'], [200, '#30b0c0'], [246, '#e84a5a'], [150, '#30b0c0']]) { K.line(g, [[x, 126], [x, 120]], '#f4f4f4', 0.6); g.fillStyle = c; g.beginPath(); g.ellipse(x, 120.5, 5, 3, 0, Math.PI, 0); g.fill(); }
  // the jetty out toward us, with lamps, and the boats
  K.poly(g, [[176, 128], [184, 128], [206, 168], [186, 168]], K.lin(g, 0, 128, 0, 168, [[0, '#c8a880'], [1, '#6a4a34']]));
  for (let i = 0; i < 4; i++) { const t = i / 3, x = 185 + t * 22, y = 130 + t * 36; K.line(g, [[x, y], [x, y - 5 - t * 4]], '#3a3040', 0.8); K.glow(g, x, y - 6 - t * 4, 5 + t * 3, 'rgba(255,230,160,A)', 0.9); }
  K.people(g, r, 190, 150, 2, 10, '#2a2030', 0.6);
  boat(g, 96, 144, 26); boat(g, 262, 136, 17, '#ffe8c0'); boat(g, 60, 128, 9, '#ffd0d0'); boat(g, 308, 126, 8);
};
