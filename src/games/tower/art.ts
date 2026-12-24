/**
 * Tumbledown Tower's Blender toys (art/blender/tower, public/models/tower), and
 * how each one moves. Every maker gives back null while its file is not there,
 * and models.ts builds the old one in code instead.
 */
import * as THREE from 'three';
import { cloneModel, loadSome, ownMaterial, recolour, swapMaterial } from '../../core/models';
import { PAL as P } from '../../core/palette';
import { keepShared } from '../../hub/toy';
import { glowSprite, hat, smile } from './bits';
import type { BaddieModel, BossModel, PropKind, WickModel } from './models';
import type { BaddieKind, FloorId } from './rules';

// ---------------------------------------------------------------- loading

/** What each floor needs. The camp, the Cellar and everything they share are in core/gameArt.ts, and load before the game opens. */
const FLOOR: Partial<Record<FloorId, string[]>> = {
  library: ['room_shell_library', 'bookshelf', 'book_stack', 'flying_book', 'ink_blot', 'big_mop_boss'],
  greenhouse: ['room_shell_greenhouse', 'flowerpot', 'potted_plant'],
  loft: ['room_shell_loft', 'big_wall_gear', 'cog_floor', 'wall_clock', 'gear_bug', 'cuckoo_bird', 'windup_mouse', 'tick_tock_boss', 'great_lantern'],
};
/** The rest comes in quietly while they play, the next floor up first. */
export async function loadFloors(): Promise<void> {
  for (const names of [FLOOR.library!, FLOOR.greenhouse!, FLOOR.loft!]) await loadSome('tower', names, 60_000);
}

// ---------------------------------------------------------------- paints and joints

const paints = new Map<string, THREE.MeshStandardMaterial>();
/** Painted by its corners, and shining a little in one colour. */
function lit(colour: string, how: number): THREE.MeshStandardMaterial {
  const key = `${colour}|${how}`;
  let m = paints.get(key);
  if (!m) { m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, emissive: colour, emissiveIntensity: how }); m.userData.shared = true; m.name = 'glow'; paints.set(key, m); }
  return m;
}

/** A copy of a model, ready to stand in the room. What glows in it shines in `glow`. */
function toy(name: string, glow: string = P.orange, how = 0.35): THREE.Object3D | null {
  const o = cloneModel('tower', name, { lod: false });
  if (!o) return null;
  swapMaterial(o, 'glow', lit(glow, how));
  return keepShared(o);
}
const hold = (o: THREE.Object3D): THREE.Group => { const g = new THREE.Group(); g.add(o); return g; };

/** A joint or named part, and where it was built. Moving one that is not there does nothing. */
function joint(root: THREE.Object3D, name: string): { o: THREE.Object3D; at: THREE.Vector3 } {
  const o = root.getObjectByName(name) ?? new THREE.Object3D();
  return { o, at: o.position.clone() };
}
/** Keeps only one of these parts showing. */
function only(root: THREE.Object3D, all: string[], show: string) {
  for (const n of all) { const o = root.getObjectByName(n); if (o) o.visible = n === show; }
}
/** Both eyes shut for a moment, every few seconds, each toy in its own time. */
function blinker(root: THREE.Object3D): (t: number) => void {
  const eyes = ['eye_l', 'eye_r'].map((n) => joint(root, n).o), every = 3 + Math.random() * 2, from = Math.random() * 5;
  return (t) => { const k = (t + from) % every < 0.13 ? 0.12 : 1; for (const e of eyes) e.scale.y = k; };
}
const arms = (root: THREE.Object3D, names: string[]) => names.map((n) => joint(root, n));

// ---------------------------------------------------------------- Wick

export function wick(): WickModel | null {
  const m = toy('wick_hero');
  if (!m) return null;
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body); body.add(m);
  const blink = blinker(m), [armL, armR, footL, footR] = arms(m, ['arm_l', 'arm_r', 'foot_l', 'foot_r']);
  const flame = new THREE.Group(), orange = joint(m, 'flame'), blue = joint(m, 'flame_blue');
  flame.position.copy(orange.at);
  for (const f of [orange.o, blue.o]) { f.position.set(0, 0, 0); flame.add(f); }
  swapMaterial(orange.o, 'glow', lit(P.orange, 0.7)); swapMaterial(blue.o, 'glow', lit(P.blue, 0.6));
  blue.o.visible = false;
  const halo = glowSprite(P.orange, 1.7, 0.4); halo.position.y = 0.35; flame.add(halo);
  body.add(flame);
  const hats = new THREE.Group(); hats.position.copy(joint(m, 'hat_socket').at); body.add(hats);
  return {
    group, body, flame,
    setBlue(on) { orange.o.visible = !on; blue.o.visible = on; halo.material.color.set(on ? P.sky : P.orange); },
    setHat(h) { hats.clear(); if (h) hats.add(hat(h)); },
    update(dt, t, moving, puffing) {
      const s = 1 + Math.sin(t * 9) * 0.06 + Math.sin(t * 17) * 0.04 + puffing * 0.35, step = Math.sin(t * 11);
      flame.scale.set(1 - puffing * 0.1, s, 1 - puffing * 0.1);
      flame.rotation.z = Math.sin(t * 5) * 0.08 - body.rotation.z;
      body.position.y = moving ? Math.abs(step) * 0.1 : 0;
      const br = moving ? 0 : Math.sin(t * 2.2) * 0.02;
      body.scale.set(1 + br, 1 - br, 1 + br);
      body.rotation.z += ((moving ? step * 0.08 : 0) - body.rotation.z) * Math.min(1, dt * 10);
      armL.o.rotation.set(moving ? -step * 0.8 : -Math.sin(t * 1.7) * 0.1, 0, 0.1 + puffing * 0.8);
      armR.o.rotation.set(moving ? step * 0.8 : Math.sin(t * 1.7) * 0.1, 0, -0.1 - puffing * 0.8);
      footL.o.position.y = footL.at.y + (moving ? Math.max(0, step) * 0.12 : 0); footL.o.position.z = footL.at.z + (moving ? Math.cos(t * 11) * 0.1 : 0);
      footR.o.position.y = footR.at.y + (moving ? Math.max(0, -step) * 0.12 : 0); footR.o.position.z = footR.at.z - (moving ? Math.cos(t * 11) * 0.1 : 0);
      blink(t);
    },
  };
}

// ---------------------------------------------------------------- the mischief-makers

const BADDIES: Record<BaddieKind, string> = { bunny: 'dust_bunny', pot: 'grumble_pot', sock: 'sock_snatcher', book: 'flying_book', ink: 'ink_blot', gear: 'gear_bug', cuckoo: 'cuckoo_bird', windup: 'windup_mouse' };

export function baddie(kind: BaddieKind): BaddieModel | null {
  const m = toy(BADDIES[kind]);
  if (!m) return null;
  const group = new THREE.Group(), body = hold(m), blink = blinker(m), J = (n: string) => joint(m, n);
  group.add(body);
  let move: BaddieModel['update'];
  switch (kind) {
    case 'bunny': {
      const ears = arms(m, ['ear_l', 'ear_r']);
      move = (_dt, t, go) => {
        const hop = Math.abs(Math.sin(t * 7));
        body.position.y = hop * 0.35 * go;
        body.scale.set(1 - hop * 0.05 * go, 1 + hop * 0.1 * go, 1 - hop * 0.05 * go);
        ears.forEach((e, i) => { e.o.rotation.x = -Math.cos(t * 7) * 0.3 * go; e.o.rotation.z = Math.sin(t * 2 + i) * 0.06; });
      };
      break;
    }
    case 'pot': {
      const lid = J('lid'), brow = J('brow');
      move = (_dt, t) => { lid.o.rotation.x = -Math.max(0, Math.sin(t * 14)) * 0.16; brow.o.position.y = brow.at.y + Math.sin(t * 3) * 0.015; body.rotation.z = Math.sin(t * 9) * 0.03; };
      break;
    }
    case 'sock': {
      const chain = arms(m, ['seg_1', 'seg_2', 'seg_3', 'head']);
      move = (_dt, t, go) => chain.forEach((c, i) => { c.o.rotation.z = Math.sin(t * 7 - i * 0.8) * 0.1 * (0.5 + Math.min(1, go)); c.o.rotation.x = Math.sin(t * 7) * 0.05 * Math.min(1, go); });
      break;
    }
    case 'book': {
      recolour(m, 'accent', Math.random() < 0.5 ? P.blue : P.red); keepShared(m);
      const l = J('cover_l'), r = J('cover_r'), rib = J('ribbon');
      move = (_dt, t) => { const f = 0.3 + Math.sin(t * 14) * 0.45; l.o.rotation.z = f; r.o.rotation.z = -f; rib.o.rotation.y = Math.sin(t * 6) * 0.3; body.position.y = 1.1 + Math.sin(t * 3) * 0.2; };
      break;
    }
    case 'ink': {
      const lobes = arms(m, ['lobe_0', 'lobe_1', 'lobe_2', 'lobe_3']);
      move = (_dt, t) => { const w = Math.sin(t * 6); body.scale.set(1 + w * 0.06, 1 - w * 0.09, 1 + Math.cos(t * 6) * 0.06); lobes.forEach((l, i) => l.o.scale.setScalar(1 + Math.sin(t * 5 + i * 1.6) * 0.14)); };
      break;
    }
    case 'gear': {
      const shell = J('shell'), legs = arms(m, ['leg_0', 'leg_1', 'leg_2', 'leg_3', 'leg_4', 'leg_5']), ants = arms(m, ['antenna_l', 'antenna_r']);
      move = (dt, t, go) => {
        shell.o.rotation.x += dt * (0.6 + 3 * go);
        legs.forEach((l, i) => { l.o.position.z = l.at.z + Math.sin(t * 16 + (i % 2) * Math.PI) * 0.07 * Math.min(1, go); });
        ants.forEach((a, i) => { a.o.rotation.x = Math.sin(t * 8 + i) * 0.15; });
      };
      break;
    }
    case 'cuckoo': {
      const arm = J('arm'), door = J('door');
      move = (_dt, t) => { const out = Math.max(0, Math.sin(t * 2.2)); arm.o.position.z = arm.at.z + out * 0.32; door.o.rotation.y = -0.5 + out * 0.5; body.rotation.z = Math.sin(t * 2.2) * 0.05; };
      break;
    }
    case 'windup': {
      const key = J('key'), tail = J('tail'), ears = arms(m, ['ear_l', 'ear_r']);
      move = (dt, t, go) => { key.o.rotation.y += dt * (2 + go * 10); tail.o.rotation.y = Math.sin(t * 7) * 0.35; ears.forEach((e, i) => { e.o.rotation.x = Math.sin(t * 5 + i * 2) * 0.08; }); body.position.y = Math.abs(Math.sin(t * 18)) * 0.04 * Math.min(1, go); };
      break;
    }
  }
  return { group, update(dt, t, go) { move(dt, t, go); blink(t); } };
}

// ---------------------------------------------------------------- bosses

export function bigMop(): BossModel | null {
  const m = toy('big_mop_boss');
  if (!m) return null;
  const group = new THREE.Group(), body = hold(m); group.add(body);
  const head = joint(m, 'head'), brow = joint(m, 'brow'), mouth = joint(m, 'mouth'), handle = joint(m, 'handle'), blink = blinker(m);
  const strands = Array.from({ length: 12 }, (_, i) => joint(m, `strand_${i}`));
  let glad = 0, happy = false;
  return {
    group, spot: joint(m, 'spot').o,
    happy() {
      happy = true; mouth.o.scale.setScalar(0.001);
      const grin = new THREE.Group(); smile(grin, 0, 0, 0.24); grin.position.set(0, 1.72 - head.at.y, 1.1); head.o.add(grin);
    },
    update(dt, t, mood) {
      glad += ((happy ? 1 : 0) - glad) * Math.min(1, dt * 5);
      strands.forEach((s, i) => { const a = ((i + 0.5) / 12) * Math.PI * 2, k = (Math.sin(t * 4 + i * 0.9) - 0.6) * 0.09 * (1 + mood); s.o.rotation.set(-Math.cos(a) * k, 0, Math.sin(a) * k); });
      head.o.rotation.z = Math.sin(t * 2.5) * 0.05 * (1 + mood * 2);
      head.o.position.y = head.at.y + Math.sin(t * 5) * 0.03;
      handle.o.rotation.z = -Math.sin(t * 2.5) * 0.05;
      brow.o.position.y = brow.at.y - 0.05 + glad * 0.16 + Math.sin(t * 1.3) * 0.02;
      brow.o.rotation.z = Math.sin(t * 1.1) * 0.05;
      if (!happy) mouth.o.scale.x = 1 + Math.sin(t * 3) * 0.1;
      blink(t);
    },
  };
}

export function tickTock(): BossModel | null {
  const m = toy('tick_tock_boss', P.orange, 0.55);
  if (!m) return null;
  const group = hold(m), J = (n: string) => joint(m, n), hands = J('hands'), key = J('key'), [fl, fr] = arms(m, ['foot_l', 'foot_r']), blink = blinker(m);
  // The key is always on his back; it glows when it is time to puff it
  const spot = new THREE.Group(), shine = glowSprite(P.yellow, 3.2, 0.8);
  spot.position.copy(key.at); shine.position.z = -0.4; spot.add(shine); group.add(spot);
  return {
    group, spot, pendulum: J('pendulum').o as THREE.Group, door: J('door').o as THREE.Group,
    update(dt, t) {
      hands.o.rotation.z = -t * 2;
      key.o.rotation.z += dt * (spot.visible ? 3 : 0.8);
      key.o.scale.setScalar(spot.visible ? spot.scale.x : 1);
      fl.o.position.y = fl.at.y + Math.max(0, Math.sin(t * 6)) * 0.1; fr.o.position.y = fr.at.y + Math.max(0, -Math.sin(t * 6)) * 0.1;
      blink(t);
    },
  };
}

// ---------------------------------------------------------------- friends (their `tick` is called every frame)

/** Moves everybody and everything in this list that knows how to move by itself. */
export function tick(things: Iterable<THREE.Object3D>, t: number) {
  for (const o of things) (o.userData.tick as ((t: number) => void) | undefined)?.(t);
}

export function mrsTeacup(): THREE.Group | null {
  const m = toy('mrs_teacup', P.white, 0.4);
  if (!m) return null;
  const g = hold(m), cup = joint(m, 'cup'), [al, ar] = arms(m, ['arm_l', 'arm_r']), steam = arms(m, ['steam_0', 'steam_1', 'steam_2']), blink = blinker(m);
  g.userData.live = true;
  g.userData.tick = (t: number) => {
    cup.o.rotation.z = Math.sin(t * 2.1) * 0.05;
    al.o.rotation.x = Math.sin(t * 2.1) * 0.12; ar.o.rotation.x = Math.sin(t * 2.1 + 1) * 0.12;
    steam.forEach((s, i) => { const k = (t * 0.45 + i / 3) % 1; s.o.position.y = s.at.y + k * 0.5; s.o.scale.setScalar(Math.max(0.01, Math.sin(k * Math.PI))); });
    blink(t);
  };
  return g;
}

export function bramble(): THREE.Group | null {
  const m = toy('bramble_mouse');
  if (!m) return null;
  const g = hold(m), head = joint(m, 'head'), [el, er, ar] = arms(m, ['ear_l', 'ear_r', 'arm_r']), tail = joint(m, 'tail'), blink = blinker(m);
  g.userData.live = true;
  g.userData.tick = (t: number) => {
    // Two taps and a rest
    const beat = (t % 3) / 0.5, up = beat < 2 ? Math.max(0, Math.sin((beat % 1) * Math.PI)) : 0;
    ar.o.rotation.x = -up * 1.1;
    head.o.rotation.x = up * 0.08; head.o.rotation.z = Math.sin(t * 1.3) * 0.05;
    const twitch = t % 4 < 0.3 ? Math.sin(t * 40) * 0.12 : 0; el.o.rotation.z = twitch; er.o.rotation.z = -twitch;
    tail.o.rotation.y = Math.sin(t * 2) * 0.4;
    blink(t);
  };
  return g;
}

export function shuffle(): THREE.Group | null {
  const m = toy('shuffle_spirit', P.orange, 0.32);
  if (!m) return null;
  const g = hold(m), bands = arms(m, ['band_0', 'band_1', 'band_2', 'band_3', 'band_4', 'cap_top', 'cap_bottom', 'eye_l', 'eye_r', 'mouth', 'hand_l', 'hand_r']), tassel = joint(m, 'tassel'), hands = arms(m, ['hand_l', 'hand_r']), blink = blinker(m);
  g.add(glowSprite(P.butter, 2.4, 0.3));
  g.userData.live = true;
  g.userData.tick = (t: number) => {
    // Now and then a giggle folds the paper up, three times
    const l = t % 7, k = l < 0.9 ? 1 - Math.abs(Math.sin(l * Math.PI / 0.3)) * 0.13 : 1 + Math.sin(t * 2) * 0.015;
    for (const b of bands) b.o.position.y = b.at.y * k;
    tassel.o.rotation.z = Math.sin(t * 2.2) * 0.25;
    hands.forEach((h, i) => { h.o.rotation.z = (i ? -1 : 1) * (0.15 + Math.sin(t * 4) * 0.25); });
    blink(t);
  };
  return g;
}

// ---------------------------------------------------------------- pickups and puffs

export function ember(): THREE.Group | null {
  const m = toy('ember_pickup', P.yellow, 0.45);
  if (!m) return null;
  const g = hold(m); g.add(glowSprite(P.orange, 0.9, 0.6));
  return g;
}
export function heart(): THREE.Group | null {
  const m = toy('flame_heart', P.orange, 0.35);
  if (!m) return null;
  only(m, ['full', 'empty'], 'full');
  return hold(m);
}
/** A warm puff of air (sky blue with the Blue Flame charm). */
export function puff(blue: boolean, size: number): THREE.Group | null {
  const m = toy('puff_cloud', blue ? P.sky : P.butter, 0.45);
  if (!m) return null;
  only(m, ['white', 'blue'], blue ? 'blue' : 'white');
  m.scale.setScalar(size * 0.95);
  const g = hold(m); g.add(glowSprite(blue ? P.sky : P.orange, 1.3 * size, 0.7));
  return g;
}
export function bubble(colour: string, r: number): THREE.Group | null {
  const m = toy('bubble_shot', P.orange, 0.3);
  if (!m) return null;
  recolour(m, 'accent', colour); keepShared(m);
  m.scale.setScalar(r / 0.23);
  return hold(m);
}
export function feather(): THREE.Group | null {
  const m = toy('feather_shot', P.lilac, 0.25);
  return m && hold(m);
}
export function glowRing(): THREE.Object3D | null {
  const o = toy('glow_ring');
  if (!o) return null;
  swapMaterial(o, 'glow', new THREE.MeshBasicMaterial({ color: P.butter, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  return o;
}
/** A Lantern Star on its little stand, lit or not. */
export function lanternStar(on: boolean): THREE.Group | null {
  const m = toy('lantern_star', P.orange, 0.45);
  if (!m) return null;
  only(m, ['star', 'lit'], on ? 'lit' : 'star');
  m.scale.setScalar(1.35);
  const g = hold(m), s = glowSprite(on ? P.yellow : P.lilac, on ? 2.4 : 1.2, on ? 0.7 : 0.35);
  s.position.y = 0.7; g.add(s); g.userData.stands = true;
  return g;
}

// ---------------------------------------------------------------- furniture

const PROPS: Partial<Record<PropKind, string>> = {
  barrel: 'barrel', jar: 'jam_jar', crate: 'crate', sack: 'sack', shelf: 'bookshelf', books: 'book_stack', gearbig: 'big_wall_gear', clock: 'wall_clock', cog: 'cog_floor', rug: 'rug_round', lamp: 'reading_lamp',
  chest: 'treasure_chest', kettle: 'kettle_stove', anvil: 'anvil', stairs: 'stairs_spiral', pedestal: 'pedestal_book', plant: 'potted_plant', flowerpot: 'flowerpot',
};
const RUGS: Record<string, string> = { library: P.teal, greenhouse: P.mint, loft: P.pink };

export function prop(kind: PropKind, theme: string): THREE.Group | null {
  const name = kind === 'rug' && theme === 'library' ? 'rug_long' : PROPS[kind];
  const m = name ? toy(name) : null;
  if (!m) return null;
  const g = hold(m);
  g.userData.art = true;
  if (kind === 'jar') { const all = ['jar_red', 'jar_green', 'jar_lilac']; only(m, all, all[Math.floor(Math.random() * 3)]); }
  else if (kind === 'anvil') only(m, ['anvil', 'anvil_broken'], 'anvil');
  else if (kind === 'rug') { recolour(m, 'accent', name === 'rug_long' ? P.purple : RUGS[theme] ?? P.red); keepShared(m); if (name === 'rug_long') m.scale.set(1.35, 1, 1.5); }
  else if (kind === 'books') m.rotation.y = Math.random() * 1.2 - 0.6;
  else if (kind === 'cog') { const s = m.getObjectByName('spin'); if (s) s.userData.flat = true; }
  else if (kind === 'lamp') { const s = glowSprite(P.orange, 3.2, 0.45); s.position.y = 1.5; g.add(s); }
  else if (kind === 'stairs') { const s = glowSprite(P.butter, 4, 0.5); s.position.set(0, 2.4, -0.4); g.add(s); }
  return g;
}

export function greatLantern(): { group: THREE.Group; light(k: number): void } | null {
  const m = toy('great_lantern', P.orange, 0.8);
  if (!m) return null;
  const group = hold(m), core = joint(m, 'core').o;
  const glass = ownMaterial(m, 'accent', (x) => { x.userData = {}; x.color.set(P.butter); x.transparent = true; x.opacity = 0.4; x.depthWrite = false; x.emissive = new THREE.Color(P.orange); x.emissiveIntensity = 0; });
  const halo = glowSprite(P.orange, 12, 0); halo.position.y = 1.8; group.add(halo);
  core.visible = false;
  return { group, light(k) { for (const x of glass) x.emissiveIntensity = k * 0.9; core.visible = k > 0.05; core.scale.setScalar(Math.max(0.1, k)); halo.material.opacity = k * 0.8; } };
}

// ---------------------------------------------------------------- the rooms themselves

/** A floor's walls and floor, with doorways where this room has doors. */
export function shell(theme: string, doors: { n?: boolean; s?: boolean; e?: boolean; w?: boolean }): THREE.Object3D | null {
  const m = toy(`room_shell_${theme === 'camp' ? 'cellar' : theme}`, P.butter, 0.4);
  if (!m) return null;
  for (const [part, open] of [['back', doors.n], ['front', doors.s], ['right', doors.e], ['left', doors.w]] as const) m.getObjectByName(open ? part : `${part}_door`)?.removeFromParent();
  m.traverse((o) => { o.castShadow = false; });
  return m;
}

/** Shuffle's paper screen, `wide` by `high`: fold(1) is shut, fold(0) is tucked up beside the door. */
export function paperDoor(wide: number, high: number): { group: THREE.Object3D; fold(k: number): void } | null {
  const m = toy('paper_door_screen', P.orange, 0.22);
  if (!m) return null;
  m.scale.set(wide / 3, high / 2.4, 1);
  m.traverse((o) => { o.castShadow = false; });
  const panels = arms(m, ['panel_0', 'panel_1', 'panel_2', 'panel_3']);
  let was = -1;
  return {
    group: m,
    fold(k) {
      if (k === was) return;
      was = k;
      const a = (1 - k) * 1.45, w = 0.75;
      panels.forEach((p, i) => { p.o.position.set(-1.5 + i * w * Math.cos(a), 0, i % 2 ? w * Math.sin(a) : 0); p.o.rotation.y = i % 2 ? a : -a; });
    },
  };
}

/** A wall candle, and how to light it. */
export function sconce(): { group: THREE.Object3D; light(k: number): void } | null {
  const m = toy('wall_sconce', P.orange, 0.7);
  if (!m) return null;
  const f = joint(m, 'flame').o;
  return { group: m, light(k) { f.visible = k > 0.02; f.scale.setScalar(Math.max(0.01, k)); } };
}
