// Wildlife Dome -- inside the reserve: a stag and his hind among the trees by the pond, birds overhead, and beyond
// the glass ribs of the dome the red mesas the place was won from.
import * as K from '../kit.js';
const { W, H } = K;

export default (g, r) => {
  K.backdrop(g, r, 'mars', { hy: 0.56 }); K.sun(g, 250, 30, 6, '255,236,200', 0.8); K.mesa(g, r, 84, 108, 96, 42, '#8a4630'); K.mesa(g, r, 262, 108, 120, 54, '#7e4030'); K.ridge(g, r, 0.6, 5, '#8a4a30', { lit: '#ffd0a0' });
  // the glass: a cool tint, the ribs fanning from the crown, lighter rings across
  g.fillStyle = K.lin(g, 0, 0, 0, 120, [[0, 'rgba(150,215,255,0.38)'], [1, 'rgba(210,240,255,0.12)']]); g.fillRect(0, 0, W, 120);
  for (let i = -4; i <= 4; i++) { g.strokeStyle = 'rgba(244,250,255,0.7)'; g.lineWidth = 2.2 - Math.abs(i) * 0.15; g.beginPath(); g.moveTo(180 + i * 12, -6); g.quadraticCurveTo(180 + i * 48, 30, 180 + i * 62, 124); g.stroke(); }
  g.strokeStyle = 'rgba(240,250,255,0.3)'; g.lineWidth = 0.8; for (let j = 1; j < 4; j++) { g.beginPath(); g.moveTo(-10, j * j * 9 + 8); g.quadraticCurveTo(180, j * j * 9 - 14 + j * 3, 370, j * j * 9 + 8); g.stroke(); }
  K.poly(g, [[110, 0], [150, 0], [90, 120], [20, 120]], 'rgba(255,255,255,0.10)');                              // a sheen on the panes
  // the reserve: meadow, pond, trees left and right
  K.ridge(g, r, 0.66, 5, '#4f8a3c', { lit: '#f0ffb0', rough: 0.5, depth: 70 });
  K.disc(g, 270, 152, 60, K.lin(g, 0, 143, 0, 161, [[0, '#a8d0e4'], [1, '#3a7aa8']]), 9); K.disc(g, 262, 150, 40, 'rgba(240,250,255,0.4)', 3);
  K.forest(g, r, 122, 9, 44, 'round', '#2f7a38', 0, 100); K.forest(g, r, 122, 7, 40, 'pine', '#2a6a3a', 270, 360); K.tree(g, r, 38, 150, 80, 'round', '#3a8a3c');
  K.grass(g, r, 124, H, 240, '#6aa83a');
  for (let i = 0; i < 14; i++) K.disc(g, r() * W, 130 + r() * 46, 1.2, i % 2 ? '#fff0a0' : '#ffb0d0');           // flowers
  // the deer, the birds, a butterfly
  K.beast(g, r, 252, 141, 30, '#b88a5c', { kind: 'deer', dir: -1, graze: true });
  K.beast(g, r, 184, 166, 80, '#a0683a', { kind: 'stag', neck: 0.75, fat: 0.36, legs: 1.1, head: 0.14 });
  K.grass(g, r, 158, H, 60, '#7ab848');
  K.bird(g, 128, 30, 30, '#f4f4f0', 0.7); K.bird(g, 92, 60, 20, '#e8e8e4', -0.3, { dir: -1 }); K.flock(g, r, 290, 44, 5, 4, 'rgba(250,250,250,0.9)');
  K.bug(g, 104, 128, 9, 'butterfly', '#f0a030', 0.3);
};
