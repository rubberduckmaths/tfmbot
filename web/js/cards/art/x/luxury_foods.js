// Luxury Foods -- a table laid with the delicacies of three worlds: a silver cloche lifted off a steaming dish, fruit
// piled in a bowl, wine and candlelight, in a dining room whose window looks out on the stars.
import * as K from '../kit.js';

// a wine glass standing on base y at x, height h, part filled with col
function glass(g, x, base, h, col) {
  K.line(g, [[x, base], [x, base - h * 0.45]], 'rgba(230,240,255,0.7)', 0.9); K.disc(g, x, base, h * 0.16, 'rgba(230,240,255,0.5)', h * 0.04);
  g.save(); g.beginPath(); g.ellipse(x, base - h * 0.7, h * 0.17, h * 0.28, 0, 0, 7); g.clip();
  g.fillStyle = 'rgba(220,235,255,0.2)'; g.fillRect(x - h, base - h, h * 2, h); g.fillStyle = col; g.fillRect(x - h, base - h * 0.72, h * 2, h); g.restore();
  g.strokeStyle = 'rgba(240,248,255,0.75)'; g.lineWidth = 0.6; g.beginPath(); g.ellipse(x, base - h * 0.7, h * 0.17, h * 0.28, 0, 0, 7); g.stroke();
}
function candle(g, x, base, h) { g.fillStyle = K.lin(g, x - 2, 0, x + 2, 0, [[0, '#fff4e0'], [1, '#a89070']]); g.fillRect(x - 1.8, base - h, 3.6, h); K.glow(g, x, base - h - 4, 34, 'rgba(255,200,110,A)', 0.55); K.poly(g, [[x - 1.6, base - h - 1], [x, base - h - 9], [x + 1.6, base - h - 1]], '#fff0b0'); }

export default (g, r) => {
  K.room(g, r, { wall: '#2a1612', fy: 124, win: [96, 12, 168, 76], mullions: 3, frame: '#6a4a2a', glow: '#ffb070', round: 40 }, (gg) => { K.backdrop(gg, r, 'night', { stars: 60, starY: 0.5 }); K.planet(gg, r, 138, 44, 13, 'jupiter'); K.planet(gg, r, 224, 60, 7, 'venus', { light: [0.7, -0.5] }); });
  K.poly(g, [[36, 132], [324, 132], [372, 180], [-12, 180]], K.lin(g, 0, 132, 0, 180, [[0, '#f4ece0'], [1, '#8a7a70']]));   // the white cloth
  candle(g, 96, 138, 34); candle(g, 268, 138, 30);
  // the bowl of fruit
  for (const [x, y, s, c] of [[84, 132, 10, '#e87a20'], [100, 128, 11, '#c82a30'], [116, 133, 9, '#e8c030'], [94, 120, 8, '#7ab038'], [110, 119, 8, '#e87a20']]) { K.disc(g, x, y, s, c); K.disc(g, x - s * 0.3, y - s * 0.35, s * 0.35, 'rgba(255,255,255,0.4)'); }
  for (let i = 0; i < 12; i++) K.disc(g, 124 + (i % 4) * 5 - Math.floor(i / 4) * 1.5, 130 + Math.floor(i / 4) * 5, 3.2, i % 2 ? '#5a2a7a' : '#7a3a9a');   // grapes over the side
  g.fillStyle = K.lin(g, 70, 0, 134, 0, [[0, '#e8d0a0'], [1, '#6a4a20']]); g.beginPath(); g.ellipse(101, 138, 34, 16, 0, 0, Math.PI); g.fill(); K.disc(g, 101, 156, 12, '#7a5a28', 3);
  // the dish: a platter, the roast on it steaming, the cloche held up over it
  K.disc(g, 184, 160, 54, 'rgba(0,0,0,0.25)', 9); K.disc(g, 184, 156, 52, '#d8dce4', 9); K.disc(g, 184, 155, 42, '#f4f6fa', 6.5);
  K.blob(g, r, 184, 148, 26, 10, '#8a4a20', 0.15); K.blob(g, r, 178, 145, 16, 5, '#c87a3a', 0.2); for (const [x, c] of [[152, '#4a9a3a'], [160, '#e86a20'], [208, '#4a9a3a'], [216, '#d83a30']]) K.disc(g, x, 153, 4, c, 3);
  for (let i = 0; i < 3; i++) K.line(g, [[172 + i * 12, 136], [168 + i * 12, 124], [174 + i * 12, 112], [170 + i * 12, 100]], 'rgba(255,255,255,0.3)', 2, true);
  // the cloche, just lifted by a white-gloved hand: bright silver, a dark band of reflection, a gleam
  g.save(); g.translate(192, 96); g.rotate(-0.14);
  g.fillStyle = K.lin(g, -40, 0, 40, 0, [[0, '#8a90a4'], [0.22, '#ffffff'], [0.45, '#c8ccd8'], [0.75, '#7a8096'], [1, '#3a3e50']]); g.beginPath(); g.ellipse(0, 0, 40, 32, 0, Math.PI, 0); g.closePath(); g.fill();
  g.fillStyle = 'rgba(40,30,30,0.3)'; g.beginPath(); g.ellipse(0, 0, 40, 12, 0, Math.PI, 0); g.closePath(); g.fill();
  K.disc(g, 0, 1, 42, '#eef0f6', 3); K.disc(g, 0, 2, 36, '#5a4a48', 2); K.line(g, [[-24, -10], [-17, -24]], 'rgba(255,255,255,0.95)', 3);
  K.line(g, [[0, -32], [0, -38]], '#c8ccd8', 3); K.disc(g, 0, -40, 4.5, '#f4f6fa');
  K.line(g, [[60, -96], [10, -44]], '#14100e', 13); K.line(g, [[12, -46], [2, -40]], '#fbfaf6', 9);
  g.restore();
  K.poly(g, [[246, 150], [246, 108], [250, 100], [250, 86], [256, 86], [256, 100], [260, 108], [260, 150]], K.lin(g, 246, 0, 260, 0, [[0, '#3a6a3a'], [1, '#0c200c']])); g.fillStyle = '#e8d8a0'; g.fillRect(246, 120, 14, 14);
  glass(g, 284, 158, 44, 'rgba(150,20,40,0.85)'); glass(g, 46, 160, 44, 'rgba(240,210,120,0.7)');
};
