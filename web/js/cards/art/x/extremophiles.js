// Extremophiles -- life in the clouds, close up: a droplet of sulphuric acid hanging in the amber haze, and inside it
// a colony of violet microbes, thriving where nothing should.
import * as K from '../kit.js';
const { W, H } = K;

// a hanging droplet with whatever paint(g) draws inside it
function droplet(g, x, y, R, paint) {
  g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip();
  g.fillStyle = K.rad(g, x, y + R * 0.3, R * 0.1, x, y, R, [[0, 'rgba(255,236,150,0.5)'], [0.7, 'rgba(232,170,60,0.45)'], [1, 'rgba(120,60,10,0.75)']]); g.fillRect(x - R, y - R, R * 2, R * 2);
  if (paint) paint(g);
  g.fillStyle = K.rad(g, x - R * 0.42, y - R * 0.46, 0, x - R * 0.42, y - R * 0.46, R * 0.6, [[0, 'rgba(255,255,255,0.8)'], [0.3, 'rgba(255,255,240,0.25)'], [1, 'rgba(255,255,240,0)']]); g.fillRect(x - R, y - R, R * 2, R * 2);
  g.restore();
  g.strokeStyle = 'rgba(255,248,210,0.75)'; g.lineWidth = Math.max(0.6, R * 0.03); g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = R * 0.05; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, R * 0.86, 0.5, 1.3); g.stroke();
}

export default (g, r) => {
  g.fillStyle = K.rad(g, 230, 60, 10, 180, 90, 260, [[0, '#f8d478'], [0.5, '#b87424'], [1, '#3a1c08']]); g.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) K.billow(g, r, r() * W, r() * H, 130, 60, i % 2 ? '#ffe090' : '#6a3810', 0.3, 5);
  for (let i = 0; i < 16; i++) { const x = r() * W, y = r() * H, R = 3 + r() * 9; K.disc(g, x, y, R, 'rgba(255,232,160,0.16)'); g.strokeStyle = 'rgba(255,240,190,0.25)'; g.lineWidth = 0.5; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke(); }   // far droplets, out of focus
  droplet(g, 70, 54, 20, (gg) => K.cells(gg, r, 70, 54, 15, 5, '#b060e0', 'rod', 3)); droplet(g, 300, 128, 26, (gg) => K.cells(gg, r, 300, 128, 20, 7, '#d070c0', 'rod', 3.4)); droplet(g, 296, 40, 10); droplet(g, 52, 138, 13);
  droplet(g, 180, 92, 74, (gg) => {
    K.glow(gg, 190, 100, 60, 'rgba(220,130,255,A)', 0.35);
    K.cells(gg, r, 180, 96, 60, 10, '#7a3ac0', 'spiral', 7); K.cells(gg, r, 180, 96, 58, 16, '#c070ff', 'rod', 7);
    for (let i = 0; i < 6; i++) {                                       // the big ones: fat capsules with a whip tail
      const x = 136 + r() * 90, y = 60 + r() * 70, a = r() * 7, s = 9 + r() * 5, c = Math.cos(a), sn = Math.sin(a);
      K.line(gg, [[x - c * s, y - sn * s], [x - c * s * 1.7 + sn * 4, y - sn * s * 1.7 - c * 4], [x - c * s * 2.4 - sn * 4, y - sn * s * 2.4 + c * 4], [x - c * s * 3.1, y - sn * s * 3.1]], 'rgba(240,190,255,0.75)', 0.9, true);
      K.line(gg, [[x - c * s, y - sn * s], [x + c * s, y + sn * s]], '#5a2496', s * 0.95); K.line(gg, [[x - c * s, y - sn * s], [x + c * s, y + sn * s]], '#c684ff', s * 0.68);
      K.disc(gg, x + c * s * 0.3 - sn * s * 0.12, y + sn * s * 0.3 + c * s * 0.12, s * 0.2, 'rgba(255,240,255,0.75)'); K.disc(gg, x - c * s * 0.4, y - sn * s * 0.4, s * 0.16, 'rgba(70,20,110,0.7)');
    }
    for (let i = 0; i < 14; i++) K.disc(gg, 120 + r() * 120, 40 + r() * 110, 0.8 + r() * 1.8, 'rgba(255,250,220,0.5)');
  });
};
