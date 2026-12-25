/**
 * The toys every game shares, one line each: `scene.add(coin())`.
 * They come from art/blender/shared/. If a file is missing, a simple shape made here is used
 * instead, so a game never waits for one or breaks without it. Call preloadShared() early.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { cloneModel, preloadArea, recolour } from './models';
import { PAL } from './palette';

export const preloadShared = (): Promise<void> => preloadArea('shared');

const mats = new Map<string, THREE.MeshStandardMaterial>();
const mat = (hex: string, roughness = 0.38): THREE.MeshStandardMaterial => {
  const k = `${hex}|${roughness}`;
  let m = mats.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color: hex, roughness }); mats.set(k, m); }
  return m;
};

function made(name: string, fallback: () => THREE.Object3D): THREE.Object3D {
  const o = cloneModel('shared', name, { lod: false }) ?? fallback();
  o.name = name;
  return o;
}

/** The Brick Town coin: 0.5 across, facing +z, turning about its middle. */
export const coin = (): THREE.Object3D => made('coin', () => {
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 20), mat(PAL.yellow, 0.25));
  face.rotation.x = Math.PI / 2;
  const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.11, 12), mat(PAL.yellow, 0.25));
  stud.rotation.x = Math.PI / 2;
  g.add(face, stud, new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.042, 8, 20), mat(PAL.orange, 0.25)));
  return g;
});

/** A star, 0.6 across, facing +z. `filled` false is the empty place where one will go. */
export function star(filled = true): THREE.Object3D {
  if (!filled) {
    const o = new THREE.Mesh(starShape(0.26, 0.05), mat(PAL.silver));
    o.name = 'star_empty';
    return o;
  }
  return made('star', () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(starShape(0.3, 0.1), mat(PAL.orange)), new THREE.Mesh(starShape(0.25, 0.14), mat(PAL.yellow)));
    return g;
  });
}

const shapes = new Map<string, THREE.BufferGeometry>();
function starShape(r: number, thick: number): THREE.BufferGeometry {
  const k = `${r}|${thick}`;
  let g = shapes.get(k);
  if (!g) {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.56 : r;
      if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q); else s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2);
    shapes.set(k, g);
  }
  return g;
}

const add = (g: THREE.Object3D, geo: THREE.BufferGeometry, hex: string, x = 0, y = 0, z = 0): THREE.Mesh => {
  const m = new THREE.Mesh(geo, mat(hex));
  m.position.set(x, y, z); g.add(m);
  return m;
};
const box = (w: number, h: number, d: number, r = 0.03) => new RoundedBoxGeometry(w, h, d, 2, r);
/** A part that turns about a point, called what the Blender one is called. */
const part = (g: THREE.Object3D, name: string, x = 0, y = 0, z = 0): THREE.Group => {
  const p = new THREE.Group(); p.name = name; p.position.set(x, y, z); g.add(p);
  return p;
};
/** Paints the part whose colour the game chooses. */
const paint = (o: THREE.Object3D, hex: string): THREE.Object3D => { recolour(o, 'accent', hex); return o; };

/** A plump red heart, 0.45 across, turning about its middle. */
export const heart = (): THREE.Object3D => made('heart', () => {
  const g = new THREE.Group(), s = new THREE.Shape();
  s.moveTo(0, -0.2); s.bezierCurveTo(-0.34, 0.04, -0.2, 0.3, 0, 0.12); s.bezierCurveTo(0.2, 0.3, 0.34, 0.04, 0, -0.2);
  add(g, new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -0.04), PAL.red);
  return g;
});

/** A chunky gem standing on its tip, 0.4 tall, in any colour. */
export const gem = (hex: string = PAL.pink): THREE.Object3D => {
  const g = made('gem', () => { const o = new THREE.Group(); add(o, new THREE.OctahedronGeometry(0.2).translate(0, 0.2, 0), PAL.white).material = accentMat(PAL.pink); return o; });
  return paint(g, hex);
};
const accents = new Map<string, THREE.MeshStandardMaterial>();
/** The fallback's own 'accent' material, so `paint` works the same on both. */
function accentMat(hex: string): THREE.MeshStandardMaterial {
  let m = accents.get(hex);
  if (!m) { m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.38, name: 'accent' }); accents.set(hex, m); }
  return m;
}

/** A toy key, 0.5 long, turning about its middle. */
export const key = (): THREE.Object3D => made('key', () => {
  const g = new THREE.Group();
  add(g, new THREE.TorusGeometry(0.09, 0.03, 8, 18), PAL.yellow, 0, 0.13);
  add(g, new THREE.CylinderGeometry(0.034, 0.034, 0.28, 10), PAL.yellow, 0, -0.11);
  add(g, box(0.1, 0.055, 0.055, 0.012), PAL.yellow, 0.07, -0.2);
  add(g, box(0.075, 0.055, 0.055, 0.012), PAL.yellow, 0.055, -0.12);
  return g;
});

/** A treasure chest, 0.9 wide. Open it with `openChest`. */
export const chest = (): THREE.Object3D => {
  const g = made('chest', () => {
    const o = new THREE.Group();
    add(part(o, 'body'), box(0.9, 0.38, 0.6), PAL.oak, 0, 0.19);
    const lid = part(o, 'lid', 0, 0.39, -0.3);
    add(lid, new THREE.CylinderGeometry(0.29, 0.29, 0.9, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), PAL.oak, 0, 0, 0.3);
    add(lid, box(0.9, 0.04, 0.58, 0.015), PAL.yellow, 0, 0, 0.3);
    add(lid, box(0.12, 0.16, 0.05, 0.02), PAL.yellow, 0, 0, 0.61);
    add(part(o, 'glow', 0, 0.383, 0), new THREE.BoxGeometry(0.78, 0.01, 0.48), PAL.butter);
    return o;
  });
  openChest(g, 0);
  return g;
};
/** How open the lid is, 0 (shut) to 1 (110 degrees). What is inside only shines once it moves. */
export function openChest(o: THREE.Object3D, k: number): void {
  const lid = o.getObjectByName('lid'), glow = o.getObjectByName('glow');
  if (lid) lid.rotation.x = -k * (110 * Math.PI) / 180;
  if (glow) glow.visible = k > 0.02;
}

/** A present for any day, 0.6 across, in any colour. Its parts are body, lid and bow. */
export const present = (hex: string = PAL.pink): THREE.Object3D => paint(made('present_box', () => {
  const g = new THREE.Group(), body = part(g, 'body'), lid = part(g, 'lid', 0, 0.43, -0.3), bow = part(lid, 'bow', 0, 0.12, 0.3);
  add(body, box(0.54, 0.44, 0.54), PAL.white, 0, 0.22).material = accentMat(PAL.pink);
  add(lid, box(0.6, 0.13, 0.6), PAL.white, 0, 0.055, 0.3).material = accentMat(PAL.pink);
  for (const s of [-1, 1]) add(bow, new THREE.TorusGeometry(0.07, 0.035, 6, 12), PAL.cream, s * 0.1, 0.05);
  return g;
}), hex);

/** A checkpoint flag, 1.6 tall. It waits low and silver; `raiseFlag` lifts it when it is reached. */
export const checkpointFlag = (): THREE.Object3D => {
  const g = made('flag_checkpoint', () => {
    const o = new THREE.Group(), pole = part(o, 'pole'), flag = part(o, 'flag', 0, 1.27, 0);
    add(pole, new THREE.CylinderGeometry(0.17, 0.21, 0.16, 14), PAL.stone, 0, 0.08);
    add(pole, new THREE.CylinderGeometry(0.04, 0.045, 1.36, 10), PAL.white, 0, 0.82);
    add(pole, new THREE.SphereGeometry(0.085, 12, 8), PAL.yellow, 0, 1.525);
    add(flag, box(0.5, 0.36, 0.045, 0.02), PAL.white, 0.28).material = accentMat(PAL.silver);
    return o;
  });
  raiseFlag(g, 0);
  return paint(g, PAL.silver);
};
/** Slides the flag up its pole, 0 to 1. Once it has started it takes `hex`. */
export function raiseFlag(o: THREE.Object3D, k: number, hex?: string): void {
  const flag = o.getObjectByName('flag');
  if (flag) flag.position.y = 0.62 + k * 0.65;
  if (hex) paint(o, hex);
}

/** The goal: a way through 4 wide and 2.6 tall, facing +z. Confetti comes from `confetti_l` and `confetti_r`. */
export const goalArch = (): THREE.Object3D => made('goal_arch', () => {
  const g = new THREE.Group(), towers = part(g, 'towers'), banner = part(g, 'banner', 0, 3.5, 0);
  for (const s of [-1, 1]) add(towers, box(0.6, 2.62, 0.6, 0.05), s < 0 ? PAL.red : PAL.blue, s * 2.32, 1.31);
  add(banner, box(4.9, 0.7, 0.3, 0.05), PAL.cream, 0, -0.5);
  for (let i = -2; i <= 2; i++) add(banner, starShape(0.24, 0.08), PAL.yellow, i * 0.86, -0.5, 0.18);
  part(g, 'confetti_l', -2.32, 3.6, 0); part(g, 'confetti_r', 2.32, 3.6, 0);
  return g;
});

/** A signpost, 1.8 tall. `picture` goes on its board (0.76 by 0.56). */
export const signpost = (picture?: THREE.Texture): THREE.Object3D => {
  const g = made('signpost_picture', () => {
    const o = new THREE.Group();
    add(o, new THREE.CylinderGeometry(0.06, 0.07, 1.4, 10), PAL.oak, 0, 0.7, -0.06);
    add(o, box(0.98, 0.78, 0.07), PAL.oak, 0, 1.38).rotation.x = -0.14;
    add(o, box(0.88, 0.68, 0.03, 0.012), PAL.cream, 0, 1.386, 0.042).rotation.x = -0.14;
    add(part(o, 'picture', 0, 1.387, 0.062), new THREE.BoxGeometry(0.76, 0.56, 0.006), PAL.white).rotation.x = -0.14;
    return o;
  });
  paint(g, PAL.white);
  const board = g.getObjectByName('picture');
  if (picture && board) {
    const at = new THREE.Vector3(0, 1.387, 0.067), face = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.56), new THREE.MeshStandardMaterial({ map: picture, roughness: 0.9 }));
    face.position.copy(at.sub(board.position)); face.rotation.x = -0.14; board.add(face);
  }
  return g;
};

/** A friendly padlock, 0.4 tall. Its `loop` turns about one side to pop open. */
export const padlock3d = (): THREE.Object3D => made('padlock', () => {
  const g = new THREE.Group(), body = part(g, 'body'), loop = part(g, 'loop', -0.085, 0.24, 0);
  add(body, new THREE.SphereGeometry(0.15, 14, 10), PAL.butter, 0, 0.135).scale.set(1, 0.9, 0.62);
  add(body, new THREE.SphereGeometry(0.035, 10, 6), PAL.ink, 0, 0.17, 0.085).scale.z = 0.4;
  add(loop, new THREE.TorusGeometry(0.085, 0.025, 6, 12, Math.PI), PAL.silver, 0.085, 0.03);
  return g;
});

/** A trophy cup, 0.8 tall. */
export const trophy = (kind: 'bronze' | 'silver' | 'gold' = 'gold'): THREE.Object3D => made(`trophy_${kind}`, () => {
  const g = new THREE.Group(), hex = { bronze: PAL.brick, silver: PAL.silver, gold: PAL.yellow }[kind];
  add(g, box(0.44, 0.2, 0.4), PAL.oak, 0, 0.1);
  add(g, new THREE.CylinderGeometry(0.26, 0.1, 0.42, 16), hex, 0, 0.58);
  add(g, new THREE.CylinderGeometry(0.05, 0.1, 0.18, 10), hex, 0, 0.28);
  return g;
});
