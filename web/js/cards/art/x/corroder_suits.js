// Corroder Suits -- a worker in a heavy acid-proof suit, close up, in the sulphur rain on Venus's surface: pale ceramic
// plating streaked by the acid, the drops hissing to vapour on helmet and shoulders; a second suit and their crawler
// behind in the green-yellow murk.
import * as K from '../kit.js';
const { H } = K;

export default (g, r) => {
  K.sky(g, [[0, '#2a280a'], [0.4, '#857520'], [0.7, '#e0cc58'], [1, '#f4e890']], 0.72, '#fff4a0');
  for (let i = 0; i < 6; i++) K.billow(g, r, i * 70 + r() * 30, 14 + r() * 20, 130, 30, '#3a340c', 0.55, 7);
  K.glow(g, 120, 96, 120, 'rgba(255,246,170,A)', 0.5);                 // where the sun stands behind the overcast
  K.ridge(g, r, 0.66, 20, '#7a6a24', { lit: '#fff0a0', rough: 1.4, depth: 40 });
  const hy = K.ground(g, r, 0.78, '#4a3e16', { far: false, lit: '#f0e080', amp2: 3 });
  for (let i = 0; i < 8; i++) K.disc(g, r() * 360, hy + 8 + r() * 30, 14 + r() * 26, 'rgba(244,236,140,0.25)', 2 + r() * 2.5);   // acid pools
  K.rover(g, 288, hy + 6, 44, '#a8a060', { glass: 'rgba(160,255,220,0.9)', beam: false }); K.figure(g, 64, hy + 12, 46, '#c8c0a0', { visor: '#70f0d0', dir: 1, pose: 'walk' });
  K.haze(g, hy - 50, hy + 16, '#e8dc80', 0.4); K.rain(g, r, 90, '240,246,160', 0.3, 12);
  // the suit, from the thighs up (the kit's suited figure, large), its visor glowing in the murk
  const X = 172, B = 246, S = 214, hx = X + 0.012 * S, hcy = B - 0.888 * S, hR = 0.112 * S;
  K.figure(g, X, B, S, '#d2caa2', { visor: '#48d8c0', dir: 1, pose: 'stand', shadow: false });
  K.glow(g, hx + 9, hcy, 46, 'rgba(110,255,225,A)', 0.35);
  // acid-proof trim: an orange seal ring at the collar and the cuff of the near arm
  g.strokeStyle = '#d0702a'; g.lineWidth = 2.6; g.lineCap = 'round';
  g.beginPath(); g.ellipse(hx, B - 0.8 * S, 0.084 * S, 0.027 * S, 0, 0.1, Math.PI - 0.1); g.stroke();
  // corrosion streaks down the plating
  g.lineWidth = 1.1; for (let i = 0; i < 18; i++) { const sx = X - 22 + r() * 46, sy = 84 + r() * 70; g.strokeStyle = `rgba(120,70,20,${0.25 + r() * 0.35})`; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + (r() - 0.5) * 2, sy + 5 + r() * 12); g.stroke(); }
  // rain breaking on helmet and shoulders, and boiling off as vapour
  for (let i = 0; i < 14; i++) {
    const sx = hx - 50 + r() * 72, dx = Math.abs(sx - hx), sy = dx < hR - 1 ? hcy - Math.sqrt(hR * hR - dx * dx) : B - 0.815 * S;   // the helmet, or the top of the pack
    K.billow(g, r, sx, sy - 5, 12, 8, '#fffff0', 0.25, 3); K.disc(g, sx, sy, 1, 'rgba(255,255,230,0.95)'); K.line(g, [[sx - 2.5, sy - 2.5], [sx, sy], [sx + 2.5, sy - 2.5]], 'rgba(255,255,230,0.6)', 0.5);
  }
  K.rain(g, r, 40, '250,252,190', 0.3, 16);
};
