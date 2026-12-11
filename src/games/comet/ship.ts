/**
 * The Little Dipper: a round 1960s tin rocket with the child's own animal in
 * a bubble helmet. Paint, trim and sticker are cosmetic; the three upgrade
 * slots (engine, cargo bay, bubble beam) change how it flies. Nose faces +z.
 */
import * as THREE from 'three';
import { buildAvatar } from '../../core/avatar3d';
import type { AnimalId } from '../../core/types';
import { cone, cyl, mat, put, sphere } from '../../hub/toy';

export type ShipSticker = 'none' | 'star' | 'moon' | 'heart' | 'bolt' | 'planet';
export interface ShipConfig { colour: string; trim: string; sticker: ShipSticker }
export interface Upgrades { engine: 1 | 2 | 3; cargo: 1 | 2 | 3; beam: 1 | 2 | 3 }
export type Slot = keyof Upgrades;

export const SHIP_PAINTS = ['#E8443A', '#FFB84D', '#FFC93C', '#7BC74D', '#5EE0C8', '#3A86FF', '#B48CF2', '#F2729B', '#FBFBF8', '#2B2F45'];
export const SHIP_STICKERS: ShipSticker[] = ['none', 'star', 'moon', 'heart', 'bolt', 'planet'];
export const defaultShip = (colour = '#E8443A'): ShipConfig => ({ colour, trim: '#FFB84D', sticker: 'star' });
export const defaultUpgrades = (): Upgrades => ({ engine: 1, cargo: 1, beam: 1 });

/** Stars needed to reach a level (from the level below). */
export const UPGRADE_COST: Record<2 | 3, number> = { 2: 4, 3: 8 };

/** What each slot does at each level, for flying and for the hangar's picture bars. */
export function shipStats(u: Upgrades): { speed: number; boost: number; cargo: number; beamRadius: number; beamReload: number } {
  return {
    speed: [0, 26, 30, 34][u.engine],
    boost: [0, 46, 54, 62][u.engine],
    cargo: u.cargo,
    beamRadius: [0, 2.2, 3, 3.8][u.beam],
    beamReload: [0, 0.9, 0.65, 0.45][u.beam],
  };
}

export function isShip(v: unknown): v is ShipConfig {
  const s = v as ShipConfig;
  return !!s && typeof s === 'object' && typeof s.colour === 'string' && typeof s.trim === 'string' && SHIP_STICKERS.includes(s.sticker);
}

// ---------------------------------------------------------------- the model

export interface ShipModel {
  group: THREE.Group;
  /** Banks and bobs. */
  body: THREE.Group;
  flame: THREE.Mesh;
  /** The tow hook's eye, for drawing the rope. */
  hook: THREE.Object3D;
  /** Shows while the bubble shield is up (Asteroid Patrol). */
  shield: THREE.Mesh;
  update(dt: number, t: number, bank: number, boost: boolean, speed01: number): void;
}

const glass = new THREE.MeshPhysicalMaterial({ color: '#BFEFFF', roughness: 0.05, transparent: true, opacity: 0.3, clearcoat: 1, depthWrite: false });
const tin = (c: string) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15 });

function stickerShape(s: ShipSticker): THREE.Shape | null {
  const sh = new THREE.Shape();
  switch (s) {
    case 'star': for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.14 : 0.32, a = (i / 10) * Math.PI * 2 + Math.PI / 2; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return sh;
    case 'moon': sh.absarc(0, 0, 0.3, Math.PI * 0.3, Math.PI * 1.7, false); sh.absarc(0.12, 0, 0.22, Math.PI * 1.55, Math.PI * 0.45, true); return sh;
    case 'heart': sh.moveTo(0, -0.28); sh.bezierCurveTo(-0.42, 0, -0.28, 0.36, 0, 0.15); sh.bezierCurveTo(0.28, 0.36, 0.42, 0, 0, -0.28); return sh;
    case 'bolt': sh.moveTo(0.08, 0.36); sh.lineTo(-0.2, -0.02); sh.lineTo(-0.02, -0.02); sh.lineTo(-0.1, -0.36); sh.lineTo(0.2, 0.06); sh.lineTo(0.02, 0.06); sh.closePath(); return sh;
    case 'planet': sh.absarc(0, 0, 0.22, 0, Math.PI * 2, false); return sh;
    default: return null;
  }
}
const STICKER_COL: Record<ShipSticker, string> = { none: '#fff', star: '#FFC93C', moon: '#FFF3B0', heart: '#F2729B', bolt: '#FFC93C', planet: '#5EE0C8' };

export function buildShip(cfg: ShipConfig, pilot: { animal: AnimalId; colour: string } | null, u: Upgrades = defaultUpgrades()): ShipModel {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const paint = tin(cfg.colour);
  const trim = tin(cfg.trim);
  const chrome = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.15, metalness: 0.9 });
  const dark = mat('#2B2F45', 0.4);

  // Round egg body (lathe along y, then laid along z)
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24; // 0 tail .. 1 nose
    const r = 1.05 * Math.pow(Math.sin(Math.PI * (0.12 + 0.88 * t)), 0.6);
    prof.push(new THREE.Vector2(Math.max(0.001, r), -1.7 + t * 3.6));
  }
  const hull = new THREE.LatheGeometry(prof, 32);
  hull.rotateX(Math.PI / 2);
  put(body, hull, paint, 0, 0, 0);
  // Trim band, nose cone and the tail ring
  const band = put(body, cyl(1.08, 1.08, 0.36, 32), trim, 0, 0, 0.35); band.rotation.x = Math.PI / 2;
  const nose = put(body, cone(0.5, 0.9, 24), trim, 0, 0, 2.1); nose.rotation.x = Math.PI / 2;
  const ring = put(body, new THREE.TorusGeometry(0.7, 0.1, 10, 28), chrome, 0, 0, -1.6);
  void ring;
  // Rivets round the band
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; put(body, sphere(0.05, 6, 5), chrome, Math.cos(a) * 1.1, Math.sin(a) * 1.1, 0.35, false); }
  // Three fins: two side, one under
  const fin = new THREE.Shape();
  // Shape x runs back along the hull, shape y out from it
  fin.moveTo(0, 0); fin.lineTo(1.05, 0); fin.lineTo(1.35, 0.95); fin.quadraticCurveTo(1.3, 1.1, 1.05, 1.05); fin.lineTo(0.15, 0.12); fin.closePath();
  const finGeo = new THREE.ExtrudeGeometry(fin, { depth: 0.14, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
  finGeo.translate(0, 0, -0.07);
  for (const a of [Math.PI, Math.PI / 3, -Math.PI / 3]) {
    const f = new THREE.Mesh(finGeo, trim);
    f.castShadow = true;
    // Fin in the plane containing the ship's axis; rotate round the axis
    const holder = new THREE.Group();
    f.rotation.y = Math.PI / 2; // shape x -> -z (backwards), shape y -> out, depth -> x
    f.position.set(0, 0.72, -0.45);
    holder.add(f);
    holder.rotation.z = a;
    body.add(holder);
  }
  // Sticker on both sides
  const sh = stickerShape(cfg.sticker);
  if (sh) for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 6), new THREE.MeshStandardMaterial({ color: STICKER_COL[cfg.sticker] === cfg.colour ? '#FBFBF8' : STICKER_COL[cfg.sticker], roughness: 0.4, side: THREE.DoubleSide }));
    m.position.set(1.0 * s, 0.05, -0.55);
    m.rotation.y = s * Math.PI / 2;
    body.add(m);
    if (cfg.sticker === 'planet') { const r = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 20), m.material); r.position.copy(m.position); r.position.x += 0.005 * s; r.rotation.set(0, s * Math.PI / 2, 0.5); r.scale.set(1, 0.4, 1); body.add(r); }
  }
  // Cockpit: glass dome on top with the pilot in a bubble helmet
  const pit = new THREE.Group();
  pit.position.set(0, 0.72, 0.55);
  body.add(pit);
  put(pit, cyl(0.62, 0.68, 0.16, 28), chrome, 0, 0, 0);
  if (pilot) {
    const av = buildAvatar(pilot.animal, pilot.colour);
    av.group.scale.setScalar(0.42);
    av.group.position.set(0, -0.36, 0);
    pit.add(av.group);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.29, 20, 14), glass);
    helmet.position.set(0, 0.25, 0.02);
    pit.add(helmet);
  }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), glass);
  dome.renderOrder = 3;
  pit.add(dome);
  // Antenna with a light
  put(body, cyl(0.025, 0.025, 0.6, 6), chrome, 0, 1.0, -0.6);
  const tip = put(body, sphere(0.09, 10, 8), mat('#FF5A5F', 0.3, '#FF5A5F'), 0, 1.32, -0.6, false);
  // Upgrade bits you can see: bigger engine bell, a cargo pod, a beam dish
  const bell = put(body, cyl(0.42 + u.engine * 0.08, 0.3, 0.45, 20), chrome, 0, 0, -1.9); bell.rotation.x = Math.PI / 2;
  if (u.cargo >= 2) { const pod = put(body, cyl(0.32, 0.32, 1.1, 16), trim, 0, -0.95, -0.2); pod.rotation.x = Math.PI / 2; for (const z of [-0.75, 0.35]) { const c = put(body, sphere(0.32, 12, 8), trim, 0, -0.95, z); c.scale.set(1, 1, 0.6); } }
  if (u.cargo >= 3) for (const s of [-1, 1]) { const pod = put(body, cyl(0.22, 0.22, 0.8, 12), paint, 1.05 * s, -0.45, -0.3); pod.rotation.x = Math.PI / 2; }
  const dish = put(body, cyl(0.12 + u.beam * 0.08, 0.04, 0.12, 16), mat('#5EE0C8', 0.3, '#2A8C7C'), 0, -0.82, 1.3); dish.rotation.x = Math.PI / 2 + 0.4;
  const hook = new THREE.Object3D();
  hook.position.set(0, -0.3, -2.2);
  body.add(hook);
  // Exhaust flame
  const flame = new THREE.Mesh(cone(0.45, 1.6, 16), new THREE.MeshBasicMaterial({ color: '#FFB84D', transparent: true, opacity: 0.9, depthWrite: false }));
  flame.rotation.x = -Math.PI / 2;
  flame.position.set(0, 0, -2.9);
  body.add(flame);
  const core = new THREE.Mesh(cone(0.22, 1.0, 12), new THREE.MeshBasicMaterial({ color: '#FFF6C9', transparent: true, opacity: 0.95, depthWrite: false }));
  core.position.y = 0.2;
  flame.add(core);
  const shield = new THREE.Mesh(new THREE.SphereGeometry(2.6, 24, 16), new THREE.MeshBasicMaterial({ color: '#5EE0C8', transparent: true, opacity: 0.18, depthWrite: false }));
  shield.visible = false;
  g.add(shield);
  void dark;

  return {
    group: g, body, flame, hook, shield,
    update(dt, t, bank, boost, speed01) {
      body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, -bank * 0.55, Math.min(1, dt * 5));
      body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, boost ? -0.06 : 0, Math.min(1, dt * 4));
      body.position.y = Math.sin(t * 2.2) * 0.12;
      const f = (boost ? 1.6 : 0.6 + speed01 * 0.5) * (1 + Math.sin(t * 40) * 0.12);
      flame.scale.set(boost ? 1.2 : 1, f, boost ? 1.2 : 1);
      flame.position.z = -2.2 - f * 0.75;
      (flame.material as THREE.MeshBasicMaterial).color.set(boost ? '#5EE0C8' : '#FFB84D');
      (tip.material as THREE.MeshStandardMaterial).emissiveIntensity = Math.sin(t * 5) > 0 ? 1.4 : 0.2;
      if (shield.visible) shield.scale.setScalar(1 + Math.sin(t * 6) * 0.03);
    },
  };
}

/** How the ship handles: a better engine picks up speed faster. */
export function shipHandling(u: Upgrades): { accel: number; turn: number; grip: number } {
  return { accel: [0, 1, 1.15, 1.3][u.engine], turn: 1, grip: 1 };
}
