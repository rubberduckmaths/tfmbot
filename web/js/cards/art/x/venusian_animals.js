// Venusian Animals -- a beast engineered for the hot, heavy air of a half-tamed Venus: thick striped hide, a sail of
// glowing heat-shedding skin down its back; the herd browses the first moss under a lemon-green sky.
import * as K from '../kit.js';
const { W, H } = K;

// the animal, facing d, feet on base, body length s: the heat sail behind, then the kit's beast, then a nose horn
function sailback(g, r, x, base, s, d = 1, a = 1) {
  const ry = s * 0.26, by = base - s * 0.2244 - ry;
  g.save(); g.globalAlpha = a;
  g.save(); g.translate(x, by - ry * 0.72); g.scale(d * s, s); g.lineCap = 'round';
  // the sail: a fan of skin on long spines, scalloped between them, hot at the rim
  const N = 9, tip = (i) => { const t = -1.3 + i * 2.6 / (N - 1); return [0.02 + Math.sin(t) * 0.33, -Math.cos(t) * 0.46 - 0.02]; };
  g.beginPath(); g.moveTo(-0.3, 0.06); g.lineTo(...tip(0));
  for (let i = 1; i < N; i++) { const p = tip(i - 1), q = tip(i); g.quadraticCurveTo((p[0] + q[0]) / 2 * 0.93, (p[1] + q[1]) / 2 * 0.93, q[0], q[1]); }
  g.lineTo(0.34, 0.06); g.closePath();
  g.fillStyle = K.rad(g, 0.02, 0.02, 0.08, 0.02, 0.02, 0.5, [[0, '#8a3418'], [0.55, '#e87a28'], [0.88, '#ffd870'], [1, '#fff4b0']]); g.fill();
  g.strokeStyle = 'rgba(90,30,10,0.55)'; g.lineWidth = 0.012; for (let i = 0; i < N; i++) { const q = tip(i); g.beginPath(); g.moveTo(0.02 + (q[0] - 0.02) * 0.3, 0.04); g.lineTo(q[0], q[1]); g.stroke(); }
  g.restore();
  K.beast(g, r, x, base, s, '#b8642c', { dir: d, fat: 0.52, neck: 0.3, legs: 0.66, tail: 'bushy', head: 0.15, snout: 0.3, ear: false, stripes: 'rgba(64,26,10,0.4)', mane: false });
  const hs = s * 0.15, sn = hs * 1.93;
  g.save(); g.translate(x, 0); g.scale(d, 1); g.translate(s * 0.516, by - s * 0.24); g.rotate(0.3);
  g.fillStyle = K.lin(g, sn * 0.6, 0, sn, 0, [[0, '#fff8e0'], [1, '#c8b890']]); g.beginPath(); g.moveTo(sn * 0.55, -hs * 0.3); g.quadraticCurveTo(sn * 0.7, -hs * 0.9, sn * 1.02, -hs * 1.25); g.quadraticCurveTo(sn * 0.98, -hs * 0.6, sn * 0.9, -hs * 0.2); g.closePath(); g.fill();
  g.restore();
  g.restore();
}

export default (g, r) => {
  K.sky(g, [[0, '#4a5a34'], [0.4, '#b0b060'], [0.66, '#f6eeb0'], [1, '#d8c070']], 0.62, '#fffbd0');
  K.sun(g, 96, 46, 10, '255,250,210', 0.6); K.clouds(g, r, 34, 4, '#fff6c8', 0.4);
  K.ridge(g, r, 0.56, 18, '#8a7a48', { lit: '#fff0a0', rough: 1.2, depth: 34 });
  K.mesa(g, r, 60, 112, 70, 38, '#7a5a34', '#fff0a8'); K.mesa(g, r, 312, 112, 54, 26, '#7a5a34', '#fff0a8');
  const hy = K.ground(g, r, 0.62, '#6a6a30', { far: false, lit: '#fff0a0' });
  for (let i = 0; i < 12; i++) K.blob(g, r, r() * W, hy + 8 + r() * 60, 18 + r() * 26, 3 + r() * 4, i % 2 ? 'rgba(120,150,50,0.6)' : 'rgba(170,120,50,0.45)', 0.3);    // moss and bare ochre
  K.water(g, r, hy + 2, hy + 9, '#8a9a60', { lx: 96, n: 16, sky: '#fff0b0' });
  sailback(g, r, 84, hy + 20, 22, -1, 0.85); sailback(g, r, 262, hy + 16, 18, 1, 0.8); sailback(g, r, 308, hy + 30, 30, -1, 0.92);
  K.haze(g, hy - 20, hy + 30, '#f6eeb0', 0.22); K.grass(g, r, hy + 10, H, 160, '#8a9a3a');
  K.glow(g, 172, 76, 60, 'rgba(255,210,120,A)', 0.35); sailback(g, r, 166, 162, 104);
  K.grass(g, r, 156, H, 70, '#a0aa40');
};
