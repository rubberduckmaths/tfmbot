// GMO Contract -- on the bench of the gene works: the helix with its one spliced-in stretch glowing green, the new
// strain already spreading in its dish, and beside it the signed and sealed contract that paid for it.
import * as K from '../kit.js';
const { W, H } = K;

export default (g, r) => {
  g.fillStyle = K.lin(g, 0, 0, 0, H, [[0, '#06222a'], [0.62, '#14504e'], [0.63, '#c8d4d0'], [1, '#7a8a88']]); g.fillRect(0, 0, W, H);
  for (let i = 0; i < 12; i++) K.glow(g, r() * W, 10 + r() * 90, 8 + r() * 16, i % 3 ? 'rgba(120,240,200,A)' : 'rgba(255,230,160,A)', 0.16);   // the lab behind, out of focus
  // the helix across the picture; the middle turn is the edit
  K.helix(g, 40, 320, 62, 26, '#58c8f0', '#f070a0', 3.5);
  g.save(); g.beginPath(); g.rect(152, 20, 70, 86); g.clip(); K.glow(g, 187, 62, 54, 'rgba(120,255,140,A)', 0.75); K.helix(g, 40, 320, 62, 26, '#a0ff80', '#e8ffb0', 3.5); g.restore();
  for (const x of [152, 222]) { K.line(g, [[x, 26], [x, 98]], 'rgba(220,255,220,0.8)', 0.7); K.glow(g, x, 62, 10, 'rgba(200,255,200,A)', 0.7); }
  K.sparks(g, r, 187, 62, 40, 24, '200,255,170');
  // the dish: the strain growing out from the streak
  K.petri(g, 112, 138, 54, (gg) => { K.cells(gg, r, 112, 138, 46, 30, '#3aa860', 'rod', 5); for (let i = 0; i < 9; i++) K.blob(gg, r, 84 + i * 7, 138 + Math.sin(i) * 7, 5 + r() * 4, 3 + r() * 2, 'rgba(70,200,90,0.75)', 0.3, 7); K.glow(gg, 112, 136, 36, 'rgba(150,255,150,A)', 0.4); }, '#d8d8a0');
  // the contract: a sheet, ruled lines, a ribbon and seal, the pen across it
  K.poly(g, [[196, 122], [300, 116], [322, 170], [208, 178]], 'rgba(0,0,0,0.3)');
  K.poly(g, [[192, 118], [298, 112], [318, 166], [204, 174]], K.lin(g, 192, 0, 318, 0, [[0, '#fffaf0'], [1, '#d8d0c0']]));
  for (let i = 0; i < 6; i++) K.line(g, [[206 + i * 2, 126 + i * 6.5], [286 + i * 3 - (i === 5 ? 44 : r() * 20), 121.5 + i * 6.5]], 'rgba(60,70,90,0.45)', 1);
  K.poly(g, [[282, 150], [290, 172], [284, 168], [278, 174]], '#a02828'); K.disc(g, 284, 150, 9, '#c83030', 8); K.disc(g, 282, 148, 4.5, 'rgba(255,150,130,0.7)', 4);
  K.line(g, [[226, 166], [262, 142]], '#20242e', 3); K.line(g, [[226, 166], [222, 169]], '#d8b040', 1.6);
};
