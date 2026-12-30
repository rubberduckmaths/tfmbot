// Mining Quota -- the steel has to keep coming: in a foundry hall a ladle tips a stream of white-hot steel into the
// moulds, sparks flying, and the finished billets are stacked in the foreground for the count.
import * as K from '../kit.js';

// a foundry hand as a silhouette facing dir: hard hat, leaning into the work, an arm out, the pour lighting his front
function worker(g, x, base, h, dir, col = "#0c0808") {
  K.line(g, [[x - h * 0.1, base], [x - h * 0.03, base - h * 0.45]], col, h * 0.11); K.line(g, [[x + h * 0.15, base], [x + h * 0.04, base - h * 0.45]], col, h * 0.11);
  K.line(g, [[x, base - h * 0.44], [x + dir * h * 0.06, base - h * 0.72]], col, h * 0.21);
  K.line(g, [[x + dir * h * 0.06, base - h * 0.72], [x + dir * h * 0.24, base - h * 0.58], [x + dir * h * 0.4, base - h * 0.54]], col, h * 0.075);
  K.disc(g, x + dir * h * 0.09, base - h * 0.87, h * 0.075, col); g.fillStyle = col; g.beginPath(); g.ellipse(x + dir * h * 0.09, base - h * 0.9, h * 0.105, h * 0.07, 0, Math.PI, 0); g.fill(); g.fillRect(x + dir * h * 0.09 - h * 0.13, base - h * 0.91, h * 0.26, h * 0.025);
  K.line(g, [[x + dir * h * 0.17, base - h * 0.9], [x + dir * h * 0.18, base - h * 0.8]], "rgba(255,180,90,0.8)", 1); K.line(g, [[x + dir * h * 0.16, base - h * 0.7], [x + dir * h * 0.13, base - h * 0.46]], "rgba(255,160,70,0.6)", 1.2);
}

export default (g, r) => {
  K.room(g, r, { wall: '#1a1210', fy: 138, glow: '#ff8030' });
  for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(8,6,6,0.6)'; g.fillRect(24 + i * 62, 0, 7, 138); }                 // the hall's columns
  K.screen(g, r, 258, 40, 54, 34, 'bars', '255,170,80'); K.glow(g, 180, 110, 150, 'rgba(255,120,40,A)', 0.35);
  g.fillStyle = K.lin(g, 0, 16, 0, 26, [[0, '#5a5048'], [1, '#1c1814']]); g.fillRect(0, 16, 360, 9);                     // the crane rail and trolley
  g.fillStyle = '#c8a020'; g.fillRect(128, 12, 44, 16); for (const x of [136, 164]) K.line(g, [[x, 28], [x + (x < 150 ? -12 : 12), 62]], '#70706a', 1.2);
  // the ladle, tipped, with the pour falling into the mould below
  g.save(); g.translate(150, 78); g.rotate(0.42);
  K.poly(g, [[-30, -22], [30, -22], [24, 22], [-24, 22]], K.lin(g, -30, 0, 30, 0, [[0, '#6a5a50'], [0.4, '#3a302c'], [1, '#141010']]));
  g.fillStyle = '#2a2420'; g.fillRect(-32, -6, 64, 5); K.disc(g, 0, -22, 30, '#fff0b0', 6); K.glow(g, 0, -24, 40, 'rgba(255,200,100,A)', 0.9);
  g.restore();
  g.strokeStyle = K.lin(g, 0, 70, 0, 142, [[0, '#ffffff'], [0.5, '#ffe080'], [1, '#ff9030']]); g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(176, 72); g.quadraticCurveTo(198, 78, 204, 140); g.stroke();
  K.glow(g, 190, 90, 40, 'rgba(255,190,90,A)', 0.6); K.glow(g, 204, 140, 46, 'rgba(255,220,140,A)', 1); K.sparks(g, r, 204, 132, 60, 80, '255,220,140');
  K.poly(g, [[170, 140], [240, 140], [246, 154], [164, 154]], K.lin(g, 0, 140, 0, 154, [[0, '#4a4038'], [1, '#161210']])); K.disc(g, 205, 141, 26, '#fff4c0', 3);
  K.billow(g, r, 214, 96, 60, 60, '#ffb070', 0.14, 8);
  worker(g, 62, 152, 44, 1); worker(g, 104, 156, 48, 1); K.line(g, [[110, 134], [166, 147]], "#0c0808", 1.6);                    // the founders, one with a rake
  // billets cooling in a stack: the top row still red
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6 - j; i++) {
    const x = 214 + i * 22 + j * 11, y = 178 - j * 9, hot = j === 3 ? 1 : j === 2 ? 0.45 : 0;
    K.poly(g, [[x, y], [x + 4, y - 8], [x + 22, y - 8], [x + 18, y]], K.lin(g, 0, y - 8, 0, y, [[0, K.mix('#a8b4c4', '#ffb050', hot)], [1, K.mix('#3a424e', '#b03a10', hot)]]), 'rgba(10,10,14,0.6)', 0.5);
  }
  K.glow(g, 268, 150, 34, 'rgba(255,130,50,A)', 0.5);
};
