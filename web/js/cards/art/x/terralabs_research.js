// TerraLabs Research -- the company's campus on a green Earth coast: under its great test dome a piece of Mars is kept,
// red dust and all, while the labs around it work out how the real thing will go.
import * as K from '../kit.js';
const { H } = K;

// one standing person from the kit's people: k picks the stance (4986 arms down, 4987 / 4993 an arm raised right /
// left, 4989 a long coat, 4991 arms folded); height h exactly
function one(g, x, base, h, col, k = 4986) { const q = [(k + 0.5) / 9973, 0.6]; let i = 0; K.people(g, () => q[i++ % 2], x, base, 1, h, col); }

export default (g, r) => {
  K.backdrop(g, r, 'day', { hy: 0.6 }); K.clouds(g, r, 34, 5, '#ffffff', 0.55); K.disc(g, 300, 30, 7, 'rgba(240,246,255,0.55)');   // a day moon
  K.water(g, r, 104, 124, '#2f6f9a', { all: true, n: 40, sky: '#cfe6f4', a: 0.6 });
  const hy = K.ground(g, r, 0.68, '#4a8a44', { far: false, lit: '#fff4c0' });
  K.forest(g, r, hy - 2, 26, 15, 'pine', '#2f6a34', 0, 96); K.forest(g, r, hy - 2, 22, 14, 'pine', '#2f6a34', 268, 360);
  // the lab wings either side of the dome, white and glassy
  K.block(g, r, 72, hy + 8, 58, 26, '#dfe6ea', { win: 0.7, winCol: '120,200,230', roof: 'slope', lit: '#ffffff' });
  K.block(g, r, 234, hy + 8, 62, 22, '#cfd8de', { win: 0.7, winCol: '120,200,230', lit: '#ffffff' }); K.dish(g, 276, hy - 14, 20, -0.9);
  // the dome and the Mars inside it
  K.dome(g, 180, hy + 10, 66, { h: 0.86, tint: '#ffd0a0', lit: 'rgba(255,170,110,A)', inner: (gg) => {
    gg.fillStyle = K.lin(gg, 0, 60, 0, hy + 10, [[0, '#8a5038'], [1, '#f0b880']]); gg.fillRect(100, 50, 160, 90);
    K.mesa(gg, r, 150, hy + 2, 50, 34, '#8a3c24'); K.mesa(gg, r, 214, hy + 2, 36, 22, '#7a341e');
    gg.fillStyle = K.lin(gg, 0, hy - 6, 0, hy + 12, [[0, '#c8683c'], [1, '#7a3420']]); gg.fillRect(100, hy - 4, 160, 20);
    K.rover(gg, 186, hy + 6, 16); K.billow(gg, r, 168, hy, 40, 8, '#f0b080', 0.5, 6);
  } });
  g.fillStyle = K.lin(g, 110, 0, 250, 0, [[0, '#f4f6f8'], [1, '#7a858e']]); g.fillRect(110, hy + 8, 140, 5);   // the dome's ring wall
  K.grass(g, r, hy + 14, H, 220, '#5c9a3a'); K.line(g, [[180, H], [180, hy + 14]], 'rgba(230,230,220,0.55)', 9);   // the path up to the airlock
  g.fillStyle = '#2a3038'; g.fillRect(174, hy + 1, 12, 12); K.glow(g, 180, hy + 7, 9, 'rgba(160,230,255,A)', 0.8);
  for (const [x, y, h, skin, hair] of [[140, hy + 37, 28, '#c89a78', '#3a2a1c'], [157, hy + 35, 25, '#8a5a3c', '#14100c'], [206, hy + 40, 30, '#d8aa88', '#6a4a24'], [224, hy + 37, 27, '#b07a54', '#201814']]) {   // white coats
    K.disc(g, x + 3, y, h * 0.3, 'rgba(10,40,10,0.35)', 1.4); one(g, x, y, h, '#eef1f4', 4989);
    for (const s of [-1, 1]) K.poly(g, [[0.022, -0.2], [0.092, -0.2], [0.08, -0.03], [0.118, 0], [0.026, 0]].map(([a, b]) => [x + s * a * h * 1.1, y + b * h]), '#2c3640');
    K.disc(g, x + 0.009 * h, y - 0.918 * h, 0.077 * h, skin, 0.082 * h); g.save(); g.beginPath(); g.ellipse(x + 0.009 * h, y - 0.918 * h, 0.077 * h, 0.082 * h, 0, 0, 7); g.clip(); K.disc(g, x - 0.02 * h, y - 0.985 * h, 0.1 * h, hair, 0.06 * h); g.restore();
    K.line(g, [[x - 0.15 * h, y - 0.72 * h], [x - 0.13 * h, y - 0.24 * h]], 'rgba(120,140,160,0.45)', 0.6);
  }
};
