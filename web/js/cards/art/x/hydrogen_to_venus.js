// Hydrogen to Venus -- high over Venus, where the sky is already black, canisters of Jovian hydrogen fall in a string
// toward the cloud deck; where the first ones have burst the yellow cloud turns to white water vapour.
import * as K from '../kit.js';

// a canister falling nose-first toward angle a: a white tank with blue bands, its heat shield glowing
function can(g, x, y, L, a) {
  g.save(); g.translate(x, y); g.rotate(a); const w = L * 0.36;
  g.fillStyle = K.lin(g, 0, -w / 2, 0, w / 2, [[0, '#ffffff'], [0.5, '#c8d4e0'], [1, '#3a4658']]); g.beginPath(); g.roundRect(-L / 2, -w / 2, L, w, w * 0.45); g.fill();
  g.fillStyle = '#2a7ad0'; g.fillRect(-L * 0.2, -w / 2, L * 0.09, w); g.fillRect(L * 0.08, -w / 2, L * 0.09, w);
  g.fillStyle = K.rad(g, L / 2, 0, 0, L / 2, 0, w, [[0, 'rgba(255,250,230,1)'], [0.5, 'rgba(255,170,80,0.8)'], [1, 'rgba(255,120,40,0)']]); g.beginPath(); g.ellipse(L / 2, 0, w * 0.5, w * 0.75, 0, 0, 7); g.fill();
  g.restore();
}

// soft curved cloud streaks over a Venus disc (x, y, R): pale and tan chevrons bending across it
function swirls(g, r, x, y, R, n = 14, a = 0.22) {
  g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip(); g.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const yy = y - R + 2 * R * (i + r()) / n, hw = Math.sqrt(Math.max(1, R * R - (yy - y) ** 2)), b = (r() - 0.5) * R * 0.3;
    g.strokeStyle = i % 2 ? `rgba(255,250,226,${a})` : `rgba(168,108,40,${a * 0.9})`; g.lineWidth = R * (0.03 + r() * 0.06);
    g.beginPath(); g.moveTo(x - hw, yy + b); g.bezierCurveTo(x - hw * 0.4, yy - b - R * 0.12, x + hw * 0.3, yy + b + R * 0.14, x + hw, yy - b * 0.6); g.stroke();
  }
  g.restore();
}

export default (g, r) => {
  K.sky(g, [[0, '#04050c'], [0.4, '#141226'], [0.62, '#5a3a20'], [0.72, '#e0a850']], 0, null); K.stars(g, r, 90, 0.8, 0.5);
  K.planet(g, r, 44, 26, 9, 'jupiter', { light: [0.8, 0.3] });                                 // where it came from
  K.planet(g, r, 180, 600, 480, 'venus', { light: [0.25, -1], night: 0.3, atmW: -0.26 });
  g.save(); g.beginPath(); g.rect(0, 110, 360, 70); g.clip(); swirls(g, r, 180, 600, 480, 90, 0.2); g.restore();
  for (let i = 0; i < 14; i++) K.billow(g, r, r() * 360, 134 + r() * 40, 120, 12, i % 2 ? '#fff0c0' : '#a86c2a', 0.3, 7);
  for (const [x, y, s] of [[236, 142, 30], [268, 156, 20], [204, 134, 14]]) {                       // the white blooms where they burst
    K.billow(g, r, x, y, s * 2.4, s * 0.7, '#ffffff', 0.75, 9); K.glow(g, x, y, s * 1.4, 'rgba(235,248,255,A)', 0.55);
  }
  const a = 1.02;                                                                           // the line of fall
  for (const [x, y, L] of [[218, 112, 9], [196, 78, 14]]) { K.comet(g, r, x, y, L * 7, a, '170,215,255', L * 0.22); can(g, x, y, L, a); }
  K.comet(g, r, 150, 62, 150, a, '170,215,255', 6); K.comet(g, r, 150, 62, 60, a, '255,200,140', 4);
  can(g, 144, 52, 52, a); K.sparks(g, r, 166, 84, 22, 22, '255,220,170');
  K.ship(g, r, 70, 34, 50, { rot: -0.1 });                                                   // the tanker that dropped them
};
