// Extractor Balloons -- silver collector balloons ride high in a pale noon sky, each trailing a long hose down into
// the cloud deck, drawing the gas up in a slow whirlpool and storing it in the pod under the envelope.
import * as K from '../kit.js';

// a balloon of radius R at (x, y): the hose runs down to the whirlpool at (hx, hy)
function extractor(g, r, x, y, R, hx, hy) {
  for (let i = 3; i >= 0; i--) { g.strokeStyle = `rgba(120,90,50,${0.5 - i * 0.1})`; g.lineWidth = 1; g.beginPath(); g.ellipse(hx, hy, R * (0.25 + i * 0.3), R * (0.07 + i * 0.08), 0, i, i + 5); g.stroke(); }   // the whirlpool
  K.disc(g, hx, hy, R * 0.22, 'rgba(90,60,30,0.6)', R * 0.06);
  const hose = [[x, y + R * 1.5], [x + R * 0.3, y + R * 2.2], [(x + hx) / 2 - R * 0.3, (y + hy) / 2 + R * 0.6], [hx, hy]];
  K.line(g, hose, '#4a4e58', R * 0.09, true); K.line(g, hose, 'rgba(230,240,250,0.6)', R * 0.03, true);
  for (const d of [-1, 1]) K.line(g, [[x + d * R * 0.75, y + R * 0.6], [x + d * R * 0.22, y + R * 1.25]], 'rgba(50,50,60,0.6)', 0.5);
  K.disc(g, x, y, R, K.rad(g, x - R * 0.4, y - R * 0.45, R * 0.05, x, y, R * 1.05, [[0, '#ffffff'], [0.45, '#b8c4d0'], [0.85, '#586478'], [1, '#8a7860']]), R * 1.04);
  g.strokeStyle = 'rgba(30,40,60,0.22)'; g.lineWidth = 0.6; for (const k of [0.3, 0.62, 0.86]) { g.beginPath(); g.ellipse(x, y, R * k, R * 1.04, 0, 0, 7); g.stroke(); }
  g.fillStyle = '#e0762a'; g.beginPath(); g.ellipse(x, y + R * 0.1, R, R * 0.2, 0, 0.12, Math.PI - 0.12); g.ellipse(x, y, R, R * 0.2, 0, Math.PI - 0.12, 0.12, true); g.fill();   // the equator band
  // the pod: a tank drum with a lit ring
  g.fillStyle = K.lin(g, x - R * 0.3, 0, x + R * 0.3, 0, [[0, '#e8ecf0'], [0.4, '#8a94a4'], [1, '#2a3040']]); g.beginPath(); g.roundRect(x - R * 0.28, y + R * 1.2, R * 0.56, R * 0.34, R * 0.08); g.fill();
  g.fillStyle = 'rgba(110,230,255,0.95)'; g.fillRect(x - R * 0.28, y + R * 1.33, R * 0.56, R * 0.06); K.glow(g, x, y + R * 1.36, R * 0.5, 'rgba(110,230,255,A)', 0.6);
}

export default (g, r) => {
  K.sky(g, [[0, '#7a9ab0'], [0.4, '#d8e0d0'], [0.68, '#fff6d0'], [1, '#e0b060']], 0, null);
  K.sun(g, 286, 26, 8, '255,252,236', 0.9);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) K.billow(g, r, i * 52 + r() * 30, 126 + j * 14 + r() * 5, 90 + j * 22, 14 + j * 5, j % 2 ? '#c89850' : '#fff4cc', 0.6, 6);
  extractor(g, r, 66, 54, 12, 78, 122); extractor(g, r, 312, 70, 9, 300, 124); extractor(g, r, 268, 46, 17, 250, 132);
  extractor(g, r, 104, 74, 24, 122, 148);
  extractor(g, r, 186, 58, 40, 204, 160);
  K.shuttle(g, 44, 106, 16, 0.1, '#e8eaee');
};
