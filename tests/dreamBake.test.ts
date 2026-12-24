import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Blobs, RoomBake } from '../src/games/dream/bake';
import type { Placed } from '../src/games/dream/progress';

const piece = (k: string, x: number, tall = 2): [Placed, THREE.Object3D] => {
  const g = new THREE.Group();
  g.position.x = x;
  for (const c of ['#E5484D', '#7BC74D']) g.add(new THREE.Mesh(new THREE.BoxGeometry(1, tall, 1), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 })));
  return [{ k, x, z: 0, r: 0, c: 0 } as Placed, g];
};
const seen = (o: THREE.Object3D) => { let n = 0; o.traverse((c) => { if ((c as THREE.Mesh).isMesh && c.layers.isEnabled(0)) n++; }); return n; };
const solid = (b: RoomBake) => (b.group.children as THREE.Mesh[]).reduce((n, m) => { const i = m.geometry.index!; let t = 0; for (let j = 0; j < i.count; j += 3) if (i.getX(j) !== i.getX(j + 1)) t++; return n + t; }, 0);

describe('merging a room', () => {
  it('turns every still piece of one kind of surface into one mesh, in its right place and colours', () => {
    const b = new RoomBake(), a = piece('bed', -3), c = piece('sofa', 3);
    b.build([a, c]);
    expect(b.group.children).toHaveLength(1);
    expect(seen(a[1]) + seen(c[1])).toBe(0);
    const m = b.group.children[0] as THREE.Mesh, box = new THREE.Box3().setFromObject(m);
    expect([box.min.x, box.max.x]).toEqual([-3.5, 3.5]);
    expect(new Set(Array.from({ length: m.geometry.attributes.color.count }, (_, i) => m.geometry.attributes.color.getX(i).toFixed(2))).size).toBe(2);
    expect(solid(b)).toBe(48);
  });
  it('lifts one piece out and leaves the rest', () => {
    const b = new RoomBake(), a = piece('bed', -3), c = piece('sofa', 3);
    b.build([a, c]);
    b.loosen(a[0]);
    expect([seen(a[1]), seen(c[1]), b.has(a[0]), b.has(c[0]), solid(b)]).toEqual([2, 0, false, true, 24]);
    b.loosen(a[0]);
    expect(solid(b)).toBe(24);
    b.clear();
    expect([seen(c[1]), b.group.children.length]).toEqual([2, 0]);
  });
  it('lets only tall things throw a shadow', () => {
    const b = new RoomBake();
    b.build([piece('bed', 0, 2.5), piece('duck', 3, 0.4)]);
    expect(b.group.children.map((m) => m.castShadow).sort()).toEqual([false, true]);
  });
  it('leaves see-through parts alone', () => {
    const b = new RoomBake(), a = piece('fishtank', 0);
    ((a[1].children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial).transparent = true;
    b.build([a]);
    expect(seen(a[1])).toBe(1);
  });
  it('merges thirty pieces quickly', () => {
    const b = new RoomBake(), all = Array.from({ length: 30 }, (_, i) => piece('bed', i));
    b.build(all);
    const t = performance.now(); b.build(all);
    expect(performance.now() - t).toBeLessThan(50);
  });
  it('puts one soft shadow under each thing', () => {
    const s = new Blobs(3);
    s.set(Array.from({ length: 5 }, (_, i) => ({ x: i, z: 0, w: 1, d: 1, turn: 0 })));
    expect(s.mesh.count).toBe(3);
  });
});
