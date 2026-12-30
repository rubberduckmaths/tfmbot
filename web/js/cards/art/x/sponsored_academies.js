// Sponsored Academies -- a daylit lecture hall on Earth, paid for by the corporations whose pennants hang by the board:
// the lecturer points from a big globe of Mars to the orbits chalked up behind, and the raked rows of students take it down.
import * as K from '../kit.js';
const { W, H } = K;

// a student seen from behind at x on base, size s: sloping shoulders in a jumper, the neck, a head of hair (short,
// long or a bun), light from the windows on one side
function student(g, r, x, base, s, lit) {
  const c = ['#3a5a8a', '#8a3a3a', '#3a7a5a', '#b88a30', '#5a4a7a', '#4a4a52'][Math.floor(r() * 6)], hair = ['#1c1410', '#4a2c18', '#c8a050', '#2a2a30', '#7a3a1c'][Math.floor(r() * 5)];
  const style = Math.floor(r() * 3), hx = x + (r() - 0.5) * s * 0.12, hy = base - s * 0.93, skin = r() < 0.3 ? '#9a6a4c' : '#d8a888';
  g.fillStyle = K.lin(g, x - s * 0.52, 0, x + s * 0.52, 0, lit > 0 ? [[0, K.mix(c, '#000010', 0.5)], [0.6, c], [1, K.mix(c, '#fff4e0', 0.4)]] : [[0, K.mix(c, '#fff4e0', 0.4)], [0.4, c], [1, K.mix(c, '#000010', 0.5)]]);
  g.beginPath(); g.moveTo(x - s * 0.54, base + s * 0.1); g.bezierCurveTo(x - s * 0.54, base - s * 0.4, x - s * 0.46, base - s * 0.56, x - s * 0.16, base - s * 0.63); g.lineTo(x + s * 0.16, base - s * 0.63); g.bezierCurveTo(x + s * 0.46, base - s * 0.56, x + s * 0.54, base - s * 0.4, x + s * 0.54, base + s * 0.1); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,10,0.22)'; g.lineWidth = s * 0.035; g.beginPath(); g.ellipse(x, base - s * 0.62, s * 0.16, s * 0.05, 0, 0, Math.PI); g.stroke();      // the collar
  g.fillStyle = skin; g.fillRect(hx - s * 0.09, base - s * 0.76, s * 0.18, s * 0.16);
  if (style !== 1) { K.disc(g, hx - s * 0.235, hy + s * 0.03, s * 0.04, skin, s * 0.07); K.disc(g, hx + s * 0.235, hy + s * 0.03, s * 0.04, skin, s * 0.07); }               // ears
  K.disc(g, hx, hy, s * 0.235, hair, s * 0.275);
  if (style === 1) { g.fillStyle = hair; g.beginPath(); g.roundRect(hx - s * 0.25, hy - s * 0.05, s * 0.5, s * 0.5, s * 0.12); g.fill(); }                           // long hair
  else if (style === 2) K.disc(g, hx, hy - s * 0.27, s * 0.11, hair);                                                                                         // a bun
  else { g.fillStyle = skin; g.beginPath(); g.ellipse(hx, hy + s * 0.2, s * 0.14, s * 0.08, 0, 0, Math.PI); g.fill(); }                                            // short: the nape shows
  g.strokeStyle = 'rgba(255,244,214,0.4)'; g.lineWidth = s * 0.05; g.lineCap = 'round'; g.beginPath(); g.ellipse(hx, hy, s * 0.21, s * 0.25, 0, lit > 0 ? -1.2 : Math.PI - 0.3, lit > 0 ? 0.3 : Math.PI + 1.2); g.stroke();
}

export default (g, r) => {
  g.fillStyle = K.lin(g, 0, 0, 0, 120, [[0, '#b89a78'], [1, '#ecdcc0']]); g.fillRect(0, 0, W, H);
  // tall windows either side on an Earth morning: blue sky, cloud, trees
  for (const x of [14, 290]) {
    g.save(); g.beginPath(); g.roundRect(x, 10, 56, 96, [28, 28, 0, 0]); g.clip();
    g.fillStyle = K.lin(g, 0, 10, 0, 106, [[0, '#4a86c8'], [1, '#d8ecf8']]); g.fillRect(x, 10, 56, 96); K.billow(g, r, x + 30, 40, 50, 12, '#ffffff', 0.8, 6);
    for (let i = 0; i < 4; i++) K.tree(g, r, x + 6 + i * 15, 110, 34 + r() * 14, 'round', '#3a8a3c'); g.restore();
    g.strokeStyle = '#fff8ea'; g.lineWidth = 2.6; g.beginPath(); g.roundRect(x, 10, 56, 96, [28, 28, 0, 0]); g.moveTo(x + 28, 10); g.lineTo(x + 28, 106); g.moveTo(x, 58); g.lineTo(x + 56, 58); g.stroke();
  }
  // the board with the orbits chalked on it, the sponsors' pennants either side of it
  g.fillStyle = '#6a4a30'; g.fillRect(96, 12, 168, 86); g.fillStyle = K.lin(g, 0, 16, 0, 94, [[0, '#2c5a4a'], [1, '#1c3c34']]); g.fillRect(100, 16, 160, 78);
  for (const [rx, ry] of [[22, 8], [44, 17], [68, 28]]) { g.strokeStyle = 'rgba(240,248,240,0.75)'; g.lineWidth = 1; g.beginPath(); g.ellipse(170, 54, rx, ry, -0.12, 0, 7); g.stroke(); }
  K.disc(g, 170, 54, 4, '#ffe9a0'); K.disc(g, 191, 49, 2, '#f0f8f0'); K.disc(g, 130, 62, 2.6, '#f0f8f0'); K.disc(g, 226, 38, 3, '#f0b090'); K.line(g, [[226, 38], [240, 24]], 'rgba(240,248,240,0.7)', 0.8);
  for (const [x, c] of [[78, '#e8862a'], [270, '#2a9ab8']]) { K.poly(g, [[x, 8], [x + 12, 8], [x + 12, 74], [x + 6, 66], [x, 74]], K.lin(g, x, 0, x + 12, 0, [[0, c], [1, K.mix(c, '#000000', 0.4)]])); K.disc(g, x + 6, 30, 3.4, 'rgba(255,255,255,0.85)'); }
  // the stage: sun across the floor, the desk, the globe of Mars on its stand, the lecturer pointing
  g.fillStyle = K.lin(g, 0, 106, 0, 132, [[0, '#a87a50'], [1, '#6a4a34']]); g.fillRect(0, 106, W, 42);
  for (const x of [70, 250]) K.poly(g, [[x - 40 * Math.sign(180 - x), 106], [x, 106], [x + 50 * Math.sign(180 - x), 132], [x - 10, 132]], 'rgba(255,240,200,0.3)');
  K.line(g, [[214, 124], [214, 104]], '#3a2a20', 2.4); K.disc(g, 214, 124, 12, '#3a2a20', 2.6); g.strokeStyle = '#c8a050'; g.lineWidth = 1.6; g.beginPath(); g.arc(214, 82, 26, -1.2, 1.9); g.stroke();
  K.planet(g, r, 214, 82, 23, 'mars', { light: [0.6, -0.55], night: 0.5 });
  // the lecturer: grey-haired, in a tweed jacket, turned toward the globe and pointing at it with a cane
  g.save(); g.translate(149, 129); g.scale(1.14, 1.14);
  K.disc(g, 2, 0, 15, 'rgba(40,24,16,0.3)', 2.4);
  K.poly(g, [[-8, -30], [0, -30], [-1.5, -1], [-7.5, -1]], '#2c313c'); K.poly(g, [[-1, -30], [8, -30], [8.5, -1], [2.5, -1]], '#363c48');                      // trousers, shoes
  K.disc(g, -3.5, -0.6, 4.6, '#1a1412', 1.6); K.disc(g, 6.6, -0.6, 4.6, '#1a1412', 1.6);
  K.line(g, [[-9.5, -52], [-11, -40], [-9.5, -29]], '#4a4034', 4.6, true); K.disc(g, -9.4, -27.6, 2, '#c89878');                                             // the far arm, at his side
  g.fillStyle = K.lin(g, -12, 0, 12, 0, [[0, '#544838'], [0.55, '#7a6a54'], [1, '#a08c6c']]);
  g.beginPath(); g.moveTo(-10, -26); g.bezierCurveTo(-11.5, -38, -12.5, -48, -11.5, -52); g.quadraticCurveTo(-10.5, -57, -3.5, -58); g.lineTo(4, -58); g.quadraticCurveTo(10.5, -57, 11.5, -52); g.bezierCurveTo(12, -44, 10.5, -36, 11, -26); g.closePath(); g.fill();
  K.poly(g, [[2, -58], [6.4, -58], [5.4, -45]], '#f0ece2'); K.line(g, [[6.6, -57.5], [5.6, -44], [6.4, -27]], 'rgba(40,30,20,0.4)', 0.7);                     // shirt front, the jacket's edge
  g.fillStyle = '#c89878'; g.fillRect(-1.4, -62.5, 4.8, 5.5); K.disc(g, 1.4, -66, 5, '#d4a484', 5.8); K.disc(g, 6.4, -65.4, 1.3, '#d4a484');                    // neck, head, nose
  g.fillStyle = '#dedad2'; g.beginPath(); g.ellipse(0.4, -67, 5.6, 5.9, 0, Math.PI * 0.62, Math.PI * 1.78); g.fill();                                          // grey hair, swept back
  K.line(g, [[3.6, -64.6], [6, -64.6]], 'rgba(40,30,30,0.7)', 0.6); K.line(g, [[2.4, -62.4], [4.6, -61], [5.2, -62.6]], '#dedad2', 1.3, true);                     // spectacles, a beard
  K.line(g, [[9.5, -53], [20, -52], [30, -58]], '#6e5e4a', 4.8, true); K.disc(g, 31, -58.6, 2.1, '#c89878'); K.line(g, [[31, -58.6], [44, -66]], '#e8dcc0', 1);        // the near arm and the cane
  g.restore();
  // three raked rows of students behind their benches
  for (const [base, s, n, by] of [[146, 15, 13, 0], [160, 20, 10, 0], [177, 26, 8, 0]]) {
    g.fillStyle = K.lin(g, 0, base - s * 0.4, 0, base + s * 0.5, [[0, '#d8ac78'], [0.3, '#8a5a38'], [1, '#3a241a']]); g.fillRect(0, base - s * 0.4, W, H);       // the bench they write at, beyond them
    for (let i = 0; i < n; i++) { const x = 180 + (i - (n - 1) / 2) * s * 1.72 + (r() - 0.5) * 4; student(g, r, x, base + s * 0.2, s, x < 180 ? -1 : 1); }
  }
};
