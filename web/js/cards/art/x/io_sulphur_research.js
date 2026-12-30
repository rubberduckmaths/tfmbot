// Io Sulphur Research -- a field station on Io's yellow sulphur flats: a volcano throws its umbrella plume into the
// black sky under an enormous Jupiter, molten sulphur pools nearby, and a researcher takes a sample.
import * as K from '../kit.js';

export default (g, r) => {
  K.sky(g, [[0, '#020308'], [0.7, '#0c0a10'], [1, '#2a2010']], 0, null); K.stars(g, r, 110, 0.8, 0.6);
  K.planet(g, r, 262, 30, 104, 'jupiter', { light: [-0.8, -0.3], night: 0.75 });
  // the volcano on the horizon and its plume: thin arcs of gas falling back in a dome
  K.mesa(g, r, 84, 118, 90, 26, '#6a5a20', '#fff0a0');
  for (let i = 0; i < 9; i++) { const k = (i - 4) / 4; g.strokeStyle = `rgba(190,225,255,${0.34 - Math.abs(k) * 0.14})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(84, 92); g.quadraticCurveTo(84 + k * 34, 4 - Math.abs(k) * 6, 84 + k * 76, 110); g.stroke(); }
  K.glow(g, 84, 50, 60, 'rgba(170,210,255,A)', 0.3); K.fire(g, r, 78, 94, 12, 16, 8); K.glow(g, 84, 92, 16, 'rgba(255,200,90,A)', 0.9);
  const hy = K.ground(g, r, 0.66, '#b89422', { lit: '#fff4a8', air: '#5a4a18', amp: 8 });
  for (const [x, y, w] of [[60, 150, 44], [300, 142, 34], [236, 168, 50]]) {                     // pools of molten sulphur
    K.blob(g, r, x, y, w, w * 0.2, '#3a1c08', 0.2); K.blob(g, r, x, y, w * 0.85, w * 0.15, '#e05a14', 0.25); K.blob(g, r, x - 3, y, w * 0.5, w * 0.07, '#ffc23c', 0.3); K.glow(g, x, y, w, 'rgba(255,130,40,A)', 0.35);
  }
  K.rocks(g, r, 12, hy + 8, K.H, '#6a5410', '#fff2a0');
  K.hab(g, 150, hy + 16, 78, 22, '#d8dce4', { stripe: '#e0a020' }); K.dome(g, 240, hy + 14, 15, { tint: '#c8f0ff', lit: 'rgba(160,240,255,A)' });
  K.dish(g, 136, hy + 14, 30, -0.6); K.mast(g, 266, hy + 14, 40, '#9a9fa8');
  K.figure(g, 116, 164, 38, '#eceae4', { dir: -1, visor: '#70d0ff' });
  K.line(g, [[105, 143], [92, 156]], '#b8bcc4', 1.4); K.glow(g, 91, 157, 7, 'rgba(255,220,90,A)', 0.95);   // the sampling rod, a glowing drop on its tip
};
