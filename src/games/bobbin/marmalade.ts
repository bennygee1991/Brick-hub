/** Behind the Moonscale Door: Marmalade the dragon, her egg in its knitted cosy, and Crumpet. */
import * as THREE from 'three';
import { cone, cyl, mat, mergeStatic, put, sphere } from '../../hub/toy';
import { joint, toy } from './toys';

const ORANGE = '#F5A524', CREAM = '#FFF1DC', INK = '#23324A', TEAL = '#2EC4B6';
const felt = (c: string) => mat(c, 0.95);

/** One eye that can be shut: a ball, and a lid that comes down over it. */
function eye(head: THREE.Object3D, x: number, y: number, z: number, r: number): (open: number) => void {
  const e = new THREE.Group();
  e.position.set(x, y, z);
  head.add(e);
  put(e, sphere(r, 14, 10), mat('#FFFFFF', 0.3), 0, 0, 0, false);
  put(e, sphere(r * 0.62, 12, 8), mat(INK, 0.25), 0, 0, r * 0.55, false);
  put(e, sphere(r * 0.2, 6, 5), mat('#FFFFFF', 0.2), r * 0.2, r * 0.25, r * 1.05, false);
  const shut = put(head, new THREE.TorusGeometry(r * 0.85, r * 0.16, 6, 14, Math.PI), mat(INK, 0.6), x, y + r * 0.15, z + r * 0.75, false);
  shut.rotation.z = Math.PI;
  return (open) => { e.scale.y = Math.max(0.02, open); e.visible = open > 0.05; shut.visible = open < 0.2; };
}

export interface Marmalade { group: THREE.Group; /** 0 asleep, 1 wide awake. */ wake: number; update(t: number): void }

/** Curled round in a ring, with her chin on her paws. About 5 wide. */
export function marmaladeModel(): Marmalade {
  const made = toy('marmalade');
  if (made) {
    const part = (n: string) => joint(made, n), curl = part('curl'), head = part('head'), smile = part('smile'), y0 = head.position.y;
    const lids = (['l', 'r'] as const).map((s) => { const e = part(`eye_${s}`), shut = part(`shut_${s}`); return (open: number) => { e.scale.y = Math.max(0.02, open); e.visible = open > 0.05; shut.visible = open < 0.2; }; });
    const m: Marmalade = {
      group: made, wake: 0,
      update(t) {
        const blink = Math.sin(t * 0.9) > 0.985 ? 0.05 : 1;
        // One eye first, then the other
        lids[0](Math.min(1, m.wake * 2) * blink); lids[1](Math.max(0, m.wake * 2 - 1) * blink);
        smile.scale.set(0.85 + m.wake * 0.25, 0.6 + m.wake * 0.5, 1);
        curl.scale.y = 1 + Math.sin(t * 1.4) * 0.018;
        head.rotation.z = Math.sin(t * 0.8) * 0.03; head.position.y = y0 + m.wake * 0.16 + Math.sin(t * 1.4) * 0.02;
      },
    };
    m.update(0);
    return m;
  }
  const g = new THREE.Group(), curl = new THREE.Group();
  g.add(curl);
  // Body, round the back and the left; the tail tapers in front
  const N = 15;
  for (let i = 0; i <= N; i++) {
    const k = i / N, a = 0.35 + k * Math.PI * 1.45, r = 0.9 * Math.sin(Math.min(1, 0.55 + (1 - k) * 0.8) * Math.PI * 0.5) * (k > 0.6 ? 1 - (k - 0.6) * 1.9 : 1), x = Math.cos(a) * 1.75, z = -Math.sin(a) * 1.15;
    put(curl, sphere(Math.max(0.16, r), 16, 12), felt(ORANGE), x, Math.max(0.16, r) * 0.85, z);
    if (i % 2 === 0 && k < 0.92) put(curl, sphere(0.17 * Math.max(0.4, r) + 0.03, 10, 8), felt('#FFF1A8'), x, r * 1.72 + 0.04, z, false);
  }
  // A row of points over her head and a folded wing
  const wing = put(curl, sphere(0.8, 14, 10), felt('#D9774B'), 1.1, 1.35, -0.75); wing.scale.set(1.1, 0.75, 0.25); wing.rotation.z = -0.5;
  mergeStatic(curl);
  const head = new THREE.Group();
  head.position.set(2.05, 0.75, 0.75);
  g.add(head);
  put(head, sphere(0.72, 20, 16), felt(ORANGE), 0, 0.1, 0).scale.set(1.05, 0.92, 1);
  put(head, sphere(0.46, 16, 12), felt('#FFC2A1'), 0, -0.14, 0.52).scale.set(1.05, 0.62, 1);
  for (const s of [-1, 1]) {
    put(head, sphere(0.05, 8, 6), mat('#B5523B', 0.8), 0.16 * s, 0, 0.9, false);
    // Small horns swept back, and a frill of three points on each cheek
    const horn = put(head, cone(0.12, 0.42, 10), felt('#FFF1A8'), 0.24 * s, 0.82, -0.28); horn.rotation.set(-0.7, 0, -0.15 * s);
    for (const [a, l] of [[0.55, 0.4], [0.05, 0.46], [-0.45, 0.36]]) { const f = put(head, cone(0.13, l, 4), felt('#D9774B'), (0.72 + l * 0.2) * Math.cos(a) * s, 0.12 + Math.sin(a) * 0.7, -0.22); f.rotation.z = (a - Math.PI / 2) * s; f.scale.z = 0.4; }
    put(head, sphere(0.13, 10, 8), felt('#F2729B'), 0.5 * s, -0.1, 0.52, false).scale.set(1, 0.7, 0.35);
    put(g, sphere(0.3, 14, 10), felt(ORANGE), 2.05 + 0.42 * s, 0.24, 1.45).scale.set(1, 0.75, 1.3);
  }
  for (let i = 0; i < 3; i++) put(head, sphere(0.1, 10, 8), felt('#FFF1A8'), 0, 0.76 - i * 0.03, 0.14 - i * 0.24, false);
  const smile = put(head, new THREE.TorusGeometry(0.24, 0.028, 6, 18, Math.PI), mat('#B5523B', 0.8), 0, -0.1, 0.93, false);
  smile.rotation.z = Math.PI; smile.rotation.x = 0.2;
  const left = eye(head, -0.27, 0.24, 0.57, 0.15), right = eye(head, 0.27, 0.24, 0.57, 0.15);
  const m: Marmalade = {
    group: g, wake: 0,
    update(t) {
      const blink = Math.sin(t * 0.9) > 0.985 ? 0.05 : 1;
      // One eye first, then the other
      left(Math.min(1, m.wake * 2) * blink); right(Math.max(0, m.wake * 2 - 1) * blink);
      smile.scale.set(1 + m.wake * 0.3, 0.4 + m.wake * 0.6, 1);
      curl.scale.y = 1 + Math.sin(t * 1.4) * 0.018;
      head.rotation.z = Math.sin(t * 0.8) * 0.03; head.position.y = 0.75 + m.wake * 0.16 + Math.sin(t * 1.4) * 0.02;
    },
  };
  m.update(0);
  return m;
}

export interface Egg { group: THREE.Group; /** 0 whole, up to 3 cracks, 4 hatched. */ crack(n: number): void; update(t: number, shake: number): void }

/** A big speckled egg in a teal and cream knitted cosy. */
export function eggModel(): Egg {
  const g = new THREE.Group(), rock = new THREE.Group(), made = toy('egg_cosy');
  g.add(rock);
  let lid: THREE.Object3D;
  if (made) { rock.add(made); lid = joint(made, 'lid'); } else {
  const profile = (a: number, b: number) => Array.from({ length: 12 }, (_, i) => { const p = a + ((b - a) * i) / 11; return new THREE.Vector2(Math.max(0.001, Math.sin(p) * 0.62 * (1 - 0.12 * Math.cos(p))), 0.85 - Math.cos(p) * 0.85); });
  const shell = new THREE.MeshStandardMaterial({ color: '#FFF4DC', roughness: 0.7, side: THREE.DoubleSide });
  put(rock, new THREE.LatheGeometry(profile(0, 1.95), 24), shell, 0, 0, 0);
  lid = new THREE.Group(); rock.add(lid);
  put(lid, new THREE.LatheGeometry(profile(1.95, Math.PI), 24), shell, 0, 0, 0);
  for (let i = 0; i < 9; i++) { const p = 2.05 + (i % 3) * 0.33, a = i * 2.4, r = Math.sin(p) * 0.62 * (1 - 0.12 * Math.cos(p)); put(lid, sphere(0.06, 8, 6), mat('#D9774B', 0.8), Math.sin(a) * r, 0.85 - Math.cos(p) * 0.85, Math.cos(a) * r, false).scale.setScalar(0.8 + (i % 3) * 0.3); }
  // The cosy: knitted rounds, a rolled edge, and a button from Mrs Thimbleby
  for (let i = 0; i < 7; i++) { const p = 0.55 + i * 0.21, r = Math.sin(p) * 0.62 * (1 - 0.12 * Math.cos(p)); put(rock, new THREE.TorusGeometry(r, 0.1, 8, 28), felt(i % 2 ? CREAM : TEAL), 0, 0.85 - Math.cos(p) * 0.85, 0).rotation.x = Math.PI / 2; }
  put(rock, cyl(0.1, 0.1, 0.05, 14), mat('#F2729B', 0.5), 0, 0.72, 0.74, false).rotation.x = Math.PI / 2;
  }
  const cracks = [0, 1, 2].map((n) => {
    const c = new THREE.Group(), line = mat('#7A5233', 0.9);
    for (let i = 0; i < 4; i++) { const a = (n - 1) * 0.75 + (i - 1.5) * 0.16, p = 2.0 + (i % 2) * 0.16 + n * 0.02, r = Math.sin(p) * 0.63 * (1 - 0.12 * Math.cos(p)); const s = put(c, cyl(0.014, 0.014, 0.17, 4), line, Math.sin(a) * r, 0.85 - Math.cos(p) * 0.85, Math.cos(a) * r, false); s.rotation.z = i % 2 ? 0.8 : -0.8; }
    c.visible = false; lid.add(c); return c;
  });
  let n = 0, popped = 0;
  return {
    group: g,
    crack(k) { n = k; cracks.forEach((c, i) => { c.visible = i < k; }); },
    update(t, shake) {
      rock.rotation.z = Math.sin(t * 34) * 0.07 * shake;
      if (n >= 4) { popped = Math.min(1, popped + 0.05); lid.position.set(0.95 * popped, Math.sin(popped * Math.PI) * 0.9 - popped * 1.05, 0.25 * popped); lid.rotation.z = -popped * 2.4; }
    },
  };
}

export interface Crumpet { group: THREE.Group; update(t: number, hop: number): void }

/** A very small dragon with a bit of shell for a hat. */
export function crumpetModel(hat = true): Crumpet {
  const g = new THREE.Group(), made = toy(hat ? 'crumpet' : 'crumpet_bare');
  const lively = (body: THREE.Object3D, head: THREE.Object3D, wings: THREE.Object3D[], eyes?: THREE.Object3D): Crumpet => ({
    group: g,
    update(t, hop) {
      body.position.y = hop * Math.abs(Math.sin(t * 6)) * 0.3;
      head.rotation.z = Math.sin(t * 2.1) * 0.12;
      wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.3 + Math.sin(t * (hop ? 22 : 5)) * (hop ? 0.6 : 0.15)); });
      if (eyes) eyes.scale.y = Math.sin(t * 1.3 + 1) > 0.985 ? 0.12 : 1;
    },
  });
  if (made) { g.add(made); return lively(joint(made, 'hop'), joint(made, 'head'), [joint(made, 'wing_l'), joint(made, 'wing_r')], joint(made, 'eyes')); }
  const body = new THREE.Group(), head = new THREE.Group();
  g.add(body);
  put(body, sphere(0.26, 16, 12), felt(ORANGE), 0, 0.26, 0).scale.set(1, 1.05, 0.95);
  put(body, sphere(0.19, 14, 10), felt('#FFC2A1'), 0, 0.23, 0.13).scale.set(1, 1.1, 0.75);
  for (const s of [-1, 1]) { put(body, sphere(0.09, 10, 8), felt(ORANGE), 0.15 * s, 0.05, 0.08).scale.z = 1.4; put(body, sphere(0.065, 8, 6), felt(ORANGE), 0.24 * s, 0.3, 0.12); }
  const tail = put(body, cone(0.1, 0.4, 8), felt(ORANGE), 0, 0.14, -0.32); tail.rotation.x = -1.9;
  for (let i = 0; i < 3; i++) put(body, sphere(0.055, 8, 6), felt('#FFF1A8'), 0, 0.47 - i * 0.12, -0.17 - i * 0.05, false);
  mergeStatic(body);
  const wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(0.18 * s, 0.38, -0.12); body.add(w); const m = put(w, sphere(0.17, 10, 8), felt('#FFF1A8'), 0.14 * s, 0.05, 0); m.scale.set(1.1, 0.75, 0.2); return w; });
  head.position.y = 0.68;
  body.add(head);
  put(head, sphere(0.29, 18, 14), felt(ORANGE), 0, 0, 0).scale.set(1.08, 0.95, 1);
  put(head, sphere(0.16, 12, 10), felt('#FFC2A1'), 0, -0.09, 0.2).scale.set(1.25, 0.7, 0.8);
  for (const s of [-1, 1]) {
    put(head, sphere(0.018, 6, 5), mat('#B5523B', 0.8), 0.05 * s, -0.04, 0.33, false);
    put(head, cone(0.06, 0.2, 10), felt('#FFF1A8'), 0.21 * s, 0.27, -0.04).rotation.z = -0.55 * s;
    put(head, sphere(0.05, 8, 6), felt('#F2729B'), 0.2 * s, -0.07, 0.2, false).scale.z = 0.4;
    put(head, sphere(0.062, 12, 8), mat(INK, 0.25), 0.115 * s, 0.05, 0.24, false).scale.set(0.9, 1.15, 0.7);
    put(head, sphere(0.02, 6, 5), mat('#FFFFFF', 0.2), 0.115 * s + 0.018, 0.08, 0.285, false);
  }
  if (hat) { const h = put(head, new THREE.SphereGeometry(0.17, 7, 4, 0, Math.PI * 2, 0, 1.3), new THREE.MeshStandardMaterial({ color: '#FFF4DC', roughness: 0.7, side: THREE.DoubleSide, flatShading: true }), 0, 0.2, 0.02); h.rotation.z = -0.12; }
  mergeStatic(head);
  return lively(body, head, wings);
}

/** A slice of toast on a plate, still steaming. */
export function toastModel(): THREE.Group {
  const g = new THREE.Group();
  put(g, cyl(0.3, 0.22, 0.05, 20), mat('#BFE6FF', 0.4), 0, 0.03, 0);
  const s = put(g, cyl(0.2, 0.2, 0.07, 4), mat('#D9A066', 0.9), 0, 0.1, 0); s.rotation.y = Math.PI / 4;
  const b = put(g, cyl(0.15, 0.15, 0.02, 4), mat('#FFD84D', 0.5), 0, 0.145, 0, false); b.rotation.y = Math.PI / 4;
  mergeStatic(g);
  return g;
}
