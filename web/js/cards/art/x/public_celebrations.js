// Public Celebrations -- the Chairman's parade day: down the boulevard comes the float with its golden Mars and the
// Chairman waving, under streamers of coloured smoke from the fly-past, balloons and a snow of confetti.
import * as K from '../kit.js';
const { W, H } = K;
const COL = ['#f04a3a', '#f8c030', '#3aa0f0', '#50c860', '#f070c0', '#ffffff'];

export default (g, r) => {
  K.backdrop(g, r, 'day', { hy: 0.5 }); K.clouds(g, r, 22, 3, '#ffffff', 0.5);
  // the fly-past: five shuttles climbing away, each trailing its colour
  for (let i = 0; i < 5; i++) { const x = 180 + (i - 2) * 30, tx = 180 + (i - 2) * 66, ty = 36 + Math.abs(i - 2) * 3; K.line(g, [[x, 100], [(x + tx) / 2 - (i - 2) * 6, 66], [tx, ty + 3]], K.rgba(COL[i], 0.3), 9, true); K.line(g, [[x, 100], [(x + tx) / 2 - (i - 2) * 6, 66], [tx, ty + 3]], K.rgba(COL[i], 0.7), 4, true); K.shuttle(g, tx, ty, 17, -Math.PI / 2 + (i - 2) * 0.3, '#e8eaee'); }
  // the boulevard: buildings stepping down to the vanishing point, flags on them
  for (const d of [-1, 1]) for (let i = 0; i < 6; i++) {
    const x = 180 + d * (176 - i * 26), w = 30 - i * 3, h = 118 - i * 15;
    K.tower(g, r, d < 0 ? x : x - w, 136 + (5 - i) * 4, w, h, { col: ['#d2bca0', '#a89cac', '#c4a890', '#b8b0bc'][(i + (d > 0 ? 1 : 0)) % 4], win: '255,244,220', dens: 0.25, lit: '#fff4dc' });
    K.poly(g, [[x, 138 - h * 0.7], [x - d * (12 - i), 141 - h * 0.7], [x, 146 - h * 0.7]], COL[(i + (d > 0 ? 2 : 0)) % 5]);
  }
  K.poly(g, [[166, 104], [194, 104], [330, H], [30, H]], K.lin(g, 0, 104, 0, H, [[0, '#d8ccc0'], [1, '#8a7e7a']]));
  // the float: a draped car with gold swags, a stepped plinth with the golden Mars on it, the Chairman in front
  K.disc(g, 180, 162, 58, 'rgba(30,20,30,0.3)', 4.5); for (const x of [150, 210]) K.disc(g, x, 160, 4.5, '#20222a');
  g.fillStyle = K.lin(g, 0, 138, 0, 161, [[0, '#f25a44'], [0.5, '#d83a2c'], [1, '#8a2018']]); g.beginPath(); g.roundRect(132, 139, 96, 21, [3, 3, 7, 7]); g.fill();
  for (let i = 0; i < 6; i++) { g.strokeStyle = '#f8c838'; g.lineWidth = 1.5; g.beginPath(); g.arc(140 + i * 16, 141, 8, 0.15, Math.PI - 0.15); g.stroke(); K.disc(g, 132 + i * 16, 142.5, 1.5, '#fff0b0'); } K.disc(g, 228, 142.5, 1.5, '#fff0b0');
  g.fillStyle = K.lin(g, 0, 135, 0, 141, [[0, '#ffe890'], [1, '#c89020']]); g.beginPath(); g.roundRect(128, 135.5, 104, 5, 2); g.fill();
  K.poly(g, [[166, 136], [214, 136], [208, 128], [172, 128]], K.lin(g, 166, 0, 214, 0, [[0, '#e85040'], [1, '#8a2018']])); g.fillStyle = '#f8c838'; g.fillRect(172, 127, 36, 1.6);
  K.planet(g, r, 190, 104, 25, 'mars', { light: [-0.6, -0.6], night: 0.5 }); K.disc(g, 190, 104, 25, 'rgba(255,200,60,0.38)'); K.glow(g, 181, 95, 28, 'rgba(255,244,190,A)', 0.45);
  K.figure(g, 150, 136.5, 34, '#f4f0e8', { arm: true, dir: -1, visor: '#ffd8b0', shadow: false, pose: 'stand' });
  // balloons, the crowd either side, confetti over everything
  for (const [bx, by] of [[84, 92], [280, 84], [246, 112]]) for (let i = 0; i < 5; i++) { const x = bx + (i - 2) * 7, y = by - (i % 2) * 8 - r() * 5; K.line(g, [[x, y], [bx, by + 34]], 'rgba(40,40,50,0.5)', 0.4); K.disc(g, x, y, 5, COL[i], 6); K.disc(g, x - 1.5, y - 2, 1.5, 'rgba(255,255,255,0.6)'); }
  K.people(g, r, 70, 166, 6, 30, '#3a2c34', 0.5); K.people(g, r, 292, 166, 6, 30, '#34303c', 0.5); K.people(g, r, 52, H + 8, 4, 46, '#1a141c', 0.6); K.people(g, r, 312, H + 8, 4, 46, '#1a141c', 0.6);
  for (let i = 0; i < 120; i++) { g.save(); g.translate(r() * W, r() * H); g.rotate(r() * 3); g.fillStyle = K.rgba(COL[i % 6], 0.9); g.fillRect(-1.5, -0.8, 3, 1.6); g.restore(); }
};
