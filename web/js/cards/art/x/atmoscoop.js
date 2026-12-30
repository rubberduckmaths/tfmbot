// Atmoscoop -- a scoop ship grazes the cloud tops of a gas giant, its great funnel mouth forward, dragging a glowing
// furrow through the upper air and packing the gas into the tank spheres along its spine.
import * as K from '../kit.js';

export default (g, r) => {
  K.backdrop(g, r, 'space', { stars: 110, starY: 0.5 });
  K.planet(g, r, 300, 30, 9, 'ice', { light: [-0.8, -0.3] }); K.planet(g, r, 62, 34, 5, 'luna', { light: [-0.8, -0.3] });
  K.planet(g, r, 150, 560, 452, 'jupiter', { light: [-0.5, -1], night: 0.75, atmW: -0.22 });
  // the furrow behind the ship: heated gas along the limb, fading aft
  for (const [w, a, c] of [[16, 0.16, '255,150,70'], [7, 0.4, '255,190,110'], [2, 0.9, '255,240,200']]) K.line(g, [[112, 113], [200, 118], [290, 132], [370, 152]], `rgba(${c},${a})`, w, true);
  K.sparks(g, r, 250, 130, 60, 30, '255,210,150');
  // gas streaming up off the cloud tops into the mouth
  for (let i = 0; i < 12; i++) { const x = 30 + r() * 60; K.line(g, [[x, 122 + r() * 16], [x + 30, 112 + (i - 6) * 1.5], [104, 98 + (i - 6) * 2.6]], `rgba(255,224,170,${0.15 + r() * 0.35})`, 0.7 + r() * 1.6, true); }
  g.save(); g.translate(182, 92); g.rotate(0.06);
  // the spine and its tanks, radiators above, the drive block aft
  g.fillStyle = '#5a6070'; g.fillRect(-40, -2, 126, 4);
  for (const x of [8, 34, 60]) { K.poly(g, [[x - 9, -3], [x - 5, -27], [x + 7, -27], [x + 9, -3]], K.lin(g, 0, -27, 0, -3, [[0, '#ff9a60'], [1, '#6a2a20']])); }
  for (const [x, R] of [[-6, 14], [22, 14], [50, 13]]) { K.disc(g, x, 2, R, K.rad(g, x - R * 0.4, -R * 0.4, 1, x, 2, R, [[0, '#f4f6fa'], [0.5, '#9aa2b4'], [1, '#262a3c']])); g.strokeStyle = 'rgba(20,20,40,0.4)'; g.lineWidth = 0.7; g.beginPath(); g.ellipse(x, 2, R, R * 0.25, 0, 0, Math.PI); g.stroke(); }
  K.poly(g, [[68, -9], [92, -11], [92, 13], [68, 11]], K.lin(g, 0, -11, 0, 13, [[0, '#c8ccd8'], [1, '#30344a']]));
  for (const y of [-6, 1, 8]) { K.glow(g, 97, y, 12, 'rgba(120,190,255,A)', 1); K.disc(g, 93, y, 2, '#ffffff', 2.6); }
  // the funnel: a cone opening forward to the wide mouth, glowing inside
  g.beginPath(); g.moveTo(-18, -8); g.quadraticCurveTo(-52, -13, -72, -35); g.lineTo(-72, 39); g.quadraticCurveTo(-52, 16, -18, 10); g.closePath();
  g.fillStyle = K.lin(g, 0, -34, 0, 38, [[0, '#eef0f4'], [0.45, '#9aa0b2'], [0.8, '#3a3e54'], [1, '#6a5a58']]); g.fill();
  g.strokeStyle = 'rgba(20,20,40,0.35)'; g.lineWidth = 0.6;
  for (const t of [0.22, 0.45, 0.66, 0.85]) { const q = (a, b, c) => a * (1 - t) * (1 - t) + 2 * b * (1 - t) * t + c * t * t, x = q(-18, -52, -72), y0 = q(-8, -13, -35), y1 = q(10, 16, 39); g.beginPath(); g.ellipse(x, (y0 + y1) / 2, 2 + 6 * t, (y1 - y0) / 2, 0, -Math.PI / 2, Math.PI / 2); g.stroke(); }
  K.line(g, [[-18, -7], [-52, -12.5], [-71, -33]], 'rgba(255,255,255,0.55)', 0.9, true);
  K.disc(g, -72, 2, 11, K.lin(g, -83, 0, -61, 0, [[0, '#f4f6fa'], [1, '#5a6074']]), 37); K.disc(g, -73, 2, 8, '#1a0c08', 33);
  K.glow(g, -72, 2, 34, 'rgba(255,190,110,A)', 0.85); K.disc(g, -72, 2, 3.5, 'rgba(255,236,190,0.9)', 20);
  g.fillStyle = 'rgba(255,220,150,0.95)'; for (let x = -36; x < 66; x += 9) g.fillRect(x, -1, 2.4, 1.4);
  g.restore();
};
