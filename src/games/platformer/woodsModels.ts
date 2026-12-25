/** Buzzy Woods: giant daisies, honeycomb, the bees that give rides, and splats of honey. */
import * as THREE from 'three';
import { mesh } from '../../core/engine';
import { PAL } from '../../core/palette';
import { mat, sphere } from '../../hub/toy';
import { whole } from './art';

const place = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number): T => { o.position.set(x, y, z); return o; };
const drum = (r: number, h: number, n = 32) => new THREE.CylinderGeometry(r, r, h, n);
const PETALS = [PAL.pink, PAL.white, PAL.lilac, PAL.peach];

/** A giant daisy to stand on. Its top is at 0, and its stalk goes a long way down. */
export function daisy(w: number, seed = 0): THREE.Group {
  const g = new THREE.Group(), r = w / 2, n = Math.max(9, Math.round(r * 5)), petal = mat(PETALS[Math.abs(seed) % PETALS.length], 0.5);
  const head = whole('giant_daisy', { accent: PETALS[Math.abs(seed) % PETALS.length] });
  if (head) { head.scale.set(r, Math.max(1, r * 0.8), r); g.add(head); }
  else {
  g.add(place(mesh(drum(r * 0.72, 0.34, 36), mat(PAL.yellow, 0.6)), 0, -0.17, 0));
  const rim = mesh(new THREE.TorusGeometry(r * 0.7, 0.09, 8, 36), mat(PAL.orange, 0.6)); rim.rotation.x = Math.PI / 2; g.add(place(rim, 0, -0.07, 0));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, p = mesh(sphere(1, 14, 8), petal);
    p.scale.set(r * 0.36, 0.13, (Math.PI * r * 0.8) / n * 1.15); p.rotation.y = -a;
    g.add(place(p, Math.cos(a) * r * 0.72, -0.14 - (i % 2) * 0.05, Math.sin(a) * r * 0.72));
  }
  }
  const green = mat(PAL.leaf, 0.7);
  if (!head) g.add(place(mesh(new THREE.CylinderGeometry(r * 0.5, 0.2, 0.6, 20), green), 0, -0.6, 0));
  g.add(place(mesh(new THREE.CylinderGeometry(0.2, 0.34, 16, 14), green), 0, -8.6, 0));
  for (const s of [-1, 1]) { const l = mesh(sphere(1, 14, 8), green); l.scale.set(1.1, 0.12, 0.45); l.rotation.z = s * 0.5; g.add(place(l, s * 1.05, -3.4 - s * 0.8, 0)); }
  return g;
}

/** A slab of honeycomb: a wooden-gold frame full of little six-sided cells. */
export function honeycomb(w: number, d: number, h: number, round: boolean): THREE.Group {
  const g = new THREE.Group(), frame = mat(PAL.oak, 0.6), cell = 0.5, hw = w / 2, hd = (round ? w : d) / 2;
  if (round) g.add(place(mesh(drum(hw, h, 6), frame), 0, -h / 2, 0));
  else g.add(place(mesh(new THREE.BoxGeometry(w, h, d), frame), 0, -h / 2, 0));
  const spots: [number, number][] = [];
  for (let row = 0, z = -hd + cell; z < hd - cell * 0.7; z += cell * 1.55, row++) for (let x = -hw + cell + (row % 2 ? cell * 0.9 : 0); x < hw - cell * 0.7; x += cell * 1.8) if (!round || Math.hypot(x, z) < hw * 0.87 - cell) spots.push([x, z]);
  const cells = new THREE.InstancedMesh(drum(cell * 0.92, 0.06, 6), new THREE.MeshStandardMaterial({ roughness: 0.25 }), spots.length), m = new THREE.Matrix4(), c = new THREE.Color();
  spots.forEach(([x, z], i) => { cells.setMatrixAt(i, m.makeTranslation(x, -0.018, z)); cells.setColorAt(i, c.set(i % 5 === 2 ? PAL.orange : i % 3 ? PAL.yellow : PAL.butter)); });
  cells.receiveShadow = true;
  g.add(cells);
  // Honey running down the front
  for (let i = 0; i < Math.floor(w / 1.5); i++) { const l = 0.4 + ((i * 7) % 5) * 0.16; if (l < h && !round) g.add(place(mesh(new THREE.CapsuleGeometry(0.16, l, 4, 10), mat(PAL.orange, 0.2)), -hw + 0.8 + i * 1.5, -l / 2 + 0.02, hd)); }
  return g;
}

/** A big friendly bee, facing +z, its back at 0. `wings` flap. No sting at all. */
export function rideBee(w: number): THREE.Group {
  const g = new THREE.Group(), r = w / 2, body = new THREE.Group();
  g.userData.live = true;
  const main = mesh(sphere(1, 28, 20), mat(PAL.yellow, 0.35)); main.scale.set(r * 0.86, 0.72, r * 1.08); body.add(place(main, 0, -0.74, 0));
  for (const z of [-0.55, 0.05]) { const k = Math.sqrt(1 - (z / 1.08) ** 2), s = mesh(new THREE.TorusGeometry(1, 0.09, 8, 36), mat(PAL.navy, 0.4)); s.scale.set(r * 0.87 * k, 0.73 * k, 1.4); body.add(place(s, 0, -0.74, z * r)); }
  // A soft pink seat
  const seat = mesh(sphere(1, 24, 12), mat(PAL.pink, 0.8)); seat.scale.set(r * 0.62, 0.12, r * 0.62); body.add(place(seat, 0, -0.07, -0.05));
  const head = mesh(sphere(0.56, 24, 18), mat(PAL.yellow, 0.35)); body.add(place(head, 0, -0.66, r * 1.12));
  for (const s of [-1, 1]) {
    body.add(place(mesh(sphere(0.15, 14, 10), mat(PAL.white, 0.2)), s * 0.2, -0.55, r * 1.12 + 0.46), place(mesh(sphere(0.075, 12, 8), mat(PAL.ink, 0.2)), s * 0.19, -0.53, r * 1.12 + 0.59));
    const f = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.44, 8), mat(PAL.navy)); f.rotation.z = -s * 0.4; body.add(place(f, s * 0.24, -0.02, r * 1.1), place(mesh(sphere(0.09, 10, 8), mat(PAL.navy)), s * 0.33, 0.2, r * 1.1), place(mesh(sphere(0.09, 10, 8), mat(PAL.pink)), s * 0.36, -0.74, r * 1.12 + 0.42));
  }
  const smile = mesh(new THREE.TorusGeometry(0.15, 0.03, 6, 16, Math.PI), mat(PAL.ink)); smile.rotation.z = Math.PI; body.add(place(smile, 0, -0.74, r * 1.12 + 0.54));
  const film = new THREE.MeshStandardMaterial({ color: PAL.glass, roughness: 0.1, transparent: true, opacity: 0.7 }), wings: THREE.Object3D[] = [];
  for (const s of [-1, 1]) for (const z of [0.25, -0.35]) { const p = new THREE.Group(), q = new THREE.Mesh(sphere(1, 16, 10), film); q.scale.set(0.62, 0.05, 0.32); q.position.x = s * 0.6; p.add(q); body.add(place(p, s * r * 0.78, -0.42, z)); wings.push(p); p.userData.side = s; }
  g.add(body);
  g.userData.wings = wings;
  return g;
}

/** Splats of honey on the ground that dry up after a while. Walking through one is slow. */
export function honeySplats(scene: THREE.Scene, most = 36) {
  const m = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: PAL.orange, emissive: PAL.orange, emissiveIntensity: 0.15, roughness: 0.1, polygonOffset: true, polygonOffsetFactor: -2 }), most);
  const all: { x: number; y: number; z: number; r: number; age: number; life: number }[] = [], mx = new THREE.Matrix4();
  m.frustumCulled = false; m.userData.live = true; m.count = 0; m.receiveShadow = true;
  scene.add(m);
  const size = (s: (typeof all)[number]) => s.r * Math.min(1, s.age * 5) * Math.min(1, (s.life - s.age) * 2);
  return {
    add(x: number, y: number, z: number, r: number, life: number) { if (all.length >= most) all.shift(); all.push({ x, y, z, r, life, age: 0 }); },
    under: (f: THREE.Vector3) => all.some((s) => Math.abs(f.y - s.y) < 0.25 && Math.hypot(f.x - s.x, f.z - s.z) < size(s)),
    frame(dt: number) {
      for (let i = all.length - 1; i >= 0; i--) if ((all[i].age += dt) >= all[i].life) all.splice(i, 1);
      if (!all.length && !m.count) return;
      m.count = all.length;
      all.forEach((s, i) => m.setMatrixAt(i, mx.makeScale(size(s), 1, size(s) * 0.85).setPosition(s.x, s.y + 0.02 + i * 0.0006, s.z)));
      m.instanceMatrix.needsUpdate = true;
    },
  };
}
