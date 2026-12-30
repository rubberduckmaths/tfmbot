// kit_built.js -- buildings, machines and ground vehicles for the per-card pictures. Import through kit.js.
// Everything stands on a base line y (px) at x (px) unless said otherwise; `lit` is the light colour on the lit side.
import { W, H, rgba, mix, lin, rad, glow, billow } from './kit_base.js';
import { poly, disc, line } from './kit_land.js';

import { hexRGB } from './kit_base.js';

// ---- internal helpers ----
const HEX6 = /^#[0-9a-f]{6}$/i;
// '#rrggbb' mix that stays '#rrggbb' (so it can be mixed again); anything else is passed through unchanged
const hx = (a, b, t) => { if (!HEX6.test(a) || !HEX6.test(b)) return a; const A = hexRGB(a), B = hexRGB(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const shade = (g, x, w, col, lit = '#ffc890') => lin(g, x, 0, x + w, 0, [[0, mix(col, lit, 0.35)], [0.3, col], [1, mix(col, '#000000', 0.5)]]);
// a soft contact shadow on the ground under something
function contact(g, x, y, rx, ry, a = 0.3) {
  if (!(rx > 0) || !(ry > 0)) return;
  g.save(); g.translate(x, y); g.scale(1, ry / rx);
  g.fillStyle = rad(g, 0, 0, 0, 0, 0, rx, [[0, `rgba(0,0,0,${a})`], [0.55, `rgba(0,0,0,${a * 0.6})`], [1, 'rgba(0,0,0,0)']]);
  g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore();
}
// a tapered, round-jointed limb through [x, y, radius] points (arms, legs, booms)
function limb(g, pts, fill, grow = 0) {
  g.fillStyle = fill;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0, q0] = pts[i], r0 = q0 + grow; g.beginPath(); g.arc(x0, y0, r0, 0, 7); g.fill();
    if (i + 1 < pts.length) { const [x1, y1, q1] = pts[i + 1], r1 = q1 + grow, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      g.beginPath(); g.moveTo(x0 + nx * r0, y0 + ny * r0); g.lineTo(x1 + nx * r1, y1 + ny * r1); g.lineTo(x1 - nx * r1, y1 - ny * r1); g.lineTo(x0 - nx * r0, y0 - ny * r0); g.fill(); }
  }
}

// a building block with a lit left face, a shaded right return, a roof edge and a grounded foot;
// o.win = window rows of light, o.roof = 'flat' | 'slope' | 'arc', o.stripe = a colour band, o.lit = light colour
export function block(g, r, x, base, w, h, col = '#3a3f52', o = {}) {
  const lit = o.lit || '#ffc890';
  const path = () => {
    g.beginPath();
    if (o.roof === 'slope') { g.moveTo(x, base); g.lineTo(x, base - h * 0.75); g.lineTo(x + w, base - h); g.lineTo(x + w, base); }
    else if (o.roof === 'arc') { g.moveTo(x, base); g.lineTo(x, base - h + w * 0.25); g.quadraticCurveTo(x + w / 2, base - h - w * 0.2, x + w, base - h + w * 0.25); g.lineTo(x + w, base); }
    else g.rect(x, base - h, w, h);
  };
  g.fillStyle = shade(g, x, w, col, o.lit); path(); g.fill();
  if (w > 5 && h > 5) {
    g.save(); path(); g.clip();
    const sw = Math.min(w * 0.16, 5), top = base - h * 1.4, fh = Math.min(7, h * 0.3);
    g.fillStyle = lin(g, x + w - sw, 0, x + w, 0, [[0, 'rgba(0,0,0,0.2)'], [1, 'rgba(0,0,0,0.34)']]); g.fillRect(x + w - sw, top, sw, h * 1.4);      // the side in shade
    g.fillStyle = lin(g, 0, base - fh, 0, base, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.3)']]); g.fillRect(x, base - fh, w, fh);                      // darker at the foot
    g.fillStyle = lin(g, 0, base - h, 0, base, [[0, mix(col, lit, 0.5, 0.5)], [0.6, mix(col, lit, 0.5, 0)]]); g.fillRect(x, top, Math.min(1, w * 0.1), h * 1.4);   // lit edge
    g.restore();
    g.strokeStyle = mix(col, lit, 0.55, 0.7); g.lineWidth = 0.9; g.beginPath();                                                                           // the roof edge catches the light
    if (o.roof === 'slope') { g.moveTo(x, base - h * 0.75 + 0.45); g.lineTo(x + w, base - h + 0.45); }
    else if (o.roof === 'arc') { g.moveTo(x, base - h + w * 0.25); g.quadraticCurveTo(x + w / 2, base - h - w * 0.2 + 0.9, x + w, base - h + w * 0.25); }
    else { g.moveTo(x, base - h + 0.45); g.lineTo(x + w, base - h + 0.45); }
    g.stroke();
  }
  if (o.win) { const wc = o.winCol || '255,214,150'; for (let yy = base - h + 5; yy < base - 3; yy += 5) for (let xx = x + 2.5; xx < x + w - 3; xx += 4) if (r() < (o.win === true ? 0.5 : o.win)) { g.fillStyle = `rgba(${wc},${0.5 + r() * 0.5})`; g.fillRect(xx, yy, 2.2, 1.8); } }
  if (o.stripe) { g.fillStyle = o.stripe; g.fillRect(x, base - h * 0.55, w, 1.6); }
}
// a pressurised habitat module: a horizontal capsule on splayed legs with a row of framed portholes
export function hab(g, x, base, w, h, col = '#c8ccd4', o = {}) {
  if (!(w > 0) || !(h > 0)) return;
  const y = base - h - 3, e = Math.min(h / 2, w / 2), big = h >= 11;
  contact(g, x + w / 2, base, w * 0.52, Math.max(1.2, h * 0.14), 0.32);
  g.strokeStyle = '#2a2c34'; g.lineWidth = Math.max(0.8, h * 0.07); g.lineCap = 'round';
  for (const k of [0.2, 0.8]) { const lx = x + w * k, sp = Math.min(3, h * 0.2); g.beginPath(); g.moveTo(lx - sp * 0.3, base - 3 - h * 0.2); g.lineTo(lx - sp, base - 0.5); g.moveTo(lx + sp * 0.3, base - 3 - h * 0.2); g.lineTo(lx + sp, base - 0.5); g.stroke(); g.fillStyle = '#2a2c34'; g.fillRect(lx - sp - 1.2, base - 1, 2.4, 1); g.fillRect(lx + sp - 1.2, base - 1, 2.4, 1); }
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.clip();
  g.fillStyle = lin(g, 0, y, 0, y + h, [[0, mix(col, '#ffffff', 0.5)], [0.22, mix(col, '#ffffff', 0.25)], [0.5, col], [1, mix(col, '#000000', 0.6)]]); g.fillRect(x, y, w, h);
  g.fillStyle = lin(g, x + w - e * 1.6, 0, x + w, 0, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.34)']]); g.fillRect(x + w - e * 1.6, y, e * 1.6, h);     // the far end turns into shade
  g.fillStyle = lin(g, x, 0, x + e * 1.4, 0, [[0, 'rgba(255,226,190,0.3)'], [1, 'rgba(255,226,190,0)']]); g.fillRect(x, y, e * 1.4, h);                 // the near end catches the light
  g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x + e * 0.8, y + h * 0.13, w - e * 1.6, Math.max(0.5, h * 0.06));                                  // the gleam along the top
  g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 0.6; g.beginPath();                                                                                 // the seams between hull rings
  for (const sx of w > h * 4 ? [x + e, x + w / 2 + 4.5 * ((Math.floor(w / 9) + 1) % 2), x + w - e] : [x + e, x + w - e]) { g.moveTo(sx - 4.5 * 0, y); g.lineTo(sx, y + h); }
  g.stroke();
  g.restore();
  const pr = Math.max(1.6, Math.min(2.6, h * 0.12));
  for (let i = 0; i < Math.floor(w / 9); i++) { const px = x + h / 2 + i * 9; if (px < x + w - h / 2) { if (big) disc(g, px, y + h * 0.5, pr + 0.7, 'rgba(24,28,40,0.55)'); disc(g, px, y + h * 0.5, pr, o.win || 'rgba(255,220,150,0.95)'); if (big) disc(g, px - pr * 0.3, y + h * 0.5 - pr * 0.3, pr * 0.35, 'rgba(255,255,255,0.55)'); } }
  if (o.stripe) { g.fillStyle = o.stripe; g.fillRect(x + h / 2, y + h * 0.78, w - h, 1.4); }
  if (big && w >= 40) {                                                                                                                                  // roof gear
    g.fillStyle = mix(col, '#000000', 0.35); g.beginPath(); g.roundRect(x + w * 0.3, y - 1.4, Math.min(8, w * 0.14), 2, 0.8); g.fill();
    g.strokeStyle = '#4a4e5a'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x + w * 0.74, y + 0.5); g.lineTo(x + w * 0.74, y - h * 0.4); g.stroke(); disc(g, x + w * 0.74, y - h * 0.4, 0.8, 'rgba(255,90,70,0.95)');
  }
}
// a storage tank: upright cylinder with a domed head, curved bands and a gleam (or a sphere on legs with o.ball);
// o.mark = a colour band, o.lit = light colour, o.ladder = false to leave the ladder off a big tank
export function tank(g, x, base, w, h, col = '#9aa4b0', o = {}) {
  if (!(w > 0) || !(h > 0)) return;
  if (o.ball) {
    const cx = x + w / 2, cy = base - h * 0.55, R = w * 0.48;
    contact(g, cx, base, w * 0.5, Math.max(1.2, w * 0.07), 0.34);
    g.strokeStyle = '#30323a'; g.lineWidth = Math.max(0.9, w * 0.035); g.lineCap = 'round'; g.beginPath();
    for (const k of [0.2, 0.8]) { g.moveTo(x + w * k, base); g.lineTo(x + w * (0.5 + (k - 0.5) * 0.75), cy + R * 0.3); }
    g.moveTo(cx, base); g.lineTo(cx, cy + R * 0.5); g.stroke();
    g.lineWidth = Math.max(0.5, w * 0.018); g.beginPath(); g.moveTo(x + w * 0.2, base); g.lineTo(cx, base - h * 0.12); g.lineTo(x + w * 0.8, base); g.stroke();
    g.fillStyle = rad(g, cx - R * 0.38, cy - R * 0.42, R * 0.04, cx, cy, R * 1.05, [[0, mix(col, '#ffffff', 0.7)], [0.45, col], [0.88, mix(col, '#000000', 0.62)], [1, mix(col, '#000000', 0.45)]]);
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
    if (o.mark) { g.strokeStyle = o.mark; g.lineWidth = R * 0.2; g.beginPath(); g.ellipse(cx, cy - R * 0.02, R * 1.02, R * 0.2, 0, 0, Math.PI); g.stroke(); g.fillStyle = lin(g, cx - R, 0, cx + R, 0, [[0, 'rgba(255,255,255,0.12)'], [0.4, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.4)']]); g.fillRect(cx - R, cy - R * 0.2, R * 2, R * 0.6); }
    g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = Math.max(0.5, R * 0.03); g.beginPath(); g.ellipse(cx, cy, R, R * 0.22, 0, 0, Math.PI); g.stroke();
    if (R > 12) { g.beginPath(); g.ellipse(cx, cy, R * 0.5, R, 0, -Math.PI / 2, Math.PI / 2); g.stroke(); g.beginPath(); g.ellipse(cx, cy, R * 0.5, R, 0, Math.PI / 2, Math.PI * 1.5); g.stroke(); }
    g.restore();
    return;
  }
  const lit = o.lit || '#ffffff', sh = base - h + w * 0.2, c = Math.min(w * 0.07, h * 0.06);
  const outline = () => { g.beginPath(); g.moveTo(x, base); g.lineTo(x, sh); g.quadraticCurveTo(x + w / 2, base - h - w * 0.15, x + w, sh); g.lineTo(x + w, base); g.closePath(); };
  contact(g, x + w / 2, base, w * 0.62, Math.max(1, w * 0.09), 0.3);
  g.fillStyle = lin(g, x, 0, x + w, 0, [[0, mix(col, lit, 0.22)], [0.2, mix(col, lit, 0.5)], [0.48, col], [1, mix(col, '#000000', 0.58)]]); outline(); g.fill();
  g.save(); outline(); g.clip();
  const band = (y0, th) => { g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + w / 2, y0 + c * 2, x + w, y0); g.lineTo(x + w, y0 + th); g.quadraticCurveTo(x + w / 2, y0 + th + c * 2, x, y0 + th); g.closePath(); };
  if (o.mark) { g.fillStyle = o.mark; band(base - h * 0.62, h * 0.1); g.fill(); g.fillStyle = lin(g, x, 0, x + w, 0, [[0, 'rgba(255,255,255,0.1)'], [0.2, 'rgba(255,255,255,0.28)'], [0.48, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.5)']]); band(base - h * 0.62, h * 0.1); g.fill(); }
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.7;
  for (let i = 1; i < 4; i++) { const yy = base - h * i / 4; g.beginPath(); g.moveTo(x, yy); g.quadraticCurveTo(x + w / 2, yy + c * 2, x + w, yy); g.stroke(); }
  g.beginPath(); g.moveTo(x, sh); g.quadraticCurveTo(x + w / 2, sh + c * 2, x + w, sh); g.stroke();                                                    // where the head meets the shell
  g.fillStyle = lin(g, 0, base - Math.min(5, h * 0.2), 0, base, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.32)']]); g.fillRect(x, base - Math.min(5, h * 0.2), w, 5);
  g.fillStyle = mix(lit, '#ffffff', 0.6, 0.3); g.fillRect(x + w * 0.16, sh + c, Math.max(0.6, w * 0.07), base - sh - c - 2);                          // the gleam down the lit side
  if ((o.ladder ?? true) && w >= 20 && h >= 36 && h < w * 3) {
    const lx = x + w * 0.66, lw = Math.min(4, w * 0.12); g.strokeStyle = 'rgba(0,0,0,0.38)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(lx, base); g.lineTo(lx, sh + c * 1.5); g.moveTo(lx + lw, base); g.lineTo(lx + lw, sh + c * 1.4);
    for (let yy = base - 3; yy > sh + c * 2; yy -= 3) { g.moveTo(lx, yy); g.lineTo(lx + lw, yy); } g.stroke();
  }
  g.restore();
  if (w >= 12) { g.fillStyle = mix(col, '#000000', 0.45); g.fillRect(x + w / 2 - Math.max(1, w * 0.06), base - h + w * 0.025 - 1.6, Math.max(2, w * 0.12), 2.2); }   // the valve on the head
}
// a greenhouse: a long glass tunnel lit green from inside, with ribs, rows of plants and a streak of reflected sky
export function greenhouse(g, x, base, w, h, tint = '#b8f0c0') {
  if (!(w > 0) || !(h > 0)) return;
  const top = base - h * 1.1, e = Math.min(w * 0.22, h * 1.5);
  const outline = () => { g.beginPath(); g.moveTo(x, base); g.bezierCurveTo(x, base - h * 0.75, x + e * 0.35, top, x + e, top); g.lineTo(x + w - e, top); g.bezierCurveTo(x + w - e * 0.35, top, x + w, base - h * 0.75, x + w, base); g.closePath(); };
  contact(g, x + w / 2, base + 0.5, w * 0.55, Math.max(1, h * 0.12), 0.25);
  g.save(); outline(); g.clip();
  g.fillStyle = lin(g, 0, top, 0, base, [[0, rgba(tint, 0.42)], [0.55, rgba(tint, 0.3)], [1, rgba('#2f8a3a', 0.8)]]); g.fillRect(x, top, w, base - top);
  glow(g, x + w / 2, base, w * 0.5, 'rgba(190,255,170,A)', 0.5);
  const n = Math.max(3, Math.round(w / 5.5));                                                                                                          // the crop rows inside
  for (let i = 0; i < n; i++) { const px = x + w * (i + 0.5) / n, ph = h * (0.34 + 0.16 * Math.sin(i * 2.3 + w)), pw = w / n * 0.62; disc(g, px, base - ph * 0.5, pw, i % 3 ? '#2f8a3a' : '#3fa044', ph * 0.55); disc(g, px - pw * 0.25, base - ph * 0.72, pw * 0.5, 'rgba(190,240,120,0.55)', ph * 0.2); }
  g.fillStyle = lin(g, x, 0, x + w, 0, [[0, 'rgba(255,240,210,0.22)'], [0.3, 'rgba(255,255,255,0)'], [0.75, 'rgba(0,0,0,0)'], [1, 'rgba(0,10,20,0.3)']]); g.fillRect(x, top, w, base - top);
  g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = Math.max(0.8, h * 0.1); g.lineCap = 'round'; g.beginPath(); g.moveTo(x + e * 0.75, top + h * 0.22); g.lineTo(x + w * 0.46, top + h * 0.22); g.stroke();   // reflected sky
  g.strokeStyle = 'rgba(235,250,255,0.55)'; g.lineWidth = 0.6; g.beginPath();
  for (let i = 1; i < 6; i++) { const px = x + w * i / 6; g.moveTo(px, base); g.lineTo(px, top); }
  g.moveTo(x, base - h * 0.5); g.lineTo(x + w, base - h * 0.5); g.stroke();
  g.restore();
  g.strokeStyle = 'rgba(240,252,255,0.75)'; g.lineWidth = 0.8; outline(); g.stroke();
  g.fillStyle = 'rgba(40,46,54,0.85)'; g.fillRect(x - 0.6, base - 1, w + 1.2, 1.4);                                                                     // the sill
}
// an excavator: tracks with rollers, a house with a counterweight and a glazed cab, a two-part boom with its
// ram, and a toothed bucket at (tx, ty); it faces whichever side the bucket is on
export function digger(g, x, base, s, tx, ty, col = '#d8a020') {
  if (!(s > 0)) return;
  const dd = tx >= x ? 1 : -1, lt = hx(col, '#ffffff', 0.4), dk = hx(col, '#000000', 0.45), fine = s >= 30;
  contact(g, x, base, s * 0.78, Math.max(1.2, s * 0.07), 0.36);
  g.save(); g.translate(x, base); g.scale(dd * s, s);
  // tracks
  g.fillStyle = '#17181e'; g.beginPath(); g.roundRect(-0.62, -0.21, 1.24, 0.21, 0.105); g.fill();
  g.fillStyle = '#34363f'; g.beginPath(); g.roundRect(-0.585, -0.178, 1.17, 0.146, 0.073); g.fill();
  for (const k of [-0.5, -0.25, 0, 0.25, 0.5]) { const q = Math.abs(k) === 0.5 ? 0.07 : 0.05; disc(g, k, -0.105, q, '#17181e'); disc(g, k, -0.105, q * 0.5, '#7a7e8a'); }
  if (fine) { g.strokeStyle = 'rgba(120,124,136,0.7)'; g.lineWidth = 0.012; g.beginPath(); for (let k = -0.5; k <= 0.5; k += 0.0625) { g.moveTo(k, -0.21); g.lineTo(k, -0.185); g.moveTo(k, -0.025); g.lineTo(k, 0); } g.stroke(); }
  g.fillStyle = '#22232a'; g.fillRect(-0.2, -0.27, 0.4, 0.07);                                                // the turntable
  // the house: engine deck and counterweight behind, cab in front
  const body = lin(g, 0, -0.72, 0, -0.24, [[0, lt], [0.45, col], [1, dk]]);
  g.fillStyle = body; g.beginPath(); g.moveTo(-0.5, -0.27); g.lineTo(-0.5, -0.47); g.quadraticCurveTo(-0.5, -0.56, -0.4, -0.56); g.lineTo(0.0, -0.58); g.lineTo(0.0, -0.27); g.closePath(); g.fill();
  g.fillStyle = hx(col, '#000000', 0.55); g.beginPath(); g.moveTo(-0.5, -0.27); g.lineTo(-0.5, -0.47); g.quadraticCurveTo(-0.5, -0.56, -0.4, -0.56); g.lineTo(-0.36, -0.56); g.lineTo(-0.36, -0.27); g.closePath(); g.fill();
  g.fillStyle = '#2a2b32'; g.fillRect(-0.27, -0.68, 0.045, 0.12); g.fillRect(-0.285, -0.7, 0.075, 0.025);      // exhaust
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.014; g.beginPath(); for (let k = 0; k < 4; k++) { g.moveTo(-0.3 + k * 0.05, -0.5); g.lineTo(-0.3 + k * 0.05, -0.36); } g.stroke();
  g.fillStyle = body; g.beginPath(); g.moveTo(-0.06, -0.27); g.lineTo(-0.06, -0.66); g.quadraticCurveTo(-0.06, -0.72, 0.0, -0.72); g.lineTo(0.24, -0.72); g.quadraticCurveTo(0.3, -0.72, 0.33, -0.6); g.lineTo(0.38, -0.36); g.lineTo(0.38, -0.27); g.closePath(); g.fill();
  g.fillStyle = lin(g, 0, -0.68, 0, -0.42, [[0, 'rgba(215,242,255,0.95)'], [1, 'rgba(110,170,210,0.9)']]); g.beginPath(); g.moveTo(-0.01, -0.43); g.lineTo(-0.01, -0.67); g.lineTo(0.235, -0.67); g.quadraticCurveTo(0.27, -0.67, 0.29, -0.58); g.lineTo(0.325, -0.43); g.closePath(); g.fill();
  g.fillStyle = hx(col, '#000000', 0.5); g.fillRect(0.115, -0.67, 0.022, 0.24);                                // window post
  g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(-0.5, -0.31, 0.88, 0.04);                                       // sill in shade
  g.restore();
  // the boom, in picture space: foot on the house, elbow up high, tip at (tx, ty)
  const fx = x + dd * s * 0.2, fy = base - s * 0.5, ex = (x + tx) / 2, ey = Math.min(base - s, ty - s * 0.4);
  const P = (ax, ay, bx, by, t) => [ax + (bx - ax) * t, ay + (by - ay) * t];
  g.lineCap = 'round';
  const ram = (a, b) => { g.strokeStyle = '#2c2e36'; g.lineWidth = s * 0.05; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); g.stroke(); g.strokeStyle = '#d4d8e0'; g.lineWidth = s * 0.024; g.beginPath(); g.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); g.lineTo(b[0], b[1]); g.stroke(); };
  ram([x + dd * s * 0.34, base - s * 0.34], P(fx, fy, ex, ey, 0.55));
  limb(g, [[fx, fy + s * 0.012, s * 0.06], [ex, ey + s * 0.012, s * 0.048], [tx, ty + s * 0.012, s * 0.034]], dk, s * 0.012);
  limb(g, [[fx, fy, s * 0.06], [ex, ey, s * 0.048]], lin(g, 0, Math.min(fy, ey) - s * 0.06, 0, Math.max(fy, ey) + s * 0.06, [[0, lt], [1, col]]));
  limb(g, [[ex, ey, s * 0.048], [tx, ty, s * 0.034]], col);
  ram(P(fx, fy, ex, ey, 0.72), P(ex, ey, tx, ty, 0.3));
  disc(g, fx, fy, s * 0.03, '#2a2b32'); disc(g, ex, ey, s * 0.026, '#2a2b32');
  // the bucket curls back toward the machine
  const a = Math.atan2(ty - ey, tx - ex), nx = -Math.sin(a), ny = Math.cos(a), k = (nx * (x - tx) + ny * (base - ty)) >= 0 ? 1 : -1, b = s * 0.17;
  g.save(); g.translate(tx, ty); g.rotate(a); g.scale(b, b * k);
  g.fillStyle = lin(g, 0, -0.5, 0, 1.1, [[0, '#6a6e7a'], [1, '#26272e']]);
  g.beginPath(); g.moveTo(-0.35, -0.42); g.lineTo(0.45, -0.38); g.bezierCurveTo(1.0, -0.2, 1.0, 0.75, 0.3, 1.05); g.lineTo(-0.1, 0.95); g.bezierCurveTo(0.3, 0.55, 0.25, 0.2, -0.35, 0.12); g.closePath(); g.fill();
  g.fillStyle = '#c8ccd4'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-0.08 + i * 0.16, 0.93 + i * 0.045); g.lineTo(-0.2 + i * 0.16, 1.22 + i * 0.03); g.lineTo(0.06 + i * 0.16, 0.99 + i * 0.03); g.closePath(); g.fill(); }
  g.restore(); disc(g, tx, ty, s * 0.022, '#17181e');
}
// a pressurised six-wheel rover facing right: sprung mesh wheels, a hull with a raked windscreen, roof gear, lamps
export function rover(g, x, base, s, col = '#d8dce0', o = {}) {
  if (!(s > 0)) return;
  const lt = hx(col, '#ffffff', 0.45), dk = hx(col, '#000000', 0.5), mid = s >= 20, fine = s >= 30, px = 1 / s;
  contact(g, x, base, s * 0.66, Math.max(1, s * 0.06), 0.36);
  g.save(); g.translate(x, base); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const k of [-0.31, 0.05, 0.41]) disc(g, k, -0.15, 0.12, '#0c0c10');                                    // the far-side wheels
  g.strokeStyle = '#2a2c34'; g.lineWidth = 0.035; g.beginPath(); g.moveTo(-0.36, -0.14); g.lineTo(-0.18, -0.25); g.lineTo(0, -0.14); g.moveTo(-0.18, -0.25); g.lineTo(0.2, -0.27); g.lineTo(0.36, -0.14); g.stroke();   // the bogie
  // hull
  const hull = () => { g.beginPath(); g.moveTo(-0.5, -0.27); g.quadraticCurveTo(-0.53, -0.5, -0.42, -0.525); g.lineTo(0.14, -0.545); g.bezierCurveTo(0.29, -0.545, 0.39, -0.47, 0.465, -0.37); g.bezierCurveTo(0.52, -0.34, 0.535, -0.26, 0.5, -0.215); g.lineTo(-0.45, -0.2); g.quadraticCurveTo(-0.5, -0.205, -0.5, -0.27); g.closePath(); };
  g.fillStyle = lin(g, 0, -0.55, 0, -0.2, [[0, lt], [0.4, col], [1, dk]]); hull(); g.fill();
  g.save(); hull(); g.clip();
  g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(-0.55, -0.285, 1.1, 0.1);                                        // the belly in shade
  g.fillStyle = lin(g, -0.52, 0, -0.3, 0, [[0, 'rgba(255,230,200,0.3)'], [1, 'rgba(255,230,200,0)']]); g.fillRect(-0.55, -0.56, 0.25, 0.3);
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(-0.44, -0.515, 0.56, Math.max(0.018, px * 0.5));           // gleam along the roof line
  g.restore();
  // glass: the raked windscreen, and a side port when there is room
  const screen = () => { g.beginPath(); g.moveTo(0.15, -0.505); g.bezierCurveTo(0.27, -0.505, 0.365, -0.45, 0.435, -0.365); g.lineTo(0.17, -0.355); g.quadraticCurveTo(0.135, -0.355, 0.135, -0.39); g.lineTo(0.135, -0.49); g.quadraticCurveTo(0.135, -0.505, 0.15, -0.505); g.closePath(); };
  g.fillStyle = 'rgba(16,20,30,0.75)'; screen(); g.fill();
  g.save(); g.translate(0.285, -0.43); g.scale(0.9, 0.86); g.translate(-0.285, 0.43); g.fillStyle = o.glass || 'rgba(255,200,120,0.9)'; screen(); g.fill(); g.clip();
  g.fillStyle = lin(g, 0.13, -0.52, 0.34, -0.36, [[0, 'rgba(255,255,255,0.55)'], [0.5, 'rgba(255,255,255,0.08)'], [1, 'rgba(0,0,0,0.12)']]); g.fillRect(0.1, -0.52, 0.36, 0.18); g.restore();
  if (mid) {
    g.fillStyle = 'rgba(16,20,30,0.75)'; g.beginPath(); g.roundRect(-0.115, -0.485, 0.17, 0.105, 0.03); g.fill(); g.fillStyle = o.glass || 'rgba(255,200,120,0.9)'; g.beginPath(); g.roundRect(-0.1, -0.472, 0.14, 0.08, 0.022); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = Math.max(0.012, px * 0.5); g.beginPath(); g.moveTo(-0.2, -0.5); g.lineTo(-0.2, -0.24); g.moveTo(0.095, -0.5); g.lineTo(0.095, -0.24); g.moveTo(-0.48, -0.335); g.lineTo(0.49, -0.335); g.stroke();   // panel lines
    g.fillStyle = hx(col, '#30343e', 0.6); g.beginPath(); g.roundRect(-0.46, -0.5, 0.2, 0.12, 0.02); g.fill();                                               // rear equipment bay
    if (fine) { g.fillStyle = 'rgba(0,0,0,0.3)'; for (let k = 0; k < 4; k++) g.fillRect(-0.44 + k * 0.045, -0.48, 0.02, 0.08); g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 0.012; g.beginPath(); g.moveTo(-0.16, -0.36); g.lineTo(-0.12, -0.36); g.stroke(); }
  }
  g.fillStyle = hx(col, '#30343e', 0.5); g.beginPath(); g.roundRect(-0.2, -0.585, 0.3, 0.05, 0.02); g.fill();                                               // roof rack
  if (o.dish !== false) {
    g.strokeStyle = '#9096a0'; g.lineWidth = Math.max(0.025, px * 0.7); g.beginPath(); g.moveTo(-0.3, -0.52); g.lineTo(-0.3, -0.76); g.stroke();
    g.save(); g.translate(-0.3, -0.8); g.rotate(-0.5); g.fillStyle = lin(g, -0.1, 0, 0.1, 0, [[0, '#f4f6fa'], [1, '#8a909c']]); g.beginPath(); g.ellipse(0, 0, 0.1, 0.05, 0, 0, Math.PI); g.fill(); disc(g, 0, 0, 0.1, '#c4cad4', 0.018);
    g.strokeStyle = '#6a707c'; g.lineWidth = Math.max(0.012, px * 0.4); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -0.075); g.stroke(); disc(g, 0, -0.08, 0.016, '#ffd080'); g.restore();
  } else if (mid) { g.strokeStyle = '#9096a0'; g.lineWidth = Math.max(0.014, px * 0.5); g.beginPath(); g.moveTo(-0.38, -0.52); g.lineTo(-0.41, -0.7); g.stroke(); }
  // lamps
  disc(g, 0.5, -0.275, 0.03, '#fff4d0'); disc(g, -0.505, -0.33, 0.018, 'rgba(255,70,50,0.95)');
  // the near wheels: tyre, tread, rim, hub
  for (const k of [-0.36, 0, 0.36]) {
    disc(g, k, -0.14, 0.14, '#15151b');
    if (mid) { g.strokeStyle = '#3a3c46'; g.lineWidth = 0.022; g.setLineDash([0.03, 0.028]); g.beginPath(); g.arc(k, -0.14, 0.124, 0, 7); g.stroke(); g.setLineDash([]); }
    g.fillStyle = rad(g, k - 0.03, -0.17, 0, k, -0.14, 0.085, [[0, '#9aa0ac'], [1, '#4a4e5a']]); g.beginPath(); g.arc(k, -0.14, 0.08, 0, 7); g.fill();
    if (fine) { g.strokeStyle = '#2c2e36'; g.lineWidth = 0.014; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + k * 5; g.moveTo(k, -0.14); g.lineTo(k + Math.cos(a) * 0.078, -0.14 + Math.sin(a) * 0.078); } g.stroke(); }
    disc(g, k, -0.14, 0.03, '#c8ccd6');
  }
  g.restore();
  if (s >= 12) glow(g, x + s * 0.5, base - s * 0.275, s * 0.14, 'rgba(255,240,200,A)', 0.55);
  if (o.beam) { g.fillStyle = lin(g, x + s * 0.5, 0, x + s * 1.6, 0, [[0, 'rgba(255,240,200,0.5)'], [1, 'rgba(255,240,200,0)']]); poly(g, [[x + s * 0.5, base - s * 0.3], [x + s * 1.6, base - s * 0.5], [x + s * 1.6, base]], g.fillStyle); }
}
// a maglev line with a train: guideway from x0 to x1 at y on pylons, a streamlined train from tx (nose to the right)
export function train(g, x0, x1, y, tx, len = 60, col = '#e0e4ea') {
  for (let x = x0 + 8; x < x1; x += 22) { poly(g, [[x - 0.6, y + 1], [x + 2.2, y + 1], [x + 1.7, y + 9], [x - 0.1, y + 9]], lin(g, x - 1, 0, x + 2.4, 0, [[0, '#6a6e7a'], [1, '#34363e']])); g.fillStyle = '#3c3e48'; g.fillRect(x - 1.8, y + 1.2, 5.2, 1.2); }
  g.fillStyle = lin(g, 0, y, 0, y + 2.2, [[0, '#7c808c'], [1, '#3e404a']]); g.fillRect(x0, y, x1 - x0, 2);
  g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(x0, y, x1 - x0, 0.5);
  if (!(len > 0)) return;
  const th = Math.max(6, Math.min(9, len * 0.125)), yb = y - 0.7, yt = y - th, nl = Math.min(len * 0.34, th * 3.2), xe = tx + len;
  g.fillStyle = 'rgba(130,220,255,0.55)'; g.fillRect(tx + 2, yb - 0.1, len - nl * 0.4, 0.9);                    // the levitation glow
  const hull = () => { g.beginPath(); g.moveTo(tx + 0.6, yb); g.bezierCurveTo(tx - 0.6, yb - th * 0.45, tx + 0.6, yt, tx + 4, yt); g.lineTo(xe - nl, yt); g.bezierCurveTo(xe - nl * 0.5, yt, xe - nl * 0.14, yt + th * 0.42, xe - 0.3, yb - th * 0.14); g.quadraticCurveTo(xe + 0.5, yb - 0.2, xe - 2, yb); g.closePath(); };
  g.fillStyle = lin(g, 0, yt, 0, yb, [[0, mix(col, '#ffffff', 0.6)], [0.45, col], [1, mix(col, '#000000', 0.5)]]); hull(); g.fill();
  g.save(); hull(); g.clip();
  g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(tx, yb - th * 0.2, len, th * 0.2);                               // the skirt
  g.fillStyle = 'rgba(224,70,50,0.9)'; g.fillRect(tx, yb - th * 0.34, len, th * 0.09);                          // livery stripe
  const wy = yt + th * 0.24, wh = th * 0.27, wx1 = xe - nl * 0.86;
  g.fillStyle = '#161c2a'; g.beginPath(); g.roundRect(tx + 2.6, wy, wx1 - tx - 2.6, wh, wh * 0.4); g.fill();
  g.fillStyle = 'rgba(255,214,150,0.92)'; for (let x = tx + 3.6; x < wx1 - 3; x += 4.5) g.fillRect(x, wy + wh * 0.18, 2.8, wh * 0.64);
  g.fillStyle = lin(g, xe - nl, 0, xe, 0, [[0, 'rgba(170,230,255,0.95)'], [1, 'rgba(60,110,160,0.95)']]);     // the driver's glass, raked with the nose
  g.beginPath(); g.moveTo(xe - nl * 0.78, wy); g.bezierCurveTo(xe - nl * 0.55, wy, xe - nl * 0.38, wy + wh * 0.5, xe - nl * 0.27, wy + wh * 1.25); g.lineTo(xe - nl * 0.78, wy + wh); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.5; const cars = Math.max(1, Math.round(len / 24)); g.beginPath(); for (let i = 1; i < cars; i++) { const cx = tx + (len - nl) * i / cars + 1; g.moveTo(cx, yt); g.lineTo(cx, yb); } g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(tx + 4, yt + 0.25, len - nl - 4, 0.5);
  g.restore();
  glow(g, xe - 0.5, yb - th * 0.2, 4, 'rgba(255,244,210,A)', 0.7); disc(g, xe - 1, yb - th * 0.2, 0.6, '#fffbe8');
}
// a person in a surface suit standing on base, total height h, facing dir (1 right, -1 left): helmet with a visor,
// life-support pack, jointed arms and legs, boots; lit from the left, with a contact shadow.
// o.arm raises the near arm (hand at x + dir*0.34h, base - 0.95h); o.visor = visor colour;
// o.pose = 'stand' | 'stride' | 'ease' | 'walk' | 'kneel' | 'work' (default: one of the first three, fixed by where
// the figure stands); o.shadow = false leaves the contact shadow off (a figure not standing on ground)
export function figure(g, x, base, h, col = '#e8e4dc', o = {}) {
  if (!(h > 0)) return;
  const d = o.dir ?? 1, big = h >= 26, mid = h >= 17;
  const pose = o.pose || ['stand', 'stride', 'ease'][Math.abs(Math.round(x * 7.3 + base * 3.1 + h * 11.7)) % 3];
  const lt = hx(col, '#ffffff', 0.38), dk = hx(col, '#000000', 0.42), farC = hx(col, '#141828', 0.34), trim = hx(col, '#343844', 0.62), vis = o.visor || '#ffb040';
  // joints in units of h: X toward the facing side, Y up
  let nk = [0.055, 0.25], na = [0.05, 0.055], fk = [-0.065, 0.25], fa = [-0.085, 0.055], drop = 0, lean = 0;
  if (pose === 'stride') { nk = [0.095, 0.255]; na = [0.12, 0.055]; fk = [-0.07, 0.25]; fa = [-0.14, 0.06]; }
  else if (pose === 'ease') { nk = [0.075, 0.25]; na = [0.09, 0.055]; fk = [-0.07, 0.25]; fa = [-0.12, 0.055]; }
  else if (pose === 'walk') { nk = [0.13, 0.27]; na = [0.185, 0.06]; fk = [-0.05, 0.235]; fa = [-0.19, 0.09]; lean = 0.02; }
  else if (pose === 'kneel') { drop = 0.17; nk = [0.19, 0.3]; na = [0.17, 0.055]; fk = [0.03, 0.055]; fa = [-0.17, 0.045]; lean = 0.03; }
  const hy = 0.46 - drop;
  if (o.shadow !== false) contact(g, x + d * h * 0.03, base, h * 0.3, Math.max(0.8, h * 0.045), 0.34);
  g.save(); g.translate(x, base); g.scale(h, h);
  const X = (v) => v * d, U = (p, q) => [X(p[0]), -p[1], q];                       // unit point -> canvas, with a radius
  const suit = lin(g, -0.19, 0, 0.19, 0, [[0, lt], [0.42, col], [1, dk]]);
  const boot = (a, c) => { const ax = X(a[0]), s = d; g.fillStyle = c; g.beginPath(); g.moveTo(ax - s * 0.06, -a[1] + 0.055); g.lineTo(ax - s * 0.06, -a[1] - 0.03); g.quadraticCurveTo(ax + s * 0.03, -a[1] - 0.05, ax + s * 0.065, -a[1] - 0.005); g.quadraticCurveTo(ax + s * 0.125, -a[1] + 0.005, ax + s * 0.122, -a[1] + 0.055); g.closePath(); g.fill(); };
  // far leg, far arm
  limb(g, [U([-0.04, hy], 0.068), U(fk, 0.056), U(fa, 0.047)], farC); boot(fa, hx(trim, '#000000', 0.35));
  const sh = [0.07 + lean, 0.735 - drop];
  let ne, nh, fe = null, fh = null;
  if (o.arm) { ne = [0.245 + lean, 0.785 - drop]; nh = [0.34, 0.95]; fe = [0.115 + lean, 0.6 - drop]; fh = [0.14 + lean, 0.475 - drop]; }
  else if (pose === 'work') { ne = [0.17, 0.6]; nh = [0.3, 0.66]; fe = [0.16, 0.57]; fh = [0.285, 0.585]; }
  else if (pose === 'kneel') { ne = [0.17 + lean, 0.47]; nh = [0.27, 0.36]; }
  else { ne = [0.138, 0.595]; nh = [0.2, 0.45]; if (pose === 'walk') { fe = [-0.02, 0.6]; fh = [-0.11, 0.5]; } }
  if (fe) { limb(g, [U([sh[0] - 0.04, sh[1]], 0.052), U(fe, 0.044), U(fh, 0.04)], farC); disc(g, X(fh[0]), -fh[1], 0.043, hx(trim, '#000000', 0.3)); }
  // the life-support pack on the back
  const pk = hx(col, '#4c5464', 0.42), bx = X(-0.235 + lean), bw = 0.155;
  g.fillStyle = lin(g, -0.25, 0, 0.25, 0, [[0, hx(pk, '#ffffff', 0.3)], [1, hx(pk, '#000000', 0.45)]]); g.beginPath(); g.roundRect(d > 0 ? bx : bx - bw, -(0.815 - drop), bw, 0.33, 0.035); g.fill();
  if (big) { g.strokeStyle = '#8a909c'; g.lineWidth = 0.012; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(-0.2 + lean), -(0.81 - drop)); g.lineTo(X(-0.215 + lean), -(0.985 - drop)); g.stroke(); disc(g, X(-0.215 + lean), -(0.985 - drop), 0.014, 'rgba(255,90,70,0.95)');
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(Math.min(bx, bx + d * bw), -(0.7 - drop), bw, 0.014); }
  // near leg, then the torso over the hips
  limb(g, [U([0.035, hy], 0.07), U(nk, 0.058), U(na, 0.05)], suit);
  if (big) disc(g, X(nk[0] + 0.012), -nk[1], 0.034, 'rgba(0,0,0,0.07)');
  boot(na, trim);
  if (big) { g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(X(na[0]) - (d > 0 ? 0.06 : 0.122), -0.012, 0.182, 0.012); }
  const T = (px, py) => [X(px + lean * Math.max(0, (py - 0.44) / 0.36)), -(py - drop)];
  const bz = (a, b, c) => g.bezierCurveTo(...T(...a), ...T(...b), ...T(...c));
  g.fillStyle = suit; g.beginPath(); g.moveTo(...T(-0.108, 0.44));
  bz([-0.128, 0.52], [-0.1, 0.6], [-0.126, 0.7]); bz([-0.138, 0.765], [-0.1, 0.805], [-0.05, 0.805]); g.lineTo(...T(0.06, 0.805));
  bz([0.115, 0.805], [0.142, 0.755], [0.137, 0.69]); bz([0.132, 0.6], [0.106, 0.54], [0.118, 0.44]); bz([0.1, 0.395], [-0.09, 0.395], [-0.108, 0.44]); g.fill();
  if (mid) { g.fillStyle = trim; g.beginPath(); g.roundRect(Math.min(X(0.04 + lean * 0.5), X(0.118 + lean * 0.5)), -(0.675 - drop), 0.078, 0.085, 0.012); g.fill();               // chest pack
    if (big) { disc(g, X(0.062 + lean * 0.5), -(0.648 - drop), 0.01, '#ff5a40'); disc(g, X(0.094 + lean * 0.5), -(0.648 - drop), 0.01, '#60e890'); g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(-0.13, -(0.478 - drop), 0.26, 0.016); } }
  // near arm with its glove, a soft shadow under it
  const arm = [U(sh, 0.058), U(ne, 0.047), U([nh[0] - (nh[0] - ne[0]) * 0.12, nh[1] - (nh[1] - ne[1]) * 0.12], 0.04)];
  limb(g, arm.map(([px, py, q]) => [px + 0.012, py + 0.012, q]), 'rgba(0,0,0,0.2)', 0.006);
  limb(g, arm, suit);
  if (big) disc(g, X(ne[0]), -ne[1], 0.028, 'rgba(0,0,0,0.12)');
  disc(g, X(nh[0]), -nh[1], 0.045, trim); if (mid) disc(g, X(nh[0]) - 0.012, -nh[1] - 0.012, 0.02, 'rgba(255,255,255,0.22)');
  // helmet: collar, shell, visor with a reflection
  const cx = X(0.012 + lean), cy = -(0.888 - drop), R = 0.112;
  g.fillStyle = trim; g.beginPath(); g.ellipse(cx, -(0.8 - drop), 0.082, 0.026, 0, 0, 7); g.fill();
  if (big) { g.strokeStyle = trim; g.lineWidth = 0.02; g.beginPath(); g.moveTo(X(-0.11 + lean), -(0.76 - drop)); g.quadraticCurveTo(X(-0.12 + lean), -(0.83 - drop), X(-0.07 + lean), -(0.845 - drop)); g.stroke(); }
  g.fillStyle = rad(g, cx - 0.045, cy - 0.05, 0.005, cx, cy, R * 1.05, [[0, hx(col, '#ffffff', 0.7)], [0.5, col], [1, dk]]); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(cx, cy, R * 0.9, 0, 7); g.clip();
  const vx = cx + d * 0.042;
  g.fillStyle = lin(g, 0, cy - 0.09, 0, cy + 0.09, [[0, hx(vis, '#ffffff', 0.5)], [0.45, vis], [1, hx(vis, '#000000', 0.55)]]); g.beginPath(); g.ellipse(vx, cy + 0.004, 0.08, 0.086, 0, 0, 7); g.fill();
  if (mid) { g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.012; g.beginPath(); g.ellipse(vx, cy + 0.004, 0.08, 0.086, 0, 0, 7); g.stroke(); }
  g.restore();
  disc(g, vx + d * 0.022 - 0.012, cy - 0.034, big ? 0.02 : 0.026, 'rgba(255,255,255,0.85)', big ? 0.013 : 0.026);
  if (big) { g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 0.012; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, R - 0.01, Math.PI * 0.95, Math.PI * 1.45); g.stroke(); }
  g.restore();
  g.lineCap = 'round';
}
// a few people as dark standing silhouettes (crowds, meetings); n people centred on x: head, neck, shoulders,
// arms and legs, of varied height, build and stance (arms down, akimbo, folded, one raised, a long coat)
export function people(g, r, x, base, n = 5, h = 22, col = '#141826', gap = 0.55) {
  for (let i = 0; i < n; i++) {
    const v1 = r(), v2 = r(), px = x + (i - (n - 1) / 2) * h * gap + (v1 - 0.5) * 3, ph = h * (0.88 + v2 * 0.2);
    if (!(ph > 0)) continue;
    const k = Math.floor(v1 * 9973) + i * 7, kind = k % 6, f = (k >> 3) % 2 ? 1 : -1, wide = 0.92 + ((k >> 4) % 4) * 0.06, hair = (k >> 6) % 3;
    g.save(); g.translate(px, base); g.scale(ph * wide, ph);
    g.fillStyle = lin(g, 0, -1, 0, -0.45, [[0, hx(col, '#a0a8c4', 0.13)], [0.5, hx(col, '#a0a8c4', 0.04)], [1, col]]);
    for (const s of [-1, 1]) {
      const st = kind === 4 ? 0.02 : 0;                                         // feet a little apart
      g.beginPath(); g.moveTo(-s * 0.006, -0.845); g.lineTo(s * 0.036, -0.845); g.bezierCurveTo(s * 0.06, -0.826, s * 0.13, -0.822, s * 0.152, -0.782);
      g.bezierCurveTo(s * 0.166, -0.74, s * 0.128, -0.66, s * 0.116, -0.58); g.bezierCurveTo(s * 0.11, -0.52, s * 0.124, -0.48, s * 0.127, -0.43);
      if (kind === 3) { g.bezierCurveTo(s * 0.14, -0.36, s * 0.16, -0.28, s * 0.168, -0.2); g.lineTo(-s * 0.006, -0.2); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(s * 0.022, -0.22); g.lineTo(s * 0.092, -0.22); g.lineTo(s * 0.08, -0.03); g.lineTo(s * 0.118, 0); g.lineTo(s * 0.026, 0); g.closePath(); g.fill(); }
      else { g.lineTo(s * (0.112 + st), -0.22); g.lineTo(s * (0.096 + st * 2), -0.035); g.lineTo(s * (0.132 + st * 2), 0); g.lineTo(s * (0.03 + st * 2), 0); g.lineTo(s * (0.03 + st * 2), -0.04); g.lineTo(s * 0.012, -0.4); g.lineTo(-s * 0.006, -0.42); g.closePath(); g.fill(); }
      // the arm on this side
      let e = [0.16, -0.62], hd = [0.152, -0.465];
      if (kind === 1 && s === f) { e = [0.215, -0.86]; hd = [0.255, -1.0]; }     // raised
      else if (kind === 2) { e = [0.238, -0.63]; hd = [0.125, -0.52]; }          // akimbo
      else if (kind === 5) { e = [0.165, -0.61]; hd = [0.02, -0.6 - (s > 0 ? 0.02 : 0)]; }   // folded
      limb(g, [[s * 0.128, -0.775, 0.04], [s * e[0], e[1], 0.033], [s * hd[0], hd[1], 0.028]], g.fillStyle);
    }
    g.fillRect(-0.03, -0.875, 0.06, 0.05);
    if (hair === 0) { g.beginPath(); g.ellipse(-f * 0.012, -0.895, 0.084, 0.1, 0, 0, 7); g.fill(); }
    g.beginPath(); g.ellipse(f * 0.008, -0.918, 0.07, 0.082, 0, 0, 7); g.fill();
    g.restore();
  }
}

// ---- unchanged pieces ----
// a chimney stack with a smoke plume drifting to +dx; smoke colour '#rrggbb' (null = none)
export function stack(g, r, x, base, w, h, col = '#4a4038', smoke = '#c8c0b8', dx = 30, a = 0.5) {
  poly(g, [[x - w / 2, base], [x - w * 0.36, base - h], [x + w * 0.36, base - h], [x + w / 2, base]], shade(g, x - w / 2, w, col));
  g.fillStyle = 'rgba(200,60,40,0.8)'; g.fillRect(x - w * 0.38, base - h + 2, w * 0.76, 1.6);
  if (smoke) for (let i = 0; i < 5; i++) billow(g, r, x + dx * i / 4 * (0.6 + i * 0.2), base - h - 4 - i * 7, 10 + i * 9, 6 + i * 4, smoke, a * (1 - i * 0.15), 5);
}
// a hyperboloid cooling tower with steam
export function cooling(g, r, x, base, w, h, col = '#b0aaa0', steam = true) {
  g.fillStyle = shade(g, x - w / 2, w, col); g.beginPath(); g.moveTo(x - w / 2, base); g.quadraticCurveTo(x - w * 0.22, base - h * 0.6, x - w * 0.34, base - h); g.lineTo(x + w * 0.34, base - h); g.quadraticCurveTo(x + w * 0.22, base - h * 0.6, x + w / 2, base); g.fill();
  disc(g, x, base - h, w * 0.34, mix(col, '#000000', 0.5), w * 0.06);
  if (steam) for (let i = 0; i < 4; i++) billow(g, r, x + i * 5, base - h - 5 - i * 9, 16 + i * 10, 9 + i * 4, '#ffffff', 0.5 - i * 0.09, 6);
}
// a row of tilted solar panels: n panels from x, each w wide, facing the light
export function panels(g, x, base, n = 4, w = 16, h = 9, col = '#1c3a7a') {
  for (let i = 0; i < n; i++) { const px = x + i * (w + 3);
    g.fillStyle = '#2a2c34'; g.fillRect(px + w / 2 - 0.6, base - h * 0.5, 1.2, h * 0.5);
    poly(g, [[px, base - h * 0.35], [px + w * 0.85, base - h], [px + w, base - h * 0.9], [px + w * 0.15, base - h * 0.25]], lin(g, px, base - h, px + w, base, [[0, mix(col, '#9fd0ff', 0.6)], [0.5, col], [1, mix(col, '#000000', 0.4)]]), 'rgba(200,225,255,0.5)', 0.5);
    g.strokeStyle = 'rgba(190,215,255,0.35)'; g.lineWidth = 0.4; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(px + w * 0.85 * k / 4, base - h * 0.35 - h * 0.65 * k / 4); g.lineTo(px + w * 0.15 + w * 0.85 * k / 4, base - h * 0.25 - h * 0.65 * k / 4); g.stroke(); } }
}
// a wind turbine, blades at angle a
export function turbine(g, x, base, h, a = 0.4, col = '#e8ecf0') {
  poly(g, [[x - h * 0.025, base], [x - h * 0.012, base - h], [x + h * 0.012, base - h], [x + h * 0.025, base]], lin(g, x - 2, 0, x + 2, 0, [[0, col], [1, mix(col, '#000000', 0.45)]]));
  for (let i = 0; i < 3; i++) { const b = a + i * Math.PI * 2 / 3, L = h * 0.42; poly(g, [[x, base - h], [x + Math.cos(b + 0.09) * L * 0.5, base - h + Math.sin(b + 0.09) * L * 0.5], [x + Math.cos(b) * L, base - h + Math.sin(b) * L]], col); }
  disc(g, x, base - h, h * 0.025, '#ffffff');
}
// a dish antenna pointing at angle a (radians, -PI/2 = up)
export function dish(g, x, base, s, a = -1.0, col = '#d8dce4') {
  g.fillStyle = '#3a3c46'; poly(g, [[x - s * 0.25, base], [x, base - s * 0.6], [x + s * 0.25, base]], '#3a3c46');
  g.save(); g.translate(x, base - s * 0.7); g.rotate(a + Math.PI / 2);
  g.fillStyle = lin(g, -s * 0.5, 0, s * 0.5, 0, [[0, mix(col, '#ffffff', 0.4)], [1, mix(col, '#000000', 0.5)]]); g.beginPath(); g.ellipse(0, 0, s * 0.5, s * 0.2, 0, 0, Math.PI); g.fill();
  disc(g, 0, 0, s * 0.5, mix(col, '#000000', 0.35), s * 0.06); g.strokeStyle = '#30323a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-s * 0.3, 0); g.lineTo(0, -s * 0.38); g.lineTo(s * 0.3, 0); g.stroke(); disc(g, 0, -s * 0.38, 1.3, '#ffd080');
  g.restore();
}
// a lattice mast / pylon with a beacon; o.arms draws power-line arms
export function mast(g, x, base, h, col = '#8a8f9a', o = {}) {
  const w = h * 0.12; g.strokeStyle = col; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x - w, base); g.lineTo(x, base - h); g.lineTo(x + w, base);
  for (let i = 0; i < 6; i++) { const t0 = i / 6, t1 = (i + 1) / 6; g.moveTo(x - w * (1 - t0), base - h * t0); g.lineTo(x + w * (1 - t1), base - h * t1); g.moveTo(x + w * (1 - t0), base - h * t0); g.lineTo(x - w * (1 - t1), base - h * t1); }
  if (o.arms) for (const k of [0.72, 0.86]) { g.moveTo(x - h * 0.2, base - h * k); g.lineTo(x + h * 0.2, base - h * k); }
  g.stroke(); glow(g, x, base - h, 7, `rgba(${o.beacon || '255,80,60'},A)`, 0.9); disc(g, x, base - h, 1.1, '#ffffff');
}
// a crane / gantry arm
export function crane(g, x, base, h, reach, col = '#d0a030') {
  g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, base); g.lineTo(x, base - h); g.lineTo(x + reach, base - h * 0.92); g.moveTo(x, base - h); g.lineTo(x - reach * 0.3, base - h * 0.96); g.stroke();
  g.lineWidth = 0.5; g.beginPath(); g.moveTo(x, base - h * 1.12); g.lineTo(x + reach, base - h * 0.92); g.moveTo(x, base - h * 1.12); g.lineTo(x, base - h); g.moveTo(x + reach * 0.8, base - h * 0.93); g.lineTo(x + reach * 0.8, base - h * 0.5); g.stroke();
  g.fillStyle = '#50545e'; g.fillRect(x + reach * 0.8 - 3, base - h * 0.5, 6, 4);
}
// a pipeline running along the ground from x0 to x1 at y, on supports
export function pipe(g, x0, x1, y, th = 3, col = '#a8a090') { g.fillStyle = lin(g, 0, y - th, 0, y, [[0, mix(col, '#ffffff', 0.45)], [1, mix(col, '#000000', 0.5)]]); g.fillRect(x0, y - th, x1 - x0, th); g.fillStyle = '#2c2c32'; for (let x = x0 + 6; x < x1; x += 18) g.fillRect(x, y, 1.5, th * 1.2), g.fillRect(x - 0.5, y - th - 0.5, 2.5, th + 1); }
// a mine headframe (A-frame with a wheel) over a shaft
export function headframe(g, x, base, h, col = '#5a4a40') { g.strokeStyle = col; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x - h * 0.3, base); g.lineTo(x, base - h); g.lineTo(x + h * 0.12, base); g.moveTo(x, base - h); g.lineTo(x + h * 0.55, base); g.moveTo(x - h * 0.15, base - h * 0.5); g.lineTo(x + h * 0.27, base - h * 0.5); g.stroke(); g.lineWidth = 1; g.beginPath(); g.arc(x, base - h, h * 0.12, 0, 7); g.stroke(); }
// rows of small lights (a distant city / base) between x0..x1 at y
export function lights(g, r, x0, x1, y, n = 40, col = '255,214,150', spread = 4) { for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), yy = y + (r() - 0.5) * spread; g.fillStyle = `rgba(${col},${0.4 + r() * 0.6})`; g.fillRect(x, yy, 1 + r(), 0.9); } glow(g, (x0 + x1) / 2, y, (x1 - x0) * 0.6, `rgba(${col},A)`, 0.18); }
