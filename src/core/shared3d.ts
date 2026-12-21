/**
 * The toys every game shares, one line each: `scene.add(coin())`.
 * They come from art/blender/shared/. If a file is missing, a simple shape made here is used
 * instead, so a game never waits for one or breaks without it. Call preloadShared() early.
 */
import * as THREE from 'three';
import { cloneModel, preloadArea } from './models';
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
