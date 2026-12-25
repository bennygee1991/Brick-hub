/** Big Buzz: a giant wind-up toy bee with goo on his back. Kind eyes, a grumpy brow, and no sting. */
import * as THREE from 'three';
import { mesh } from '../../../core/engine';
import { PAL } from '../../../core/palette';
import { mat, sphere } from '../../../hub/toy';
import { piece } from '../art';

/** `goo` are the places for the blobs, from the middle of his feet. He faces +z. */
export function bigBuzz(goo: THREE.Vector3[]) {
  const made = piece('big_buzz'), part = (n: string) => made?.part(n) ?? new THREE.Group();
  const group = new THREE.Group(), body = new THREE.Group(), key = part('key'), brows = part('brows'), face = new THREE.Group();
  group.userData.live = true;
  const add = (to: THREE.Object3D, g: THREE.BufferGeometry, c: string, x: number, y: number, z: number, rough = 0.4) => { const o = mesh(g, mat(c, rough)); o.position.set(x, y, z); to.add(o); return o; };
  let eyes = [part('eye_l'), part('eye_r')], smile: THREE.Object3D = part('smile'), frown: THREE.Object3D = part('frown'), wings = [{ p: part('wing_l'), s: -1 }, { p: part('wing_r'), s: 1 }];
  if (made) body.add(made.part('fur'));
  else {
    eyes = [];
    add(body, sphere(1, 40, 28), PAL.yellow, 0, 2.1, 0, 0.3).scale.set(1.75, 1.7, 2.15);
    for (const z of [-1.25, -0.35, 0.55]) { const k = Math.sqrt(1 - (z / 2.15) ** 2); add(body, new THREE.TorusGeometry(1, 0.13, 10, 44), PAL.navy, 0, 2.1, z).scale.set(1.75 * k, 1.7 * k, 1.5); }
    add(body, sphere(1.15, 32, 24), PAL.yellow, 0, 2.35, 2.35, 0.3);
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(s * 0.42, 2.6, 3.28);
      add(e, sphere(0.33, 20, 14), PAL.white, 0, 0, 0, 0.2); add(e, sphere(0.17, 16, 12), PAL.ink, -s * 0.03, -0.02, 0.24, 0.2); add(e, sphere(0.055, 8, 6), PAL.white, -s * 0.03 + 0.06, 0.07, 0.38);
      face.add(e); eyes.push(e);
      add(face, sphere(0.2, 14, 10), PAL.pink, s * 0.82, 2.08, 3.1).scale.z = 0.5;
      const b = add(brows, new THREE.CapsuleGeometry(0.07, 0.4, 4, 8), PAL.navy, s * 0.42, 3, 3.38); b.rotation.z = Math.PI / 2 + s * 0.38;
      const f = add(body, new THREE.CylinderGeometry(0.06, 0.06, 0.95, 10), PAL.navy, s * 0.5, 3.75, 2.55); f.rotation.z = -s * 0.35; add(body, sphere(0.19, 14, 10), PAL.navy, s * 0.67, 4.25, 2.55);
      for (const z of [-0.9, 0.1, 1.1]) add(body, new THREE.CapsuleGeometry(0.13, 0.5, 4, 10), PAL.navy, s * 0.95, 0.38, z).rotation.z = s * 0.25;
    }
    smile = add(face, new THREE.TorusGeometry(0.3, 0.055, 8, 22, Math.PI), PAL.ink, 0, 2.02, 3.44); frown = add(face, new THREE.TorusGeometry(0.2, 0.055, 8, 18, Math.PI), PAL.ink, 0, 1.86, 3.42);
    smile.rotation.z = Math.PI; smile.visible = false;
    face.add(brows);
    // The key that winds him up, where a sting would be on anybody else
    const shaft = add(key, new THREE.CylinderGeometry(0.12, 0.12, 0.7, 14), PAL.orange, 0, 0, -0.2, 0.25); shaft.rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) add(key, new THREE.TorusGeometry(0.34, 0.12, 10, 24), PAL.orange, s * 0.42, 0, -0.55, 0.25);
    key.position.set(0, 2.1, -2.2);
    body.add(key, face);
    const film = new THREE.MeshStandardMaterial({ color: PAL.glass, roughness: 0.1, transparent: true, opacity: 0.75 });
    wings = [-1, 1].map((s) => { const p = new THREE.Group(), w = new THREE.Mesh(sphere(1, 24, 12), film); w.scale.set(1.5, 0.08, 0.8); w.position.x = s * 1.4; p.add(w); p.position.set(s * 0.95, 3.35, 0.5); body.add(p); return { p, s }; });
  }
  const blobs = goo.map((at) => {
    const m = new THREE.MeshStandardMaterial({ color: PAL.purple, emissive: PAL.lilac, emissiveIntensity: 0, roughness: 0.1 }), b = new THREE.Group();
    for (const [x, y, z, r] of [[0, 0, 0, 0.62], [0.42, -0.14, 0.2, 0.36], [-0.4, -0.16, -0.16, 0.38], [0.1, -0.18, -0.44, 0.34]]) { const q = mesh(sphere(r, 18, 12), m); q.position.set(x, y, z); q.scale.y = 0.75; b.add(q); }
    b.position.copy(at); body.add(b);
    return { b, m, lit: false, gone: 0 };
  });
  group.add(body);
  return {
    group,
    light(i: number, on: boolean) { blobs.forEach((q, k) => { q.lit = on && k === i; }); },
    splat(i: number) { if (blobs[i]) { blobs[i].gone = 0.001; blobs[i].lit = false; } },
    pose(o: { t: number; flying: number; free: boolean; laugh: number; sleepy: number; squish: number }, dt: number) {
      key.rotation.z += dt * (o.free ? 9 : 1.6 + o.flying * 3);
      smile.visible = o.free || o.laugh > 0; frown.visible = !smile.visible; brows.visible = !smile.visible;
      // Stuck wings only twitch; free ones whirr
      const on = o.free ? 1 : 0.22 * o.flying;
      for (const w of wings) w.p.rotation.z = w.s * ((o.free ? 0.35 : -0.35) + Math.sin(o.t * (o.free ? 38 : 21) + w.s) * 0.5 * on);
      body.position.y = o.laugh > 0 ? Math.abs(Math.sin(o.t * 11)) * 0.22 : 0;
      const breath = (1 - o.flying) * Math.sin(o.t * 3) * 0.015;
      body.scale.set(1 + o.squish * 0.08 - breath, 1 - o.squish * 0.12 + breath * 2, 1 + o.squish * 0.08 - breath);
      eyes.forEach((e) => (e.scale.y = o.laugh > 0 ? 0.3 : o.sleepy > 0 ? 0.45 : Math.floor(o.t * 8) % 28 === 0 ? 0.15 : 1));
      for (const q of blobs) {
        q.m.emissiveIntensity = q.lit ? 0.7 + Math.sin(o.t * 8) * 0.45 : 0;
        if (q.gone) { q.gone += dt * 3; q.b.scale.setScalar(Math.max(0.001, q.gone < 0.35 ? 1 + q.gone : 1.35 - (q.gone - 0.35) * 2.4)); q.b.visible = q.gone < 0.92; }
        else q.b.scale.setScalar(q.lit ? 1.08 + Math.sin(o.t * 8) * 0.08 : 1);
      }
    },
  };
}
