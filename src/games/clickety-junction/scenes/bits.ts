/** Small floating things, all of one kind in one draw: steam, bubbles, spray and sparkles. */
import * as THREE from 'three';
import { PAL } from '../../../core/palette';

export interface Puff { at: THREE.Vector3; v?: THREE.Vector3; size: number; life: number; colour?: string; /** Down (or, below 0, up) each second. */ fall?: number }
export function makeBits(scene: THREE.Object3D, most: number, look: { opacity?: number; rough?: number; glow?: number; shape?: THREE.BufferGeometry } = {}) {
  const mat = new THREE.MeshStandardMaterial({ color: PAL.white, roughness: look.rough ?? 0.9, emissive: PAL.white, emissiveIntensity: look.glow ?? 0, transparent: (look.opacity ?? 1) < 1, opacity: look.opacity ?? 1, depthWrite: (look.opacity ?? 1) >= 1 });
  const mesh = new THREE.InstancedMesh(look.shape ?? new THREE.SphereGeometry(1, 10, 8), mat, most);
  mesh.frustumCulled = false;
  mesh.userData.live = true;
  scene.add(mesh);
  const all = Array.from({ length: most }, () => ({ at: new THREE.Vector3(), v: new THREE.Vector3(), size: 0, life: 0, age: 0, fall: 0 }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), none = new THREE.Matrix4().makeScale(0, 0, 0), white = new THREE.Color(PAL.white), tint = new THREE.Color();
  for (let i = 0; i < most; i++) { mesh.setMatrixAt(i, none); mesh.setColorAt(i, white); }
  let next = 0;
  return {
    mesh,
    add(p: Puff) {
      const i = next; next = (next + 1) % most;
      const a = all[i];
      a.at.copy(p.at); a.v.copy(p.v ?? a.v.set(0, 0, 0)); a.size = p.size; a.life = p.life; a.age = 0; a.fall = p.fall ?? 0;
      mesh.setColorAt(i, p.colour ? tint.set(p.colour) : white);
      mesh.instanceColor!.needsUpdate = true;
    },
    update(dt: number) {
      for (let i = 0; i < most; i++) {
        const a = all[i];
        if (!a.life) continue;
        a.age += dt;
        if (a.age >= a.life) { a.life = 0; mesh.setMatrixAt(i, none); continue; }
        a.v.y -= a.fall * dt;
        a.at.addScaledVector(a.v, dt);
        const u = a.age / a.life, s = a.size * (u < 0.25 ? 0.4 + u * 2.4 : 1 - ((u - 0.25) / 0.75) ** 3);
        mesh.setMatrixAt(i, m4.compose(a.at, q, sc.setScalar(Math.max(0.0001, s))));
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
