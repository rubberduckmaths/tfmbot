// Solarnet -- the network that ties the worlds together, shown as it is watched: a dark control room with the solar
// system hanging in light above a projector, the planets as nodes and the links between them pulsing with traffic.
import * as K from '../kit.js';

export default (g, r) => {
  K.room(g, r, { wall: '#070b18', fy: 148, glow: '#3080c0' });
  for (const [x, k] of [[18, 'lines'], [296, 'chart']]) K.screen(g, r, x, 50, 46, 30, k, '90,200,255'); for (const [x, k] of [[24, 'bars'], [300, 'map']]) K.screen(g, r, x, 88, 38, 26, k, '120,160,255');
  K.poly(g, [[160, 150], [200, 150], [320, 40], [40, 40]], K.lin(g, 0, 150, 0, 40, [[0, 'rgba(110,210,255,0.3)'], [1, 'rgba(110,210,255,0)']]));    // the projector's cone
  g.fillStyle = '#1c2438'; g.beginPath(); g.ellipse(180, 152, 34, 7, 0, 0, 7); g.fill(); K.disc(g, 180, 150, 22, '#9fe4ff', 4); K.glow(g, 180, 150, 40, 'rgba(120,220,255,A)', 0.8);
  const c = [180, 78], orb = [[30, 9], [58, 18], [92, 29], [134, 42]];
  for (const [rx, ry] of orb) { g.strokeStyle = 'rgba(120,210,255,0.5)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(c[0], c[1], rx, ry, -0.08, 0, 7); g.stroke(); }
  K.sun(g, c[0], c[1], 5, '255,226,150', 0.9);
  // the nodes: worlds, and relay stations between them
  const at = (i, a) => [c[0] + Math.cos(a) * orb[i][0] + Math.sin(a) * orb[i][1] * 0.08, c[1] + Math.sin(a) * orb[i][1] - Math.cos(a) * orb[i][0] * 0.08];
  const N = [at(0, 2.5), at(1, 0.7), at(2, 3.6), at(3, 5.6), at(3, 2.2), at(2, 1.5), at(1, 4.4), at(3, 0.3), at(2, 5.3)];
  const L = [[0, 1], [0, 2], [1, 5], [1, 7], [2, 4], [2, 6], [3, 7], [3, 8], [6, 8], [5, 4], [0, 6], [1, 8], [6, 1], [5, 7]];
  for (const [a, b] of L) {
    K.line(g, [N[a], N[b]], 'rgba(255,224,150,0.22)', 2.4); K.line(g, [N[a], N[b]], 'rgba(255,240,200,0.9)', 0.6);
    const t = 0.2 + r() * 0.6; K.glow(g, N[a][0] + (N[b][0] - N[a][0]) * t, N[a][1] + (N[b][1] - N[a][1]) * t, 4, 'rgba(255,255,240,A)', 1);   // a packet in flight
  }
  [['venus', 6], ['earth', 6.5], ['mars', 5], ['jupiter', 11]].forEach(([k, s], i) => { K.glow(g, N[i][0], N[i][1], s * 2.2, 'rgba(150,220,255,A)', 0.55); K.planet(g, r, N[i][0], N[i][1], s, k, { night: 0.5 }); });
  for (let i = 4; i < N.length; i++) { K.glow(g, N[i][0], N[i][1], 7, 'rgba(255,230,160,A)', 0.9); K.poly(g, [[N[i][0], N[i][1] - 3], [N[i][0] + 3, N[i][1]], [N[i][0], N[i][1] + 3], [N[i][0] - 3, N[i][1]]], '#fff8e0'); }
  K.consoleDesk(g, r, 20, 178, 96, 14, '#101828'); K.consoleDesk(g, r, 244, 178, 96, 14, '#101828');
  K.people(g, r, 76, 172, 2, 40, '#04060c', 0.9); K.people(g, r, 288, 172, 2, 38, '#04060c', 0.9);
};
