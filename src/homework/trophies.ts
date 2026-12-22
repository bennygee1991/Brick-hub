/**
 * The trophy shelf: what a child builds in the worlds stands in their classroom
 * as a toy, with exactly the parts they have won. A finished one does something
 * lovely once by itself, and then whenever it is tapped.
 */
import * as THREE from 'three';
import { isCalm } from '../core/calm';
import { PAL } from '../core/palette';
import { progressFor, touchProgress, type Child } from '../family/family';
import { cone, cyl, mat, put, rbox, sphere } from '../hub/toy';
import type { ActivityId } from './activities';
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

/** The shelf on the back wall. Its last two places wait for other areas. */
export const SHELF = { x: 8.6, y: 2.7, z: -ROOM.d / 2 + 0.75, w: 5.2 };
const slotX = (i: number) => SHELF.x - SHELF.w / 2 + 0.75 + i * 0.95;

export interface TrophyState { parts: Set<string>; total: number; done: boolean }
export function trophyState(c: Child, id: TrophyId): TrophyState {
  const { cfg } = TROPHIES.find((t) => t.id === id)!, track = trackOf(c.yearGroup), total = stationsFor(cfg, track).length;
  const parts = partsGot(cfg, c, track);
  return { parts, total, done: parts.size >= total };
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
  return done ? 'You found every treasure! Look inside the chest!' : k ? `Your treasure map has ${n(k, 'treasure', 'treasures')}. ${n(left, 'more place', 'more places')} to explore!` : 'Your treasure map is waiting. Explore a place to find a treasure!';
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

/** A trophy with exactly the parts that have been won. Simple toy shapes until the Blender ones are made. */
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
    // The map stands behind, with a jewel for each place found; the chest is in front
    put(g, rbox(0.8, 0.62, 0.05, 0.04, 1), mat(PAL.sand), 0, 0.72, -0.12);
    places.forEach((p, i) => {
      const x = -0.27 + (i % 4) * 0.18, y = 0.86 - Math.floor(i / 4) * 0.24;
      if (has(p)) part(g, p, (q) => put(q, sphere(0.065, 12, 10), mat([PAL.yellow, PAL.pink, PAL.teal, PAL.purple, PAL.orange, PAL.blue, PAL.green][i % 7], 0.2), x, y, -0.07));
      else put(g, cyl(0.045, 0.045, 0.02, 14), mat(PAL.cream), x, y, -0.09).rotation.x = Math.PI / 2;
    });
    put(g, rbox(0.52, 0.22, 0.32, 0.04, 1), mat(PAL.wood), 0, 0.14, 0.12);
    const lid = new THREE.Group();
    lid.position.set(0, 0.25, -0.03);
    put(lid, rbox(0.54, 0.12, 0.34, 0.05, 2), mat(PAL.oak), 0, 0.05, 0.16);
    put(lid, rbox(0.1, 0.12, 0.03, 0.01, 1), mat(PAL.yellow, 0.3), 0, 0, 0.33);
    g.add(named(lid, 'lid'));
    if (s.done) put(g, rbox(0.42, 0.06, 0.22, 0.02, 1), mat(PAL.yellow, 0.25, PAL.orange), 0, 0.25, 0.12);
  }
  return g;
}

export interface Shelf {
  /** What was hit by a tap, if it was one of the trophies. */
  hit(o: THREE.Object3D | null): TrophyId | null;
  group: THREE.Group;
  /** Builds the trophies again after a round. */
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
  put(group, rbox(SHELF.w, 0.14, 0.75, 0.05, 1), mat(PAL.oak, 0.7), SHELF.x, SHELF.y - 0.07, SHELF.z);
  for (const k of [-1, 1]) put(group, rbox(0.12, 0.34, 0.5, 0.04, 1), mat(PAL.wood, 0.7), SHELF.x + k * (SHELF.w / 2 - 0.5), SHELF.y - 0.28, SHELF.z - 0.08);
  for (let i = 0; i < 5; i++) put(group, cyl(0.36, 0.4, 0.06, 24), mat(i < 3 ? PAL.cream : PAL.ivory, 0.6), slotX(i), SHELF.y + 0.03, SHELF.z);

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
  const refresh = () => {
    for (const s of seats) { s.seat.clear(); s.seat.add(trophyOf(s.id, s.places)); }
  };
  /** The robot is the Blender one once it is in; the others are still simple shapes. */
  const trophyOf = (id: TrophyId, places: string[]) => {
    const s = trophyState(c, id);
    return (id === 'workshop' && robot3d(s.parts, robotFace(robotName(c)), template())) || trophyModel(id, s, places);
  };
  refresh();
  void loadRobot3d().then(refresh);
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
        if (lid) lid.rotation.x = -1.5 * Math.min(1, Math.sin(t * Math.PI) * 2);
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
        if (s.t >= 1) { s.t = -1; seat.position.copy(home); seat.rotation.set(0, 0, 0); seat.scale.setScalar(1); if (s.id === 'workshop') poseRobot(seat, 'still', 0); if (lid) lid.rotation.x = 0; }
      }
    },
  };
}
