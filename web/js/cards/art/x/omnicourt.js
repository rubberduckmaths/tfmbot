// Omnicourt -- the high court of all the worlds: a marble hall of tall columns, three judges on the raised bench under
// a great balance drawn in light, shafts of daylight from the roof, the public standing below.
import * as K from '../kit.js';

export default (g, r) => {
  K.sky(g, [[0, '#141a34'], [0.6, '#2e365c'], [1, '#4a4a6c']], 0, null);
  K.poly(g, [[0, 132], [360, 132], [360, 180], [0, 180]], K.lin(g, 0, 132, 0, 180, [[0, '#5a5a78'], [1, '#14142a']]));        // the polished floor
  for (const x of [146, 180, 214]) K.poly(g, [[x - 12, 0], [x + 12, 0], [x + 30 + (x - 180) * 0.6, 132], [x - 30 + (x - 180) * 0.6, 132]], 'rgba(255,240,200,0.07)');   // light from the roof
  // the great round window behind the bench: the worlds the court sits over
  g.save(); g.beginPath(); g.arc(180, 50, 40, 0, 7); g.clip(); g.fillStyle = '#04060f'; g.fillRect(140, 10, 80, 80); K.stars(g, r, 220, 0.9, 0.5);
  K.planet(g, r, 158, 62, 11, 'earth', { night: 0.6 }); K.planet(g, r, 200, 66, 8, 'mars', { night: 0.6 }); K.planet(g, r, 190, 30, 15, 'jupiter', { night: 0.6 }); g.restore();
  g.strokeStyle = '#d8b860'; g.lineWidth = 3; g.beginPath(); g.arc(180, 50, 40, 0, 7); g.stroke(); g.strokeStyle = 'rgba(216,184,96,0.5)'; g.lineWidth = 0.8; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(180 + Math.cos(i * 0.785) * 40, 50 + Math.sin(i * 0.785) * 40); g.lineTo(180 - Math.cos(i * 0.785) * 40, 50 - Math.sin(i * 0.785) * 40); g.stroke(); }
  // the columns, nearer and larger toward the sides
  for (const [x, w, top] of [[36, 20, -10], [88, 15, 4], [128, 11, 14], [232, 11, 14], [272, 15, 4], [324, 20, -10]]) {
    g.fillStyle = K.lin(g, x - w / 2, 0, x + w / 2, 0, [[0, '#f4f0e8'], [0.4, '#c8c4cc'], [1, '#5a5870']]); g.fillRect(x - w / 2, top, w, 136 + w * 0.4 - top);
    g.strokeStyle = 'rgba(40,40,70,0.25)'; g.lineWidth = 0.6; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x - w / 2 + w * k / 4, top); g.lineTo(x - w / 2 + w * k / 4, 136); g.stroke(); }
    g.fillStyle = '#d8b860'; g.fillRect(x - w * 0.7, 134 + w * 0.2, w * 1.4, w * 0.3); if (top > 0) g.fillRect(x - w * 0.7, top, w * 1.4, w * 0.3);
  }
  // the balance, in gold light over the bench
  K.glow(g, 180, 56, 70, 'rgba(255,214,130,A)', 0.3);
  K.line(g, [[180, 26], [180, 84]], 'rgba(255,226,150,0.95)', 1.6); K.line(g, [[136, 44], [180, 36], [224, 40]], 'rgba(255,226,150,0.95)', 1.6); K.disc(g, 180, 26, 3, '#fff4d0');
  for (const [x, y] of [[136, 44], [224, 40]]) { for (const d of [-13, 13]) K.line(g, [[x, y], [x + d, y + 24]], 'rgba(255,226,150,0.7)', 0.7); g.fillStyle = 'rgba(255,226,150,0.85)'; g.beginPath(); g.ellipse(x, y + 24, 15, 5, 0, 0, Math.PI); g.fill(); K.glow(g, x, y + 24, 14, 'rgba(255,230,160,A)', 0.6); }
  // the bench: steps, a panelled front, three high-backed chairs and the judges in them
  K.poly(g, [[98, 140], [262, 140], [274, 152], [86, 152]], '#8a8698'); K.poly(g, [[110, 108], [250, 108], [258, 140], [102, 140]], K.lin(g, 0, 108, 0, 140, [[0, '#6a4a34'], [1, '#2a1a14']]));
  g.fillStyle = '#d8b860'; g.fillRect(110, 107, 140, 2); for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(216,184,96,0.4)'; g.lineWidth = 0.6; g.strokeRect(118 + i * 26, 114, 20, 20); }
  for (const x of [144, 180, 216]) {
    const t = x === 180 ? 6 : 0, hy = 88.5 - t;
    g.fillStyle = K.lin(g, x - 11, 0, x + 11, 0, [[0, '#6a3440'], [0.5, '#44202a'], [1, '#241018']]); g.beginPath(); g.roundRect(x - 11, 72 - t, 22, 36 + t, [8, 8, 0, 0]); g.fill();
    g.strokeStyle = 'rgba(216,184,96,0.7)'; g.lineWidth = 0.8; g.beginPath(); g.roundRect(x - 9, 74 - t, 18, 34 + t, [6, 6, 0, 0]); g.stroke(); K.disc(g, x, 72 - t, 1.6, '#e8cc78');
    g.fillStyle = K.lin(g, x - 11, 0, x + 11, 0, [[0, '#34304a'], [0.4, '#16131e'], [1, '#0a0810']]); g.beginPath(); g.moveTo(x - 11, 108); g.quadraticCurveTo(x - 11, 96.5 - t, x - 3.5, 95 - t); g.lineTo(x + 3.5, 95 - t); g.quadraticCurveTo(x + 11, 96.5 - t, x + 11, 108); g.closePath(); g.fill();
    K.poly(g, [[x - 2.4, 94.6 - t], [x + 2.4, 94.6 - t], [x + 1.3, 101.5 - t], [x, 100 - t], [x - 1.3, 101.5 - t]], '#f4f2ec');                       // the white bands at the throat
    K.disc(g, x, hy, 4.1, K.lin(g, x - 4, 0, x + 4, 0, [[0, '#f0d4b8'], [1, '#b08c74']]), 5);
    g.fillStyle = K.lin(g, x - 6, 0, x + 6, 0, [[0, '#fbf9f2'], [1, '#a8a4a0']]); g.beginPath(); g.ellipse(x, hy - 1, 5.2, 5.6, 0, Math.PI * 0.97, Math.PI * 2.03); g.fill();      // the wig
    for (const d of [-1, 1]) { g.beginPath(); g.ellipse(x + d * 4.9, hy + 2.2, 1.7, 4.2, 0, 0, 7); g.fill(); }
  }
  K.people(g, r, 96, 178, 5, 34, '#0a0a14', 0.62); K.people(g, r, 268, 178, 5, 34, '#0a0a14', 0.62); K.people(g, r, 180, 166, 2, 30, '#10101c', 1.3);
  g.fillStyle = K.lin(g, 0, 140, 0, 180, [[0, 'rgba(255,220,150,0.16)'], [1, 'rgba(255,220,150,0)']]); g.fillRect(120, 152, 120, 28);     // the bench's reflection
};
