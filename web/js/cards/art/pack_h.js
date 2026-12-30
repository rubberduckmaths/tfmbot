// pack_h.js -- per-card pictures (see pack_a.js for the conventions and exemplars).
import * as K from './kit.js';
const { W, H } = K;

// a jointed robot arm from its base through the joints in pts, ending in a tool tip
function arm(g, pts, col = '#e0a030', lw = 5) {
  K.line(g, pts, K.mix(col, '#000000', 0.45), lw + 1.5); K.line(g, pts, col, lw - 1);
  for (const p of pts) { K.disc(g, p[0], p[1], lw * 0.75, '#2a2c36'); K.disc(g, p[0] - 0.6, p[1] - 0.6, lw * 0.3, '#9aa0ac'); }
}
// a cargo container row (x, y, n boxes of w x h), alternating colours
function crates(g, x, y, n, w, h, cols) { for (let i = 0; i < n; i++) { const c = cols[i % cols.length]; g.fillStyle = K.lin(g, 0, y, 0, y + h, [[0, K.mix(c, '#ffffff', 0.35)], [0.5, c], [1, K.mix(c, '#000000', 0.6)]]); g.fillRect(x + i * (w + 1), y, w, h); } }
// a flat lit floor with perspective lines toward (vx, fy)
function floor(g, fy, col, vx = W / 2, lineCol = 'rgba(255,255,255,0.07)') {
  g.fillStyle = K.lin(g, 0, fy, 0, H, [[0, K.mix(col, '#ffffff', 0.18)], [1, K.mix(col, '#000000', 0.55)]]); g.fillRect(0, fy, W, H - fy);
  for (let i = -8; i <= 8; i++) K.line(g, [[vx + i * 14, fy], [vx + i * 70, H]], lineCol, 0.6);
}
// a gas giant with curved cloud bands (the bands bow with the sphere), optional ring colour o.ring, o.tilt, o.bow, o.light
function gasWorld(g, r, x, y, R, cols, o = {}) {
  const tilt = o.tilt ?? -0.2, bow = o.bow ?? 0.24, n = o.n ?? 11;
  const ring = (a0, a1) => { if (!o.ring) return; g.save(); g.translate(x, y); g.rotate(tilt); for (const [k, al, lw] of [[1.42, 0.5, 0.1], [1.62, 0.7, 0.16], [1.86, 0.45, 0.1], [2.04, 0.25, 0.06]]) { g.strokeStyle = K.rgba(o.ring, al); g.lineWidth = R * lw; g.beginPath(); g.ellipse(0, 0, R * k, R * k * bow, 0, a0, a1); g.stroke(); } g.restore(); };
  ring(Math.PI, Math.PI * 2);
  K.sphere(g, x, y, R, (gg) => {
    gg.fillStyle = cols[0]; gg.fillRect(x - R, y - R, R * 2, R * 2); gg.save(); gg.translate(x, y); gg.rotate(tilt); gg.lineCap = 'butt';
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * 2.3 - 1.25, rx = R * 1.08; gg.strokeStyle = cols[i % cols.length]; gg.lineWidth = 2.4 * R / n * (0.75 + r() * 0.6); gg.beginPath(); gg.ellipse(0, t * R, rx, rx * bow, 0, 0, Math.PI); gg.stroke(); }
    for (let i = 0; i < n * 2; i++) { const t = r() * 2.2 - 1.2, a = r() * 2.4; gg.strokeStyle = K.rgba(r() < 0.5 ? '#ffffff' : '#000000', 0.06 + r() * 0.1); gg.lineWidth = R * (0.01 + r() * 0.03); gg.beginPath(); gg.ellipse(0, t * R, R * 1.08, R * 1.08 * bow, 0, a, a + 0.3 + r() * 0.8); gg.stroke(); }
    if (o.spot) { gg.fillStyle = o.spot; gg.beginPath(); gg.ellipse(R * 0.25, R * 0.42, R * 0.17, R * 0.08, 0.1, 0, 7); gg.fill(); }
    gg.restore();
  }, { light: o.light, atm: o.atm, night: o.night });
  ring(0, Math.PI);
}

export default {
  'Research Outpost': (g, r) => {
    K.backdrop(g, r, 'night', { stars: 110 }); K.nebula(g, r, ['#2a4a8a', '#5a3a7a'], 4, 0.14);
    K.mesa(g, r, 50, 126, 110, 62, '#3a2430', '#8090c0'); K.mesa(g, r, 320, 124, 90, 44, '#3a2430', '#8090c0');
    const hy = K.ground(g, r, 0.74, '#4a2c30', { lit: '#90a0d0', air: '#404868' });
    K.glow(g, 180, hy, 130, 'rgba(120,210,255,A)', 0.3); K.dish(g, 84, hy + 8, 40, -0.9);
    K.dome(g, 180, hy + 8, 78, { tint: '#c0f0ff', lit: 'rgba(150,235,255,A)', inner: (gg) => { K.block(gg, r, 138, hy + 8, 30, 44, '#586078', { win: 0.8, winCol: '160,240,255' }); K.block(gg, r, 172, hy + 8, 26, 28, '#586078', { win: 0.8 }); K.dish(gg, 185, hy - 20, 16, -0.6); K.tree(gg, r, 212, hy + 8, 16, '#3a9a60'); K.tree(gg, r, 226, hy + 8, 11, '#3a9a60'); } });
    K.hab(g, 248, hy + 14, 52, 13, '#b8c0cc', { win: 'rgba(160,240,255,0.95)' }); K.mast(g, 304, hy + 6, 58, '#8a90a0', { beacon: '120,220,255' });
    K.rover(g, 112, hy + 34, 30, '#c8ccd4', { beam: true }); K.figure(g, 214, hy + 40, 24, '#e8e4dc', { visor: '#70e0ff' }); K.rocks(g, r, 12, hy + 14, H, '#2c1c22', '#8090c0');
  },
  'Restricted Area': (g, r) => {
    K.backdrop(g, r, 'dusk', { stars: 40 }); K.mesa(g, r, 66, 112, 120, 42, '#4a2a38', '#ff9a70'); K.mesa(g, r, 318, 110, 90, 28, '#4a2a38', '#ff9a70');
    const hy = K.ground(g, r, 0.6, '#5a3030', { lit: '#ffa070', air: '#8a5068' });
    for (let i = 0; i <= 8; i++) { const x = 180 - Math.cos(i * Math.PI / 8) * 120, y = hy + 22 - Math.sin(i * Math.PI / 8) * 16; K.line(g, [[x, y], [x, y - 7]], '#1c1614', 1.2); K.glow(g, x, y - 7, 4, 'rgba(255,60,40,A)', 0.8); }
    K.crater(g, 180, hy + 30, 92, '#3a1c20', '#ffa070'); K.glow(g, 180, hy + 24, 96, 'rgba(120,255,200,A)', 0.6);
    // the thing in the pit: a cluster of glowing shards, a column of light going up from it
    K.beam(g, 180, hy + 6, 180, 0, '120,255,200', 7, 0.2);
    for (const [x, w, h, lean] of [[158, 10, 26, -6], [176, 15, 56, 2], [195, 11, 36, 7], [208, 8, 18, 10]]) K.poly(g, [[x - w / 2, hy + 34], [x - w * 0.3 + lean * 0.5, hy + 34 - h * 0.7], [x + lean, hy + 34 - h], [x + w * 0.4 + lean * 0.6, hy + 34 - h * 0.6], [x + w / 2, hy + 34]], K.lin(g, x - w / 2, 0, x + w / 2, 0, [[0, '#e8fff6'], [0.45, '#48c8a8'], [1, '#0a3a3a']]));
    K.sparks(g, r, 182, hy - 6, 60, 34, '170,255,220');
    // the watchtower sweeping a searchlight into the pit
    g.fillStyle = K.lin(g, 74, 60, 170, hy + 30, [[0, 'rgba(255,244,210,0.4)'], [1, 'rgba(255,244,210,0)']]); K.poly(g, [[76, 62], [150, hy + 44], [196, hy + 22]], g.fillStyle);
    for (const d of [-1, 1]) K.line(g, [[62 + d * 12, hy + 34], [62 + d * 6, 72]], '#221a1c', 1.6); K.line(g, [[50, hy + 34], [68, 96], [56, 96], [74, hy + 34]], '#221a1c', 0.8);
    K.block(g, r, 50, 72, 24, 13, '#3a3038', { lit: '#ffa070' }); K.poly(g, [[46, 59], [62, 52], [78, 59]], '#221a1c'); K.glow(g, 76, 64, 9, 'rgba(255,244,210,A)', 1);
    for (let i = 0; i < 9; i++) {                                           // the fence: posts with red lamps, wire between them
      const f = (k) => [180 + Math.cos(Math.PI + k * Math.PI / 8) * 142, hy + 40 + Math.sin(k * Math.PI / 8) * 34, 14 + Math.sin(k * Math.PI / 8) * 14], [x, y, ph] = f(i), [x2, y2, ph2] = f(i + 1);
      if (i < 8) for (const k of [0.3, 0.55, 0.8, 1]) K.line(g, [[x, y - ph * k], [x2, y2 - ph2 * k]], 'rgba(20,14,12,0.85)', 0.8);
      K.line(g, [[x, y], [x, y - ph]], '#1c1614', 2.4); K.glow(g, x, y - ph, 9, 'rgba(255,60,40,A)', 0.9); K.disc(g, x, y - ph, 1.3, '#ffd0c0');
    }
    K.figure(g, 262, 166, 28, '#b8b0a8', { visor: '#ff5040', dir: -1 });
  },
  'Rim Freighters': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 150 }); K.nebula(g, r, ['#1a3a6a', '#3a2a5a'], 3, 0.14);
    gasWorld(g, r, 292, 34, 96, ['#3a6aa8', '#7fb0dc', '#2a4a88', '#a8d0ec', '#4a7ab8'], { light: [-1, 0.35], ring: '#a8c8e8', tilt: 0.42, bow: 0.3, atm: '#9cc8ff' });
    K.planet(g, r, 62, 150, 13, 'ice', { light: [1, -0.6] });
    const freighter = (x, y, s, a) => {                                     // a long spine hung with cargo pods, bridge at the bow
      g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
      K.glow(g, -98, 0, 30, 'rgba(120,200,255,A)', 0.9); g.fillStyle = K.lin(g, -88, 0, -160, 0, [[0, 'rgba(190,235,255,0.8)'], [1, 'rgba(120,200,255,0)']]); K.poly(g, [[-88, -6], [-160, 0], [-88, 6]], g.fillStyle);
      g.fillStyle = '#4a4e5c'; g.fillRect(-80, -3, 150, 6); const cols = ['#b0563a', '#c8ccd4', '#3a6a9a', '#c89a30'];
      for (let i = 0; i < 6; i++) for (const d of [-1, 1]) { const c = cols[(i + (d > 0 ? 2 : 0)) % 4], px = -62 + i * 18, py = d > 0 ? 4 : -20; g.fillStyle = K.lin(g, 0, py, 0, py + 16, [[0, K.mix(c, '#ffffff', 0.45)], [0.45, c], [1, K.mix(c, '#000000', 0.65)]]); g.beginPath(); g.roundRect(px, py, 16, 16, 4); g.fill(); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(px + 7.5, py + 1, 1, 14); }
      K.poly(g, [[-92, -13], [-72, -8], [-72, 8], [-92, 13]], K.lin(g, 0, -13, 0, 13, [[0, '#b8bece'], [1, '#3a4050']]));
      g.fillStyle = K.lin(g, 0, -12, 0, 12, [[0, '#f4f6fa'], [0.5, '#b8c0d0'], [1, '#454b5e']]); g.beginPath(); g.moveTo(48, -11); g.lineTo(74, -9); g.quadraticCurveTo(94, -4, 94, 0); g.quadraticCurveTo(94, 4, 74, 9); g.lineTo(48, 11); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,220,150,0.95)'; for (let i = 0; i < 4; i++) g.fillRect(58 + i * 6, -3, 3.5, 2.4);
      K.line(g, [[60, -10], [60, -24]], '#9aa2b4', 0.8); K.glow(g, 60, -24, 5, 'rgba(255,90,70,A)', 0.9);
      g.restore();
    };
    freighter(86, 40, 0.24, 0.16); freighter(134, 64, 0.4, 0.16); freighter(188, 110, 1, 0.16);
  },
  'Robinson Industries': (g, r) => {
    K.backdrop(g, r, 'mars'); K.sun(g, 182, 62, 8, '255,236,200', 0.9); K.clouds(g, r, 36, 3, '#ffe8d0', 0.25); const hy = K.ground(g, r, 0.74, '#8a4a30');
    K.stack(g, r, 70, hy + 4, 12, 56, '#5a5048', '#e8d8c8', -22, 0.4); K.headframe(g, 36, hy + 6, 28); K.turbine(g, 300, hy + 2, 60, 0.7); K.turbine(g, 326, hy + 2, 42, 1.6);
    K.block(g, r, 92, hy + 6, 62, 22, '#565c70', { win: 0.6, roof: 'arc' }); K.block(g, r, 206, hy + 6, 62, 22, '#4e5468', { win: 0.6, roof: 'arc' });
    // the head office: a tapered glass blade catching the sun, a beacon on its mast
    const tw = [[148, hy + 6], [155, hy - 58], [172, hy - 94], [192, hy - 78], [212, hy + 6]];
    K.poly(g, tw, K.lin(g, 148, 0, 212, 0, [[0, '#f0dcc0'], [0.3, '#8a94ac'], [1, '#2c3044']]));
    g.save(); g.beginPath(); tw.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.clip();
    for (let yy = hy - 90; yy < hy + 4; yy += 5) for (let xx = 151; xx < 212; xx += 4.2) if (r() < 0.55) { g.fillStyle = `rgba(255,222,160,${0.35 + r() * 0.6})`; g.fillRect(xx, yy, 2.4, 2); }
    K.poly(g, [[148, hy + 6], [155, hy - 58], [172, hy - 94], [177, hy - 90], [163, hy + 6]], 'rgba(255,255,255,0.2)'); g.restore();
    K.line(g, [[172, hy - 94], [172, hy - 108]], '#c8ccd4', 1); K.glow(g, 172, hy - 108, 8, 'rgba(255,90,70,A)', 0.9); K.glow(g, 180, hy - 40, 80, 'rgba(255,220,160,A)', 0.25);
    K.greenhouse(g, 222, hy + 20, 72, 16); K.panels(g, 36, hy + 24, 4, 16, 10); K.tank(g, 118, hy + 20, 18, 24, '#a8a49a', { mark: '#c84030' });
    K.pipe(g, 20, 118, hy + 10, 3); K.rover(g, 176, hy + 34, 22); K.rocks(g, r, 10, hy + 14, H);
  },
  'Robotic Workforce': (g, r) => {
    g.fillStyle = K.lin(g, 0, 0, 0, H, [[0, '#0a1018'], [1, '#1c2c3a']]); g.fillRect(0, 0, W, H); floor(g, 128, '#26323e');
    for (let i = 0; i < 5; i++) { K.glow(g, 40 + i * 70, 6, 46, 'rgba(180,230,255,A)', 0.35); g.fillStyle = '#e8f8ff'; g.fillRect(24 + i * 70, 4, 32, 2); }
    g.fillStyle = K.lin(g, 0, 122, 0, 140, [[0, '#5a6270'], [1, '#22262e']]); g.fillRect(0, 124, W, 12);          // the assembly line
    for (let i = 0; i < 3; i++) { const x = 60 + i * 120; K.poly(g, [[x - 26, 124], [x - 20, 108], [x + 20, 108], [x + 26, 124]], K.lin(g, 0, 106, 0, 124, [[0, '#c8d0dc'], [1, '#606878']])); g.fillStyle = 'rgba(120,220,255,0.8)'; g.fillRect(x - 12, 112, 24, 4); }
    arm(g, [[120, 124], [118, 84], [150, 58], [172, 96]], '#e89a20', 7); arm(g, [[240, 124], [246, 80], [212, 62], [190, 98]], '#e89a20', 7);
    arm(g, [[16, 124], [20, 92], [44, 80], [54, 104]], '#b07818', 5); arm(g, [[344, 124], [338, 90], [312, 82], [304, 104]], '#b07818', 5);
    K.blast(g, r, 181, 102, 9, '160,220,255'); K.sparks(g, r, 181, 110, 34, 40, '200,235,255');
    K.glow(g, 54, 106, 10, 'rgba(255,170,80,A)', 0.9); K.glow(g, 304, 106, 10, 'rgba(255,170,80,A)', 0.9);
  },
  'Rover Construction': (g, r) => {
    K.backdrop(g, r, 'dawn'); K.clouds(g, r, 26, 3, '#ffd8c8', 0.25); const hy = K.ground(g, r, 0.66, '#7a4634', { lit: '#ffd0b0' });
    // the assembly shed: a big arched bay lit warm inside, the new rover standing in its mouth
    const arch = (x0, x1, top, sh) => { g.beginPath(); g.moveTo(x0, hy + 12); g.lineTo(x0, hy - sh); g.quadraticCurveTo(180, top, x1, hy - sh); g.lineTo(x1, hy + 12); g.closePath(); };
    arch(48, 312, hy - 150, 30); g.fillStyle = K.lin(g, 48, 0, 312, 0, [[0, '#9a9eb4'], [0.3, '#5a5e74'], [1, '#2a2c3c']]); g.fill();
    arch(68, 292, hy - 128, 24); g.fillStyle = K.lin(g, 0, hy - 80, 0, hy + 12, [[0, '#5a4038'], [0.5, '#d89858'], [1, '#ffe0a0']]); g.fill(); K.glow(g, 180, hy, 130, 'rgba(255,210,140,A)', 0.5);
    for (const x of [120, 180, 240]) { K.line(g, [[x, hy - 74 - (60 - Math.abs(x - 180)) * 0.1], [x, hy - 62]], '#3a3038', 1); K.glow(g, x, hy - 60, 14, 'rgba(255,240,200,A)', 0.9); }
    K.poly(g, [[68, hy + 12], [292, hy + 12], [340, H], [20, H]], K.lin(g, 0, hy + 12, 0, H, [[0, '#a89080'], [1, '#4a3a38']]));
    K.rover(g, 182, hy + 48, 150, '#e6bc4c');
    arm(g, [[150, hy - 76], [128, hy - 52], [150, hy - 30]], '#e89a20', 5); K.blast(g, r, 151, hy - 25, 6, '200,235,255'); K.sparks(g, r, 152, hy - 16, 22, 24, '255,230,170');
    K.figure(g, 304, hy + 54, 30, '#e8a040', { dir: -1 }); K.figure(g, 84, hy + 54, 30, '#e8e4dc', { arm: true });
  },
  'SF Memorial': (g, r) => {
    K.backdrop(g, r, 'teal', { stars: 60, starY: 0.5 }); K.planet(g, r, 290, 36, 13, 'moon', { light: [-1, -0.3] });
    const hy = K.ground(g, r, 0.76, '#3a4a4a', { lit: '#c0fff0', air: '#5a9a94' }); for (let i = 0; i < 9; i++) K.tower(g, r, 30 + i * 38 + r() * 8, hy + 2, 10, 10 + r() * 22, { col: '#1c3a44', dens: 0.4, win: '170,255,235' });
    // the monument: a finned retro rocket of polished bronze on a stepped plinth, ringed by an orbit hoop, floodlit
    for (const x of [116, 244]) { g.fillStyle = K.lin(g, x, hy + 16, 180, 20, [[0, 'rgba(210,255,240,0.3)'], [1, 'rgba(210,255,240,0)']]); K.poly(g, [[x - 3, hy + 16], [x + 3, hy + 16], [180 + (x - 180) * 0.1 + 26, 16], [180 + (x - 180) * 0.1 - 26, 16]], g.fillStyle); }
    K.glow(g, 180, 84, 90, 'rgba(255,220,160,A)', 0.35);
    for (const [w, h, y] of [[130, 7, 14], [98, 7, 7], [64, 9, -2]]) { g.fillStyle = K.lin(g, 180 - w / 2, 0, 180 + w / 2, 0, [[0, '#e0e8e4'], [0.4, '#98a4a4'], [1, '#48545a']]); g.fillRect(180 - w / 2, hy + y, w, h); }
    g.strokeStyle = 'rgba(255,220,150,0.9)'; g.lineWidth = 2.4; g.beginPath(); g.ellipse(180, 74, 58, 15, -0.35, Math.PI, 7); g.stroke();
    K.rocket(g, r, 180, hy - 60, 118, -Math.PI / 2, { col: '#d89c58', fin: '#8a5a2a', stripe: '#6a4420' });
    g.beginPath(); g.ellipse(180, 74, 58, 15, -0.35, 0, Math.PI); g.stroke(); K.disc(g, 233, 56, 4.5, '#ffe0a0'); K.glow(g, 233, 56, 14, 'rgba(255,220,150,A)', 0.9);
    K.people(g, r, 96, hy + 30, 3, 28, '#0c1c20', 0.5); K.people(g, r, 268, hy + 30, 2, 30, '#0c1c20', 0.56);
    for (const x of [116, 244]) { g.fillStyle = '#1c2a2c'; g.fillRect(x - 4, hy + 14, 8, 5); K.glow(g, x, hy + 14, 8, 'rgba(220,255,245,A)', 1); }
  },
  'Sabotage': (g, r) => {
    K.backdrop(g, r, 'night', { stars: 60 }); const hy = K.ground(g, r, 0.72, '#3a2420', { lit: '#ff9050', air: '#40304a' });
    K.block(g, r, 270, hy + 6, 70, 26, '#3a3e4e', { win: 0.3, lit: '#ff9050', roof: 'slope' }); K.mast(g, 326, hy + 6, 56);
    for (let i = 0; i < 8; i++) K.billow(g, r, 190 + i * 9, hy - 40 - i * 15, 50 + i * 12, 30, '#1a1414', 0.75, 7);     // the smoke column
    K.tank(g, 56, hy + 10, 48, 62, '#6a7078', { mark: '#c84030', lit: '#8090b0' }); g.fillStyle = K.lin(g, 76, 0, 104, 0, [[0, 'rgba(255,150,60,0)'], [1, 'rgba(255,170,80,0.6)']]); g.fillRect(76, hy - 48, 28, 58);
    K.tank(g, 238, hy + 12, 44, 54, '#6a7078', { lit: '#ffb060' });
    // the middle tank goes up: torn shell, fireball, burning debris thrown wide
    K.poly(g, [[134, hy + 12], [132, hy - 20], [146, hy - 42], [154, hy - 14], [168, hy - 30], [196, hy - 38], [206, hy - 12], [218, hy - 36], [224, hy + 12]], K.lin(g, 134, 0, 224, 0, [[0, '#4a3a38'], [1, '#1a1416']]));
    K.glow(g, 180, hy + 16, 140, 'rgba(255,130,50,A)', 0.4); K.fire(g, r, 136, hy + 12, 86, 44, 26); for (const [c, w, a] of [['#d8401a', 104, 0.75], ['#ff8a28', 80, 0.8], ['#ffd070', 50, 0.85]]) K.billow(g, r, 180, hy + 2, w, 26, c, a, 8); for (const [c, s, a] of [['#e8501c', 1, 0.7], ['#ffa030', 0.72, 0.8], ['#ffe9a0', 0.42, 0.9]]) K.billow(g, r, 180, hy - 34, 96 * s, 70 * s, c, a, 9); K.blast(g, r, 180, hy - 34, 30, '255,240,200'); K.sparks(g, r, 180, hy - 40, 120, 70, '255,200,120');
    for (let i = 0; i < 8; i++) { const a = -0.3 - r() * 2.5, d = 62 + r() * 50, x = 180 + Math.cos(a) * d, y = hy - 30 + Math.sin(a) * d * 0.8; K.line(g, [[180 + Math.cos(a) * d * 0.5, hy - 30 + Math.sin(a) * d * 0.4], [x, y]], 'rgba(255,170,90,0.35)', 1.4); K.blob(g, r, x, y, 3 + r() * 4, 2 + r() * 3, '#1a1414'); }
    K.figure(g, 92, 174, 56, '#34303c', { dir: -1, pose: 'stride', visor: '#ff9a50' }); K.glow(g, 92, 150, 34, 'rgba(255,150,70,A)', 0.22);       // the saboteur walks away
    K.rocks(g, r, 8, hy + 14, H, '#1c1214', '#ff9050');
  },
  'Satellites': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 140 }); K.planet(g, r, 60, 250, 190, 'mars', { light: [0.7, -0.8] });
    K.orbit(g, 60, 250, 250, 170, -0.2, 'rgba(150,210,255,0.35)'); K.orbit(g, 60, 250, 300, 215, -0.1, 'rgba(150,210,255,0.25)');
    K.sun(g, 330, 26, 4, '255,240,210', 0.9);
    for (let i = 1; i < 6; i++) { g.strokeStyle = `rgba(140,230,255,${0.6 - i * 0.09})`; g.lineWidth = 1.2; g.beginPath(); g.arc(184, 112, 10 + i * 10, 1.5, 2.9); g.stroke(); }   // its signal reaching the ground
    K.satellite(g, 204, 80, 48, -0.45); K.glow(g, 204, 80, 70, 'rgba(255,220,150,A)', 0.2);
    K.satellite(g, 308, 56, 12, 0.4, { col: '#c8ccd4' }); K.satellite(g, 104, 36, 9, -0.9, { col: '#c8ccd4' }); K.satellite(g, 290, 146, 8, 0.1);
    for (const [x, y] of [[308, 56], [104, 36], [290, 146]]) K.line(g, [[204, 80], [x, y]], 'rgba(140,230,255,0.18)', 0.7);
    K.lights(g, r, 70, 150, 148, 24, '255,214,150', 22);
  },
  'Saturn Systems': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 110 }); K.nebula(g, r, ['#5a4a2a', '#3a3a6a'], 3, 0.12);
    K.planet(g, r, 146, 72, 60, 'saturn', { light: [0.9, -0.3], tilt: -0.22 }); K.planet(g, r, 318, 34, 9, 'titan', { light: [0.9, -0.3] });
    // the company's ring-mining platform in the foreground, catching ring ice
    for (let i = 0; i < 26; i++) K.disc(g, 20 + r() * 180, 150 + (r() - 0.5) * 34, 0.6 + r() * 1.8, `rgba(240,230,200,${0.3 + r() * 0.6})`);
    K.station(g, 262, 118, 42, { col: '#e0d4b8', rot: -0.2, tilt: 0.36 }); K.glow(g, 262, 118, 60, 'rgba(255,220,160,A)', 0.18);
    K.ship(g, r, 112, 148, 84, { rot: -0.14, flameCol: '255,200,120' });
  },
  'Search For Life': (g, r) => {
    K.sky(g, [[0, '#7a5a6a'], [0.5, '#d49a8a'], [1, '#f8dcc0']], 0.6, '#ffe8d0'); K.sun(g, 286, 44, 5, '255,244,230', 0.7);
    K.mesa(g, r, 300, 116, 120, 34, '#9a5a44', '#ffd0a0'); const hy = K.ground(g, r, 0.6, '#9a5436', { lit: '#ffd8a8' });
    // a dry gully of layered sediment where the scientist kneels with a sampler
    K.blob(g, r, 180, 152, 130, 22, '#6a3826', 0.15, 12); K.blob(g, r, 176, 156, 90, 12, '#4a281c', 0.2, 12);
    for (let i = 0; i < 4; i++) K.line(g, [[70 + i * 6, 140 + i * 5], [180, 136 + i * 6], [290 - i * 6, 142 + i * 5]], 'rgba(255,220,170,0.25)', 0.8, true);
    K.rover(g, 96, hy + 26, 46, '#e4e0d8'); arm(g, [[118, hy + 8], [140, hy - 4], [150, hy + 30]], '#b8bcc8', 2.6);
    K.glow(g, 186, 158, 30, 'rgba(120,255,160,A)', 0.8); K.cells(g, r, 186, 160, 17, 8, '#80ffb0', 'round', 2.4);
    K.figure(g, 216, 164, 54, '#e8e4dc', { dir: -1, pose: 'kneel' });                                  // kneeling, scanner held down over the find
    g.save(); g.translate(198, 147); g.rotate(-0.5); g.fillStyle = K.lin(g, 0, -3, 0, 4, [[0, '#5a606e'], [1, '#22252c']]); g.beginPath(); g.roundRect(-13, -3, 15, 7, 2); g.fill(); g.fillStyle = '#a0ffc0'; g.fillRect(-13.5, -2, 1.6, 5); g.restore(); K.disc(g, 186, 158, 2.2, '#d8ffe0'); K.rocks(g, r, 12, hy + 10, H, '#6a3422', '#ffd0a0');
  },
  'Security Fleet': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 120 }); K.nebula(g, r, ['#7a2a3a', '#2a3a7a'], 4, 0.16); K.planet(g, r, 330, 196, 120, 'mars', { light: [-0.8, -0.6] });
    const P = (s, pts) => pts.map((p) => [p[0] * s, p[1] * s]);
    const fighter = (x, y, s) => {                                           // a patrol fighter seen from above its near wing, nose up-right
      g.save(); g.translate(x, y); g.rotate(-0.42);
      for (const k of [-0.07, 0.07]) { K.glow(g, -s * 0.62, s * k, s * 0.24, 'rgba(255,120,80,A)', 0.95); g.fillStyle = K.lin(g, -s * 0.58, 0, -s * 1.3, 0, [[0, 'rgba(255,210,160,0.85)'], [1, 'rgba(255,90,60,0)']]); K.poly(g, P(s, [[-0.58, k - 0.05], [-1.3, k], [-0.58, k + 0.05]]), g.fillStyle); }
      K.poly(g, P(s, [[0.02, -0.07], [-0.4, -0.42], [-0.58, -0.42], [-0.42, -0.08]]), K.lin(g, 0, -s * 0.42, 0, 0, [[0, '#3a4258'], [1, '#6a7490']]));
      g.fillStyle = K.lin(g, 0, -s * 0.15, 0, s * 0.14, [[0, '#f0f4fa'], [0.5, '#a8b2c6'], [1, '#3a4256']]); g.beginPath(); g.moveTo(s * 0.82, s * 0.02); g.quadraticCurveTo(s * 0.3, -s * 0.17, -s * 0.2, -s * 0.13); g.lineTo(-s * 0.6, -s * 0.11); g.lineTo(-s * 0.6, s * 0.11); g.lineTo(-s * 0.2, s * 0.13); g.quadraticCurveTo(s * 0.3, s * 0.14, s * 0.82, s * 0.02); g.fill();
      K.poly(g, P(s, [[-0.3, -0.1], [-0.56, -0.3], [-0.66, -0.29], [-0.58, -0.08]]), '#8a94aa'); K.poly(g, P(s, [[0.12, 0.06], [-0.38, 0.62], [-0.62, 0.62], [-0.5, 0.1]]), K.lin(g, 0, 0, 0, s * 0.62, [[0, '#c8d0e0'], [1, '#2a3044']]));
      K.line(g, P(s, [[-0.38, 0.62], [-0.62, 0.62]]), '#d04030', s * 0.05); K.line(g, P(s, [[-0.1, 0.34], [0.22, 0.3]]), '#30343e', s * 0.035);
      g.fillStyle = 'rgba(120,220,255,0.92)'; g.beginPath(); g.ellipse(s * 0.34, -s * 0.045, s * 0.17, s * 0.06, 0.06, 0, 7); g.fill(); K.line(g, P(s, [[0.24, -0.07], [0.42, -0.06]]), 'rgba(255,255,255,0.7)', s * 0.015);
      g.restore();
    };
    fighter(92, 58, 22); fighter(292, 66, 20); fighter(56, 112, 16); fighter(150, 40, 15);
    fighter(186, 100, 84);
    K.beam(g, 250, 72, 340, 30, '255,90,70', 1.2, 0.8);
  },
  'Self-Sufficient Settlement': (g, r) => {
    K.backdrop(g, r, 'dusk', { stars: 20 }); K.sun(g, 92, 112, 6, '255,210,150'); const hy = K.ground(g, r, 0.68, '#6a3a30', { lit: '#ffb878' });
    K.turbine(g, 286, hy + 4, 70, 0.3); K.turbine(g, 312, hy + 2, 50, 1.2); K.tank(g, 84, hy + 8, 18, 26, '#a8b0bc', { mark: '#3a8ad0' });
    K.dome(g, 180, hy + 12, 66, { h: 0.7, tint: '#d0ffd8', lit: 'rgba(200,255,170,A)', inner: (gg) => {
      gg.fillStyle = '#3a6a34'; gg.fillRect(110, hy - 2, 140, 16); for (let i = 0; i < 9; i++) K.tree(gg, r, 124 + i * 14, hy + 6, 14 + r() * 8, 'round', '#3f8a3a');
      K.block(gg, r, 164, hy + 4, 16, 30, '#d8d0c0', { win: 0.7 }); K.block(gg, r, 182, hy + 4, 22, 20, '#c8c0b0', { win: 0.7, roof: 'slope' }); K.block(gg, r, 146, hy + 4, 16, 14, '#c8c0b0', { win: 0.7 }); } });
    K.greenhouse(g, 30, hy + 20, 56, 12); K.panels(g, 246, hy + 24, 4, 18, 11); K.pipe(g, 92, 128, hy + 12, 2.5);
    K.figure(g, 132, hy + 34, 18, '#e8e4dc', { arm: true }); K.rocks(g, r, 8, hy + 20, H);
  },
  'Shuttles': (g, r) => {
    K.backdrop(g, r, 'ice', { stars: 30, starY: 0.3 }); K.clouds(g, r, 78, 4, '#ffffff', 0.35); const hy = K.ground(g, r, 0.8, '#8a5a48', { lit: '#e8f4ff', air: '#a8c0d8' });
    K.poly(g, [[150, hy + 4], [176, hy + 4], [330, H], [40, H]], K.lin(g, 0, hy, 0, H, [[0, '#6a6e7a'], [1, '#2a2c36']]));          // the runway
    for (let i = 0; i < 7; i++) { const t = i / 7, y = hy + 6 + t * t * 34; for (const s of [-1, 1]) { const x = 163 + s * (14 + t * t * 130); K.glow(g, x, y, 5, 'rgba(120,200,255,A)', 0.9); } K.line(g, [[163 + t * 20, y], [163 + t * 24, y + 3 + t * 5]], 'rgba(255,255,255,0.7)', 1 + t * 2); }
    K.tower(g, r, 60, hy + 6, 8, 40, { round: true, col: '#3a4258' }); K.disc(g, 64, hy - 36, 9, '#586078', 4); K.block(g, r, 76, hy + 6, 44, 12, '#4a5266', { win: 0.6, roof: 'arc' });
    // the shuttle climbing out, a contrail behind it
    for (let i = 0; i < 9; i++) K.billow(g, r, 84 + i * 9, 138 - i * 6.5, 16 - i, 8, '#ffffff', 0.4 - i * 0.03, 4);
    K.shuttle(g, 208, 72, 136, -0.5, '#eef0f4', { flame: 46 }); K.shuttle(g, 300, 34, 24, -0.3);
  },
  'Sky Docks': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 90 }); K.planet(g, r, 180, 430, 300, 'earth', { light: [0.3, -1] }); K.sun(g, 322, 24, 4, '255,244,220', 0.8);
    // the dock: a lit spine in orbit with clamp arms curving round a half-built ship
    g.save(); g.translate(180, 80); g.rotate(-0.1);
    const rib = (x, a0, a1) => { g.strokeStyle = K.lin(g, 0, -44, 0, 44, [[0, '#e8ecf4'], [1, '#4a5064']]); g.lineWidth = 4; g.beginPath(); g.ellipse(x, 2, 15, 42, 0, a0, a1); g.stroke(); };
    for (let i = 0; i < 6; i++) rib(-110 + i * 44, Math.PI * 1.5, Math.PI * 2.5);                                    // far halves of the clamps
    g.fillStyle = K.lin(g, 0, -22, 0, 24, [[0, '#f4f6fa'], [0.45, '#b4bccc'], [1, '#3a4054']]); g.beginPath(); g.moveTo(-104, -20); g.lineTo(40, -22); g.quadraticCurveTo(110, -16, 128, 2); g.quadraticCurveTo(110, 20, 40, 24); g.lineTo(-104, 22); g.closePath(); g.fill();
    g.save(); g.clip(); g.fillStyle = '#141a2c'; g.fillRect(44, -30, 90, 60); g.strokeStyle = 'rgba(255,190,90,0.95)'; g.lineWidth = 1.6; for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(50 + i * 10, 1, 4, 23 - i * 2.4, 0, 0, 7); g.stroke(); } K.line(g, [[44, 1], [128, 2]], 'rgba(255,190,90,0.95)', 1.4); g.restore();   // bare ribs at the unfinished bow
    g.fillStyle = '#c04030'; g.fillRect(-60, -21, 8, 43); g.fillStyle = 'rgba(150,230,255,0.95)'; for (let i = 0; i < 9; i++) g.fillRect(-40 + i * 8, -6, 4.5, 3);
    for (const y of [-11, 12]) { K.poly(g, [[-104, y - 8], [-120, y - 10], [-120, y + 10], [-104, y + 8]], '#5a6074'); K.disc(g, -120, y, 4, '#1c2030', 10); }
    for (let i = 0; i < 6; i++) rib(-110 + i * 44, Math.PI * 0.5, Math.PI * 1.5);                                    // near halves
    g.fillStyle = K.lin(g, 0, -50, 0, -38, [[0, '#f0f2f8'], [1, '#5a6074']]); g.beginPath(); g.roundRect(-128, -50, 250, 11, 5); g.fill(); for (let i = 0; i < 12; i++) K.glow(g, -118 + i * 21, -39, 4, 'rgba(255,220,150,A)', 0.95);
    for (const [x, y] of [[66, -26], [96, 20], [20, 30]]) { K.blast(g, r, x, y, 5, '190,235,255'); K.sparks(g, r, x, y + 6, 16, 16, '255,230,170'); }
    g.restore();
    K.shuttle(g, 76, 148, 36, -0.5, '#eef0f4', { flame: 10 }); K.shuttle(g, 300, 142, 24, 3.5);
  },
  'Small Animals': (g, r) => {
    K.backdrop(g, r, 'day'); K.clouds(g, r, 34, 4, '#ffffff', 0.55); K.ridge(g, r, 0.5, 14, '#6a9a6a', { lit: '#fff0c0', rough: 0.6 });
    K.forest(g, r, 96, 16, 22, 'round', '#3f7a3a'); const hy = K.ground(g, r, 0.6, '#5a8a3a', { far: false, lit: '#fff0c0' }); K.grass(g, r, hy + 2, H, 200);
    const bunny = (x, base, s, c, d = 1) => {                                 // a rabbit sitting up: haunch, chest, head, long ears
      g.save(); g.translate(x, base); g.scale(d, 1); const dk = K.mix(c, '#000000', 0.35);
      K.disc(g, 0, -s * 0.03, s * 0.5, 'rgba(0,0,0,0.22)', s * 0.07); K.disc(g, -s * 0.36, -s * 0.2, s * 0.1, '#ffffff');
      g.fillStyle = K.lin(g, 0, -s * 0.6, 0, 0, [[0, K.mix(c, '#fff0d0', 0.4)], [1, dk]]); g.beginPath(); g.ellipse(-s * 0.08, -s * 0.24, s * 0.34, s * 0.25, -0.2, 0, 7); g.fill(); g.beginPath(); g.ellipse(s * 0.18, -s * 0.36, s * 0.17, s * 0.24, 0.5, 0, 7); g.fill();
      for (const [k, cc] of [[0.0, dk], [0.12, c]]) { g.fillStyle = cc; g.beginPath(); g.ellipse(s * (0.24 + k), -s * 0.86, s * 0.055, s * 0.2, -0.25 + k * 3, 0, 7); g.fill(); }
      K.disc(g, s * 0.33, -s * 0.6, s * 0.14, c, s * 0.12); K.disc(g, s * 0.38, -s * 0.63, s * 0.025, '#101010'); K.disc(g, s * 0.46, -s * 0.57, s * 0.02, '#e89090');
      K.line(g, [[s * 0.2, -s * 0.2], [s * 0.3, -s * 0.02]], dk, s * 0.07); K.disc(g, -s * 0.02, -s * 0.04, s * 0.16, c, s * 0.05);
      g.restore();
    };
    bunny(84, hy + 24, 26, '#c8b8a0', -1); bunny(292, hy + 30, 30, '#f0ece4', -1); bunny(240, hy + 14, 18, '#8a6a50');
    bunny(170, 164, 96, '#a8825c'); K.grass(g, r, 150, H, 120, '#6aa83a');
    for (let i = 0; i < 12; i++) { const x = r() * W, y = hy + 20 + r() * 60; K.disc(g, x, y, 1.6, r() < 0.5 ? '#fff0a0' : '#ffffff'); }
  },
  'Smelting Plant': (g, r) => {
    K.sky(g, [[0, '#3a1a24'], [0.5, '#b04c2a'], [1, '#f4a652']], 0.66, '#ffb050'); const hy = K.ground(g, r, 0.7, '#5a2c22', { lit: '#ffa050', air: '#b05030' });
    K.stack(g, r, 60, hy + 4, 14, 84, '#5a4a44', '#e8d4c4', 34, 0.5); K.stack(g, r, 88, hy + 4, 12, 62, '#5a4a44', '#e8d4c4', 30, 0.4);
    K.block(g, r, 34, hy + 10, 116, 50, '#7a6460', { roof: 'arc', lit: '#ffb060' });
    // the furnace mouth (an arch of white heat) and the first pour: a tilted ladle on its crane hook, metal into the mould
    g.fillStyle = K.lin(g, 0, hy - 22, 0, hy + 10, [[0, '#fff4c0'], [0.6, '#ffc050'], [1, '#e86a20']]); g.beginPath(); g.moveTo(96, hy + 10); g.lineTo(96, hy - 8); g.quadraticCurveTo(119, hy - 34, 142, hy - 8); g.lineTo(142, hy + 10); g.closePath(); g.fill(); K.glow(g, 119, hy - 2, 64, 'rgba(255,180,70,A)', 0.7);
    g.fillStyle = K.lin(g, 0, hy - 104, 0, hy - 96, [[0, '#9a8a84'], [1, '#3a2e2c']]); g.fillRect(150, hy - 104, 150, 8); g.fillStyle = '#4a3e3c'; g.fillRect(208, hy - 98, 22, 9);
    K.line(g, [[219, hy - 90], [219, hy - 34]], '#2a2224', 4.5); K.line(g, [[219, hy - 90], [219, hy - 34]], '#8a7c78', 1.6);
    K.glow(g, 196, hy - 20, 70, 'rgba(255,170,60,A)', 0.45);
    g.save(); g.translate(219, hy - 32); g.rotate(-0.78); g.scale(1.3, 1.3);
    g.fillStyle = K.lin(g, -22, 0, 22, 0, [[0, '#ffb060'], [0.25, '#b8a8a0'], [0.6, '#6a5c5c'], [1, '#2a2226']]); g.beginPath(); g.moveTo(-21, -17); g.lineTo(21, -17); g.bezierCurveTo(21, 6, 17, 20, 9, 22); g.lineTo(-9, 22); g.bezierCurveTo(-17, 20, -21, 6, -21, -17); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(20,14,16,0.55)'; g.lineWidth = 2.2; for (const y of [-9, 8]) { g.beginPath(); g.moveTo(-21 + (y > 0 ? 2.5 : 0.5), y); g.quadraticCurveTo(0, y + 5, 21 - (y > 0 ? 2.5 : 0.5), y); g.stroke(); }
    K.disc(g, 0, -17, 21, '#4a3c3a', 6); K.disc(g, 0, -16.5, 18, K.rad(g, -6, -17, 2, 0, -17, 18, [[0, '#fffbe0'], [0.6, '#ffd060'], [1, '#f08a28']]), 4.6);
    g.restore(); K.disc(g, 219, hy - 32, 5, '#2a2224'); K.disc(g, 218, hy - 33, 2, '#b0a29c');
    g.strokeStyle = 'rgba(255,150,50,0.5)'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(190, hy - 29); g.quadraticCurveTo(183, hy - 22, 183, hy + 17); g.stroke(); g.strokeStyle = '#fff0b0'; g.lineWidth = 3; g.beginPath(); g.moveTo(190, hy - 29); g.quadraticCurveTo(183, hy - 22, 183, hy + 17); g.stroke();
    K.blast(g, r, 183, hy + 18, 10); K.sparks(g, r, 183, hy + 8, 44, 50);
    g.fillStyle = K.lin(g, 0, hy + 16, 0, hy + 28, [[0, '#6a5450'], [1, '#221a1c']]); g.beginPath(); g.moveTo(156, hy + 28); g.lineTo(162, hy + 16); g.lineTo(206, hy + 16); g.lineTo(212, hy + 28); g.closePath(); g.fill(); K.disc(g, 184, hy + 16.5, 20, '#ffd878', 2.2);
    for (let i = 0; i < 6; i++) { const x = 242 + (i % 3) * 22 + Math.floor(i / 3) * 11, y = hy + 34 - Math.floor(i / 3) * 9, hot = 1 - (i % 3) * 0.4; K.poly(g, [[x, y], [x + 3, y - 8], [x + 18, y - 8], [x + 21, y]], K.lin(g, 0, y - 8, 0, y, [[0, K.mix('#e8d0b8', '#ffe090', hot)], [1, K.mix('#6a5a5c', '#d8601c', hot)]])); K.line(g, [[x + 3, y - 8], [x + 18, y - 8]], 'rgba(255,250,220,0.7)', 0.8); }
    K.glow(g, 262, hy + 26, 40, 'rgba(255,170,70,A)', 0.3);
    K.figure(g, 136, hy + 38, 36, '#d8c8b8', { visor: '#ffb040', pose: 'ease' });
  },
  'Society Support': (g, r) => {
    K.room(g, r, { wall: '#30241c', fy: 130, win: [36, 10, 288, 88], mullions: 5, round: 44, frame: '#7a6850', glow: '#ffc080' }, (gg) => { K.backdrop(gg, r, 'dusk', { stars: 20 }); K.ground(gg, r, 0.44, '#6a3a30', { lit: '#ffb878' }); K.turbine(gg, 84, 84, 44, 0.5); K.turbine(gg, 110, 82, 32, 1.4); K.dome(gg, 270, 82, 22, { lit: 'rgba(255,220,150,A)' }); K.lights(gg, r, 200, 300, 86, 20); });
    // the commons: a spreading fruit tree under a warm lamp, families sharing food around it
    K.glow(g, 180, 70, 130, 'rgba(255,200,120,A)', 0.45); K.poly(g, [[146, 152], [152, 136], [208, 136], [214, 152]], K.lin(g, 146, 0, 214, 0, [[0, '#c8a878'], [1, '#4a3a28']]));
    K.line(g, [[180, 138], [178, 104], [182, 84]], '#3a281c', 7, true); K.line(g, [[179, 106], [158, 84]], '#3a281c', 3.5); K.line(g, [[181, 100], [206, 80]], '#3a281c', 3.5);
    for (const [x, y, s, c] of [[150, 76, 22, '#2a6a30'], [212, 74, 22, '#2a6a30'], [180, 62, 30, '#347a36'], [162, 56, 18, '#4a9a40'], [198, 52, 18, '#4a9a40'], [180, 42, 16, '#7ac050']]) K.blob(g, r, x, y, s, s * 0.7, c, 0.22, 10);
    for (let i = 0; i < 14; i++) K.disc(g, 138 + r() * 84, 42 + r() * 42, 1.7, r() < 0.5 ? '#ffb060' : '#fff0a0');
    K.line(g, [[180, 0], [180, 12]], '#7a6850', 1.5); K.disc(g, 180, 14, 7, '#fff0c0', 3); K.glow(g, 180, 16, 30, 'rgba(255,230,160,A)', 0.8);
    K.people(g, r, 88, 168, 3, 46, '#1c1410', 0.5); K.people(g, r, 272, 168, 3, 46, '#1c1410', 0.5);
    for (const [x, c] of [[134, '#70c050'], [226, '#f0a040']]) { g.fillStyle = '#6a5038'; g.beginPath(); g.roundRect(x - 8, 156, 16, 9, 3); g.fill(); K.disc(g, x, 155, 7, c, 3); }                    // baskets of food
    g.fillStyle = '#3a3038'; g.beginPath(); g.roundRect(168, 154, 24, 14, 3); g.fill(); g.fillStyle = '#ffb050'; g.fillRect(171, 157, 18, 6); K.glow(g, 180, 160, 30, 'rgba(255,150,60,A)', 0.7);   // the shared heater
  },
  'Soil Factory': (g, r) => {
    K.sky(g, [[0, '#4a5a4a'], [0.55, '#b8b080'], [1, '#f0e0a8']], 0.62, '#fff0c0'); K.clouds(g, r, 36, 3, '#f8f0d0', 0.3); const hy = K.ground(g, r, 0.66, '#7a5034', { lit: '#fff0c0', air: '#c0b080' });
    K.block(g, r, 40, hy + 8, 86, 50, '#5a6058', { roof: 'slope', win: 0.3, stripe: '#70b050' }); K.tank(g, 22, hy + 8, 20, 34, '#8a9488', { mark: '#70b050' }); K.stack(g, r, 60, hy - 30, 9, 28, '#4a4a44', '#e0e8d0', 16, 0.35);
    // the conveyor lifting processed regolith and dropping rich dark soil on the heap
    K.poly(g, [[118, hy - 6], [122, hy - 12], [216, hy - 58], [218, hy - 51]], K.lin(g, 0, hy - 58, 0, hy, [[0, '#a8b0a8'], [1, '#3a4038']]));
    for (const x of [150, 190]) K.line(g, [[x, hy + 8], [x, hy - 20 - (x - 150) * 0.46]], '#4a5048', 2);
    for (let i = 0; i < 26; i++) K.disc(g, 216 + r() * 8, hy - 52 + i * 2.2, 0.8 + r() * 1.4, '#2a1a10');
    K.poly(g, [[150, hy + 44], [196, hy + 8], [222, hy - 4], [246, hy + 8], [296, hy + 44]], K.lin(g, 150, 0, 296, 0, [[0, '#6a4428'], [0.45, '#3a2414'], [1, '#1c120a']]));
    for (let i = 0; i < 16; i++) { const t = r(), x = 222 + (r() - 0.5) * 110 * t, y = hy + 2 + t * 38; K.line(g, [[x, y], [x, y - 5]], '#70c040', 1); K.disc(g, x - 2, y - 6, 2, '#90e050', 1.2); K.disc(g, x + 2, y - 5, 2, '#70c040', 1.2); }   // sprouts
    K.digger(g, 100, hy + 44, 30, 140, hy + 34, '#d8a020'); K.greenhouse(g, 290, hy + 14, 60, 14); K.figure(g, 316, hy + 44, 20);
  },
  'Solar Power': (g, r) => {
    K.backdrop(g, r, 'mars'); K.sun(g, 184, 38, 9, '255,240,200'); const hy = K.ground(g, r, 0.56, '#9a5434', { lit: '#ffe0b0' });
    K.block(g, r, 30, hy + 4, 26, 12, '#5a5f70', { win: 0.6 }); K.mast(g, 66, hy + 4, 34, '#6a6f7a', { arms: true });
    // ranks of big tilted panels marching to the horizon, the sun flashing off the nearest
    for (let row = 0; row < 4; row++) { const t = row / 3, s = 0.25 + t * t * 1.2, y = hy + 8 + t * t * 62, n = Math.ceil(7 - row);
      for (let i = 0; i < n; i++) { const x = 180 + (i - (n - 1) / 2) * 76 * s, w = 60 * s, h = 34 * s;
        K.line(g, [[x, y], [x, y - h * 0.5]], '#2a2c34', 1 + s * 2);
        K.poly(g, [[x - w / 2, y - h * 0.25], [x - w * 0.36, y - h], [x + w * 0.36, y - h], [x + w / 2, y - h * 0.25]], K.lin(g, 0, y - h, 0, y - h * 0.25, [[0, '#9fd0ff'], [0.25, '#2a50a0'], [1, '#101c48']]), 'rgba(210,230,255,0.6)', 0.4 + s * 0.6);
        g.strokeStyle = 'rgba(180,210,255,0.3)'; g.lineWidth = 0.5; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x - w / 2 + w * k / 4 + (k - 2) * -w * 0.035, y - h * 0.25); g.lineTo(x - w * 0.36 + w * 0.72 * k / 4, y - h); g.stroke(); } } }
    K.glow(g, 176, 126, 46, 'rgba(255,250,230,A)', 0.75); K.line(g, [[140, 128], [214, 122]], 'rgba(255,255,255,0.7)', 1);
    K.figure(g, 286, 172, 24, '#e8e4dc', { dir: -1 });
  },
  'Solar Probe': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 40 });
    // the sun fills the left: granulated surface, a few spots, prominences, corona
    K.glow(g, -20, 100, 300, 'rgba(255,150,40,A)', 0.6); g.save(); g.beginPath(); g.arc(-20, 100, 150, 0, 7); g.clip();
    g.fillStyle = K.rad(g, -20, 100, 30, -20, 100, 150, [[0, '#fff4c0'], [0.7, '#ffb030'], [1, '#e85a10']]); g.fillRect(-170, -50, 320, 300);
    for (let i = 0; i < 260; i++) { const x = r() * 132, y = r() * H; K.glow(g, x, y, 2 + r() * 5, r() < 0.5 ? 'rgba(255,252,210,A)' : 'rgba(200,70,0,A)', 0.22); }
    for (const [x, y, s] of [[58, 58, 7], [70, 66, 4], [84, 128, 6], [30, 104, 5]]) { K.blob(g, r, x, y, s * 1.6, s * 1.2, 'rgba(160,50,0,0.45)', 0.3, 9); K.blob(g, r, x, y, s * 0.8, s * 0.6, 'rgba(60,14,0,0.7)', 0.3, 9); }
    g.restore();
    for (const [a, s] of [[-0.5, 30], [0.25, 22], [0.75, 16]]) { const x = -20 + Math.cos(a) * 150, y = 100 + Math.sin(a) * 150; for (const [lw, al] of [[7, 0.25], [2.5, 0.85]]) { g.strokeStyle = `rgba(255,170,70,${al})`; g.lineWidth = lw; g.beginPath(); g.ellipse(x, y, s, s * 0.6, a, Math.PI * 0.5, Math.PI * 1.5, true); g.stroke(); } }
    // the probe: a white heat shield toward the sun, instruments in its shadow, a comet-like glow streaming off
    g.save(); g.translate(226, 88); g.rotate(-0.1); g.scale(1.45, 1.45);
    g.fillStyle = K.lin(g, -30, 0, 70, 0, [[0, 'rgba(255,190,100,0.5)'], [1, 'rgba(255,190,100,0)']]); K.poly(g, [[-24, -34], [90, -14], [90, 14], [-24, 34]], g.fillStyle);
    K.poly(g, [[-12, -9], [22, -7], [34, 0], [22, 7], [-12, 9]], K.lin(g, 0, -9, 0, 9, [[0, '#b8bcc8'], [1, '#22242c']])); for (const d of [-1, 1]) K.poly(g, [[4, d * 8], [12, d * 30], [24, d * 30], [16, d * 8]], '#1c3a7a', 'rgba(170,200,255,0.6)', 0.5);
    K.line(g, [[30, 0], [58, -6]], '#c8ccd4', 0.8); K.disc(g, 20, 0, 2, '#70e0ff'); K.glow(g, 20, 0, 8, 'rgba(120,220,255,A)', 0.8);
    g.fillStyle = K.lin(g, -26, 0, -12, 0, [[0, '#fffbe8'], [1, '#c8b890']]); g.beginPath(); g.ellipse(-18, 0, 8, 32, 0, 0, 7); g.fill(); K.glow(g, -24, 0, 36, 'rgba(255,230,160,A)', 0.6);
    g.restore();
  },
  'Solar Reflectors': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 100 }); K.planet(g, r, 180, 300, 170, 'mars', { light: [0, -1], night: 0.6 }); K.sun(g, 44, 26, 5, '255,240,210');
    // a swarm of hexagonal mirrors, each throwing its patch of sunlight down on the same plain
    const hex = (x, y, s, sq) => { const pts = []; for (let i = 0; i < 6; i++) pts.push([x + Math.cos(i * Math.PI / 3) * s, y + Math.sin(i * Math.PI / 3) * s * sq]); return pts; };
    K.glow(g, 180, 150, 70, 'rgba(255,200,120,A)', 0.8); K.disc(g, 180, 152, 34, 'rgba(255,240,200,0.5)', 8);
    const ms = [[70, 78, 20], [118, 44, 24], [180, 62, 34], [246, 40, 24], [296, 80, 20], [150, 96, 14], [222, 98, 14]];
    for (const [x, y, s] of ms) { g.fillStyle = K.lin(g, x, y, 180, 152, [[0, 'rgba(255,220,150,0.34)'], [1, 'rgba(255,220,150,0.04)']]); K.poly(g, [[x - s, y], [x + s, y], [186, 152], [174, 152]], g.fillStyle); }
    for (const [x, y, s] of ms) { K.poly(g, hex(x, y, s, 0.5), K.lin(g, x - s, y - s, x + s, y + s, [[0, '#fffbe8'], [0.45, '#ffd890'], [1, '#7a6a90']]), 'rgba(255,255,255,0.8)', 0.8);
      g.strokeStyle = 'rgba(120,90,60,0.35)'; g.lineWidth = 0.5; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x + Math.cos(i * Math.PI / 3) * s, y + Math.sin(i * Math.PI / 3) * s * 0.5); g.lineTo(x - Math.cos(i * Math.PI / 3) * s, y - Math.sin(i * Math.PI / 3) * s * 0.5); g.stroke(); }
      K.glow(g, x - s * 0.3, y - s * 0.12, s * 0.9, 'rgba(255,255,240,A)', 0.7); }
  },
  'Solar Wind Power': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 70 }); K.nebula(g, r, ['#1a5a6a', '#3a2a7a'], 4, 0.16); K.sun(g, 20, 150, 10, '255,230,170');
    // streams of charged particles from the sun, bent into the collector's ring of wires
    for (let i = 0; i < 46; i++) { const t = r(), y0 = 150 - t * 10, a = -0.75 + r() * 0.9, L = 120 + r() * 200, x1 = 20 + Math.cos(a) * L, y1 = y0 + Math.sin(a) * L; g.strokeStyle = `rgba(${r() < 0.5 ? '120,255,220' : '255,220,140'},${0.1 + r() * 0.3})`; g.lineWidth = 0.6 + r(); g.beginPath(); g.moveTo(x1 - Math.cos(a) * 26, y1 - Math.sin(a) * 26); g.lineTo(x1, y1); g.stroke(); }
    g.save(); g.translate(206, 82); g.rotate(-0.5);
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; K.line(g, [[0, 0], [Math.cos(a) * 30, Math.sin(a) * 70]], 'rgba(170,255,235,0.55)', 0.6); }
    for (const k of [0.4, 0.7, 1]) { g.strokeStyle = `rgba(120,255,220,${0.35 + k * 0.5})`; g.lineWidth = k === 1 ? 2.2 : 0.7; g.beginPath(); g.ellipse(0, 0, 30 * k, 70 * k, 0, 0, 7); g.stroke(); }
    K.glow(g, 0, 0, 80, 'rgba(100,255,210,A)', 0.3);
    g.fillStyle = K.lin(g, 0, -9, 0, 9, [[0, '#f4f6fa'], [1, '#4a4e60']]); g.beginPath(); g.roundRect(-4, -9, 54, 18, 6); g.fill(); K.poly(g, [[50, -6], [66, -12], [66, 12], [50, 6]], '#8a90a4');
    g.fillStyle = 'rgba(120,255,220,0.95)'; for (let i = 0; i < 5; i++) g.fillRect(6 + i * 8, -2, 4.5, 3); K.glow(g, 0, 0, 16, 'rgba(200,255,240,A)', 0.9);
    g.restore();
    K.asteroid(g, r, 318, 150, 16, { col: '#7a8490' }); K.beam(g, 258, 112, 308, 144, '120,255,220', 1.2, 0.6);
  },
  'Soletta': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 80 }); K.planet(g, r, 286, 130, 60, 'mars', { light: [-1, -0.2], night: 0.8 });
    g.fillStyle = K.lin(g, 150, 80, 250, 120, [[0, 'rgba(255,220,150,0.4)'], [1, 'rgba(255,220,150,0.1)']]); K.poly(g, [[124, 26], [258, 106], [262, 138], [130, 146]], g.fillStyle);      // the light it throws on Mars
    K.glow(g, 256, 124, 34, 'rgba(255,220,150,A)', 0.8);
    // the soletta: a vast annular mirror of concentric slats, edge-on to us, with a tiny tender ship for scale
    g.save(); g.translate(118, 86); g.rotate(0.12);
    for (let i = 9; i > 2; i--) { const a = i * 7.2, b = i * 2.6; g.strokeStyle = K.lin(g, -a, -b * 3, a, b * 3, [[0, '#fffdf0'], [0.5, i % 2 ? '#ffd27a' : '#e0a850'], [1, '#6a5a8a']]); g.lineWidth = 5.6; g.beginPath(); g.ellipse(0, 0, b * 1.15, a, 0, 0, 7); g.stroke(); }
    g.strokeStyle = 'rgba(60,50,60,0.6)'; g.lineWidth = 0.8; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(Math.cos(a) * 8, Math.sin(a) * 20); g.lineTo(Math.cos(a) * 27, Math.sin(a) * 66); g.stroke(); }
    K.disc(g, 0, 0, 3, '#c8ccd4'); K.glow(g, -10, -26, 40, 'rgba(255,255,235,A)', 0.8);
    g.restore();
    K.ship(g, r, 196, 160, 24, { rad: false }); K.sun(g, 14, 70, 3, '255,240,210', 0.8);
  },
  'Space Hotels': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 110 }); K.planet(g, r, 50, 216, 150, 'earth', { light: [0.6, -0.8] }); K.planet(g, r, 326, 30, 10, 'moon', { light: [-0.6, -0.5] });
    // the hotel: two bright wheels on one spindle, a glass observation dome at the tip, a shuttle docked below
    K.station(g, 208, 112, 74, { col: '#eadfc4', rot: -0.36, tilt: 0.3 }); K.station(g, 189, 62, 44, { col: '#eadfc4', rot: -0.36, tilt: 0.3 });
    K.glow(g, 206, 100, 100, 'rgba(255,214,150,A)', 0.2);
    K.shuttle(g, 92, 62, 44, 0.3, '#eef0f4', { flame: 14 }); K.shuttle(g, 304, 150, 24, 3.5);
    K.lights(g, r, 30, 120, 116, 30, '255,214,150', 30);
  },
  'Space Mirrors': (g, r) => {
    K.backdrop(g, r, 'night', { stars: 100, starY: 0.6 }); const hy = K.ground(g, r, 0.78, '#2c2030', { lit: '#c0d0ff', air: '#303860' });
    // seen from the ground at night: kite-shaped mirrors high overhead pour sunlight onto a collector field
    for (const [x, y, s, tx] of [[92, 44, 22, 150], [184, 34, 32, 180], [272, 48, 20, 212]]) {
      g.fillStyle = K.lin(g, x, y, tx, hy, [[0, 'rgba(255,240,200,0.34)'], [1, 'rgba(255,240,200,0.08)']]); K.poly(g, [[x - s * 0.5, y], [x + s * 0.5, y], [tx + 26, hy + 12], [tx - 26, hy + 12]], g.fillStyle);
      K.poly(g, [[x, y - s], [x + s * 0.8, y], [x, y + s * 0.6], [x - s * 0.8, y]], K.lin(g, x - s, y - s, x + s, y + s, [[0, '#ffffff'], [0.5, '#ffe6a8'], [1, '#8a80b0']]), 'rgba(255,255,255,0.9)', 0.8);
      K.poly(g, [[x, y - s], [x + s * 0.8, y], [x, y]], 'rgba(120,110,160,0.3)'); for (const k of [0.33, 0.66]) K.line(g, [[x - s * 0.8 * (1 - k), y - s * k], [x + s * 0.8 * (1 - k), y - s * k]], 'rgba(90,80,90,0.35)', 0.5);
      K.line(g, [[x - s * 0.8, y], [x + s * 0.8, y]], 'rgba(90,80,90,0.6)', 0.7); K.line(g, [[x, y - s], [x, y + s * 0.6]], 'rgba(90,80,90,0.6)', 0.7); K.glow(g, x, y, s * 2.2, 'rgba(255,245,210,A)', 0.55); }
    K.glow(g, 180, hy + 10, 120, 'rgba(255,230,170,A)', 0.45); K.panels(g, 92, hy + 16, 9, 17, 12, '#2a4a9a');
    K.tower(g, r, 170, hy + 10, 20, 54, { round: true, col: '#3a4060', lit: '#fff0c0', dens: 0.5 }); K.glow(g, 180, hy - 46, 20, 'rgba(255,245,210,A)', 1);
    K.block(g, r, 198, hy + 22, 44, 13, '#3a4058', { win: 0.6, lit: '#fff0c0' }); K.rover(g, 280, hy + 32, 22, '#b8bcc8'); K.rocks(g, r, 8, hy + 20, H, '#1c1420', '#c0d0ff');
  },
  'Space Port': (g, r) => {
    K.backdrop(g, r, 'venus'); K.sun(g, 304, 100, 7, '255,240,200'); K.clouds(g, r, 36, 3, '#fff0c8', 0.3); const hy = K.ground(g, r, 0.68, '#7a4a2a', { lit: '#ffe9a8', air: '#d0a050' });
    for (let i = 0; i < 8; i++) K.tower(g, r, 236 + i * 13 + r() * 4, hy + 4, 8 + r() * 5, 12 + r() * 24, { col: '#4a3a30', lit: '#ffe9a8', round: r() < 0.4, dens: 0.5 });
    K.dome(g, 288, hy + 6, 64, { h: 0.55, tint: '#fff0c0' });
    K.tower(g, r, 40, hy + 12, 9, 62, { col: '#5a4a40', lit: '#ffe9a8', dens: 0.3 }); K.disc(g, 44.5, hy - 52, 12, '#6a5a50', 5); g.fillStyle = 'rgba(160,240,255,0.9)'; g.fillRect(35, hy - 54, 19, 3);
    K.disc(g, 96, hy + 22, 24, '#4a4038', 5); K.rocket(g, r, 96, hy - 12, 62, -Math.PI / 2, { col: '#e8e0d0', fin: '#3a6ab0' }); K.crane(g, 118, hy + 20, 70, -18, '#8a7a60');
    // the main pad: a heavy lifter leaving on its column of fire, steam rolling off the pad
    K.disc(g, 184, hy + 38, 66, '#4a4038', 12); K.disc(g, 184, hy + 36, 54, '#6a5a4c', 9);
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; K.glow(g, 184 + Math.cos(a) * 60, hy + 37 + Math.sin(a) * 10.5, 4, 'rgba(255,120,80,A)', 0.9); }
    for (let i = 0; i < 7; i++) K.billow(g, r, 184, hy + 36 - i * 5, 150 - i * 16, 18, '#fff4e0', 0.6 - i * 0.05, 8);
    for (const d of [-1, 1]) K.rocket(g, r, 184 + d * 12, 88, 56, -Math.PI / 2, { col: '#d8d0c0', fin: '#8a3a2a', flame: 40 });
    K.rocket(g, r, 184, 72, 92, -Math.PI / 2, { col: '#f4f0e8', fin: '#c04030', flame: 56 }); K.glow(g, 184, 128, 60, 'rgba(255,210,130,A)', 0.7);
    K.people(g, r, 70, hy + 50, 3, 13, '#2a1c14'); K.rocks(g, r, 6, hy + 30, H, '#5a3420', '#ffe9a8');
  },
  'Space Port Colony': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 110, starY: 0.6 }); gasWorld(g, r, 86, 50, 64, ['#c89a70', '#ecd8b8', '#a86a48', '#f0e0c4', '#b8805a'], { light: [0.9, -0.4], tilt: 0.12, bow: 0.28, spot: 1, atm: '#ffd8a8' });
    K.ridge(g, r, 0.6, 16, '#8aa0b4', { lit: '#ffffff', rough: 1.6, rim: 'rgba(255,255,255,0.5)', depth: 40 }); const hy = K.ridge(g, r, 0.7, 4, '#b8c8d4', { lit: '#ffffff', rough: 0.4, rim: 'rgba(255,255,255,0.6)', depth: 60 }) && 126;
    for (let i = 0; i < 7; i++) K.line(g, [[r() * W, 130 + r() * 44], [r() * W, 130 + r() * 44]], 'rgba(120,80,60,0.3)', 0.8);        // the moon's ice cracks
    // the colony's port: a raised landing ring with a freighter settling onto it, hab drums and a tall beacon
    K.disc(g, 200, 150, 66, '#5a6474', 13); K.disc(g, 200, 147, 62, '#8894a6', 12); g.strokeStyle = 'rgba(255,200,90,0.9)'; g.lineWidth = 1.4; g.setLineDash([5, 4]); g.beginPath(); g.ellipse(200, 147, 46, 8.5, 0, 0, 7); g.stroke(); g.setLineDash([]);
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; K.glow(g, 200 + Math.cos(a) * 60, 147 + Math.sin(a) * 11.5, 4, 'rgba(120,220,255,A)', 0.95); }
    K.glow(g, 200, 140, 50, 'rgba(255,200,130,A)', 0.55); K.billow(g, r, 200, 144, 90, 8, '#ffffff', 0.35, 8);
    K.rocket(g, r, 200, 84, 84, -Math.PI / 2, { col: '#eef0f4', fin: '#c84030', flame: 22 });
    K.hab(g, 276, 140, 50, 13, '#c8d0dc'); K.hab(g, 292, 124, 34, 10, '#b0bac8'); K.mast(g, 112, 142, 58, '#8a94a8', { beacon: '120,220,255' }); K.figure(g, 132, 170, 20, '#e8e4dc', { arm: true });
  },
  'Space Station': (g, r) => {
    K.backdrop(g, r, 'space', { stars: 120 }); K.planet(g, r, 250, 330, 230, 'mars', { light: [-0.7, -0.7] });
    // a modular station: pressurised cans along a truss, two pairs of big solar wings, radiators, a docked ship
    g.save(); g.translate(178, 82); g.rotate(-0.16);
    g.fillStyle = '#6a7080'; g.fillRect(-120, -2, 240, 4); g.strokeStyle = 'rgba(200,210,230,0.5)'; g.lineWidth = 0.5; for (let x = -120; x < 120; x += 8) { g.beginPath(); g.moveTo(x, -2); g.lineTo(x + 8, 2); g.stroke(); }
    for (const x of [-104, -78, 78, 104]) for (const d of [-1, 1]) { K.poly(g, [[x - 10, d * 6], [x + 10, d * 6], [x + 10, d * 46], [x - 10, d * 46]], K.lin(g, 0, d * 6, 0, d * 46, [[0, '#3a62c0'], [1, '#14245a']]), 'rgba(170,200,255,0.6)', 0.5); for (let k = 1; k < 5; k++) K.line(g, [[x - 10, d * (6 + k * 8)], [x + 10, d * (6 + k * 8)]], 'rgba(170,200,255,0.35)', 0.4); }
    for (const d of [-1, 1]) K.poly(g, [[-46, d * 4], [-34, d * 4], [-34, d * 28], [-46, d * 28]], 'rgba(230,236,244,0.85)');
    const can = (x, y, w, h, c) => { g.fillStyle = K.lin(g, 0, y - h / 2, 0, y + h / 2, [[0, K.mix(c, '#ffffff', 0.5)], [0.5, c], [1, K.mix(c, '#000000', 0.6)]]); g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, Math.min(w, h) * 0.3); g.fill(); };
    can(0, 0, 54, 20, '#d0d4dc'); can(0, -24, 16, 30, '#c0c6d0'); can(0, 24, 16, 30, '#c0c6d0'); can(38, 0, 26, 14, '#e0c890'); can(-36, 0, 22, 14, '#b8bcc8'); K.disc(g, 0, -42, 9, '#d8dce6', 6);
    g.fillStyle = 'rgba(255,214,150,0.95)'; for (let i = 0; i < 7; i++) g.fillRect(-21 + i * 6.4, -2, 3.6, 2.6); K.glow(g, 0, 0, 40, 'rgba(255,214,150,A)', 0.25);
    g.restore(); K.shuttle(g, 190, 128, 40, -1.73, '#eef0f4'); K.ship(g, r, 74, 150, 30, { rad: false });
  },
  'Special Design': (g, r) => {
    g.fillStyle = K.lin(g, 0, 0, 0, H, [[0, '#0a1c3c'], [1, '#1a4274']]); g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(120,190,255,0.14)'; g.lineWidth = 0.5; for (let x = 0; x < W; x += 15) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 15) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    // a one-off design floating over the drafting table: a wireframe habitat tower with its dimension lines
    K.poly(g, [[90, 172], [116, 146], [244, 146], [270, 172]], K.lin(g, 0, 146, 0, 172, [[0, '#4a70a8'], [1, '#0c1a30']])); K.glow(g, 180, 146, 100, 'rgba(120,220,255,A)', 0.5);
    g.fillStyle = K.lin(g, 0, 20, 0, 146, [[0, 'rgba(120,220,255,0)'], [1, 'rgba(120,220,255,0.26)']]); K.poly(g, [[120, 146], [146, 20], [214, 20], [240, 146]], g.fillStyle);
    const c = 'rgba(170,240,255,0.95)', wire = (pts, lw = 1) => K.line(g, pts, c, lw);
    for (const [y, w] of [[134, 52], [106, 40], [78, 40], [52, 27]]) { g.fillStyle = 'rgba(120,220,255,0.1)'; g.strokeStyle = c; g.lineWidth = 1.2; g.beginPath(); g.ellipse(180, y, w, w * 0.22, 0, 0, 7); g.fill(); g.stroke(); }
    for (const d of [-1, 0.35, -0.35, 1]) wire([[180 + d * 52, 134], [180 + d * 40, 106], [180 + d * 40, 78], [180 + d * 27, 52], [180, 22]], 1.1);
    g.strokeStyle = 'rgba(255,200,110,0.95)'; g.lineWidth = 1.8; g.beginPath(); g.ellipse(180, 78, 64, 13, -0.2, 0, 7); g.stroke(); K.disc(g, 242, 66, 3.5, '#ffe0a0'); K.glow(g, 242, 66, 12, 'rgba(255,210,130,A)', 0.9);   // the special part, in amber
    wire([[256, 134], [268, 134]], 0.6); wire([[256, 22], [268, 22]], 0.6); wire([[262, 22], [262, 134]], 0.6); K.sparks(g, r, 180, 90, 76, 30, '170,235,255');
    K.screen(g, r, 24, 36, 54, 36, 'chart', '120,220,255'); K.screen(g, r, 284, 60, 50, 32, 'lines', '255,190,110');
    K.people(g, r, 76, 178, 1, 60, '#0a1424'); K.people(g, r, 302, 179, 2, 56, '#0a1424', 0.5);
  },
  'Spin-off Department': (g, r) => {
    K.sky(g, [[0, '#1a1438'], [0.55, '#5a3a7a'], [1, '#e89ab0']], 0.7, '#ffc0d0'); K.stars(g, r, 40, 0.7, 0.4); const hy = K.ground(g, r, 0.8, '#3a2a40', { lit: '#ffc0d0', air: '#7a5a8a' });
    for (let i = 0; i < 12; i++) K.tower(g, r, 14 + i * 30 + r() * 8, hy + 4, 10 + r() * 6, 12 + r() * 24, { col: '#2a2440', lit: '#ffb0c8', dens: 0.35 });
    // the parent tower and, joined by a skybridge, its bright new offshoot still wearing a crane
    K.tower(g, r, 104, hy + 8, 44, 122, { col: '#343a5c', lit: '#ffb0c8', spire: 12, dens: 0.55 }); K.glow(g, 126, 12, 10, 'rgba(255,90,80,A)', 0.9);
    g.fillStyle = K.lin(g, 0, 78, 0, 86, [[0, '#c8d0e8'], [1, '#4a5070']]); g.fillRect(148, 78, 62, 7); g.fillStyle = 'rgba(160,240,255,0.9)'; for (let x = 151; x < 208; x += 5) g.fillRect(x, 80, 3, 2.4);
    K.tower(g, r, 208, hy + 8, 34, 82, { col: '#3a5a78', lit: '#c0f8ff', win: '170,245,255', round: true, dens: 0.75 }); K.glow(g, 225, 90, 70, 'rgba(120,230,255,A)', 0.3);
    K.crane(g, 250, 60, 34, -30, '#e0b040'); K.line(g, [[250, 60], [250, hy + 8]], '#e0b040', 1.6);
    K.dome(g, 180, hy + 10, 150, { h: 0.86, tint: '#e8d0ff' }); K.train(g, 0, W, hy + 12, 40, 56); K.people(g, r, 138, hy + 34, 2, 17, '#140e1c', 0.7); K.people(g, r, 218, hy + 34, 3, 17, '#140e1c', 0.7);
  },
  'Standard Technology': (g, r) => {
    g.fillStyle = K.lin(g, 0, 0, 0, H, [[0, '#101820'], [0.6, '#2a3a44'], [1, '#18222a']]); g.fillRect(0, 0, W, H); floor(g, 120, '#34444e', 180, 'rgba(160,230,255,0.12)');
    K.glow(g, 180, 96, 110, 'rgba(190,235,255,A)', 0.5); for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(230,248,255,0.9)'; g.fillRect(150 + (i - 1.5) * 4 - 20 * (i - 1.5) * (i + 1) * 0.2, 8 + i * 18, 60 - i * 12, 1.6); }
    // a hall of identical modules: the same hab unit over and over, shrinking down two long racks to the door
    for (const d of [-1, 1]) for (let i = 4; i >= 0; i--) { const s = 1 / (1 + i * 0.75), x = 180 + d * 150 * s, y = 112 + 46 * s, w = 80 * s, h = 60 * s;
      g.fillStyle = K.lin(g, 0, y - h, 0, y, [[0, K.mix('#e8ecf0', '#203040', i * 0.14)], [0.55, K.mix('#a8b4c0', '#203040', i * 0.14)], [1, K.mix('#3a4652', '#101820', i * 0.14)]]); g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, h * 0.3); g.fill();
      g.fillStyle = `rgba(255,170,60,${0.95 - i * 0.12})`; g.fillRect(x - w / 2, y - h * 0.3, w, h * 0.07); K.disc(g, x - d * w * 0.12, y - h * 0.62, h * 0.14, `rgba(140,225,255,${0.9 - i * 0.12})`); g.fillStyle = '#20262e'; g.fillRect(x - w * 0.36, y, w * 0.08, h * 0.1); g.fillRect(x + w * 0.28, y, w * 0.08, h * 0.1); }
    g.fillStyle = 'rgba(210,245,255,0.85)'; g.beginPath(); g.roundRect(166, 92, 28, 30, 5); g.fill();
    arm(g, [[180, 0], [176, 30], [200, 46], [190, 64]], '#e0e4ea', 4); K.glow(g, 190, 66, 8, 'rgba(120,220,255,A)', 0.9);
    K.figure(g, 152, 170, 40, '#e8e4dc'); K.screen(g, r, 164, 134, 22, 14, 'lines', '120,230,255');
  },
  'Steelworks': (g, r) => {
    g.fillStyle = K.lin(g, 0, 0, 0, H, [[0, '#1c1218'], [0.65, '#5a3024'], [1, '#24120e']]); g.fillRect(0, 0, W, H); floor(g, 138, '#5a3a2c', 180, 'rgba(255,190,110,0.12)');
    for (let i = 0; i < 6; i++) { K.line(g, [[i * 72, 0], [i * 72 + 36, 30], [i * 72 + 72, 0]], '#2a2228', 3); } g.fillStyle = '#2a2228'; g.fillRect(0, 30, W, 4);
    for (const x of [60, 290]) { g.fillStyle = K.lin(g, 0, 34, 0, 138, [[0, 'rgba(255,200,140,0.22)'], [1, 'rgba(255,200,140,0)']]); K.poly(g, [[x - 10, 34], [x + 10, 34], [x + 34, 138], [x - 34, 138]], g.fillStyle); }
    // the electric arc furnace: three electrodes striking blue-white arcs into a pot of white-hot steel
    K.glow(g, 154, 84, 170, 'rgba(255,150,60,A)', 0.45);
    K.disc(g, 154, 140, 62, 'rgba(0,0,0,0.4)', 7); g.fillStyle = K.lin(g, 98, 0, 210, 0, [[0, '#c89878'], [0.35, '#6a5248'], [1, '#1a1416']]); g.beginPath(); g.moveTo(98, 86); g.bezierCurveTo(98, 112, 104, 132, 116, 140); g.quadraticCurveTo(154, 148, 192, 140); g.bezierCurveTo(204, 132, 210, 112, 210, 86); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(16,10,12,0.5)'; g.lineWidth = 3; for (const [y, k] of [[104, 54], [124, 46]]) { g.beginPath(); g.ellipse(154, y, k, 7, 0, 0.1, Math.PI - 0.1); g.stroke(); }
    K.disc(g, 154, 86, 56, '#3a2c2a', 10); K.disc(g, 154, 86.5, 51, '#ffe9a8', 8); K.disc(g, 150, 85.5, 32, '#fffbe8', 4.6); K.glow(g, 154, 84, 100, 'rgba(255,170,70,A)', 0.8);
    for (const x of [134, 154, 174]) { g.fillStyle = K.lin(g, x - 5, 0, x + 5, 0, [[0, '#b0b0bc'], [1, '#2a2a34']]); g.fillRect(x - 5, 30, 10, 40); K.lightning(g, r, x, 70, 84, '170,220,255'); }
    K.sparks(g, r, 154, 70, 80, 70, '255,220,150'); K.billow(g, r, 154, 40, 90, 20, '#8a6a58', 0.3, 6);
    // the rolling line: a glowing slab running out over the rollers
    g.fillStyle = '#2a2428'; g.fillRect(206, 150, 154, 8); for (let x = 212; x < W; x += 12) K.disc(g, x, 150, 4, '#7a6a68', 4);
    g.fillStyle = K.lin(g, 220, 0, 340, 0, [[0, '#fff4c0'], [0.5, '#ff9a30'], [1, '#c83a10']]); g.fillRect(222, 139, 116, 8); K.glow(g, 280, 144, 80, 'rgba(255,140,50,A)', 0.6);
    K.figure(g, 70, 170, 40, '#8a7a70', { visor: '#ffb040', arm: true }); K.block(g, r, 8, 150, 34, 30, '#3a3038', { win: 0.5, winCol: '255,170,90' });
  },
  'Stormcraft Incorporated': (g, r) => {
    K.sky(g, [[0, '#2a1a30'], [0.35, '#8a5a4a'], [0.7, '#e0b080'], [1, '#6a4a50']], 0, null);
    // inside a gas giant's storm belt: towering cloud walls, lightning, and the company's storm-riding harvester
    for (const [y, c, a] of [[40, '#3a2438', 0.75], [150, '#f4e0c0', 0.6], [176, '#5a3a48', 0.8]]) for (let i = 0; i < 6; i++) K.billow(g, r, i * 72 + r() * 30, y + (r() - 0.5) * 16, 110, 40, c, a, 7);
    K.billow(g, r, 60, 96, 90, 80, '#4a2c40', 0.7, 9); K.billow(g, r, 320, 90, 80, 90, '#f0d0a0', 0.5, 9);
    K.lightning(g, r, 70, 50, 150, '255,240,200'); K.lightning(g, r, 300, 30, 110, '220,210,255'); K.glow(g, 70, 90, 80, 'rgba(255,230,180,A)', 0.3);
    K.blimp(g, 190, 78, 150, '#d8c8b0'); g.fillStyle = '#b04a30'; g.beginPath(); g.ellipse(190, 78, 75, 25, 0, -0.5, 0.5); g.fill(); g.beginPath(); g.ellipse(190, 78, 75, 25, 0, Math.PI - 0.35, Math.PI + 0.35); g.fill();
    for (const d of [-1, 1]) { K.line(g, [[190 + d * 30, 100], [190 + d * 56, 128]], '#4a4048', 1.2); K.disc(g, 190 + d * 58, 132, 8, '#6a6470', 5); K.glow(g, 190 + d * 58, 136, 14, 'rgba(120,220,255,A)', 0.9); }   // the intake pods under the hull
    K.line(g, [[190, 114], [190, 150]], '#4a4048', 1); K.glow(g, 190, 152, 12, 'rgba(255,200,120,A)', 0.9); K.blimp(g, 300, 142, 40, '#c8b8a0'); K.blimp(g, 64, 140, 30, '#c8b8a0');
    K.rain(g, r, 70, '255,230,200', 0.5, 10);
  },
  'Strip Mine': (g, r) => {
    K.sky(g, [[0, '#8a6a4a'], [0.5, '#d8a868'], [1, '#f4d8a0']], 0.34, '#ffe8c0'); K.ridge(g, r, 0.3, 10, '#a8683c', { lit: '#ffe0b0', rough: 0.8, depth: 30 });
    g.fillStyle = K.lin(g, 0, 50, 0, H, [[0, '#b06a3c'], [1, '#7a4026']]); g.fillRect(0, 56, W, H);
    // the pit from its rim: terraces stepping down in rings, each bench lit on the far wall and shadowed on the near
    for (let i = 0; i < 6; i++) { const rx = 168 - i * 25, ry = 56 - i * 8.5, cy = 112 + i * 5;
      g.fillStyle = K.lin(g, 180 - rx, 0, 180 + rx, 0, [[0, K.mix('#5a2c1c', '#000000', i * 0.08)], [0.5, K.mix('#9a5430', '#000000', i * 0.07)], [1, K.mix('#e09a5a', '#603020', i * 0.1)]]); g.beginPath(); g.ellipse(180, cy, rx, ry, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,220,170,0.3)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(180, cy, rx, ry, 0, Math.PI, 7); g.stroke(); }
    K.disc(g, 180, 140, 40, '#3a5a6a', 12); K.disc(g, 174, 138, 22, 'rgba(160,210,230,0.4)', 5);                 // seep water in the bottom
    K.digger(g, 238, 112, 34, 204, 122, '#e0a820'); K.digger(g, 112, 136, 24, 138, 142, '#e0a820'); K.billow(g, r, 206, 118, 30, 12, '#f0c890', 0.45);
    for (const [x, y, s] of [[92, 100, 13], [270, 136, 16], [160, 84, 9]]) K.rover(g, x, y, s, '#d8b040', { dish: false });
    K.headframe(g, 300, 60, 26, '#4a3a30'); K.stack(g, r, 60, 58, 8, 26, '#4a4038', '#e8d8c0', 14, 0.35); K.block(g, r, 30, 60, 26, 12, '#5a5048', { win: 0.5 });
  },
  'Sub-zero Salt Fish': (g, r) => {
    g.fillStyle = K.lin(g, 0, 0, 0, H, [[0, '#9ad0e8'], [0.3, '#1c4a7a'], [1, '#040c24']]); g.fillRect(0, 0, W, H);
    // under the ice: a pale ceiling of floes with one bright hole, salt crystals drifting, and a silver ice-fish
    K.poly(g, [[110, 0], [150, 0], [240, H], [60, H]], 'rgba(200,240,255,0.12)'); K.glow(g, 130, 0, 80, 'rgba(230,250,255,A)', 0.8);
    for (let i = 0; i < 9; i++) { const x = i * 44 - 10 + r() * 10; if (i === 3) continue; K.poly(g, [[x, 0], [x + 40, 0], [x + 36, 12 + r() * 14], [x + 20, 22 + r() * 16], [x + 4, 10 + r() * 12]], K.lin(g, 0, 0, 0, 40, [[0, '#f4fcff'], [1, '#6aa8d0']]), 'rgba(255,255,255,0.6)', 0.6); }
    K.ridge(g, r, 0.94, 8, '#0a2038', { rough: 1.4, lit: '#4a8ab0' });
    for (let i = 0; i < 7; i++) K.fish(g, 30 + r() * 300, 60 + r() * 90, 12 + r() * 8, '#7aa0c0', { dir: -1 });
    K.fish(g, 184, 100, 150, '#86b4d6'); K.glow(g, 196, 90, 70, 'rgba(220,245,255,A)', 0.25);
    g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 0.8; for (let j = 0; j < 3; j++) for (let i = 0; i < 5 - j; i++) { g.beginPath(); g.arc(148 + i * 10 + j * 5, 92 + j * 7, 5.5, -1.1, 1.1); g.stroke(); }                    // scales
    for (let i = 0; i < 6; i++) K.disc(g, 262 + r() * 10, 90 - i * 9 - r() * 4, 1 + r() * 1.6, 'rgba(230,250,255,0.5)');
    for (let i = 0; i < 40; i++) { const x = r() * W, y = 20 + r() * 150, s = 0.8 + r() * 1.8; K.poly(g, [[x, y - s], [x + s, y], [x, y + s], [x - s, y]], `rgba(240,250,255,${0.3 + r() * 0.6})`); }
  },
  'Subterranean Reservoir': (g, r) => {
    K.backdrop(g, r, 'mars'); g.fillStyle = K.lin(g, 0, 40, 0, H, [[0, '#8a4a30'], [0.3, '#5a2c20'], [1, '#1c1014']]); g.fillRect(0, 44, W, H);     // a cutaway: sky and surface above, rock below
    K.line(g, [[0, 44], [120, 42], [240, 45], [W, 43]], 'rgba(255,210,160,0.7)', 1.5, true); for (let i = 1; i < 4; i++) K.line(g, [[0, 44 + i * 13], [140, 46 + i * 12], [W, 42 + i * 14]], 'rgba(0,0,0,0.22)', 3, true);
    // the cavern and its lake, the drill string breaking through the roof, water rushing up the bore
    K.blob(g, r, 180, 128, 140, 40, '#0c1826', 0.16, 14); g.save(); g.beginPath(); g.ellipse(180, 128, 138, 40, 0, 0, 7); g.clip();
    K.water(g, r, 126, H, '#1a6aa8', { sky: '#7fd8ff', lx: 180, glint: '190,240,255', n: 60, all: true }); K.glow(g, 180, 126, 120, 'rgba(90,200,255,A)', 0.4);
    for (let i = 0; i < 12; i++) { const x = 50 + i * 24 + r() * 8; K.poly(g, [[x - 5, 86], [x + 5, 86], [x, 96 + r() * 16]], '#3a2420'); } g.restore();
    K.beam(g, 180, 124, 180, 30, '140,220,255', 4, 0.8); K.line(g, [[180, 20], [180, 122]], '#c8ccd4', 1.6); K.blast(g, r, 180, 124, 10, '170,230,255');
    K.billow(g, r, 180, 20, 34, 30, '#d8f0ff', 0.7, 8); for (let i = 0; i < 30; i++) K.disc(g, 180 + (r() - 0.5) * 50, 8 + r() * 36, 0.6 + r() * 1.4, 'rgba(210,240,255,0.8)');   // the geyser at the surface
    K.headframe(g, 180, 44, 26, '#3a3038'); K.rover(g, 122, 44, 20, '#d8dce0'); K.figure(g, 232, 44, 14, '#e8e4dc', { dir: -1, arm: true }); K.dome(g, 300, 44, 20);
  },
  'Supplier': (g, r) => {
    K.sky(g, [[0, '#3a4a6a'], [0.5, '#c0a890'], [1, '#ffe8b0']], 0.6, '#fff0c8'); K.sun(g, 60, 92, 6, '255,236,190'); K.mesa(g, r, 300, 112, 110, 30, '#8a5a48', '#ffe0b0');
    const hy = K.ground(g, r, 0.62, '#8a5236', { lit: '#ffe8b8', air: '#c8a888' });
    // the supplier's convoy: pylons already strung to the horizon, a crawler hauling girders and a generator
    for (let i = 0; i < 5; i++) { const s = 1 / (1 + i * 0.7), x = 322 - 240 * (1 - s), b = hy + 6 + 40 * s; K.mast(g, x, b, 104 * s, '#5a5f6a', { arms: true, beacon: '255,220,120' }); }
    for (const k of [0.72, 0.86]) for (const d of [-0.2, 0.2]) K.line(g, [0, 1, 2, 3, 4].map((i) => { const q = 1 / (1 + i * 0.7); return [322 - 240 * (1 - q) + d * 104 * q, hy + 6 + 40 * q - 104 * q * k]; }), 'rgba(30,30,40,0.7)', 0.6);
    g.save(); g.translate(170, hy + 62);
    K.disc(g, -6, 1, 96, 'rgba(0,0,0,0.3)', 5); for (const x of [-78, -8]) { g.fillStyle = '#22232a'; g.beginPath(); g.roundRect(x, -15, 66, 16, 8); g.fill(); for (let i = 0; i < 4; i++) { K.disc(g, x + 9 + i * 16, -7, 5.4, '#6a6e78'); K.disc(g, x + 9 + i * 16, -7, 2.2, '#22232a'); } }
    g.fillStyle = K.lin(g, 0, -24, 0, -12, [[0, '#8a8f9a'], [1, '#3a3e48']]); g.fillRect(-84, -22, 150, 9);
    for (let i = 0; i < 4; i++) { g.fillStyle = K.lin(g, 0, -46 + i * 6, 0, -40 + i * 6, [[0, '#e8eef4'], [1, '#6a7480']]); g.fillRect(-80 + i * 3, -46 + i * 6, 88 - i * 4, 4.5); }     // the steel
    g.fillStyle = K.lin(g, 0, -62, 0, -22, [[0, '#ffe07a'], [0.45, '#e8b030'], [1, '#8a6410']]); g.beginPath(); g.moveTo(30, -22); g.lineTo(30, -56); g.quadraticCurveTo(30, -62, 36, -62); g.lineTo(56, -62); g.quadraticCurveTo(62, -62, 66, -56); g.lineTo(74, -40); g.quadraticCurveTo(78, -36, 78, -30); g.lineTo(78, -22); g.closePath(); g.fill();
    g.fillStyle = K.lin(g, 0, -58, 0, -42, [[0, '#d0f0ff'], [1, '#5aa0c8']]); g.beginPath(); g.moveTo(44, -42); g.lineTo(44, -57); g.lineTo(58, -57); g.lineTo(68, -42); g.closePath(); g.fill(); K.line(g, [[48, -45], [55, -55]], 'rgba(255,255,255,0.7)', 1.4);
    g.fillStyle = '#3a3e48'; g.fillRect(30, -34, 48, 2.5); K.glow(g, 78, -28, 9, 'rgba(255,240,190,A)', 0.95); K.disc(g, 77, -28, 2, '#fff8d8'); g.fillStyle = '#5a5e68'; g.fillRect(34, -70, 2, 9); K.glow(g, 35, -71, 5, 'rgba(255,170,60,A)', 0.9);
    K.tank(g, 12, -22, 16, 22, '#c8ccd4', { mark: '#e0a020' }); K.glow(g, 20, -40, 12, 'rgba(120,220,255,A)', 0.8); g.restore();
    K.figure(g, 74, hy + 60, 30, '#e8e4dc', { arm: true }); K.rocks(g, r, 10, hy + 10, H);
  },
  'Supply Drop': (g, r) => {
    K.sky(g, [[0, '#4a3038'], [0.5, '#b87858'], [1, '#f6cf98']], 0.7, '#ffe0b0'); K.clouds(g, r, 60, 3, '#ffe0c0', 0.25); const hy = K.ground(g, r, 0.74, '#8a4a30', { lit: '#ffd8a8' });
    // cargo pods coming down under striped canopies, retro-rockets flaring; the first already open on the ground
    const drop = (x, y, s) => { const n = 6; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#f4f0e8' : '#e0602a'; g.beginPath(); g.moveTo(x, y - s * 0.55); g.ellipse(x, y, s, s * 0.62, 0, Math.PI + i * Math.PI / n, Math.PI + (i + 1) * Math.PI / n); g.closePath(); g.fill(); }
      g.fillStyle = K.lin(g, x - s, 0, x + s, 0, [[0, 'rgba(255,240,210,0.25)'], [1, 'rgba(0,0,0,0.4)']]); g.beginPath(); g.ellipse(x, y, s, s * 0.62, 0, Math.PI, 0); g.fill(); K.disc(g, x, y, s, 'rgba(60,20,10,0.5)', s * 0.12);
      for (let i = 0; i <= 4; i++) K.line(g, [[x - s + i * s / 2, y], [x, y + s * 1.25]], 'rgba(40,30,30,0.6)', 0.5);
      g.fillStyle = K.lin(g, x - s * 0.3, 0, x + s * 0.3, 0, [[0, '#f0f2f6'], [1, '#585e6e']]); g.beginPath(); g.roundRect(x - s * 0.3, y + s * 1.25, s * 0.6, s * 0.5, s * 0.1); g.fill(); g.fillStyle = '#e0a020'; g.fillRect(x - s * 0.3, y + s * 1.45, s * 0.6, s * 0.08); };
    drop(92, 44, 18); drop(288, 62, 24); drop(182, 54, 48);
    for (const d of [-1, 1]) { K.glow(g, 182 + d * 10, 142, 12, 'rgba(255,190,100,A)', 0.9); K.poly(g, [[182 + d * 7, 138], [182 + d * 12, 156], [182 + d * 15, 138]], 'rgba(255,230,160,0.8)'); }
    K.billow(g, r, 182, hy + 30, 110, 12, '#f0c8a0', 0.5, 9);
    g.fillStyle = K.lin(g, 0, hy + 10, 0, hy + 30, [[0, '#e8eaee'], [1, '#585e6e']]); g.beginPath(); g.roundRect(60, hy + 12, 30, 20, 4); g.fill(); K.blob(g, r, 104, hy + 32, 20, 4, 'rgba(240,236,228,0.8)');
    crates(g, 40, hy + 24, 2, 10, 9, ['#70a050', '#8a90a0']); K.figure(g, 110, hy + 36, 22, '#e8e4dc', { arm: true }); K.figure(g, 262, hy + 40, 24, '#e8a040', { dir: -1, arm: true }); K.rover(g, 300, hy + 30, 22); K.rocks(g, r, 8, hy + 14, H);
  },
};
