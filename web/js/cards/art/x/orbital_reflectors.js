// Orbital Reflectors -- over the night side of Venus a chain of great round mirrors catches the sun from beyond the limb
// and throws it down in shafts onto the dark clouds, where the light pools.
import * as K from '../kit.js';

// a mirror at (x, y), radius R, turned so it shows as an ellipse tilted by rot; a spine behind it, a blaze of sun on its face
function mirror(g, x, y, R, rot) {
  g.save(); g.translate(x, y); g.rotate(rot);
  K.line(g, [[0, 0], [-R * 0.2, -R * 0.9]], '#5a5e6c', R * 0.07); g.fillStyle = '#8a8e9c'; g.fillRect(-R * 0.34, -R * 1.02, R * 0.3, R * 0.2);
  g.fillStyle = K.lin(g, -R, 0, R, 0, [[0, '#30405c'], [0.4, '#b8d0e8'], [0.7, '#ffffff'], [1, '#ffe8b0']]); g.beginPath(); g.ellipse(0, 0, R, R * 0.36, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(30,40,60,0.4)'; g.lineWidth = 0.5; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(-Math.cos(a) * R, -Math.sin(a) * R * 0.36); g.lineTo(Math.cos(a) * R, Math.sin(a) * R * 0.36); g.stroke(); }
  g.strokeStyle = '#e8ecf4'; g.lineWidth = R * 0.05; g.beginPath(); g.ellipse(0, 0, R, R * 0.36, 0, 0, 7); g.stroke();
  g.restore(); K.glow(g, x + R * 0.35, y, R * 0.9, 'rgba(255,246,214,A)', 0.95);
}

export default (g, r) => {
  K.backdrop(g, r, 'space', { stars: 130, starY: 1 });
  K.glow(g, 356, 96, 120, 'rgba(255,220,160,A)', 0.5);                                           // the sun, hidden behind the limb
  K.planet(g, r, 250, 196, 150, 'venus', { light: [1, -0.25], night: 0.87, term: -0.3, atmW: -0.18 });
  const spots = [[168, 126], [214, 108], [258, 100]], mir = [[84, 66, 34], [176, 38, 22], [248, 26, 14]];
  g.save(); g.beginPath(); g.arc(250, 196, 149, 0, 7); g.clip();
  for (let i = 0; i < 10; i++) K.billow(g, r, 120 + (i * 47) % 220, 70 + (i % 5) * 22, 120, 7, i % 2 ? '#6a4a20' : '#1a1208', 0.3, 6);
  for (const [x, y] of spots) { g.save(); g.translate(x, y); g.scale(1, 0.4); K.glow(g, 0, 0, 34, 'rgba(255,224,150,A)', 0.95); g.restore(); K.disc(g, x, y, 9, 'rgba(255,250,225,0.85)', 3); }
  g.restore();
  mir.forEach(([x, y, R], i) => {                                                               // the shafts, wide at the mirror
    const [sx, sy] = spots[i];
    K.poly(g, [[x - R * 0.7, y + 2], [x + R * 0.8, y + 2], [sx + 7, sy], [sx - 7, sy]], K.lin(g, x, y, sx, sy, [[0, 'rgba(255,236,180,0.5)'], [1, 'rgba(255,226,160,0.14)']]));
  });
  mir.forEach(([x, y, R]) => mirror(g, x, y, R, -0.18));
  K.orbit(g, 250, 196, 236, 180, 0, 'rgba(255,230,170,0.3)', 3.3, 4.9); K.ship(g, r, 62, 142, 40);
};
