/**
 * The Sparkle System for v1. Ships fly on one flat plane (y = 0) so nobody
 * gets lost upside down. Planets sit just below that plane, so you fly over
 * them and see each tiny round world whole, with its landing ring standing
 * on top. Asteroids in the belt bonk you away; nothing can crash.
 */
import * as THREE from 'three';
import { cone, cyl, mat, put, rbox, sphere } from '../../hub/toy';
import type { PlanetId } from './jobs';
import { joint, rockShape, show, toy } from './art';
import { granGalaxy, owl, penguin, whale } from './models';

export interface Planet {
  id: PlanetId;
  name: string;
  x: number; z: number; r: number;
  colour: string;
  /** Centre height (below the flight plane). */
  y: number;
  group: THREE.Group;
  spin: THREE.Group;
  /** Landing ring: centre, and the way you fly through it. */
  ring: { x: number; z: number; dir: number; mesh: THREE.Object3D };
  /** Ring-race course: ring centres looping round the planet. */
  course: { x: number; z: number; dir: number }[];
}

export interface LockedPlanet { id: string; name: string; x: number; z: number; r: number }

export interface SystemWorld {
  group: THREE.Group;
  planets: Planet[];
  planet(id: PlanetId): Planet;
  locked: LockedPlanet[];
  rocks: { x: number; z: number; r: number }[];
  /** The Magpies' comet nest, hidden until the last job. */
  nest: THREE.Group;
  nestAt: { x: number; z: number };
  edge: number;
  /** Pushes a circle out of rocks; says if it bonked. */
  collide(p: { x: number; z: number }, r: number): { hit: boolean; nx: number; nz: number };
  update(dt: number, t: number): void;
}

export const PLANET_DEFS: { id: PlanetId; name: string; x: number; z: number; r: number; colour: string }[] = [
  { id: 'jellybean', name: 'Jellybean', x: 0, z: 0, r: 16, colour: '#F2729B' },
  { id: 'hootle', name: 'Hootle Moon', x: 170, z: -150, r: 13, colour: '#5DB143' },
  { id: 'fizz', name: 'Fizz', x: -190, z: -135, r: 17, colour: '#7DD3FC' },
];
export const BELT = { inner: 98, outer: 124 };

function glowTexture(inner: string, outer = 'rgba(0,0,0,0)'): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const glowCache = new Map<string, THREE.CanvasTexture>();
export function glow(colour: string, size: number, opacity = 1): THREE.Sprite {
  let t = glowCache.get(colour);
  if (!t) { t = glowTexture(colour); glowCache.set(colour, t); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size);
  return s;
}

/** Places an object on a sphere's surface, standing up along the normal. */
function onSurface(parent: THREE.Object3D, obj: THREE.Object3D, r: number, lat: number, lon: number, sink = 0) {
  const n = new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon));
  obj.position.copy(n).multiplyScalar(r - sink);
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
  parent.add(obj);
  return obj;
}

const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

function lollipop(col: string): THREE.Group {
  const g = new THREE.Group();
  put(g, cyl(0.12, 0.12, 2.4, 8), mat('#FFFFFF', 0.4), 0, 1.2, 0);
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d')!;
  x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, 64, 64);
  x.strokeStyle = col; x.lineWidth = 7; x.beginPath();
  for (let a = 0; a < 14; a += 0.2) { const r = a * 2.2; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
  x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.3, 24), [mat(col, 0.3), new THREE.MeshStandardMaterial({ map: t, roughness: 0.3 }), new THREE.MeshStandardMaterial({ map: t, roughness: 0.3 })]);
  disc.rotation.x = Math.PI / 2;
  disc.position.y = 2.9;
  disc.castShadow = true;
  g.add(disc);
  return g;
}

function pine(scale = 1): THREE.Group {
  const g = new THREE.Group();
  put(g, cyl(0.15, 0.2, 0.8, 8), mat('#A86B3C', 0.7), 0, 0.4, 0);
  for (let i = 0; i < 3; i++) put(g, cone(1.0 - i * 0.22, 1.2, 10), mat(i % 2 ? '#5DB143' : '#5DB143', 0.6), 0, 1.0 + i * 0.65, 0);
  g.scale.setScalar(scale);
  return g;
}

function buildPlanet(def: (typeof PLANET_DEFS)[number], idx: number): Planet {
  const group = new THREE.Group();
  const y = -(def.r + 8);
  group.position.set(def.x, y, def.z);
  const spin = new THREE.Group();
  group.add(spin);
  const R = rng(idx * 101 + 7);
  const top = new THREE.Group(); // landmarks at the north pole (doesn't spin)
  top.position.y = def.r - 0.2;
  group.add(top);
  const anims: ((dt: number, t: number) => void)[] = [];
  // The whole world as one Blender toy: `planet` turns, `top` stands still
  const world = toy(`planet_${def.id}`);
  if (world) {
    const still = toy(`planet_${def.id}`)!;
    for (const n of ['top', 'vane', 'lamp']) joint(world, n).removeFromParent();
    joint(still, 'planet').removeFromParent();
    spin.add(world); group.add(still);
    if (def.id === 'hootle') { const vane = joint(still, 'vane'); anims.push((_dt, t) => { vane.rotation.y = Math.sin(t * 0.5) * 0.9; }); }
    if (def.id === 'fizz') { const lamp = joint(still, 'lamp'); anims.push((dt) => { lamp.rotation.y += dt * 1.4; }); }
  }

  if (def.id === 'jellybean') {
    if (!world) {
    put(spin, sphere(def.r, 48, 32), mat(def.colour, 0.55), 0, 0, 0);
    const candy = ['#F2729B', '#FFC2A1', '#C9A7FF', '#9EE6C9', '#FFF1A8'];
    for (let i = 0; i < 26; i++) {
      const hill = new THREE.Mesh(sphere(2 + R() * 2.5, 18, 12), mat(candy[i % candy.length], 0.5));
      onSurface(spin, hill, def.r, (R() - 0.5) * 2.6, R() * Math.PI * 2, 1.4 + R());
      hill.scale.y = 0.55;
    }
    for (let i = 0; i < 22; i++) onSurface(spin, lollipop(['#E5484D', '#3BA7E8', '#7BC74D', '#C9A7FF'][i % 4]), def.r, (R() - 0.5) * 2.4, R() * Math.PI * 2, 0.1);
    for (let i = 0; i < 30; i++) { const gd = new THREE.Mesh(cone(0.45, 0.7, 12), mat(candy[(i + 2) % candy.length], 0.3)); onSurface(spin, gd, def.r, (R() - 0.5) * 2.8, R() * Math.PI * 2, 0); }
    }
    // Courier HQ: a tin-rocket tower with a parcel sign, and Gran Galaxy outside
    const hq = new THREE.Group();
    if (!world) {
    put(hq, cyl(2.4, 2.8, 4.2, 28), mat('#FFFFFF', 0.4), 0, 2.1, 0);
    put(hq, new THREE.TorusGeometry(2.45, 0.22, 8, 28), mat('#E5484D', 0.4), 0, 3.3, 0).rotation.x = Math.PI / 2;
    put(hq, cone(2.4, 2.8, 28), mat('#E5484D', 0.4), 0, 5.6, 0);
    put(hq, sphere(0.3, 10, 8), mat('#F5A524', 0.2, '#F5A524'), 0, 7.1, 0, false);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; put(hq, cyl(0.45, 0.45, 0.1, 16), mat('#7DD3FC', 0.1, '#3B5BDB'), Math.cos(a) * 2.42, 2.6, Math.sin(a) * 2.42, false).rotation.set(Math.PI / 2, 0, -a + Math.PI / 2); }
    const box = put(hq, rbox(1.4, 1.2, 1.2, 0.12), mat('#D9A066', 0.6), 0, 1.0, 2.8);
    put(hq, rbox(1.45, 0.16, 1.25, 0.03), mat('#E5484D', 0.4), 0, 1.0, 2.8, false); void box;
    }
    const gran = granGalaxy(); gran.position.set(3.6, world ? 1 : 0, 2); gran.rotation.y = 0.5; gran.scale.setScalar(1.2);
    if (world) anims.push((_dt, t) => { gran.position.y = 1 + Math.sin(t * 1.6) * 0.1; });
    hq.add(gran);
    top.add(hq);
    // Candy-stripe ring round the planet
    const ringC = document.createElement('canvas'); ringC.width = 256; ringC.height = 4;
    const rx = ringC.getContext('2d')!; for (let i = 0; i < 16; i++) { rx.fillStyle = i % 2 ? '#F2729B' : '#FFFFFF'; rx.fillRect(i * 16, 0, 16, 4); }
    const rt = new THREE.CanvasTexture(ringC); rt.colorSpace = THREE.SRGBColorSpace;
    const pr = new THREE.Mesh(new THREE.TorusGeometry(def.r + 5, 0.5, 8, 80), new THREE.MeshStandardMaterial({ map: rt, roughness: 0.4 }));
    pr.rotation.x = Math.PI / 2 + 0.35;
    group.add(pr);
    anims.push((dt) => (pr.rotation.z += dt * 0.08));
  } else if (def.id === 'hootle') {
    if (!world) {
    put(spin, sphere(def.r, 48, 32), mat(def.colour, 0.7), 0, 0, 0);
    for (let i = 0; i < 14; i++) { const cr = new THREE.Mesh(cyl(1.4 + R(), 1.6 + R(), 0.5, 18), mat('#5DB143', 0.8)); onSurface(spin, cr, def.r, (R() - 0.5) * 2.6, R() * Math.PI * 2, 0.3); }
    for (let i = 0; i < 48; i++) onSurface(spin, pine(0.8 + R() * 0.7), def.r, (R() - 0.5) * 2.7, R() * Math.PI * 2, 0.1);
    }
    // Owl post office: a hollow tree house with a red post box and owls
    const po = new THREE.Group();
    if (!world) {
    put(po, cyl(2.0, 2.6, 5, 16), mat('#A86B3C', 0.8), 0, 2.5, 0);
    put(po, sphere(3.2, 18, 12), mat('#5DB143', 0.6), 0, 6, 0).scale.set(1, 0.75, 1);
    put(po, cyl(0.9, 0.9, 0.2, 18), mat('#A86B3C', 0.8), 0, 2.4, 2.1, false).rotation.x = Math.PI / 2 - 0.15;
    put(po, rbox(0.7, 1.1, 0.6, 0.15), mat('#E5484D', 0.4), 2.4, 0.6, 1.6);
    }
    for (const [x, yy, z] of [[1.8, 4.6, 1.6], [-1.9, 4.2, 1.4], [0, 3.6, 2.3]]) { const o = owl(['#A86B3C', '#D9A066', '#A86B3C'][Math.floor(x + 2) % 3]); o.position.set(x, yy, z); o.scale.setScalar(0.9); po.add(o); }
    top.add(po);
  } else {
    if (!world) {
    put(spin, sphere(def.r, 48, 32), new THREE.MeshPhysicalMaterial({ color: def.colour, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.1 }), 0, 0, 0);
    // Floating islands bob just above the sea
    for (let i = 0; i < 7; i++) {
      const isl = new THREE.Group();
      put(isl, sphere(1.6, 16, 10), mat('#FFF1A8', 0.8), 0, 0, 0).scale.set(1, 0.45, 1);
      put(isl, sphere(1.3, 16, 10), mat('#7BC74D', 0.6), 0, 0.35, 0).scale.set(1, 0.3, 1);
      put(isl, cyl(0.1, 0.12, 1.4, 6), mat('#A86B3C'), 0.3, 1.1, 0);
      put(isl, sphere(0.6, 10, 8), mat('#5DB143', 0.6), 0.3, 1.9, 0).scale.set(1.3, 0.5, 1.3);
      onSurface(spin, isl, def.r + 1.4, (R() - 0.5) * 2.2, R() * Math.PI * 2);
    }
    }
    // Whale post office: a lighthouse on a big island at the top, with penguins
    const lh = new THREE.Group();
    if (!world) {
    put(lh, sphere(4, 22, 14), mat('#FFF1A8', 0.8), 0, -0.6, 0).scale.set(1, 0.4, 1);
    put(lh, cyl(1, 1.4, 5, 18), mat('#FFFFFF', 0.4), 0, 2.4, 0);
    for (const yy of [1.4, 3.2]) put(lh, cyl(1.25 - yy * 0.06, 1.3 - yy * 0.06, 0.6, 18), mat('#3BA7E8', 0.4), 0, yy, 0, false);
    put(lh, sphere(0.9, 14, 10), mat('#FFF1A8', 0.2, '#FFF1A8'), 0, 5.5, 0, false);
    put(lh, cone(1.2, 1, 18), mat('#E5484D', 0.4), 0, 6.5, 0);
    }
    for (const [x, z] of [[2.6, 1], [-2.4, 1.6], [1.4, -2.6]]) { const p = penguin(); p.position.set(x, 0.6, z); p.rotation.y = Math.atan2(x, z); lh.add(p); }
    top.add(lh);
    const w = whale();
    group.add(w);
    anims.push((_dt, t) => {
      const a = t * 0.35;
      const up = Math.max(0, Math.sin(t * 0.9)) * 4;
      w.position.set(Math.cos(a) * (def.r + 1 + up * 0.4), Math.sin(t * 0.9) * 3, Math.sin(a) * (def.r + 1 + up * 0.4));
      w.rotation.set(0, -a, Math.cos(t * 0.9) * 0.4);
      (w.userData.tail as THREE.Object3D).rotation.x = (w.userData.tailRest as number) + Math.sin(t * 4) * 0.3;
    });
    // Bubbles rising off the sea
    const bub: THREE.Mesh[] = [];
    const bm = new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.45, roughness: 0, clearcoat: 1, depthWrite: false });
    for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(sphere(0.3 + R() * 0.5, 12, 8), bm); b.userData.seed = R() * 100; group.add(b); bub.push(b); }
    anims.push((_dt, t) => {
      for (const b of bub) {
        const s = b.userData.seed as number, k = (t * 0.15 + s) % 1;
        const lat = (s * 0.37) % 1.4, lon = s * 2.1;
        const rr = def.r + k * 14;
        b.position.set(Math.cos(lat) * Math.cos(lon) * rr, Math.sin(lat) * rr + k * 4, Math.cos(lat) * Math.sin(lon) * rr);
        b.scale.setScalar(1 - k * 0.6);
      }
    });
  }
  group.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).receiveShadow = true; });

  // Landing ring stands on top of the planet, facing Jellybean (or north)
  const dir = def.id === 'jellybean' ? Math.PI : Math.atan2(-def.x, -def.z) + Math.PI;
  const ringMesh = toy('landing_ring') ?? new THREE.Group();
  if (!ringMesh.children.length) ringMesh.add(new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.45, 12, 48), new THREE.MeshStandardMaterial({ color: '#F5A524', emissive: '#F5A524', emissiveIntensity: 0.7, roughness: 0.3 })));
  // Just before the pole, so you fly through it and on over the landmark
  const rxz = { x: def.x - Math.sin(dir) * 10, z: def.z - Math.cos(dir) * 10 };
  ringMesh.position.set(rxz.x, 0, rxz.z);
  ringMesh.rotation.y = dir;
  const glowRing = glow('#FFF1A8', 16, 0.5);
  ringMesh.add(glowRing);
  // Course for the ring race: 8 rings in a loop round the planet
  const course: Planet['course'] = [];
  const CR = def.r + 22;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 2;
    const wob = i % 2 ? 4 : -3;
    course.push({ x: def.x + Math.cos(a) * (CR + wob), z: def.z + Math.sin(a) * (CR + wob), dir: Math.atan2(-Math.sin(a), Math.cos(a)) });
  }
  return {
    id: def.id, name: def.name, x: def.x, z: def.z, r: def.r, colour: def.colour, y, group, spin,
    ring: { x: rxz.x, z: rxz.z, dir, mesh: ringMesh },
    course,
    ...{ anims },
  } as Planet & { anims: typeof anims };
}

export function buildSystem(): SystemWorld {
  const group = new THREE.Group();
  const anims: ((dt: number, t: number) => void)[] = [];

  // Stars: a far shell of points, and some big soft "sticker" stars
  {
    const N = 2200, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    const R = rng(3);
    const palette = [new THREE.Color('#FFFFFF'), new THREE.Color('#FFF1A8'), new THREE.Color('#BFE6FF'), new THREE.Color('#F2729B')];
    for (let i = 0; i < N; i++) {
      const u = R() * 2 - 1, a = R() * Math.PI * 2, r = 700 + R() * 200;
      const s = Math.sqrt(1 - u * u);
      pos.set([Math.cos(a) * s * r, u * r * 0.7 - 120, Math.sin(a) * s * r], i * 3);
      const c = palette[i % 4]; col.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 2.4, vertexColors: true, sizeAttenuation: false, depthWrite: false }));
    group.add(pts);
    const twinkles: THREE.Sprite[] = [];
    for (let i = 0; i < 70; i++) {
      const s = glow(['#FFF1A8', '#BFE6FF', '#F2729B'][i % 3], 6 + R() * 8, 0.8);
      const a = R() * Math.PI * 2, r = 250 + R() * 300;
      s.position.set(Math.cos(a) * r, -40 - R() * 120, Math.sin(a) * r);
      s.userData.ph = R() * 6;
      group.add(s); twinkles.push(s);
    }
    anims.push((_dt, t) => { for (const s of twinkles) (s.material as THREE.SpriteMaterial).opacity = 0.5 + Math.sin(t * 2 + (s.userData.ph as number)) * 0.35; });
    // Nebula clouds below the plane
    const neb = ['#F2729B', '#2EC4B6', '#C9A7FF', '#F2729B', '#7DD3FC'];
    for (let i = 0; i < 16; i++) {
      const s = glow(neb[i % neb.length], 220 + R() * 260, 0.22 + R() * 0.12);
      const a = R() * Math.PI * 2, r = 80 + R() * 420;
      s.position.set(Math.cos(a) * r, -180 - R() * 120, Math.sin(a) * r);
      group.add(s);
    }
    // The Sparkle Sun
    const sun = put(group, sphere(40, 32, 20), new THREE.MeshBasicMaterial({ color: '#FFF1A8' }), 420, -60, -620, false);
    sun.add(glow('#FFF1A8', 260, 0.9));
  }

  // Planets
  const planets = PLANET_DEFS.map((d, i) => buildPlanet(d, i));
  for (const p of planets) { group.add(p.group); group.add(p.ring.mesh); for (const a of (p as Planet & { anims: typeof anims }).anims) anims.push(a); }

  // Planets for later, far away with a "Soon" glow
  const locked: LockedPlanet[] = [
    { id: 'snowglobe', name: 'Snowglobe', x: 330, z: 70, r: 15 },
    { id: 'gizmo', name: 'Gizmo', x: -345, z: 85, r: 15 },
    { id: 'toastie', name: 'Toastie', x: 40, z: 300, r: 15 },
  ];
  for (const l of locked) {
    const g = new THREE.Group();
    g.position.set(l.x, -(l.r + 8), l.z);
    if (l.id === 'snowglobe') {
      put(g, sphere(l.r * 0.8, 32, 20), mat('#CBD5E1', 0.6), 0, -l.r * 0.2, 0);
      g.add(new THREE.Mesh(new THREE.SphereGeometry(l.r, 32, 20), new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.25, roughness: 0, clearcoat: 1, depthWrite: false })));
      for (let i = 0; i < 6; i++) { const t = pine(1.2); const a = i; t.position.set(Math.cos(a) * 5, l.r * 0.55, Math.sin(a) * 5); g.add(t); }
    } else if (l.id === 'gizmo') {
      put(g, sphere(l.r, 32, 20), new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.35, metalness: 0.5 }), 0, 0, 0);
      for (let i = 0; i < 10; i++) { const b = rbox(2, 3 + (i % 4) * 1.5, 2, 0.2); const m = new THREE.Mesh(b, mat(['#CBD5E1', '#3BA7E8', '#FFD84D'][i % 3], 0.4)); onSurface(g, m, l.r, 0.6 + (i % 3) * 0.3, i * 0.63, 0); }
    } else {
      put(g, sphere(l.r, 32, 20), mat('#F5A524', 0.8), 0, 0, 0);
      for (let i = 0; i < 12; i++) { const d = new THREE.Mesh(sphere(3, 14, 10), mat('#D9A066', 0.8)); onSurface(g, d, l.r, 0.3 + (i % 4) * 0.25, i * 0.52, 2); d.scale.y = 0.5; }
    }
    group.add(g);
  }

  // Asteroid belt round Jellybean, with clear lanes towards each planet
  const rocks: SystemWorld['rocks'] = [];
  {
    const R = rng(42);
    const lanes = planets.filter((p) => p.id !== 'jellybean').map((p) => Math.atan2(p.z, p.x)).concat([Math.atan2(-330, 0), Math.atan2(70, 330), Math.atan2(85, -345), Math.atan2(300, 40), Math.atan2(290, -150)]); // the last is the Star Lane to Comet Central
    // Five Blender rocks when they are in, or one plain shape
    const made = [1, 2, 3, 4, 5].map(rockShape).filter((g) => g !== null);
    const shapes: THREE.BufferGeometry[] = made.length ? made : [new THREE.IcosahedronGeometry(1, 1)];
    const stone = new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: !made.length, vertexColors: !!made.length });
    const insts = shapes.map((geo) => new THREE.InstancedMesh(geo, stone, Math.ceil(260 / shapes.length)));
    const cols = made.length ? ['#FFFFFF', '#FFF4DC', '#CBD5E1', '#C9A7FF', '#D9C9A8'] : ['#B9AE9A', '#B9AE9A', '#94A3B8', '#C9A7FF', '#94A3B8'];
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    let n = 0;
    for (let tries = 0; n < 260 && tries < 4000; tries++) {
      const a = R() * Math.PI * 2;
      if (lanes.some((l) => Math.abs(Math.atan2(Math.sin(a - l), Math.cos(a - l))) < 0.14)) continue;
      const d = BELT.inner + R() * (BELT.outer - BELT.inner);
      const r = 1.2 + R() * R() * 4;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (rocks.some((k) => Math.hypot(k.x - x, k.z - z) < k.r + r + 2.5)) continue;
      const yy = (R() - 0.5) * 3;
      e.set(R() * 6, R() * 6, R() * 6); q.setFromEuler(e);
      m.compose(new THREE.Vector3(x, yy, z), q, new THREE.Vector3(r, r * (0.7 + R() * 0.3), r));
      const inst = insts[n % insts.length], k = Math.floor(n / insts.length);
      inst.setMatrixAt(k, m);
      inst.setColorAt(k, new THREE.Color(cols[(n + k) % cols.length]));
      rocks.push({ x, z, r: r * 0.95 });
      n++;
    }
    insts.forEach((inst, i) => { inst.count = Math.floor((n - 1 - i) / insts.length) + 1; inst.castShadow = true; group.add(inst); });
    anims.push((dt) => { for (const inst of insts) inst.rotation.y += dt * 0.004; });
    // The belt turns slowly; rocks' collision positions follow it
    let ang = 0;
    const base = rocks.map((k) => ({ ...k }));
    anims.push((dt) => {
      ang += dt * 0.004;
      const c = Math.cos(-ang), s = Math.sin(-ang);
      for (let i = 0; i < rocks.length; i++) { rocks[i].x = base[i].x * c - base[i].z * s; rocks[i].z = base[i].x * s + base[i].z * c; }
    });
  }

  // The Magpie nest: a comet with a shiny twig nest, far north
  const nestAt = { x: 0, z: -330 };
  const nest = new THREE.Group();
  nest.position.set(nestAt.x, -10, nestAt.z);
  const nestToy = toy('magpie_nest');
  if (nestToy) { show(nestToy, 'sorting', false); nest.add(nestToy); }
  {
    const tail = glow('#2EC4B6', 90, 0.6); tail.position.set(0, 0, -40); tail.scale.set(60, 40, 1); nest.add(tail);
  }
  if (!nestToy) {
    put(nest, sphere(9, 28, 18), mat('#BFE6FF', 0.4), 0, 0, 0);
    for (let i = 0; i < 26; i++) { const tw = put(nest, cyl(0.25, 0.25, 9, 6), mat(i % 3 ? '#A86B3C' : '#FFD84D', 0.5, i % 3 ? undefined : '#F5A524'), 0, 9.4, 0); tw.rotation.set(Math.PI / 2, 0, (i / 26) * Math.PI * 2); tw.position.set(Math.cos(i) * 3.6, 9.4 + (i % 3) * 0.4, Math.sin(i) * 3.6); }
    for (let i = 0; i < 12; i++) put(nest, sphere(0.6, 10, 8), new THREE.MeshStandardMaterial({ color: ['#FFD84D', '#CBD5E1', '#F2729B'][i % 3], metalness: 0.7, roughness: 0.2 }), Math.cos(i * 0.52) * 2, 10.2, Math.sin(i * 0.52) * 2, false);
  }
  nest.visible = false;
  nest.userData.live = true;
  group.add(nest);

  return {
    group, planets, locked, rocks, nest, nestAt, edge: 420,
    planet: (id) => planets.find((p) => p.id === id)!,
    collide(p, r) {
      let hit = false, nx = 0, nz = 0;
      for (const k of rocks) {
        const dx = p.x - k.x, dz = p.z - k.z, d = Math.hypot(dx, dz), min = k.r + r;
        if (d < min && d > 1e-4) { p.x = k.x + (dx / d) * min; p.z = k.z + (dz / d) * min; nx = dx / d; nz = dz / d; hit = true; }
      }
      return { hit, nx, nz };
    },
    update(dt, t) {
      for (const p of planets) p.spin.rotation.y += dt * 0.05;
      for (const p of planets) { p.ring.mesh.scale.setScalar(1 + Math.sin(t * 3) * 0.03); }
      nest.rotation.y += dt * 0.1;
      for (const a of anims) a(dt, t);
    },
  };
}
