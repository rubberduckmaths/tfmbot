// Sister Planet Support -- Earth and Venus, the sister worlds, in one sky: a lane of freighters runs from the blue one
// to the golden one, their drive lights strung out like beads along the transfer orbit.
import * as K from '../kit.js';

// Earth's face inside the sphere clip: deep ocean, a few grouped continents (green, tan toward their hearts), ice at
// the poles, and curled bands of cloud
function earthFace(g, r, x, y, R) {
  g.fillStyle = K.rad(g, x + R * 0.3, y - R * 0.3, R * 0.1, x, y, R * 1.1, [[0, '#3a82c8'], [0.6, '#1f5aa0'], [1, '#123a78']]); g.fillRect(x - R, y - R, R * 2, R * 2);
  for (const [cx, cy, s, n] of [[0.3, -0.42, 0.34, 7], [0.52, 0.2, 0.26, 6], [-0.25, -0.1, 0.3, 6], [-0.05, 0.55, 0.22, 5], [0.85, -0.3, 0.2, 4]]) {
    const px = x + cx * R, py = y + cy * R, S = s * R;
    for (let i = 0; i < n; i++) K.blob(g, r, px + (r() - 0.5) * S * 1.5, py + (r() - 0.5) * S * 1.1, S * (0.35 + r() * 0.4), S * (0.28 + r() * 0.35), i % 3 ? '#3f8a4c' : '#2f7444', 0.3, 8);
    for (let i = 0; i < 3; i++) K.blob(g, r, px + (r() - 0.5) * S * 0.7, py + (r() - 0.5) * S * 0.5, S * (0.18 + r() * 0.2), S * (0.12 + r() * 0.16), i ? 'rgba(190,170,110,0.75)' : 'rgba(120,150,80,0.8)', 0.3, 7);
  }
  K.disc(g, x + R * 0.1, y - R * 0.98, R * 0.42, 'rgba(245,250,255,0.9)', R * 0.14); K.disc(g, x - R * 0.1, y + R * 0.99, R * 0.4, 'rgba(245,250,255,0.85)', R * 0.12);
  g.lineCap = 'round';
  for (let i = 0; i < 16; i++) {                                     // cloud: long curled bands, and a few knots of it
    const cx = x + (r() - 0.5) * R * 1.7, cy = y + (r() - 0.5) * R * 1.7, rr = R * (0.18 + r() * 0.4), a = r() * 6.3;
    for (const [w, al] of [[R * (0.05 + r() * 0.05), 0.22], [R * 0.025, 0.5]]) { g.strokeStyle = `rgba(255,255,255,${al})`; g.lineWidth = w; g.beginPath(); g.ellipse(cx, cy, rr, rr * 0.42, -0.25, a, a + 0.9 + r() * 1.3); g.stroke(); }
  }
  for (let i = 0; i < 5; i++) K.billow(g, r, x + (r() - 0.5) * R * 1.5, y + (r() - 0.5) * R * 1.5, R * 0.4, R * 0.14, '#ffffff', 0.4, 5);
}

export default (g, r) => {
  K.backdrop(g, r, 'space', { stars: 150, starY: 1 }); K.nebula(g, r, ['#1a2a50', '#4a3a1a'], 5, 0.18);
  K.sphere(g, 78, 132, 76, (gg) => earthFace(gg, r, 78, 132, 76), { light: [0.8, -0.5], night: 0.85, atm: '#7ab8ff' }); K.planet(g, r, 138, 40, 7, 'luna', { light: [0.8, -0.5] });
  K.planet(g, r, 292, 58, 44, 'venus', { light: [-0.3, -0.9], night: 0.8, atmW: -0.15 });
  K.lights(g, r, 30, 80, 162, 30, '255,220,150', 22);                                          // Earth's night cities
  // the lane: a curve from Earth's orbit to Venus's, the ships smaller the further along it they are
  const P = (t) => [146 + 112 * t + 34 * Math.sin(t * Math.PI), 150 - 78 * t + 26 * Math.sin(t * Math.PI)];
  g.strokeStyle = 'rgba(160,220,255,0.35)'; g.lineWidth = 0.8; g.setLineDash([3, 4]); g.beginPath(); for (let i = 0; i <= 30; i++) { const [x, y] = P(i / 30); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.setLineDash([]);
  for (let i = 0; i < 7; i++) { const [x, y] = P(0.72 + i * 0.04); K.glow(g, x, y, 4 - i * 0.3, 'rgba(170,225,255,A)', 0.9); }   // the far ships, lights only
  for (const [t, L] of [[0.68, 16], [0.5, 26], [0.16, 68]]) { const [x, y] = P(t), [x2, y2] = P(t + 0.02); K.ship(g, r, x, y, L, { rot: Math.atan2(y2 - y, x2 - x) }); }
  K.station(g, 156, 84, 15, { rot: 0.3 }); K.satellite(g, 262, 146, 7, 0.4);
};
