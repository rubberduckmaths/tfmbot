// Venusian Insects -- a macro shot in a cloud-city garden: a long-bodied flier with four glassy wings and a
// metallic gold-green back clings to a stem, the rest of the swarm a blur of sparks in the warm light behind.
import * as K from '../kit.js';
const { W, H } = K;

function wing(g, x, y, L, a) {
  g.save(); g.translate(x, y); g.rotate(a);
  g.fillStyle = K.lin(g, 0, 0, L, 0, [[0, 'rgba(255,250,220,0.5)'], [0.6, 'rgba(170,240,230,0.34)'], [1, 'rgba(255,190,120,0.4)']]);
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.3, -L * 0.2, L * 0.9, -L * 0.22, L, -L * 0.04); g.bezierCurveTo(L * 0.95, L * 0.1, L * 0.4, L * 0.1, 0, 0); g.fill();
  g.strokeStyle = 'rgba(255,255,240,0.75)'; g.lineWidth = 0.6; g.stroke();
  for (let i = 1; i < 7; i++) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.5, -L * (0.2 - i * 0.045), L * (0.98 - i * 0.02), -L * 0.04 + i * L * 0.012); g.strokeStyle = 'rgba(255,255,240,0.3)'; g.stroke(); }
  g.restore();
}

export default (g, r) => {
  g.fillStyle = K.rad(g, 230, 60, 10, 180, 90, 240, [[0, '#f6d880'], [0.45, '#a8842c'], [1, '#2c2a10']]); g.fillRect(0, 0, W, H);
  for (let i = 0; i < 22; i++) { const x = r() * W, y = r() * H, s = 6 + r() * 16; K.disc(g, x, y, s, `rgba(${r() < 0.5 ? '255,240,170' : '150,190,90'},${0.08 + r() * 0.1})`); }   // bokeh
  for (let i = 0; i < 14; i++) { const x = 40 + r() * 280, y = 16 + r() * 90; K.glow(g, x, y, 5, 'rgba(255,250,200,A)', 0.6); K.bug(g, x, y, 5 + r() * 4, 'fly', '#3a3a20', r() * 7); }
  // the stem it sits on, with fat yellow buds
  K.line(g, [[20, 176], [120, 150], [220, 132], [350, 96]], '#2c4a1c', 13, true); K.line(g, [[20, 172], [120, 146], [220, 128], [350, 92]], 'rgba(170,210,90,0.6)', 3, true);
  for (const [x, y, s] of [[70, 150, 9], [300, 96, 11], [262, 108, 6]]) K.disc(g, x, y, s, K.rad(g, x - s * 0.3, y - s * 0.4, 0.5, x, y, s, [[0, '#fff6a0'], [0.6, '#e0b020'], [1, '#6a4a08']]), s * 1.25);
  // the insect: far wings, legs, a tapering ringed abdomen, thorax, head with big red eyes, near wings
  wing(g, 176, 106, 96, -2.52); wing(g, 170, 110, 84, -2.86);
  for (const [x, k] of [[168, -10], [180, 2], [192, 12]]) K.line(g, [[x, 112], [x + k, 122], [x + k * 1.6 - 3, 136]], '#1c1a10', 1.6);
  for (let i = 9; i >= 0; i--) { const x = 164 - i * 11.5, y = 110 + i * 3.4 - i * i * 0.1, s = 6.4 - i * 0.36; K.disc(g, x, y, s * 1.55, K.rad(g, x - 2, y - s * 0.5, 0.5, x, y, s * 1.55, [[0, '#f4ffb0'], [0.45, i % 2 ? '#2aa878' : '#c8a020'], [1, '#0c2a20']]), s); }
  K.disc(g, 182, 106, 14, K.rad(g, 178, 99, 1, 182, 106, 14, [[0, '#f8ffc0'], [0.4, '#d0a828'], [1, '#2a3a10']]), 10.5);
  K.disc(g, 200, 104, 8, K.rad(g, 198, 100, 0.5, 200, 104, 8, [[0, '#e8f0a0'], [1, '#2a4a20']]), 7.5);
  for (const [x, y] of [[204, 100], [202, 108]]) { K.disc(g, x, y, 4.2, K.rad(g, x - 1, y - 1.4, 0.3, x, y, 4.2, [[0, '#ffb090'], [0.5, '#c02c20'], [1, '#400808']])); K.disc(g, x - 1.2, y - 1.5, 0.9, 'rgba(255,255,255,0.9)'); }
  K.line(g, [[206, 99], [220, 88], [228, 90]], '#1c1a10', 0.8, true); K.line(g, [[206, 102], [224, 98], [230, 102]], '#1c1a10', 0.8, true);
  wing(g, 184, 100, 104, -0.62); wing(g, 180, 104, 88, -0.2);
  K.glow(g, 180, 98, 30, 'rgba(255,255,220,A)', 0.3);
};
