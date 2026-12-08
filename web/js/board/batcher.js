// batcher.js -- [perf A/B, arm D] the board's instanced parts drawn together. Every tile builds its own
// InstancedMeshes (a forest: conifers, broadleaves, poplars, trunks, bushes, tufts, rocks...), each a draw call and
// another in the shadow map: ~10 a forest, the largest share of a full board's ~900 calls, and the main thread's
// render() time grows with the calls. Before each frame (Board3D.frame), the settled tiles' instanced meshes that
// share a geometry and a material with others are drawn as ONE InstancedMesh per kind and board region -- their
// instances copied in with their world matrices -- and the originals moved to a layer no camera (nor the shadow
// camera) draws. The same triangles, colours and shadows. A tile that is animating (its drop-in), or a mesh whose
// instances changed in the last second, stays out (drawn itself) until it is still again; any change of the set
// rebuilds the pools.
import * as THREE from 'three';

const HIDE = 30;                       // the originals' layer while pooled (cameras see layer 0)
const STILL = 60;                      // frames a mesh's instances must be unchanged before it is pooled
const REGION = 8;                      // a pool per square of the board this wide (world units: ~4-5 hexes), so a zoomed-in
                                       // view still skips what is off screen (each pool is culled by its bounding sphere)

export class Batcher {
  constructor(board) {
    this.b = board;
    this.pools = new Map();            // key -> pool InstancedMesh
    this.members = new Map();          // original mesh -> its own layer mask (to put back)
    this.seen = new WeakMap();         // mesh -> { v, c, f } (instance versions, the frame they last changed)
    this.sig = -1; this.frame = 0;
    this.M = new THREE.Matrix4(); this.L = new THREE.Matrix4(); this.C = new THREE.Color();
  }
  // the instanced meshes that may be pooled this frame, and a signature of them (any change rebuilds)
  candidates() {
    const out = [], f = this.frame;
    let sig = 0;
    for (const g of this.b.tiles.values()) {
      if (!g.parent || g.userData.animating) continue;
      g.traverseVisible((o) => {
        if (!o.isInstancedMesh || !o.count || o.userData.noBatch) return;
        const v = o.instanceMatrix.version, c = o.instanceColor ? o.instanceColor.version : -1;
        let s = this.seen.get(o);
        if (!s) { s = { v, c, f }; this.seen.set(o, s); }
        else if (s.v !== v || s.c !== c) { s.v = v; s.c = c; s.f = f; }
        if (f - s.f < STILL) return;                 // (changing lately: drawn by itself)
        out.push(o);
        const e = o.matrixWorld.elements;
        sig = (sig * 31 + o.id * 7 + v * 13 + c * 17 + o.count + e[12] * 1e3 + e[13] * 1e3 + e[14] * 1e3 + e[0] * 97 + e[5] * 89) % 2147483647;
      });
    }
    return { out, sig: sig + out.length * 1e-3 };
  }
  sync() {
    this.frame++;
    const { out, sig } = this.candidates();
    if (sig === this.sig) return;
    this.sig = sig;
    this.rebuild(out);
  }
  rebuild(cands) {
    const groups = new Map();
    for (const o of cands) {
      const e = o.matrixWorld.elements, k = `${o.geometry.id}|${o.material.id}|${o.instanceColor ? 1 : 0}|${o.castShadow ? 1 : 0}|${o.receiveShadow ? 1 : 0}|${o.renderOrder}|${Math.floor(e[12] / REGION)},${Math.floor(e[13] / REGION)}`;
      let g = groups.get(k); if (!g) groups.set(k, g = []);
      g.push(o);
    }
    const keep = new Set();
    for (const [k, list] of groups) {
      if (list.length < 2) continue;                 // (one mesh: nothing to save)
      let n = 0; for (const o of list) n += o.count;
      let p = this.pools.get(k);
      if (!p || p.instanceMatrix.count < n) {
        if (p) { p.removeFromParent(); p.dispose(); }
        const cap = 1 << Math.ceil(Math.log2(Math.max(16, n)));
        p = new THREE.InstancedMesh(list[0].geometry, list[0].material, cap);
        if (list[0].instanceColor) p.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
        p.castShadow = list[0].castShadow; p.receiveShadow = list[0].receiveShadow; p.renderOrder = list[0].renderOrder;
        p.matrixAutoUpdate = false; p.name = 'batch';
        this.b.scene.add(p); this.pools.set(k, p);
      }
      let j = 0;
      for (const o of list) {
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, this.L);
          p.setMatrixAt(j, this.M.multiplyMatrices(o.matrixWorld, this.L));
          if (p.instanceColor) { o.getColorAt(i, this.C); p.setColorAt(j, this.C); }
          j++;
        }
        keep.add(o);
      }
      p.count = n;
      p.instanceMatrix.needsUpdate = true; if (p.instanceColor) p.instanceColor.needsUpdate = true;
      p.computeBoundingSphere();
      p.userData.used = true;
    }
    // pools no longer needed
    for (const [k, p] of this.pools) { if (p.userData.used) { p.userData.used = false; continue; } p.removeFromParent(); p.dispose(); this.pools.delete(k); }
    // the originals: pooled ones hidden, the rest as they were
    for (const [o, mask] of this.members) if (!keep.has(o)) { o.layers.mask = mask; this.members.delete(o); }
    for (const o of keep) if (!this.members.has(o)) { this.members.set(o, o.layers.mask); o.layers.set(HIDE); }
  }
  // everything back as it was (a test, or turning it off)
  clear() {
    for (const [o, mask] of this.members) o.layers.mask = mask;
    this.members.clear();
    for (const p of this.pools.values()) { p.removeFromParent(); p.dispose(); }
    this.pools.clear(); this.sig = -1;
  }
}
