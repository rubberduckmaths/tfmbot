// Manutech -- the assembly hall: two robot arms weld the ribs of a steel hull on the line, a ladle of molten metal
// crossing behind on the overhead crane.
import * as K from '../kit.js';

// a jointed robot arm through the points pts (base first), a welding head at the tip
function arm(g, pts, col) {
  K.poly(g, [[pts[0][0] - 13, pts[0][1] + 12], [pts[0][0] - 8, pts[0][1]], [pts[0][0] + 8, pts[0][1]], [pts[0][0] + 13, pts[0][1] + 12]], '#2a2c36');
  for (let i = 1; i < pts.length; i++) { K.line(g, [pts[i - 1], pts[i]], K.mix(col, '#000000', 0.45), 9 - i * 1.8); K.line(g, [[pts[i - 1][0] - 1, pts[i - 1][1] - 1.5], [pts[i][0] - 1, pts[i][1] - 1.5]], col, 4.5 - i); }
  for (let i = 0; i < pts.length - 1; i++) { K.disc(g, pts[i][0], pts[i][1], 6 - i * 1.1, '#30323c'); K.disc(g, pts[i][0], pts[i][1], 2.6 - i * 0.5, '#c8ccd4'); }
}

export default (g, r) => {
  K.room(g, r, { wall: '#242838', fy: 148, glow: '#ff9a50', win: [22, 26, 76, 46], mullions: 3 }, (gg) => { K.backdrop(gg, r, 'mars'); K.ridge(gg, r, 0.36, 8, '#8a4a30'); });
  // the crane rail and the ladle, pouring light
  g.fillStyle = '#343846'; g.fillRect(0, 12, 360, 5); for (let x = 10; x < 360; x += 24) g.fillRect(x, 6, 2, 6);
  K.line(g, [[282, 17], [282, 40]], '#70747e', 1.2); K.poly(g, [[268, 40], [296, 40], [292, 62], [272, 62]], K.lin(g, 268, 0, 296, 0, [[0, '#8a7a70'], [1, '#2a2422']]));
  K.glow(g, 282, 42, 30, 'rgba(255,170,70,A)', 0.9); K.disc(g, 282, 41, 13, '#ffe6a0', 2.4); K.beam(g, 290, 60, 292, 120, '255,170,70', 1.4, 0.8); K.glow(g, 292, 124, 24, 'rgba(255,150,60,A)', 0.8);
  for (const x of [70, 180]) { K.poly(g, [[x - 5, 17], [x + 5, 17], [x + 46, 148], [x - 46, 148]], K.lin(g, 0, 17, 0, 148, [[0, 'rgba(255,244,214,0.2)'], [1, 'rgba(255,244,214,0.02)']])); K.glow(g, x, 18, 12, 'rgba(255,244,214,A)', 0.9); }   // the hall lamps
  // the hull on the line: bare ribs toward the right, plated toward the left
  g.fillStyle = '#22242e'; g.fillRect(40, 146, 280, 6); for (let x = 46; x < 320; x += 12) K.disc(g, x, 152, 3, '#4a4e5c');
  K.poly(g, [[96, 146], [88, 112], [104, 92], [176, 88], [176, 146]], K.lin(g, 0, 88, 0, 146, [[0, '#d8dce4'], [0.5, '#8a92a2'], [1, '#3a4050']]));
  for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(20,24,36,0.5)'; g.fillRect(112 + i * 16, 90, 0.8, 56); }
  for (let i = 0; i < 6; i++) { const x = 182 + i * 14, top = 88 + i * i * 0.9; K.line(g, [[x, 146], [x, top + 8], [x - 5, top]], '#b8bec8', 2, true); K.line(g, [[x + 1, 146], [x + 1, top + 10]], 'rgba(20,20,30,0.5)', 0.8); }
  K.line(g, [[176, 88], [262, 111]], '#9aa2b0', 1.6); K.line(g, [[176, 118], [262, 124]], '#7a8290', 1.4);
  // the arms, and the weld between them
  arm(g, [[76, 148], [62, 96], [104, 58], [150, 84]], '#f0a020'); arm(g, [[300, 148], [318, 100], [270, 66], [213, 91]], '#f0a020');
  for (const [x, y] of [[152, 87], [211, 94]]) { K.glow(g, x, y, 26, 'rgba(160,210,255,A)', 0.9); K.glow(g, x, y, 7, 'rgba(255,255,255,A)', 1); K.sparks(g, r, x, y + 6, 22, 26, '255,220,150'); }
  K.figure(g, 34, 172, 30, '#d8d0c0', { visor: '#ffb040' });
};
