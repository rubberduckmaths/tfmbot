// Ishtar Mining -- on the Ishtar highlands of Venus, under a low orange sky, an armoured bucket-wheel digger eats into
// a cliff veined with metal; the ground is hot enough to glow in its cracks, and a hauler waits for the load.
import * as K from '../kit.js';

export default (g, r) => {
  K.sky(g, [[0, '#742c10'], [0.35, '#b85a1c'], [0.62, '#f09a34'], [1, '#ffd880']], 0.56, '#ffc060');
  for (let i = 0; i < 5; i++) K.billow(g, r, 20 + i * 80, 14 + r() * 14, 130, 22, '#3a140a', 0.38, 7);         // the cloud roof
  K.lightning(g, r, 92, 24, 84, '255,226,180');
  K.ridge(g, r, 0.52, 24, '#7a2c16', { lit: '#ffb060', rough: 1.4, depth: 50 });
  K.poly(g, [[204, 180], [214, 104], [232, 66], [258, 46], [296, 40], [372, 34], [372, 180]], K.lin(g, 204, 0, 360, 0, [[0, '#c8683a'], [0.25, '#7a3018'], [1, '#2a100a']]));   // the cliff being cut
  for (let i = 0; i < 5; i++) K.line(g, [[216 + i * 4, 100 - i * 2], [250 + i * 22, 62 + i * 9 + r() * 6], [300 + i * 14, 52 + i * 20]], 'rgba(30,10,6,0.35)', 2 + r() * 2, true);   // ledges
  for (let i = 0; i < 16; i++) {                                                                // veins of pale metal in the rock
    const x = 226 + r() * 90, y = 58 + r() * 100, l = 8 + r() * 18, a = 0.5 + r() * 0.6;
    K.line(g, [[x, y], [x + Math.cos(a) * l * 0.5 + 3, y + Math.sin(a) * l * 0.5 - 2], [x + Math.cos(a) * l, y + Math.sin(a) * l]], `rgba(170,215,235,${0.4 + r() * 0.5})`, 0.8 + r() * 1.2, true);
    if (r() < 0.4) K.glow(g, x, y, 5, 'rgba(210,240,255,A)', 0.7);
  }
  K.ridge(g, r, 0.8, 5, '#4a1a0e', { lit: '#ff9a48', rim: 'rgba(255,180,100,0.55)', rough: 0.6, depth: 40 });
  for (let i = 0; i < 8; i++) { const x = 10 + r() * 320, y = 152 + r() * 24, pts = [[x, y], [x + 12 + r() * 14, y + (r() - 0.5) * 6], [x + 34 + r() * 20, y + (r() - 0.5) * 8]]; K.line(g, pts, 'rgba(255,120,30,0.35)', 3, true); K.line(g, pts, 'rgba(255,230,140,0.9)', 0.8, true); }   // glowing cracks
  K.rover(g, 58, 152, 46, '#8a8478', { glass: 'rgba(255,170,80,0.9)' }); 
  // the digger: tracks, a stepped armoured body, a slit of cab light, the boom and its toothed wheel
  K.digger(g, 138, 158, 84, 220, 90, '#d8a020');
  K.disc(g, 220, 90, 21, '#2a2018'); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.2, c = Math.cos, s = Math.sin; K.poly(g, [[220 + c(a) * 19, 90 + s(a) * 19], [220 + c(a + 0.3) * 29, 90 + s(a + 0.3) * 29], [220 + c(a + 0.55) * 19, 90 + s(a + 0.55) * 19]], i % 2 ? '#e8b040' : '#b07a1c'); K.line(g, [[220, 90], [220 + c(a) * 19, 90 + s(a) * 19]], 'rgba(220,160,50,0.7)', 1); }
  K.disc(g, 220, 90, 6, '#f0c050'); K.sparks(g, r, 242, 96, 22, 34, '255,226,160'); K.billow(g, r, 244, 118, 44, 34, '#e0a878', 0.45, 7);
  K.glow(g, 156, 114, 16, 'rgba(255,240,200,A)', 0.8); K.haze(g, 110, 180, '#ff8030', 0.14);
};
