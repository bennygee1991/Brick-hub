import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { bakeWhenSettled, pickRay } from '../src/core/bake';

const cam = new THREE.PerspectiveCamera();
cam.position.set(0, 0, 30);
cam.lookAt(0, 0, 0);
cam.updateMatrixWorld();
const run = (b: ReturnType<typeof bakeWhenSettled>, secs: number) => { for (let t = 0; t < secs; t += 0.05) b.update(0.05, cam); };
const drawn = (root: THREE.Object3D) => { let n = 0; root.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.layers.test(cam.layers)) n++; }); return n; };

/** Six toy blocks in three colours, each with its own copy of the material (as most games make them). */
function blocks() {
  const root = new THREE.Group();
  const g = new THREE.BoxGeometry(1, 1, 1);
  const cols = ['#E8453C', '#3C7BE8', '#4CB050'];
  const parts: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: cols[i % 3], roughness: 0.4 }));
    m.position.set(i * 2 + 1, 0, 0);
    m.userData.label = `block${i}`;
    root.add(m); parts.push(m);
  }
  return { root, parts };
}

describe('Merging scenery in every game', () => {
  it('merges plain painted pieces of different colours into one, keeping each colour', () => {
    const { root } = blocks();
    const b = bakeWhenSettled(root);
    run(b, 1.5);
    expect(drawn(root)).toBe(1);
    const baked = root.children.find((c) => c.userData.baked) as THREE.Mesh;
    const mat = baked.material as THREE.MeshStandardMaterial;
    expect(mat.vertexColors).toBe(true);
    const col = baked.geometry.attributes.color;
    const seen = new Set<string>();
    for (let i = 0; i < col.count; i++) seen.add(new THREE.Color(col.getX(i), col.getY(i), col.getZ(i)).getHexString());
    expect([...seen].sort()).toEqual(['3c7be8', '4cb050', 'e8453c'].map((h) => new THREE.Color(`#${h}`).getHexString()).sort());
  });

  it('keeps pieces with a different finish apart', () => {
    const { root, parts } = blocks();
    (parts[0].material as THREE.MeshStandardMaterial).roughness = 0.9;
    const b = bakeWhenSettled(root);
    run(b, 1.5);
    expect(drawn(root)).toBe(2);
  });

  it('undoes a merge when a game changes one piece’s colour later (a highlight)', () => {
    const { root, parts } = blocks();
    const b = bakeWhenSettled(root);
    run(b, 1.5);
    expect(drawn(root)).toBe(1);
    (parts[3].material as THREE.MeshStandardMaterial).color.set('#FFFF00');
    run(b, 0.2);
    expect(drawn(root)).toBe(6);
  });

  it('taps still land on the original piece with its label, not the merged copy', () => {
    const { root } = blocks();
    const b = bakeWhenSettled(root);
    run(b, 1.5);
    root.updateMatrixWorld(true);
    const ray = pickRay();
    ray.set(new THREE.Vector3(7, 0, 10), new THREE.Vector3(0, 0, -1));
    const hits = ray.intersectObject(root, true);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((h) => !h.object.userData.baked)).toBe(true);
    expect(hits[0].object.userData.label).toBe('block3');
    // An ordinary raycaster can't see the hidden originals
    const plain = new THREE.Raycaster();
    plain.set(new THREE.Vector3(7, 0, 10), new THREE.Vector3(0, 0, -1));
    expect(plain.intersectObject(root, true).length).toBe(0);
  });

  it('leaves see-through and pictured pieces alone', () => {
    const root = new THREE.Group();
    const g = new THREE.BoxGeometry(1, 1, 1);
    const tex = new THREE.Texture();
    for (let i = 0; i < 3; i++) root.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#fff', transparent: true, opacity: 0.5 })));
    for (let i = 0; i < 2; i++) root.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: i ? '#f00' : '#0f0', map: tex })));
    const b = bakeWhenSettled(root);
    run(b, 1.5);
    expect(drawn(root)).toBe(5);
  });
});
