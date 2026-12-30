// GHG Import From Venus -- a gas tanker climbs away from Venus with its spheres full of the planet's greenhouse air,
// a thin wake of it still trailing back to the cloud tops; far ahead, small and red, is Mars, where it will be let go.
import * as K from '../kit.js';

// a pressure sphere of amber gas at (x, y), radius R: glassy, lit from upper right, banded by its cradle
function gasBall(g, x, y, R) {
  g.fillStyle = K.rad(g, x + R * 0.35, y - R * 0.4, 1, x, y, R, [[0, '#fff6c8'], [0.35, '#e0b84a'], [0.8, '#8a5a1c'], [1, '#3a240c']]);
  g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
  g.strokeStyle = 'rgba(40,44,56,0.85)'; g.lineWidth = 1.3; g.beginPath(); g.ellipse(x, y, R * 0.34, R, 0, 0, 7); g.stroke();
  g.strokeStyle = 'rgba(255,250,220,0.7)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, R - 1.2, -1.3, -0.2); g.stroke();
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
  K.backdrop(g, r, 'space', { stars: 150, starY: 1 }); K.nebula(g, r, ['#3a2a10', '#4a2014'], 4, 0.16);
  K.planet(g, r, 66, 168, 112, 'venus', { light: [0.75, -0.6], night: 0.85, atmW: -0.15 });
  g.save(); g.beginPath(); g.arc(66, 168, 111, 0, 7); g.clip();                               // cloud streaks over the bands
  for (let i = 0; i < 14; i++) K.billow(g, r, 10 + (i * 53) % 170 + r() * 20, 70 + (i % 6) * 18 + r() * 8, 110, 8, i % 2 ? '#fff2c4' : '#a8702c', 0.36, 7);
  g.restore();
  g.save(); g.beginPath(); g.moveTo(66, 168); g.arc(66, 168, 112, -2.2, 0.4); g.closePath(); g.clip(); swirls(g, r, 66, 168, 111, 16, 0.2); g.restore();   // on the day side only
  K.planet(g, r, 312, 34, 8, 'mars', { light: [-0.7, 0.5] }); K.glow(g, 312, 34, 22, 'rgba(255,140,90,A)', 0.35);
  for (let i = 0; i < 9; i++) K.billow(g, r, 96 + i * 10, 118 - i * 4.5, 26 - i * 2, 12 - i, '#f0d890', 0.26 - i * 0.022, 5);   // the wake of gas
  g.save(); g.translate(206, 80); g.rotate(-0.36);
  K.glow(g, -88, 0, 34, 'rgba(255,170,90,A)', 0.9);                                                             // the drive
  K.poly(g, [[-76, -5], [-132, 0], [-76, 5]], K.lin(g, -76, 0, -132, 0, [[0, 'rgba(255,240,200,0.95)'], [1, 'rgba(255,140,60,0)']]));
  K.poly(g, [[-78, -9], [-62, -5], [-62, 5], [-78, 9]], '#5a5e6c');
  g.fillStyle = K.lin(g, 0, -4, 0, 4, [[0, '#b8bcc8'], [1, '#30323c']]); g.fillRect(-64, -3.5, 124, 7);          // the spine
  for (const x of [-42, -6, 30]) { gasBall(g, x, 19, 17); gasBall(g, x, -19, 17); g.fillStyle = '#3a3e4a'; g.fillRect(x - 2, -5, 4, 10); }
  K.poly(g, [[56, -9], [76, -7], [90, 0], [76, 7], [56, 9]], K.lin(g, 0, -9, 0, 9, [[0, '#f0f0f4'], [1, '#4a4e5c']]));   // the crew end
  g.fillStyle = 'rgba(140,220,255,0.95)'; g.fillRect(74, -4, 8, 3);
  g.restore();
  K.shuttle(g, 122, 60, 20, -0.36, '#d8d4cc', { flame: 6 });
};
