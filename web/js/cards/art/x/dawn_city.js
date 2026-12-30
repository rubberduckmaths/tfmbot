// Dawn City -- the city that rides the terminator: a broad platform of towers and a great dome, black against the
// sunrise breaking over the curve of the cloud tops, stars still out overhead, a shuttle climbing away to orbit.
import * as K from '../kit.js';

export default (g, r) => {
  K.sky(g, [[0, '#04051a'], [0.4, '#262a6c'], [0.62, '#a8487c'], [0.76, '#ff9a60'], [0.86, '#ffe4a0'], [1, '#6a3a4a']], 0, null);
  K.stars(g, r, 90, 0.9, 0.42);
  // the curve of the world: the cloud tops fall away either side, their edge lit by the coming sun
  K.sun(g, 232, 146, 9, '255,226,170'); K.glow(g, 232, 146, 150, 'rgba(255,170,110,A)', 0.4);
  K.disc(g, 180, 1040, 890, K.lin(g, 0, 150, 0, 180, [[0, '#f0a878'], [0.3, '#8a4868'], [1, '#2a1838']]));
  for (let i = 0; i < 9; i++) K.billow(g, r, i * 46 + r() * 20, 160 + Math.abs(i - 4) * 1.6 + r() * 6, 80, 12, i % 2 ? '#ffc890' : '#5a3058', 0.5, 6);
  g.strokeStyle = 'rgba(255,226,180,0.8)'; g.lineWidth = 1; g.beginPath(); g.arc(180, 1040, 890, -Math.PI / 2 - 0.2, -Math.PI / 2 + 0.2); g.stroke();
  // the platform: a shallow dish with a deep keel, the lift ring glowing under it
  K.glow(g, 180, 138, 60, 'rgba(255,150,110,A)', 0.5);
  K.poly(g, [[70, 112], [290, 112], [262, 126], [200, 134], [180, 150], [160, 134], [98, 126]], K.lin(g, 70, 0, 290, 0, [[0, '#2a2038'], [0.62, '#1a1428'], [0.75, '#6a3a40'], [1, '#221828']]));
  g.fillStyle = 'rgba(255,214,150,0.9)'; for (let x = 84; x < 280; x += 6) if (r() < 0.75) g.fillRect(x, 116 + r() * 6, 2.2, 1.2);
  K.line(g, [[70, 112], [290, 112]], 'rgba(255,200,150,0.8)', 0.9); K.glow(g, 180, 150, 9, 'rgba(120,220,255,A)', 1);
  // the skyline: towers stepping up to the centre, the dome among them, sunlight through the gaps
  for (let i = 0; i < 17; i++) { const x = 78 + i * 12.3, k = 1 - Math.abs(i - 8) / 9.5, h = 12 + k * 46 * (0.6 + r() * 0.5); if (i > 9 && i < 13) continue; K.tower(g, r, x, 112, 8 + r() * 3, h, { col: '#1c1830', lit: '#ff9a70', round: r() < 0.35, spire: r() < 0.3 ? 6 : 0, dens: 0.45 }); }
  K.tower(g, r, 168, 112, 13, 82, { col: '#1e1a34', lit: '#ffa070', spire: 14, dens: 0.55 }); K.glow(g, 174.5, 15, 6, 'rgba(255,90,70,A)', 0.9);
  K.dome(g, 222, 112, 27, { tint: '#ffd0b0', lit: 'rgba(255,190,130,A)', h: 0.8, inner: (gg) => { for (const x of [206, 216, 228, 238]) K.tower(gg, r, x, 112, 6, 8 + r() * 8, { col: '#2a2038', dens: 0.6 }); } });
  for (const a of [-2.5, -2.1, -1.75, -1.3, -0.85]) K.poly(g, [[232, 146], [232 + Math.cos(a - 0.03) * 190, 146 + Math.sin(a - 0.03) * 190], [232 + Math.cos(a + 0.03) * 190, 146 + Math.sin(a + 0.03) * 190]], 'rgba(255,210,150,0.07)');   // rays
  // a shuttle away to orbit, its trail catching the light
  K.line(g, [[282, 108], [300, 70], [306, 44]], 'rgba(255,200,170,0.5)', 1.6, true); K.shuttle(g, 307, 38, 18, -1.4, '#f0e0e0', { flame: 8 });
  K.blimp(g, 46, 98, 26, '#3a2a48'); K.blimp(g, 322, 122, 18, '#3a2a48');
};
