/**
 * Galaxy Adventures regions. Each region is its own flying area on the same
 * flat plane; only one is shown at a time. Star Lanes (glowing gates) join
 * them: Sparkle System <-> Comet Central <-> Planet Bloom, and out from
 * Comet Central to the far worlds (worlds.ts): Crystal Cove, Redrock, Neon
 * Nova and the Astro Mining Zone, with Galaxy Edge beyond Planet Bloom. Each
 * region has hidden finds to discover; the far worlds have weather.
 */
import * as THREE from 'three';
import { cone, cyl, mat, put, rbox, sphere } from '../../hub/toy';
import type { RadarDot } from './hud';
import { ownMaterial } from '../../core/models';
import { joint, toy } from './art';
import { eyes } from './models';
import { PAL } from '../../core/palette';
import { nebulaOf } from './palette';
import { glow, type SystemWorld } from './system';
import type { RegionKey } from './economy/rules';
import type { Weather } from './weather';

export type RegionId = RegionKey;

export const REGION_NAMES: Record<RegionId, string> = {
  sparkle: 'Sparkle System', central: 'Comet Central', bloom: 'Planet Bloom',
  crystal: 'Crystal Cove', redrock: 'Redrock', neon: 'Neon Nova', mining: 'Astro Mining Zone', edge: 'Galaxy Edge',
};

/** Which regions each Star Lane joins. */
export const LANES: [RegionId, RegionId][] = [
  ['sparkle', 'central'], ['central', 'bloom'],
  ['central', 'crystal'], ['central', 'redrock'], ['central', 'neon'], ['central', 'mining'], ['bloom', 'edge'],
];

/** The next region to fly to on the way from `from` to `to` (null if already there or no way). */
export function nextHop(from: RegionId, to: RegionId): RegionId | null {
  if (from === to) return null;
  const prev = new Map<RegionId, RegionId>([[from, from]]);
  const queue: RegionId[] = [from];
  while (queue.length) {
    const r = queue.shift()!;
    for (const [a, b] of LANES) {
      const n = a === r ? b : b === r ? a : null;
      if (n && !prev.has(n)) { prev.set(n, r); queue.push(n); }
    }
  }
  if (!prev.has(to)) return null;
  let step = to;
  while (prev.get(step) !== from) step = prev.get(step)!;
  return step;
}

export interface Gate { to: RegionId; x: number; z: number; dir: number; group: THREE.Group }
export interface Spot { id: string; kind: 'dock' | 'land'; name: string; x: number; z: number; dir: number; r: number }
export interface Find { id: string; name: string; line: string; x: number; z: number; obj: THREE.Object3D }

export interface Region {
  id: RegionId;
  group: THREE.Group;
  edge: number;
  gates: Gate[];
  spots: Spot[];
  finds: Find[];
  /** Nebula colours for the sky. */
  palette: string[];
  collide(p: { x: number; z: number }, r: number): { hit: boolean; nx: number; nz: number };
  /** `at` is where the ship is (for weather round it). */
  update(dt: number, t: number, at?: { x: number; z: number }): void;
  /** Storms and pulls (the far worlds). */
  weather?: Weather;
  dots(): RadarDot[];
  /** 'shower' when a meteor shower starts. Read and cleared by the game. */
  events: string[];
  /** Docking lights: 0 off, 1 line up (orange), 2 good to dock (green). */
  dockHint?(state: 0 | 1 | 2): void;
}

export const PALETTES = Object.fromEntries((Object.keys(REGION_NAMES) as RegionId[]).map((id) => [id, nebulaOf(id)])) as Record<RegionId, string[]>;

export const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

export function onSurface(parent: THREE.Object3D, obj: THREE.Object3D, r: number, lat: number, lon: number, sink = 0) {
  const n = new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon));
  obj.position.copy(n).multiplyScalar(r - sink);
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
  parent.add(obj);
  return obj;
}

// ---------------------------------------------------------------- Star Lane gates

let swirlTex: THREE.CanvasTexture | null = null;
function swirl(): THREE.CanvasTexture {
  if (swirlTex) return swirlTex;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.35, 'rgba(125,211,252,.6)'); g.addColorStop(0.8, 'rgba(139,92,246,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 5;
  for (let arm = 0; arm < 4; arm++) {
    x.beginPath();
    for (let a = 0; a < 5; a += 0.08) { const r = a * 22, ang = a + arm * Math.PI / 2; x.lineTo(128 + Math.cos(ang) * r, 128 + Math.sin(ang) * r); }
    x.stroke();
  }
  swirlTex = new THREE.CanvasTexture(c); swirlTex.colorSpace = THREE.SRGBColorSpace;
  return swirlTex;
}

/** A Star Lane gate: a big glowing ring with a swirling portal. `dir` is the way you fly in. */
export function makeGate(to: RegionId, x: number, z: number, dir: number): Gate {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = dir;
  const made = toy('star_lane_gate');
  if (made) { made.userData.live = true; joint(made, 'lock').removeFromParent(); g.add(made); g.userData.rim = joint(made, 'rim'); }
  const frame = new THREE.MeshStandardMaterial({ color: '#8B5CF6', emissive: '#8B5CF6', emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.4 });
  if (!made) {
  put(g, new THREE.TorusGeometry(9, 0.9, 14, 64), frame, 0, 0, 0, false);
  put(g, new THREE.TorusGeometry(10.4, 0.35, 8, 64), mat('#2EC4B6', 0.3, '#2EC4B6'), 0, 0, 0, false);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; put(g, rbox(1.2, 1.2, 2.2, 0.3), mat('#2F3B52', 0.4), Math.cos(a) * 9.9, Math.sin(a) * 9.9, 0, false).rotation.z = a; }
  }
  const disc = new THREE.Mesh(new THREE.CircleGeometry(8.3, 48), new THREE.MeshBasicMaterial({ map: swirl(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  g.add(disc);
  g.userData.disc = disc;
  g.add(glow('#C9A7FF', 34, 0.45));
  // A big padlock in the middle while the world beyond is still closed
  const lock = new THREE.Group();
  const padlock = toy('star_lane_gate');
  if (padlock) { for (const n of ['rim', 'body']) joint(padlock, n).removeFromParent(); lock.add(padlock); }
  else {
    put(lock, rbox(5, 4, 1.2, 0.5), mat('#FFD84D', 0.4, '#A86B3C'), 0, -0.8, 0, false);
    put(lock, new THREE.TorusGeometry(1.7, 0.45, 10, 24, Math.PI), mat('#CBD5E1', 0.3), 0, 1.2, 0, false);
    put(lock, sphere(0.55, 10, 8), mat('#2F3B52', 0.5), 0, -0.6, 0.65, false);
  }
  lock.visible = false;
  lock.userData.live = true;
  g.add(lock);
  g.userData.lock = lock;
  return { to, x, z, dir, group: g };
}

/** The plate on top of a gate shows a picture of where it goes. */
export function gateSign(g: Gate, svg: string): void {
  const plate = g.group.getObjectByName('sign');
  if (!plate || plate.children.length) return;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.CircleGeometry(1.95, 28), new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide }));
  plate.add(face);
  const img = new Image();
  img.onload = () => { const x = c.getContext('2d'); if (!x) return; x.fillStyle = PAL.cream; x.fillRect(0, 0, 128, 128); x.drawImage(img, 14, 14, 100, 100); map.needsUpdate = true; };
  img.src = `data:image/svg+xml,${encodeURIComponent(svg.replace(/<svg(?![^>]*xmlns)/, '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"'))}`;
}

export function spinGates(gates: Gate[], dt: number, t: number) {
  for (const gt of gates) {
    (gt.group.userData.disc as THREE.Mesh).rotation.z -= dt * 1.6;
    const rim = gt.group.userData.rim as THREE.Object3D | undefined;
    if (rim) rim.rotation.z += dt * 0.31; // once round in twenty seconds
    gt.group.scale.setScalar(1 + Math.sin(t * 2.4) * 0.025);
  }
}

// ---------------------------------------------------------------- finds

function teapot(): THREE.Group {
  const g = new THREE.Group();
  const china = mat('#FFFFFF', 0.3);
  put(g, sphere(2.2, 24, 16), china, 0, 0, 0).scale.set(1, 0.8, 1);
  put(g, cyl(0.9, 1.1, 0.5, 18), mat('#F2729B', 0.3), 0, 1.8, 0);
  put(g, sphere(0.35, 10, 8), mat('#F2729B', 0.3), 0, 2.2, 0);
  const sp = put(g, cone(0.45, 2.2, 12), china, 2.4, 0.5, 0); sp.rotation.z = -1.0;
  put(g, new THREE.TorusGeometry(1, 0.22, 8, 20), china, -2.3, 0.2, 0);
  for (let i = 0; i < 6; i++) put(g, sphere(0.25, 8, 6), mat('#7BC74D', 0.4), Math.cos(i) * 1.9, 0, Math.sin(i) * 1.9, false);
  return g;
}

function kite(): THREE.Group {
  const g = new THREE.Group();
  const k = put(g, rbox(3.2, 3.2, 0.2, 0.1), mat('#FFD84D', 0.4), 0, 0, 0); k.rotation.z = Math.PI / 4;
  put(g, rbox(4.4, 0.2, 0.25, 0.05), mat('#E5484D', 0.4), 0, 0, 0.1, false);
  put(g, rbox(0.2, 4.4, 0.25, 0.05), mat('#E5484D', 0.4), 0, 0, 0.1, false);
  for (let i = 0; i < 6; i++) put(g, rbox(0.6, 0.3, 0.2, 0.1), mat(['#3BA7E8', '#7BC74D', '#C9A7FF'][i % 3], 0.4), Math.sin(i * 1.2) * 0.6, -2.6 - i * 0.9, 0, false);
  return g;
}

function satellite(): THREE.Group {
  const g = new THREE.Group();
  put(g, rbox(2.4, 2.4, 3, 0.2), mat('#F5A524', 0.3), 0, 0, 0);
  const panel = new THREE.MeshStandardMaterial({ color: '#3B5BDB', roughness: 0.2, metalness: 0.6, emissive: '#2B2F6B', emissiveIntensity: 0.4 });
  for (const s of [-1, 1]) { put(g, rbox(5, 0.12, 2.2, 0.05), panel, s * 4.2, 0, 0); put(g, cyl(0.08, 0.08, 1.4, 6), mat('#94A3B8'), s * 1.8, 0, 0).rotation.z = Math.PI / 2; }
  const dish = put(g, new THREE.SphereGeometry(1.4, 18, 8, 0, Math.PI * 2, 0, 1.1), mat('#CBD5E1', 0.3), 0, 0, 2.2); dish.rotation.x = Math.PI / 2;
  (dish.material as THREE.Material).side = THREE.DoubleSide;
  put(g, sphere(0.25, 8, 6), mat('#E5484D', 0.2, '#E5484D'), 0, 1.5, 0, false);
  return g;
}

function gardenPod(): THREE.Group {
  const g = new THREE.Group();
  put(g, cyl(3, 2.6, 0.8, 24), mat('#94A3B8', 0.3), 0, 0, 0);
  put(g, cyl(2.8, 2.8, 0.3, 24), mat('#A86B3C', 0.8), 0, 0.5, 0);
  for (let i = 0; i < 7; i++) { const a = i * 0.9; put(g, sphere(0.6 + (i % 3) * 0.15, 10, 8), mat(['#5DB143', '#7BC74D', '#F2729B'][i % 3], 0.5), Math.cos(a) * 1.6, 1.1, Math.sin(a) * 1.6, false); }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#BFE6FF', transparent: true, opacity: 0.28, roughness: 0.05, depthWrite: false }));
  dome.position.y = 0.6;
  g.add(dome);
  return g;
}

function rainbowBuoy(): THREE.Group {
  const g = new THREE.Group();
  const cols = ['#E5484D', '#F5A524', '#FFD84D', '#7BC74D', '#3BA7E8', '#C9A7FF'];
  cols.forEach((c, i) => put(g, cyl(1.2 - i * 0.12, 1.3 - i * 0.12, 0.9, 18), mat(c, 0.4), 0, -2 + i * 0.9, 0));
  put(g, sphere(0.6, 12, 10), mat('#FFF1A8', 0.2, '#FFF1A8'), 0, 3.6, 0, false);
  g.add(glow('#FFF1A8', 10, 0.7)).position.y = 3.6;
  return g;
}

export function bloomling(colour: string): THREE.Group {
  const g = new THREE.Group();
  const b = put(g, sphere(0.6, 18, 14), mat(colour, 0.5), 0, 0.6, 0); b.scale.set(1, 0.9, 1);
  eyes(g, 0.75, 0.48, 0.2, 0.14);
  put(g, new THREE.TorusGeometry(0.14, 0.035, 6, 12, Math.PI), mat('#23324A'), 0, 0.5, 0.56, false).rotation.z = Math.PI;
  // A leaf sprouting from the top
  put(g, cyl(0.03, 0.04, 0.35, 6), mat('#5DB143'), 0, 1.25, 0);
  const leaf = put(g, sphere(0.22, 10, 8), mat('#5DB143', 0.5), 0.12, 1.45, 0); leaf.scale.set(1.4, 0.35, 0.8); leaf.rotation.z = -0.5;
  for (const s of [-1, 1]) put(g, sphere(0.16, 8, 6), mat(colour, 0.5), 0.3 * s, 0.05, 0.15, false).scale.set(1, 0.5, 1.3);
  return g;
}

function spaceFlower(): THREE.Group {
  const g = new THREE.Group();
  put(g, cyl(0.25, 0.35, 7, 8), mat('#5DB143', 0.6), 0, -3.5, 0);
  for (let i = 0; i < 2; i++) { const l = put(g, sphere(1, 12, 8), mat('#5DB143', 0.5), (i ? 1 : -1) * 1, -4 + i, 0); l.scale.set(1.4, 0.25, 0.7); l.rotation.z = (i ? -1 : 1) * 0.5; }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const p = put(g, sphere(1.3, 14, 10), mat(i % 2 ? '#F2729B' : '#F2729B', 0.4), Math.cos(a) * 2, 0, Math.sin(a) * 2); p.scale.set(1, 0.3, 0.6); p.rotation.y = -a; }
  put(g, sphere(1.2, 16, 12), mat('#FFD84D', 0.4, '#F5A524'), 0, 0.3, 0);
  g.add(glow('#F2729B', 14, 0.5));
  return g;
}

function picnicRock(): THREE.Group {
  const g = new THREE.Group();
  const rock = put(g, new THREE.IcosahedronGeometry(4, 1), new THREE.MeshStandardMaterial({ color: '#B9AE9A', roughness: 0.9, flatShading: true }), 0, -2.6, 0); rock.scale.set(1.2, 0.6, 1);
  put(g, rbox(4, 0.1, 3, 0.05), mat('#E5484D', 0.6), 0, 0, 0);
  for (let i = 0; i < 3; i++) put(g, rbox(4.02, 0.12, 0.35, 0.03), mat('#FFFFFF', 0.6), 0, 0.01, -1 + i * 1);
  put(g, rbox(1, 0.7, 0.7, 0.15), mat('#D9A066', 0.6), 0, 0.4, 0);
  const a = bloomling('#C9A7FF'); a.position.set(-1.4, 0, 0.6); a.rotation.y = 0.5; g.add(a);
  const b = bloomling('#F5A524'); b.position.set(1.4, 0, 0.5); b.rotation.y = -0.5; g.add(b);
  return g;
}

function tinyComet(): THREE.Group {
  const g = new THREE.Group();
  put(g, sphere(1.6, 18, 12), mat('#FFFFFF', 0.3, '#2EC4B6'), 0, 0, 0);
  g.add(glow('#2EC4B6', 12, 0.9));
  const tail = glow('#BFE6FF', 30, 0.55); tail.position.set(-12, 0, 0); tail.scale.set(28, 6, 1); g.add(tail);
  return g;
}

export function makeFind(id: string, name: string, line: string, x: number, z: number, obj: THREE.Object3D, y = 1.5): Find {
  obj.position.set(x, y, z);
  obj.userData.baseY = y;
  return { id, name, line, x, z, obj };
}

export function bobFinds(finds: Find[], dt: number, t: number) {
  for (const f of finds) { f.obj.rotation.y += dt * 0.4; f.obj.position.y = (f.obj.userData.baseY as number) + Math.sin(t * 1.3 + f.x) * 0.6; }
}

export const FIND_COUNT: Record<RegionId, number> = { sparkle: 2, central: 3, bloom: 3, crystal: 3, redrock: 3, mining: 3, neon: 3, edge: 3 };

// ---------------------------------------------------------------- meteor showers

export function meteorShower(group: THREE.Group, seed: number) {
  const R = rng(seed);
  const N = 14, TAIL = 6;
  const ms: { sprites: THREE.Sprite[]; x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number }[] = [];
  for (let i = 0; i < N; i++) {
    const sprites: THREE.Sprite[] = [];
    for (let k = 0; k < TAIL; k++) { const s = glow(k ? '#FFC2A1' : '#FFFFFF', 9 - k * 1.2, 0.9 - k * 0.13); s.visible = false; group.add(s); sprites.push(s); }
    ms.push({ sprites, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0 });
  }
  let left = 0, next = 25 + R() * 20;
  return {
    start() { left = 11; },
    update(dt: number, centre: { x: number; z: number }): boolean {
      let started = false;
      next -= dt;
      if (left <= 0 && next <= 0) { left = 11; next = 80 + R() * 40; started = true; }
      left -= dt;
      for (const m of ms) {
        if (m.life <= 0 && left > 0 && R() < dt * 1.4) {
          // Start high and far, streak down across the sky; never near the ship
          const a = R() * Math.PI * 2, d = 160 + R() * 220;
          m.x = centre.x + Math.cos(a) * d; m.z = centre.z + Math.sin(a) * d; m.y = 60 + R() * 60;
          const h = R() * Math.PI * 2; m.vx = Math.cos(h) * 90; m.vz = Math.sin(h) * 90; m.vy = -35 - R() * 20;
          m.life = 1.4 + R();
        }
        const on = m.life > 0;
        if (on) { m.life -= dt; m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt; }
        m.sprites.forEach((s, k) => { s.visible = on; if (on) s.position.set(m.x - m.vx * k * 0.025, m.y - m.vy * k * 0.025, m.z - m.vz * k * 0.025); });
      }
      return started;
    },
  };
}

// ---------------------------------------------------------------- shared bits

export function circleCollide(list: { x: number; z: number; r: number }[], p: { x: number; z: number }, r: number) {
  let hit = false, nx = 0, nz = 0;
  for (const k of list) {
    const dx = p.x - k.x, dz = p.z - k.z, d = Math.hypot(dx, dz), min = k.r + r;
    if (d < min && d > 1e-4) { p.x = k.x + (dx / d) * min; p.z = k.z + (dz / d) * min; nx = dx / d; nz = dz / d; hit = true; }
  }
  return { hit, nx, nz };
}

/** A sleek wedge ship for the background traffic. */
export function trafficShip(colour: string): THREE.Group {
  const g = new THREE.Group();
  const sh = new THREE.Shape();
  sh.moveTo(0, 2.6); sh.lineTo(1.6, -1.4); sh.lineTo(0.5, -1); sh.lineTo(0, -1.5); sh.lineTo(-0.5, -1); sh.lineTo(-1.6, -1.4); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 1 });
  geo.rotateX(-Math.PI / 2); geo.translate(0, 0.25, 0); geo.scale(1, 1, -1);
  const hull = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: colour, roughness: 0.3, metalness: 0.4, clearcoat: 1 }));
  hull.rotation.y = Math.PI;
  g.add(hull);
  put(g, sphere(0.45, 12, 8), new THREE.MeshPhysicalMaterial({ color: '#BFE6FF', roughness: 0.05, transparent: true, opacity: 0.7 }), 0, 0.55, 0.6, false).scale.set(1, 0.6, 1.4);
  for (const s of [-1, 1]) g.add(glow('#2EC4B6', 2.4, 0.9)).position.set(s * 0.5, 0.2, -1.5);
  return g;
}

export function buoy(colour: string): THREE.Group {
  const g = new THREE.Group();
  put(g, cyl(0.5, 0.7, 2.4, 10), mat('#CBD5E1', 0.3), 0, -1.6, 0);
  put(g, sphere(0.6, 12, 10), mat(colour, 0.2, colour), 0, 0, 0, false);
  g.add(glow(colour, 8, 0.7));
  return g;
}

// ---------------------------------------------------------------- Sparkle System extras

/** Adds the Star Lane gate and two finds to the existing Sparkle System. */
export function sparkleRegion(world: SystemWorld): Region {
  const gates = [makeGate('central', SPARKLE_GATE.x, SPARKLE_GATE.z, Math.atan2(SPARKLE_GATE.x, SPARKLE_GATE.z))];
  for (const g of gates) world.group.add(g.group);
  const finds = [
    makeFind('teapot', 'A floating teapot', 'A teapot, floating in space! Who left that here?', 255, -255, teapot()),
    makeFind('kite', 'A space kite', 'A space kite! The solar wind keeps it flying.', -300, 110, kite(), 3),
  ];
  for (const f of finds) world.group.add(f.obj);
  return {
    id: 'sparkle', group: world.group, edge: world.edge, gates, spots: [], finds, palette: PALETTES.sparkle, events: [],
    collide: (p, r) => world.collide(p, r),
    update(dt, t) { world.update(dt, t); spinGates(gates, dt, t); bobFinds(finds, dt, t); },
    dots: () => [],
  };
}
/** Where the Sparkle System's Star Lane is (also kept clear of the asteroid belt). */
export const SPARKLE_GATE = { x: -150, z: 290 };

// ---------------------------------------------------------------- Comet Central

export function buildCentral(): Region {
  const group = new THREE.Group();
  const R = rng(77);
  const solid: { x: number; z: number; r: number }[] = [];
  // The great wheel, below the flying plane: you fly over it
  const station = toy('station_central');
  const wheel = new THREE.Group();
  wheel.position.y = -32;
  group.add(wheel);
  if (station) { group.add(station); wheel.add(...[joint(station, 'wheel')].map((w) => { w.removeFromParent(); w.position.set(0, 0, 0); return w; })); }
  const hullMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.35, metalness: 0.45 });
  const trim = mat('#3BA7E8', 0.3, '#3B5BDB');
  if (!station) {
  put(wheel, new THREE.TorusGeometry(100, 7, 18, 120), hullMat, 0, 0, 0).rotation.x = Math.PI / 2;
  put(wheel, new THREE.TorusGeometry(100, 7.4, 6, 120, Math.PI * 2), trim, 0, 0, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const sp = put(wheel, cyl(1.6, 1.6, 84, 10), hullMat, Math.cos(a) * 58, 0, Math.sin(a) * 58); sp.rotation.set(Math.PI / 2, 0, -a + Math.PI / 2); }
  // Habitat pods with lit windows round the wheel
  const winMat = mat('#FFF1A8', 0.2, '#D9A066');
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const pod = new THREE.Group();
    pod.position.set(Math.cos(a) * 100, 7, Math.sin(a) * 100);
    pod.rotation.y = -a;
    put(pod, rbox(10, 6, 14, 1.5), mat(['#FFFFFF', '#CBD5E1', '#FFC2A1'][i % 3], 0.35), 0, 0, 0);
    for (let k = 0; k < 4; k++) put(pod, rbox(0.3, 1, 1.8, 0.1), winMat, 5.05, 0.5, -4.5 + k * 3, false);
    put(pod, cyl(0.15, 0.15, 3, 6), mat('#94A3B8'), 0, 4.5, 0);
    put(pod, sphere(0.35, 8, 6), mat(i % 2 ? '#E5484D' : '#2EC4B6', 0.2, i % 2 ? '#E5484D' : '#2EC4B6'), 0, 6.2, 0, false);
    wheel.add(pod);
  }
  put(wheel, cyl(22, 22, 12, 40), hullMat, 0, 0, 0);
  put(wheel, cyl(22.4, 22.4, 2, 40), trim, 0, 3, 0);
  }
  // The central spire rises through the flying plane, with the docking mouth facing +z
  const spire = new THREE.Group();
  group.add(spire);
  const halo = station ? joint(station, 'halo') : new THREE.Group(), beacon = station ? joint(station, 'beacon') : new THREE.Group();
  if (!station) { halo.position.y = 9; beacon.position.y = 16.5; spire.add(halo, beacon); }
  if (!station) {
  put(spire, cyl(9, 12, 44, 32), hullMat, 0, -16, 0);
  put(spire, cyl(9.3, 9.3, 1.2, 32), trim, 0, -4, 0);
  put(spire, cyl(9.3, 9.3, 1.2, 32), trim, 0, 4, 0);
  put(spire, cone(9, 10, 32), hullMat, 0, 11, 0);
  const ring = put(halo, new THREE.TorusGeometry(14, 0.6, 10, 64), mat('#2EC4B6', 0.2, '#2EC4B6'), 0, 0, 0, false);
  ring.rotation.x = Math.PI / 2;
  put(beacon, sphere(0.8, 12, 10), mat('#E5484D', 0.2, '#E5484D'), 0, 0, 0, false);
  // Docking mouth: a lit frame with a dark bay behind it
  const mouth = new THREE.Group();
  mouth.position.set(0, 0, 9.2);
  spire.add(mouth);
  put(mouth, rbox(13, 9, 2, 1.2), mat('#2F3B52', 0.5), 0, 0, -0.6);
  put(mouth, rbox(10, 6.4, 0.6, 0.6), mat('#1C1A4A', 0.6, '#1C1A4A'), 0, 0, 0.3, false);
  const frameMat = new THREE.MeshStandardMaterial({ color: '#F5A524', emissive: '#F5A524', emissiveIntensity: 0.9 });
  for (const [w, hgt, x, y] of [[12, 0.7, 0, 4], [12, 0.7, 0, -4], [0.7, 8.6, 6, 0], [0.7, 8.6, -6, 0]] as const) put(mouth, rbox(w, hgt, 0.8, 0.3), frameMat, x, y, 0.6, false);
  }
  solid.push({ x: 0, z: 0, r: 11 });
  // Approach lights: two rows that chase towards the mouth
  const lights: THREE.Sprite[] = [];
  for (let i = 0; i < 10; i++) for (const s of [-1, 1]) { const l = glow('#F5A524', 3.2, 0.9); l.position.set(s * 6.5, -1.2, 18 + i * 8); l.userData.i = i; group.add(l); lights.push(l); }
  let hint: 0 | 1 | 2 = 0;
  const frame = station ? ownMaterial(station, 'accent')[0] : null;
  const hintCol = [new THREE.Color('#F5A524'), new THREE.Color('#F5A524'), new THREE.Color('#7BC74D')];
  // Traffic: little ships circling high above the plane (they never get in the way)
  const traffic: { g: THREE.Group; r: number; sp: number; y: number; a: number }[] = [];
  ['#E5484D', '#FFD84D', '#7BC74D', '#C9A7FF', '#3BA7E8', '#F2729B', '#FFFFFF'].forEach((c, i) => {
    const g = trafficShip(c);
    g.scale.setScalar(1.3);
    group.add(g);
    traffic.push({ g, r: 60 + i * 22, sp: (i % 2 ? 1 : -1) * (0.18 + R() * 0.12), y: 6 + (i % 3) * 3, a: R() * 6 });
  });
  // Floating cargo containers: space debris you bounce off
  const crateCols = ['#E5484D', '#3BA7E8', '#FFD84D', '#7BC74D', '#F2729B'];
  const crates: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) {
    const a = 0.4 + R() * 1.0, d = 140 + R() * 90;
    const x = Math.cos(a) * d, z = -Math.sin(a) * d;
    if (solid.some((k) => Math.hypot(k.x - x, k.z - z) < k.r + 6)) continue;
    const c = put(group, rbox(5, 3.2, 3.2, 0.3), mat(crateCols[i % 5], 0.5), x, (R() - 0.5) * 2, z);
    c.rotation.set(R() * 0.5, R() * 6, R() * 0.5);
    c.userData.spin = (R() - 0.5) * 0.4;
    crates.push(c);
    solid.push({ x, z, r: 3.2 });
  }
  // Marker buoys round the station
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; const b = buoy(i % 2 ? '#2EC4B6' : '#F5A524'); b.position.set(Math.cos(a) * 190, 0, Math.sin(a) * 190); group.add(b); solid.push({ x: b.position.x, z: b.position.z, r: 1.2 }); }
  // Far glows: the nebula around the spaceport
  for (let i = 0; i < 10; i++) { const s = glow(['#3BA7E8', '#8B5CF6', '#F5A524'][i % 3], 240 + R() * 200, 0.2); const a = R() * 6.28, r = 120 + R() * 300; s.position.set(Math.cos(a) * r, -160 - R() * 100, Math.sin(a) * r); group.add(s); }

  const gates = [makeGate('sparkle', -240, 250, Math.atan2(-240, 250)), makeGate('bloom', 260, 230, Math.atan2(260, 230)),
    ...([['crystal', -330, 60], ['redrock', 330, 40], ['neon', -150, -330], ['mining', 160, -330]] as const).map(([to, x, z]) => makeGate(to, x, z, Math.atan2(x, z)))];
  for (const g of gates) group.add(g.group);
  const finds = [
    makeFind('satellite', 'An old satellite', 'An old satellite! It has been circling here for years.', -250, -170, satellite()),
    makeFind('garden', 'A floating garden', 'A little garden pod, floating by itself! The plants look happy.', 270, -150, gardenPod()),
    makeFind('buoy', 'The rainbow beacon', 'The rainbow beacon! Pilots say it brings good luck.', -40, -320, rainbowBuoy()),
  ];
  for (const f of finds) group.add(f.obj);
  const shower = meteorShower(group, 11);
  const region: Region = {
    id: 'central', group, edge: 380, gates, finds, palette: PALETTES.central, events: [],
    spots: [{ id: 'dock', kind: 'dock', name: 'Comet Central', x: 0, z: 13.5, dir: Math.PI, r: 5.5 }],
    collide: (p, r) => circleCollide(solid, p, r),
    dockHint(s) { hint = s; },
    update(dt, t) {
      wheel.rotation.y += dt * 0.05;
      halo.rotation.y += dt * 0.3;
      beacon.scale.setScalar(Math.sin(t * 4) > 0 ? 1.15 : 0.85);
      if (frame) frame.color.copy(hintCol[hint]);
      // Lights chase in towards the mouth; green when you are lined up
      for (const l of lights) {
        const i = l.userData.i as number;
        const on = ((t * 6 - (9 - i)) % 10 + 10) % 10 < 2;
        const m = l.material as THREE.SpriteMaterial;
        m.color.copy(hintCol[hint]);
        m.opacity = hint === 2 ? 0.95 : on ? 0.95 : 0.25;
      }
      for (const tr of traffic) {
        tr.a += tr.sp * dt;
        tr.g.position.set(Math.cos(tr.a) * tr.r, tr.y, Math.sin(tr.a) * tr.r);
        tr.g.rotation.y = -tr.a + (tr.sp > 0 ? Math.PI : 0);
      }
      for (const c of crates) c.rotation.y += (c.userData.spin as number) * dt;
      spinGates(gates, dt, t);
      bobFinds(finds, dt, t);
      if (shower.update(dt, { x: 0, z: 0 })) region.events.push('shower');
    },
    dots: () => [
      { x: 0, z: 0, colour: '#CBD5E1', size: 9 },
      ...crates.map((c) => ({ x: c.position.x, z: c.position.z, colour: '#94A3B8', size: 1.5 })),
    ],
  };
  return region;
}

// ---------------------------------------------------------------- Planet Bloom

export function stripeTexture(a: string, b: string): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const x = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? a : b; x.fillRect(0, i * 8, 64, 8); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function roundTree(R: () => number): THREE.Group {
  const g = new THREE.Group();
  put(g, cyl(0.25, 0.35, 1.6, 8), mat('#A86B3C', 0.7), 0, 0.8, 0);
  put(g, sphere(1.3 + R() * 0.5, 14, 10), mat(['#5DB143', '#5DB143', '#5DB143', '#7BC74D'][Math.floor(R() * 4)], 0.6), 0, 2.4, 0);
  return g;
}

function domeHouse(colour: string): THREE.Group {
  const g = new THREE.Group();
  put(g, new THREE.SphereGeometry(1.6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(colour, 0.45), 0, 0, 0);
  put(g, rbox(0.7, 1.1, 0.3, 0.2), mat('#A86B3C', 0.6), 0, 0.5, 1.45, false);
  put(g, cyl(0.3, 0.3, 0.12, 12), mat('#FFF1A8', 0.2, '#D9A066'), 0.85, 0.9, 1.25, false).rotation.x = Math.PI / 2 - 0.5;
  put(g, sphere(0.35, 10, 8), mat('#FFFFFF', 0.4), 0, 1.65, 0);
  return g;
}

export function buildBloom(): Region {
  const group = new THREE.Group();
  const R = rng(303);
  const PR = 46;
  const planet = new THREE.Group();
  planet.position.set(0, -(PR + 8), 0);
  group.add(planet);
  const spin = new THREE.Group();
  planet.add(spin);
  put(spin, sphere(PR, 64, 40), mat('#7BC74D', 0.65), 0, 0, 0);
  // Ponds and meadows in other greens and blues
  for (let i = 0; i < 18; i++) { const p = new THREE.Mesh(cyl(4 + R() * 5, 4 + R() * 5, 0.4, 24), mat(i % 3 ? '#86CC63' : '#7DD3FC', i % 3 ? 0.7 : 0.15)); onSurface(spin, p, PR, (R() - 0.5) * 2.6, R() * Math.PI * 2, 0.15); }
  // Striped farm fields
  const fieldTex = [stripeTexture('#FFD84D', '#F5A524'), stripeTexture('#86CC63', '#7BC74D'), stripeTexture('#D9A066', '#D9774B')];
  for (let i = 0; i < 14; i++) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(7, 0.3, 5), new THREE.MeshStandardMaterial({ map: fieldTex[i % 3], roughness: 0.8 }));
    onSurface(spin, f, PR, (R() - 0.5) * 2.4, R() * Math.PI * 2, 0.05);
  }
  // Forests
  for (let i = 0; i < 110; i++) onSurface(spin, roundTree(R), PR, (R() - 0.5) * 2.8, R() * Math.PI * 2, 0.1);
  // Little towns of dome houses
  const houseCols = ['#F5A524', '#F2729B', '#C9A7FF', '#FFFFFF', '#7DD3FC'];
  for (let town = 0; town < 4; town++) {
    const lat = (R() - 0.5) * 1.8, lon = R() * Math.PI * 2;
    for (let k = 0; k < 7; k++) onSurface(spin, domeHouse(houseCols[(town + k) % 5]), PR, lat + (R() - 0.5) * 0.18, lon + (R() - 0.5) * 0.22, 0.2);
  }
  // Bloom Market at the top: a flower-shaped hall, stalls and Bloomlings
  const top = new THREE.Group();
  top.position.y = PR - 0.2;
  planet.add(top);
  put(top, cyl(5, 5.5, 0.6, 32), mat('#FFF1A8', 0.7), 0, 0.3, 0);
  put(top, new THREE.SphereGeometry(3.4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#FFFFFF', 0.35), 0, 0.6, 0);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const p = put(top, sphere(1.6, 14, 10), mat(i % 2 ? '#F2729B' : '#F2729B', 0.4), Math.cos(a) * 3.2, 3.4, Math.sin(a) * 3.2); p.scale.set(1, 0.3, 0.6); p.rotation.y = -a; p.rotation.z = 0.5; }
  put(top, sphere(1, 14, 10), mat('#FFD84D', 0.4, '#F5A524'), 0, 4, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const stall = new THREE.Group(); stall.position.set(Math.cos(a) * 5.4, 0.6, Math.sin(a) * 5.4); stall.rotation.y = -a + Math.PI / 2;
    put(stall, rbox(1.8, 0.8, 1, 0.1), mat('#D9A066', 0.6), 0, 0.4, 0);
    put(stall, rbox(2.1, 0.15, 1.3, 0.05), mat(houseCols[i], 0.5), 0, 1.7, 0);
    for (const s of [-1, 1]) put(stall, cyl(0.05, 0.05, 1.3, 6), mat('#A86B3C'), s * 0.9, 1.05, 0.5);
    for (let f = 0; f < 3; f++) put(stall, sphere(0.2, 8, 6), mat(['#E5484D', '#FFD84D', '#C9A7FF'][f], 0.4), -0.5 + f * 0.5, 0.95, 0, false);
    top.add(stall);
  }
  const folk: THREE.Group[] = [];
  for (let i = 0; i < 7; i++) { const b = bloomling(['#F5A524', '#C9A7FF', '#7DD3FC', '#F2729B', '#7BC74D'][i % 5]); const a = i * 0.9 + 0.2; b.position.set(Math.cos(a) * 7, 0.6, Math.sin(a) * 7); b.rotation.y = -a - Math.PI / 2; b.scale.setScalar(0.9); b.userData.ph = i; top.add(b); folk.push(b); }
  // A leafy ring round the planet
  const ringMesh = put(planet, new THREE.TorusGeometry(PR + 10, 0.9, 8, 120), mat('#86CC63', 0.5), 0, 0, 0, false);
  ringMesh.rotation.x = Math.PI / 2 + 0.28;
  // Little moon Petal
  const moon = new THREE.Group(); moon.position.set(170, -24, -150); group.add(moon);
  put(moon, sphere(10, 32, 20), mat('#CBD5E1', 0.7), 0, 0, 0);
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(cyl(1.4, 1.6, 0.4, 14), mat('#C9A7FF', 0.8)); onSurface(moon, c, 10, (R() - 0.5) * 2, R() * 6.28, 0.15); }
  for (let i = 0; i < 6; i++) onSurface(moon, roundTree(R), 10, 0.9 + R() * 0.5, R() * 6.28, 0.1);
  const solid: { x: number; z: number; r: number }[] = [{ x: 170, z: -150, r: 7 }];
  // Drifting seed pods: soft fluffy things you bounce off
  const pods: { g: THREE.Group; bx: number; bz: number; ph: number }[] = [];
  for (let i = 0; i < 22; i++) {
    const a = R() * Math.PI * 2, d = 90 + R() * 200;
    const bx = Math.cos(a) * d, bz = Math.sin(a) * d;
    if (Math.hypot(bx, bz - 300) < 40 || Math.hypot(bx, bz - 14) < 30) continue;
    const g = new THREE.Group();
    put(g, sphere(0.5, 10, 8), mat('#A86B3C', 0.7), 0, 0, 0);
    for (let k = 0; k < 10; k++) { const s = put(g, cyl(0.04, 0.04, 2.2, 4), mat('#FFFFFF', 0.6), 0, 0, 0, false); s.rotation.set(R() * 6, 0, R() * 6); s.position.set(0, 0, 0); }
    g.add(glow('#FFFFFF', 5.5, 0.55));
    g.position.set(bx, 0, bz);
    group.add(g);
    pods.push({ g, bx, bz, ph: R() * 6 });
    solid.push({ x: bx, z: bz, r: 1.6 });
  }
  for (let i = 0; i < 12; i++) { const s = glow(['#5DB143', '#2EC4B6', '#D9A066'][i % 3], 240 + R() * 220, 0.14); const a = R() * 6.28, r = 100 + R() * 320; s.position.set(Math.cos(a) * r, -170 - R() * 100, Math.sin(a) * r); group.add(s); }
  // The Bloom sun, warm and yellow
  const sun = put(group, sphere(36, 28, 18), new THREE.MeshBasicMaterial({ color: '#FFF1A8' }), -420, -70, -600, false);
  sun.add(glow('#FFF1A8', 240, 0.85));

  // Landing ring just before the pole, facing the Star Lane (you arrive flying straight at it)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.45, 12, 48), new THREE.MeshStandardMaterial({ color: '#F5A524', emissive: '#F5A524', emissiveIntensity: 0.7, roughness: 0.3 }));
  ring.position.set(0, 0, 14);
  ring.rotation.y = Math.PI;
  ring.add(glow('#FFF1A8', 16, 0.5));
  group.add(ring);

  const gates = [makeGate('central', 0, 300, 0), makeGate('edge', 0, -300, Math.PI)];
  for (const g of gates) group.add(g.group);
  const finds = [
    makeFind('flower', 'A giant space flower', 'A giant space flower! It grows without any soil at all.', -210, -60, spaceFlower(), 4),
    makeFind('picnic', 'A Bloomling picnic', 'A picnic on a floating rock! The Bloomlings wave hello.', 150, 210, picnicRock(), 1),
    makeFind('comet', 'A tiny comet', 'A tiny comet! Comets are made of ice and dust.', -150, 250, tinyComet(), 3),
  ];
  for (const f of finds) group.add(f.obj);
  const shower = meteorShower(group, 23);
  let first = true;
  const region: Region = {
    id: 'bloom', group, edge: 360, gates, finds, palette: PALETTES.bloom, events: [],
    spots: [{ id: 'land', kind: 'land', name: 'Planet Bloom', x: 0, z: 14, dir: Math.PI, r: 6 }],
    collide: (p, r) => circleCollide(solid, p, r),
    update(dt, t) {
      // The first visit gets a meteor shower soon after you arrive
      if (first) { first = false; shower.start(); region.events.push('shower'); }
      spin.rotation.y += dt * 0.03;
      ring.scale.setScalar(1 + Math.sin(t * 3) * 0.03);
      for (const b of folk) b.position.y = 0.6 + Math.abs(Math.sin(t * 3 + (b.userData.ph as number))) * 0.35;
      for (const p of pods) { p.g.position.set(p.bx + Math.sin(t * 0.3 + p.ph) * 3, Math.sin(t * 0.8 + p.ph) * 0.8, p.bz + Math.cos(t * 0.25 + p.ph) * 3); p.g.rotation.y += dt * 0.5; }
      for (let i = 0; i < pods.length; i++) { solid[i + 1].x = pods[i].g.position.x; solid[i + 1].z = pods[i].g.position.z; }
      spinGates(gates, dt, t);
      bobFinds(finds, dt, t);
      if (shower.update(dt, { x: 0, z: 0 })) region.events.push('shower');
    },
    dots: () => [
      { x: 0, z: 0, colour: '#7BC74D', size: PR * 0.45 },
      { x: 170, z: -150, colour: '#CBD5E1', size: 4.5 },
    ],
  };
  return region;
}
