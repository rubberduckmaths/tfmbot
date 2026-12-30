// Comet for Venus -- seen from the rail of a cloud city: the comet comes down through the yellow sky and hits the
// deck, a white flash and shock rings racing out across the cloud tops, airships heeling in the blast.
import * as K from '../kit.js';
const { W, H } = K;

// a watcher at the rail seen from behind: head, shoulders, coat
function watcher(g, x, base, h, c = '#1c1008') {
  g.fillStyle = c; g.beginPath(); g.moveTo(x - h * 0.13, base); g.quadraticCurveTo(x - h * 0.13, base - h * 0.5, x - h * 0.2, base - h * 0.68); g.quadraticCurveTo(x - h * 0.19, base - h * 0.77, x - h * 0.05, base - h * 0.8); g.lineTo(x + h * 0.05, base - h * 0.8); g.quadraticCurveTo(x + h * 0.19, base - h * 0.77, x + h * 0.2, base - h * 0.68); g.quadraticCurveTo(x + h * 0.13, base - h * 0.5, x + h * 0.13, base); g.closePath(); g.fill();
  g.fillRect(x - h * 0.035, base - h * 0.86, h * 0.07, h * 0.08); K.disc(g, x, base - h * 0.91, h * 0.068, c, h * 0.082);
  g.strokeStyle = 'rgba(255,240,200,0.55)'; g.lineWidth = 0.9; g.beginPath(); g.ellipse(x, base - h * 0.91, h * 0.068, h * 0.082, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
}

export default (g, r) => {
  K.sky(g, [[0, '#8a5a1c'], [0.4, '#e0b050'], [0.66, '#fff0b8'], [1, '#c88a38']], 0, null);
  for (let i = 0; i < 8; i++) K.billow(g, r, i * 50 + r() * 20, 30 + r() * 26, 120, 16, '#fff0c0', 0.25, 6);         // high veil
  // the cloud deck in rows toward the horizon
  for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) K.billow(g, r, i * 52 + r() * 30, 116 + j * 14 + r() * 5, 90 + j * 20, 14 + j * 5, j % 2 ? '#b87a30' : '#ffe6a8', 0.55, 6);
  // the strike: the tail down from the upper right, the flash, the rings
  K.comet(g, r, 196, 112, 250, 2.42, '225,240,255', 7); K.comet(g, r, 196, 112, 120, 2.42, '255,255,255', 3);
  for (let i = 0; i < 4; i++) { g.strokeStyle = `rgba(255,255,255,${0.85 - i * 0.18})`; g.lineWidth = 2.4 - i * 0.4; g.beginPath(); g.ellipse(196, 118, 24 + i * 30, 5 + i * 6.5, 0, 0, 7); g.stroke(); }
  for (let i = 0; i < 12; i++) { const a = -Math.PI * (0.08 + r() * 0.84), d = 30 + r() * 40; K.billow(g, r, 196 + Math.cos(a) * d, 114 + Math.sin(a) * d * 0.7, 26, 20, '#fff8e0', 0.6, 4); }   // cloud thrown up
  K.blast(g, r, 196, 112, 30, '255,236,190'); K.glow(g, 196, 112, 120, 'rgba(255,250,225,A)', 0.6); K.glow(g, 196, 113, 22, 'rgba(255,255,255,A)', 1); K.disc(g, 196, 114, 20, 'rgba(255,255,255,0.9)', 4);
  for (const [x, y, L, a] of [[250, 60, 30, 2.42], [160, 52, 22, 2.42], [284, 96, 18, 2.42]]) K.comet(g, r, x, y, L, a, '235,245,255', 1.4);   // fragments
  // airships caught by it, dark against the light
  for (const [x, y, L, rot] of [[84, 84, 60, -0.22], [306, 78, 40, 0.3], [40, 110, 24, -0.1]]) { g.save(); g.translate(x, y); g.rotate(rot); K.blimp(g, 0, 0, L, '#6a4420'); g.restore(); }
  // the rail and the watchers, close, in silhouette
  g.fillStyle = '#1c1008'; g.fillRect(0, 166, W, H - 166); g.fillRect(0, 148, W, 2.4); for (let x = 8; x < W; x += 22) g.fillRect(x, 148, 1.6, 20);
  watcher(g, 84, 184, 60); watcher(g, 112, 186, 70); watcher(g, 268, 186, 66); watcher(g, 292, 184, 52); watcher(g, 250, 180, 34);
  K.line(g, [[125, 138], [138, 127]], '#1c1008', 4.6); K.line(g, [[138, 127], [153, 116]], '#1c1008', 3.6);   // one of them pointing
  g.fillStyle = 'rgba(255,240,200,0.5)'; g.fillRect(0, 147.4, W, 0.8);
};
