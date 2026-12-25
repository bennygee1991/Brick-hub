/**
 * The trophy shelf: what a child builds in the worlds stands in their classroom
 * as a toy, with exactly the parts they have won. A finished one does something
 * lovely once by itself, and then whenever it is tapped.
 */
import { dress, gather } from './kit3d';
import * as THREE from 'three';
import { isCalm } from '../core/calm';
import { PAL } from '../core/palette';
import { progressFor, touchProgress, type Child } from '../family/family';
import { cone, cyl, mat, put, rbox, sphere } from '../hub/toy';
import type { ActivityId } from './activities';
import { ownedOf } from './arcade/prizes';
import { chest3d, CHEST_OPEN, loadChest3d } from './quest/chest3d';
import { QUEST } from './quest/world';
import { ROCKET } from './rocket/world';
import { ROOM } from './room';
import { pagesFor } from './stickerBook';
import { hasSticker } from './stickers';
import { robotFace, robotName } from './workshop/robot';
import { loadRobot3d, poseRobot, robot3d } from './workshop/robot3d';
import { WORKSHOP } from './workshop/world';
import { partsGot, stationsFor, trackOf, type Station, type WorldConfig } from './worlds/world';

export type TrophyId = 'rocket' | 'workshop' | 'quest';
export const TROPHIES: { id: TrophyId; table: ActivityId; cfg: WorldConfig<Station> }[] = [
  { id: 'rocket', table: 'rocket', cfg: ROCKET as unknown as WorldConfig<Station> },
  { id: 'workshop', table: 'tables', cfg: WORKSHOP as unknown as WorldConfig<Station> },
  { id: 'quest', table: 'maths3', cfg: QUEST as unknown as WorldConfig<Station> },
];

/** The shelf on the back wall. The fourth place is for arcade toys, and the last waits for another area. */
export const SHELF = { x: 8.6, y: 2.7, z: -ROOM.d / 2 + 0.75, w: 5.2 };
const slotX = (i: number) => SHELF.x - SHELF.w / 2 + 0.75 + i * 0.95;

export interface TrophyState { parts: Set<string>; total: number; done: boolean; /** Maths Quest: the Great Treasure Hunt has been finished. */ hunt?: boolean }
export function trophyState(c: Child, id: TrophyId): TrophyState {
  const { cfg } = TROPHIES.find((t) => t.id === id)!, track = trackOf(c.yearGroup), total = stationsFor(cfg, track).length;
  const parts = partsGot(cfg, c, track);
  return { parts, total, done: parts.size >= total, ...(id === 'quest' ? { hunt: hasSticker(c, 'quest:hunt') } : {}) };
}

const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
/** What a trophy says when it is tapped. */
export function trophySays(c: Child, id: TrophyId): string {
  const { parts, total, done } = trophyState(c, id), k = parts.size, left = total - k;
  if (id === 'rocket' && done) {
    const left2 = pagesFor(c).filter((p) => p.id === 'rocket').flatMap((p) => p.stickers).filter((s) => !hasSticker(c, s.id)).length;
    return left2 ? `Whee! It works! ${n(left2, 'rocket sticker', 'rocket stickers')} left to find.` : 'Whee! It works! You found every rocket sticker!';
  }
  if (id === 'rocket') return k ? `Your rocket has ${n(k, 'part', 'parts')}. ${n(left, 'more planet', 'more planets')} to mend it!` : 'This is your rocket. Visit the planets to mend it!';
  if (id === 'workshop') {
    const name = robotName(c), Name = name ?? 'Your robot', it = name ?? 'it';
    return done ? `${Name} is finished! Look at ${it} go!` : k ? `${Name} has ${n(k, 'part', 'parts')}. ${n(left, 'more machine', 'more machines')} to finish ${it}!` : 'Your robot will stand here. Visit the machines to build it!';
  }
  return done ? 'You found every treasure! They are all in your chest!' : k ? `Your chest has ${n(k, 'treasure', 'treasures')}. ${n(left, 'more place', 'more places')} to explore!` : 'Your treasure chest is waiting. Explore a place to find a treasure!';
}

const named = (o: THREE.Object3D, name: string) => { o.name = name; return o; };
const part = (parent: THREE.Object3D, name: string, build: (g: THREE.Group) => void) => { const g = new THREE.Group(); g.name = name; build(g); parent.add(g); };

let paper: THREE.Material | null = null;
const template = () => (paper ??= new THREE.MeshStandardMaterial({ color: PAL.cream, transparent: true, opacity: 0.38, roughness: 1, depthWrite: false }));
const ROCKET_PARTS: Record<string, (p: THREE.Group) => void> = {
  nose: (p) => { put(p, cone(0.2, 0.32, 20), mat(PAL.red), 0, 1.04, 0); },
  window: (p) => { put(p, sphere(0.1, 16, 12), mat(PAL.white, 0.2), 0, 0.68, 0.14); put(p, sphere(0.065, 14, 10), mat(PAL.glass, 0.15), 0, 0.68, 0.19); },
  fins: (p) => { for (const k of [-1, 1]) put(p, rbox(0.18, 0.26, 0.05, 0.02, 1), mat(PAL.orange), k * 0.29, 0.3, 0).rotation.z = k * 0.4; },
  boosters: (p) => { for (const k of [-1, 1]) put(p, cyl(0.07, 0.08, 0.36, 14), mat(PAL.silver), k * 0.2, 0.36, 0.14); },
  engine: (p) => { put(p, cyl(0.13, 0.18, 0.14, 18), mat(PAL.slate), 0, 0.16, 0); },
  flag: (p) => { put(p, cyl(0.012, 0.012, 0.26, 6), mat(PAL.wood), 0, 1.3, 0); put(p, rbox(0.18, 0.1, 0.02, 0.01, 1), mat(PAL.green), 0.1, 1.36, 0); },
  radio: (p) => { put(p, cyl(0.015, 0.015, 0.14, 6), mat(PAL.ink), 0.24, 0.72, 0).rotation.z = -1; put(p, sphere(0.1, 14, 10), mat(PAL.sky), 0.32, 0.78, 0).scale.x = 0.45; },
  seats: (p) => { for (const k of [-1, 1]) put(p, rbox(0.1, 0.14, 0.05, 0.04, 1), mat(PAL.pink), k * 0.06, 0.4, 0.21); },
};

/** Maths Quest's discoveries, tiny enough to share a chest. */
function treasure(id: string): THREE.Group {
  const g = new THREE.Group(), gold = mat(PAL.yellow, 0.25), disc = (r: number, m: THREE.Material, z = 0) => { put(g, cyl(r, r, 0.03, 18), m, 0, 0, z).rotation.x = Math.PI / 2; };
  const make: Record<string, () => void> = {
    acorn: () => { put(g, sphere(0.055, 12, 10), gold, 0, -0.01, 0).scale.y = 1.25; put(g, cyl(0.062, 0.066, 0.045, 14), mat(PAL.orange), 0, 0.045, 0); put(g, cyl(0.01, 0.01, 0.04, 6), mat(PAL.wood), 0, 0.085, 0); },
    key: () => { put(g, new THREE.TorusGeometry(0.04, 0.014, 8, 18), gold, 0, 0.06, 0); put(g, rbox(0.022, 0.12, 0.02, 0.005, 1), gold, 0, -0.03, 0); put(g, rbox(0.05, 0.02, 0.02, 0.005, 1), gold, 0.025, -0.07, 0); },
    feather: () => { put(g, sphere(0.05, 12, 10), mat(PAL.teal), 0, 0.03, 0).scale.set(0.6, 1.8, 0.3); put(g, cyl(0.007, 0.007, 0.2, 6), mat(PAL.cream), 0, 0, 0.015); },
    pearl: () => { put(g, sphere(0.06, 16, 12), mat(PAL.white, 0.15), 0, 0.01, 0); },
    crystal: () => { put(g, cone(0.055, 0.12, 6), mat(PAL.lilac, 0.15), 0, 0.05, 0); put(g, cone(0.055, 0.07, 6), mat(PAL.purple, 0.15), 0, -0.045, 0).rotation.x = Math.PI; },
    purse: () => { put(g, sphere(0.065, 14, 10), mat(PAL.pink), 0, -0.01, 0).scale.set(1, 0.85, 0.6); put(g, rbox(0.1, 0.02, 0.05, 0.008, 1), gold, 0, 0.045, 0); },
    compass: () => { disc(0.07, gold); disc(0.055, mat(PAL.cream), 0.01); put(g, cone(0.014, 0.08, 4), mat(PAL.red), 0, 0.01, 0.03); },
    bell: () => { put(g, cone(0.065, 0.12, 16), gold, 0, 0.03, 0); put(g, cyl(0.068, 0.068, 0.02, 16), gold, 0, -0.03, 0); put(g, sphere(0.02, 8, 8), mat(PAL.wood), 0, -0.05, 0); },
    lantern: () => { put(g, cyl(0.04, 0.04, 0.09, 12), mat(PAL.butter, 0.3, PAL.orange), 0, 0, 0); for (const y of [-0.05, 0.055]) put(g, cyl(0.052, 0.052, 0.02, 12), mat(PAL.leaf), 0, y, 0); put(g, new THREE.TorusGeometry(0.03, 0.008, 6, 14), mat(PAL.leaf), 0, 0.085, 0); },
    shell: () => { put(g, cone(0.07, 0.12, 12), mat(PAL.peach), 0, 0.01, 0).rotation.x = Math.PI; put(g, sphere(0.068, 12, 8), mat(PAL.pink), 0, 0.06, 0).scale.set(1, 0.5, 0.6); },
    telescope: () => { put(g, cyl(0.03, 0.03, 0.1, 12), gold, 0, -0.02, 0); put(g, cyl(0.04, 0.04, 0.08, 12), mat(PAL.wood), 0, 0.06, 0); put(g, cyl(0.044, 0.044, 0.015, 12), gold, 0, 0.1, 0); },
    crown: () => { put(g, cyl(0.06, 0.055, 0.05, 16), gold, 0, -0.01, 0); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; put(g, sphere(0.02, 8, 8), gold, Math.sin(a) * 0.055, 0.03, Math.cos(a) * 0.055); } },
    anchor: () => { const m = mat(PAL.silver, 0.25); put(g, cyl(0.012, 0.012, 0.14, 8), m, 0, 0.01, 0); put(g, rbox(0.08, 0.016, 0.02, 0.005, 1), m, 0, 0.05, 0); put(g, new THREE.TorusGeometry(0.05, 0.013, 8, 14, Math.PI), m, 0, -0.01, 0).rotation.z = Math.PI; put(g, new THREE.TorusGeometry(0.018, 0.008, 6, 12), m, 0, 0.09, 0); },
    chest: () => { put(g, rbox(0.12, 0.07, 0.08, 0.012, 1), mat(PAL.wood), 0, -0.02, 0); put(g, rbox(0.125, 0.045, 0.085, 0.02, 1), mat(PAL.oak), 0, 0.035, 0); put(g, rbox(0.025, 0.03, 0.01, 0.004, 1), gold, 0, 0.01, 0.045); },
  };
  (make[id] ?? make.pearl)();
  return g;
}

/** A trophy with exactly the parts that have been won. The chest is the Blender one once it is in; the others are simple toy shapes. */
export function trophyModel(id: TrophyId, s: TrophyState, places: string[]): THREE.Group {
  const g = new THREE.Group(), has = (p: string) => s.parts.has(p);
  g.name = id;
  if (id === 'rocket') {
    // The body is always there, as it is in the game; a part still to win is a pale paper template
    put(g, cyl(0.2, 0.24, 0.66, 20), mat(PAL.blue), 0, 0.55, 0);
    put(g, cyl(0.222, 0.226, 0.05, 20), mat(PAL.cream), 0, 0.48, 0);
    for (const [pid, build] of Object.entries(ROCKET_PARTS)) {
      const on = has(pid);
      part(g, on ? pid : `template_${pid}`, build);
      if (!on) g.children[g.children.length - 1].traverse((o) => { if (o instanceof THREE.Mesh) { o.material = template(); o.castShadow = false; } });
    }
  } else if (id === 'workshop') {
    if (has('body')) part(g, 'body', (p) => { put(p, rbox(0.5, 0.42, 0.34, 0.08, 2), mat(PAL.orange), 0, 0.6, 0); put(p, cyl(0.09, 0.09, 0.03, 18), mat(PAL.cream), 0, 0.62, 0.18).rotation.x = Math.PI / 2; });
    if (has('head')) part(g, 'head', (p) => { put(p, rbox(0.42, 0.3, 0.3, 0.09, 2), mat(PAL.steel), 0, 1, 0); put(p, rbox(0.3, 0.16, 0.02, 0.02, 1), mat(PAL.ink), 0, 1, 0.15); for (const k of [-1, 1]) put(p, sphere(0.035, 10, 8), mat(PAL.sky, 0.2, PAL.sky), k * 0.08, 1, 0.165); });
    if (has('arms')) part(g, 'arms', (p) => { for (const k of [-1, 1]) put(p, rbox(0.1, 0.34, 0.12, 0.05, 1), mat(PAL.blue), k * 0.32, 0.56, 0).rotation.z = k * 0.35; });
    if (has('legs')) part(g, 'legs', (p) => { for (const k of [-1, 1]) put(p, rbox(0.12, 0.24, 0.14, 0.04, 1), mat(PAL.green), k * 0.13, 0.28, 0); });
    if (has('antenna')) part(g, 'antenna', (p) => { put(p, cyl(0.015, 0.015, 0.16, 6), mat(PAL.ink), 0, 1.22, 0); put(p, sphere(0.05, 12, 10), mat(PAL.red), 0, 1.32, 0); });
    if (has('wheels')) part(g, 'wheels', (p) => { for (const k of [-1, 1]) put(p, cyl(0.1, 0.1, 0.1, 18), mat(PAL.slate), k * 0.13, 0.1, 0).rotation.z = Math.PI / 2; });
    if (has('jetpack')) part(g, 'jetpack', (p) => { for (const k of [-1, 1]) { put(p, cyl(0.08, 0.08, 0.36, 16), mat(PAL.silver), k * 0.13, 0.66, -0.24); put(p, cone(0.06, 0.14, 14), mat(PAL.orange, 0.3, PAL.orange), k * 0.13, 0.41, -0.24).rotation.x = Math.PI; } });
    if (has('heart')) part(g, 'heart', (p) => { for (const k of [-1, 1]) put(p, sphere(0.04, 12, 10), mat(PAL.pink, 0.2, PAL.pink), 0.15 + k * 0.028, 0.71, 0.17); put(p, cone(0.062, 0.09, 14), mat(PAL.pink, 0.2, PAL.pink), 0.15, 0.65, 0.17).rotation.x = Math.PI; });
    // It sits down until it has something to stand on
    const drop = has('wheels') ? 0 : has('legs') ? 0.14 : 0.36;
    g.children.forEach((o) => { o.position.y -= drop; });
  } else {
    // A treasure chest. Shut, with a dot to count each discovery; open once the map is finished, with them all peeping out
    const made = chest3d();
    let lid = made?.getObjectByName('lid');
    if (made && lid) g.add(made);
    else {
      put(g, rbox(0.78, 0.36, 0.5, 0.05, 1), mat(PAL.wood), 0, 0.2, 0);
      for (const k of [-1, 1]) put(g, rbox(0.1, 0.4, 0.54, 0.03, 1), mat(PAL.yellow, 0.3), k * 0.33, 0.2, 0);
      lid = new THREE.Group();
      lid.position.set(0, 0.38, -0.25);
      const top = put(lid, cyl(0.25, 0.25, 0.78, 20), mat(PAL.oak), 0, 0, 0.25);
      top.rotation.z = Math.PI / 2; top.scale.x = 0.72;
      for (const k of [-1, 1]) { const band = put(lid, cyl(0.265, 0.265, 0.1, 20), mat(PAL.yellow, 0.3), k * 0.33, 0, 0.25); band.rotation.z = Math.PI / 2; band.scale.x = 0.72; }
      put(lid, rbox(0.14, 0.16, 0.05, 0.03, 1), mat(PAL.yellow, 0.3), 0, -0.02, 0.51);
      g.add(named(lid, 'lid'));
    }
    lid.userData.rest = s.done ? (made ? CHEST_OPEN : -1.15) : 0;
    lid.rotation.x = lid.userData.rest;
    if (s.done) {
      put(g, rbox(0.62, 0.03, 0.36, 0.01, 1), mat(PAL.butter, 0.4, PAL.orange), 0, 0.38, 0);
      const half = Math.ceil(places.length / 2);
      places.forEach((p, i) => part(g, p, (q) => { const back = i < half; const t = treasure(p); t.scale.setScalar(1.45); q.add(t); q.position.set((back ? i - (half - 1) / 2 : i - half - (places.length - half - 1) / 2) * 0.155, back ? 0.56 : 0.44, back ? -0.1 : 0.12); q.rotation.z = (i % 2 ? 1 : -1) * 0.12; }));
      // After the first Great Treasure Hunt, the first treasure of all sits on top
      if (s.hunt) { const t = treasure(places[0]); t.scale.setScalar(2); t.position.set(0, 0.84, -0.42); g.add(t); }
    } else places.forEach((p, i) => {
      const x = (i - (places.length - 1) / 2) * 0.068, dot = (q: THREE.Group, on: boolean) => { put(q, cyl(0.027, 0.027, 0.03, 14), mat(on ? PAL.yellow : PAL.navy, 0.4, on ? PAL.orange : undefined), x, 0.1, 0.26).rotation.x = Math.PI / 2; };
      if (has(p)) part(g, p, (q) => dot(q, true)); else dot(g, false);
    });
  }
  return g;
}

/** The finished ones as little statues, for the child's garden in Brick Town. */
export function gardenStatues(c: Child): THREE.Group[] {
  const track = trackOf(c.yearGroup);
  return TROPHIES.flatMap((t) => { const s = trophyState(c, t.id); if (!s.done) return []; const g = trophyModel(t.id, s, stationsFor(t.cfg, track).map((x) => x.part.id)); g.scale.setScalar(0.95); return [g]; });
}

const eyes = (g: THREE.Object3D, y: number, z: number, gap = 0.035, r = 0.014) => { for (const k of [-1, 1]) put(g, sphere(r, 8, 8), mat(PAL.ink), k * gap, y, z, false); };
/** The toys chosen at the Prize Counter, about a hand high. */
const ARCADE_TOYS: Record<string, (g: THREE.Group) => void> = {
  'toy-duck': (g) => { put(g, sphere(0.1, 16, 12), mat(PAL.yellow), 0, 0.08, 0).scale.set(0.95, 0.75, 1.2); put(g, sphere(0.066, 14, 12), mat(PAL.yellow), 0, 0.2, 0.06); put(g, cone(0.024, 0.06, 10), mat(PAL.orange), 0, 0.19, 0.14).rotation.x = Math.PI / 2; eyes(g, 0.215, 0.115, 0.028); put(g, cyl(0.045, 0.05, 0.05, 14), mat(PAL.red), 0, 0.275, 0.05); },
  'toy-frog': (g) => { put(g, sphere(0.12, 16, 12), mat(PAL.green), 0, 0.1, 0).scale.y = 0.85; for (const k of [-1, 1]) put(g, sphere(0.045, 12, 10), mat(PAL.green), k * 0.055, 0.2, 0.04); eyes(g, 0.21, 0.085, 0.055, 0.017); put(g, new THREE.TorusGeometry(0.035, 0.009, 8, 16), mat(PAL.orange), 0.12, 0.18, 0.1); put(g, cyl(0.007, 0.007, 0.1, 6), mat(PAL.wood), 0.12, 0.1, 0.1); },
  'toy-racer': (g) => { put(g, rbox(0.15, 0.06, 0.28, 0.025, 1), mat(PAL.red), 0, 0.07, 0); put(g, rbox(0.11, 0.05, 0.12, 0.02, 1), mat(PAL.sky), 0, 0.12, -0.01); put(g, rbox(0.17, 0.015, 0.05, 0.005, 1), mat(PAL.red), 0, 0.15, -0.13); for (const x of [-1, 1]) for (const z of [-0.09, 0.09]) put(g, cyl(0.036, 0.036, 0.035, 14), mat(PAL.ink), x * 0.085, 0.036, z).rotation.z = Math.PI / 2; },
  'toy-pinball': (g) => { const t = put(g, rbox(0.2, 0.03, 0.26, 0.01, 1), mat(PAL.purple), 0, 0.12, 0.01); t.rotation.x = 0.18; put(g, rbox(0.2, 0.12, 0.03, 0.01, 1), mat(PAL.teal), 0, 0.22, -0.12); for (const x of [-0.08, 0.08]) for (const z of [-0.09, 0.1]) put(g, cyl(0.01, 0.01, 0.11, 6), mat(PAL.slate), x, 0.055, z); ([[PAL.red, -0.045, -0.04], [PAL.yellow, 0.045, -0.03], [PAL.blue, 0, 0.04]] as const).forEach(([c2, x, z]) => put(g, cyl(0.024, 0.024, 0.035, 14), mat(c2), x, 0.15 - z * 0.18, z)); },
  'toy-claw': (g) => { for (const [y, hh] of [[0.05, 0.1], [0.3, 0.05]]) put(g, rbox(0.2, hh, 0.18, 0.012, 1), mat(PAL.red), 0, y, 0); put(g, rbox(0.17, 0.17, 0.15, 0.005, 1), new THREE.MeshStandardMaterial({ color: PAL.glass, transparent: true, opacity: 0.35, roughness: 0.1 }), 0, 0.185, 0, false); for (const x of [-0.09, 0.09]) for (const z of [-0.08, 0.08]) put(g, cyl(0.008, 0.008, 0.18, 6), mat(PAL.red), x, 0.19, z); put(g, cyl(0.006, 0.006, 0.07, 6), mat(PAL.slate), 0, 0.24, 0); put(g, cone(0.03, 0.03, 8), mat(PAL.silver), 0, 0.2, 0); [PAL.pink, PAL.yellow, PAL.green].forEach((c2, i) => put(g, sphere(0.026, 10, 8), mat(c2), (i - 1) * 0.052, 0.126, 0.03)); },
  'toy-professor': (g) => { put(g, rbox(0.17, 0.13, 0.17, 0.015, 1), mat(PAL.teal), 0, 0.065, 0); put(g, cyl(0.04, 0.05, 0.05, 12), mat(PAL.pink), 0, 0.15, 0); put(g, sphere(0.068, 16, 12), mat(PAL.peach), 0, 0.22, 0); for (const k of [-1, 1]) put(g, new THREE.TorusGeometry(0.02, 0.005, 6, 14), mat(PAL.ink), k * 0.025, 0.23, 0.062); eyes(g, 0.23, 0.063, 0.025, 0.008); for (const k of [-1, 1]) put(g, sphere(0.022, 10, 8), mat(PAL.lilac), k * 0.022, 0.2, 0.066).scale.set(1.3, 0.6, 0.6); put(g, rbox(0.15, 0.012, 0.15, 0.004, 1), mat(PAL.plum), 0, 0.293, 0); },
};
/** Every arcade toy they have chosen, on a little stand with three steps. Nothing at all until the first. */
export function arcadeStand(c: Child): THREE.Group | null {
  const toys = ownedOf(c, 'shelf').filter((p) => ARCADE_TOYS[p.id]);
  if (!toys.length) return null;
  const g = new THREE.Group(), steps = Math.ceil(toys.length / 2);
  g.name = 'arcade';
  for (let i = 0; i < steps; i++) put(g, rbox(0.74, 0.16 * (i + 1), 0.24, 0.02, 1), mat(i % 2 ? PAL.lilac : PAL.plum), 0, 0.08 * (i + 1), 0.24 - i * 0.24);
  toys.forEach((p, i) => part(g, p.id, (q) => { const row = Math.floor(i / 2), alone = i === toys.length - 1 && i % 2 === 0; ARCADE_TOYS[p.id](q); q.position.set(alone ? 0 : i % 2 ? 0.18 : -0.18, 0.16 * (row + 1), 0.24 - row * 0.24); q.scale.setScalar(1.05); }));
  return g;
}

export interface Shelf {
  /** What was hit by a tap, if it was one of the trophies. */
  hit(o: THREE.Object3D | null): TrophyId | null;
  group: THREE.Group;
  /** Builds the trophies again after a round. */
  /** Changes to the Blender shelf, if it's here. */
  use(): void;
  refresh(): void;
  /** The lovely thing: a flight, a lap or an opening chest. `puff` is told when the gold confetti goes. */
  play(id: TrophyId, tapped?: boolean): boolean;
  /** Any trophy finished but never celebrated: marks it, and says which. */
  due(): TrophyId | null;
  update(dt: number): void;
}

/** The robot's day out: once round the room, then along with the child, then home. */
const LAP = 8, OUT = 17, HOME = 20;
/** The celebration already seen. The robot has eight parts now, so one finished with six gets its day out again. */
const seenId = (id: TrophyId) => (id === 'workshop' ? 'workshop8' : id);

export function trophyShelf(scene: THREE.Scene, c: Child, puff: () => void, friendAt?: () => { x: number; z: number }): Shelf {
  const group = new THREE.Group();
  scene.add(group);
  const plank = new THREE.Group();
  group.add(plank);
  put(plank, rbox(SHELF.w, 0.14, 0.75, 0.05, 1), mat(PAL.oak, 0.7), SHELF.x, SHELF.y - 0.07, SHELF.z);
  for (const k of [-1, 1]) put(plank, rbox(0.12, 0.34, 0.5, 0.04, 1), mat(PAL.wood, 0.7), SHELF.x + k * (SHELF.w / 2 - 0.5), SHELF.y - 0.28, SHELF.z - 0.08);
  for (let i = 0; i < 5; i++) put(plank, cyl(0.36, 0.4, 0.06, 24), mat(i < 3 ? PAL.cream : PAL.ivory, 0.6), slotX(i), SHELF.y + 0.03, SHELF.z);

  const track = trackOf(c.yearGroup);
  const seats = TROPHIES.map((t, i) => {
    const seat = new THREE.Group();
    seat.position.set(slotX(i), SHELF.y + 0.06, SHELF.z);
    seat.userData.trophy = t.id;
    // Its parts come and go, and it flies: never merged into the still scenery
    seat.userData.live = true;
    group.add(seat);
    return { id: t.id, seat, home: seat.position.clone(), places: stationsFor(t.cfg, track).map((s) => s.part.id), t: -1, hop: false };
  });
  // Toys chosen in the Learning Arcade have the fourth place
  const toys = new THREE.Group();
  toys.position.set(slotX(3), SHELF.y + 0.06, SHELF.z);
  toys.userData.live = true;
  group.add(toys);
  const refresh = () => {
    toys.clear();
    const stand = arcadeStand(c);
    if (stand) toys.add(gather(stand));
    for (const s of seats) { s.seat.clear(); s.seat.add(trophyOf(s.id, s.places)); }
  };
  /** The robot is the Blender one once it is in; the others are still simple shapes. */
  const trophyOf = (id: TrophyId, places: string[]) => {
    const s = trophyState(c, id);
    const made = (id === 'workshop' && robot3d(s.parts, robotFace(robotName(c)), template())) || trophyModel(id, s, places);
    // A finished robot dances, so its parts stay apart. Everything else moves in one piece, but for the chest's lid
    return id === 'workshop' && s.done ? made : gather(made, (o) => o.name === 'lid');
  };
  refresh();
  void loadRobot3d().then(refresh);
  void loadChest3d().then(refresh);
  // Puffs of white behind the rocket, used again and again
  const puffs = Array.from({ length: 8 }, () => { const m = put(group, sphere(1, 10, 8), mat(PAL.white), 0, 0, 0); m.visible = false; m.castShadow = false; m.userData.live = true; return m; });
  let trail = 0, at = 0;

  /** The robot rolls after a spot on the floor, looking where it is going. */
  function outing(s: (typeof seats)[number], dt: number) {
    const friend = friendAt?.(), sec = s.t * HOME, { seat, home } = s, p = seat.position;
    let tx = home.x, tz = home.z + (sec > HOME - 1 ? 0 : 1.6), speed = 6;
    if (sec < LAP) { const a = -0.3 + Math.max(0, sec - 1) / (LAP - 1) * Math.PI * 2; tx = Math.cos(a) * 8; tz = Math.sin(a) * 4.6; }
    else if (sec < OUT && friend) { const dx = p.x - friend.x, dz = p.z - friend.z, d = Math.hypot(dx, dz) || 1; tx = friend.x + (dx / d) * 1.5; tz = friend.z + (dz / d) * 1.5; speed = 4.5; }
    else if (sec >= OUT) speed = 10;
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), step = Math.min(d, speed * dt);
    if (d > 0.05) {
      p.x += (dx / d) * step; p.z += (dz / d) * step;
      const turn = Math.atan2(dx, dz) - seat.rotation.y;
      seat.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 8);
    }
    // Down off the shelf, and back up in the last second
    const down = Math.min(1, sec, Math.max(0, HOME - sec));
    p.y = home.y + (0.05 - home.y) * down * down * (3 - 2 * down) + Math.abs(Math.sin(sec * 7)) * 0.04;
    seat.scale.setScalar(1 + down * 0.5);
  }

  return {
    group, refresh,
    use() { if (dress(plank, 'trophy_shelf')) plank.position.set(SHELF.x, SHELF.y, SHELF.z); },
    hit(o) { for (; o; o = o.parent) if (o.userData.trophy) return o.userData.trophy as TrophyId; return null; },
    play(id, tapped = false) {
      const s = seats.find((x) => x.id === id)!;
      if (s.t >= 0 || !trophyState(c, id).done) return false;
      s.t = 0;
      // The big outing is for the day it's finished; after that a tap is a happy little hop, or a dance
      s.hop = tapped && id !== 'quest';
      if (id === 'quest') puff();
      return true;
    },
    due() {
      const p = progressFor(c.key);
      const s = seats.find((x) => trophyState(c, x.id).done && p.trophies?.[seenId(x.id)] !== 'celebrated');
      if (!s) return null;
      (p.trophies ??= {})[seenId(s.id)] = 'celebrated';
      touchProgress(c.key);
      return s.id;
    },
    update(dt) {
      for (const p of puffs) if (p.visible) { p.scale.addScalar(dt * 0.3); if (p.scale.x > 0.42) p.visible = false; }
      for (const s of seats) {
        if (s.t < 0) continue;
        const calm = isCalm();
        s.t += dt / (s.hop ? (s.id === 'workshop' ? 2 : 0.8) : calm || s.id === 'quest' ? 4 : s.id === 'workshop' ? HOME : 7);
        const t = Math.min(1, s.t), { seat, home } = s, ease = t * t * (3 - 2 * t);
        const lid = seat.getObjectByName('lid');
        if (lid) { lid.rotation.x = (lid.userData.rest ?? 0) + Math.sin(t * Math.PI * (calm ? 1 : 4)) * Math.sin(t * Math.PI) * 0.22; if (!calm) seat.position.y = home.y + Math.abs(Math.sin(t * Math.PI * 4)) * Math.sin(t * Math.PI) * 0.12; }
        else if (s.hop && s.id === 'workshop') { if (!calm) poseRobot(seat, 'dance', t * 2); seat.position.y = home.y + Math.abs(Math.sin(t * Math.PI * 6)) * (calm ? 0.06 : 0.2); if (!calm) seat.rotation.set(0, Math.sin(t * Math.PI * 4) * 0.7, Math.sin(t * Math.PI * 6) * 0.14); }
        else if (s.hop) { seat.position.y = home.y + Math.sin(t * Math.PI) * 0.45; if (!calm) seat.rotation.z = Math.sin(t * Math.PI * 4) * 0.12; }
        else if (calm) seat.position.y = home.y + Math.sin(t * Math.PI) * 0.4;
        else if (s.id === 'workshop') { outing(s, dt); poseRobot(seat, 'roll', s.t * HOME); }
        else {
          // Off the shelf, once round the room, and home
          const out = Math.min(1, Math.sin(t * Math.PI) * 3), a = -0.65 + ease * Math.PI * 2;
          const x = Math.cos(a) * 8, z = Math.sin(a) * 4.6, y = 4.6 + Math.sin(t * Math.PI * 4) * 0.5;
          seat.position.set(home.x + (x - home.x) * out, home.y + (y - home.y) * out, home.z + (z - home.z) * out);
          seat.rotation.set(0, 0, -Math.sin(a + 0.4) * 0.5 * out);
          seat.scale.setScalar(1 + out * 0.5);
          if ((trail += dt) > 0.16) { trail = 0; const p = puffs[at++ % puffs.length]; p.position.copy(seat.position); p.scale.setScalar(0.12); p.visible = true; }
        }
        if (s.t >= 1) { s.t = -1; seat.position.copy(home); seat.rotation.set(0, 0, 0); seat.scale.setScalar(1); if (s.id === 'workshop') poseRobot(seat, 'still', 0); if (lid) lid.rotation.x = lid.userData.rest ?? 0; }
      }
    },
  };
}
