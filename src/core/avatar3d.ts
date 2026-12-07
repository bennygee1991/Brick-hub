/**
 * The child's animal character, built from rounded shapes (no plain cubes)
 * until real models arrive. Chunky head, small body, oversized hands and feet.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { animal } from './animals';
import { mesh, toyMaterial } from './engine';
import type { AnimalId } from './types';

const sphere = (r: number, seg = 32) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75));
const capsule = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 8, 20);

export interface Avatar {
  group: THREE.Group;
  /** Gentle idle bob and blink; call each frame. */
  update(dt: number, t: number): void;
}

export function buildAvatar(id: AnimalId, colour?: string): Avatar {
  const def = animal(id);
  const main = toyMaterial(colour ?? def.colour);
  const accent = toyMaterial(def.accent);
  const dark = toyMaterial('#22232B', { rough: 0.25 });
  const white = toyMaterial('#FFFFFF', { rough: 0.2 });
  const cheek = toyMaterial('#FF8FA8', { rough: 0.6 });
  const robot = id === 'robot';

  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);

  // Body and belly
  const torso = mesh(robot ? new RoundedBoxGeometry(0.8, 0.75, 0.6, 5, 0.22) : capsule(0.36, 0.28), main);
  torso.position.y = 0.72;
  body.add(torso);
  const belly = mesh(sphere(0.27), id === 'penguin' || id === 'panda' ? white : accent);
  belly.scale.set(1, 1.05, 0.55);
  belly.position.set(0, 0.68, 0.24);
  if (!robot) body.add(belly);

  // Feet and hands, a bit oversized
  for (const s of [-1, 1]) {
    const foot = mesh(sphere(0.16), id === 'panda' ? dark : main);
    foot.scale.set(1, 0.6, 1.35);
    foot.position.set(0.19 * s, 0.1, 0.05);
    body.add(foot);
    const hand = mesh(sphere(0.13), id === 'panda' ? dark : main);
    hand.position.set(0.46 * s, 0.66, 0.08);
    body.add(hand);
  }

  // Head
  const head = new THREE.Group();
  head.position.y = 1.42;
  body.add(head);
  const skull = mesh(robot ? new RoundedBoxGeometry(1.05, 0.82, 0.86, 6, 0.3) : sphere(0.5, 40), main);
  skull.scale.set(1.08, 0.94, 0.98);
  head.add(skull);

  if (robot) {
    const visor = mesh(new RoundedBoxGeometry(0.82, 0.52, 0.1, 4, 0.05), toyMaterial('#17324D', { rough: 0.15 }));
    visor.position.set(0, 0, 0.43);
    head.add(visor);
  } else if (id !== 'octopus' && id !== 'frog') {
    const muzzle = mesh(sphere(0.22), id === 'penguin' ? toyMaterial('#F5A524') : accent);
    muzzle.scale.set(1.25, 0.8, 0.8);
    muzzle.position.set(0, -0.13, 0.42);
    head.add(muzzle);
    const nose = mesh(sphere(0.06), dark);
    nose.position.set(0, -0.06, 0.6);
    if (id !== 'penguin') head.add(nose);
  }

  // Eyes (and blink by scaling)
  const eyes: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Group();
    const ball = mesh(sphere(robot ? 0.09 : 0.085), robot ? toyMaterial('#7DF9FF', { emissive: '#2BC6D9' }) : dark);
    ball.scale.set(1, 1.25, 0.6);
    eye.add(ball);
    if (!robot) {
      const glint = mesh(sphere(0.028), white);
      glint.position.set(0.03, 0.04, 0.05);
      eye.add(glint);
    }
    const ex = id === 'frog' ? 0.26 : 0.19;
    eye.position.set(ex * s, id === 'frog' ? 0.38 : 0.08, robot ? 0.49 : 0.44);
    if (id === 'frog') {
      const bump = mesh(sphere(0.17), main);
      bump.position.set(ex * s, 0.34, 0.26);
      head.add(bump);
      eye.position.z = 0.4;
    }
    head.add(eye);
    eyes.push(eye);
    if (!robot && id !== 'penguin') {
      const c = mesh(sphere(0.07), cheek);
      c.scale.set(1.2, 0.7, 0.4);
      c.position.set(0.33 * s, -0.12, 0.36);
      head.add(c);
    }
    if (id === 'panda') {
      const patch = mesh(sphere(0.13), dark);
      patch.scale.set(0.9, 1.15, 0.4);
      patch.position.set(0.19 * s, 0.07, 0.4);
      patch.rotation.z = 0.4 * s;
      head.add(patch);
      eye.position.z = 0.47;
      (eye.children[0] as THREE.Mesh).material = white;
      (eye.children[0] as THREE.Mesh).scale.multiplyScalar(0.7);
    }
  }

  // Ears and toppers
  for (const s of [-1, 1]) {
    let ear: THREE.Mesh | null = null;
    switch (def.ears) {
      case 'pointy':
        ear = mesh(new THREE.ConeGeometry(0.17, 0.36, 24), main);
        ear.position.set(0.3 * s, 0.48, -0.02); ear.rotation.z = -0.35 * s; break;
      case 'round':
        ear = mesh(sphere(0.16), id === 'panda' ? dark : main);
        ear.scale.set(1, 1, 0.55);
        ear.position.set(0.38 * s, 0.38, -0.05); break;
      case 'long':
        ear = mesh(capsule(0.1, 0.42), main);
        ear.position.set(0.16 * s, 0.72, -0.05); ear.rotation.z = -0.15 * s; break;
      case 'fin':
        ear = mesh(new THREE.ConeGeometry(0.1, 0.28, 16), accent);
        ear.position.set(0.18 * s, 0.5, -0.12); ear.rotation.z = -0.25 * s; break;
      default: break;
    }
    if (ear) head.add(ear);
  }
  if (def.ears === 'mane') {
    const mane = mesh(new THREE.TorusGeometry(0.47, 0.17, 18, 40), accent);
    mane.position.z = -0.08;
    head.add(mane);
    for (const s of [-1, 1]) {
      const ear = mesh(sphere(0.12), main);
      ear.position.set(0.33 * s, 0.42, 0.02);
      head.add(ear);
    }
  }
  if (def.ears === 'horn') {
    const horn = mesh(new THREE.ConeGeometry(0.08, 0.38, 20), toyMaterial('#FFD84D'));
    horn.position.set(0, 0.56, 0.2); horn.rotation.x = 0.3;
    head.add(horn);
    const mane = mesh(capsule(0.09, 0.4), accent);
    mane.position.set(0, 0.32, -0.38); mane.rotation.x = 0.9;
    head.add(mane);
  }
  if (def.ears === 'antenna') {
    const stalk = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 12), dark);
    stalk.position.y = 0.52;
    head.add(stalk);
    const bulb = mesh(sphere(0.09), toyMaterial(def.accent, { emissive: '#B8860B' }));
    bulb.position.y = 0.7;
    head.add(bulb);
  }
  if (id === 'tiger') {
    for (const [x, y, r] of [[0, 0.44, 0], [-0.16, 0.4, 0.4], [0.16, 0.4, -0.4]]) {
      const stripe = mesh(capsule(0.03, 0.12), dark);
      stripe.position.set(x, y, 0.22); stripe.rotation.z = r; stripe.rotation.x = -0.6;
      head.add(stripe);
    }
  }
  if (id === 'octopus') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leg = mesh(capsule(0.08, 0.22), main);
      leg.position.set(Math.cos(a) * 0.28, 0.16, Math.sin(a) * 0.28);
      leg.rotation.z = Math.cos(a) * 0.5; leg.rotation.x = -Math.sin(a) * 0.5;
      body.add(leg);
    }
  }
  if (id === 'dragon') {
    const tail = mesh(new THREE.ConeGeometry(0.14, 0.6, 20), main);
    tail.position.set(0, 0.42, -0.4); tail.rotation.x = -1.9;
    body.add(tail);
  }
  if (id === 'penguin') {
    const face = mesh(sphere(0.38), white);
    face.scale.set(1.05, 0.85, 0.5);
    face.position.set(0, -0.04, 0.27);
    head.add(face);
  }

  // Soft blob shadow helps it sit on any floor.
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.18, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.005;
  g.add(blob);

  let nextBlink = 2;
  return {
    group: g,
    update(_dt, t) {
      const bob = Math.sin(t * 2.4);
      body.position.y = Math.max(0, bob) * 0.03;
      body.scale.set(1 + bob * 0.015, 1 - bob * 0.015, 1 + bob * 0.015);
      head.rotation.z = Math.sin(t * 1.3) * 0.05;
      const blinking = t > nextBlink && t < nextBlink + 0.12;
      if (t > nextBlink + 0.12) nextBlink = t + 2 + Math.random() * 3;
      eyes.forEach((e) => (e.scale.y = blinking ? 0.1 : 1));
    },
  };
}
