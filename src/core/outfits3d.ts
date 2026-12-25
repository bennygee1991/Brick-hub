/**
 * Clothes on the 3D characters (core/avatar3d.ts). Each piece is a few
 * rounded toy shapes, fitted to every animal: hats sit on the head (higher on
 * the lion's mane, wider on the robot's square head), tops repaint the body
 * and add their details, shoes cover the feet, glasses sit on the eyes.
 *
 * Small on purpose: a whole outfit is a few dozen shapes and no pictures
 * (except the letter on a football shirt), so other children's characters
 * cost little to show.
 */
import * as THREE from 'three';
import { PAL } from './palette';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mesh, toyMaterial } from './engine';
import type { Look } from './look';
import type { AnimalId } from './types';

/** The parts of a character that clothes attach to. */
export interface Anatomy {
  id: AnimalId;
  robot: boolean;
  body: THREE.Group;
  head: THREE.Group;
  torso: THREE.Mesh;
  belly: THREE.Mesh | null;
  arms: THREE.Mesh[];
  hands: THREE.Object3D[];
  feet: THREE.Object3D[];
  footMeshes: THREE.Mesh[];
  /** The robot's chest panel and lights (hidden under a top). */
  chestBits: THREE.Object3D[];
  /** Where the right eye sits on the head (x is the distance from the middle). */
  eye: { x: number; y: number; z: number };
  /** The player's name (its first letter goes on a football shirt). */
  label?: string;
}

export interface Dressed {
  /** How far the character stands off the ground (roller skates). */
  lift: number;
  update(dt: number, t: number, walk: number, moving: boolean): void;
}

const sphere = (r: number, seg = 20) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7));
const capsule = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 6, 14);
const dome = (r: number) => new THREE.SphereGeometry(r, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);
const disc = (r: number, h: number, seg = 28) => new THREE.CylinderGeometry(r, r, h, seg);
const lighter = (c: string, k = 0.35) => `#${new THREE.Color(c).lerp(new THREE.Color('#FFFFFF'), k).getHexString()}`;
const darker = (c: string, k = 0.3) => `#${new THREE.Color(c).lerp(new THREE.Color('#1B1E2B'), k).getHexString()}`;

function starShape(r: number, inner = 0.45): THREE.Shape {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * inner : r;
    if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  return s;
}
const star = (r: number, depth: number) => {
  const g = new THREE.ExtrudeGeometry(starShape(r), { depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: r * 0.08, bevelSegments: 2 });
  g.translate(0, 0, -depth / 2);
  return g;
};

/** A football shirt's letter, drawn once per letter and colour. */
const letters = new Map<string, THREE.Texture>();
function letterTexture(ch: string, ink: string): THREE.Texture {
  const key = `${ch}|${ink}`;
  let t = letters.get(key);
  if (t) return t;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  if (x) {
    x.fillStyle = ink;
    x.font = 'bold 50px system-ui, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(ch, 32, 35);
  }
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  letters.set(key, t);
  return t;
}

export function dressUp(a: Anatomy, look: Look): Dressed {
  const ticks: ((dt: number, t: number, walk: number, moving: boolean) => void)[] = [];
  let lift = 0;
  const robot = a.robot;
  // The body's front and the neck, for details on tops
  const front = robot ? 0.31 : 0.36;
  const neck = robot ? 1.08 : 1.0;

  // ---------------------------------------------------------------- tops
  if (look.top) {
    const c = look.top.c, id = look.top.id;
    const cloth = id === 'knight' ? new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, metalness: 0.65 }) : toyMaterial(c, { rough: 0.6 });
    a.torso.material = cloth;
    if (a.belly) a.belly.visible = false;
    for (const b of a.chestBits) b.visible = false;
    const longSleeves = ['stripes', 'hoodie', 'raincoat', 'labcoat', 'hero', 'spacesuit', 'knight'].includes(id);
    if (longSleeves) for (const arm of a.arms) arm.material = cloth;
    else for (const [i, hand] of a.hands.entries()) {
      // Short sleeves: a cap over each shoulder
      const cap = mesh(sphere(0.115), cloth);
      cap.scale.set(1, 0.85, 1);
      cap.position.set(0.02 * (i ? 1 : -1), -0.02, 0.02);
      hand.add(cap);
    }
    const add = (m: THREE.Object3D) => { a.body.add(m); return m; };
    /** A band round the body (a ring on round bodies, a frame on the robot's box). */
    const band = (y: number, colour: string | THREE.Material, thick = 0.035) => {
      const mat = typeof colour === 'string' ? toyMaterial(colour, { rough: 0.6 }) : colour;
      if (robot) {
        const r = mesh(new RoundedBoxGeometry(0.84, thick * 2, 0.64, 2, thick * 0.9), mat);
        r.position.y = y; return add(r);
      }
      const r = mesh(new THREE.TorusGeometry(0.368, thick, 8, 32), mat);
      r.rotation.x = Math.PI / 2; r.position.y = y; return add(r);
    };
    const collar = (colour: string) => {
      const r = mesh(new THREE.TorusGeometry(robot ? 0.3 : 0.27, 0.045, 8, 28), toyMaterial(colour, { rough: 0.6 }));
      r.rotation.x = Math.PI / 2; r.position.y = neck; add(r);
    };
    const onFront = (m: THREE.Mesh, x: number, y: number, z = 0) => { m.position.set(x, y, front + z); return add(m); };
    switch (id) {
      case 'tshirt': collar(lighter(c, 0.5)); break;
      case 'stripes': for (const y of [0.62, 0.74, 0.86]) band(y, '#FFFFFF', 0.032); collar('#FFFFFF'); break;
      case 'raincoat': {
        collar(darker(c, 0.15));
        const tog = toyMaterial('#8A5A3B', { rough: 0.5 });
        for (const y of [0.58, 0.74, 0.9]) { const t = mesh(capsule(0.022, 0.07), tog); t.rotation.z = Math.PI / 2; onFront(t, 0, y, 0.02); }
        break;
      }
      case 'hoodie': {
        const hood = mesh(new THREE.TorusGeometry(0.27, 0.1, 10, 24), cloth);
        hood.position.set(0, neck + 0.12, -0.2); hood.rotation.x = 1.15;
        add(hood);
        const pocket = mesh(new RoundedBoxGeometry(0.36, 0.15, 0.06, 2, 0.03), toyMaterial(darker(c, 0.12), { rough: 0.6 }));
        onFront(pocket, 0, 0.58, -0.01);
        for (const s of [-1, 1]) { const st = mesh(capsule(0.014, 0.12), toyMaterial('#FFFFFF')); onFront(st, 0.07 * s, 0.9, -0.02); }
        break;
      }
      case 'jersey': {
        collar('#FFFFFF');
        const ch = (a.label?.trim()[0] ?? '1').toUpperCase();
        const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshStandardMaterial({ map: letterTexture(ch, '#FFFFFF'), transparent: true, roughness: 0.6 }));
        onFront(plate as THREE.Mesh, 0, 0.76, robot ? 0.012 : 0.006);
        for (const s of [-1, 1]) { const st = mesh(capsule(0.02, 0.36), toyMaterial('#FFFFFF')); st.position.set(0.355 * s * (robot ? 1.12 : 1), 0.72, 0); add(st); }
        break;
      }
      case 'dungarees': {
        // A white top underneath, with a denim bib and straps over it
        a.torso.material = toyMaterial('#F4F1EA', { rough: 0.6 });
        for (const arm of a.arms) arm.material = a.arms[0].material;
        band(0.5, cloth, 0.09);
        const bib = mesh(new RoundedBoxGeometry(0.38, 0.32, 0.06, 2, 0.03), cloth);
        onFront(bib, 0, 0.72, -0.02);
        const gold = toyMaterial('#FFD84D', { rough: 0.3 });
        for (const s of [-1, 1]) {
          const strap = mesh(new RoundedBoxGeometry(0.07, 0.06, 0.74, 2, 0.02), cloth);
          strap.position.set(0.15 * s, neck - 0.04, robot ? 0 : -0.02); add(strap);
          const btn = mesh(sphere(0.03, 10), gold); onFront(btn, 0.15 * s, 0.86, 0.02);
        }
        break;
      }
      case 'tutu': {
        const frill = mesh(new THREE.TorusGeometry(0.42, 0.13, 8, 28), toyMaterial(lighter(c, 0.25), { rough: 0.8 }));
        frill.rotation.x = Math.PI / 2; frill.scale.z = 0.45; frill.position.y = 0.48;
        add(frill);
        collar(lighter(c, 0.4));
        break;
      }
      case 'labcoat': {
        const tails = mesh(new THREE.CylinderGeometry(0.38, 0.45, 0.24, 24, 1, true), cloth);
        (tails.material as THREE.Material) = toyMaterial(c, { rough: 0.6 }); (tails.material as THREE.Material).side = THREE.DoubleSide;
        tails.position.y = 0.36; add(tails);
        collar('#E6E9EE');
        const pocket = mesh(new RoundedBoxGeometry(0.12, 0.1, 0.04, 2, 0.015), toyMaterial('#E6E9EE'));
        onFront(pocket, 0.14, 0.84);
        const pen = mesh(capsule(0.015, 0.08), toyMaterial('#3BA7E8'));
        onFront(pen, 0.1, 0.9, 0.02);
        break;
      }
      case 'hero': {
        const emblem = mesh(star(0.12, 0.03), toyMaterial('#FFD84D', { rough: 0.3 }));
        onFront(emblem, 0, 0.82, 0.01);
        band(0.52, '#FFD84D', 0.04);
        break;
      }
      case 'knight': {
        for (const [i, hand] of a.hands.entries()) {
          const pad = mesh(dome(0.15), cloth);
          pad.position.set(0.02 * (i ? 1 : -1), 0.02, 0.02);
          hand.add(pad);
        }
        const shield = new THREE.Shape();
        shield.moveTo(-0.11, 0.1); shield.lineTo(0.11, 0.1); shield.lineTo(0.11, -0.01); shield.quadraticCurveTo(0.1, -0.1, 0, -0.15); shield.quadraticCurveTo(-0.1, -0.1, -0.11, -0.01); shield.closePath();
        const sh = mesh(new THREE.ExtrudeGeometry(shield, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 }), toyMaterial('#3BA7E8', { rough: 0.4 }));
        onFront(sh, 0, 0.8, -0.01);
        const st = mesh(star(0.06, 0.02), toyMaterial('#FFD84D', { rough: 0.3 }));
        onFront(st, 0, 0.8, 0.04);
        break;
      }
      case 'spacesuit': {
        const panel = mesh(new RoundedBoxGeometry(0.3, 0.2, 0.06, 2, 0.03), toyMaterial('#2F3B52', { rough: 0.3 }));
        onFront(panel, 0, 0.78, -0.01);
        ['#E5484D', '#FFD84D', '#7BC74D'].forEach((lc, i) => { const l = mesh(sphere(0.025, 10), toyMaterial(lc, { emissive: lc })); onFront(l, -0.08 + i * 0.08, 0.78, 0.03); });
        band(0.52, '#94A3B8', 0.045);
        collar('#94A3B8');
        break;
      }
    }
  }

  // ---------------------------------------------------------------- shoes
  if (look.shoes) {
    const c = look.shoes.c, id = look.shoes.id;
    const leather = toyMaterial(c, { rough: id === 'wellies' ? 0.25 : 0.55 });
    const sole = toyMaterial(id === 'boots' ? '#3A2A20' : id === 'trainers' ? '#FFFFFF' : '#F4F1EA', { rough: 0.7 });
    for (const [i, foot] of a.footMeshes.entries()) {
      const pivot = a.feet[i];
      foot.material = leather;
      foot.scale.multiplyScalar(1.08);
      const base = mesh(disc(0.165, 0.05, 20), id === 'trainers' && c === '#FFFFFF' ? toyMaterial('#3BA7E8', { rough: 0.7 }) : sole);
      base.scale.z = 1.4; base.position.set(0, -0.265, foot.position.z + 0.01);
      pivot.add(base);
      if (id === 'trainers') {
        for (const z of [0.05, 0.12]) { const lace = mesh(capsule(0.012, 0.08), toyMaterial('#FFFFFF')); lace.rotation.z = Math.PI / 2; lace.position.set(0, -0.12, z); pivot.add(lace); }
      }
      if (id === 'wellies' || id === 'boots') {
        const shaft = mesh(new THREE.CylinderGeometry(0.13, 0.14, id === 'wellies' ? 0.24 : 0.16, 18), leather);
        shaft.position.set(0, id === 'wellies' ? -0.06 : -0.1, -0.02);
        pivot.add(shaft);
        const top = mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 20), id === 'boots' ? toyMaterial('#F4E3C1', { rough: 0.8 }) : leather);
        top.rotation.x = Math.PI / 2; top.position.set(0, id === 'wellies' ? 0.06 : -0.02, -0.02);
        pivot.add(top);
      }
      if (id === 'skates') {
        const wheel = toyMaterial('#FFD84D', { rough: 0.4 });
        for (const z of [-0.1, 0.14]) {
          const w = mesh(disc(0.05, 0.14, 14), wheel);
          w.rotation.z = Math.PI / 2; w.position.set(0, -0.32, z);
          pivot.add(w);
        }
        lift = 0.07;
      }
    }
  }

  // ---------------------------------------------------------------- hats
  if (look.hat) {
    const c = look.hat.c, id = look.hat.id;
    const hat = new THREE.Group();
    // Made for a round head; moved up over the lion's mane, widened for the robot
    if (a.id === 'lion') { hat.position.y = 0.13; hat.scale.setScalar(1.12); }
    // Hats with a brim or a fold sit just above the eyes, not over them
    const low = ['cap', 'beanie', 'hardhat', 'levercap', 'cabcap'].includes(id), level = ['headphones', 'helmet'].includes(id);
    if (low) hat.position.y += 0.1;
    // On a frog they perch on top of its eyes; on the robot, on its flat head
    if (a.id === 'frog') { hat.position.set(0, low ? 0.38 : level ? 0.12 : 0.21, low ? -0.06 : 0); hat.scale.setScalar(low ? 0.95 : 1.05); }
    if (robot) { hat.position.y = level ? -0.06 : low ? 0.24 : id === 'crown' || id === 'tophat' ? 0.02 : 0.12; hat.scale.set(1.15, 1, 1.08); }
    // These sit on the fur itself, whatever the animal
    if ((id === 'crown' || id === 'bow') && (a.id === 'frog' || a.id === 'lion' || robot)) { hat.position.set(0, 0.02, 0); if (!robot) hat.scale.setScalar(1); }
    a.head.add(hat);
    const felt = toyMaterial(c, { rough: 0.6 });
    const put = (m: THREE.Object3D, x: number, y: number, z: number) => { m.position.set(x, y, z); hat.add(m); return m; };
    const capDome = (mat: THREE.Material, sy = 0.78) => { const d = mesh(dome(0.5), mat); d.scale.set(1.13, sy, 1.05); return put(d, 0, 0.12, 0); };
    switch (id) {
      case 'cap': {
        capDome(felt);
        const brim = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 24, 1, false, -Math.PI / 2, Math.PI), felt);
        brim.scale.z = 1.3; put(brim, 0, 0.16, 0.3).rotation.x = 0.16;
        put(mesh(sphere(0.045, 10), felt), 0, 0.52, 0);
        break;
      }
      // A railway cap: soft top, dark band, short peak and a brass badge
      case 'levercap': case 'cabcap': {
        const top = put(mesh(sphere(0.62, 20), felt), 0, 0.42, 0); top.scale.set(1, 0.42, 1);
        const navy = toyMaterial(PAL.navy, { rough: 0.6 });
        put(mesh(new THREE.CylinderGeometry(0.55, 0.57, 0.16, 28), navy), 0, 0.24, 0);
        const peak = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.035, 24, 1, false, -Math.PI / 2, Math.PI), navy);
        peak.scale.z = 0.85; put(peak, 0, 0.18, 0.4).rotation.x = 0.28;
        const badge = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 18), toyMaterial(PAL.yellow, { rough: 0.3 }));
        put(badge, 0, id === 'cabcap' ? 0.4 : 0.26, id === 'cabcap' ? 0.58 : 0.57).rotation.x = Math.PI / 2;
        break;
      }
      case 'beanie': {
        capDome(felt, 0.92);
        const fold = mesh(new THREE.TorusGeometry(0.55, 0.065, 8, 32), toyMaterial(lighter(c, 0.3), { rough: 0.7 }));
        fold.rotation.x = Math.PI / 2; put(fold, 0, 0.15, 0);
        put(mesh(sphere(0.11, 14), toyMaterial('#FFFFFF', { rough: 0.9 })), 0, 0.6, 0);
        break;
      }
      case 'bow': {
        const g = new THREE.Group();
        for (const s of [-1, 1]) { const loop = mesh(sphere(0.1, 14), felt); loop.scale.set(1.2, 0.75, 0.45); loop.position.x = 0.11 * s; g.add(loop); }
        g.add(mesh(sphere(0.05, 10), toyMaterial(darker(c, 0.15))));
        g.rotation.z = -0.5;
        put(g, 0.27, 0.4, 0.12);
        break;
      }
      case 'sunhat': {
        put(mesh(disc(0.85, 0.03, 36), felt), 0, 0.3, 0).rotation.x = -0.08;
        const crown = mesh(dome(0.42), felt); crown.scale.y = 0.75; put(crown, 0, 0.3, 0);
        const ribbon = mesh(new THREE.TorusGeometry(0.42, 0.03, 8, 28), toyMaterial('#FFFFFF'));
        ribbon.rotation.x = Math.PI / 2; put(ribbon, 0, 0.34, 0);
        const flower = mesh(sphere(0.07, 12), toyMaterial('#F2729B')); put(flower, 0.36, 0.38, 0.18);
        break;
      }
      case 'hardhat': {
        capDome(felt, 0.82);
        const ridge = mesh(new THREE.TorusGeometry(0.4, 0.035, 8, 24, Math.PI), felt);
        ridge.rotation.y = Math.PI / 2; put(ridge, 0, 0.12, 0);
        const brim = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.03, 28), felt);
        brim.scale.set(1, 1, 1.05); put(brim, 0, 0.13, 0.03);
        break;
      }
      case 'chef': {
        const white = toyMaterial('#FFFFFF', { rough: 0.85 });
        put(mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.22, 24), white), 0, 0.36, 0);
        for (const [x, z, r] of [[0, 0, 0.26], [0.2, 0.08, 0.2], [-0.2, 0.08, 0.2], [0.12, -0.16, 0.2], [-0.12, -0.16, 0.2]]) put(mesh(sphere(r, 16), white), x, 0.6, z);
        break;
      }
      case 'museumhat': case 'museumhat2': case 'museumhat3': {
        // An explorer's hat in museum teal, with a star on the front and a band for how far they've got
        const tier = Number(id.slice(9) || 1);
        put(mesh(disc(0.74, 0.035, 32), felt), 0, 0.3, 0);
        put(mesh(new THREE.CylinderGeometry(0.33, 0.4, 0.28, 24), felt), 0, 0.45, 0);
        put(mesh(dome(0.33), felt), 0, 0.59, 0).scale.y = 0.45;
        put(mesh(new THREE.CylinderGeometry(0.4, 0.41, 0.09, 24, 1, true), toyMaterial([PAL.oak, PAL.silver, PAL.yellow][tier - 1], { rough: 0.35 })), 0, 0.365, 0);
        put(mesh(star(0.11, 0.03), toyMaterial(PAL.yellow, { rough: 0.35 })), 0, 0.47, 0.36).rotation.x = -0.2;
        break;
      }
      case 'explorer': {
        put(mesh(disc(0.72, 0.03, 32), felt), 0, 0.3, 0);
        const crown = mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.26, 24), felt); put(crown, 0, 0.44, 0);
        put(mesh(dome(0.34), felt), 0, 0.57, 0).scale.y = 0.4;
        const band = mesh(new THREE.CylinderGeometry(0.405, 0.405, 0.06, 24, 1, true), toyMaterial('#6B4A2E'));
        put(band, 0, 0.35, 0);
        break;
      }
      case 'headphones': {
        const arch = mesh(new THREE.TorusGeometry(0.56, 0.035, 8, 28, Math.PI), felt); put(arch, 0, 0.02, 0);
        for (const s of [-1, 1]) {
          const cup = mesh(disc(0.15, 0.11, 20), felt); cup.rotation.z = Math.PI / 2; put(cup, 0.56 * s, 0.02, 0);
          const pad = mesh(disc(0.12, 0.05, 18), toyMaterial('#2F3B52', { rough: 0.8 })); pad.rotation.z = Math.PI / 2; put(pad, 0.5 * s, 0.02, 0);
        }
        break;
      }
      case 'flowers': {
        const leaf = mesh(new THREE.TorusGeometry(0.47, 0.03, 6, 32), toyMaterial('#4E9A2A'));
        leaf.rotation.x = Math.PI / 2 - 0.25; put(leaf, 0, 0.3, -0.05);
        const cols = [c, '#FFFFFF', '#FFD84D', lighter(c, 0.3)];
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const f = mesh(sphere(0.085, 12), toyMaterial(cols[i % cols.length], { rough: 0.6 }));
          f.scale.y = 0.7;
          put(f, Math.cos(ang) * 0.47, 0.3 + Math.sin(ang) * 0.47 * Math.sin(0.25), -0.05 + Math.sin(ang) * 0.47 * Math.cos(0.25));
        }
        break;
      }
      case 'tophat': {
        put(mesh(disc(0.55, 0.035, 32), felt), 0, 0.4, 0);
        put(mesh(new THREE.CylinderGeometry(0.31, 0.3, 0.5, 26), felt), 0, 0.66, 0);
        put(mesh(new THREE.CylinderGeometry(0.315, 0.315, 0.08, 26, 1, true), toyMaterial('#E5484D')), 0, 0.46, 0);
        break;
      }
      case 'wizard': {
        put(mesh(disc(0.72, 0.035, 32), felt), 0, 0.3, 0);
        const cone = mesh(new THREE.ConeGeometry(0.46, 1.0, 26), felt);
        cone.rotation.z = 0.12; put(cone, -0.04, 0.8, 0);
        const gold = toyMaterial('#FFD84D', { rough: 0.3, emissive: '#5A3A00' });
        for (const [x, y, z] of [[0.18, 0.55, 0.29], [-0.12, 0.82, 0.22], [0.05, 1.05, 0.12]]) { const st = mesh(star(0.05, 0.015), gold); put(st, x, y, z); }
        break;
      }
      case 'crown': {
        const gold = new THREE.MeshStandardMaterial({ color: '#FFD84D', roughness: 0.25, metalness: 0.55, side: THREE.DoubleSide });
        put(mesh(new THREE.CylinderGeometry(0.31, 0.34, 0.16, 24, 1, true), gold), 0, 0.5, 0);
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const p = mesh(new THREE.ConeGeometry(0.06, 0.14, 8), gold); put(p, Math.sin(ang) * 0.31, 0.64, Math.cos(ang) * 0.31);
          const ball = mesh(sphere(0.025, 8), gold); put(ball, Math.sin(ang) * 0.31, 0.72, Math.cos(ang) * 0.31);
        }
        const gem = (col: string, ang: number) => { const g = mesh(sphere(0.04, 10), toyMaterial(col, { rough: 0.15 })); put(g, Math.sin(ang) * 0.34, 0.5, Math.cos(ang) * 0.34); };
        gem('#E5484D', 0); gem('#3BA7E8', 0.9); gem('#7BC74D', -0.9);
        break;
      }
      case 'helmet': {
        const glass = new THREE.MeshStandardMaterial({ color: '#CFEFFF', roughness: 0.05, transparent: true, opacity: 0.28, depthWrite: false });
        const bubble = new THREE.Mesh(sphere(0.8, 28), glass);
        bubble.renderOrder = 2;
        put(bubble, 0, -0.02, 0.02);
        const ring = mesh(new THREE.TorusGeometry(0.4, 0.07, 10, 32), toyMaterial('#F4F6FA'));
        ring.rotation.x = Math.PI / 2; put(ring, 0, robot ? -0.42 : -0.47, 0);
        break;
      }
    }
  }

  // ---------------------------------------------------------------- glasses
  if (look.glasses) {
    const c = look.glasses.c, id = look.glasses.id;
    const frame = toyMaterial(c, { rough: 0.35 });
    const g = new THREE.Group();
    g.position.set(0, a.eye.y, a.eye.z + (robot ? 0.05 : 0.08));
    a.head.add(g);
    const ex = a.eye.x;
    for (const s of [-1, 1]) {
      if (id === 'stars') {
        const f = mesh(star(0.15, 0.03), frame); f.position.x = ex * s; g.add(f);
        const lens = mesh(star(0.1, 0.01), new THREE.MeshStandardMaterial({ color: '#FFE3EE', roughness: 0.1, transparent: true, opacity: 0.6 }));
        lens.position.set(ex * s, 0, 0.02); g.add(lens);
        continue;
      }
      const r = id === 'goggles' ? 0.13 : 0.12;
      const rim = mesh(new THREE.TorusGeometry(r, id === 'goggles' ? 0.04 : 0.02, 8, 24), frame);
      rim.position.x = ex * s; g.add(rim);
      if (id === 'shades' || id === 'goggles') {
        const lens = mesh(new THREE.CircleGeometry(r, 24), id === 'shades' ? toyMaterial('#1B1E2B', { rough: 0.1 }) : new THREE.MeshStandardMaterial({ color: '#9BE7FF', roughness: 0.1, transparent: true, opacity: 0.45 }));
        lens.position.set(ex * s, 0, 0.005); g.add(lens);
      }
      // Arms back to the ears
      const arm = mesh(new THREE.BoxGeometry(0.02, 0.02, 0.32), frame);
      arm.position.set((ex + r) * s, 0, -0.16); g.add(arm);
    }
    const bridge = mesh(capsule(0.015, Math.max(0.02, ex * 2 - 0.28)), frame);
    bridge.rotation.z = Math.PI / 2; g.add(bridge);
    if (id === 'goggles') {
      const strap = mesh(new THREE.TorusGeometry(0.55, 0.03, 6, 32), toyMaterial('#2F3B52'));
      strap.rotation.x = Math.PI / 2; strap.position.set(0, a.eye.y, -0.02);
      a.head.add(strap);
    }
  }

  // ---------------------------------------------------------------- extras
  if (look.extra) {
    const c = look.extra.c, id = look.extra.id;
    const cloth = toyMaterial(c, { rough: 0.6 });
    const back = robot ? -0.32 : -0.36;
    switch (id) {
      case 'scarf': {
        const ring = mesh(new THREE.TorusGeometry(0.29, 0.08, 10, 28), cloth);
        ring.rotation.x = Math.PI / 2; ring.position.y = neck; a.body.add(ring);
        const end = mesh(new RoundedBoxGeometry(0.12, 0.3, 0.05, 2, 0.02), cloth);
        end.position.set(0.14, neck - 0.18, front + 0.04); end.rotation.z = 0.15; a.body.add(end);
        const stripe = mesh(new THREE.BoxGeometry(0.125, 0.03, 0.055), toyMaterial('#FFFFFF'));
        stripe.position.set(0.155, neck - 0.28, front + 0.04); stripe.rotation.z = 0.15; a.body.add(stripe);
        break;
      }
      case 'bowtie': {
        const tie = neck - (robot ? 0.14 : 0.06);
        for (const s of [-1, 1]) {
          const wing = mesh(new THREE.ConeGeometry(0.07, 0.13, 4), cloth);
          wing.rotation.z = (Math.PI / 2) * s; wing.scale.z = 0.5; wing.position.set(0.065 * s, tie, front - 0.01);
          a.body.add(wing);
        }
        const knot = mesh(sphere(0.035, 10), cloth); knot.position.set(0, tie, front + 0.01); a.body.add(knot);
        break;
      }
      case 'backpack': {
        const bag = mesh(new RoundedBoxGeometry(0.48, 0.5, 0.24, 3, 0.08), cloth);
        bag.position.set(0, 0.76, back - 0.08); a.body.add(bag);
        const pocket = mesh(new RoundedBoxGeometry(0.32, 0.18, 0.08, 2, 0.04), toyMaterial(darker(c, 0.15)));
        pocket.position.set(0, 0.64, back - 0.2); a.body.add(pocket);
        for (const s of [-1, 1]) { const strap = mesh(new RoundedBoxGeometry(0.06, 0.42, 0.03, 2, 0.012), toyMaterial(darker(c, 0.2))); strap.position.set(0.17 * s, 0.82, front - 0.01); a.body.add(strap); }
        break;
      }
      case 'cape': {
        const cape = new THREE.Group();
        cape.position.set(0, neck + 0.02, -0.05);
        a.body.add(cape);
        const sheet = mesh(new THREE.CylinderGeometry(0.33, 0.55, 0.9, 20, 1, true, Math.PI / 2, Math.PI), toyMaterial(c, { rough: 0.6 }));
        (sheet.material as THREE.Material).side = THREE.DoubleSide;
        sheet.position.y = -0.45;
        cape.add(sheet);
        const clasp = mesh(sphere(0.045, 10), toyMaterial('#FFD84D', { rough: 0.3 }));
        clasp.position.set(0, -0.02, front + 0.02); a.body.add(clasp);
        clasp.position.y = neck - 0.02;
        ticks.push((_dt, t, walk, moving) => { cape.rotation.x = -(walk * 0.35 + (moving ? 0.3 : 0)) + Math.sin(t * 2.2) * 0.04; });
        break;
      }
      case 'wings': {
        const wingMat = new THREE.MeshStandardMaterial({ color: c, roughness: 0.2, transparent: true, opacity: 0.72 });
        const pair: THREE.Object3D[] = [];
        for (const s of [-1, 1]) {
          const w = new THREE.Group();
          w.position.set(0.06 * s, 0.86, back - 0.02);
          for (const [y, r, ang] of [[0.12, 0.26, 0.5], [-0.1, 0.18, -0.4]]) {
            const leaf = new THREE.Mesh(sphere(r, 16), wingMat);
            leaf.scale.set(1, 0.6, 0.08);
            leaf.position.set(0.22 * s, y, -0.02); leaf.rotation.z = ang * s;
            w.add(leaf);
          }
          a.body.add(w); pair.push(w);
        }
        ticks.push((_dt, t, walk, moving) => {
          const f = Math.sin(t * (moving ? 24 : 6 + walk * 10)) * (moving ? 0.5 : 0.18);
          pair[0].rotation.y = -0.4 - f; pair[1].rotation.y = 0.4 + f;
        });
        break;
      }
      case 'jetpack': {
        const metal = new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, metalness: 0.5 });
        const flames: THREE.Mesh[] = [];
        const fire = toyMaterial('#FFB347', { emissive: '#FF7A1A' });
        for (const s of [-1, 1]) {
          const can = mesh(capsule(0.1, 0.3), metal); can.position.set(0.13 * s, 0.82, back - 0.12); a.body.add(can);
          const nozzle = mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.08, 12), toyMaterial('#2F3B52'));
          nozzle.position.set(0.13 * s, 0.56, back - 0.12); a.body.add(nozzle);
          const flame = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 10), fire);
          flame.rotation.x = Math.PI; flame.position.set(0.13 * s, 0.42, back - 0.12);
          a.body.add(flame); flames.push(flame);
          const fin = mesh(new THREE.ConeGeometry(0.06, 0.14, 4), toyMaterial('#E5484D')); fin.position.set(0.13 * s, 1.08, back - 0.12); a.body.add(fin);
        }
        ticks.push((_dt, t, walk, moving) => {
          const on = moving || walk > 0.3;
          for (const f of flames) { f.visible = on; f.scale.y = 0.8 + Math.sin(t * 40 + f.position.x * 9) * 0.25 + (moving ? 0.6 : 0); }
        });
        break;
      }
    }
  }

  return { lift, update: (dt, t, walk, moving) => { for (const f of ticks) f(dt, t, walk, moving); } };
}
