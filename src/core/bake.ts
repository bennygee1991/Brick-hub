/**
 * Makes a 3D area cheaper for a phone to draw, without changing how it looks
 * or plays. Used by Comet Couriers (each flying area, inside Comet Central)
 * and Turbo Town (the cars).
 *
 * 1. Lighter shapes: spheres, rounded boxes, cylinders, cones and rings get
 *    as much detail as their size on screen needs (a pebble does not need as
 *    many facets as a planet).
 * 2. Merging: after a moment watching which things move, everything that sits
 *    still is merged into a few big meshes, one per material and patch of space,
 *    so the graphics chip gets a few hundred fewer jobs each frame. Things that
 *    move (spinning gates, bobbing finds, traffic) stay as they are, and things
 *    sitting still on something that moves (trees on a turning planet) are
 *    merged onto it, so they still turn with it.
 * 3. A safety net: the originals are kept (just not drawn). If one of them ever
 *    moves, hides or shows later, its merged patch is undone at once.
 * 4. Small details far from the camera are not drawn.
 *
 * Anything marked `userData.live = true` (with everything inside it) is never merged.
 * Anything marked `userData.anchor = true` (a wheel that will spin) is treated as
 * moving from the start: the still parts inside it are merged onto it.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Originals that have been merged go on this layer, which the camera never draws. */
const HIDDEN = 31;
/** Seconds of watching before merging. */
const SETTLE = 1.2;
/** Size of a patch of space, so far-away patches can still be skipped when off screen. */
const CELL = 90;
/** Pieces smaller than this (radius)... */
const SMALL = 2.6;
/** ...are not drawn beyond this distance from the camera. */
const FAR = 240;

// ---------------------------------------------------------------- lighter shapes

const lightCache = new Map<string, THREE.BufferGeometry>();
const clampI = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));

/** A lighter copy of a shape for its size in the world (or the same shape if it is fine). */
export function lighter(g: THREE.BufferGeometry, scale: number): THREE.BufferGeometry {
  const p = (g as THREE.BufferGeometry & { parameters?: Record<string, number> }).parameters;
  if (!p) return g;
  let key = '', make: (() => THREE.BufferGeometry) | null = null;
  if (g.type === 'SphereGeometry') {
    const r = p.radius * scale;
    const w = Math.min(p.widthSegments, clampI(8 + r * 2.2, 8, 40));
    const h = Math.min(p.heightSegments, Math.max(4, Math.round(w * p.heightSegments / p.widthSegments)));
    if (w >= p.widthSegments && h >= p.heightSegments) return g;
    key = `s${p.radius},${w},${h},${p.phiStart},${p.phiLength},${p.thetaStart},${p.thetaLength}`;
    make = () => new THREE.SphereGeometry(p.radius, w, h, p.phiStart, p.phiLength, p.thetaStart, p.thetaLength);
  } else if (g.type === 'RoundedBoxGeometry') {
    // Three steps of rounding are only worth it on big boxes seen close up
    const size = Math.min(p.width, p.height, p.depth) * scale;
    // Thin as a leaf or a sign: the rounding can't be seen, so a plain box
    if (size < 0.3) {
      key = `bx${p.width},${p.height},${p.depth}`;
      make = () => new THREE.BoxGeometry(p.width, p.height, p.depth);
      let out = lightCache.get(key);
      if (!out) { out = make(); lightCache.set(key, out); }
      return out;
    }
    const seg = size < 1.2 ? 1 : 2;
    const cur = p.segments ?? 2;
    if (seg >= cur) return g;
    key = `b${p.width},${p.height},${p.depth},${p.radius},${seg}`;
    make = () => new RoundedBoxGeometry(p.width, p.height, p.depth, seg, p.radius);
  } else if (g.type === 'CylinderGeometry' || g.type === 'ConeGeometry') {
    const r = Math.max(p.radiusTop ?? p.radius ?? 0, p.radiusBottom ?? 0) * scale;
    const s = Math.min(p.radialSegments, clampI(6 + r * 2.5, 6, 40));
    if (s >= p.radialSegments) return g;
    key = `${g.type}${JSON.stringify(p)},${s}`;
    make = g.type === 'ConeGeometry'
      ? () => new THREE.ConeGeometry(p.radius, p.height, s, p.heightSegments, !!p.openEnded, p.thetaStart, p.thetaLength)
      : () => new THREE.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, s, p.heightSegments, !!p.openEnded, p.thetaStart, p.thetaLength);
  } else if (g.type === 'TorusGeometry') {
    const R = p.radius * scale, tube = p.tube * scale;
    const ts = Math.min(p.tubularSegments, clampI(12 + R * 1.6, 12, 64));
    const rs = Math.min(p.radialSegments, clampI(4 + tube * 3, 4, 12));
    if (ts >= p.tubularSegments && rs >= p.radialSegments) return g;
    key = `t${p.radius},${p.tube},${rs},${ts},${p.arc}`;
    make = () => new THREE.TorusGeometry(p.radius, p.tube, rs, ts, p.arc);
  }
  if (!make) return g;
  let out = lightCache.get(key);
  if (!out) { out = make(); lightCache.set(key, out); }
  return out;
}

// ---------------------------------------------------------------- merging

interface Snap { parent: THREE.Object3D | null; mat: unknown; geo: unknown; px: number; py: number; pz: number; qx: number; qy: number; qz: number; qw: number; sx: number; sy: number; sz: number; vis: boolean }
const snap = (o: THREE.Object3D): Snap => ({ parent: o.parent, mat: (o as THREE.Mesh).material, geo: (o as THREE.Mesh).geometry, px: o.position.x, py: o.position.y, pz: o.position.z, qx: o.quaternion.x, qy: o.quaternion.y, qz: o.quaternion.z, qw: o.quaternion.w, sx: o.scale.x, sy: o.scale.y, sz: o.scale.z, vis: o.visible });
const same = (a: Snap, o: THREE.Object3D) => {
  const e = 1e-5;
  return a.vis === o.visible && a.parent === o.parent && a.mat === (o as THREE.Mesh).material && a.geo === (o as THREE.Mesh).geometry && Math.abs(a.px - o.position.x) < e && Math.abs(a.py - o.position.y) < e && Math.abs(a.pz - o.position.z) < e
    && Math.abs(a.qx - o.quaternion.x) < e && Math.abs(a.qy - o.quaternion.y) < e && Math.abs(a.qz - o.quaternion.z) < e && Math.abs(a.qw - o.quaternion.w) < e
    && Math.abs(a.sx - o.scale.x) < e && Math.abs(a.sy - o.scale.y) < e && Math.abs(a.sz - o.scale.z) < e;
};

interface Patch { mesh: THREE.Mesh; members: THREE.Mesh[]; watch: THREE.Object3D[]; small: boolean; centre: THREE.Vector3; radius: number }

export interface Baker {
  /** Call every frame while the area is on screen. */
  update(dt: number, camera: THREE.Camera): void;
  /** Undo everything (the area is being thrown away or rebuilt). */
  dispose(): void;
  /** For tests and the speed check. */
  stats(): { patches: number; merged: number; settled: boolean };
}

const mergeable = (m: THREE.Mesh) => {
  const mat = m.material as THREE.Material;
  if (Array.isArray(m.material) || (m as THREE.InstancedMesh).isInstancedMesh || (m as THREE.SkinnedMesh).isSkinnedMesh) return false;
  if (mat.transparent || m.renderOrder !== 0 || !m.frustumCulled || m.geometry.morphAttributes.position) return false;
  if (m.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return false;
  if (!m.geometry.attributes.position || !m.geometry.attributes.normal) return false;
  return true;
};

export interface BakeOptions {
  /** Give shapes fewer facets for their size (default on). Off for things seen close up, like the player's car. */
  lighten?: boolean;
}

export function bakeWhenSettled(root: THREE.Object3D, opts: BakeOptions = {}): Baker {
  const first = new Map<THREE.Object3D, Snap>();
  const moved = new Set<THREE.Object3D>();
  let watched = 0;
  let settled = false;
  let patches: Patch[] = [];
  const watchSnaps = new Map<THREE.Object3D, Snap>();
  let cursor = 0;
  const v = new THREE.Vector3();
  /** Small glows: not drawn when far away (switched by layer, so game code that shows or hides them still works). */
  let sprites: THREE.Sprite[] = [];

  // Lighter shapes straight away (the area is not on screen yet)
  root.updateMatrixWorld(true);
  const sc = new THREE.Vector3();
  if (opts.lighten !== false) root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh) return;
    m.matrixWorld.decompose(v, new THREE.Quaternion(), sc);
    m.geometry = lighter(m.geometry, Math.max(Math.abs(sc.x), Math.abs(sc.y), Math.abs(sc.z)));
  });
  root.traverse((o) => { first.set(o, snap(o)); if (o.userData.anchor && o !== root) moved.add(o); });

  const isLive = (o: THREE.Object3D) => { for (let x: THREE.Object3D | null = o; x && x !== root.parent; x = x.parent) if (x.userData.live) return true; return false; };
  const shown = (o: THREE.Object3D) => { for (let x: THREE.Object3D | null = o; x && x !== root.parent; x = x.parent) if (!x.visible) return false; return true; };

  function bake() {
    settled = true;
    root.updateMatrixWorld(true);
    // Each mesh that sits still is merged onto its nearest moving ancestor (or the area itself)
    const groups = new Map<string, { anchor: THREE.Object3D; members: THREE.Mesh[]; watch: Set<THREE.Object3D>; small: boolean }>();
    const inv = new Map<THREE.Object3D, THREE.Matrix4>();
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || moved.has(m) || !first.has(m) || !mergeable(m) || isLive(m) || !shown(m)) return;
      let anchor: THREE.Object3D = root;
      const chain: THREE.Object3D[] = [m];
      for (let x = m.parent; x && x !== root; x = x.parent) {
        if (moved.has(x) || !first.has(x)) { anchor = x; break; }
        chain.push(x);
      }
      if (!inv.has(anchor)) inv.set(anchor, anchor.matrixWorld.clone().invert());
      const rel = inv.get(anchor)!.clone().multiply(m.matrixWorld);
      if (rel.determinant() < 0) return;
      m.userData.__rel = rel;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      const bs = m.geometry.boundingSphere!;
      const scale = rel.getMaxScaleOnAxis();
      const small = bs.radius * scale < SMALL;
      v.copy(bs.center).applyMatrix4(rel);
      const cell = anchor === root ? `${Math.floor(v.x / CELL)},${Math.floor(v.z / CELL)}` : '';
      const attrs = Object.keys(m.geometry.attributes).sort().join('+') + (m.geometry.index ? 'i' : 'n');
      const key = `${anchor.uuid}|${(m.material as THREE.Material).uuid}|${attrs}|${m.castShadow ? 1 : 0}${m.receiveShadow ? 1 : 0}|${small ? 's' : 'b'}|${cell}`;
      let gr = groups.get(key);
      if (!gr) { gr = { anchor, members: [], watch: new Set(), small }; groups.set(key, gr); }
      gr.members.push(m);
      chain.forEach((x) => gr!.watch.add(x));
    });
    for (const gr of groups.values()) {
      if (gr.members.length < 2) continue;
      const geos = gr.members.map((m) => {
        const g = m.geometry.clone();
        for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color') g.deleteAttribute(k);
        return g.applyMatrix4(m.userData.__rel as THREE.Matrix4);
      });
      // All indexed or none
      if (geos.some((g) => !!g.index) && geos.some((g) => !g.index)) { geos.forEach((g) => g.dispose()); continue; }
      const merged = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (!merged) continue;
      merged.computeBoundingSphere();
      const src = gr.members[0];
      const mesh = new THREE.Mesh(merged, src.material);
      mesh.castShadow = src.castShadow; mesh.receiveShadow = src.receiveShadow;
      mesh.name = 'baked';
      mesh.userData.baked = true;
      gr.anchor.add(mesh);
      for (const m of gr.members) { m.layers.set(HIDDEN); delete m.userData.__rel; }
      const watch = [...gr.watch];
      watch.forEach((x) => { if (!watchSnaps.has(x)) watchSnaps.set(x, snap(x)); });
      patches.push({ mesh, members: gr.members, watch, small: gr.small, centre: merged.boundingSphere!.center.clone(), radius: merged.boundingSphere!.radius });
    }
    root.traverse((o) => {
      const sp = o as THREE.Sprite;
      if (sp.isSprite && first.has(sp) && !isLive(sp) && sp.scale.x < 12) sprites.push(sp);
    });
    first.clear();
  }

  function undo(p: Patch) {
    p.mesh.removeFromParent();
    p.mesh.geometry.dispose();
    for (const m of p.members) m.layers.set(0);
  }

  return {
    update(dt, camera) {
      if (!settled) {
        // Watch for things that move or show and hide
        root.traverse((o) => { if (moved.has(o)) return; const s = first.get(o); if (s && !same(s, o)) moved.add(o); });
        watched += dt;
        if (watched >= SETTLE) bake();
        return;
      }
      // The safety net: check a slice of the merged originals each frame
      const n = Math.min(patches.length, 24);
      for (let k = 0; k < n; k++) {
        cursor = (cursor + 1) % patches.length;
        const p = patches[cursor];
        if (p.watch.some((x) => !same(watchSnaps.get(x)!, x))) {
          undo(p);
          patches = patches.filter((q) => q !== p);
          cursor = 0;
          break;
        }
      }
      // Small details far away are not drawn
      for (const sp of sprites) {
        sp.getWorldPosition(v);
        sp.layers.set(v.distanceTo(camera.position) < FAR ? 0 : HIDDEN);
      }
      for (const p of patches) {
        if (!p.small) continue;
        v.copy(p.centre).applyMatrix4(p.mesh.matrixWorld);
        p.mesh.visible = v.distanceTo(camera.position) - p.radius < FAR;
      }
    },
    dispose() { patches.forEach(undo); patches = []; sprites.forEach((sp) => sp.layers.set(0)); sprites = []; first.clear(); },
    stats: () => ({ patches: patches.length, merged: patches.reduce((a, p) => a + p.members.length, 0), settled }),
  };
}
