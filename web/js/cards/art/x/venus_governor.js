// Venus Governor -- the governor's hall in a cloud city: the governor stands alone on the dais, back to us, before
// a great arched window on the golden cloud tops and the floating districts under their rule; banners either side.
import * as K from '../kit.js';
const { W, H } = K;

// one standing person from the kit's people: k picks the stance (4986 arms down, 4987 / 4993 an arm raised right /
// left, 4989 a long coat, 4991 arms folded); height h exactly
function one(g, x, base, h, col, k = 4986) { const q = [(k + 0.5) / 9973, 0.6]; let i = 0; K.people(g, () => q[i++ % 2], x, base, 1, h, col); }

function arch(g) { g.beginPath(); g.moveTo(104, 138); g.lineTo(104, 70); g.ellipse(180, 70, 76, 58, 0, Math.PI, 0); g.lineTo(256, 138); g.closePath(); }
function banner(g, x, d) {
  g.fillStyle = K.lin(g, x, 0, x + d * 24, 0, [[0, '#d8a030'], [1, '#6a3c10']]); K.poly(g, [[x, 14], [x + d * 24, 14], [x + d * 24, 112], [x + d * 12, 100], [x, 112]], g.fillStyle);
  K.disc(g, x + d * 12, 50, 7, '#fff0c8'); K.disc(g, x + d * 12, 50, 10, 'rgba(255,240,200,0.25)'); g.fillStyle = 'rgba(90,40,10,0.6)'; g.fillRect(Math.min(x, x + d * 24), 76, 24, 2);
}

export default (g, r) => {
  g.fillStyle = K.lin(g, 0, 0, 0, H, [[0, '#120a08'], [0.6, '#3a2416'], [1, '#1a100a']]); g.fillRect(0, 0, W, H);
  K.glow(g, 180, 96, 190, 'rgba(255,180,100,A)', 0.16);
  for (const [x, d] of [[90, 1], [270, -1]]) { g.fillStyle = K.lin(g, x - 6, 0, x + 6, 0, d > 0 ? [[0, '#2a1a10'], [1, '#a87840']] : [[0, '#a87840'], [1, '#2a1a10']]); g.fillRect(x - 6, 0, 12, 138); g.fillStyle = '#c89a58'; g.fillRect(x - 8, 132, 16, 6); }   // pilasters, lit from the window
  g.save(); arch(g); g.clip();                                        // the view: evening over the cloud deck, districts adrift
  K.sky(g, [[0, '#6a3a1c'], [0.35, '#d89038'], [0.6, '#ffe6a0'], [1, '#b87834']], 0, null); K.sun(g, 180, 92, 8, '255,240,200');
  for (let i = 0; i < 6; i++) K.billow(g, r, 100 + i * 30 + r() * 10, 122 + r() * 8, 70, 16, i % 2 ? '#fff0c0' : '#c08840', 0.6, 6);
  for (const [x, y, s] of [[136, 84, 14], [226, 76, 18], [196, 104, 9]]) { K.disc(g, x, y + s * 0.2, s, '#4a3020', s * 0.22); K.dome(g, x, y + s * 0.1, s * 0.8, { tint: '#fff0d0', h: 0.7 }); K.poly(g, [[x - s * 0.7, y + s * 0.3], [x + s * 0.7, y + s * 0.3], [x, y + s * 0.9]], '#3a2418'); }
  K.blimp(g, 158, 52, 22, '#f0e0c0');
  g.restore();
  g.strokeStyle = '#7a5a30'; g.lineWidth = 3; arch(g); g.stroke(); g.lineWidth = 1.2;
  for (const x of [142, 180, 218]) { g.beginPath(); g.moveTo(x, 138); g.lineTo(x, 70 - 58 * Math.sqrt(1 - ((x - 180) / 76) ** 2)); g.stroke(); }
  g.beginPath(); g.moveTo(104, 70); g.lineTo(256, 70); g.stroke();
  banner(g, 56, 1); banner(g, 304, -1);
  // the floor: polished, the window's light lying down it; a dais and a runner of red carpet
  g.fillStyle = K.lin(g, 0, 138, 0, H, [[0, '#6a4a2c'], [1, '#1c120c']]); g.fillRect(0, 138, W, 42);
  K.poly(g, [[104, 138], [256, 138], [310, H], [50, H]], K.lin(g, 0, 138, 0, H, [[0, 'rgba(255,224,150,0.45)'], [1, 'rgba(255,224,150,0.04)']]));
  K.poly(g, [[166, 150], [194, 150], [214, H], [146, H]], '#8a2418'); g.fillStyle = K.lin(g, 0, 144, 0, 152, [[0, '#a07a48'], [1, '#4a3420']]); g.fillRect(132, 144, 96, 7);
  // the governor: a tall dark figure in a long coat, a gold chain of office catching the light; two aides wait below
  one(g, 180, 145.1, 74, '#b89058', 4989); one(g, 180, 146, 74, '#140c0a', 4989);
  g.beginPath(); g.moveTo(169, 90); g.quadraticCurveTo(165, 116, 157, 141); g.quadraticCurveTo(180, 147, 203, 141); g.quadraticCurveTo(195, 116, 191, 90); g.quadraticCurveTo(180, 94, 169, 90); g.closePath();
  g.fillStyle = K.lin(g, 158, 0, 202, 0, [[0, '#6a2018'], [0.45, '#2e0e0a'], [1, '#160806']]); g.fill();                                              // the cloak of office
  for (const [x0, x1] of [[174, 168], [180, 180], [186, 192]]) K.line(g, [[x0, 100], [(x0 + x1) / 2, 120], [x1, 142]], 'rgba(0,0,0,0.35)', 0.8, true);
  for (const d of [-1, 1]) { K.disc(g, 180 + d * 10.5, 89.5, 2.8, '#e8b848', 1.5); K.line(g, [[180 + d * 10, 90.5], [180 + d * 5, 96], [180, 98]], 'rgba(255,214,120,0.9)', 0.9, true); }
  K.line(g, [[157.6, 140.6], [165.2, 116], [169, 91]], 'rgba(255,224,160,0.5)', 0.9, true);
  one(g, 92, 170, 46, '#1a100c', 4986); one(g, 270, 172, 48, '#1a100c', 4991); K.line(g, [[98, 136], [100, 166]], 'rgba(255,224,160,0.3)', 0.8); K.line(g, [[263, 136], [262, 168]], 'rgba(255,224,160,0.3)', 0.8);
};
