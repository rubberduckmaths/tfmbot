// Venus Magnetizer -- Venus has no magnetic field, so one is built: a superconducting ring girdles the planet at the
// equator, its coil stations blazing blue, and the new field lines loop out pole to pole and turn the solar wind.
import * as K from '../kit.js';
const { W, H } = K;

export default (g, r) => {
  K.sky(g, [[0, '#04040e'], [0.5, '#0a1030'], [1, '#1a1440']], 0, null); K.stars(g, r, 130, 0.8, 1); K.nebula(g, r, ['#2a2a7a', '#5a2a6a'], 4, 0.14);
  const X = 186, Y = 92, R = 46, T = -0.22;
  g.save(); g.translate(X, Y); g.rotate(T);
  // the field: nested loops either side of the axis, brightest near the planet
  for (let k = 1; k <= 5; k++) for (const d of [-1, 1]) { const a = 18 + k * 16; g.strokeStyle = `rgba(110,200,255,${0.62 - k * 0.09})`; g.lineWidth = 1.5 - k * 0.14; g.beginPath(); g.ellipse(d * a, 0, a, a * (0.62 + k * 0.03), 0, 0, 7); g.stroke(); }
  K.line(g, [[0, -86], [0, 86]], 'rgba(110,200,255,0.3)', 0.8);
  const ring = (a0, a1) => { g.strokeStyle = K.lin(g, -80, 0, 80, 0, [[0, '#e8f0ff'], [0.5, '#8a94b0'], [1, '#2a3050']]); g.lineWidth = 4; g.beginPath(); g.ellipse(0, 0, 80, 17, 0, a0, a1); g.stroke(); };
  ring(Math.PI, Math.PI * 2);
  g.restore();
  K.planet(g, r, X, Y, R, 'venus', { light: [-0.8, -0.3], night: 0.8 });
  for (const s of [-1, 1]) { const px = X + s * Math.sin(-T) * R, py = Y + s * Math.cos(T) * R; K.glow(g, px, py, 24, 'rgba(120,255,200,A)', 0.8); g.strokeStyle = 'rgba(150,255,210,0.7)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(px - s * Math.sin(-T) * 7, py - s * Math.cos(T) * 7, 15, 4, T, 0, 7); g.stroke(); }   // aurora ovals at both poles
  g.save(); g.translate(X, Y); g.rotate(T);
  ring(0, Math.PI);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + 0.2, x = Math.cos(a) * 80, y = Math.sin(a) * 17, front = Math.sin(a) > 0; if (!front && Math.abs(x) < R) continue; K.glow(g, x, y, front ? 11 : 7, 'rgba(120,190,255,A)', 0.95); g.fillStyle = K.lin(g, x - 3, 0, x + 3, 0, [[0, '#ffffff'], [1, '#8a94b4']]); g.beginPath(); g.roundRect(x - 3, y - 4.5, 6, 9, 1.5); g.fill(); K.disc(g, x, y, 1.5, '#ffffff'); }
  g.restore();
  // the solar wind, in from the left, sliding round the new shield
  for (let i = 0; i < 9; i++) { const y = 14 + i * 19 + r() * 6, dv = (y - Y) / 90, bend = (dv < 0 ? -1 : 1) * (1 - Math.min(1, Math.abs(dv))) * 60; K.line(g, [[-10, y], [30, y], [90, y + bend * 0.5], [186, y + bend], [280, y + bend * 0.9], [380, y + bend * 0.7]], `rgba(255,190,110,${0.25 + r() * 0.3})`, 1, true); K.comet(g, r, 24 + r() * 50, y, 16, Math.PI, '255,210,150', 0.7); }
  K.satellite(g, 304, 152, 9, 0.4);
};
