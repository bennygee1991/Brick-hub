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
  /** How fast it is walking, 0 (still) to 1 (full speed): set it and the legs and arms swing. */
  speed: number;
  /** Gentle idle bob, blink, look-around and walk cycle; call each frame. */
  update(dt: number, t: number): void;
}

export function buildAvatar(id: AnimalId, colour?: string): Avatar {
  const def = animal(id);
  const main = toyMaterial(colour ?? def.colour);
  const accent = toyMaterial(def.accent);
  const dark = toyMaterial('#22232B', { rough: 0.25 });
  const white = toyMaterial('#FFFFFF', { rough: 0.2 });
  const cheek = toyMaterial('#FF7FA0', { rough: 0.7 });
  const gold = toyMaterial('#FFD84D', { rough: 0.25, emissive: '#5A3A00' });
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

  // Feet and hands, a bit oversized (each on a pivot so it can swing)
  const feet: THREE.Object3D[] = [], hands: THREE.Object3D[] = [];
  const sole = toyMaterial(id === 'panda' ? '#4A4A55' : def.accent, { rough: 0.6 });
  for (const s of [-1, 1]) {
    const footPivot = new THREE.Group();
    footPivot.position.set(0.19 * s, 0.3, 0.05);
    const foot = mesh(sphere(0.16), id === 'panda' ? dark : main);
    foot.scale.set(1, 0.6, 1.35);
    foot.position.y = -0.2;
    footPivot.add(foot);
    const pad = mesh(sphere(0.07), sole);
    pad.scale.set(1.2, 0.5, 1);
    pad.position.set(0, -0.24, 0.12);
    if (!robot) footPivot.add(pad);
    body.add(footPivot); feet.push(footPivot);
    const handPivot = new THREE.Group();
    handPivot.position.set(0.4 * s, 0.86, 0.04);
    const arm = mesh(capsule(0.07, 0.14), main);
    arm.position.set(0.03 * s, -0.1, 0.02);
    arm.rotation.z = 0.35 * s;
    handPivot.add(arm);
    const hand = mesh(sphere(0.13), id === 'panda' ? dark : main);
    hand.position.set(0.06 * s, -0.2, 0.04);
    handPivot.add(hand);
    body.add(handPivot); hands.push(handPivot);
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
    const muzzle = mesh(sphere(0.22), id === 'penguin' ? toyMaterial('#F5A524') : id === 'panda' ? white : accent);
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
    const ball = mesh(sphere(robot ? 0.09 : 0.1), robot ? toyMaterial('#7DF9FF', { emissive: '#2BC6D9' }) : dark);
    ball.scale.set(1, 1.25, 0.6);
    eye.add(ball);
    if (!robot) {
      const glint = mesh(sphere(0.034), white);
      glint.position.set(0.035, 0.05, 0.055);
      eye.add(glint);
      const glint2 = mesh(sphere(0.016), white);
      glint2.position.set(-0.03, -0.04, 0.056);
      eye.add(glint2);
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
      c.scale.set(1.35, 0.8, 0.4);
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

  // A happy little smile
  if (!robot) {
    const smile = mesh(new THREE.TorusGeometry(0.075, 0.02, 8, 20, Math.PI), dark);
    smile.rotation.z = Math.PI;
    const noMuzzle = id === 'octopus' || id === 'frog';
    smile.position.set(0, noMuzzle ? -0.1 : -0.2, noMuzzle ? 0.48 : 0.56);
    if (!noMuzzle) smile.rotation.x = -0.35;
    head.add(smile);
  } else {
    const smile = mesh(new THREE.TorusGeometry(0.12, 0.025, 8, 20, Math.PI), toyMaterial('#7DF9FF', { emissive: '#2BC6D9' }));
    smile.rotation.z = Math.PI;
    smile.position.set(0, -0.06, 0.49);
    head.add(smile);
  }
  // Ear insides, in the accent colour
  if (def.ears === 'pointy' || def.ears === 'long' || (def.ears === 'round' && id !== 'panda')) {
    for (const s of [-1, 1]) {
      const inner = mesh(def.ears === 'long' ? capsule(0.055, 0.3) : sphere(0.09), toyMaterial(id === 'rabbit' ? '#FFB4C8' : def.accent));
      if (def.ears === 'pointy') { inner.scale.set(0.9, 1.4, 0.4); inner.position.set(0.29 * s, 0.45, 0.07); inner.rotation.z = -0.35 * s; }
      else if (def.ears === 'long') { inner.scale.set(1, 1, 0.5); inner.position.set(0.16 * s, 0.74, 0.03); inner.rotation.z = -0.15 * s; }
      else { inner.scale.set(1, 1, 0.4); inner.position.set(0.38 * s, 0.38, 0.03); }
      head.add(inner);
    }
  }
  // Tails and special touches
  const tail = new THREE.Group();
  tail.position.set(0, 0.5, -0.32);
  body.add(tail);
  if (id === 'fox') {
    const brush = mesh(sphere(0.2), main); brush.scale.set(0.8, 0.8, 1.7); brush.position.set(0, 0.12, -0.25); brush.rotation.x = -0.6; tail.add(brush);
    const tip = mesh(sphere(0.12), toyMaterial('#FFFFFF')); tip.position.set(0, 0.32, -0.5); tail.add(tip);
  } else if (id === 'rabbit' || id === 'koala' || id === 'panda') {
    tail.add(mesh(sphere(0.12), id === 'rabbit' ? white : id === 'panda' ? dark : main));
  } else if (id === 'lion' || id === 'tiger') {
    const rope = mesh(capsule(0.045, 0.4), main); rope.rotation.x = -0.9; rope.position.set(0, 0.1, -0.18); tail.add(rope);
    const tuft = mesh(sphere(0.09), id === 'lion' ? accent : dark); tuft.position.set(0, 0.28, -0.36); tail.add(tuft);
  } else if (id === 'penguin') {
    const t2 = mesh(new THREE.ConeGeometry(0.12, 0.2, 12), main); t2.rotation.x = -2.2; tail.add(t2);
  }
  if (id === 'unicorn') {
    // Rainbow mane and tail
    const rainbow = ['#F2729B', '#FFB347', '#FFD84D', '#7BC74D', '#3BA7E8', '#8B5CF6'];
    rainbow.forEach((c, i) => {
      const lock = mesh(capsule(0.075, 0.18), toyMaterial(c));
      lock.position.set(0, 0.44 - i * 0.13, -0.34 - Math.sin(i * 0.5) * 0.12);
      lock.rotation.x = 0.5 + i * 0.25;
      head.add(lock);
      if (i < 4) { const tl = mesh(capsule(0.06, 0.2), toyMaterial(c)); tl.position.set((i - 1.5) * 0.05, 0.05 - i * 0.04, -0.2 - i * 0.06); tl.rotation.x = -1 + i * 0.25; tail.add(tl); }
    });
    for (let i = 0; i < 3; i++) { const band = mesh(new THREE.TorusGeometry(0.06 - i * 0.015, 0.012, 6, 16), toyMaterial('#FFFFFF')); band.position.set(0, 0.5 + i * 0.1, 0.23 + i * 0.03); band.rotation.x = Math.PI / 2 + 0.3; head.add(band); }
  }
  if (id === 'dragon') {
    for (let i = 0; i < 3; i++) { const sp = mesh(new THREE.ConeGeometry(0.07, 0.16, 10), accent); sp.position.set(0, 1.0 - i * 0.18, -0.33 + i * 0.02); sp.rotation.x = -0.5; body.add(sp); }
    for (const s of [-1, 1]) {
      const wing = mesh(new THREE.ConeGeometry(0.2, 0.42, 3), accent);
      wing.scale.set(1, 1, 0.25); wing.position.set(0.3 * s, 0.98, -0.3); wing.rotation.set(0.3, 0, -1.1 * s);
      body.add(wing);
    }
  }
  if (id === 'robot') {
    for (const s of [-1, 1]) { const bolt = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 12), gold); bolt.rotation.z = Math.PI / 2; bolt.position.set(0.56 * s, 0, 0); head.add(bolt); }
    const panel = mesh(new RoundedBoxGeometry(0.36, 0.24, 0.06, 3, 0.04), toyMaterial('#17324D', { rough: 0.2 }));
    panel.position.set(0, 0.72, 0.3); body.add(panel);
    for (let i = 0; i < 3; i++) { const led = mesh(sphere(0.035, 12), toyMaterial(['#F2729B', '#FFD84D', '#7BC74D'][i], { emissive: ['#A0294F', '#8A6A00', '#2E7A12'][i] })); led.position.set(-0.1 + i * 0.1, 0.72, 0.34); body.add(led); }
  }
  void gold;

  // Soft blob shadow helps it sit on any floor.
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.18, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.005;
  g.add(blob);

  let nextBlink = 2;
  let nextLook = 3, lookTo = 0, look = 0;
  let walk = 0, phase = 0;
  const av: Avatar = {
    group: g,
    speed: 0,
    update(dt, t) {
      walk += (Math.min(1, Math.max(0, av.speed)) - walk) * Math.min(1, dt * 8);
      phase += dt * (4 + walk * 8);
      const bob = Math.sin(t * 2.4) * (1 - walk);
      // Breathing when still, a bouncy squash when walking
      const step = Math.abs(Math.sin(phase));
      body.position.y = Math.max(0, bob) * 0.03 + step * walk * 0.05;
      const sq = bob * 0.015 + (step - 0.5) * walk * 0.04;
      body.scale.set(1 + sq, 1 - sq, 1 + sq);
      body.rotation.x = walk * 0.12;
      // Legs and arms swing opposite each other
      const sw = Math.sin(phase) * walk;
      feet[0].rotation.x = sw * 0.7; feet[1].rotation.x = -sw * 0.7;
      hands[0].rotation.x = -sw * 0.9; hands[1].rotation.x = sw * 0.9;
      // A little wave of the arms while standing
      const idleArm = Math.sin(t * 1.8) * 0.06 * (1 - walk);
      hands[0].rotation.z = -idleArm; hands[1].rotation.z = idleArm;
      tail.rotation.y = Math.sin(t * 3 + phase) * (0.25 + walk * 0.3);
      // Now and then, look around
      if (t > nextLook) { lookTo = walk > 0.3 ? 0 : (Math.random() - 0.5) * 0.9; nextLook = t + 2.5 + Math.random() * 3; }
      look += (lookTo * (1 - walk) - look) * Math.min(1, dt * 3);
      head.rotation.y = look;
      head.rotation.z = Math.sin(t * 1.3) * 0.05 + Math.sin(phase) * walk * 0.05;
      const blinking = t > nextBlink && t < nextBlink + 0.12;
      if (t > nextBlink + 0.12) nextBlink = t + 2 + Math.random() * 3;
      eyes.forEach((e) => (e.scale.y = blinking ? 0.1 : 1));
    },
  };
  return av;
}
