// Stratospheric Birds -- great pale gliders bred for the high air of Venus, where the sky is already deep blue: a
// long-winged bird banks over the bright cloud sea, its flock strung out toward a distant aerostat.
import * as K from '../kit.js';
const { W, H } = K;

// a soaring bird seen in its bank: body along +x, the long wings out to either side; s = half span, rot turns it
function glider(g, x, y, s, rot, sq = 0.78) {
  const u = s / 80;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(u, u * sq);
  const wing = (d) => { g.beginPath(); g.moveTo(9, 0); g.quadraticCurveTo(19, d * 28, 8, d * 47); g.quadraticCurveTo(-2, d * 66, -24, d * 82); g.quadraticCurveTo(-13, d * 60, -11, d * 42); g.quadraticCurveTo(-15, d * 18, -13, 0); g.closePath(); };
  for (const d of [-1, 1]) {
    wing(d); g.fillStyle = K.lin(g, 12, 0, -16, 0, d < 0 ? [[0, '#ffffff'], [0.5, '#f0ece2'], [1, '#b8bccc']] : [[0, '#e8e6e4'], [0.5, '#c4c8d6'], [1, '#8088a4']]); g.fill();
    g.save(); wing(d); g.clip();
    g.fillStyle = '#1a1e2c'; g.beginPath(); g.moveTo(14, d * 56); g.lineTo(-30, d * 68); g.lineTo(-30, d * 90); g.lineTo(14, d * 90); g.fill();         // black tips
    g.strokeStyle = 'rgba(60,70,100,0.35)'; g.lineWidth = 0.7; for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(-2, d * i * 5.6); g.lineTo(-16, d * (i * 5.6 + 5)); g.stroke(); }   // flight feathers
    g.restore();
  }
  K.poly(g, [[-20, -4], [-42, -9], [-39, 0], [-42, 9], [-20, 4]], '#cfd2dc');                                    // tail
  g.fillStyle = K.lin(g, 0, -8, 0, 8, [[0, '#ffffff'], [0.6, '#eeeae0'], [1, '#a8aec0']]); g.beginPath(); g.ellipse(2, 0, 27, 7.5, 0, 0, 7); g.fill();
  K.disc(g, 27, 0, 6.2, '#fbf8f0'); K.poly(g, [[31, -2.6], [45, 0.4], [31, 2.8]], '#f09030'); K.disc(g, 29.5, -2.6, 1.1, '#141414');
  g.restore();
}

export default (g, r) => {
  K.sky(g, [[0, '#0c1438'], [0.4, '#2c4e96'], [0.68, '#8fb4d8'], [0.8, '#ffe8b4'], [1, '#d09a50']], 0, null);
  K.stars(g, r, 30, 0.5, 0.25); K.sun(g, 286, 40, 7, '255,244,214', 0.95);
  // the cloud sea far below, towers of cloud standing out of it
  for (let i = 0; i < 8; i++) K.billow(g, r, i * 52 + r() * 20, 150 + r() * 10, 110, 22, '#fff0c8', 0.6, 7);
  for (const [x, y, w, h] of [[66, 132, 46, 40], [300, 138, 56, 30]]) { K.billow(g, r, x + 6, y + 6, w, h, '#b07a40', 0.5, 7); K.billow(g, r, x, y, w, h, '#fff6da', 0.75, 8); }
  for (let i = 0; i < 6; i++) K.billow(g, r, i * 70 + r() * 30, 174, 120, 16, '#a86c38', 0.5, 6);
  K.blimp(g, 84, 112, 30, '#e0d4c0'); K.glow(g, 84, 118, 6, 'rgba(255,214,150,A)', 0.8);
  // the flock, far to near
  for (const [x, y, s, a] of [[262, 70, 5, -0.5], [246, 82, 6, -0.4], [278, 86, 7, -0.55], [232, 60, 4, -0.3], [296, 104, 9, -0.6], [118, 56, 5, 0.2], [100, 66, 6, 0.3]]) glider(g, x, y, s, a, 0.5);
  glider(g, 288, 128, 22, -0.25, 0.55); glider(g, 76, 44, 16, 0.5, 0.6);
  // the near bird: white, very long black-tipped wings, an orange bill; the sun on its upper wing
  K.glow(g, 190, 70, 70, 'rgba(255,246,220,A)', 0.2);
  glider(g, 178, 92, 84, -0.42);
};
