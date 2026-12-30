// Spin-Inducing Asteroid -- close in over Venus: a mountain of rock comes down the sky on a tail of fire to skim the
// cloud tops along the way the planet turns, and the cream cloud swirls are already being dragged out after it.
import * as K from '../kit.js';

export default (g, r) => {
  K.backdrop(g, r, 'space', { stars: 120, starY: 1 }); K.nebula(g, r, ['#3a2a6a', '#6a2a3a'], 4, 0.13);
  const X = 262, Y = 232, R = 196;                                    // Venus, huge, low right; lit from the upper left
  K.planet(g, r, X, Y, R, 'venus', { light: [-0.5, -0.85], night: 0.85, atmW: -0.2, term: 0.14 });
  // the asteroid, upper left of centre, heading right along the limb; fire trail back up to the corner
  const ax = 150, ay = 62;
  K.comet(g, r, ax, ay, 190, 0.34, '255,160,80', 13); K.comet(g, r, ax + 4, ay + 6, 120, 0.3, '255,226,170', 5);
  // the scar ahead and under it: the cloud tops on fire, and air thrown off the limb
  for (const [w, c] of [[11, 'rgba(255,120,40,0.25)'], [5, 'rgba(255,180,90,0.55)'], [1.6, 'rgba(255,246,220,0.95)']]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.arc(X, Y, R + 1, -2.3, -1.72); g.stroke(); }
  for (let i = 0; i < 8; i++) K.billow(g, r, X + Math.cos(-2.3 + i * 0.07) * (R + 6), Y + Math.sin(-2.3 + i * 0.07) * (R + 6) - i * 0.6, 26, 10, i % 2 ? '#ffd49a' : '#ffb070', 0.32, 4);
  K.glow(g, ax + 18, ay + 20, 70, 'rgba(255,170,80,A)', 0.55);
  K.asteroid(g, r, ax, ay, 30, { glow: true, gx: 0.55, gy: 0.6, col: '#7a6658' });
  g.strokeStyle = 'rgba(255,230,180,0.85)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(ax, ay, 33, 26, 0, -0.5, 1.9); g.stroke();   // the bow of heat on its leading side
  K.sparks(g, r, ax - 30, ay - 6, 46, 40, '255,214,150'); K.sparks(g, r, ax + 46, ay + 26, 30, 24, '255,240,200');
  for (const [x, y, s] of [[60, 132, 5], [34, 96, 3], [92, 160, 3.5]]) K.asteroid(g, r, x, y, s);     // fragments left behind
};
