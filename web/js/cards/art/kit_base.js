// kit_base.js -- the base painting helpers of the card pictures (card_art.js's scenes and the per-card pictures in
// this folder; import them through kit.js). Everything paints in a W x H logical space on a 2D canvas context `g`;
// `r` is a seeded random function (0..1), so a card's picture is the same every time.
export const W = 360, H = 180;
export function srand(seed) { let s = (seed * 2654435761 + 12345) >>> 0; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
// colours: '#rrggbb' -> rgba() with alpha, and mixes
export const hexRGB = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
export const rgba = (h, a = 1) => { const [r, g, b] = hexRGB(h); return `rgba(${r},${g},${b},${a})`; };
export const mix = (h1, h2, t, a = 1) => { const A = hexRGB(h1), B = hexRGB(h2); return `rgba(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')},${a})`; };
export const lin = (g, x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); for (const [t, c] of stops) gr.addColorStop(t, c); return gr; };
export const rad = (g, x0, y0, r0, x1, y1, r1, stops) => { const gr = g.createRadialGradient(x0, y0, r0, x1, y1, r1); for (const [t, c] of stops) gr.addColorStop(t, c); return gr; };

// a sky: gradient stops [[t, colour], ...] top to bottom, and a soft horizon haze at hy (fraction)
export function sky(g, stops, hy = 0, haze = null) {
  g.fillStyle = lin(g, 0, 0, 0, H, stops); g.fillRect(0, 0, W, H);
  if (haze) { g.fillStyle = lin(g, 0, H * hy - 40, 0, H * hy + 30, [[0, rgba(haze, 0)], [0.6, rgba(haze, 0.45)], [1, rgba(haze, 0)]]); g.fillRect(0, H * hy - 40, W, 70); }
}
// stars: small soft points, a few bright ones with a halo and cross glint
export function stars(g, r, n, a = 0.8, ymax = 0.85) {
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H * ymax, big = r() < 0.07, s = big ? 1.1 : 0.35 + r() * 0.55, al = (0.3 + r() * 0.7) * a;
    const tint = r(); const c = tint < 0.2 ? '200,220,255' : tint < 0.35 ? '255,225,200' : '255,250,245';
    if (big) { glow(g, x, y, 5, `rgba(${c},A)`, al * 0.5); g.strokeStyle = `rgba(${c},${al * 0.35})`; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 5, y); g.moveTo(x, y - 5); g.lineTo(x, y + 5); g.stroke(); }
    g.fillStyle = `rgba(${c},${al})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
  }
}
// a soft round glow; col has 'A' where the alpha goes
export function glow(g, x, y, rr, col, a = 1) {
  g.fillStyle = rad(g, x, y, 0, x, y, rr, [[0, col.replace('A', a)], [0.35, col.replace('A', a * 0.45)], [1, col.replace('A', 0)]]);
  g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
}
// a smooth curve through points (quadratic through the midpoints)
export function curve(g, pts, move = true) {
  if (move) g.moveTo(pts[0][0], pts[0][1]); else g.lineTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  const l = pts[pts.length - 1]; g.lineTo(l[0], l[1]);
}
// a ridge line across the picture at height y (fraction), amplitude amp (px): smooth, noise-shaped
export function ridgePts(r, y, amp, rough = 1, step = 14) {
  const ph = [r() * 6, r() * 6, r() * 6, r() * 6], pts = [];
  for (let x = -step; x <= W + step; x += step) {
    const t = x / W;
    const v = Math.sin(t * 3.1 + ph[0]) * 0.55 + Math.sin(t * 7.3 + ph[1]) * 0.3 * rough + Math.sin(t * 15.7 + ph[2]) * 0.12 * rough + Math.sin(t * 31 + ph[3]) * 0.04 * rough;
    pts.push([x, H * y - v * amp]);
  }
  return pts;
}
// a lit ridge: gradient body (lighter at its crest), a rim of light along the crest from the light colour
export function ridge(g, r, y, amp, col, o = {}) {
  const pts = o.pts || ridgePts(r, y, amp, o.rough ?? 1), top = Math.min(...pts.map((p) => p[1]));
  g.beginPath(); curve(g, pts); g.lineTo(W + 20, H + 2); g.lineTo(-20, H + 2); g.closePath();
  g.fillStyle = lin(g, 0, top, 0, Math.min(H, top + (o.depth ?? 60)), [[0, o.lit ? mix(col, o.lit, 0.28) : col], [1, o.dark || mix(col, '#000000', 0.35)]]);
  g.fill();
  if (o.rim) { g.save(); g.beginPath(); curve(g, pts); g.strokeStyle = o.rim; g.lineWidth = o.rimW ?? 1.2; g.stroke(); g.restore(); }
  return pts;
}
// the height of a ridge's points at x
export function ridgeY(pts, x) { for (let i = 1; i < pts.length; i++) if (pts[i][0] >= x) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return pts[pts.length - 1][1]; }
// atmospheric haze over what is already drawn, fading up from y1 to y0
export function haze(g, y0, y1, col, a) { g.fillStyle = lin(g, 0, y0, 0, y1, [[0, rgba(col, 0)], [1, rgba(col, a)]]); g.fillRect(0, y0, W, y1 - y0); }
// a planet / moon: paint(g) draws its surface inside the clip; lit from light [x, y] (unit-ish);
// soft terminator, limb darkening, a rim of light on the lit limb, an optional atmosphere
export function sphere(g, x, y, R, paint, o = {}) {
  const L = o.light || [-0.6, -0.55], ln = Math.hypot(L[0], L[1]) || 1, lx = L[0] / ln, ly = L[1] / ln, night = o.night ?? 0.9;
  if (o.atm) g.fillStyle = rad(g, x, y, R * 0.92, x, y, R * (1.28 + (o.atmW ?? 0)), [[0, rgba(o.atm, 0.55)], [0.3, rgba(o.atm, 0.22)], [1, rgba(o.atm, 0)]]), g.fillRect(x - R * 1.5, y - R * 1.5, R * 3, R * 3);
  g.save(); g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.clip();
  paint(g);
  // day / night: a gradient across the light direction, soft at the terminator
  const t0 = o.term ?? 0.1;
  g.fillStyle = lin(g, x + lx * R, y + ly * R, x - lx * R, y - ly * R, [[0, 'rgba(0,0,0,0)'], [0.42 + t0, 'rgba(0,0,0,0.08)'], [0.62 + t0, `rgba(2,3,10,${night * 0.8})`], [1, `rgba(2,3,10,${night})`]]);
  g.fillRect(x - R, y - R, R * 2, R * 2);
  // the highlight, and darkening toward the limb
  g.fillStyle = rad(g, x + lx * R * 0.45, y + ly * R * 0.45, 0, x + lx * R * 0.45, y + ly * R * 0.45, R * 0.9, [[0, `rgba(255,248,235,${o.spec ?? 0.16})`], [1, 'rgba(255,248,235,0)']]);
  g.fillRect(x - R, y - R, R * 2, R * 2);
  g.fillStyle = rad(g, x, y, R * 0.55, x, y, R, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.38)']]);
  g.fillRect(x - R, y - R, R * 2, R * 2);
  if (o.atm) { g.fillStyle = rad(g, x, y, R * 0.8, x, y, R, [[0, rgba(o.atm, 0)], [1, rgba(o.atm, 0.45)]]); g.fillRect(x - R, y - R, R * 2, R * 2); }
  g.restore();
  // the rim of light on the lit limb
  const a0 = Math.atan2(ly, lx);
  g.save(); g.lineCap = 'round';
  for (const [w, al] of [[Math.min(R * 0.07, 4), 0.1], [Math.min(R * 0.022, 1.4), 0.42]]) { g.strokeStyle = rgba(o.rim || '#fff4e0', al); g.lineWidth = w; g.beginPath(); g.arc(x, y, R - w * 0.4, a0 - 1.15, a0 + 1.15); g.stroke(); }
  g.restore();
}
// a soft cloud / smoke billow: overlapping radial puffs along a line
export function billow(g, r, x, y, w, h, col, a, n = 7) {
  for (let i = 0; i < n; i++) {
    const px = x + (r() - 0.5) * w, py = y + (r() - 0.5) * h, pr = (0.35 + r() * 0.45) * Math.max(w, h) * 0.5;
    g.fillStyle = rad(g, px, py - pr * 0.2, 0, px, py, pr, [[0, rgba(col, a)], [0.6, rgba(col, a * 0.5)], [1, rgba(col, 0)]]);
    g.fillRect(px - pr, py - pr, pr * 2, pr * 2);
  }
}
// a glass dome on the ground at (x, y): tinted, with an inner glow, a frame and a bright reflection
export function dome(g, x, y, rr, o = {}) {
  const h = rr * (o.h ?? 0.8);
  g.save(); g.beginPath(); g.ellipse(x, y, rr, h, 0, Math.PI, 0); g.closePath(); g.clip();
  g.fillStyle = lin(g, x, y - h, x, y, [[0, rgba(o.tint || '#bfe6ff', 0.26)], [1, rgba(o.tint || '#bfe6ff', 0.1)]]); g.fillRect(x - rr, y - h, rr * 2, h);
  if (o.inner) o.inner(g);
  if (o.lit) glow(g, x, y - h * 0.2, rr * 1.1, o.lit, 0.55);
  g.restore();
  g.strokeStyle = 'rgba(225,240,255,0.28)'; g.lineWidth = 0.7;
  for (let i = 1; i < 5; i++) { g.beginPath(); g.ellipse(x, y, rr * i / 5, h, 0, Math.PI, 0); g.stroke(); }
  for (let i = 1; i < 3; i++) { g.beginPath(); g.ellipse(x, y - h * i / 3, rr * Math.sqrt(1 - (i / 3) ** 2), h * 0.14 * (1 - i / 3), 0, 0, Math.PI * 2); g.stroke(); }
  g.strokeStyle = 'rgba(235,248,255,0.55)'; g.lineWidth = 1.1; g.beginPath(); g.ellipse(x, y, rr, h, 0, Math.PI, 0); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = rr * 0.06; g.lineCap = 'round'; g.beginPath(); g.ellipse(x, y, rr * 0.82, h * 0.82, 0, Math.PI * 1.18, Math.PI * 1.42); g.stroke();
}
// a building face with its lit windows: a vertical gradient, a lit edge, a window grid
export function tower(g, r, x, base, w, h, o = {}) {
  const c = o.col || '#232638';
  g.fillStyle = lin(g, x, 0, x + w, 0, [[0, mix(c, o.lit || '#ffb080', 0.18)], [0.35, c], [1, mix(c, '#000000', 0.35)]]);
  g.beginPath();
  if (o.round) { g.moveTo(x, base); g.lineTo(x, base - h + w / 2); g.arc(x + w / 2, base - h + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, base); }
  else if (o.spire) { g.moveTo(x, base); g.lineTo(x, base - h); g.lineTo(x + w / 2, base - h - o.spire); g.lineTo(x + w, base - h); g.lineTo(x + w, base); }
  else g.rect(x, base - h, w, h);
  g.fill();
  g.fillStyle = rgba(o.lit || '#ffb080', 0.35); g.fillRect(x, base - h + (o.round ? w / 2 : 0), 0.8, h - (o.round ? w / 2 : 0));
  const wc = o.win || '255,214,150', dens = o.dens ?? 0.4;
  for (let yy = base - h + 4 + (o.round ? w / 2 : 0); yy < base - 3; yy += 4.5) for (let xx = x + 2; xx < x + w - 2; xx += 3.6) if (r() < dens) { g.fillStyle = `rgba(${wc},${0.45 + r() * 0.55})`; g.fillRect(xx, yy, 1.8, 1.6); }
}
// painterly finish: soft translucent brush strokes, a vignette and a fine grain
let grainPat = null;
export function finish(g, r, cols, n = 26) {
  g.save(); g.globalCompositeOperation = 'soft-light'; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    g.strokeStyle = cols[i % cols.length]; g.globalAlpha = 0.04 + r() * 0.07; g.lineWidth = 8 + r() * 18;
    const x = r() * W, y = r() * H, a = (r() - 0.5) * 0.7, L = 40 + r() * 80;
    g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + Math.cos(a) * L * 0.33, y + Math.sin(a) * L * 0.33 + (r() - 0.5) * 14, x + Math.cos(a) * L * 0.66, y + Math.sin(a) * L * 0.66 + (r() - 0.5) * 14, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
  }
  g.restore();
  g.fillStyle = rad(g, W / 2, H * 0.52, H * 0.45, W / 2, H * 0.52, W * 0.62, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.32)']]); g.fillRect(0, 0, W, H);
  if (!grainPat) {                                               // one fixed noise tile, offset per card
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), id = x.createImageData(128, 128), rr = srand(99);
    for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (rr() - 0.5) * 120; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    x.putImageData(id, 0, 0); grainPat = c;
  }
  g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.09;
  const p = g.createPattern(grainPat, 'repeat'); p.setTransform?.(new DOMMatrix().translate(r() * 128, r() * 128).scale(0.5)); g.fillStyle = p; g.fillRect(0, 0, W, H);
  g.restore();
}

