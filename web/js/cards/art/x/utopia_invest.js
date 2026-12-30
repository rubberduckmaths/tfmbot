// Utopia Invest -- sunrise behind the investment house's stepped gold-glass tower on Utopia Planitia; at its feet the
// works it paid for: a steel mill pouring on one side, titanium tanks and a crane on the other, an ore train between.
import * as K from '../kit.js';
const { W, H } = K;

export default (g, r) => {
  K.backdrop(g, r, 'dawn', { hy: 0.7 }); K.sun(g, 180, 62, 9, '255,226,170'); K.clouds(g, r, 44, 3, '#ffd8c0', 0.3);
  const hy = K.ground(g, r, 0.76, '#7a4030', { lit: '#ffd0a0', air: '#c89a90' });
  // the tower: three setbacks of dark glass with gold windows, a lit crown and a spire
  K.glow(g, 180, 66, 100, 'rgba(255,196,140,A)', 0.45);
  const o = { col: '#3a3040', win: '255,206,110', dens: 0.62, lit: '#ffe0a0' };
  K.tower(g, r, 169, hy + 6, 22, 112, { ...o, spire: 14 }); K.tower(g, r, 156, hy + 6, 48, 78, o); K.tower(g, r, 140, hy + 6, 80, 40, o);
  for (const [x, y, w] of [[169, hy - 106, 22], [156, hy - 72, 48], [140, hy - 34, 80]]) { g.fillStyle = 'rgba(255,224,150,0.9)'; g.fillRect(x - 1, y, w + 2, 1.6); }
  for (const [x, y, w, h] of [[169, hy - 106, 22, 34], [156, hy - 72, 48, 38], [140, hy - 34, 80, 40]]) { g.fillStyle = K.lin(g, x, 0, x + w, 0, [[0, 'rgba(255,214,160,0.34)'], [0.4, 'rgba(255,214,160,0)'], [0.75, 'rgba(10,6,20,0)'], [1, 'rgba(10,6,20,0.45)']]); g.fillRect(x, y, w, h); K.poly(g, [[x + w * 0.5, y], [x + w * 0.66, y], [x + w * 0.4, y + h], [x + w * 0.24, y + h]], 'rgba(255,240,220,0.09)'); }   // the dawn on the glass
  K.line(g, [[180, hy - 120], [180, hy - 136]], '#c8b8a0', 0.9); K.glow(g, 180, hy - 122, 14, 'rgba(255,236,180,A)', 0.9);
  // steel: the mill, its stack and the pour
  K.block(g, r, 40, hy + 8, 66, 30, '#4a4248', { roof: 'slope', lit: '#ffc890' }); K.stack(g, r, 58, hy - 14, 9, 40, '#5a4a44', '#d8c0b0', 26, 0.45);
  g.fillStyle = '#ffd070'; g.fillRect(74, hy - 6, 22, 12); K.glow(g, 85, hy, 30, 'rgba(255,170,70,A)', 0.85); K.sparks(g, r, 85, hy - 4, 22, 26, '255,220,140');
  // titanium: bright tanks, a crane lifting a plate
  K.tank(g, 246, hy + 8, 22, 36, '#d0dae4'); K.tank(g, 270, hy + 8, 22, 28, '#c0ccd8'); K.tank(g, 294, hy + 8, 20, 22, '#b8c4d0', { ball: true });
  K.crane(g, 240, hy + 8, 64, -24, '#d0a030');
  K.train(g, 0, W, hy + 14, 196, 84, '#c8ccd4');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4 - i; j++) { g.fillStyle = K.lin(g, 0, 0, 0, 5, [[0, '#e8eef4'], [1, '#6a7480']]); g.save(); g.translate(96 + j * 13 + i * 6.5, H - 8 - i * 5); g.fillRect(0, 0, 12, 4.4); g.restore(); }   // stacked ingots
  K.figure(g, 162, H - 4, 20, '#e8e4dc', { visor: '#ffc060' });
};
