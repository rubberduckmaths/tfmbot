// assets.js -- the URL of a file under web/assets/ (images, map textures, music...).
//
// A production build (tools/build_dist.mjs) serves every asset at a content-hashed URL,
// v/<hash>/<file name>: immutable, cached for a year, and never purged -- an unchanged file keeps
// its URL across deploys, a changed one gets a new URL. The build lists them in the page's asset
// manifest (index.html: self.TFM_ASSETS = { "<path under assets/>": "<hash>" }), and asset() looks
// the path up there. In development (web/ served as is) there is no manifest: the plain
// assets/<path> (plus `dev`, a cache-busting query some callers keep for that case). The plain
// assets/ tree is also still served, for pages left open across a deploy.
//
// Every asset URL built at runtime goes through here: `grep -rn "assets/" web/js` should only find
// comments. (Static ones in index.html are rewritten by the build.)
const MAN = (typeof self !== 'undefined' && self.TFM_ASSETS) || null;
const missed = new Set();
export function asset(p, dev = '') {
  const h = MAN && MAN[p];
  if (h) return `v/${h}/${p.slice(p.lastIndexOf('/') + 1)}`;
  // (a file the build didn't hash still works, at its plain URL: said once per file -- once in all without a manifest)
  const k = MAN ? p : '';
  if (!missed.has(k)) { missed.add(k); console.info(MAN ? `[assets] not in the manifest: ${p} (plain URL)` : '[assets] no asset manifest (development): plain URLs'); }
  return 'assets/' + p + (dev ? '?' + dev : '');
}
// the same for an HTML snippet that names assets in its markup (texts from the language bundles: src="assets/...")
export const assetHtml = (html) => String(html).replace(/(src|href)="assets\/([^"?#]+)"/g, (m, attr, p) => `${attr}="${asset(p)}"`);
