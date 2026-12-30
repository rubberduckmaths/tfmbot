// Aerosport Tournament -- race day over the city: delta-wing racers bank round a striped marker balloon, smoke trails
// curling behind them, the domes and towers far below.
import * as K from '../kit.js';

// a delta-wing racer at (x, y), length s, heading rot, banked so the lit wing shows wide
function racer(g, x, y, s, rot, col) {
  g.save(); g.translate(x, y); g.rotate(rot);
  const dk = K.mix(col, '#000000', 0.5), wing = (k, c) => { g.beginPath(); g.moveTo(s * 0.12, 0); g.quadraticCurveTo(-s * 0.06, k * s * 0.2, -s * 0.2, k * s * 0.5); g.lineTo(-s * 0.3, k * s * 0.5); g.quadraticCurveTo(-s * 0.26, k * s * 0.2, -s * 0.2, 0); g.closePath(); g.fillStyle = c; g.fill(); };
  wing(0.55, dk);                                                                                           // the wing banked away
  for (const k of [-0.36, 0.2]) K.poly(g, [[-s * 0.36, 0], [-s * 0.47, k * s * 0.5], [-s * 0.52, k * s * 0.5], [-s * 0.47, 0]], k < 0 ? col : dk);   // tailplane
  g.beginPath(); g.moveTo(s * 0.5, 0); g.bezierCurveTo(s * 0.3, -s * 0.075, -s * 0.2, -s * 0.07, -s * 0.5, -s * 0.012); g.lineTo(-s * 0.5, s * 0.012); g.bezierCurveTo(-s * 0.2, s * 0.06, s * 0.3, s * 0.06, s * 0.5, 0); g.closePath();
  g.fillStyle = K.lin(g, 0, -s * 0.07, 0, s * 0.06, [[0, '#ffffff'], [0.4, col], [1, dk]]); g.fill();
  wing(-1, K.lin(g, 0, -s * 0.5, 0, 0, [[0, K.mix(col, '#ffffff', 0.55)], [1, col]]));                    // the wing turned to us and the sun
  g.save(); g.beginPath(); g.moveTo(s * 0.12, 0); g.quadraticCurveTo(-s * 0.06, -s * 0.2, -s * 0.2, -s * 0.5); g.lineTo(-s * 0.3, -s * 0.5); g.quadraticCurveTo(-s * 0.26, -s * 0.2, -s * 0.2, 0); g.closePath(); g.clip();
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(-s * 0.4, -s * 0.3, s * 0.6, s * 0.07); g.fillRect(-s * 0.4, -s * 0.5, s * 0.6, s * 0.035); g.restore();   // wing stripes
  K.disc(g, s * 0.2, -s * 0.012, s * 0.11, '#1c2030', s * 0.034); K.disc(g, s * 0.22, -s * 0.02, s * 0.06, 'rgba(190,230,255,0.9)', s * 0.014);              // canopy
  K.glow(g, -s * 0.52, 0, s * 0.1, 'rgba(255,200,120,A)', 0.9);
  g.restore();
}
// a marker balloon: striped envelope, a basket with a lamp
function marker(g, x, y, R, c1, c2) {
  g.save(); g.beginPath(); g.ellipse(x, y, R, R * 1.1, 0, 0, 7); g.clip();
  for (let i = -3; i < 4; i++) { g.fillStyle = i % 2 ? c1 : c2; g.beginPath(); g.ellipse(x + i * R * 0.3, y, R * 0.2, R * 1.1, 0, 0, 7); g.fill(); }
  g.fillStyle = K.rad(g, x - R * 0.4, y - R * 0.4, 0, x, y, R * 1.2, [[0, 'rgba(255,255,255,0.45)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,30,0.45)']]); g.fillRect(x - R, y - R * 1.1, R * 2, R * 2.2);
  g.restore();
  K.line(g, [[x - R * 0.5, y + R * 0.95], [x - R * 0.15, y + R * 1.5]], 'rgba(40,40,50,0.7)', 0.5); K.line(g, [[x + R * 0.5, y + R * 0.95], [x + R * 0.15, y + R * 1.5]], 'rgba(40,40,50,0.7)', 0.5);
  g.fillStyle = '#5a3a24'; g.fillRect(x - R * 0.18, y + R * 1.5, R * 0.36, R * 0.26); K.glow(g, x, y + R * 1.45, R * 0.5, 'rgba(255,200,120,A)', 0.9);
}

export default (g, r) => {
  K.backdrop(g, r, 'day'); K.clouds(g, r, 118, 5, '#ffffff', 0.55); K.sun(g, 322, 30, 5, '255,250,230', 0.8);
  K.ridge(g, r, 0.8, 9, '#86a8a4', { lit: '#fff0c0', rough: 0.7, depth: 40 });
  const hy = K.ground(g, r, 0.86, '#4a7a48', { far: false, lit: '#fff0c0' });
  for (let i = 0; i < 24; i++) { const x = 36 + i * 12.4 + r() * 4, k = 1 - Math.abs(i - 11.5) / 14; K.tower(g, r, x, hy + 6, 5 + r() * 4, (8 + r() * 16) * (0.5 + k), { col: '#8ea2bc', lit: '#ffffff', round: r() < 0.35, spire: r() < 0.3 ? 4 : 0, dens: 0 }); }
  K.haze(g, hy - 44, hy + 10, '#dcecf4', 0.6);
  for (let i = 0; i < 15; i++) { const x = 58 + i * 17 + r() * 5, k = 1 - Math.abs(i - 7) / 9, w = 8 + r() * 6; K.tower(g, r, x, hy + 9, w, (14 + r() * 24) * (0.45 + k), { col: ['#5c7096', '#7088a8', '#8a7a8c'][i % 3], lit: '#fff4d8', round: r() < 0.35, spire: r() < 0.3 ? 6 : 0, dens: 0.55, win: '40,62,100' }); }
  K.dome(g, 110, hy + 9, 30, { h: 0.5, tint: '#e8f8ff' }); K.dome(g, 262, hy + 9, 24, { h: 0.5, tint: '#e8f8ff' });
  K.haze(g, hy - 20, hy + 10, '#dcecf4', 0.3); K.grass(g, r, hy + 10, 180, 120, '#5c9a4a');
  marker(g, 300, 62, 13, '#ffffff', '#2a70d0'); marker(g, 52, 96, 9, '#ffffff', '#e8a020');
  // the smoke trails: round the big marker and away
  const trail = (pts, col) => { for (const [w, a] of [[7, 0.18], [3.5, 0.4], [1.4, 0.8]]) K.line(g, pts, K.rgba(col, a), w, true); };
  trail([[30, 150], [90, 118], [150, 70], [200, 40], [236, 46], [246, 78], [226, 96]], '#fff0f0');
  trail([[10, 108], [80, 96], [150, 100], [210, 112], [262, 124]], '#fff8d8'); trail([[130, 160], [180, 140], [250, 138], [296, 126]], '#e8f4ff');
  marker(g, 180, 78, 27, '#f4f0e8', '#e03a30');
  racer(g, 222, 100, 64, 2.2, '#e8342c'); racer(g, 270, 126, 32, 0.2, '#f0b020'); racer(g, 302, 124, 22, -0.25, '#2a80e0');
  K.flock(g, r, 96, 44, 6, 3, 'rgba(40,50,70,0.6)');
};
