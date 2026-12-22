// @vitest-environment jsdom
/** Cars joined into a few pieces (T29): fewer draws, and nothing lost on the way. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';

const noop = (): unknown => new Proxy(() => {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : noop()), apply: () => noop(), set: () => true });
HTMLCanvasElement.prototype.getContext = (() => noop()) as never;
const { VEHICLES, buildVehicle, roadCar } = await import('../src/games/turbo/art/vehicles');
const { KartView } = await import('../src/games/turbo/race/kartView');

const count = (g: THREE.Object3D) => { let pieces = 0, tris = 0; g.traverse((o) => { const m = o as THREE.InstancedMesh; if (!m.isMesh) return; pieces++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); }); return { pieces, tris }; };
const size = (g: THREE.Object3D) => new THREE.Box3().setFromObject(g, true).getSize(new THREE.Vector3());

describe('joined cars', () => {
  for (const v of VEHICLES) it(`${v.id} keeps its shape and its wheels in a few pieces`, () => {
    const plain = buildVehicle(v.id), road = roadCar(v.id), far = roadCar(v.id, undefined, undefined, undefined, 0.35);
    const a = count(plain), b = count(road), c = count(far);
    expect(b.tris).toBe(a.tris);
    expect(b.pieces).toBeLessThanOrEqual(12);
    expect(c.tris).toBeLessThanOrEqual(24_000);
    for (const g of [road, far]) {
      expect(size(g).distanceTo(size(plain))).toBeLessThan(0.08);
      expect(g.userData.wheels).toHaveLength(4);
      for (const w of g.userData.wheels as THREE.Group[]) expect(count(w).pieces).toBe(1);
    }
  });

  it('keeps a waving driver’s arm as its own piece, so it can still wave', () => {
    const car = roadCar('zoomer', undefined, undefined, { ...VEHICLES[0].driver, waves: true });
    let rig: { arm: THREE.Object3D; turns: THREE.Object3D[] } | null = null;
    car.traverse((o) => { if (o.userData.waves) rig = o.userData.waves; });
    expect(count(rig!.arm).pieces).toBeGreaterThan(0);
    const view = new KartView(car);
    let gone = 0;
    car.traverse((o) => { if (o.userData.joined) (o as THREE.Mesh).geometry.addEventListener('dispose', () => gone++); });
    view.dispose();
    expect(gone).toBeGreaterThan(4);
  });
});
