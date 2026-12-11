import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { bakeWhenSettled, lighter } from '../src/games/comet/bake';

const cam = new THREE.PerspectiveCamera();
const run = (b: ReturnType<typeof bakeWhenSettled>, secs: number, each?: (t: number) => void) => {
  for (let t = 0; t < secs; t += 0.05) { each?.(t); b.update(0.05, cam); }
};
const drawn = (root: THREE.Object3D) => { let n = 0; root.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.layers.test(cam.layers)) n++; }); return n; };

function scene() {
  const root = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 'red' });
  const g = new THREE.SphereGeometry(1, 12, 8);
  for (let i = 0; i < 10; i++) { const me = new THREE.Mesh(g, m); me.position.set(i * 3, 0, 0); root.add(me); }
  // A turning planet with trees on it, and a bobbing thing
  const planet = new THREE.Group(); root.add(planet);
  for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(g, m); t.position.set(0, 5, i); planet.add(t); }
  const bob = new THREE.Mesh(g, m); root.add(bob);
  const lock = new THREE.Mesh(g, m); lock.userData.live = true; root.add(lock);
  const lock2 = new THREE.Mesh(g, m); lock2.userData.live = true; root.add(lock2);
  return { root, planet, bob, lock };
}

describe('Comet scenery merging', () => {
  it('merges what sits still, keeps what moves, and merges trees onto their turning planet', () => {
    const { root, planet, bob } = scene();
    const b = bakeWhenSettled(root);
    expect(drawn(root)).toBe(18);
    run(b, 2, (t) => { planet.rotation.y = t; bob.position.y = Math.sin(t * 5); });
    expect(b.stats().settled).toBe(true);
    expect(b.stats().merged).toBe(15);
    // 10 still things -> 1, 5 trees -> 1 (on the planet), the bobbing thing and two locks stay
    expect(drawn(root)).toBe(5);
    expect(planet.children.some((c) => c.userData.baked)).toBe(true);
  });

  it('undoes a merged patch as soon as one of its things moves, hides or is removed', () => {
    const { root } = scene();
    const b = bakeWhenSettled(root);
    run(b, 2);
    const before = drawn(root);
    const one = root.children.find((c) => (c as THREE.Mesh).isMesh && c.layers.mask !== 1)!;
    one.visible = false;
    run(b, 0.5);
    expect(drawn(root)).toBeGreaterThan(before);
    expect(one.layers.test(cam.layers)).toBe(true);
    b.dispose();
    root.traverse((o) => expect(o.userData.baked).toBeFalsy());
  });

  it('gives small shapes fewer facets and leaves big ones alone', () => {
    const pebble = lighter(new THREE.SphereGeometry(0.1, 32, 24), 1) as THREE.SphereGeometry;
    expect(pebble.parameters.widthSegments).toBeLessThan(32);
    const planet = new THREE.SphereGeometry(40, 32, 20);
    expect(lighter(planet, 1)).toBe(planet);
    const box = lighter(new RoundedBoxGeometry(0.5, 0.5, 0.5, 3, 0.1), 1) as RoundedBoxGeometry;
    expect((box as unknown as { parameters: { segments: number } }).parameters.segments).toBe(1);
    // Same size asked twice: the same shape is reused
    expect(lighter(new THREE.SphereGeometry(0.1, 32, 24), 1)).toBe(pebble);
  });
});
