// Red Tourism Wave -- the untouched Mars the Reds kept is the sight of the system: a party of tourists in bright
// suits crowds the viewing rail under a great natural rock arch, their tour rover parked by, another shuttle of them landing.
import * as K from '../kit.js';
const { W, H } = K;

export default (g, r) => {
  K.sky(g, [[0, '#8a4a4c'], [0.5, '#e89a74'], [1, '#ffe6c0']], 0.6, '#fff0d0'); K.sun(g, 196, 92, 7, '255,240,206'); K.clouds(g, r, 40, 3, '#ffd8c0', 0.3);
  K.ridge(g, r, 0.58, 14, '#c88a6a', { lit: '#ffe0b8', rough: 0.6, depth: 30 }); K.mesa(g, r, 40, 116, 70, 26, '#b06a4c'); K.mesa(g, r, 330, 116, 60, 30, '#a86248');
  K.haze(g, 70, 122, '#ffe2c0', 0.5);
  const hy = K.ground(g, r, 0.74, '#9a4a2e', { far: false, lit: '#ffd0a0' });
  K.poly(g, [[150, hy], [236, hy], [300, H], [120, H]], K.lin(g, 0, hy, 0, H, [[0, 'rgba(255,230,180,0.45)'], [1, 'rgba(255,230,180,0)']]));   // sun through the arch
  // the arch: one weathered rock with a hole worn through it -- a thick near leg, a thin far one, a sagging span
  const outer = [[76, 142], [96, 116], [94, 96], [104, 72], [120, 44], [158, 30], [206, 22], [246, 38], [270, 64], [266, 84], [272, 100], [264, 124], [278, 142]];
  const inner = [[138, 142], [132, 114], [140, 84], [160, 60], [198, 50], [232, 60], [250, 86], [248, 116], [254, 142]];
  g.save(); g.beginPath(); K.curve(g, outer); g.closePath(); K.curve(g, inner); g.closePath(); g.clip('evenodd');
  g.fillStyle = K.lin(g, 70, 0, 290, 0, [[0, '#f0a070'], [0.3, '#b85434'], [0.62, '#7a3222'], [1, '#4a1c18']]); g.fillRect(60, 10, 240, 140);
  for (let i = 0; i < 13; i++) K.line(g, [[60, 30 + i * 9 + r() * 3], [180, 22 + i * 9.6 + r() * 4], [300, 32 + i * 9 + r() * 3]], i % 3 ? 'rgba(50,16,12,0.28)' : 'rgba(255,200,150,0.3)', 0.8 + r() * 2, true);   // strata
  for (let i = 0; i < 10; i++) { const x = 80 + r() * 200, y = 30 + r() * 90; K.line(g, [[x, y], [x + r() * 4 - 2, y + 8 + r() * 14]], 'rgba(40,12,10,0.3)', 0.6); }
  K.glow(g, 196, 92, 64, 'rgba(255,224,160,A)', 0.55); g.restore();
  g.strokeStyle = 'rgba(255,232,180,0.9)'; g.lineWidth = 1.4; g.beginPath(); K.curve(g, inner); g.stroke();
  g.strokeStyle = 'rgba(255,214,160,0.55)'; g.lineWidth = 1.1; g.beginPath(); K.curve(g, outer.slice(0, 6)); g.stroke();
  K.rocks(g, r, 7, hy + 4, hy + 14, '#6a2c1c');
  // the shuttle coming in, the tour rover, the rail and the tourists
  K.shuttle(g, 60, 44, 32, 0.35, '#f0f0f4', { flame: 8 });
  K.rover(g, 284, hy + 18, 52, '#f4f0e8', { glass: 'rgba(120,210,255,0.9)', dish: false });
  const suits = ['#f0c030', '#30b0c0', '#f06a90', '#f4f4f4', '#70c850', '#f08a30'];
  let fx = 0, fy = 0;
  for (let i = 0; i < 6; i++) { const x = 84 + i * 30 + r() * 6, b = hy + 34 + (i % 2) * 5, h = 34 + (i % 3) * 3; K.figure(g, x, b, h, suits[i], { dir: i < 3 ? 1 : -1, arm: i === 1 || i === 4, visor: '#40505a' }); if (i === 1) { fx = x + h * 0.34; fy = b - h * 0.97; } }
  K.line(g, [[62, hy + 20], [262, hy + 20]], '#e8ecf4', 1.6); K.line(g, [[62, hy + 27], [262, hy + 27]], '#b8bcc4', 1); for (let x = 62; x <= 262; x += 25) K.line(g, [[x, hy + 19], [x, hy + 36]], '#c8ccd4', 1.4);
  g.fillStyle = '#20242c'; g.fillRect(fx - 2.6, fy - 2, 5.2, 3.6); K.glow(g, fx + 1, fy - 1, 13, 'rgba(255,252,236,A)', 0.95); K.blast(g, r, fx + 1, fy - 1, 3.5, '255,250,230');                                                                   // a camera flash
};
