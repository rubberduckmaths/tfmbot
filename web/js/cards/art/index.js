// index.js -- ART: card name (English) -> its own painter (g, r); cards without one keep card_art.js's shared scenes.
// The base game, Prelude and Colonies cards are in the packs; the cards added since (Venus Next, Turmoil) have one file
// each in x/ (x/index.js is generated from the folder: tools/cardart/x_index.mjs). A card of those with no file there has
// no picture at all: tools/render_card_art.mjs writes none for it.
import A from './pack_a.js';
import B from './pack_b.js';
import C from './pack_c.js';
import D from './pack_d.js';
import E from './pack_e.js';
import F from './pack_f.js';
import G from './pack_g.js';
import H from './pack_h.js';
import I from './pack_i.js';
import X from './x/index.js';
export const ART = { ...A, ...B, ...C, ...D, ...E, ...F, ...G, ...H, ...I, ...X };
