// title_globe.js -- the title screen's Mars: a real, slowly turning globe (the board's own NASA/USGS map texture
// and MOLA relief, assets/maps/<map>/globe*.webp), lit from one side with a thin atmosphere and a still starfield. It
// replaced a stretched link-preview picture ("blurry mars, distorted non round jupiter"). Its own small WebGL scene: runs
// only while the title is open (stop() frees it), still for prefers-reduced-motion, nothing at all without WebGL.
import * as THREE from 'three';
import { asset } from '../assets.js';
import { makeStarfield } from '../board/starfield.js';
import { bakedNebula } from '../board/planet.js';

const MAP_DIR = { 0: 'tharsis', 1: 'hellas', 2: 'elysium', 7: 'vastitas-borealis-novus' };
const SPIN = 0.035;                                  // rad / s: one turn in three minutes

export class TitleGlobe {
  // opts.manual: no animation loop of its own -- a renderer drives it frame by frame (frameAt; tools/title_video: the title video)
  constructor(canvas, map = 0, opts = {}) {
    this.canvas = canvas; this.opts = opts;
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    r.outputColorSpace = THREE.SRGBColorSpace;
    if (opts.manual) r.setClearColor(0x07080d, 1);   // (a video frame: opaque)
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 2000);
    this.camera.position.set(0, 0, 6.2);
    // Mars, tilted like the real one, turning about its own axis
    const small = Math.min(innerWidth, innerHeight) < 700;
    const dir = MAP_DIR[map] || MAP_DIR[0], tl = new THREE.TextureLoader();
    const tex = (f, srgb) => { const t = tl.load(asset(`maps/${dir}/${f}`), () => this.draw()); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    const mat = new THREE.MeshStandardMaterial({ map: tex(small ? 'globe_1k.webp' : 'globe.webp', true), bumpMap: tex('globe_h.webp', false), bumpScale: 0.035, roughness: 1, metalness: 0 });
    this.mars = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 120), mat);
    this.mars.rotation.y = -0.6;
    this.tilt = new THREE.Group();
    this.tilt.rotation.z = 0.44;                      // (25 degrees)
    this.tilt.add(this.mars);
    // the atmosphere: a soft halo just outside the limb (the inside of a slightly bigger sphere), brighter on the lit side
    const atm = new THREE.ShaderMaterial({
      uniforms: { c: { value: new THREE.Color('#ff9a66') }, sun: { value: new THREE.Vector3(-0.8, 0.35, 0.5).normalize() } },
      vertexShader: 'varying vec3 n; varying vec3 wn; void main(){ n = normalize(normalMatrix * normal); wn = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 c; uniform vec3 sun; varying vec3 n; varying vec3 wn; void main(){ float glow = pow(max(0.66 - n.z, 0.0), 4.0) * 0.55; float lit = 0.18 + 0.82 * smoothstep(-0.5, 0.7, dot(-wn, sun)); gl_FragColor = vec4(c, min(1.0, glow * lit)); }',
      side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    this.atm = new THREE.Mesh(new THREE.SphereGeometry(1.1, 96, 72), atm);
    this.globe = new THREE.Group();
    this.globe.add(this.tilt, this.atm);
    this.scene.add(this.globe);
    // the sun from the upper left (the menu's side): the terminator falls across the right of the disc
    const sun = new THREE.DirectionalLight(0xfff1e2, 2.6);
    sun.position.set(-5, 2.2, 3.2);
    this.scene.add(sun, new THREE.AmbientLight(0x6070a0, 0.06));
    // the sky: the game's own nebula (baked once into a cube map), and a starfield that twinkles (board/starfield.js)
    try { this.sky = bakedNebula(r, 256); this.scene.add(this.sky); } catch { /* (no float render targets: stars only) */ }
    this.stars = makeStarfield({ n: 7000, rMin: 120, rMax: 170, dir: new THREE.Vector3(0, 0, -1), seed: 11 });
    this.scene.add(this.stars);
    this.onResize = () => this.resize();
    addEventListener('resize', this.onResize);
    this.resize();
    if (opts.manual) return;
    this.last = performance.now();
    this.loop = (t) => {
      this.raf = requestAnimationFrame(this.loop);
      if (document.hidden) { this.last = t; return; }
      const dt = Math.min(0.1, (t - this.last) / 1000); this.last = t;
      if (!this.still) { this.mars.rotation.y += dt * SPIN; this.stars.userData.tick(t / 1000); }
      this.draw();
    };
    this.raf = requestAnimationFrame(this.loop);
  }
  // wide screens: Mars large on the right, the menu on the left; narrow ones: Mars above, behind the menu's top
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight, aspect = w / h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = aspect; this.camera.updateProjectionMatrix();
    const halfH = Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.position.z, halfW = halfH * aspect;
    if (aspect > 1.15) { const sc = Math.min(halfH * 0.86, halfW * 0.42); this.globe.scale.setScalar(sc); this.globe.position.set(halfW - sc * 1.25, -halfH * 0.04, 0); }
    else { const sc = halfW * 0.62; this.globe.scale.setScalar(sc); this.globe.position.set(halfW - sc * 0.35, halfH - sc * 0.2, 0); }
    this.draw();
  }
  draw() { this.renderer.render(this.scene, this.camera); }
  // the rendered loop: frame at loop fraction f (one full turn of Mars per loop), its stars at second sec of a loop of loopSec
  frameAt(f, sec, loopSec) { this.stars.userData.loop(loopSec); this.mars.rotation.y = -0.6 + f * Math.PI * 2; this.stars.userData.tick(sec); this.draw(); }
  ready() { return new Promise((res) => { const T = THREE.DefaultLoadingManager; if (!T.itemsLoading && this.mars.material.map?.image) return res(); const iv = setInterval(() => { if (this.mars.material.map?.image && this.mars.material.bumpMap?.image) { clearInterval(iv); res(); } }, 100); }); }
  stop() {
    cancelAnimationFrame(this.raf);
    removeEventListener('resize', this.onResize);
    this.scene.traverse((o) => { o.geometry?.dispose(); const m = o.material; if (m) { for (const k of ['map', 'bumpMap']) m[k]?.dispose(); m.dispose(); } });
    this.sky?.userData.sky?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
  }
}
