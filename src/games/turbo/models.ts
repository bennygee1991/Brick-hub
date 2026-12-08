/**
 * Turbo Town models: shiny toy cars built from the garage parts, with the
 * driver waving from the window, the rival racers, Chief Hattie Hound and
 * the Sticky Paws raccoons. Cars face +z.
 */
import * as THREE from 'three';
import type { AnimalId } from '../../core/types';
import { cone, cyl, mat, put, sphere } from '../../hub/toy';
import type { CarConfig } from './car';
import { buildCar, type CarModel } from './carModel';

export type Character = 'zebra' | 'toad' | 'rhino' | 'raccoon' | 'hattie';
export type Driver = { animal: AnimalId; colour: string } | { character: Character };

// ---------------------------------------------------------------- characters

function eyes(head: THREE.Object3D, y: number, z: number, gap = 0.16, r = 0.075) {
  for (const s of [-1, 1]) {
    put(head, sphere(r, 12, 10), mat('#FBFBF8', 0.3), gap * s, y, z, false);
    put(head, sphere(r * 0.55, 10, 8), mat('#1B1B24', 0.2), gap * s, y, z + r * 0.6, false);
  }
}

/** A round character head on a little body, about 1 unit tall. */
export function character(kind: Character): THREE.Group {
  const g = new THREE.Group();
  const col = { zebra: '#F4F1E8', toad: '#7BB661', rhino: '#9AA3AF', raccoon: '#9AA3AF', hattie: '#C48A52' }[kind];
  put(g, sphere(0.3, 18, 14), mat(kind === 'hattie' ? '#1F3A8A' : col, 0.5), 0, 0.3, 0).scale.set(1, 1.1, 0.9);
  const head = new THREE.Group();
  head.position.y = 0.82;
  g.add(head);
  put(head, sphere(0.38, 28, 20), mat(col, 0.5), 0, 0, 0);
  if (kind === 'zebra') {
    for (const s of [-1, 1]) put(head, sphere(0.1, 10, 8), mat(col, 0.5), 0.16 * s, 0.42, 0).scale.set(0.8, 2.2, 0.6);
    for (const x of [-0.22, -0.08, 0.08, 0.22]) put(head, new THREE.TorusGeometry(0.37, 0.025, 6, 20, Math.PI * 0.55), mat('#1B1B24', 0.4), x, 0.02, 0).rotation.set(0, Math.PI / 2, Math.PI * 0.45);
    put(head, sphere(0.07, 10, 8), mat('#1B1B24'), 0, -0.08, 0.36).scale.set(1.3, 0.8, 0.8);
    eyes(head, 0.06, 0.3);
  } else if (kind === 'toad') {
    put(head, sphere(0.24, 16, 12), mat('#A6D18A', 0.5), 0, -0.12, 0.22).scale.set(1.3, 0.75, 0.8);
    for (const s of [-1, 1]) put(head, sphere(0.03, 6, 6), mat('#1B1B24'), 0.07 * s, -0.08, 0.41, false);
    for (const s of [-1, 1]) put(head, sphere(0.12, 12, 10), mat(col, 0.5), 0.17 * s, 0.3, 0.12);
    eyes(head, 0.33, 0.21, 0.17, 0.08);
  } else if (kind === 'rhino') {
    put(head, sphere(0.22, 14, 12), mat('#B8C0CA', 0.5), 0, -0.12, 0.24).scale.set(1.2, 0.8, 0.9);
    put(head, cone(0.09, 0.3, 12), mat('#FBFBF8', 0.4), 0, 0.06, 0.42).rotation.x = 0.5;
    for (const s of [-1, 1]) put(head, sphere(0.09, 10, 8), mat(col, 0.5), 0.26 * s, 0.32, 0).scale.set(0.8, 1.4, 0.6);
    eyes(head, 0.08, 0.3, 0.17);
  } else if (kind === 'raccoon') {
    for (const s of [-1, 1]) put(head, sphere(0.13, 12, 10), mat(col, 0.5), 0.27 * s, 0.3, -0.02).scale.set(1, 1, 0.5);
    put(head, sphere(0.3, 18, 10), mat('#2B2F45', 0.5), 0, 0.06, 0.12).scale.set(1.25, 0.32, 0.9);
    put(head, sphere(0.06, 10, 8), mat('#1B1B24'), 0, -0.1, 0.37);
    eyes(head, 0.06, 0.3, 0.15);
    // Stripy tail
    for (let i = 0; i < 4; i++) put(g, sphere(0.1, 10, 8), mat(i % 2 ? '#2B2F45' : col, 0.5), 0, 0.25 + i * 0.06, -0.3 - i * 0.12);
  } else {
    for (const s of [-1, 1]) put(head, sphere(0.14, 12, 10), mat('#7A5230', 0.5), 0.36 * s, -0.05, 0).scale.set(0.6, 1.5, 0.8);
    put(head, sphere(0.065, 10, 8), mat('#1B1B24'), 0, -0.1, 0.37).scale.set(1.3, 0.9, 0.8);
    eyes(head, 0.06, 0.3);
    put(head, cyl(0.36, 0.38, 0.14, 20), mat('#1F3A8A', 0.4), 0, 0.3, 0);
    put(head, cyl(0.42, 0.42, 0.04, 20), mat('#141C33', 0.4), 0, 0.22, 0.05);
    put(head, sphere(0.06, 10, 8), mat('#FFC93C', 0.3), 0, 0.33, 0.35).scale.set(1, 1, 0.4);
  }
  g.userData.head = head;
  return g;
}

export { buildCar, paint, type CarModel } from './carModel';

/** The Sticky Paws getaway van: purple, with a giant doughnut on the roof. */
export function getawayVan(): CarModel {
  const cfg: CarConfig = { colour: '#8B5CF6', body: 'muscle', spoiler: 'none', engine: 'zippy', wheels: 'road', sticker: 'paw', number: 0, horn: 'honk' };
  const car = buildCar(cfg, { character: 'raccoon' });
  const dn = new THREE.Group();
  put(dn, new THREE.TorusGeometry(0.42, 0.22, 12, 24), mat('#E8B26A', 0.6), 0, 0, 0).rotation.x = Math.PI / 2;
  put(dn, new THREE.TorusGeometry(0.42, 0.18, 12, 24), mat('#F2729B', 0.4), 0, 0.08, 0).rotation.x = Math.PI / 2;
  dn.position.set(0, car.roof.y + 0.25, car.roof.z);
  car.body.add(dn);
  car.group.userData.doughnut = dn;
  return car;
}
