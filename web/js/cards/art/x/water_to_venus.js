// Water to Venus -- an ice comet, steered in from the outer system, comes down on Venus's cloud tops; its water
// streams back as a long white tail, and the fragments ahead of it are already going in.
import * as K from '../kit.js';

// Venus: a cream ball of swirled cloud, the streaks bent into sideways chevrons
function venus(g, r, x, y, R, o) {
  K.sphere(g, x, y, R, (gg) => {
    gg.fillStyle = '#ecd08c'; gg.fillRect(x - R, y - R, R * 2, R * 2); gg.lineCap = 'round';
    for (let i = 0; i < 30; i++) { const v = i / 29 * 2 - 1; gg.strokeStyle = K.rgba(['#fff8d8', '#c08a38', '#f6e0a0'][i % 3], 0.2 + r() * 0.22); gg.lineWidth = R * (0.03 + r() * 0.09);
      gg.beginPath(); gg.moveTo(x - R * 1.1, y + v * R * (1.3 + r() * 0.4)); gg.quadraticCurveTo(x + R * (r() * 0.7 - 0.1), y + v * R * 0.3, x + R * 1.1, y + v * R * (1.1 + r() * 0.5)); gg.stroke(); }
  }, { atm: '#ffe9a0', ...o });
}

export default (g, r) => {
  K.backdrop(g, r, 'space', { stars: 130, starY: 0.75 });
  venus(g, r, 262, 240, 152, { light: [-0.6, -0.7], night: 0.8, atmW: -0.2 });
  g.save(); g.beginPath(); g.arc(262, 240, 151, 0, 7); g.clip();     // cloud streaks, and the bruise where the first pieces went in
  for (let i = 0; i < 12; i++) K.billow(g, r, 130 + (i * 59) % 240 + r() * 20, 112 + (i % 4) * 18 + r() * 8, 120, 7, i % 2 ? '#fff2c4' : '#a8702c', 0.32, 7);
  K.glow(g, 232, 118, 34, 'rgba(255,250,235,A)', 0.75); K.glow(g, 262, 132, 16, 'rgba(255,250,235,A)', 0.6);
  for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(255,255,245,${0.5 - i * 0.14})`; g.lineWidth = 0.8; g.beginPath(); g.ellipse(232, 118, 14 + i * 11, 4 + i * 3, 0.2, 0, 7); g.stroke(); }
  g.restore();
  for (const [x, y, L, s] of [[226, 108, 60, 1.6], [254, 124, 44, 1.2], [206, 82, 70, 1.4]]) K.comet(g, r, x, y, L, 0.56, '215,240,255', s);
  K.billow(g, r, 120, 44, 120, 26, '#c8e6ff', 0.16, 9);              // the wide, thin outer tail
  K.comet(g, r, 172, 76, 250, 0.56, '200,235,255', 8); K.comet(g, r, 172, 76, 200, 0.5, '230,245,255', 4); K.glow(g, 172, 76, 46, 'rgba(210,238,255,A)', 0.75);
  K.asteroid(g, r, 172, 76, 17, { ice: true, col: '#d4e6f2' }); K.glow(g, 184, 84, 24, 'rgba(240,252,255,A)', 0.9);
  K.sparks(g, r, 150, 62, 44, 34, '225,245,255');
};
