/**
 * Bolt's Big Rescue models, built from rounded shapes in the "tin toy meets
 * model village" style. Robots share one body plan (as in the sketches),
 * recoloured per character.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mesh, toyMaterial } from '../../core/engine';
import { jelly, live, painted, piece, shape as madeShape, wear, whole } from './art';

export const PAL = {
  boltBlue: '#3BA7E8',
  boltGold: '#F5A524',
  meadow: '#86CC63',
  gloop: '#8B5CF6',
  cream: '#FFF8EC',
  visor: '#23324A',
  eye: '#7DD3FC',
  dark: '#2F3B52',
  lamp: '#FFD84D',
};

const rbox = (w: number, h: number, d: number, r: number, seg = 4) => new RoundedBoxGeometry(w, h, d, seg, r);
const sphere = (r: number, w = 24, h = 18) => new THREE.SphereGeometry(r, w, h);

// Shared materials (cheap to reuse, big win on draw setup)
const matCache = new Map<string, THREE.MeshStandardMaterial>();
export function mat(colour: string, rough = 0.35, emissive?: string): THREE.MeshStandardMaterial {
  const key = `${colour}|${rough}|${emissive ?? ''}`;
  let m = matCache.get(key);
  if (!m) { m = toyMaterial(colour, { rough, emissive }); matCache.set(key, m); }
  return m;
}

export interface Robot {
  group: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  arms: THREE.Object3D[];
  legs: THREE.Object3D[];
  lamp: THREE.Mesh;
  lampMat: THREE.MeshStandardMaterial;
  eyes: THREE.Object3D[];
  /** Something wearing the shell's paint. */
  shell: THREE.Mesh;
}

/** One robot body plan: chunky head with visor, small body, gold belly button, antenna lamp. */
export function robot(colour: string, scale = 1, opts: RobotOpts = {}): Robot {
  return madeRobot(colour, scale, opts) ?? codeRobot(colour, scale, opts);
}

interface RobotOpts { lampColour?: string; kind?: RobotKind; /** The simpler one, for a crowd. */ far?: boolean }
/** Who it is: Bolt, a Tinkerbot, or Granny Sprocket. In code they are all one shape in different paint. */
export type RobotKind = 'bolt' | 'bot' | 'granny';
const ROBOTS: Record<RobotKind, string> = { bolt: 'bolt_hero', bot: 'tinkerbot_base', granny: 'granny_sprocket' };

/** The Blender robot (art/blender/bolt/robots.py), with the same joints as the one in code. */
function madeRobot(colour: string, scale: number, opts: RobotOpts): Robot | null {
  const kind = opts.kind ?? 'bot';
  const m = piece(ROBOTS[kind], { accent: colour, far: opts.far });
  if (!m) return null;
  const part = (n: string) => m.part(n) as THREE.Group, group = new THREE.Group(), body = new THREE.Group(), head = part('head');
  const arms = [part('arm_l'), part('arm_r')], legs = [part('leg_l'), part('leg_r')], key = part('key');
  const lampMat = toyMaterial(opts.lampColour ?? PAL.lamp, { rough: 0.2, emissive: '#A86B3C' }), shine = mat(PAL.eye, 0.2, '#3BA7E8');
  const lamp = m.mesh('lamp'), eyes = [m.mesh('eye_l'), m.mesh('eye_r')];
  lamp.material = lampMat;
  for (const e of [...eyes, m.mesh('smile')]) { e.material = shine; e.castShadow = false; }
  const blinks = eyes.map((e) => e.parent!);
  for (const e of blinks) e.scale.y = 1.35;
  // The key is last, as robots.ts expects
  for (const o of [part('torso'), ...legs, ...arms, head, key]) body.add(o);
  m.mesh('key').onBeforeRender = () => { key.rotation.z = performance.now() / 600; };
  group.add(body);
  group.scale.setScalar(scale);
  return { group, body, head, arms, legs, lamp, lampMat, eyes: blinks, shell: m.mesh('head', 'accent') };
}

function codeRobot(colour: string, scale: number, opts: { lampColour?: string }): Robot {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const shell = mat(colour, 0.28);
  const dark = mat(PAL.dark, 0.4);

  const legs: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(0.16 * s, 0.34, 0);
    const l = mesh(rbox(0.17, 0.32, 0.2, 0.08), dark);
    l.position.y = -0.14;
    leg.add(l);
    const foot = mesh(rbox(0.22, 0.12, 0.3, 0.06), shell);
    foot.position.set(0, -0.28, 0.04);
    leg.add(foot);
    body.add(leg);
    legs.push(leg);
  }
  const torso = mesh(rbox(0.66, 0.46, 0.5, 0.17), shell);
  torso.position.y = 0.58;
  body.add(torso);
  const button = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 20), mat(PAL.boltGold, 0.25));
  button.rotation.x = Math.PI / 2;
  button.position.set(0, 0.58, 0.255);
  body.add(button);

  const arms: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(0.4 * s, 0.7, 0);
    const a = mesh(rbox(0.16, 0.34, 0.18, 0.08), shell);
    a.position.y = -0.14;
    arm.add(a);
    const hand = mesh(sphere(0.1), dark);
    hand.position.y = -0.33;
    arm.add(hand);
    body.add(arm);
    arms.push(arm);
  }

  const head = new THREE.Group();
  head.position.y = 1.08;
  body.add(head);
  const skull = mesh(rbox(0.8, 0.62, 0.62, 0.24, 5), shell);
  head.add(skull);
  const visor = mesh(rbox(0.62, 0.42, 0.08, 0.14, 4), mat(PAL.visor, 0.12));
  visor.position.z = 0.29;
  head.add(visor);
  const eyeMat = mat(PAL.eye, 0.2, '#3BA7E8');
  const eyes: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(sphere(0.065, 16, 12), eyeMat);
    e.scale.set(1, 1.35, 0.5);
    e.position.set(0.13 * s, 0.04, 0.335);
    head.add(e);
    eyes.push(e);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.018, 8, 20, Math.PI), eyeMat);
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.08, 0.335);
  head.add(smile);
  const shine = new THREE.Mesh(sphere(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.35 }));
  shine.scale.set(1.6, 0.5, 0.3);
  shine.position.set(-0.18, 0.24, 0.24);
  head.add(shine);
  const stalk = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 10), dark);
  stalk.position.y = 0.42;
  head.add(stalk);
  const lampMat = toyMaterial(opts.lampColour ?? PAL.lamp, { rough: 0.2, emissive: '#A86B3C' });
  const lamp = mesh(sphere(0.1), lampMat);
  lamp.position.y = 0.58;
  head.add(lamp);

  // Tin-toy touches: rosy cheek lights, gold ear caps, a chest light strip and a wind-up key that turns
  const cheekMat = mat('#F2729B', 0.3, '#B5523B');
  for (const sx of [-1, 1]) {
    const ch = new THREE.Mesh(sphere(0.045, 12, 8), cheekMat);
    ch.scale.set(1.3, 0.8, 0.4);
    ch.position.set(0.22 * sx, -0.06, 0.335);
    head.add(ch);
    const cap = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 18), mat(PAL.boltGold, 0.25));
    cap.rotation.z = Math.PI / 2;
    cap.position.set(0.42 * sx, 0, 0);
    head.add(cap);
    const glint = new THREE.Mesh(sphere(0.022, 8, 6), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }));
    glint.position.set(0.13 * sx + 0.025, 0.08, 0.37);
    head.add(glint);
  }
  ['#F2729B', '#FFD84D', '#7BC74D'].forEach((c, i) => {
    const led = mesh(sphere(0.035, 10, 8), mat(c, 0.2, c));
    led.position.set((i - 1) * 0.15, 0.73, 0.25);
    body.add(led);
  });
  const key = new THREE.Group();
  key.position.set(0, 0.6, -0.27);
  const shaft = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 10), mat(PAL.boltGold, 0.25));
  shaft.rotation.x = Math.PI / 2; shaft.position.z = -0.06;
  key.add(shaft);
  for (const sx of [-1, 1]) {
    const bow = mesh(new THREE.TorusGeometry(0.07, 0.03, 8, 16), mat(PAL.boltGold, 0.25));
    bow.position.set(0.08 * sx, 0, -0.15);
    key.add(bow);
  }
  body.add(key);
  key.children[0].onBeforeRender = () => { key.rotation.z = performance.now() / 600; };

  g.scale.setScalar(scale);
  return { group: g, body, head, arms, legs, lamp, lampMat, eyes, shell: skull };
}

/** Pip the hover-drone: orange ball, one big eye, little rotor. */
export function pip(): { group: THREE.Group; rotor: THREE.Object3D; eye: THREE.Object3D } {
  const made = piece('pip_drone');
  if (made) {
    const eye = made.mesh('eye');
    eye.material = mat(PAL.eye, 0.2, '#3BA7E8');
    return { group: made.group, rotor: made.part('rotor'), eye: eye.parent! };
  }
  const g = new THREE.Group();
  const ball = mesh(sphere(0.28, 28, 20), mat(PAL.boltGold, 0.25));
  g.add(ball);
  const ring = new THREE.Mesh(new THREE.CircleGeometry(0.17, 28), mat(PAL.visor, 0.15));
  ring.position.z = 0.275;
  g.add(ring);
  const eye = new THREE.Mesh(new THREE.CircleGeometry(0.085, 24), mat(PAL.eye, 0.2, '#3BA7E8'));
  eye.position.z = 0.28;
  g.add(eye);
  const glint = new THREE.Mesh(new THREE.CircleGeometry(0.03, 12), new THREE.MeshBasicMaterial({ color: '#fff' }));
  glint.position.set(-0.03, 0.035, 0.282);
  g.add(glint);
  const mast = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 8), mat(PAL.dark));
  mast.position.y = 0.33;
  g.add(mast);
  const rotor = new THREE.Group();
  rotor.position.y = 0.4;
  for (let i = 0; i < 2; i++) {
    const blade = mesh(rbox(0.7, 0.025, 0.08, 0.012, 2), mat(PAL.dark, 0.4));
    blade.rotation.y = (i * Math.PI) / 2;
    rotor.add(blade);
  }
  g.add(rotor);
  return { group: g, rotor, eye };
}

/** The paint a bolt wears. The Blender one has its colours on its corners. */
export function boltPaint(): THREE.MeshStandardMaterial {
  const m = madeShape('bolt_pickup') ? painted(0.22) : mat('#FFD84D', 0.22, '#FFD84D');
  if (m.vertexColors) m.emissive.set(PAL.boltGold);
  m.emissiveIntensity = 0.25;
  return m;
}
/** A bolt (the collectable coin): a hex nut in gold. */
export function boltGeometry(): THREE.BufferGeometry {
  const made = madeShape('bolt_pickup');
  if (made) return made;
  const shape = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const x = Math.cos(a) * 0.26, y = Math.sin(a) * 0.26;
    if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
  }
  shape.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.1, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 16 });
  geo.center();
  return geo;
}

export function goldenGear(): THREE.Group {
  const g = new THREE.Group(), made = whole('golden_gear');
  if (made) { g.add(made, gearHalo()); return g; }
  const shape = new THREE.Shape();
  const teeth = 10;
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? 0.5 : 0.38;
    const a2 = a + Math.PI / (teeth * 2);
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    shape.lineTo(Math.cos(a2) * r, Math.sin(a2) * r);
  }
  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.14, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
  geo.center();
  const m = mesh(geo, toyMaterial('#FFD84D', { rough: 0.15, emissive: '#A86B3C' }));
  g.add(m);
  g.add(gearHalo());
  return g;
}
const gearHalo = () => new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 32), new THREE.MeshBasicMaterial({ color: '#FFF1A8', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));

/** Two faces, one showing: cross until it is Bonked, then happy. */
function twoFaces(m: { part(n: string): THREE.Object3D }): () => void {
  const cross = m.part('cross'), happy = m.part('happy');
  happy.visible = false;
  return () => { cross.visible = false; happy.visible = true; };
}

/** Gloopy: a little purple slime blob with googly eyes. */
export function gloopy(colour = PAL.gloop, sticky = false): { group: THREE.Group; blob: THREE.Object3D; cheer?(to: string): void } {
  const made = piece(sticky ? 'sticky_gloopy' : 'gloopy');
  if (made) {
    // The Sticky one is purple too: it is the honey on top that is orange
    const goo = jelly(PAL.gloop), smile = twoFaces(made);
    wear(made.group, 'accent', goo);
    return { group: live(made.group), blob: made.part('blob'), cheer(to) { smile(); wear(made.group, goo.name, jelly(to)); } };
  }
  const g = new THREE.Group();
  const blob = mesh(new THREE.SphereGeometry(0.5, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.15, transparent: true, opacity: 0.94 }));
  blob.scale.set(1, 0.9, 1);
  blob.position.y = 0.05;
  g.add(blob);
  const base = mesh(new THREE.CylinderGeometry(0.47, 0.5, 0.1, 28), (blob.material as THREE.Material));
  base.position.y = 0.05;
  g.add(base);
  const face = new THREE.Group();
  for (const s of [-1, 1]) {
    const w = mesh(sphere(0.12, 16, 12), mat('#FFFFFF', 0.2));
    w.position.set(0.15 * s, 0.38, 0.36);
    face.add(w);
    const p = mesh(sphere(0.06, 12, 10), mat('#23324A', 0.2));
    p.position.set(0.15 * s, 0.37, 0.46);
    face.add(p);
    const brow = mesh(rbox(0.16, 0.035, 0.03, 0.015, 2), mat('#5B3FA8'));
    brow.position.set(0.15 * s, 0.53, 0.42);
    brow.rotation.z = -0.35 * s;
    face.add(brow);
  }
  g.add(face);
  return { group: g, blob };
}

/** Buzzbee: round stripy bee with wings. */
export function buzzbee(): { group: THREE.Group; wings: THREE.Object3D[] } {
  const made = piece('buzzbee');
  if (made) return { group: live(made.group), wings: [made.part('wing_l'), made.part('wing_r')] };
  const g = new THREE.Group();
  const body = mesh(sphere(0.34, 24, 18), mat('#FFD84D', 0.3));
  body.scale.set(1, 0.92, 1.15);
  g.add(body);
  for (const z of [-0.08, 0.12]) {
    const stripe = mesh(new THREE.TorusGeometry(0.31, 0.05, 8, 28), mat('#2F3B52', 0.35));
    stripe.position.z = z;
    stripe.scale.set(1, 0.92, 1);
    g.add(stripe);
  }
  for (const s of [-1, 1]) {
    const e = mesh(sphere(0.07, 12, 10), mat('#23324A', 0.2));
    e.position.set(0.12 * s, 0.1, 0.34);
    g.add(e);
    const gl = new THREE.Mesh(sphere(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' }));
    gl.position.set(0.12 * s + 0.02, 0.13, 0.4);
    g.add(gl);
  }
  const stinger = mesh(new THREE.ConeGeometry(0.06, 0.16, 10), mat('#2F3B52'));
  stinger.rotation.x = -Math.PI / 2;
  stinger.position.z = -0.42;
  g.add(stinger);
  const wingMat = new THREE.MeshStandardMaterial({ color: '#BFE6FF', roughness: 0.1, transparent: true, opacity: 0.7 });
  const wings: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(0.1 * s, 0.3, -0.02);
    const w = new THREE.Mesh(sphere(0.2, 14, 10), wingMat);
    w.scale.set(1.2, 0.12, 0.7);
    w.position.x = 0.2 * s;
    pivot.add(w);
    g.add(pivot);
    wings.push(pivot);
  }
  return { group: g, wings };
}

/** Grumble Gear: a grumpy rolling cog. */
export function grumbleGear(): { group: THREE.Group; wheel: THREE.Object3D; cheer?(): void } {
  const made = piece('grumble_gear');
  if (made) {
    const holder = new THREE.Group(), axle = new THREE.Group(), wheel = made.part('wheel');
    axle.rotation.y = Math.PI / 2;
    axle.add(wheel);
    made.group.add(axle);
    made.group.position.y = 0.62;
    holder.add(made.group);
    return { group: live(holder), wheel, cheer: twoFaces(made) };
  }
  const g = new THREE.Group();
  const wheel = new THREE.Group();
  const shape = new THREE.Shape();
  const teeth = 9;
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? 0.62 : 0.5;
    const a2 = a + Math.PI / (teeth * 2);
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    shape.lineTo(Math.cos(a2) * r, Math.sin(a2) * r);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.36, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 });
  geo.center();
  const cog = mesh(geo, mat('#94A3B8', 0.3));
  wheel.add(cog);
  const hub = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 18), mat('#66768D', 0.3));
  hub.rotation.x = Math.PI / 2;
  wheel.add(hub);
  wheel.rotation.y = Math.PI / 2;
  g.add(wheel);
  // Face stays upright while the cog rolls
  const face = new THREE.Group();
  for (const s of [-1, 1]) {
    const e = mesh(sphere(0.09, 12, 10), mat('#FFFFFF', 0.2));
    e.position.set(0.16 * s, 0.12, 0.0);
    face.add(e);
    const p = mesh(sphere(0.045, 10, 8), mat('#23324A', 0.2));
    p.position.set(0.16 * s, 0.1, 0.07);
    face.add(p);
    const brow = mesh(rbox(0.15, 0.04, 0.04, 0.015, 2), mat('#2F3B52'));
    brow.position.set(0.16 * s, 0.24, 0.05);
    brow.rotation.z = 0.4 * s;
    face.add(brow);
  }
  face.position.set(0, 0, 0.24);
  g.add(face);
  g.position.y = 0.62;
  const holder = new THREE.Group();
  holder.add(g);
  return { group: holder, wheel: cog };
}

/** Baron Gloop, the grumpy slime king (never scary). */
export function baronGloop(): { group: THREE.Group; crown: THREE.Object3D; button: THREE.Mesh; /** He gives up, and cheers up. */ cheer(): void } {
  const made = piece('baron_gloop');
  if (made) {
    const goo = jelly(PAL.gloop), smile = twoFaces(made), button = made.mesh('button');
    wear(made.group, 'accent', goo);
    button.material = toyMaterial('#FFD84D', { rough: 0.2, emissive: '#A86B3C' });
    button.visible = false;
    return { group: live(made.group), crown: made.part('crown'), button, cheer() { smile(); wear(made.group, goo.name, jelly('#C9A7FF')); } };
  }
  const g = new THREE.Group();
  const goo = new THREE.MeshStandardMaterial({ color: PAL.gloop, roughness: 0.12 });
  const blob = mesh(new THREE.SphereGeometry(1.6, 40, 28, 0, Math.PI * 2, 0, Math.PI * 0.6), goo);
  blob.scale.set(1, 1.15, 1);
  g.add(blob);
  const skirt = mesh(new THREE.TorusGeometry(1.45, 0.3, 16, 40), goo);
  skirt.rotation.x = Math.PI / 2;
  skirt.position.y = 0.2;
  g.add(skirt);
  const face = new THREE.Group();
  for (const s of [-1, 1]) {
    const w = mesh(sphere(0.32, 20, 16), mat('#FFFFFF', 0.2));
    w.scale.set(0.85, 1.05, 0.6);
    w.position.set(0.5 * s, 1.15, 1.25);
    face.add(w);
    const p = mesh(sphere(0.16, 16, 12), mat('#23324A', 0.2));
    p.position.set(0.5 * s, 1.1, 1.42);
    face.add(p);
    const gl = new THREE.Mesh(sphere(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' }));
    gl.position.set(0.45 * s, 1.18, 1.55);
    face.add(gl);
    const brow = mesh(rbox(0.45, 0.09, 0.08, 0.04, 2), mat('#5B3FA8'));
    brow.position.set(0.5 * s, 1.55, 1.25);
    brow.rotation.z = -0.3 * s;
    face.add(brow);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 10, 24, Math.PI), mat('#23324A', 0.3));
  mouth.position.set(0, 0.6, 1.45);
  face.add(mouth);
  face.name = 'face';
  g.add(face);
  const crown = new THREE.Group();
  const crownMat = mat('#FFD84D', 0.2);
  const band = mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.3, 24, 1, true), crownMat);
  crown.add(band);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = mesh(new THREE.ConeGeometry(0.13, 0.4, 10), crownMat);
    spike.position.set(Math.cos(a) * 0.52, 0.32, Math.sin(a) * 0.52);
    crown.add(spike);
    const jewel = mesh(sphere(0.06, 10, 8), mat('#F2729B', 0.15));
    jewel.position.set(Math.cos(a) * 0.58, 0.02, Math.sin(a) * 0.58);
    crown.add(jewel);
  }
  crown.position.y = 1.95;
  crown.rotation.z = 0.12;
  g.add(crown);
  // The big glowing button on top that you bonk when he's dizzy
  const button = mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.18, 28), toyMaterial('#FFD84D', { rough: 0.2, emissive: '#A86B3C' }));
  button.position.y = 1.85;
  button.visible = false;
  g.add(button);
  return { group: g, crown, button, cheer() { goo.color.set('#C9A7FF'); } };
}

/** A Tinkerbot stuck in a goo bubble. */
export function stuckTinkerbot(colour: string, tool: 'brush' | 'hammer' | 'whisk' | 'can'): { group: THREE.Group; bot: Robot; goo: THREE.Object3D } {
  const g = new THREE.Group();
  const bot = robot(colour, 0.62);
  g.add(bot.group);
  const toolMesh = toolModel(tool);
  toolMesh.position.set(0, -0.3, 0.08);
  bot.arms[1].add(toolMesh);
  // The Blender jelly comes up to its neck, so nobody is looked at through it
  const jelly = piece('goo_stuck');
  if (jelly) { g.add(jelly.group); return { group: g, bot, goo: jelly.group }; }
  const goo = new THREE.Mesh(sphere(0.62, 28, 20), new THREE.MeshStandardMaterial({ color: '#8B5CF6', emissive: '#C9A7FF', emissiveIntensity: 0.35, roughness: 0.05, transparent: true, opacity: 0.45, depthWrite: false }));
  goo.position.y = 0.55;
  g.add(goo);
  return { group: g, bot, goo };
}

export function toolModel(tool: string): THREE.Object3D {
  const g = new THREE.Group();
  if (tool === 'brush') {
    const h = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 8), mat('#A86B3C'));
    h.position.y = -0.1; g.add(h);
    const b = mesh(rbox(0.14, 0.12, 0.06, 0.03, 2), mat('#F2729B'));
    b.position.y = -0.28; g.add(b);
  } else if (tool === 'hammer') {
    const h = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.32, 8), mat('#A86B3C'));
    h.position.y = -0.1; g.add(h);
    const b = mesh(rbox(0.22, 0.1, 0.1, 0.03, 2), mat('#94A3B8'));
    b.position.y = -0.28; g.add(b);
  } else if (tool === 'whisk') {
    const h = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 8), mat('#FFF8EC'));
    h.position.y = -0.06; g.add(h);
    const b = mesh(sphere(0.1, 10, 8), mat('#CBD5E1', 0.2));
    b.scale.set(0.8, 1.4, 0.8); b.position.y = -0.24; g.add(b);
  } else {
    const c = mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.18, 14), mat('#7BC74D'));
    c.position.y = -0.18; g.add(c);
    const s = mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.18, 8), mat('#7BC74D'));
    s.rotation.z = 1; s.position.set(0.12, -0.12, 0); g.add(s);
  }
  return g;
}

export function finishFlag(): { group: THREE.Group; flag: THREE.Mesh } {
  const g = new THREE.Group(), made = whole('finish_post');
  const pole = mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.4, 14), mat('#FFFFFF', 0.3));
  pole.position.y = 1.7;
  g.add(made ?? pole);
  const top = mesh(sphere(0.18), mat(PAL.boltGold, 0.2));
  top.position.y = 3.5;
  if (!made) g.add(top);
  const flagGeo = new THREE.PlaneGeometry(1.5, 1, 12, 6);
  const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ color: PAL.boltBlue, roughness: 0.6, side: THREE.DoubleSide }));
  flag.position.set(0.8, 2.85, 0);
  flag.castShadow = true;
  g.add(flag);
  const star = whole('finish_star') ?? mesh(new THREE.OctahedronGeometry(0.22), mat('#FFD84D', 0.2, '#A86B3C'));
  star.position.set(0.8, 2.85, 0.03);
  if (!made) star.scale.z = 0.3;
  g.add(star);
  const base = mesh(new THREE.CylinderGeometry(0.6, 0.7, 0.25, 24), mat(PAL.boltGold, 0.3));
  base.position.y = 0.12;
  if (!made) g.add(base);
  return { group: g, flag };
}

export function checkpoint(): { group: THREE.Group; flag: THREE.Object3D; cloth: THREE.MeshStandardMaterial; lamp: THREE.MeshStandardMaterial } {
  const made = piece('checkpoint_post');
  if (made) {
    const lamp = toyMaterial('#94A3B8', { rough: 0.2 }), cloth = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.6 });
    made.mesh('lamp').material = lamp;
    made.mesh('flag').material = cloth;
    return { group: made.group, flag: made.part('flag'), cloth, lamp };
  }
  const g = new THREE.Group();
  const post = mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.8, 12), mat('#FFFFFF', 0.3));
  post.position.y = 0.9;
  g.add(post);
  const lamp = toyMaterial('#94A3B8', { rough: 0.2 });
  const bulb = mesh(sphere(0.16), lamp);
  bulb.position.y = 1.9;
  g.add(bulb);
  const cloth = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.6, side: THREE.DoubleSide });
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45), cloth);
  flag.position.set(0.38, 1.5, 0);
  flag.castShadow = true;
  g.add(flag);
  const base = mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.14, 20), mat(PAL.dark, 0.4));
  base.position.y = 0.07;
  g.add(base);
  return { group: g, flag, cloth, lamp };
}

export function windmill(colour = '#FFF8EC', sails = '#F2729B'): { group: THREE.Group; rotor: THREE.Object3D } {
  const made = piece('windmill');
  if (made) return { group: made.group, rotor: made.part('rotor') };
  const g = new THREE.Group();
  const tower = mesh(new THREE.CylinderGeometry(0.7, 1.1, 3.6, 20), mat(colour, 0.5));
  tower.position.y = 1.8;
  g.add(tower);
  const cap = mesh(new THREE.ConeGeometry(0.95, 1.1, 20), mat('#C2410C', 0.45));
  cap.position.y = 4.15;
  g.add(cap);
  const door = mesh(rbox(0.5, 0.8, 0.2, 0.2, 3), mat('#A86B3C', 0.5));
  door.position.set(0, 0.4, 1.0);
  g.add(door);
  const rotor = new THREE.Group();
  rotor.position.set(0, 3.3, 0.85);
  const hub = mesh(sphere(0.16), mat(PAL.dark));
  rotor.add(hub);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    const bar = mesh(rbox(0.08, 1.9, 0.06, 0.03, 2), mat('#A86B3C', 0.5));
    bar.position.y = 1.0;
    arm.add(bar);
    const sail = mesh(rbox(0.5, 1.4, 0.04, 0.02, 2), mat(i % 2 ? sails : '#FFF8EC', 0.6));
    sail.position.set(0.3, 1.15, 0);
    arm.add(sail);
    rotor.add(arm);
  }
  g.add(rotor);
  return { group: g, rotor };
}

export function mushroom(colour = '#F2729B'): THREE.Group {
  const made = whole('mushroom_bouncer', { accent: colour });
  if (made) return made;
  const g = new THREE.Group();
  const stem = mesh(new THREE.CylinderGeometry(0.3, 0.4, 0.8, 18), mat('#FFF8EC', 0.5));
  stem.position.y = 0.4;
  g.add(stem);
  const cap = mesh(new THREE.SphereGeometry(1.05, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), mat(colour, 0.25));
  cap.scale.y = 0.55;
  cap.position.y = 0.72;
  cap.name = 'cap';
  g.add(cap);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const dot = mesh(sphere(0.13, 12, 8), mat('#FFFFFF', 0.4));
    dot.scale.y = 0.4;
    dot.position.set(Math.cos(a) * 0.62, 1.05, Math.sin(a) * 0.62);
    g.add(dot);
  }
  const top = mesh(sphere(0.18, 12, 8), mat('#FFFFFF', 0.4));
  top.scale.y = 0.4;
  top.position.y = 1.3;
  g.add(top);
  return g;
}

export function flower(colour: string): THREE.Group {
  const made = whole('flower', { accent: colour });
  if (made) return made;
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 6), mat('#5DB143', 0.6));
  stem.position.y = 0.2;
  g.add(stem);
  const centre = new THREE.Mesh(sphere(0.07, 10, 8), mat('#FFD84D', 0.4));
  centre.position.y = 0.42;
  g.add(centre);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const p = new THREE.Mesh(sphere(0.07, 10, 8), mat(colour, 0.5));
    p.position.set(Math.cos(a) * 0.1, 0.42, Math.sin(a) * 0.1);
    g.add(p);
  }
  return g;
}

export function fence(length: number): THREE.Group {
  const g = new THREE.Group(), pieces = Math.max(1, Math.round(length / 0.8));
  for (let i = 0; i < pieces; i++) {
    const one = whole('fence_piece');
    if (!one) break;
    one.scale.x = length / pieces / 0.8;
    one.position.x = (i + 0.5) * (length / pieces) - length / 2;
    g.add(one);
  }
  if (g.children.length) {
    for (const s of [-1, 1]) { const end = whole('fence_post')!; end.position.x = (s * length) / 2; g.add(end); }
    return g;
  }
  const wood = mat('#FFF8EC', 0.5);
  const n = Math.max(2, Math.round(length / 0.8) + 1);
  for (let i = 0; i < n; i++) {
    const post = mesh(rbox(0.14, 0.7, 0.14, 0.05, 2), wood);
    post.position.set(-length / 2 + (i * length) / (n - 1), 0.35, 0);
    g.add(post);
  }
  for (const y of [0.25, 0.52]) {
    const rail = mesh(rbox(length, 0.09, 0.07, 0.03, 2), wood);
    rail.position.y = y;
    g.add(rail);
  }
  return g;
}

export function signpost(kind: 'jump' | 'double' | 'spin' | 'pound' | 'arrow' | 'bubble' | 'kite' | 'fan' | 'cloud' | 'bee'): THREE.Group {
  const g = new THREE.Group(), made = whole('signpost');
  if (made) g.add(made);
  const post = mesh(rbox(0.12, 1.2, 0.12, 0.04, 2), mat('#A86B3C', 0.6));
  post.position.y = 0.6;
  if (!made) g.add(post);
  const board = mesh(rbox(0.9, 0.7, 0.08, 0.1, 3), mat('#FFF8EC', 0.5));
  board.position.y = 1.3;
  if (!made) g.add(board);
  // Simple picture on the sign (no words, so non-readers can follow)
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 100;
  const c = canvas.getContext('2d')!;
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = '#3BA7E8'; c.fillStyle = '#3BA7E8'; c.lineWidth = 9;
  const arrowUp = (x: number, y: number, s = 1) => { c.beginPath(); c.moveTo(x, y + 26 * s); c.lineTo(x, y - 18 * s); c.moveTo(x - 14 * s, y - 4 * s); c.lineTo(x, y - 18 * s); c.lineTo(x + 14 * s, y - 4 * s); c.stroke(); };
  if (kind === 'jump') { arrowUp(64, 48); c.beginPath(); c.arc(64, 84, 9, 0, Math.PI * 2); c.fill(); }
  if (kind === 'double') { arrowUp(44, 52, 0.8); arrowUp(84, 40, 0.8); }
  if (kind === 'spin') { c.beginPath(); c.arc(64, 50, 28, 0.3, Math.PI * 1.8); c.stroke(); c.beginPath(); c.moveTo(88, 26); c.lineTo(90, 46); c.lineTo(72, 42); c.stroke(); }
  if (kind === 'pound') { c.beginPath(); c.moveTo(64, 10); c.lineTo(64, 60); c.moveTo(48, 44); c.lineTo(64, 60); c.lineTo(80, 44); c.stroke(); c.fillStyle = '#F5A524'; c.fillRect(30, 70, 68, 14); }
  if (kind === 'arrow') { c.beginPath(); c.moveTo(20, 50); c.lineTo(100, 50); c.moveTo(78, 28); c.lineTo(100, 50); c.lineTo(78, 72); c.stroke(); }
  if (kind === 'bubble') { c.lineWidth = 6; c.beginPath(); c.arc(64, 50, 34, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(64, 50, 22, Math.PI * 1.05, Math.PI * 1.45); c.stroke(); c.beginPath(); c.roundRect(52, 48, 24, 20, 7); c.fill(); }
  if (kind === 'kite') { c.beginPath(); c.moveTo(64, 6); c.lineTo(92, 34); c.lineTo(64, 72); c.lineTo(36, 34); c.closePath(); c.fill(); c.lineWidth = 5; c.beginPath(); c.moveTo(64, 72); c.quadraticCurveTo(80, 82, 64, 96); c.stroke(); }
  if (kind === 'bee') {
    c.fillStyle = '#7DD3FC'; for (const x of [46, 74]) { c.beginPath(); c.ellipse(x, 26, 13, 18, x < 60 ? -0.4 : 0.4, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#FFD84D'; c.beginPath(); c.ellipse(62, 56, 36, 24, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#2F3B52'; c.lineWidth = 8; for (const x of [46, 64]) { c.beginPath(); c.moveTo(x, 36); c.lineTo(x, 76); c.stroke(); }
    c.fillStyle = '#2F3B52'; c.beginPath(); c.arc(84, 52, 4.5, 0, Math.PI * 2); c.fill();
  }
  if (kind === 'fan') { arrowUp(40, 34, 0.7); arrowUp(64, 26, 0.7); arrowUp(88, 34, 0.7); c.fillStyle = '#3B5BDB'; c.fillRect(24, 74, 80, 12); }
  if (kind === 'cloud') { for (const [x, y, r] of [[40, 34, 14], [62, 26, 18], [86, 34, 14]]) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); } c.beginPath(); c.moveTo(20, 84); c.quadraticCurveTo(62, 48, 100, 82); c.lineWidth = 6; c.setLineDash([2, 13]); c.stroke(); }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.6), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  pic.position.set(0, 1.3, made ? 0.075 : 0.05);
  g.add(pic);
  return g;
}

/** Bolt's workshop: brick building, big gear on the roof, blue chimney. */
export function workshop(): { group: THREE.Group; gear: THREE.Object3D; crane?: THREE.Object3D } {
  const made = piece('bolt_workshop');
  if (made) return { group: made.group, gear: made.part('gear'), crane: made.part('crane') };
  const g = new THREE.Group();
  const walls = mesh(rbox(5, 3, 3.6, 0.3, 4), mat('#D9774B', 0.6));
  walls.position.y = 1.5;
  g.add(walls);
  const roof = mesh(rbox(5.6, 0.5, 4.2, 0.2, 3), mat('#2F3B52', 0.45));
  roof.position.y = 3.2;
  g.add(roof);
  const door = mesh(rbox(1.6, 2, 0.3, 0.3, 3), mat(PAL.boltBlue, 0.3));
  door.position.set(0, 1, 1.75);
  g.add(door);
  for (const s of [-1, 1]) {
    const win = mesh(rbox(0.9, 0.9, 0.2, 0.2, 3), mat('#BFE6FF', 0.1));
    win.position.set(1.65 * s, 1.8, 1.75);
    g.add(win);
  }
  const chimney = mesh(rbox(0.7, 1.6, 0.7, 0.15, 3), mat(PAL.boltBlue, 0.3));
  chimney.position.set(1.7, 4, -0.8);
  g.add(chimney);
  const gear = goldenGear();
  gear.scale.setScalar(2.4);
  gear.position.set(-0.8, 4.3, 0);
  (gear.children[1] as THREE.Mesh).visible = false;
  g.add(gear);
  return { group: g, gear };
}
