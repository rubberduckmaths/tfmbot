// Giant Solar Shade -- a sunshade wider than a continent hangs between the sun and Venus: seen from behind and below,
// it is a black disc of panels with the sun's glare spilling round its edge, and its shadow lies on the clouds.
import * as K from '../kit.js';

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
  K.backdrop(g, r, 'space', { stars: 110, starY: 0.6 });
  K.sun(g, 180, 40, 9, '255,232,180'); K.glow(g, 180, 40, 150, 'rgba(255,220,150,A)', 0.4);
  K.planet(g, r, 180, 372, 250, 'venus', { light: [0, -1], night: 0.4, atmW: -0.2 });
  g.save(); g.beginPath(); g.rect(0, 110, 360, 70); g.clip(); swirls(g, r, 180, 372, 250, 60, 0.24); g.restore();
  g.save(); g.beginPath(); g.arc(180, 372, 249, 0, 7); g.clip();                           // the umbra on the cloud tops
  g.fillStyle = K.rad(g, 180, 150, 10, 180, 150, 120, [[0, 'rgba(20,8,2,0.95)'], [0.7, 'rgba(30,14,4,0.8)'], [1, 'rgba(40,20,6,0)']]);
  g.translate(180, 152); g.scale(1, 0.24); g.beginPath(); g.arc(0, 0, 120, 0, 7); g.fill(); g.restore();
  K.poly(g, [[62, 66], [298, 66], [276, 150], [84, 150]], K.lin(g, 0, 66, 0, 150, [[0, 'rgba(0,0,0,0.5)'], [1, 'rgba(0,0,0,0.05)']]));   // the cone of shadow
  // the shade: a dark disc seen at a slant, its ribs and panel rings catching a little light, the sun flaring over its far edge
  g.save(); g.translate(180, 64); g.scale(1, 0.27);
  g.fillStyle = K.rad(g, 0, -40, 10, 0, 0, 122, [[0, '#2a2620'], [0.7, '#14120f'], [1, '#080706']]); g.beginPath(); g.arc(0, 0, 122, 0, 7); g.fill();
  g.strokeStyle = 'rgba(200,170,110,0.28)'; g.lineWidth = 0.8;
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * 14, Math.sin(a) * 14); g.lineTo(Math.cos(a) * 122, Math.sin(a) * 122); g.stroke(); }
  for (const k of [14, 44, 72, 98]) { g.beginPath(); g.arc(0, 0, k, 0, 7); g.stroke(); }
  for (let i = 0; i < 26; i++) { const a = r() * 7, d = 20 + r() * 96; g.fillStyle = `rgba(210,180,120,${0.05 + r() * 0.1})`; g.beginPath(); g.arc(0, 0, d + 12, a, a + 0.34); g.arc(0, 0, d, a + 0.34, a, true); g.fill(); }
  g.restore();
  g.strokeStyle = 'rgba(255,236,190,0.95)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(180, 64, 122, 33, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
  K.glow(g, 180, 32, 46, "rgba(255,244,214,A)", 0.9);
  for (let i = 0; i < 14; i++) { const a = -Math.PI * (0.08 + 0.84 * (i + r() * 0.6) / 14), l = 40 + r() * 50; K.line(g, [[180 + Math.cos(a) * 124, 62 + Math.sin(a) * 33], [180 + Math.cos(a) * (124 + l), 62 + Math.sin(a) * (33 + l)]], "rgba(255,236,190,0.16)", 1 + r() * 2.5); }   // the glare spilling round the far edge
  K.disc(g, 180, 64, 5, '#3a3a40', 2.4); K.glow(g, 180, 64, 8, 'rgba(255,200,120,A)', 0.8);      // the hub station
  for (const [x, y] of [[62, 66], [298, 66], [118, 92], [246, 93]]) K.glow(g, x, y, 6, 'rgba(255,90,60,A)', 0.9);   // rim beacons
  K.ship(g, r, 268, 118, 34, { dir: -1 }); K.shuttle(g, 96, 124, 16, -0.4, '#d8d4cc', { flame: 5 });
};
