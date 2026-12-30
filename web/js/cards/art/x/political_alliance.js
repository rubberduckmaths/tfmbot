// Political Alliance -- under their two parties' banners, the two leaders clasp hands in the light of the great
// window; each has their people standing behind them.
import * as K from '../kit.js';
const { H } = K;

// a party leader in profile at x, facing d, reaching out to shake hands; a sash in the party's colour, the window's light on their front
function leader(g, x, base, h, d, sash) {
  const u = h / 100, c = '#110e18', P = (px, py) => [x + d * px * u, base - py * u];
  K.poly(g, [P(-9, 48), P(1, 48), P(-4, 2), P(-11, 2)], c); K.poly(g, [P(-2, 48), P(9, 48), P(12, 2), P(5, 2)], '#18141f');           // legs
  K.disc(g, ...P(-5, 1.5), 6.5 * u, c, 2.2 * u); K.disc(g, ...P(11, 1.5), 6.5 * u, c, 2.2 * u);
  g.fillStyle = K.lin(g, x - d * 14 * u, 0, x + d * 14 * u, 0, [[0, '#0c0a12'], [0.7, '#1c1826'], [1, '#4a3c40']]);
  g.beginPath(); g.moveTo(...P(-12, 44)); g.lineTo(...P(-14, 74)); g.quadraticCurveTo(...P(-13, 81), ...P(-4, 82)); g.lineTo(...P(5, 82)); g.quadraticCurveTo(...P(13, 81), ...P(13, 72)); g.lineTo(...P(11, 44)); g.closePath(); g.fill();
  K.line(g, [P(-10, 77), P(-12, 60), P(-10, 46)], c, 7 * u, true);                                                      // the far arm, at the side
  K.poly(g, [P(1, 82), P(6, 82), P(4, 70)], '#e8e4dc'); K.line(g, [P(-9, 80), P(11, 46)], sash, 4.6 * u);
  K.line(g, [P(9, 76), P(20, 60), P(35, 59)], '#1c1826', 7.4 * u, true); K.line(g, [P(31, 59), P(37, 59)], '#e8e4dc', 6 * u); K.disc(g, ...P(40, 59), 3.6 * u, '#c89878');
  g.fillStyle = '#c89878'; g.fillRect(x - 3 * u, base - 86 * u, 6 * u, 5 * u); K.disc(g, ...P(0.5, 91), 6.4 * u, '#c89878', 7.6 * u); K.disc(g, ...P(6.6, 90), 1.6 * u, '#c89878');
  g.fillStyle = '#1a1418'; g.beginPath(); g.ellipse(x - d * 1.6 * u, base - 92.5 * u, 6.6 * u, 7 * u, 0, d > 0 ? Math.PI * 0.6 : Math.PI * 1.05, d > 0 ? Math.PI * 1.95 : Math.PI * 2.4); g.fill();
  K.line(g, [P(13.6, 72), P(11.6, 46)], 'rgba(255,224,170,0.55)', 1); K.line(g, [P(6.8, 95), P(7.4, 87)], 'rgba(255,236,200,0.7)', 1);
}
// a long hanging banner with a disc device, in folds
function banner(g, x, w, h, c1, c2) {
  g.fillStyle = K.lin(g, x, 0, x + w, 0, [[0, c1], [0.5, c2], [1, c1]]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w, h); g.lineTo(x + w / 2, h - w * 0.4); g.lineTo(x, h); g.closePath(); g.fill();
  for (let i = 0; i < 5; i++) { g.fillStyle = K.lin(g, x + w * i / 5, 0, x + w * (i + 1) / 5, 0, [[0, 'rgba(0,0,0,0.22)'], [0.5, 'rgba(255,255,255,0.08)'], [1, 'rgba(0,0,0,0.0)']]); g.fillRect(x + w * i / 5, 0, w / 5, h - w * 0.2); }
  K.disc(g, x + w / 2, h * 0.45, w * 0.26, 'rgba(255,244,220,0.85)'); K.disc(g, x + w / 2, h * 0.45, w * 0.15, c2);
  g.fillStyle = '#d8b860'; g.fillRect(x - 2, 0, w + 4, 3);
}

export default (g, r) => {
  K.room(g, r, { wall: '#2a1e28', fy: 140, win: [132, 0, 96, 126], mullions: 4, round: 0, frame: '#7a6450', glow: '#ffd8a0' }, (gg) => {
    K.backdrop(gg, r, 'dawn', { hy: 0.5 }); K.sun(gg, 180, 74, 8); K.clouds(gg, r, 40, 3, '#ffe8d0', 0.4); K.ridge(gg, r, 0.6, 8, '#6a3a30', { lit: '#ffd0a0' });
    K.dome(gg, 160, 110, 14, { lit: 'rgba(255,220,160,A)' }); for (const [x, h] of [[196, 22], [206, 14], [146, 10]]) K.tower(gg, r, x, 112, 7, h, { col: '#4a3040', dens: 0.4 });
  });
  K.glow(g, 180, 80, 140, 'rgba(255,220,170,A)', 0.42);
  banner(g, 50, 64, 122, '#7a2618', '#c84a2a'); banner(g, 246, 64, 122, '#1c3a7a', '#3a78c8');
  g.fillStyle = K.lin(g, 0, 140, 0, H, [[0, 'rgba(120,80,70,0.5)'], [1, 'rgba(20,10,16,0)']]); g.fillRect(0, 140, 360, 40);
  K.poly(g, [[132, 140], [228, 140], [290, H], [70, H]], 'rgba(255,220,160,0.26)');
  // each side's people, in their party's light
  K.glow(g, 62, 140, 70, 'rgba(230,90,60,A)', 0.25); K.glow(g, 298, 140, 70, 'rgba(80,150,240,A)', 0.25);
  K.people(g, r, 52, 158, 4, 40, '#2a1418', 0.5); K.people(g, r, 308, 158, 4, 40, '#141a30', 0.5); K.people(g, r, 76, 168, 3, 48, '#180c10', 0.56); K.people(g, r, 286, 168, 3, 48, '#0c101e', 0.56);
  // the leaders and the handshake
  for (const d of [-1, 1]) K.poly(g, [[180 + d * 30, 171], [180 + d * 52, 171], [180 + d * 74, H], [180 + d * 36, H]], 'rgba(10,6,12,0.4)');
  leader(g, 142, 172, 100, 1, '#e0563a'); leader(g, 218, 172, 100, -1, '#4a90e8');
  K.glow(g, 180, 113, 20, 'rgba(255,240,200,A)', 0.6);
};
