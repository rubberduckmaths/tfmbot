// PR Office -- a press room high over an Earth city: the company's spokeswoman at the lectern holds up a little
// hologram of Mars for the cameras, and the flashes go off.
import * as K from '../kit.js';
const { W, H } = K;

export default (g, r) => {
  K.room(g, r, { wall: '#1c2c48', fy: 136, win: [24, 12, 312, 92], mullions: 6, frame: '#50648a', glow: '#b0d0ff' }, (gg) => {
    K.backdrop(gg, r, 'day', { hy: 0.5 }); K.clouds(gg, r, 26, 4, '#ffffff', 0.6);
    for (let i = 0; i < 20; i++) { const x = 20 + i * 17 + r() * 5, h = 24 + r() * 46; K.tower(gg, r, x, 106, 10 + r() * 7, h, { col: '#5a7090', win: '230,244,255', dens: 0.3, lit: '#ffffff', round: i % 4 === 0 }); }
    K.haze(gg, 60, 106, '#dfeeff', 0.5);
  });
  // the stage and the lectern with its bunch of microphones
  g.fillStyle = K.lin(g, 0, 136, 0, 150, [[0, '#3a5488'], [1, '#1c2a48']]); g.fillRect(70, 132, 220, 14);
  const dk = '#16223c', sk = '#d8a888';                                                    // the spokeswoman: jacket, hair, the arm held out
  g.fillStyle = K.lin(g, 138, 0, 172, 0, [[0, '#2c4270'], [0.5, dk], [1, '#3a5890']]); g.beginPath(); g.moveTo(140, 126); g.lineTo(138, 78); g.quadraticCurveTo(139, 68, 150, 67); g.lineTo(160, 67); g.quadraticCurveTo(171, 68, 172, 78); g.lineTo(170, 126); g.closePath(); g.fill();
  K.poly(g, [[151, 67], [159, 67], [155, 82]], '#f0f0f4'); g.fillStyle = sk; g.fillRect(152, 60, 6, 8); K.disc(g, 155.5, 54, 7, sk, 8.4);
  g.fillStyle = '#2a1a16'; g.beginPath(); g.ellipse(154, 52, 8.6, 9, 0, Math.PI * 0.75, Math.PI * 1.95); g.fill(); g.beginPath(); g.ellipse(147.6, 59, 3.4, 8, 0.1, 0, 7); g.fill();
  K.line(g, [[168, 74], [190, 82], [207, 68]], '#22335a', 6.4, true); K.disc(g, 209, 66, 3.4, sk); K.line(g, [[171.6, 80], [170, 124]], 'rgba(200,225,255,0.5)', 1);
  K.poly(g, [[132, 146], [178, 146], [174, 98], [136, 98]], K.lin(g, 132, 0, 178, 0, [[0, '#6a88c0'], [1, '#2a3c66']])); g.fillStyle = '#a8c4f0'; g.fillRect(134, 96, 42, 3);
  for (const [x, y] of [[146, 88], [152, 84], [158, 86], [164, 89]]) { K.line(g, [[x, 97], [x, y]], '#2a2c34', 1); K.disc(g, x, y - 1, 2, '#50545e'); }
  // Mars in her hand
  K.glow(g, 222, 46, 40, 'rgba(255,170,110,A)', 0.55); K.planet(g, r, 222, 46, 19, 'mars', { light: [-0.5, -0.6], night: 0.6 });
  K.orbit(g, 222, 46, 28, 8, -0.3, 'rgba(255,220,180,0.8)'); K.poly(g, [[209, 66], [205, 60], [239, 60], [213, 66]], 'rgba(255,190,130,0.25)');
  // the press: heads, raised cameras, flashes
  K.people(g, r, 178, H + 12, 9, 46, '#080c16', 0.72);
  for (const [x, y] of [[84, 136], [262, 128], [128, 150]]) { g.fillStyle = '#0a0e18'; g.fillRect(x - 6, y, 12, 8); K.line(g, [[x, y + 8], [x - 4, 170]], '#080c16', 4); K.blast(g, r, x, y, 9, '230,240,255'); }
  for (const x of [220, 300]) { K.line(g, [[x, 172], [x - 8, 140]], '#080c16', 2); K.disc(g, x - 8, 139, 3, '#30343e'); }
};
