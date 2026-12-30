// Air-Scrapping Expedition -- a ram-scoop aircraft dives along a canyon between Venus's cloud towers, mouth wide open,
// swallowing the acid haze and leaving a clear furrow of sky behind it.
import * as K from '../kit.js';

export default (g, r) => {
  K.sky(g, [[0, '#1e1208'], [0.35, '#7a4a16'], [0.62, '#e8b450'], [1, '#8a5420']], 0, null);
  K.glow(g, 236, 96, 110, 'rgba(255,236,170,A)', 0.75);                // the sun, deep in the haze down the canyon
  for (let i = 0; i < 7; i++) K.billow(g, r, 150 + i * 22, 112 + r() * 14, 80, 20, '#ffe4a0', 0.4, 6);
  // the canyon walls: cloud towers, lit on the faces turned to the gap
  for (let i = 0; i < 9; i++) { K.billow(g, r, 20 + r() * 50, 20 + i * 18, 110, 44, i % 2 ? '#5a3414' : '#9a6426', 0.8, 7); K.billow(g, r, 320 + r() * 50, 30 + i * 17, 100, 44, i % 2 ? '#4a2a10' : '#8a5820', 0.8, 7); }
  for (let i = 0; i < 5; i++) { K.billow(g, r, 84, 40 + i * 24, 30, 26, '#f4c870', 0.35, 5); K.billow(g, r, 292, 60 + i * 20, 24, 24, '#f4c870', 0.3, 5); }
  // the furrow it has cut: a clean dark wake back up the canyon, haze streaming in toward the mouth
  for (const [w, a] of [[64, 0.1], [44, 0.14], [26, 0.2], [10, 0.25]]) K.line(g, [[236, 84], [300, 56], [380, 6]], `rgba(70,130,190,${a})`, w, true);
  for (let i = 0; i < 16; i++) { const y = 84 + (i - 8) * 7, x0 = 28 + r() * 40; const p = [[x0, y + (i - 8) * 3], [x0 + 40, y + (i - 8) * 1.2], [118, 104 + (i - 8) * 1.3]]; K.line(g, p, 'rgba(255,232,170,0.13)', 7, true); K.line(g, p, `rgba(255,244,200,${0.2 + r() * 0.3})`, 1.2, true); }
  // the aircraft, nose down to the left: far wing, hull, the scoop mouth, near wing, tail
  g.save(); g.translate(180, 98); g.rotate(-0.17);
  K.poly(g, [[-10, -10], [54, -48], [70, -46], [40, -10]], K.lin(g, 0, -48, 0, -10, [[0, '#7a7060'], [1, '#3a342c']]));
  g.beginPath(); g.moveTo(-58, -24); g.bezierCurveTo(-20, -27, 50, -15, 98, -5); g.lineTo(98, 5); g.bezierCurveTo(50, 17, -20, 31, -58, 28); g.closePath();   // a fat barrel of a hull, all intake
  g.fillStyle = K.lin(g, 0, -26, 0, 30, [[0, '#fff8e4'], [0.35, '#c0b8a8'], [0.75, '#6a645c'], [1, '#34302c']]); g.fill();
  g.save(); g.clip(); g.strokeStyle = 'rgba(30,24,20,0.3)'; g.lineWidth = 0.7; for (const x of [-34, -8, 20, 48, 74]) { g.beginPath(); g.ellipse(x, 2, 5, 30, 0, -Math.PI / 2, Math.PI / 2); g.stroke(); }
  g.fillStyle = '#d04a28'; g.beginPath(); g.ellipse(-36, 2, 6, 30, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,236,180,0.35)'; g.fillRect(-58, -22, 160, 3); g.restore();
  K.poly(g, [[58, -11], [90, -38], [102, -36], [90, -6]], K.lin(g, 58, 0, 102, 0, [[0, '#e8e0d0'], [1, '#6a6258']]));   // the fin
  g.fillStyle = K.lin(g, 0, -30, 0, -18, [[0, '#d8fbff'], [1, '#1a4a5a']]); g.beginPath(); g.ellipse(0, -21, 15, 5.5, 0.12, Math.PI, 0); g.fill();   // the canopy
  K.disc(g, -58, 2, 10, K.lin(g, -68, 0, -48, 0, [[0, '#f4ecd8'], [1, '#5a5650']]), 27.5);
  K.disc(g, -60, 2, 7.5, '#140c08', 23.5); K.glow(g, -58, 2, 28, 'rgba(120,230,255,A)', 0.85); K.disc(g, -59, 2, 3, 'rgba(190,250,255,0.9)', 14);
  K.poly(g, [[-16, 14], [42, 9], [78, 56], [56, 58]], K.lin(g, 0, 9, 0, 58, [[0, '#f4ecdc'], [0.5, '#a8a092'], [1, '#4a443c']]));   // the near wing, its leading edge in the light
  K.line(g, [[-16, 14], [56, 58]], 'rgba(255,248,220,0.8)', 1.2);
  g.fillStyle = K.lin(g, 0, 50, 0, 62, [[0, '#e8e0cc'], [1, '#3a3630']]); g.beginPath(); g.roundRect(46, 51, 34, 9, 4.5); g.fill(); K.glow(g, 46, 55.5, 6, 'rgba(120,230,255,A)', 0.9);   // the tip tank
  for (const y of [-2, 5]) { K.glow(g, 102, y - 1.5, 10, 'rgba(255,180,90,A)', 1); }
  g.restore();
  K.shuttle(g, 276, 56, 22, Math.PI - 0.17, '#c8c4b8'); K.shuttle(g, 318, 34, 13, Math.PI - 0.17, '#b8b4a8');
};
