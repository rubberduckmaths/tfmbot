// Dirigibles -- a convoy of rigid airships strung out across a red Venusian sunset, the lead ship close and huge, its
// bronze skin lit from underneath by the sun on the clouds, propellers turning.
import * as K from '../kit.js';

// a rigid airship, nose to the left, length L, lit from below
function zep(g, x, y, L, rot, det = true) {
  const h = L * 0.14;
  g.save(); g.translate(x, y); g.rotate(rot);
  for (const d of [-1, 1]) K.poly(g, [[L * 0.3, d * h * 0.5], [L * 0.52, d * h * 1.25], [L * 0.56, d * h * 1.1], [L * 0.46, 0]], d < 0 ? K.lin(g, 0, -h * 1.25, 0, 0, [[0, '#5a2a2a'], [1, '#2c1418']]) : K.lin(g, 0, 0, 0, h * 1.25, [[0, '#8a4028'], [1, '#f09a50']]));   // tail fins
  g.beginPath(); g.moveTo(-L / 2, 0); g.bezierCurveTo(-L * 0.42, -h * 1.25, L * 0.2, -h * 1.2, L / 2, 0); g.bezierCurveTo(L * 0.2, h * 1.2, -L * 0.42, h * 1.25, -L / 2, 0); g.closePath();
  g.fillStyle = K.lin(g, 0, -h, 0, h, [[0, '#4a2420'], [0.5, '#7a3a26'], [0.82, '#e88a40'], [1, '#ffd080']]); g.fill();
  if (det) {
    g.save(); g.clip(); g.strokeStyle = 'rgba(30,10,10,0.3)'; g.lineWidth = 0.6;
    for (let i = -4; i <= 4; i++) { g.beginPath(); g.ellipse(i * L * 0.1, 0, L * 0.03, h * 1.1, 0, 0, 7); g.stroke(); }
    for (const k of [-0.5, 0, 0.5]) { g.beginPath(); g.moveTo(-L / 2, h * k * 0.3); g.quadraticCurveTo(0, h * k * 1.9, L / 2, 0); g.stroke(); }
    g.restore();
    // the gondola: a boat hull under the keel, its belly catching the light off the clouds, a row of lit windows
    g.beginPath(); g.moveTo(-L * 0.25, h * 0.86); g.lineTo(L * 0.03, h * 0.93); g.quadraticCurveTo(L * 0.035, h * 1.2, -L * 0.01, h * 1.27); g.lineTo(-L * 0.2, h * 1.27); g.quadraticCurveTo(-L * 0.25, h * 1.2, -L * 0.25, h * 0.86); g.closePath();
    g.fillStyle = K.lin(g, 0, h * 0.9, 0, h * 1.27, [[0, '#2a1418'], [0.6, '#5a2a22'], [1, '#e08a44']]); g.fill();
    g.fillStyle = 'rgba(255,214,140,0.95)'; for (let i = 0; i < 9; i++) g.fillRect(-L * 0.225 + i * L * 0.026, h * 1.03, L * 0.014, h * 0.09);
    for (const px of [0.1, 0.27]) { K.line(g, [[L * px, h * 0.7], [L * px, h * 1.12]], '#2a1616', 1.4); g.fillStyle = '#3a2020'; g.beginPath(); g.roundRect(L * px - 6, h * 1.08, 14, 5, 2.5); g.fill(); K.disc(g, L * px + 9, h * 1.1, 1.2, 'rgba(255,230,200,0.5)', h * 0.42); }
  }
  g.restore();
}

export default (g, r) => {
  K.sky(g, [[0, '#240a1c'], [0.38, '#7a2430'], [0.66, '#f0703a'], [0.82, '#ffcc70'], [1, '#8a3a2a']], 0, null);
  K.sun(g, 52, 142, 7, '255,196,120', 0.85);
  for (let i = 0; i < 6; i++) K.billow(g, r, 250 + r() * 100, 150 - i * 12, 80 - i * 8, 30, i % 2 ? '#a83a30' : '#5a1c26', 0.7, 6);      // a cloud tower on the right
  for (let i = 0; i < 6; i++) K.billow(g, r, 268 + r() * 30, 150 - i * 12, 20, 20, '#ffa860', 0.35, 4);
  for (let i = 0; i < 10; i++) K.billow(g, r, i * 42 + r() * 20, 160 + r() * 12, 110, 24, i % 2 ? '#ffb468' : '#8a2c2c', 0.65, 7);
  zep(g, 318, 40, 20, -0.05, false); zep(g, 280, 50, 34, -0.07, false); zep(g, 226, 34, 56, -0.09); zep(g, 90, 44, 44, -0.1);
  zep(g, 176, 94, 216, -0.12);
  K.flock(g, r, 60, 96, 5, 3, 'rgba(40,10,20,0.6)');
};
