// Local Shading -- a parasol the size of a town floats over a Venus cloud habitat: above it the sky blazes white, and in
// the cool blue wedge of its shadow the garden decks of the habitat stay green.
import * as K from '../kit.js';

export default (g, r) => {
  K.sky(g, [[0, '#fff8d8'], [0.4, '#ffe9a0'], [0.75, '#f0c060'], [1, '#c08a34']], 0, null);
  K.sun(g, 226, 14, 9, '255,250,220'); K.glow(g, 226, 14, 150, 'rgba(255,255,240,A)', 0.6);
  for (let i = 0; i < 5; i++) K.billow(g, r, i * 90 + r() * 30, 120 + r() * 10, 130, 22, '#fff4c8', 0.5, 7);
  // the shadow: a blue wedge falling from the parasol, down and to the left
  for (let k = 0; k < 5; k++) K.poly(g, [[74 + k * 5, 56], [286 - k * 5, 56], [244 - k * 9, 180], [2 + k * 9, 180]], K.lin(g, 0, 56, 0, 180, [[0, "rgba(50,100,170,0.15)"], [1, "rgba(60,100,160,0.07)"]]));
  for (let i = 0; i < 4; i++) K.billow(g, r, 60 + i * 60, 166 + r() * 8, 110, 20, '#9ab8d8', 0.5, 7);        // shaded cloud below
  // the habitat in the shade: a lifting hull, a deck of gardens and glasshouses hung beneath
  K.blimp(g, 158, 112, 150, '#b8c4d4'); K.poly(g, [[98, 140], [218, 140], [206, 150], [110, 150]], K.lin(g, 0, 140, 0, 150, [[0, '#6a7890'], [1, '#2a3040']]));
  for (const x of [112, 204]) K.line(g, [[x, 140], [x + (x < 150 ? 8 : -8), 124]], 'rgba(40,50,70,0.8)', 0.8);
  K.greenhouse(g, 116, 140, 40, 9); K.greenhouse(g, 162, 140, 40, 9);
  for (let i = 0; i < 9; i++) K.tree(g, r, 104 + i * 13 + r() * 3, 141, 7 + r() * 3, 'round', '#3a9a4a');
  K.lights(g, r, 108, 208, 146, 22, '200,240,255', 3);
  // the parasol: a thin disc on edge, mirror-bright above, dark beneath, tethered to the hull and trimmed by small balloons
  for (const [x0, x1] of [[92, 110], [270, 214], [180, 162]]) K.line(g, [[x0, 54], [x1, 90]], 'rgba(40,50,70,0.6)', 0.6);
  g.fillStyle = K.lin(g, 0, 40, 0, 62, [[0, '#ffffff'], [0.45, '#e8e0c0'], [0.55, '#4a5a78'], [1, '#1c2438']]); g.beginPath(); g.ellipse(180, 52, 108, 11, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(180, 51, 108, 11, 0, Math.PI, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(20,28,48,0.5)'; g.lineWidth = 0.6; for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(180 + i * 4, 62); g.lineTo(180 + i * 20, 55); g.stroke(); }
  K.glow(g, 214, 43, 22, 'rgba(255,255,250,A)', 1);                                             // the sun glancing off its top
  for (const x of [66, 294]) { K.blimp(g, x, 44, 26, '#f0e8d0', { fins: false }); K.line(g, [[x, 50], [x + (x < 180 ? 8 : -8), 53]], 'rgba(40,50,70,0.7)', 0.6); }
  K.shuttle(g, 286, 104, 18, Math.PI - 0.1, '#f4f0e8');
};
