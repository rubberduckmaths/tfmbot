// Aphrodite -- the company's hanging garden: terraces of trees and a glasshouse slung under a rose envelope, drifting
// over Venus's cloud tops in the pink of morning.
import * as K from '../kit.js';

export default (g, r) => {
  K.sky(g, [[0, '#3c2a52'], [0.4, '#c47a8c'], [0.72, '#ffc49c'], [1, '#ffe9b8']], 0, null);
  K.sun(g, 56, 140, 9, '255,226,190');
  for (let i = 0; i < 8; i++) K.billow(g, r, i * 52 + r() * 20, 156 + (r() - 0.5) * 12, 120, 30, i % 2 ? '#ffe2c0' : '#e89a88', 0.6, 7);   // the cloud deck
  K.blimp(g, 318, 104, 30, '#e8b0a8'); K.blimp(g, 44, 70, 22, '#d8a0a0');
  // the envelope, its ribs catching the low sun, and the cables down to the garden
  K.blimp(g, 184, 44, 200, '#e89a98');
  g.strokeStyle = 'rgba(255,236,214,0.35)'; g.lineWidth = 0.8; for (const k of [0.25, 0.65, 0.92]) { g.beginPath(); g.ellipse(180, 44, 103 * k, 35, 0, Math.PI * 0.55, Math.PI * 1.45); g.stroke(); }
  for (let i = 0; i < 9; i++) K.line(g, [[110 + i * 17.5, 70 + Math.abs(i - 4) * -2.2 + 8], [98 + i * 20.5, 120]], 'rgba(70,34,48,0.55)', 0.5);
  // the garden hull: a shallow boat, lit windows along it, a keel light
  const hull = () => { g.beginPath(); g.moveTo(82, 119); g.lineTo(278, 119); g.bezierCurveTo(270, 136, 232, 148, 180, 150); g.bezierCurveTo(128, 148, 90, 136, 82, 119); g.closePath(); };
  hull(); g.fillStyle = K.lin(g, 82, 0, 278, 0, [[0, '#f4d8c0'], [0.35, '#b08480'], [1, '#5e3848']]); g.fill();
  g.save(); hull(); g.clip(); g.fillStyle = K.lin(g, 0, 119, 0, 150, [[0, 'rgba(50,20,50,0)'], [0.7, 'rgba(50,20,50,0.4)'], [1, 'rgba(255,200,150,0.5)']]); g.fillRect(82, 119, 196, 32);
  g.strokeStyle = 'rgba(60,26,50,0.3)'; g.lineWidth = 0.6; for (const y of [131, 139]) { g.beginPath(); g.moveTo(82, y); g.lineTo(278, y); g.stroke(); } g.restore();
  g.fillStyle = 'rgba(255,226,160,0.9)'; for (let x = 112; x < 250; x += 7) g.fillRect(x, 126 + Math.abs(x - 180) * 0.03, 3.4, 1.8);
  K.glow(g, 180, 150, 12, 'rgba(255,200,140,A)', 0.8);
  // the glasshouse in the middle, trees on the open terraces either side, vines trailing over the rail
  K.dome(g, 180, 119, 34, { tint: '#d8ffd8', h: 0.72, lit: 'rgba(190,255,170,A)', inner: (gg) => { for (const x of [160, 174, 190, 203]) K.tree(gg, r, x, 120, 20 + r() * 6, 'round', '#3a8a40'); } });
  for (const [x, h, k] of [[97, 15, 'round'], [109, 21, 'palm'], [123, 19, 'round'], [137, 15, 'round'], [225, 16, 'round'], [238, 21, 'round'], [252, 19, 'palm'], [265, 14, 'round']]) K.tree(g, r, x, 120, h, k, '#3f8f44', '#e0f090');
  for (let i = 0; i < 16; i++) { const x = 92 + r() * 176; K.line(g, [[x, 119], [x + (r() - 0.5) * 3, 124 + r() * 9]], 'rgba(70,150,70,0.85)', 0.9, true); }
  g.fillStyle = 'rgba(255,240,220,0.7)'; g.fillRect(86, 118, 188, 1);
  K.flock(g, r, 286, 60, 5, 3, 'rgba(60,30,50,0.7)');
  for (let i = 0; i < 6; i++) K.billow(g, r, i * 70 + r() * 30, 172, 110, 16, '#b86a78', 0.4, 6);          // the deck's shadowed near side
};
