// Sponsored Mohole -- a shaft bored down to the planet's heat, paid for by its backers: their striped airship moored
// over the rim and their pennants all round it, while the column of hot air goes up out of the glowing pit.
import * as K from '../kit.js';
const { W, H } = K;
const COL = ['#f0c030', '#30a0e0', '#e04090', '#50c060', '#f07030'];

export default (g, r) => {
  K.backdrop(g, r, 'storm', { hy: 0.6 }); K.clouds(g, r, 30, 4, '#3a2a24', 0.5); K.glow(g, 180, 108, 170, 'rgba(255,150,80,A)', 0.32);
  const hy = K.ground(g, r, 0.6, '#4a2a22', { lit: '#ff9a50', air: '#7a4a34' });
  // the heat column
  K.poly(g, [[112, 132], [248, 132], [222, 0], [138, 0]], K.lin(g, 0, 132, 0, 0, [[0, 'rgba(255,170,80,0.5)'], [1, 'rgba(255,150,70,0)']]));
  for (let i = 0; i < 7; i++) K.billow(g, r, 180 + (r() - 0.5) * 30, 108 - i * 16, 60 - i * 3, 18, i % 2 ? '#ffb070' : '#ffe0a0', 0.28 - i * 0.025, 6);
  // the pit: rim, then ring after ring going down, hotter each time
  K.disc(g, 180, 134, 104, '#2a1814', 31); K.disc(g, 180, 133, 98, '#6a3a2a', 28);
  for (let i = 0; i < 7; i++) { const t = i / 6; K.disc(g, 180 + t * 5, 134 + t * 7, 90 - t * 58, K.mix(i % 2 ? '#3a1a12' : '#5a2416', '#ffb050', t * t), 25 - t * 16); }
  K.glow(g, 185, 141, 46, 'rgba(255,200,110,A)', 0.95); K.disc(g, 185, 141, 16, '#fff4d0', 5);
  g.strokeStyle = 'rgba(255,180,100,0.7)'; g.lineWidth = 1; g.beginPath(); g.ellipse(180, 133, 98, 28, 0, Math.PI, 0); g.stroke();
  // the works on the far rim, lit from below
  K.headframe(g, 110, 112, 34, '#8a6a58'); K.crane(g, 250, 114, 46, -36, '#d0a030'); K.block(g, r, 262, 116, 34, 14, '#4a3a38', { win: 0.6, lit: '#ff9a50' });
  // the backers' pennants round the near rim, and their airship
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.06 + i * 0.11), x = 180 + Math.cos(a) * 112, y = 136 + Math.sin(a) * 34, h = 14 + Math.sin(a) * 12; K.line(g, [[x, y], [x, y - h]], '#c8ccd4', 0.9); K.poly(g, [[x, y - h], [x + h * 0.6, y - h * 0.8], [x, y - h * 0.58]], COL[i % 5]); }
  K.line(g, [[96, 62], [84, 128]], 'rgba(220,220,230,0.5)', 0.5);
  K.blimp(g, 96, 44, 104, '#e8e0d0'); g.save(); g.beginPath(); g.ellipse(96, 44, 52, 17.7, 0, 0, 7); g.clip();
  for (let i = 0; i < 5; i++) { g.fillStyle = K.rgba(COL[i], 0.85); g.fillRect(66 + i * 12, 20, 9, 50); } g.fillStyle = K.lin(g, 0, 26, 0, 62, [[0, 'rgba(255,255,255,0.25)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(60,20,0,0.5)']]); g.fillRect(40, 20, 120, 50); g.restore();
  K.people(g, r, 300, H - 2, 3, 26, '#140c0c', 0.6); K.rocks(g, r, 6, 166, H, '#2a1814', '#ff9a50');
};
