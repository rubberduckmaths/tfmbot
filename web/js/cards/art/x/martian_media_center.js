// Martian Media Center -- Mars's own broadcasting house under a butterscotch sky: the mast sending out over the plain,
// dishes on the roof, the great wall screen showing the home planet to the people outside.
import * as K from '../kit.js';
const { H } = K;

export default (g, r) => {
  K.backdrop(g, r, 'mars', { hy: 0.68 }); K.clouds(g, r, 40, 3, '#ffe0c0', 0.25);
  const hy = K.ground(g, r, 0.74, '#8a4a30', { lit: '#ffd0a0' });
  K.mesa(g, r, 44, hy + 2, 70, 30, '#8a4630'); K.mesa(g, r, 330, hy + 2, 60, 22, '#7e4030');
  // the mast and its signal
  K.mast(g, 262, hy + 6, 118, '#6a6470', { beacon: '255,90,60' });
  g.lineWidth = 1.2; for (let i = 1; i < 6; i++) { g.strokeStyle = `rgba(255,244,220,${0.6 - i * 0.09})`; for (const s of [0, Math.PI]) { g.beginPath(); g.arc(262, hy - 112, i * 9, s - 0.7, s + 0.7); g.stroke(); } }
  // the house: a curved-roof hall, a glass studio drum, dishes
  K.block(g, r, 92, hy + 8, 150, 52, '#a05a40', { roof: 'arc', lit: '#ffe0b0' });
  K.block(g, r, 228, hy + 8, 50, 30, '#7a4636', { win: 0.7, lit: '#ffd0a0' }); K.dome(g, 252, hy - 22, 16, { tint: '#ffe8c0', lit: 'rgba(255,220,150,A)' });
  K.dish(g, 112, hy - 44, 26, -1.1); K.dish(g, 214, hy - 46, 20, -0.6);
  // the wall screen: Mars, and the evening's presenter
  g.fillStyle = '#10141e'; g.fillRect(112, hy - 36, 96, 40); K.glow(g, 160, hy - 16, 70, 'rgba(255,190,130,A)', 0.35);
  g.save(); g.beginPath(); g.rect(114, hy - 34, 92, 36); g.clip();
  g.fillStyle = K.lin(g, 0, hy - 34, 0, hy + 2, [[0, '#1a2a50'], [1, '#4a70b0']]); g.fillRect(114, hy - 34, 92, 36);
  K.planet(g, r, 140, hy - 14, 15, 'mars'); { const bx = 180, by = hy + 2;                                                                    // head and shoulders
    g.fillStyle = K.lin(g, 0, by - 16, 0, by, [[0, '#c04436'], [1, '#6a1c1c']]); g.beginPath(); g.moveTo(bx - 18, by); g.bezierCurveTo(bx - 17, by - 11, bx - 10, by - 14, bx - 4, by - 15.5); g.lineTo(bx + 4, by - 15.5); g.bezierCurveTo(bx + 10, by - 14, bx + 17, by - 11, bx + 18, by); g.closePath(); g.fill();
    K.poly(g, [[bx - 4, by - 15.5], [bx + 4, by - 15.5], [bx, by - 6]], '#f4ece0'); g.fillStyle = '#c08a6a'; g.fillRect(bx - 2.6, by - 19.5, 5.2, 5.5);
    K.disc(g, bx, by - 23.5, 5.2, K.rad(g, bx - 2, by - 26, 0.5, bx, by - 23.5, 6.5, [[0, '#f8dcc0'], [1, '#c48c6c']]), 6.2);
    g.fillStyle = '#34201a'; g.beginPath(); g.moveTo(bx - 5.6, by - 22.5); g.bezierCurveTo(bx - 7, by - 32, bx + 7, by - 32, bx + 5.6, by - 22.5); g.bezierCurveTo(bx + 4.5, by - 27, bx - 1, by - 28.5, bx - 5.6, by - 22.5); g.fill(); }
  g.restore(); g.strokeStyle = 'rgba(255,230,190,0.8)'; g.lineWidth = 1; g.strokeRect(113, hy - 35, 94, 38);
  g.fillStyle = '#e04030'; g.fillRect(116, hy - 32, 7, 3);
  // outside: the outside-broadcast rover and the watchers
  K.rover(g, 66, hy + 22, 34, '#d8dce0', { glass: 'rgba(140,220,255,0.9)' }); K.people(g, r, 150, hy + 26, 6, 15, '#2a1810', 0.7); K.people(g, r, 214, H - 2, 3, 26, '#1c100c', 0.6);
  K.rocks(g, r, 8, hy + 24, H);
};
