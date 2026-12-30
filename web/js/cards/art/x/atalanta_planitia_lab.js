// Atalanta Planitia Lab -- an armoured research station down on Venus's lowland plain: a squat shielded dome with
// slit windows, radiator fins glowing red, a lidar beam probing the murk, lava creeping across the basalt.
import * as K from '../kit.js';
const { H } = K;

export default (g, r) => {
  K.sky(g, [[0, '#2a1008'], [0.4, '#8a3410'], [0.66, '#e88a30'], [1, '#ffc468']], 0.66, '#ff9040');
  for (let i = 0; i < 6; i++) K.billow(g, r, i * 70 + r() * 30, 22 + r() * 20, 130, 30, i % 2 ? '#3a160c' : '#7a3010', 0.6, 7);         // the cloud ceiling
  K.ridge(g, r, 0.6, 20, '#5a2412', { lit: '#ff9040', rough: 1.3, depth: 40 });
  K.poly(g, [[14, 122], [52, 82], [68, 82], [112, 122]], K.lin(g, 14, 0, 112, 0, [[0, '#6a2a14'], [0.5, '#3a160c'], [1, '#7a3414']])); for (let i = 0; i < 5; i++) K.billow(g, r, 60 + i * 7, 72 - i * 9, 16 + i * 6, 10, '#5a2410', 0.5, 4);
  K.glow(g, 60, 82, 30, 'rgba(255,150,60,A)', 0.9); K.line(g, [[60, 82], [57, 94], [64, 106], [58, 122]], 'rgba(255,200,100,0.95)', 1.4, true);   // a far volcano, running
  const hy = K.ground(g, r, 0.7, '#2c1410', { far: false, lit: '#ff8a40', amp2: 3 });
  for (let i = 0; i < 7; i++) {                                         // lava in the cracks of the plain
    const y = hy + 12 + i * 7, x = r() * 300, p = [[x, y], [x + 30, y + 3 * (r() - 0.5) * 4], [x + 64, y + 2], [x + 96 + r() * 30, y + 5 * (r() - 0.5)]];
    K.line(g, p, 'rgba(255,110,30,0.25)', 5 + i, true); K.line(g, p, 'rgba(255,220,120,0.9)', 0.8 + i * 0.2, true);
  }
  K.glow(g, 180, hy - 16, 120, 'rgba(255,190,100,A)', 0.45);
  g.save(); g.translate(180, hy + 18); g.scale(1.28, 1.28); g.translate(-180, -hy - 18);
  // the station: wing modules, the shielded dome on its skirt, slit windows lit teal
  K.hab(g, 92, hy + 16, 62, 18, '#8a7466', { win: 'rgba(120,255,230,0.95)' }); K.hab(g, 208, hy + 16, 66, 18, '#8a7466', { win: 'rgba(120,255,230,0.95)' });
  K.poly(g, [[134, hy + 18], [142, hy + 2], [218, hy + 2], [226, hy + 18]], K.lin(g, 134, 0, 226, 0, [[0, '#c8a080'], [0.4, '#6a5448'], [1, '#221814']]));
  g.beginPath(); g.ellipse(180, hy + 2, 38, 40, 0, Math.PI, 0); g.closePath(); g.fillStyle = K.rad(g, 162, hy - 26, 2, 180, hy - 6, 44, [[0, '#f0c8a0'], [0.45, '#8a6a58'], [1, '#2a1c18']]); g.fill();
  g.strokeStyle = 'rgba(20,10,8,0.45)'; g.lineWidth = 0.7; for (let i = 1; i < 4; i++) { g.beginPath(); g.ellipse(180, hy + 2, 38 * i / 4, 40, 0, Math.PI, 0); g.stroke(); g.beginPath(); g.ellipse(180, hy + 2 - i * 10, 38 * Math.sqrt(1 - (i / 4) ** 2), 3, 0, 0, Math.PI); g.stroke(); }
  for (const [x, w] of [[153, 9], [166, 12], [182, 12], [198, 9]]) { g.fillStyle = 'rgba(130,255,235,0.95)'; g.fillRect(x, hy - 12, w, 3); } K.glow(g, 180, hy - 10, 34, 'rgba(120,255,230,A)', 0.4);
  // the lidar on top, the radiators, a mast and the dish
  K.beam(g, 180, hy - 40, 206, 0, '120,255,230', 1.6, 0.8); K.disc(g, 180, hy - 39, 5, '#d8dce4', 2.5);
  for (let i = 0; i < 5; i++) { const x = 270 + i * 6; g.fillStyle = K.lin(g, 0, hy - 22, 0, hy + 14, [[0, '#ff7a30'], [0.6, '#a03018'], [1, '#3a1a14']]); g.fillRect(x, hy - 22, 3.4, 36); } K.glow(g, 284, hy - 16, 30, 'rgba(255,110,40,A)', 0.6);
  K.mast(g, 100, hy + 14, 50, '#8a7a70', { beacon: '120,255,230' }); K.dish(g, 246, hy - 4, 16, -0.9, '#c8b8a8');
  g.restore();
  K.rover(g, 112, 172, 34, '#b8a898', { beam: true, glass: 'rgba(130,255,235,0.9)' }); K.rocks(g, r, 12, hy + 24, H, '#1c0c0a', '#ff9a50');
};
