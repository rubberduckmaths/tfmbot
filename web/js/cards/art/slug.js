// slug.js -- the file name of a card's picture: web/assets/cardart/<slug>.webp, from its English name
// ('AI Central' -> ai_central). Shared by the app (card_art.js) and the renderer (tools/render_card_art.mjs).
export const artSlug = (name) => String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
