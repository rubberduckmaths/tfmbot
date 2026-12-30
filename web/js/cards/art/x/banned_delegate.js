// Banned Delegate -- the chamber doors stand open and one delegate walks out into the light between two guards, his
// case in his hand; the benches watch him go, and his seat is already dark.
import * as K from '../kit.js';
const { W, H } = K;

// a standing person in a long coat, seen from behind or in front: height h, stride -1..1 opens the legs, rim = light on the edge
function man(g, x, base, h, col, stride = 0, rim = null, rd = 1) {
  K.line(g, [[x - h * 0.04, base - h * 0.48], [x - h * 0.05 - stride * h * 0.07, base - h * 0.24], [x - h * 0.05 - stride * h * 0.16, base]], col, h * 0.085, true);
  K.line(g, [[x + h * 0.04, base - h * 0.48], [x + h * 0.07 + stride * h * 0.07, base - h * 0.25], [x + h * 0.05 + stride * h * 0.13, base]], col, h * 0.085, true);
  g.fillStyle = col; g.beginPath(); g.moveTo(x - h * 0.15, base - h * 0.79); g.quadraticCurveTo(x, base - h * 0.87, x + h * 0.15, base - h * 0.79); g.lineTo(x + h * 0.13, base - h * 0.36); g.lineTo(x - h * 0.13, base - h * 0.36); g.closePath(); g.fill();
  g.fillRect(x - h * 0.03, base - h * 0.88, h * 0.06, h * 0.07); K.disc(g, x, base - h * 0.925, h * 0.062, col, h * 0.075);
  if (rim) { g.strokeStyle = rim; g.lineWidth = h * 0.02; g.lineCap = 'round'; g.beginPath(); g.ellipse(x, base - h * 0.925, h * 0.062, h * 0.075, 0, rd > 0 ? -1.3 : Math.PI - 1.0, rd > 0 ? 1.0 : Math.PI + 1.3); g.stroke(); K.line(g, [[x + rd * h * 0.07, base - h * 0.83], [x + rd * h * 0.15, base - h * 0.79], [x + rd * h * 0.135, base - h * 0.4]], rim, h * 0.02); }
}

export default (g, r) => {
  K.room(g, r, { wall: '#221a2c', fy: 132, glow: '#8a6a60' });
  for (let i = 0; i < 7; i++) { const x = 20 + i * 54; g.fillStyle = K.lin(g, x, 0, x + 10, 0, [[0, i < 3 ? '#221a28' : '#5a4650'], [1, i < 3 ? '#5a4650' : '#221a28']]); g.fillRect(x, 0, 10, 132); }   // wall pilasters, lit from the door
  for (const [x, c] of [[46, '#7a2a30'], [100, '#2a4a7a'], [246, '#2a6a4a'], [300, '#8a6a20']]) { K.poly(g, [[x, 0], [x + 18, 0], [x + 18, 74], [x + 9, 84], [x, 74]], K.lin(g, 0, 0, 0, 84, [[0, K.mix(c, '#000000', 0.5)], [1, c]])); }   // the party banners
  // the doorway: tall, arched, full of light from the hall outside
  K.glow(g, 180, 86, 150, 'rgba(255,214,160,A)', 0.5);
  const door = () => { g.beginPath(); g.moveTo(144, 132); g.lineTo(144, 56); g.arc(180, 56, 36, Math.PI, 0); g.lineTo(216, 132); g.closePath(); };
  g.fillStyle = K.lin(g, 0, 20, 0, 132, [[0, '#fff8e4'], [0.7, '#ffd9a0'], [1, '#f0b070']]); door(); g.fill();
  g.save(); door(); g.clip(); for (const x of [154, 206]) { g.fillStyle = 'rgba(214,150,96,0.5)'; g.fillRect(x - 4, 60, 8, 72); } g.fillStyle = 'rgba(200,130,90,0.45)'; g.fillRect(144, 108, 72, 2); g.restore();   // the hall beyond: columns, a far step
  door(); g.strokeStyle = '#6a5258'; g.lineWidth = 3.5; g.stroke();
  for (const d of [-1, 1]) K.poly(g, [[180 + d * 36, 132], [180 + d * 36, 46], [180 + d * 62, 32], [180 + d * 62, 140]], K.lin(g, 180 + d * 36, 0, 180 + d * 62, 0, [[0, '#8a6450'], [1, '#32242c']]), 'rgba(20,12,16,0.6)', 0.8);   // the door leaves
  K.poly(g, [[144, 132], [216, 132], [300, H], [60, H]], K.lin(g, 0, 132, 0, H, [[0, 'rgba(255,220,160,0.6)'], [1, 'rgba(255,214,150,0.1)']]));
  // the guards either side, lit on the door side, staves grounded; a red lamp over the door
  for (const d of [-1, 1]) { man(g, 180 + d * 84, 142, 60, '#1c1826', 0, 'rgba(255,214,160,0.8)', -d); K.disc(g, 180 + d * 84, 142 - 60 * 0.95, 5.4, '#2a2434', 3.2); K.line(g, [[180 + d * 71, 144], [180 + d * 71, 70]], '#b8a898', 1.3); K.poly(g, [[180 + d * 71, 62], [180 + d * 68, 72], [180 + d * 74, 72]], '#e8d8c0'); g.fillStyle = '#c03a30'; g.fillRect(180 + d * 84 - 8, 142 - 34, 16, 2.2); }
  K.glow(g, 180, 10, 16, 'rgba(255,70,50,A)', 0.9); K.disc(g, 180, 10, 2.5, '#ffd0c0');
  // the banned man, mid-stride, head down, his case in his hand, his shadow reaching back into the room
  K.poly(g, [[172, 134], [190, 134], [214, 178], [146, 178]], K.lin(g, 0, 134, 0, 178, [[0, 'rgba(10,6,14,0.7)'], [1, 'rgba(10,6,14,0.15)']]));
  const c = '#140e18'; man(g, 181, 135, 72, c, 0.8);
  K.line(g, [[171, 82], [169, 96], [171, 109]], c, 5, true); K.line(g, [[191, 82], [194, 96], [196, 108]], c, 5, true);
  g.fillStyle = c; g.beginPath(); g.roundRect(189, 108, 15, 11, 1.5); g.fill(); K.line(g, [[193, 108], [196, 105], [200, 108]], c, 1.2);
  // the benches: a curved rail, heads and shoulders turned to the door, one seat empty under its red lamp
  g.fillStyle = K.lin(g, 0, 156, 0, H, [[0, '#5a3a40'], [1, '#1a1018']]); g.beginPath(); g.moveTo(0, 164); g.quadraticCurveTo(W / 2, 150, W, 164); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  g.strokeStyle = 'rgba(255,210,160,0.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 164); g.quadraticCurveTo(W / 2, 150, W, 164); g.stroke();
  for (let i = 0; i < 8; i++) {
    const x = 34 + i * 42, y = 163 - (1 - ((x - 180) / 180) ** 2) * 7, lean = (180 - x) * 0.02;
    if (i === 5) { K.glow(g, x, y - 2, 20, 'rgba(255,70,50,A)', 0.7); g.fillStyle = '#3a1c20'; g.beginPath(); g.roundRect(x - 9, y - 16, 18, 22, 3); g.fill(); K.disc(g, x, y + 2, 2, '#ff8070'); continue; }
    g.fillStyle = '#0c0810'; g.beginPath(); g.moveTo(x - 15, y + 14); g.quadraticCurveTo(x - 15, y - 1, x - 4, y - 3); g.lineTo(x + 4, y - 3); g.quadraticCurveTo(x + 15, y - 1, x + 15, y + 14); g.closePath(); g.fill(); K.disc(g, x + lean, y - 9, 6.2, '#0c0810', 7.4);
    g.strokeStyle = 'rgba(255,214,170,0.5)'; g.lineWidth = 1; g.beginPath(); g.ellipse(x + lean, y - 9, 6.2, 7.4, 0, x < 180 ? -1.2 : Math.PI - 0.6, x < 180 ? 0.6 : Math.PI + 1.2); g.stroke();
  }
};
