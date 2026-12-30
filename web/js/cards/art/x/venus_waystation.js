// Venus Waystation -- a way station in high orbit, with the sun behind Venus so the planet is a thin gold crescent:
// a tall spindle with a turning ring, tank farm below, and ships nosed in at the docking arms to refuel.
import * as K from '../kit.js';

const { W, H } = K;
export default (g, r) => {
  K.backdrop(g, r, 'space', { stars: 150, starY: 1 }); K.nebula(g, r, ['#1a3a5a', '#3a2a5a'], 4, 0.14);
  K.glow(g, 318, 40, 110, 'rgba(255,220,150,A)', 0.3);
  K.planet(g, r, 262, 74, 78, 'venus', { light: [0.95, -0.45], term: -0.26, night: 0.96, spec: 0.3 });
  g.save(); g.beginPath(); g.arc(262, 74, 77, 0, 7); g.clip(); g.fillStyle = K.lin(g, 184, 110, 336, 40, [[0, 'rgba(4,5,14,0.9)'], [0.4, 'rgba(4,5,14,0.7)'], [0.72, 'rgba(4,5,14,0)']]); g.fillRect(180, -10, 170, 170); g.restore();   // only a crescent is lit
  // the spindle: mast and dish on top, the ring, the docking arms, the tanks at the foot
  const x = 164;
  g.fillStyle = K.lin(g, x - 4, 0, x + 4, 0, [[0, '#585e70'], [0.6, '#b8bcc8'], [1, '#f4f0e4']]); g.fillRect(x - 3.5, 22, 7, 138);
  for (let y = 26; y < 158; y += 7) { g.fillStyle = 'rgba(20,24,36,0.35)'; g.fillRect(x - 3.5, y, 7, 1); }
  K.line(g, [[x, 22], [x, 8]], '#9aa0ae', 1); K.glow(g, x, 8, 8, 'rgba(255,90,60,A)', 0.95); K.dish(g, x + 10, 30, 14, -0.5);
  K.station(g, x, 66, 44, { rot: 0.06, tilt: 0.3, col: '#c8c4c0' });
  for (const d of [-1, 1]) {
    g.fillStyle = K.lin(g, 0, 118, 0, 124, [[0, '#d8d4cc'], [1, '#4a4e5e']]); g.fillRect(d < 0 ? x - 46 : x, 118, 46, 5);
    K.line(g, [[x, 104], [x + d * 44, 118]], 'rgba(170,176,190,0.7)', 0.8); K.glow(g, x + d * 46, 120, 7, 'rgba(120,255,170,A)', 0.9);
    K.ship(g, r, x + d * 74, 120.5, 52, { dir: -d, flame: false, col: d < 0 ? '#c0c4cc' : '#d8c8b0' });
    K.line(g, [[x + d * 30, 124], [x + d * 56, 132], [x + d * 76, 126]], 'rgba(255,200,90,0.8)', 1, true);      // fuel hose
  }
  for (const [dx, y, s] of [[-13, 142, 10], [13, 142, 10], [0, 152, 11], [-18, 158, 7], [18, 158, 7]]) K.disc(g, x + dx, y, s, K.rad(g, x + dx + s * 0.4, y - s * 0.4, 0.5, x + dx, y, s, [[0, '#fff6e0'], [0.5, '#8aa0c0'], [1, '#1c2440']]));
  K.panels(g, x - 76, 46, 2, 20, 12); K.line(g, [[x - 34, 40], [x - 3, 44]], '#70768a', 1);
  // traffic: one ship burning in to dock, one leaving sunward
  K.ship(g, r, 62, 62, 34, { rot: 0.5, col: '#b8bcc8' }); K.shuttle(g, 284, 152, 18, -0.4, '#e8e0d0', { flame: 6 });
  K.lights(g, r, x - 44, x + 44, 66, 14, '255,214,150', 2);
};
