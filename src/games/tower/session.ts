/**
 * Tumbledown Tower: everything about the climb that is going on (the Session),
 * the baddies' numbers, and small helpers the other files share.
 */
import * as THREE from 'three';
import type { RunTimer } from '../../core/timing';
import type { Stage } from '../../core/engine';
import type { GameContext } from '../../core/game';
import type { Profile } from '../../core/types';
import type { TowerHud } from './hud';
import { keepShared } from '../../hub/toy';
import { greatLantern, type BaddieModel, type BossModel, type WickModel } from './models';
import { ROOM, type BuiltRoom, type Theme } from './room';
import type { BaddieKind, CharmId, Floor, FloorId, TowerSave } from './rules';

// ---------------------------------------------------------------- tuning

export const WICK_R = 0.5;
/** Baddies are drawn a bit bigger than their models so they read well next to Wick. */
export const BAD_SCALE = 1.25;
export const STATS: Record<BaddieKind, { hp: number; speed: number; r: number; y: number }> = {
  bunny: { hp: 2, speed: 2.3, r: 0.45, y: 0 },
  pot: { hp: 3, speed: 0.9, r: 0.55, y: 0 },
  sock: { hp: 2, speed: 1.7, r: 0.42, y: 0 },
  book: { hp: 2, speed: 2.4, r: 0.45, y: 0.9 },
  ink: { hp: 3, speed: 1.4, r: 0.55, y: 0 },
  gear: { hp: 3, speed: 3.2, r: 0.5, y: 0 },
  cuckoo: { hp: 2, speed: 1.4, r: 0.45, y: 0.7 },
  windup: { hp: 3, speed: 1.6, r: 0.45, y: 0 },
};

export interface Baddie {
  kind: BaddieKind; model: BaddieModel; p: THREE.Vector3; v: THREE.Vector3;
  hp: number; r: number; y: number; t: number; state: number; dir: THREE.Vector3;
  sleep: number; spawn: number; flash: number; small: boolean; seed: number; mothCd: number; toastCd: number;
}
export interface Shot { g: THREE.Object3D; p: THREE.Vector3; v: THREE.Vector3; life: number; dmg: number; r: number; pierce: boolean; bounces: number; hit: Set<unknown>; mine: boolean; spin?: boolean }
export interface Pickup { g: THREE.Object3D; p: THREE.Vector3; kind: 'ember' | 'heart'; t: number; vy: number; y: number }
export interface Boss { kind: 'mop' | 'ticktock'; model: BossModel; p: THREE.Vector3; v: THREE.Vector3; hp: number; max: number; r: number; state: string; st: number; t: number; /** The Little Climb's: half as long, and only ever phase 1. */ gentle: boolean; flash: number; dying: number;
  /** 1, 2 or 3 (at 5, 3 and 2 pips left), and whether this phase's new idea has been seen yet: it never ends before it has. */
  phase: 1 | 2 | 3; shown: boolean; turn: number;
  /** Puffs count double: the ticklish spot or the golden key is showing. */
  soft: boolean;
  /** How long until what it is warning about, out of how long. Which way it will go, and the gap in the ring. */
  warn: number; warnOf: number; aim: THREE.Vector3; gapAt: number; gap: number;
  /** How tall it stands (1 is usual), and its glow. */
  sit: number; glow: THREE.Sprite }
export interface Spark { g: THREE.Object3D; p: THREE.Vector3; life: number }

export type State = 'camp' | 'room' | 'busy' | 'pick' | 'over';

export interface Run {
  seed: number; daily: boolean; floorIndex: number; floor: Floor; roomId: number;
  /** The Little Climb: three short floors to a little lantern. */
  little: boolean;
  visited: Set<number>; cleared: Set<number>; opened: Set<number>;
  roomsCleared: number; embers: number; bossesBeaten: number; lantern: boolean;
  /** Floor stars won on this climb. */
  earned: { floor: FloorId; n: number }[];
}

export interface Session {
  root: HTMLElement; profile: Profile; ctx: GameContext; save: TowerSave; stage: Stage; hud: TowerHud;
  world: THREE.Group; room: BuiltRoom | null; theme: Theme;
  wick: WickModel; pos: THREE.Vector3; face: THREE.Vector3; vel: THREE.Vector3;
  dashT: number; dashCd: number; dashLeft: number; invuln: number; puffCd: number; puffing: number;
  hearts: number; maxHearts: number; shield: boolean; secondWind: boolean; powerCd: number;
  held: CharmId[];
  baddies: Baddie[]; shots: Shot[]; pickups: Pickup[]; sparks: Spark[]; boss: Boss | null;
  wave: BaddieKind[]; waveT: number;
  stairs: THREE.Object3D | null; lantern: ReturnType<typeof greatLantern> | null; lanternT: number;
  friends: { id: 'teacup' | 'bramble' | 'book'; at: THREE.Vector3; armed: boolean; g: THREE.Object3D }[];
  helpers: THREE.Object3D[];
  run: Run | null;
  state: State; t: number; later: { at: number; fn: () => void }[]; effects: ((dt: number) => boolean)[];
  camX: number; camZ: number; light: THREE.PointLight;
  /** Where Wick is walking by himself after a tap, and how long he has been stuck. */
  walk: { x: number; z: number }[] | null; walkT: number;
  /** This room's Lantern Star. */
  star: { n: number; at: { x: number; z: number }; on: boolean; g: THREE.Object3D } | null;
  /** Time stands still for a moment (seconds), Wick's squash (1 to 0), and puffs landed and baddies tucked out lately. */
  freeze: number; squash: number; pops: number; popAt: number; tucks: number[];
  /** How often Shuffle has said why the doors are shut, when Wick got to camp, and how often Shuffle has pointed at the door. */
  doorTips: number; campAt: number; campNag: number;
}

/** The climb stopwatch (not on the Daily Tower, which is scored on rooms and embers). */
export const clock: { timer: RunTimer | null; t: number } = { timer: null, t: 0 };
/** `taps`: the autopilot only taps where to go, and never puffs. */
export const TEST = { autopilot: false, god: false, taps: false, speed: 1 };

export const has = (s: Session, id: CharmId) => s.held.includes(id);
export const later = (s: Session, sec: number, fn: () => void) => s.later.push({ at: s.t + sec, fn });
/** Little Flame rules: chosen on the camp mat, or on by itself for a child playing on Easy. */
export const little = (s: Session) => s.save.littleFlame ?? s.ctx.assist;
/** Any help on at all: Easy or Little Flame. */
export const helped = (s: Session) => s.ctx.assist || little(s);
/** How fast baddies go, and how fast what they throw flies. */
export const speedK = (s: Session) => (little(s) ? 0.6 : s.ctx.assist ? 0.72 : s.ctx.tune.pace);
export const shotK = (s: Session) => (little(s) ? 0.7 : speedK(s));

// Templates cloned for every shot and pickup, so they share geometry and materials
export const tpl = new Map<string, THREE.Object3D>();
/** Puffs, bubbles, embers and stars that have been used, ready to be used again. */
const spare = new Map<string, THREE.Object3D[]>();
export function clone(key: string, make: () => THREE.Object3D): THREE.Object3D {
  const old = spare.get(key)?.pop();
  if (old) return old;
  let t = tpl.get(key);
  if (!t) { t = keepShared(make()); tpl.set(key, t); }
  const g = t.clone();
  g.userData.kind = key;
  return g;
}
/** Takes a cloned thing out of the room and keeps it for next time. */
export function bin(s: Session, g: THREE.Object3D) {
  s.world.remove(g);
  const key = g.userData.kind as string | undefined;
  if (!key) return;
  g.scale.setScalar(1); g.rotation.set(0, 0, 0); g.visible = true;
  const box = spare.get(key) ?? spare.set(key, []).get(key)!;
  if (box.length < 40 && !box.includes(g)) box.push(g);
}

// ---------------------------------------------------------------- the camera

export function placeCamera(s: Session, dt: number, snap = false) {
  const cam = s.stage.camera;
  const fovY = (cam.fov * Math.PI) / 180;
  const wantW = ROOM.hw * 2 + 2.4;
  // Pull back until the whole room fits, but not so far that Wick gets tiny
  const fitDist = wantW / (2 * Math.tan(fovY / 2) * cam.aspect) / 0.92;
  const dist = THREE.MathUtils.clamp(fitDist, 18, 24);
  const visibleW = 2 * Math.tan(fovY / 2) * cam.aspect * dist * 0.92;
  const slackX = Math.max(0, (wantW - visibleW) / 2);
  const tx = THREE.MathUtils.clamp(s.pos.x, -slackX, slackX) * (slackX > 0 ? 1 : 0) + s.pos.x * 0.06;
  const tz = s.pos.z * 0.12 + 0.6;
  const k = snap ? 1 : Math.min(1, dt * 5);
  s.camX += (tx - s.camX) * k;
  s.camZ += (tz - s.camZ) * k;
  const dir = new THREE.Vector3(0, 0.83, 0.56).normalize();
  cam.position.set(s.camX + dir.x * dist, dir.y * dist, s.camZ + dir.z * dist);
  cam.lookAt(s.camX, 0, s.camZ);
}
