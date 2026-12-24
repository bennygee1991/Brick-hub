/**
 * Keeps a full room cheap to draw. Everything standing still is merged into one mesh for each kind of
 * surface, with each piece's colours painted on to it. A piece that is about to move is lifted out by
 * blanking its own corners in the merged mesh, which costs next to nothing, and goes back in later.
 * The originals stay where they are on a hidden layer, so tapping them works as before.
 */
import * as THREE from 'three';
import { PAL } from '../../core/palette';
import type { Placed } from './progress';

/** The camera never draws this layer; `pickRay()` in core/bake.ts still sees it. */
const HIDDEN = 31;
/** Only pieces taller than this throw a shadow. */
export const SHADOW_TALL = 1;

interface Part { pos: Float32Array; nor: Float32Array; uv: Float32Array | null; col: Float32Array; index: Uint32Array }
/** A piece of model as plain numbers, made once for each shape and colour. */
const plain = new Map<string, Part>();

function part(m: THREE.Mesh): Part {
  const mat = m.material as THREE.MeshStandardMaterial, g = m.geometry, key = `${g.uuid}|${mat.color.getHexString()}|${mat.map ? 1 : 0}`;
  const have = plain.get(key);
  if (have) return have;
  const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = mat.vertexColors ? g.attributes.color : undefined, k = p.count;
  const out: Part = { pos: new Float32Array(k * 3), nor: new Float32Array(k * 3), uv: mat.map ? new Float32Array(k * 2) : null, col: new Float32Array(k * 3), index: new Uint32Array(g.index ? g.index.count : k) };
  for (let i = 0; i < k; i++) {
    out.pos[i * 3] = p.getX(i); out.pos[i * 3 + 1] = p.getY(i); out.pos[i * 3 + 2] = p.getZ(i);
    out.nor[i * 3] = n.getX(i); out.nor[i * 3 + 1] = n.getY(i); out.nor[i * 3 + 2] = n.getZ(i);
    if (out.uv && u) { out.uv[i * 2] = u.getX(i); out.uv[i * 2 + 1] = u.getY(i); }
    out.col[i * 3] = mat.color.r * (c ? c.getX(i) : 1); out.col[i * 3 + 1] = mat.color.g * (c ? c.getY(i) : 1); out.col[i * 3 + 2] = mat.color.b * (c ? c.getZ(i) : 1);
  }
  for (let i = 0; i < out.index.length; i++) out.index[i] = g.index ? g.index.getX(i) : i;
  if (plain.size > 600) plain.clear();
  plain.set(key, out);
  return out;
}

/** Surfaces that look the same go together: shiny, toy and matte paint each become one. */
function look(mat: THREE.MeshStandardMaterial, fine: boolean): string {
  const glow = mat.emissive.getHex() && mat.emissiveIntensity ? `${mat.emissive.getHexString()}${mat.emissiveIntensity}` : '';
  return `${mat.map?.uuid ?? ''}|${mat.map ? mat.roughness.toFixed(2) : !fine ? 'toy' : mat.roughness < 0.32 ? 'shiny' : mat.roughness < 0.6 ? 'toy' : 'matte'}|${fine && mat.metalness > 0.3 ? 'metal' : ''}|${glow}|${mat.side}`;
}
const canJoin = (m: THREE.Mesh): boolean => {
  const mat = m.material as THREE.MeshStandardMaterial;
  return !!m.isMesh && !Array.isArray(m.material) && !!mat.isMeshStandardMaterial && !mat.transparent && !!m.geometry.attributes.normal && !m.userData.baked;
};

interface Range { mesh: THREE.Mesh; from: number; count: number }

export class RoomBake {
  readonly group = new THREE.Group();
  private ranges = new Map<Placed, Range[]>();
  private hidden = new Map<Placed, THREE.Mesh[]>();
  private mats = new Map<string, THREE.MeshStandardMaterial>();

  /** In battery saver there are no shadows, and all plain paint shares one shine, so there is less to draw. */
  constructor(private shadows = true) { this.group.name = 'furniture'; this.group.userData.live = true; }
  has(it: Placed): boolean { return this.ranges.has(it); }

  /** Merges these pieces. Any not given (one being moved or played with) is left as it is. */
  build(pieces: Iterable<[Placed, THREE.Object3D]>): void {
    this.clear();
    const lots = new Map<string, { mat: THREE.MeshStandardMaterial; cast: boolean; parts: { p: Part; m: THREE.Matrix4; it: Placed }[]; n: number; i: number }>();
    const box = new THREE.Box3();
    for (const [it, o] of pieces) {
      o.updateWorldMatrix(true, true);
      const cast = this.shadows && box.setFromObject(o).max.y - Math.max(0, box.min.y) > SHADOW_TALL, mine: THREE.Mesh[] = [];
      o.traverse((c) => {
        const m = c as THREE.Mesh;
        if (!canJoin(m)) return;
        const mat = m.material as THREE.MeshStandardMaterial, key = `${look(mat, this.shadows)}|${cast}`, p = part(m);
        let l = lots.get(key);
        if (!l) { l = { mat, cast, parts: [], n: 0, i: 0 }; lots.set(key, l); }
        l.parts.push({ p, m: m.matrixWorld, it }); l.n += p.pos.length / 3; l.i += p.index.length;
        mine.push(m);
      });
      this.hidden.set(it, mine);
      this.ranges.set(it, []);
    }
    const nm = new THREE.Matrix3();
    for (const [key, l] of lots) {
      const pos = new Float32Array(l.n * 3), nor = new Float32Array(l.n * 3), col = new Float32Array(l.n * 3), uv = l.mat.map ? new Float32Array(l.n * 2) : null, index = new Uint32Array(l.i);
      const mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.paint(key, l.mat));
      let v = 0, i = 0;
      for (const { p, m, it } of l.parts) {
        const e = m.elements, q = nm.getNormalMatrix(m).elements, k = p.pos.length / 3;
        for (let j = 0; j < k; j++) {
          const a = j * 3, b = (v + j) * 3, x = p.pos[a], y = p.pos[a + 1], z = p.pos[a + 2], nx = p.nor[a], ny = p.nor[a + 1], nz = p.nor[a + 2];
          pos[b] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[b + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[b + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
          const X = q[0] * nx + q[3] * ny + q[6] * nz, Y = q[1] * nx + q[4] * ny + q[7] * nz, Z = q[2] * nx + q[5] * ny + q[8] * nz, s = 1 / (Math.hypot(X, Y, Z) || 1);
          nor[b] = X * s; nor[b + 1] = Y * s; nor[b + 2] = Z * s;
        }
        col.set(p.col, v * 3);
        if (uv && p.uv) uv.set(p.uv, v * 2);
        for (let j = 0; j < p.index.length; j++) index[i + j] = p.index[j] + v;
        this.ranges.get(it)!.push({ mesh, from: i, count: p.index.length });
        v += k; i += p.index.length;
      }
      const g = mesh.geometry;
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setIndex(new THREE.BufferAttribute(index, 1));
      mesh.castShadow = l.cast; mesh.receiveShadow = true;
      mesh.userData.baked = true;
      this.group.add(mesh);
    }
    for (const ms of this.hidden.values()) for (const m of ms) m.layers.set(HIDDEN);
  }

  /** Lifts one piece out, so that it can move, change or go. */
  loosen(it: Placed): void {
    const rs = this.ranges.get(it);
    if (!rs) return;
    for (const r of rs) {
      const at = r.mesh.geometry.index!;
      (at.array as Uint32Array).fill(0, r.from, r.from + r.count);
      at.needsUpdate = true;
    }
    for (const m of this.hidden.get(it) ?? []) m.layers.set(0);
    this.ranges.delete(it); this.hidden.delete(it);
  }

  /** Everything back as separate pieces. */
  clear(): void {
    for (const ms of this.hidden.values()) for (const m of ms) m.layers.set(0);
    this.hidden.clear(); this.ranges.clear();
    for (const m of [...this.group.children] as THREE.Mesh[]) { m.geometry.dispose(); m.removeFromParent(); }
  }
  dispose(): void { this.clear(); for (const m of this.mats.values()) m.dispose(); this.mats.clear(); }

  private paint(key: string, from: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
    let m = this.mats.get(key);
    if (!m) {
      m = from.clone();
      m.color.set('white');
      m.vertexColors = true;
      this.mats.set(key, m);
    }
    return m;
  }
}

/** A soft round shadow under each thing on the floor, for when the sun's shadows are off. One draw for the lot. */
export class Blobs {
  readonly mesh: THREE.InstancedMesh;
  private at = new THREE.Matrix4();
  constructor(max = 40) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    if (g) { const r = g.createRadialGradient(32, 32, 6, 32, 32, 32); r.addColorStop(0, PAL.night); r.addColorStop(1, 'transparent'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.3, depthWrite: false }), max);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.position.y = 0.012;
  }
  /** Where they go now: the middle of each thing, how wide and deep it is, and the way it is turned. */
  set(all: { x: number; z: number; w: number; d: number; turn: number }[]): void {
    this.mesh.count = Math.min(all.length, this.mesh.instanceMatrix.count);
    for (let i = 0; i < this.mesh.count; i++) {
      const a = all[i];
      this.mesh.setMatrixAt(i, this.at.makeRotationY(a.turn).scale(new THREE.Vector3(a.w * 1.35, 1, a.d * 1.35)).setPosition(a.x, 0, a.z));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.MeshBasicMaterial).map?.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
