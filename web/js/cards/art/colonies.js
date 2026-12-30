// colonies.js -- the pictures of the 11 Colonies tiles (the colony view's big picture). TOOL ONLY, like the card
// painters: tools/render_colony_art.mjs paints them to web/assets/colonyart/<slug>.webp (720x360) and the app loads
// those files. Each painter is (g, r) => {...} in the cards' 360x180 space with the card kit (kit.js), seeded by the
// colony's name. The hero is the moon itself, recognisable by its real surface, with its parent world in the sky and
// a hint of the colony and what it trades.
import * as K from './kit.js';
const { W, H } = K;
const TAU = Math.PI * 2, D = Math.PI / 180;

// ---------------------------------------------------------------- an orthographic globe
// globe(cx, cy, R, {pitch, roll, lon0}) -> helpers that place things by latitude / longitude (degrees) on a sphere seen
// from outside: pitch > 0 tips the north pole toward us, roll turns the picture (degrees).
function globe(cx, cy, R, o = {}) {
  const b = (o.pitch || 0) * D, t = (o.roll || 0) * D, cb = Math.cos(b), sb = Math.sin(b), ct = Math.cos(t), st = Math.sin(t), l0 = o.lon0 || 0;
  const p = (lat, lon) => { const f = lat * D, l = (lon - l0) * D, x = Math.cos(f) * Math.sin(l), y = Math.sin(f), z = Math.cos(f) * Math.cos(l);
    const y2 = y * cb - z * sb, z2 = y * sb + z * cb; return [cx + R * (x * ct - y2 * st), cy - R * (x * st + y2 * ct), z2]; };
  // a point clamped onto the limb when it is round the back (for filled regions that run over the edge)
  const pc = (lat, lon) => { const q = p(lat, lon); if (q[2] >= 0) return q; const dx = q[0] - cx, dy = q[1] - cy, k = R / (Math.hypot(dx, dy) || 1); return [cx + dx * k, cy + dy * k, 0]; };
  // draw in a local frame at (lat, lon): screen-oriented, foreshortened toward the limb; fn(g, s = px per degree, z)
  const at = (g, lat, lon, fn) => { const [x, y, z] = p(lat, lon); if (z <= 0.04) return; const a = Math.atan2(y - cy, x - cx); g.save(); g.translate(x, y); g.rotate(a); g.scale(z, 1); g.rotate(-a); fn(g, R * D, z); g.restore(); };
  // a polyline over the surface (broken where it goes round the back)
  const path = (g, pts) => { g.beginPath(); let pen = false; for (const [la, lo] of pts) { const [x, y, z] = p(la, lo); if (z < 0) { pen = false; continue; } if (pen) g.lineTo(x, y); else g.moveTo(x, y); pen = true; } };
  const region = (g, pts) => { g.beginPath(); const q = pts.map(([la, lo]) => pc(la, lo)); const n = q.length; g.moveTo((q[0][0] + q[n - 1][0]) / 2, (q[0][1] + q[n - 1][1]) / 2); for (let i = 0; i < n; i++) { const a = q[i], c = q[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + c[0]) / 2, (a[1] + c[1]) / 2); } g.closePath(); };
  // a stand-in for "on the surface": the screen angle of the limb point nearest a direction
  return { cx, cy, R, p, pc, at, path, region };
}
// a wobbly line of [lat, lon] points between two places
const track = (r, la0, lo0, la1, lo1, n = 24, wob = 1.5) => { const pts = []; const ph = r() * 7; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([la0 + (la1 - la0) * t + Math.sin(t * 9 + ph) * wob, lo0 + (lo1 - lo0) * t + Math.cos(t * 7 + ph) * wob * 0.6]); } return pts; };
// a closed blob outline of [lat, lon] points around a centre, radius rr degrees (stretched by sx along longitude)
const patch = (r, la, lo, rr, sx = 1, wob = 0.3, n = 12) => { const pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 1 + (r() - 0.5) * 2 * wob; pts.push([la + Math.sin(a) * rr * k, lo + Math.cos(a) * rr * k * sx / Math.max(0.2, Math.cos(la * D))]); } return pts; };
// a scatter of soft blobs over the surface (mottling)
function mottle(g, r, G, n, cols, s0, s1, la0 = -80, la1 = 80, lo0 = -90, lo1 = 90) {
  for (let i = 0; i < n; i++) { const la = la0 + r() * (la1 - la0), lo = lo0 + r() * (lo1 - lo0), s = s0 + r() * (s1 - s0), c = cols[i % cols.length], e = 0.5 + r() * 0.6;
    G.at(g, la, lo, (g, u) => K.blob(g, r, 0, 0, s * u, s * u * e, c, 0.4, 8)); }
}
// a crater: a floor shaded from the light side, a lit far wall and rim; L = light [x, y] (unit), size a degrees
function crater(g, G, lat, lon, a, L, base = '#7a7670', o = {}) {
  G.at(g, lat, lon, (g, u) => {
    const rr = a * u, lx = L[0], ly = L[1];
    if (o.rays) { g.strokeStyle = o.rays; g.lineCap = 'round'; for (let i = 0; i < 14; i++) { const an = i / 14 * TAU + Math.sin(i * 7.7) * 0.3, l = rr * (2.2 + Math.abs(Math.sin(i * 3.3)) * 3.2); g.lineWidth = rr * (0.18 + Math.abs(Math.cos(i * 5.1)) * 0.3); g.beginPath(); g.moveTo(Math.cos(an) * rr, Math.sin(an) * rr); g.lineTo(Math.cos(an) * l, Math.sin(an) * l); g.stroke(); } K.disc(g, 0, 0, rr * 1.9, o.rays); }
    if (o.ejecta) K.disc(g, 0, 0, rr * 1.35, o.ejecta);
    g.fillStyle = K.lin(g, lx * rr, ly * rr, -lx * rr, -ly * rr, [[0, K.mix(base, '#000000', 0.55)], [0.55, base], [1, K.mix(base, '#ffffff', 0.4)]]);
    g.beginPath(); g.arc(0, 0, rr, 0, TAU); g.fill();
    if (o.peak) K.disc(g, -lx * rr * 0.1, -ly * rr * 0.1, rr * 0.18, K.mix(base, '#ffffff', 0.35));
    const a0 = Math.atan2(ly, lx);
    g.strokeStyle = K.mix(base, '#ffffff', 0.5, 0.7); g.lineWidth = Math.max(0.3, rr * 0.14); g.beginPath(); g.arc(0, 0, rr * 1.04, a0 - 1.3, a0 + 1.3); g.stroke();
    g.strokeStyle = K.mix(base, '#000000', 0.5, 0.45); g.beginPath(); g.arc(0, 0, rr * 1.06, a0 + Math.PI - 1.1, a0 + Math.PI + 1.1); g.stroke();
  });
}
// stand things on the limb: (0, 0) is the surface at screen angle ang (degrees, 0 = right, -90 = top), -y is outward
function onLimb(g, G, ang, fn, sink = 0.6, k = 1.3) {
  const a = ang * D; g.save(); g.translate(G.cx + Math.cos(a) * (G.R - sink), G.cy + Math.sin(a) * (G.R - sink)); g.rotate(a + Math.PI / 2); g.scale(k, k); fn(g); g.restore();
}
// the screen point of (x, y) in an onLimb frame (same ang / sink / k)
function limbPt(G, ang, x, y, sink = 0.6, k = 1.3) { const a = ang * D, t = a + Math.PI / 2, bx = G.cx + Math.cos(a) * (G.R - sink), by = G.cy + Math.sin(a) * (G.R - sink); return [bx + (x * Math.cos(t) - y * Math.sin(t)) * k, by + (x * Math.sin(t) + y * Math.cos(t)) * k]; }
// glows on the night side of a globe (lava, city lights), clipped to its disc
function nightGlows(g, G, L, pts, col, size, a = 0.9) {
  g.save(); g.beginPath(); g.arc(G.cx, G.cy, G.R - 0.5, 0, TAU); g.clip(); g.globalCompositeOperation = 'lighter';
  for (const [la, lo, k = 1] of pts) { const [x, y, z] = G.p(la, lo); if (z < 0.08) continue; const d = ((x - G.cx) * L[0] + (y - G.cy) * L[1]) / G.R; if (d > -0.05) continue; const s = size * k * (0.5 + z * 0.5);
    K.glow(g, x, y, s * 3, `rgba(${col},A)`, a * 0.5); K.disc(g, x, y, s * 0.45, `rgba(${col},${a})`, s * 0.45 * Math.max(0.3, z)); }
  g.restore();
}
// unit light vector
const unit = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
// Uranus: a pale cyan, almost featureless ball with faint bands and its thin rings seen near pole-on (tipped over)
function uranus(g, x, y, R, L) {
  const ring = (a0, a1) => { for (const [k, al, w] of [[1.55, 0.18, 0.012], [1.68, 0.32, 0.02], [1.78, 0.14, 0.01]]) { g.strokeStyle = `rgba(210,240,245,${al})`; g.lineWidth = Math.max(0.5, R * w); g.beginPath(); g.ellipse(x, y, R * k * 0.42, R * k, 0.25, a0, a1); g.stroke(); } };
  ring(Math.PI * 0.5, Math.PI * 1.5);
  K.sphere(g, x, y, R, (gg) => { gg.fillStyle = K.rad(gg, x - R * 0.3, y - R * 0.3, R * 0.1, x, y, R, [[0, '#d8fbf8'], [0.55, '#9fe0e2'], [1, '#5aa8bc']]); gg.fillRect(x - R, y - R, R * 2, R * 2);
    gg.save(); gg.translate(x, y); gg.rotate(0.25); for (let i = -4; i <= 4; i++) { gg.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(40,120,140,0.07)'; gg.fillRect(i * R * 0.22 - R * 0.11, -R, R * 0.22, R * 2); } gg.restore();
    K.disc(gg, x + R * 0.2, y - R * 0.1, R * 0.5, 'rgba(240,255,255,0.12)'); }, { light: L, atm: '#a8eef0', spec: 0.1, night: 0.86, rim: '#e8ffff' });
  ring(-Math.PI * 0.5, Math.PI * 0.5);
}
// a little glass greenhouse dome on the limb frame, glowing green with plants inside
function greenDome(g, r, x, rr, col = '#78e070') {
  K.dome(g, x, 0, rr, { h: 0.85, tint: '#c8ffc0', lit: `rgba(${K.hexRGB(col).join(',')},A)`, inner: (g) => { for (let i = 0; i < rr * 0.9; i++) { const px = x + (r() - 0.5) * rr * 1.5, h = rr * (0.2 + r() * 0.35); K.blob(g, r, px, -h * 0.5, rr * 0.16, h * 0.55, K.mix('#2f8a3a', '#a8f070', r()), 0.3, 6); } } });
}

// ---------------------------------------------------------------- the colonies
export const COLONY_ART = {
  // Io: sulphur-yellow and orange, freckled with black volcanic vents in red halos (Pele's great ring), an umbrella
  // plume over the limb; Jupiter fills the sky behind. Heat: a geothermal station by a vent, glowing pipes and domes
  Io: (g, r) => {
    K.backdrop(g, r, 'space', { stars: 120 });
    const L = unit([-0.8, -0.38]);
    K.planet(g, r, 308, 36, 112, 'jupiter', { light: L, night: 0.9 });
    const G = globe(150, 106, 68, { pitch: 8, roll: -6 });
    K.sphere(g, G.cx, G.cy, G.R, (gg) => {
      gg.fillStyle = K.rad(gg, G.cx - 30, G.cy - 26, 4, G.cx, G.cy, G.R, [[0, '#f4e27a'], [0.55, '#e4c24e'], [1, '#c8963a']]); gg.fillRect(G.cx - G.R, G.cy - G.R, G.R * 2, G.R * 2);
      for (const s of [1, -1]) { gg.fillStyle = 'rgba(150,96,50,0.5)'; G.region(gg, patch(r, s * 82, 0, 26, 3, 0.15, 16)); gg.fill(); }                  // the darker, browner poles
      gg.save(); gg.filter = 'blur(1.2px)'; mottle(gg, r, G, 30, ['rgba(214,128,48,0.5)', 'rgba(246,240,206,0.55)', 'rgba(190,176,70,0.4)', 'rgba(198,96,40,0.4)'], 4, 12, -70, 70); gg.restore();
      mottle(gg, r, G, 50, ['rgba(255,250,220,0.35)', 'rgba(170,90,40,0.35)'], 1.5, 4, -75, 75);
      // Pele: the great red ring, a dark vent in the middle
      gg.save(); gg.filter = 'blur(1.4px)'; G.at(gg, -18, 22, (g, u) => { g.strokeStyle = 'rgba(196,72,34,0.7)'; g.lineWidth = u * 3; g.beginPath(); g.ellipse(0, 0, u * 11, u * 9, 0.3, 0, TAU); g.stroke(); K.disc(g, 0, 0, u * 8, 'rgba(214,120,60,0.3)'); }); gg.restore();
      G.at(gg, -18, 22, (g, u) => K.blob(g, r, 0, 0, u * 1.8, u * 1.2, '#24160c', 0.5, 7));
      G.at(gg, 14, -30, (g, u) => { K.blob(g, r, 0, 0, u * 6, u * 4.5, '#2e2014', 0.3, 9); K.blob(g, r, u, 0, u * 3, u * 2, 'rgba(220,150,60,0.5)', 0.3, 7); });   // Loki's dark lava lake
      gg.save(); gg.filter = 'blur(1.6px)';
      const vents = []; for (let i = 0; i < 24; i++) vents.push([(r() - 0.5) * 120, (r() - 0.5) * 170, 0.7 + r() * 2]);
      for (const [la, lo, s] of vents) G.at(gg, la, lo, (g, u) => { K.blob(g, r, 0, 0, s * u * 3, s * u * 2.4, r() < 0.5 ? 'rgba(196,74,30,0.35)' : 'rgba(150,60,30,0.3)', 0.5, 9); });
      gg.restore();
      for (const [la, lo, s] of vents) G.at(gg, la, lo, (g, u) => { K.blob(g, r, 0, 0, s * u, s * u * 0.7, '#22160e', 0.55, 8); if (s > 1.6) K.blob(g, r, s * u * 0.6, 0, s * u * 0.6, s * u * 0.4, '#3a2414', 0.5, 6); });
    }, { light: L, night: 0.9, term: 0.16, rim: '#fff2b0', spec: 0.2 });
    nightGlows(g, G, L, [[10, 64], [-20, 72, 1.3], [-40, 60, 0.8], [0, 80, 0.8]], '255,120,40', 2.6);
    // the umbrella plume over the upper-left limb: a blue-white fountain falling back in a wide ring
    onLimb(g, G, -150, (g) => {
      // a soft dome of gas, brighter toward its rim where it falls back, a hot column in the middle
      g.save(); g.filter = 'blur(2.2px)';
      g.fillStyle = K.rad(g, 0, 2, 2, 0, 2, 30, [[0, 'rgba(200,215,255,0.04)'], [0.7, 'rgba(200,215,255,0.13)'], [0.92, 'rgba(215,226,255,0.22)'], [1, 'rgba(200,215,255,0)']]);
      g.beginPath(); g.moveTo(-28, 2); g.bezierCurveTo(-26, -34, 26, -34, 28, 2); g.closePath(); g.fill();
      g.fillStyle = K.lin(g, 0, 0, 0, -26, [[0, 'rgba(255,220,170,0.55)'], [1, 'rgba(220,230,255,0)']]); g.beginPath(); g.moveTo(-3, 0); g.lineTo(-1, -26); g.lineTo(1, -26); g.lineTo(3, 0); g.fill();
      g.restore();
      for (let i = 0; i < 40; i++) { const t = (r() - 0.5) * 2, w = 27 * t, y = -Math.sqrt(1 - t * t) * 25 * r(); K.disc(g, w * (0.8 + r() * 0.2), y, 0.3 + r() * 0.4, 'rgba(230,236,255,0.35)'); }
      K.glow(g, 0, -2, 7, 'rgba(255,190,110,A)', 0.8);
    });
    onLimb(g, G, -28, (g) => { g.scale(0.7, 0.7); g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const t = (i / 11 - 0.5) * 2; g.strokeStyle = `rgba(230,236,255,${0.1 + (1 - Math.abs(t)) * 0.16})`; g.lineWidth = 0.7; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(t * 6, -26, t * 15, 1); g.stroke(); } });
    // the heat colony on the top limb: a squat plant over a vent, glowing pipes, stacks venting, habitat domes
    onLimb(g, G, -84, (g) => {
      K.glow(g, 2, -6, 34, 'rgba(255,120,40,A)', 0.55);
      K.stack(g, r, 10, 0, 3.2, 20, '#4a4038', '#ffe0b0', 14, 0.35); K.stack(g, r, 15, 0, 2.6, 15, '#4a4038', '#ffe0b0', 12, 0.3);
      K.block(g, r, -6, 0, 18, 9, '#4a4450', { roof: 'arc', win: 0.6, winCol: '255,170,90', lit: '#fff0a0' });
      K.line(g, [[-20, 0.2], [-14, -1.4], [-6, -2]], 'rgba(255,150,60,0.95)', 1.4, true); K.line(g, [[12, -2], [18, -1.4], [24, 0.4]], 'rgba(255,150,60,0.95)', 1.4, true);
      K.dome(g, -18, 0.6, 7, { tint: '#ffd8a0', lit: 'rgba(255,190,110,A)' }); K.dome(g, 24, 0.6, 5.5, { tint: '#ffd8a0', lit: 'rgba(255,190,110,A)' });
    });
    K.shuttle(g, 262, 132, 30, -0.35, '#e0e2e6', { flame: 14 });
  },

  // Europa: white-tan ice cut by long rust-red double ridges and mottled chaos, Jupiter behind. Ocean: a drill station
  // on the limb, its bore glowing blue from the water below, and blue light welling up in the cracks
  Europa: (g, r) => {
    K.backdrop(g, r, 'space', { stars: 130 });
    const L = unit([-0.7, -0.5]);
    K.planet(g, r, 62, 54, 96, 'jupiter', { light: L, night: 0.92 });
    const G = globe(222, 104, 70, { pitch: 10, roll: 12 });
    K.sphere(g, G.cx, G.cy, G.R, (gg) => {
      gg.fillStyle = K.rad(gg, G.cx - 30, G.cy - 30, 4, G.cx, G.cy, G.R, [[0, '#f4f1e8'], [0.6, '#e2dccd'], [1, '#c8bca6']]); gg.fillRect(G.cx - G.R, G.cy - G.R, G.R * 2, G.R * 2);
      mottle(gg, r, G, 18, ['rgba(176,128,92,0.45)', 'rgba(150,104,76,0.35)', 'rgba(210,190,160,0.4)'], 6, 16, -60, 60);     // chaos terrain
      mottle(gg, r, G, 40, ['rgba(140,96,70,0.3)', 'rgba(255,255,250,0.4)'], 1.5, 4);
      // the lineae: long double ridges, rust-brown with a pale spine, and a fine web of younger cracks
      for (let i = 0; i < 14; i++) { const la0 = (r() - 0.5) * 150, lo0 = -100 + r() * 30, la1 = (r() - 0.5) * 150, lo1 = 70 + r() * 30, pts = track(r, la0, lo0, la1, lo1, 40, 3 + r() * 5), w = i < 6 ? 2.6 : 1.3;
        G.path(gg, pts); gg.strokeStyle = `rgba(150,78,46,${i < 6 ? 0.6 : 0.45})`; gg.lineWidth = w; gg.lineCap = 'round'; gg.stroke();
        if (i < 6) { G.path(gg, pts); gg.strokeStyle = 'rgba(255,248,236,0.55)'; gg.lineWidth = 0.6; gg.stroke(); } }
      for (let i = 0; i < 40; i++) { const la = (r() - 0.5) * 150, lo = (r() - 0.5) * 170, dl = (r() - 0.5) * 50, dn = (r() - 0.5) * 60; G.path(gg, track(r, la, lo, la + dl, lo + dn, 12, 1.2)); gg.strokeStyle = 'rgba(160,96,64,0.32)'; gg.lineWidth = 0.6; gg.stroke(); }
      crater(gg, G, -40, 10, 3.5, L, '#d8d0c0', { rays: 'rgba(255,255,255,0.22)' });                                           // Pwyll
      // ocean light welling up through a few cracks
      for (const [la, lo, s] of [[8, -24, 7], [-14, 12, 5], [26, 18, 4]]) G.at(gg, la, lo, (g, u) => { g.fillStyle = K.rad(g, 0, 0, 0, 0, 0, s * u * 1.6, [[0, 'rgba(110,220,255,0.6)'], [1, 'rgba(110,220,255,0)']]); g.fillRect(-s * u * 2, -s * u * 2, s * u * 4, s * u * 4);
        K.line(g, [[-s * u, s * u * 0.3], [-s * u * 0.2, -s * u * 0.1], [s * u * 0.5, s * u * 0.2], [s * u, -s * u * 0.3]], 'rgba(170,240,255,0.85)', 0.9); });
    }, { light: L, night: 0.9, term: 0.14, rim: '#f0f8ff', spec: 0.26 });
    // the drill station on the limb: a derrick over a bore, the shaft lit blue beneath it, water vapour venting
    onLimb(g, G, -62, (g) => {
      g.save(); g.beginPath(); g.rect(-30, 0, 60, 40); g.clip(); g.filter = 'blur(1px)'; g.fillStyle = K.lin(g, 0, 0, 0, 12, [[0, 'rgba(120,230,255,0.8)'], [1, 'rgba(40,120,220,0)']]); g.fillRect(-2.5, 0, 5, 12); g.restore();
      K.glow(g, 0, 0, 22, 'rgba(100,210,255,A)', 0.6);
      K.billow(g, r, 4, -26, 18, 22, '#e8f6ff', 0.25, 6);
      K.headframe(g, 0, 0, 24, '#c8ccd4'); K.line(g, [[0, -24], [0, 0]], 'rgba(150,230,255,0.9)', 1);
      K.hab(g, -26, 0, 18, 6, '#d8dce4', {}); K.tank(g, 12, 0, 6, 10, '#a8b4c0', { lit: '#ffffff' }); K.dome(g, 26, 0, 7, { tint: '#bfe6ff', lit: 'rgba(120,210,255,A)' });
    });
    K.satellite(g, 324, 30, 9, -0.4);
  },

  // Ganymede: grey-brown dark terrain (Galileo Regio) crossed by pale grooved lanes of parallel ridges, bright rayed
  // craters, frosty poles; Jupiter rising behind. Plants: a cluster of glowing green greenhouse domes on the limb
  Ganymede: (g, r) => {
    K.backdrop(g, r, 'space', { stars: 130 });
    const L = unit([0.8, -0.45]);
    K.planet(g, r, 48, 150, 120, 'jupiter', { light: L, night: 0.9 });
    const G = globe(212, 106, 70, { pitch: 14, roll: -10 });
    K.sphere(g, G.cx, G.cy, G.R, (gg) => {
      gg.fillStyle = K.rad(gg, G.cx + 30, G.cy - 30, 4, G.cx, G.cy, G.R, [[0, '#c4bcae'], [0.6, '#a69e90'], [1, '#867e72']]); gg.fillRect(G.cx - G.R, G.cy - G.R, G.R * 2, G.R * 2);
      // dark ancient terrain in great polygons
      gg.save(); gg.filter = 'blur(0.8px)'; for (const [la, lo, s, sx] of [[22, -30, 30, 1.4], [-30, 40, 24, 1.2], [-10, -70, 18, 1], [40, 60, 16, 1.3]]) { gg.fillStyle = 'rgba(92,80,66,0.85)'; G.region(gg, patch(r, la, lo, s, sx, 0.35, 11)); gg.fill(); } gg.restore();
      mottle(gg, r, G, 30, ['rgba(70,60,50,0.4)', 'rgba(150,140,124,0.35)'], 2, 7, -60, 60);
      // grooved terrain: lanes of pale parallel ridges between the dark blocks
      for (let k = 0; k < 8; k++) { const la0 = -60 + r() * 120, lo0 = -100 + r() * 80, la1 = la0 + (r() - 0.5) * 50, lo1 = lo0 + 60 + r() * 80, ph = r(), wd = 5 + r() * 6, base = track(r, la0, lo0, la1, lo1, 40, 1.5 + ph);
        gg.save(); gg.filter = 'blur(1.4px)'; G.path(gg, base); gg.strokeStyle = 'rgba(206,200,186,0.6)'; gg.lineWidth = wd; gg.lineCap = 'round'; gg.stroke(); gg.restore();
        for (let j = 0; j < 4; j++) { const off = (j - 1.5) * wd * 0.22; G.path(gg, base.map(([a, b]) => [a + off, b])); gg.strokeStyle = j % 2 ? 'rgba(240,236,226,0.5)' : 'rgba(120,110,96,0.35)'; gg.lineWidth = 0.5; gg.stroke(); } }
      for (const [la, lo, a] of [[-12, 8, 3], [30, 34, 2], [-46, -26, 2.5]]) crater(gg, G, la, lo, a, L, '#c8c4b8', { rays: 'rgba(250,250,245,0.3)' });   // Osiris and its bright ray system
      for (let i = 0; i < 26; i++) crater(gg, G, (r() - 0.5) * 140, (r() - 0.5) * 170, 0.8 + r() * 1.8, L, '#9a9284');
      for (const s of [1, -1]) { gg.fillStyle = 'rgba(236,240,246,0.45)'; G.region(gg, patch(r, s * 84, 0, 22, 3, 0.2, 14)); gg.fill(); }                     // frosty poles
    }, { light: L, night: 0.9, term: 0.14, rim: '#f4f8ff' });
    nightGlows(g, G, L, [[10, -60, 0.8], [-6, -66, 0.6], [16, -52, 0.5], [-20, -58, 0.6]], '150,255,140', 2.6, 0.75);
    onLimb(g, G, -100, (g) => {
      K.glow(g, 0, -6, 36, 'rgba(130,255,140,A)', 0.35);
      greenDome(g, r, -14, 13); greenDome(g, r, 9, 10); greenDome(g, r, 26, 7, '#a0f080'); greenDome(g, r, -32, 6);
      K.pipe(g, -40, 34, 1, 1.6, '#c0c8d4');
    });
    K.shuttle(g, 316, 40, 24, 2.6, '#e8eaee', { flame: 12 });
  },

  // Callisto: dark, old and saturated with bright little craters, the multi-ring scar of Valhalla; Jupiter beyond.
  // Energy: a reactor complex on the limb, glowing, beaming power up to a station
  Callisto: (g, r) => {
    K.backdrop(g, r, 'space', { stars: 140 });
    const L = unit([-0.75, -0.35]);
    K.planet(g, r, 318, 112, 92, 'jupiter', { light: L, night: 0.9 });
    const G = globe(146, 106, 70, { pitch: 6, roll: 8 });
    K.sphere(g, G.cx, G.cy, G.R, (gg) => {
      gg.fillStyle = K.rad(gg, G.cx - 30, G.cy - 26, 4, G.cx, G.cy, G.R, [[0, '#6e645a'], [0.6, '#564c44'], [1, '#3c342e']]); gg.fillRect(G.cx - G.R, G.cy - G.R, G.R * 2, G.R * 2);
      mottle(gg, r, G, 30, ['rgba(40,34,30,0.4)', 'rgba(120,110,98,0.35)'], 3, 10);
      // Valhalla: a bright centre and concentric rings
      gg.save(); gg.filter = 'blur(0.7px)'; G.at(gg, 14, -18, (g, u) => { K.disc(g, 0, 0, u * 7, 'rgba(220,214,200,0.55)'); for (let i = 1; i < 7; i++) { g.strokeStyle = `rgba(200,192,176,${0.4 - i * 0.045})`; g.lineWidth = u * 0.7; g.beginPath(); for (let k = 0; k <= 40; k++) { const a = k / 40 * TAU, rr = u * (8 + i * 4.5) * (1 + Math.sin(a * 3 + i) * 0.04); k ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.95) : g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.95); } g.stroke(); } }); gg.restore();
      for (let i = 0; i < 70; i++) { const la = (r() - 0.5) * 160, lo = (r() - 0.5) * 180, s = 0.4 + Math.pow(r(), 2) * 2.4; G.at(gg, la, lo, (g, u) => { K.disc(g, 0, 0, s * u * 1.8, 'rgba(230,226,215,0.18)'); K.disc(g, 0, 0, s * u, 'rgba(236,232,222,0.75)'); }); }
      for (let i = 0; i < 26; i++) crater(gg, G, (r() - 0.5) * 150, (r() - 0.5) * 170, 1 + r() * 3, L, '#5e544a');
      crater(gg, G, -30, 30, 4.5, L, '#6a6054', { rays: 'rgba(235,230,220,0.22)', peak: true });
    }, { light: L, night: 0.92, term: 0.16, rim: '#fff4e0' });
    nightGlows(g, G, L, [[0, 60, 0.6], [10, 66, 0.5], [-14, 58, 0.5]], '170,220,255', 2.2, 0.6);
    // the power plant on the upper limb: reactor dome, cooling towers, a power-beam dish shooting energy to orbit
    onLimb(g, G, -78, (g) => {
      K.glow(g, 0, -6, 36, 'rgba(120,200,255,A)', 0.5);
      K.cooling(g, r, -22, 0, 9, 14, '#a8a8b0', false); K.cooling(g, r, -10, 0, 8, 12, '#a8a8b0', false); K.billow(g, r, -16, -18, 18, 6, '#e8eef4', 0.35, 5);
      K.dome(g, 8, 0, 9, { tint: '#c8e8ff', lit: 'rgba(150,220,255,A)' }); K.glow(g, 8, -3, 10, 'rgba(210,240,255,A)', 0.9);
      K.mast(g, 24, 0, 14, '#8a8f9a', { arms: true, beacon: '120,200,255' });
    });
    const [bx, by] = limbPt(G, -78, 24, -14);
    K.beam(g, bx, by, 250, 22, '120,210,255', 2.2, 0.9); K.station(g, 262, 18, 16, { tilt: 0.36, rot: -0.3 }); K.glow(g, 250, 22, 10, 'rgba(180,230,255,A)', 0.9);
  },

  // Titan: an orange ball of smog, darker equatorial dunes and northern seas only half seen through it, the thin blue
  // detached haze at the limb; Saturn and its rings beyond. Floaters: airships drifting in the haze
  Titan: (g, r) => {
    K.backdrop(g, r, 'space', { stars: 120 });
    const L = unit([-0.7, -0.45]);
    K.planet(g, r, 296, 44, 40, 'saturn', { light: L, tilt: -0.32 });
    const G = globe(156, 100, 72, { pitch: 16, roll: -8 });
    for (let i = 0; i < 6; i++) { g.strokeStyle = `rgba(255,170,70,${0.16 - i * 0.025})`; g.lineWidth = 4; g.beginPath(); g.arc(G.cx, G.cy, G.R + 2 + i * 3.5, 0, TAU); g.stroke(); }
    g.strokeStyle = 'rgba(150,200,255,0.35)'; g.lineWidth = 1.2; g.beginPath(); g.arc(G.cx, G.cy, G.R + 6, Math.PI * 0.8, Math.PI * 1.95); g.stroke();   // the blue upper haze layer
    K.sphere(g, G.cx, G.cy, G.R, (gg) => {
      gg.fillStyle = K.rad(gg, G.cx - 26, G.cy - 30, 4, G.cx, G.cy, G.R, [[0, '#f0b45c'], [0.6, '#d88c38'], [1, '#a85a20']]); gg.fillRect(G.cx - G.R, G.cy - G.R, G.R * 2, G.R * 2);
      gg.save(); gg.filter = 'blur(2.5px)';
      for (const [la, lo, s, sx] of [[-4, -40, 14, 3], [2, 30, 12, 2.6], [-8, 80, 10, 2]]) { gg.fillStyle = 'rgba(110,56,22,0.45)'; G.region(gg, patch(r, la, lo, s, sx, 0.3, 12)); gg.fill(); }   // the dark dune seas
      for (const [la, lo, s] of [[72, -20, 10], [66, 30, 7], [78, 60, 6]]) { gg.fillStyle = 'rgba(60,40,40,0.5)'; G.region(gg, patch(r, la, lo, s, 1.4, 0.4, 10)); gg.fill(); }       // Kraken and Ligeia Mare
      mottle(gg, r, G, 18, ['rgba(250,200,120,0.3)', 'rgba(150,80,30,0.3)'], 6, 16, -60, 60);
      gg.restore();
      gg.fillStyle = K.lin(gg, 0, G.cy - G.R, 0, G.cy + G.R, [[0, 'rgba(110,52,20,0.4)'], [0.25, 'rgba(110,52,20,0)'], [1, 'rgba(255,214,130,0.1)']]); gg.fillRect(G.cx - G.R, G.cy - G.R, G.R * 2, G.R * 2);   // the darker north hood
    }, { light: L, night: 0.9, term: 0.12, atm: '#ffb040', atmW: 0.08, rim: '#ffe0a0', spec: 0.12 });
    // floaters: airships in the haze before the limb, one big and near
    K.blimp(g, 270, 128, 74, '#e8dcc0'); K.lights(g, r, 250, 290, 142, 6, '255,230,170', 1);
    K.blimp(g, 214, 34, 30, '#d8ccb0', { fins: true }); K.blimp(g, 70, 156, 22, '#d0c4a8');
    K.billow(g, r, 270, 150, 120, 10, '#ffb860', 0.18, 6);
  },

  // Enceladus: brilliant white ice, the blue tiger stripes at the south pole and the jets they throw into space; Saturn
  // and its rings behind. Microbes: a cut-away of the ice shell over the dark subsurface ocean, glowing with life
  Enceladus: (g, r) => {
    K.backdrop(g, r, 'space', { stars: 130 });
    const L = unit([-0.75, -0.4]);
    K.planet(g, r, 78, 70, 58, 'saturn', { light: L, tilt: -0.22 });
    const G = globe(222, 80, 64, { pitch: -30, roll: 34 });
    K.sphere(g, G.cx, G.cy, G.R, (gg) => {
      gg.fillStyle = K.rad(gg, G.cx - 24, G.cy - 26, 4, G.cx, G.cy, G.R, [[0, '#ffffff'], [0.6, '#eef4f8'], [1, '#c4d6e2']]); gg.fillRect(G.cx - G.R, G.cy - G.R, G.R * 2, G.R * 2);
      for (let i = 0; i < 30; i++) crater(gg, G, 20 + r() * 60, (r() - 0.5) * 170, 0.8 + r() * 2.2, L, '#dfe6ec');           // the old cratered north
      for (let i = 0; i < 14; i++) { const la = -10 + (r() - 0.5) * 40; G.path(gg, track(r, la, -100, la + (r() - 0.5) * 30, 100, 40, 2)); gg.strokeStyle = 'rgba(150,180,200,0.18)'; gg.lineWidth = 0.6; gg.stroke(); }
      // the four tiger stripes: blue-green fractures, roughly parallel, across the south polar terrain
      for (let k = 0; k < 4; k++) { const pts = []; for (let i = 0; i <= 30; i++) { const t = i / 30; pts.push([-64 - k * 6 + Math.sin(t * 6 + k) * 1.4, -70 + t * 140]); }
        gg.save(); gg.filter = 'blur(1.2px)'; G.path(gg, pts); gg.strokeStyle = 'rgba(70,160,200,0.55)'; gg.lineWidth = 5; gg.lineCap = 'round'; gg.stroke(); gg.restore(); G.path(gg, pts); gg.strokeStyle = 'rgba(40,110,160,0.95)'; gg.lineWidth = 1.4; gg.stroke(); }
    }, { light: L, night: 0.88, term: 0.18, rim: '#ffffff', spec: 0.3 });
    // the jets from the stripes, fanning out past the south limb and shining in the sunlight
    g.save(); g.globalCompositeOperation = 'lighter';
    const [px, py] = G.p(-90, 0), sx = px - G.cx, sy = py - G.cy, sl = Math.hypot(sx, sy) || 1, ox = sx / sl, oy = sy / sl;   // the pole's outward direction
    K.glow(g, px + ox * 30, py + oy * 30, 60, 'rgba(200,230,255,A)', 0.16);
    g.filter = 'blur(1.6px)';
    for (let k = 0; k < 4; k++) for (let i = 0; i < 14; i++) { const [x, y, z] = G.p(-64 - k * 6, -84 + i * 13 + r() * 6); if (z < 0.02) continue; const a = Math.atan2(oy, ox) + (r() - 0.5) * 1.1, len = 40 + r() * 60, ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
      g.strokeStyle = K.lin(g, x, y, ex, ey, [[0, 'rgba(225,242,255,0.03)'], [0.3, 'rgba(225,242,255,0.22)'], [1, 'rgba(225,242,255,0)']]); g.lineWidth = 0.8 + r() * 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke(); }
    g.filter = 'none';
    g.restore();
    // the cut-away: a wedge out of the lower-left globe, ice shell over ocean over rocky core, life glowing in the water
    const a0 = 146 * D, a1 = 196 * D, cx = G.cx, cy = G.cy, R = G.R;
    g.save(); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a0, a1); g.closePath(); g.clip();
    g.fillStyle = K.rad(g, cx, cy, 0, cx, cy, R, [[0, '#7a5a40'], [0.42, '#5a3e2c'], [0.43, '#0a3a5a'], [0.8, '#08507a'], [0.81, '#cfe4f0'], [1, '#f4faff']]); g.fillRect(cx - R, cy - R, R * 2, R * 2);
    g.fillStyle = K.rad(g, cx, cy, R * 0.43, cx, cy, R * 0.8, [[0, 'rgba(40,160,220,0)'], [1, 'rgba(60,180,230,0.35)']]); g.fillRect(cx - R, cy - R, R * 2, R * 2);
    for (let i = 0; i < 26; i++) { const a = a0 + 0.05 + r() * (a1 - a0 - 0.1), d = R * (0.48 + r() * 0.28), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; K.glow(g, x, y, 4, 'rgba(120,255,170,A)', 0.6); K.disc(g, x, y, 0.6 + r() * 0.7, 'rgba(200,255,210,0.95)'); }
    for (let i = 0; i < 5; i++) { const a = a0 + 0.1 + r() * (a1 - a0 - 0.2), d = R * 0.43; K.glow(g, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 6, 'rgba(255,170,90,A)', 0.6); }   // vents on the sea floor
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R); g.lineTo(cx, cy); g.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R); g.stroke();
    K.satellite(g, 316, 150, 8, 0.4);
  },

  // Triton: the pink-white south polar cap streaked by dark plume deposits, the grey-green "cantaloupe" dimples of the
  // north, nitrogen geysers rising and blown sideways; Neptune behind. Titanium: a mine on the limb glinting metal
  Triton: (g, r) => {
    K.backdrop(g, r, 'space', { stars: 130 });
    const L = unit([-0.6, -0.55]);
    K.planet(g, r, 56, 52, 70, 'gas', { light: L, night: 0.9 });
    const G = globe(222, 106, 70, { pitch: -30, roll: -4 });
    K.sphere(g, G.cx, G.cy, G.R, (gg) => {
      gg.fillStyle = K.rad(gg, G.cx - 26, G.cy - 30, 4, G.cx, G.cy, G.R, [[0, '#d4dcd2'], [0.6, '#b0bcb2'], [1, '#808c88']]); gg.fillRect(G.cx - G.R, G.cy - G.R, G.R * 2, G.R * 2);
      // the cantaloupe terrain: fine dense dimples in the grey-green north, cut by long ridges
      for (let i = 0; i < 520; i++) { const la = -10 + r() * 95, lo = (r() - 0.5) * 180, s = 0.9 + r() * 1.2; G.at(gg, la, lo, (g, u) => { K.disc(g, 0, 0, s * u, 'rgba(92,116,106,0.4)'); g.strokeStyle = 'rgba(240,244,232,0.45)'; g.lineWidth = 0.4; g.beginPath(); g.arc(0, 0, s * u, 3.3, 5.8); g.stroke(); }); }
      // the south polar cap: a soft scalloped field of pink-peach frost over the whole southern half
      gg.save(); gg.filter = 'blur(2px)';
      for (let i = 0; i < 16; i++) { const lo = -90 + i * 12 + r() * 6, la = -14 + r() * 16; G.at(gg, la, lo, (g, u) => K.blob(g, r, 0, 0, u * (4 + r() * 5), u * (3 + r() * 4), 'rgba(236,206,196,0.5)', 0.4, 8)); }
      for (let i = 0; i < 70; i++) { const la = -90 + r() * 75, lo = (r() - 0.5) * 200, s = 8 + r() * 14; G.at(gg, la, lo, (g, u) => K.blob(g, r, 0, 0, s * u, s * u * 0.7, la < -28 ? 'rgba(238,204,192,0.55)' : 'rgba(230,214,206,0.3)', 0.35, 9)); }
      gg.restore();
      mottle(gg, r, G, 30, ['rgba(252,232,224,0.45)', 'rgba(204,150,140,0.3)'], 2, 7, -88, -25);
      // the dark plume streaks laid down by the wind, all pointing the same way
      gg.save(); gg.filter = 'blur(1px)';
      for (let i = 0; i < 44; i++) { const la = -28 - r() * 50, lo = (r() - 0.5) * 160, l = 2.5 + r() * 4; G.at(gg, la, lo, (g, u) => { g.fillStyle = K.lin(g, 0, 0, u * l * 2, -u * l * 0.8, [[0, 'rgba(80,56,54,0.5)'], [1, 'rgba(80,56,54,0)']]); g.beginPath(); g.moveTo(0, -u * 0.5); g.quadraticCurveTo(u * l, -u * l * 0.6, u * l * 2, -u * l * 0.8); g.quadraticCurveTo(u * l, -u * l * 0.2, 0, u * 0.5); g.fill(); }); }
      gg.restore();
      for (let i = 0; i < 10; i++) crater(gg, G, (r() - 0.5) * 100, (r() - 0.5) * 150, 0.8 + r() * 1.4, L, '#b4b6aa');
    }, { light: L, night: 0.9, term: 0.16, rim: '#fff0f0', spec: 0.22 });
    // nitrogen geysers on the sunlit limb: thin columns rising straight up, then sheared into long wind-blown tails
    for (const [ang, h, w, k] of [[-150, 12, 50, 1], [-176, 9, 38, 0.75]]) onLimb(g, G, ang, (g) => {
      g.save(); g.filter = 'blur(1px)';
      g.fillStyle = K.lin(g, 0, 0, 0, -h, [[0, 'rgba(214,200,204,0.7)'], [1, 'rgba(214,200,204,0.45)']]); g.beginPath(); g.moveTo(-0.6, 0); g.lineTo(-0.5, -h); g.quadraticCurveTo(0, -h - 2, 4, -h - 2.6); g.lineTo(4, -h - 0.2); g.lineTo(0.5, -h + 1); g.lineTo(0.6, 0); g.fill();
      g.fillStyle = K.lin(g, 3, -h, w * 0.7, -h - w * 0.55, [[0, 'rgba(206,194,198,0.5)'], [0.4, 'rgba(206,194,198,0.22)'], [1, 'rgba(206,194,198,0)']]); g.beginPath(); g.moveTo(3, -h - 2.6); g.bezierCurveTo(w * 0.3, -h - 6, w * 0.5, -h - w * 0.3, w * 0.7, -h - w * 0.55); g.bezierCurveTo(w * 0.5, -h - w * 0.2, w * 0.3, -h + 0.4, 3, -h - 0.2); g.fill();
      g.restore(); }, 0.4, k);
    // the titanium mine on the upper limb: headframe, a refinery, ore heaps glinting silver-blue, an ore carrier lifting off
    onLimb(g, G, -80, (g) => {
      K.glow(g, -10, -4, 30, 'rgba(190,220,255,A)', 0.45);
      K.headframe(g, -6, 0, 20, '#a8aeb8'); K.block(g, r, 4, 0, 18, 8, '#4a505c', { win: 0.5, winCol: '190,220,255', lit: '#e8f0ff' }); K.tank(g, 26, 0, 5, 9, '#a8b4c0', { lit: '#ffffff' });
      for (let i = 0; i < 6; i++) K.blob(g, r, -26 + i * 2.8, -1 - (i % 2) * 1.4, 3.4, 2.4, i % 2 ? '#7a8496' : '#aab6c8', 0.3, 6);
      K.sparks(g, r, -20, -4, 8, 22, '230,242,255'); K.glow(g, -20, -3, 7, 'rgba(230,242,255,A)', 0.7);
    });
    K.ship(g, r, 322, 150, 46, { dir: -1 });
  },

  // Pluto: the bright heart of Tombaugh Regio (smooth, cellular Sputnik Planitia on its left lobe), the dark red-brown
  // Cthulhu belt beside it, blue haze layers on the limb; Charon near, the Sun only a bright star. Science: an
  // outpost on the limb with antenna dishes and an observatory dome
  Pluto: (g, r) => {
    K.backdrop(g, r, 'space', { stars: 160 });
    const L = unit([-0.85, -0.3]);
    K.sun(g, 24, 40, 1.8, '255,240,210', 0.9);
    const G = globe(196, 106, 70, { pitch: 14, roll: 4 });
    for (let i = 0; i < 4; i++) { g.strokeStyle = `rgba(120,180,255,${0.3 - i * 0.06})`; g.lineWidth = 0.9; g.beginPath(); g.arc(G.cx, G.cy, G.R + 1.5 + i * 2.2, Math.PI * 0.75, Math.PI * 1.75); g.stroke(); }   // the layered blue haze
    K.sphere(g, G.cx, G.cy, G.R, (gg) => {
      gg.fillStyle = K.rad(gg, G.cx - 26, G.cy - 30, 4, G.cx, G.cy, G.R, [[0, '#e2c4a0'], [0.6, '#c49c78'], [1, '#94684a']]); gg.fillRect(G.cx - G.R, G.cy - G.R, G.R * 2, G.R * 2);
      mottle(gg, r, G, 30, ['rgba(160,100,60,0.35)', 'rgba(240,220,196,0.35)'], 3, 10, -40, 80);
      for (const s of [1]) { gg.fillStyle = 'rgba(176,120,80,0.4)'; G.region(gg, patch(r, s * 84, 0, 22, 3, 0.2, 14)); gg.fill(); }                    // the brownish north pole
      // Cthulhu: the long dark whale along the equator, west of the heart
      gg.save(); gg.filter = 'blur(1.4px)';
      for (let i = 0; i < 26; i++) { const t = i / 25, lo = -100 + t * 78, la = -8 + Math.sin(t * 3.2) * 6 + (r() - 0.5) * 6, s = 5 + Math.sin(t * Math.PI) * 7 * (0.6 + r() * 0.6); G.at(gg, la, lo, (g, u) => K.blob(g, r, 0, 0, s * u * 1.3, s * u * 0.7, i % 3 ? 'rgba(78,34,26,0.55)' : 'rgba(110,52,36,0.5)', 0.35, 9)); }
      gg.restore();
      for (let i = 0; i < 8; i++) crater(gg, G, -12 + (r() - 0.5) * 14, -90 + r() * 60, 0.8 + r() * 1.2, L, '#5a2c22');
      // the heart: two lobes meeting at the bottom point; the left (Sputnik) smooth and creamy with a cell pattern
      const heart = [[-24, 6], [-10, -6], [6, -12], [22, -8], [30, 0], [24, 14], [28, 26], [32, 40], [26, 52], [12, 54], [2, 44], [-10, 34], [-20, 20]];
      gg.fillStyle = 'rgba(246,236,222,0.95)'; G.region(gg, heart); gg.fill();
      gg.fillStyle = 'rgba(255,250,240,0.7)'; G.region(gg, [[-22, 6], [-10, -4], [6, -10], [20, -6], [24, 4], [16, 14], [4, 18], [-10, 14]]); gg.fill();
      gg.save(); G.region(gg, [[-20, 6], [-10, -4], [6, -10], [20, -6], [24, 4], [16, 14], [4, 18], [-10, 14]]); gg.clip();
      for (let i = 0; i < 40; i++) { const la = -20 + r() * 42, lo = -8 + r() * 30; G.at(gg, la, lo, (g, u) => { g.strokeStyle = 'rgba(190,170,150,0.35)'; g.lineWidth = 0.4; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; k ? g.lineTo(Math.cos(a) * u * 2.6, Math.sin(a) * u * 2.6) : g.moveTo(Math.cos(a) * u * 2.6, Math.sin(a) * u * 2.6); } g.closePath(); g.stroke(); }); }
      gg.restore();
      mottle(gg, r, G, 16, ['rgba(230,210,190,0.35)'], 2, 5, 0, 50, 10, 50);
      for (let i = 0; i < 10; i++) crater(gg, G, 30 + r() * 40, (r() - 0.5) * 160, 0.8 + r() * 1.6, L, '#b08a68');
    }, { light: L, night: 0.92, term: 0.14, rim: '#ffe8d0', spec: 0.18 });
    // Charon, grey with its dark red polar cap
    K.sphere(g, 320, 42, 22, (gg) => { gg.fillStyle = '#9a948c'; gg.fillRect(296, 18, 48, 48); K.blob(gg, r, 320, 24, 12, 5, 'rgba(110,50,36,0.7)', 0.3, 9); K.blob(gg, r, 316, 46, 9, 6, 'rgba(120,114,108,0.6)', 0.3, 9); }, { light: L, night: 0.9 });
    // the research outpost on the upper-left limb
    onLimb(g, G, -112, (g) => {
      K.glow(g, 0, -6, 28, 'rgba(255,220,160,A)', 0.4);
      K.dish(g, -16, 0, 10, -1.25, '#e0e4ea'); K.dish(g, 18, 0, 7, -1.6, '#d8dce4');
      K.dome(g, 2, 0, 9, { tint: '#ffe8c8', lit: 'rgba(255,214,150,A)', h: 0.95 }); K.line(g, [[2, -9], [2, -14]], '#c0c6d0', 1); K.glow(g, 2, -14, 3, 'rgba(255,120,90,A)', 0.9);
      K.hab(g, -30, 0, 10, 4, '#d0d4dc', {});
    });
  },

  // Miranda: a patchwork moon -- grey cratered plains between banded coronae, the bright chevron of Inverness, the
  // Verona Rupes cliffs breaking the limb; Uranus tipped on its side behind. Animals: a habitat dome with a meadow
  // and grazing animals inside
  Miranda: (g, r) => {
    K.backdrop(g, r, 'space', { stars: 140 });
    const L = unit([-0.7, -0.5]);
    uranus(g, 64, 66, 52, L);
    const G = globe(226, 106, 68, { pitch: -20, roll: 10 });
    K.sphere(g, G.cx, G.cy, G.R, (gg) => {
      gg.fillStyle = K.rad(gg, G.cx - 26, G.cy - 30, 4, G.cx, G.cy, G.R, [[0, '#d0d0cc'], [0.6, '#a8a8a6'], [1, '#7a7c7e']]); gg.fillRect(G.cx - G.R, G.cy - G.R, G.R * 2, G.R * 2);
      gg.save(); gg.filter = 'blur(1.2px)'; mottle(gg, r, G, 30, ['rgba(80,82,86,0.3)', 'rgba(236,236,232,0.3)'], 4, 12); gg.restore();
      for (let i = 0; i < 34; i++) crater(gg, G, (r() - 0.5) * 150, (r() - 0.5) * 170, 0.8 + r() * 2.4, L, '#a4a4a2');
      // the coronae: racetrack ovals of parallel ridges and grooves, light and dark
      // a corona: a racetrack of wobbly parallel ridges and grooves (light and dark), rounded at one end
      const corona = (la, lo, a, b, n, rot) => G.at(gg, la, lo, (g, u) => { g.rotate(rot); K.blob(g, r, 0, 0, u * a, u * b, 'rgba(100,100,104,0.3)', 0.12, 10);
        for (let i = 0; i < n; i++) { const k = 1 - i / n, ph = r() * 7; g.strokeStyle = i % 2 ? 'rgba(232,234,234,0.42)' : 'rgba(64,66,70,0.45)'; g.lineWidth = u * (0.6 + r() * 0.7); g.beginPath();
          for (let j = 0; j <= 48; j++) { const t = j / 48 * TAU, w = 1 + Math.sin(t * 5 + ph) * 0.05, x = Math.cos(t) * u * a * k * w, y = Math.sin(t) * u * b * k * w * (Math.cos(t) > 0 ? 1 : 0.8); j ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } });
      corona(-12, -52, 24, 16, 9, 0.3); corona(-52, 40, 20, 26, 8, -0.2);
      // Inverness Corona: grooves bent into a chevron, the bright V at its heart
      G.at(gg, -38, -8, (g, u) => { g.lineCap = 'round'; g.lineJoin = 'round';
        for (let i = 0; i < 9; i++) { const d = (i - 4) * 2.4; g.strokeStyle = i === 4 ? 'rgba(255,255,255,0.92)' : i % 2 ? 'rgba(70,72,76,0.5)' : 'rgba(225,228,228,0.45)'; g.lineWidth = u * (i === 4 ? 2.6 : 1.1);
          g.beginPath(); g.moveTo(-u * (13 + d * 0.3), -u * (12 - d)); g.quadraticCurveTo(-u * 3, u * (1 + d * 0.6), 0, u * (5 + d)); g.quadraticCurveTo(u * 3, u * (1 + d * 0.6), u * (13 + d * 0.3), -u * (12 - d)); g.stroke(); } });
      // Verona Rupes: a great fault scarp, bright face, dark shadow below
      const sc = track(r, 10, 40, -24, 80, 20, 1.5); G.path(gg, sc); gg.strokeStyle = 'rgba(30,32,40,0.75)'; gg.lineWidth = 3; gg.stroke(); G.path(gg, sc.map(([a, b]) => [a + 1.6, b])); gg.strokeStyle = 'rgba(255,255,255,0.8)'; gg.lineWidth = 1.2; gg.stroke();
    }, { light: L, night: 0.9, term: 0.16, rim: '#f0f8ff', spec: 0.2 });
    // the habitat: a big glass dome with a green meadow and animals grazing inside
    onLimb(g, G, -66, (g) => {
      K.glow(g, 0, -8, 36, 'rgba(200,255,170,A)', 0.3);
      K.dome(g, 0, 0, 22, { h: 0.82, tint: '#d0f8c8', lit: 'rgba(210,255,170,A)', inner: (g) => {
        g.fillStyle = K.lin(g, 0, -6, 0, 0, [[0, '#7ac850'], [1, '#3a8a36']]); g.beginPath(); g.ellipse(0, 0, 20, 5, 0, Math.PI, 0); g.fill();
        K.tree(g, r, -12, -1, 10, 'round', '#2f7a34', '#b8e070'); K.tree(g, r, 13, -1, 8, 'round', '#2f7a34', '#b8e070');
        K.beast(g, r, -3, -1, 7.5, '#8a5a3a', {}); K.beast(g, r, 7, -2, 5.5, '#e8e0d0', {}); K.bird(g, 4, -12, 2.2, '#f4f0e8', 0.6); } });
      K.hab(g, 20, 0, 12, 5, '#d0d4dc', {}); K.hab(g, -32, 0, 10, 4, '#d0d4dc', {});
    });
  },

  // Ceres: a dark grey dwarf planet with the brilliant salt spots of Occator crater and the lone dome of Ahuna Mons on
  // the limb; the Sun small and far. Steel: a mine and smelter on the limb, an ore hauler, rocks of the belt
  Ceres: (g, r) => {
    K.backdrop(g, r, 'space', { stars: 140 });
    const L = unit([-0.85, -0.25]);
    K.sun(g, 20, 54, 3.2, '255,236,200', 1);
    for (let i = 0; i < 6; i++) K.asteroid(g, r, 40 + r() * 70, 120 + r() * 56, 2 + r() * 4, { light: L });
    const G = globe(206, 106, 70, { pitch: 10, roll: 6 });
    K.sphere(g, G.cx, G.cy, G.R, (gg) => {
      gg.fillStyle = K.rad(gg, G.cx - 26, G.cy - 30, 4, G.cx, G.cy, G.R, [[0, '#8e8a84'], [0.6, '#6c6864'], [1, '#4a4644']]); gg.fillRect(G.cx - G.R, G.cy - G.R, G.R * 2, G.R * 2);
      mottle(gg, r, G, 30, ['rgba(50,48,46,0.35)', 'rgba(150,146,140,0.3)'], 3, 10);
      for (let i = 0; i < 46; i++) crater(gg, G, (r() - 0.5) * 160, (r() - 0.5) * 170, 0.8 + Math.pow(r(), 2) * 5, L, '#74706a');
      crater(gg, G, -20, 40, 7, L, '#6c6862');                                                                                     // Kerwan-ish old basin
      // Occator: a crater with a dazzling central spot and the scattered Vinalia faculae
      crater(gg, G, 18, -6, 7, L, '#6e6a64');
      G.at(gg, 18, -6, (g, u) => { g.save(); g.globalCompositeOperation = 'lighter'; K.glow(g, 0, 0, u * 9, 'rgba(255,255,250,A)', 0.7); g.restore(); K.blob(g, r, 0, 0, u * 1.5, u * 1.2, '#ffffff', 0.3, 7); for (const [x, y, s] of [[2.8, 1.4, 0.7], [3.6, -0.6, 0.5], [2.2, 2.8, 0.45], [-1.6, 2.6, 0.35]]) K.disc(g, x * u, y * u, s * u, 'rgba(250,252,255,0.9)'); });
    }, { light: L, night: 0.92, term: 0.12, rim: '#fff4e0', spec: 0.14 });
    onLimb(g, G, -24, (g) => { g.fillStyle = K.lin(g, -8, 0, 8, 0, [[0, '#9a968e'], [1, '#3a3836']]); g.beginPath(); g.moveTo(-9, 1); g.quadraticCurveTo(-7, -4.5, 0, -5); g.quadraticCurveTo(7, -4.5, 9, 1); g.fill(); K.line(g, [[-6, -2.5], [-2, -4.6], [3, -4.6]], 'rgba(255,255,250,0.55)', 0.6); }, 1.2, 1);   // Ahuna Mons
    // the steel works on the upper limb: headframe, a smelter's furnace glow and stack, girders stacked, a crane
    onLimb(g, G, -92, (g) => {
      K.glow(g, 4, -4, 30, 'rgba(255,140,60,A)', 0.5);
      K.headframe(g, -20, 0, 20, '#8a8478');
      K.block(g, r, -6, 0, 18, 11, '#4a4450', { roof: 'slope', win: 0.5, winCol: '255,170,90' }); K.stack(g, r, 10, 0, 3.4, 22, '#4a4038', '#c8c0b8', -16, 0.35);
      K.glow(g, 3, -2, 8, 'rgba(255,200,110,A)', 0.95);
      for (let i = 0; i < 3; i++) K.line(g, [[16, -1 - i * 1.6], [30, -1 - i * 1.6]], i % 2 ? '#a8b0bc' : '#d8dee6', 1.2);
      K.crane(g, 22, 0, 16, 12, '#d0a030');
    });
    K.ship(g, r, 318, 140, 56, { dir: -1 });
  },

  // Luna: the grey near side with its dark maria and bright rayed Tycho, the night side sparkling with a great
  // city's lights; Earth hangs in the sky. M€: a commercial capital -- towers on the limb, traffic to and from orbit
  Luna: (g, r) => {
    K.backdrop(g, r, 'space', { stars: 130 });
    const L = unit([0.9, -0.35]);
    K.planet(g, r, 50, 46, 34, 'earth', { light: L });
    const G = globe(206, 106, 70, { pitch: 4, roll: -4 });
    const MARIA = [[[38, -30], 16, 1.3], [[28, 14], 9, 1], [[10, 28], 10, 1.2], [[17, 58], 6, 1], [[-4, 50], 7, 0.8], [[20, -55], 18, 0.9], [[-18, -18], 8, 1.2], [[0, -20], 10, 1.4], [[-20, -40], 7, 1], [[46, 0], 8, 2.4]];
    K.sphere(g, G.cx, G.cy, G.R, (gg) => {
      gg.fillStyle = K.rad(gg, G.cx + 26, G.cy - 30, 4, G.cx, G.cy, G.R, [[0, '#d4d2cc'], [0.6, '#b4b2ac'], [1, '#8a8884']]); gg.fillRect(G.cx - G.R, G.cy - G.R, G.R * 2, G.R * 2);
      gg.save(); gg.filter = 'blur(1.6px)';
      for (const [[la, lo], s, sx] of MARIA) { gg.fillStyle = 'rgba(96,98,104,0.6)'; G.region(gg, patch(r, la, lo, s * 1.08, sx, 0.25, 14)); gg.fill(); gg.fillStyle = 'rgba(78,80,88,0.5)'; G.region(gg, patch(r, la, lo, s * 0.8, sx, 0.35, 12)); gg.fill(); }
      gg.restore();
      mottle(gg, r, G, 30, ['rgba(220,220,214,0.3)', 'rgba(110,110,112,0.3)'], 2, 6);
      for (let i = 0; i < 40; i++) crater(gg, G, (r() - 0.5) * 160, (r() - 0.5) * 170, 0.6 + Math.pow(r(), 2) * 3.5, L, '#b0aea8');
      crater(gg, G, -43, -11, 2.4, L, '#c8c6c0', { rays: 'rgba(250,250,245,0.28)', peak: true });                                         // Tycho
      crater(gg, G, 10, -20, 2, L, '#c0beb8', { rays: 'rgba(250,250,245,0.2)' });                                                        // Copernicus
    }, { light: L, night: 0.92, term: 0.18, rim: '#ffffff', spec: 0.16 });
    // the city: lights spread over the night side, in clusters and along roads
    const hubs = [[10, -52], [-14, -62], [26, -36], [-30, -40], [40, -64]], pts = [];
    g.save(); g.beginPath(); g.arc(G.cx, G.cy, G.R - 0.5, 0, TAU); g.clip(); g.lineCap = 'round';
    for (let i = 0; i < hubs.length; i++) for (let j = i + 1; j < hubs.length; j++) if (r() < 0.7) { const [a, b] = [hubs[i], hubs[j]], tr = track(r, a[0], a[1], b[0], b[1], 16, 1); G.path(g, tr); g.strokeStyle = 'rgba(255,200,120,0.28)'; g.lineWidth = 0.6; g.stroke(); for (const q of tr) if (r() < 0.4) pts.push([q[0], q[1], 0.18]); }
    g.restore();
    for (const [la0, lo0] of hubs) for (let i = 0; i < 18; i++) pts.push([la0 + (r() - 0.5) * 9, lo0 + (r() - 0.5) * 12, 0.2 + r() * 0.35]);
    nightGlows(g, G, L, pts, '255,206,120', 2.4, 0.9);
    // the capital's towers on the left limb, gold windows, and traffic rising to orbit
    onLimb(g, G, -104, (g) => {
      K.glow(g, 0, -10, 40, 'rgba(255,200,110,A)', 0.4);
      K.dome(g, -2, 0, 22, { h: 0.7, tint: '#ffe0b0', lit: 'rgba(255,200,120,A)', inner: (g) => { for (const [x, w, h, sp] of [[-16, 5, 8, 0], [-10, 6, 11, 3], [-3, 6, 14, 4], [4, 5, 10, 0], [10, 5, 7, 0]]) K.tower(g, r, x, 0, w, h, { col: '#2a2c3c', win: '255,210,130', lit: '#ffe0a0', spire: sp || undefined, dens: 0.7 }); } });
      K.dome(g, 26, 0, 9, { tint: '#ffe0b0', lit: 'rgba(255,200,120,A)' }); K.dome(g, -30, 0, 7, { tint: '#ffe0b0', lit: 'rgba(255,200,120,A)' }); K.mast(g, 36, 0, 12, '#8a8f9a', { beacon: '255,200,120' });
    });
    K.shuttle(g, 92, 132, 22, -0.7, '#e8eaee', { flame: 12 }); K.shuttle(g, 324, 60, 26, -2.4, '#e8eaee', { flame: 10 });
    K.orbit(g, G.cx, G.cy, G.R * 1.5, G.R * 0.45, -0.2, 'rgba(255,214,150,0.35)', Math.PI * 0.05, Math.PI * 0.95);
    K.station(g, 330, 140, 18, { tilt: 0.34, rot: -0.2 });
  },
};

// the finishing tint of each picture (the cards' painterly brush strokes, vignette and grain)
const TINT = { Io: ['#ffd070', '#301808'], Europa: ['#c0e0ff', '#101830'], Ganymede: ['#c0f0b0', '#101a18'], Callisto: ['#a0d0ff', '#100c18'], Titan: ['#ffb060', '#301808'],
  Enceladus: ['#c0e8ff', '#081828'], Triton: ['#ffc8d0', '#101830'], Pluto: ['#ffd8b0', '#181020'], Miranda: ['#c0f0f0', '#101a24'], Ceres: ['#ffd0a0', '#14141c'], Luna: ['#ffe0a0', '#101420'] };
// paint a colony's picture on a new canvas (360x180 times scale), seeded by its name like the cards
export function paintColony(name, scale = 2) {
  const paint = COLONY_ART[name]; if (!paint) throw new Error(`no colony painter for "${name}"`);
  const c = document.createElement('canvas'); c.width = W * scale; c.height = H * scale;
  const g = c.getContext('2d'); g.scale(scale, scale); g.imageSmoothingQuality = 'high'; g.lineJoin = 'round';
  let hsh = 7; for (const ch of name) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
  g.save(); paint(g, K.srand(hsh)); g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  K.finish(g, K.srand(hsh ^ 0x5bd1e995), [...(TINT[name] || ['#ffffff', '#000000']), '#ffffff', '#000000']);
  return c;
}
