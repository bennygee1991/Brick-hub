/**
 * Comet Couriers' Blender toys (art/blender/comet, public/models/comet). Every maker gives back null while its
 * file is not there, and models.ts, ship.ts, system.ts and regions.ts build the old one in code instead.
 * The Sparkle System's toys load before the game opens (core/gameArt.ts); the rest come in quietly while they play.
 */
import * as THREE from 'three';
import { cloneModel, loadSome, recolour, swapMaterial } from '../../core/models';
import { keepShared } from '../../hub/toy';

const AREA = 'comet';

/** Needed a little later: jobs, races, cargo, and Comet Central. */
export const LATER_ART = ['parcel_cake', 'parcel_telescope', 'parcel_letter', 'parcel_spoon', 'parcel_acorns', 'parcel_bell', 'parcel_honey', 'parcel_seedling', 'parcel_penguin',
  'magpie', 'captain_glint', 'alien_zip', 'alien_zap', 'race_ring', 'space_bus',
  'crate_parcel', 'crate_fragile', 'crate_heavy', 'crate_medical', 'crate_food', 'crate_rare', 'crate_science', 'station_central'];
export const SHIP_ART = ['dipper', 'sparrow', 'mule', 'pathfinder', 'dart', 'zoomtail', 'barge', 'nomad', 'streak', 'glider'].map((s) => `ship_${s}`);

/** The rest, after the first picture: the game never waits for these. */
export async function loadRest(): Promise<void> {
  await loadSome(AREA, LATER_ART, 60_000);
  await loadSome(AREA, SHIP_ART, 60_000);
}

/** Lamps shine in their own colour, whatever the light. */
const lamp = new THREE.MeshBasicMaterial({ vertexColors: true, name: 'glow' });
lamp.userData.shared = true;

/** A copy of a model, ready for space, or null if its file is not in yet. */
export function toy(name: string, paint: Record<string, string> = {}): THREE.Group | null {
  const o = cloneModel(AREA, name, { lod: false });
  if (!o) return null;
  swapMaterial(o, 'glow', lamp);
  for (const [part, colour] of Object.entries(paint)) recolour(o, part, colour);
  const g = new THREE.Group();
  g.add(keepShared(o));
  return g;
}

/** A named part of a toy. Moving one that is not there does nothing. */
export const joint = (root: THREE.Object3D, name: string): THREE.Object3D => root.getObjectByName(name) ?? new THREE.Object3D();
export const show = (root: THREE.Object3D, name: string, on: boolean): void => { const o = root.getObjectByName(name); if (o) o.visible = on; };

/** One of the five asteroid shapes as plain geometry, for drawing in hundreds. */
export function rockShape(i: number): THREE.BufferGeometry | null {
  const o = cloneModel(AREA, `rock_${i}`, { lod: false });
  if (!o) return null;
  o.updateMatrixWorld(true);
  let out: THREE.BufferGeometry | null = null;
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    if (!m.isMesh || out) return;
    // Packed numbers become plain ones, so the box they were packed in can be put back
    const g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'color'] as const) {
      const a = m.geometry.getAttribute(k);
      if (!a) continue;
      const flat = new Float32Array(a.count * 3);
      for (let n = 0; n < a.count; n++) { flat[n * 3] = a.getX(n); flat[n * 3 + 1] = a.getY(n); flat[n * 3 + 2] = a.getZ(n); }
      g.setAttribute(k, new THREE.BufferAttribute(flat, 3));
    }
    if (m.geometry.index) g.setIndex(m.geometry.index.clone());
    out = g.applyMatrix4(m.matrixWorld);
  });
  return out;
}
