// board3d.js -- the 3D Mars.
//
// Layout: like the physical board, the hex grid FILLS THE PLANET DISC. Every
// board-plane point is projected onto the sphere along the ray from the home
// camera, so from the home view the grid looks exactly like the flat board
// and wraps the globe when you orbit. The planet is the real Mars (Viking colour
// + MOLA heights, baked per map (web/assets/maps/README.md) with each named volcano
// warped onto its hex), graded and baked once into one half-float texture.
//
// Tiles are 3D: dense conifer forests on greenery, lit skylines under a dome
// for cities, animated water for oceans, and the game's tan special-tile face
// with its icon (plus a small prop) for special tiles.
//
// Board3D is split by topic across this folder (mixins): cells.js (the hexes), tile_meshes.js (placing
// tiles), offboard.js (Ganymede, Phobos, Jupiter) and marks.js (highlights, picks, Land Claim flags);
// the tiles' own art is in tiles/. The shared pieces: layout.js, planet.js, model_kit.js.
import * as THREE from 'three';
import { PERF_B, PERF_C, PERF_D, SLOW_MS, gfx } from './quality.js';
import { Batcher } from './batcher.js';
import { MoonFx } from './moons.js';
import { SpaceCards } from './space_cards.js';
import { TileArt } from './tiles/tile_art.js';
import { TileBadges } from './tile_badges.js';
import { GlobeControls } from './globectl.js';
import { makeStarfield } from './starfield.js';
import { BLANK_TEX, WATER_LEVEL, atmosphereMaterial, bakeFields, bakeReal, bakeReady, bakeRegGrad, bakeShadow, bakeTerrain, bakeWarmList, CloudField, cloudMaterial, flattenMarsImage, makeStars, nebula, bakedNebula, noiseGLSL, planetMaterial, waterMaterial } from './planet.js';
import { D_HOME, EXPOSURE, HEX_R, MAP_KEYS, MAP_LABELS, MAP_TEX_V, R, SPECIAL_ICON, SUN, THETA_MAX, TILE, TILT } from './layout.js';
import { ECO_TURN, ECO_Y, MARK, MARK_CLEAR, canvasTex, compact, disposeTree, inClearing, navLightMaterial, navPoints, srand } from './model_kit.js';
import { mixin } from '../mixin.js';
import { BoardCells } from './cells.js';
import { OffBoardArt } from './offboard.js';
import { BoardTiles } from './tile_meshes.js';
import { BoardMarks } from './marks.js';
import { asset } from '../assets.js';
import { NOMERGE, normObject, setEnv } from './matnorm.js';
export { MAP_KEYS, MAP_LABELS } from './layout.js';

// the next slot for warm-up work: a frame (the loading screen's bar moves on), or 50 ms in a hidden tab (no frames)
const nextSlot = () => new Promise((res) => { requestAnimationFrame(() => res()); setTimeout(res, 50); });
// behind the loading screen nothing is drawn: longer slices of warm-up work per slot (each slot waits for a frame),
// in play the short ones (a level change holds the board meanwhile)
const BOOT_SLICE_MS = 40;
// a load phase's moment, for the page's performance report (app/perf.js): the first time only
const pmark = (n) => { try { if (!performance.getEntriesByName('tfm:' + n, 'mark').length) performance.mark('tfm:' + n); } catch { /* no User Timing */ } };

// the camera's reach (globectl.js: it looks at the centre from up to limit(d) off home, d in [dMin, dMax])
const CAM = { dMin: R * 1.12, dMax: D_HOME * 1.2, aFar: 0.36, aNear: THETA_MAX * 1.05 };
// [perf] the planet's never-visible back. The camera turns at most limit(d) from home and sees at most acos(R / d) past
// where it looks, so no point of the sphere more than ~104 deg from the home direction is ever on screen; triangles
// wholly beyond that (+10 deg) are left out of the index. The same vertices and the same triangles everywhere else, so
// what is drawn is drawn identically -- and ~30% of the planet's vertex work (the basin displacement) is gone.
const CAP_ANGLE = (() => {
  let m = 0;
  for (let d = CAM.dMin; d <= CAM.dMax; d += 0.05) {
    const near = THREE.MathUtils.clamp((D_HOME - d) / (D_HOME - CAM.dMin), 0, 1);
    m = Math.max(m, CAM.aFar + (CAM.aNear - CAM.aFar) * Math.pow(near, 0.7) + Math.acos(R / d));
  }
  return m + 10 * Math.PI / 180;
})();
function frontOnly(geo, home) {
  const P = geo.attributes.position, I = geo.index, h = home.clone().normalize(), c = Math.cos(CAP_ANGLE), v = new THREE.Vector3();
  const near = new Uint8Array(P.count);
  for (let i = 0; i < P.count; i++) near[i] = v.fromBufferAttribute(P, i).normalize().dot(h) > c ? 1 : 0;
  const keep = [];
  for (let k = 0; k < I.count; k += 3) { const a = I.getX(k), b = I.getX(k + 1), d = I.getX(k + 2); if (near[a] || near[b] || near[d]) keep.push(a, b, d); }
  geo.setIndex(keep);
  return geo;
}

export class Board3D {
  constructor(canvas) {
    this.canvas = canvas;
    const mobile = matchMedia('(pointer: coarse)').matches;
    this.mobile = mobile;
    // a context refused with these options (Firefox on some GPUs / drivers) is tried once more with the defaults and no
    // antialias before the app falls back to the 2D map (app.js; webglRetry: reported when the second try works)
    try { this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
    catch (e) { this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false }); this.webglRetry = String(e?.message || e); }
    try { const gl = this.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); gfx.noteGpu(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch {}
    // graphics 3D would only crawl on (quality.js too2d): the context is given back at once and the app builds the
    // 2D map instead (app.js: the error's prefer2d)
    if (gfx.prefer2d) {
      try { this.renderer.dispose(); this.renderer.forceContextLoss(); } catch { /* gone already */ }
      throw Object.assign(new Error('the 2D map for this graphics chip: ' + gfx.gpu), { prefer2d: true });
    }
    this.renderer.setPixelRatio(this.prCap());
    gfx.renderer = this.renderer;                     // quality.js: auto level + ?stats
    this.renderer.toneMapping = THREE.NeutralToneMapping;          // hue-true: ACES pushed Mars' reds toward orange
    this.renderer.toneMappingExposure = 1.1;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.05, 3000);
    this.last = performance.now();
    this.tweens = [];
    this.tiles = new Map();
    this.cells = [];
    this.highlighted = new Set();
    this.hoverSpace = -1;
    this.playerColors = [0x3fb6ff, 0xff6a3d];
    this.texCache = new Map();
    this.animated = [];

    // the sky: real-looking stars that twinkle (board/starfield.js; one draw call), the nebula behind them (ensureLevel)
    this.stars = makeStarfield({ n: 5000, rMin: 400, rMax: 600, size: 0.8 });
    this.scene.add(this.stars);
    this.decorReady = false;                         // (decoration is built once the level is settled: warmAll)
    this.levelHooks = this.levelHooks || [];
    const sun = new THREE.DirectionalLight(0xfff0dc, 2.6 * EXPOSURE);
    sun.position.copy(SUN).multiplyScalar(40);
    // shadows over the board region only: they make tile heights readable from above
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(this.shadowSize());
    const sc = sun.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 12; sc.bottom = -12; sc.near = 10; sc.far = 70;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    this.sun = sun;
    const fillLight = new THREE.DirectionalLight(0xb8c8ff, 0.55 * EXPOSURE);          // lower-right fill, no shadows
    fillLight.position.set(6, -5, 6.2);
    this.scene.add(sun, sun.target, fillLight, new THREE.HemisphereLight(0xa9bde0, 0x5a3424, 0.85 * EXPOSURE));
    const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex('#fff3d6'), color: 0xffe2b0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    sunSprite.position.copy(SUN).multiplyScalar(420); sunSprite.scale.set(70, 70, 1);
    this.scene.add(sunSprite);

    // (no terrain until the map's own is baked: setMap -> setTerrain; the planet stays hidden till then)
    this.terrainRT = this.fieldsRT = null;
    this.pmat = planetMaterial(BLANK_TEX);
    this.pmat.uniforms.uF.value = BLANK_TEX;
    this.pmat.uniforms.uShadowN.value = this.terrainShadowN();   // terrain_fx.js relief shadows: desktop only (baked per map: bakeShadow)
    this.homeDir = new THREE.Vector3(0, -Math.sin(TILT), Math.cos(TILT));
    const pgeo = new THREE.SphereGeometry(R, ...this.planetSegs());
    this.planet = new THREE.Mesh(PERF_B ? frontOnly(pgeo, this.homeDir) : pgeo, this.pmat);
    this.scene.add(this.planet);
    this.cmat = cloudMaterial(this.cloudOct());
    // [perf A/B 2] the cloud field baked (planet.js CloudField): the clouds and their shadows read it (uCBaked)
    if (PERF_C) {
      this.cloudField = new CloudField(this.renderer, this.cloudOct());
      Object.assign(this.cmat.uniforms, this.cloudField.U); Object.assign(this.pmat.uniforms, this.cloudField.U);
      this.cloudField.full(performance.now() / 1000);
    }
    this.clouds = new THREE.Mesh(new THREE.SphereGeometry(R * 1.012, 128, 96), this.cmat);
    if (!gfx.low) this.scene.add(this.clouds);      // (Low: no cloud layer, no air glow -- decoration: ensureLevel)
    this.amat = atmosphereMaterial();
    this.atmos = new THREE.Mesh(new THREE.SphereGeometry(R * 1.09, 96, 64), this.amat);
    if (!gfx.low) this.scene.add(this.atmos);
    this.planet.visible = this.clouds.visible = false;   // until the first map's terrain is baked (setMap -> setTerrain)
    this.terrainReady = Promise.resolve();
    // the moons' states, spin and the small Galilean moons (moons.js)
    this.moonFx = new MoonFx(this, { SUN, noiseGLSL, navLightMaterial, navPoints, srand, disposeTree, EXPOSURE });
    // what the space cards leave in the sky: stations, sails, shuttles (space_cards.js; app.js feeds it the view)
    this.spaceCards = new SpaceCards(this, { SUN, srand, EXPOSURE });
    // the placed tiles' art: special tiles, city archetypes, game-stage looks (board/tiles/)
    this.tileArt = new TileArt(this, { HEX_R, MARK, MARK_CLEAR, TILE, SPECIAL_ICON, srand, inClearing, treeKit: () => this.treeKit() });
    // the city / greenery type emblems over the tiles, in the owner's colour (tile_badges.js)
    this.badges = new TileBadges(this);
    setEnv(this.tileArt.envTex());                  // (matnorm.js: the env map every standard material shares)


    this.board = new THREE.Group();
    this.scene.add(this.board);
    const pu = this.pmat.uniforms;
    this.water = waterMaterial({ uHoleAge: pu.uHoleAge, uHoles: pu.uHoles, uHoleT: pu.uHoleT, uHoleN: pu.uHoleN, uScale: pu.uScale, uHexR: pu.uHexR, uCh: pu.uCh, uChN: pu.uChN });
    // one water surface over the whole board: visible only where the terrain
    // has sunk below it, so neighbouring oceans are one body of water
    const shell = new THREE.SphereGeometry(R + WATER_LEVEL, 320, 110, 0, Math.PI * 2, 0, THETA_MAX * 1.3);
    shell.rotateX(Math.PI / 2);                     // cap around +Z, the board centre
    this.waterShell = new THREE.Mesh(shell, this.water);
    this.waterShell.renderOrder = 4;
    this.scene.add(this.waterShell);

    this.home = new THREE.Vector3(0, -Math.sin(TILT), Math.cos(TILT)).multiplyScalar(D_HOME);
    this.slide = { x: 0, y: 0 };
    this.controls = new GlobeControls(this.camera, canvas, {
      R, home: this.home, ...CAM,
      onChange: (sl) => { this.slide = sl; this.applyOffset(); },
    });
    this.controls.cancelTween = () => { this.camTween = null; };

    this.ray = new THREE.Raycaster();
    this.ptr = new THREE.Vector2();
    this.bindPointer();
    this.resize();
    // the canvas's own CSS box is the frame for rendering, picking and centring: re-measure
    // whenever it (or the visible viewport: a phone's URL bar, a rotation) changes
    const again = () => { cancelAnimationFrame(this.rsRaf); this.rsRaf = requestAnimationFrame(() => this.resize()); };
    addEventListener('resize', () => this.resize());
    addEventListener('orientationchange', () => { again(); setTimeout(again, 350); });
    window.visualViewport?.addEventListener('resize', again);
    if (window.ResizeObserver) new ResizeObserver(again).observe(canvas);
    // no frames while the loading screen covers the canvas (app.js drops it once warmAll() is done): the shader
    // programs compile meanwhile, while the engine and the map's textures load -- the terrain bakes' first (needed
    // when the textures arrive), then the planet's (the biggest), the sea, clouds and air (hidden until the bake)
    this.booting = true;
    this.warmLater = [];                            // (clean-ups of what was left in the scene for warmAll to draw: impact.js)
    this.warmBakes();
    for (const o of [this.planet, this.waterShell, this.clouds, this.atmos]) if (o.parent) this.warmUp(o);
    this.renderer.setAnimationLoop(() => this.frame());
    this.gfxLow = gfx.low;
    gfx.onChange(() => this.applyQuality());
  }

  // ---------------------------------------------------------------- shader warm-up
  // Nothing compiles once the board is on screen (owner: "a lot of lag when the board is displayed but shaders still
  // loading"). Behind the loading screen (warmAll, called by app.js before it goes), every program the game can draw is
  // built AND drawn once: the scene with everything hidden in it (the moons' and the space cards' states, the
  // events' launches and arcs, the highlight caps...), the sky, every tile type / city look / game stage, the strikes,
  // flags, pick rings and the station. Drawn, not just compiled: drivers finish part of a program at its first draw
  // (ANGLE builds per-input-layout / per-target variants then), and the shadow pass's depth programs only exist once
  // drawn. Then the programs are pinned (never released when a material is disposed), so none is ever rebuilt.
  //
  // warmUp(root): hand the programs under root (hidden objects too) to the driver, which compiles them while the page
  // goes on -- building the next tiles, taking the engine's first view, baking the terrain. Nothing here waits for a
  // link: a program's first use does (its first draw: warmDraw, behind the loading screen), by when most of the work
  // is done. Where the browser compiles in parallel (KHR_parallel_shader_compile: most desktop GPUs) this then also
  // waits, without blocking, until each says it is linked (as renderer.compileAsync). Calls queue up, in order.
  //   opts.scene: the scene whose lights the programs are for (default this one); opts.rt: compile for that render
  //   target (a bake's: no tone mapping / sRGB output); opts.draw: then draw root once (warmDraw); opts.wait: false
  //   -- do not wait for the links (the caller draws later)
  warmUp(root, onProgress = null, opts = {}) {
    const run = () => this.warmNow(root, onProgress, opts);
    return (this.warmChain = (this.warmChain || Promise.resolve()).then(run, run));
  }
  // the loading screen's end for the board: frames from here on (and the decoration, if no warm-up settled the level)
  endBoot() { this.booting = false; if (!this.decorReady) { this.decorReady = true; this.ensureLevel(); } }
  // Decoration -- the clouds, the air's glow, the nebula, the space round Mars (space_fx.js), Jupiter and its moons,
  // the space cards' scenery, the events' launches and arcs (events_fx.js) -- is built (or put in the scene) only at
  // the levels that draw it (none of it at Low), once the level is settled (warmAll: after Auto's benchmark), so its
  // shaders are never compiled where it is not shown. A level change builds what the new level adds (levelWarm) and
  // hides what a lower one drops.
  ensureLevel() {
    if (!this.decorReady) return;
    const show = !gfx.low;
    for (const o of [this.clouds, this.atmos]) { if (show && !o.parent) this.scene.add(o); else if (!show && o.parent) this.scene.remove(o); }
    if (show && !this.nebulaMesh) this.scene.add(this.nebulaMesh = PERF_B ? bakedNebula(this.renderer) : nebula());
    if (show && !this.jupiter && this.jupiterAt) this.makeJupiter(...this.jupiterAt);
    this.moonFx.space.ensure?.(); this.moonFx.space.ensureLevel?.();
    this.spaceCards.ensure?.();
    for (const f of this.levelHooks) f();
    for (const o of [this.nebulaMesh, ...(this.jupiterParts || [])]) if (o) o.visible = show;
  }
  async warmNow(root, onProgress, { scene = this.scene, camera = this.camera, rt = null, draw = false, wait = true } = {}) {
    const r = this.renderer, prev = r.getRenderTarget(), parallel = r.extensions.has('KHR_parallel_shader_compile');
    // one object per distinct program input: its material(s), its kind, the geometry's attributes
    const list = [], seen = new Set();
    root.traverse((o) => {
      if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material) return;
      if (!NOMERGE) normObject(o);                       // (fewer program variants: matnorm.js)
      const a = o.geometry?.attributes || {};
      const k = [].concat(o.material).map((m) => m.id).join(',') + `|${o.type}|${Object.keys(a).sort().join(',')}|${a.color?.itemSize || 0}|${o.geometry?.morphAttributes?.position?.length || 0}`;
      if (!seen.has(k)) { seen.add(k); list.push(o); }
    });
    // handed to the driver (no link waited for here: see warmUp)
    const mats = new Set();
    let t0 = performance.now();
    for (let i = 0; i < list.length; i++) {
      const o = list[i], kids = o.children;
      o.children = [];                                   // (compile() walks the subtree: this object's own materials only)
      r.setRenderTarget(rt);
      try {
        r.compile(o, camera, scene);
        for (const m of [].concat(o.material)) mats.add(m);
      } finally { o.children = kids; r.setRenderTarget(prev); }
      if (performance.now() - t0 > (this.booting ? BOOT_SLICE_MS : 8)) { onProgress?.((i + 1) / list.length); await nextSlot(); t0 = performance.now(); }
    }
    // in parallel: wait (without blocking) until the driver says each is linked
    while (parallel && wait && mats.size) {
      for (const m of mats) { const p = r.properties.get(m).currentProgram; if (!p || p.isReady()) mats.delete(m); }
      if (mats.size) await new Promise((res) => setTimeout(res, 10));
    }
    if (draw) await this.warmDraw(root);
    onProgress?.(1);
  }
  // what a draw of o depends on: its program(s), vertex layout, shadow casting (drivers build variants for these);
  // active: only the attributes its programs read (asks the driver: the programs must be linked -- they are drawn next)
  drawKey(o, active = false) {
    const r = this.renderer, a = o.geometry?.attributes || {}, progs = [].concat(o.material).map((m) => r.properties.get(m).currentProgram);
    const used = active && progs.every(Boolean) ? new Set(progs.flatMap((p) => Object.keys(p.getAttributes()))) : null;
    return [].concat(o.material).map((m, i) => progs[i]?.id ?? 'm' + m.id).join(',')
      + (o.castShadow ? '/s' + (o.customDepthMaterial?.id ?? '') : '') + (o.isInstancedMesh ? '/i' + (o.instanceColor ? 'c' : '') : '')
      + '/' + Object.keys(a).filter((n) => !used || used.has(n)).sort().map((n) => `${n}:${a[n].itemSize}:${a[n].array?.constructor?.name}:${a[n].normalized ? 1 : 0}`).join(',');
  }
  // Draw everything under root once -- hidden objects too (made visible for the draw, frustum culling off, an empty
  // instance / draw range given one) -- to the canvas, scissored to one pixel, shadow pass included: a few programs'
  // objects per draw (the others moved to a layer the camera skips), a frame between draws (the loading screen moves)
  async warmDraw(root) {
    const r = this.renderer, cam = this.camera, OFF = 1 << 31;
    const byProg = new Map();
    this.drawnKeys ||= new Set();
    root.traverse((o) => {
      if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material) return;
      const id = this.drawKey(o, true);
      if (!byProg.has(id) && !this.drawnKeys.has(id)) byProg.set(id, o);
    });
    for (const id of byProg.keys()) this.drawnKeys.add(id);              // (drawn once per page: a later warm-up skips them)
    const groups = [...byProg.values()].map((o) => [o]);
    if (!groups.length) return;
    const sc = this.scene, all = [];
    sc.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) all.push(o); });
    const masks = new Map(all.map((o) => [o, o.layers.mask]));
    const temp = [];                                     // [object, key, old value] to put back
    const set = (o, k, v) => { if (o[k] !== v) { temp.push([o, k, o[k]]); o[k] = v; } };
    const sm = r.shadowMap, sh = this.sun.shadow, size = sh.mapSize.x;
    if (!this.warmShadowSmall) { sh.map?.dispose(); sh.map = null; sh.mapSize.setScalar(64); }   // (the size is not part of any program)
    try {
      for (let i = 0; i < groups.length; i += 4) {
        for (const o of all) o.layers.mask = OFF;
        for (const g of groups.slice(i, i + 4)) for (const o of g) {
          o.layers.mask = 1;
          set(o, 'frustumCulled', false);
          for (let p = o; p; p = p.parent) set(p, 'visible', true);
          for (const m of [].concat(o.material)) set(m, 'visible', true);
          if (o.isInstancedMesh && !o.count) set(o, 'count', 1);
          const dr = o.geometry?.drawRange;
          if (dr && dr.count === 0) set(dr, 'count', Infinity);
        }
        sm.needsUpdate = true;
        r.setScissor(0, 0, 1, 1); r.setScissorTest(true);
        try { r.render(sc, cam); } finally {
          r.setScissorTest(false);
          for (let j = temp.length - 1; j >= 0; j--) { const [o, k, v] = temp[j]; o[k] = v; }
          temp.length = 0;
        }
        await nextSlot();
      }
    } finally {
      for (const [o, m] of masks) o.layers.mask = m;
      if (!this.warmShadowSmall) { sh.map?.dispose(); sh.map = null; sh.mapSize.setScalar(size); }   // (the full-size map is made on the next frame)
      this.shadowDirty = true;
    }
  }
  // the terrain bakes a real map runs (planet.js), compiled ahead of its textures (the relief shadows' only where this
  // level has them: levelWarm adds it when a level change turns them on)
  warmBakes() {
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    return Promise.all(bakeWarmList(this.terrainShadowN() > 0, PERF_C).map(({ scene, camera }) => this.warmUp(scene, null, { scene, camera, rt }))).finally(() => rt.dispose());
  }
  // (three.js releases a program when its last material is disposed -- a picked hex's ring, a map switch's board -- and
  // would compile it again the next time, in play: every program is kept for the page's life)
  pinPrograms() { for (const p of this.renderer.info.programs) if (!p.pinned) { p.pinned = true; p.usedTimes++; } }
  // A graphics level change in play (Auto stepping down, the settings menu): what the new level draws that is not
  // compiled yet -- its tiles' variants, the comet, the relief-shadow bake -- is compiled and drawn now, the board's
  // frames held, behind a short notice (onBusy: app/chrome.js) when it takes a moment. Stepping down needs few or
  // none (a lower level draws a subset); nothing compiles unless a level change asks for it.
  levelWarm() {
    const run = async () => {
      const r = this.renderer, n0 = r.info.programs.length, t0 = performance.now();
      const notice = setTimeout(() => this.onBusy?.(true), 150);
      this.hold = true;
      try {
        this.ensureLevel();
        if (this.terrainShadowN() > 0) await this.warmBakes();
        if (this.bakeLater) { this.bakeLater = false; this.bakeShadow(); }
        await this.warmUp(this.scene, null, { draw: true });
        await this.prewarmTiles('all'); await this.prewarmTiles('now'); await this.drawReps();
        this.pinPrograms();
      } catch (e) { console.warn('level warm-up', e); }
      finally { clearTimeout(notice); this.hold = false; this.onBusy?.(false); this.shadowDirty = true; }
      if (gfx.stats) console.info(`[gfx] level ${gfx.level}: ${r.info.programs.length - n0} new programs in ${(performance.now() - t0).toFixed(0)} ms`);
    };
    return (this.levelChain = (this.levelChain || Promise.resolve()).then(run, run));
  }
  // Before the loading screen goes (app.js): everything, as above. onProgress(0..1) for the loading bar. Resolves when
  // nothing is left to compile; frames from then on
  async warmAll(onProgress = null) {
    const r = this.renderer, t0 = performance.now(), n0 = r.info.programs.length;
    pmark('warm');
    const step = (a, b) => (f) => onProgress?.(a + (b - a) * f);
    const sh = this.sun.shadow;
    sh.map?.dispose(); sh.map = null; sh.mapSize.setScalar(64); this.warmShadowSmall = true;
    // (programs are handed to the driver as early as they are known and drawn as late as can be: it compiles them
    // while the page builds the tiles)
    try {
      await this.warmUp(this.scene, step(0, 0.1), { wait: false });   // the planet, the board: every program, hidden ones too
      // (no loading-screen benchmark: it cost ~3 s on a first visit. Auto starts at its guess -- the device,
      // the chip's name (quality.js autoStart / noteGpu) -- and steps down in play; slow at Low, the 2D map is offered)
      onProgress?.(0.15); pmark('bench');
      this.decorReady = true; this.ensureLevel();                       // that level's decoration
      if (this.spaceCards.built) this.spaceCards.prewarm?.();
      await this.warmUp(this.scene, step(0.15, 0.2), { wait: false });
      await this.earlyWarm;                                             // the tiles' programs, started at setMap (warmEarly) ...
      await this.prewarmTiles('all', step(0.2, 0.55));                 // ... or now: every tile and city look, the extras
      await this.prewarmTiles('now', step(0.55, 0.65));                // (a restored game's own stage, if it looks different)
      pmark('warmTiles');
      await this.warmUp(this.scene, step(0.65, 0.75), { draw: true }); // the scene: every object drawn once
      pmark('warmScene');
      await this.drawReps(); onProgress?.(0.95);                        // the tiles' programs drawn once
      await this.warmUp(this.scene, null, { draw: true });            // (what a level change rebuilt; what others queued: strikes...)
    } catch (e) { console.warn('warm-up', e); }
    finally { sh.map?.dispose(); sh.map = null; sh.mapSize.setScalar(this.shadowSize()); this.warmShadowSmall = false; this.shadowDirty = true; }
    // pinned: three.js releases a program when its last material is disposed (a picked hex's ring, a map switch's
    // board): it would be compiled again the next time -- after the loading screen
    this.pinPrograms();
    for (const f of this.warmLater.splice(0)) f();
    pmark('warmDone');
    this.warmed = { ms: Math.round(performance.now() - t0), programs: r.info.programs.length, compiled: r.info.programs.length - n0 };
    if (gfx.stats) console.info(`[gfx] warm-up done: ${this.warmed.programs} programs (${this.warmed.compiled} in warmAll) in ${this.warmed.ms} ms`);
    this.endBoot();
  }

  // ---------------------------------------------------------------- quality (quality.js)
  // High = the full look; Medium / Low thin the decoration only (never a tile icon,
  // owner marker, label or anything the game shows)
  prCap() { return Math.min(devicePixelRatio, Math.max(Math.min(1, gfx.res + 0.25), gfx.pick(1.25, 1.5, 2) * gfx.res)); }   // (res: quality.js, Auto at Low only)
  shadowSize() { return gfx.pick(1024, 2048, this.mobile ? 2048 : 4096); }
  terrainShadowN() { return this.mobile || gfx.low ? 0 : 8; }
  planetSegs() { return gfx.pick([320, 240], [360, 270], this.mobile ? [360, 270] : [560, 420]); }
  // [perf] planet.js basinSlack: how far below its corners' the basin's distance can be inside a triangle of the planet
  // / the water shell, board units. Its longest edge (a degree of arc is 1/scale board units, stretched up to 1.25x
  // toward the cap's rim by the azimuthal projection; x1.01: chord vs arc) -- the oceans' hexagons and the channels'
  // centre lines are true distances (they move at most 1 per unit) -- plus, per channel segment, what its tapering
  // radius and fill / deep flags (planet.js basinAt) can add across that edge. Called when the map, the planet's
  // segments or the channels (tiles/valley.js uploadWater) change
  basinSkip() {
    const pu = this.pmat.uniforms, wu = this.water?.uniforms;
    if (!this.scale) { pu.uBSkip.value = 1e9; if (wu) wu.uBSkip.value = 1e9; return; }
    const A = pu.uCh.value, N = pu.uChN.value;
    const flags = (w) => { if (w >= 7.5) w -= 8; if (w >= 3.5) w -= 4; const k = w >= 1.5 ? 1 : 0; return [w - 2 * k, k]; };
    const margin = (rad) => {
      const h = rad * 1.25 * 1.01 / this.scale;
      let t = 0;
      for (let i = 1; i < N; i++) {
        const p = A[i - 1], q = A[i];
        if (q.z < 0) continue;
        const [fp, kp] = flags(p.w), [fq, kq] = flags(q.w), len = Math.hypot(q.x - p.x, q.y - p.y);
        t = Math.max(t, (Math.abs(q.z - Math.abs(p.z)) + 0.15 * Math.abs(fq - fp) + 0.14 * Math.abs(kq - kp)) * Math.min(1, h / Math.max(len, 1e-9)));
      }
      return h + t + 0.005;
    };
    const [ws, hs] = this.planetSegs(), ww = this.waterShell?.geometry.parameters;
    pu.uBSkip.value = margin(Math.hypot(2 * Math.PI / ws, Math.PI / hs));
    if (wu && ww) wu.uBSkip.value = margin(Math.hypot(ww.phiLength / ww.widthSegments, ww.thetaLength / ww.heightSegments));
  }
  cloudOct() { return this.mobile ? 3 : gfx.pick(3, 4, 5); }
  applyQuality() {
    this.renderer.setPixelRatio(this.prCap()); this.resize();
    const sz = this.shadowSize(), sh = this.sun.shadow;
    if (sh.mapSize.x !== sz) { sh.mapSize.setScalar(sz); sh.map?.dispose(); sh.map = null; }
    this.shadowDirty = true;
    const n = this.terrainShadowN();
    // (the relief-shadow bake: at once when it goes away or shrinks; when it comes on, levelWarm compiles its shader first)
    if (this.pmat.uniforms.uShadowN.value !== n || this.shadowRT?.width !== this.shadowBakeSize()) { this.pmat.uniforms.uShadowN.value = n; if (!n || this.booting || bakeReady()) this.bakeShadow(); else this.bakeLater = true; }
    const [ws, hs] = this.planetSegs(), pg = this.planet.geometry;
    if (pg.parameters.widthSegments !== ws) { const g = new THREE.SphereGeometry(R, ws, hs); this.planet.geometry = PERF_B ? frontOnly(g, this.homeDir) : g; pg.dispose(); }
    this.basinSkip();
    this.cmat.uniforms.uOct.value = this.cloudOct();   // (a uniform: no new program)
    this.cloudField?.setOct(this.cloudOct(), performance.now() / 1000);
    // tiles: Low builds forests without undergrowth, no mist (a rebuild in place, never animated)
    if (this.gfxLow !== gfx.low) { this.gfxLow = gfx.low; this.rebuildTiles(); }
    if (!this.booting) this.levelWarm();             // (behind the loading screen warmAll does it)
  }
  rebuildTiles() {
    for (const [space, t] of this.tiles) {
      if (this.cells[space]?.colony || t.userData.animating) continue;
      const [type, owner] = t.userData.key.split(':').map(Number);
      const n = this.makeTile(space, type, owner);
      n.userData.key = t.userData.key; n.userData.xkey = t.userData.xkey;
      n.position.copy(t.position);
      this.board.remove(t); t.traverse((o) => o.geometry?.dispose());
      this.board.add(n); this.tiles.set(space, n);
    }
    this.shadowDirty = true;
  }
  // Every tile's shader programs compiled -- and drawn once -- before they are needed: without this the first city /
  // forest / special tile of a game compiles ~40 programs at the moment it is placed. Each tile type and city look is
  // built hidden at a few free hexes, its programs handed to the driver (warmUp), one object per program and vertex
  // layout kept aside (this.warmReps, drawn once by drawReps), the rest thrown away (the materials are kept, so the
  // programs stay cached). A few tiles at a time, so the loading screen keeps moving; the driver compiles while the
  // page builds the next ones.
  //   prewarmTiles('all')  the three looks a tile has over a game (tile_art.js fstage: cold, thawing, grown) and the odds
  //                        and ends built in play (birds, dust, claim flag, pick ring, the Space Haven's station). From
  //                        setMap -- while the engine's first view, the terrain and the rest of the load go on -- where
  //                        the level is settled by then (warmEarly), else from warmAll
  //   prewarmTiles('now')  the game's own stage: the looks none of those has (a restored game's)
  // onProgress(0..1) for the loading bar.
  async prewarmTiles(phase = 'all', onProgress = null) {
    const land = this.cells.filter((c) => c && !c.colony), art = this.tileArt, r = this.renderer;
    const now = { ...art.st }, cold = { gen: 1, temp: -30, oxy: 0, oceans: 0 }, mid = { gen: 6, temp: -16, oxy: 6, oceans: 4 }, warm = { gen: 11, temp: 6, oxy: 13, oceans: 8 };
    const stages = phase === 'all' ? [cold, mid, warm] : [now];
    const key = 'all@' + gfx.level;                       // (programs do not depend on the map: once per page and level)
    if (!land.length || (phase === 'all' && (this.prewarmed ||= new Set()).has(key))) return;
    if (phase === 'all') this.prewarmed.add(key);
    const t0 = performance.now(), parallel = r.extensions.has('KHR_parallel_shader_compile');
    const TYPES = [TILE.CITY, TILE.GREENERY, TILE.OCEAN, TILE.CAPITAL, TILE.COMMERCIAL, TILE.LAVA, TILE.MOHOLE, TILE.PRESERVE, TILE.NUCLEAR, TILE.RESTRICTED, TILE.INDUSTRIAL, TILE.ECO, TILE.MINING_RIGHTS, TILE.MINING_AREA];
    const CITIES = ['Domed Crater', 'Cupola City', 'Research Outpost', 'Noctis City', 'Underground City', 'Immigrant City', 'Urbanized Area', 'Open City', 'Lava Tube Settlement', 'Corporate Stronghold', 'Early Settlement'];
    // the jobs: [stage, type, card name | null, cell] -- one per look: a tile whose look key (tile_art.js xkey, what
    // decides a rebuild in play) is one already built at this level is the same tile, the same programs
    const jobs = [], looks = (this.prewarmLooks ||= {})[gfx.level] ||= new Set();
    for (const st of stages) {
      const free = land.filter((c) => !this.tiles.has(c.i)), used = new Set();
      const take = (ok = () => true) => { const c = free.find((x) => !used.has(x.i) && ok(x)); if (c) used.add(c.i); return c; };
      const job = (ty, name, cell) => {
        if (!cell) return;
        const st0 = { ...art.st }, src0 = this.tileSrc;
        let k;
        try { Object.assign(art.st, st); this.tileSrc = name ? { [cell.i]: name } : {}; k = `${ty}|${name || ''}|${art.xkey(cell.i, ty)}`; } finally { Object.assign(art.st, st0); this.tileSrc = src0; }
        if (looks.has(k)) return;
        looks.add(k); jobs.push([st, ty, name, cell]);
      };
      for (const ty of TYPES) job(ty, null, take());
      for (const n of CITIES) if (this.variedTiles || /Domed Crater|Tharsis/.test(n)) job(TILE.CITY, n, take());   // (the standard tileset: only these keep their own looks)
      for (const n of ['Mangrove', 'Protected Valley']) job(TILE.GREENERY, n, take());   // (TileArt: tidal roots in shallow water; the dam)
      for (const sty of this.variedTiles ? ['metro', 'dome', 'arcology', 'spires'] : ['metro']) job(TILE.CITY, null, take((c) => { const s0 = this.tileSrc; this.tileSrc = {}; const ok = art.cityStyle(c.i) === sty; this.tileSrc = s0; return ok; }));
    }
    const todo = jobs;
    if (!todo.length && phase !== 'all') return;
    const wait = nextSlot, budget = this.booting ? BOOT_SLICE_MS : 10;   // (ms of tile building per slice)
    const keep = this.warmKeep ||= new Set();
    let done = 0;
    const progs0 = r.info.programs.length;
    // a slice: its programs handed over, one object per program + layout kept for drawReps, the rest thrown away
    const slice = async (grp) => {
      this.board.add(grp);
      await this.warmUp(grp, null, { wait: false });
      const reps = this.warmReps ||= Object.assign(new THREE.Group(), { visible: false }), seen = this.repKeys ||= new Set(), pick = [];
      grp.traverse((o) => {
        if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material) return;
        const k = this.drawKey(o);
        if (seen.has(k) || this.drawnKeys?.has(k)) return;
        seen.add(k); pick.push(o);
      });
      for (const o of pick) { o.removeFromParent(); reps.add(o); }
      if (pick.length && !reps.parent) this.board.add(reps);
      this.board.remove(grp);
      grp.traverse((o) => { if (o.geometry && !keep.has(o.geometry)) o.geometry.dispose(); });
    };
    try {
      while (done < todo.length) {
        await wait();
        if (!this.cells.length) break;
        const grp = new THREE.Group(); grp.visible = false;
        // build (synchronously: the game never sees the borrowed stage / card names)
        const st0 = { ...art.st }, src0 = this.tileSrc, ts = performance.now();
        try {
          while (done < todo.length && (performance.now() - ts < budget || !grp.children.length)) {
            const [st, ty, name, cell] = todo[done++];
            Object.assign(art.st, st);
            this.tileSrc = name ? { [cell.i]: name } : {};
            grp.add(this.makeTile(cell.i, ty, done % 2));
          }
        } finally { Object.assign(art.st, st0); this.tileSrc = src0; }
        if (gfx.stats && performance.now() - ts > 150) console.info(`[gfx] prewarm ${phase}: ${grp.children.length} tile(s) built in ${(performance.now() - ts).toFixed(0)} ms`);
        await slice(grp);
        onProgress?.(done / (todo.length + 1));
      }
      if (phase === 'all' && this.cells.length) {
        // the odds and ends built later in play
        await wait();
        const grp = new THREE.Group(); grp.visible = false;
        grp.add(this.makeClaim(land[0], 0));
        art.prewarmExtras?.(grp);
        grp.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, R], 3)), new THREE.PointsMaterial({ color: 0xd8a070, size: 0.05, transparent: true, opacity: 0.9, depthWrite: false })));
        grp.add(new THREE.Mesh(this.capGeo(land[0], 0.12, 1.05, 2), new THREE.MeshBasicMaterial({ color: 0xfff27a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true })));   // (marks.js: one pass)
        // the Space Haven's station (stationModules), whose shared kit must survive the clean-up
        const K = this.stationKit(), skin = this.stationSkin;
        keep.add(K.solar).add(K.hull).add(K.ring).add(K.band);
        grp.add(new THREE.Mesh(K.solar, K.solarMat), new THREE.Mesh(K.hull, K.hullMat), new THREE.Mesh(K.band, new THREE.MeshBasicMaterial({ color: 0xffffff })),
          new THREE.Mesh(K.ring, new THREE.MeshStandardMaterial({ map: skin.map, emissiveMap: skin.glow, emissive: 0xffffff, emissiveIntensity: 2.4, metalness: 0.45, roughness: 0.42 })));
        await slice(grp);
      }
      onProgress?.(1);
    } catch (e) { console.warn('prewarm tiles', e); }
    art.applyStage();
    this.shadowDirty = true;
    if (gfx.stats) console.info(`[gfx] tiles prewarmed (${phase}: ${todo.length} tiles, ${r.info.programs.length - progs0} programs${parallel ? ', parallel compile' : ''}) in ${(performance.now() - t0).toFixed(0)} ms`);
  }
  // the tiles' kept objects (prewarmTiles) drawn once, then thrown away
  async drawReps() {
    const reps = this.warmReps;
    if (!reps) return;
    this.warmReps = null;
    const tc = performance.now();
    try { await this.warmUp(reps, null, { draw: true }); } finally {
      this.board.remove(reps);
      reps.traverse((o) => { if (o.geometry && !this.warmKeep?.has(o.geometry)) o.geometry.dispose(); });
      this.repKeys?.clear();
    }
    if (gfx.stats) console.info(`[gfx] tile programs drawn in ${(performance.now() - tc).toFixed(0)} ms`);
  }
  // As soon as the map is known (setMap, behind the loading screen) and the level is settled -- chosen, learned on this
  // device before, or a software renderer's Low: Auto's first look at a device waits for warmAll -- the tiles' programs
  // start compiling (prewarmTiles), while the engine's first view, the terrain bake and the rest of the load go on
  warmEarly() {
    if (!this.booting || this.earlyWarm || (gfx.setting === 'auto' && !gfx.learned && !gfx.low)) return;
    this.earlyWarm = this.prewarmTiles('all').catch((e) => console.warn('prewarm tiles', e));
  }
  // the regional relief's cast shadows (terrain_fx.js regShadow): the sun never moves
  // relative to the planet, so the march runs once per map into a texture instead of
  // for every pixel of every frame
  shadowBakeSize() { return this.terrainShadowN() > 0 ? gfx.pick(0, 1024, 2048) : 0; }
  bakeShadow() {
    const u = this.pmat.uniforms, size = this.shadowBakeSize(), rh = this.regTex?.[1];
    this.shadowRT?.dispose(); this.shadowRT = null; u.uSH.value = BLANK_TEX;
    if (!size || !rh || u.uReg.value < 0.5) return;
    this.shadowRT = bakeShadow(this.renderer, rh, size, u.uShadowN.value);
    u.uSH.value = this.shadowRT.texture;
  }
  // [perf A/B, arm C] the regional relief's gradient, baked per map (planet.js bakeRegGrad): one texture read a pixel
  // instead of 16
  bakeGrad() {
    const u = this.pmat.uniforms, [rc, rh] = this.regTex || [];
    this.gradRT?.dispose(); this.gradRT = null; u.uRG.value = BLANK_TEX; u.uRGOn.value = 0;
    if (!PERF_C || !rh || u.uReg.value < 0.5) return;
    this.gradRT = bakeRegGrad(this.renderer, rc, rh, rh.image?.naturalWidth || rh.image?.width || 1024);
    u.uRG.value = this.gradRT.texture; u.uRGOn.value = 1;
  }

  glowTex(color) {
    return canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, color); gr.addColorStop(0.2, color + 'aa'); gr.addColorStop(1, 'transparent'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  }
  img(url) {
    if (!this.texCache.has(url)) this.texCache.set(url, new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = url; }));
    return this.texCache.get(url);
  }
  // a canvas texture that paints itself once its images arrive
  lazyTex(key, w, h, draw, urls) {
    if (this.texCache.has(key)) return this.texCache.get(key);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    this.texCache.set(key, t);
    Promise.all(urls.map((u) => this.img(u))).then((ims) => { draw(c.getContext('2d'), w, h, ims); t.needsUpdate = true; });
    return t;
  }

  // insets: the HUD panels' reach into the canvas, in CSS px from the canvas's own edges
  setInsets(ins) { this.insets = ins; this.resize(); }
  // the canvas's CSS size: what the drawing buffer is stretched over (100vh on a phone can be
  // taller than innerHeight while the URL bar shows), so never innerWidth / innerHeight
  viewSize() { const c = this.canvas; return { w: c.clientWidth || innerWidth, h: c.clientHeight || innerHeight }; }
  resize() {
    const { w, h } = this.viewSize();
    if (this.renderer.domElement.width !== Math.floor(w * this.renderer.getPixelRatio()) || this.renderer.domElement.height !== Math.floor(h * this.renderer.getPixelRatio())) this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const ins = this.insets || { l: 0, r: 0, t: 0, b: 0 };
    // fit the globe into the free area between the HUD panels (at the home distance)
    const fw = Math.max(160, w - ins.l - ins.r), fh = Math.max(160, h - ins.t - ins.b);
    const half = Math.tan(Math.asin(R / D_HOME) * 1.06);
    const tv = Math.max(half * h / fh, half * w / fw / (w / h));
    this.camera.fov = Math.min(85, 2 * Math.atan(tv) * 180 / Math.PI);
    this.applyOffset();
  }
  // keep the globe centred in the free area, plus the controls' pan slide
  applyOffset() {
    const { w, h } = this.viewSize(), ins = this.insets || { l: 0, r: 0, t: 0, b: 0 };
    const fw = Math.max(160, w - ins.l - ins.r), fh = Math.max(160, h - ins.t - ins.b);
    const sl = this.slide || { x: 0, y: 0 };
    this.camera.setViewOffset(w, h, -(ins.l - ins.r) / 2 - sl.x * fw, -(ins.t - ins.b) / 2 - sl.y * fh, w, h);
    this.camera.updateProjectionMatrix();
  }

  // ---------------------------------------------------------------- projection
  // board-plane point (hex units, y down) -> the sphere. Azimuthal
  // equidistant about +Z: distances from the board centre are kept, so edge
  // hexes keep their true shape on the sphere (only ~9% narrower at the rim)
  // instead of being stretched to look flat from one camera.
  project(bx, by, lift = 0) {
    const r = Math.hypot(bx, by), th = r * this.scale;
    const k = r > 1e-9 ? Math.sin(th) / r : this.scale;
    return new THREE.Vector3(bx * k, -by * k, Math.cos(th)).normalize().multiplyScalar(R + lift);
  }

  // The planet under the board: every map = the real Mars region, baked offline
  // (web/assets/maps/<key>/) with its named volcanoes and
  // landmarks warped onto their hexes; an unknown key falls back to the
  // board image (assets/mars_disc.jpg) over procedural terrain. Switching disposes the previous bake.
  setTerrain(key) {
    const real = key && Object.values(MAP_KEYS).includes(key);
    const k = real ? key : 'board-image';
    if (this.terrainKey === k) return this.terrainReady;
    this.terrainKey = k;
    const tok = this.terrainTok = {};
    let ready; this.terrainReady = new Promise((r) => { ready = r; });
    // the globe stays hidden until this map's terrain is baked: never a flash of the
    // previous (or a placeholder) Mars under the new board
    const parts = [this.planet, this.clouds, this.waterShell, this.board];
    for (const o of parts) if (o) o.visible = false;
    const done = () => { for (const o of parts) if (o) o.visible = true; pmark('terrain'); ready(); };
    const u = this.pmat.uniforms;
    const swap = (rt, fields) => {
      u.uT.value = rt.texture; this.terrainRT?.dispose(); this.terrainRT = rt;
      if (fields) { u.uF.value = fields.texture; this.fieldsRT?.dispose(); this.fieldsRT = fields; }
    };
    const clearReg = () => { for (const t of this.regTex || []) t.dispose(); this.regTex = null; u.uReg.value = 0; u.uIce.value = 0; u.uRegBright.value = 1; u.uRegRel.value = 1; u.uRC.value = BLANK_TEX; u.uRH.value = BLANK_TEX; this.bakeShadow(); this.bakeGrad(); };
    if (!real) {
      flattenMarsImage(asset('mars_disc.jpg'), 317, 309, 224).then((tex) => {
        if (this.terrainTok !== tok) return;
        clearReg(); u.uCapK.value = 1;
        swap(bakeTerrain(this.renderer, tex), this.fieldsReal || !this.fieldsRT ? bakeFields(this.renderer) : null);
        this.fieldsReal = false;
        tex.dispose();
        done();
      }).catch((e) => { console.warn('mars image', e); done(); });
      return this.terrainReady;
    }
    // only this map's textures, and the light set on phones / small screens
    const light = innerWidth * devicePixelRatio < 1400 || this.renderer.capabilities.maxTextureSize < 4096;
    const sfx = light ? '_1k' : '';
    const L = new THREE.TextureLoader();
    const load = (f, mip) => new Promise((res, rej) => {
      const url = asset(`maps/${k}/${f}`, `v=${MAP_TEX_V}`);
      const got = (t) => { t.colorSpace = THREE.NoColorSpace; if (!mip) t.generateMipmaps = false, t.minFilter = THREE.LinearFilter; else t.anisotropy = 4; res(t); };
      // already on its way since the page started (index.html: self.TFM_PRE), else fetched now
      const im = self.TFM_PRE?.[url];
      if (im) delete self.TFM_PRE[url];
      const fresh = () => L.load(url, got, undefined, rej);
      const use = () => { if (!im.naturalWidth) return fresh(); const t = new THREE.Texture(im); t.needsUpdate = true; got(t); };
      if (!im) fresh();
      else if (im.complete) use();
      else { im.onload = use; im.onerror = fresh; }
    });
    Promise.all([load(`globe${sfx}.webp`), load('globe_h.webp'), load(`region${sfx}.webp`, true), load(`region_h${sfx}.webp`, true)]).then(([gc, gh, rc, rh]) => {
      if (this.terrainTok !== tok) { for (const t of [gc, gh, rc, rh]) t.dispose(); return; }
      pmark('tex');
      gh.wrapS = THREE.RepeatWrapping; gh.needsUpdate = true;
      clearReg();
      const raw = k === 'tharsis' ? 1 : 0;           // Tharsis' textures are already graded (the board image's look)
      swap(bakeReal(this.renderer, gc, gh, raw), bakeFields(this.renderer, gh));
      u.uRaw.value = raw;
      this.fieldsReal = true;
      gc.dispose(); gh.dispose();
      this.regTex = [rc, rh];
      u.uRC.value = rc; u.uRH.value = rh; u.uReg.value = 1; u.uCapK.value = 0; u.uIce.value = k === 'hellas' ? 0.4 : 0;
      // Hellas a little darker and flatter (option 1 of the review)
      u.uRegBright.value = k === 'hellas' ? 0.92 : 1; u.uRegRel.value = k === 'hellas' ? 0.75 : 1;
      this.bakeShadow(); this.bakeGrad();
      done();
    }).catch((e) => { console.warn('map terrain', k, e); done(); });
    return this.terrainReady;
  }

  // free everything on the board group (per-cell geometry etc.) before a rebuild
  clearBoard() {
    this.boardGen = (this.boardGen || 0) + 1;
    if (this.ghost) this.ghost = null;
    this.board.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material?.userData?.own) { o.material.map?.dispose(); o.material.dispose(); }
    });
    this.board.clear();
    this.tiles = new Map();
    this.claimMarks = new Map();
    this.highlighted = new Set();
    this.holeT = new Map(); this.holeBorn = new Map(); this.holeOrder = []; this.holeFilling = new Set();
    const hu = this.pmat.uniforms; hu.uHoleN.value = 0; hu.uChN.value = 0; this.tileArt?.pvFill?.clear();
    this.badges?.clear();
    this.animated = this.animated.filter((m) => !m.parent || m.parent.parent !== this.board);
  }

  setMap(map, mapId) {
    this.map = map;
    const key = map.key || MAP_KEYS[mapId] || 'tharsis';
    this.mapId = mapId ?? +(Object.entries(MAP_KEYS).find(([, v]) => v === key)?.[0] ?? 0);
    const labels = MAP_LABELS[this.mapId];
    this.clearBoard();
    this.moonFx.reset();
    this.spaceCards.reset();
    this.cells = [];
    this.setTerrain(key);
    const land = map.spaces.filter((s) => s.kind !== 2);
    const uv = (s) => [s.x + (s.y % 2 ? 0.5 : 0), s.y * 1.5 * HEX_R];
    const us = land.map((s) => uv(s)[0]), vs = land.map((s) => uv(s)[1]);
    this.u0 = (Math.min(...us) + Math.max(...us)) / 2;
    this.v0 = (Math.min(...vs) + Math.max(...vs)) / 2;
    let rmax = 0;
    for (const s of land) {
      const [u, v] = uv(s);
      for (let k = 0; k < 6; k++) { const a = Math.PI / 2 + k * Math.PI / 3; rmax = Math.max(rmax, Math.hypot(u - this.u0 + Math.cos(a) * HEX_R, v - this.v0 - Math.sin(a) * HEX_R)); }
    }
    this.scale = THETA_MAX / rmax;
    this.pmat.uniforms.uBoard.value = this.project(rmax * 1.02, 0).normalize().z;
    this.pmat.uniforms.uScale.value = this.scale; this.basinSkip();
    this.pmat.uniforms.uHexR.value = HEX_R * 0.95;
    this.cmat.uniforms.uBoard.value = this.pmat.uniforms.uBoard.value;

    this.cellKeys = new Set();                       // the hex textures this map uses (cellTex)
    let colonyIdx = 0;
    for (const s of map.spaces) {
      let cell;
      if (s.kind === 2) {
        const side = colonyIdx++ === 0 ? -1 : 1;
        // just outside the rim, diagonally up-left / up-right in the home view
        const hf = this.home.clone().normalize(), hr = new THREE.Vector3(1, 0, 0), hu = hf.clone().cross(hr).normalize();
        let center = hf.clone().multiplyScalar(0.3).addScaledVector(hr, side * 0.78).addScaledVector(hu, 0.74).normalize().multiplyScalar(R * 1.3);
        const up = hf.clone().multiplyScalar(1).addScaledVector(hr, side * 0.15).normalize();
        const east = new THREE.Vector3(0, 1, 0).cross(up).normalize();
        const north = up.clone().cross(east);
        let sz = R * this.scale * 0.95;
        // Ganymede Colony: Phobos' mirror image across the board's centre line, at the same depth -- so the
        // two stay symmetric however the view turns. A little larger: it's a big moon
        if (/ganymede/i.test(s.name || '')) sz *= 1.15;
        const c0 = center, s0 = sz;
        cell = { i: s.i, colony: true, center: c0, up, east, north, proj: (dx, dy, lift = 0) => c0.clone().addScaledVector(east, dx * s0).addScaledVector(north, -dy * s0).addScaledVector(up, lift) };
      } else {
        const [u, v] = uv(s);
        const bx = u - this.u0, by = v - this.v0;
        const proj = (dx, dy, lift = 0) => this.project(bx + dx, by + dy, lift);
        const center = proj(0, 0, 0);
        const up = center.clone().normalize();
        const e2 = proj(0.2, 0, 0).sub(center).normalize();
        const north = up.clone().cross(e2).normalize();
        const east = north.clone().cross(up).normalize();
        cell = { i: s.i, colony: false, center, up, east, north, proj, bx, by };
      }
      Object.assign(cell, { kind: s.kind, name: s.kind === 2 || !labels ? s.name : labels[s.i] || '', b: s.b, volc: !!s.volc });
      this.cells[s.i] = cell;
      this.buildCell(cell);
    }
    // the previous maps' hex textures (their space names, bonuses): free them, or every map switch keeps ~10-20 more on the GPU
    for (const [k, tex] of this.texCache) if (k.startsWith('cell:') && !this.cellKeys.has(k)) { tex.dispose(); this.texCache.delete(k); }
    this.shadowDirty = true;
    this.controls.set(0, 0, D_HOME);
    this.warmEarly();                               // (the tiles' programs, from now on: behind the loading screen)
    this.buildVenus();                              // ([Venus Next] the cities off Mars follow the map's off-planet cells: cells.js)
  }

  setGlobals(temp, oxy, oceans) {
    this.tileArt.setGlobals(temp, oxy, oceans);
    const target = { o: oceans / 9, l: oxy / 14, h: (temp + 30) / 38 };
    const u = this.pmat.uniforms, from = { o: u.uOcean.value, l: u.uLife.value, h: u.uHeat.value };
    this.tween(1500, (k) => {
      u.uOcean.value = from.o + (target.o - from.o) * k;
      u.uLife.value = from.l + (target.l - from.l) * k;
      u.uHeat.value = from.h + (target.h - from.h) * k;
      this.amat.uniforms.uLife.value = u.uLife.value;
      this.amat.uniforms.uHeat.value = u.uHeat.value;
      this.cmat.uniforms.uLife.value = u.uLife.value;
      this.water.uniforms.uLife.value = u.uLife.value;
    });
  }

  // ---------------------------------------------------------------- picking
  get slots() { return this.cells; }

  lookToward(dir, dist) {
    const c = this.controls, to = c.anglesOf(dir);
    const d1 = THREE.MathUtils.clamp(dist ?? c.dist, c.dMin, c.dMax);
    const lim = c.limit(d1), m = Math.hypot(to.yaw, to.pitch);
    if (m > lim) { to.yaw *= lim / m; to.pitch *= lim / m; }
    const from = { yaw: c.yaw, pitch: c.pitch, dist: c.dist };
    if (Math.abs(from.yaw - to.yaw) + Math.abs(from.pitch - to.pitch) < 0.01 && Math.abs(from.dist - d1) < 0.05) return;
    const tw = { t0: performance.now() };
    this.camTween = tw;
    this.tween(900, (k) => {
      if (this.camTween !== tw) return;                  // the player took over
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      c.yaw = from.yaw + (to.yaw - from.yaw) * e;
      c.pitch = from.pitch + (to.pitch - from.pitch) * e;
      c.dist = from.dist + (d1 - from.dist) * e;
      c.update();
    });
  }
  // The camera is the player's: nothing moves it automatically (the whole
  // board is visible from the home view). A no-op here (board2d.js pans to it).
  ensureVisible(space) { }
  ensureVisibleAuto(space) {
    const p = this.screenOf(space);
    const ins = this.insets || { l: 0, r: 0, t: 0, b: 0 }, rc = this.canvas.getBoundingClientRect();
    const x0 = rc.left + ins.l, x1 = rc.right - ins.r, y0 = rc.top + ins.t, y1 = rc.bottom - ins.b;
    const mx = (x1 - x0) * 0.06, my = (y1 - y0) * 0.06;
    const facing = this.cells[space].colony || this.cells[space].up.dot(this.camera.position.clone().normalize()) > 0.3;
    if (p && facing && p.x > x0 + mx && p.x < x1 - mx && p.y > y0 + my && p.y < y1 - my) return;
    this.lookToward(this.cells[space].colony ? this.home.clone() : this.cells[space].up.clone().lerp(this.home.clone().normalize(), 0.4), this.controls.dist);
  }
  resetView() { this.lookToward(this.home.clone(), D_HOME); }

  bindPointer() {
    const el = this.canvas;
    let down = null;
    el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
    el.addEventListener('pointerup', (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      const touch = e.pointerType !== 'mouse';
      if (moved > (touch ? 14 : 8)) return;
      let s = this.pick(e);
      // a fingertip covers more than a hex on a phone: snap to the nearest candidate nearby
      if (touch && this.onPick && !this.highlighted.has(s)) { const n = this.nearestCandidate(e.clientX, e.clientY); if (n >= 0) s = n; }
      if (s >= 0 && this.onPick && this.highlighted.has(s)) this.onPick(s);
      else if (s >= 0 && this.onInspect) this.onInspect(s, e);
    });
    el.addEventListener('dblclick', () => this.resetView());
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const s = this.pick(e);
      if (s !== this.hoverSpace) { this.hoverSpace = s; el.style.cursor = s >= 0 && this.highlighted.has(s) ? 'pointer' : ''; this.showGhost(s); }
      if (this.onHover) this.onHover(s, e);
      this.skyHover(s < 0 && !e.buttons ? this.spaceCards.hoverName(this.ray.ray) : null, e);   // (pick() just aimed this.ray)
    });
    el.addEventListener('pointerleave', (e) => { this.skyHover(null); this.onHover?.(-1, e); });   // (the hex tip: off the board, no tip)
    el.addEventListener('pointerdown', (e) => { this.skyHover(null); if (e.pointerType === 'mouse') this.onHover?.(-1, e); });
  }
  // The hover tip of the one hoverable piece of scenery (Soletta: space_cards.js hoverName), mouse only:
  // after resting on it for a native tooltip's delay, onSkyTip(card name, x, y); onSkyTip(null) once
  // the pointer leaves it (or the canvas, or a drag starts). Separate from the hex tip (onHover).
  skyHover(name, e) {
    const H = this.skyTipState ||= { name: null, timer: 0, shown: false, x: 0, y: 0 };
    if (e) { H.x = e.clientX; H.y = e.clientY; }
    if (name !== H.name) {
      clearTimeout(H.timer); H.timer = 0; H.name = name;
      if (H.shown) { H.shown = false; this.onSkyTip?.(null); }
    }
    if (!name || H.shown) return;
    clearTimeout(H.timer);                                   // (restarts while the mouse moves: it must rest)
    H.timer = setTimeout(() => { H.timer = 0; if (H.name !== name) return; H.shown = true; this.onSkyTip?.(name, H.x, H.y); }, 700);
  }
  // the highlighted candidate whose centre is nearest (x, y) (client px), within a fingertip's
  // reach: ~7 mm, or a little over a hex when zoomed in far enough that hexes are bigger
  nearestCandidate(x, y) {
    const camDir = this.camera.position.clone().normalize();
    let best = -1, bd = Infinity, hexPx = 0;
    for (const s of this.highlighted) {
      const c = this.cells[s];
      if (!c || (!c.colony && c.up.dot(camDir) < 0.15)) continue;          // the far side of the planet
      const p = this.screenOf(s), d = Math.hypot(p.x - x, p.y - y);
      if (d < bd) { bd = d; best = s; if (!c.colony) { const q = this.screenOf(s, c.proj(HEX_R, 0, 0)); hexPx = Math.hypot(q.x - p.x, q.y - p.y); } else hexPx = 0; }
    }
    return bd <= Math.max(28, hexPx * 1.25) ? best : -1;
  }
  // client px -> normalized device coords over the canvas's own box (not the window's)
  toNdc(x, y, out = this.ptr) {
    const rc = this.canvas.getBoundingClientRect();
    return out.set(((x - rc.left) / (rc.width || 1)) * 2 - 1, -((y - rc.top) / (rc.height || 1)) * 2 + 1);
  }
  pick(e) {
    this.toNdc(e.clientX, e.clientY);
    this.ray.setFromCamera(this.ptr, this.camera);
    const hit = this.ray.intersectObjects(this.cells.filter(Boolean).map((c) => c.cap), false)[0];
    if (!hit) return -1;
    const s = hit.object.userData.space;
    if (!this.cells[s].colony) {
      const ph = this.ray.ray.intersectSphere(new THREE.Sphere(new THREE.Vector3(), R * 0.99), new THREE.Vector3());
      if (ph && ph.distanceTo(this.ray.ray.origin) < hit.distance - 0.05) return -1;
    }
    return s;
  }
  screenOf(space, at) {
    const c = this.cells[space];
    if (!c) return null;
    const p = (at || c.center).clone().project(this.camera), rc = this.canvas.getBoundingClientRect();
    return { x: rc.left + (p.x + 1) / 2 * rc.width, y: rc.top + (1 - p.y) / 2 * rc.height };
  }

  // ---------------------------------------------------------------- loop
  tween(ms, fn, done) { this.tweens.push({ t0: performance.now(), ms, fn, done }); }
  frame() {
    const now = performance.now();
    // frame pacing (quality.js Pacer): most refreshes on a fast screen are skipped -- nothing below runs for them
    if (!gfx.pace.tick(now, this.tweens.length > 0)) return;
    this.drawN = (this.drawN || 0) + 1;
    const ms = gfx.pace.late(now - this.last), dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    // a hand card being dragged (hand.js bindCardDrag sets dragAt as it moves): no scene
    // renders meanwhile -- the canvas keeps its last frame -- so a slow machine's main thread
    // and GPU keep up with the pointer; the scene resumes on the drop, or after 1.5 s held still
    const dragging = now - (this.dragAt || 0) < 1500;
    // the title screen covers the canvas (title.js sets covered; a board made under an open title reads it here): no scene
    // renders behind it -- its planet video keeps the GPU -- and those frames say nothing of the quality
    if (this.covered == null) this.covered = document.body.classList.contains('title-open');
    if (!dragging && !this.booting && !this.hold && !this.covered) gfx.frame(now, ms);   // (quality.js: Auto's level and pixels, lasting slowness only; frames behind the loading screen or while warming say nothing)
    const prof = gfx.stats ? performance.now() : 0;
    // (a done() may start new tweens: keep those too). In place: no garbage per frame
    if (this.tweens.length) {
      const running = this.tweens; this.tweens = [];
      let j = 0;
      for (const tw of running) { const k = Math.min(1, (now - tw.t0) / tw.ms); tw.fn(k); if (k >= 1) { if (tw.done) tw.done(); } else running[j++] = tw; }
      running.length = j;
      this.tweens = this.tweens.length ? running.concat(this.tweens) : running;
    }
    const t = now / 1000;
    this.pmat.uniforms.uTime.value = t;
    if (!(this.cityCheck > now)) {                    // night-side lights grow with the cities on the board (terrain_fx.js)
      this.cityCheck = now + 1000;
      let nc = 0; for (const tl of this.tiles.values()) if (/^(2|3):/.test(tl.userData.key || '')) nc++;
      const cu = this.pmat.uniforms.uCities, want = Math.min(1, nc / 10);
      if (Math.abs(cu.value - want) > 1e-3) { const from = cu.value; this.tween(4000, (k) => { cu.value = from + (want - from) * k; }); }
    }
    this.water.uniforms.uTime.value = t;
    if (this.holeOrder) {
      const ages = this.water.uniforms.uHoleAge.value, ho = this.holeOrder;
      for (let i = 0; i < ho.length; i++) { const b = this.holeBorn.get(ho[i]); ages[i] = b == null ? 99 : t - b; }
    }
    this.cmat.uniforms.uTime.value = t;
    this.stars?.userData.tick(t);
    if (this.moons) for (const m of this.moons) m.rotation.y += dt * m.userData.spin;
    if (this.jupiter) this.jupiter.material.uniforms.uTime.value = t;
    if (this.station) this.station.tick(t);
    if (this.gany) this.gany.tick(t);
    const p1 = gfx.stats ? performance.now() : 0;
    this.moonFx.tick(t, dt);
    this.spaceCards.tick(t, dt);
    const p2 = gfx.stats ? performance.now() : 0;
    this.tileArt.tick(t, dt);
    this.badges.tick(t);
    if (gfx.stats) { const p3 = performance.now(); gfx.cpu('tween', p1 - prof); gfx.cpu('moons', p2 - p1); gfx.cpu('tiles', p3 - p2); }
    const pulse = 0.6 + 0.3 * (0.5 + 0.5 * Math.sin(t * 5));
    for (const s of this.highlighted) { const c = this.cells[s]; if (c) c.hl.material.opacity = s === this.hoverSpace ? 1 : pulse; }
    if (this.ghost) this.ghost.position.copy(this.ghost.userData.bob).addScaledVector(this.ghost.userData.up, 0.06 * Math.sin(t * 3));
    compact(this.animated, (m) => m.parent && m.parent.parent);
    for (const m of this.animated) {
      if (m.userData.blink) m.visible = (t * 1.3 + m.id * 0.37) % 1 < 0.55;
      if (m.userData.wave) {                       // a claim flag rippling in the (thin) wind
        const P = m.geometry.attributes.position, b0 = m.geometry.userData.base;
        for (let i = 0; i < P.count; i++) { const x = b0[i * 3]; P.setZ(i, Math.sin(x * 20 - t * 4 + m.id) * 0.022 * (x / 0.4)); }
        P.needsUpdate = true; m.geometry.computeVertexNormals();
      }
      if (m.userData.circle) m.quaternion.copy(m.userData.q0).multiply(ECO_TURN.setFromAxisAngle(ECO_Y, t * m.userData.circle));
      if (m.userData.pulse) m.material.opacity = 0.1 + 0.08 * (0.5 + 0.5 * Math.sin(t * 2.5 + m.id));
      if (m.userData.puff) { const k = (t * 0.4 + m.id * 0.13) % 1; m.scale.setScalar(m.userData.s0 ||= m.scale.x); m.scale.multiplyScalar(0.6 + k * 1.2); m.material.opacity = 0.16 * (1 - k); }   // nuclear steam: a faint, see-through pulse
    }
    // the tile shadow map: only while something is placed / animating, after a board change, and every few frames
    // for the small moving parts (radar dishes, flags) -- every other one at High and Medium. ([perf] High redrew it
    // every frame: the whole board's static shadows again, ~550k triangles at a full board, for a flag's 30 Hz)
    const sm = this.renderer.shadowMap;
    this.frameNo = (this.frameNo || 0) + 1;
    if (gfx.high && !PERF_B) sm.autoUpdate = true;
    else {
      sm.autoUpdate = false;
      if (this.tweens.length || this.shadowDirty || this.frameNo % gfx.pick(8, 2, 2) === 0) { sm.needsUpdate = true; this.shadowDirty = false; }
    }
    const p4 = gfx.stats ? performance.now() : 0;
    // (the loading screen covers the canvas: no frames until warmAll() -- or, failing that, until it has gone)
    if (this.booting) { const bt = document.getElementById('boot'); if (!bt || bt.classList.contains('gone')) this.endBoot(); }
    if (this.hold || this.booting || this.covered) return;   // (hold: app.js, while the tiles' shaders compile; covered: the title)
    if (dragging) return;                               // (a hand card is being dragged: app/hand.js)
    this.cloudField?.tick(t);                         // (a strip of the next cloud field build)
    if (PERF_D) (this.batcher ||= new Batcher(this)).sync();   // (batcher.js: the tiles' instanced parts, one draw a kind)
    this.renderer.render(this.scene, this.camera);
    if (gfx.stats) gfx.cpu('render', performance.now() - p4);
  }
}
mixin(Board3D, BoardCells, OffBoardArt, BoardTiles, BoardMarks);
