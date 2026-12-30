// Supported Research -- a funded field season on the polar ice: under the aurora the drill tripod brings up a core
// that glows blue in the work lights, the team reads it on the spot, and the supply shuttle is in with the new crates.
import * as K from '../kit.js';
const { W, H } = K;

export default (g, r) => {
  K.backdrop(g, r, 'ice', { hy: 0.64, stars: 60 });
  for (let i = 0; i < 4; i++) { const pts = []; for (let x = -10; x <= W + 10; x += 30) pts.push([x, 26 + i * 9 + Math.sin(x * 0.02 + i * 1.7) * 12]); g.save(); g.globalCompositeOperation = 'lighter'; K.line(g, pts, `rgba(${i % 2 ? '110,255,190' : '150,170,255'},0.2)`, 12 - i * 2, true); g.restore(); }
  K.ridge(g, r, 0.62, 16, '#7fa6c8', { lit: '#ffffff', rough: 1.3, depth: 30 });
  const hy = K.ground(g, r, 0.72, '#cfe2f0', { far: false, lit: '#ffffff', amp2: 3 });
  // camp: habitat, mast, lit tent dome
  K.hab(g, 30, hy + 8, 64, 15, '#e0863a', { win: 'rgba(255,240,190,0.95)' }); K.mast(g, 102, hy + 6, 44, '#6a7482'); K.dome(g, 300, hy + 8, 22, { tint: '#ffe8b0', lit: 'rgba(255,220,150,A)' });
  // the shuttle and its crates
  K.shuttle(g, 266, hy - 6, 60, -0.05, '#eceef2'); for (const [x, y, c] of [[236, hy + 22, '#e0863a'], [250, hy + 22, '#3a8ad0'], [243, hy + 12, '#d8dce4']]) { g.fillStyle = K.lin(g, x, 0, x + 12, 0, [[0, K.mix(c, '#ffffff', 0.3)], [1, K.mix(c, '#000000', 0.4)]]); g.fillRect(x, y - 10, 12, 10); }
  // the drill: a tripod, the winch head, the core coming up out of the hole in its own light
  for (const x of [146, 180, 214]) K.line(g, [[x, hy + 34], [180, 44]], x === 146 ? '#e8ecf0' : '#8a94a0', 2.4);
  g.fillStyle = '#e0863a'; g.fillRect(172, 38, 16, 12); K.glow(g, 180, 54, 16, 'rgba(255,240,200,A)', 0.9);
  K.poly(g, [[180, 54], [160, hy + 34], [200, hy + 34]], 'rgba(220,240,255,0.16)');
  K.disc(g, 180, hy + 34, 14, '#16304a', 4);
  K.glow(g, 180, 104, 40, 'rgba(120,220,255,A)', 0.7); K.beam(g, 180, hy + 32, 180, 64, '130,225,255', 4.5, 0.95);
  for (let i = 0; i < 8; i++) K.line(g, [[176, 70 + i * 10], [184, 70 + i * 10]], 'rgba(20,60,100,0.6)', 0.8);   // the layers in the core
  // the team
  K.figure(g, 142, hy + 40, 40, '#e8e4dc', { arm: true, visor: '#7fe0ff' }); K.figure(g, 222, hy + 42, 42, '#e0863a', { dir: -1, visor: '#7fe0ff' });
  K.screen(g, r, 196, hy + 8, 16, 11, 'chart', '120,240,255'); K.snow(g, r, 50);
};
