// Cultural Metropolis -- festival night in the city of the arts: the white shells of the concert hall glow on the
// plaza, searchlights cross over the towers, lanterns hang over the crowd.
import * as K from '../kit.js';
const { H } = K;

// one sail of the hall: foot from x to x + w on base, its tip leaning to the side d
function shell(g, x, base, w, h, d) {
  const tip = [x + w * (d > 0 ? 0.82 : 0.18), base - h];
  g.beginPath(); g.moveTo(x, base); g.quadraticCurveTo(x + w * (d > 0 ? 0.2 : 0.45), base - h * 0.95, tip[0], tip[1]); g.quadraticCurveTo(x + w * (d > 0 ? 0.55 : 0.8), base - h * 0.95, x + w, base); g.closePath();
  g.fillStyle = K.lin(g, 0, base - h, 0, base, [[0, '#8a90b8'], [0.55, '#e8e4f0'], [1, '#fff0c8']]); g.fill();
  g.strokeStyle = 'rgba(50,50,90,0.75)'; g.lineWidth = 1.1; g.stroke();
  g.strokeStyle = 'rgba(60,60,90,0.5)'; g.lineWidth = 0.5; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x + w * i / 5, base); g.quadraticCurveTo(x + w * (0.3 + i * 0.08), base - h * 0.6, tip[0], tip[1]); g.stroke(); }
}

export default (g, r) => {
  K.backdrop(g, r, 'night', { hy: 0.66, stars: 70 }); K.nebula(g, r, ['#6a2a8a', '#2a5a9a'], 4, 0.16);
  const hy = K.ground(g, r, 0.74, '#1c1a30', { far: false, lit: '#c080ff' });
  for (const [x, a] of [[70, -1.25], [130, -1.0], [236, -2.1], [296, -1.85]]) K.poly(g, [[x, hy], [x + Math.cos(a - 0.05) * 150, hy + Math.sin(a - 0.05) * 150], [x + Math.cos(a + 0.05) * 150, hy + Math.sin(a + 0.05) * 150]], K.lin(g, 0, hy, 0, 0, [[0, 'rgba(210,230,255,0.4)'], [1, 'rgba(210,230,255,0)']]));
  // towers with coloured light
  const wins = ['255,120,200', '110,230,255', '255,214,150', '190,140,255'];
  for (let i = 0; i < 15; i++) { const x = 24 + i * 22 + r() * 6, h = 30 + r() * 46 * (0.5 + Math.abs(i - 7) / 9); K.tower(g, r, x, hy + 8, 11 + r() * 6, h, { col: '#1e2038', win: wins[i % 4], dens: 0.5, round: i % 3 === 0, lit: '#c090ff' }); }
  // the hall
  K.glow(g, 180, hy, 110, 'rgba(255,220,160,A)', 0.6);
  shell(g, 106, hy + 10, 60, 44, 1); shell(g, 194, hy + 10, 60, 44, -1); shell(g, 130, hy + 10, 56, 62, 1); shell(g, 174, hy + 10, 56, 62, -1); shell(g, 152, hy + 10, 56, 40, 1);
  g.fillStyle = K.lin(g, 0, hy + 8, 0, hy + 16, [[0, '#f0e0c0'], [1, '#6a5a70']]); g.fillRect(96, hy + 9, 168, 6);
  g.fillStyle = '#fff0c0'; for (let i = 0; i < 9; i++) g.fillRect(158 + i * 5, hy - 2, 3, 11);                    // the glass foyer
  // the plaza: lantern strings and the crowd
  for (const [x0, x1] of [[20, 150], [210, 340]]) for (let i = 0; i <= 12; i++) { const t = i / 12, x = x0 + (x1 - x0) * t, y = hy + 14 + Math.sin(t * Math.PI) * 9; K.glow(g, x, y, 5, `rgba(${wins[i % 4]},A)`, 0.9); K.disc(g, x, y, 1.1, '#ffffff'); }
  K.lights(g, r, 30, 330, hy + 20, 50, '255,200,230', 6);
  K.people(g, r, 180, H - 14, 16, 11, '#1a1630', 0.9);
  for (let i = 0; i < 13; i++) {                                        // the near crowd: heads and shoulders, some arms up, rimmed by the hall's light
    const x = 30 + i * 25 + r() * 8, y = 172 + r() * 8, s = 9 + r() * 3, c = '#0a0816';
    g.fillStyle = c; g.beginPath(); g.moveTo(x - s * 1.5, H + 2); g.quadraticCurveTo(x - s * 1.5, y + s * 0.9, x, y + s * 0.8); g.quadraticCurveTo(x + s * 1.5, y + s * 0.9, x + s * 1.5, H + 2); g.fill(); K.disc(g, x, y, s * 0.62, c, s * 0.74);
    if (r() < 0.45) { const d = r() < 0.5 ? -1 : 1; K.line(g, [[x + d * s * 1.2, y + s * 1.3], [x + d * s * 1.5, y - s * 0.2], [x + d * s * 1.1, y - s * 1.5]], c, s * 0.42, true); }
    g.strokeStyle = 'rgba(255,220,190,0.5)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(x, y, s * 0.62, s * 0.74, 0, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
  }
};
