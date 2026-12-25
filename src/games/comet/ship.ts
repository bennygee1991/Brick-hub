/**
 * Comet Couriers' ships: round tin rockets with the child's own animal in a
 * bubble helmet. The Little Dipper is everyone's first; the Showroom's other
 * ships use the same parts in new shapes (HULLS). Paint, trim and sticker are
 * cosmetic; the three upgrade slots (engine, cargo bay, bubble beam) change
 * how it flies. Nose faces +z.
 */
import * as THREE from 'three';
import { buildAvatar } from '../../core/avatar3d';
import type { AnimalId } from '../../core/types';
import { cone, cyl, mat, put, rbox, sphere } from '../../hub/toy';
import { joint, toy } from './art';

export type ShipSticker = 'none' | 'star' | 'moon' | 'heart' | 'bolt' | 'planet';
export interface ShipConfig { colour: string; trim: string; sticker: ShipSticker }
export interface Upgrades { engine: 1 | 2 | 3; cargo: 1 | 2 | 3; beam: 1 | 2 | 3 }
export type Slot = keyof Upgrades;

export const SHIP_PAINTS = ['#E5484D', '#F5A524', '#FFD84D', '#7BC74D', '#2EC4B6', '#3BA7E8', '#C9A7FF', '#F2729B', '#FFFFFF', '#2F3B52'];
export const SHIP_STICKERS: ShipSticker[] = ['none', 'star', 'moon', 'heart', 'bolt', 'planet'];
export const defaultShip = (colour = '#E5484D'): ShipConfig => ({ colour, trim: '#F5A524', sticker: 'star' });
export const defaultUpgrades = (): Upgrades => ({ engine: 1, cargo: 1, beam: 1 });


/** What each slot does at each level, for flying and for the hangar's picture bars. */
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

const glass = new THREE.MeshPhysicalMaterial({ color: '#BFE6FF', roughness: 0.05, transparent: true, opacity: 0.3, clearcoat: 1, depthWrite: false });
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
const STICKER_COL: Record<ShipSticker, string> = { none: '#fff', star: '#FFD84D', moon: '#FFF1A8', heart: '#F2729B', bolt: '#FFD84D', planet: '#2EC4B6' };

/** The shape of each ship in the Showroom. All built from the same toy-rocket parts, original to Comet Couriers. */
export interface HullDef {
  /** Length and fatness against the Little Dipper. */
  len: number; rad: number;
  nose: 'cone' | 'needle' | 'round';
  /** Fin angles round the hull (0 is straight up), and their size. */
  fins: number[]; finScale: number;
  /** 0 none, 1 swept wings, 2 delta wings. */
  wings: 0 | 1 | 2;
  /** Two extra engines on the sides. */
  twin: boolean;
  /** Cargo pods along the sides (haulers). */
  pods: 0 | 2 | 4;
  /** A ring round the middle (explorers). */
  halo: boolean;
  /** Stripes round the tail: one colour, or a rainbow. */
  stripes: string[];
  /** Showroom colours before you paint it: body and trim. */
  factory: [string, string];
}
const UP = 0, SIDE = Math.PI / 2;
export const HULLS: Record<string, HullDef> = {
  dipper: { len: 1, rad: 1, nose: 'cone', fins: [Math.PI, Math.PI / 3, -Math.PI / 3], finScale: 1, wings: 0, twin: false, pods: 0, halo: false, stripes: [], factory: ['#E5484D', '#F5A524'] },
  sparrow: { len: 1.1, rad: 0.82, nose: 'needle', fins: [UP], finScale: 0.8, wings: 1, twin: false, pods: 0, halo: false, stripes: ['#FFFFFF'], factory: ['#7DD3FC', '#FFFFFF'] },
  mule: { len: 0.95, rad: 1.25, nose: 'round', fins: [Math.PI, SIDE, -SIDE], finScale: 0.8, wings: 0, twin: false, pods: 2, halo: false, stripes: [], factory: ['#94A3B8', '#FFD84D'] },
  pathfinder: { len: 1.05, rad: 0.95, nose: 'cone', fins: [Math.PI, Math.PI / 3, -Math.PI / 3], finScale: 0.9, wings: 0, twin: false, pods: 0, halo: true, stripes: [], factory: ['#7BC74D', '#2F3B52'] },
  dart: { len: 1.25, rad: 0.8, nose: 'needle', fins: [Math.PI / 3, -Math.PI / 3], finScale: 0.9, wings: 2, twin: true, pods: 0, halo: false, stripes: [], factory: ['#F5A524', '#E5484D'] },
  zoomtail: { len: 1.3, rad: 0.74, nose: 'needle', fins: [UP], finScale: 1.35, wings: 1, twin: false, pods: 0, halo: false, stripes: ['#FFD84D', '#2F3B52'], factory: ['#2F3B52', '#FFD84D'] },
  barge: { len: 1.1, rad: 1.32, nose: 'round', fins: [SIDE, -SIDE], finScale: 0.9, wings: 0, twin: true, pods: 4, halo: false, stripes: ['#2F3B52'], factory: ['#FFD84D', '#2F3B52'] },
  nomad: { len: 1.15, rad: 1, nose: 'round', fins: [SIDE, -SIDE], finScale: 1.1, wings: 1, twin: false, pods: 0, halo: true, stripes: [], factory: ['#C9A7FF', '#2EC4B6'] },
  streak: { len: 1.4, rad: 0.7, nose: 'needle', fins: [Math.PI, SIDE, -SIDE], finScale: 1.1, wings: 2, twin: true, pods: 0, halo: false, stripes: ['#FFFFFF'], factory: ['#E5484D', '#FFFFFF'] },
  glider: { len: 1.2, rad: 0.9, nose: 'needle', fins: [Math.PI, Math.PI / 3, -Math.PI / 3], finScale: 1.2, wings: 2, twin: false, pods: 0, halo: true, stripes: ['#E5484D', '#FFD84D', '#7BC74D', '#3BA7E8'], factory: ['#FFFFFF', '#C9A7FF'] },
};

export function buildShip(cfg: ShipConfig, pilot: { animal: AnimalId; colour: string } | null, u: Upgrades = defaultUpgrades(), hullId = 'dipper'): ShipModel {
  const H = HULLS[hullId] ?? HULLS.dipper;
  const L = H.len, R = H.rad;
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const paint = tin(cfg.colour);
  const trim = tin(cfg.trim);
  const chrome = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.15, metalness: 0.9 });
  // The Blender hull in the child's own colours; its fins, wings, engines, pods and halo come with it
  const made = toy(`ship_${HULLS[hullId] ? hullId : 'dipper'}`, { accent: cfg.colour, accent2: cfg.trim });
  if (made) body.add(made);
  const nacelles: THREE.Mesh[] = [];
  if (!made) {

  // Round egg body (lathe along y, then laid along z)
  const prof: THREE.Vector2[] = [];
  const shape = H.nose === 'needle' ? 0.8 : H.nose === 'round' ? 0.4 : 0.6;
  for (let i = 0; i <= 24; i++) {
    const t = i / 24; // 0 tail .. 1 nose
    const r = 1.05 * R * Math.pow(Math.sin(Math.PI * (0.12 + 0.88 * t)), shape);
    prof.push(new THREE.Vector2(Math.max(0.001, r), (-1.7 + t * 3.6) * L));
  }
  const hull = new THREE.LatheGeometry(prof, 32);
  hull.rotateX(Math.PI / 2);
  put(body, hull, paint, 0, 0, 0);
  // Trim band, nose and the tail ring
  const band = put(body, cyl(1.08 * R, 1.08 * R, 0.36, 32), trim, 0, 0, 0.35 * L); band.rotation.x = Math.PI / 2;
  if (H.nose === 'cone') { const nose = put(body, cone(0.5 * R, 0.9, 24), trim, 0, 0, 1.9 * L + 0.2); nose.rotation.x = Math.PI / 2; }
  if (H.nose === 'needle') { const nose = put(body, cone(0.32 * R, 1.5, 20), trim, 0, 0, 1.9 * L + 0.5); nose.rotation.x = Math.PI / 2; }
  put(body, new THREE.TorusGeometry(0.7 * R, 0.1, 10, 28), chrome, 0, 0, -1.6 * L);
  H.stripes.forEach((c, i) => { const st = put(body, cyl(1.0 * R - i * 0.04, 1.0 * R - i * 0.04, 0.16, 32), tin(c), 0, 0, -0.55 * L - i * 0.2); st.rotation.x = Math.PI / 2; });
  // Rivets round the band
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; put(body, sphere(0.05, 6, 5), chrome, Math.cos(a) * 1.1 * R, Math.sin(a) * 1.1 * R, 0.35 * L, false); }
  // Fins
  const fin = new THREE.Shape();
  // Shape x runs back along the hull, shape y out from it
  fin.moveTo(0, 0); fin.lineTo(1.05, 0); fin.lineTo(1.35, 0.95); fin.quadraticCurveTo(1.3, 1.1, 1.05, 1.05); fin.lineTo(0.15, 0.12); fin.closePath();
  const finGeo = new THREE.ExtrudeGeometry(fin, { depth: 0.14, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
  finGeo.translate(0, 0, -0.07);
  for (const a of H.fins) {
    const f = new THREE.Mesh(finGeo, trim);
    f.castShadow = true;
    const holder = new THREE.Group();
    f.rotation.y = Math.PI / 2; // shape x -> -z (backwards), shape y -> out, depth -> x
    f.position.set(0, 0.72 * R, -0.45 * L);
    f.scale.setScalar(H.finScale);
    holder.add(f);
    // Angle 0 is up; the Little Dipper's fins are measured from the bottom
    holder.rotation.z = a;
    body.add(holder);
  }
  // Wings
  if (H.wings) for (const sd of [-1, 1]) {
    const w = new THREE.Shape();
    const pts = H.wings === 1 ? [[0, 0.5], [1.9, -0.7], [1.9, -1.1], [0, -0.7]] : [[0, 0.9], [2.0, -1.0], [0, -1.0]];
    pts.forEach(([x, y], i) => (i ? w.lineTo(x * sd, y * L) : w.moveTo(x * sd, y * L)));
    w.closePath();
    const wg = new THREE.ExtrudeGeometry(w, { depth: 0.12, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 });
    wg.rotateX(Math.PI / 2);
    const m = new THREE.Mesh(wg, trim);
    m.castShadow = true;
    m.position.set(0.75 * R * sd, -0.15 * R, -0.3 * L);
    body.add(m);
  }
  // Side engines
  if (H.twin) for (const sd of [-1, 1]) {
    const x = (1.05 * R + 0.55) * sd;
    const n = put(body, cyl(0.32, 0.26, 1.7 * L, 16), paint, x, -0.2, -0.6 * L); n.rotation.x = Math.PI / 2;
    put(body, cyl(0.34, 0.34, 0.14, 16), trim, x, -0.2, 0.25 * L).rotation.x = Math.PI / 2;
    const glowEnd = put(body, cyl(0.22, 0.22, 0.06, 14), new THREE.MeshBasicMaterial({ color: '#F5A524' }), x, -0.2, -0.6 * L - 0.87 * L, false); glowEnd.rotation.x = Math.PI / 2;
    put(body, rbox(0.6, 0.1, 0.5, 0.04), trim, x * 0.75, -0.2, -0.6 * L);
    nacelles.push(glowEnd);
  }
  // Cargo pods
  for (let i = 0; i < H.pods; i++) {
    const sd = i % 2 ? 1 : -1, z = H.pods === 4 ? (i < 2 ? 0.4 : -0.8) * L : -0.2 * L;
    const pod = put(body, rbox(0.7, 0.7, 1.0 * L, 0.18), trim, (1.05 * R + 0.3) * sd, -0.35 * R, z);
    put(body, rbox(0.74, 0.12, 1.04 * L, 0.04), paint, (1.05 * R + 0.3) * sd, -0.35 * R + 0.15, z, false);
    void pod;
  }
  // Halo ring with little lights
  if (H.halo) {
    const halo = put(body, new THREE.TorusGeometry(1.55 * R, 0.09, 8, 40), trim, 0, 0, -0.1 * L); void halo;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; put(body, sphere(0.09, 8, 6), mat('#2EC4B6', 0.3, '#2EC4B6'), Math.cos(a) * 1.55 * R, Math.sin(a) * 1.55 * R, -0.1 * L, false); }
    for (const a of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) { const sp = put(body, cyl(0.04, 0.04, 0.55 * R, 6), chrome, Math.cos(a) * 1.28 * R, Math.sin(a) * 1.28 * R, -0.1 * L); sp.rotation.z = a - Math.PI / 2; }
  }
  } else if (H.twin) for (const n of ['flame_l', 'flame_r']) {
    const at = joint(made, n).position, end = put(body, cyl(0.21, 0.21, 0.05, 14), new THREE.MeshBasicMaterial({ color: '#F5A524' }), at.x, at.y, at.z, false);
    end.rotation.x = Math.PI / 2;
    nacelles.push(end);
  }
  // Sticker on both sides
  const sh = stickerShape(cfg.sticker);
  if (sh) for (const sd of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 6), new THREE.MeshStandardMaterial({ color: STICKER_COL[cfg.sticker] === cfg.colour ? '#FFFFFF' : STICKER_COL[cfg.sticker], roughness: 0.4, side: THREE.DoubleSide }));
    m.position.set(1.0 * R * sd, 0.05, -0.55 * L + (H.stripes.length ? 0.5 : 0));
    m.rotation.y = sd * Math.PI / 2;
    body.add(m);
    if (cfg.sticker === 'planet') { const r = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 20), m.material); r.position.copy(m.position); r.position.x += 0.005 * sd; r.rotation.set(0, sd * Math.PI / 2, 0.5); r.scale.set(1, 0.4, 1); body.add(r); }
  }
  // Cockpit: glass dome on top with the pilot in a bubble helmet
  const pit = new THREE.Group();
  pit.position.set(0, 0.72 * R, 0.55 * L);
  if (made) pit.position.copy(joint(made, 'pilot_seat').position);
  body.add(pit);
  if (!made) put(pit, cyl(0.62, 0.68, 0.16, 28), chrome, 0, 0, 0);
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
  if (!made) put(body, cyl(0.025, 0.025, 0.6, 6), chrome, 0, 0.95 * R + 0.05, -0.6 * L);
  const tip = made ? joint(made, 'beacon') : put(body, sphere(0.09, 10, 8), mat('#E5484D', 0.3, '#E5484D'), 0, 0.95 * R + 0.37, -0.6 * L, false);
  // Upgrade bits you can see: bigger engine bell, a cargo pod, a beam dish
  const tailZ = -1.9 * L;
  if (!made || u.engine > 1) { const bell = put(body, cyl(0.42 + u.engine * 0.08, 0.3, 0.45, 20), chrome, 0, 0, tailZ); bell.rotation.x = Math.PI / 2; }
  if (u.cargo >= 2) { const pod = put(body, cyl(0.32, 0.32, 1.1, 16), trim, 0, -0.95 * R, -0.2 * L); pod.rotation.x = Math.PI / 2; for (const z of [-0.75, 0.35]) { const c = put(body, sphere(0.32, 12, 8), trim, 0, -0.95 * R, z * L); c.scale.set(1, 1, 0.6); } }
  if (u.cargo >= 3 && !H.pods) for (const sd of [-1, 1]) { const pod = put(body, cyl(0.22, 0.22, 0.8, 12), paint, 1.05 * R * sd, -0.45 * R, -0.3 * L); pod.rotation.x = Math.PI / 2; }
  if (!made || u.beam > 1) { const dish = put(body, cyl(0.12 + u.beam * 0.08, 0.04, 0.12, 16), mat('#2EC4B6', 0.3, '#2EC4B6'), 0, -0.82 * R, 1.3 * L); dish.rotation.x = Math.PI / 2 + 0.4; }
  const hook = new THREE.Object3D();
  hook.position.set(0, -0.3, tailZ - 0.3);
  body.add(hook);
  // Exhaust flame
  const flame = new THREE.Mesh(cone(0.45, 1.6, 16), new THREE.MeshBasicMaterial({ color: '#F5A524', transparent: true, opacity: 0.9, depthWrite: false }));
  flame.rotation.x = -Math.PI / 2;
  flame.position.set(0, 0, tailZ - 1);
  body.add(flame);
  const core = new THREE.Mesh(cone(0.22, 1.0, 12), new THREE.MeshBasicMaterial({ color: '#FFF4DC', transparent: true, opacity: 0.95, depthWrite: false }));
  core.position.y = 0.2;
  flame.add(core);
  const shield = new THREE.Mesh(new THREE.SphereGeometry(2.6 * Math.max(1, L * 0.95, R), 24, 16), new THREE.MeshBasicMaterial({ color: '#2EC4B6', transparent: true, opacity: 0.18, depthWrite: false }));
  shield.visible = false;
  g.add(shield);

  return {
    group: g, body, flame, hook, shield,
    update(dt, t, bank, boost, speed01) {
      body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, -bank * 0.55, Math.min(1, dt * 5));
      body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, boost ? -0.06 : 0, Math.min(1, dt * 4));
      body.position.y = Math.sin(t * 2.2) * 0.12;
      const f = (boost ? 1.6 : 0.6 + speed01 * 0.5) * (1 + Math.sin(t * 40) * 0.12);
      flame.scale.set(boost ? 1.2 : 1, f, boost ? 1.2 : 1);
      flame.position.z = tailZ - 0.3 - f * 0.75;
      (flame.material as THREE.MeshBasicMaterial).color.set(boost ? '#2EC4B6' : '#F5A524');
      for (const n of nacelles) (n.material as THREE.MeshBasicMaterial).color.set(boost ? '#2EC4B6' : '#F5A524');
      tip.scale.setScalar(Math.sin(t * 5) > 0 ? 1.25 : 0.85);
      if (shield.visible) shield.scale.setScalar(1 + Math.sin(t * 6) * 0.03);
    },
  };
}

