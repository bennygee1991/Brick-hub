/**
 * Draws everything that shares a shape in one go. A busy hill has nine beds,
 * six lamps and ten Pebblings: each is still its own little group in the
 * scene (so it can pop, bob and be looked up), but its meshes are hidden and
 * copied into one instanced mesh for each shape.
 */
import * as THREE from 'three';

export interface Herd { /** Call once a frame, after everything has moved. Things below `low` or above `high` can't be seen, and are left out. */ gather(low: number, high: number): void; drop(): void }

type Pen = { mesh: THREE.InstancedMesh; n: number; room: number };

export function createHerd(scene: THREE.Object3D, homes: THREE.Object3D[], shares: (m: THREE.Material) => boolean): Herd {
  const pens = new Map<string, Pen>();
  const make = (geo: THREE.BufferGeometry, mat: THREE.Material, room: number, cast: boolean): THREE.InstancedMesh => {
    const m = new THREE.InstancedMesh(geo, mat, room);
    m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; m.count = 0;
    scene.add(m);
    return m;
  };
  let lo = 0, hi = 0;
  const visit = (o: THREE.Object3D) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !(m as unknown as THREE.InstancedMesh).isInstancedMesh && !Array.isArray(m.material) && shares(m.material)) {
      if (m.userData.shown === undefined) { m.userData.shown = true; m.layers.disableAll(); }
      const key = `${m.geometry.id}:${m.material.id}`;
      let p = pens.get(key);
      if (!p) pens.set(key, p = { mesh: make(m.geometry, m.material, 16, m.castShadow), n: 0, room: 16 });
      if (p.n === p.room) {
        const big = make(m.geometry, m.material, p.room * 2, p.mesh.castShadow), was = p.mesh;
        big.instanceMatrix.array.set(was.instanceMatrix.array);
        scene.remove(was); was.dispose();
        p.mesh = big; p.room *= 2;
      }
      const y = m.matrixWorld.elements[13];
      if (y < lo || y > hi) return;
      p.mesh.setMatrixAt(p.n++, m.matrixWorld);
    }
    for (const c of o.children) if (c.visible) visit(c);
  };
  return {
    gather(low, high) {
      lo = low - 1; hi = high + 1;
      for (const p of pens.values()) p.n = 0;
      for (const h of homes) if (h.visible) { h.updateWorldMatrix(true, true); visit(h); }
      for (const p of pens.values()) { p.mesh.count = p.n; p.mesh.visible = p.n > 0; p.mesh.instanceMatrix.needsUpdate = true; }
    },
    drop() { for (const p of pens.values()) { scene.remove(p.mesh); p.mesh.dispose(); } pens.clear(); },
  };
}
