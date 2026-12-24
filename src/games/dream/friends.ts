/** The people of Dream House: Pom-Pom, the visitors and the pets. All made from toy shapes, or borrowed from their own games. */
import * as THREE from 'three';
import { buildAvatar } from '../../core/avatar3d';
import { PAL } from '../../core/palette';
import { cone, cyl, mat, put, rbox, sphere } from '../../hub/toy';
import type { Body, Pose } from '../../hub/visitors';
import type { PetKind } from './progress';
import { neighbour, petToy, pomToy } from './toys';
import type { VisitorId } from './visitors';

const PEACH = '#FFC2A1';

/** An animal with extra things on, walking and waving like the children's own. */
function animalBody(id: Parameters<typeof buildAvatar>[0], colour: string, extras: (g: THREE.Group, head: THREE.Object3D) => void): Body {
  const a = buildAvatar(id, colour), group = new THREE.Group(), inner = new THREE.Group();
  inner.scale.setScalar(0.85);
  inner.add(a.group);
  group.add(inner);
  // On the body itself, so that everything jumps together
  extras((a.parts.suit[0]?.parent ?? a.group) as THREE.Group, a.parts.head);
  let waved = false;
  return {
    group, height: 1.6,
    animate(dt, t, p) {
      a.speed = p.walking ? Math.max(0.4, p.speed) : 0;
      if (p.wave > 0 && !waved) a.move();
      waved = p.wave > 0;
      a.update(dt, t);
      inner.position.y = p.hop;
    },
  };
}

const lulu = () => animalBody('koala', PAL.white, (g, head) => {
  // A woolly coat and a curly top
  const wool = mat(PAL.ivory, 0.95);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + 0.3; if (Math.cos(a - Math.PI / 2) > 0.8) continue; for (const y of [0.55, 0.85]) put(g, sphere(0.17, 9, 7), wool, Math.cos(a) * 0.33, y, Math.sin(a) * 0.3); }
  for (const [x, y, z] of [[0, 0.44, 0.06], [-0.2, 0.38, 0.05], [0.2, 0.38, 0.05], [0, 0.36, -0.18], [-0.1, 0.42, 0.18], [0.12, 0.42, 0.17]]) put(head, sphere(0.15, 9, 7), wool, x, y, z);
  put(head, sphere(0.09, 8, 6), mat(PAL.pink, 0.4), 0.3, 0.42, 0.18); put(head, sphere(0.09, 8, 6), mat(PAL.pink, 0.4), 0.42, 0.34, 0.16);
});
const barnaby = () => animalBody('rabbit', PAL.oak, (g, head) => {
  // The baker: a puffy hat between the ears, and an apron
  const w = mat(PAL.white, 0.8);
  put(head, cyl(0.2, 0.2, 0.16, 14), w, 0, 0.42, 0.12);
  for (const [x, z] of [[-0.12, 0.12], [0.12, 0.12], [0, 0.02], [0, 0.22]]) put(head, sphere(0.15, 9, 7), w, x, 0.55, z);
  put(g, rbox(0.44, 0.42, 0.06, 0.03), w, 0, 0.62, 0.38); put(g, sphere(0.05, 8, 6), mat(PAL.red, 0.4), 0, 0.72, 0.42);
});
const bumble = () => animalBody('frog', PAL.yellow, (g, head) => {
  // Two brown stripes, soft wings and wobbly feelers. A felt bottom, and no sting
  const brown = mat(PAL.wood, 0.8), wing = mat(PAL.glass, 0.3);
  for (const y of [0.58, 0.84]) { const r = put(g, new THREE.TorusGeometry(0.35, 0.05, 7, 20), brown, 0, y, 0); r.rotation.x = Math.PI / 2; }
  for (const s of [-1, 1]) {
    put(g, sphere(0.3, 12, 9), wing, 0.34 * s, 1.0, -0.32).scale.set(0.9, 1.2, 0.2);
    put(head, cyl(0.02, 0.02, 0.24, 6), brown, 0.12 * s, 0.6, 0); put(head, sphere(0.06, 8, 6), mat(PAL.orange, 0.4), 0.12 * s, 0.74, 0);
  }
});
const toad = () => animalBody('frog', PAL.leaf, (g, head) => {
  // A racing scarf and goggles pushed up
  const red = mat(PAL.red, 0.6);
  const r = put(g, new THREE.TorusGeometry(0.3, 0.08, 8, 18), red, 0, 1.02, 0); r.rotation.x = Math.PI / 2;
  put(g, rbox(0.14, 0.4, 0.06, 0.03), red, 0.2, 0.84, -0.34).rotation.x = -0.3;
  for (const s of [-1, 1]) { const o = put(head, new THREE.TorusGeometry(0.12, 0.035, 7, 14), mat(PAL.navy, 0.4), 0.15 * s, 0.32, 0.3); o.rotation.x = -0.5; }
});

async function wickBody(): Promise<Body> {
  const { wick } = await import('../tower/models');
  const m = wick(), group = new THREE.Group(), inner = new THREE.Group();
  inner.add(m.group);
  group.add(inner);
  const box = new THREE.Box3().setFromObject(m.group), s = 1.45 / Math.max(0.1, box.max.y - box.min.y);
  inner.scale.setScalar(s);
  const foot = -box.min.y * s;
  return { group, height: 1.5, animate(dt, t, p) { m.update(dt, t, p.walking, 0); inner.position.y = foot + p.hop; } };
}

export async function visitorBody(id: VisitorId): Promise<Body> {
  switch (id) {
    case 'lulu': return neighbour('lulu') ?? lulu();
    case 'barnaby': return neighbour('barnaby') ?? barnaby();
    case 'bumble': return neighbour('bumble') ?? bumble();
    case 'toad': return toad();
    case 'wick': return wickBody();
    default: {
      const v = await import('../../hub/visitors');
      return id === 'bolt' ? v.boltBody() : id === 'bobbin' ? v.bobbinBody() : v.pebblingBody(PAL.leaf);
    }
  }
}

export interface Pom { group: THREE.Group; /** A bounce and a giggle. */ hop(): void; update(dt: number, t: number): void }
/** Pom-Pom, who helps about the house: a round felt ball with two feet and one curly tuft. */
export function pomPom(): Pom {
  const group = new THREE.Group(), body = new THREE.Group(), felt = mat(PEACH, 0.95), ink = mat(PAL.ink, 0.2);
  group.add(body);
  put(body, sphere(0.36, 20, 15), felt, 0, 0.44, 0);
  for (let i = 0; i < 14; i++) { const a = i * 2.4, y = 0.24 + (i / 14) * 0.44, r = Math.sqrt(Math.max(0, 0.13 - (y - 0.44) ** 2)); if (Math.cos(a - Math.PI / 2) > 0.45) continue; put(body, sphere(0.11, 7, 6), felt, Math.cos(a) * r, y, Math.sin(a) * r, false); }
  const eyes = [-1, 1].map((s) => { const e = put(body, sphere(0.062, 10, 8), ink, 0.12 * s, 0.5, 0.33, false); put(e, sphere(0.02, 6, 5), mat(PAL.white, 0.2), 0.015, 0.025, 0.05, false); return e; });
  for (const s of [-1, 1]) { put(body, sphere(0.05, 8, 6), mat(PAL.pink, 0.8), 0.21 * s, 0.4, 0.29, false).scale.z = 0.4; put(body, sphere(0.1, 9, 7), mat(PAL.orange, 0.8), 0.14 * s, 0.07, 0.08).scale.set(1, 0.6, 1.4); }
  const smile = put(body, new THREE.TorusGeometry(0.06, 0.014, 6, 12, Math.PI), ink, 0, 0.41, 0.35, false); smile.rotation.z = Math.PI;
  const tuft = new THREE.Group(); tuft.position.y = 0.78; body.add(tuft);
  for (let i = 0; i < 5; i++) put(tuft, sphere(0.065 - i * 0.007, 8, 6), mat(PAL.pink, 0.9), Math.sin(i * 1.1) * 0.08, i * 0.065, Math.cos(i * 1.1) * 0.03, false);
  let jump = 0, blink = 2, toy: ReturnType<typeof pomToy> = null;
  return {
    group, hop() { jump = 1; },
    update(dt, t) {
      jump = Math.max(0, jump - dt * 1.4);
      const h = jump ? Math.abs(Math.sin(jump * Math.PI * 2)) * 0.45 : 0;
      // The model takes over as soon as it has loaded
      if (!toy && (toy = pomToy())) { body.removeFromParent(); group.add(toy.group); }
      if (toy) { toy.update(t, h); return; }
      const breathe = Math.sin(t * 2.2) * 0.02;
      body.position.y = h; body.scale.set(1 - breathe, 1 + breathe + (h ? 0.05 : 0), 1 - breathe);
      tuft.rotation.z = Math.sin(t * 3) * 0.15 + h * 0.6; body.rotation.z = Math.sin(t * 1.3) * 0.05;
      blink -= dt; if (blink < 0) blink = 2.5 + Math.random() * 2;
      eyes.forEach((e) => (e.scale.y = blink < 0.12 ? 0.1 : 1));
    },
  };
}

export interface Pet { group: THREE.Group; update(dt: number, t: number, walking: boolean): void }
const COAT: Record<PetKind, { coat: string; ears: string; nose: string }> = {
  kitten: { coat: PAL.cream, ears: PAL.pink, nose: PAL.pink }, puppy: { coat: PAL.oak, ears: PAL.wood, nose: PAL.ink }, bunny: { coat: PAL.white, ears: PAL.lilac, nose: PAL.pink },
};
/** The house pet: Mitten the kitten, Biscuit the puppy or Clover the bunny. */
export function petBody(kind: PetKind): Pet {
  const group = new THREE.Group(), made = petToy(kind);
  if (made) return made;
  const drawn = petShapes(kind);
  let now: { group: THREE.Object3D; update: Pet['update'] } = drawn, toy = false;
  group.add(drawn.group);
  return { group, update(dt, t, walking) {
    if (!toy) { const m = petToy(kind); if (m) { toy = true; now.group.removeFromParent(); group.add(m.group); now = m; } }
    now.update(dt, t, walking);
  } };
}
function petShapes(kind: PetKind): Pet {
  const c = COAT[kind], group = new THREE.Group(), body = new THREE.Group(), coat = mat(c.coat, 0.85), ear = mat(c.ears, 0.85), ink = mat(PAL.ink, 0.2);
  group.add(body);
  put(body, sphere(0.2, 14, 10), coat, 0, 0.27, -0.05).scale.set(0.95, 0.9, 1.35);
  const head = new THREE.Group(); head.position.set(0, 0.47, 0.22); body.add(head);
  put(head, sphere(0.21, 16, 12), coat, 0, 0, 0).scale.set(1.08, 0.95, 0.95);
  put(head, sphere(0.09, 10, 8), mat(PAL.white, 0.8), 0, -0.06, 0.16).scale.set(1.2, 0.8, 0.8); put(head, sphere(0.032, 8, 6), mat(c.nose, 0.3), 0, -0.025, 0.24, false);
  const eyes = [-1, 1].map((s) => put(head, sphere(0.036, 8, 6), ink, 0.09 * s, 0.04, 0.18, false));
  for (const s of [-1, 1]) {
    if (kind === 'kitten') { put(head, cone(0.08, 0.14, 4), coat, 0.12 * s, 0.2, 0); put(head, cone(0.045, 0.08, 4), ear, 0.12 * s, 0.19, 0.035, false); }
    else if (kind === 'puppy') { const e = put(head, sphere(0.1, 9, 7), ear, 0.21 * s, 0, 0.01); e.scale.set(0.5, 1.35, 0.8); e.rotation.z = 0.25 * s; }
    else { const e = put(head, sphere(0.08, 9, 7), coat, 0.08 * s, 0.3, -0.02); e.scale.set(0.75, 2.4, 0.5); e.rotation.z = -0.15 * s; const i = put(head, sphere(0.05, 8, 6), ear, 0.082 * s, 0.3, 0.025, false); i.scale.set(0.7, 2.6, 0.4); i.rotation.z = -0.15 * s; }
  }
  const legs = [[-0.1, 0.12], [0.1, 0.12], [-0.1, -0.2], [0.1, -0.2]].map(([x, z]) => { const g = new THREE.Group(); g.position.set(x, 0.2, z); body.add(g); put(g, sphere(0.07, 8, 6), coat, 0, -0.13, 0).scale.y = 1.2; return g; });
  const tail = new THREE.Group(); tail.position.set(0, 0.32, -0.3); body.add(tail);
  if (kind === 'bunny') put(tail, sphere(0.085, 9, 7), coat, 0, 0, 0); else for (let i = 0; i < 4; i++) put(tail, sphere(0.05 - i * 0.004, 7, 6), i === 3 && kind === 'puppy' ? ear : coat, 0, i * 0.065, -i * 0.045);
  put(body, new THREE.TorusGeometry(0.13, 0.025, 6, 14), mat(PAL.red, 0.5), 0, 0.36, 0.13, false).rotation.x = 1.1;
  return {
    group,
    update(dt, t, walking) {
      const f = t * (kind === 'bunny' ? 8 : 12);
      legs.forEach((l, i) => (l.rotation.x = walking ? Math.sin(f + (kind === 'bunny' ? (i > 1 ? 1 : 0) : (i % 3 ? Math.PI : 0))) * 0.7 : 0));
      body.position.y = walking ? Math.abs(Math.sin(f / 2)) * (kind === 'bunny' ? 0.2 : 0.05) : 0;
      // Sits down when it stops
      body.rotation.x += ((walking ? 0 : -0.22) - body.rotation.x) * Math.min(1, dt * 6);
      tail.rotation.z = Math.sin(t * (walking ? 10 : 4)) * 0.4; head.rotation.y = walking ? 0 : Math.sin(t * 0.7) * 0.35; head.rotation.x = walking ? 0 : 0.2;
      eyes.forEach((e) => (e.scale.y = t % 3.7 < 0.12 ? 0.1 : 1));
    },
  };
}

/** Small pictures for a card: somebody's face, or a whole thing. Empty where there is no 3D (the card shows their colours instead). */
export function portraits(all: { o: THREE.Object3D; face?: boolean }[]): string[] {
  let r: THREE.WebGLRenderer;
  try { r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); } catch { return []; }
  r.setSize(192, 192, false); r.setPixelRatio(1); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(PAL.ivory, 2.2), cam = new THREE.PerspectiveCamera(28, 1, 0.05, 50);
  sun.position.set(2, 5, 6);
  scene.add(new THREE.HemisphereLight(PAL.white, PAL.sand, 1.7), sun);
  const out = all.map(({ o, face }) => {
    const hold = o.parent, at = o.position.clone(), turn = o.rotation.clone();
    scene.add(o);
    o.position.set(0, 0, 0); o.rotation.set(0, face ? 0.25 : 0, 0); o.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), size = b.getSize(new THREE.Vector3());
    if (face) {
      const high = size.y * 0.66, y = b.max.y - high * 0.52;
      cam.position.set(c.x, y + 0.15, c.z + high * 2.35 + size.z / 2); cam.lookAt(c.x, y, c.z);
    } else {
      const flat = size.y < 0.12, hung = size.z < 0.6 && b.min.y < -0.05, dir = new THREE.Vector3(hung ? 0.2 : 0.8, flat ? 1.6 : hung ? 0.1 : 0.7, 1.4).normalize();
      cam.position.copy(c).addScaledVector(dir, (size.length() / 2 / Math.sin((cam.fov * Math.PI) / 360)) * 0.98); cam.lookAt(c);
    }
    r.render(scene, cam);
    if (hold) hold.add(o); else scene.remove(o);
    o.position.copy(at); o.rotation.copy(turn);
    return r.domElement.toDataURL('image/png');
  });
  r.dispose(); r.forceContextLoss();
  return out;
}
export type { Body, Pose };
