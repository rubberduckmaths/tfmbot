// Floating Habs -- home, on the night side: a cluster of lit habitat modules hangs under its lift cells above dark
// clouds, people at the long window of the common room, lightning flickering far below.
import * as K from '../kit.js';

// a hab module: a capsule x..x+w, top y, height h, with a window strip (people at it if crowd)
function module(g, r, x, y, w, h, crowd) {
  g.fillStyle = K.lin(g, 0, y, 0, y + h, [[0, '#c8c0c8'], [0.35, '#7a7488'], [1, '#1c1a2c']]); g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill();
  const wy = y + h * 0.3, wh = h * 0.36;
  K.glow(g, x + w / 2, wy + wh / 2, w * 0.45, 'rgba(255,200,120,A)', 0.4);
  g.fillStyle = K.lin(g, 0, wy, 0, wy + wh, [[0, '#fff0c0'], [1, '#f0a850']]); g.beginPath(); g.roundRect(x + h * 0.45, wy, w - h * 0.9, wh, wh / 2); g.fill();
  if (crowd) K.people(g, r, x + w / 2, wy + wh + 1, crowd, wh * 0.95, '#2a1820', 1.3);
  g.fillStyle = '#4a4658'; for (let px = x + h * 0.45 + 12; px < x + w - h * 0.5; px += 16) g.fillRect(px, wy, 1.2, wh);
  g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.roundRect(x + h * 0.3, y + 1.2, w - h * 0.6, 1.4, 0.7); g.fill();
  g.strokeStyle = 'rgba(20,16,30,0.5)'; g.lineWidth = 0.8; for (const ex of [x + h * 0.32, x + w - h * 0.32]) { g.beginPath(); g.ellipse(ex, y + h / 2, h * 0.07, h * 0.46, 0, 0, 7); g.stroke(); }
  g.fillStyle = 'rgba(255,190,120,0.3)'; g.beginPath(); g.roundRect(x + h * 0.5, y + h - 2.6, w - h, 1.2, 0.6); g.fill();
  for (let lx = x + h * 0.7; lx < x + w - h * 0.6; lx += 22) K.disc(g, lx, y + h * 0.82, 0.8, 'rgba(255,230,170,0.9)');
}
// a lift cell: a fat sphere, faintly lit from the windows below
function cell(g, x, y, R) {
  K.disc(g, x, y, R, K.rad(g, x - R * 0.2, y + R * 0.7, R * 0.1, x, y, R * 1.1, [[0, '#b89078'], [0.5, '#5a4858'], [1, '#1a1626']]), R * 0.92);
  g.strokeStyle = 'rgba(0,0,10,0.3)'; g.lineWidth = 0.6; for (const k of [0.35, 0.75]) { g.beginPath(); g.ellipse(x, y, R * k, R * 0.92, 0, 0, 7); g.stroke(); }
  g.save(); g.beginPath(); g.ellipse(x, y, R, R * 0.92, 0, 0, 7); g.clip();
  g.fillStyle = K.rad(g, x - R * 0.35, y - R * 0.5, 0, x - R * 0.35, y - R * 0.5, R * 0.9, [[0, 'rgba(200,210,255,0.3)'], [1, 'rgba(200,210,255,0)']]); g.fillRect(x - R, y - R, R * 2, R * 2);
  g.restore();
  g.strokeStyle = 'rgba(255,200,150,0.4)'; g.lineWidth = Math.max(0.6, R * 0.04); g.beginPath(); g.ellipse(x, y, R * 0.97, R * 0.89, 0, 0.5, Math.PI - 0.5); g.stroke();
}

export default (g, r) => {
  K.sky(g, [[0, '#04040c'], [0.5, '#141226'], [0.8, '#2c1c2c'], [1, '#3a2018']], 0, null);
  K.stars(g, r, 110, 0.9, 0.7);
  // the clouds below, lit from inside by a storm
  K.glow(g, 84, 166, 70, 'rgba(200,170,255,A)', 0.55); K.lightning(g, r, 84, 152, 180, '220,200,255');
  for (let i = 0; i < 10; i++) K.billow(g, r, i * 42 + r() * 20, 162 + r() * 12, 110, 22, i % 2 ? '#5a3c58' : '#2c1c30', 0.8, 7);
  K.glow(g, 180, 164, 110, 'rgba(255,170,90,A)', 0.32);                 // the habs' own light on the cloud tops
  // far neighbours
  for (const [x, y, s] of [[44, 92, 0.3], [324, 74, 0.24]]) { cell(g, x, y - 34 * s, 30 * s); K.line(g, [[x, y - 8 * s], [x, y]], '#3a3648', 0.5); g.fillStyle = '#5a5468'; g.beginPath(); g.roundRect(x - 40 * s, y, 80 * s, 22 * s, 11 * s); g.fill(); g.fillStyle = '#ffd890'; g.fillRect(x - 28 * s, y + 7 * s, 56 * s, 6 * s); K.glow(g, x, y + 10 * s, 50 * s, 'rgba(255,200,120,A)', 0.4); }
  // the lift cells and the cables
  cell(g, 114, 50, 28); cell(g, 246, 50, 28); cell(g, 180, 44, 35);
  for (const [x0, x1] of [[92, 96], [130, 128], [160, 152], [200, 208], [230, 232], [268, 264]]) K.line(g, [[x0, 70], [x1, 96]], 'rgba(150,140,160,0.6)', 0.6);
  // the modules: the long common room, two cabins slung beneath, a ladder tube between, a landing light
  module(g, r, 84, 94, 192, 34, 7);
  K.line(g, [[130, 128], [130, 138]], '#5a5468', 5); K.line(g, [[234, 128], [234, 138]], '#5a5468', 5);
  module(g, r, 96, 136, 74, 22, 0); module(g, r, 196, 136, 78, 22, 0);
  K.line(g, [[276, 112], [300, 112]], '#6a6478', 2); K.glow(g, 302, 112, 12, 'rgba(120,255,190,A)', 1); K.disc(g, 302, 112, 1.5, '#ffffff');
  K.line(g, [[84, 112], [66, 112]], '#6a6478', 2); K.glow(g, 64, 112, 10, 'rgba(255,90,70,A)', 1);
  K.shuttle(g, 322, 118, 20, Math.PI + 0.1, '#b8b4c4', { flame: 5 });
};
