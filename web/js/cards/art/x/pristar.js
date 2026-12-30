// Pristar -- the corporation that keeps Mars as it was: a valley of great red buttes standing untouched in the first
// light, their shadows long on the plain; the only works are one warden, a boundary beacon and a low glass lodge.
import * as K from '../kit.js';
const { W, H } = K;

// a butte at x on base: a talus skirt and a sheer cliff with a broken top, half width w, height h; lit from the left
function butte(g, r, x, base, w, h, c, lit, fade = 0) {
  const sh = (k) => K.lin(g, x - w * k, 0, x + w * k, 0, [[0, K.mix(c, lit, 0.55)], [0.42, c], [0.5, K.mix(c, '#1c0c18', 0.45 - fade * 0.3)], [1, K.mix(c, '#1c0c18', 0.6 - fade * 0.4)]]);
  K.poly(g, [[x + w * 0.4, base - 1], [x + w * 5.5 + h * 0.5, base + 3], [x + w * 5.5 + h * 0.5, base + 7], [x - w * 0.4, base + 4]], `rgba(50,16,30,${0.3 - fade * 0.2})`);   // its shadow
  K.poly(g, [[x - w * 1.05, base + 2], [x - w * 0.42, base - h * 0.4], [x + w * 0.42, base - h * 0.4], [x + w * 1.15, base + 2]], sh(1.1));
  const pts = [[x - w * 0.42, base - h * 0.38]]; let xx = x - w * 0.4;
  for (let i = 0; i < 5; i++) { const yy = base - h * (0.84 + r() * 0.16), nx = xx + w * (0.1 + r() * 0.12); pts.push([xx, yy], [nx, yy + r() * 2]); xx = nx + r() * 1.5; }
  pts.push([x + w * 0.42, base - h * (0.8 + r() * 0.1)], [x + w * 0.44, base - h * 0.38]); K.poly(g, pts, sh(0.44));
  for (let i = 0; i < 7; i++) { const cx = x - w * 0.36 + r() * w * 0.74; K.line(g, [[cx, base - h * (0.78 - r() * 0.1)], [cx + r() * 2 - 1, base - h * (0.42 + r() * 0.1)]], `rgba(40,12,20,${0.28 - fade * 0.15})`, 0.5 + r() * 0.8); }
  for (const k of [0.52, 0.66]) K.line(g, [[x - w * 0.42, base - h * k], [x + w * 0.43, base - h * k + r() * 2]], K.rgba(lit, 0.22), 0.8 + r());
}

export default (g, r) => {
  K.sky(g, [[0, '#2c2444'], [0.35, '#8a5470'], [0.62, '#f09a6c'], [0.78, '#ffe0a8'], [1, '#ffe8c0']], 0.7, '#ffe6b8');
  K.stars(g, r, 30, 0.6, 0.28); K.clouds(g, r, 58, 3, '#ffc0a0', 0.3);
  K.ridge(g, r, 0.66, 10, '#c88468', { lit: '#ffe0b0', rough: 0.6, depth: 26 });
  butte(g, r, 38, 124, 26, 30, '#c07a5c', '#ffe0b0', 0.8); butte(g, r, 318, 124, 20, 44, '#b87458', '#ffe0b0', 0.8); butte(g, r, 276, 124, 7, 50, '#b87458', '#ffe0b0', 0.8);
  K.haze(g, 80, 128, '#ffd8a8', 0.5); K.sun(g, 88, 108, 6, '255,240,200');
  const hy = K.ground(g, r, 0.7, '#9a4a2c', { far: false, lit: '#ffc890' });
  for (let i = 0; i < 9; i++) K.line(g, [[-10, 134 + i * 5.5], [120 + r() * 60, 131 + i * 5.2 + r() * 3], [370, 135 + i * 5.5]], i % 2 ? 'rgba(255,200,140,0.14)' : 'rgba(60,20,20,0.14)', 1 + i * 0.25, true);   // wind ripples
  butte(g, r, 126, 136, 15, 70, '#a04a30', '#ffd098', 0.2); butte(g, r, 250, 140, 22, 58, '#98442c', '#ffd098', 0.1);
  butte(g, r, 186, 146, 46, 114, '#a8492c', '#ffd49a');
  K.glow(g, 88, 108, 150, 'rgba(255,214,150,A)', 0.3);
  K.rocks(g, r, 14, hy + 22, H, '#5a2a1e', '#ffc090');
  // the lodge far off, the beacon, and the warden looking up at the rock
  K.hab(g, 286, 158, 26, 6, '#d8d0c8', { win: 'rgba(160,255,200,0.95)' }); K.dome(g, 320, 158, 7, { tint: '#d8fff0', lit: 'rgba(160,255,200,A)' });
  K.line(g, [[122, 174], [122, 150]], '#d8dce4', 1.2); K.glow(g, 122, 149, 9, 'rgba(140,255,190,A)', 1); K.disc(g, 122, 149, 1.6, '#eafff4');
  K.figure(g, 98, 174, 30, '#e8e2d8', { visor: '#ffc060', dir: 1 });
};
