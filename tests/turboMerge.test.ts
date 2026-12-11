import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { cullFar, mergeStatic } from '../src/games/turbo/art/trackModel';
import { bakeWhenSettled } from '../src/core/bake';

const meshes = (g: THREE.Object3D) => { const out: THREE.Mesh[] = []; g.traverse((o) => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh); }); return out; };

describe('Turbo Town scenery merging', () => {
  it('merges look-alike materials, keeps the road by name, and leaves kept things alone', () => {
    const g = new THREE.Group();
    // Two separate but identical green materials: one shape
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshStandardMaterial({ color: '#2E9A3A' })); m.position.set(i * 3, 0, 0); g.add(m); }
    const road = new THREE.Mesh(new THREE.BoxGeometry(4, 0.1, 4), new THREE.MeshStandardMaterial({ color: '#555555' })); road.name = 'road'; g.add(road);
    const road2 = road.clone(); road2.position.x = 10; g.add(road2);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshStandardMaterial({ color: '#2E9A3A' })); pad.userData.keep = true; g.add(pad);
    mergeStatic(g);
    const ms = meshes(g);
    expect(ms.filter((m) => m.userData.merged && (m.material as THREE.MeshStandardMaterial).color.getHexString() === '2e9a3a')).toHaveLength(1);
    expect(ms.filter((m) => m.name === 'road')).toHaveLength(1);
    expect(ms).toContain(pad);
  });

  it('splits busy colours into patches and skips small far details', () => {
    const g = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ color: 'red' });
    for (let i = 0; i < 40; i++) { const me = new THREE.Mesh(new THREE.SphereGeometry(4, 32, 24), m); me.position.set(i * 30, 0, 0); g.add(me); }
    for (let i = 0; i < 10; i++) { const me = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), m); me.position.set(i * 100, 0, 0); g.add(me); }
    mergeStatic(g);
    const big = meshes(g).filter((x) => x.userData.merged && !(g.userData.smalls as THREE.Mesh[]).includes(x));
    expect(big.length).toBeGreaterThan(1);
    const cam = new THREE.PerspectiveCamera(); cam.position.set(0, 0, 0);
    g.updateMatrixWorld(true);
    cullFar(g, cam);
    const smalls = g.userData.smalls as THREE.Mesh[];
    expect(smalls.some((x) => x.visible)).toBe(true);
    expect(smalls.some((x) => !x.visible)).toBe(true);
  });

  it('gives thin rounded boxes (leaves) plain box shapes', () => {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) { const me = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.15, 4, 3, 0.07), new THREE.MeshStandardMaterial({ color: 'green' })); me.position.x = i * 2; g.add(me); }
    mergeStatic(g);
    const merged = meshes(g)[0];
    const tris = (merged.geometry.index ? merged.geometry.index.count : merged.geometry.attributes.position.count) / 3;
    expect(tris).toBe(36);
  });

  it("merges a car's still parts, and each wheel's parts onto the wheel so it still spins", () => {
    const car = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: 'red' });
    for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), paint); p.position.x = i; car.add(p); }
    const wheel = new THREE.Group(); wheel.userData.anchor = true; car.add(wheel);
    const tyre = new THREE.MeshStandardMaterial({ color: 'black' });
    for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), tyre); s.position.y = i * 0.1; wheel.add(s); }
    const b = bakeWhenSettled(car, { lighten: false });
    const cam = new THREE.PerspectiveCamera();
    for (let t = 0; t < 2; t += 0.05) { wheel.rotation.x = t * 10; b.update(0.05, cam); }
    expect(b.stats().merged).toBe(9);
    expect(wheel.children.some((c) => c.userData.baked)).toBe(true);
  });
});
