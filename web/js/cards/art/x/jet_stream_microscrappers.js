// Jet Stream Microscrappers -- close in among a swarm of palm-sized scrubbers riding Venus's jet stream: each a little
// gold pod with a glowing intake ring and two film sails, thousands more strung out as glints along the wind.
import * as K from '../kit.js';

// one scrubber at (x, y), size s, tilted by rot: leaf-shaped film sails, a gold teardrop pod, a ring intake glowing
// teal, a trailing tether
function pod(g, x, y, s, rot) {
  g.save(); g.translate(x, y); g.rotate(rot);
  K.line(g, [[-s * 0.6, 0], [-s * 1.3, s * 0.14], [-s * 2.0, -s * 0.04], [-s * 2.6, s * 0.1]], 'rgba(255,255,255,0.55)', Math.max(0.4, s * 0.025), true);
  for (const d of [-1, 1]) {
    g.beginPath(); g.moveTo(-s * 0.12, d * s * 0.12); g.bezierCurveTo(-s * 0.95, d * s * 0.45, -s * 0.9, d * s * 1.08, -s * 0.25, d * s * 1.02); g.bezierCurveTo(s * 0.5, d * s * 0.95, s * 0.48, d * s * 0.4, s * 0.2, d * s * 0.12); g.closePath();
    g.fillStyle = K.lin(g, 0, 0, -s * 0.3, d * s, [[0, 'rgba(235,255,250,0.75)'], [0.6, 'rgba(140,235,235,0.32)'], [1, 'rgba(255,240,170,0.4)']]); g.fill();
    g.strokeStyle = 'rgba(240,255,252,0.9)'; g.lineWidth = Math.max(0.4, s * 0.025); g.stroke();
    for (const k of [-0.55, -0.2, 0.2]) K.line(g, [[0, d * s * 0.12], [s * k * 0.6, d * s * 0.6], [s * k, d * s * (0.98 - Math.abs(k) * 0.25)]], 'rgba(240,255,252,0.45)', Math.max(0.3, s * 0.014), true);
  }
  g.fillStyle = K.lin(g, 0, -s * 0.22, 0, s * 0.22, [[0, '#fff6c0'], [0.45, '#e0a830'], [1, '#5a3608']]);
  g.beginPath(); g.moveTo(-s * 0.62, 0); g.bezierCurveTo(-s * 0.3, -s * 0.24, s * 0.3, -s * 0.26, s * 0.46, -s * 0.2); g.lineTo(s * 0.46, s * 0.2); g.bezierCurveTo(s * 0.3, s * 0.26, -s * 0.3, s * 0.24, -s * 0.62, 0); g.fill();
  g.fillStyle = 'rgba(60,40,10,0.7)'; g.fillRect(-s * 0.14, -s * 0.23, s * 0.06, s * 0.46); g.fillRect(s * 0.16, -s * 0.25, s * 0.05, s * 0.5);
  K.line(g, [[-s * 0.4, -s * 0.1], [s * 0.36, -s * 0.16]], 'rgba(255,255,240,0.7)', s * 0.03);
  K.glow(g, s * 0.5, 0, s * 0.7, 'rgba(120,255,235,A)', 0.9);
  K.disc(g, s * 0.47, 0, s * 0.1, '#0c4a4a', s * 0.23); K.disc(g, s * 0.47, 0, s * 0.055, '#eafff8', s * 0.15);
  g.strokeStyle = '#fff0b0'; g.lineWidth = Math.max(0.5, s * 0.045); g.beginPath(); g.ellipse(s * 0.47, 0, s * 0.1, s * 0.23, 0, 0, 7); g.stroke();
  g.restore();
}

export default (g, r) => {
  K.sky(g, [[0, '#0a2c3a'], [0.4, '#3a8a88'], [0.72, '#e8dc98'], [1, '#c08e3c']], 0, null);
  K.glow(g, 300, 150, 150, 'rgba(255,246,200,A)', 0.45);
  for (let i = 0; i < 6; i++) {                                                              // the jet stream: broad pale ribbons
    const y = 34 + i * 22 + r() * 8, b = (r() - 0.5) * 16; g.strokeStyle = `rgba(235,255,250,${0.07 + r() * 0.07})`; g.lineWidth = 7 + r() * 12; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-20, y + 22); g.bezierCurveTo(100, y + 26 + b, 220, y - 8 - b, 380, y - 26); g.stroke();
  }
  for (let i = 0; i < 6; i++) K.billow(g, r, i * 72 + r() * 30, 156 + r() * 16, 130, 26, i % 2 ? '#fff0b8' : '#e0b060', 0.55, 7);
  for (let i = 0; i < 30; i++) {                                                             // the wind: long streaks, all one way
    const y = 20 + r() * 130, x = r() * 300 - 40, l = 60 + r() * 140, b = (r() - 0.5) * 10;
    K.line(g, [[x, y], [x + l * 0.5, y - 5 + b], [x + l, y - 14 + b]], `rgba(255,255,255,${0.08 + r() * 0.2})`, 0.5 + r() * 1.4, true);
  }
  for (let i = 0; i < 170; i++) {                                                            // the swarm, carried along a ribbon
    const t = r(), x = t * 380 - 10, y = 116 - t * 50 + Math.sin(t * 7) * 14 + (r() - 0.5) * 34;
    K.disc(g, x, y, 0.5 + r() * 1.1, `rgba(${r() < 0.5 ? '255,236,160' : '170,255,240'},${0.4 + r() * 0.6})`);
  }
  for (const [x, y, s, a] of [[70, 128, 10, -0.3], [296, 50, 12, -0.05], [270, 126, 8, -0.4], [96, 50, 7, 0.1], [322, 96, 5, -0.2], [40, 84, 5, -0.1], [228, 30, 4, -0.2]]) pod(g, x, y, s, a);
  pod(g, 180, 90, 50, -0.16);
};
