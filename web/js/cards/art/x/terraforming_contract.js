// Terraforming Contract -- a boardroom high over an Earth city in daylight: the deal is struck with a handshake
// under a hologram of Mars, one half still red and the other already green and blue, the signed slate on the table.
import * as K from '../kit.js';
const { W, H } = K;

// a standing person as a tailored silhouette, height h, feet on base: head, shoulders, jacket, legs. o.coat = a long
// coat to the ankle, o.arm = [dir, elbowX, elbowY, handX, handY] reaches one arm out, o.bow tips the head forward
function person(g, x, base, h, col, o = {}) {
  g.save(); g.translate(x, base); g.fillStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const d of [-1, 1]) K.poly(g, [[d * h * 0.012, -h * 0.5], [d * h * 0.105, -h * 0.5], [d * h * 0.085, 0], [d * h * 0.025, 0]], col);
  g.beginPath(); g.moveTo(-h * 0.035, -h * 0.855); g.quadraticCurveTo(-h * 0.15, -h * 0.84, -h * 0.16, -h * 0.75); g.lineTo(-h * 0.115, -h * 0.45);
  if (o.coat) { g.lineTo(-h * 0.17, -h * 0.04); g.lineTo(h * 0.17, -h * 0.04); }
  g.lineTo(h * 0.115, -h * 0.45); g.lineTo(h * 0.16, -h * 0.75); g.quadraticCurveTo(h * 0.15, -h * 0.84, h * 0.035, -h * 0.855); g.closePath(); g.fill();
  for (const d of [-1, 1]) { const a = o.arm && o.arm[0] === d ? [[d * h * 0.13, -h * 0.79], [o.arm[1] - x, o.arm[2] - base], [o.arm[3] - x, o.arm[4] - base]] : [[d * h * 0.135, -h * 0.79], [d * h * 0.165, -h * 0.6], [d * h * 0.15, -h * 0.44]]; K.line(g, a, col, h * 0.062); }
  g.fillRect(-h * 0.028, -h * 0.9, h * 0.056, h * 0.06); K.disc(g, (o.bow || 0) * h, -h * 0.935 + Math.abs(o.bow || 0) * h * 0.3, h * 0.06, col, h * 0.07);
  g.restore();
}

export default (g, r) => {
  K.room(g, r, { wall: '#2a2422', fy: 136, win: [44, 12, 272, 104], mullions: 4, frame: '#5a4a40', glow: '#ffe0b0' }, (gg) => {
    K.backdrop(gg, r, 'day', { hy: 0.6 }); K.clouds(gg, r, 36, 4, '#ffffff', 0.5);
    for (let i = 0; i < 15; i++) K.tower(gg, r, 40 + i * 19 + r() * 5, 120, 10 + r() * 7, 22 + r() * 44, { col: '#5a7088', lit: '#ffffff', dens: 0.25, win: '230,245,255', round: r() < 0.25 });
    K.haze(gg, 70, 118, '#e8f2f6', 0.5);
  });
  // the hologram: Mars as it is (left) and as contracted (right)
  K.glow(g, 180, 62, 60, 'rgba(255,236,190,A)', 0.5);
  K.planet(g, r, 180, 62, 30, 'mars', { light: [-0.6, -0.5], night: 0.3 });
  g.save(); g.beginPath(); g.rect(180, 30, 34, 64); g.clip(); K.planet(g, r, 180, 62, 30, 'earth', { light: [0.6, -0.5], night: 0.3 }); g.restore();
  K.line(g, [[180, 30], [180, 94]], 'rgba(255,250,230,0.9)', 0.9); K.orbit(g, 180, 62, 44, 9, -0.15, 'rgba(255,240,200,0.7)');
  // the table, the slate with its gold seal, and the two parties shaking hands across it
  for (const d of [-1, 1]) {
    person(g, 180 + d * 108, 172, 74, d < 0 ? '#1c1a24' : '#221a1a');
    person(g, 180 + d * 52, 174.6, 92, 'rgba(255,240,215,0.5)', { arm: [-d, 180 + d * 22, 119, 180 + d * 2, 111] });
    person(g, 180 + d * 52, 176, 92, d < 0 ? '#12162a' : '#241410', { arm: [-d, 180 + d * 22, 120, 180 + d * 2, 112] });
    K.poly(g, [[180 + d * 49, 97], [180 + d * 55, 97], [180 + d * 52, 108]], d < 0 ? '#e8ecf4' : '#f0e4d0'); K.line(g, [[180 + d * 52, 99], [180 + d * 52, 112]], d < 0 ? '#b03030' : '#c89a30', 1.6);   // shirt front and tie
  }
  K.disc(g, 180, 112, 4.6, '#d8a888', 3.4);
  K.poly(g, [[70, 146], [290, 146], [326, H], [34, H]], K.lin(g, 0, 146, 0, H, [[0, '#8a6240'], [0.08, '#6a4830'], [1, '#2e1e14']]));
  K.poly(g, [[150, 146], [210, 146], [222, 170], [138, 170]], 'rgba(255,236,200,0.12)');
  K.poly(g, [[158, 154], [202, 154], [208, 168], [152, 168]], K.lin(g, 0, 154, 0, 168, [[0, '#f4f0e4'], [1, '#b8b0a0']]));
  for (let i = 0; i < 4; i++) K.line(g, [[162 - i, 157 + i * 2.6], [188 + i * 0.4, 157 + i * 2.6]], 'rgba(60,60,80,0.6)', 0.7);
  K.coin(g, 197, 164, 4.5, '#e8b030'); K.line(g, [[214, 166], [228, 158]], '#20222c', 1.6);
};
