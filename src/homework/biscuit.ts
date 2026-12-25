/**
 * Biscuit, the classroom's guinea pig. Munches by the hutch, waddles over to whichever table
 * the child is at, does little happy hops when something goes well, and goes to bed at seven.
 * Biscuit can be given one carrot a day, but is never hungry or sad without it.
 */
import { kitPiece } from './kit3d';
import * as THREE from 'three';
import { PAL } from '../core/palette';
import { dayKey, progressFor, today, touchProgress, type Child } from '../family/family';
import { cone, cyl, mat, mergeStatic, put, rbox, sphere } from '../hub/toy';
import { keepIn, ROOM, route, type Spot } from './room';

export type Mood = 'idle' | 'follow' | 'popcorn' | 'sleep' | 'sneeze' | 'roll' | 'show' | 'eat';
export const HUTCH: Spot = { x: -3.3, z: -ROOM.d / 2 + 0.65 };
/** Just in front of the hutch, on the floor. */
export const HOME: Spot = { x: -3.3, z: -ROOM.d / 2 + 1.75 };
const SILLY: Mood[] = ['sneeze', 'roll', 'show'];
const LONG: Partial<Record<Mood, number>> = { popcorn: 2.4, sneeze: 1.1, roll: 1.8, show: 1.9, eat: 2.8 };
/** A tap does something at most this often. */
export const TAP_REST = 2;

export const bedtime = (now: Date): boolean => now.getHours() >= 19 || now.getHours() < 6;

/** What Biscuit is doing and where, with no drawing in it. */
export function biscuitMind(tables: Spot[], clock: () => Date = () => new Date()) {
  const pos: Spot = { ...HOME };
  let mood: Mood = bedtime(clock()) ? 'sleep' : 'idle', left = 0, path: Spot[] = [], goal: Spot = HOME, facing = 0, rest = 0, n = 0, check = 0;
  if (mood === 'sleep') Object.assign(pos, HUTCH);
  const act = (m: Mood) => { mood = m; left = LONG[m] ?? 0; path = []; };
  const go = (to: Spot) => {
    if (Math.hypot(to.x - goal.x, to.z - goal.z) < 0.3 && (path.length || Math.hypot(pos.x - to.x, pos.z - to.z) < 0.5)) return;
    goal = { ...to }; path = route(pos, to, tables);
  };
  return {
    pos,
    get mood() { return mood; },
    get facing() { return facing; },
    get walking() { return path.length > 0; },
    /** How far through the present trick, 0 to 1. */
    get part() { return LONG[mood] ? 1 - left / LONG[mood]! : 0; },
    /** Something lovely happened: happy little hops. Asleep, Biscuit stays asleep. */
    cheer() { if (mood !== 'sleep') act('popcorn'); },
    eat(at: Spot) { facing = Math.atan2(at.x - pos.x, at.z - pos.z); act('eat'); },
    /** A tap. Returns the silly thing Biscuit does, or null if there was one a moment ago. A sleeping Biscuit wakes for a bit. */
    tap(): Mood | null {
      if (rest > 0) return null;
      rest = TAP_REST;
      if (mood === 'sleep') { Object.assign(pos, HOME); goal = HOME; }
      act(SILLY[n++ % SILLY.length]);
      return mood;
    },
    /** `at` is where the child is; `table` is where Biscuit should stand to keep them company, if they are at one. */
    update(dt: number, at: Spot, table: Spot | null) {
      rest = Math.max(0, rest - dt);
      if (LONG[mood]) { left -= dt; if (left > 0) return; mood = 'idle'; check = 0; }
      check -= dt;
      if (check <= 0) { check = 0.4; if (bedtime(clock())) { if (mood !== 'sleep') go(HOME); } else { if (mood === 'sleep') { mood = 'idle'; Object.assign(pos, HOME); goal = HOME; } go(table ?? HOME); } }
      if (mood === 'sleep') return;
      if (path.length) {
        mood = 'follow';
        const p = path[0], dx = p.x - pos.x, dz = p.z - pos.z, d = Math.hypot(dx, dz), step = 2.6 * dt;
        facing = Math.atan2(dx, dz);
        if (d <= step) { pos.x = p.x; pos.z = p.z; path.shift(); } else { pos.x += (dx / d) * step; pos.z += (dz / d) * step; }
        if (path.length) return;
      }
      if (bedtime(clock())) { mood = 'sleep'; Object.assign(pos, HUTCH); facing = 0; return; }
      mood = 'idle';
      if (table) facing = Math.atan2(at.x - pos.x, at.z - pos.z);
      else facing = 0.35;
    },
  };
}
export type BiscuitMind = ReturnType<typeof biscuitMind>;

/** Beside the child at a table, a little to one side and never under their feet. */
export function besideTable(stand: Spot, table: Spot, tables: Spot[]): Spot {
  const dx = table.x - stand.x, dz = table.z - stand.z, l = Math.hypot(dx, dz) || 1;
  const p = { x: stand.x - (dz / l) * 1.2 - (dx / l) * 0.35, z: stand.z + (dx / l) * 1.2 - (dz / l) * 0.35 };
  keepIn(p, tables);
  return p;
}

// ---------------------------------------------------------------- the carrot

/** There is a carrot once the day's first ticket is earned, until it has been given. */
export const hasCarrot = (c: Child, now = new Date()): boolean => { const d = progressFor(c.key).days[dayKey(now)]; return !!d?.ticket && !d.fed; };
export function feed(c: Child, now = new Date()): boolean {
  if (!hasCarrot(c, now)) return false;
  today(c.key, now).fed = true;
  touchProgress(c.key);
  return true;
}
export const BISCUIT_STICKER = 'hub:biscuit';
export const BISCUIT_ART = `<svg viewBox="0 0 64 64" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><ellipse cx="32" cy="38" rx="25" ry="20" fill="${PAL.peach}" stroke="${PAL.ink}" stroke-width="3"/><path d="M12 28c4-9 13-12 18-10-1 9-6 15-15 17z" fill="${PAL.orange}"/><ellipse cx="14" cy="22" rx="6" ry="5" fill="${PAL.pink}" stroke="${PAL.ink}" stroke-width="3"/><ellipse cx="50" cy="22" rx="6" ry="5" fill="${PAL.pink}" stroke="${PAL.ink}" stroke-width="3"/><path d="M32 18c-5 6-7 14-9 25 3 7 15 7 18 0-2-11-4-19-9-25z" fill="${PAL.cream}"/><circle cx="21" cy="35" r="4" fill="${PAL.ink}"/><circle cx="43" cy="35" r="4" fill="${PAL.ink}"/><circle cx="22.4" cy="33.6" r="1.4" fill="${PAL.white}"/><circle cx="44.4" cy="33.6" r="1.4" fill="${PAL.white}"/><path d="M29 41h6l-3 3.4z" fill="${PAL.pink}"/><path d="M32 45v2c-2 2-4 2-5 1M32 47c2 2 4 2 5 1" fill="none" stroke="${PAL.ink}" stroke-width="2" stroke-linecap="round"/></svg>`;
export const CARROT_ART = `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M38 22c-3-8 0-14 4-16 2 4 1 8 0 11 4-5 9-7 14-6-1 5-4 8-8 9 4 0 8 1 10 4-4 4-10 4-15 2z" fill="${PAL.leaf}" stroke="${PAL.ink}" stroke-width="3" stroke-linejoin="round"/><path d="M42 26c4 5 3 10-1 14C31 50 18 56 8 57c1-10 7-23 17-33 5-5 12-5 17 2z" fill="${PAL.orange}" stroke="${PAL.ink}" stroke-width="3" stroke-linejoin="round"/><path d="M24 30l6 6M18 40l5 5" stroke="${PAL.wood}" stroke-width="3" stroke-linecap="round"/></svg>`;

// ---------------------------------------------------------------- the toy

/** Biscuit in simple toy shapes, facing +z. The Blender one goes here when it is made. */
export function biscuitModel() {
  const group = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), jaw = new THREE.Group();
  const fur = mat(PAL.peach, 0.9), cream = mat(PAL.cream, 0.9), orange = mat(PAL.orange, 0.9), pink = mat(PAL.pink, 0.7), ink = mat(PAL.ink, 0.15), white = mat(PAL.white, 0.2);
  put(body, sphere(0.3, 24, 18), fur, 0, 0.27, -0.08).scale.set(1, 0.88, 1.28);
  // An orange saddle, a brown patch behind, and a cream tummy
  put(body, sphere(0.292, 22, 16), orange, 0.035, 0.293, -0.16).scale.set(1, 0.9, 0.98);
  put(body, sphere(0.2, 18, 14), mat(PAL.wood, 0.9), -0.1, 0.34, -0.29).scale.set(1, 0.85, 0.8);
  put(body, sphere(0.24, 18, 12), cream, 0, 0.19, 0).scale.set(0.98, 0.72, 1.3);
  const feet = [[-0.15, 0.2], [0.15, 0.2], [-0.16, -0.26], [0.16, -0.26]].map(([x, z]) => put(body, sphere(0.06, 10, 8), cream, x, 0.045, z));
  head.position.set(0, 0.31, 0.27);
  put(head, sphere(0.235, 24, 18), fur, 0, 0, 0).scale.set(1, 0.93, 1);
  put(head, sphere(0.14, 18, 14), cream, 0, 0.02, 0.115).scale.set(0.62, 1.35, 0.98);
  put(head, sphere(0.12, 16, 12), cream, 0, -0.075, 0.15).scale.set(1.15, 0.72, 0.8);
  const ears = [-1, 1].map((s) => { const e = new THREE.Group(); e.position.set(s * 0.17, 0.165, 0); put(e, sphere(0.085, 14, 10), s > 0 ? orange : mat(PAL.wood, 0.9), 0, 0, 0).scale.set(1, 0.75, 0.4); put(e, sphere(0.055, 12, 8), pink, 0, -0.005, 0.025).scale.set(1, 0.7, 0.35); e.rotation.z = -s * 0.5; head.add(e); return e; });
  const eyes = [-1, 1].map((s) => { const e = new THREE.Group(); e.position.set(s * 0.148, 0.035, 0.168); put(e, sphere(0.044, 14, 10), ink, 0, 0, 0); put(e, sphere(0.014, 8, 6), white, 0.012, 0.018, 0.036); head.add(e); return e; });
  // Closed eyes, happy or asleep: a little curve each
  const shut = [-1, 1].map((s) => { const e = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.011, 6, 14, Math.PI), ink); e.position.set(s * 0.15, 0.025, 0.19); e.rotation.y = s * 0.5; e.visible = false; head.add(e); return e; });
  put(head, sphere(0.15, 16, 12), orange, 0.1, 0.06, 0.02).scale.set(0.98, 1.05, 1.02);
  for (const s of [-1, 1]) put(head, sphere(0.04, 12, 8), pink, s * 0.16, -0.055, 0.155).scale.z = 0.4;
  const nose = put(head, sphere(0.03, 12, 8), pink, 0, 0.0, 0.258); nose.scale.set(1.2, 0.8, 0.7);
  put(jaw, sphere(0.045, 12, 8), cream, 0, 0, 0); jaw.position.set(0, -0.12, 0.2); head.add(jaw);
  const carrot = new THREE.Group();
  const root = put(carrot, cone(0.055, 0.26, 12), mat(PAL.orange, 0.6), 0, 0, 0); root.rotation.x = -Math.PI / 2; put(carrot, cone(0.05, 0.14, 8), mat(PAL.leaf, 0.7), 0, 0, 0.19).rotation.x = -Math.PI / 2;
  carrot.position.set(0, -0.08, 0.4); carrot.rotation.y = 0.5; carrot.visible = false; head.add(carrot);
  body.add(head); group.add(body);
  group.scale.setScalar(1.6);
  group.traverse((o) => { o.userData.biscuit = true; });
  let turn = 0;
  // The parts that move: these, or the Blender guinea pig's
  let p: { body: THREE.Object3D; head: THREE.Object3D; jaw: THREE.Object3D; feet: THREE.Object3D[]; ears: THREE.Object3D[]; nose?: THREE.Object3D; eyes: THREE.Object3D[]; happy: THREE.Object3D[]; asleep: THREE.Object3D[] } = { body, head, jaw, feet, ears, nose, eyes, happy: shut, asleep: shut };
  return {
    group, carrot,
    /** Change to the Blender one, if it's here. */
    use() {
      const m = kitPiece('biscuit'), n = (name: string) => m?.getObjectByName(name), b = n('tummy'), hd = n('head'), j = n('jaw'), e = n('eyes'), fa = n('feet_a'), fb = n('feet_b'), hp = n('happy'), as = n('asleep');
      if (!m || !b || !hd || !j || !e || !fa || !fb || !hp || !as) return;
      group.clear(); group.add(m);
      const c = kitPiece('carrot');
      if (c) { carrot.clear(); carrot.add(c); }
      hd.add(carrot);
      group.traverse((o) => { o.userData.biscuit = true; });
      p = { body: b, head: hd, jaw: j, feet: [fa, fb, fb, fa], ears: [], eyes: [e], happy: [hp], asleep: [as] };
    },
    pose(m: Pick<BiscuitMind, 'pos' | 'mood' | 'facing' | 'walking' | 'part'>, dt: number, t: number, calm: boolean) {
      const { body, head, jaw, feet, ears, nose, eyes } = p;
      const q = m.part, big = calm ? 0.4 : 1;
      group.position.set(m.pos.x, 0, m.pos.z);
      const d = Math.atan2(Math.sin(m.facing - turn), Math.cos(m.facing - turn)); turn += d * Math.min(1, dt * 7);
      group.rotation.y = turn;
      body.position.y = 0; body.rotation.set(0, 0, 0); body.scale.set(1, 1, 1); head.rotation.set(0, 0, 0);
      carrot.visible = (m.mood === 'eat' && q < 0.85) || m.mood === 'show';
      carrot.scale.setScalar(m.mood === 'eat' ? 1 - q * 0.7 : 1);
      let asleep = false, happy = false;
      if (m.mood === 'follow') { body.rotation.z = Math.sin(t * 15) * 0.09; body.position.y = Math.abs(Math.sin(t * 15)) * 0.03; feet.forEach((f, i) => { f.position.y = 0.045 + Math.max(0, Math.sin(t * 15 + (i % 3 ? Math.PI : 0))) * 0.05; }); }
      else if (m.mood === 'popcorn') { const k = (q * 5) % 1; happy = true; body.position.y = Math.sin(k * Math.PI) * 0.42 * big; body.rotation.y = Math.sin(q * 5 * Math.PI) * 0.5 * big; const s = k < 0.12 || k > 0.88 ? 0.86 : 1.04; body.scale.set(2 - s, s, 2 - s); }
      else if (m.mood === 'sleep') { asleep = true; const b = Math.sin(t * 1.6) * 0.03; body.scale.set(1.06, 0.84 + b, 1.04); head.rotation.x = 0.25; }
      else if (m.mood === 'sneeze') { head.rotation.x = q < 0.6 ? -q * 0.8 : 0.35 * (1 - q) * 2.5; body.position.z = q > 0.6 ? -0.05 * (1 - q) * 2.5 : 0; happy = q > 0.45; }
      else if (m.mood === 'roll') { body.rotation.z = Math.sin(Math.min(1, q * 1.15) * Math.PI) * Math.PI * 0.95; body.position.y = Math.sin(q * Math.PI) * 0.55; happy = true; feet.forEach((f, i) => { f.position.y = 0.045 + Math.sin(t * 18 + i * 2) * 0.03; }); }
      else if (m.mood === 'show') { head.rotation.x = -0.35 * Math.sin(q * Math.PI); head.rotation.z = Math.sin(t * 6) * 0.12; body.position.y = Math.abs(Math.sin(t * 7)) * 0.05 * big; happy = true; }
      else if (m.mood === 'idle') { const look = Math.sin(t * 0.7); head.rotation.y = Math.abs(look) > 0.75 ? Math.sign(look) * (Math.abs(look) - 0.75) * 2.4 : 0; body.scale.y = 1 + Math.sin(t * 2.4) * 0.012; }
      const munch = m.mood === 'eat' || (m.mood === 'idle' && Math.sin(t * 0.45) > -0.2);
      jaw.position.y = -0.12 - (munch ? Math.abs(Math.sin(t * (m.mood === 'eat' ? 16 : 11))) * 0.022 : 0);
      if (nose) nose.position.y = Math.sin(t * 9) * (asleep ? 0.002 : 0.006);
      ears.forEach((e, i) => { e.rotation.x = Math.sin(t * 3 + i) * 0.06; });
      const blink = Math.floor(t * 7) % 26 === 0, closed = asleep || happy;
      eyes.forEach((e) => { e.visible = !closed; e.scale.y = blink ? 0.12 : 1; });
      if (p.happy === p.asleep) p.happy.forEach((e) => { e.visible = closed; e.rotation.z = asleep ? Math.PI : 0; });
      else { p.happy.forEach((e) => { e.visible = happy && !asleep; }); p.asleep.forEach((e) => { e.visible = asleep; }); }
    },
  };
}

/** A wooden hutch with hay, a felt bed, a bottle of water and a name plate shaped like a biscuit. */
export function hutch(): THREE.Group {
  const g = new THREE.Group(), wood = mat(PAL.oak, 0.7), dark = mat(PAL.wood, 0.7);
  put(g, rbox(1.9, 0.1, 1.1, 0.03, 1), dark, 0, 0.05, 0);
  put(g, rbox(1.9, 0.95, 0.08, 0.03, 1), wood, 0, 0.55, -0.5);
  for (const s of [-1, 1]) put(g, rbox(0.08, 0.95, 1.05, 0.03, 1), wood, s * 0.91, 0.55, 0);
  for (const s of [-1, 1]) put(g, rbox(1.12, 0.09, 1.3, 0.03, 1), mat(PAL.teal, 0.6), s * 0.5, 1.22, 0.02).rotation.z = -s * 0.36;
  put(g, rbox(0.1, 0.12, 1.32, 0.04, 1), dark, 0, 1.42, 0.02);
  // The bed and the hay
  put(g, rbox(1.2, 0.1, 0.8, 0.05, 2), mat(PAL.pink, 0.95), 0.05, 0.14, 0);
  for (let i = 0; i < 9; i++) { const s = put(g, cyl(0.018, 0.018, 0.5, 5), mat(i % 2 ? PAL.butter : PAL.yellow, 0.9), -0.68 + (i % 3) * 0.08, 0.17 + (i % 4) * 0.035, -0.2 + i * 0.05); s.rotation.set(Math.PI / 2, 0, i * 0.7); }
  put(g, cyl(0.07, 0.07, 0.34, 12), mat(PAL.sky, 0.15), 0.8, 0.75, 0.42); put(g, cyl(0.018, 0.018, 0.16, 6), mat(PAL.silver, 0.3), 0.8, 0.52, 0.44).rotation.x = 0.4;
  const plate = put(g, cyl(0.2, 0.2, 0.05, 20), mat(PAL.oak, 0.5), 0, 1.06, 0.6); plate.rotation.x = Math.PI / 2;
  for (const [x, y] of [[-0.07, 0.05], [0.07, 0.06], [0, -0.03], [-0.08, -0.08], [0.08, -0.07]]) put(g, sphere(0.022, 8, 6), dark, x, 1.06 + y, 0.63);
  mergeStatic(g);
  return g;
}
