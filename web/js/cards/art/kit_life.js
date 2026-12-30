// kit_life.js -- animals, microbes and interiors (rooms, screens, charts) for the per-card pictures. Import through kit.js.
import { W, H, rgba, mix, lin, rad, glow, hexRGB } from './kit_base.js';
import { poly, disc, line, blob } from './kit_land.js';

// a tapered limb through pts [[x, y, halfWidth], ...]: round joints joined by quads, all in one fill
function limb(g, pts, fill) {
  g.fillStyle = fill;
  for (let i = 0; i < pts.length; i++) {
    const [x, y, w] = pts[i]; g.beginPath(); g.arc(x, y, w, 0, 7); g.fill();
    if (i) { const [px, py, pw] = pts[i - 1], a = Math.atan2(y - py, x - px), nx = -Math.sin(a), ny = Math.cos(a);
      g.beginPath(); g.moveTo(px + nx * pw, py + ny * pw); g.lineTo(x + nx * w, y + ny * w); g.lineTo(x - nx * w, y - ny * w); g.lineTo(px - nx * pw, py - ny * pw); g.fill(); }
  }
}
// option presets of beast's o.kind (any key given in o wins)
const BEAST = {
  cattle: { fat: 0.46, neck: 0.25, legs: 0.85, horn: true, tail: 'tuft', head: 0.15, snout: 0.15 },
  deer: { fat: 0.3, neck: 1, legs: 1.2 }, stag: { fat: 0.3, neck: 1, legs: 1.2, antler: true },
  wolf: { fat: 0.3, neck: 0.3, legs: 1, tail: 'bushy', snout: 0.25, head: 0.14 },
  giraffe: { fat: 0.36, neck: 1.5, legs: 1.6, head: 0.1, snout: 0.3, tail: 'tuft' },
  horse: { fat: 0.36, neck: 0.8, legs: 1.15, tail: 'bushy', mane: true, snout: 0.2 },
  sheep: { fat: 0.44, neck: 0.3, legs: 0.8, wool: true, tail: 'none' },
};
// a four-legged animal standing on base, body length s, facing dir. o: {neck (0..1.5), head, horn, antler,
// tail:'tuft'|'bushy'|'short'|'none', hump, fat (body depth), legs (leg length factor), ear, snout, stripes colour,
// graze:true lowers the head, mane (true | colour), wool:true (a fleece), ossicones, shadow:false,
// kind:'cattle'|'deer'|'stag'|'wolf'|'giraffe'|'horse'|'sheep' (a preset of the options above)}
export function beast(g, r, x, base, s, col = '#5a4030', o0 = {}) {
  const o = BEAST[o0.kind] ? { ...BEAST[o0.kind], ...o0 } : o0;
  const d = o.dir ?? 1, fat = o.fat ?? 0.3, leg = s * 0.34 * (o.legs ?? 1), ry = s * fat * 0.5, by = base - leg - ry;
  const dk = mix(col, '#000000', 0.4), dk2 = mix(col, '#000000', 0.6), lt = mix(col, '#ffe0b0', 0.35), hoof = mix(col, '#000000', 0.8);
  const nk = o.neck ?? 0.5, hx = s * (0.48 + (o.graze ? 0.12 : nk * 0.12)), hy = o.graze ? by + s * 0.2 : by - s * (0.12 + nk * 0.4), hs = s * (o.head ?? 0.13);
  const hsh = Math.abs(Math.sin(x * 12.9898 + base * 78.233) * 43758.5453) % 1, st = (hsh - 0.5) * s * 0.07;      // a stance of its own, without using r
  const mw = (v) => Math.max(v, 0.45), lk = 0.75 + fat;
  g.save(); g.translate(x, 0); g.scale(d, 1); g.lineCap = 'round'; g.lineJoin = 'round';
  if (o.shadow !== false) disc(g, s * 0.03, base, s * 0.52, 'rgba(0,0,0,0.2)', Math.max(0.8, s * 0.035));
  // legs: fore (knee forward) and hind (haunch, hock back), tapering to a dark hoof
  const top = by + ry * 0.15, L = base - top;
  const legF = (lx, c, f = 0) => { limb(g, [[lx, top, mw(s * 0.055 * lk)], [lx + s * 0.012 + f * 0.4, top + L * 0.44, mw(s * 0.03 * lk)], [lx + s * 0.02 + f * 0.5, top + L * 0.54, mw(s * 0.033 * lk)], [lx + s * 0.004 + f, base - s * 0.055, mw(s * 0.019 * lk)], [lx + s * 0.012 + f, base - s * 0.016, mw(s * 0.025 * lk)]], c); limb(g, [[lx + s * 0.008 + f, base - s * 0.03, mw(s * 0.023 * lk)], [lx + s * 0.018 + f, base - s * 0.012, mw(s * 0.028 * lk)]], hoof); };
  const legH = (lx, c, f = 0) => { limb(g, [[lx + s * 0.04, top, mw(s * 0.08 * lk)], [lx + s * 0.02 + f * 0.3, top + L * 0.3, mw(s * 0.05 * lk)], [lx - s * 0.055 + f * 0.6, top + L * 0.54, mw(s * 0.03 * lk)], [lx - s * 0.015 + f, base - s * 0.055, mw(s * 0.019 * lk)], [lx + f, base - s * 0.016, mw(s * 0.025 * lk)]], c); limb(g, [[lx - s * 0.004 + f, base - s * 0.03, mw(s * 0.023 * lk)], [lx + s * 0.006 + f, base - s * 0.012, mw(s * 0.028 * lk)]], hoof); };
  legH(-s * 0.26, dk2, st); legF(s * 0.26, dk2, -st);
  // tail
  const tx = -s * 0.455, ty = by - ry * 0.45, tail = o.tail ?? (o.antler ? 'short' : 'thin');
  if (tail === 'bushy') limb(g, [[tx, ty, s * 0.03], [-s * 0.55, by + ry * 0.2, s * 0.055], [-s * 0.6, by + s * 0.2, s * 0.03], [-s * 0.61, by + s * 0.27, s * 0.008]], lin(g, 0, ty, 0, by + s * 0.27, [[0, col], [1, dk2]]));
  else if (tail === 'short') limb(g, [[tx + s * 0.01, ty, s * 0.022], [tx - s * 0.035, ty + s * 0.035, s * 0.026]], mix(col, '#ffffff', 0.55));
  else if (tail !== 'none') { g.strokeStyle = dk; g.lineWidth = mw(s * 0.026); g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(-s * 0.6, by, -s * 0.56, by + s * 0.2); g.stroke(); const k = tail === 'tuft' ? 1 : 0.6; limb(g, [[-s * 0.56, by + s * 0.2, s * 0.012], [-s * 0.562, by + s * (0.2 + 0.06 * k), s * 0.028 * k], [-s * 0.555, by + s * (0.2 + 0.12 * k), s * 0.006]], dk2); }
  // body: withers, a dipping back, round rump, deep chest and a belly that tucks up to the hind leg
  const body = () => { g.moveTo(-s * 0.4, by - ry * 0.82); g.bezierCurveTo(-s * 0.15, by - ry * 1.06, s * 0.1, by - ry * 0.84, s * 0.3, by - ry * (1.08 + nk * 0.22)); g.bezierCurveTo(s * 0.44, by - ry * (1 + nk * 0.1), s * 0.5, by - ry * 0.1, s * 0.42, by + ry * 0.55); g.bezierCurveTo(s * 0.3, by + ry * 1.16, -s * 0.05, by + ry * 1.1, -s * 0.25, by + ry * 0.8); g.bezierCurveTo(-s * 0.4, by + ry * 0.76, -s * 0.5, by + ry * 0.3, -s * 0.47, by - ry * 0.2); g.bezierCurveTo(-s * 0.465, by - ry * 0.55, -s * 0.44, by - ry * 0.74, -s * 0.4, by - ry * 0.82); g.closePath(); };
  const hide = lin(g, 0, by - ry, 0, by + ry * 1.1, [[0, lt], [0.42, col], [1, dk]]);
  g.fillStyle = hide; g.beginPath(); body(); g.fill();
  if (o.hump) { g.beginPath(); g.ellipse(s * 0.2, by - ry * 0.8, s * 0.2, s * o.hump, 0, 0, 7); g.fill(); }
  // neck: wide at the shoulder, narrow at the head
  const n0x = s * 0.34, n0y = by - ry * 0.3, na = Math.atan2(hy - n0y, hx - n0x), nx = -Math.sin(na), ny = Math.cos(na), wb = s * (0.07 + fat * 0.14), wt = s * (0.05 + 0.015 * nk), mx = (n0x + hx) / 2, my = (n0y + hy) / 2;
  const neck = () => { g.moveTo(n0x - nx * wb, n0y - ny * wb); g.quadraticCurveTo(mx - nx * wt * 0.95, my - ny * wt * 0.95, hx - nx * wt, hy - ny * wt); g.lineTo(hx + nx * wt, hy + ny * wt); g.quadraticCurveTo(mx + nx * wt * 1.15, my + ny * wt * 1.15, n0x + nx * wb, n0y + ny * wb); g.closePath(); };
  g.fillStyle = lin(g, mx - nx * wb, my - ny * wb, mx + nx * wb, my + ny * wb, [[0, lt], [0.5, col], [1, mix(col, '#000000', 0.28)]]); g.beginPath(); neck(); g.fill();
  if (o.wool) { const wc = mix(col, '#ffffff', 0.35); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + hsh, c = Math.cos(a), sn = Math.sin(a); disc(g, c * s * 0.4 - s * 0.02, by + sn * ry * 0.85, s * 0.09, sn < -0.2 ? wc : sn > 0.5 ? dk : col); } disc(g, -s * 0.02, by - ry * 0.1, s * 0.36, hide, ry * 0.8); }
  if (o.stripes) {
    g.save(); g.beginPath(); body(); neck(); g.clip(); g.strokeStyle = o.stripes; g.lineWidth = mw(s * 0.026);
    for (let i = -6; i < 6; i++) { const x0 = s * (i * 0.07 + 0.03); g.beginPath(); g.moveTo(x0 + s * 0.025, by - ry * 1.2); g.quadraticCurveTo(x0 - s * 0.035, by, x0 + s * 0.03, by + ry * 1.2); g.stroke(); }
    const nl = Math.hypot(hx - n0x, hy - n0y), nn = Math.round(nl / (s * 0.07)); for (let j = 2; j <= nn; j++) { const t = j / (nn + 0.5), qx = n0x + (hx - n0x) * t, qy = n0y + (hy - n0y) * t; g.beginPath(); g.moveTo(qx - nx * wb * 1.3, qy - ny * wb * 1.3); g.lineTo(qx + nx * wb * 1.3, qy + ny * wb * 1.3); g.stroke(); }
    g.restore();
  }
  const mane = o.mane ?? !!o.stripes; if (mane) { g.strokeStyle = mane === true ? dk2 : mane; g.lineWidth = mw(s * 0.035); g.beginPath(); g.moveTo(n0x - nx * wb * 0.9, n0y - ny * wb * 0.9); g.quadraticCurveTo(mx - nx * wt * 1.1, my - ny * wt * 1.1, hx - nx * wt * 1.1, hy - ny * wt * 1.1); g.stroke(); }
  const nearC = lin(g, 0, by, 0, base, [[0, mix(col, '#ffe0b0', 0.12)], [0.5, col], [1, dk]]);
  legH(-s * 0.36, nearC, -st * 0.5); legF(s * 0.36, nearC, st * 0.5);
  if (o.stripes) { g.strokeStyle = o.stripes; g.lineWidth = mw(s * 0.02); for (const lx of [-0.37, 0.37]) for (let j = 0; j < 3; j++) { const yy = top + L * (0.3 + j * 0.2), w = s * (0.03 - j * 0.006) * lk; g.beginPath(); g.moveTo(s * lx - w, yy); g.lineTo(s * lx + w, yy + s * 0.008); g.stroke(); } }
  // head: skull and muzzle, ears, horns or antlers, eye and nose
  g.translate(hx, hy); g.rotate(o.graze ? 1.0 : 0.3);
  const sn = hs * (1.45 + (o.snout ?? 0) * 1.6), big = hs > 5;
  const ear = (ox, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(ox - hs * 0.32, -hs * 0.42); g.quadraticCurveTo(ox - hs * 0.85, -hs * 0.95, ox - hs * 0.62, -hs * 1.4); g.quadraticCurveTo(ox - hs * 0.05, -hs * 1.1, ox + hs * 0.06, -hs * 0.5); g.closePath(); g.fill(); };
  const horn = (ox, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(ox + hs * 0.02, -hs * 0.55); g.quadraticCurveTo(ox + hs * 0.05, -hs * 1.55, ox + hs * 1.0, -hs * 1.6); g.quadraticCurveTo(ox + hs * 0.38, -hs * 1.3, ox + hs * 0.36, -hs * 0.5); g.closePath(); g.fill(); };
  const antler = (ox, c) => { g.strokeStyle = c; g.lineWidth = mw(s * 0.024); g.beginPath(); g.moveTo(ox, -hs * 0.6); g.quadraticCurveTo(ox - hs * 1.0, -hs * 1.5, ox - hs * 0.6, -hs * 2.6); g.quadraticCurveTo(ox - hs * 0.35, -hs * 3.05, ox + hs * 0.2, -hs * 3.1); g.moveTo(ox - hs * 0.2, -hs * 0.92); g.quadraticCurveTo(ox + hs * 0.3, -hs * 1.0, ox + hs * 0.55, -hs * 1.55); g.moveTo(ox - hs * 0.66, -hs * 1.75); g.quadraticCurveTo(ox - hs * 0.1, -hs * 1.8, ox + hs * 0.1, -hs * 2.35); g.moveTo(ox - hs * 0.62, -hs * 2.5); g.quadraticCurveTo(ox - hs * 0.95, -hs * 2.8, ox - hs * 1.0, -hs * 3.1); g.stroke(); };
  if (o.ear !== false) ear(hs * 0.22, dk2);
  if (o.horn) horn(hs * 0.2, mix(o.hornCol || '#e8e0d0', '#000000', 0.3));
  if (o.antler) antler(hs * 0.3, '#a89878');
  g.fillStyle = lin(g, 0, -hs * 0.65, 0, hs * 0.6, [[0, lt], [0.5, col], [1, dk]]);
  g.beginPath(); g.moveTo(-hs * 0.55, -hs * 0.05); g.bezierCurveTo(-hs * 0.55, -hs * 0.78, hs * 0.35, -hs * 0.74, hs * 0.62, -hs * 0.4); g.quadraticCurveTo(sn * 0.8, -hs * 0.22, sn, -hs * 0.16); g.quadraticCurveTo(sn + hs * 0.26, hs * 0.08, sn - hs * 0.02, hs * 0.32); g.quadraticCurveTo(hs * 0.45, hs * 0.66, -hs * 0.3, hs * 0.52); g.quadraticCurveTo(-hs * 0.58, hs * 0.35, -hs * 0.55, -hs * 0.05); g.fill();
  if (hs > 1.6) disc(g, sn + hs * 0.02, hs * 0.04, hs * 0.15, hoof, hs * 0.17);
  if (big) { g.strokeStyle = rgba('#000000', 0.35); g.lineWidth = hs * 0.05; g.beginPath(); g.moveTo(sn - hs * 0.05, hs * 0.26); g.quadraticCurveTo(sn - hs * 0.4, hs * 0.3, sn - hs * 0.6, hs * 0.22); g.stroke(); }
  if (o.horn) horn(-hs * 0.05, o.hornCol || '#e8e0d0');
  if (o.antler) antler(0, '#d8c8a8');
  if (o.ossicones ?? nk >= 1.4) for (const ox of [0.12, -0.12]) { g.strokeStyle = ox > 0 ? dk2 : dk; g.lineWidth = mw(hs * 0.2); g.beginPath(); g.moveTo(hs * ox, -hs * 0.6); g.lineTo(hs * (ox - 0.12), -hs * 1.15); g.stroke(); disc(g, hs * (ox - 0.12), -hs * 1.2, hs * 0.15, hoof); }
  if (o.ear !== false) { ear(-hs * 0.05, dk); if (big) { g.fillStyle = mix(col, '#ffc0b0', 0.5, 0.7); g.beginPath(); g.moveTo(-hs * 0.33, -hs * 0.6); g.quadraticCurveTo(-hs * 0.68, -hs * 0.95, -hs * 0.6, -hs * 1.22); g.quadraticCurveTo(-hs * 0.25, -hs * 1.0, -hs * 0.14, -hs * 0.62); g.fill(); } }
  disc(g, hs * 0.42, -hs * 0.2, mw(hs * 0.11), '#0a0806'); if (big) disc(g, hs * 0.45, -hs * 0.24, hs * 0.035, 'rgba(255,255,255,0.9)');
  g.restore();
}
// a bird: flying (wings up/down by flap -1..1, 0 = gliding) or o.perch standing; wingspan s. o: {dir, perch, beak colour}
export function bird(g, x, y, s, col = '#1a1c24', flap = 0.5, o = {}) {
  const d = o.dir ?? 1, [cr, cg, cb] = hexRGB(col), pale = cr + cg + cb > 380, dk = mix(col, pale ? '#404858' : '#000000', pale ? 0.5 : 0.4), lw = Math.max(0.35, s * 0.012);
  g.save(); g.translate(x, y); g.scale(d, 1); g.lineCap = 'round';
  if (o.perch) {
    const beak = o.beak || '#e8a030', breast = mix(col, '#ffd8b0', 0.4);
    poly(g, [[-s * 0.1, -s * 0.22], [-s * 0.4, s * 0.05], [-s * 0.31, s * 0.1], [-s * 0.02, -s * 0.08]], dk);                                         // tail
    g.strokeStyle = beak; g.lineWidth = Math.max(0.6, s * 0.03); g.beginPath(); for (const lx of [0, 0.08]) { g.moveTo(s * lx, -s * 0.06); g.lineTo(s * (lx + 0.01), s * 0.11); g.moveTo(s * (lx - 0.04), s * 0.12); g.lineTo(s * (lx + 0.07), s * 0.12); } g.stroke();
    g.fillStyle = lin(g, -s * 0.2, 0, s * 0.24, 0, [[0, col], [0.45, col], [1, breast]]);
    g.beginPath(); g.moveTo(-s * 0.14, -s * 0.12); g.bezierCurveTo(-s * 0.27, -s * 0.36, -s * 0.12, -s * 0.6, s * 0.05, -s * 0.64); g.bezierCurveTo(s * 0.25, -s * 0.58, s * 0.28, -s * 0.25, s * 0.12, -s * 0.05); g.quadraticCurveTo(0, s * 0.0, -s * 0.14, -s * 0.12); g.fill();
    disc(g, s * 0.12, -s * 0.63, s * 0.115, col);
    poly(g, [[s * 0.21, -s * 0.675], [s * 0.4, -s * 0.61], [s * 0.21, -s * 0.57]], beak);
    g.fillStyle = dk; g.beginPath(); g.moveTo(-s * 0.02, -s * 0.5); g.bezierCurveTo(-s * 0.22, -s * 0.42, -s * 0.25, -s * 0.2, -s * 0.31, -s * 0.0); g.quadraticCurveTo(-s * 0.02, -s * 0.1, s * 0.07, -s * 0.3); g.quadraticCurveTo(s * 0.07, -s * 0.43, -s * 0.02, -s * 0.5); g.fill();   // folded wing
    if (s > 17) { g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = lw; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-s * (0.02 + i * 0.03), -s * (0.38 - i * 0.03)); g.quadraticCurveTo(-s * (0.12 + i * 0.03), -s * 0.2, -s * (0.2 + i * 0.035), -s * 0.06); g.stroke(); } }
    disc(g, s * 0.16, -s * 0.655, Math.max(0.45, s * 0.024), '#0a0a0a'); if (s > 17) disc(g, s * 0.166, -s * 0.662, s * 0.008, '#ffffff');
  } else {
    const a = Math.min(1, Math.abs(flap)), up = flap >= 0 ? -1.12 : 1.12;
    const wing = (k) => {                                                                             // k = 1 the near wing, 0 the far one
      const tx = s * (-0.07 - 0.2 * (1 - a)) + (k ? s * 0.05 : -s * 0.07), ty = up * a * s * 0.5 * (k ? 1 : 0.85) - (1 - a) * s * 0.05, wx = s * (0.15 + (k ? 0.03 : -0.02)), wy = ty * 0.55;
      g.fillStyle = k ? lin(g, 0, 0, tx, ty, [[0, col], [0.55, col], [1, dk]]) : mix(col, '#808890', 0.3);
      g.beginPath(); g.moveTo(s * 0.1, -s * 0.01); g.quadraticCurveTo(wx, wy, tx, ty); g.quadraticCurveTo(tx - s * 0.09, ty * 0.66, -s * 0.14 + tx * 0.3, ty * 0.36); g.quadraticCurveTo(-s * 0.16, ty * 0.12, -s * 0.11, s * 0.01); g.closePath(); g.fill();
      if (k && s > 13) { g.strokeStyle = pale ? 'rgba(40,50,70,0.3)' : 'rgba(255,255,255,0.16)'; g.lineWidth = lw; for (let i = 1; i < 5; i++) { const t = i / 5; g.beginPath(); g.moveTo(s * 0.1 + (wx - s * 0.1) * t * 1.2 + (tx - wx) * t * t, wy * t * 1.3); g.lineTo(-s * 0.13 + (tx - s * 0.02) * t * 0.9, ty * (0.1 + t * 0.62)); g.stroke(); } }
    };
    wing(0);
    poly(g, [[-s * 0.16, -s * 0.02], [-s * 0.36, -s * 0.055], [-s * 0.385, 0], [-s * 0.35, s * 0.05], [-s * 0.16, s * 0.025]], dk);       // tail fan
    g.fillStyle = lin(g, 0, -s * 0.07, 0, s * 0.08, [[0, col], [0.5, col], [1, pale ? mix(col, '#506080', 0.4) : mix(col, '#ffffff', 0.3)]]);
    g.beginPath(); g.moveTo(-s * 0.2, 0); g.bezierCurveTo(-s * 0.1, -s * 0.075, s * 0.1, -s * 0.085, s * 0.18, -s * 0.045); g.quadraticCurveTo(s * 0.22, s * 0.03, s * 0.1, s * 0.06); g.bezierCurveTo(0, s * 0.085, -s * 0.12, s * 0.05, -s * 0.2, 0); g.fill();
    disc(g, s * 0.185, -s * 0.035, s * 0.056, col);
    poly(g, [[s * 0.225, -s * 0.06], [s * 0.335, -s * 0.02], [s * 0.225, -s * 0.004]], o.beak || mix(col, '#705030', 0.5));
    if (s > 13) disc(g, s * 0.2, -s * 0.045, Math.max(0.4, s * 0.013), pale ? '#101010' : '#e8e0c0');
    wing(1);
  }
  g.restore();
}
// a flock of distant birds: small gull-winged marks, each with its own wingbeat and bank
export function flock(g, r, x, y, n = 9, s = 5, col = 'rgba(20,20,30,0.8)') {
  g.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const px = x + (r() - 0.5) * s * 12, py = y + (r() - 0.5) * s * 5, k = s * (0.6 + r() * 0.7), f = 0.2 + r() * 0.5, bank = ((px * 0.37 + py * 0.61) % 1 - 0.5) * 0.5;
    g.save(); g.translate(px, py); g.rotate(bank);
    for (const q of [-1, 1]) { g.beginPath(); g.moveTo(0, -k * 0.04); g.quadraticCurveTo(q * k * 0.42, -k * f * 1.5, q * k * 0.62, -k * f * 0.95); g.quadraticCurveTo(q * k * 0.85, -k * f * 0.8, q * k, -k * f * 0.45); g.quadraticCurveTo(q * k * 0.8, -k * f * 0.62, q * k * 0.6, -k * f * 0.68); g.quadraticCurveTo(q * k * 0.4, -k * f * 0.85 + k * 0.1, 0, k * 0.2); g.closePath(); g.fill(); }
    g.beginPath(); g.ellipse(0, k * 0.06, k * 0.1, k * 0.17, 0, 0, 7); g.fill();
    g.restore();
  }
}
// a fish, length s, facing dir. o: {dir, rot}
export function fish(g, x, y, s, col = '#e08a30', o = {}) {
  const d = o.dir ?? 1, big = s > 28, mid = s > 13, fin = mix(col, '#000000', 0.25, 0.92), ray = 'rgba(0,0,0,0.2)';
  g.save(); g.translate(x, y); g.scale(d, 1); g.rotate(o.rot ?? 0); g.lineCap = 'round';
  // forked tail
  g.fillStyle = lin(g, -s * 0.3, 0, -s * 0.57, 0, [[0, col], [1, mix(col, '#000000', 0.38)]]);
  g.beginPath(); g.moveTo(-s * 0.29, -s * 0.04); g.quadraticCurveTo(-s * 0.42, -s * 0.09, -s * 0.57, -s * 0.215); g.quadraticCurveTo(-s * 0.5, -s * 0.07, -s * 0.465, 0); g.quadraticCurveTo(-s * 0.5, s * 0.07, -s * 0.57, s * 0.215); g.quadraticCurveTo(-s * 0.42, s * 0.09, -s * 0.29, s * 0.04); g.closePath(); g.fill();
  if (big) { g.strokeStyle = ray; g.lineWidth = s * 0.008; for (let i = -3; i <= 3; i++) if (i) { g.beginPath(); g.moveTo(-s * 0.35, s * i * 0.012); g.lineTo(-s * (0.47 + Math.abs(i) * 0.028), s * i * 0.058); g.stroke(); } }
  // dorsal, anal and pelvic fins behind the body
  g.fillStyle = fin;
  g.beginPath(); g.moveTo(s * 0.15, -s * 0.15); g.quadraticCurveTo(s * 0.08, -s * 0.3, -s * 0.03, -s * 0.315); g.quadraticCurveTo(-s * 0.1, -s * 0.24, -s * 0.22, -s * 0.1); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(-s * 0.08, s * 0.13); g.quadraticCurveTo(-s * 0.15, s * 0.25, -s * 0.24, s * 0.23); g.quadraticCurveTo(-s * 0.21, s * 0.15, -s * 0.25, s * 0.07); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(s * 0.14, s * 0.14); g.quadraticCurveTo(s * 0.08, s * 0.25, -s * 0.01, s * 0.265); g.quadraticCurveTo(s * 0.03, s * 0.2, s * 0.02, s * 0.15); g.closePath(); g.fill();
  if (big) { g.strokeStyle = ray; g.lineWidth = s * 0.008; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(s * (0.1 - i * 0.06), -s * 0.17); g.lineTo(s * (0.05 - i * 0.045), -s * (0.285 - i * 0.022)); g.stroke(); } }
  // body: dark back, bright flank, pale belly
  g.fillStyle = lin(g, 0, -s * 0.2, 0, s * 0.19, [[0, mix(col, '#000000', 0.38)], [0.3, col], [0.62, col], [1, mix(col, '#ffffff', 0.62)]]);
  g.beginPath(); g.moveTo(s * 0.45, s * 0.01); g.bezierCurveTo(s * 0.37, -s * 0.11, s * 0.2, -s * 0.2, s * 0.04, -s * 0.2); g.bezierCurveTo(-s * 0.14, -s * 0.2, -s * 0.24, -s * 0.07, -s * 0.34, -s * 0.04); g.lineTo(-s * 0.34, s * 0.04); g.bezierCurveTo(-s * 0.24, s * 0.07, -s * 0.12, s * 0.19, s * 0.05, s * 0.19); g.bezierCurveTo(s * 0.22, s * 0.19, s * 0.39, s * 0.11, s * 0.45, s * 0.01); g.fill();
  if (mid) { g.fillStyle = 'rgba(255,255,255,0.2)'; g.beginPath(); g.ellipse(s * 0.05, -s * 0.09, s * 0.21, s * 0.032, -0.04, 0, 7); g.fill(); }
  if (big) { g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = s * 0.012; g.beginPath(); g.arc(s * 0.13, 0, s * 0.145, -0.95, 0.95); g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = s * 0.008; g.beginPath(); g.moveTo(s * 0.24, -s * 0.005); g.quadraticCurveTo(-s * 0.05, -s * 0.03, -s * 0.32, 0); g.stroke(); }
  if (mid) { g.fillStyle = mix(col, '#ffffff', 0.35, 0.8); g.beginPath(); g.moveTo(s * 0.17, s * 0.035); g.quadraticCurveTo(s * 0.06, s * 0.05, -s * 0.03, s * 0.14); g.quadraticCurveTo(s * 0.08, s * 0.135, s * 0.18, s * 0.075); g.closePath(); g.fill(); }
  if (big) { disc(g, s * 0.31, -s * 0.035, s * 0.046, '#f8f6ee'); disc(g, s * 0.318, -s * 0.035, s * 0.028, '#101010'); disc(g, s * 0.308, -s * 0.046, s * 0.009, '#ffffff'); g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = s * 0.01; g.beginPath(); g.moveTo(s * 0.445, s * 0.016); g.quadraticCurveTo(s * 0.42, s * 0.035, s * 0.39, s * 0.03); g.stroke(); }
  else disc(g, s * 0.3, -s * 0.03, Math.max(0.5, s * 0.038), '#101010');
  g.restore();
}
// a penguin standing, height h. o: {dir}
export function penguin(g, x, base, h, o = {}) {
  g.save(); g.translate(x, base); g.scale(o.dir ?? 1, 1);
  disc(g, 0, 0, h * 0.27, 'rgba(0,0,0,0.2)', Math.max(0.8, h * 0.035));
  for (const fx of [-0.08, 0.1]) disc(g, h * fx, -h * 0.018, h * 0.09, '#f0a030', h * 0.03);
  g.fillStyle = lin(g, -h * 0.25, 0, h * 0.25, 0, [[0, '#343a4c'], [0.45, '#14161e'], [1, '#0c0d12']]);
  g.beginPath(); g.moveTo(-h * 0.13, -h * 0.86); g.bezierCurveTo(-h * 0.14, -h * 1.03, h * 0.15, -h * 1.03, h * 0.15, -h * 0.86); g.bezierCurveTo(h * 0.16, -h * 0.72, h * 0.27, -h * 0.5, h * 0.25, -h * 0.25); g.bezierCurveTo(h * 0.24, -h * 0.05, h * 0.1, -h * 0.02, 0, -h * 0.02); g.bezierCurveTo(-h * 0.14, -h * 0.02, -h * 0.25, -h * 0.08, -h * 0.25, -h * 0.3); g.bezierCurveTo(-h * 0.25, -h * 0.55, -h * 0.13, -h * 0.7, -h * 0.13, -h * 0.86); g.fill();
  g.fillStyle = lin(g, 0, -h * 0.75, 0, -h * 0.04, [[0, '#ffe890'], [0.25, '#f8f6f0'], [1, '#c4c8d6']]);
  g.beginPath(); g.moveTo(h * 0.1, -h * 0.74); g.bezierCurveTo(h * 0.25, -h * 0.55, h * 0.25, -h * 0.1, h * 0.05, -h * 0.045); g.bezierCurveTo(-h * 0.1, -h * 0.1, -h * 0.06, -h * 0.55, h * 0.1, -h * 0.74); g.fill();
  g.fillStyle = '#1e2230'; g.beginPath(); g.moveTo(-h * 0.05, -h * 0.68); g.quadraticCurveTo(-h * 0.22, -h * 0.45, -h * 0.15, -h * 0.2); g.quadraticCurveTo(-h * 0.02, -h * 0.4, h * 0.02, -h * 0.62); g.closePath(); g.fill();
  disc(g, h * 0.03, -h * 0.8, h * 0.055, 'rgba(250,190,50,0.9)', h * 0.045);
  poly(g, [[h * 0.12, -h * 0.91], [h * 0.31, -h * 0.855], [h * 0.12, -h * 0.82]], '#f0a030'); poly(g, [[h * 0.12, -h * 0.91], [h * 0.31, -h * 0.855], [h * 0.12, -h * 0.87]], '#2a2420');
  disc(g, h * 0.07, -h * 0.9, Math.max(0.4, h * 0.018), '#ffffff');
  g.restore();
}
// an insect / bee / butterfly at (x, y), size s; kind 'bee' | 'fly' | 'beetle' | 'butterfly' | 'ant'
export function bug(g, x, y, s, kind = 'bee', col = '#e8b020', rot = 0) {
  const ink = '#181410', dk = mix(col, '#000000', 0.45), lt = mix(col, '#ffffff', 0.45), big = s > 10, lw = Math.max(0.45, s * 0.035);
  g.save(); g.translate(x, y); g.rotate(rot); g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 'butterfly') {
    for (const k of [-1, 1]) {
      g.fillStyle = rad(g, 0, 0, 0, 0, 0, s * 0.5, [[0, mix(col, '#000000', 0.2)], [0.55, mix(col, '#000000', 0.25)], [0.9, dk], [1, ink]]);                // hind wing
      g.beginPath(); g.moveTo(0, -s * 0.02); g.bezierCurveTo(k * s * 0.3, -s * 0.02, k * s * 0.52, s * 0.1, k * s * 0.42, s * 0.3); g.bezierCurveTo(k * s * 0.36, s * 0.44, k * s * 0.14, s * 0.4, 0, s * 0.18); g.fill();
      g.fillStyle = rad(g, 0, -s * 0.05, 0, 0, -s * 0.05, s * 0.72, [[0, lt], [0.5, col], [0.85, dk], [1, ink]]);                                               // fore wing
      g.beginPath(); g.moveTo(0, -s * 0.14); g.bezierCurveTo(k * s * 0.2, -s * 0.42, k * s * 0.5, -s * 0.56, k * s * 0.64, -s * 0.46); g.bezierCurveTo(k * s * 0.7, -s * 0.3, k * s * 0.56, -s * 0.06, k * s * 0.44, s * 0.03); g.bezierCurveTo(k * s * 0.28, s * 0.07, k * s * 0.1, s * 0.04, 0, s * 0.02); g.fill();
      if (big) { g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = s * 0.012; for (const [vx, vy] of [[0.56, -0.42], [0.6, -0.26], [0.5, -0.08], [0.36, 0.26], [0.2, 0.34]]) { g.beginPath(); g.moveTo(0, -s * 0.04); g.lineTo(k * s * vx, s * vy); g.stroke(); }
        for (const [vx, vy] of [[0.6, -0.4], [0.61, -0.28], [0.54, -0.14], [0.4, 0.3]]) disc(g, k * s * vx, s * vy, s * 0.02, 'rgba(255,255,255,0.8)'); }
      g.strokeStyle = ink; g.lineWidth = Math.max(0.35, s * 0.015); g.beginPath(); g.moveTo(k * s * 0.02, -s * 0.28); g.quadraticCurveTo(k * s * 0.06, -s * 0.44, k * s * 0.17, -s * 0.5); g.stroke(); disc(g, k * s * 0.17, -s * 0.5, s * 0.018, ink);
    }
    disc(g, 0, s * 0.02, s * 0.042, ink, s * 0.24); disc(g, 0, -s * 0.24, s * 0.058, ink);
  } else {
    const legs = (xs, reach) => { g.strokeStyle = ink; g.lineWidth = lw; for (const k of xs) for (const q of [-1, 1]) { g.beginPath(); g.moveTo(s * k[0], 0); g.lineTo(s * (k[0] + k[1] * 0.45), q * s * reach * 0.68); g.lineTo(s * (k[0] + k[1]), q * s * reach); g.stroke(); } };
    const feelers = (hx, bend) => { g.strokeStyle = ink; g.lineWidth = Math.max(0.35, s * 0.022); for (const q of [-1, 1]) { g.beginPath(); g.moveTo(s * hx, q * s * 0.04); g.lineTo(s * (hx + 0.07), q * s * (0.06 + bend)); g.lineTo(s * (hx + 0.2), q * s * (0.1 + bend * 0.6)); g.stroke(); } };
    const shade = (cx, rx, ry, c = col) => { g.fillStyle = rad(g, s * (cx + rx * 0.2), -s * ry * 0.35, 0, s * cx, 0, s * Math.max(rx, ry) * 1.05, [[0, mix(c, '#ffffff', 0.4)], [0.45, c], [1, mix(c, '#000000', 0.5)]]); g.beginPath(); g.ellipse(s * cx, 0, s * rx, s * ry, 0, 0, 7); g.fill(); };
    if (kind === 'ant') {
      legs([[0.13, 0.2], [0.05, 0.02], [-0.03, -0.24]], 0.36); feelers(0.33, 0.1);
      shade(-0.28, 0.2, 0.135); disc(g, -0.07 * s, 0, s * 0.04, dk); shade(0.06, 0.13, 0.075); shade(0.27, 0.1, 0.095, mix(col, '#000000', 0.15));
    } else if (kind === 'beetle') {
      legs([[0.16, 0.16], [0, 0.02], [-0.16, -0.2]], 0.38); feelers(0.36, 0.06);
      disc(g, s * 0.31, 0, s * 0.09, ink); disc(g, s * 0.19, 0, s * 0.11, mix(col, '#000000', 0.6), s * 0.19);
      shade(-0.12, 0.33, 0.255);
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = Math.max(0.4, s * 0.025); g.beginPath(); g.moveTo(-s * 0.45, 0); g.lineTo(s * 0.2, 0); g.stroke();
      const [cr, cg] = hexRGB(col); if (cr > 150 && cr > cg * 1.8) for (const [sx, sy, sr] of [[0.06, 0.12, 0.05], [-0.12, 0.15, 0.055], [-0.3, 0.1, 0.045]]) for (const q of [-1, 1]) disc(g, s * sx, q * s * sy, s * sr, ink);   // a ladybird's spots
      g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = Math.max(0.4, s * 0.03); g.beginPath(); g.ellipse(-s * 0.12, 0, s * 0.25, s * 0.18, 0, Math.PI * 1.15, Math.PI * 1.6); g.stroke();
    } else {
      const bee = kind === 'bee';
      g.globalAlpha = 0.75; legs([[0.14, 0.14], [0.06, 0.0], [-0.02, -0.16]], 0.25); g.globalAlpha = 1; feelers(0.33, 0.04);
      shade(-0.2, 0.27, 0.165, bee ? col : mix(col, '#808890', 0.2));
      if (bee) { g.save(); g.beginPath(); g.ellipse(-s * 0.2, 0, s * 0.27, s * 0.165, 0, 0, 7); g.clip(); g.strokeStyle = ink; g.lineWidth = s * 0.065; for (const k of [-0.36, -0.23, -0.1]) { g.beginPath(); g.moveTo(s * (k - 0.02), -s * 0.2); g.quadraticCurveTo(s * (k + 0.03), 0, s * (k - 0.02), s * 0.2); g.stroke(); } g.restore(); }
      shade(0.08, 0.14, 0.135, bee ? mix(col, '#3a2408', 0.6) : mix(col, '#000000', 0.3));
      disc(g, s * 0.26, 0, s * 0.1, ink, s * 0.11); if (!bee) for (const q of [-1, 1]) disc(g, s * 0.29, q * s * 0.07, s * 0.05, '#7a2a20');
      for (const q of [-1, 1]) { g.fillStyle = 'rgba(230,245,255,0.5)'; g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = Math.max(0.3, s * 0.012);
        g.beginPath(); g.ellipse(-s * 0.16, q * s * 0.22, s * 0.2, s * 0.085, q * 0.75, 0, 7); g.fill();
        g.beginPath(); g.ellipse(-s * 0.06, q * s * 0.29, s * 0.31, s * 0.125, q * 0.5, 0, 7); g.fill(); g.stroke();
        if (big) { g.strokeStyle = 'rgba(120,140,160,0.45)'; g.beginPath(); g.moveTo(s * 0.08, q * s * 0.1); g.lineTo(-s * 0.26, q * s * 0.42); g.moveTo(s * 0.02, q * s * 0.16); g.lineTo(-s * 0.12, q * s * 0.45); g.stroke(); } }
    }
  }
  g.restore();
}
// microbes: a field of translucent cells (kind 'round' | 'rod' | 'spiral' | 'virus') inside a circle (x, y, R)
export function cells(g, r, x, y, R, n = 24, col = '#70e0a0', kind = 'round', s = 5) {
  for (let i = 0; i < n; i++) {
    const a = r() * 7, d = R * Math.sqrt(r()), cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d, k = s * (0.5 + r()), rot = r() * 7;
    g.save(); g.translate(cx, cy); g.rotate(rot);
    if (kind === 'rod') { g.fillStyle = rgba(col, 0.45); g.beginPath(); g.roundRect(-k, -k * 0.35, k * 2, k * 0.7, k * 0.35); g.fill(); g.strokeStyle = rgba(col, 0.9); g.lineWidth = 0.6; g.stroke(); }
    else if (kind === 'spiral') { g.strokeStyle = rgba(col, 0.8); g.lineWidth = k * 0.25; g.lineCap = 'round'; g.beginPath(); for (let t = 0; t <= 12; t++) { const px = -k * 1.4 + t * k * 0.23, py = Math.sin(t * 1.3) * k * 0.4; t ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }
    else if (kind === 'virus') { g.strokeStyle = rgba(col, 0.8); g.lineWidth = 0.6; for (let t = 0; t < 10; t++) { const b = t / 10 * 6.283; g.beginPath(); g.moveTo(Math.cos(b) * k * 0.5, Math.sin(b) * k * 0.5); g.lineTo(Math.cos(b) * k, Math.sin(b) * k); g.stroke(); disc(g, Math.cos(b) * k, Math.sin(b) * k, k * 0.12, rgba(col, 0.9)); } disc(g, 0, 0, k * 0.55, rgba(col, 0.6)); }
    else { g.fillStyle = rad(g, -k * 0.2, -k * 0.2, 0, 0, 0, k, [[0, rgba(col, 0.25)], [0.8, rgba(col, 0.45)], [1, rgba(col, 0.9)]]); g.beginPath(); g.ellipse(0, 0, k, k * 0.8, 0, 0, 7); g.fill(); disc(g, k * 0.15, k * 0.1, k * 0.3, mix(col, '#103020', 0.5, 0.8)); }
    g.restore();
  }
}
// a microscope view: dark surround with a bright round field at (x, y, R); paint(g) draws inside it
export function scope(g, x, y, R, paint, tint = '#0c2a2a') {
  g.fillStyle = '#04060a'; g.fillRect(0, 0, W, H);
  g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip(); g.fillStyle = rad(g, x, y, 0, x, y, R, [[0, mix(tint, '#ffffff', 0.25)], [1, tint]]); g.fillRect(x - R, y - R, R * 2, R * 2); paint(g); g.fillStyle = rad(g, x, y, R * 0.6, x, y, R, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.6)']]); g.fillRect(x - R, y - R, R * 2, R * 2); g.restore();
  g.strokeStyle = 'rgba(160,220,230,0.5)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke();
}
// a petri dish seen from above-ish at (x, y), radius R; paint(g) draws the culture inside
export function petri(g, x, y, R, paint, agar = '#d8c070') { disc(g, x + 2, y + R * 0.12, R * 1.04, 'rgba(0,0,0,0.35)', R * 0.5); g.save(); g.beginPath(); g.ellipse(x, y, R, R * 0.46, 0, 0, 7); g.clip(); g.fillStyle = rad(g, x - R * 0.3, y - R * 0.2, 0, x, y, R, [[0, mix(agar, '#ffffff', 0.4)], [1, mix(agar, '#000000', 0.3)]]); g.fillRect(x - R, y - R, R * 2, R * 2); if (paint) paint(g); g.restore(); g.strokeStyle = 'rgba(235,248,255,0.8)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(x, y, R, R * 0.46, 0, 0, 7); g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(x, y - 3, R, R * 0.46, 0, Math.PI * 1.1, Math.PI * 1.5); g.stroke(); }
// a DNA double helix from (x0, y) to (x1, y), amplitude a
export function helix(g, x0, x1, y, a = 10, c1 = '#60d0ff', c2 = '#ff70a0', turns = 3) { const n = 60, f = (t, ph) => [x0 + (x1 - x0) * t, y + Math.sin(t * turns * 6.283 + ph) * a]; for (let i = 0; i < n; i += 2) { const p = f(i / n, 0), q = f(i / n, Math.PI); g.strokeStyle = 'rgba(230,240,255,0.45)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); } for (const [ph, c] of [[0, c1], [Math.PI, c2]]) { g.strokeStyle = c; g.lineWidth = 1.8; g.beginPath(); for (let i = 0; i <= n; i++) { const p = f(i / n, ph); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke(); } }
// an interior: a dark room with a floor line at fy (px) and a big window (x, y, w, h) that view(g) paints
export function room(g, r, o = {}, view = null) {
  const wall = o.wall || '#161a26', fy = o.fy ?? H * 0.78;
  g.fillStyle = lin(g, 0, 0, 0, H, [[0, mix(wall, '#000000', 0.35)], [0.7, wall], [1, mix(wall, '#000000', 0.5)]]); g.fillRect(0, 0, W, H);
  const [wx, wy, ww, wh] = o.win || [W * 0.14, H * 0.12, W * 0.72, H * 0.5];
  if (view) { g.save(); g.beginPath(); g.roundRect(wx, wy, ww, wh, o.round ?? 6); g.clip(); view(g); g.restore(); g.strokeStyle = o.frame || '#3a4258'; g.lineWidth = 2; g.beginPath(); g.roundRect(wx, wy, ww, wh, o.round ?? 6); g.stroke(); const m = o.mullions ?? 3; g.lineWidth = 1; for (let i = 1; i < m; i++) { g.beginPath(); g.moveTo(wx + ww * i / m, wy); g.lineTo(wx + ww * i / m, wy + wh); g.stroke(); } }
  g.fillStyle = lin(g, 0, fy, 0, H, [[0, mix(wall, o.glow || '#6080c0', 0.3)], [1, mix(wall, '#000000', 0.6)]]); g.fillRect(0, fy, W, H - fy);
  if (view) { g.fillStyle = lin(g, 0, fy, 0, H, [[0, rgba(o.glow || '#80a0e0', 0.22)], [1, rgba(o.glow || '#80a0e0', 0)]]); poly(g, [[wx, fy], [wx + ww, fy], [wx + ww + 30, H], [wx - 30, H]], g.fillStyle); }
}
// a glowing holo / monitor panel (x, y, w, h); kind 'lines' | 'chart' | 'bars' | 'map' | 'blank'; col like '90,220,255'
export function screen(g, r, x, y, w, h, kind = 'lines', col = '90,220,255') {
  glow(g, x + w / 2, y + h / 2, Math.max(w, h) * 0.9, `rgba(${col},A)`, 0.22);
  g.fillStyle = `rgba(${col},0.14)`; g.fillRect(x, y, w, h); g.strokeStyle = `rgba(${col},0.8)`; g.lineWidth = 0.7; g.strokeRect(x, y, w, h);
  if (kind === 'lines') for (let yy = y + 3; yy < y + h - 2; yy += 3) { g.fillStyle = `rgba(${col},${0.35 + r() * 0.5})`; g.fillRect(x + 3, yy, (w - 6) * (0.3 + r() * 0.7), 1); }
  if (kind === 'bars') { const n = Math.max(3, Math.floor(w / 6)); for (let i = 0; i < n; i++) { const bh = (h - 6) * (0.2 + r() * 0.8); g.fillStyle = `rgba(${col},0.75)`; g.fillRect(x + 3 + i * (w - 6) / n, y + h - 3 - bh, (w - 6) / n - 1.5, bh); } }
  if (kind === 'chart') chart(g, r, x + 3, y + 3, w - 6, h - 6, `rgba(${col},0.95)`);
  if (kind === 'map') { for (let i = 0; i < 5; i++) blob(g, r, x + w * (0.2 + r() * 0.6), y + h * (0.25 + r() * 0.5), w * 0.12, h * 0.14, `rgba(${col},0.4)`, 0.4, 7); g.strokeStyle = `rgba(${col},0.3)`; g.lineWidth = 0.4; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x, y + h * i / 4); g.lineTo(x + w, y + h * i / 4); g.moveTo(x + w * i / 4, y); g.lineTo(x + w * i / 4, y + h); g.stroke(); } }
}
// a rising (trend > 0) or falling line chart inside (x, y, w, h)
export function chart(g, r, x, y, w, h, col = 'rgba(120,240,160,0.95)', trend = 1, n = 12) { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n, v = (trend > 0 ? t : 1 - t) * 0.75 + (r() - 0.5) * 0.28; pts.push([x + w * t, y + h - h * Math.max(0.04, Math.min(0.98, v + 0.1))]); } line(g, pts, col, 1.3); const l = pts[n]; disc(g, l[0], l[1], 1.8, '#ffffff'); }
// a desk / console silhouette with small lit keys along base y
export function consoleDesk(g, r, x, base, w, h = 12, col = '#1c2030', key = '120,220,255') { poly(g, [[x, base], [x + w * 0.06, base - h], [x + w * 0.94, base - h], [x + w, base]], lin(g, 0, base - h, 0, base, [[0, mix(col, '#8090c0', 0.3)], [1, col]])); for (let i = 0; i < w / 5; i++) if (r() < 0.6) { g.fillStyle = `rgba(${r() < 0.2 ? '255,170,80' : key},${0.5 + r() * 0.5})`; g.fillRect(x + w * 0.08 + i * 4.2, base - h + 2 + (i % 3) * 2.4, 2, 1); } }
// a coin / credit token, and a stack of them
export function coin(g, x, y, R, col = '#f0c040', ry = R * 0.4) { disc(g, x, y + R * 0.14, R, mix(col, '#000000', 0.5), ry); disc(g, x, y, R, col, ry); disc(g, x - R * 0.15, y - ry * 0.2, R * 0.6, mix(col, '#ffffff', 0.5, 0.6), ry * 0.5); }
export function coins(g, x, base, n = 5, R = 7, col = '#f0c040') { for (let i = 0; i < n; i++) coin(g, x + (i % 2 ? 0.6 : -0.4), base - i * R * 0.3, R, col); }
