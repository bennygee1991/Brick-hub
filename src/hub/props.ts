/** Small rounded village props, shared by the M0 town square and later the full village. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { bits } from '../core/calm';
import { mesh, toyMaterial } from '../core/engine';
import { cloneModel, recolour, swapMaterial } from '../core/models';

/** A Blender-made prop (art/blender/hub), or null to build the code-made one. */
function made(name: string, paint?: [string, string][]): THREE.Object3D | null {
  const o = cloneModel('hub', name, { lod: false });
  if (!o) return null;
  for (const [mat, c] of paint ?? []) recolour(o, mat, c);
  return o;
}

const sphere = (r: number) => new THREE.SphereGeometry(r, 28, 20);

/** A lollipop tree. `fruit` dots it with apples, oranges or blossom. */
export type TreeKind = 'round' | 'pine' | 'tall';
export function tree(scale = 1, leaf = '#6CC04A', fruit?: string, kind: TreeKind = 'round'): THREE.Group {
  const g = new THREE.Group();
  const m = made(kind === 'round' ? 'tree' : `tree_${kind}`, [['accent', kind === 'pine' ? '#3F8F4E' : leaf], ['accent2', fruit ?? (kind === 'pine' ? '#FFD84D' : leaf)]]) ?? (kind !== 'round' ? made('tree', [['accent', leaf], ['accent2', fruit ?? leaf]]) : null);
  if (m) { g.add(m); g.scale.setScalar(scale); return g; }
  const trunk = mesh(new THREE.CylinderGeometry(0.12, 0.17, 0.8, 16), toyMaterial('#A86B3C', { rough: 0.6 }));
  trunk.position.y = 0.4;
  g.add(trunk);
  const leaves = toyMaterial(leaf, { rough: 0.5 });
  const blobs = [[0, 1.05, 0, 0.5], [0.28, 0.85, 0.12, 0.34], [-0.26, 0.9, -0.08, 0.36], [0.04, 1.42, 0.02, 0.34]];
  for (const [x, y, z, r] of blobs) {
    const b = mesh(sphere(r), leaves);
    b.position.set(x, y, z);
    g.add(b);
  }
  if (fruit) {
    const fm = toyMaterial(fruit, { rough: 0.3 });
    const fg = new THREE.SphereGeometry(0.075, 12, 9);
    // Dots spread over the outside of the leaf blobs
    for (let i = 0; i < 9; i++) {
      const [bx, by, bz, br] = blobs[i % blobs.length];
      const a = i * 2.4, e = (i % 3) * 0.45 - 0.2;
      const f = new THREE.Mesh(fg, fm);
      f.position.set(bx + Math.cos(a) * Math.cos(e) * br, by + Math.sin(e) * br, bz + Math.sin(a) * Math.cos(e) * br);
      g.add(f);
    }
  }
  g.scale.setScalar(scale);
  return g;
}

/** The village's tree mix: plain greens, pink blossom, apples and oranges. */
export const TREE_LOOKS: [string, string | undefined][] = [
  ['#6CC04A', undefined], ['#F7A8C8', '#FFFFFF'], ['#5DB143', '#E5484D'], ['#7BC74D', '#FFA62B'], ['#4FB06B', undefined], ['#C9A7FF', '#FFFFFF'],
];

export function bush(colour = '#5DB143', flowerColour = '#FFB4C8'): THREE.Group {
  const g = new THREE.Group();
  const b = made('bush', [['accent', flowerColour]]);
  if (b) { g.add(b); return g; }
  const m = toyMaterial(colour, { rough: 0.5 });
  for (const [x, z, r] of [[0, 0, 0.32], [0.3, 0.05, 0.24], [-0.28, 0.06, 0.26]]) {
    const b = mesh(sphere(r), m);
    b.position.set(x, r * 0.7, z);
    g.add(b);
  }
  const flower = toyMaterial(flowerColour);
  for (const [x, y, z] of [[0.1, 0.5, 0.2], [-0.2, 0.42, 0.18], [0.35, 0.36, 0.15]]) {
    const f = mesh(sphere(0.06), flower);
    f.position.set(x, y, z);
    g.add(f);
  }
  return g;
}

export function fountain(): THREE.Group {
  const g = new THREE.Group();
  const stone = toyMaterial('#E8E1D3', { rough: 0.55 });
  const f = made('fountain');
  if (f) {
    g.add(f);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.05, 40), new THREE.MeshStandardMaterial({ color: '#6EC6F5', roughness: 0.08, transparent: true, opacity: 0.9 }));
    water.position.y = 0.32;
    const bowlWater = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 24), water.material);
    bowlWater.position.y = 1.16;
    const jet = new THREE.Mesh(sphere(0.16), new THREE.MeshStandardMaterial({ color: '#BFE9FF', roughness: 0.05, transparent: true, opacity: 0.85 }));
    jet.position.y = 1.32;
    jet.name = 'jet';
    g.add(water, bowlWater, jet);
    return g;
  }
  const basin = mesh(new THREE.TorusGeometry(1.0, 0.2, 16, 48), stone);
  basin.rotation.x = Math.PI / 2;
  basin.position.y = 0.25;
  g.add(basin);
  const floor = mesh(new THREE.CylinderGeometry(1.0, 1.05, 0.2, 40), stone);
  floor.position.y = 0.1;
  g.add(floor);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.05, 40), new THREE.MeshStandardMaterial({ color: '#6EC6F5', roughness: 0.08, transparent: true, opacity: 0.9 }));
  water.position.y = 0.3;
  g.add(water);
  const pillar = mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.9, 20), stone);
  pillar.position.y = 0.6;
  g.add(pillar);
  const bowl = mesh(new THREE.SphereGeometry(0.38, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), stone);
  bowl.position.y = 1.15;
  bowl.rotation.x = Math.PI;
  g.add(bowl);
  const jet = new THREE.Mesh(sphere(0.16), new THREE.MeshStandardMaterial({ color: '#BFE9FF', roughness: 0.05, transparent: true, opacity: 0.85 }));
  jet.position.y = 1.32;
  jet.name = 'jet';
  g.add(jet);
  return g;
}

export function balloon(colour = '#F2729B'): THREE.Group {
  const g = new THREE.Group();
  const b = mesh(sphere(0.38), toyMaterial(colour, { rough: 0.2 }));
  b.scale.set(1, 1.18, 1);
  b.position.y = 2.2;
  g.add(b);
  const knot = mesh(new THREE.ConeGeometry(0.07, 0.12, 12), toyMaterial(colour));
  knot.position.y = 1.74; knot.rotation.x = Math.PI;
  g.add(knot);
  const string = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.6, 6), toyMaterial('#8A8A99'));
  string.position.y = 0.9;
  g.add(string);
  const peg = mesh(new RoundedBoxGeometry(0.22, 0.14, 0.22, 3, 0.05), toyMaterial('#A86B3C'));
  peg.position.y = 0.07;
  g.add(peg);
  g.name = 'balloon';
  return g;
}

export function bunting(width = 5): THREE.Group {
  const g = new THREE.Group();
  const pole = toyMaterial('#F4F1EA', { rough: 0.5 });
  for (const s of [-1, 1]) {
    const p = mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.4, 12), pole);
    p.position.set((s * width) / 2, 1.2, 0);
    g.add(p);
    const cap = mesh(sphere(0.1), toyMaterial('#FFD84D'));
    cap.position.set((s * width) / 2, 2.45, 0);
    g.add(cap);
  }
  const colours = ['#F2729B', '#FFD84D', '#3BA7E8', '#7BC74D', '#C9A7FF'];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const x = -width / 2 + t * width;
    const sag = Math.sin(t * Math.PI) * 0.35;
    const flag = mesh(new THREE.ConeGeometry(0.18, 0.4, 3), toyMaterial(colours[i % colours.length], { rough: 0.7 }));
    flag.rotation.x = Math.PI;
    flag.position.set(x, 2.2 - sag - 0.2, 0);
    flag.scale.z = 0.25;
    g.add(flag);
  }
  return g;
}

/** A puff of sparkles that fades out; returns an update function. */
export function sparkleBurst(scene: THREE.Scene, at: THREE.Vector3, colour = '#FFE680'): (dt: number) => boolean {
  const n = bits(28);
  const geo = new THREE.OctahedronGeometry(0.09);
  const mat = new THREE.MeshBasicMaterial({ color: colour, transparent: true });
  // All drawn in one go, however many there are
  const all = new THREE.InstancedMesh(geo, mat, n);
  all.frustumCulled = false;
  all.userData.live = true;
  const pieces = Array.from({ length: n }, () => ({
    p: at.clone(),
    v: new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 + 0.4, Math.random() - 0.5).normalize().multiplyScalar(2 + Math.random() * 2.5),
  }));
  const o = new THREE.Object3D();
  const place = () => {
    pieces.forEach((b, i) => { o.position.copy(b.p); o.updateMatrix(); all.setMatrixAt(i, o.matrix); });
    all.instanceMatrix.needsUpdate = true;
  };
  place();
  scene.add(all);
  let life = 1;
  return (dt) => {
    life -= dt * 0.9;
    for (const b of pieces) { b.v.y -= 6 * dt; b.p.addScaledVector(b.v, dt); }
    o.rotation.x += dt * 6; o.rotation.y += dt * 5;
    place();
    mat.opacity = Math.max(0, life);
    if (life <= 0) {
      scene.remove(all);
      all.dispose(); geo.dispose(); mat.dispose();
      return false;
    }
    return true;
  };
}

/** Round grassy island the size of a tabletop model. */
export function island(radius = 9): THREE.Group {
  const g = new THREE.Group();
  const grass = mesh(new THREE.CylinderGeometry(radius, radius, 0.6, 72), toyMaterial('#8FD16A', { rough: 0.7 }));
  grass.position.y = -0.3;
  g.add(grass);
  const lip = mesh(new THREE.TorusGeometry(radius, 0.3, 16, 96), toyMaterial('#7DC257', { rough: 0.7 }));
  lip.rotation.x = Math.PI / 2;
  g.add(lip);
  const soil = mesh(new THREE.CylinderGeometry(radius - 0.1, radius - 1.4, 2.4, 72), toyMaterial('#C98F5E', { rough: 0.85 }));
  soil.position.y = -1.8;
  g.add(soil);
  const path = mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.06, 60), toyMaterial('#F3E3C3', { rough: 0.8 }));
  path.position.y = 0.01;
  g.add(path);
  return g;
}

/** A street lamp: its bulb wears `bulb` (the village lights them all at night). Null if the model is not loaded. */
export function lampPost(bulb: THREE.Material): THREE.Object3D | null {
  const l = cloneModel('hub', 'lamp', { lod: false });
  if (!l) return null;
  swapMaterial(l, 'glow', bulb);
  return l;
}

/** Benches, bins and planters (Blender-made only; null if not loaded). */
export type StreetProp = 'bench' | 'bin' | 'planter' | 'signpost' | 'hedge' | 'flowerbed' | 'drain';
export function streetProp(name: StreetProp, accent?: string): THREE.Object3D | null {
  return made(name, accent ? [['accent', accent]] : []);
}
