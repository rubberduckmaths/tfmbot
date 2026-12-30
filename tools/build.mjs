// build.mjs -- production build of web/ into dist/ (serve dist/ from any static host).
//
// Every file a page loads, except index.html, is served at a content-addressed URL, v/<hash>/<name>:
// <hash> is a hash of that file's own content (of the whole folder for the language bundles). Such a URL
// never changes meaning, so server.mjs serves it `immutable`, browsers and Cloudflare keep it for a year,
// and no deploy needs a purge: an unchanged file keeps its URL (nothing re-downloaded), a changed one gets a
// new URL.
//   dist/index.html            no-cache (small): the asset manifest, early fetches, the hashed URLs below
//   dist/v/<h>/main.js         the app (esbuild bundle, minified), without three.js:
//   dist/v/<h>/three.js        three.js + the addons, only the exports the app uses (changes only when the
//                              app starts using another three.js class, or three.js is upgraded)
//   dist/v/<h>/worker.js       the engine worker (the emscripten glue bundled in)
//   dist/v/<h>/tfmweb.wasm.bin the engine (.wasm renamed .bin: a CDN-cacheable extension)
//   dist/v/<h>/app.css
//   dist/v/<h>/<lang>.json     the language bundles (+ cards/<lang>.json), fetched on demand by i18n.js
//   dist/v/<h>/<name>          each file of web/assets/ (images, map textures, music): web/js/assets.js
//                              maps "res/heat.png" to "v/<h>/heat.png" through the manifest in index.html
//   dist/assets/...            the plain copies: pages still open from before a deploy, the og:image and
//                              PWA icon URLs, copies of the client hosted elsewhere
// tools/deploy.sh keeps the v/ folders of the last two days, so a page left open across deploys keeps
// finding its files.
import { build } from 'esbuild';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const WEB = path.join(ROOT, 'web'), DIST = path.join(ROOT, 'dist');
const tmp = path.join(DIST, '.tmp');
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(tmp, { recursive: true });

const sha = (...bufs) => { const h = crypto.createHash('sha256'); for (const b of bufs) h.update(b); return h.digest('hex').slice(0, 12); };
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const put = (to, buf) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, buf); };
const emitted = [];
// one file at v/<hash of its content>/<name>; returns that path (relative to dist/)
function emit(name, buf) {
  const rel = `v/${sha(buf)}/${name}`;
  put(path.join(DIST, rel), buf);
  emitted.push(rel);
  return rel;
}
const esb = { bundle: true, format: 'esm', minify: true, target: 'es2022', legalComments: 'none', logLevel: 'warning', write: false };
const out1 = (r) => Buffer.from(r.outputFiles[0].contents);

// ---- assets: every file under web/assets/ (but notes), at its own hashed URL; the manifest maps its path to the hash
const manifest = {};
for (const f of walk(path.join(WEB, 'assets'))) {
  const rel = path.relative(path.join(WEB, 'assets'), f).split(path.sep).join('/');
  if (/\.(md|txt)$/i.test(rel)) continue;
  const buf = fs.readFileSync(f);
  manifest[rel] = emit(path.basename(rel), buf).split('/')[1];
}
// an asset named by a literal asset('...') in the app that the manifest lacks is a typo or a missing file: fail here
const jsFiles = walk(path.join(WEB, 'js')).filter((f) => f.endsWith('.js') && !f.includes(`${path.sep}vendor${path.sep}`));
for (const f of jsFiles) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\basset\('([^'$]+)'\)/g)) if (!manifest[m[1]]) throw new Error(`${path.relative(ROOT, f)}: asset('${m[1]}') is not a file in web/assets/`);

// ---- the engine: its own version is sent with every bot request, so a tab still running an older engine
// (the session layout can stay the same across engine changes) is told to reload (server.mjs: 409)
const wasm = fs.readFileSync(path.join(WEB, 'wasm/tfmweb.wasm'));
const WASM_HASH = sha(wasm);
const wasmRel = emit('tfmweb.wasm.bin', wasm);

// ---- three.js on its own: re-exports exactly what the app uses (THREE.<name> anywhere in web/js, and the named
// imports from web/vendor/ addons), so it is as small as when it was bundled in, and its URL survives app deploys
const threeNames = new Set(), addons = new Map();
for (const f of jsFiles) {
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/\bTHREE\.([A-Za-z_$][\w$]*)/g)) threeNames.add(m[1]);
  for (const m of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*'[./]*\/vendor\/([\w.]+)'/g)) for (const n of m[1].split(',').map((s) => s.trim()).filter(Boolean)) (addons.get(m[2]) || addons.set(m[2], new Set()).get(m[2])).add(n);
  if (/import\s+\*\s+as\s+\w+\s+from\s+'[./]*\/vendor\//.test(src) || /from\s+'three\/|import\s*\{[^}]*\}\s*from\s*'three'/.test(src)) throw new Error(`${path.relative(ROOT, f)}: import three.js as "import * as THREE from 'three'" and addons by name (build_dist.mjs re-exports those)`);
}
const THREE_ALL = await import('three');
const unknown = [...threeNames].filter((n) => !(n in THREE_ALL));
if (unknown.length) throw new Error(`THREE.${unknown.join(', THREE.')}: not exported by three.js`);
const vendorSrc = [`export { ${[...threeNames].sort().join(', ')} } from 'three';`,
  ...[...addons].sort().map(([file, ns]) => `export { ${[...ns].sort().join(', ')} } from ${JSON.stringify(path.join(WEB, 'vendor', file))};`)].join('\n');
const threeRel = emit('three.js', out1(await build({ ...esb, stdin: { contents: vendorSrc, resolveDir: ROOT, loader: 'js' } })));
// the app's imports of three.js and of the addons: that one shared module (relative to main.js, one folder down)
const vendorPlugin = { name: 'vendor', setup(b) {
  const ext = () => ({ path: `../${threeRel.slice(2)}`, external: true });
  b.onResolve({ filter: /^three$/ }, ext);
  b.onResolve({ filter: /\/vendor\/[\w.]+\.js$/ }, ext);
} };

// ---- the worker (the engine glue + session layer), relative URLs from its own folder
const workerRel = emit('worker.js', out1(await build({ ...esb, entryPoints: [path.join(WEB, 'js/worker.js')], define: { __WASM_URL__: JSON.stringify(`../${wasmRel.slice(2)}`), __WASM_HASH__: JSON.stringify(WASM_HASH) } })));

// ---- the title's live Mars (its own worker; three.js is the module the board uses, downloaded once)
const marsRel = emit('mars.js', out1(await build({ ...esb, entryPoints: [path.join(WEB, 'js/app/title_mars.js')], plugins: [vendorPlugin] })));

// ---- language bundles (UI + card texts), fetched on demand by i18n.js; English is bundled into main.js. One folder
// hashed as a whole (a text change usually touches every language at once)
const i18nTmp = path.join(tmp, 'i18n'), i18nH = crypto.createHash('sha256');
for (const f of walk(path.join(WEB, 'i18n')).filter((f) => f.endsWith('.json'))) {
  const rel = path.relative(path.join(WEB, 'i18n'), f).split(path.sep).join('/');
  if (rel === 'en.json') continue;
  const buf = Buffer.from(JSON.stringify(JSON.parse(fs.readFileSync(f, 'utf8'))));   // minified (and a broken bundle fails the build)
  put(path.join(i18nTmp, rel), buf);
  i18nH.update(rel); i18nH.update(buf);
}
const i18nDir = `v/${i18nH.digest('hex').slice(0, 12)}`;
fs.mkdirSync(path.join(DIST, 'v'), { recursive: true });
fs.renameSync(i18nTmp, path.join(DIST, i18nDir));
emitted.push(i18nDir + '/');

// ---- the stylesheet (no url() into assets/: it would be relative to the stylesheet's own folder)
const css = fs.readFileSync(path.join(WEB, 'css/app.css'));
if (/url\(\s*['"]?(\.\.\/)*(assets|v)\//.test(css.toString())) throw new Error('app.css: a url() to a file -- give it a hashed URL here first');
const cssRel = emit('app.css', css);

// ---- the app
const mainRel = emit('main.js', out1(await build({ ...esb, entryPoints: [path.join(WEB, 'js/main.js')], plugins: [vendorPlugin],
  define: { __WORKER_URL__: JSON.stringify(`../${workerRel.slice(2)}`), __MARS_URL__: JSON.stringify(`../${marsRel.slice(2)}`), __I18N_BASE__: JSON.stringify(`../${i18nDir.slice(2)}/`) } })));
fs.rmSync(tmp, { recursive: true, force: true });

// ---- the plain copies (old pages, og:image, the PWA manifest's icon)
fs.cpSync(path.join(WEB, 'assets'), path.join(DIST, 'assets'), { recursive: true });
put(path.join(DIST, 'manifest.json'), fs.readFileSync(path.join(WEB, 'manifest.json')));

// ---- index.html
let html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8');
const swap = (from, to) => { if (!html.includes(from)) throw new Error(`index.html: "${from}" not found`); html = html.replace(from, to); };
// the title menu index.html draws before the app is up: its English strings, every S['key'] it names, from en.json
{
  const en = JSON.parse(fs.readFileSync(path.join(WEB, 'i18n', 'en.json'), 'utf8')), str = {};
  for (const m of html.matchAll(/S\['([\w.]+)'\]/g)) { if (en[m[1]] == null) throw new Error(`index.html: title menu string ${m[1]} is not in en.json`); str[m[1]] = en[m[1]]; }
  swap('/*TFM_TITLE_STR*/null', JSON.stringify(str).replace(/</g, '\\u003c'));
}
html = html.replace(/\s*<script type="importmap">[\s\S]*?<\/script>/, '');
swap('href="css/app.css"', `href="${cssRel}"`);
swap('<script type="module" src="js/main.js"></script>', `<script type="module" src="${mainRel}"></script>`);
// static asset URLs (relative ones: the absolute og:image / twitter:image URLs stay plain)
html = html.replace(/(src|href)="assets\/([^"?#]+)"/g, (m, attr, p) => { if (!manifest[p]) throw new Error(`index.html: assets/${p} is not a file in web/assets/`); return `${attr}="v/${manifest[p]}/${path.basename(p)}"`; });
// the manifest, before any script that reads it (the early map-texture fetch, then the app)
// (and the engine worker's URL: index.html starts it straight away, app.js takes it over)
swap('<!-- asset manifest -->', `<script>self.TFM_ASSETS=${JSON.stringify(manifest)};self.TFM_W=${JSON.stringify(workerRel)};self.TFM_M=${JSON.stringify(marsRel)}</script>`);
// the build's id first (deploy check: curl -s https://tfmbot.com/ | grep -o 'tfmbot-build" content="[0-9a-f]*'), then
// the module scripts, fetched in parallel from the start (not the worker's: index.html starts the worker itself)
const BUILD = sha(mainRel, threeRel, workerRel, cssRel, i18nDir, JSON.stringify(manifest));
swap('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta name="tfmbot-build" content="${BUILD}">\n` + [mainRel, threeRel].map((u) => `<link rel="modulepreload" href="${u}">`).join('\n'));
put(path.join(DIST, 'index.html'), html);

fs.writeFileSync(path.join(DIST, 'BUILD'), BUILD + '\n');
fs.writeFileSync(path.join(DIST, 'WASM'), WASM_HASH + '\n');

const kb = (n) => (n / 1024).toFixed(1).padStart(8) + ' KB';
for (const rel of [mainRel, threeRel, workerRel, wasmRel, cssRel]) console.log(rel.padEnd(36), kb(fs.statSync(path.join(DIST, rel)).size));
console.log(`${i18nDir}/ (language bundles)`.padEnd(36), kb(walk(path.join(DIST, i18nDir)).reduce((s, f) => s + fs.statSync(f).size, 0)));
console.log(`${Object.keys(manifest).length} assets at v/<hash>/<name>`.padEnd(36), kb(Object.keys(manifest).reduce((s, p) => s + fs.statSync(path.join(WEB, 'assets', p)).size, 0)));
console.log('index.html'.padEnd(36), kb(html.length));
console.log('build', BUILD);
