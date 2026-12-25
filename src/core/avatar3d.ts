/**
 * The child's animal character, built from rounded shapes (no plain cubes)
 * until real models arrive. Chunky head, small body, oversized hands and feet.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { animal } from './animals';
import { animalParts, animalPiece, type PartPiece } from './avatarParts';
import { mesh, toyMaterial } from './engine';
import { DEFAULT_LOOK, cleanLook, type EyeId, type Look, type MoodId } from './look';
import { dressUp, type Anatomy } from './outfits3d';
import type { AnimalId, Profile } from './types';

const sphere = (r: number, seg = 32) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75));
const capsule = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 8, 20);

export interface Avatar {
  group: THREE.Group;
  /** How fast it is walking, 0 (still) to 1 (full speed): set it and the legs and arms swing. */
  speed: number;
  /** Gentle idle bob, blink, look-around and walk cycle; call each frame. */
  update(dt: number, t: number): void;
  /** Play the character's own special move (from its personality). */
  move(): void;
  /** True while the special move is playing. */
  readonly moving: boolean;
  /** The head, and the two arms on their shoulders (left, right), for a game that poses the character itself. */
  readonly parts: { head: THREE.Object3D; hands: THREE.Object3D[]; /** What a racing suit covers. */ suit: THREE.Mesh[] };
}

/** A player's character, dressed as they chose. */
export function profileAvatar(p: Pick<Profile, 'animal' | 'colour' | 'look' | 'name'>): Avatar {
  return buildAvatar(p.animal, p.colour, p.look, p.name);
}

export function buildAvatar(id: AnimalId, colour?: string, lookIn?: Partial<Look>, label?: string): Avatar {
  const def = animal(id);
  const look: Look = lookIn ? cleanLook(lookIn) : { ...DEFAULT_LOOK };
  const main = toyMaterial(colour ?? def.colour);
  const accent = toyMaterial(look.accent ?? def.accent);
  const dark = toyMaterial('#22232B', { rough: 0.25 });
  const white = toyMaterial('#FFFFFF', { rough: 0.2 });
  const cheek = toyMaterial('#FF7FA0', { rough: 0.7 });
  const gold = toyMaterial('#FFD84D', { rough: 0.25, emissive: '#5A3A00' });
  const robot = id === 'robot';
  // The Blender animal, if it has been made and has arrived: its shapes take the place of the ones below
  const made = animalParts(id);
  const paints = new Map<string, THREE.Material>();
  const paint = (fur: PartPiece['fur']): THREE.Material => {
    let m = paints.get(fur);
    if (!m) { m = toyMaterial(fur === 'main' ? colour ?? def.colour : fur === 'second' ? look.accent ?? def.accent : '#FFFFFF', { rough: fur === 'own' ? 0.32 : 0.42 }); (m as THREE.MeshStandardMaterial).vertexColors = true; paints.set(fur, m); }
    return m;
  };
  /** A made part, in as few pieces as it has colours. The first is its main fur. */
  const part = (...names: string[]): THREE.Mesh[] => animalPiece(id, ...names).map((q) => mesh(q.geometry, paint(q.fur)));
  // A railway cap is big enough to hold the ears
  const tucked = look.hat?.id === 'levercap' || look.hat?.id === 'cabcap';
  // Hats that cover the top of the head: horns, forelocks and aerials go away under them, and long ears hang down
  const covered = !!look.hat && !['bow', 'headphones', 'flowers', 'helmet'].includes(look.hat.id);
  const wears = look.extra?.id, neckwear = wears === 'scarf' || wears === 'bowtie' || wears === 'cape';
  const onBack = wears === 'cape' || wears === 'backpack' || wears === 'wings' || wears === 'jetpack';

  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);

  // Body and belly
  const torso = made ? part('body')[0] : mesh(robot ? new RoundedBoxGeometry(0.8, 0.75, 0.6, 5, 0.22) : capsule(0.36, 0.28), main);
  if (!made) torso.position.y = 0.72;
  body.add(torso);
  const belly = made ? part('belly', ...(neckwear ? [] : ['ruff']))[0] : mesh(sphere(0.27), id === 'penguin' || id === 'panda' ? white : accent);
  if (!made) { belly.scale.set(1, 1.05, 0.55); belly.position.set(0, 0.68, 0.24); }
  if (!robot) body.add(belly);
  // Stripes and spots (not over clothes), a dragon's wings (not through a bag) and an octopus's legs
  if (made) {
    body.add(...part('skirt', ...(onBack ? [] : ['back'])));
    if (!look.top) for (const m of part('marks')) { m.name = 'marks'; body.add(m); }
  }

  // Feet and hands, a bit oversized (each on a pivot so it can swing)
  const feet: THREE.Object3D[] = [], hands: THREE.Object3D[] = [];
  const footMeshes: THREE.Mesh[] = [], arms: THREE.Mesh[] = [];
  const sole = toyMaterial(id === 'panda' ? '#4A4A55' : def.accent, { rough: 0.6 });
  for (const s of [-1, 1]) {
    const footPivot = new THREE.Group();
    footPivot.position.set(0.19 * s, 0.3, 0.05);
    const lr = s < 0 ? 'l' : 'r';
    const foot = made ? part(`leg_${lr}`, ...(look.shoes ? [] : [`toes_${lr}`]))[0] : mesh(sphere(0.16), id === 'panda' ? dark : main);
    if (!made) { foot.scale.set(1, 0.6, 1.35); foot.position.y = -0.2; }
    footPivot.add(foot);
    footMeshes.push(foot);
    const pad = made ? part(`sole_${lr}`)[0] : mesh(sphere(0.07), sole);
    if (made && pad) pad.visible = !look.shoes;
    if (!made) { pad.scale.set(1.2, 0.5, 1); pad.position.set(0, -0.24, 0.12); }
    if (pad && !robot) footPivot.add(pad);
    body.add(footPivot); feet.push(footPivot);
    const handPivot = new THREE.Group();
    handPivot.position.set(0.4 * s, 0.86, 0.04);
    const arm = made ? part(`arm_${lr}`)[0] : mesh(capsule(0.07, 0.14), main);
    if (!made) { arm.position.set(0.03 * s, -0.1, 0.02); arm.rotation.z = 0.35 * s; }
    handPivot.add(arm);
    arms.push(arm);
    const hand = made ? part(`hand_${lr}`)[0] : mesh(sphere(0.13), id === 'panda' ? dark : main);
    if (!made) hand.position.set(0.06 * s, -0.2, 0.04);
    handPivot.add(hand);
    body.add(handPivot); hands.push(handPivot);
  }

  // Head
  const head = new THREE.Group();
  head.position.y = 1.42;
  body.add(head);
  if (made) {
    const lop = id === 'rabbit' && (covered || look.hat?.id === 'helmet');
    head.add(...part('head', ...(tucked || lop ? [] : ['ear_l', 'ear_r']), ...(covered || (look.hat?.id === 'helmet' && id !== 'unicorn') ? [] : ['lock'])));
    // A rabbit's ears hang down beside its face under a hat
    if (lop) for (const s of [-1, 1]) {
      const ear = new THREE.Group();
      ear.add(...part(s < 0 ? 'ear_l' : 'ear_r').map((m) => { m.position.set(-0.17 * s, -0.38, 0.03); return m; }));
      ear.position.set(0.5 * s, 0.2, 0.02);
      ear.rotation.z = -2.75 * s;
      head.add(ear);
    }
  }
  const skull = mesh(robot ? new RoundedBoxGeometry(1.05, 0.82, 0.86, 6, 0.3) : sphere(0.5, 40), main);
  skull.scale.set(1.08, 0.94, 0.98);
  if (!made) head.add(skull);

  if (made) {
    // The snout and nose came with the head
  } else if (robot) {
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
  const eyeMat = robot ? toyMaterial('#7DF9FF', { emissive: '#2BC6D9' }) : dark;
  let eyeX = 0, eyeY = 0, eyeZ = 0;
  for (const s of [-1, 1]) {
    const eye = new THREE.Group();
    // Which eye style this side wears (a wink closes the right eye only)
    const style: EyeId = look.eyes === 'wink' ? (s > 0 ? 'happy' : 'round') : look.eyes;
    if (style === 'happy') {
      // Closed, smiling eyes: little arches
      const arc = mesh(new THREE.TorusGeometry(0.075, 0.024, 8, 18, Math.PI), eyeMat);
      arc.position.y = -0.02;
      eye.add(arc);
    } else {
      const big = style === 'sparkle' ? 1.22 : 1;
      const ball = mesh(sphere(robot ? 0.09 : 0.1), eyeMat);
      ball.scale.set(big, 1.25 * big, 0.6);
      eye.add(ball);
      if (!robot) {
        const glint = mesh(sphere(style === 'sparkle' ? 0.045 : 0.034), white);
        glint.position.set(0.035 * big, 0.05 * big, 0.055);
        eye.add(glint);
        const glint2 = mesh(sphere(0.016), white);
        glint2.position.set(-0.03 * big, -0.04 * big, 0.056);
        eye.add(glint2);
        if (style === 'sparkle') { const g3 = mesh(sphere(0.012), white); g3.position.set(-0.045, 0.04, 0.056); eye.add(g3); }
      }
      if (style === 'sleepy') {
        // Heavy eyelids in the fur colour (dark blue on the robot's screen)
        const lid = mesh(new THREE.SphereGeometry(0.112, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), robot ? toyMaterial('#17324D', { rough: 0.15 }) : main);
        lid.scale.set(1.05, 1.3, 0.75);
        lid.position.y = -0.005;
        lid.rotation.x = 0.35;
        eye.add(lid);
      }
    }
    const ex = id === 'frog' ? 0.26 : 0.19;
    eye.position.set(ex * s, id === 'frog' ? 0.38 : 0.08, robot ? 0.49 : 0.44);
    if (id === 'frog') {
      if (!made) {
        const bump = mesh(sphere(0.17), main);
        bump.position.set(ex * s, 0.34, 0.26);
        head.add(bump);
      }
      eye.position.z = 0.4;
    }
    if (id === 'panda' && made) eye.position.z = 0.47;
    head.add(eye);
    eyes.push(eye);
    eyeX = Math.abs(eye.position.x); eyeY = eye.position.y; eyeZ = eye.position.z;
    if (!robot && (made || id !== 'penguin')) {
      const c = mesh(sphere(0.07), cheek);
      c.scale.set(1.35, 0.8, 0.4);
      c.position.set(0.33 * s, -0.12, made ? 0.375 : 0.36);
      head.add(c);
      if (look.freckles) {
        const fm = toyMaterial('#B0703F', { rough: 0.8 });
        for (const [fx, fy] of [[0.25, -0.02], [0.31, 0.0], [0.28, -0.07]]) {
          const f = mesh(sphere(0.017, 8), fm);
          f.position.set(fx * s, fy, 0.43);
          head.add(f);
        }
      }
    }
    if (id === 'panda' && !made) {
      const patch = mesh(sphere(0.13), dark);
      patch.scale.set(0.9, 1.15, 0.4);
      patch.position.set(0.19 * s, 0.07, 0.4);
      patch.rotation.z = 0.4 * s;
      head.add(patch);
      eye.position.z = 0.47;
      const ball = eye.children[0] as THREE.Mesh;
      if (ball.geometry.type === 'SphereGeometry') { ball.material = white; ball.scale.multiplyScalar(0.7); } else ball.material = white;
    }
  }

  // Ears and toppers
  if (!made) for (const s of [-1, 1]) {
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
  if (!made && def.ears === 'mane') {
    const mane = mesh(new THREE.TorusGeometry(0.47, 0.17, 18, 40), accent);
    mane.position.z = -0.08;
    head.add(mane);
    for (const s of [-1, 1]) {
      const ear = mesh(sphere(0.12), main);
      ear.position.set(0.33 * s, 0.42, 0.02);
      head.add(ear);
    }
  }
  if (!made && def.ears === 'horn') {
    const horn = mesh(new THREE.ConeGeometry(0.08, 0.38, 20), toyMaterial('#FFD84D'));
    horn.position.set(0, 0.56, 0.2); horn.rotation.x = 0.3;
    head.add(horn);
    const mane = mesh(capsule(0.09, 0.4), accent);
    mane.position.set(0, 0.32, -0.38); mane.rotation.x = 0.9;
    head.add(mane);
  }
  if (!made && def.ears === 'antenna') {
    const stalk = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 12), dark);
    stalk.position.y = 0.52;
    head.add(stalk);
    const bulb = mesh(sphere(0.09), toyMaterial(def.accent, { emissive: '#B8860B' }));
    bulb.position.y = 0.7;
    head.add(bulb);
  }
  if (!made && id === 'tiger') {
    for (const [x, y, r] of [[0, 0.44, 0], [-0.16, 0.4, 0.4], [0.16, 0.4, -0.4]]) {
      const stripe = mesh(capsule(0.03, 0.12), dark);
      stripe.position.set(x, y, 0.22); stripe.rotation.z = r; stripe.rotation.x = -0.6;
      head.add(stripe);
    }
  }
  if (!made && id === 'octopus') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leg = mesh(capsule(0.08, 0.22), main);
      leg.position.set(Math.cos(a) * 0.28, 0.16, Math.sin(a) * 0.28);
      leg.rotation.z = Math.cos(a) * 0.5; leg.rotation.x = -Math.sin(a) * 0.5;
      body.add(leg);
    }
  }
  if (!made && id === 'dragon') {
    const tail = mesh(new THREE.ConeGeometry(0.14, 0.6, 20), main);
    tail.position.set(0, 0.42, -0.4); tail.rotation.x = -1.9;
    body.add(tail);
  }
  if (!made && id === 'penguin') {
    const face = mesh(sphere(0.38), white);
    face.scale.set(1.05, 0.85, 0.5);
    face.position.set(0, -0.04, 0.27);
    head.add(face);
  }

  // The mouth, in the chosen style
  {
    const noMuzzle = id === 'octopus' || id === 'frog';
    const mouth = new THREE.Group();
    if (robot) mouth.position.set(0, -0.06, 0.49);
    else { mouth.position.set(0, noMuzzle ? -0.1 : -0.2, noMuzzle ? 0.48 : 0.56); if (!noMuzzle) mouth.rotation.x = -0.35; }
    const ink = robot ? toyMaterial('#7DF9FF', { emissive: '#2BC6D9' }) : dark;
    const k = robot ? 1.5 : 1;
    const arc = (r: number, x = 0) => { const a = mesh(new THREE.TorusGeometry(r * k, 0.02 * (robot ? 1.25 : 1), 8, 20, Math.PI), ink); a.rotation.z = Math.PI; a.position.x = x; mouth.add(a); return a; };
    switch (look.mouth) {
      case 'grin': {
        const open = mesh(new THREE.CircleGeometry(0.1 * k, 20, Math.PI, Math.PI), robot ? ink : toyMaterial('#5A1E2B', { rough: 0.6 }));
        open.position.z = 0.012;
        mouth.add(open);
        if (!robot) {
          const teeth = mesh(new THREE.BoxGeometry(0.13, 0.03, 0.01), white);
          teeth.position.set(0, -0.016, 0.02);
          mouth.add(teeth);
          const tongue = mesh(sphere(0.045, 12), toyMaterial('#FF7FA0', { rough: 0.6 }));
          tongue.scale.set(1.2, 0.6, 0.3);
          tongue.position.set(0, -0.07, 0.016);
          mouth.add(tongue);
        }
        break;
      }
      case 'ooh': {
        const o = mesh(new THREE.TorusGeometry(0.04 * k, 0.018 * k, 8, 20), ink);
        o.position.y = -0.03;
        mouth.add(o);
        break;
      }
      case 'tongue': {
        arc(0.075);
        const tongue = mesh(capsule(0.035, 0.03), toyMaterial('#FF7FA0', { rough: 0.6 }));
        tongue.scale.set(1.1, 1, 0.5);
        tongue.position.set(0.02, -0.09, 0.02);
        mouth.add(tongue);
        break;
      }
      case 'cat':
        arc(0.042, -0.042); arc(0.042, 0.042);
        break;
      default:
        arc(robot ? 0.08 : 0.075);
    }
    head.add(mouth);
  }
  // Ear insides, in the accent colour
  if (made) { /* the ears have their insides already */ } else if (def.ears === 'pointy' || def.ears === 'long' || (def.ears === 'round' && id !== 'panda')) {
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
  if (made) {
    if (made.tail) tail.add(...part('tail'));
  } else if (id === 'fox') {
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
  if (!made && id === 'unicorn') {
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
  if (!made && id === 'dragon') {
    for (let i = 0; i < 3; i++) { const sp = mesh(new THREE.ConeGeometry(0.07, 0.16, 10), accent); sp.position.set(0, 1.0 - i * 0.18, -0.33 + i * 0.02); sp.rotation.x = -0.5; body.add(sp); }
    for (const s of [-1, 1]) {
      const wing = mesh(new THREE.ConeGeometry(0.2, 0.42, 3), accent);
      wing.scale.set(1, 1, 0.25); wing.position.set(0.3 * s, 0.98, -0.3); wing.rotation.set(0.3, 0, -1.1 * s);
      body.add(wing);
    }
  }
  const chestBits: THREE.Object3D[] = [];
  if (id === 'robot') {
    for (const s of [-1, 1]) { if (made) break; const bolt = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 12), gold); bolt.rotation.z = Math.PI / 2; bolt.position.set(0.56 * s, 0, 0); head.add(bolt); }
    const panel = mesh(new RoundedBoxGeometry(0.36, 0.24, 0.06, 3, 0.04), toyMaterial('#17324D', { rough: 0.2 }));
    panel.position.set(0, 0.72, 0.3); body.add(panel); chestBits.push(panel);
    for (let i = 0; i < 3; i++) { const led = mesh(sphere(0.035, 12), toyMaterial(['#F2729B', '#FFD84D', '#7BC74D'][i], { emissive: ['#A0294F', '#8A6A00', '#2E7A12'][i] })); led.position.set(-0.1 + i * 0.1, 0.72, 0.34); body.add(led); chestBits.push(led); }
  }
  void gold;

  // Clothes, in the chosen colours (see outfits3d.ts)
  const anatomy: Anatomy = { id, robot, body, head, torso, belly: robot ? null : belly, arms, hands, feet, footMeshes, chestBits, eye: { x: eyeX, y: eyeY, z: eyeZ }, label };
  const dressed = dressUp(anatomy, look);
  if (made) {
    // A big tail goes under a cape, not through it, and trails low behind anything else worn on the back
    tail.visible = wears !== 'cape';
    if (wears === 'backpack' || wears === 'wings' || wears === 'jetpack') tail.rotation.x = -0.75;
  }

  // Soft blob shadow helps it sit on any floor.
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.18, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.005;
  g.add(blob);

  let nextBlink = 2;
  let nextLook = 3, lookTo = 0, gaze = 0;
  let walk = 0, phase = 0;
  /** The special move: seconds since it started (or -1). */
  let moveT = -1;
  const MOVE_LEN = 1.8;
  const mood: MoodId = look.mood;
  let nextFidget = 2.5 + Math.random() * 2;
  let fidget = -1;
  const lift = dressed.lift;
  const av: Avatar = {
    group: g,
    speed: 0,
    parts: { head, hands, suit: [torso, ...arms] },
    get moving() { return moveT >= 0; },
    move() { moveT = 0; },
    update(dt, t) {
      walk += (Math.min(1, Math.max(0, av.speed)) - walk) * Math.min(1, dt * 8);
      phase += dt * (4 + walk * 8);
      const still = 1 - walk;
      // Each personality breathes at its own pace
      const pace = mood === 'chilled' ? 1.5 : mood === 'sporty' ? 4 : mood === 'bouncy' ? 3 : 2.4;
      const bob = Math.sin(t * pace) * still;
      // Breathing when still, a bouncy squash when walking
      const step = Math.abs(Math.sin(phase));
      let y = lift + Math.max(0, bob) * (mood === 'sporty' ? 0.06 : 0.03) + step * walk * 0.05;
      const sq = bob * 0.015 + (step - 0.5) * walk * 0.04;
      body.scale.set(1 + sq, 1 - sq, 1 + sq);
      body.rotation.set(walk * 0.12, 0, 0);
      // Legs and arms swing opposite each other
      const sw = Math.sin(phase) * walk;
      feet[0].rotation.set(sw * 0.7, 0, 0); feet[1].rotation.set(-sw * 0.7, 0, 0);
      hands[0].rotation.set(-sw * 0.9, 0, 0); hands[1].rotation.set(sw * 0.9, 0, 0);
      // How each personality stands about
      const idleArm = Math.sin(t * 1.8) * 0.06 * still;
      hands[0].rotation.z = -idleArm; hands[1].rotation.z = idleArm;
      if (mood === 'brave') { hands[0].rotation.z -= 0.45 * still; hands[1].rotation.z += 0.45 * still; hands[0].rotation.x += 0.5 * still; hands[1].rotation.x += 0.5 * still; }
      if (mood === 'cheeky') body.rotation.z = Math.sin(t * 3.2) * 0.06 * still;
      if (mood === 'chilled') { body.rotation.z = Math.sin(t * 0.9) * 0.05 * still; }
      if (mood === 'dancer') { feet[1].rotation.x += Math.max(0, Math.sin(t * 6)) * 0.35 * still; body.rotation.z = Math.sin(t * 3) * 0.07 * still; }
      // Now and then a little fidget: a hop, a wink, a stretch
      if (t > nextFidget && fidget < 0 && walk < 0.2) { fidget = 0; nextFidget = t + 3 + Math.random() * 4; }
      if (fidget >= 0) {
        fidget += dt;
        const k = Math.min(1, fidget / 0.5), arc = Math.sin(k * Math.PI);
        if (mood === 'bouncy') y += arc * 0.22;
        else if (mood === 'sporty') { hands[0].rotation.z -= arc * 2.2; hands[1].rotation.z += arc * 2.2; }
        else if (mood === 'brave') body.scale.y *= 1 + arc * 0.05;
        else if (mood === 'cheeky' && eyes[1]) eyes[1].scale.y = 1 - arc * 0.9;
        else if (mood === 'dancer') body.rotation.y = arc * 0.6;
        if (k >= 1) fidget = -1;
      }
      tail.rotation.y = Math.sin(t * 3 + phase) * (0.25 + walk * 0.3);
      // Now and then, look around
      if (t > nextLook) { lookTo = walk > 0.3 ? 0 : (Math.random() - 0.5) * 0.9; nextLook = t + 2.5 + Math.random() * 3; }
      gaze += (lookTo * still - gaze) * Math.min(1, dt * 3);
      head.rotation.y = gaze;
      head.rotation.z = Math.sin(t * 1.3) * 0.05 + Math.sin(phase) * walk * 0.05 + (mood === 'chilled' ? 0.08 * still : 0);
      // The special move
      if (moveT >= 0) {
        moveT += dt;
        const k = Math.min(1, moveT / MOVE_LEN);
        const s = Math.sin(k * Math.PI);
        switch (mood) {
          case 'bouncy': {
            const j = Math.sin(Math.min(1, k / 0.6) * Math.PI);
            y += j * 0.9; body.rotation.y = Math.min(1, k / 0.6) * Math.PI * 2;
            hands[0].rotation.z -= j * 2.4; hands[1].rotation.z += j * 2.4;
            break;
          }
          case 'chilled':
            body.rotation.x = -0.18 * s; body.rotation.y = k * Math.PI * 2;
            hands[0].rotation.x = -1.2 * s; hands[1].rotation.x = -1.2 * s; hands[0].rotation.z -= 0.8 * s; hands[1].rotation.z += 0.8 * s;
            break;
          case 'cheeky':
            body.rotation.z = Math.sin(moveT * 22) * 0.22 * s; head.rotation.y = Math.sin(moveT * 16) * 0.4 * s;
            y += Math.abs(Math.sin(moveT * 11)) * 0.08 * s;
            if (eyes[1]) eyes[1].scale.y = 1 - 0.9 * s;
            break;
          case 'dancer':
            body.rotation.z = Math.sin(moveT * 9) * 0.25 * s; body.rotation.y = Math.sin(moveT * 4.5) * 0.8;
            hands[0].rotation.z -= (2.2 + Math.sin(moveT * 9) * 0.5) * s; hands[1].rotation.z += (2.2 - Math.sin(moveT * 9) * 0.5) * s;
            feet[0].rotation.x = Math.sin(moveT * 9) * 0.5 * s; feet[1].rotation.x = -Math.sin(moveT * 9) * 0.5 * s;
            y += Math.abs(Math.sin(moveT * 9)) * 0.1 * s;
            break;
          case 'brave': {
            const j = Math.sin(Math.min(1, k / 0.45) * Math.PI);
            y += j * 0.55;
            hands[1].rotation.x = -2.9 * s; hands[1].rotation.z = 0.2;
            hands[0].rotation.z -= 0.5 * s;
            body.scale.y *= 1 + 0.06 * s;
            break;
          }
          case 'sporty': {
            const n = Math.abs(Math.sin(k * Math.PI * 2));
            y += n * 0.35;
            hands[0].rotation.z -= n * 2.5; hands[1].rotation.z += n * 2.5;
            feet[0].rotation.z = -n * 0.35; feet[1].rotation.z = n * 0.35;
            break;
          }
        }
        if (k >= 1) moveT = -1;
      }
      body.position.y = y;
      dressed.update(dt, t, walk, moveT >= 0);
      const blinking = t > nextBlink && t < nextBlink + 0.12;
      if (t > nextBlink + 0.12) nextBlink = t + 2 + Math.random() * 3;
      if (!(mood === 'cheeky' && (fidget >= 0 || moveT >= 0))) eyes.forEach((e) => (e.scale.y = blinking ? 0.1 : 1));
    },
  };
  return av;
}
