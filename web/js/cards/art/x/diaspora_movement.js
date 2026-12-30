// Diaspora Movement -- the leavers have come down on an ice moon under Jupiter: a column of settlers with their flag
// walks from the landed ship to the first habitats, and another ship is on its way down.
import * as K from '../kit.js';
const { H } = K;

export default (g, r) => {
  K.backdrop(g, r, 'space', { stars: 120, starY: 0.7 });
  K.planet(g, r, 250, 54, 76, 'jupiter', { light: [-0.8, -0.3], night: 0.85 });
  g.save(); g.beginPath(); g.arc(250, 54, 75, 0, 7); g.clip();                                  // the bands curl and shear: streaks and eddies on the lit side
  for (let i = 0; i < 34; i++) { const xx = 250 + (r() - 0.8) * 100, yy = 54 + (r() - 0.5) * 130, w = 14 + r() * 34, k = () => (r() - 0.5) * 7; K.line(g, [[xx - w, yy], [xx - w * 0.4, yy + k()], [xx + w * 0.3, yy + k()], [xx + w, yy + k() * 0.5]], i % 2 ? 'rgba(255,242,220,0.2)' : 'rgba(110,56,30,0.22)', 1 + r() * 3.4, true); }
  for (const [ex, ey, s] of [[208, 30, 5], [226, 96, 4], [196, 62, 3.4]]) { K.disc(g, ex, ey, s * 1.7, 'rgba(250,236,210,0.5)', s); K.disc(g, ex, ey, s, 'rgba(170,96,56,0.5)', s * 0.5); }
  g.restore();
  K.planet(g, r, 92, 34, 6, 'io', { light: [-0.8, -0.3] });
  K.ridge(g, r, 0.66, 12, '#5a6a80', { lit: '#ffe8c8', rough: 1.4, depth: 30 });
  const hy = K.ground(g, r, 0.74, '#8a9cb0', { far: false, lit: '#fff0d8', amp2: 4 });
  g.strokeStyle = 'rgba(40,60,90,0.4)'; g.lineWidth = 0.6; for (let i = 0; i < 9; i++) { const x = r() * 360, y = hy + 8 + r() * 36; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + r() * 40, y + (r() - 0.5) * 8); g.stroke(); }   // cracks in the ice
  // the ship that brought them, ramp down, and the one still coming
  K.rocket(g, r, 92, hy - 36, 84, -Math.PI / 2, { col: '#d8dce4', stripe: '#c04030', fin: '#7a2a20' });
  K.poly(g, [[98, hy + 4], [124, hy + 12], [120, hy + 14], [96, hy + 8]], '#5a606c'); K.glow(g, 98, hy + 2, 10, 'rgba(255,220,150,A)', 0.9);
  K.rocket(g, r, 156, 40, 26, -Math.PI / 2, { flame: 22, col: '#c8ccd4' });
  // the first habitats
  K.hab(g, 262, hy + 8, 60, 14, '#c8ccd4', { stripe: '#c04030' }); K.dome(g, 250, hy + 4, 14, { tint: '#ffe0b0', lit: 'rgba(255,214,140,A)' }); K.mast(g, 318, hy + 6, 36);
  // the column, nearest biggest, the flag at its head
  for (let i = 0; i < 9; i++) { const t = i / 8, x = 132 + t * 112 - Math.sin(t * 3) * 10, s = 15 + (1 - Math.abs(t - 0.45) * 1.6) * 20; K.figure(g, x, hy + 14 + (s - 13) * 1.1, s, i % 3 ? '#e8e4dc' : '#e0b890', { visor: '#ffb040' }); }
  K.line(g, [[198, hy + 30], [198, hy - 16]], '#d8dce4', 1.2); K.poly(g, [[198, hy - 16], [222, hy - 11], [198, hy - 3]], K.lin(g, 198, 0, 222, 0, [[0, '#e08a3a'], [1, '#a04a20']]));
  K.rocks(g, r, 8, hy + 34, H, '#5a6a7c', '#fff0e0');
};
