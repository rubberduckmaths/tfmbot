// Aerial Lenses -- a vast lens hangs in the Martian sky on its aerostats and gathers the sun into one white-hot spot on
// the ground; the moss that had taken hold there goes up in smoke. More lenses work the plain behind.
import * as K from '../kit.js';
const { H } = K;

// a lens seen from below-side: centre (x, y), half-width rx, tilt rot; its frame, glass and the aerostats that carry it
function lens(g, x, y, rx, rot, a = 1) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = K.rad(g, -rx * 0.3, -rx * 0.06, 0, 0, 0, rx, [[0, `rgba(255,252,235,${0.75 * a})`], [0.5, `rgba(190,225,255,${0.4 * a})`], [1, `rgba(120,170,230,${0.5 * a})`]]);
  g.beginPath(); g.ellipse(0, 0, rx, rx * 0.24, 0, 0, 7); g.fill();
  g.strokeStyle = `rgba(60,64,78,${a})`; g.lineWidth = rx * 0.05; g.stroke();
  g.lineWidth = 0.6; for (const k of [0.25, 0.45, 0.62, 0.78, 0.9]) { g.strokeStyle = `rgba(255,255,255,${0.38 * a})`; g.beginPath(); g.ellipse(0, 0, rx * k, rx * 0.24 * k, 0, 0, 7); g.stroke(); }   // the fresnel rings
  g.strokeStyle = `rgba(255,255,255,${0.8 * a})`; g.lineWidth = rx * 0.025; g.beginPath(); g.ellipse(0, 0, rx * 0.8, rx * 0.17, 0, Math.PI * 1.05, Math.PI * 1.6); g.stroke();
  for (const k of [-1, 0, 1]) { K.line(g, [[k * rx * 0.96, -rx * 0.05], [k * rx * 1.05, -rx * 0.34]], `rgba(40,40,50,${a})`, 0.6); K.blimp(g, k * rx * 1.05, -rx * 0.42 - (k ? 0 : rx * 0.16), rx * 0.42, '#d8d0c0', { fins: false }); }
  g.restore();
}

export default (g, r) => {
  K.sky(g, [[0, '#7a4a52'], [0.5, '#d88a66'], [1, '#ffd8a0']], 0.66, '#ffe0b0'); K.sun(g, 92, 20, 6, '255,240,200');
  K.ridge(g, r, 0.66, 12, '#b87454', { lit: '#ffd8a8', rough: 0.8, depth: 36 }); K.mesa(g, r, 262, 128, 54, 18, '#a8624a', '#ffd0a0'); K.mesa(g, r, 128, 127, 34, 11, '#b06c50', '#ffd0a0');
  const hy = K.ground(g, r, 0.72, '#8a4a30', { lit: '#ffd0a0', far: false }); K.haze(g, 96, hy + 4, '#ffd8a8', 0.35);
  K.blob(g, r, 196, hy + 22, 96, 14, '#3a5a2a', 0.2, 11); for (let i = 0; i < 14; i++) K.blob(g, r, 116 + r() * 160, hy + 14 + r() * 16, 8 + r() * 14, 2 + r() * 2.5, i % 2 ? '#6a9a3e' : '#2e4a22', 0.3, 7); K.grass(g, r, hy + 12, hy + 34, 90, '#6a9a3a');      // the moss field
  // far lenses and their spots
  for (const [x, y, s] of [[56, 78, 20], [316, 70, 24]]) { K.poly(g, [[x - s, y], [x + s, y], [x + s * 0.3, hy + 2]], 'rgba(255,240,200,0.22)'); lens(g, x, y, s, -0.1, 0.8); K.glow(g, x + s * 0.3, hy + 2, 9, 'rgba(255,230,170,A)', 0.9); }
  // the sunlight into the lens, and the cone it makes of it
  K.poly(g, [[92, 20], [112, 62], [246, 34]], 'rgba(255,240,200,0.10)');
  K.poly(g, [[112, 62], [246, 34], [200, hy + 22]], K.lin(g, 0, 50, 0, hy + 22, [[0, 'rgba(255,244,210,0.22)'], [1, 'rgba(255,250,235,0.75)']]));
  K.blob(g, r, 200, hy + 23, 22, 5, '#1a120c', 0.3, 9);                                                    // the scorch
  for (let i = 0; i < 5; i++) K.billow(g, r, 204 + i * 9, hy + 12 - i * 13, 14 + i * 9, 10 + i * 4, '#c8c0b8', 0.5 - i * 0.07, 5);
  K.glow(g, 200, hy + 22, 34, 'rgba(255,220,150,A)', 0.9); K.glow(g, 200, hy + 22, 10, 'rgba(255,255,245,A)', 1); K.fire(g, r, 188, hy + 24, 24, 12, 8);
  lens(g, 179, 48, 70, -0.2);
  K.figure(g, 92, H - 3, 38, '#e8e4dc', { arm: true, visor: '#ffe0a0' }); K.rocks(g, r, 8, hy + 30, H);
};
