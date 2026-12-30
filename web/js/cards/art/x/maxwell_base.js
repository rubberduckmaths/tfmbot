// Maxwell Base -- Maxwell Montes, the highest mountain on Venus, stands out of the murk with its cap of metal frost;
// on a shelf below the summit sit the armoured domes of the base, lit, with a lander coming down to the pad.
import * as K from '../kit.js';

export default (g, r) => {
  K.sky(g, [[0, '#4a4614'], [0.35, '#9a8c2c'], [0.7, '#ecd464'], [1, '#f0a040']], 0, null);
  for (let i = 0; i < 6; i++) K.billow(g, r, i * 70 + r() * 30, 12 + r() * 16, 120, 24, '#2a280c', 0.4, 7);
  K.ridge(g, r, 0.62, 22, '#8a7a30', { lit: '#fff0a0', rough: 1.3, depth: 50 });
  // the massif: a jagged crest, a lit west face and a dark east face split along a crooked spur, and the pale metal
  // frost that coats everything above the "snow line", thinning downward
  const crest = [[6, 180], [40, 140], [66, 130], [88, 108], [104, 112], [124, 84], [140, 78], [152, 54], [166, 48], [178, 26], [190, 20], [200, 32], [214, 36], [226, 58], [244, 64], [258, 88], [276, 92], [296, 118], [322, 130], [356, 180]];
  const spur = [[190, 20], [184, 46], [196, 70], [186, 100], [204, 130], [198, 180]];
  K.poly(g, crest, K.lin(g, 0, 20, 0, 180, [[0, '#5a3824'], [1, '#2a160e']]));
  g.save(); g.beginPath(); crest.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.clip();
  K.poly(g, [[0, 180], [0, 0], ...spur], K.lin(g, 40, 0, 200, 0, [[0, 'rgba(230,170,90,0.5)'], [1, 'rgba(200,130,70,0.15)']]));
  K.poly(g, [[360, 180], [360, 0], ...spur], 'rgba(8,4,4,0.5)');
  for (let i = 0; i < 16; i++) { const x = 60 + r() * 250, y = 50 + r() * 110, dx = x < 195 ? -1 : 1; K.line(g, [[x, y], [x + dx * (4 + r() * 8), y + 10 + r() * 14], [x + dx * (10 + r() * 14), y + 26 + r() * 20]], x < 195 ? 'rgba(40,16,8,0.35)' : 'rgba(120,70,40,0.25)', 0.8 + r() * 1.8, true); }
  g.fillStyle = K.lin(g, 0, 18, 0, 96, [[0, 'rgba(236,242,248,0.98)'], [0.45, 'rgba(206,216,228,0.75)'], [1, 'rgba(200,210,224,0)']]); g.fillRect(0, 0, 360, 100);
  K.poly(g, [[360, 100], [360, 0], ...spur.slice(0, 4)], 'rgba(20,24,40,0.45)');
  for (let i = 0; i < 40; i++) K.disc(g, 130 + r() * 120, 30 + r() * 62, 0.4 + r() * 0.8, `rgba(255,255,255,${0.3 + r() * 0.6})`);   // glints in the frost
  g.restore();
  K.glow(g, 184, 30, 34, 'rgba(235,245,255,A)', 0.4);
  // the base on its shelf
  K.poly(g, [[108, 118], [228, 118], [244, 128], [96, 128]], K.lin(g, 0, 118, 0, 128, [[0, '#a89070'], [1, '#3a2418']]));
  for (const [x, s] of [[130, 18], [166, 26], [200, 16]]) { g.fillStyle = K.rad(g, x - s * 0.4, 118 - s * 0.5, 1, x, 118, s, [[0, '#f4f0e0'], [0.5, '#a8a498'], [1, '#3a3830']]); g.beginPath(); g.ellipse(x, 118, s, s * 0.8, 0, Math.PI, 0); g.fill(); K.lights(g, r, x - s * 0.7, x + s * 0.7, 114, 7, '255,220,140', 3); }
  K.pipe(g, 136, 198, 119, 2.5, '#b8b0a0'); K.mast(g, 120, 118, 26, '#c8c8c0'); K.glow(g, 166, 110, 40, 'rgba(255,214,140,A)', 0.4);
  K.disc(g, 222, 119, 12, '#4a4a4a', 3); K.glow(g, 222, 118, 8, 'rgba(120,255,180,A)', 0.8);
  K.rocket(g, r, 222, 86, 24, -Math.PI / 2, { flame: 16, col: '#f0f0f0', fin: '#c8a020' });
  for (let i = 0; i < 6; i++) K.billow(g, r, i * 72 + r() * 20, 150 + r() * 14, 130, 26, i % 2 ? '#f0c060' : '#c8842c', 0.55, 7);   // the murk it stands out of
  K.haze(g, 120, 180, '#ff9030', 0.3); K.lightning(g, r, 314, 30, 96, '255,244,190');
};
