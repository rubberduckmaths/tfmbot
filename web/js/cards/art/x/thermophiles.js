// Thermophiles -- a scalding pool on the cooling surface of Venus, seen from the rim above it: heat-loving microbes
// paint it in rings, rust and orange and yellow round a steaming blue-green heart, and creep out along the run-off.
import * as K from '../kit.js';
const { W, H } = K;

export default (g, r) => {
  K.sky(g, [[0, '#1a0c08'], [0.2, '#7a3414'], [0.3, '#e08a34'], [1, '#2a1610']], 0, null);
  K.ridge(g, r, 0.26, 12, '#3a1c12', { lit: '#ff9a40', rough: 1.3, depth: 30, rim: 'rgba(255,170,90,0.5)' });
  K.poly(g, [[268, 46], [290, 22], [300, 22], [326, 46]], '#2a140e'); K.glow(g, 295, 22, 16, 'rgba(255,130,50,A)', 0.9); K.billow(g, r, 304, 10, 40, 12, '#5a3020', 0.6, 6);   // a far volcano
  g.fillStyle = K.lin(g, 0, 44, 0, H, [[0, '#5a2e1c'], [0.4, '#33201a'], [1, '#150d0c']]); g.fillRect(0, 46, W, H);
  K.rocks(g, r, 22, 52, 72, '#1e1210', '#ff9a50');
  // the run-off channels, then the mats ring inside ring
  for (let i = 0; i < 9; i++) { const a = 0.2 + i * 0.36 + r() * 0.2, c = Math.cos(a), s = Math.sin(a); K.line(g, [[180 + c * 96, 114 + s * 38], [180 + c * 140 + (r() - 0.5) * 30, 114 + s * 58], [180 + c * 200, 114 + s * 84 + (r() - 0.5) * 20]], i % 2 ? 'rgba(224,110,30,0.75)' : 'rgba(150,44,20,0.8)', 3 + r() * 5, true); }
  const rings = [['#5a1c10', 1.1, 0.3], ['#a8341a', 1, 0.22], ['#e87420', 0.86, 0.16], ['#f4c234', 0.72, 0.12], ['#b8cc50', 0.6, 0.1], ['#3fb0a0', 0.5, 0.08], ['#1a78a8', 0.38, 0.08], ['#0a3c6c', 0.22, 0.1]];
  for (const [c, k, wob] of rings) K.blob(g, r, 180, 114, 118 * k, 46 * k, c, wob, 16);
  g.save(); g.translate(180, 114); g.scale(1, 0.39);                                    // the colours run into one another; the heart is deep
  g.fillStyle = K.rad(g, -6, -10, 4, 0, 0, 118, [[0, 'rgba(4,30,80,0.95)'], [0.26, 'rgba(20,120,180,0.8)'], [0.44, 'rgba(70,196,170,0.7)'], [0.56, 'rgba(210,214,80,0.6)'], [0.7, 'rgba(246,170,40,0.55)'], [0.86, 'rgba(210,90,30,0.45)'], [1, 'rgba(140,44,20,0)']]); g.beginPath(); g.arc(0, 0, 118, 0, 7); g.fill(); g.restore();
  for (let i = 0; i < 70; i++) { const a = r() * 7, k0 = 0.8 + r() * 0.2, k1 = k0 + 0.1 + r() * 0.22, w = (r() - 0.5) * 0.12; K.line(g, [[180 + Math.cos(a) * 118 * k0, 114 + Math.sin(a) * 46 * k0], [180 + Math.cos(a + w) * 118 * (k0 + k1) / 2, 114 + Math.sin(a + w) * 46 * (k0 + k1) / 2], [180 + Math.cos(a) * 118 * k1, 114 + Math.sin(a) * 46 * k1]], i % 3 ? 'rgba(240,140,40,0.55)' : 'rgba(250,210,90,0.5)', 0.7 + r() * 1.3, true); }   // mats fingering out
  K.glow(g, 172, 108, 44, 'rgba(190,250,255,A)', 0.4); K.disc(g, 196, 104, 30, 'rgba(255,190,120,0.16)', 5);
  for (let i = 0; i < 40; i++) { const a = r() * 7, k = 0.62 + r() * 0.42; K.disc(g, 180 + Math.cos(a) * 118 * k, 114 + Math.sin(a) * 46 * k, 0.6 + r() * 1.4, `rgba(255,${200 + r() * 50 | 0},120,0.6)`); }   // colonies
  // steam off the hot centre, drifting right, lit orange from the sky
  for (let i = 0; i < 6; i++) K.billow(g, r, 178 + i * 9, 104 - i * 15, 34 + i * 12, 16 + i * 5, i < 3 ? '#fff4e0' : '#ffc890', 0.42 - i * 0.05, 6);
  K.figure(g, 74, 150, 26, '#d8d0c0', { visor: '#ffb040' }); K.line(g, [[80, 132], [92, 146]], '#b0b4bc', 1);        // a sampler on the rim, with a probe
};
