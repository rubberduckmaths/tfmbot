// Aerial Mappers -- a survey airship rides above Venus's cloud deck; through a break in the clouds its radar fan reads
// the hidden ground as a contour map.
import * as K from '../kit.js';

// the ground as the radar draws it, inside the ellipse (x, y, rx, ry): a fanned grid, contour rings round three summits
function radarMap(g, r, x, y, rx, ry) {
  g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.clip();
  g.fillStyle = K.rad(g, x, y, 0, x, y, rx, [[0, '#6a3418'], [0.7, '#43200f'], [1, '#2a140a']]); g.fillRect(x - rx, y - ry, rx * 2, ry * 2);
  g.strokeStyle = 'rgba(110,235,225,0.2)'; g.lineWidth = 0.5;
  for (let i = -9; i <= 9; i++) { g.beginPath(); g.moveTo(x + i * rx / 11, y - ry); g.lineTo(x + i * rx / 6, y + ry); g.stroke(); }
  for (let j = 1; j < 7; j++) { const yy = y - ry + ry * 2 * (j / 7) ** 1.5; g.beginPath(); g.moveTo(x - rx, yy); g.lineTo(x + rx, yy); g.stroke(); }
  for (const [cx, cy, s, n] of [[x - rx * 0.36, y + ry * 0.1, rx * 0.36, 6], [x + rx * 0.3, y - ry * 0.15, rx * 0.3, 5], [x + rx * 0.66, y + ry * 0.4, rx * 0.2, 4]]) {
    const rot = (r() - 0.5) * 0.4;
    for (let k = n; k >= 1; k--) {                                    // brighter toward the summit
      g.strokeStyle = `rgba(120,245,230,${0.3 + 0.6 * (1 - k / n)})`; g.lineWidth = 0.8;
      g.beginPath(); g.ellipse(cx + (n - k) * s * 0.04, cy - (n - k) * s * 0.02, s * k / n * (0.9 + r() * 0.2), s * k / n * 0.36 * (0.9 + r() * 0.2), rot, 0, 7); g.stroke();
    }
    K.glow(g, cx + s * 0.2, cy - s * 0.1, s * 0.3, 'rgba(160,255,240,A)', 0.5);
  }
  // the edge of the break: the view thins out into cloud
  g.translate(x, y); g.scale(1, ry / rx);
  g.fillStyle = K.rad(g, 0, 0, rx * 0.62, 0, 0, rx, [[0, 'rgba(206,150,74,0)'], [0.7, 'rgba(206,150,74,0.75)'], [1, 'rgba(214,160,84,1)']]); g.fillRect(-rx, -rx, rx * 2, rx * 2);
  g.restore();
}
// the radar fan from the dish (x, y) down to the width w at y1, with its sweep arcs
function fan(g, x, y, y1, w, a = 1) {
  K.poly(g, [[x, y], [x - w, y1], [x + w, y1]], K.lin(g, 0, y, 0, y1, [[0, `rgba(130,245,235,${0.42 * a})`], [1, `rgba(130,245,235,${0.05 * a})`]]));
  g.lineWidth = 0.7;
  for (let k = 1; k <= 5; k++) { const t = k / 6; g.strokeStyle = `rgba(190,255,245,${(0.75 - t * 0.5) * a})`; g.beginPath(); g.ellipse(x, y + (y1 - y) * t, w * t, w * t * 0.16, 0, 0, Math.PI); g.stroke(); }
  for (const d of [-1, 1]) K.line(g, [[x, y], [x + d * w, y1]], `rgba(170,255,245,${0.5 * a})`, 0.6);
}

export default (g, r) => {
  K.sky(g, [[0, '#33200f'], [0.3, '#96601f'], [0.58, '#f0c874'], [0.8, '#b87a34'], [1, '#5a3418']], 0, null);
  K.sun(g, 304, 36, 6, '255,236,180', 0.9);
  for (let i = 0; i < 6; i++) K.billow(g, r, i * 70 + r() * 30, 92 + (r() - 0.5) * 10, 110, 22, '#ffe6ac', 0.45, 7);   // far cloud tops
  // two more mappers, far off, each sweeping its own strip
  fan(g, 60, 92, 122, 16, 0.6); K.blimp(g, 60, 80, 36, '#d8c8a8'); fan(g, 316, 104, 126, 11, 0.5); K.blimp(g, 316, 96, 24, '#d0c0a0');
  // the break in the deck and what the radar sees through it
  radarMap(g, r, 180, 146, 116, 31);
  for (let i = 0; i < 22; i++) {                                      // the cloud rim round the break: bright behind, in shadow in front
    const a = i / 22 * Math.PI * 2, front = Math.sin(a) > 0.15;
    K.billow(g, r, 180 + Math.cos(a) * 126, 146 + Math.sin(a) * 35, 70, 22, front ? '#a86a34' : '#ffe2a4', front ? 0.75 : 0.7, 6);
  }
  fan(g, 180, 99, 152, 84);
  // the airship: a pale envelope with the survey's teal caps, the dish under the gondola
  K.blimp(g, 180, 58, 156, '#e8dec6');
  g.fillStyle = '#2a8a8a'; g.beginPath(); g.ellipse(180, 58, 78, 26.5, 0, -0.5, 0.5); g.fill();
  K.line(g, [[180, 95], [180, 98]], '#5a5e68', 2); K.disc(g, 180, 99, 10, '#d8dee4', 3); K.glow(g, 180, 100, 16, 'rgba(150,255,240,A)', 0.9);
};
