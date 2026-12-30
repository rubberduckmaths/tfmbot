// Forced Precipitation -- one great seeded storm cloud stands in Venus's amber sky, lit cream on its sunward side and
// bruised beneath, emptying itself in long curtains of rain; the seeding craft banks away below, its flares still
// arcing up into the cloud base.
import * as K from '../kit.js';
const { H } = K;

// one cumulus puff, lit from the upper left
function puff(g, x, y, R, dk = 0) {
  g.fillStyle = K.rad(g, x - R * 0.3, y - R * 0.4, R * 0.1, x, y, R * 1.12, [[0, K.mix("#fffdf0", "#9a7858", dk)], [0.6, K.mix("#f8e2ac", "#7a5a48", dk)], [0.86, K.mix("#ecc888", "#62484a", dk, 0.9)], [1, K.mix("#ecc888", "#62484a", dk, 0)]]);
  g.beginPath(); g.arc(x, y, R * 1.12, 0, 7); g.fill();
}
// the seeding craft, nose to the left: a smooth fuselage, swept wings, a glowing engine pod
function seeder(g, x, y, L, rot) {
  g.save(); g.translate(x, y); g.rotate(rot);
  K.poly(g, [[0, -L * 0.03], [L * 0.26, -L * 0.2], [L * 0.36, -L * 0.2], [L * 0.2, 0]], '#4a4e60');
  K.poly(g, [[L * 0.3, -L * 0.04], [L * 0.44, -L * 0.2], [L * 0.52, -L * 0.2], [L * 0.49, -L * 0.01]], K.lin(g, 0, -L * 0.2, 0, 0, [[0, '#e8ecf4'], [1, '#6a7084']]));
  g.fillStyle = K.lin(g, 0, -L * 0.09, 0, L * 0.09, [[0, '#ffffff'], [0.45, '#c4cad8'], [1, '#343848']]);
  g.beginPath(); g.moveTo(-L / 2, L * 0.01); g.bezierCurveTo(-L * 0.36, -L * 0.1, L * 0.1, -L * 0.1, L / 2, -L * 0.025); g.lineTo(L / 2, L * 0.02); g.bezierCurveTo(L * 0.1, L * 0.085, -L * 0.34, L * 0.075, -L / 2, L * 0.01); g.fill();
  g.fillStyle = '#16304a'; g.beginPath(); g.ellipse(-L * 0.27, -L * 0.035, L * 0.085, L * 0.026, -0.12, 0, 7); g.fill(); K.line(g, [[-L * 0.33, -L * 0.045], [-L * 0.24, -L * 0.055]], 'rgba(200,235,255,0.8)', 0.8);
  g.fillStyle = '#d04a28'; g.fillRect(L * 0.02, -L * 0.075, L * 0.035, L * 0.14);
  K.glow(g, L * 0.3, L * 0.15, L * 0.16, 'rgba(255,190,110,A)', 0.9);
  K.poly(g, [[-L * 0.1, L * 0.02], [L * 0.14, L * 0.02], [L * 0.36, L * 0.27], [L * 0.25, L * 0.28]], K.lin(g, 0, 0, L * 0.1, L * 0.28, [[0, '#f4f6fa'], [1, '#5a6074']]));
  g.fillStyle = K.lin(g, 0, L * 0.1, 0, L * 0.17, [[0, '#d8dce6'], [1, '#2a2e3c']]); g.beginPath(); g.roundRect(L * 0.06, L * 0.105, L * 0.2, L * 0.06, L * 0.03); g.fill();
  g.restore();
}

export default (g, r) => {
  K.sky(g, [[0, '#7a4416'], [0.35, '#d89236'], [0.7, '#fbd884'], [0.86, '#f0a850'], [1, '#7a3414']], 0, null);
  K.glow(g, 40, 26, 170, 'rgba(255,246,206,A)', 0.55);
  for (let i = 0; i < 6; i++) K.billow(g, r, i * 70 + r() * 30, 126 + r() * 10, 130, 12, '#fff0c0', 0.32, 6);       // the far deck
  K.ridge(g, r, 0.9, 9, '#4a1c0e', { lit: '#ff9a48', rough: 1.3, rim: 'rgba(255,190,110,0.55)', depth: 30 });       // the ground, far below
  // the rain: slanting shafts from the cloud base, densest in the middle
  for (const [x, w, a] of [[176, 110, 0.75], [222, 60, 0.6], [118, 54, 0.5], [262, 40, 0.4]]) K.poly(g, [[x - w / 2, 84], [x + w / 2, 84], [x + w * 0.42 - 34, 164], [x - w * 0.42 - 34, 164]], K.lin(g, 0, 84, 0, 164, [[0, `rgba(96,104,134,${a})`], [0.6, `rgba(150,150,170,${a * 0.6})`], [1, 'rgba(200,180,170,0)']]));
  g.save(); g.beginPath(); g.rect(64, 84, 236, 82); g.clip(); K.rain(g, r, 240, '236,240,252', 0.4, 15); g.restore();
  K.billow(g, r, 150, 164, 150, 10, '#e8e0e0', 0.4, 8);                                                             // the splash haze
  // the cloud: a dark flat base, the body piled above it, the sunward heads brightest
  for (let i = 0; i < 12; i++) puff(g, 86 + i * 17 + r() * 6, 80 + r() * 5, 15 + r() * 6, 0.85);
  for (const [x, y, R] of [[180, 48, 28], [216, 56, 26], [146, 54, 26], [250, 68, 24], [110, 66, 23], [284, 78, 16], [78, 78, 15], [232, 74, 20], [198, 72, 23], [164, 70, 25], [128, 76, 19]]) puff(g, x, y, R, Math.min(0.7, Math.max(0, (y - 54) / 44) + (x > 205 ? 0.18 : 0)));
  for (const [x, y] of [[170, 34], [136, 42], [206, 42], [102, 56]]) K.billow(g, r, x, y, 34, 12, "#fffdf0", 0.4, 5);
  for (let i = 0; i < 9; i++) K.billow(g, r, 84 + i * 24, 84 + r() * 4, 44, 12, '#2a2434', 0.6, 5);
  K.glow(g, 206, 78, 34, 'rgba(225,230,255,A)', 0.7); K.lightning(g, r, 208, 84, 128, '236,240,255');
  // the seeder, and its flares climbing into the base
  for (const [dx, top] of [[-52, 96], [-24, 88], [6, 92]]) {
    const p = [[248, 128], [246 + dx * 0.5, 106], [240 + dx, top]];
    K.line(g, p, 'rgba(255,240,200,0.35)', 2.2, true); K.line(g, p, 'rgba(255,252,236,0.95)', 0.7, true);
    K.glow(g, 240 + dx, top, 16, 'rgba(255,220,150,A)', 0.95); K.disc(g, 240 + dx, top, 1.5, '#ffffff'); K.sparks(g, r, 240 + dx, top, 10, 7, '255,240,200');
  }
  K.line(g, [[360, 120], [320, 126], [290, 132]], 'rgba(255,250,236,0.4)', 2.4, true);
  seeder(g, 256, 134, 76, 0.1);
  K.haze(g, 130, H, '#ff9a50', 0.14);
};
