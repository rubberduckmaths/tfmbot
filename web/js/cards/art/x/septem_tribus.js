// Septem Tribus -- the council of the seven tribes: seven robed elders, each in a tribe's colour, stand in a ring
// round the council fire in a dark stone hall, their seven banners hanging behind them.
import * as K from '../kit.js';
const { W, H } = K;
const COLS = ['#d04a3a', '#e89a30', '#e8d048', '#4aa858', '#38a8c8', '#5a62d0', '#a858c8'];

// a robed, hooded elder standing at (x, base), height h; lit = 0 a black shape against the fire .. 1 lit by it.
// Lit elders face us (a face in the cowl, hands folded in wide sleeves, a gold band of office); dark ones are seen
// from behind, rimmed by the firelight
function elder(g, x, base, h, col, lit) {
  const u = h / 100, s = x < 180 ? 1 : -1, X = (v) => x + v * u, Y = (v) => base - v * u;       // s: the side the fire is on
  const c = K.hexMix('#0a0608', col, lit * 0.85), hi = K.hexMix(c, '#ffd8a0', lit * 0.5), sh = K.hexMix('#050304', col, lit * 0.3);
  const fill = K.lin(g, X(-27), 0, X(27), 0, s > 0 ? [[0, sh], [0.55, c], [1, hi]] : [[0, hi], [0.45, c], [1, sh]]);
  const robe = () => { g.beginPath(); g.moveTo(X(-27), Y(0)); g.bezierCurveTo(X(-19), Y(30), X(-23), Y(58), X(-17), Y(69)); g.quadraticCurveTo(X(-14), Y(76), X(-8), Y(78)); g.lineTo(X(8), Y(78)); g.quadraticCurveTo(X(14), Y(76), X(17), Y(69)); g.bezierCurveTo(X(23), Y(58), X(19), Y(30), X(27), Y(0)); g.quadraticCurveTo(X(0), Y(-5), X(-27), Y(0)); g.closePath(); };
  const hood = () => { g.beginPath(); g.moveTo(X(-11), Y(73)); g.bezierCurveTo(X(-15), Y(88), X(-9), Y(100), X(0), Y(101)); g.bezierCurveTo(X(9), Y(100), X(15), Y(88), X(11), Y(73)); g.quadraticCurveTo(X(0), Y(68), X(-11), Y(73)); g.closePath(); };
  K.disc(g, X(0), Y(0), 30 * u, 'rgba(0,0,0,0.35)', 5 * u);
  g.fillStyle = fill; robe(); g.fill(); hood(); g.fill();
  if (lit > 0.3) {
    for (const k of [-15, -8, 9, 16]) K.line(g, [[X(k * 0.7), Y(40)], [X(k * 1.25), Y(2)]], 'rgba(0,0,0,0.22)', 1.3 * u);                 // folds
    K.line(g, [[X(0), Y(44)], [X(0), Y(0)]], K.rgba('#ffe6a8', 0.6), 4 * u); K.line(g, [[X(-25), Y(3)], [X(0), Y(0)], [X(25), Y(3)]], K.rgba('#ffe6a8', 0.45), 1.6 * u, true);   // the gold band and hem of office
    K.line(g, [[X(-15), Y(67)], [X(-14), Y(52)], [X(-1), Y(47)]], s > 0 ? sh : c, 9.5 * u, true); K.line(g, [[X(15), Y(67)], [X(14), Y(52)], [X(1), Y(47)]], s > 0 ? c : sh, 9.5 * u, true);   // sleeves
    K.disc(g, X(0), Y(47), 3.4 * u, '#e8b890', 2.8 * u);
    g.save(); g.beginPath(); g.ellipse(X(s), Y(85.5), 6.6 * u, 8.6 * u, 0, 0, 7); g.clip();                                                  // the face, in the cowl's shadow
    g.fillStyle = '#160a0c'; g.fillRect(X(-10), Y(96), 20 * u, 22 * u); K.disc(g, X(s * 1.5), Y(83), 5.4 * u, '#f0c49c', 7 * u);
    g.fillStyle = K.lin(g, 0, Y(95), 0, Y(80), [[0, 'rgba(20,8,10,0.95)'], [0.45, 'rgba(20,8,10,0.6)'], [1, 'rgba(20,8,10,0)']]); g.fillRect(X(-10), Y(96), 20 * u, 22 * u);
    g.fillStyle = s > 0 ? 'rgba(20,8,10,0.4)' : 'rgba(20,8,10,0)'; g.fillRect(X(-10), Y(96), 9 * u, 22 * u); if (s < 0) { g.fillStyle = 'rgba(20,8,10,0.4)'; g.fillRect(X(1), Y(96), 9 * u, 22 * u); }
    g.restore();
    g.strokeStyle = K.rgba('#ffe0b0', 0.5); g.lineWidth = 1.1 * u; g.beginPath(); g.ellipse(X(s), Y(85.5), 6.6 * u, 8.6 * u, 0, 0, 7); g.stroke();
  } else {
    g.strokeStyle = K.lin(g, 0, Y(101), 0, Y(20), [[0, 'rgba(255,190,110,0.95)'], [0.5, K.rgba(col, 0.9)], [1, K.rgba(col, 0.25)]]); g.lineWidth = 1.5; g.lineJoin = 'round';
    robe(); g.stroke(); g.fillStyle = '#060405'; g.beginPath(); g.rect(X(-9), Y(79), 18 * u, 8 * u); g.fill(); hood(); g.stroke();
    g.fillStyle = '#070506'; g.beginPath(); g.ellipse(X(0), Y(74), 10 * u, 4 * u, 0, 0, 7); g.fill();
  }
}

export default (g, r) => {
  g.fillStyle = K.lin(g, 0, 0, 0, H, [[0, '#08060c'], [0.6, '#241620'], [1, '#0c080a']]); g.fillRect(0, 0, W, H);
  for (let i = 0; i < 8; i++) { const x = 28 + i * 43.4; g.fillStyle = K.lin(g, x - 5, 0, x + 5, 0, [[0, '#1a1218'], [0.5, '#4a3438'], [1, '#1a1218']]); g.fillRect(x - 5, 0, 10, 124); }   // pillars
  K.glow(g, 180, 120, 170, 'rgba(255,150,70,A)', 0.4);
  for (let i = 0; i < 7; i++) {                                       // the seven banners between the pillars
    const x = 49.7 + i * 43.4; g.fillStyle = K.lin(g, 0, 10, 0, 96, [[0, K.mix(COLS[i], '#000000', 0.55)], [1, COLS[i]]]);
    K.poly(g, [[x - 12, 8], [x + 12, 8], [x + 12, 92], [x, 82], [x - 12, 92]], g.fillStyle); g.fillStyle = 'rgba(255,240,200,0.5)'; g.fillRect(x - 12, 60, 24, 2); g.fillRect(x - 1, 8, 2, 52);
  }
  g.fillStyle = K.lin(g, 0, 122, 0, H, [[0, '#5a3428'], [1, '#140a0a']]); g.fillRect(0, 122, W, 60);
  K.disc(g, 180, 150, 120, 'rgba(255,170,90,0.14)', 26); g.strokeStyle = 'rgba(255,200,130,0.3)'; g.lineWidth = 1; g.beginPath(); g.ellipse(180, 150, 104, 22, 0, 0, 7); g.stroke();
  // far side of the ring: four elders facing us, lit by the fire
  for (const [i, x, b, h] of [[0, 84, 150, 62], [1, 138, 140, 56], [2, 222, 140, 56], [3, 276, 150, 62]]) elder(g, x, b, h, COLS[[1, 3, 4, 6][i]], 1);
  // the fire in its stone bowl
  K.disc(g, 180, 152, 26, '#1a1012', 7); K.disc(g, 180, 150, 22, '#3a2420', 5); K.fire(g, r, 162, 150, 36, 62, 18); K.sparks(g, r, 180, 80, 40, 30, '255,200,110');
  // near side: three elders with their backs to us, dark against it, rimmed in their colours
  for (const [x, b, h, c] of [[50, 190, 84, COLS[0]], [180, 204, 64, COLS[2]], [310, 190, 84, COLS[5]]]) elder(g, x, b, h, c, 0.12);
};
