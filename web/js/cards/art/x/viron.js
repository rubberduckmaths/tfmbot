// Viron -- the culture hall: a tall glass bioreactor full of glowing green broth and drifting microbes, smaller vats
// in rows behind, a technician checking the readout.
import * as K from '../kit.js';

// a glass vat x..x+w from top to base, broth of colour col with cells in it, steel caps
function vat(g, r, x, top, base, w, col, n, s) {
  K.glow(g, x + w / 2, (top + base) / 2, (base - top) * 0.8, K.rgba(col, 1).replace(',1)', ',A)'), 0.35);
  g.save(); g.beginPath(); g.roundRect(x, top, w, base - top, w * 0.2); g.clip();
  g.fillStyle = K.lin(g, 0, top, 0, base, [[0, K.mix(col, '#ffffff', 0.55)], [0.5, col], [1, K.mix(col, '#002010', 0.6)]]); g.fillRect(x, top, w, base - top);
  K.cells(g, r, x + w / 2, (top + base) / 2, (base - top) * 0.55, n, '#e8ffd0', 'rod', s); K.cells(g, r, x + w / 2, (top + base) / 2, (base - top) * 0.5, n / 2, '#ffffff', 'round', s * 0.8);
  for (let i = 0; i < n; i++) K.disc(g, x + w * (0.3 + r() * 0.4), top + r() * (base - top), 0.5 + r() * s * 0.25, 'rgba(240,255,230,0.6)');   // bubbles
  g.fillStyle = K.lin(g, x, 0, x + w, 0, [[0, 'rgba(255,255,255,0.4)'], [0.25, 'rgba(255,255,255,0.05)'], [0.8, 'rgba(0,0,0,0)'], [1, 'rgba(0,10,10,0.5)']]); g.fillRect(x, top, w, base - top);
  g.restore();
  for (const y of [top - w * 0.12, base - w * 0.06]) { g.fillStyle = K.lin(g, x, 0, x + w, 0, [[0, '#e0e6ea'], [0.4, '#8a94a0'], [1, '#30363e']]); g.beginPath(); g.roundRect(x - w * 0.06, y, w * 1.12, w * 0.18, 2); g.fill(); }
}

export default (g, r) => {
  K.room(g, r, { wall: '#0a1a1c', fy: 150, glow: '#60e090' });
  for (const [x, w] of [[34, 20], [70, 22], [108, 24], [228, 24], [268, 22], [306, 20]]) { vat(g, r, x, 62, 138, w, '#2f9a60', 8, 2.4); K.line(g, [[x + w / 2, 58], [x + w / 2, 30]], '#3a4a50', 2); }
  g.fillStyle = '#26363a'; g.fillRect(0, 26, 360, 5); g.fillStyle = 'rgba(8,20,22,0.55)'; g.fillRect(0, 31, 360, 119);   // header pipe; the back rows fall into shadow
  K.line(g, [[180, 26], [180, 12]], '#4a5c60', 5); K.line(g, [[150, 150], [150, 164], [60, 170]], '#3a4a50', 3, true);
  vat(g, r, 144, 28, 150, 72, '#48c070', 26, 6);
  K.glow(g, 180, 156, 70, 'rgba(120,255,160,A)', 0.35);
  K.screen(g, r, 238, 96, 34, 24, 'chart', '140,255,170'); K.line(g, [[255, 120], [255, 150]], '#3a4a50', 1.5);
  K.figure(g, 286, 170, 44, '#dfe6e2', { dir: -1, visor: '#80ffb0', arm: true });
};
