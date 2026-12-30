// Morning Star Inc. -- the sun clears the limb of Venus, seen from orbit: the company's ring station hangs over the
// golden cloud tops and its shuttles go down to them.
import * as K from '../kit.js';

// a star flare at (x, y): a hot core and long thin spikes, L the half length of the longest
function flare(g, x, y, L) {
  K.glow(g, x, y, L * 0.9, 'rgba(255,214,150,A)', 0.55); K.glow(g, x, y, L * 0.3, 'rgba(255,244,220,A)', 1);
  for (const [a, k] of [[-0.12, 1], [Math.PI / 2 - 0.12, 0.5], [Math.PI / 4 - 0.12, 0.26], [-Math.PI / 4 - 0.12, 0.26]]) {
    const dx = Math.cos(a) * L * k, dy = Math.sin(a) * L * k;
    g.strokeStyle = K.lin(g, x - dx, y - dy, x + dx, y + dy, [[0, 'rgba(255,240,210,0)'], [0.5, 'rgba(255,250,235,0.95)'], [1, 'rgba(255,240,210,0)']]);
    g.lineWidth = 1.5 * k + 0.4; g.beginPath(); g.moveTo(x - dx, y - dy); g.lineTo(x + dx, y + dy); g.stroke();
  }
  K.disc(g, x, y, 3.4, '#fffdf4');
}

export default (g, r) => {
  K.backdrop(g, r, 'space', { stars: 150, starY: 0.6 });
  // Venus fills the lower frame; the sun is just clearing its limb, upper left
  K.planet(g, r, 196, 266, 196, 'venus', { light: [-0.45, -0.9], night: 0.8, atmW: -0.2 });
  flare(g, 110, 90, 124);
  // the station, dark against the lit clouds, and two shuttles on their way down
  K.station(g, 226, 92, 44, { col: '#d8d2c8', rot: -0.2, tilt: 0.36 });
  K.glow(g, 226, 92, 12, 'rgba(255,220,160,A)', 0.8);
  K.shuttle(g, 138, 138, 36, 0.5, '#ece8e0', { flame: 11 }); K.shuttle(g, 304, 146, 20, 0.7, '#e0dcd4', { flame: 6 });
};
