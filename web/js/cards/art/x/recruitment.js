// Recruitment -- in the sunlit atrium outside the chamber the neutral delegates wait in their grey robes; one has
// stepped out of the line, and the party's recruiter, in orange, is settling an orange stole on his shoulders.
import * as K from '../kit.js';
const { W, H } = K;

// a robed delegate at x on base, height h; col the robe; o.stole a colour hung round the neck; o.arm reaches to side d
function robed(g, x, base, h, col, o = {}) {
  const u = h / 100, sh = K.lin(g, x - 20 * u, 0, x + 20 * u, 0, [[0, K.mix(col, '#fff4e0', 0.5)], [0.4, col], [1, K.mix(col, '#20182c', 0.5)]]);
  K.disc(g, x + 10 * u, base, 30 * u, 'rgba(60,50,60,0.28)', 5 * u);
  g.fillStyle = sh; g.beginPath(); g.moveTo(x - 21 * u, base); g.bezierCurveTo(x - 13 * u, base - 40 * u, x - 19 * u, base - 64 * u, x - 15 * u, base - 74 * u);
  g.quadraticCurveTo(x - 13 * u, base - 80 * u, x - 4 * u, base - 81 * u); g.lineTo(x + 4 * u, base - 81 * u); g.quadraticCurveTo(x + 13 * u, base - 80 * u, x + 15 * u, base - 74 * u);
  g.bezierCurveTo(x + 19 * u, base - 64 * u, x + 13 * u, base - 40 * u, x + 22 * u, base); g.closePath(); g.fill();
  for (const k of [-9, -2, 6, 12]) K.line(g, [[x + k * 0.6 * u, base - 50 * u], [x + k * 1.3 * u, base - 2 * u]], 'rgba(30,24,44,0.2)', 1.2 * u);         // folds
  if (o.arm) K.line(g, [[x + o.arm * 9 * u, base - 70 * u], [x + o.arm * 25 * u, base - 61 * u], [x + o.arm * 38 * u, base - 69 * u]], K.mix(col, '#20182c', 0.42), 7.5 * u, true), K.disc(g, x + o.arm * 39 * u, base - 70 * u, 3.3 * u, K.mix(o.skin || '#d8b090', '#20182c', 0.25)), K.line(g, [[x + o.arm * 12 * u, base - 74 * u], [x + o.arm * 27 * u, base - 68 * u], [x + o.arm * 40 * u, base - 76 * u]], K.mix(col, '#20182c', 0.2), 8.5 * u, true), K.disc(g, x + o.arm * 41 * u, base - 77 * u, 3.6 * u, o.skin || '#d8b090');
  else { K.line(g, [[x - 14 * u, base - 72 * u], [x - 12 * u, base - 52 * u], [x, base - 46 * u]], K.mix(col, '#fff4e0', 0.2), 7.5 * u, true); K.line(g, [[x + 14 * u, base - 72 * u], [x + 12 * u, base - 52 * u], [x, base - 46 * u]], K.mix(col, '#20182c', 0.3), 7.5 * u, true); K.disc(g, x, base - 46 * u, 3.6 * u, o.skin || '#d8b090'); }
  if (o.stole) for (const d of [-1, 1]) K.poly(g, [[x + d * 3 * u, base - 80 * u], [x + d * 11 * u, base - 79 * u], [x + d * 10 * u, base - 30 * u], [x + d * 4 * u, base - 30 * u]], d < 0 ? o.stole : K.mix(o.stole, '#601800', 0.3));
  g.fillStyle = o.skin || '#d8b090'; g.fillRect(x - 2.6 * u, base - 85 * u, 5.2 * u, 6 * u); K.disc(g, x, base - 90 * u, 6.6 * u, o.skin || '#d8b090', 8 * u);
  g.fillStyle = o.hair || '#4a4038'; g.beginPath(); const lk = o.arm ? o.arm * 2.2 : (o.look || 0); g.ellipse(x - lk * 0.9 * u, base - 91.5 * u, 7 * u, 7.6 * u, 0, Math.PI * (0.92 - lk * 0.13), Math.PI * (2.08 - lk * 0.13)); g.fill();
  if (o.arm) K.disc(g, x + o.arm * 6.5 * u, base - 88.6 * u, 1.7 * u, o.skin || '#d8b090');
  K.disc(g, x - 3 * u, base - 91 * u, 2.4 * u, 'rgba(255,240,220,0.25)', 4 * u);
}

export default (g, r) => {
  g.fillStyle = K.lin(g, 0, 0, 0, H, [[0, '#8fa4ac'], [0.7, '#ece6d8'], [0.71, '#cfc6b4'], [1, '#8a8274']]); g.fillRect(0, 0, W, H);
  // tall arched windows on the Martian morning, pilasters between
  for (let i = 0; i < 5; i++) {
    const x = 20 + i * 70;
    g.save(); g.beginPath(); g.moveTo(x, 126); g.lineTo(x, 40); g.arc(x + 20, 40, 20, Math.PI, 0); g.lineTo(x + 40, 126); g.closePath(); g.clip();
    g.fillStyle = K.lin(g, 0, 20, 0, 126, [[0, '#c88868'], [0.7, '#ffdcae'], [1, '#fff0d0']]); g.fillRect(x, 20, 40, 106); K.ridge(g, r, 0.6, 8, '#a05a3c', { lit: '#ffd8a8', depth: 30 });
    if (i === 2) K.sun(g, x + 20, 50, 5, '255,244,214'); g.restore();
    g.strokeStyle = '#f8f4ea'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, 126); g.lineTo(x, 40); g.arc(x + 20, 40, 20, Math.PI, 0); g.lineTo(x + 40, 126); g.stroke();
    g.strokeStyle = 'rgba(248,244,234,0.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 20, 20); g.lineTo(x + 20, 126); g.moveTo(x, 62); g.lineTo(x + 40, 62); g.stroke();
    K.poly(g, [[x, 127], [x + 40, 127], [x + 84, H], [x + 20, H]], 'rgba(255,240,200,0.36)');                    // sun on the floor
    if (i < 4) { g.fillStyle = K.lin(g, x + 49, 0, x + 61, 0, [[0, '#fbf7ee'], [1, '#b4aca0']]); g.fillRect(x + 49, 0, 12, 127); g.fillStyle = '#d8b860'; g.fillRect(x + 47, 122, 16, 5); }
  }
  g.fillStyle = 'rgba(80,70,70,0.25)'; g.fillRect(0, 126, W, 1.5);
  // the line of neutrals, with the gap where he stood
  for (const [i, x] of [[0, 52], [1, 96], [3, 252], [4, 292], [5, 334]]) robed(g, x, 144 + (i % 2) * 3, 60, i % 2 ? '#8a9098' : '#a0a4aa', { hair: i % 2 ? '#3a3430' : '#d0ccc4', skin: i % 3 ? '#d8b090' : '#a87858', look: x < 180 ? 1 : -1 });
  K.glow(g, 180, 96, 90, 'rgba(255,236,190,A)', 0.4);
  // the recruit, the stole going on, and the recruiter
  robed(g, 150, 172, 104, '#a4a8ae', { stole: '#f08a2a', hair: '#5a4a3c' }); robed(g, 214, 174, 108, '#e87a20', { arm: -1, skin: '#b88868', hair: '#201c1c' });
};
