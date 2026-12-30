// kit_space.js -- worlds, spacecraft and light effects for the per-card pictures. Import through kit.js.
import { W, H, srand, rgba, mix, lin, rad, glow, sphere, billow } from './kit_base.js';
import { poly, disc, line, blob } from './kit_land.js';

// internal: a private random stream that uses up exactly n values of the painter's stream (so a redrawn shape never
// shifts the random numbers the rest of a painter sees), and a position hash for shapes that take no r
const sub = (r, n) => { const s = r(); for (let i = 1; i < n; i++) r(); return srand(Math.floor(s * 1e6) + 1); };
const hash = (x, y, L) => srand(Math.floor(Math.abs(x * 7.31 + y * 13.7 + L * 3.3) * 10) + 1);
const TAU = Math.PI * 2;
// internal: an exhaust plume in local coordinates, leaving (x0, 0) toward -x; rgb like '255,170,80'
function plume(g, x0, len, hw, rgb, hot = '255,252,235') {
  if (!(len > 0)) return;
  glow(g, x0 - len * 0.12, 0, Math.max(hw * 3.2, len * 0.28), `rgba(${rgb},A)`, 0.7);
  for (const [k, l, c, a] of [[1.25, 1, rgb, 0.32], [0.8, 0.74, rgb, 0.6], [0.4, 0.5, hot, 0.92]]) {
    g.fillStyle = lin(g, x0, 0, x0 - len * l, 0, [[0, `rgba(${c},${a})`], [0.55, `rgba(${c},${a * 0.5})`], [1, `rgba(${c},0)`]]);
    g.beginPath(); g.moveTo(x0, -hw * k * 0.8); g.bezierCurveTo(x0 - len * l * 0.18, -hw * k * 1.5, x0 - len * l * 0.55, -hw * k * 0.5, x0 - len * l, 0);
    g.bezierCurveTo(x0 - len * l * 0.55, hw * k * 0.5, x0 - len * l * 0.18, hw * k * 1.5, x0, hw * k * 0.8); g.closePath(); g.fill();
  }
  if (len > 30 && hw > 2.2) for (let i = 1; i <= 3; i++) disc(g, x0 - len * 0.16 * i, 0, hw * 0.34 / i + 0.3, `rgba(${hot},${0.5 / i})`, hw * 0.5 / i + 0.3);
}
// internal: banded gas giant, drawn inside the sphere clip. Bands are latitude circles seen slightly from above
// (they bow with the globe), with wavy edges, streaks, ovals; spec {bands:[[width, colour]..], inc, axis, turb, spot}
function giant(g, q, x, y, R, sp) {
  const inc = sp.inc, big = R >= 14, N = big ? 22 : 10;
  g.save(); g.translate(x, y); g.rotate(sp.axis);
  const tot = sp.bands.reduce((s, b) => s + b[0], 0), lat = (v, lam, wob = 0) => { const c = Math.sqrt(Math.max(0, 1 - v * v)); return [R * c * Math.sin(lam), R * (v + inc * c * Math.cos(lam) + wob)]; };
  g.fillStyle = sp.bands[0][1]; g.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4);
  let v = -1; const edges = [];
  for (let i = 1; i < sp.bands.length; i++) {
    v += sp.bands[i - 1][0] * 2 / tot;
    const p1 = q() * 7, p2 = q() * 7, f1 = 3 + q() * 3, f2 = 7 + q() * 6, a = sp.turb * (0.006 + q() * 0.012) * (big ? 1 : 0.4), pts = [];
    for (let k = 0; k <= N; k++) { const lam = -Math.PI / 2 + Math.PI * k / N; pts.push(lat(v, lam, a * (Math.sin(lam * f1 + p1) + 0.5 * Math.sin(lam * f2 + p2)))); }
    const path = () => { g.beginPath(); g.moveTo(-R * 1.2, pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.lineTo(R * 1.2, pts[N][1]); };
    path(); g.lineTo(R * 1.2, R * 1.3); g.lineTo(-R * 1.2, R * 1.3); g.closePath(); g.fillStyle = sp.bands[i][1]; g.fill();
    path(); g.strokeStyle = mix(sp.bands[i - 1][1], sp.bands[i][1], 0.5, 0.75); g.lineWidth = Math.max(0.6, R * 0.022); g.stroke();
    edges.push([v, sp.bands[i - 1][1], sp.bands[i][1]]);
  }
  const arc = (v0, l0, l1, col, lw, wa = 0, ph = 0) => { g.beginPath(); for (let k = 0; k <= 10; k++) { const lam = l0 + (l1 - l0) * k / 10, p = lat(v0, lam, wa * Math.sin(lam * 5 + ph)); k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.stroke(); };
  if (big) {
    const n = Math.round(Math.min(90, 14 + R * 0.5) * sp.streak);
    for (let i = 0; i < n; i++) { const v0 = (q() * 2 - 1) * 0.94, l0 = (q() - 0.5) * 3.2, sp2 = 0.25 + q() * 0.9, lt = q() < 0.5; arc(v0, l0, l0 + sp2, lt ? `rgba(255,250,236,${0.07 + q() * 0.13})` : rgba(sp.dark, 0.07 + q() * 0.14), Math.max(0.5, R * (0.008 + q() * 0.022)), 0.006 * sp.turb, q() * 7); }
  }
  if (sp.spot) sp.spot(g, q, R, lat, arc, edges);
  g.restore();
}
const JUP = [[0.16, '#a48a70'], [0.1, '#c8aa84'], [0.08, '#98704c'], [0.14, '#e2cfae'], [0.06, '#b08258'], [0.16, '#ecdcbc'], [0.2, '#a4623a'], [0.22, '#f3e8d0'], [0.2, '#ae7044'], [0.16, '#ead8b6'], [0.08, '#a27852'], [0.14, '#dcc6a2'], [0.1, '#b89a78'], [0.2, '#9c866e']];
function jupSpot(g, q, R, lat, arc) {
  const big = R >= 14;
  // festoons: blue-grey hooks trailing from the north belt into the bright equatorial zone
  if (R >= 22) for (let i = 0; i < 7; i++) { const l0 = -1.5 + i * 0.44 + q() * 0.2, a = lat(-0.1, l0), b = lat(-0.02, l0 + 0.16), c = lat(0.03, l0 + 0.42); g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(b[0], b[1], c[0], c[1]); g.strokeStyle = 'rgba(96,110,140,0.42)'; g.lineWidth = Math.max(0.6, R * 0.022); g.lineCap = 'round'; g.stroke(); }
  // dark barges in the north belt, white ovals in the south
  if (R >= 30) { for (let i = 0; i < 4; i++) { const p = lat(-0.2 + q() * 0.06, -1.2 + i * 0.7 + q() * 0.3); disc(g, p[0], p[1], R * 0.035, 'rgba(96,48,26,0.55)', R * 0.014); } for (let i = 0; i < 5; i++) { const p = lat(0.52 + q() * 0.03, -1.3 + i * 0.6 + q() * 0.2); disc(g, p[0], p[1], R * 0.03, 'rgba(255,250,236,0.7)', R * 0.02); } }
  // the Great Red Spot in its hollow on the south belt's edge, with a turbulent wake behind it
  const c = lat(0.3, 0.34), rx = R * 0.2, ry = R * 0.105;
  if (big) { for (let i = 0; i < 5; i++) arc(0.2 + i * 0.03, -1.3, 0.05, `rgba(255,244,222,${0.2 - i * 0.02})`, Math.max(0.5, R * 0.012), 0.014, q() * 7); disc(g, c[0], c[1], rx * 1.28, 'rgba(240,226,198,0.5)', ry * 1.4); }
  g.fillStyle = rad(g, c[0] - rx * 0.2, c[1] - ry * 0.2, 0, c[0], c[1], rx, [[0, '#d8774a'], [0.6, '#bf5230'], [1, '#93381f']]); g.beginPath(); g.ellipse(c[0], c[1], rx, ry, 0, 0, 7); g.fill();
  if (R >= 26) { g.strokeStyle = 'rgba(255,214,170,0.4)'; g.lineWidth = Math.max(0.5, R * 0.012); for (const k of [0.72, 0.42]) { g.beginPath(); g.ellipse(c[0], c[1], rx * k, ry * k, 0, 0.6, 5.2); g.stroke(); } }
}
function gasSpot(g, q, R, lat, arc) {
  if (R < 14) return;
  const c = lat(0.28, -0.3); g.fillStyle = 'rgba(18,34,84,0.6)'; g.beginPath(); g.ellipse(c[0], c[1], R * 0.17, R * 0.085, 0, 0, 7); g.fill();
  for (let i = 0; i < 6; i++) { const l0 = (q() - 0.5) * 2.4; arc(0.4 + q() * 0.06 - (i % 2) * 0.62, l0, l0 + 0.2 + q() * 0.4, 'rgba(255,255,255,0.6)', Math.max(0.6, R * 0.02), 0.01, q() * 7); }
}
function titanHood(g, q, R) { g.fillStyle = lin(g, 0, -R, 0, R, [[0, 'rgba(120,56,20,0.55)'], [0.22, 'rgba(120,56,20,0)'], [0.8, 'rgba(255,214,130,0)'], [1, 'rgba(255,214,130,0.3)']]); g.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4); }
// internal: Venus -- a cream-yellow cloud deck with the sideways-Y / chevron streaks of the upper clouds
function venusClouds(g, q, x, y, R) {
  g.save(); g.translate(x, y); g.rotate(-0.18 + (q() - 0.5) * 0.24);
  g.fillStyle = rad(g, -R * 0.1, 0, R * 0.1, 0, 0, R * 1.05, [[0, '#f6e8b4'], [0.6, '#eed590'], [1, '#dcb566']]); g.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4);
  const lonV = -0.75 + q() * 0.3, P = (lon, la) => [R * Math.cos(la) * Math.sin(lon), R * Math.sin(la)];
  // one flow line of the Y: starts on the equator at the vertex and sweeps poleward and downstream; s = +1 south, -1 north
  const flow = (s, off, t0, t1, col, lw, ph = 0, wa = 0) => {
    const pts = [];
    for (let k = 0; k <= 24; k++) { const t = t0 + (t1 - t0) * k / 24, v = 0.03 + 1.12 * (1 - Math.exp(-2.1 * Math.max(0, t))) + off * 0.16 + wa * Math.sin(t * 6 + ph), la = s * 1.42 * Math.tanh(0.5 * (v + Math.sqrt(v * v + 0.012)) / 1.15), lon = lonV - off * 0.55 + 2.5 * t; if (Math.abs(lon) <= 1.56) pts.push(P(lon, la)); }
    if (pts.length < 3) return;
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
  };
  const dk = (a) => `rgba(176,124,48,${a})`, lt = (a) => `rgba(255,248,222,${a})`;
  // bright polar collars and slightly dusky caps
  for (const s of [-1, 1]) { g.beginPath(); for (let k = 0; k <= 12; k++) { const p = P(-1.5 + 3 * k / 12, s * 1.08); k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.strokeStyle = lt(0.4); g.lineWidth = R * 0.13; g.stroke(); disc(g, 0, s * R * 0.99, R * 0.5, 'rgba(196,150,80,0.28)', R * 0.1); }
  // the dark equatorial stem reaching back to the limb, then the two great arms (wide and soft, then tighter)
  for (const [w, a] of [[0.2, 0.1], [0.11, 0.13], [0.06, 0.09]]) { g.beginPath(); const a0 = P(-1.56, 0.02), a1 = P(lonV + 0.1, 0.03); g.moveTo(a0[0], a0[1]); g.lineTo(a1[0], a1[1]); g.strokeStyle = dk(a); g.lineWidth = R * w; g.lineCap = 'round'; g.stroke(); }
  for (const s of [-1, 1]) for (const [off, w, a] of [[0, 0.24, 0.13], [0, 0.15, 0.17], [0, 0.08, 0.15], [0.9, 0.12, 0.11], [0.9, 0.05, 0.14], [-1.1, 0.11, 0.1], [-1.1, 0.045, 0.13], [1.9, 0.08, 0.1], [-2.1, 0.08, 0.09]]) flow(s, off, 0, 1.15, dk(a), R * w);
  for (const s of [-1, 1]) for (const [off, w, a] of [[0.45, 0.07, 0.22], [-0.55, 0.06, 0.2], [1.4, 0.06, 0.18], [-1.7, 0.08, 0.16]]) flow(s, off, 0.03, 1.1, lt(a), R * w);
  // pale mottled convection inside the fork of the Y
  for (let i = 0; i < 9; i++) { const p = P(lonV + 0.3 + q() * 1.5, (q() - 0.5) * 0.3); disc(g, p[0], p[1], R * (0.05 + q() * 0.08), lt(0.1), R * (0.025 + q() * 0.03)); }
  // fine streaks following the same flow
  const n = R < 16 ? 0 : Math.round(Math.min(150, 16 + R * 0.5));
  for (let i = 0; i < n; i++) { const t0 = q() * 0.9, off = -2.6 + q() * 5.4; const sg = q() < 0.5 ? -1 : 1, t1 = t0 + 0.3 + q() * 0.6, c = q() < 0.55, a = c ? 0.07 + q() * 0.1 : 0.09 + q() * 0.12, w = Math.max(0.45, R * (0.005 + q() * 0.012)), ph = q() * 7; flow(sg, off, t0, t1, c ? dk(a) : lt(a), w, ph, 0.05); flow(sg, off, t0 + (t1 - t0) * 0.25, t1 - (t1 - t0) * 0.25, c ? dk(a) : lt(a), w * 2, ph, 0.05); }
  // a curl of cloud around each pole
  if (R >= 26) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); for (let k = 0; k <= 14; k++) { const p = P(-1.4 + 2.6 * k / 14 + i * 0.1, s * (1.2 + i * 0.07 - 0.1 * k / 14)); k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.strokeStyle = i % 2 ? lt(0.22) : dk(0.16); g.lineWidth = R * 0.022; g.stroke(); }
  g.restore();
}
// a world at (x, y) radius R. kind: mars | earth | moon | jupiter | saturn | venus | titan | europa | io | ganymede |
// callisto | ceres | luna | ice | gas. o: {light:[x,y], ring:true, ringCol, tilt, night} (saturn has a ring by default);
// banded worlds also take o.axis (tilt of the bands, radians; ringed worlds follow the ring) and o.inc (how much the bands bow)
export function planet(g, r, x, y, R, kind = 'mars', o = {}) {
  const spots = (base, cols, n = 14, s = 0.3) => (gg) => { gg.fillStyle = base; gg.fillRect(x - R, y - R, R * 2, R * 2); for (let i = 0; i < n; i++) blob(gg, r, x + (r() - 0.5) * R * 1.8, y + (r() - 0.5) * R * 1.8, R * s * (0.3 + r()), R * s * (0.2 + r() * 0.6), cols[i % cols.length], 0.35, 7); };
  const ring = o.ring ?? kind === 'saturn', tilt = o.tilt ?? -0.3;
  const soft = (q, cols, n) => { const b = []; for (let i = 0; i < n; i++) b.push([0.6 + q() * 0.9, cols[(i + (q() < 0.25 ? 1 : 0)) % cols.length]]); return b; };
  const banded = (n, mk) => (gg) => { const q = sub(r, 11 * n), sp = mk(q); sp.axis = o.axis ?? (ring ? tilt : sp.axis); sp.inc = o.inc ?? (ring ? 0.24 : 0.16); giant(gg, q, x, y, R, sp);
    if (ring) { gg.strokeStyle = 'rgba(20,14,6,0.3)'; gg.lineWidth = R * 0.1; gg.beginPath(); gg.ellipse(x, y, R * 1.22, R * 1.22 * 0.24, tilt, Math.PI, TAU); gg.stroke(); } };
  const P = {
    mars: [spots('#b5532f', ['rgba(120,50,30,0.6)', 'rgba(214,130,80,0.5)', 'rgba(90,40,30,0.5)']), { atm: '#ffb080' }],
    earth: [(gg) => { spots('#1f5aa0', ['rgba(60,130,70,0.9)', 'rgba(150,130,80,0.8)', 'rgba(40,110,60,0.9)'], 9, 0.4)(gg); for (let i = 0; i < 12; i++) { gg.fillStyle = 'rgba(255,255,255,0.5)'; gg.beginPath(); gg.ellipse(x + (r() - 0.5) * R * 2, y + (r() - 0.5) * R * 2, R * (0.15 + r() * 0.3), R * 0.04, r() - 0.5, 0, 7); gg.fill(); } }, { atm: '#7ab8ff' }],
    moon: [spots('#9a9aa0', ['rgba(70,70,78,0.55)', 'rgba(200,200,205,0.4)'], 18, 0.2), {}],
    luna: [spots('#9a9aa0', ['rgba(70,70,78,0.55)', 'rgba(200,200,205,0.4)'], 18, 0.2), {}],
    jupiter: [banded(11, () => ({ bands: JUP, axis: -0.08, turb: 1.5, streak: 1, dark: '#7a4a2a', spot: jupSpot })), { atm: '#ffd8a8' }],
    saturn: [banded(9, (q) => ({ bands: [[1.3, '#bfa978'], ...soft(q, ['#d9c594', '#eadcb2', '#d2b982', '#f0e4c0', '#e0cc9c'], 9), [1.2, '#c2ae84']], axis: -0.3, turb: 0.5, streak: 0.5, dark: '#8a6a3a' })), { atm: '#ffe8b0' }],
    gas: [banded(9, (q) => ({ bands: [[1.2, '#2c4c8c'], ...soft(q, ['#3f72b0', '#6a9ccc', '#345c9c', '#8ab6dc', '#4a80bc'], 8), [1.2, '#2a4684']], axis: 0.1, turb: 1, streak: 0.8, dark: '#1a2c64', spot: gasSpot })), { atm: '#9cc8ff' }],
    venus: [(gg) => venusClouds(gg, sub(r, 77), x, y, R), { atm: '#ffe9a0' }],
    titan: [banded(5, (q) => ({ bands: soft(q, ['#d48e34', '#dc9a3c', '#cc842e', '#e0a244'], 7), axis: -0.12, turb: 0.6, streak: 0.5, dark: '#8a4a14', spot: titanHood })), { atm: '#ffb040' }],
    europa: [(gg) => { gg.fillStyle = '#d8dcd8'; gg.fillRect(x - R, y - R, R * 2, R * 2); gg.strokeStyle = 'rgba(150,80,50,0.55)'; gg.lineWidth = Math.max(0.5, R * 0.02); for (let i = 0; i < 14; i++) { gg.beginPath(); gg.moveTo(x + (r() - 0.5) * R * 2, y + (r() - 0.5) * R * 2); gg.quadraticCurveTo(x + (r() - 0.5) * R * 2, y + (r() - 0.5) * R * 2, x + (r() - 0.5) * R * 2, y + (r() - 0.5) * R * 2); gg.stroke(); } }, {}],
    io: [spots('#e0c040', ['rgba(200,90,30,0.7)', 'rgba(250,240,200,0.6)', 'rgba(80,50,30,0.6)'], 16, 0.22), {}],
    ganymede: [spots('#8a8478', ['rgba(60,56,50,0.6)', 'rgba(220,220,215,0.5)'], 16, 0.3), {}],
    callisto: [spots('#5a5048', ['rgba(30,28,26,0.6)', 'rgba(230,225,215,0.55)'], 26, 0.1), {}],
    ceres: [spots('#7a7670', ['rgba(40,40,40,0.6)', 'rgba(240,240,240,0.7)'], 14, 0.16), {}],
    ice: [spots('#bcd8ea', ['rgba(255,255,255,0.7)', 'rgba(90,140,190,0.5)'], 14, 0.3), { atm: '#cfe8ff' }],
  };
  const [paint, d] = P[kind] || P.mars;
  // rings: faint inner ring, broad bright ring, a dark division, outer ring and a thin outermost ringlet
  const ringArc = (a0, a1) => { for (const [k, al, lw] of [[1.4, 0.2, 0.1], [1.6, 0.58, 0.2], [1.73, 0.38, 0.05], [1.9, 0.44, 0.15], [2.09, 0.22, 0.03]]) { g.strokeStyle = rgba(o.ringCol || '#e8d8b0', al); g.lineWidth = R * lw; g.beginPath(); g.ellipse(x, y, R * k, R * k * 0.24, tilt, a0, a1); g.stroke(); }
    if (R >= 16) { g.strokeStyle = 'rgba(255,250,235,0.3)'; g.lineWidth = Math.max(0.4, R * 0.012); for (const k of [1.53, 1.66, 1.86, 1.95]) { g.beginPath(); g.ellipse(x, y, R * k, R * k * 0.24, tilt, a0, a1); g.stroke(); } } };
  if (ring) ringArc(Math.PI, TAU);
  sphere(g, x, y, R, paint, { ...d, ...o });
  if (ring) ringArc(0, Math.PI);
}
// an irregular asteroid: a faceted, cratered rock lit from o.light (default upper left); o.glow adds a heated leading
// side, o.ice makes it pale
export function asteroid(g, r, x, y, s, o = {}) {
  const q = sub(r, 41), col = o.col || (o.ice ? '#b8d0e0' : '#6a5a50'), shade = o.ice ? '#10203c' : '#000000';
  const L = o.light || [-0.62, -0.55], ln = Math.hypot(L[0], L[1]) || 1, lx = L[0] / ln, ly = L[1] / ln;
  const n = s < 7 ? 8 : 12, p1 = q() * 7, p2 = q() * 7, out = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU + (q() - 0.5) * 0.25, k = 0.86 + 0.11 * Math.sin(2 * a + p1) + 0.07 * Math.sin(3 * a + p2) + (q() - 0.5) * 0.2; out.push([x + Math.cos(a) * s * k, y + Math.sin(a) * s * 0.8 * k]); }
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const outline = () => { g.beginPath(); for (let i = 0; i < n; i++) { const p = out[i], a = lerp(out[(i + n - 1) % n], p, 0.7), b = lerp(p, out[(i + 1) % n], 0.3); i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1]); g.quadraticCurveTo(p[0], p[1], b[0], b[1]); } g.closePath(); };
  const tone = (v) => v >= 0 ? mix(col, o.ice ? '#ffffff' : '#f4e6d2', Math.min(0.6, v * 0.6)) : mix(col, shade, Math.min(0.78, -v * 0.85));
  g.save(); outline(); g.fillStyle = tone(-0.35); g.fill(); g.clip();
  if (s >= 7) {
    const m = n / 2, inn = [], c = [x + (q() - 0.5) * s * 0.2, y + (q() - 0.5) * s * 0.16];
    for (let j = 0; j < m; j++) { const a = (j + 0.5) / m * TAU + (q() - 0.5) * 0.4, k = 0.4 + q() * 0.16; inn.push([x + Math.cos(a) * s * k, y + Math.sin(a) * s * 0.8 * k]); }
    const tri = (a, b, cc) => { const mx = (a[0] + b[0] + cc[0]) / 3 - x, my = ((a[1] + b[1] + cc[1]) / 3 - y) / 0.8, dd = Math.min(0.96, Math.hypot(mx, my) / s), nx = mx / s, ny = my / s, nz = Math.sqrt(1 - dd * dd); const v = (nx * lx + ny * ly) * 1.15 + nz * 0.25 - 0.12 + (q() - 0.5) * 0.3; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(cc[0], cc[1]); g.closePath(); g.fillStyle = g.strokeStyle = tone(v); g.lineWidth = 0.6; g.lineJoin = 'round'; g.fill(); g.stroke(); };
    for (let j = 0; j < m; j++) { const a = out[(2 * j) % n], b = out[(2 * j + 1) % n], cc = out[(2 * j + 2) % n], i0 = inn[j], i1 = inn[(j + 1) % m]; tri(a, b, i0); tri(b, cc, i0); tri(i0, cc, i1); tri(i0, i1, c); }
  }
  g.fillStyle = lin(g, x + lx * s, y + ly * s * 0.8, x - lx * s, y - ly * s * 0.8, [[0, mix(col, '#ffffff', 0.7, 0.22)], [0.4, 'rgba(0,0,0,0)'], [0.75, rgba(shade, 0.4)], [1, rgba(shade, 0.72)]]); g.fillRect(x - s * 1.3, y - s * 1.3, s * 2.6, s * 2.6);
  // craters: a shadowed wall on the lit side, a bright rim on the far side
  const nc = s < 7 ? 0 : s < 14 ? 2 : s < 30 ? 4 : 7, la = Math.atan2(ly, lx);
  for (let i = 0; i < nc; i++) { const a = q() * TAU, d = Math.sqrt(q()) * 0.62, cx = x + Math.cos(a) * s * d, cy = y + Math.sin(a) * s * 0.8 * d, cr = s * (0.06 + q() * 0.1) * (i ? 1 : 1.5), sq = 0.6 + 0.3 * (1 - d);
    disc(g, cx, cy, cr, rgba(shade, 0.22), cr * sq); disc(g, cx + lx * cr * 0.28, cy + ly * cr * 0.28 * sq, cr * 0.74, rgba(shade, 0.42), cr * 0.74 * sq);
    g.strokeStyle = mix(col, '#ffffff', 0.55, 0.42); g.lineWidth = Math.max(0.4, cr * 0.13); g.beginPath(); g.ellipse(cx, cy, cr, cr * sq, 0, la + Math.PI - 1.2, la + Math.PI + 1.2); g.stroke(); }
  for (let i = 0; i < (s >= 30 ? 26 : 0); i++) { const a = q() * TAU, d = Math.sqrt(q()) * 0.9; disc(g, x + Math.cos(a) * s * d, y + Math.sin(a) * s * 0.8 * d, s * (0.008 + q() * 0.014), q() < 0.5 ? rgba(shade, 0.3) : mix(col, '#ffffff', 0.5, 0.3)); }
  if (o.ice && s >= 9) { g.strokeStyle = 'rgba(240,250,255,0.55)'; g.lineWidth = Math.max(0.5, s * 0.018); for (let i = 0; i < 3; i++) { const a = q() * TAU; g.beginPath(); g.moveTo(x + Math.cos(a) * s * 0.7, y + Math.sin(a) * s * 0.5); g.quadraticCurveTo(x + (q() - 0.5) * s * 0.5, y + (q() - 0.5) * s * 0.4, x - Math.cos(a + 0.6) * s * 0.6, y - Math.sin(a + 0.6) * s * 0.45); g.stroke(); } }
  // a thin bright edge on the lit side
  outline(); g.strokeStyle = lin(g, x + lx * s, y + ly * s * 0.8, x - lx * s * 0.2, y - ly * s * 0.2, [[0, mix(col, '#ffffff', 0.75, 0.75)], [1, mix(col, '#ffffff', 0.75, 0)]]); g.lineWidth = Math.max(0.8, s * 0.05); g.stroke();
  g.restore();
  if (o.glow) glow(g, x + s * (o.gx ?? 0.7), y + s * (o.gy ?? 0.5), s * 1.6, 'rgba(255,150,60,A)', 0.7);
}
// a comet / falling body: head at (x, y), tail streaming back along angle a (radians), length L
export function comet(g, r, x, y, L, a = -0.6, col = '190,230,255', s = 4) {
  g.save(); g.translate(x, y); g.rotate(a + Math.PI);
  for (const [w, al] of [[s * 5, 0.12], [s * 2.6, 0.25], [s, 0.6]]) { g.fillStyle = lin(g, 0, 0, L, 0, [[0, `rgba(${col},${al})`], [1, `rgba(${col},0)`]]); g.beginPath(); g.moveTo(0, -w / 2); g.quadraticCurveTo(L * 0.5, -w * 0.9, L, (r() - 0.5) * w); g.quadraticCurveTo(L * 0.5, w * 0.9, 0, w / 2); g.fill(); }
  g.restore(); glow(g, x, y, s * 5, `rgba(${col},A)`, 0.9); disc(g, x, y, s * 0.7, '#ffffff');
}
// a rocket standing or flying: nose toward angle a (-PI/2 = up), length L; o: {col, fin, stripe, flame: length of exhaust}
export function rocket(g, r, x, y, L, a = -Math.PI / 2, o = {}) {
  const col = o.col || '#e4e6ea', fin = o.fin || '#b03a2a', w = L * 0.16, hw = w / 2, big = L >= 50;
  g.save(); g.translate(x, y); g.rotate(a);
  if (o.flame) plume(g, -L * 0.49, o.flame, w * 0.5, '255,150,60');
  // swept tail fins behind the hull (the lit one lighter), then the engine bell
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-L * 0.17, s * hw * 0.8); g.bezierCurveTo(-L * 0.28, s * w * 0.62, -L * 0.38, s * w * 1.22, -L * 0.5, s * w * 1.3); g.lineTo(-L * 0.5, s * w * 0.98); g.quadraticCurveTo(-L * 0.455, s * w * 0.8, -L * 0.44, s * hw * 0.8); g.closePath(); g.fillStyle = s < 0 ? mix(fin, '#ffffff', 0.18) : mix(fin, '#000000', 0.35); g.fill(); if (big) { g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.5; g.stroke(); } }
  g.fillStyle = lin(g, 0, -w * 0.4, 0, w * 0.4, [[0, '#7a7e88'], [0.4, '#3a3e48'], [1, '#14161c']]); g.beginPath(); g.moveTo(-L * 0.45, -w * 0.26); g.quadraticCurveTo(-L * 0.48, -w * 0.3, -L * 0.5, -w * 0.4); g.lineTo(-L * 0.5, w * 0.4); g.quadraticCurveTo(-L * 0.48, w * 0.3, -L * 0.45, w * 0.26); g.closePath(); g.fill();
  // the hull: boat tail, straight tank section, ogive nose
  const hull = () => { g.beginPath(); g.moveTo(-L * 0.46, -w * 0.34); g.quadraticCurveTo(-L * 0.43, -hw, -L * 0.37, -hw); g.lineTo(L * 0.12, -hw); g.bezierCurveTo(L * 0.3, -hw, L * 0.44, -w * 0.26, L * 0.5, 0); g.bezierCurveTo(L * 0.44, w * 0.26, L * 0.3, hw, L * 0.12, hw); g.lineTo(-L * 0.37, hw); g.quadraticCurveTo(-L * 0.43, hw, -L * 0.46, w * 0.34); g.closePath(); };
  g.save(); hull(); g.fillStyle = col; g.fill(); g.clip();
  g.fillStyle = fin; g.fillRect(L * 0.37, -w, L * 0.2, w * 2);                                              // nose cap
  g.fillStyle = o.stripe || '#30343e'; g.fillRect(L * 0.05, -hw, L * 0.03, w);
  if (big) { g.fillRect(-L * 0.36, -hw, L * 0.018, w); g.fillStyle = 'rgba(0,0,0,0.2)'; for (const k of [-0.2, -0.08, 0.17, 0.3]) g.fillRect(L * k, -hw, Math.max(0.5, L * 0.005), w); }
  g.fillStyle = lin(g, 0, -hw, 0, hw, [[0, 'rgba(255,255,255,0.3)'], [0.2, 'rgba(255,255,255,0.5)'], [0.4, 'rgba(255,255,255,0)'], [0.62, 'rgba(0,0,0,0.2)'], [1, 'rgba(0,0,0,0.62)']]); g.fillRect(-L * 0.5, -hw, L, w);
  g.restore();
  // the near fin seen edge-on, and the porthole
  g.fillStyle = mix(fin, '#000000', 0.12); g.beginPath(); g.moveTo(-L * 0.2, 0); g.quadraticCurveTo(-L * 0.36, -w * 0.12, -L * 0.5, -w * 0.07); g.lineTo(-L * 0.5, w * 0.07); g.quadraticCurveTo(-L * 0.36, w * 0.12, -L * 0.2, 0); g.fill();
  if (L >= 26) disc(g, L * 0.24, 0, w * 0.27, 'rgba(40,46,60,0.9)'); disc(g, L * 0.24, 0, w * 0.2, 'rgba(120,200,255,0.92)'); if (big) disc(g, L * 0.24 + w * 0.06, -w * 0.07, w * 0.07, 'rgba(255,255,255,0.8)');
  g.restore();
}
// a deep-space ship seen side-on: a truss hull with hab drum, tanks, radiators and engines; nose toward +x * dir.
// o: {col, dir, rot, flame:false, flameCol, rad:false, dish:false}
export function ship(g, r, x, y, L, o = {}) {
  const col = o.col || '#c8ccd4', d = o.dir ?? 1, hgt = L * 0.14, fc = o.flameCol || '140,200,255', big = L >= 56, mid = L >= 34;
  const lite = mix(col, '#ffffff', 0.5), dark = mix(col, '#000000', 0.62), lw = Math.max(0.4, L * 0.006);
  g.save(); g.translate(x, y); g.rotate(o.rot ?? 0); g.scale(d, 1);
  if (o.flame !== false) plume(g, -L * 0.49, L * 0.5, hgt * 0.36, fc);
  const body = lin(g, 0, -hgt * 0.62, 0, hgt * 0.62, [[0, lite], [0.3, col], [0.62, mix(col, '#000000', 0.25)], [1, dark]]);
  // radiators: two swept glowing panels, drawn first so the hull overlaps their roots
  if (o.rad !== false) for (const s of [-1, 1]) { const rp = () => { g.beginPath(); g.moveTo(-L * 0.2, s * hgt * 0.2); g.quadraticCurveTo(-L * 0.25, s * hgt * 0.9, -L * 0.3, s * hgt * 1.5); g.lineTo(-L * 0.16, s * hgt * 1.5); g.quadraticCurveTo(-L * 0.07, s * hgt * 0.9, -L * 0.035, s * hgt * 0.2); g.closePath(); };
    rp(); g.fillStyle = lin(g, 0, s * hgt * 0.2, 0, s * hgt * 1.5, [[0, s < 0 ? 'rgba(250,160,84,0.96)' : 'rgba(206,112,58,0.96)'], [0.4, s < 0 ? 'rgba(176,84,54,0.94)' : 'rgba(128,62,46,0.94)'], [1, s < 0 ? 'rgba(96,52,54,0.92)' : 'rgba(66,38,44,0.92)']]); g.fill();
    if (mid) { g.save(); rp(); g.clip(); g.strokeStyle = 'rgba(255,190,130,0.35)'; g.lineWidth = lw; for (let i = 1; i < 6; i++) { const yy = s * hgt * (0.2 + 1.3 * i / 6); g.beginPath(); g.moveTo(-L * 0.32, yy); g.lineTo(-L * 0.02, yy); g.stroke(); } g.restore();
      g.strokeStyle = 'rgba(255,214,170,0.55)'; g.lineWidth = lw; g.beginPath(); g.moveTo(-L * 0.035, s * hgt * 0.2); g.quadraticCurveTo(-L * 0.07, s * hgt * 0.9, -L * 0.16, s * hgt * 1.5); g.lineTo(-L * 0.3, s * hgt * 1.5); g.stroke(); } }
  // spine: an open lattice truss when large, a plain keel when small
  if (big) { g.strokeStyle = '#555a68'; g.lineWidth = Math.max(0.6, hgt * 0.07); g.lineJoin = 'round'; g.beginPath(); const n = 14; for (let i = 0; i <= n; i++) { const px = -L * 0.38 + L * 0.68 * i / n; g[i ? 'lineTo' : 'moveTo'](px, (i % 2 ? 1 : -1) * hgt * 0.17); } g.stroke(); g.strokeStyle = '#8a90a0'; g.beginPath(); g.moveTo(-L * 0.38, -hgt * 0.18); g.lineTo(L * 0.3, -hgt * 0.18); g.stroke(); g.strokeStyle = '#3a3e4a'; g.beginPath(); g.moveTo(-L * 0.38, hgt * 0.18); g.lineTo(L * 0.3, hgt * 0.18); g.stroke(); }
  else { g.fillStyle = '#4a4e5a'; g.fillRect(-L * 0.4, -hgt * 0.14, L * 0.72, hgt * 0.28); }
  // engine: thrust frame and a flared bell with a hot throat
  g.fillStyle = lin(g, 0, -hgt * 0.5, 0, hgt * 0.5, [[0, '#9aa0ac'], [0.45, '#565a66'], [1, '#1c1e26']]);
  g.beginPath(); g.moveTo(-L * 0.345, -hgt * 0.2); g.bezierCurveTo(-L * 0.4, -hgt * 0.22, -L * 0.46, -hgt * 0.36, -L * 0.5, -hgt * 0.52); g.lineTo(-L * 0.5, hgt * 0.52); g.bezierCurveTo(-L * 0.46, hgt * 0.36, -L * 0.4, hgt * 0.22, -L * 0.345, hgt * 0.2); g.closePath(); g.fill();
  if (o.flame !== false) disc(g, -L * 0.497, 0, Math.max(0.5, L * 0.008), `rgba(${fc},0.9)`, hgt * 0.42);
  g.fillStyle = body; g.beginPath(); g.roundRect(-L * 0.365, -hgt * 0.44, L * 0.03, hgt * 0.88, L * 0.006); g.fill();
  // propellant tanks: shaded spheres with a strap
  for (const k of [-0.24, -0.1]) { g.fillStyle = rad(g, L * k - L * 0.02, -hgt * 0.24, 0, L * k, 0, L * 0.075, [[0, lite], [0.45, col], [1, dark]]); g.beginPath(); g.ellipse(L * k, 0, L * 0.066, hgt * 0.56, 0, 0, 7); g.fill(); if (mid) { g.strokeStyle = 'rgba(30,34,44,0.5)'; g.lineWidth = lw * 1.4; g.beginPath(); g.moveTo(L * k, -hgt * 0.56); g.lineTo(L * k, hgt * 0.56); g.stroke(); } }
  // hab drum with lit windows; when large, the edge-on spin ring around it
  g.fillStyle = body; g.beginPath(); g.roundRect(L * 0.08, -hgt * 0.6, L * 0.2, hgt * 1.2, hgt * 0.22); g.fill();
  if (mid) { g.strokeStyle = 'rgba(20,24,34,0.35)'; g.lineWidth = lw; for (const k of [0.115, 0.245]) { g.beginPath(); g.moveTo(L * k, -hgt * 0.6); g.lineTo(L * k, hgt * 0.6); g.stroke(); } }
  if (big) { g.fillStyle = lin(g, 0, -hgt * 0.78, 0, hgt * 0.78, [[0, lite], [0.5, mix(col, '#000000', 0.3)], [1, dark]]); g.beginPath(); g.roundRect(L * 0.165, -hgt * 0.78, L * 0.035, hgt * 1.56, L * 0.012); g.fill(); }
  g.fillStyle = 'rgba(255,214,150,0.95)'; for (let i = 0; i < 4; i++) if (!(big && i === 2)) g.fillRect(L * (0.1 + i * 0.045), -hgt * 0.22, L * 0.02, hgt * 0.15);
  if (big) { g.fillStyle = 'rgba(255,190,120,0.6)'; for (let i = 0; i < 4; i++) if (i !== 2) g.fillRect(L * (0.1 + i * 0.045), hgt * 0.16, L * 0.02, hgt * 0.12); }
  // neck and command module: a tapered, round-nosed capsule with cockpit glass and a docking probe
  g.fillStyle = '#4a4e5a'; g.fillRect(L * 0.275, -hgt * 0.22, L * 0.04, hgt * 0.44);
  g.fillStyle = body; g.beginPath(); g.moveTo(L * 0.3, -hgt * 0.36); g.quadraticCurveTo(L * 0.31, -hgt * 0.44, L * 0.335, -hgt * 0.43); g.bezierCurveTo(L * 0.41, -hgt * 0.38, L * 0.475, -hgt * 0.26, L * 0.495, -hgt * 0.06); g.quadraticCurveTo(L * 0.502, 0, L * 0.495, hgt * 0.06); g.bezierCurveTo(L * 0.475, hgt * 0.26, L * 0.41, hgt * 0.38, L * 0.335, hgt * 0.43); g.quadraticCurveTo(L * 0.31, hgt * 0.44, L * 0.3, hgt * 0.36); g.closePath(); g.fill();
  if (L >= 26) { g.fillStyle = 'rgba(40,70,110,0.95)'; g.beginPath(); g.moveTo(L * 0.405, -hgt * 0.33); g.quadraticCurveTo(L * 0.455, -hgt * 0.24, L * 0.478, -hgt * 0.1); g.lineTo(L * 0.44, -hgt * 0.08); g.quadraticCurveTo(L * 0.42, -hgt * 0.18, L * 0.395, -hgt * 0.2); g.closePath(); g.fill(); if (big) { g.strokeStyle = 'rgba(190,230,255,0.8)'; g.lineWidth = lw; g.beginPath(); g.moveTo(L * 0.412, -hgt * 0.29); g.quadraticCurveTo(L * 0.45, -hgt * 0.22, L * 0.468, -hgt * 0.12); g.stroke(); } }
  if (mid) { g.strokeStyle = 'rgba(20,24,34,0.35)'; g.lineWidth = lw; g.beginPath(); g.moveTo(L * 0.36, -hgt * 0.41); g.lineTo(L * 0.36, hgt * 0.41); g.stroke(); }
  // a comms dish on the hab roof, running lights
  if (o.dish !== false && L >= 44) { g.strokeStyle = '#8a90a0'; g.lineWidth = lw * 1.3; g.beginPath(); g.moveTo(L * 0.215, -hgt * 0.6); g.lineTo(L * 0.215, -hgt * 0.92); g.stroke(); g.fillStyle = lin(g, 0, -hgt * 1.2, 0, -hgt * 0.85, [[0, '#f4f6f8'], [1, '#8a90a0']]); g.beginPath(); g.moveTo(L * 0.18, -hgt * 1.18); g.quadraticCurveTo(L * 0.2, -hgt * 0.8, L * 0.255, -hgt * 0.98); g.closePath(); g.fill(); }
  if (mid) { disc(g, -L * 0.35, -hgt * 0.46, Math.max(0.5, L * 0.008), 'rgba(255,80,60,0.95)'); disc(g, L * 0.3, hgt * 0.4, Math.max(0.5, L * 0.007), 'rgba(140,255,170,0.9)'); }
  g.restore();
}
// a winged shuttle / spaceplane, nose toward angle a. o: {flame: length, flip: true/false to force which side the
// tail fin is on (default: kept upward when flying leftward)}
export function shuttle(g, x, y, L, a = 0, col = '#e8eaee', o = {}) {
  const big = L >= 50, mid = L >= 30, lw = Math.max(0.4, L * 0.006);
  g.save(); g.translate(x, y); g.rotate(a); if (o.flip ?? Math.cos(a) < -0.3) g.scale(1, -1);
  if (o.flame) plume(g, -L * 0.5, o.flame, L * 0.05, '255,180,90');
  // tail fin with rudder
  g.fillStyle = lin(g, -L * 0.5, 0, -L * 0.14, 0, [[0, mix(col, '#000000', 0.42)], [1, mix(col, '#000000', 0.2)]]); g.beginPath(); g.moveTo(-L * 0.12, -L * 0.07); g.quadraticCurveTo(-L * 0.3, -L * 0.1, -L * 0.4, -L * 0.28); g.lineTo(-L * 0.485, -L * 0.28); g.lineTo(-L * 0.455, -L * 0.06); g.closePath(); g.fill();
  if (mid) { g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = lw; g.beginPath(); g.moveTo(-L * 0.43, -L * 0.27); g.lineTo(-L * 0.405, -L * 0.08); g.stroke(); }
  // engine bells
  if (mid) for (const k of [-0.035, 0.04]) { g.fillStyle = '#2a2c34'; g.beginPath(); g.moveTo(-L * 0.49, L * (k - 0.022)); g.lineTo(-L * 0.53, L * (k - 0.034)); g.lineTo(-L * 0.53, L * (k + 0.034)); g.lineTo(-L * 0.49, L * (k + 0.022)); g.closePath(); g.fill(); }
  // fuselage: light upper hull, dark heat-shield belly and nose tip
  const hull = () => { g.beginPath(); g.moveTo(-L * 0.5, -L * 0.066); g.quadraticCurveTo(-L * 0.42, -L * 0.1, -L * 0.33, -L * 0.08); g.lineTo(L * 0.2, -L * 0.08); g.bezierCurveTo(L * 0.34, -L * 0.08, L * 0.46, -L * 0.045, L * 0.5, L * 0.022); g.bezierCurveTo(L * 0.47, L * 0.07, L * 0.38, L * 0.09, L * 0.3, L * 0.09); g.lineTo(-L * 0.46, L * 0.09); g.quadraticCurveTo(-L * 0.5, L * 0.085, -L * 0.5, L * 0.04); g.closePath(); };
  g.save(); hull(); g.fillStyle = lin(g, 0, -L * 0.09, 0, L * 0.09, [[0, mix(col, '#ffffff', 0.5)], [0.35, col], [0.7, mix(col, '#000000', 0.22)], [1, mix(col, '#000000', 0.4)]]); g.fill(); g.clip();
  g.fillStyle = '#2c2e38'; g.beginPath(); g.moveTo(-L * 0.52, L * 0.055); g.lineTo(L * 0.3, L * 0.055); g.quadraticCurveTo(L * 0.42, L * 0.05, L * 0.47, -L * 0.03); g.lineTo(L * 0.55, -L * 0.03); g.lineTo(L * 0.55, L * 0.12); g.lineTo(-L * 0.52, L * 0.12); g.closePath(); g.fill();
  if (big) { g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = lw; g.beginPath(); g.moveTo(-L * 0.3, -L * 0.045); g.lineTo(L * 0.2, -L * 0.045); g.moveTo(-L * 0.3, -L * 0.08); g.lineTo(-L * 0.3, -L * 0.045); g.moveTo(L * 0.2, -L * 0.08); g.lineTo(L * 0.2, -L * 0.045); g.moveTo(-L * 0.05, -L * 0.08); g.lineTo(-L * 0.05, -L * 0.045); g.stroke(); }
  g.restore();
  // cockpit glass
  g.fillStyle = 'rgba(96,180,240,0.95)'; g.beginPath(); g.moveTo(L * 0.255, -L * 0.062); g.lineTo(L * 0.33, -L * 0.058); g.quadraticCurveTo(L * 0.375, -L * 0.04, L * 0.385, -L * 0.018); g.lineTo(L * 0.265, -L * 0.018); g.closePath(); g.fill();
  if (big) { g.strokeStyle = 'rgba(20,30,50,0.7)'; g.lineWidth = lw; for (const k of [0.3, 0.34]) { g.beginPath(); g.moveTo(L * k, -L * 0.06); g.lineTo(L * (k + 0.012), -L * 0.018); g.stroke(); } }
  // the near delta wing, seen from the side as a swept slab under the hull
  g.fillStyle = lin(g, 0, L * 0.05, 0, L * 0.13, [[0, mix(col, '#000000', 0.12)], [1, mix(col, '#000000', 0.5)]]); g.beginPath(); g.moveTo(L * 0.14, L * 0.062); g.quadraticCurveTo(-L * 0.1, L * 0.075, -L * 0.3, L * 0.128); g.lineTo(-L * 0.47, L * 0.128); g.lineTo(-L * 0.44, L * 0.062); g.closePath(); g.fill();
  if (mid) { g.strokeStyle = mix(col, '#ffffff', 0.5, 0.7); g.lineWidth = lw; g.beginPath(); g.moveTo(L * 0.14, L * 0.062); g.lineTo(-L * 0.44, L * 0.062); g.stroke(); }
  g.restore();
}
// a satellite: gold-foil body, two solar wings, a dish; rot tilts it. o: {col}
export function satellite(g, x, y, s, rot = -0.3, o = {}) {
  const col = o.col || '#f0d080', big = s >= 20, mid = s >= 11, lw = Math.max(0.4, s * 0.02);
  g.save(); g.translate(x, y); g.rotate(rot);
  g.strokeStyle = '#8a90a0'; g.lineWidth = Math.max(0.5, s * 0.05); g.beginPath(); g.moveTo(-s * 0.5, 0); g.lineTo(s * 0.5, 0); g.stroke();
  for (const d of [-1, 1]) { const x0 = d > 0 ? s * 0.45 : -s * 1.5, w = s * 1.05;
    g.fillStyle = lin(g, x0, -s * 0.28, x0 + w, s * 0.28, [[0, '#3a62c0'], [0.45, '#1c3484'], [0.55, '#2a4ca6'], [1, '#12205a']]); g.fillRect(x0, -s * 0.28, w, s * 0.56);
    g.strokeStyle = 'rgba(170,200,255,0.45)'; g.lineWidth = Math.max(0.3, s * 0.012); g.beginPath(); for (let i = 1; i < (mid ? 6 : 3); i++) { const px = x0 + w * i / (mid ? 6 : 3); g.moveTo(px, -s * 0.28); g.lineTo(px, s * 0.28); } if (mid) { g.moveTo(x0, 0); g.lineTo(x0 + w, 0); } g.stroke();
    if (mid) { g.strokeStyle = 'rgba(210,225,255,0.75)'; g.lineWidth = lw; g.strokeRect(x0, -s * 0.28, w, s * 0.56); } }
  // dish pointing down: feed struts, bowl, bright rim
  g.strokeStyle = '#a0a6b0'; g.lineWidth = Math.max(0.4, s * 0.025); g.beginPath(); g.moveTo(-s * 0.3, s * 0.64); g.lineTo(0, s * 0.95); g.lineTo(s * 0.3, s * 0.64); g.moveTo(0, s * 0.5); g.lineTo(0, s * 0.95); g.stroke(); disc(g, 0, s * 0.95, Math.max(0.5, s * 0.05), '#d8dce4');
  g.fillStyle = lin(g, -s * 0.36, 0, s * 0.36, 0, [[0, '#f6f8fa'], [1, '#8a90a0']]); g.beginPath(); g.moveTo(-s * 0.36, s * 0.64); g.bezierCurveTo(-s * 0.3, s * 0.42, s * 0.3, s * 0.42, s * 0.36, s * 0.64); g.closePath(); g.fill(); disc(g, 0, s * 0.64, s * 0.36, '#c4cad4', s * 0.07); if (mid) disc(g, 0, s * 0.65, s * 0.3, 'rgba(60,70,90,0.45)', s * 0.045);
  // body: crinkled foil
  g.fillStyle = lin(g, -s * 0.35, -s * 0.4, s * 0.35, s * 0.4, [[0, mix(col, '#ffffff', 0.45)], [0.4, col], [1, mix(col, '#000000', 0.6)]]); g.beginPath(); g.roundRect(-s * 0.35, -s * 0.4, s * 0.7, s * 0.8, s * 0.06); g.fill();
  if (mid) { g.fillStyle = mix(col, '#ffffff', 0.6, 0.35); poly(g, [[-s * 0.35, -s * 0.1], [-s * 0.05, -s * 0.4], [s * 0.12, -s * 0.4], [-s * 0.2, s * 0.05]], g.fillStyle); g.fillStyle = mix(col, '#000000', 0.5, 0.3); poly(g, [[s * 0.35, -s * 0.2], [s * 0.05, s * 0.4], [-s * 0.2, s * 0.4], [s * 0.1, 0]], g.fillStyle); }
  if (big) { disc(g, s * 0.1, -s * 0.12, s * 0.13, '#22262e'); disc(g, s * 0.1, -s * 0.12, s * 0.08, 'rgba(120,180,255,0.8)'); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = lw; g.strokeRect(-s * 0.35, s * 0.14, s * 0.7, 0.01); }
  if (mid) { g.strokeStyle = '#c0c6d0'; g.lineWidth = Math.max(0.4, s * 0.02); g.beginPath(); g.moveTo(-s * 0.18, -s * 0.4); g.lineTo(-s * 0.3, -s * 0.82); g.stroke(); disc(g, -s * 0.3, -s * 0.82, Math.max(0.5, s * 0.035), '#ff6a50'); }
  g.restore();
}
// a ring / wheel space station seen at an angle. o: {col, tilt, rot}
export function station(g, x, y, R, o = {}) {
  const col = o.col || '#c0c6d0', t = o.tilt ?? 0.34, rot = o.rot ?? -0.25, big = R >= 40;
  g.save(); g.translate(x, y); g.rotate(rot);
  const ell = (dy, a0, a1) => { g.beginPath(); g.ellipse(0, dy, R, R * t, 0, a0, a1); g.stroke(); };
  const ring = (a0, a1, back) => { g.lineCap = 'butt'; g.strokeStyle = lin(g, -R, 0, R, 0, [[0, mix(col, '#ffffff', back ? 0.15 : 0.45)], [0.5, mix(col, '#000000', back ? 0.3 : 0.05)], [1, mix(col, '#000000', back ? 0.7 : 0.6)]]); g.lineWidth = R * 0.16; ell(0, a0, a1);
    g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = R * 0.025; ell(-R * 0.055, a0, a1); g.strokeStyle = 'rgba(0,0,10,0.35)'; g.lineWidth = R * 0.035; ell(R * 0.06, a0, a1);
    g.strokeStyle = back ? 'rgba(255,214,150,0.55)' : 'rgba(255,220,160,0.95)'; g.lineWidth = R * 0.03; g.setLineDash([R * 0.05, R * 0.07]); ell(0, a0, a1); g.setLineDash([]);
    if (big) { g.strokeStyle = 'rgba(10,14,24,0.4)'; g.lineWidth = R * 0.16; g.setLineDash([R * 0.012, R * 0.38]); ell(0, a0, a1); g.setLineDash([]); } };
  const spoke = (a) => { const ex = Math.cos(a) * R, ey = Math.sin(a) * R * t; g.lineCap = 'butt'; g.strokeStyle = '#4c5262'; g.lineWidth = R * 0.055; g.beginPath(); g.moveTo(0, 0); g.lineTo(ex, ey); g.stroke(); g.strokeStyle = '#9aa0b0'; g.lineWidth = R * 0.02; g.beginPath(); g.moveTo(0, -R * 0.008); g.lineTo(ex, ey - R * 0.008); g.stroke(); };
  ring(Math.PI, TAU, true);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; if (Math.sin(a) < 0) spoke(a); }
  // hub: a shaded cylinder with end cap, bands, lit ports, a mast with antenna and small panels, a docking port
  g.strokeStyle = '#8a90a0'; g.lineWidth = Math.max(0.5, R * 0.025); g.beginPath(); g.moveTo(0, -R * 0.5); g.lineTo(0, -R * 0.74); g.stroke(); disc(g, 0, -R * 0.74, Math.max(0.6, R * 0.025), '#ff6a50');
  if (big) for (const d of [-1, 1]) { g.fillStyle = d < 0 ? '#3458b0' : '#1e3478'; g.fillRect(d > 0 ? R * 0.04 : -R * 0.26, -R * 0.66, R * 0.22, R * 0.07); }
  g.fillStyle = '#3a3e4a'; g.fillRect(-R * 0.07, R * 0.46, R * 0.14, R * 0.13);
  g.fillStyle = lin(g, -R * 0.14, 0, R * 0.14, 0, [[0, mix(col, '#ffffff', 0.5)], [0.3, col], [1, mix(col, '#000000', 0.62)]]); g.beginPath(); g.roundRect(-R * 0.14, -R * 0.5, R * 0.28, R, R * 0.07); g.fill();
  disc(g, 0, -R * 0.47, R * 0.14, mix(col, '#ffffff', 0.55), R * 0.14 * t * 0.9);
  g.strokeStyle = 'rgba(10,14,24,0.4)'; g.lineWidth = Math.max(0.4, R * 0.014); for (const k of [-0.24, 0.24]) { g.beginPath(); g.ellipse(0, R * k - R * 0.03, R * 0.14, R * 0.14 * t * 0.9, 0, 0, Math.PI); g.stroke(); }
  g.fillStyle = 'rgba(255,220,160,0.95)'; for (const k of [-0.34, -0.12, 0.1, 0.32]) g.fillRect(-R * 0.09, R * k, R * 0.045, R * 0.035);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; if (Math.sin(a) >= 0) spoke(a); }
  ring(0, Math.PI, false);
  g.restore();
}
// an airship / floating platform (Venus, Jovian cloud cities): envelope with a gondola. o: {fins:false}
export function blimp(g, x, y, L, col = '#e0d8c8', o = {}) {
  const big = L >= 56, mid = L >= 34, b = L * 0.17, lw = Math.max(0.4, L * 0.005);
  // tail fins behind the envelope: upper and lower
  if (o.fins !== false) for (const s of [-1, 1]) { g.fillStyle = mix(col, '#000000', s < 0 ? 0.26 : 0.5); g.beginPath(); g.moveTo(x - L * 0.33, y + s * L * 0.1); g.quadraticCurveTo(x - L * 0.47, y + s * L * 0.19, x - L * 0.6, y + s * L * 0.17); g.lineTo(x - L * 0.565, y + s * L * 0.02); g.lineTo(x - L * 0.44, y + s * L * 0.03); g.closePath(); g.fill(); if (mid) { g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = lw; g.beginPath(); g.moveTo(x - L * 0.535, y + s * L * 0.165); g.lineTo(x - L * 0.51, y + s * L * 0.04); g.stroke(); } }
  // envelope
  g.save(); g.beginPath(); g.ellipse(x, y, L / 2, b, 0, 0, 7);
  g.fillStyle = lin(g, 0, y - b, 0, y + b, [[0, mix(col, '#ffffff', 0.55)], [0.3, mix(col, '#ffffff', 0.15)], [0.58, col], [0.85, mix(col, '#000000', 0.42)], [1, mix(col, '#000000', 0.62)]]); g.fill(); g.clip();
  g.fillStyle = rad(g, x + L * 0.12, y - b * 0.55, 0, x + L * 0.12, y - b * 0.55, L * 0.3, [[0, 'rgba(255,255,255,0.4)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(x - L / 2, y - b, L, b * 2);
  g.fillStyle = lin(g, x + L * 0.3, 0, x + L * 0.5, 0, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.22)']]); g.fillRect(x + L * 0.3, y - b, L * 0.2, b * 2);
  g.strokeStyle = 'rgba(0,0,0,0.15)'; g.lineWidth = lw; for (const k of [0.5, 0.8]) { g.beginPath(); g.ellipse(x, y, L / 2 * k, b, 0, 0, 7); g.stroke(); }
  if (mid) { for (const k of [0.38, 0.74]) { g.beginPath(); g.ellipse(x, y, L / 2, b * k, 0, 0, 7); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.ellipse(x, y + b * 0.1, L / 2, b * 0.8, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  g.restore();
  if (o.fins !== false) { g.fillStyle = mix(col, '#000000', 0.38); g.beginPath(); g.moveTo(x - L * 0.3, y); g.quadraticCurveTo(x - L * 0.45, y - L * 0.03, x - L * 0.6, y - L * 0.022); g.lineTo(x - L * 0.6, y + L * 0.022); g.quadraticCurveTo(x - L * 0.45, y + L * 0.03, x - L * 0.3, y); g.fill(); }
  if (mid) { disc(g, x + L * 0.495, y, L * 0.012, mix(col, '#000000', 0.55), L * 0.03); if (big) line(g, [[x + L * 0.5, y], [x + L * 0.535, y]], mix(col, '#000000', 0.55), lw * 1.6); }
  // engine pod with a propeller disc, and the gondola: a small boat hull with lit windows
  if (big) { g.fillStyle = '#4a4e5a'; g.beginPath(); g.ellipse(x - L * 0.26, y + L * 0.168, L * 0.04, L * 0.016, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(230,236,244,0.6)'; g.lineWidth = lw * 1.4; g.beginPath(); g.moveTo(x - L * 0.302, y + L * 0.135); g.lineTo(x - L * 0.302, y + L * 0.2); g.stroke(); }
  g.fillStyle = lin(g, 0, y + b, 0, y + L * 0.24, [[0, '#262932'], [0.4, '#474b58'], [1, '#2a2d38']]); g.beginPath(); g.moveTo(x - L * 0.16, y + L * 0.165); g.lineTo(x + L * 0.16, y + L * 0.165); g.quadraticCurveTo(x + L * 0.155, y + L * 0.225, x + L * 0.11, y + L * 0.24); g.lineTo(x - L * 0.12, y + L * 0.24); g.quadraticCurveTo(x - L * 0.15, y + L * 0.225, x - L * 0.16, y + L * 0.165); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,214,150,0.95)'; for (let i = 0; i < 5; i++) g.fillRect(x - L * 0.13 + i * L * 0.055, y + L * 0.19, L * 0.03, L * 0.025);
}
// a beam of light / energy from (x0, y0) to (x1, y1); col like '120,220,255'
export function beam(g, x0, y0, x1, y1, col = '120,220,255', w = 3, a = 1) { for (const [k, al] of [[5, 0.1], [2.2, 0.28], [1, 0.8], [0.35, 1]]) { g.strokeStyle = k < 0.5 ? `rgba(255,255,255,${0.9 * a})` : `rgba(${col},${al * a})`; g.lineWidth = w * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } }
// fire: flames rising from a base line x..x+w at y, height h
export function fire(g, r, x, y, w, h, n = 14) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const fx = x + r() * w, fh = h * (0.4 + r() * 0.6), fw = w / n * 2.4; g.fillStyle = lin(g, 0, y, 0, y - fh, [[0, 'rgba(255,230,140,0.75)'], [0.4, 'rgba(255,120,30,0.5)'], [1, 'rgba(180,30,10,0)']]); g.beginPath(); g.moveTo(fx - fw / 2, y); g.quadraticCurveTo(fx - fw * 0.3, y - fh * 0.5, fx + (r() - 0.5) * fw, y - fh); g.quadraticCurveTo(fx + fw * 0.4, y - fh * 0.4, fx + fw / 2, y); g.fill(); } g.restore(); glow(g, x + w / 2, y, Math.max(w, h), 'rgba(255,140,50,A)', 0.45); }
// an explosion / impact flash at (x, y)
export function blast(g, r, x, y, R, col = '255,190,110') { glow(g, x, y, R * 2.2, `rgba(${col},A)`, 0.6); glow(g, x, y, R, 'rgba(255,250,230,A)', 1); g.strokeStyle = `rgba(${col},0.6)`; g.lineWidth = 0.7; for (let i = 0; i < 22; i++) { const a = r() * 7, l0 = R * (0.4 + r() * 0.4), l1 = R * (1 + r() * 1.2); g.beginPath(); g.moveTo(x + Math.cos(a) * l0, y + Math.sin(a) * l0); g.lineTo(x + Math.cos(a) * l1, y + Math.sin(a) * l1); g.stroke(); } }
// sparks / embers / motes scattered around (x, y)
export function sparks(g, r, x, y, R, n = 30, col = '255,210,130') { for (let i = 0; i < n; i++) { const a = r() * 7, d = R * Math.sqrt(r()); disc(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, 0.3 + r() * 0.9, `rgba(${col},${0.3 + r() * 0.7})`); } }
// an orbit / trajectory arc (dashed), centre (x, y)
export function orbit(g, x, y, rx, ry, rot = 0, col = 'rgba(150,210,255,0.5)', a0 = 0, a1 = 7) { g.save(); g.strokeStyle = col; g.lineWidth = 0.7; g.setLineDash([3, 3]); g.beginPath(); g.ellipse(x, y, rx, ry, rot, a0, a1); g.stroke(); g.restore(); }
// a nebula wash: coloured soft clouds across the sky
export function nebula(g, r, cols = ['#5a3a9a', '#2a6a9a', '#9a3a6a'], n = 7, a = 0.22) { for (let i = 0; i < n; i++) billow(g, r, r() * W, r() * H * 0.8, 120, 50, cols[i % cols.length], a, 5); }
