// Deuterium Export -- the separation plant: a floating rig with cold blue-lit storage spheres, and a tanker lifting
// off its pad for orbit on a column of fire, up out of the evening clouds toward the stars.
import * as K from '../kit.js';

export default (g, r) => {
  K.sky(g, [[0, '#06081a'], [0.35, '#2a2440'], [0.62, '#8a4a38'], [0.82, '#e8a048'], [1, '#7a4420']], 0, null);
  K.stars(g, r, 60, 0.8, 0.36);
  for (let i = 0; i < 9; i++) K.billow(g, r, i * 46 + r() * 20, 158 + r() * 12, 110, 26, i % 2 ? '#f0b060' : '#6a3a20', 0.6, 7);
  K.planet(g, r, 300, 28, 3, 'earth', { light: [-1, 0.2] });           // where it is going
  // the exhaust column and the tanker on top of it
  for (let i = 0; i < 9; i++) K.billow(g, r, 150 + (r() - 0.5) * (8 + i * 5), 128 - i * 6, 20 + i * 4, 16, '#ffe2b8', 0.5 - i * 0.03, 5);
  K.glow(g, 150, 84, 46, 'rgba(255,190,110,A)', 0.8);
  K.rocket(g, r, 150, 44, 68, -Math.PI / 2, { flame: 52, col: '#e8eaf0', fin: '#2a3a6a' });
  for (const y of [34, 46]) { g.fillStyle = 'rgba(110,220,255,0.95)'; g.fillRect(144.6, y, 10.8, 3); } K.glow(g, 150, 42, 16, 'rgba(110,220,255,A)', 0.5);
  // the rig: a deck on a lift hull, the pad on the left, the column still and the spheres on the right
  K.poly(g, [[66, 132], [300, 132], [282, 146], [200, 156], [90, 146]], K.lin(g, 66, 0, 300, 0, [[0, '#8a7a78'], [0.4, '#4a4048'], [1, '#18141e']]));
  for (const x of [110, 180, 250]) K.glow(g, x, 150, 12, 'rgba(110,200,255,A)', 0.7);
  g.fillStyle = '#b0a8a4'; g.fillRect(64, 130, 238, 2.6); g.fillStyle = 'rgba(255,214,150,0.9)'; for (let x = 96; x < 280; x += 7) if (r() < 0.7) g.fillRect(x, 137, 2.4, 1.4);
  K.mast(g, 118, 130, 46, '#8a8690', { beacon: '110,220,255' }); K.crane(g, 96, 130, 34, 22, '#9a9498');
  K.tank(g, 196, 130, 13, 60, '#8a909c', { mark: 'rgba(110,220,255,0.9)' }); K.tank(g, 211, 130, 9, 42, '#7a808c', { mark: 'rgba(110,220,255,0.9)' });
  K.line(g, [[202, 72], [202, 62]], '#9aa0a8', 1.4); K.billow(g, r, 208, 56, 18, 10, '#d8f0ff', 0.4, 4);       // the column venting cold
  for (const [x, w] of [[226, 30], [256, 26], [280, 20]]) { K.glow(g, x + w / 2, 130 - w * 0.55, w * 0.9, 'rgba(110,220,255,A)', 0.55); K.tank(g, x, 130, w, w, '#bfe6f4', { ball: true }); g.strokeStyle = 'rgba(110,230,255,0.9)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x + w / 2, 130 - w * 0.55, w * 0.48, w * 0.12, 0, 0, Math.PI); g.stroke(); }
  K.pipe(g, 204, 290, 130, 2.4, '#a8b0b8'); K.people(g, r, 80, 131, 3, 7, '#141018', 0.8);
};
