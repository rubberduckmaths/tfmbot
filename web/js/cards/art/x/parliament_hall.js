// Parliament Hall -- the colonnaded hall of the Martian parliament at dusk: the glass dome lit from inside, Mars First
// banners on the masts, the delegates gathering on the steps.
import * as K from '../kit.js';
const { H } = K;

// a mast with a swallow-tailed banner hanging to the side d, and the party's Mars disc on it
function banner(g, x, base, top, d, w = 17, h = 40) {
  K.line(g, [[x, base], [x, top - 4]], '#c8ccd4', 1.6); K.disc(g, x, top - 5, 1.8, '#f0e0b0');
  g.fillStyle = K.lin(g, x, 0, x + d * w, 0, [[0, '#e0563a'], [1, '#8a2418']]);
  g.beginPath(); g.moveTo(x, top); g.lineTo(x + d * w, top + 2); g.lineTo(x + d * w, top + h); g.lineTo(x + d * w / 2, top + h - w * 0.45); g.lineTo(x, top + h - 2); g.closePath(); g.fill();
  K.disc(g, x + d * w / 2, top + h * 0.38, w * 0.26, '#ffc070'); K.disc(g, x + d * w / 2 - 1, top + h * 0.38 - 1, w * 0.12, 'rgba(255,240,210,0.7)');
}

export default (g, r) => {
  K.backdrop(g, r, 'dusk', { hy: 0.7 });
  const hy = K.ground(g, r, 0.76, '#6a3424', { lit: '#ffb070', air: '#b06a50' });
  // the city behind, either side
  for (const [x, w, h] of [[14, 16, 44], [34, 22, 30], [296, 20, 34], [320, 16, 52], [340, 14, 26]]) K.tower(g, r, x, hy + 6, w, h, { col: '#2c2436', dens: 0.35, round: h > 40 });
  // the dome on its drum, glowing
  K.glow(g, 180, 62, 84, 'rgba(255,196,120,A)', 0.5);
  g.fillStyle = K.lin(g, 144, 0, 216, 0, [[0, '#e8d6c0'], [0.4, '#b89c88'], [1, '#5e4a48']]); g.fillRect(144, 64, 72, 20);
  K.dome(g, 180, 64, 36, { tint: '#ffe0b0', lit: 'rgba(255,214,140,A)', h: 0.86 });
  K.line(g, [[180, 33], [180, 22]], '#d8dce4', 1); K.glow(g, 180, 22, 6, 'rgba(255,90,60,A)', 0.9);
  // the hall: a dark wall behind the columns, the lit doorway and windows showing through
  g.fillStyle = K.lin(g, 0, 90, 0, 148, [[0, '#241620'], [1, '#4a2c2c']]); g.fillRect(100, 90, 160, 58);
  K.glow(g, 180, 132, 46, 'rgba(255,210,140,A)', 0.8);
  g.fillStyle = '#ffe2b0'; g.beginPath(); g.moveTo(170, 148); g.lineTo(170, 116); g.arc(180, 116, 10, Math.PI, 0); g.lineTo(190, 148); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,214,150,0.85)'; for (let i = 0; i < 9; i++) { const x = 112.5 + i * 16.9; if (Math.abs(x - 180) > 14) g.fillRect(x - 2.5, 104, 5, 16); }
  for (let i = 0; i < 10; i++) {                                      // ten columns, lit from the left
    const x = 104 + i * 16.9;
    g.fillStyle = K.lin(g, x - 3.5, 0, x + 3.5, 0, [[0, '#fff0dc'], [0.4, '#c8ac98'], [1, '#6a5450']]); g.fillRect(x - 3.5, 93, 7, 55);
    g.fillStyle = '#e8d8c4'; g.fillRect(x - 5, 91, 10, 2.5); g.fillRect(x - 5, 146, 10, 2.5);
  }
  g.fillStyle = K.lin(g, 0, 80, 0, 92, [[0, '#f0e2d0'], [1, '#a08878']]); g.fillRect(94, 81, 172, 10.5);
  K.poly(g, [[94, 81], [266, 81], [180, 57]], K.lin(g, 94, 0, 266, 0, [[0, '#fff0dc'], [0.5, '#d8c0aa'], [1, '#8a7068']]));
  K.poly(g, [[112, 78], [248, 78], [180, 61]], 'rgba(60,36,40,0.5)'); K.disc(g, 180, 72, 5, '#e0563a'); K.disc(g, 179, 71, 2.2, 'rgba(255,220,180,0.8)');
  for (let i = 0; i < 4; i++) {                                       // the steps, the door's light spilling down them
    const hw = 88 + i * 8, y = 148 + i * 4.5;
    g.fillStyle = K.lin(g, 180 - hw, 0, 180 + hw, 0, [[0, '#c8b09c'], [0.5, K.mix('#d8c0a8', '#ffd9a0', 0.5)], [1, '#6e5a56']]); g.fillRect(180 - hw, y, hw * 2, 4.5);
    g.fillStyle = 'rgba(40,20,20,0.35)'; g.fillRect(180 - hw, y + 3.6, hw * 2, 0.9);
  }
  K.poly(g, [[162, 166], [198, 166], [226, H], [134, H]], 'rgba(255,214,150,0.16)');
  banner(g, 66, hy + 16, 58, 1); banner(g, 294, hy + 16, 58, -1);
  // the delegates: small on the steps, two groups close by in silhouette
  K.people(g, r, 150, 160, 4, 13, '#1c1420', 0.8); K.people(g, r, 214, 164, 5, 13, '#1c1420', 0.8); K.people(g, r, 181, 152, 2, 11, '#2a1c24', 0.9);
  K.people(g, r, 92, 184, 3, 34, '#0e0a12', 0.62); K.people(g, r, 270, 186, 3, 36, '#0e0a12', 0.62);
};
