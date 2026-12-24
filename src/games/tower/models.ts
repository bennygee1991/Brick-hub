/**
 * Tumbledown Tower toys: Wick, the mischief-makers, Big Mop and Tick-Tock,
 * friends at the Cellar Camp, and the furniture rooms are built from.
 * A cosy bedtime storybook look: soft rounded shapes, warm candlelight.
 */
import * as THREE from 'three';
import { cone, cyl, mat, put, rbox, sphere } from '../../hub/toy';
import type { BaddieKind, HatId } from './rules';

export const PAL = { flame: '#F5A524', gold: '#FFD84D', moon: '#3BA7E8', plum: '#2F3B52', cream: '#FFF8EC' };

function eyes(parent: THREE.Object3D, y: number, z: number, gap: number, r: number, look = 0) {
  for (const s of [-1, 1]) {
    put(parent, sphere(r, 14, 10), mat('#FFFFFF', 0.3), gap * s, y, z, false);
    put(parent, sphere(r * 0.55, 10, 8), mat('#23324A', 0.2), gap * s + look * r * 0.3, y - r * 0.08, z + r * 0.62, false);
    put(parent, sphere(r * 0.18, 6, 5), mat('#FFFFFF', 0.2), gap * s - r * 0.18, y + r * 0.2, z + r * 0.9, false);
  }
}
function smile(parent: THREE.Object3D, y: number, z: number, w: number, frown = false) {
  const m = put(parent, new THREE.TorusGeometry(w, w * 0.18, 6, 16, Math.PI), mat('#23324A', 0.3), 0, y, z, false);
  m.rotation.z = frown ? 0 : Math.PI;
  return m;
}
function cheeks(parent: THREE.Object3D, y: number, z: number, gap: number, r: number) {
  for (const s of [-1, 1]) { const c = put(parent, sphere(r, 10, 8), mat('#FFC2A1', 0.6), gap * s, y, z, false); c.scale.set(1, 0.55, 0.4); }
}

let glowTex: THREE.Texture | null = null;
/** The one soft white glow picture that every glow is tinted from. */
function glowPicture(): THREE.Texture {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.userData.shared = true;
  return glowTex;
}

/** A soft additive glow sprite. */
export function glowSprite(colour: string, size: number, opacity = 0.7): THREE.Sprite {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowPicture(), color: colour, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size);
  return s;
}

// ---------------------------------------------------------------- Wick

export interface WickModel {
  group: THREE.Group;
  body: THREE.Group;
  flame: THREE.Group;
  setBlue(on: boolean): void;
  setHat(h: HatId | null): void;
  update(dt: number, t: number, moving: boolean, puffing: number): void;
}

export function flameMesh(colourOut: string, colourIn: string): THREE.Group {
  const g = new THREE.Group();
  const prof = (k: number) => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(Math.max(0.001, Math.sin(Math.PI * Math.pow(t, 0.75)) * 0.32 * k * (1 - t * 0.35)), t * 0.95 * k)); }
    return new THREE.LatheGeometry(pts, 18);
  };
  const outer = new THREE.Mesh(prof(1), new THREE.MeshStandardMaterial({ color: colourOut, emissive: colourOut, emissiveIntensity: 1.3, roughness: 0.4 }));
  const inner = new THREE.Mesh(prof(0.6), new THREE.MeshStandardMaterial({ color: colourIn, emissive: colourIn, emissiveIntensity: 1.6, roughness: 0.4 }));
  inner.position.set(0, 0.02, 0.1);
  g.add(outer, inner);
  return g;
}

export function wick(): WickModel {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const wax = mat(PAL.cream, 0.55);
  put(body, cyl(0.42, 0.45, 0.95, 28), wax, 0, 0.5, 0);
  put(body, sphere(0.42, 24, 12), wax, 0, 0.97, 0).scale.y = 0.35;
  // Wax drips round the top
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const d = put(body, cyl(0.07, 0.06, 0.25 + (i % 3) * 0.12, 8), mat('#FFF4DC', 0.5), Math.sin(a) * 0.41, 0.85 - (i % 3) * 0.06, Math.cos(a) * 0.41, false);
    put(body, sphere(0.075, 8, 6), mat('#FFF4DC', 0.5), d.position.x, d.position.y - 0.13 - (i % 3) * 0.06, d.position.z, false);
  }
  // Sweetie-coloured wax stripes
  ['#F2729B', '#7DD3FC', '#FFD84D'].forEach((c, i) => {
    const band = put(body, new THREE.TorusGeometry(0.435, 0.035, 8, 32), mat(c, 0.45), 0, 0.2 + i * 0.12, 0, false);
    band.rotation.x = Math.PI / 2 + 0.18;
  });
  // Little wax arms that swing as Wick walks
  const arms: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(0.44 * sx, 0.55, 0);
    const nub = put(arm, sphere(0.09, 10, 8), wax, 0.04 * sx, -0.08, 0.02);
    nub.scale.set(0.9, 1.4, 0.9);
    body.add(arm); arms.push(arm);
  }
  eyes(body, 0.62, 0.36, 0.15, 0.11);
  smile(body, 0.42, 0.42, 0.09);
  cheeks(body, 0.5, 0.39, 0.25, 0.07);
  // Little feet
  for (const s of [-1, 1]) put(body, sphere(0.14, 10, 8), wax, s * 0.2, 0.06, 0.1).scale.set(1, 0.6, 1.3);
  put(body, cyl(0.03, 0.03, 0.18, 6), mat('#2F3B52', 0.6), 0, 1.13, 0, false);
  const flame = new THREE.Group();
  flame.position.y = 1.18;
  body.add(flame);
  const orange = flameMesh(PAL.flame, '#FFF1A8');
  const blue = flameMesh('#3BA7E8', '#BFE6FF');
  blue.visible = false;
  flame.add(orange, blue);
  const halo = glowSprite('#F5A524', 1.7, 0.4);
  halo.position.y = 0.35;
  flame.add(halo);
  const hatHolder = new THREE.Group();
  hatHolder.position.y = 1.02;
  body.add(hatHolder);
  return {
    group, body, flame,
    setBlue(on) { orange.visible = !on; blue.visible = on; halo.material.color.set(on ? '#7DD3FC' : '#F5A524'); },
    setHat(h) { hatHolder.clear(); if (h) hatHolder.add(hat(h)); },
    update(dt, t, moving, puffing) {
      const s = 1 + Math.sin(t * 9) * 0.06 + Math.sin(t * 17) * 0.04 + puffing * 0.35;
      flame.scale.set(1 - puffing * 0.1, s, 1 - puffing * 0.1);
      flame.rotation.z = Math.sin(t * 5) * 0.08;
      body.position.y = moving ? Math.abs(Math.sin(t * 11)) * 0.1 : 0;
      // Breathe when still; swing the arms when walking
      const br = moving ? 0 : Math.sin(t * 2.2) * 0.02;
      body.scale.set(1 + br, 1 - br, 1 + br);
      arms[0].rotation.x = moving ? Math.sin(t * 11) * 0.8 : Math.sin(t * 1.7) * 0.1;
      arms[1].rotation.x = moving ? -Math.sin(t * 11) * 0.8 : -Math.sin(t * 1.7) * 0.1;
      arms[0].rotation.z = -0.2 - puffing * 0.6; arms[1].rotation.z = 0.2 + puffing * 0.6;
      body.rotation.z += ((moving ? Math.sin(t * 11) * 0.08 : 0) - body.rotation.z) * Math.min(1, dt * 10);
    },
  };
}

function hat(h: HatId): THREE.Group {
  const g = new THREE.Group();
  // Hats sit at the back so the flame still shows
  g.position.z = -0.12;
  switch (h) {
    case 'party': {
      const c = put(g, cone(0.22, 0.5, 18), mat('#2EC4B6', 0.4), 0.2, 0.25, 0); c.rotation.z = -0.4;
      put(g, sphere(0.07, 10, 8), mat('#FFD84D', 0.3), 0.32, 0.5, 0);
      break;
    }
    case 'bow':
      for (const s of [-1, 1]) { const b = put(g, sphere(0.15, 12, 8), mat('#F2729B', 0.4), s * 0.16, 0.05, 0.05); b.scale.set(1.2, 0.8, 0.5); }
      put(g, sphere(0.07, 10, 8), mat('#F2729B', 0.4), 0, 0.05, 0.08);
      g.position.set(0.22, 0, 0.18);
      break;
    case 'flower':
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; put(g, sphere(0.08, 10, 8), mat('#FFFFFF', 0.4), Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0); }
      put(g, sphere(0.07, 10, 8), mat('#FFD84D', 0.4), 0, 0, 0.04);
      g.position.set(-0.28, 0, 0.2); g.rotation.y = -0.4;
      break;
    case 'wizard': {
      put(g, cyl(0.38, 0.38, 0.05, 24), mat('#5B3FA8', 0.5), 0, 0, 0);
      const c = put(g, cone(0.26, 0.7, 20), mat('#5B3FA8', 0.5), 0.08, 0.36, 0); c.rotation.z = -0.25;
      put(g, sphere(0.05, 8, 6), mat('#FFF1A8', 0.3, '#F5A524'), 0.06, 0.3, 0.2);
      break;
    }
    case 'crown': {
      const gold = new THREE.MeshStandardMaterial({ color: '#FFD84D', metalness: 0.8, roughness: 0.2 });
      put(g, cyl(0.3, 0.3, 0.16, 20, ), gold, 0, 0.05, 0);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; put(g, cone(0.07, 0.16, 6), gold, Math.cos(a) * 0.28, 0.2, Math.sin(a) * 0.28); }
      put(g, sphere(0.05, 8, 6), mat('#E5484D', 0.2), 0, 0.06, 0.3);
      break;
    }
  }
  return g;
}

// ---------------------------------------------------------------- the mischief-makers

export interface BaddieModel { group: THREE.Group; update(dt: number, t: number, moving: number): void }

export function baddie(kind: BaddieKind, small = false): BaddieModel {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  let update: BaddieModel['update'] = () => {};
  switch (kind) {
    case 'bunny': {
      // A fluffy grey dust ball with bunny ears
      const fluff = mat('#CBD5E1', 0.95);
      put(body, sphere(0.45, 18, 14), fluff, 0, 0.45, 0);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; put(body, sphere(0.14, 8, 6), fluff, Math.cos(a) * 0.4, 0.45 + Math.sin(i * 2.3) * 0.15, Math.sin(a) * 0.4, false); }
      const ears: THREE.Mesh[] = [];
      for (const s of [-1, 1]) { const e = put(body, sphere(0.12, 10, 8), fluff, s * 0.17, 0.95, -0.05); e.scale.set(0.7, 2.2, 0.6); e.rotation.z = -s * 0.25; ears.push(e); put(e, sphere(0.07, 8, 6), mat('#FFC2A1', 0.7), 0, 0, 0.06, false); }
      eyes(body, 0.55, 0.36, 0.13, 0.09);
      put(body, sphere(0.05, 8, 6), mat('#F2729B', 0.4), 0, 0.44, 0.44, false);
      update = (_dt, t, m) => { body.position.y = Math.abs(Math.sin(t * 7)) * 0.35 * m; ears.forEach((e, i) => (e.rotation.x = Math.sin(t * 7 + i) * 0.3 * m)); };
      break;
    }
    case 'pot': {
      // A grumpy round cooking pot with a lid that rattles
      const pot = mat('#66768D', 0.35);
      put(body, sphere(0.55, 22, 14), pot, 0, 0.55, 0).scale.y = 0.85;
      put(body, cyl(0.42, 0.45, 0.12, 22), pot, 0, 0.98, 0);
      for (const s of [-1, 1]) put(body, new THREE.TorusGeometry(0.12, 0.04, 6, 12), mat('#66768D', 0.4), s * 0.58, 0.7, 0).rotation.y = Math.PI / 2;
      const lid = new THREE.Group(); lid.position.y = 1.06; body.add(lid);
      put(lid, sphere(0.44, 20, 8, ), mat('#66768D', 0.35), 0, 0, 0).scale.y = 0.25;
      put(lid, sphere(0.08, 10, 8), mat('#FFD84D', 0.3), 0, 0.12, 0);
      eyes(body, 0.62, 0.45, 0.17, 0.1);
      for (const s of [-1, 1]) { const b = put(body, rbox(0.2, 0.05, 0.05, 0.02), mat('#23324A'), s * 0.17, 0.78, 0.5, false); b.rotation.z = s * 0.35; }
      smile(body, 0.38, 0.5, 0.1, true);
      update = (_dt, t) => { lid.position.y = 1.06 + Math.max(0, Math.sin(t * 14)) * 0.05; lid.rotation.z = Math.sin(t * 9) * 0.08; };
      break;
    }
    case 'sock': {
      // A stripy odd sock with a sneaky grin
      const s1 = mat('#7BC74D', 0.7), s2 = mat('#FFF8EC', 0.7);
      for (let i = 0; i < 4; i++) put(body, cyl(0.3, 0.3, 0.22, 18), i % 2 ? s2 : s1, 0, 0.45 + i * 0.22, -0.05);
      const foot = put(body, sphere(0.32, 16, 12), s1, 0, 0.3, 0.2); foot.scale.set(1, 0.8, 1.4);
      put(body, cyl(0.31, 0.31, 0.1, 18), mat('#E5484D', 0.6), 0, 1.33, -0.05);
      eyes(body, 1.0, 0.25, 0.12, 0.09);
      smile(body, 0.8, 0.3, 0.1);
      update = (_dt, t, m) => { body.rotation.z = Math.sin(t * 8) * 0.12 * (0.4 + m); };
      break;
    }
    case 'book': {
      // A flapping storybook
      const cover = mat('#3BA7E8', 0.5), pages = mat('#FFF8EC', 0.7);
      const wings: THREE.Group[] = [];
      for (const s of [-1, 1]) {
        const w = new THREE.Group(); body.add(w);
        put(w, rbox(0.6, 0.06, 0.8, 0.03), cover, s * 0.3, 0, 0);
        put(w, rbox(0.54, 0.06, 0.72, 0.02), pages, s * 0.29, 0.05, 0, false);
        wings.push(w);
      }
      put(body, cyl(0.06, 0.06, 0.8, 10), mat('#2F3B52', 0.5), 0, 0, 0).rotation.x = Math.PI / 2;
      const face = new THREE.Group(); face.position.set(0, 0.25, 0.42); body.add(face);
      eyes(face, 0, 0, 0.12, 0.09);
      body.position.y = 1.2;
      update = (_dt, t) => { wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * (0.3 + Math.sin(t * 14) * 0.45))); body.position.y = 1.2 + Math.sin(t * 3) * 0.2; };
      break;
    }
    case 'ink': {
      // A wobbly blob of ink, very glossy
      const ink = new THREE.MeshPhysicalMaterial({ color: '#2B2F6B', roughness: 0.15, clearcoat: 1 });
      const blob = put(body, sphere(0.5, 22, 16), ink, 0, 0.3, 0);
      blob.scale.set(1.2, 0.6, 1.2);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; put(body, sphere(0.14, 10, 8), ink, Math.cos(a) * 0.55, 0.08, Math.sin(a) * 0.55).scale.y = 0.4; }
      eyes(body, 0.48, 0.34, 0.14, 0.1);
      smile(body, 0.3, 0.46, 0.08);
      update = (_dt, t) => { blob.scale.set(1.2 + Math.sin(t * 6) * 0.08, 0.6 - Math.sin(t * 6) * 0.06, 1.2 + Math.cos(t * 6) * 0.08); };
      break;
    }
    case 'gear': {
      // A brass gear that rolls like a wheel, with a beetle face
      const brass = new THREE.MeshStandardMaterial({ color: '#D9A066', metalness: 0.6, roughness: 0.3 });
      const wheel = new THREE.Group(); wheel.position.y = 0.55; body.add(wheel);
      put(wheel, cyl(0.45, 0.45, 0.25, 24), brass, 0, 0, 0).rotation.z = Math.PI / 2;
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const tooth = put(wheel, rbox(0.25, 0.16, 0.16, 0.03), brass, 0, Math.cos(a) * 0.5, Math.sin(a) * 0.5); tooth.rotation.x = -a; }
      put(wheel, cyl(0.14, 0.14, 0.32, 12), mat('#A86B3C', 0.4), 0, 0, 0).rotation.z = Math.PI / 2;
      const face = new THREE.Group(); face.position.set(0, 0.6, 0.28); body.add(face);
      eyes(face, 0.05, 0, 0.14, 0.1);
      for (const s of [-1, 1]) put(face, cyl(0.015, 0.015, 0.3, 5), mat('#23324A'), s * 0.1, 0.35, -0.1, false).rotation.z = -s * 0.4;
      update = (dt, _t, m) => { wheel.rotation.x += dt * 9 * m; };
      break;
    }
    case 'cuckoo': {
      // A little cuckoo bird in a wooden clock house
      const house = mat('#A86B3C', 0.6);
      put(body, rbox(0.9, 1.0, 0.7, 0.08), house, 0, 0.5, 0);
      const roof = put(body, cone(0.75, 0.45, 4), mat('#A86B3C', 0.6), 0, 1.22, 0); roof.rotation.y = Math.PI / 4;
      put(body, cyl(0.25, 0.25, 0.05, 20), mat('#FFF8EC', 0.4), 0, 0.42, 0.36).rotation.x = Math.PI / 2;
      const bird = new THREE.Group(); bird.position.set(0, 0.85, 0.2); body.add(bird);
      put(bird, sphere(0.2, 14, 10), mat('#FFD84D', 0.4), 0, 0, 0);
      put(bird, cone(0.07, 0.18, 8), mat('#F5A524', 0.4), 0, -0.02, 0.24).rotation.x = Math.PI / 2;
      eyes(bird, 0.06, 0.15, 0.08, 0.05);
      update = (_dt, t) => { bird.position.z = 0.2 + Math.max(0, Math.sin(t * 2.2)) * 0.35; };
      break;
    }
    case 'windup': {
      // A clockwork mouse with a turning key
      const tin = mat('#CBD5E1', 0.3);
      const b = put(body, sphere(0.4, 18, 12), tin, 0, 0.35, 0); b.scale.set(0.8, 0.75, 1.2);
      put(body, cone(0.2, 0.35, 12), tin, 0, 0.32, 0.5).rotation.x = Math.PI / 2;
      put(body, sphere(0.06, 8, 6), mat('#F2729B', 0.4), 0, 0.32, 0.68, false);
      for (const s of [-1, 1]) put(body, cyl(0.15, 0.15, 0.04, 14), mat('#FFC2A1', 0.5), s * 0.2, 0.62, 0.15).rotation.x = Math.PI / 2;
      eyes(body, 0.46, 0.4, 0.12, 0.07);
      const key = new THREE.Group(); key.position.set(0, 0.5, -0.42); body.add(key);
      put(key, cyl(0.03, 0.03, 0.25, 6), mat('#D9A066', 0.3), 0, 0, -0.1).rotation.x = Math.PI / 2;
      for (const s of [-1, 1]) put(key, new THREE.TorusGeometry(0.1, 0.03, 6, 12), mat('#D9A066', 0.3), s * 0.1, 0, -0.22);
      const tail = put(body, cyl(0.02, 0.02, 0.5, 5), mat('#66768D'), 0, 0.2, -0.6); tail.rotation.x = 1.2;
      update = (dt, _t, m) => { key.rotation.z += dt * (2 + m * 10); };
      break;
    }
  }
  if (small) g.scale.setScalar(0.6);
  return { group: g, update };
}

// ---------------------------------------------------------------- bosses

/** `spot`: the ticklish place, shown when puffs count double. `happy`: calm at last. */
export interface BossModel { spot?: THREE.Object3D; happy?(): void; group: THREE.Group; update(dt: number, t: number, mood: number): void; face?: THREE.Group; pendulum?: THREE.Group; door?: THREE.Group }

/** Big Mop: a grumpy mop with lilac strands, a long wooden handle and bushy eyebrows. */
export function bigMop(): BossModel {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const strand = mat('#C9A7FF', 0.85);
  const strands: THREE.Mesh[] = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const s = put(body, cyl(0.16, 0.2, 1.8, 8), strand, Math.cos(a) * 0.9, 0.9, Math.sin(a) * 0.9);
    s.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
    strands.push(s);
  }
  put(body, sphere(1.15, 24, 16), strand, 0, 1.9, 0).scale.y = 0.85;
  put(body, cyl(0.55, 0.65, 0.4, 20), mat('#5B3FA8', 0.5), 0, 2.75, 0);
  put(body, cyl(0.16, 0.16, 3.4, 12), mat('#A86B3C', 0.6), 0, 4.5, 0);
  const face = new THREE.Group(); face.position.set(0, 2.0, 0.95); body.add(face);
  eyes(face, 0.15, 0, 0.36, 0.2);
  const brows = [-1, 1].map((s) => { const b = put(face, rbox(0.42, 0.1, 0.1, 0.04), mat('#23324A'), s * 0.36, 0.48, 0.06, false); b.rotation.z = s * 0.3; return b; });
  const mouth = put(face, rbox(0.6, 0.08, 0.06, 0.03), mat('#23324A'), 0, -0.35, 0.1, false);
  // The ticklish spot: a pink swirl low on the front
  const spot = new THREE.Group(); spot.position.set(0, 1.05, 1.3); body.add(spot);
  for (const [r, c] of [[0.42, '#FFF8EC'], [0.32, '#F2729B'], [0.18, '#FFF8EC'], [0.09, '#F2729B']] as const) put(spot, cyl(r, r, 0.06, 20), mat(c, 0.5), 0, 0, 0.12 - r * 0.25, false).rotation.x = Math.PI / 2;
  return {
    group: g, face, spot,
    happy() { brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * 0.35; b.position.y = 0.56; }); mouth.visible = false; smile(face, -0.28, 0.1, 0.24); },
    update(_dt, t, mood) {
      strands.forEach((s, i) => (s.rotation.y = Math.sin(t * 4 + i) * 0.2 * (1 + mood)));
      body.rotation.z = Math.sin(t * 2.5) * 0.06 * (1 + mood * 2);
      mouth.scale.x = 1 + Math.sin(t * 3) * 0.1;
    },
  };
}

/** Tick-Tock: a tall grandfather clock with a swinging pendulum and a face that pops open. */
export function tickTock(): BossModel {
  const g = new THREE.Group();
  const wood = mat('#A86B3C', 0.5), dark = mat('#A86B3C', 0.5);
  put(g, rbox(2.4, 0.5, 1.6, 0.1), dark, 0, 0.25, 0);
  put(g, rbox(1.8, 3.2, 1.3, 0.15), wood, 0, 2.1, 0);
  put(g, rbox(2.3, 2.2, 1.5, 0.2), wood, 0, 4.7, 0);
  const crown = put(g, cyl(1.1, 1.1, 0.4, 3, ), dark, 0, 6.0, 0); crown.rotation.set(Math.PI / 2, 0, Math.PI / 2); crown.scale.set(1, 1, 0.6);
  // Glass window and the pendulum behind it
  put(g, rbox(1.2, 2.4, 0.06, 0.05), new THREE.MeshPhysicalMaterial({ color: '#BFE6FF', transparent: true, opacity: 0.35, roughness: 0.05 }), 0, 2.1, 0.67, false);
  const pendulum = new THREE.Group(); pendulum.position.set(0, 3.4, 0.55); g.add(pendulum);
  put(pendulum, cyl(0.04, 0.04, 2.0, 6), mat('#D9A066', 0.3), 0, -1.0, 0);
  put(pendulum, cyl(0.32, 0.32, 0.08, 20), new THREE.MeshStandardMaterial({ color: '#FFD84D', metalness: 0.8, roughness: 0.2 }), 0, -2.0, 0.04).rotation.x = Math.PI / 2;
  // The clock face is a little door that swings open to show a cheeky face
  const door = new THREE.Group(); door.position.set(-0.85, 4.7, 0.78); g.add(door);
  const dial = put(door, cyl(0.85, 0.85, 0.08, 36), mat('#FFF8EC', 0.4), 0.85, 0, 0); dial.rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; put(door, sphere(0.05, 6, 5), mat('#2F3B52'), 0.85 + Math.cos(a) * 0.68, Math.sin(a) * 0.68, 0.05, false); }
  const hands = new THREE.Group(); hands.position.set(0.85, 0, 0.07); door.add(hands);
  put(hands, rbox(0.06, 0.5, 0.03, 0.01), mat('#2F3B52'), 0, 0.22, 0, false);
  put(hands, rbox(0.05, 0.65, 0.03, 0.01), mat('#2F3B52'), 0, 0.3, 0.01, false).rotation.z = 1.2;
  const face = new THREE.Group(); face.position.set(0, 4.7, 0.72); g.add(face);
  put(face, cyl(0.8, 0.8, 0.05, 30), mat('#FFD84D', 0.4), 0, 0, 0).rotation.x = Math.PI / 2;
  eyes(face, 0.18, 0.06, 0.28, 0.17);
  smile(face, -0.25, 0.08, 0.2);
  // The golden key on the back
  const spot = new THREE.Group(); spot.position.set(0, 3.0, -0.95); g.add(spot);
  const gold = new THREE.MeshStandardMaterial({ color: '#FFD84D', emissive: '#F5A524', emissiveIntensity: 0.7, roughness: 0.3 });
  put(spot, cyl(0.12, 0.12, 0.6, 10), gold, 0, 0, 0, false).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) put(spot, new THREE.TorusGeometry(0.36, 0.12, 8, 18), gold, s * 0.42, 0, -0.35, false);
  return {
    group: g, face, pendulum, door, spot,
    update(_dt, t) { hands.rotation.z = -t * 2; },
  };
}

// ---------------------------------------------------------------- friends

/** Mrs Teacup: a pale blue teacup with a saucer and steam. */
export function mrsTeacup(): THREE.Group {
  const g = new THREE.Group();
  put(g, cyl(1.0, 0.9, 0.12, 30), mat('#FFFFFF', 0.3), 0, 0.06, 0);
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; prof.push(new THREE.Vector2(0.45 + Math.sin(t * Math.PI / 2) * 0.35, t * 1.0)); }
  put(g, new THREE.LatheGeometry(prof, 30), mat('#7DD3FC', 0.3), 0, 0.12, 0);
  put(g, cyl(0.76, 0.76, 0.05, 30), mat('#D9A066', 0.4), 0, 1.0, 0);
  put(g, new THREE.TorusGeometry(0.25, 0.07, 8, 16, Math.PI * 1.2), mat('#7DD3FC', 0.3), 0.85, 0.6, 0).rotation.z = -Math.PI / 2;
  const face = new THREE.Group(); face.position.set(0, 0.6, 0.72); g.add(face);
  eyes(face, 0.1, 0, 0.18, 0.1);
  smile(face, -0.12, 0.02, 0.1);
  cheeks(face, -0.02, -0.02, 0.32, 0.07);
  for (let i = 0; i < 2; i++) { const s = glowSprite('#FFFFFF', 0.5, 0.35); s.position.set(-0.15 + i * 0.3, 1.4 + i * 0.2, 0); s.name = 'steam'; g.add(s); }
  return g;
}

/** Bramble: a tiny mouse blacksmith in a leather apron. */
export function bramble(): THREE.Group {
  const g = new THREE.Group();
  const fur = mat('#B9AE9A', 0.7);
  put(g, sphere(0.42, 18, 14), fur, 0, 0.5, 0).scale.y = 1.1;
  put(g, rbox(0.6, 0.45, 0.2, 0.08), mat('#A86B3C', 0.6), 0, 0.38, 0.3);
  const head = new THREE.Group(); head.position.y = 1.05; g.add(head);
  put(head, sphere(0.32, 18, 14), fur, 0, 0, 0);
  for (const s of [-1, 1]) { put(head, sphere(0.18, 14, 10), fur, s * 0.26, 0.24, -0.02).scale.z = 0.4; put(head, sphere(0.11, 12, 8), mat('#FFC2A1', 0.6), s * 0.26, 0.24, 0.04).scale.z = 0.3; }
  eyes(head, 0.04, 0.26, 0.11, 0.07);
  put(head, sphere(0.06, 8, 6), mat('#F2729B', 0.4), 0, -0.06, 0.32, false);
  // Hammer
  const hammer = new THREE.Group(); hammer.position.set(0.42, 0.6, 0.1); g.add(hammer);
  put(hammer, cyl(0.03, 0.03, 0.5, 6), mat('#A86B3C'), 0, 0.2, 0);
  put(hammer, rbox(0.22, 0.12, 0.12, 0.03), mat('#66768D', 0.3), 0, 0.45, 0);
  hammer.name = 'hammer';
  return g;
}

/** Shuffle: a paper-lantern spirit with a cheeky grin. */
export function shuffle(): THREE.Group {
  const g = new THREE.Group();
  const paper = new THREE.MeshStandardMaterial({ color: '#FFF1A8', emissive: '#F5A524', emissiveIntensity: 0.55, roughness: 0.8 });
  const b = put(g, sphere(0.6, 22, 16), paper, 0, 0, 0); b.scale.y = 1.15;
  for (let i = -2; i <= 2; i++) { const r = put(g, new THREE.TorusGeometry(0.6 * Math.cos(i * 0.32) + 0.01, 0.02, 6, 30), mat('#F5A524', 0.6), 0, i * 0.27, 0, false); r.rotation.x = Math.PI / 2; }
  for (const y of [-0.72, 0.72]) put(g, cyl(0.2, 0.2, 0.14, 14), mat('#5B3FA8', 0.5), 0, y, 0);
  const face = new THREE.Group(); face.position.set(0, 0.05, 0.56); g.add(face);
  eyes(face, 0.08, 0, 0.17, 0.11, 0.6);
  smile(face, -0.15, 0.03, 0.14);
  g.add(glowSprite('#FFF1A8', 2.4, 0.35));
  return g;
}

// ---------------------------------------------------------------- pickups and bits

export function emberMesh(): THREE.Group {
  const g = new THREE.Group();
  put(g, new THREE.OctahedronGeometry(0.17), new THREE.MeshStandardMaterial({ color: '#FFD84D', emissive: '#FFD84D', emissiveIntensity: 0.75, roughness: 0.3 }), 0, 0, 0, false);
  g.add(glowSprite('#F5A524', 0.9, 0.7));
  return g;
}

export function heartMesh(): THREE.Group {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(0, -0.3); s.bezierCurveTo(-0.5, 0.05, -0.25, 0.4, 0, 0.18); s.bezierCurveTo(0.25, 0.4, 0.5, 0.05, 0, -0.3);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 });
  geo.center();
  put(g, geo, new THREE.MeshStandardMaterial({ color: '#F5A524', emissive: '#F5A524', emissiveIntensity: 0.5, roughness: 0.3 }), 0, 0, 0);
  return g;
}

/** A flame puff: a bright little fireball (blue with the Blue Flame charm). */
export function puffMesh(blue: boolean, size = 1): THREE.Group {
  const g = new THREE.Group();
  const c = blue ? '#7DD3FC' : '#F5A524';
  put(g, sphere(0.2 * size, 12, 10), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.6, roughness: 0.3 }), 0, 0, 0, false);
  g.add(glowSprite(c, 1.3 * size, 0.8));
  return g;
}

/** A soap bubble (what Grumble Pots and Big Mop throw): harmless-looking, just a bump. */
export function bubbleMesh(colour = '#BFE6FF', r = 0.25): THREE.Group {
  const g = new THREE.Group();
  put(g, sphere(r, 16, 12), new THREE.MeshPhysicalMaterial({ color: colour, transparent: true, opacity: 0.6, roughness: 0.05, clearcoat: 1, emissive: colour, emissiveIntensity: 0.3 }), 0, 0, 0, false);
  put(g, sphere(r * 0.25, 8, 6), mat('#FFFFFF', 0.1), -r * 0.4, r * 0.4, r * 0.6, false);
  return g;
}

export function featherMesh(): THREE.Group {
  const g = new THREE.Group();
  const f = put(g, sphere(0.16, 10, 8), mat('#C9A7FF', 0.5, '#8B5CF6'), 0, 0, 0, false); f.scale.set(0.5, 0.25, 1.4);
  return g;
}

// ---------------------------------------------------------------- furniture

export type PropKind =
  | 'barrel' | 'jar' | 'crate' | 'sack' | 'shelf' | 'books' | 'ladder' | 'globe' | 'gearbig' | 'clock' | 'bell' | 'cog'
  | 'rug' | 'lamp' | 'chest' | 'kettle' | 'anvil' | 'stairs' | 'pedestal' | 'plant' | 'flowerpot' | 'bench' | 'can';

export function prop(kind: PropKind, theme: string): THREE.Group {
  const g = new THREE.Group();
  const wood = mat('#D9A066', 0.7), darkWood = mat('#A86B3C', 0.7);
  switch (kind) {
    case 'barrel': {
      const prof: THREE.Vector2[] = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8; prof.push(new THREE.Vector2(0.55 + Math.sin(t * Math.PI) * 0.1, t * 1.2)); }
      put(g, new THREE.LatheGeometry(prof, 20), wood, 0, 0, 0);
      for (const y of [0.2, 1.0]) put(g, new THREE.TorusGeometry(0.62, 0.035, 6, 24), mat('#66768D', 0.4), 0, y, 0).rotation.x = Math.PI / 2;
      put(g, cyl(0.56, 0.56, 0.04, 20), darkWood, 0, 1.2, 0);
      break;
    }
    case 'jar': {
      const colours = ['#E5484D', '#F5A524', '#C9A7FF', '#7BC74D'];
      const c = colours[Math.floor(Math.random() * colours.length)];
      put(g, cyl(0.32, 0.32, 0.6, 18), new THREE.MeshPhysicalMaterial({ color: '#FFF8EC', transparent: true, opacity: 0.5, roughness: 0.05 }), 0, 0.3, 0, false);
      put(g, cyl(0.29, 0.29, 0.45, 18), mat(c, 0.3), 0, 0.25, 0);
      put(g, cyl(0.34, 0.34, 0.12, 18), mat('#FFF8EC', 0.7), 0, 0.64, 0);
      put(g, sphere(0.1, 8, 6), mat('#E5484D', 0.6), 0, 0.72, 0).scale.y = 0.5;
      break;
    }
    case 'crate':
      put(g, rbox(1.1, 1.0, 1.1, 0.06), wood, 0, 0.5, 0);
      for (const z of [-0.56, 0.56]) { const p = put(g, rbox(1.3, 0.12, 0.04, 0.02), darkWood, 0, 0.5, z, false); p.rotation.z = 0.72; }
      break;
    case 'sack': {
      const s = put(g, sphere(0.55, 16, 12), mat('#D9C9A8', 0.95), 0, 0.45, 0); s.scale.set(1, 0.85, 0.9);
      put(g, cyl(0.12, 0.2, 0.3, 10), mat('#D9C9A8', 0.95), 0, 0.95, 0);
      put(g, new THREE.TorusGeometry(0.13, 0.03, 6, 12), mat('#A86B3C'), 0, 0.92, 0).rotation.x = Math.PI / 2;
      break;
    }
    case 'shelf': {
      put(g, rbox(2.4, 2.6, 0.6, 0.06), darkWood, 0, 1.3, 0);
      const cols = ['#E5484D', '#3BA7E8', '#FFD84D', '#7BC74D', '#C9A7FF', '#F5A524'];
      for (let row = 0; row < 3; row++) {
        put(g, rbox(2.2, 0.06, 0.55, 0.02), wood, 0, 0.45 + row * 0.75, 0.04, false);
        let x = -1.0;
        while (x < 0.95) { const w = 0.12 + Math.floor(Math.random() * 5) * 0.025, h = 0.45 + Math.floor(Math.random() * 5) * 0.05; put(g, rbox(w, h, 0.4, 0.02), mat(cols[Math.floor(Math.random() * cols.length)], 0.6), x + w / 2, 0.48 + row * 0.75 + h / 2, 0.08, false); x += w + 0.02; }
      }
      break;
    }
    case 'books': {
      const cols = ['#E5484D', '#3BA7E8', '#FFD84D', '#7BC74D', '#C9A7FF'];
      for (let i = 0; i < 5; i++) { const b = put(g, rbox(0.8 - i * 0.05, 0.16, 0.6, 0.03), mat(cols[i], 0.6), (Math.random() - 0.5) * 0.12, 0.08 + i * 0.16, 0); b.rotation.y = (Math.random() - 0.5) * 0.5; }
      break;
    }
    case 'ladder':
      for (const x of [-0.35, 0.35]) put(g, rbox(0.08, 2.6, 0.08, 0.02), wood, x, 1.3, 0);
      for (let i = 0; i < 6; i++) put(g, rbox(0.7, 0.06, 0.06, 0.02), wood, 0, 0.3 + i * 0.42, 0, false);
      g.rotation.x = -0.2;
      break;
    case 'globe':
      put(g, cyl(0.3, 0.4, 0.8, 12), darkWood, 0, 0.4, 0);
      put(g, sphere(0.45, 20, 14), mat('#3BA7E8', 0.4), 0, 1.2, 0);
      put(g, sphere(0.2, 10, 8), mat('#7BC74D', 0.6), 0.25, 1.32, 0.25);
      put(g, new THREE.TorusGeometry(0.52, 0.03, 6, 30, Math.PI), mat('#D9A066', 0.3), 0, 1.2, 0).rotation.y = Math.PI / 2;
      break;
    case 'gearbig': {
      const brass = new THREE.MeshStandardMaterial({ color: '#D9A066', metalness: 0.6, roughness: 0.35 });
      const w = new THREE.Group(); w.name = 'spin'; w.position.y = 1.4; g.add(w);
      put(w, cyl(1.2, 1.2, 0.3, 30), brass, 0, 0, 0).rotation.x = Math.PI / 2;
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const t = put(w, rbox(0.3, 0.3, 0.3, 0.04), brass, Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0); t.rotation.z = a; }
      put(w, cyl(0.3, 0.3, 0.4, 14), mat('#A86B3C'), 0, 0, 0).rotation.x = Math.PI / 2;
      put(g, rbox(0.5, 0.3, 0.6, 0.05), darkWood, 0, 0.15, 0);
      put(g, rbox(0.15, 1.4, 0.15, 0.03), darkWood, 0, 0.7, -0.1);
      break;
    }
    case 'cog': {
      const brass = new THREE.MeshStandardMaterial({ color: '#D9A066', metalness: 0.6, roughness: 0.35 });
      put(g, cyl(0.8, 0.8, 0.25, 24), brass, 0, 0.12, 0);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; put(g, rbox(0.25, 0.22, 0.25, 0.04), brass, Math.cos(a) * 0.88, 0.12, Math.sin(a) * 0.88).rotation.y = -a; }
      break;
    }
    case 'clock': {
      put(g, rbox(1.0, 2.2, 0.6, 0.1), wood, 0, 1.1, 0);
      put(g, cyl(0.38, 0.38, 0.05, 24), mat('#FFF8EC', 0.4), 0, 1.75, 0.31).rotation.x = Math.PI / 2;
      const h = put(g, rbox(0.04, 0.3, 0.02, 0.01), mat('#2F3B52'), 0, 1.85, 0.35, false); h.name = 'hand';
      put(g, cone(0.6, 0.4, 4), darkWood, 0, 2.4, 0).rotation.y = Math.PI / 4;
      break;
    }
    case 'bell':
      put(g, rbox(1.6, 0.12, 0.12, 0.03), darkWood, 0, 2.2, 0);
      for (const x of [-0.7, 0.7]) put(g, rbox(0.12, 2.2, 0.12, 0.03), darkWood, x, 1.1, 0);
      put(g, new THREE.LatheGeometry([[0, 0], [0.45, 0], [0.4, 0.1], [0.3, 0.5], [0.2, 0.65], [0, 0.7]].map(([x, y]) => new THREE.Vector2(x, y)), 20), new THREE.MeshStandardMaterial({ color: '#D9A066', metalness: 0.7, roughness: 0.25 }), 0, 1.4, 0);
      break;
    case 'rug': {
      const c = theme === 'library' ? '#5B3FA8' : theme === 'loft' ? '#D9A066' : '#E5484D';
      put(g, cyl(2.2, 2.2, 0.04, 40), mat(c, 0.95), 0, 0.02, 0, false).scale.z = 0.65;
      put(g, cyl(1.7, 1.7, 0.05, 40), mat('#FFD84D', 0.95), 0, 0.025, 0, false).scale.z = 0.65;
      put(g, cyl(1.5, 1.5, 0.06, 40), mat(c, 0.95), 0, 0.03, 0, false).scale.z = 0.65;
      break;
    }
    case 'lamp': {
      put(g, cyl(0.3, 0.35, 0.12, 16), mat('#2F3B52', 0.5), 0, 0.06, 0);
      put(g, cyl(0.05, 0.05, 1.6, 8), mat('#2F3B52', 0.5), 0, 0.85, 0);
      const shade = new THREE.MeshStandardMaterial({ color: '#FFF1A8', emissive: '#F5A524', emissiveIntensity: 1.1, roughness: 0.8 });
      put(g, sphere(0.35, 16, 12), shade, 0, 1.8, 0).scale.y = 1.2;
      const gl = glowSprite('#F5A524', 3.2, 0.5); gl.position.y = 1.8; g.add(gl);
      break;
    }
    case 'chest': {
      put(g, rbox(1.3, 0.7, 0.85, 0.08), wood, 0, 0.35, 0);
      const lid = new THREE.Group(); lid.name = 'lid'; lid.position.set(0, 0.7, -0.42); g.add(lid);
      put(lid, rbox(1.32, 0.3, 0.87, 0.1), wood, 0, 0.12, 0.42);
      for (const x of [-0.45, 0.45]) put(g, rbox(0.1, 0.72, 0.88, 0.02), mat('#D9A066', 0.3), x, 0.36, 0, false);
      put(g, rbox(0.2, 0.22, 0.06, 0.03), mat('#FFD84D', 0.3), 0, 0.6, 0.44, false);
      break;
    }
    case 'kettle': {
      put(g, rbox(1.4, 0.8, 1.0, 0.1), darkWood, 0, 0.4, 0);
      put(g, sphere(0.38, 18, 12), mat('#E5484D', 0.35), 0, 1.1, 0).scale.y = 0.85;
      put(g, cone(0.08, 0.4, 10), mat('#E5484D', 0.35), 0.42, 1.15, 0).rotation.z = -1.1;
      put(g, new THREE.TorusGeometry(0.25, 0.04, 6, 16, Math.PI), mat('#2F3B52', 0.4), 0, 1.38, 0);
      for (let i = 0; i < 3; i++) { const cup = put(g, cyl(0.12, 0.09, 0.16, 12), mat('#7DD3FC', 0.3), -0.45 + i * 0.12, 0.88, 0.3 - i * 0.05); void cup; }
      break;
    }
    case 'anvil':
      put(g, rbox(0.6, 0.5, 0.5, 0.05), mat('#66768D', 0.4), 0, 0.25, 0);
      put(g, rbox(1.2, 0.35, 0.5, 0.06), mat('#66768D', 0.3), 0.1, 0.65, 0);
      put(g, cone(0.18, 0.4, 10), mat('#66768D', 0.3), 0.82, 0.65, 0).rotation.z = -Math.PI / 2;
      break;
    case 'stairs': {
      for (let i = 0; i < 5; i++) put(g, rbox(2.6, 0.3, 0.6, 0.05), mat(i % 2 ? '#C9A7FF' : '#C9A7FF', 0.6), 0, 0.15 + i * 0.3, -i * 0.55);
      const gl = glowSprite('#FFF1A8', 4, 0.5); gl.position.set(0, 1.4, -1.4); g.add(gl);
      break;
    }
    case 'plant': {
      // A big potted fern
      const pot = mat('#D9774B', 0.7);
      put(g, cyl(0.6, 0.45, 0.8, 18), pot, 0, 0.4, 0);
      put(g, cyl(0.64, 0.64, 0.12, 18), mat('#D9774B', 0.7), 0, 0.8, 0);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const f = put(g, sphere(0.42, 10, 6), mat(i % 2 ? '#5DB143' : '#86CC63', 0.8), Math.cos(a) * 0.38, 1.25 + (i % 3) * 0.12, Math.sin(a) * 0.38);
        f.scale.set(0.35, 1.25, 0.18); f.rotation.set(Math.sin(a) * 0.7, -a, -Math.cos(a) * 0.7);
      }
      break;
    }
    case 'flowerpot': {
      const cols = ['#F2729B', '#FFD84D', '#C9A7FF', '#F5A524'];
      put(g, cyl(0.4, 0.3, 0.5, 16), mat('#D9774B', 0.7), 0, 0.25, 0);
      put(g, cyl(0.36, 0.36, 0.05, 16), mat('#A86B3C', 0.9), 0, 0.5, 0);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26, r = i ? 0.2 : 0;
        put(g, cyl(0.02, 0.02, 0.35, 4), mat('#5DB143', 0.7), Math.cos(a) * r, 0.68, Math.sin(a) * r, false);
        put(g, sphere(0.11, 8, 6), mat(cols[i % cols.length], 0.5), Math.cos(a) * r, 0.88, Math.sin(a) * r);
      }
      break;
    }
    case 'bench': {
      // A potting bench with seedlings
      put(g, rbox(2.8, 0.14, 0.9, 0.04), wood, 0, 0.9, 0);
      for (const [x, z] of [[-1.25, -0.35], [1.25, -0.35], [-1.25, 0.35], [1.25, 0.35]]) put(g, rbox(0.12, 0.9, 0.12, 0.03), darkWood, x, 0.45, z);
      put(g, rbox(2.6, 0.08, 0.8, 0.03), darkWood, 0, 0.3, 0, false);
      for (let i = 0; i < 4; i++) {
        put(g, cyl(0.16, 0.12, 0.22, 12), mat('#D9774B', 0.7), -0.9 + i * 0.6, 1.08, 0);
        put(g, sphere(0.14, 8, 6), mat('#7BC74D', 0.7), -0.9 + i * 0.6, 1.27, 0).scale.y = 0.7;
      }
      break;
    }
    case 'can': {
      // A watering can
      const tin = mat('#7DD3FC', 0.35);
      put(g, cyl(0.3, 0.32, 0.5, 16), tin, 0, 0.25, 0);
      const spout = put(g, cyl(0.05, 0.07, 0.6, 8), tin, 0.42, 0.45, 0); spout.rotation.z = -0.9;
      put(g, new THREE.TorusGeometry(0.2, 0.04, 6, 14, Math.PI), tin, 0, 0.55, 0).rotation.y = Math.PI / 2;
      break;
    }
    case 'pedestal':
      put(g, cyl(0.6, 0.7, 0.8, 20), mat('#D9C9A8', 0.6), 0, 0.4, 0);
      put(g, cyl(0.7, 0.7, 0.1, 20), mat('#FFD84D', 0.4), 0, 0.85, 0);
      break;
  }
  return g;
}

/** The Great Lantern at the top of the tower. */
export function greatLantern(): { group: THREE.Group; light(k: number): void } {
  const g = new THREE.Group();
  const iron = mat('#2F3B52', 0.4);
  put(g, cyl(1.1, 1.3, 0.4, 6), iron, 0, 0.2, 0);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; put(g, rbox(0.12, 2.4, 0.12, 0.03), iron, Math.cos(a) * 1.0, 1.6, Math.sin(a) * 1.0); }
  const glass = new THREE.MeshStandardMaterial({ color: '#FFF1A8', emissive: '#F5A524', emissiveIntensity: 0, transparent: true, opacity: 0.55, roughness: 0.2 });
  put(g, cyl(0.95, 0.95, 2.3, 6), glass, 0, 1.6, 0, false);
  const roof = put(g, cone(1.4, 1.1, 6), iron, 0, 3.4, 0); void roof;
  put(g, new THREE.TorusGeometry(0.3, 0.06, 8, 16), iron, 0, 4.15, 0);
  const core = flameMesh(PAL.flame, '#FFF1A8'); core.scale.setScalar(2.2); core.position.y = 0.7; core.visible = false; g.add(core);
  const halo = glowSprite('#F5A524', 12, 0); halo.position.y = 1.8; g.add(halo);
  return {
    group: g,
    light(k) { glass.emissiveIntensity = k * 1.8; core.visible = k > 0.05; core.scale.setScalar(2.2 * Math.max(0.1, k)); halo.material.opacity = k * 0.8; },
  };
}
