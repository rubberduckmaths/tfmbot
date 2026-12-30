// Neutralizer Factory -- inside Venus's acid cloud deck, in sour yellow daylight: a factory raft slung under one long
// airship hull sprays pale neutralizer from its booms, and the olive acid cloud it passes through comes out clean white.
import * as K from '../kit.js';
const { W, H } = K;

export default (g, r) => {
  K.sky(g, [[0, '#6a6a24'], [0.45, '#c8b048'], [0.8, '#f4e49a'], [1, '#d8c070']], 0, null);
  K.glow(g, 96, 30, 150, 'rgba(255,250,200,A)', 0.6);                                                  // the sun, a smear through the haze
  // cloud walls: sour olive upwind (left), washed white downwind (right)
  for (let i = 0; i < 9; i++) K.billow(g, r, 20 + (i % 3) * 36 + r() * 20, 40 + i * 15, 100, 46, i % 2 ? '#8a8c2c' : '#6a7020', 0.42, 7);
  for (let i = 0; i < 9; i++) K.billow(g, r, 344 - (i % 3) * 34 - r() * 20, 44 + i * 15, 100, 46, i % 2 ? '#ffffff' : '#e4ecf0', 0.5, 7);
  for (let i = 0; i < 6; i++) K.billow(g, r, i * 70 + r() * 20, 172 + r() * 8, 120, 26, i < 3 ? '#5a6018' : '#f4f8fa', 0.6, 7);
  // the spray: fans from the booms under the raft, and the clean cloud forming in them
  for (const x of [118, 150, 182, 214, 246]) { K.poly(g, [[x, 122], [x - 20, 180], [x + 30, 180]], K.lin(g, 0, 122, 0, 180, [[0, 'rgba(200,244,255,0.8)'], [1, 'rgba(230,250,255,0.08)']])); K.glow(g, x, 123, 6, 'rgba(220,252,255,A)', 0.9); }
  K.billow(g, r, 200, 166, 170, 22, '#f4fcff', 0.5, 12);
  // the hull: one long envelope, lit from above left, ribbed, fins at the tail
  K.blimp(g, 176, 50, 216, '#e0c890');
  g.save(); g.beginPath(); g.ellipse(176, 50, 108, 36.7, 0, 0, 7); g.clip(); g.fillStyle = 'rgba(90,200,230,0.7)'; g.fillRect(60, 55, 240, 3.5); g.restore();
  for (const x of [112, 144, 180, 216, 248]) K.line(g, [[x + (x - 180) * 0.25, 80 + Math.abs(x - 180) * -0.04], [x, 108]], 'rgba(40,30,30,0.85)', 0.8);
  // the raft: a deck with the works on it (reagent tanks, the reactor hall, vents), spray booms under it
  K.poly(g, [[92, 108], [272, 108], [264, 120], [102, 120]], K.lin(g, 0, 108, 0, 120, [[0, '#a89a8a'], [1, '#3a3038']]));
  K.tank(g, 104, 108, 15, 20, '#c8d4dc', { mark: 'rgba(90,200,230,0.8)' }); K.tank(g, 122, 108, 15, 17, '#b0bcc8', { mark: 'rgba(90,200,230,0.8)' });
  K.block(g, r, 146, 108, 60, 19, '#5a5460', { win: 0.5, winCol: '190,240,255', roof: 'arc', lit: '#fff0c0' });
  K.stack(g, r, 216, 108, 8, 16, '#6a6068', '#ffffff', 30, 0.5); K.tank(g, 232, 108, 15, 15, '#d8c8b0', { ball: true }); K.tank(g, 250, 108, 15, 15, '#d8c8b0', { ball: true });
  K.line(g, [[104, 122], [262, 122]], '#3a3444', 2.4); K.lights(g, r, 100, 266, 114, 26, '190,240,255', 3); K.glow(g, 92, 108, 5, 'rgba(255,80,60,A)', 0.9); K.glow(g, 272, 108, 5, 'rgba(255,80,60,A)', 0.9);
  K.shuttle(g, 322, 104, 18, Math.PI + 0.15, '#f0ece4', { flame: 5 });
};
