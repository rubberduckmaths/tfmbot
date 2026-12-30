// Event Analysts -- the forecasting room: a hologram of Mars turns over the projector table, the coming events pinned
// on it (a storm spinning up, an impact track, red alerts), and the analysts stand round it reading what it means.
import * as K from '../kit.js';

// an analyst as a dark standing shape (the kit's people), rimmed with the hologram's light on the side that faces it
// (rd = 1: light from the right); seed fixes the build and stance
function analyst(g, x, base, h, rd, seed) {
  K.people(g, K.srand(seed), x + rd * Math.max(0.9, h * 0.016), base, 1, h, '#5ad0e0');
  K.people(g, K.srand(seed), x, base, 1, h, '#0a1826');
}

export default (g, r) => {
  K.room(g, r, { wall: '#10283a', fy: 144, glow: '#40c0d0' });
  K.glow(g, 180, 90, 190, 'rgba(60,190,220,A)', 0.3);
  K.screen(g, r, 22, 34, 46, 34, 'chart', '255,150,90'); K.screen(g, r, 22, 76, 46, 30, 'lines'); K.screen(g, r, 292, 34, 46, 34, 'bars'); K.screen(g, r, 292, 76, 46, 30, 'chart', '255,150,90');
  // the table and its light cone
  K.poly(g, [[150, 150], [210, 150], [232, 36], [128, 36]], K.lin(g, 0, 150, 0, 40, [[0, 'rgba(90,230,240,0.28)'], [1, 'rgba(90,230,240,0)']]));
  K.disc(g, 180, 156, 70, '#0e1c2a', 12); K.disc(g, 180, 153, 70, '#22384a', 12); K.disc(g, 180, 152, 26, 'rgba(140,250,255,0.9)', 4); K.glow(g, 180, 150, 40, 'rgba(120,240,255,A)', 0.7);
  // the globe: a ghost of Mars in the projector's light, graticule over it
  const x = 180, y = 80, R = 50;
  K.glow(g, x, y, R * 1.7, 'rgba(80,220,240,A)', 0.35);
  g.save(); g.globalAlpha = 0.6; K.planet(g, r, x, y, R, 'mars', { light: [-0.5, -0.6], night: 0.5 }); g.restore();
  K.disc(g, x, y, R, 'rgba(60,210,235,0.2)');
  g.strokeStyle = 'rgba(150,245,255,0.5)'; g.lineWidth = 0.5;
  for (let i = 1; i < 4; i++) { g.beginPath(); g.ellipse(x, y, R * i / 4, R, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(x, y + R * (i - 2) * 0.45, R * Math.sqrt(1 - ((i - 2) * 0.45) ** 2), R * 0.12, 0, 0, 7); g.stroke(); }
  g.strokeStyle = 'rgba(170,250,255,0.9)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke();
  // the events: a dust storm spiral, an impact track, alerts
  g.strokeStyle = 'rgba(255,224,150,0.9)'; g.lineWidth = 1.1; g.beginPath(); for (let t = 0; t < 40; t++) { const a = t * 0.42, d = 1 + t * 0.4, px = 158 + Math.cos(a) * d, py = 92 + Math.sin(a) * d * 0.7; t ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke();
  K.orbit(g, 232, 24, 62, 46, 0.5, 'rgba(255,150,100,0.9)', 1.2, 2.9); K.asteroid(g, r, 256, 30, 5, { glow: true });
  for (const [px, py, s] of [[203, 66, 9], [190, 108, 6], [146, 60, 5]]) { K.glow(g, px, py, s * 1.6, 'rgba(255,80,60,A)', 0.9); K.disc(g, px, py, 1.6, '#fff0e0'); g.strokeStyle = 'rgba(255,110,90,0.9)'; g.lineWidth = 0.8; g.beginPath(); g.arc(px, py, s, 0, 7); g.stroke(); }
  K.line(g, [[203, 66], [256, 30]], 'rgba(255,150,100,0.5)', 0.6);
  analyst(g, 116, 153, 46, 1, 3); analyst(g, 250, 153, 48, -1, 5); analyst(g, 228, 159, 40, -1, 8);
  analyst(g, 80, 196, 104, 1, 11); analyst(g, 288, 198, 100, -1, 14);
};
