// Gyropolis -- a city built as a gyroscope: two great habitat rings turn about each other round a bright core, on a
// pylon above the Martian plain at first light, the town that serves it spread at its foot.
import * as K from '../kit.js';

// half of a habitat ring (a0..a1) about (0, 0): a lit band with a line of windows
function ring(g, rx, ry, a0, a1, w, col) {
  g.strokeStyle = K.lin(g, -rx, 0, rx, 0, [[0, K.mix(col, '#ffffff', 0.5)], [0.5, col], [1, K.mix(col, '#000000', 0.6)]]); g.lineWidth = w;
  g.beginPath(); g.ellipse(0, 0, rx, ry, 0, a0, a1); g.stroke();
  g.strokeStyle = 'rgba(255,222,150,0.95)'; g.lineWidth = w * 0.22; g.setLineDash([2.2, 2.6]); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, a0, a1); g.stroke(); g.setLineDash([]);
}

export default (g, r) => {
  K.sky(g, [[0, '#1a1c40'], [0.45, '#6a4a7a'], [0.72, '#e88a6a'], [1, '#ffd89a']], 0.72, '#ffc090'); K.stars(g, r, 40, 0.7, 0.4);
  K.sun(g, 96, 126, 5, '255,226,190'); K.clouds(g, r, 60, 3, '#ffb8a0', 0.25);
  const hy = K.ground(g, r, 0.76, '#6a3426', { lit: '#ffb890', air: '#c08878' });
  for (let i = 0; i < 12; i++) { const x = 84 + i * 17 + r() * 5; K.tower(g, r, x, hy + 6, 9 + r() * 7, 16 + r() * 36 * (1 - Math.abs(i - 5.5) / 8), { dens: 0.6, round: r() < 0.3, col: '#34304a', lit: '#ffc8a0' }); }
  g.fillStyle = K.lin(g, 166, 0, 194, 0, [[0, '#e0d0c4'], [0.4, '#8a8090'], [1, '#2a2430']]); g.beginPath(); g.moveTo(160, hy + 6); g.bezierCurveTo(172, hy - 4, 175, 118, 174, 90); g.lineTo(186, 90); g.bezierCurveTo(185, 118, 188, hy - 4, 200, hy + 6); g.closePath(); g.fill();   // the pylon
  g.save(); g.translate(180, 78);
  K.glow(g, 0, 0, 80, 'rgba(255,200,150,A)', 0.3);
  g.save(); g.rotate(-0.3); ring(g, 82, 24, Math.PI, Math.PI * 2, 8, '#b8b0b8'); g.restore();             // far halves first
  g.save(); g.rotate(0.22); ring(g, 20, 56, Math.PI * 0.5, Math.PI * 1.5, 7, '#a8a4b4'); g.restore();
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3; K.line(g, [[0, 0], [Math.cos(a) * 76, Math.sin(a) * 22 - Math.cos(a) * 24]], 'rgba(90,90,110,0.7)', 0.8); }
  g.fillStyle = K.rad(g, -5, -6, 1, 0, 0, 17, [[0, '#fffae0'], [0.5, '#ffc870'], [1, '#8a4a30']]); g.beginPath(); g.arc(0, 0, 16, 0, 7); g.fill();   // the core
  K.glow(g, 0, 0, 30, 'rgba(255,220,150,A)', 0.8);
  g.save(); g.rotate(0.22); ring(g, 20, 56, -Math.PI * 0.5, Math.PI * 0.5, 7, '#c8c4d0'); g.restore();    // near halves over the core
  g.save(); g.rotate(-0.3); ring(g, 82, 24, 0, Math.PI, 8, '#d8d0d4'); g.restore();
  for (const [a, rr2] of [[-0.9, 92], [2.3, 92]]) { g.strokeStyle = 'rgba(255,240,220,0.35)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(0, 0, rr2, 30, -0.3, a, a + 0.5); g.stroke(); }   // the turn of it
  g.restore();
  K.lights(g, r, 70, 290, hy + 7, 50); K.train(g, 0, K.W, hy + 12, 250, 50); K.rocks(g, r, 8, hy + 16, K.H);
};
