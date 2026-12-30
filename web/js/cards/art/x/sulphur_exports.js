// Sulphur Exports -- a bulk freighter climbs away from Venus with its spine hung full of bright yellow sulphur
// pods; lighters are still coming up out of the clouds with the next load.
import * as K from '../kit.js';

// a pod of sulphur: a yellow ball in a dark cradle ring
function pod(g, x, y, s) {
  K.disc(g, x, y, s, K.rad(g, x - s * 0.4, y - s * 0.45, 0.5, x, y, s, [[0, '#fff8b0'], [0.45, '#f0cc28'], [1, '#6a4a08']]));
  g.strokeStyle = 'rgba(40,36,30,0.75)'; g.lineWidth = s * 0.14; g.beginPath(); g.ellipse(x, y, s * 0.3, s, 0, 0, 7); g.stroke();
}

export default (g, r) => {
  K.backdrop(g, r, 'space', { stars: 130, starY: 1 });
  K.planet(g, r, 70, 262, 190, 'venus', { light: [0.55, -0.8], night: 0.75, atmW: -0.2 });
  g.save(); g.beginPath(); g.arc(70, 262, 189, 0, 7); g.clip();
  for (let i = 0; i < 10; i++) K.billow(g, r, (i * 53) % 230 + r() * 20, 112 + (i % 4) * 17 + r() * 8, 110, 7, i % 2 ? '#fff2c4' : '#a8702c', 0.3, 6);
  g.restore();
  // lighters on their way up, each on a thread of exhaust
  for (const [x, y, s] of [[92, 120, 22], [146, 142, 15], [44, 104, 12]]) { K.line(g, [[x - s * 1.6, y + s * 2.2], [x - s * 0.5, y + s * 0.6]], 'rgba(255,230,180,0.35)', s * 0.12); K.shuttle(g, x, y, s, -0.95, '#e4e0d8', { flame: s * 0.4 }); pod(g, x - s * 0.1, y + s * 0.1, s * 0.16); }
  // the freighter: engines aft, a long truss, three rings of pods, the crew drum and dish forward
  K.ship(g, r, 196, 82, 196, { rot: -0.3, col: '#d0d2d8' });
  g.save(); g.translate(196, 82); g.rotate(-0.3);
  for (const x of [-60, -35, -10]) { pod(g, x, -15, 12); pod(g, x, 15, 12); pod(g, x + 3, 0, 9); }
  g.restore();
  K.ship(g, r, 306, 36, 30, { rot: -0.3, col: '#a8acb8' }); K.disc(g, 300, 39, 2.4, '#f0cc28'); K.disc(g, 305, 37.5, 2.4, '#f0cc28');
};
