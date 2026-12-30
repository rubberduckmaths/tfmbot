// Vote of No Confidence -- the floor has turned: every hand is up with its red voting light, the high chair stands
// empty under the spot, and the grey Chairman is on his way down the steps.
import * as K from '../kit.js';
const { W, H } = K;

// one standing person from the kit's people: k picks the stance (4986 arms down, 4987 / 4993 an arm raised right /
// left, 4989 a long coat, 4991 arms folded); height h exactly
function one(g, x, base, h, col, k = 4986) { const q = [(k + 0.5) / 9973, 0.6]; let i = 0; K.people(g, () => q[i++ % 2], x, base, 1, h, col); }

export default (g, r) => {
  K.room(g, r, { wall: '#240e12', fy: 150, glow: '#a04040' });
  // the far tiers: rows of seats, a red light on almost every one
  for (let j = 0; j < 5; j++) { g.fillStyle = K.mix('#1a0a0e', '#4a2024', j / 5); g.beginPath(); g.moveTo(0, 30 + j * 13); g.quadraticCurveTo(W / 2, 46 + j * 13, W, 30 + j * 13); g.lineTo(W, 60 + j * 13); g.lineTo(0, 60 + j * 13); g.fill();
    for (let i = 0; i < 26; i++) { const x = 8 + i * 13.6 + (j % 2) * 6, y = 34 + j * 13 + Math.sin(x / W * Math.PI) * 8; if (Math.abs(x - 180) > 46) { K.disc(g, x, y + 3, 2.6, '#0c0508'); K.disc(g, x + 2.5, y - 2, 1, r() < 0.85 ? '#ff5040' : '#60e080'); } } }
  // the dais, the steps, the spotlight
  K.poly(g, [[164, 0], [196, 0], [234, 150], [126, 150]], K.lin(g, 0, 0, 0, 150, [[0, 'rgba(255,240,210,0.32)'], [1, 'rgba(255,240,210,0.08)']]));
  for (let i = 0; i < 4; i++) { const hw = 44 + i * 14, y = 118 + i * 8; g.fillStyle = K.lin(g, 180 - hw, 0, 180 + hw, 0, [[0, '#8a5a50'], [0.5, '#c89a84'], [1, '#4a2a2a']]); g.fillRect(180 - hw, y, hw * 2, 8); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(180 - hw, y + 7, hw * 2, 1); }
  // the chair: tall back, wings, a red cushion, nobody in it
  g.fillStyle = K.lin(g, 160, 0, 200, 0, [[0, '#d8b070'], [0.5, '#8a6030'], [1, '#3a2414']]); g.beginPath(); g.moveTo(162, 118); g.lineTo(162, 60); g.quadraticCurveTo(180, 30, 198, 60); g.lineTo(198, 118); g.closePath(); g.fill();
  g.fillStyle = '#7a1c1c'; g.beginPath(); g.roundRect(167, 62, 26, 36, 6); g.fill(); g.fillRect(164, 100, 32, 7); g.fillStyle = '#c89a50'; g.fillRect(158, 92, 6, 26); g.fillRect(196, 92, 6, 26);
  K.glow(g, 180, 80, 44, 'rgba(255,236,200,A)', 0.4);
  // the Chairman going down, head bowed, his shadow thrown ahead
  K.poly(g, [[240, 164], [262, 164], [320, 176], [286, 178]], 'rgba(0,0,0,0.45)');
  one(g, 248.4, 165.6, 80, '#f0e6d4', 4989); one(g, 250, 166, 80, '#2c2c3a', 4989);   // rim-lit from the spot behind him
  g.save(); g.beginPath(); g.ellipse(250.7, 92.6, 6.2, 6.6, 0, 0, 7); g.clip(); K.disc(g, 249.6, 88, 7, '#e4e4ec', 3.4); g.restore();   // white hair
  // the floor votes: raised arms, a red light in each hand
  for (let i = 0; i < 8; i++) { const x = 20 + i * 45 + r() * 8, h = 60 + r() * 10, base = H + 24 + (Math.abs(i - 3.5) < 1.5 ? 12 : 0), d = x < 180 ? 1 : -1;
    if (Math.abs(x - 252) < 30) continue;
    one(g, x, base, h, '#08040a', d > 0 ? 4987 : 4993);
    const lx = x + d * 0.255 * h * (d > 0 ? 1.1 : 0.92), ly = base - h - 5; g.fillStyle = '#ff4838'; g.beginPath(); g.roundRect(lx - 5, ly - 6.5, 10, 13, 2); g.fill(); K.glow(g, lx, ly, 16, 'rgba(255,70,50,A)', 0.7); }
};
