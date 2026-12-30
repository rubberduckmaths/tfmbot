// Rotator Impacts -- Venus seen from over its pole, its clouds wound in a slow spiral: asteroids are steered in one after
// another to graze its limb, all the same way round, each hit a flash that pushes the planet's spin a little faster.
import * as K from '../kit.js';

export default (g, r) => {
  K.backdrop(g, r, 'space', { stars: 150, starY: 1 }); K.nebula(g, r, ['#2a1a40', '#40201a'], 4, 0.16);
  const cx = 180, cy = 96, R = 62;
  K.sphere(g, cx, cy, R, (gg) => {
    gg.fillStyle = K.rad(gg, cx, cy, R * 0.1, cx, cy, R * 1.05, [[0, '#f8ecc0'], [0.55, '#efd794'], [1, '#d9b062']]); gg.fillRect(cx - R, cy - R, R * 2, R * 2);
    // the polar spiral: cloud bands winding out from the pole (anticlockwise, the way the strikes push), soft and wide
    // first, then tighter, then fine streaks along the same flow
    const arm = (a0, t0, t1, col, lw) => { gg.strokeStyle = col; gg.lineWidth = lw; gg.lineCap = 'round'; gg.beginPath();
      for (let k = 0; k <= 28; k++) { const t = t0 + (t1 - t0) * k / 28, a = a0 - t * 3.6, d = R * (0.05 + 1.02 * Math.pow(t, 0.85)); k ? gg.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d) : gg.moveTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); } gg.stroke(); };
    for (let k = 0; k < 5; k++) { const a0 = k * 1.257 + r() * 0.3; arm(a0, 0.04, 1, 'rgba(176,124,48,0.13)', R * 0.2); arm(a0, 0.06, 1, 'rgba(176,124,48,0.16)', R * 0.1); arm(a0 + 0.1, 0.1, 1, 'rgba(160,104,40,0.14)', R * 0.04); arm(a0 + 0.63, 0.08, 1, 'rgba(255,250,226,0.3)', R * 0.07); }
    for (let i = 0; i < 46; i++) { const t0 = r() * 0.8, c = r() < 0.5; arm(r() * 6.3, t0, t0 + 0.12 + r() * 0.3, c ? `rgba(170,116,44,${0.1 + r() * 0.14})` : `rgba(255,250,226,${0.12 + r() * 0.18})`, 0.6 + r() * 1.6); }
    K.glow(gg, cx, cy, R * 0.26, 'rgba(150,96,40,A)', 0.5); gg.strokeStyle = 'rgba(255,248,220,0.55)'; gg.lineWidth = 1.6; gg.beginPath(); gg.ellipse(cx, cy, R * 0.09, R * 0.05, 0.6, 0.4, 5.2); gg.stroke();   // the eye of the polar vortex
  }, { light: [-0.7, -0.5], night: 0.75, atm: '#ffe0a0', atmW: -0.1 });
  // three grazing strikes, each coming in along the tangent, anticlockwise
  for (const [a, L, s] of [[-2.3, 150, 9], [-0.25, 110, 6], [1.9, 90, 5]]) {
    const x = cx + Math.cos(a) * (R + 1), y = cy + Math.sin(a) * (R + 1), ta = a + Math.PI / 2;      // the direction of travel
    K.comet(g, r, x, y, L, ta, '255,170,90', s * 0.55); K.asteroid(g, r, x - Math.cos(ta) * s, y - Math.sin(ta) * s, s, { glow: true, gx: Math.cos(ta) * 0.7, gy: Math.sin(ta) * 0.7 });
    K.blast(g, r, x, y, s * 2.2); K.sparks(g, r, x + Math.cos(ta) * 16, y + Math.sin(ta) * 16, 22, 26, '255,220,160');
    g.strokeStyle = 'rgba(255,226,170,0.5)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R + 4, a, a + 0.9); g.stroke();   // the shock running on round the limb
  }
  for (const [x, y, s] of [[40, 150, 7], [70, 36, 4], [322, 36, 5]]) K.asteroid(g, r, x, y, s);     // more on the way, and the tug that steers them
  K.ship(g, r, 58, 136, 30, { rot: -0.5 });
};
