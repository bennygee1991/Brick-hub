/**
 * Pebble Hollow's little things, in felt, clay and wood: Pebblings, Old
 * Granite, Hazel the hedgehog trader, Gobblegrubs, furniture, snacks and
 * finds. All built from simple shapes, cell-sized (1 unit = 1 cell).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cone, cyl, mat, put, rbox, sphere } from '../../hub/toy';
import { cloneModel } from '../../core/models';
import { PAL as SHARED } from '../../core/palette';
import type { BuildingKind, FarmKind, Feeling, Res } from './sim';

export const PAL = {
  moss: '#6FC04A', amber: '#F2A833', pebble: '#C9BBA8', earth: '#8C5A3C', cream: '#FAF6EC',
  ink: '#2B2320', cheek: '#F2A0A8', pom: '#F28C28', wood: '#B98552', woodDark: '#7A5233', crystal: '#B48CF2', water: '#4CC9F0',
};

// ---------------------------------------------------------------- Pebblings

export interface PebblingModel {
  group: THREE.Group;
  body: THREE.Object3D;
  mouth: THREE.Object3D;
  eyes: THREE.Object3D[];
  carry: THREE.Group;
  /** bob: 0..1 walking, work: swinging a tool, asleep: lying down */
  update(dt: number, t: number, o: { walking: boolean; working: boolean; asleep: boolean; feeling: Feeling; face: -1 | 1; cheer?: boolean }): void;
}

const eyeGeo = () => sphere(0.045, 10, 8);

/** Six felt hats: which one goes with the colour, so a Pebbling always wears the same. */
const hatKind = (hat: string) => [...hat.toLowerCase()].reduce((n, c) => (n * 17 + c.charCodeAt(0)) % 9973, 23) % 6;
const PEB_PARTS = ['base', 'eyes', 'mouth', 'arm_l', 'arm_r'] as const;

export function pebblingModel(hat: string, scale = 1, who: 'pebbling' | 'granite' = 'pebbling'): PebblingModel {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const made = figure(who, who === 'granite' ? [...PEB_PARTS, 'beard'] as const : PEB_PARTS);
  if (made) {
    body.add(...Object.values(made));
    if (who === 'pebbling') {
      const h = figure(`hat_${hatKind(hat)}`, [`hat_${hatKind(hat)}`], hat);
      if (h) { const top = Object.values(h)[0]; top.position.y = 0.31; body.add(top); }
    }
    const carry = new THREE.Group();
    carry.position.y = 0.72;
    body.add(carry);
    group.scale.setScalar(who === 'granite' ? 1 : scale);
    return alive(group, body, made.mouth, [made.eyes], [made.arm_l, made.arm_r], carry, made.mouth.position.y, 0);
  }
  // A grey dome, flat underneath
  const dome = put(body, new THREE.SphereGeometry(0.3, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat(PAL.pebble, 0.75), 0, 0, 0);
  dome.scale.set(1, 1.15, 0.92);
  put(body, cyl(0.3, 0.29, 0.06, 22), mat('#A39A8B', 0.8), 0, 0.02, 0).scale.set(1, 1, 0.92);
  // Mossy hat with an orange pompom
  const hatG = new THREE.Group();
  hatG.position.set(0, 0.3, 0);
  body.add(hatG);
  put(hatG, cyl(0.25, 0.3, 0.08, 20), mat(hat, 0.9), 0, 0, 0);
  const crown = put(hatG, cone(0.24, 0.28, 18), mat(hat, 0.9), 0, 0.16, 0);
  crown.rotation.z = -0.25;
  put(hatG, sphere(0.075, 12, 10), mat(PAL.pom, 0.9), 0.07, 0.3, 0);
  // Face
  const eyes = [-0.09, 0.09].map((x) => put(body, eyeGeo(), mat(PAL.ink, 0.3), x, 0.2, 0.26, false));
  for (const e of eyes) {
    const g = put(e, sphere(0.016, 8, 6), mat('#FFFFFF', 0.2), 0.016, 0.018, 0.036, false);
    g.renderOrder = 1;
  }
  // Little pebble arms that swing as they walk
  const arms = [-1, 1].map((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.27, 0.13, 0);
    body.add(pivot);
    put(pivot, sphere(0.055, 10, 8), mat('#B3A590', 0.8), side * 0.03, -0.06, 0).scale.set(0.9, 1.3, 0.9);
    return pivot;
  });
  for (const x of [-0.16, 0.16]) put(body, sphere(0.05, 10, 8), mat(PAL.cheek, 0.9), x, 0.13, 0.23, false).scale.set(1, 0.6, 0.4);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 6, 12, Math.PI), mat(PAL.ink, 0.5));
  mouth.position.set(0, 0.12, 0.27);
  mouth.rotation.z = Math.PI;
  body.add(mouth);
  // Little feet
  for (const x of [-0.12, 0.12]) put(body, sphere(0.07, 10, 8), mat('#8E8577', 0.8), x, 0.02, 0.08).scale.set(1, 0.6, 1.3);
  const carry = new THREE.Group();
  carry.position.set(0, 0.62, 0);
  body.add(carry);
  group.scale.setScalar(scale);
  return alive(group, body, mouth, eyes, arms, carry, 0.12, Math.PI);
}

/** Moves a Pebbling's parts: walking, working, sleeping and cheering. `smile` is the mouth's turn when it is happy. */
function alive(group: THREE.Group, body: THREE.Group, mouth: THREE.Object3D, eyes: THREE.Object3D[], arms: THREE.Object3D[], carry: THREE.Group, mouthY: number, smile: number): PebblingModel {
  let walkT = 0, blink = 2 + Math.random() * 3;
  return {
    group, body, mouth, eyes, carry,
    update(dt, t, o) {
      walkT += dt * (o.walking ? 12 : o.working ? 9 : 0);
      blink -= dt;
      const shut = blink < 0.12 || o.asleep;
      if (blink < 0) blink = 2 + Math.random() * 4;
      for (const e of eyes) e.scale.y = shut ? 0.2 : 1;
      body.position.y = o.walking ? Math.abs(Math.sin(walkT)) * 0.06 : 0;
      const breathe = o.asleep ? Math.sin(t * 1.6) * 0.04 : o.walking ? Math.abs(Math.sin(walkT)) * 0.05 : Math.sin(t * 2.2) * 0.02;
      body.scale.set(1 - breathe * 0.5, 1 + breathe, 1 - breathe * 0.5);
      arms.forEach((a, i) => {
        const sgn = i === 0 ? 1 : -1;
        a.rotation.x = o.walking ? Math.sin(walkT) * 0.7 * sgn : 0;
        a.rotation.z = o.working ? (i === 0 ? -1 : 1) * (0.6 + Math.sin(walkT * 2) * 0.4) : (i === 0 ? -0.15 : 0.15) + Math.sin(t * 1.5 + i) * 0.05;
      });
      body.rotation.z = o.asleep ? Math.PI / 2 * 0.9 : o.working ? Math.sin(walkT) * 0.18 : o.walking ? Math.sin(walkT) * 0.06 : Math.sin(t * 1.4) * 0.02;
      body.position.x = o.asleep ? -0.1 : 0;
      group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, o.asleep ? 0 : o.face * 0.5, Math.min(1, dt * 8));
      // A smile when happy, a little wobbly line otherwise
      const happy = o.feeling === 'happy';
      mouth.rotation.z = happy ? smile : Math.PI - smile;
      mouth.position.y = mouthY - (happy ? 0 : smile ? 0.02 : 0.04);
      // Arms up: a cheer, or a proud "tada"
      if (o.cheer) arms.forEach((a, i) => { a.rotation.set(0, 0, (i === 0 ? -1 : 1) * (2.5 + Math.sin(t * 9) * 0.25)); });
    },
  };
}

/** Old Granite: a big, wise elder pebble with a mossy beard and a walking stick. */
export function oldGranite(): THREE.Group {
  const g = new THREE.Group();
  const m = pebblingModel('#5E7F3C', 1.35, 'granite');
  g.add(m.group);
  g.userData.peb = m;
  if (shapeOf('granite')) return g;
  const beard = put(m.body, sphere(0.16, 14, 10), mat('#9CC56E', 0.95), 0, 0.06, 0.22);
  beard.scale.set(1.3, 1, 0.6);
  const stick = put(g, cyl(0.025, 0.03, 0.8, 8), mat(PAL.woodDark, 0.8), 0.45, 0.4, 0.1);
  stick.rotation.z = -0.1;
  put(g, sphere(0.06, 10, 8), mat(PAL.moss, 0.9), 0.49, 0.8, 0.1);
  return g;
}

/** Hazel, the hedgehog trader with her red bag. */
export function hazel(): THREE.Group {
  const g = new THREE.Group(), made = figure('hazel', ['base', 'head', 'paw'] as const);
  if (made) { g.add(made.base, made.head, made.paw); g.userData.head = made.head; g.userData.paw = made.paw; return g; }
  const body = put(g, sphere(0.36, 18, 14), mat('#C9A27A', 0.9), 0, 0.34, 0);
  body.scale.set(1.1, 1, 0.9);
  // Spines: little brown cones over the back
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 1.6 - Math.PI * 0.3, b = (i % 3) * 0.35 - 0.35;
    const s = put(g, cone(0.07, 0.22, 6), mat('#6B4A33', 0.9), Math.cos(a) * -0.3 - 0.05, 0.38 + Math.sin(a) * 0.3, b * 0.6 - 0.1);
    s.lookAt(new THREE.Vector3(Math.cos(a) * -2, 0.38 + Math.sin(a) * 2, b * 2));
    s.rotateX(Math.PI / 2);
  }
  const snout = put(g, cone(0.13, 0.3, 12), mat('#E6CBA8', 0.9), 0.36, 0.3, 0.1);
  snout.rotation.z = -Math.PI / 2;
  put(g, sphere(0.045, 10, 8), mat(PAL.ink, 0.4), 0.52, 0.3, 0.1);
  for (const z of [0.0, 0.2]) put(g, sphere(0.035, 8, 6), mat(PAL.ink, 0.3), 0.27, 0.42, z);
  put(g, sphere(0.04, 8, 6), mat(PAL.cheek, 0.9), 0.24, 0.32, 0.26);
  // The red bag on a strap
  put(g, rbox(0.28, 0.24, 0.14, 0.05), mat('#E5484D', 0.7), -0.05, 0.3, 0.32);
  put(g, rbox(0.3, 0.06, 0.16, 0.03), mat('#B8323A', 0.7), -0.05, 0.42, 0.32);
  const strap = put(g, new THREE.TorusGeometry(0.3, 0.02, 6, 20), mat('#B8323A', 0.7), 0, 0.42, 0.12);
  strap.rotation.set(0.3, 0, 0.6);
  for (const x of [-0.18, 0.18]) put(g, sphere(0.08, 8, 6), mat('#8C6A4E', 0.9), x, 0.06, 0.15);
  return g;
}

export interface GrubModel { group: THREE.Group; ball: THREE.Object3D; update(dt: number, t: number, munch: boolean, flee: boolean): void }
/** A Gobblegrub: a round green beetle pushing an orange ball. Cheeky, never scary. */
export function gobblegrub(): GrubModel {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const made = figure('gobblegrub', ['base', 'head', 'legs_a', 'legs_b'] as const), crumbs = made && blender('crumb_ball');
  if (made && crumbs) {
    body.add(made.base, made.head, made.legs_a, made.legs_b);
    crumbs.position.set(0.62, 0.165, 0);
    group.add(crumbs);
    const headY = made.head.position.y;
    let step = 0;
    return {
      group, ball: crumbs,
      update(dt, t, munch, flee) {
        step += dt * (flee ? 22 : 10);
        body.position.y = Math.abs(Math.sin(step)) * 0.03;
        made.head.position.y = headY - (munch ? 0.02 + Math.sin(t * 18) * 0.03 : 0);
        made.legs_a.rotation.z = munch ? 0 : Math.sin(step) * 0.35; made.legs_b.rotation.z = -made.legs_a.rotation.z;
        crumbs.rotation.z -= dt * (flee ? 6 : 3);
      },
    };
  }
  const shell = put(body, sphere(0.24, 16, 12), mat('#5DB143', 0.35), 0, 0.2, 0);
  shell.scale.set(1.2, 0.85, 0.9);
  put(body, new THREE.BoxGeometry(0.02, 0.2, 0.36), mat('#2F6B2A', 0.5), 0, 0.3, 0);
  const head = put(body, sphere(0.13, 12, 10), mat('#2F6B2A', 0.5), 0.27, 0.16, 0);
  head.scale.set(0.9, 0.9, 1);
  for (const z of [-0.06, 0.06]) put(body, sphere(0.04, 8, 6), mat('#FFFFFF', 0.3), 0.36, 0.2, z + 0.04);
  for (const z of [-0.06, 0.06]) put(body, sphere(0.022, 8, 6), mat(PAL.ink, 0.3), 0.39, 0.2, z + 0.06);
  for (const z of [-0.06, 0.06]) { const a = put(body, cyl(0.01, 0.01, 0.18, 5), mat('#2F6B2A', 0.6), 0.32, 0.32, z); a.rotation.z = -0.5; }
  for (let i = 0; i < 3; i++) for (const z of [-0.18, 0.18]) { const l = put(body, cyl(0.018, 0.018, 0.14, 5), mat('#2F6B2A', 0.6), -0.12 + i * 0.12, 0.06, z); l.rotation.x = z > 0 ? 0.5 : -0.5; }
  const ball = put(group, sphere(0.16, 14, 10), mat('#F28C28', 0.5), 0.6, 0.16, 0);
  let wob = 0;
  return {
    group, ball,
    update(dt, t, munch, flee) {
      wob += dt * (flee ? 22 : 10);
      body.position.y = Math.abs(Math.sin(wob)) * 0.03;
      head.position.y = munch ? 0.14 + Math.sin(t * 18) * 0.03 : 0.16;
      ball.rotation.z -= dt * (flee ? 6 : 3);
    },
  };
}

// ---------------------------------------------------------------- furniture

/** Each building, about one cell wide, sitting on the floor at 0. */
/** Felt flags on a string, right across the first room. */
function bunting(): THREE.Group {
  const g = new THREE.Group();
  const cols = ['#E5484D', '#FFD84D', '#7BC74D', '#3BA7E8', '#F2729B', '#F5A524'];
  const n = 13, wide = 4.4;
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1) - 0.5) * wide, dip = 0.86 - 0.14 * (1 - Math.abs((((i / (n - 1)) * 2) % 1) * 2 - 1));
    const tri = new THREE.Shape([new THREE.Vector2(-0.13, 0), new THREE.Vector2(0.13, 0), new THREE.Vector2(0, -0.24)]);
    put(g, new THREE.ExtrudeGeometry(tri, { depth: 0.02, bevelEnabled: false }), mat(cols[i % cols.length], 0.95), x, dip, 0.42, false);
    put(g, new THREE.BoxGeometry(wide / (n - 1), 0.02, 0.02), mat(PAL.cream, 0.9), x, dip, 0.42, false);
  }
  return g;
}
/** The Mushroom Forest's bouncy cap: a fat pink mushroom with cream spots. `userData.cap` is the part that squashes. */
export function bouncyCap(colour = '#F2729B'): THREE.Group {
  const g = new THREE.Group(), stem = blender('cap_stem'), top = blender('cap_top');
  if (stem && top) {
    top.position.y = 0.36;
    g.add(stem, top);
    g.userData.cap = top;
    return g;
  }
  put(g, cyl(0.15, 0.22, 0.42, 16), mat('#FFF8EC', 0.8), 0, 0.21, 0);
  const cap = new THREE.Group();
  cap.position.y = 0.36;
  const dome = put(cap, new THREE.SphereGeometry(0.46, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(colour, 0.55), 0, 0, 0);
  dome.scale.y = 0.82;
  put(cap, cyl(0.46, 0.36, 0.07, 24), mat('#FFC2A1', 0.8), 0, -0.03, 0);
  for (const [a, up, r] of [[1.57, 0.62, 0.1], [0.75, 0.42, 0.075], [2.4, 0.44, 0.08], [1.25, 1.2, 0.08], [2.2, 1.0, 0.06], [0.3, 0.9, 0.06]]) {
    const d = put(cap, sphere(r, 10, 8), mat('#FFF8EC', 0.7), Math.cos(a) * Math.cos(up) * 0.46, Math.sin(up) * 0.46 * 0.82, Math.sin(a) * Math.cos(up) * 0.46, false);
    d.scale.setScalar(0.7);
  }
  g.add(cap);
  g.userData.cap = cap;
  return g;
}
/** A little mushroom lamp, pink on the outside and glowing orange inside. */
function shroomLamp(): THREE.Group {
  const g = new THREE.Group();
  put(g, cyl(0.16, 0.2, 0.07, 14), mat('#86CC63', 0.9), 0, 0.035, 0);
  put(g, cyl(0.06, 0.09, 0.42, 12), mat('#FFF8EC', 0.6, '#F5A524'), 0, 0.26, 0);
  put(g, new THREE.SphereGeometry(0.27, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#F2729B', 0.4, '#F2729B'), 0, 0.46, 0).scale.y = 0.9;
  put(g, cyl(0.24, 0.15, 0.05, 20), mat('#FFD84D', 0.4, '#F5A524'), 0, 0.445, 0);
  put(g, cyl(0.03, 0.04, 0.2, 8), mat('#FFF8EC', 0.6), 0.24, 0.14, 0.1);
  put(g, new THREE.SphereGeometry(0.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#F5A524', 0.4, '#F5A524'), 0.24, 0.22, 0.1);
  g.userData.glow = true;
  return g;
}
/** The warm pool: two cells wide, a ring of smooth stones, sky-blue water and puffs of steam. */
export function warmPool(): THREE.Group {
  const g = new THREE.Group(), ready = blender('pool');
  if (ready) g.add(ready);
  else {
  const base = put(g, cyl(0.5, 0.52, 0.2, 28), mat('#B9AE9A', 0.9), 0.5, 0.1, 0.05); base.scale.set(1.9, 1, 1.1);
  const water = put(g, cyl(0.44, 0.44, 0.04, 28), mat('#7DD3FC', 0.12, '#3BA7E8'), 0.5, 0.21, 0.05, false); water.scale.set(1.9, 1, 1.05);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const s = put(g, sphere(0.13, 10, 8), mat(i % 3 ? '#B9AE9A' : '#FFC2A1', 0.85), 0.5 + Math.cos(a) * 0.92, 0.2, 0.05 + Math.sin(a) * 0.52);
    s.scale.set(1.15, 0.75, 1);
  }
  }
  const steam = [0, 1, 2, 3].map((i) => put(g, sphere(0.11 + (i % 2) * 0.04, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFC2A1', transparent: true, opacity: 0.4, depthWrite: false }), 0.05 + i * 0.3, 0.5, 0, false));
  g.userData.steam = steam;
  return g;
}
let coldPipe: THREE.MeshStandardMaterial | null = null;
/** One piece of warm pipe on the back wall. `arms` says which ways it joins on: 1 left, 2 right, 4 up, 8 down. */
export function warmPipe(arms: number, warm: boolean): THREE.Group {
  const g = new THREE.Group();
  const hub = shapeOf('pipe_hub'), arm = shapeOf('pipe_arm');
  if (hub && arm) {
    const key = `pipe${arms || 3}`;
    let geo = flat.get(key);
    if (!geo) {
      const bits = [hub[0].clone()];
      for (const [bit, turn] of [[1, Math.PI], [2, 0], [4, Math.PI / 2], [8, -Math.PI / 2]]) if ((arms || 3) & bit) bits.push(arm[0].clone().rotateZ(turn).translate(0, 0.5, -0.62));
      flat.set(key, geo = [mergeGeometries(bits)!, hub[1]]);
    }
    coldPipe ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, color: SHARED.steel });
    g.add(mesh(geo[0], warm ? solidPaint() : coldPipe));
    if (geo[1]) g.add(mesh(geo[1], warm ? warmGlow() : coldPipe));
    for (const o of g.children) o.castShadow = false;
    return g;
  }
  const body = mat(warm ? '#D9774B' : '#94A3B8', 0.45), ring = mat(warm ? '#F5A524' : '#CBD5E1', 0.4, warm ? '#F5A524' : undefined);
  put(g, sphere(0.15, 14, 10), body, 0, 0.5, -0.72, false);
  const all = arms || 3;
  for (const [bit, x, y] of [[1, -1, 0], [2, 1, 0], [4, 0, 1], [8, 0, -1]]) {
    if (!(all & bit)) continue;
    const p = put(g, cyl(0.1, 0.1, 0.5, 12), body, x * 0.25, 0.5 + y * 0.25, -0.72, false);
    if (x) p.rotation.z = Math.PI / 2;
    const r = put(g, cyl(0.14, 0.14, 0.07, 14), ring, x * 0.3, 0.5 + y * 0.3, -0.72, false);
    if (x) r.rotation.z = Math.PI / 2;
  }
  return g;
}

/** Three little crystals in a stone cup, lit from inside. */
function crystalLamp(): THREE.Group {
  const g = new THREE.Group();
  put(g, cyl(0.2, 0.15, 0.16, 12), mat('#66768D', 0.7), 0, 0.08, 0);
  put(g, cyl(0.23, 0.23, 0.05, 12), mat('#94A3B8', 0.6), 0, 0.17, 0);
  for (const [x, h, c, tilt] of [[0, 0.5, '#FFF1A8', 0], [-0.11, 0.32, '#C9A7FF', 0.35], [0.12, 0.36, '#FFD84D', -0.3]] as const) {
    const m = put(g, new THREE.OctahedronGeometry(0.5, 0), mat(c, 0.2, c === '#C9A7FF' ? '#8B5CF6' : '#F5A524'), x, 0.17 + h / 2, 0, false);
    m.scale.set(0.2, h, 0.2); m.rotation.z = tilt;
  }
  g.userData.glow = true;
  return g;
}
/** Shelves for the finds: a little jewel for each treasure, ten at most. */
export function findShelf(found = 3): THREE.Group {
  const g = new THREE.Group(), wood = mat('#A86B3C', 0.8), ready = blender('findshelf');
  if (ready) g.add(ready); else for (const x of [-0.44, 0.44]) put(g, rbox(0.06, 0.98, 0.3, 0.02), wood, x, 0.49, -0.35);
  if (!ready) for (const y of [0.05, 0.5, 0.95]) put(g, rbox(0.92, 0.06, 0.32, 0.02), mat('#D9A066', 0.8), 0, y, -0.35);
  const cols = ['#E5484D', '#7DD3FC', '#FFD84D', '#C9A7FF', '#7BC74D'];
  for (let i = 0; i < Math.min(10, found); i++) {
    const x = -0.32 + (i % 5) * 0.16, y = i < 5 ? 0.16 : 0.61;
    put(g, i % 3 === 0 ? sphere(0.07, 12, 10) : i % 3 === 1 ? new THREE.OctahedronGeometry(0.085, 0) : cyl(0.06, 0.07, 0.12, 10), mat(cols[i % 5], 0.35), x, y, -0.27);
  }
  return g;
}

/** Lumen, the giant crystal at the bottom of the hill, with a calm face inside. Two cells wide and three tall. */
export function lumenModel(): THREE.Group {
  const g = new THREE.Group();
  const made = figure('lumen', ['shell', 'base', 'face', 'shut', 'wide'] as const);
  if (made) {
    const lit = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: SHARED.orange, emissiveIntensity: 0.1, roughness: 0.3 });
    for (const m of made.shell.children) (m as THREE.Mesh).material = lit;
    for (const e of [made.shut, made.wide]) { e.position.sub(made.face.position); made.face.add(e); }
    const glow = put(g, sphere(0.34, 16, 12), new THREE.MeshBasicMaterial({ color: SHARED.yellow, transparent: true, opacity: 0.25 }), 0, 0.78, 0.2, false), step = blender('dais');
    if (step) { step.scale.z = 0.8; g.add(step); }
    g.add(made.shell, made.base, made.face);
    Object.assign(g.userData, { shell: lit, heart: glow, shut: [made.shut], wide: [made.wide], face: made.face });
    return g;
  }
  const shell = new THREE.MeshStandardMaterial({ color: '#FFF1A8', emissive: '#F5A524', emissiveIntensity: 0.1, roughness: 0.18, flatShading: true });
  const spike = (x: number, h: number, r: number, tilt: number, z = 0) => {
    const c = new THREE.Group();
    put(c, new THREE.CylinderGeometry(r, r * 0.82, h, 6), shell, 0, h / 2, 0);
    put(c, new THREE.ConeGeometry(r, r * 1.5, 6), shell, 0, h + r * 0.75, 0);
    c.position.set(x, 0, z); c.rotation.z = tilt; c.rotation.y = 0.5;
    g.add(c);
  };
  spike(0, 1.55, 0.62, 0);
  spike(-0.72, 0.8, 0.3, 0.35, 0.1); spike(0.74, 0.95, 0.32, -0.32, 0.05);
  spike(-0.42, 0.4, 0.22, 0.2, 0.42); spike(0.46, 0.34, 0.2, -0.25, 0.45);
  const heart = put(g, sphere(0.34, 16, 12), new THREE.MeshBasicMaterial({ color: '#FFD84D', transparent: true, opacity: 0.25 }), 0, 0.78, 0.36, false);
  heart.scale.z = 0.5;
  const face = new THREE.Group(), ink = mat('#23324A', 0.5);
  face.position.set(0, 1.12, 0.63);
  g.add(face);
  const shut: THREE.Object3D[] = [], wide: THREE.Object3D[] = [];
  for (const x of [-0.19, 0.19]) {
    const e = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 6, 14, Math.PI), ink); e.position.set(x, 0.02, 0); e.rotation.z = Math.PI; face.add(e); shut.push(e);
    const o = put(face, sphere(0.075, 14, 10), ink, x, 0, -0.01, false); o.scale.set(1, 1.2, 0.4); wide.push(o);
    const shine = put(face, sphere(0.026, 8, 6), mat('#FFFFFF', 0.2), x + 0.025, 0.035, 0.03, false); wide.push(shine);
    put(face, sphere(0.06, 10, 8), mat('#F2729B', 0.9), x * 1.7, -0.13, -0.03, false).scale.set(1, 0.6, 0.3);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 14, Math.PI), ink); smile.position.set(0, -0.11, 0.005); smile.rotation.z = Math.PI; face.add(smile);
  Object.assign(g.userData, { shell, heart, shut, wide, face });
  return g;
}

/** Toasty: a big warm stone, always fast asleep. */
export function toasty(): THREE.Group {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const made = figure('toasty', ['base', 'mouth', 'yawn'] as const);
  if (made) {
    body.add(made.base, made.mouth, made.yawn);
    made.yawn.visible = false;
    Object.assign(g.userData, { body, mouth: made.mouth, yawn: made.yawn });
    return g;
  }
  const brick = mat('#D9774B', 0.85), hot = mat('#F5A524', 0.5, '#F5A524'), ink = mat(PAL.ink, 0.5);
  const b = put(body, new THREE.SphereGeometry(0.62, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2), brick, 0, 0, 0); b.scale.set(1.15, 1.25, 0.85);
  put(body, sphere(0.2, 14, 10), brick, -0.62, 0.12, 0.12).scale.y = 0.8;
  put(body, sphere(0.2, 14, 10), brick, 0.62, 0.12, 0.12).scale.y = 0.8;
  // Warm cracks over the top and down the sides
  const crack = (pts: [number, number][]) => pts.slice(1).forEach(([x, y], i) => {
    const [px, py] = pts[i], z = (qx: number, qy: number) => 0.85 * 0.62 * Math.sqrt(Math.max(0, 1 - (qx / 0.713) ** 2 - (qy / 0.775) ** 2)) + 0.012;
    const a = new THREE.Vector3(px, py, z(px, py)), c = new THREE.Vector3(x, y, z(x, y));
    const m = put(body, new THREE.BoxGeometry(a.distanceTo(c) + 0.02, 0.045, 0.03), hot, 0, 0, 0, false);
    m.position.copy(a).lerp(c, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), c.clone().sub(a).normalize());
  });
  crack([[-0.42, 0.55], [-0.3, 0.6], [-0.24, 0.5], [-0.12, 0.62]]);
  crack([[0.5, 0.38], [0.4, 0.46], [0.42, 0.56], [0.28, 0.63]]);
  crack([[0.55, 0.12], [0.45, 0.16], [0.46, 0.25]]);
  crack([[-0.6, 0.18], [-0.5, 0.2], [-0.47, 0.3]]);
  // Shut eyes, rosy cheeks and a sleepy smile
  for (const x of [-0.18, 0.18]) {
    const e = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 14, Math.PI), ink);
    e.position.set(x, 0.4, 0.505); e.rotation.z = Math.PI; body.add(e);
    put(body, sphere(0.07, 10, 8), mat('#F2729B', 0.9), x * 1.75, 0.29, 0.475, false).scale.set(1, 0.6, 0.4);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 14, Math.PI), ink);
  mouth.position.set(0, 0.28, 0.53); mouth.rotation.z = Math.PI; body.add(mouth);
  const yawn = put(body, sphere(0.09, 14, 10), mat('#B5523B', 0.8), 0, 0.26, 0.5, false); yawn.scale.set(1, 1.2, 0.4); yawn.visible = false;
  g.userData.body = body; g.userData.mouth = mouth; g.userData.yawn = yawn;
  return g;
}
/** A string of round paper lanterns. */
function lanterns(): THREE.Group {
  const g = new THREE.Group();
  const cols = ['#F5A524', '#F2729B', '#FFD84D', '#C9A7FF', '#7DD3FC'];
  put(g, new THREE.BoxGeometry(3.1, 0.03, 0.03), mat(PAL.cream, 0.9), 0, 0.98, 0.3, false);
  cols.forEach((c, i) => {
    const x = (i - 2) * 0.62, y = i % 2 ? 0.55 : 0.68;
    put(g, cyl(0.012, 0.012, 0.98 - y, 5), mat(PAL.woodDark, 0.9), x, (0.98 + y) / 2, 0.3, false);
    put(g, sphere(0.17, 14, 12), mat(c, 0.7, c), x, y, 0.3, false).scale.y = 0.85;
    for (const d of [0.14, -0.14]) put(g, cyl(0.07, 0.07, 0.03, 10), mat('#A86B3C', 0.8), x, y + d, 0.3, false);
  });
  return g;
}
/** The Harvest Festival table, piled with berries and mushrooms. */
function feast(): THREE.Group {
  const g = new THREE.Group();
  put(g, rbox(1.7, 0.08, 0.6, 0.03), mat('#A86B3C', 0.8), 0, 0.42, 0);
  put(g, rbox(1.74, 0.03, 0.36, 0.01), mat('#E5484D', 0.95), 0, 0.47, 0);
  for (const x of [-0.7, 0.7]) put(g, rbox(0.1, 0.42, 0.44, 0.03), mat('#A86B3C', 0.8), x, 0.21, 0);
  for (let i = 0; i < 8; i++) put(g, sphere(0.075, 10, 8), mat(i % 3 ? '#E5484D' : '#8B5CF6', 0.4), -0.55 + (i % 4) * 0.11, 0.54 + Math.floor(i / 4) * 0.1, (i % 2) * 0.12 - 0.02);
  for (const [x, c] of [[0.05, '#F5A524'], [0.25, '#F2729B']] as const) {
    put(g, cyl(0.035, 0.045, 0.16, 8), mat(PAL.cream, 0.8), x, 0.55, 0.05);
    put(g, new THREE.SphereGeometry(0.11, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(c, 0.6), x, 0.61, 0.05);
  }
  put(g, cyl(0.17, 0.17, 0.12, 16), mat('#D9A066', 0.8), 0.58, 0.54, 0);
  put(g, cyl(0.175, 0.175, 0.03, 16), mat(PAL.cream, 0.8), 0.58, 0.61, 0);
  return g;
}
/** A big iced cake for the Housewarming, shown only at the party. */
export function cake(): THREE.Group {
  const g = new THREE.Group();
  put(g, cyl(0.42, 0.42, 0.05, 24), mat('#D9A066', 0.8), 0, 0.03, 0);
  put(g, cyl(0.36, 0.36, 0.26, 24), mat('#FFC2A1', 0.8), 0, 0.18, 0);
  put(g, cyl(0.37, 0.37, 0.07, 24), mat(PAL.cream, 0.7), 0, 0.32, 0);
  put(g, cyl(0.22, 0.22, 0.18, 20), mat('#FFC2A1', 0.8), 0, 0.44, 0);
  put(g, cyl(0.23, 0.23, 0.06, 20), mat(PAL.cream, 0.7), 0, 0.54, 0);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; put(g, sphere(0.05, 10, 8), mat('#E5484D', 0.4), Math.cos(a) * 0.29, 0.38, Math.sin(a) * 0.29); }
  put(g, sphere(0.07, 10, 8), mat('#E5484D', 0.4), 0, 0.61, 0);
  return g;
}

// ---------------------------------------------------------------- made in Blender (art/blender/hollow)

/** Each Blender model squashed into one shape with its colours painted on, so a piece of furniture costs one draw (two if it glows). */
const flat = new Map<string, [THREE.BufferGeometry, THREE.BufferGeometry | null]>();
let paint: THREE.MeshStandardMaterial | null = null, glowPaint: THREE.MeshStandardMaterial | null = null;
const solidPaint = () => (paint ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
const warmGlow = () => (glowPaint ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: SHARED.orange, emissiveIntensity: 0.55 }));
const of = (m: THREE.Mesh) => (m.material as THREE.Material).name;

/** Some meshes as one shape, seen from `from`. `accent` colours the parts the game paints. */
function joinUp(meshes: THREE.Mesh[], from?: THREE.Matrix4, accent?: THREE.Color): THREE.BufferGeometry | null {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], ix: number[] = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(), at = new THREE.Matrix4();
  for (const m of meshes) {
    const { position: P, normal: N, color: C } = m.geometry.attributes, base = pos.length / 3, dye = accent && of(m).startsWith('accent') ? accent : null;
    at.copy(m.matrixWorld);
    if (from) at.premultiply(from);
    nm.getNormalMatrix(at);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(at); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
      col.push(C.getX(i) * (dye?.r ?? 1), C.getY(i) * (dye?.g ?? 1), C.getZ(i) * (dye?.b ?? 1));
    }
    const I = m.geometry.index;
    for (let i = 0; i < (I ? I.count : P.count); i++) ix.push(base + (I ? I.getX(i) : i));
  }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(ix);
  return g;
}

/** The meshes in a finished Blender model, or null if the file isn't there. */
function meshesOf(name: string): THREE.Mesh[] | null {
  const src = cloneModel('hollow', name, { lod: false });
  if (!src) return null;
  src.updateMatrixWorld(true);
  const all: THREE.Mesh[] = [];
  src.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.geometry.attributes.color) all.push(m); });
  return all.length ? all : null;
}

/** A model as [solid shape, glowing shape], ready to draw many times over. */
export function shapeOf(name: string): [THREE.BufferGeometry, THREE.BufferGeometry | null] | null {
  let f = flat.get(name);
  if (!f) {
    const all = meshesOf(name), solid = all && joinUp(all.filter((m) => of(m) !== 'glow'));
    if (!all || !solid) return null;
    f = [solid, joinUp(all.filter((m) => of(m) === 'glow'))];
    flat.set(name, f);
  }
  return f;
}

/** A block of the hill: its fixed colours (earth under grass, spots on a cap) are set so that they come out right once the block's own colour goes on. */
export function blockShape(name: string, colour: string): { solid: THREE.BufferGeometry; glow: THREE.BufferGeometry | null; under: THREE.BufferGeometry | null } | null {
  const all = meshesOf(name);
  if (!all) return null;
  const parts = all.filter((m) => of(m) !== 'glow'), c = new THREE.Color(colour), un = new THREE.Color(1 / Math.max(0.05, c.r), 1 / Math.max(0.05, c.g), 1 / Math.max(0.05, c.b));
  const own = joinUp(parts.filter((m) => of(m).startsWith('accent'))), fixed = joinUp(parts.filter((m) => !of(m).startsWith('accent')));
  // Grass changes with the seasons and the earth under it doesn't, so they are drawn apart
  const under = name === 'block_grass' ? fixed : null;
  if (fixed && !under) { const C = fixed.attributes.color; for (let i = 0; i < C.count; i++) C.setXYZ(i, C.getX(i) * un.r, C.getY(i) * un.g, C.getZ(i) * un.b); }
  const g = own && fixed && !under ? mergeGeometries([own, fixed])! : own ?? fixed;
  return g ? { solid: g, glow: joinUp(all.filter((m) => of(m) === 'glow')), under } : null;
}

/** True for the paints every Blender piece shares, so that copies can be drawn together. */
export const sharedPaint = (m: THREE.Material) => m === paint || m === glowPaint || m === coldPipe;
const mesh = (geo: THREE.BufferGeometry, m: THREE.Material, cast = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; return o; };
/** These sit in deep pockets, away from the sun. */
const DEEP = /^(toasty|lumen|glow_stone)/;
/** Big things that throw a shadow. Small ones against a wall don't: there can be dozens, and nobody would miss it. */
const SHADOW = /^(tree_|door|kitchen|stove|toybox|table|cap_top|raft|dock|feast)/;
/** A copy of a finished Blender model, or null if it isn't there (then it's made in code instead). */
function blender(name: string, glow: () => THREE.Material = warmGlow): THREE.Group | null {
  const f = shapeOf(name);
  if (!f) return null;
  const g = new THREE.Group();
  g.add(mesh(f[0], solidPaint(), SHADOW.test(name)));
  if (f[1]) g.add(mesh(f[1], glow(), false));
  return g;
}

type Part = { at: THREE.Vector3; solid: THREE.BufferGeometry | null; glow: THREE.BufferGeometry | null };
const figures = new Map<string, Record<string, Part>>();
/** A Blender figure in its moving parts, each one shape and turning about its own joint. Null if the file isn't there. */
function figure<K extends string>(name: string, names: readonly K[], accent?: string, glow: () => THREE.Material = warmGlow): Record<K, THREE.Group> | null {
  const key = name + (accent ?? '');
  let f = figures.get(key);
  if (!f) {
    const all = meshesOf(name);
    if (!all) return null;
    const made: Record<string, Part> = {}, dye = accent ? new THREE.Color(accent) : undefined;
    for (const n of names) {
      let node: THREE.Object3D | null = null;
      const mine = all.filter((m) => { let o: THREE.Object3D | null = m; while (o && o.name !== n) o = o.parent; if (o) node = o; return !!o; });
      if (!node) return null;
      const at = new THREE.Vector3().setFromMatrixPosition((node as THREE.Object3D).matrixWorld), from = new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z);
      made[n] = { at, solid: joinUp(mine.filter((m) => of(m) !== 'glow'), from, dye), glow: joinUp(mine.filter((m) => of(m) === 'glow'), from, dye) };
    }
    figures.set(key, f = made);
  }
  const out = {} as Record<K, THREE.Group>;
  for (const n of names) {
    const g = out[n] = new THREE.Group(), p = f[n];
    g.position.copy(p.at);
    if (p.solid) g.add(mesh(p.solid, solidPaint(), n === 'base' && !DEEP.test(name)));
    if (p.glow) g.add(mesh(p.glow, glow(), false));
  }
  return out;
}

const squashed = new Map<string, [THREE.BufferGeometry, THREE.Material][]>();
/** Joins everything in a still model that shares a material, so a string of lanterns is a few shapes and not thirty. */
function squash(name: string, make: () => THREE.Group): THREE.Group {
  let parts = squashed.get(name);
  if (!parts) {
    const src = make(), by = new Map<THREE.Material, THREE.BufferGeometry[]>();
    src.updateMatrixWorld(true);
    src.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      g.applyMatrix4(m.matrixWorld);
      const mt = m.material as THREE.Material;
      by.set(mt, [...(by.get(mt) ?? []), g]);
    });
    parts = [...by].map(([m, gs]) => [mergeGeometries(gs)!, m]);
    squashed.set(name, parts);
  }
  const g = new THREE.Group();
  for (const [geo, m] of parts) { const mesh = new THREE.Mesh(geo, m); mesh.receiveShadow = true; mesh.castShadow = name === 'feast'; g.add(mesh); }
  return g;
}

export function buildingModel(kind: BuildingKind): THREE.Group {
  const ready = kind === 'pool' ? null : blender(kind);
  if (ready) { ready.userData.glow = kind === 'lamp' || kind === 'stove' || kind === 'shroomlamp' || kind === 'crystallamp'; return ready; }
  if (kind === 'bunting' || kind === 'lanterns' || kind === 'feast') return squash(kind, kind === 'bunting' ? bunting : kind === 'lanterns' ? lanterns : feast);
  if (kind === 'cap') return bouncyCap();
  if (kind === 'shroomlamp') return shroomLamp();
  if (kind === 'crystallamp') return crystalLamp();
  if (kind === 'findshelf') return findShelf();
  if (kind === 'pool') return warmPool();
  if (kind === 'pipe') return warmPipe(3, false);
  const g = new THREE.Group();
  const wood = mat(PAL.wood, 0.85), dark = mat(PAL.woodDark, 0.85);
  switch (kind) {
    case 'bed': {
      put(g, rbox(0.9, 0.22, 0.6, 0.06), wood, 0, 0.16, 0);
      put(g, rbox(0.86, 0.12, 0.56, 0.06), mat(PAL.cream, 0.95), 0, 0.31, 0);
      put(g, rbox(0.56, 0.1, 0.58, 0.05), mat('#6C9BD2', 0.95), 0.14, 0.36, 0);
      put(g, rbox(0.24, 0.1, 0.4, 0.05), mat('#FFFFFF', 0.95), -0.3, 0.38, 0);
      put(g, rbox(0.08, 0.5, 0.6, 0.03), dark, -0.46, 0.25, 0);
      break;
    }
    case 'lamp': {
      put(g, cyl(0.12, 0.16, 0.08, 14), mat('#8E8577', 0.7), 0, 0.04, 0);
      put(g, cyl(0.03, 0.03, 0.5, 8), dark, 0, 0.3, 0);
      put(g, sphere(0.14, 14, 10), mat('#FFE4A0', 0.3, '#FFC35A'), 0, 0.62, 0).scale.set(1, 1.15, 1);
      put(g, cone(0.22, 0.16, 14), mat(PAL.moss, 0.9), 0, 0.78, 0);
      g.userData.glow = true;
      break;
    }
    case 'table': {
      put(g, cyl(0.38, 0.38, 0.07, 18), wood, 0, 0.42, 0);
      put(g, cyl(0.06, 0.1, 0.4, 8), dark, 0, 0.2, 0);
      put(g, sphere(0.07, 10, 8), mat('#E5484D', 0.6), -0.12, 0.5, 0.1);
      put(g, sphere(0.06, 10, 8), mat('#8E5BD0', 0.6), 0.1, 0.5, 0.05);
      put(g, cyl(0.09, 0.07, 0.06, 12), mat(PAL.cream, 0.6), 0.05, 0.48, -0.15);
      break;
    }
    case 'rug': {
      put(g, cyl(0.44, 0.44, 0.03, 24), mat('#E6A0C4', 0.95), 0, 0.015, 0).scale.set(1, 1, 0.7);
      put(g, cyl(0.3, 0.3, 0.035, 24), mat('#F2C14E', 0.95), 0, 0.02, 0).scale.set(1, 1, 0.7);
      put(g, cyl(0.15, 0.15, 0.04, 24), mat('#7BAE4E', 0.95), 0, 0.025, 0).scale.set(1, 1, 0.7);
      break;
    }
    case 'door': {
      const d = put(g, rbox(0.7, 0.92, 0.12, 0.08), wood, 0, 0.46, -0.1);
      d.scale.set(1, 1, 1);
      for (const x of [-0.18, 0, 0.18]) put(g, new THREE.BoxGeometry(0.03, 0.86, 0.14), dark, x, 0.46, -0.1);
      put(g, sphere(0.05, 10, 8), mat(PAL.amber, 0.3), 0.22, 0.46, -0.02);
      put(g, cyl(0.35, 0.35, 0.12, 20, ), wood, 0, 0.92, -0.1).rotation.x = Math.PI / 2;
      break;
    }
    case 'kitchen': {
      put(g, rbox(0.86, 0.5, 0.5, 0.05), mat(PAL.cream, 0.7), 0, 0.25, -0.05);
      put(g, rbox(0.9, 0.06, 0.54, 0.03), wood, 0, 0.52, -0.05);
      put(g, cyl(0.13, 0.12, 0.14, 14), mat('#5B6B7A', 0.4), -0.18, 0.62, -0.05);
      put(g, cyl(0.1, 0.08, 0.08, 14), mat('#E5484D', 0.5), 0.2, 0.59, -0.05);
      for (const x of [-0.2, 0.2]) put(g, rbox(0.32, 0.34, 0.03, 0.02), mat('#E8D7B8', 0.7), x, 0.25, 0.21);
      break;
    }
    case 'stove': {
      put(g, rbox(0.66, 0.6, 0.5, 0.12), mat('#8C5A3C', 0.75), 0, 0.3, -0.05);
      put(g, rbox(0.34, 0.24, 0.05, 0.06), mat('#3A2A22', 0.8), 0, 0.26, 0.21);
      put(g, sphere(0.12, 12, 8), mat('#FFB347', 0.4, '#FF8A1F'), 0, 0.24, 0.18).scale.set(1, 0.8, 0.4);
      put(g, cyl(0.07, 0.07, 0.4, 10), mat('#5B4A40', 0.7), 0.18, 0.78, -0.1);
      g.userData.glow = true;
      break;
    }
    case 'toybox': {
      put(g, rbox(0.7, 0.38, 0.46, 0.06), mat('#F2C14E', 0.6), 0, 0.19, 0);
      put(g, rbox(0.74, 0.08, 0.5, 0.04), mat('#E5484D', 0.6), 0, 0.42, 0);
      put(g, sphere(0.11, 12, 10), mat('#4CC9F0', 0.4), -0.2, 0.56, 0);
      put(g, rbox(0.14, 0.14, 0.14, 0.03), mat('#7BAE4E', 0.5), 0.16, 0.54, 0.05).rotation.y = 0.5;
      break;
    }
    case 'broom': {
      put(g, rbox(0.5, 0.86, 0.36, 0.06), wood, 0, 0.43, -0.1);
      put(g, rbox(0.4, 0.74, 0.04, 0.03), dark, 0, 0.43, 0.09);
      const handle = put(g, cyl(0.025, 0.025, 0.8, 8), mat('#C9A86A', 0.8), 0.34, 0.42, 0.1);
      handle.rotation.z = -0.25;
      put(g, cone(0.12, 0.26, 10), mat('#E8C46A', 0.95), 0.42, 0.06, 0.1);
      break;
    }
    case 'bridge': {
      for (let i = 0; i < 4; i++) put(g, rbox(0.23, 0.08, 1.1, 0.03), i % 2 ? wood : mat('#C8925C', 0.85), -0.36 + i * 0.24, -0.04, 0);
      for (const z of [-0.5, 0.5]) put(g, cyl(0.025, 0.025, 1, 6), mat('#E8D7B8', 0.9), 0, 0.12, z).rotation.z = Math.PI / 2;
      break;
    }
  }
  return g;
}

/** A see-through planning ghost for a building waiting to be made. */
export function ghostOf(obj: THREE.Object3D): THREE.Object3D {
  const c = obj.clone(true);
  const ghost = new THREE.MeshStandardMaterial({ color: '#FAF6EC', transparent: true, opacity: 0.45, depthWrite: false });
  c.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = ghost; m.castShadow = false; } });
  return c;
}

// ---------------------------------------------------------------- finds, snacks and farms

export function itemModel(kind: Res | 'mess'): THREE.Object3D {
  const ready = blender(`item_${kind}`);
  if (ready) { if (kind === 'gem') ready.userData.spin = ready.children[0]; return ready; }
  const g = new THREE.Group();
  switch (kind) {
    case 'stone': put(g, new THREE.DodecahedronGeometry(0.12, 0), mat('#A39A8B', 0.85), 0, 0.1, 0); break;
    case 'wood': {
      const l = put(g, cyl(0.07, 0.07, 0.34, 10), mat(PAL.wood, 0.85), 0, 0.07, 0);
      l.rotation.z = Math.PI / 2;
      put(g, cyl(0.055, 0.055, 0.345, 10), mat('#E8C9A0', 0.85), 0, 0.07, 0).rotation.z = Math.PI / 2;
      break;
    }
    case 'food': {
      put(g, sphere(0.08, 10, 8), mat('#E5484D', 0.5), -0.05, 0.08, 0);
      put(g, sphere(0.07, 10, 8), mat('#8E5BD0', 0.5), 0.06, 0.07, 0.03);
      put(g, sphere(0.06, 10, 8), mat('#E5484D', 0.5), 0.02, 0.15, -0.02);
      break;
    }
    case 'gem': {
      const gem = put(g, new THREE.OctahedronGeometry(0.13, 0), mat('#C9A7FF', 0.15, '#8E5BD0'), 0, 0.16, 0);
      gem.scale.y = 1.4;
      g.userData.spin = gem;
      break;
    }
    case 'mess': {
      put(g, cyl(0.3, 0.3, 0.02, 14), mat('#6B4A33', 0.95), 0, 0.01, 0).scale.set(1, 1, 0.6);
      for (const [x, z] of [[-0.12, 0.05], [0.1, -0.04], [0.02, 0.1]]) put(g, sphere(0.05, 8, 6), mat('#5A3E2B', 0.95), x, 0.03, z).scale.y = 0.5;
      break;
    }
  }
  return g;
}

/** Berries (outside) or mushrooms (underground), at stage 0 bare, 1 growing, 2 ready. */
export function plantModel(kind: FarmKind, stage: 0 | 1 | 2, grow: number): THREE.Group {
  if (kind === 'tree') {
    const t = blender(stage === 0 ? 'tree_1' : stage === 1 ? 'tree_2' : 'tree_3');
    if (t && stage === 1) t.scale.setScalar(0.65 + grow * 0.45);
    return t ?? treeModel(stage, grow);
  }
  const ready = kind === 'giant' ? null : blender(`${kind}_${stage === 0 ? 0 : stage === 2 ? 3 : grow < 0.5 ? 1 : 2}`);
  if (ready) return ready;
  const g = new THREE.Group();
  if (kind === 'giant') {
    const mound = blender('giant_0');
    if (mound && stage === 0) return mound;
    if (mound) {
      const m = bouncyCap();
      m.scale.setScalar(stage === 2 ? 1 : 0.3 + grow * 0.6);
      m.position.y = 0.04;
      if (stage === 1) g.add(mound);
      g.add(m);
      return g;
    }
    // A crumbly mound, a button mushroom, then a whopper
    put(g, cyl(0.34, 0.4, 0.09, 16), mat('#A86B3C', 0.95), 0, 0.045, 0);
    if (stage === 0) { for (const x of [-0.1, 0.1]) put(g, sphere(0.05, 10, 8), mat('#F2729B', 0.6), x, 0.12, 0.08); return g; }
    const m = bouncyCap();
    m.scale.setScalar(stage === 2 ? 1 : 0.3 + grow * 0.6);
    m.position.y = 0.05;
    g.add(m);
    if (stage === 2) for (const x of [-0.36, 0.36]) put(g, sphere(0.07, 10, 8), mat('#F5A524', 0.6), x, 0.12, 0.2);
    return g;
  }
  // A tilled patch
  put(g, rbox(0.9, 0.08, 0.7, 0.04), mat(kind === 'berries' ? '#6B4A33' : '#4A3A44', 0.95), 0, 0.04, 0);
  if (stage === 0) return g;
  const k = stage === 2 ? 1 : 0.35 + grow * 0.6;
  if (kind === 'berries') {
    const bush = new THREE.Group();
    put(bush, sphere(0.26, 14, 10), mat('#4E9A2A', 0.9), 0, 0.24, 0);
    put(bush, sphere(0.18, 12, 8), mat('#5DB143', 0.9), -0.18, 0.18, 0.05);
    put(bush, sphere(0.18, 12, 8), mat('#5DB143', 0.9), 0.18, 0.18, -0.03);
    if (stage === 2) for (const [x, y, z] of [[-0.12, 0.34, 0.2], [0.1, 0.4, 0.18], [0.2, 0.24, 0.16], [-0.22, 0.2, 0.16], [0.02, 0.22, 0.24]]) put(bush, sphere(0.055, 8, 6), mat('#E5484D', 0.4), x, y, z);
    bush.scale.setScalar(k);
    g.add(bush);
  } else {
    const caps = ['#E8A33D', '#E6A0C4', '#B48CF2'];
    [[-0.22, 0.9], [0.05, 1.2], [0.26, 0.8]].forEach(([x, s], i) => {
      const m = new THREE.Group();
      put(m, cyl(0.04, 0.05, 0.22, 8), mat(PAL.cream, 0.8), 0, 0.11, 0);
      put(m, new THREE.SphereGeometry(0.12, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(caps[i], 0.6, stage === 2 ? caps[i] : undefined), 0, 0.2, 0).scale.y = 0.8;
      m.position.x = x;
      m.scale.setScalar(s * k);
      g.add(m);
    });
  }
  return g;
}

/** An acorn in the grass, a sapling, then a round tree big enough for wood. */
export function treeModel(stage: 0 | 1 | 2, grow: number): THREE.Group {
  const g = new THREE.Group();
  put(g, cyl(0.3, 0.34, 0.07, 14), mat('#A86B3C', 0.95), 0, 0.035, 0);
  if (stage === 0) {
    put(g, sphere(0.1, 12, 10), mat('#B5523B', 0.6), 0, 0.15, 0).scale.y = 1.2;
    put(g, new THREE.SphereGeometry(0.115, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(PAL.woodDark, 0.9), 0, 0.18, 0);
    put(g, cyl(0.015, 0.015, 0.08, 6), mat(PAL.woodDark, 0.9), 0, 0.32, 0);
    return g;
  }
  const t = new THREE.Group();
  const trunk = mat('#A86B3C', 0.85), dark = mat('#5DB143', 0.9), light = mat('#86CC63', 0.9);
  if (stage === 1) {
    put(t, cyl(0.03, 0.045, 0.5, 8), trunk, 0, 0.25, 0);
    put(t, sphere(0.17, 12, 10), light, 0, 0.55, 0);
    put(t, sphere(0.11, 10, 8), dark, 0.12, 0.42, 0.04);
    t.scale.setScalar(0.7 + grow * 0.7);
  } else {
    put(t, cyl(0.09, 0.13, 0.8, 10), trunk, 0, 0.4, 0);
    put(t, sphere(0.42, 16, 12), dark, 0, 1.05, 0);
    put(t, sphere(0.27, 14, 10), light, -0.24, 0.95, 0.14);
    put(t, sphere(0.25, 14, 10), light, 0.22, 1.2, 0.12);
  }
  g.add(t);
  return g;
}

/** Two logs bobbing down the river. */
export function driftwood(): THREE.Group {
  const g = new THREE.Group();
  for (const [x, y, z] of [[0, 0, 0], [0.34, 0.04, 0.22]]) put(g, cyl(0.1, 0.1, 0.8, 12), mat('#A86B3C', 0.85), x, y, z).rotation.z = Math.PI / 2;
  return g;
}

/** A store spot: a wooden crate rack that fills up as things are stored. */
export function storeRack(): THREE.Group {
  const ready = blender('store');
  if (ready) return ready;
  const g = new THREE.Group();
  put(g, rbox(0.92, 0.06, 0.6, 0.02), mat(PAL.woodDark, 0.85), 0, 0.03, -0.1);
  for (const x of [-0.43, 0.43]) put(g, rbox(0.06, 0.8, 0.06, 0.02), mat(PAL.woodDark, 0.85), x, 0.4, -0.36);
  put(g, rbox(0.92, 0.05, 0.3, 0.02), mat(PAL.wood, 0.85), 0, 0.55, -0.3);
  return g;
}

// ---------------------------------------------------------------- the world around

export function raft(): THREE.Group {
  const ready = blender('raft');
  if (ready) return ready;
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) put(g, cyl(0.09, 0.09, 1.1, 10), mat(i % 2 ? PAL.wood : '#C8925C', 0.85), -0.36 + i * 0.18, 0, 0).rotation.x = Math.PI / 2;
  put(g, cyl(0.025, 0.025, 0.9, 6), mat(PAL.woodDark, 0.8), 0, 0.45, 0);
  const sail = put(g, new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshStandardMaterial({ color: PAL.cream, side: THREE.DoubleSide, roughness: 0.9 }), 0.05, 0.55, 0.02);
  sail.rotation.y = Math.PI / 2;
  return g;
}

/** The dock where visitors land. */
export function dockModel(): THREE.Group {
  const ready = blender('dock');
  if (ready) return ready;
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) put(g, rbox(0.26, 0.08, 1.2, 0.03), mat(i % 2 ? PAL.wood : '#C8925C', 0.85), -0.3 + i * 0.3, 0, 0);
  for (const x of [-0.4, 0.4]) put(g, new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8), mat(PAL.woodDark, 0.85), x, -0.35, 0.55);
  return g;
}

/** The Hollow's round front door in the bank. `userData.door` swings open. Only when its Blender model is there. */
export function frontDoor(): THREE.Group | null {
  const made = figure('front_door', ['base', 'door'] as const);
  if (!made) return null;
  const g = new THREE.Group();
  g.add(made.base, made.door);
  g.userData.door = made.door;
  return g;
}

let coolPaint: THREE.MeshStandardMaterial | null = null;
/** The Glow Stone on the far shore of Glowworm Lake. */
export function glowStone(): THREE.Group {
  const g = new THREE.Group();
  coolPaint ??= new THREE.MeshStandardMaterial({ vertexColors: true, emissive: SHARED.blue, emissiveIntensity: 0.6, roughness: 0.25 });
  const made = figure('glow_stone', ['base', 'stone'] as const, undefined, () => coolPaint!);
  if (made) { g.add(made.base, made.stone); g.userData.spin = made.stone; return g; }
  const glowMat = new THREE.MeshStandardMaterial({ color: '#7FE3FF', emissive: '#1FA9DD', emissiveIntensity: 0.9, roughness: 0.2, flatShading: true });
  const stone = put(g, new THREE.DodecahedronGeometry(0.6, 0), glowMat, 0, 0.55, 0);
  stone.scale.set(1, 1.2, 0.8);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const c = put(g, new THREE.OctahedronGeometry(0.16, 0), glowMat, Math.cos(a) * 0.62, 0.15, Math.sin(a) * 0.3);
    c.scale.y = 1.8;
  }
  g.userData.spin = stone;
  return g;
}

/** Old Granite's pointer: a bouncing arrow over the next thing to do. */
export function pointer(): THREE.Group {
  const g = new THREE.Group();
  const a = put(g, cone(0.2, 0.34, 4), mat('#F2C14E', 0.4, '#C98A12'), 0, 0, 0, false);
  a.rotation.x = Math.PI;
  return g;
}

/** A floating picture bubble (a feeling, a find) drawn onto a sprite. */
export function bubbleSprite(svgMarkup: string, size = 0.7): THREE.Sprite {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const img = new Image();
  img.onload = () => {
    const c = cv.getContext('2d')!;
    c.fillStyle = '#FAF6EC';
    c.beginPath(); c.arc(64, 58, 52, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(52, 104); c.lineTo(64, 126); c.lineTo(76, 104); c.fill();
    c.strokeStyle = 'rgba(43,35,32,.25)'; c.lineWidth = 4;
    c.beginPath(); c.arc(64, 58, 52, 0, Math.PI * 2); c.stroke();
    c.drawImage(img, 22, 16, 84, 84);
    tex.needsUpdate = true;
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup.replace('class="icon" ', ''))}`;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.scale.set(size, size, 1);
  s.renderOrder = 10;
  return s;
}
