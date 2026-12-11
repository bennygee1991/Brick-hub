/**
 * The far worlds of Galaxy Adventures (Stage 7). Each is its own flying area
 * with a landing ring at its station, a Star Lane home, three finds and its
 * own weather (weather.ts):
 *
 * - Crystal Cove: an ice world with a research station, icebergs, ice-cave
 *   arches and ice storms that blow you sideways.
 * - Redrock: a desert world with canyons, mesas and mining towns, and dust
 *   storms that cut how far you can see.
 * - Astro Mining Zone: an asteroid field with mining rigs round Old Lumpy, a
 *   giant asteroid whose gravity pulls you in.
 * - Neon Nova: a city planet of glowing towers and busy sky-lanes, with bumpy
 *   air low over the city and gales now and then.
 * - Galaxy Edge: the strange quiet edge of the galaxy, with a Gravity Bubble
 *   and solar storms that make the radar fuzzy.
 *
 * Everything here is original to Comet Couriers.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cone, cyl, mat, put, rbox, sphere } from '../../hub/toy';
import { penguin, whale } from './models';
import {
  bobFinds, buoy, circleCollide, makeFind, makeGate, meteorShower, onSurface, PALETTES, rng, spinGates, trafficShip,
  type Find, type Gate, type Region, type RegionId,
} from './regions';
import { glow } from './system';
import { makeWeather, type Weather } from './weather';
import type { RadarDot } from './hud';

/** Plain glowing colours are shared, so the scenery can be merged into fewer draws (see bake.ts). */
const basicCache = new Map<string, THREE.MeshBasicMaterial>();
const basic = (color: string, twoSided = false) => {
  const k = color + (twoSided ? '2' : '');
  let m = basicCache.get(k);
  if (!m) { m = new THREE.MeshBasicMaterial({ color, side: twoSided ? THREE.DoubleSide : THREE.FrontSide }); basicCache.set(k, m); }
  return m;
};

type Solid = { x: number; z: number; r: number };

/** A landing ring in front of a world's station, facing the Star Lane. */
function landingRing(colour: string): THREE.Mesh {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.45, 12, 48), new THREE.MeshStandardMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.7, roughness: 0.3 }));
  ring.position.set(0, 0, 14);
  ring.rotation.y = Math.PI;
  ring.add(glow('#FFFFFF', 16, 0.35));
  return ring;
}

/** A big planet under the flying plane, with a spinning surface to dress. */
function bigPlanet(group: THREE.Group, PR: number, colour: string, rough = 0.6) {
  const planet = new THREE.Group();
  planet.position.set(0, -(PR + 8), 0);
  group.add(planet);
  const spin = new THREE.Group();
  planet.add(spin);
  put(spin, sphere(PR, 64, 40), mat(colour, rough), 0, 0, 0);
  const top = new THREE.Group();
  top.position.y = PR - 0.2;
  planet.add(top);
  return { planet, spin, top };
}

function farGlows(group: THREE.Group, R: () => number, cols: string[], opacity = 0.16) {
  for (let i = 0; i < 10; i++) { const s = glow(cols[i % cols.length], 240 + R() * 200, opacity); const a = R() * 6.28, r = 100 + R() * 320; s.position.set(Math.cos(a) * r, -170 - R() * 100, Math.sin(a) * r); group.add(s); }
}

/** Keeps scenery out of the way in from the Star Lane, round the landing ring, and off the finds. */
const clearOf = (x: number, z: number, finds: { x: number; z: number }[] = []) =>
  (Math.abs(x) < 34 && z > -10 && z < 320) || Math.hypot(x, z) < 40 || finds.some((f) => Math.hypot(f.x - x, f.z - z) < 24);

interface WorldParts {
  id: RegionId; group: THREE.Group; solid: Solid[]; gates: Gate[]; finds: Find[]; ring: THREE.Mesh;
  weather: Weather; spotName: string; edge?: number; dots: RadarDot[];
  tick?(dt: number, t: number): void;
  shower?: boolean;
}

function finishWorld(w: WorldParts): Region {
  for (const g of w.gates) w.group.add(g.group);
  for (const f of w.finds) w.group.add(f.obj);
  w.group.add(w.ring);
  w.group.add(w.weather.group);
  const shower = w.shower ? meteorShower(w.group, w.id.length * 13 + 5) : null;
  const region: Region = {
    id: w.id, group: w.group, edge: w.edge ?? 360, gates: w.gates, finds: w.finds, palette: PALETTES[w.id], events: [],
    spots: [{ id: 'land', kind: 'land', name: w.spotName, x: 0, z: 14, dir: Math.PI, r: 6 }],
    weather: w.weather,
    collide: (p, r) => circleCollide(w.solid, p, r),
    update(dt, t, at) {
      w.ring.scale.setScalar(1 + Math.sin(t * 3) * 0.03);
      spinGates(w.gates, dt, t);
      bobFinds(w.finds, dt, t);
      w.tick?.(dt, t);
      if (shower?.update(dt, { x: 0, z: 0 })) region.events.push('shower');
      const ev = w.weather.update(dt, t, at ?? { x: 0, z: 0 });
      if (ev) region.events.push('storm-' + ev);
    },
    dots: () => w.dots,
  };
  return region;
}

// ---------------------------------------------------------------- Crystal Cove

function iceChunk(R: () => number, r: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), new THREE.MeshStandardMaterial({ color: R() > 0.5 ? '#D6F3FF' : '#BFE7FF', roughness: 0.15, metalness: 0.05, flatShading: true }));
  m.scale.set(1, 0.55 + R() * 0.3, 1 + R() * 0.4);
  m.rotation.set(R() * 0.4, R() * 6, R() * 0.4);
  m.castShadow = true;
  return m;
}

function crystalCluster(): THREE.Group {
  const g = new THREE.Group();
  const cols = ['#9EE7FF', '#C9A7FF', '#7FD8FF'];
  for (let i = 0; i < 7; i++) {
    const c = put(g, cone(0.5 + (i % 3) * 0.25, 2.5 + (i % 4) * 0.8, 6), mat(cols[i % 3], 0.1, cols[i % 3]), 0, 0, 0, false);
    c.position.set(Math.cos(i * 0.9) * 0.9, 1, Math.sin(i * 0.9) * 0.9);
    c.rotation.set(Math.cos(i) * 0.5, 0, Math.sin(i) * 0.5);
  }
  put(g, sphere(1.3, 10, 8), mat('#E2E8F0', 0.6), 0, -0.2, 0).scale.y = 0.5;
  g.add(glow('#9EE7FF', 9, 0.6));
  return g;
}

function iceWhale(): THREE.Group {
  const g = new THREE.Group();
  const w = whale(); w.scale.setScalar(0.5); g.add(w);
  const ice = new THREE.Mesh(new THREE.IcosahedronGeometry(3.6, 1), new THREE.MeshPhysicalMaterial({ color: '#D6F3FF', roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false }));
  ice.scale.set(1.3, 0.9, 1);
  g.add(ice);
  return g;
}

function igloo(): THREE.Group {
  const g = new THREE.Group();
  put(g, cyl(3.2, 3.4, 0.6, 20), mat('#E6F6FF', 0.3), 0, -0.3, 0);
  put(g, new THREE.SphereGeometry(1.8, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#FBFBF8', 0.4), 0, 0, 0);
  const door = put(g, new THREE.CylinderGeometry(0.7, 0.7, 1.2, 14, 1, false, 0, Math.PI), mat('#FBFBF8', 0.4), 0, 0.4, 1.4);
  door.rotation.z = Math.PI / 2; door.rotation.y = Math.PI / 2;
  for (let i = 0; i < 3; i++) put(g, new THREE.TorusGeometry(1.8 - i * 0.45, 0.04, 4, 24, Math.PI), mat('#CFE3F5', 0.5), 0, 0, 0, false).rotation.y = i;
  return g;
}

export function buildCrystal(): Region {
  const group = new THREE.Group();
  const R = rng(919);
  const PR = 44;
  const { planet, spin, top } = bigPlanet(group, PR, '#E6F6FF', 0.3);
  for (let i = 0; i < 16; i++) { const p = new THREE.Mesh(cyl(4 + R() * 5, 4 + R() * 5, 0.4, 24), mat(i % 2 ? '#BFE7FF' : '#9ED8F5', 0.15)); onSurface(spin, p, PR, (R() - 0.5) * 2.6, R() * Math.PI * 2, 0.15); }
  for (let i = 0; i < 70; i++) { const c = new THREE.Mesh(cone(0.6 + R() * 0.8, 2 + R() * 4, 6), mat(R() > 0.5 ? '#D6F3FF' : '#A9DDF7', 0.1)); onSurface(spin, c, PR, (R() - 0.5) * 2.8, R() * Math.PI * 2, -0.3); }
  // The research station on top: a white dome, dishes and a tower, with penguin scientists
  put(top, cyl(5.5, 6, 0.6, 32), mat('#CFE3F5', 0.4), 0, 0.3, 0);
  put(top, new THREE.SphereGeometry(3.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#FBFBF8', 0.3), 0, 0.6, 0);
  put(top, cyl(3.25, 3.25, 0.3, 24), mat('#3A86FF', 0.3, '#1E4FA8'), 0, 1.6, 0);
  put(top, cyl(0.25, 0.3, 5, 8), mat('#94A3B8', 0.3), -4.4, 2.8, -1);
  const lamp = put(top, sphere(0.35, 10, 8), mat('#FF5A5F', 0.2, '#FF5A5F'), -4.4, 5.4, -1, false);
  for (const [x, z, a] of [[3.8, -2.4, 0.6], [4.2, 1.8, -0.4]]) { const d = put(top, new THREE.SphereGeometry(1.1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.5), mat('#E2E8F0', 0.3), x, 1.6, z); d.rotation.set(-1.1, a, 0); put(top, cyl(0.12, 0.12, 1.2, 6), mat('#94A3B8'), x, 0.9, z); }
  const folk: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) { const p = penguin(); p.scale.setScalar(0.9); const a = i * 1.5 + 0.3; p.position.set(Math.cos(a) * 6.8, 0.6, Math.sin(a) * 6.8); p.rotation.y = -a - Math.PI / 2; p.userData.ph = i; top.add(p); folk.push(p); }
  // A frosty ring round the planet
  put(planet, new THREE.TorusGeometry(PR + 10, 0.7, 8, 120), mat('#BFEFFF', 0.2, '#5EB8E8'), 0, 0, 0, false).rotation.x = Math.PI / 2 - 0.22;
  const findSpots = [{ x: -220, z: -120 }, { x: 210, z: -180 }, { x: -160, z: 200 }];
  const solid: Solid[] = [];
  // Icebergs drifting at flying height
  const bergs: { m: THREE.Mesh; ph: number }[] = [];
  for (let i = 0; i < 26; i++) {
    const a = R() * Math.PI * 2, d = 80 + R() * 250;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (clearOf(x, z, findSpots) || solid.some((k) => Math.hypot(k.x - x, k.z - z) < k.r + 8)) continue;
    const r = 3 + R() * 4;
    const m = iceChunk(R, r); m.position.set(x, (R() - 0.5) * 2, z); group.add(m);
    bergs.push({ m, ph: R() * 6 });
    solid.push({ x, z, r: r * 0.9 });
  }
  // Ice-cave arches to fly through
  for (const [x, z, a] of [[-110, -40, 0.3], [130, 80, -0.5]] as const) {
    const arch = new THREE.Group(); arch.position.set(x, -6, z); arch.rotation.y = a;
    const icy = new THREE.MeshStandardMaterial({ color: '#BFE7FF', roughness: 0.1, flatShading: true });
    put(arch, new THREE.TorusGeometry(13, 2.6, 6, 18, Math.PI), icy, 0, 0, 0);
    for (let k = 0; k < 6; k++) put(arch, cone(0.5, 2.5, 5), mat('#E6F6FF', 0.1), -10 + k * 4, 12.5 - Math.abs(k - 2.5) * 1.6, 0, false).rotation.z = Math.PI;
    group.add(arch);
    for (const sd of [-1, 1]) solid.push({ x: x + Math.cos(a) * 13 * sd, z: z - Math.sin(a) * 13 * sd, r: 3 });
  }
  // Northern lights high above
  for (let i = 0; i < 6; i++) { const s = glow(i % 2 ? '#5EE0C8' : '#7BC74D', 160, 0.12); s.position.set(-250 + i * 100, 90 + (i % 3) * 20, -300); s.scale.set(160, 50, 1); group.add(s); }
  farGlows(group, R, ['#5EB8E8', '#7C5CFF', '#BFEFFF']);
  const finds = [
    makeFind('crystals', 'Glowing ice crystals', 'Glowing ice crystals! They shine in the dark like little lamps.', findSpots[0].x, findSpots[0].z, crystalCluster(), 1.5),
    makeFind('icewhale', 'A whale in the ice', 'A friendly space whale, napping in an iceberg! Shh, don’t wake it.', findSpots[1].x, findSpots[1].z, iceWhale(), 2),
    makeFind('igloo', 'A floating igloo', 'An igloo on a floating ice floe! Made from blocks of snow.', findSpots[2].x, findSpots[2].z, igloo(), 1),
  ];
  const weather = makeWeather({
    kind: 'ice', seed: 41, firstCalm: 14, fogColour: '#DDEFFF', fogMax: 0.008, tint: '#E6F4FF', tintMax: 0.28, windMax: 7,
    particles: { colour: '#FFFFFF', count: 520, size: 0.7, fall: 7 },
  });
  return finishWorld({
    id: 'crystal', group, solid, finds, weather, spotName: 'Crystal Cove Station', ring: landingRing('#5EB8E8'),
    gates: [makeGate('central', 0, 300, 0)],
    dots: [{ x: 0, z: 0, colour: '#E6F6FF', size: PR * 0.45 }],
    tick(dt, t) {
      spin.rotation.y += dt * 0.025;
      (lamp.material as THREE.MeshStandardMaterial).emissiveIntensity = Math.sin(t * 4) > 0 ? 1.5 : 0.2;
      for (const p of folk) p.position.y = 0.6 + Math.abs(Math.sin(t * 2.5 + (p.userData.ph as number))) * 0.25;
      for (const b of bergs) b.m.rotation.y += dt * 0.05 * Math.sin(b.ph);
    },
  });
}

// ---------------------------------------------------------------- Redrock

function rover(): THREE.Group {
  const g = new THREE.Group();
  put(g, rbox(3, 1, 2, 0.2), mat('#E2E8F0', 0.4), 0, 0.6, 0);
  put(g, rbox(1.2, 0.8, 1.2, 0.2), mat('#FFC93C', 0.4), 0.6, 1.5, 0);
  for (const x of [-1.1, 0, 1.1]) for (const z of [-1.1, 1.1]) { const w = put(g, cyl(0.45, 0.45, 0.35, 12), mat('#2B2F45', 0.6), x, 0, z); w.rotation.x = Math.PI / 2; }
  put(g, cyl(0.05, 0.05, 1.4, 6), mat('#94A3B8'), -1, 1.6, 0.5);
  const dish = put(g, new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2.5), mat('#FBFBF8', 0.3), -1, 2.3, 0.5); dish.rotation.x = -0.8;
  return g;
}

function spaceCactus(): THREE.Group {
  const g = new THREE.Group();
  put(g, sphere(2, 12, 8), mat('#C2703A', 0.8), 0, -1.2, 0).scale.y = 0.4;
  put(g, cyl(0.7, 0.8, 4, 10), mat('#5DB143', 0.6), 0, 1, 0);
  for (const sd of [-1, 1]) { put(g, cyl(0.45, 0.45, 1.6, 8), mat('#5DB143', 0.6), sd * 1.1, 1.2 + sd * 0.4, 0).rotation.z = Math.PI / 2; put(g, cyl(0.42, 0.42, 1.6, 8), mat('#5DB143', 0.6), sd * 1.8, 1.8 + sd * 0.4, 0); }
  put(g, sphere(0.45, 10, 8), mat('#F2729B', 0.4, '#F2729B'), 0, 3.2, 0, false);
  return g;
}

function fossil(): THREE.Group {
  const g = new THREE.Group();
  put(g, new THREE.DodecahedronGeometry(2.6, 0), mat('#C9A27A', 0.9), 0, 0, 0).scale.set(1, 1, 0.5);
  for (let i = 0; i < 4; i++) { const t = put(g, new THREE.TorusGeometry(1.6 - i * 0.35, 0.16, 6, 24, Math.PI * 1.6), mat('#F4E4C9', 0.6), 0, 0, 1.25, false); t.rotation.z = i * 1.2; }
  return g;
}

export function buildRedrock(): Region {
  const group = new THREE.Group();
  const R = rng(5150);
  const PR = 48;
  const { spin, top } = bigPlanet(group, PR, '#D9733A', 0.85);
  // Canyons, mesas and dunes
  for (let i = 0; i < 18; i++) { const c = new THREE.Mesh(rbox(1.2 + R() * 1.5, 0.5, 14 + R() * 12, 0.2), mat('#8A3B1E', 0.9)); onSurface(spin, c, PR, (R() - 0.5) * 2.4, R() * Math.PI * 2, 0.1); c.rotateY(R() * 3); }
  for (let i = 0; i < 40; i++) { const h = 1.5 + R() * 3; const m = new THREE.Mesh(cyl(1.5 + R() * 2.5, 2 + R() * 3, h, 10), mat(R() > 0.5 ? '#B5532A' : '#C9662F', 0.9)); onSurface(spin, m, PR, (R() - 0.5) * 2.6, R() * Math.PI * 2, -h / 2 + 0.6); }
  for (let i = 0; i < 20; i++) { const d = new THREE.Mesh(sphere(3 + R() * 3, 12, 8), mat('#E8A060', 0.9)); d.scale.y = 0.25; onSurface(spin, d, PR, (R() - 0.5) * 2.6, R() * Math.PI * 2, 0); }
  // Little mining towns of round huts
  for (let town = 0; town < 3; town++) {
    const lat = (R() - 0.5) * 1.6, lon = R() * Math.PI * 2;
    for (let k = 0; k < 6; k++) { const hut = new THREE.Group(); put(hut, new THREE.SphereGeometry(1.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#FFE3A8', 0.5), 0, 0, 0); put(hut, sphere(0.25, 8, 6), mat('#FFC93C', 0.3, '#FFB84D'), 0, 0.6, 1.05, false); onSurface(spin, hut, PR, lat + (R() - 0.5) * 0.16, lon + (R() - 0.5) * 0.2, 0.1); }
  }
  // Redrock Outpost on top: a landing pad, a tower with a flag, a water tank
  put(top, cyl(5.5, 6, 0.6, 28), mat('#94A3B8', 0.5), 0, 0.3, 0);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; put(top, sphere(0.25, 8, 6), mat('#FFB84D', 0.3, '#FFB84D'), Math.cos(a) * 5.2, 0.7, Math.sin(a) * 5.2, false); }
  put(top, rbox(1.4, 7, 1.4, 0.2), mat('#E2E8F0', 0.4), 4, 3.8, -3);
  const flag = put(top, rbox(2.2, 1.2, 0.08, 0.05), mat('#E8443A', 0.5), 5.2, 6.8, -3);
  put(top, cyl(1.6, 1.6, 2.6, 16), mat('#5EB8E8', 0.3), -4, 1.6, -2.5);
  put(top, cyl(1.7, 1.7, 0.3, 16), mat('#2B2F45', 0.5), -4, 3, -2.5);
  const findSpots = [{ x: 230, z: -140 }, { x: -230, z: -90 }, { x: 120, z: 220 }];
  const solid: Solid[] = [];
  // Floating boulders
  const rocks: { m: THREE.Mesh; s: number }[] = [];
  for (let i = 0; i < 24; i++) {
    const a = R() * Math.PI * 2, d = 80 + R() * 250;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (clearOf(x, z, findSpots) || solid.some((k) => Math.hypot(k.x - x, k.z - z) < k.r + 8)) continue;
    const r = 2.5 + R() * 3.5;
    const m = put(group, new THREE.DodecahedronGeometry(r, 0), new THREE.MeshStandardMaterial({ color: R() > 0.5 ? '#A0522D' : '#C2703A', roughness: 0.9, flatShading: true }), x, (R() - 0.5) * 2, z);
    m.rotation.set(R() * 3, R() * 3, R() * 3);
    rocks.push({ m, s: (R() - 0.5) * 0.4 });
    solid.push({ x, z, r: r * 0.9 });
  }
  // Dust devils: spinning columns of sand that wander about (you can fly through them)
  const devils: { g: THREE.Group; a: number; d: number; sp: number }[] = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group();
    for (let k = 0; k < 4; k++) put(g, new THREE.ConeGeometry(2 + k * 1.2, 4, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#E8B07A', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }), 0, k * 3.2 - 6, 0, false).rotation.x = Math.PI;
    group.add(g);
    devils.push({ g, a: R() * 6.28, d: 120 + R() * 180, sp: (R() > 0.5 ? 1 : -1) * (0.03 + R() * 0.03) });
  }
  farGlows(group, R, ['#E8843A', '#B5532A', '#FFB84D']);
  const sun = put(group, sphere(30, 24, 16), basic('#FFD08A'), 380, -60, -560, false);
  sun.add(glow('#FFB84D', 220, 0.8));
  const finds = [
    makeFind('rover', 'An old rover', 'An old rover! Explorers drove it here long ago. It still beeps.', findSpots[0].x, findSpots[0].z, rover(), 1),
    makeFind('cactus', 'A space cactus', 'A space cactus on a floating rock! It only needs a drink once a year.', findSpots[1].x, findSpots[1].z, spaceCactus(), 1),
    makeFind('fossil', 'A shell fossil', 'A fossil shell! It is millions of years old.', findSpots[2].x, findSpots[2].z, fossil(), 1.5),
  ];
  const weather = makeWeather({
    kind: 'dust', seed: 77, firstCalm: 14, fogColour: '#D98A50', fogMax: 0.02, tint: '#C8703A', tintMax: 0.32, windMax: 5,
    particles: { colour: '#F2B27A', count: 650, size: 0.9, fall: 1.2 },
  });
  return finishWorld({
    id: 'redrock', group, solid, finds, weather, spotName: 'Redrock Outpost', ring: landingRing('#FFB84D'),
    gates: [makeGate('central', 0, 300, 0)],
    dots: [{ x: 0, z: 0, colour: '#D9733A', size: PR * 0.45 }],
    tick(dt, t) {
      spin.rotation.y += dt * 0.02;
      flag.rotation.y = Math.sin(t * 3) * 0.25;
      for (const r of rocks) r.m.rotation.y += dt * r.s;
      for (const d of devils) { d.a += dt * d.sp; d.g.position.set(Math.cos(d.a) * d.d, 0, Math.sin(d.a) * d.d); d.g.rotation.y += dt * 4; }
    },
  });
}

// ---------------------------------------------------------------- Astro Mining Zone

function miningRig(R: () => number): THREE.Group {
  const g = new THREE.Group();
  put(g, cyl(5, 5.5, 1.2, 8), mat('#64748B', 0.5), 0, -1, 0);
  put(g, rbox(2.4, 9, 2.4, 0.2), mat('#FFC93C', 0.4), 0, 3.5, 0);
  for (let k = 0; k < 4; k++) put(g, rbox(2.6, 0.2, 2.6, 0.05), mat('#2B2F45', 0.5), 0, k * 2.2, 0);
  const arm = put(g, rbox(8, 0.6, 0.6, 0.1), mat('#E8843A', 0.4), 3.5, 7.6, 0);
  void arm;
  put(g, cyl(0.06, 0.06, 4, 4), mat('#94A3B8'), 7, 5.6, 0);
  put(g, rbox(1.6, 1.2, 1.6, 0.2), mat(R() > 0.5 ? '#3A86FF' : '#7BC74D', 0.5), 7, 3.2, 0);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; put(g, sphere(0.3, 8, 6), mat('#FFB84D', 0.3, '#FFB84D'), Math.cos(a) * 5.2, -0.3, Math.sin(a) * 5.2, false); }
  return g;
}

function goldenRock(): THREE.Group {
  const g = new THREE.Group();
  put(g, new THREE.DodecahedronGeometry(2.4, 0), new THREE.MeshStandardMaterial({ color: '#FFC93C', metalness: 0.7, roughness: 0.25, emissive: '#8A6212', emissiveIntensity: 0.4, flatShading: true }), 0, 0, 0);
  g.add(glow('#FFE680', 12, 0.6));
  return g;
}

function geode(): THREE.Group {
  const g = new THREE.Group();
  const shell = new THREE.SphereGeometry(2.4, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62);
  put(g, shell, new THREE.MeshStandardMaterial({ color: '#8E8572', roughness: 0.9, side: THREE.DoubleSide }), 0, 0, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 9; i++) put(g, cone(0.35, 1.4, 6), mat('#B48CF2', 0.1, '#7C5CFF'), Math.cos(i) * 1.2, Math.sin(i * 1.7) * 1.2, -0.6, false).rotation.x = -Math.PI / 2;
  g.add(glow('#B48CF2', 8, 0.5));
  return g;
}

function lostHelmet(): THREE.Group {
  const g = new THREE.Group();
  put(g, sphere(1.6, 18, 14), mat('#FBFBF8', 0.3), 0, 0, 0);
  const visor = put(g, new THREE.SphereGeometry(1.62, 18, 12, -0.9, 1.8, 0.7, 1.1), new THREE.MeshStandardMaterial({ color: '#FFB84D', metalness: 0.6, roughness: 0.15 }), 0, 0, 0);
  void visor;
  put(g, cyl(1.3, 1.4, 0.4, 18), mat('#3A86FF', 0.4), 0, -1.4, 0);
  put(g, sphere(0.25, 8, 6), mat('#FF5A5F', 0.2, '#FF5A5F'), 0, 1.7, 0, false);
  return g;
}

export function buildMining(): Region {
  const group = new THREE.Group();
  const R = rng(4242);
  // A dim brown giant far below: the old planet the asteroids came from
  const below = put(group, sphere(120, 40, 24), mat('#5C4A3A', 0.9), 160, -260, -120, false);
  below.receiveShadow = false;
  const findSpots = [{ x: 220, z: -200 }, { x: -60, z: -300 }, { x: 250, z: 150 }];
  const solid: Solid[] = [];
  // Old Lumpy: a giant asteroid whose gravity pulls ships in
  const LUMP = { x: -170, z: -110 };
  const lumpy = new THREE.Group(); lumpy.position.set(LUMP.x, -4, LUMP.z); group.add(lumpy);
  put(lumpy, new THREE.DodecahedronGeometry(24, 1), new THREE.MeshStandardMaterial({ color: '#8E8572', roughness: 0.95, flatShading: true }), 0, 0, 0).scale.set(1, 0.8, 1.1);
  for (let i = 0; i < 10; i++) { const c = put(lumpy, cyl(2 + R() * 3, 2.5 + R() * 3, 0.6, 12), mat('#6E6656', 0.9), 0, 0, 0, false); const a = R() * 6.28, b = (R() - 0.5) * 2; c.position.set(Math.cos(a) * Math.cos(b) * 23, Math.sin(b) * 18, Math.sin(a) * Math.cos(b) * 23); c.lookAt(0, 0, 0); c.rotateX(Math.PI / 2); }
  const lumpRig = miningRig(R); lumpRig.position.y = 19; lumpRig.scale.setScalar(0.8); lumpy.add(lumpRig);
  const pullRing = put(group, new THREE.RingGeometry(118, 120, 96), new THREE.MeshBasicMaterial({ color: '#B48CF2', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }), LUMP.x, -2, LUMP.z, false);
  pullRing.rotation.x = -Math.PI / 2;
  solid.push({ x: LUMP.x, z: LUMP.z, r: 25 });
  // The asteroid field
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: '#A39882', roughness: 0.9, flatShading: true });
  const N = 70;
  const field = new THREE.InstancedMesh(rockGeo, rockMat, N);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), eu = new THREE.Euler();
  let n = 0;
  for (let i = 0; i < 200 && n < N; i++) {
    const a = R() * Math.PI * 2, d = 70 + R() * 270;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (clearOf(x, z, findSpots) || Math.hypot(x - LUMP.x, z - LUMP.z) < 40 || solid.some((k) => Math.hypot(k.x - x, k.z - z) < k.r + 7)) continue;
    const r = 1.8 + R() * 3.6;
    m4.compose(ps.set(x, (R() - 0.5) * 3, z), q.setFromEuler(eu.set(R() * 3, R() * 3, R() * 3)), sc.set(r, r * (0.7 + R() * 0.4), r));
    field.setMatrixAt(n++, m4);
    solid.push({ x, z, r: r * 0.95 });
  }
  field.count = n;
  field.castShadow = true;
  group.add(field);
  // Mining rigs on rocky platforms
  for (const [x, z] of [[150, -60], [-90, 150], [60, -190]] as const) { const r = miningRig(R); r.position.set(x, 0, z); group.add(r); solid.push({ x, z, r: 6 }); }
  // Digger Depot: the landing station at the middle
  const depot = new THREE.Group(); depot.position.set(0, -6, -6); group.add(depot);
  put(depot, cyl(9, 10, 3, 10), mat('#64748B', 0.5), 0, 0, 0);
  put(depot, rbox(6, 4, 6, 0.4), mat('#FFC93C', 0.4), 0, 3, -2);
  put(depot, cyl(0.3, 0.3, 8, 8), mat('#94A3B8'), 3, 5, -4);
  const depotLamp = put(depot, sphere(0.5, 10, 8), mat('#7BC74D', 0.2, '#7BC74D'), 3, 9.2, -4, false);
  solid.push({ x: 0, z: -6, r: 8 });
  // Ore barges trundling round
  const barges: { g: THREE.Group; r: number; sp: number; a: number }[] = [];
  ['#E8843A', '#FFC93C', '#94A3B8'].forEach((c, i) => {
    const g = trafficShip(c); g.scale.set(2, 1.4, 2.4);
    const box = put(g, rbox(1.6, 1, 1.6, 0.1), mat('#8E8572', 0.8), 0, 1, -0.5); void box;
    group.add(g);
    barges.push({ g, r: 110 + i * 70, sp: (i % 2 ? 1 : -1) * 0.06, a: R() * 6 });
  });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.2; const b = buoy(i % 2 ? '#FFC93C' : '#E8843A'); b.position.set(Math.cos(a) * 60, 0, Math.sin(a) * 60); if (clearOf(b.position.x, b.position.z)) continue; group.add(b); solid.push({ x: b.position.x, z: b.position.z, r: 1.2 }); }
  farGlows(group, R, ['#8E8572', '#5B6B99', '#C88B4E'], 0.14);
  const finds = [
    makeFind('golden', 'A golden asteroid', 'A golden asteroid! It shines like treasure. The miners will be so pleased.', findSpots[0].x, findSpots[0].z, goldenRock(), 1.5),
    makeFind('geode', 'A crystal geode', 'A geode! Plain rock outside, and sparkly purple crystals inside.', findSpots[1].x, findSpots[1].z, geode(), 1.5),
    makeFind('helmet', 'A lost helmet', 'A miner’s lost helmet! Let’s tell Digger at the depot.', findSpots[2].x, findSpots[2].z, lostHelmet(), 1.5),
  ];
  const weather = makeWeather({ kind: 'gravity', seed: 9, storms: false, wells: [{ x: LUMP.x, z: LUMP.z, range: 120, strength: 8 }] });
  return finishWorld({
    id: 'mining', group, solid, finds, weather, spotName: 'Digger Depot', ring: landingRing('#FFC93C'), shower: true,
    gates: [makeGate('central', 0, 300, 0)],
    dots: [{ x: LUMP.x, z: LUMP.z, colour: '#8E8572', size: 12 }, { x: 0, z: -6, colour: '#FFC93C', size: 4 }],
    tick(dt, t) {
      lumpy.rotation.y += dt * 0.03;
      (pullRing.material as THREE.MeshBasicMaterial).opacity = 0.15 + Math.sin(t * 2) * 0.08;
      (depotLamp.material as THREE.MeshStandardMaterial).emissiveIntensity = Math.sin(t * 3) > 0 ? 1.4 : 0.3;
      for (const b of barges) { b.a += dt * b.sp; b.g.position.set(Math.cos(b.a) * b.r, 9, Math.sin(b.a) * b.r); b.g.rotation.y = -b.a + (b.sp > 0 ? Math.PI : 0); }
    },
  });
}

// ---------------------------------------------------------------- Neon Nova

function neonTower(R: () => number): THREE.Group {
  const g = new THREE.Group();
  const h = 2 + R() * 6, w = 0.8 + R() * 1.2;
  put(g, rbox(w, h, w, 0.1), mat('#1F1640', 0.5), 0, h / 2, 0);
  const col = ['#FF3CC8', '#3CDCFF', '#FFC83C', '#A03CFF'][Math.floor(R() * 4)];
  for (let k = 1; k < h; k += 1.3) put(g, rbox(w + 0.06, 0.15, w + 0.06, 0.02), basic(col), 0, k, 0, false);
  if (R() > 0.6) put(g, sphere(0.25, 8, 6), basic('#FF5A5F'), 0, h + 0.3, 0, false);
  return g;
}

function billboard(colour: string, shape: 'star' | 'heart' | 'rocket'): THREE.Group {
  const g = new THREE.Group();
  put(g, rbox(7, 4.2, 0.5, 0.3), mat('#1F1640', 0.4), 0, 0, 0);
  put(g, rbox(7.3, 4.5, 0.3, 0.3), basic(colour), 0, 0, -0.1, false);
  const sh = new THREE.Shape();
  if (shape === 'star') { for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.7 : 1.6; if (i) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } }
  else if (shape === 'heart') { sh.moveTo(0, -1.4); sh.bezierCurveTo(-2.4, 0, -1.4, 1.8, 0, 0.7); sh.bezierCurveTo(1.4, 1.8, 2.4, 0, 0, -1.4); }
  else { sh.moveTo(0, 1.8); sh.quadraticCurveTo(0.9, 0.6, 0.7, -1); sh.lineTo(1.3, -1.6); sh.lineTo(-1.3, -1.6); sh.lineTo(-0.7, -1); sh.quadraticCurveTo(-0.9, 0.6, 0, 1.8); }
  for (const sd of [-1, 1]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), basic(colour, true)); m.position.z = sd * 0.27; g.add(m); }
  g.add(glow(colour, 12, 0.35));
  return g;
}

function neonCat(): THREE.Group {
  const g = new THREE.Group();
  const neon = basic('#FF3CC8');
  put(g, new THREE.TorusGeometry(1.8, 0.16, 8, 32), neon, 0, 0, 0, false);
  for (const sd of [-1, 1]) { const e = put(g, new THREE.TorusGeometry(0.8, 0.14, 6, 3), neon, sd * 1.1, 1.8, 0, false); e.rotation.z = Math.PI / 2 + sd * 0.2; }
  for (const sd of [-1, 1]) put(g, sphere(0.22, 8, 6), basic('#3CDCFF'), sd * 0.65, 0.3, 0.1, false);
  for (const sd of [-1, 1]) for (const k of [-0.2, 0.2]) { const w = put(g, cyl(0.05, 0.05, 1.4, 4), neon, sd * 1.6, -0.3 + k, 0, false); w.rotation.z = Math.PI / 2 + sd * k; }
  g.add(glow('#FF3CC8', 9, 0.5));
  return g;
}

function robotCafe(): THREE.Group {
  const g = new THREE.Group();
  put(g, cyl(2.6, 2.8, 0.5, 20), mat('#3CDCFF', 0.3, '#127A8A'), 0, -1, 0);
  put(g, cyl(0.3, 0.3, 2, 8), mat('#94A3B8'), 0, 0, 0);
  put(g, cyl(1.6, 1.6, 0.15, 20), mat('#FBFBF8', 0.4), 0, 1, 0);
  put(g, cyl(0.35, 0.3, 0.5, 12), mat('#FFFFFF', 0.3), 0.4, 1.3, 0);
  put(g, sphere(0.3, 10, 8), mat('#F2729B', 0.4), -0.5, 1.3, 0.2);
  const bot = new THREE.Group(); bot.position.set(-2, 0, 0); g.add(bot);
  put(bot, rbox(0.9, 1.1, 0.7, 0.2), mat('#E2E8F0', 0.3), 0, 0, 0);
  put(bot, rbox(0.8, 0.6, 0.6, 0.2), mat('#E2E8F0', 0.3), 0, 0.95, 0);
  for (const sd of [-1, 1]) put(bot, sphere(0.1, 8, 6), basic('#3CDCFF'), sd * 0.18, 1, 0.31, false);
  return g;
}

function hoverBoard(): THREE.Group {
  const g = new THREE.Group();
  put(g, rbox(3.4, 0.25, 1, 0.12), mat('#FFC83C', 0.3), 0, 0, 0);
  put(g, rbox(3, 0.05, 0.7, 0.02), mat('#A03CFF', 0.4), 0, 0.15, 0, false);
  for (const x of [-1.1, 1.1]) { put(g, cyl(0.3, 0.3, 0.12, 12), basic('#3CDCFF'), x, -0.2, 0, false); g.add(glow('#3CDCFF', 3, 0.7)).position.set(x, -0.4, 0); }
  return g;
}

export function buildNeon(): Region {
  const group = new THREE.Group();
  const R = rng(1337);
  const PR = 52;
  const { spin, top } = bigPlanet(group, PR, '#2B1B4A', 0.5);
  for (let i = 0; i < 160; i++) onSurface(spin, neonTower(R), PR, (R() - 0.5) * 2.8, R() * Math.PI * 2, 0);
  // Glowing roads round the planet
  for (let i = 0; i < 4; i++) { const t = put(spin, new THREE.TorusGeometry(PR * Math.cos(-0.6 + i * 0.4) + 0.1, 0.18, 4, 96), new THREE.MeshBasicMaterial({ color: ['#3CDCFF', '#FF3CC8', '#FFC83C', '#A03CFF'][i] }), 0, PR * Math.sin(-0.6 + i * 0.4), 0, false); t.rotation.x = Math.PI / 2; }
  // Neon Spaceport on top: a wide deck, pylons and lights
  put(top, cyl(7, 7.5, 0.8, 32), mat('#3A2F66', 0.4), 0, 0.4, 0);
  put(top, new THREE.TorusGeometry(7, 0.2, 6, 48), basic('#3CDCFF'), 0, 0.85, 0, false).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; put(top, rbox(0.8, 6, 0.8, 0.1), mat('#1F1640', 0.4), Math.cos(a) * 6, 3.4, Math.sin(a) * 6); put(top, sphere(0.4, 8, 6), basic('#FF3CC8'), Math.cos(a) * 6, 6.6, Math.sin(a) * 6, false); }
  const zip = new THREE.Group(); top.add(zip);
  const findSpots = [{ x: -200, z: -160 }, { x: 200, z: -200 }, { x: -120, z: 230 }];
  const solid: Solid[] = [];
  // Floating billboards with glowing pictures (no words)
  const boards: THREE.Group[] = [];
  const shapes = ['star', 'heart', 'rocket'] as const;
  for (let i = 0; i < 12; i++) {
    const a = R() * Math.PI * 2, d = 90 + R() * 230;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (clearOf(x, z, findSpots) || solid.some((k) => Math.hypot(k.x - x, k.z - z) < k.r + 10)) continue;
    const b = billboard(['#FF3CC8', '#3CDCFF', '#FFC83C', '#A03CFF'][i % 4], shapes[i % 3]);
    b.position.set(x, 1, z); b.rotation.y = R() * 6;
    group.add(b); boards.push(b);
    solid.push({ x, z, r: 3.6 });
  }
  // Busy sky-lanes of traffic above you
  const traffic: { g: THREE.Group; r: number; sp: number; y: number; a: number }[] = [];
  ['#FF3CC8', '#3CDCFF', '#FFC83C', '#A03CFF', '#FBFBF8', '#5EE0C8', '#FF8C42', '#7BC74D', '#3A86FF', '#F2729B', '#FFC93C', '#B48CF2'].forEach((c, i) => {
    const g = trafficShip(c); g.scale.setScalar(1.2); group.add(g);
    traffic.push({ g, r: 70 + (i % 4) * 50, sp: (i % 2 ? 1 : -1) * (0.15 + R() * 0.15), y: 8 + (i % 3) * 4, a: R() * 6 });
  });
  farGlows(group, R, ['#FF3CC8', '#3CDCFF', '#A03CFF'], 0.18);
  const finds = [
    makeFind('neoncat', 'A neon cat sign', 'A glowing neon cat! The shop owners say it waves at ships.', findSpots[0].x, findSpots[0].z, neonCat(), 2),
    makeFind('cafe', 'A floating robot café', 'A robot café floating in the sky! The robot makes star-fruit smoothies.', findSpots[1].x, findSpots[1].z, robotCafe(), 1.5),
    makeFind('hoverboard', 'A hover-board', 'A hover-board! Someone must have zoomed off without it.', findSpots[2].x, findSpots[2].z, hoverBoard(), 1),
  ];
  const weather = makeWeather({
    kind: 'bumpy', seed: 23, firstCalm: 20, windMax: 4, shakeMax: 0.75, bumpy: { x: 0, z: 0, r: 90 },
    particles: { colour: '#9EE7FF', count: 360, size: 0.4, fall: 30 },
  });
  return finishWorld({
    id: 'neon', group, solid, finds, weather, spotName: 'Neon Spaceport', ring: landingRing('#FF3CC8'),
    gates: [makeGate('central', 0, 300, 0)],
    dots: [{ x: 0, z: 0, colour: '#A03CFF', size: PR * 0.45 }],
    tick(dt, t) {
      spin.rotation.y += dt * 0.03;
      for (const b of boards) b.position.y = 1 + Math.sin(t + b.position.x) * 0.4;
      for (const tr of traffic) { tr.a += dt * tr.sp; tr.g.position.set(Math.cos(tr.a) * tr.r, tr.y, Math.sin(tr.a) * tr.r); tr.g.rotation.y = -tr.a + (tr.sp > 0 ? Math.PI : 0); }
    },
  });
}

// ---------------------------------------------------------------- Galaxy Edge

let tentacles: THREE.BufferGeometry | null = null;
function spaceJelly(colour = '#9EE7FF'): THREE.Group {
  const g = new THREE.Group();
  put(g, new THREE.SphereGeometry(1.6, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.5, transparent: true, opacity: 0.7 }), 0, 0, 0, false);
  // Six tentacles in one shape: one draw instead of six
  tentacles ??= mergeGeometries(Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return cyl(0.08, 0.02, 3, 4).clone().translate(Math.cos(a) * 0.9, -1.5, Math.sin(a) * 0.9); }))!;
  put(g, tentacles, new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.7 }), 0, 0, 0, false);
  g.add(glow(colour, 7, 0.5));
  return g;
}

function tinyPlanet(): THREE.Group {
  const g = new THREE.Group();
  put(g, sphere(1.8, 20, 14), mat('#7BC74D', 0.6), 0, 0, 0);
  put(g, sphere(0.7, 12, 8), mat('#4CC9F0', 0.2), 0.9, 0.9, 0.9, false).scale.set(1, 0.3, 1);
  const tr = new THREE.Group(); put(tr, cyl(0.08, 0.1, 0.8, 5), mat('#8A5A32'), 0, 0.4, 0); put(tr, sphere(0.4, 8, 6), mat('#5DB143'), 0, 1, 0); tr.position.y = 1.75; g.add(tr);
  put(g, new THREE.TorusGeometry(2.7, 0.1, 6, 40), mat('#FFC93C', 0.3, '#FFC93C'), 0, 0, 0, false).rotation.x = 1.2;
  return g;
}

function twoTailComet(): THREE.Group {
  const g = new THREE.Group();
  put(g, new THREE.IcosahedronGeometry(1.4, 1), mat('#E6F6FF', 0.3, '#9EE7FF'), 0, 0, 0);
  for (const [c, a] of [['#5EE0C8', 0.35], ['#F2729B', -0.35]] as const) for (let k = 1; k <= 6; k++) { const s = glow(c, 4 - k * 0.4, 0.75 - k * 0.1); s.position.set(Math.sin(a) * k * 1.6, 0, -k * 1.6); g.add(s); }
  return g;
}

export function buildEdge(): Region {
  const group = new THREE.Group();
  const R = rng(8080);
  const findSpots = [{ x: -200, z: -150 }, { x: 230, z: 120 }, { x: -60, z: -320 }];
  const solid: Solid[] = [];
  // The Gravity Bubble: a huge swirling orb that pulls ships towards it
  const BUB = { x: 150, z: -130 };
  const bubble = new THREE.Group(); bubble.position.set(BUB.x, 0, BUB.z); group.add(bubble);
  put(bubble, sphere(14, 40, 28), new THREE.MeshStandardMaterial({ color: '#5B2FA8', emissive: '#7C5CFF', emissiveIntensity: 0.6, roughness: 0.2 }), 0, 0, 0, false);
  const swirlA = put(bubble, new THREE.TorusGeometry(18, 0.6, 8, 64), new THREE.MeshBasicMaterial({ color: '#5EE0C8', transparent: true, opacity: 0.6 }), 0, 0, 0, false);
  const swirlB = put(bubble, new THREE.TorusGeometry(22, 0.4, 8, 64), new THREE.MeshBasicMaterial({ color: '#F2729B', transparent: true, opacity: 0.5 }), 0, 0, 0, false);
  bubble.add(glow('#B48CF2', 70, 0.5));
  const pullRing = put(group, new THREE.RingGeometry(138, 140, 96), new THREE.MeshBasicMaterial({ color: '#B48CF2', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }), BUB.x, -2, BUB.z, false);
  pullRing.rotation.x = -Math.PI / 2;
  solid.push({ x: BUB.x, z: BUB.z, r: 15 });
  // Strange little worlds
  const odd = [
    { x: -170, z: 60, r: 9, c: '#2EC4B6', ring: true },
    { x: 60, z: 160, r: 7, c: '#F2729B', ring: false },
    { x: -230, z: -280, r: 11, c: '#5B2FA8', ring: true },
  ];
  for (const o of odd) {
    const p = put(group, sphere(o.r, 28, 18), mat(o.c, 0.5, o.c), o.x, -2, o.z);
    (p.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.2;
    if (o.ring) put(group, new THREE.TorusGeometry(o.r + 4, 0.4, 6, 48), mat('#FFE680', 0.3, '#FFE680'), o.x, -2, o.z, false).rotation.x = 1.3;
    solid.push({ x: o.x, z: o.z, r: o.r });
  }
  // The very edge of the galaxy: a curtain of sparkles
  for (let i = 0; i < 40; i++) { const s = glow(['#9EE7FF', '#B48CF2', '#FFE680'][i % 3], 18 + R() * 20, 0.5); s.position.set(-380 + i * 19, -10 + R() * 50, -400 - R() * 30); group.add(s); }
  // Edge Outpost: a little station with a lamp at the middle
  const post = new THREE.Group(); post.position.set(0, -7, -6); group.add(post);
  put(post, cyl(6, 7, 2.4, 12), mat('#2B2F45', 0.4), 0, 0, 0);
  put(post, new THREE.SphereGeometry(4, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#5EE0C8', 0.2, '#2A8C7C'), 0, 1.2, 0);
  const postLamp = put(post, sphere(0.6, 10, 8), mat('#FFE680', 0.2, '#FFE680'), 0, 6, 0, false);
  put(post, cyl(0.2, 0.2, 2, 6), mat('#94A3B8'), 0, 5, 0);
  solid.push({ x: 0, z: -6, r: 6 });
  // A drifting swarm of space jellyfish
  const jellies: { g: THREE.Group; a: number; d: number; ph: number }[] = [];
  for (let i = 0; i < 8; i++) { const g = spaceJelly(i % 2 ? '#9EE7FF' : '#F2B8FF'); g.scale.setScalar(0.8); group.add(g); jellies.push({ g, a: R() * 6.28, d: 90 + R() * 160, ph: R() * 6 }); }
  farGlows(group, R, ['#5B2FA8', '#2EC4B6', '#1B1640'], 0.2);
  const finds = [
    makeFind('jelly', 'A giant space jellyfish', 'A giant space jellyfish! It glows to say hello.', findSpots[0].x, findSpots[0].z, (() => { const j = spaceJelly('#FFE680'); j.scale.setScalar(1.6); return j; })(), 3),
    makeFind('tinyplanet', 'A tiny lost planet', 'A tiny planet with one tree! Maybe it is the smallest planet in the galaxy.', findSpots[1].x, findSpots[1].z, tinyPlanet(), 1.5),
    makeFind('twotail', 'A two-tailed comet', 'A comet with two tails! One is dust and one is glowing gas.', findSpots[2].x, findSpots[2].z, twoTailComet(), 2),
  ];
  const weather = makeWeather({
    kind: 'solar', seed: 61, firstCalm: 16, tint: '#FFB84D', tintMax: 0.16, fuzzMax: 1, windMax: 3,
    particles: { colour: '#FFE680', count: 260, size: 0.5, fall: 3 },
    wells: [{ x: BUB.x, z: BUB.z, range: 140, strength: 8.5 }],
  });
  return finishWorld({
    id: 'edge', group, solid, finds, weather, spotName: 'Edge Outpost', ring: landingRing('#5EE0C8'), edge: 370,
    gates: [makeGate('bloom', 0, 300, 0)],
    dots: [{ x: BUB.x, z: BUB.z, colour: '#7C5CFF', size: 8 }, ...odd.map((o) => ({ x: o.x, z: o.z, colour: o.c, size: o.r * 0.5 }))],
    tick(dt, t) {
      swirlA.rotation.set(1.2, t * 0.6, 0); swirlB.rotation.set(0.4, -t * 0.4, 0.6);
      (pullRing.material as THREE.MeshBasicMaterial).opacity = 0.15 + Math.sin(t * 2) * 0.08;
      (postLamp.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.8 + Math.sin(t * 2) * 0.6;
      for (const j of jellies) { j.a += dt * 0.04; j.g.position.set(Math.cos(j.a) * j.d, 4 + Math.sin(t * 0.8 + j.ph) * 2, Math.sin(j.a) * j.d); }
    },
  });
}

/** Builds a far world the first time it is flown to. */
export function buildWorld(id: 'crystal' | 'redrock' | 'mining' | 'neon' | 'edge'): Region {
  return { crystal: buildCrystal, redrock: buildRedrock, mining: buildMining, neon: buildNeon, edge: buildEdge }[id]();
}
