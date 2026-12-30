// Luna Metropolis -- the great city of the Moon: towers and domes packed into a crater floor under hard sunlight, the
// blue Earth standing over it in a black sky, a crater rim in the foreground.
import * as K from '../kit.js';

export default (g, r) => {
  K.backdrop(g, r, 'space', { stars: 130, starY: 0.6 });
  K.planet(g, r, 104, 44, 30, 'earth', { light: [0.8, -0.4], night: 0.85 });
  K.ridge(g, r, 0.58, 16, '#6a6c74', { lit: '#ffffff', rough: 1.5, depth: 36, rim: 'rgba(255,255,255,0.5)' });      // the far crater wall
  const base = 132; g.fillStyle = K.lin(g, 0, 110, 0, 180, [[0, '#8a8c94'], [1, '#3a3c44']]); g.fillRect(0, base - 6, 360, 60);
  K.glow(g, 190, 120, 130, 'rgba(150,200,255,A)', 0.28);
  for (let i = 0; i < 22; i++) {                                                                 // the skyline, tallest in the middle
    const x = 66 + i * 11 + r() * 5, k = 1 - Math.abs(i - 11) / 13, h = 14 + r() * 26 + k * k * 52;
    K.tower(g, r, x, base, 7 + r() * 6, h, { col: '#3a3e4c', lit: '#ffffff', win: '190,225,255', dens: 0.55, round: r() < 0.25, spire: r() < 0.3 ? 5 + r() * 8 : 0 });
  }
  K.tower(g, r, 180, base, 16, 102, { col: '#444a5c', lit: '#ffffff', win: '210,235,255', dens: 0.65, spire: 14 }); K.glow(g, 188, 14, 7, 'rgba(255,90,70,A)', 0.9);
  K.dome(g, 128, base, 34, { h: 0.55, tint: '#bfe6ff', lit: 'rgba(170,220,255,A)' }); K.dome(g, 246, base, 26, { h: 0.6, tint: '#bfe6ff', lit: 'rgba(170,255,210,A)' });
  for (let i = 0; i < 5; i++) K.tree(g, r, 232 + i * 7, base, 7, 'round', '#3a9a5a');
  K.train(g, 0, 360, base + 6, 96, 56, '#eef2f8'); K.lights(g, r, 50, 310, base + 2, 70, '200,230,255', 5);
  K.ridge(g, r, 0.86, 9, '#55575f', { lit: '#ffffff', rough: 1.2, rim: 'rgba(255,255,255,0.6)', depth: 30 });        // the near rim
  K.crater(g, 84, 166, 26, '#4a4c54', '#ffffff'); K.crater(g, 290, 172, 18, '#4a4c54', '#ffffff'); K.rocks(g, r, 10, 158, 180, '#3a3c44', '#ffffff');
  K.shuttle(g, 276, 58, 24, Math.PI + 0.35, '#e8eaee', { flame: 7 });
};
