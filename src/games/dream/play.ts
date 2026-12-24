/**
 * What each piece of Dream House furniture does when your animal plays with it.
 *
 * Every action has a sound and is over within three seconds. It moves the piece's own named parts
 * (a door, a lid) if it has a Blender model, or the whole piece if it is a built-in one, and puts
 * everything back exactly where it was afterwards, however it ends.
 */
import * as THREE from 'three';
import { sfx, tune } from '../../core/audio';
import { PAL } from '../../core/palette';
import type { Fx } from './fx';
import type { Placed } from './progress';

type Sound = Parameters<typeof sfx>[0];
type V3 = [number, number, number];

/** Something to move, always measured from how it was at rest. */
export class Part {
  private p: THREE.Vector3; private r: THREE.Euler; private s: THREE.Vector3;
  constructor(readonly o: THREE.Object3D) { this.p = o.position.clone(); this.r = o.rotation.clone(); this.s = o.scale.clone(); }
  move(x: number, y: number, z: number): void { this.o.position.set(this.p.x + x, this.p.y + y, this.p.z + z); }
  turn(x: number, y: number, z: number): void { this.o.rotation.set(this.r.x + x, this.r.y + y, this.r.z + z); }
  size(x: number, y: number, z: number): void { this.o.scale.set(this.s.x * x, this.s.y * y, this.s.z * z); }
  /** Shorter and fatter (under 1), like a cushion being sat on. */
  squash(k: number): void { const w = 1 + (1 - k) * 0.5; this.size(w, k, w); }
  rest(): void { this.o.position.copy(this.p); this.o.rotation.copy(this.r); this.o.scale.copy(this.s); }
}

export interface Act {
  it: Placed; o: THREE.Object3D; fx: Fx; whole: Part;
  /** The named part, or null for a built-in piece without one. */
  part(name: string): Part | null;
  /** A marked place on the piece (or this one, measured from its middle), in the room. */
  spot(name: string | null, or: V3): THREE.Vector3;
  /** Something that is only there for this action. */
  prop(name: string, make: () => THREE.Object3D): THREE.Object3D;
  /** True once, when the action passes this many seconds. */
  at(sec: number): boolean;
  /** Several times: true every so many seconds. */
  every(sec: number): boolean;
  /** The animal: where it is put, and how it leans. */
  who: { pos: THREE.Vector3; yaw: number; tilt: number; roll: number };
  /** The way the piece faces. */
  yaw: number;
}

export interface Doing {
  secs: number;
  sound: Sound;
  /** Where the animal goes: it hops on, and hops off again at the end. */
  seat?: { on: string[]; or: V3; pose?: 'sit' | 'lie'; turn?: number };
  /** Where the animal is standing afterwards, if not back where it began. */
  ends?: { on: string; or: V3 };
  run(a: Act, t: number, k: number): void;
}

const wave = (t: number, hz: number) => Math.sin(t * hz * Math.PI * 2);
/** Up smoothly, stays, and down again. */
const hump = (k: number, edge = 0.2) => { const e = Math.min(1, Math.min(k, 1 - k) / edge); return e * e * (3 - 2 * e); };
const wiggle = (p: Part, k: number, hz = 4) => p.turn(0, 0, Math.sin(k * Math.PI * 2 * hz) * 0.1 * (1 - k));
/** A cushion going down under someone and coming back. */
const sat = (p: Part, k: number, by = 0.8) => p.squash(1 - (1 - by) * hump(k, 0.12));

/** The spots of paint on an easel, and lamps that are on, last until you leave the house. */
const splodge = () => new THREE.SphereGeometry(1, 10, 6);
let blob: THREE.SphereGeometry | null = null;
const paints = new Map<string, THREE.MeshStandardMaterial>();

/** A telly programme: a ball bouncing over rolling hills. */
function telly(): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 36;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.58), new THREE.MeshBasicMaterial({ map: t }));
  m.userData.draw = (sec: number) => {
    const g = c.getContext('2d');
    if (!g) return;
    g.fillStyle = PAL.sky; g.fillRect(0, 0, 64, 36);
    g.fillStyle = PAL.butter; g.beginPath(); g.arc(52, 8, 5, 0, 7); g.fill();
    for (const [col, y, v] of [[PAL.leaf, 26, 8], [PAL.green, 30, 16]] as const) { g.fillStyle = col; g.beginPath(); g.moveTo(0, 36); for (let x = 0; x <= 64; x += 4) g.lineTo(x, y + Math.sin((x + sec * v) / 7) * 3); g.lineTo(64, 36); g.fill(); }
    g.fillStyle = [PAL.pink, PAL.orange, PAL.purple][Math.floor(sec) % 3];
    g.beginPath(); g.arc(30, 24 - Math.abs(Math.sin(sec * 4)) * 14, 4.5, 0, 7); g.fill();
    t.needsUpdate = true;
  };
  return m;
}

const sitting = (sound: Sound, seats: string[], cushions: string[], or: V3, by = 0.8): Doing => ({
  secs: 2.4, sound, seat: { on: seats, or },
  run: (a, _t, k) => { let any = false; for (const c of cushions) { const p = a.part(c); if (p) { sat(p, k, by); any = true; } } if (!any) sat(a.whole, k, 1 - (1 - by) * 0.35); if (a.at(1)) a.fx.puff('heart', a.who.pos.clone().setY(a.who.pos.y + 1), 2); },
});

export const DOING = {
  sleep: { secs: 3, sound: 'whoosh', seat: { on: ['lie'], or: [0, 0.95, -0.5], pose: 'lie' }, run: (a, t, k) => {
    (a.part('duvet') ?? a.whole).squash(1 - 0.06 * hump(k) - 0.03 * wave(t, 0.7));
    if (a.every(0.55)) a.fx.puff('zed', a.who.pos.clone().add(new THREE.Vector3(0.2, 0.5, -0.3)), 1, { spread: 0.1, up: 0.8 });
    if (a.at(0.5)) tune([12, 7, 4, 0], { step: 0.22, volume: 0.05 });
  } },
  bounce: { secs: 2.6, sound: 'boing', seat: { on: ['sit'], or: [0, 0.9, 0.4] }, run: (a, t, k) => {
    const h = Math.abs(Math.sin(t * 5));
    a.who.pos.y += h * 0.8 * hump(k, 0.15);
    a.whole.squash(1 - 0.08 * (1 - h) * hump(k, 0.15));
    if (a.every(Math.PI / 5)) sfx('boing');
  } },
  sit: sitting('pop', ['sit', 'sit_l'], ['seat', 'seat_l'], [0, 0.62, 0.1]),
  flump: sitting('boing', ['sit'], ['bag'], [0, 0.5, 0.1], 0.7),
  peek: { secs: 2.4, sound: 'whoosh', run: (a, t, k) => {
    const open = hump(k, 0.2);
    a.part('door_l')?.turn(0, -1.5 * open, 0); a.part('door_r')?.turn(0, 1.5 * open, 0);
    a.part('lid')?.turn(1.2 * (t < 0.35 ? hump(t / 0.35, 0.5) : 0), 0, 0);
    a.part('flap')?.move(0, 0.12 * open, 0.05 * open);
    if (!a.part('door_l') && !a.part('lid') && !a.part('flap')) wiggle(a.whole, k);
    // A toy pops out to say hello, and goes back in
    const toy = a.prop('toy', () => a.o.userData.toy()), from = a.spot('pop', [0, 0.5, 0]);
    toy.position.copy(from).add(new THREE.Vector3(0, 0.75 * open + 0.1 * Math.abs(wave(t, 1.5)) * open, 0.15 * open));
    toy.rotation.y = a.yaw + wave(t, 1) * 0.5; toy.scale.setScalar(0.01 + 0.6 * open);
    if (a.at(0.5)) { sfx('pop'); a.fx.puff('star', toy.position, 5); }
  } },
  cuddle: { secs: 2, sound: 'pop', run: (a, _t, k) => {
    const h = hump(k, 0.25);
    a.part('arm_l')?.turn(-0.9 * h, 0.5 * h, 0); a.part('arm_r')?.turn(-0.9 * h, -0.5 * h, 0); a.part('head')?.turn(0, 0, 0.3 * h * Math.sin(k * 14));
    a.whole.squash(1 - 0.08 * h);
    if (a.every(0.5)) a.fx.puff('heart', a.spot(null, [0, 1.1, 0]), 2);
    if (a.at(0.3)) tune([4, 7, 12], { step: 0.12, volume: 0.06 });
  } },
  glow: { secs: 1, sound: 'tap', run: (a, t, k) => {
    a.part('cord')?.move(0, -0.1 * hump(k, 0.3), 0); a.part('lanterns')?.turn(0.25 * wave(t, 1.6) * (1 - k), 0, 0);
    if (a.at(0.3)) { a.o.userData.lit = !a.o.userData.lit; sfx('ding'); if (a.o.userData.lit) a.fx.puff('star', a.spot('light', [0, 1.7, 0]), 4); }
  } },
  sway: { secs: 1.8, sound: 'whoosh', run: (a, t, k) => {
    let any = false;
    for (const [i, n] of ['leaves', 'flowers', 'crown', 'towel_l', 'towel_r'].entries()) { const p = a.part(n); if (p) { any = true; if (n.startsWith('towel')) p.turn(0.35 * wave(t + i * 0.1, 1.2) * (1 - k), 0, 0); else p.turn(0, 0, 0.13 * wave(t, 1.2) * (1 - k)); } }
    if (!any) a.whole.turn(0, 0, 0.06 * wave(t, 1.2) * (1 - k));
    if (a.at(0.3)) { tune([7, 9, 12], { step: 0.1, volume: 0.05 }); a.fx.puff('star', a.spot(null, [0, 1.2, 0.3]), 3); }
  } },
  dance: { secs: 2.4, sound: 'sparkle', seat: { on: [], or: [0, 0.04, 0] }, run: (a, t, k) => {
    a.who.yaw = a.yaw + k * Math.PI * 4; a.who.pos.y += Math.abs(wave(t, 1.2)) * 0.3;
    if (a.every(0.6)) a.fx.puff('note', a.who.pos.clone().setY(1.2), 2);
    if (a.at(0.1)) tune([0, 4, 7, 4, 7, 12, 7, 12], { step: 0.26, volume: 0.06 });
  } },
  read: { secs: 2.8, sound: 'whoosh', run: (a, t, k) => {
    const h = hump(k, 0.25), b = a.part('book_glow');
    if (b) { b.move(0, 0.12 * wave(t, 0.8) * h, 0.75 * h); b.turn(0, 0.5 * h, 0.12 * wave(t, 0.8) * h); } else wiggle(a.whole, k);
    if (a.every(0.7)) a.fx.puff('star', a.spot(null, [0, 1.3, 0.8]), 2);
    if (a.at(0.6)) tune([0, 4, 7, 11, 12], { step: 0.18, volume: 0.05 });
  } },
  watch: { secs: 3, sound: 'ding', run: (a, t) => {
    const scr = a.prop('screen', telly);
    if (a.at(0)) a.fx.puff('star', a.spot(null, [0, 1.5, 0.3]), 3);
    if (a.every(0.1)) (scr.userData.draw as (s: number) => void)(t);
    scr.position.copy(a.spot(null, [-0.13, 1.09, 0.255])); scr.rotation.y = a.yaw;
    a.part('antenna_l')?.turn(0, 0, 0.12 * wave(t, 2)); a.part('antenna_r')?.turn(0, 0, -0.12 * wave(t, 2));
    if (a.at(0.3)) tune([7, 12, 7, 4, 7, 12, 16, 12], { step: 0.24, volume: 0.05 });
  } },
  fish: { secs: 2.6, sound: 'gloop', run: (a, t, k) => {
    const h = hump(k);
    [a.part('fish_1'), a.part('fish_2')].forEach((p, i) => { p?.move((i ? -1 : 1) * 0.18 * wave(t, 0.9) * h, 0.1 * wave(t + 0.2, 1.3) * h, 0); p?.turn(0, 0, 0.25 * wave(t, 1.8) * h); });
    if (!a.part('fish_1')) wiggle(a.whole, k, 3);
    if (a.every(0.35)) a.fx.puff('bubble', a.spot('bubbles', [0.1, 1, 0.25]), 2, { spread: 0.2, size: 0.13 });
  } },
  rock: { secs: 3, sound: 'boing', seat: { on: ['ride'], or: [0, 0.95, 0], turn: Math.PI / 2 }, run: (a, t, k) => {
    const lean = 0.25 * wave(t, 0.83) * hump(k, 0.15);
    (a.part('rocker') ?? a.whole).turn(0, 0, lean);
    // The rider goes with the horse, which rocks about the floor
    const c = a.spot(null, [0, 0, 0]), up = a.who.pos.y - c.y, side = new THREE.Vector3(Math.cos(a.yaw), 0, -Math.sin(a.yaw));
    a.who.pos.addScaledVector(side, -Math.sin(lean) * up); a.who.pos.y = c.y + up * Math.cos(lean); a.who.tilt = -lean;
    if (a.every(0.6)) sfx('land');
    if (a.at(0.4)) tune([0, 7, 4, 7, 0, 7, 4, 7], { step: 0.3, volume: 0.05 });
  } },
  slide: { secs: 3, sound: 'land', ends: { on: 'slide_end', or: [0, 0, 1.55] }, run: (a, t) => {
    const foot = a.spot('climb_start', [0, 0, -1.2]), top = a.spot('top', [0, 1.19, -0.52]), end = a.spot('slide_end', [0, 0.14, 1.2]);
    a.who.yaw = a.yaw;
    if (t < 1.1) { const k = t / 1.1; a.who.pos.lerpVectors(foot, top, k); a.who.pos.y += Math.abs(Math.sin(k * Math.PI * 4)) * 0.08; if (a.every(0.28)) sfx('tap'); }
    else if (t < 1.4) a.who.pos.copy(top);
    else { const k = Math.min(1, (t - 1.4) / 0.9), e = k * k; a.who.pos.lerpVectors(top, end, e); a.who.pos.y = top.y + (end.y - top.y) * (e * e * (3 - 2 * e)); a.who.tilt = -0.45 * (1 - k); }
    if (a.at(1.4)) { sfx('whoosh'); tune([12, 9, 7, 4, 0], { step: 0.12, volume: 0.06 }); }
    if (a.at(2.35)) { sfx('pop'); a.fx.puff('star', end.clone().setY(0.6), 6); }
  } },
  splash: { secs: 3, sound: 'splash', seat: { on: ['sit'], or: [0, 0.45, 0] }, run: (a, t, k) => {
    a.part('bubbles')?.size(1 + 0.12 * hump(k) + 0.05 * wave(t, 1.5), 1 + 0.35 * hump(k) + 0.1 * wave(t, 1.5), 1 + 0.12 * hump(k));
    if (!a.part('bubbles')) a.whole.squash(1 - 0.03 * Math.abs(wave(t, 1.5)));
    a.who.pos.y += 0.05 * wave(t, 1);
    if (a.every(0.3)) a.fx.puff('bubble', a.spot('bubble_spawn', [0, 0.9, 0.1]), 3, { spread: 0.7, size: 0.22 });
    if (a.at(1.2)) sfx('splash');
  } },
  wash: { secs: 2, sound: 'splash', run: (a, t, k) => {
    a.part('tap')?.turn(0, 0.15 * wave(t, 2) * (1 - k), 0); a.part('water')?.move(0, 0.03 * wave(t, 2) * hump(k), 0);
    if (!a.part('tap')) wiggle(a.whole, k);
    if (a.every(0.2)) a.fx.puff('drop', a.spot(null, [0, 1.2, 0.1]), 1, { up: -0.5, life: 0.6, size: 0.14, spread: 0.12 });
    if (a.at(1.4)) { sfx('sparkle'); a.fx.puff('star', a.who.pos.clone().setY(1), 4); }
  } },
  cook: { secs: 3, sound: 'whoosh', run: (a, t, k) => {
    a.part('door')?.turn(1.3 * (t > 1.3 ? hump((t - 1.3) / 1.7, 0.25) : 0), 0, 0);
    a.part('pot_lid')?.move(0, 0.05 * Math.abs(wave(t, 4)) * hump(k), 0); a.part('pot_lid')?.turn(0, 0, 0.15 * wave(t, 3) * hump(k));
    if (!a.part('door')) wiggle(a.whole, k);
    if (a.every(0.4)) a.fx.puff('puff', a.spot('steam', [-0.25, 1.4, 0.2]), 1, { size: 0.2 });
    if (t > 1.5) {
      const cake = a.prop('cake', () => a.o.userData.bake()), up = hump((t - 1.5) / 1.5, 0.3);
      cake.position.copy(a.spot(null, [0.05, 0.6 + up * 0.75, 0.75])); cake.scale.setScalar(0.01 + 0.7 * up); cake.rotation.y = t * 2;
    }
    if (a.at(1.4)) { sfx('ding'); a.fx.puff('star', a.spot(null, [0, 1.3, 0.7]), 5); }
  } },
  fridge: { secs: 2.4, sound: 'pop', run: (a, _t, k) => {
    a.part('door_bottom')?.turn(0, 1.6 * hump(k, 0.25), 0);
    if (!a.part('door_bottom')) wiggle(a.whole, k);
    if (a.at(0.5)) { sfx('ding'); a.fx.puff('star', a.spot(null, [0, 1.1, 0.6]), 4); }
  } },
  drum: { secs: 2, sound: 'land', run: (a, t, k) => {
    const l = Math.max(0, wave(t, 2)), r = Math.max(0, -wave(t, 2));
    a.part('stick_l')?.turn(0.7 * l * hump(k, 0.1), 0, 0); a.part('stick_r')?.turn(0.7 * r * hump(k, 0.1), 0, 0);
    (a.part('skin') ?? a.whole).squash(1 - 0.12 * Math.abs(wave(t, 2)));
    if (a.every(0.25)) { sfx('land'); a.fx.puff('note', a.spot(null, [0, 0.8, 0]), 1); }
  } },
  paint: { secs: 1.8, sound: 'gloop', run: (a, _t, k) => {
    wiggle(a.whole, k, 2);
    if (a.at(0.5)) {
      sfx('pop');
      const host = a.part('board')?.o ?? a.o, all = (a.o.userData.splodges ??= []) as THREE.Object3D[];
      const cols = [PAL.red, PAL.blue, PAL.yellow, PAL.pink, PAL.green, PAL.purple, PAL.teal, PAL.orange], c = cols[Math.floor(Math.random() * cols.length)];
      if (!paints.has(c)) paints.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }));
      const m = new THREE.Mesh((blob ??= splodge()), paints.get(c)), y = 1.12 + (Math.random() - 0.5) * 0.5;
      const at = new THREE.Vector3((Math.random() - 0.5) * 0.6, y, 0.16 - (y - 1.1) * 0.24);
      m.position.copy(host === a.o ? at : at.sub(host.position));
      m.rotation.x = -0.235; m.scale.set(0.07 + Math.random() * 0.06, 0.07 + Math.random() * 0.05, 0.012);
      host.add(m); all.push(m);
      if (all.length > 8) all.shift()!.removeFromParent();
      a.fx.puff('star', a.spot(null, [0, 1.2, 0.3]), 4);
    }
  } },
  squeak: { secs: 1, sound: 'chirp', run: (a, _t, k) => {
    (a.part('duck') ?? a.whole).squash(1 - 0.28 * hump(k, 0.4) * Math.abs(Math.sin(k * 9)));
    if (a.at(0.2)) a.fx.puff('bubble', a.spot(null, [0, 0.8, 0.2]), 4, { size: 0.16 });
  } },
  bird: { secs: 2, sound: 'chirp', run: (a, t, k) => {
    const h = Math.abs(wave(t, 1.5)) * hump(k);
    a.part('bird')?.move(0, 0.16 * h, 0); a.part('bird')?.turn(0, wave(t, 0.75) * 0.8 * hump(k), 0);
    a.part('bird_out')?.move(0, 0.02 * h, 0.24 * hump(k, 0.25));
    if (!a.part('bird') && !a.part('bird_out')) wiggle(a.whole, k, 2);
    if (a.at(0.8)) sfx('chirp');
    if (a.every(0.6)) a.fx.puff('note', a.spot('bird', [0.2, 1.4, 0.3]), 1);
  } },
  tick: { secs: 2.2, sound: 'tap', run: (a, t, k) => {
    const h = hump(k, 0.25);
    a.part('door')?.turn(0, -1.9 * h, 0); a.part('bird')?.move(0, 0.03 * Math.abs(wave(t, 2)) * h, 0.24 * h);
    if (!a.part('door')) wiggle(a.whole, k);
    if (a.at(0.6) || a.at(1.2)) { sfx('chirp'); a.fx.puff('note', a.spot(null, [0, 0.5, 0.4]), 1); }
  } },
  yum: { secs: 1.6, sound: 'pop', run: (a, _t, k) => {
    (a.part('cake') ?? a.whole).squash(1 - 0.12 * Math.abs(Math.sin(k * 12)) * (1 - k));
    if (a.at(0.3)) { a.fx.puff('heart', a.spot(null, [0, 0.8, 0.1]), 4); tune([7, 12], { step: 0.12, volume: 0.06 }); }
  } },
  shine: { secs: 1.6, sound: 'sparkle', run: (a, _t, k) => { wiggle(a.whole, k, 2); if (a.every(0.4)) a.fx.puff('star', a.spot(null, [0, 0, 0.3]), 3, { spread: 0.45 }); } },
  tumble: { secs: 1.6, sound: 'block', run: (a, t, k) => { a.whole.move(0, Math.abs(wave(t, 1.6)) * 0.18 * (1 - k), 0); wiggle(a.whole, k, 5); if (a.every(0.4)) sfx('block'); if (a.at(0.1)) a.fx.puff('star', a.spot(null, [0, 0.8, 0]), 3); } },
  wiggle: { secs: 1.2, sound: 'pop', run: (a, _t, k) => { wiggle(a.whole, k, 3); if (a.at(0.1)) a.fx.puff('star', a.spot(null, [0, 1.1, 0.2]), 3); } },
} satisfies Record<string, Doing>;
export type PlayId = keyof typeof DOING;

/** How long the hop on to a seat takes, and the hop off. */
const HOP = 0.35;

interface Stand { x: number; z: number; dir: number }
/** Runs one action at a time. The next one waits for it, and walking away ends it at once. */
export class Player {
  private now: { id: PlayId; a: Act; t: number; was: number; stand: Stand; seat: THREE.Vector3 | null; parts: Map<string, Part>; props: THREE.Object3D[]; seatYaw: number } | null = null;
  readonly props = new THREE.Group();

  constructor(private fx: Fx, private who: THREE.Object3D, private tall: number) {}
  get busy(): boolean { return !!this.now; }
  get id(): PlayId | null { return this.now?.id ?? null; }
  get piece(): Placed | null { return this.now?.a.it ?? null; }

  start(id: PlayId, it: Placed, o: THREE.Object3D, stand: Stand): void {
    this.stop();
    const d: Doing = DOING[id], parts = new Map<string, Part>(), props = new Map<string, THREE.Object3D>();
    o.updateWorldMatrix(true, true);
    const yaw = o.rotation.y;
    const a: Act = {
      it, o, fx: this.fx, yaw, whole: new Part(o),
      part: (n) => { const have = parts.get(n); if (have) return have; const c = o.getObjectByName(n); if (!c) return null; const p = new Part(c); parts.set(n, p); return p; },
      spot: (n, or) => { const c = n ? o.getObjectByName(n) : undefined; return c ? c.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(...or).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(base); },
      prop: (n, make) => { let p = props.get(n); if (!p) { p = make(); props.set(n, p); this.now?.props.push(p); this.props.add(p); } return p; },
      at: (sec) => { const n = this.now!; return n.was <= sec && n.t > sec; },
      every: (sec) => { const n = this.now!; return Math.floor(n.t / sec) !== Math.floor(n.was / sec); },
      who: { pos: new THREE.Vector3(), yaw: stand.dir, tilt: 0, roll: 0 },
    };
    const base = o.position.clone();
    const seat = d.seat ? a.spot(d.seat.on.find((n) => o.getObjectByName(n)) ?? null, d.seat.or) : null;
    // Sat down, the feet are tucked into the cushion
    if (seat && !d.seat!.pose && d.seat!.on.length) seat.y -= this.tall * 0.14;
    // Lying down, the feet go down the bed from the pillow
    if (seat && d.seat!.pose === 'lie') seat.add(new THREE.Vector3(0, 0.16, this.tall * 0.72).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw));
    this.now = { id, a, t: 0, was: -1, stand, seat, parts, props: [], seatYaw: yaw + (d.seat?.turn ?? 0) };
    sfx(d.sound);
  }

  update(dt: number): boolean {
    const n = this.now;
    if (!n) return false;
    const d: Doing = DOING[n.id], w = n.a.who;
    n.was = n.t === 0 ? -1e-6 : n.t;
    n.t += dt;
    if (n.t >= d.secs) {
      const e = d.ends && n.a.spot(d.ends.on, d.ends.or);
      if (e) { n.stand.x = e.x; n.stand.z = e.z; n.stand.dir = n.a.yaw; }
      this.stop();
      return false;
    }
    const k = n.t / d.secs, lie = d.seat?.pose === 'lie';
    w.pos.set(n.stand.x, 0, n.stand.z); w.yaw = n.stand.dir; w.tilt = 0; w.roll = 0;
    if (n.seat) {
      const lean = d.seat!.pose || !d.seat!.on.length ? 0 : -0.12;
      const on = Math.min(1, Math.min(n.t, d.secs - n.t) / HOP), e = on * on * (3 - 2 * on);
      w.pos.lerp(n.seat, e); w.pos.y += Math.sin(e * Math.PI) * 0.35;
      if (on > 0.5) w.yaw = n.seatYaw;
      w.tilt = (lie ? -Math.PI / 2 : lean) * e;
    }
    d.run(n.a, n.t, k);
    // Never a jump: the first moment goes from where it stood
    if (!n.seat && n.t < 0.2) w.pos.lerpVectors(new THREE.Vector3(n.stand.x, 0, n.stand.z), w.pos, n.t / 0.2);
    this.who.position.copy(w.pos);
    this.who.rotation.set(w.tilt, w.yaw, w.roll, 'YXZ');
    return true;
  }

  /** Ends the action. Everything goes back exactly as it was. */
  stop(): void {
    const n = this.now;
    if (!n) return;
    this.now = null;
    n.parts.forEach((p) => p.rest());
    n.a.whole.rest();
    for (const p of n.props) { p.removeFromParent(); p.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined; if (o.name === '' && p.userData.draw && m?.map) { m.map.dispose(); m.dispose(); } }); }
    this.who.position.set(n.stand.x, 0, n.stand.z);
    this.who.rotation.set(0, n.stand.dir, 0, 'YXZ');
  }
}
