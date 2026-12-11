/**
 * Tumbledown Tower v1. Wick, a small candle with a brave flame, climbs a
 * tower that rearranges itself every night to relight the Great Lantern.
 * Cellar Camp is home (Mrs Teacup's shop, Bramble's anvil, the Charm Book).
 * Each run: 3 floors of shuffled rooms (Cellar, Library, Clock Loft), clear
 * a room, pick 1 of 3 charms, choose the next door. Big Mop guards the
 * Library stairs, Tick-Tock the Clock Loft. Puffing out just floats Wick
 * home, keeping every ember. The Daily Tower is the same for the family.
 */
import { runTimer, type RunTimer } from '../../core/timing';
import { addScore } from '../../core/rewards';
import * as THREE from 'three';
import { sfx, tune } from '../../core/audio';
import { createStage, type Stage } from '../../core/engine';
import type { GameContext, GameModule, GameResult } from '../../core/game';
import { input } from '../../core/input';
import { commit } from '../../core/state';
import { town } from '../../core/town';
import type { Profile } from '../../core/types';
import { sparkleBurst } from '../../hub/props';
import { h } from '../../ui/dom';
import { charmIcon, createTowerHud, el, EMBER, FACES, FLAME, LOCKED_CHARM, PUFF, DASH, type TowerHud } from './hud';
import {
  baddie, bigMop, bramble, bubbleMesh, emberMesh, featherMesh, glowSprite, greatLantern, heartMesh, mrsTeacup, prop, puffMesh, shuffle, tickTock, wick,
  type BaddieModel, type BossModel, type WickModel,
} from './models';
import { blocked, buildRoom, collideRoom, ROOM, type BuiltRoom, type Theme } from './room';
import {
  buyHat, buyUpgrade, charm, CHARMS, dailyScore, dailySeed, FLOORS, genFloor, HATS, offerCharms, OPPOSITE, pathToEnd, startHearts, todayKey, towerSave, upgradeCost, UPGRADES,
  type BaddieKind, type CharmId, type Dir, type Floor, type HatId, type TowerSave, type UpgradeId,
} from './rules';

// ---------------------------------------------------------------- tuning

const WICK_R = 0.5;
/** Baddies are drawn a bit bigger than their models so they read well next to Wick. */
const BAD_SCALE = 1.25;
const STATS: Record<BaddieKind, { hp: number; speed: number; r: number; y: number }> = {
  bunny: { hp: 2, speed: 2.3, r: 0.45, y: 0 },
  pot: { hp: 3, speed: 0.9, r: 0.55, y: 0 },
  sock: { hp: 2, speed: 1.7, r: 0.42, y: 0 },
  book: { hp: 2, speed: 2.4, r: 0.45, y: 0.9 },
  ink: { hp: 3, speed: 1.4, r: 0.55, y: 0 },
  gear: { hp: 3, speed: 3.2, r: 0.5, y: 0 },
  cuckoo: { hp: 2, speed: 1.4, r: 0.45, y: 0.7 },
  windup: { hp: 3, speed: 1.6, r: 0.45, y: 0 },
};

interface Baddie {
  kind: BaddieKind; model: BaddieModel; p: THREE.Vector3; v: THREE.Vector3;
  hp: number; r: number; y: number; t: number; state: number; dir: THREE.Vector3;
  sleep: number; spawn: number; flash: number; small: boolean; seed: number; mothCd: number; toastCd: number;
}
interface Shot { g: THREE.Object3D; p: THREE.Vector3; v: THREE.Vector3; life: number; dmg: number; r: number; pierce: boolean; bounces: number; hit: Set<unknown>; mine: boolean; spin?: boolean }
interface Pickup { g: THREE.Object3D; p: THREE.Vector3; kind: 'ember' | 'heart'; t: number; vy: number; y: number }
interface Boss { kind: 'mop' | 'ticktock'; model: BossModel; p: THREE.Vector3; v: THREE.Vector3; hp: number; max: number; r: number; state: string; st: number; t: number; summoned: boolean; flash: number; dying: number }
interface Spark { g: THREE.Object3D; p: THREE.Vector3; life: number }

type State = 'camp' | 'room' | 'busy' | 'pick' | 'over';

interface Run {
  seed: number; daily: boolean; floorIndex: number; floor: Floor; roomId: number;
  visited: Set<number>; cleared: Set<number>; opened: Set<number>;
  roomsCleared: number; embers: number; bossesBeaten: number; lantern: boolean;
}

interface Session {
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
  auto: { phase: number };
}

let S: Session | null = null;
/** The climb stopwatch (not on the Daily Tower, which is scored on rooms and embers). */
let climbTimer: RunTimer | null = null;
let climbT = 0;
const TEST = { autopilot: false, god: false };

const has = (s: Session, id: CharmId) => s.held.includes(id);
const later = (s: Session, sec: number, fn: () => void) => s.later.push({ at: s.t + sec, fn });
const speedK = (s: Session) => (s.ctx.assist ? 0.72 : s.ctx.tune.pace);

// Templates cloned for every shot and pickup, so they share geometry and materials
const tpl = new Map<string, THREE.Object3D>();
function clone(key: string, make: () => THREE.Object3D): THREE.Object3D {
  let t = tpl.get(key);
  if (!t) { t = make(); tpl.set(key, t); }
  return t.clone();
}

// ---------------------------------------------------------------- the camera

function placeCamera(s: Session, dt: number, snap = false) {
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

// ---------------------------------------------------------------- rooms

function clearWorld(s: Session) {
  for (const b of s.baddies) s.world.remove(b.model.group);
  for (const x of s.shots) s.world.remove(x.g);
  for (const x of s.pickups) s.world.remove(x.g);
  for (const x of s.sparks) s.world.remove(x.g);
  for (const x of s.helpers) s.world.remove(x);
  if (s.boss) s.world.remove(s.boss.model.group);
  if (s.stairs) s.world.remove(s.stairs);
  if (s.lantern) s.world.remove(s.lantern.group);
  for (const f of s.friends) s.world.remove(f.g);
  s.baddies = []; s.shots = []; s.pickups = []; s.sparks = []; s.helpers = []; s.friends = [];
  s.boss = null; s.stairs = null; s.lantern = null; s.wave = [];
  s.hud.boss(null, 0);
  if (s.room) {
    s.world.remove(s.room.group);
    s.room.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (m && !Array.isArray(m) && m.map && (o as THREE.Mesh).isMesh) m.map.dispose();
    });
    s.room = null;
  }
}

function setRoom(s: Session, theme: Theme, layout: number | Parameters<typeof buildRoom>[1], mirror: boolean, doors: Partial<Record<Dir, boolean>>) {
  clearWorld(s);
  s.theme = theme;
  s.room = buildRoom(theme, layout, mirror, doors);
  s.world.add(s.room.group);
  const night = theme === 'top';
  s.stage.scene.background = new THREE.Color(night ? '#1B1430' : '#2B1E3F');
  s.stage.sun.intensity = night ? 0.8 : 1.5;
}

function addStairs(s: Session) {
  const st = prop('stairs', s.theme);
  st.position.set(0, 0, -1.2);
  st.scale.setScalar(0.01);
  s.world.add(st);
  s.stairs = st;
  s.effects.push((dt) => { const k = Math.min(1, st.scale.x + dt * 2.5); st.scale.setScalar(k); return k < 1; });
  s.effects.push(sparkleBurst(s.stage.scene, new THREE.Vector3(0, 0.6, -2), '#FFE27A'));
}

// ---------------------------------------------------------------- the run

function newRun(s: Session, daily: boolean) {
  const seed = daily ? dailySeed() : (Math.random() * 2 ** 31) >>> 0;
  s.run = { seed, daily, floorIndex: 0, floor: genFloor(seed, 0), roomId: 0, visited: new Set(), cleared: new Set(), opened: new Set(), roomsCleared: 0, embers: 0, bossesBeaten: 0, lantern: false };
  s.held = [];
  if (s.save.upgrades.anvil > 0 && s.save.starter) s.held.push(s.save.starter);
  s.maxHearts = Math.max(1, startHearts(s.save, s.ctx.assist) + (s.ctx.assist ? 0 : s.ctx.tune.hearts - 3)) + (has(s, 'tea') ? 1 : 0);
  s.hearts = s.maxHearts;
  s.secondWind = false; s.powerCd = 0; s.dashLeft = has(s, 'socks') ? 2 : 1;
  s.save.runs += 1;
  if (s.save.bestFloor < 1) s.save.bestFloor = 1;
  commit();
  town.report({ game: 'tower', event: 'run_started', data: { daily } }, s.profile);
  climbTimer?.dispose(); climbTimer = null; climbT = 0;
  if (!daily) climbTimer = runTimer(s.root, 'tower', 'climb-time', s.profile);
  s.hud.showRunBits(true);
  s.hud.charms(s.held);
  refreshCharmBits(s);
  enterFloor(s, 0);
}

function enterFloor(s: Session, index: number) {
  const run = s.run!;
  run.floorIndex = index;
  run.floor = genFloor(run.seed, index);
  run.visited = new Set(); run.cleared = new Set(); run.opened = new Set();
  if (index + 1 > s.save.bestFloor) {
    s.save.bestFloor = index + 1;
    commit();
    town.report({ game: 'tower', event: 'floor_reached', data: { floor: index + 1 } }, s.profile);
  }
  enterRoom(s, run.floor.start, null);
  s.hud.big(FLOORS[index].name, FLOORS[index].colour === '#8C5A3C' ? '#F2C14E' : FLOORS[index].colour);
  const lines = [
    'The tower moved again! Find the stairs, Wick.',
    'Shh! The Library. Big Mop lives up here.',
    'The Greenhouse! Mind the Grumble Pots among the plants.',
    'The Clock Loft! Tick-Tock guards the top.',
  ];
  later(s, 0.8, () => s.hud.say('shuffle', lines[index], 4200));
}

function enterRoom(s: Session, id: number, from: Dir | null) {
  const run = s.run!;
  const f = run.floor;
  const room = f.rooms[id];
  run.roomId = id;
  run.visited.add(id);
  const doors: Partial<Record<Dir, boolean>> = {};
  for (const d of Object.keys(room.doors) as Dir[]) doors[d] = true;
  let layout: number | Parameters<typeof buildRoom>[1] = room.layout;
  if (room.kind === 'start') layout = [['rug', 0, 0.4], ['lamp', -8.4, -4.8], ['lamp', 8.4, -4.8]];
  if (room.kind === 'treasure') layout = [['rug', 0, 0.2], ['lamp', -8.4, 4.8], ['lamp', 8.4, 4.8]];
  if (room.kind === 'tea') layout = [['rug', 0, 0.8], ['kettle', -5.6, -4.4], ['lamp', 8.4, -4.8]];
  if (room.kind === 'boss') layout = [['lamp', -8.4, -4.8], ['lamp', 8.4, -4.8], ['lamp', -8.4, 4.8], ['lamp', 8.4, 4.8]];
  setRoom(s, f.id, layout, room.mirror, doors);
  // Wick steps in through the door they came from
  if (from) s.pos.copy(s.room!.doorAt(OPPOSITE[from]));
  else s.pos.set(0, 0, 3.6);
  s.vel.set(0, 0, 0);
  s.shield = has(s, 'jam');
  s.auto.phase = 0;
  placeCamera(s, 0, true);
  const done = run.cleared.has(id) || room.kind === 'start' || room.kind === 'treasure' || room.kind === 'tea';
  if (room.kind === 'start' || room.kind === 'treasure' || room.kind === 'tea') run.cleared.add(id);
  s.room!.setOpen(done);
  if (done) showHint(s);
  // Say why the doors are shut, on the first floor and the first few rooms of a climb
  const tipped = s as Session & { doorTips?: number };
  if (!done && room.kind !== 'boss' && (run.floorIndex === 0 || (tipped.doorTips ?? 0) < 3)) {
    tipped.doorTips = (tipped.doorTips ?? 0) + 1;
    later(s, 1.2, () => s.hud.say('shuffle', 'The doors are shut! Puff the baddies to sleep and the doors will open.', 4200));
  }
  if (room.kind === 'start') {
    const sh = shuffle(); sh.position.set(-3.2, 1.6, -3.6); s.world.add(sh); s.helpers.push(sh);
  }
  if (room.kind === 'treasure') {
    const chest = prop('chest', s.theme); chest.position.set(0, 0, -1); s.world.add(chest); s.helpers.push(chest);
    s.room!.solids.push({ kind: 'box', x: 0, z: -1, hx: 0.7, hz: 0.48, r: 0 });
    if (run.opened.has(id)) (chest.getObjectByName('lid') as THREE.Object3D).rotation.x = -1.6;
    chest.name = 'chest';
  }
  if (room.kind === 'tea') {
    const tc = mrsTeacup(); tc.position.set(-3.6, 0, -4.2); s.world.add(tc); s.helpers.push(tc);
    s.room!.solids.push({ kind: 'circle', x: -3.6, z: -4.2, hx: 0, hz: 0, r: 1.0 });
    if (!run.opened.has(id)) later(s, 0.5, () => s.hud.say('teacup', 'Come in, dear! A warm cup of tea for you.', 3800));
  }
  if (!done) {
    if (room.kind === 'boss') startBoss(s, f.id === 'library' ? 'mop' : 'ticktock');
    else { s.wave = [...room.wave]; s.waveT = 0.7; }
  } else if ((room.kind === 'stairs' || room.kind === 'boss')) addStairs(s);
  s.hud.map(f, id, run.visited, run.cleared);
}

function topRoom(s: Session) {
  const run = s.run!;
  run.floorIndex = FLOORS.length;
  s.hud.map(null, 0, new Set(), new Set());
  setRoom(s, 'top', [], false, {});
  s.pos.set(0, 0, 3.8);
  s.vel.set(0, 0, 0);
  placeCamera(s, 0, true);
  const l = greatLantern();
  l.group.position.set(0, 0, -1.6);
  l.group.scale.setScalar(1.35);
  s.world.add(l.group);
  s.lantern = l;
  s.lanternT = -1;
  s.room!.solids.push({ kind: 'circle', x: 0, z: -1.6, hx: 0, hz: 0, r: 1.7 });
  s.room!.setOpen(false);
  // Stars and the sleeping town far below
  const sky = new THREE.Group();
  for (let i = 0; i < 60; i++) { const st = glowSprite('#FFF3C4', 0.5 + Math.random() * 0.5, 0.8); st.position.set((Math.random() - 0.5) * 60, -2 - Math.random() * 6, -12 - Math.random() * 20); sky.add(st); }
  s.world.add(sky); s.helpers.push(sky);
  s.hud.big('The Top!', '#F2C14E');
  later(s, 0.8, () => s.hud.say('shuffle', 'There it is! Walk up and give the Great Lantern your flame.', 4600));
}

function showHint(s: Session) {
  const run = s.run!;
  // The glowing path: always on Easy, and for everyone until they have reached floor 2
  if (!(s.ctx.assist || s.save.bestFloor <= 1) || !s.room) { s.room?.setHint(null); return; }
  const room = run.floor.rooms[run.roomId];
  if (room.kind === 'stairs' || room.kind === 'boss') { s.room.setHint(null); return; }
  s.room.setHint(pathToEnd(run.floor, run.roomId));
}

function go(s: Session, d: Dir) {
  const run = s.run!;
  const to = run.floor.rooms[run.roomId].doors[d];
  if (to === undefined) return;
  s.state = 'busy';
  s.hud.fade(true);
  sfx('whoosh');
  later(s, 0.28, () => { enterRoom(s, to, d); s.hud.fade(false); s.state = 'room'; });
}

function climb(s: Session) {
  const run = s.run!;
  s.state = 'busy';
  s.hud.fade(true);
  tune([0, 4, 7, 12], { step: 0.09, volume: 0.08 });
  later(s, 0.4, () => {
    if (run.floorIndex >= FLOORS.length - 1) topRoom(s); else enterFloor(s, run.floorIndex + 1);
    s.hud.fade(false); s.state = 'room';
  });
}

function clearRoom(s: Session) {
  const run = s.run!;
  const room = run.floor.rooms[run.roomId];
  if (run.cleared.has(room.id)) return;
  run.cleared.add(room.id);
  run.roomsCleared += 1;
  s.room!.setOpen(true);
  sfx('cheer');
  tune([0, 4, 7, 12], { step: 0.07, volume: 0.08 });
  s.hud.big('Clear!', '#F2C14E');
  if (run.floorIndex === 0) later(s, 1.4, () => s.hud.say('shuffle', room.kind === 'stairs' ? 'The stairs are here! Walk onto them to go up.' : 'The doors are open! Find the room with the stairs.', 3800));
  if (has(s, 'scarf') && s.hearts < s.maxHearts) s.hearts += 1;
  town.report({ game: 'tower', event: 'room_cleared', data: { floor: run.floorIndex + 1 } }, s.profile);
  commit();
  if (room.kind === 'stairs' || room.kind === 'boss') addStairs(s);
  showHint(s);
  s.hud.map(run.floor, run.roomId, run.visited, run.cleared);
  later(s, 0.9, () => offerPick(s, room.id));
}

function offerPick(s: Session, key: number) {
  const run = s.run!;
  const ids = offerCharms(run.seed, run.floorIndex * 100 + key, s.held);
  if (!ids.length || s.state === 'over') return;
  s.state = 'pick';
  s.hud.pick(ids, (id) => { takeCharm(s, id); if (s.state === 'pick') s.state = 'room'; });
}

function takeCharm(s: Session, id: CharmId) {
  s.held.push(id);
  const first = !s.save.found.includes(id);
  if (first) { s.save.found.push(id); town.report({ game: 'tower', event: 'charm_found', data: { charm: id } }, s.profile); }
  commit();
  if (id === 'tea') { s.maxHearts += 1; s.hearts = Math.min(s.maxHearts, s.hearts + 1); }
  if (id === 'socks') s.dashLeft = 2;
  if (id === 'jam') s.shield = true;
  s.hud.charms(s.held);
  s.hud.say('wick', charm(id).says, 2600);
  s.effects.push(sparkleBurst(s.stage.scene, s.pos.clone().setY(1.2), charm(id).colour));
  refreshCharmBits(s);
}

/** Friends that follow Wick: the firefly and the moths. */
function refreshCharmBits(s: Session) {
  s.wick.setBlue(has(s, 'blue'));
  const ensure = (name: string, on: boolean, make: () => THREE.Object3D) => {
    const old = s.stage.scene.getObjectByName(name);
    if (on && !old) { const o = make(); o.name = name; s.stage.scene.add(o); }
    if (!on && old) s.stage.scene.remove(old);
  };
  ensure('firefly', has(s, 'firefly'), () => { const g = new THREE.Group(); g.add(clone('ff', () => puffMesh(false, 0.6))); g.add(glowSprite('#E4FF8A', 1.4, 0.8)); return g; });
  ensure('moths', has(s, 'moths'), () => {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Group();
      const wing = new THREE.MeshStandardMaterial({ color: '#EDE6FF', emissive: '#B8A8F0', emissiveIntensity: 0.4, roughness: 0.6, side: THREE.DoubleSide });
      for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.2, 12), wing); w.position.x = sd * 0.16; w.rotation.x = -Math.PI / 2; w.name = 'wing'; m.add(w); }
      g.add(m);
    }
    return g;
  });
}

// ---------------------------------------------------------------- Wick

function hurtWick(s: Session, from: THREE.Vector3) {
  if (s.invuln > 0 || s.dashT > 0 || s.state !== 'room' || TEST.god) return;
  if (has(s, 'jelly')) for (const b of s.baddies) { const d = b.p.distanceTo(s.pos); if (d < 3.2) b.v.add(b.p.clone().sub(s.pos).setY(0).normalize().multiplyScalar(9)); }
  if (s.shield) {
    s.shield = false; s.invuln = 1.0; sfx('boing');
    s.effects.push(sparkleBurst(s.stage.scene, s.pos.clone().setY(0.8), '#E5484D'));
    return;
  }
  s.hearts -= 1;
  s.invuln = 1.3;
  sfx('bonk');
  const push = s.pos.clone().sub(from).setY(0);
  if (push.lengthSq() > 1e-4) s.vel.add(push.normalize().multiplyScalar(7));
  if (s.hearts <= 0) {
    if (has(s, 'secondwind') && !s.secondWind) {
      s.secondWind = true; s.hearts = 2; s.invuln = 2.2;
      s.hud.say('wick', 'Not yet! Whoosh, back alight!', 2600);
      s.effects.push(sparkleBurst(s.stage.scene, s.pos.clone().setY(1), '#FDF3E1'));
      sfx('sparkle');
      return;
    }
    puffOut(s);
  }
}

function firePuff(s: Session, dir: THREE.Vector3, speed = 12, small = false) {
  const big = has(s, 'bigpuff');
  const size = small ? 0.6 : big ? 1.5 : 1;
  const g = clone(`puff${has(s, 'blue')}${size}`, () => puffMesh(has(s, 'blue'), size));
  const p = s.pos.clone().addScaledVector(dir, 0.6); p.y = 0.9;
  g.position.copy(p);
  s.world.add(g);
  s.shots.push({
    g, p, v: dir.clone().multiplyScalar(speed), life: has(s, 'longpuff') ? 0.85 : 0.55,
    dmg: small ? 1 : 1 + s.save.upgrades.puff * 0.5 + (big ? 1 : 0), r: 0.3 * size + 0.15,
    pierce: has(s, 'blue'), bounces: has(s, 'bouncy') ? 2 : 0, hit: new Set(), mine: true,
  });
}

function aimFrom(s: Session, from: THREE.Vector3, facing: THREE.Vector3 | null, range: number, cone: number): THREE.Vector3 | null {
  let best: THREE.Vector3 | null = null, bestD = range;
  const targets: THREE.Vector3[] = s.baddies.filter((b) => b.spawn <= 0).map((b) => b.p);
  if (s.boss && s.boss.dying <= 0) targets.push(s.boss.p);
  for (const p of targets) {
    const d = p.distanceTo(from);
    if (d > bestD) continue;
    const to = p.clone().sub(from).setY(0).normalize();
    if (facing && to.dot(facing) < Math.cos(cone)) continue;
    best = to; bestD = d;
  }
  return best;
}

function updateWick(s: Session, dt: number) {
  if (s.run && s.state !== 'over') { climbT += dt; climbTimer?.set(climbT); }
  let mx = input.move.x, mz = -input.move.y;
  let puff = input.held('a'), dash = input.pressed('b'), power = input.pressed('c');
  if (TEST.autopilot) { const a = autopilot(s); mx = a.mx; mz = a.mz; puff = a.puff; dash = false; power = a.power; }
  const len = Math.hypot(mx, mz);
  const moving = len > 0.08;
  if (moving) s.face.set(mx / Math.max(len, 1e-6), 0, mz / Math.max(len, 1e-6));
  const speed = 5.4 + (has(s, 'boots') ? 1.3 : 0);
  s.dashCd -= dt;
  if (s.dashCd <= 0) s.dashLeft = has(s, 'socks') ? 2 : 1;
  if (dash && s.dashLeft > 0 && s.dashT <= 0) {
    s.dashLeft -= 1; s.dashCd = 0.7;
    s.dashT = 0.2 + s.save.upgrades.dash * 0.07;
    sfx('whoosh');
  }
  if (s.dashT > 0) {
    s.dashT -= dt;
    s.vel.copy(s.face).multiplyScalar(16);
    if (has(s, 'toasty') && Math.random() < dt * 40) {
      const g = clone('spark', () => puffMesh(false, 0.55)); g.position.copy(s.pos).setY(0.3); s.world.add(g);
      s.sparks.push({ g, p: s.pos.clone(), life: 1.1 });
    }
  } else {
    const want = new THREE.Vector3(mx, 0, mz).multiplyScalar(speed * Math.min(1, len));
    s.vel.lerp(want, Math.min(1, dt * 14));
  }
  s.pos.addScaledVector(s.vel, dt);
  const exit = s.room ? collideRoom(s.pos, WICK_R, s.room, (s.state === 'room' || s.state === 'camp') && (s.run ? s.run.cleared.has(s.run.roomId) : true)) : null;
  // Puffs
  s.puffCd -= dt;
  if (puff && s.puffCd <= 0 && s.state === 'room') {
    s.puffCd = has(s, 'quickpuff') ? 0.27 : 0.42;
    s.puffing = 1;
    let dir = s.face.clone();
    // Friendly aim: puffs curve to a baddie roughly in front (or anyone near when standing still)
    const aim = s.ctx.assist ? aimFrom(s, s.pos, moving ? s.face : null, 9, 0.9) : aimFrom(s, s.pos, s.face, 7, 0.35);
    if (aim) dir = aim;
    s.face.copy(dir);
    firePuff(s, dir);
    if (has(s, 'triple')) for (const a of [-0.3, 0.3]) firePuff(s, dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a));
    sfx('pop');
  }
  s.puffing = Math.max(0, s.puffing - dt * 5);
  // Charm powers
  const powerId = [...s.held].reverse().find((id) => charm(id).power) ?? null;
  s.powerCd -= dt;
  const powerMax = powerId === 'sleepy' ? 12 : 7;
  s.hud.power(powerId, powerId ? 1 - Math.max(0, s.powerCd) / powerMax : 0);
  if (power && powerId && s.powerCd <= 0 && s.state === 'room') {
    s.powerCd = powerMax;
    if (powerId === 'sleepy') {
      for (const b of s.baddies) b.sleep = 4;
      if (s.boss) s.boss.st = Math.max(s.boss.st, 2.5);
      s.hud.say('wick', 'Shh... night night!', 1800);
      tune([12, 7, 4, 0], { step: 0.18, type: 'sine', volume: 0.08 });
    } else {
      sfx('nitro');
      const ring = clone('burst', () => { const g = new THREE.Mesh(new THREE.TorusGeometry(1, 0.14, 8, 40), new THREE.MeshBasicMaterial({ color: '#FFB347', transparent: true })); g.rotation.x = -Math.PI / 2; return g; });
      ring.position.copy(s.pos).setY(0.5); s.world.add(ring);
      let k = 0;
      s.effects.push((d) => { k += d * 3; ring.scale.setScalar(1 + k * 4); ((ring as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 1 - k; if (k >= 1) { s.world.remove(ring); return false; } return true; });
      for (const b of [...s.baddies]) if (b.p.distanceTo(s.pos) < 5) hitBaddie(s, b, 3, b.p.clone().sub(s.pos));
      if (s.boss && s.boss.p.distanceTo(s.pos) < 5.5) hitBoss(s, 3);
    }
  }
  s.invuln = Math.max(0, s.invuln - dt);
  // Model
  s.wick.group.position.copy(s.pos);
  if (s.face.lengthSq() > 0.01) {
    const want = Math.atan2(s.face.x, s.face.z);
    let d = want - s.wick.group.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    s.wick.group.rotation.y += d * Math.min(1, dt * 14);
  }
  s.wick.group.visible = s.invuln <= 0 || Math.floor(s.t * 14) % 2 === 0;
  s.wick.update(dt, s.t, moving, s.puffing);
  s.light.position.set(s.pos.x, 3.2, s.pos.z + 0.8);
  return exit;
}

function puffOut(s: Session) {
  const run = s.run!;
  s.state = 'over';
  s.hearts = 0;
  sfx('oops');
  s.hud.say('shuffle', 'Puff! Off home to Cellar Camp. You keep every ember!', 4200);
  let k = 0;
  s.effects.push((dt) => {
    k += dt;
    s.wick.flame.scale.setScalar(Math.max(0.01, 1 - k * 2));
    s.wick.group.position.y = Math.max(0, k - 0.6) * 2.2;
    s.wick.group.rotation.y += dt * 2;
    return k < 2.6;
  });
  later(s, 2.4, () => endRun(s, false));
  void run;
}

function endRun(s: Session, won: boolean) {
  climbTimer?.dispose(); climbTimer = null;
  const run = s.run!;
  const floor = run.floorIndex + 1;
  const reached = won ? 4 : Math.min(3, floor);
  // Every climb earns a star; reaching the Library earns two, relighting the Lantern three
  const stars = won ? 3 : run.floorIndex >= 1 ? 2 : 1;
  const score = dailyScore(Math.min(3, floor), run.roomsCleared, run.embers, won);
  if (run.daily) {
    const today = todayKey();
    if (s.save.daily.date !== today) s.save.daily = { date: today, best: 0 };
    s.save.daily.best = Math.max(s.save.daily.best, score);
  }
  commit();
  town.report({ game: 'tower', event: 'run_finished', data: { floor: reached, rooms: run.roomsCleared, embers: run.embers, daily: run.daily, won } }, s.profile);
  const where = won ? 'Relit the Great Lantern' : `Reached ${FLOORS[Math.min(FLOORS.length - 1, run.floorIndex)].name}`;
  const result: GameResult = {
    stars,
    coins: Math.min(90, 5 + run.roomsCleared * 2 + run.floorIndex * 8 + run.bossesBeaten * 10 + (won ? 25 : 0)),
    headline: won ? 'The Great Lantern is lit!' : run.floorIndex > 0 ? 'What a climb!' : 'Brave little flame!',
    score: run.daily
      ? { board: 'daily', value: score, lowerIsBetter: false, label: `Daily Tower: ${score}` }
      : { board: 'highest-floor', value: reached, lowerIsBetter: false, label: where },
  };
  s.ctx.finish(result, {
    continueLabel: 'Cellar Camp',
    onContinue: () => toCamp(s),
    onAgain: () => { toCamp(s, true); newRun(s, run.daily); s.state = 'room'; },
  });
}

// ---------------------------------------------------------------- baddies

function spawnBaddie(s: Session, kind: BaddieKind, at?: THREE.Vector3, small = false) {
  const st = STATS[kind];
  const p = at?.clone() ?? new THREE.Vector3();
  if (!at) {
    for (let i = 0; i < 30; i++) {
      p.set((Math.random() - 0.5) * (ROOM.hw * 2 - 3), 0, (Math.random() - 0.5) * (ROOM.hd * 2 - 3));
      if (kind === 'cuckoo') p.z = -ROOM.hd + 1.4 + Math.random() * 2;
      if (p.distanceTo(s.pos) > 4.5 && !blocked(p.x, p.z, s.room!).hit) break;
    }
  }
  const model = baddie(kind, small);
  model.group.position.copy(p);
  model.group.scale.setScalar(0.01);
  s.world.add(model.group);
  const b: Baddie = {
    kind, model, p, v: new THREE.Vector3(), hp: small ? 1 : st.hp, r: (small ? 0.7 : 1) * st.r * BAD_SCALE, y: st.y,
    t: 1 + Math.random() * 1.5, state: 0, dir: new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5).normalize(),
    sleep: 0, spawn: 0.6, flash: 0, small, seed: Math.random() * 10, mothCd: 0, toastCd: 0,
  };
  s.baddies.push(b);
  s.effects.push(sparkleBurst(s.stage.scene, p.clone().setY(0.5), '#E8DCC8'));
  return b;
}

function enemyShot(s: Session, kind: 'bubble' | 'feather' | 'ink', from: THREE.Vector3, dir: THREE.Vector3, speed: number) {
  const g = kind === 'feather' ? clone('feather', featherMesh) : clone(`bubble${kind}`, () => bubbleMesh(kind === 'ink' ? '#6C4A8C' : '#BFE6FF', 0.28));
  const p = from.clone(); p.y = 0.8;
  g.position.copy(p);
  g.rotation.y = Math.atan2(dir.x, dir.z);
  s.world.add(g);
  s.shots.push({ g, p, v: dir.clone().setY(0).normalize().multiplyScalar(speed * speedK(s)), life: 4, dmg: 1, r: 0.3, pierce: false, bounces: 0, hit: new Set(), mine: false });
}

function hitBaddie(s: Session, b: Baddie, dmg: number, push: THREE.Vector3) {
  if (b.spawn > 0 || b.hp <= 0) return;
  b.hp -= dmg;
  b.flash = 0.15;
  if (push.lengthSq() > 1e-4) b.v.add(push.setY(0).normalize().multiplyScalar(4));
  sfx('bonk');
  if (b.hp > 0) return;
  // Not hurt, just tuckered out: a happy sparkle and off they go
  s.baddies.splice(s.baddies.indexOf(b), 1);
  sfx('sparkle');
  s.effects.push(sparkleBurst(s.stage.scene, b.p.clone().setY(0.6), '#FFE27A'));
  const g = b.model.group;
  let k = 0;
  s.effects.push((dt) => { k += dt * 2.5; g.scale.setScalar(Math.max(0.01, (b.small ? 0.7 : 1) * BAD_SCALE * (1 - k))); g.rotation.y += dt * 12; g.position.y += dt * 1.5; if (k >= 1) { s.world.remove(g); return false; } return true; });
  const n = (b.small ? 0 : 1) + (Math.random() < 0.45 ? 1 : 0) + (has(s, 'penny') ? 1 : 0);
  for (let i = 0; i < n; i++) dropPickup(s, 'ember', b.p);
  if (Math.random() < (s.ctx.assist ? 0.12 : 0.07 / s.ctx.tune.pace) && s.hearts < s.maxHearts) dropPickup(s, 'heart', b.p);
  if (b.kind === 'ink' && !b.small) for (const sd of [-1, 1]) { const c = spawnBaddie(s, 'ink', b.p.clone().add(new THREE.Vector3(sd * 0.6, 0, 0)), true); c.spawn = 0.2; }
}

function dropPickup(s: Session, kind: 'ember' | 'heart', at: THREE.Vector3) {
  const g = kind === 'ember' ? clone('ember', emberMesh) : clone('heart', heartMesh);
  const p = at.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 0, (Math.random() - 0.5) * 1.2));
  collideRoom(p, 0.2, s.room!, false);
  g.position.copy(p);
  s.world.add(g);
  s.pickups.push({ g, p, kind, t: 0, vy: 3 + Math.random() * 2, y: 0.4 });
}

function updateBaddies(s: Session, dt: number) {
  const k = speedK(s);
  const toWick = new THREE.Vector3();
  for (const b of [...s.baddies]) {
    b.t -= dt; b.flash = Math.max(0, b.flash - dt); b.mothCd -= dt; b.toastCd -= dt;
    if (b.spawn > 0) {
      b.spawn -= dt;
      b.model.group.scale.setScalar((b.small ? 0.7 : 1) * BAD_SCALE * Math.min(1, 1 - b.spawn / 0.6 + 0.02));
      continue;
    }
    toWick.copy(s.pos).sub(b.p).setY(0);
    const dist = toWick.length();
    toWick.normalize();
    let want = new THREE.Vector3();
    const sp = STATS[b.kind].speed * k;
    if (b.sleep > 0) {
      b.sleep -= dt;
    } else switch (b.kind) {
      case 'bunny': {
        const wob = Math.sin(s.t * 2.2 + b.seed) * 0.7;
        want.copy(toWick).applyAxisAngle(new THREE.Vector3(0, 1, 0), wob).multiplyScalar(sp);
        break;
      }
      case 'pot':
        if (dist > 3) want.copy(toWick).multiplyScalar(sp);
        if (b.t <= 0) { b.t = 2.8; enemyShot(s, 'bubble', b.p, toWick, 4.2); sfx('gloop'); }
        break;
      case 'sock':
        if (b.state === 0) { want.copy(toWick).multiplyScalar(sp); if (b.t <= 0) { b.state = 1; b.t = 0.45; b.dir.copy(toWick); } }
        else { want.copy(b.dir).multiplyScalar(7 * k); if (b.t <= 0) { b.state = 0; b.t = 1.4 + Math.random(); } }
        break;
      case 'book': {
        if (b.state === 0) {
          const side = new THREE.Vector3(-toWick.z, 0, toWick.x);
          want.copy(side).multiplyScalar(sp).addScaledVector(toWick, (dist - 3.5) * 0.8);
          if (b.t <= 0) { b.state = 1; b.t = 0.6; b.dir.copy(toWick); }
        } else { want.copy(b.dir).multiplyScalar(6.5 * k); if (b.t <= 0) { b.state = 0; b.t = 2.6 + Math.random(); } }
        break;
      }
      case 'ink':
        want.copy(toWick).multiplyScalar(sp * (b.small ? 1.5 : 1));
        if (!b.small && b.t <= 0) { b.t = 3.4; enemyShot(s, 'ink', b.p, toWick, 3.6); }
        break;
      case 'gear':
        want.copy(b.dir).multiplyScalar(sp);
        break;
      case 'cuckoo':
        if (b.t <= 0) {
          b.t = 3.2;
          for (const a of [-0.35, 0, 0.35]) enemyShot(s, 'feather', b.p, toWick.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a), 4.6);
          sfx('beep');
        }
        want.set(Math.sin(s.t * 0.7 + b.seed), 0, 0).multiplyScalar(sp);
        break;
      case 'windup':
        if (b.state === 0) { b.model.group.rotation.y += dt * 10; if (b.t <= 0) { b.state = 1; b.t = 1.1; b.dir.copy(toWick); sfx('spin'); } }
        else { want.copy(b.dir).multiplyScalar(6.5 * k); if (b.t <= 0) { b.state = 0; b.t = 1.2; } }
        break;
    }
    b.v.lerp(want, Math.min(1, dt * 6));
    const before = b.p.clone();
    b.p.addScaledVector(b.v, dt);
    collideRoom(b.p, b.r, s.room!, false);
    // Gears and charging toys bounce off walls and furniture
    if (b.kind === 'gear' || ((b.kind === 'windup' || b.kind === 'sock') && b.state === 1)) {
      const moved = b.p.clone().sub(before);
      const expect = b.v.clone().multiplyScalar(dt);
      if (Math.abs(moved.x - expect.x) > 1e-3) b.dir.x = -b.dir.x;
      if (Math.abs(moved.z - expect.z) > 1e-3) b.dir.z = -b.dir.z;
    }
    // Baddies don't stack up on each other
    for (const o of s.baddies) {
      if (o === b) continue;
      const dx = b.p.x - o.p.x, dz = b.p.z - o.p.z, d = Math.hypot(dx, dz), min = b.r + o.r;
      if (d < min && d > 1e-4) { b.p.x += (dx / d) * (min - d) * 0.5; b.p.z += (dz / d) * (min - d) * 0.5; }
    }
    const g = b.model.group;
    g.position.set(b.p.x, b.y + (b.y > 0 ? Math.sin(s.t * 3 + b.seed) * 0.15 : 0), b.p.z);
    if (b.kind !== 'windup' || b.state === 1) {
      const face = b.v.lengthSq() > 0.05 ? Math.atan2(b.v.x, b.v.z) : Math.atan2(toWick.x, toWick.z);
      let d = face - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      g.rotation.y += d * Math.min(1, dt * 8);
    }
    const sc = (b.small ? 0.7 : 1) * BAD_SCALE * (1 + b.flash * 2);
    g.scale.setScalar(sc);
    b.model.update(dt, s.t, b.sleep > 0 ? 0 : b.v.length());
    if (b.sleep > 0) g.rotation.z = Math.sin(s.t * 2) * 0.1;
    // Bumping into Wick
    if (b.sleep <= 0 && b.p.distanceTo(s.pos) < b.r + WICK_R) hurtWick(s, b.p);
  }
}

// ---------------------------------------------------------------- bosses

function startBoss(s: Session, kind: 'mop' | 'ticktock') {
  const model = kind === 'mop' ? bigMop() : tickTock();
  const max = Math.round((kind === 'mop' ? (s.ctx.assist ? 22 : 30) : (s.ctx.assist ? 28 : 38)) * (s.ctx.assist ? 1 : s.ctx.tune.pace));
  const p = new THREE.Vector3(0, 0, kind === 'mop' ? -2 : -3.9);
  model.group.position.copy(p);
  model.group.scale.setScalar(kind === 'mop' ? 0.85 : 0.72);
  model.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  s.world.add(model.group);
  s.boss = { kind, model, p, v: new THREE.Vector3(), hp: max, max, r: kind === 'mop' ? 1.25 : 1.35, state: 'intro', st: 2.4, t: 0, summoned: false, flash: 0, dying: 0 };
  s.hud.boss(kind === 'mop' ? 'mop' : 'ticktock', 1);
  s.hud.say(kind === 'mop' ? 'mop' : 'ticktock', kind === 'mop' ? 'Who is making a MESS in my tower? Out, out!' : 'Tick... tock... You are LATE, little candle!', 3800);
  sfx(kind === 'mop' ? 'gloop' : 'gear');
}

function hitBoss(s: Session, dmg: number) {
  const b = s.boss;
  if (!b || b.dying > 0 || b.state === 'intro') return;
  b.hp -= dmg;
  b.flash = 0.15;
  sfx('bonk');
  s.hud.boss(b.kind === 'mop' ? 'mop' : 'ticktock', b.hp / b.max);
  if (b.hp > 0) return;
  b.dying = 2.2;
  s.baddies.forEach((x) => { x.hp = 0; s.world.remove(x.model.group); });
  s.baddies = [];
  for (const sh of s.shots.filter((x) => !x.mine)) s.world.remove(sh.g);
  s.shots = s.shots.filter((x) => x.mine);
  sfx('cheer');
  s.hud.say(b.kind === 'mop' ? 'mop' : 'ticktock', b.kind === 'mop' ? 'Oh! I only wanted it all tidy. Sorry, Wick. Up you go!' : 'Ding! You are right on time after all. Go on up, little flame!', 4600);
  for (let i = 0; i < 12; i++) dropPickup(s, 'ember', b.p);
  const id = b.kind === 'mop' ? 'big_mop' : 'tick_tock';
  s.run!.bossesBeaten += 1;
  if (!s.run!.daily) addScore({ game: 'tower', board: `${id}-time`, value: Math.round(climbT * 10) / 10, lowerIsBetter: true, assist: s.ctx.assist }, s.profile);
  if (!s.save.bosses.includes(id)) { s.save.bosses.push(id); town.report({ game: 'tower', event: 'boss_beaten', data: { boss: id } }, s.profile); }
  commit();
}

function updateBoss(s: Session, dt: number) {
  const b = s.boss;
  if (!b) return;
  const k = speedK(s);
  b.t += dt; b.st -= dt; b.flash = Math.max(0, b.flash - dt);
  const g = b.model.group;
  const toWick = s.pos.clone().sub(b.p).setY(0);
  const dist = toWick.length();
  toWick.normalize();
  if (b.dying > 0) {
    b.dying -= dt;
    g.rotation.y += dt * 6 * (1 - b.dying / 2.2);
    const sc = (b.kind === 'mop' ? 0.85 : 0.72) * Math.max(0.01, b.dying / 2.2);
    g.scale.setScalar(sc);
    if (Math.random() < dt * 8) s.effects.push(sparkleBurst(s.stage.scene, b.p.clone().setY(1 + Math.random() * 2), '#FFE27A'));
    if (b.dying <= 0) { s.world.remove(g); s.boss = null; s.hud.boss(null, 0); clearRoom(s); }
    return;
  }
  const angry = b.hp < b.max * 0.5;
  if (angry && !b.summoned) {
    b.summoned = true;
    for (let i = 0; i < 2; i++) spawnBaddie(s, b.kind === 'mop' ? 'bunny' : 'gear');
    s.hud.say(b.kind === 'mop' ? 'mop' : 'ticktock', b.kind === 'mop' ? 'Dust bunnies! Help me tidy!' : 'Gear bugs! Wind up!', 2600);
  }
  if (b.kind === 'mop') {
    let want = new THREE.Vector3();
    switch (b.state) {
      case 'intro': if (b.st <= 0) { b.state = 'walk'; b.st = 2.4; } break;
      case 'walk':
        want = toWick.clone().multiplyScalar(1.7 * k);
        if (b.st <= 0) { b.state = 'spin'; b.st = 1.5; b.v.copy(toWick).multiplyScalar(7 * k); sfx('spin'); }
        break;
      case 'spin': {
        want = b.v.clone().normalize().multiplyScalar(7 * k);
        g.rotation.y += dt * 14;
        if (b.st <= 0) { b.state = 'bubbles'; b.st = 1.2; }
        break;
      }
      case 'bubbles':
        if (b.st < 0.9 && b.st + dt >= 0.9) {
          const n = angry ? 12 : 9;
          for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + b.t; enemyShot(s, 'bubble', b.p, new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), 3.4); }
          sfx('gloop');
        }
        if (b.st <= 0) { b.state = 'walk'; b.st = angry ? 1.6 : 2.4; }
        break;
    }
    const before = b.p.clone();
    if (b.state !== 'spin') b.v.lerp(want, Math.min(1, dt * 4)); else b.v.copy(want);
    b.p.addScaledVector(b.v, dt);
    collideRoom(b.p, b.r, s.room!, false);
    if (b.state === 'spin') {
      const moved = b.p.clone().sub(before), exp = b.v.clone().multiplyScalar(dt);
      if (Math.abs(moved.x - exp.x) > 1e-3) b.v.x = -b.v.x;
      if (Math.abs(moved.z - exp.z) > 1e-3) b.v.z = -b.v.z;
    } else {
      const face = Math.atan2(toWick.x, toWick.z);
      let d = face - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      g.rotation.y += d * Math.min(1, dt * 4);
    }
    b.model.update(dt, s.t, b.state === 'spin' ? 1 : angry ? 0.6 : 0.2);
  } else {
    // Tick-Tock waddles side to side along the back wall
    const x = Math.sin(b.t * 0.45) * 5.6;
    b.p.x += (x - b.p.x) * Math.min(1, dt * 2);
    g.rotation.y = Math.sin(b.t * 1.2) * 0.12;
    b.model.pendulum!.rotation.z = Math.sin(b.t * 3) * 0.45;
    const door = b.model.door!;
    switch (b.state) {
      case 'intro': if (b.st <= 0) { b.state = 'tick'; b.st = 2; } break;
      case 'tick':
        door.rotation.y += (0 - door.rotation.y) * Math.min(1, dt * 6);
        if (b.st <= 0) { b.state = Math.random() < 0.5 ? 'feathers' : 'bong'; b.st = 1.4; }
        break;
      case 'feathers':
        door.rotation.y += (-1.9 - door.rotation.y) * Math.min(1, dt * 6);
        if (b.st < 0.8 && b.st + dt >= 0.8) {
          const n = angry ? 7 : 5;
          for (let i = 0; i < n; i++) enemyShot(s, 'feather', b.p.clone().add(new THREE.Vector3(0, 0, 1)), toWick.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), (i - (n - 1) / 2) * 0.22), 4.8);
          sfx('beep');
        }
        if (b.st <= 0) { b.state = 'tick'; b.st = angry ? 1.3 : 2; }
        break;
      case 'bong':
        g.scale.setScalar(0.72 * (1 + Math.max(0, Math.sin(b.st * 10)) * 0.04));
        if (b.st < 0.7 && b.st + dt >= 0.7) {
          const n = angry ? 14 : 11;
          for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI + 0.05 + (b.t % 1) * 0.2; enemyShot(s, 'bubble', b.p.clone().add(new THREE.Vector3(0, 0, 1)), new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), 3.0); }
          sfx('gear');
        }
        if (b.st <= 0) { b.state = 'tick'; b.st = angry ? 1.3 : 2; g.scale.setScalar(0.72); }
        break;
    }
    collideRoom(b.p, b.r, s.room!, false);
    b.model.update(dt, s.t, angry ? 1 : 0);
  }
  g.position.set(b.p.x, 0, b.p.z);
  if (b.flash > 0) g.position.y = b.flash * 1.2;
  if (b.state !== 'intro' && dist < b.r + WICK_R) hurtWick(s, b.p);
}

// ---------------------------------------------------------------- shots, pickups, helpers

function updateShots(s: Session, dt: number) {
  for (const x of [...s.shots]) {
    x.life -= dt;
    x.p.addScaledVector(x.v, dt);
    x.g.position.copy(x.p);
    if (!x.mine) x.g.rotation.y += dt * 3;
    let dead = x.life <= 0;
    const bl = blocked(x.p.x, x.p.z, s.room!);
    if (bl.hit) {
      if (x.mine && x.bounces > 0) {
        x.bounces -= 1;
        if (bl.nx) x.v.x = Math.abs(x.v.x) * Math.sign(bl.nx);
        if (bl.nz) x.v.z = Math.abs(x.v.z) * Math.sign(bl.nz);
        x.life += 0.25;
      } else dead = true;
    }
    if (!dead && x.mine) {
      for (const b of [...s.baddies]) {
        if (b.spawn > 0 || x.hit.has(b)) continue;
        if (Math.hypot(b.p.x - x.p.x, b.p.z - x.p.z) < b.r + x.r) {
          hitBaddie(s, b, x.dmg, x.v.clone());
          x.hit.add(b);
          if (!x.pierce) { dead = true; break; }
        }
      }
      const bo = s.boss;
      if (!dead && bo && !x.hit.has(bo) && Math.hypot(bo.p.x - x.p.x, bo.p.z - x.p.z) < bo.r + x.r) {
        hitBoss(s, x.dmg); x.hit.add(bo);
        if (!x.pierce) dead = true;
      }
    } else if (!dead && Math.hypot(s.pos.x - x.p.x, s.pos.z - x.p.z) < WICK_R + x.r) {
      if (s.dashT <= 0 && s.invuln <= 0) { hurtWick(s, x.p); dead = true; }
    }
    if (dead) {
      s.world.remove(x.g);
      s.shots.splice(s.shots.indexOf(x), 1);
    }
  }
  // Toasty sparks
  for (const sp of [...s.sparks]) {
    sp.life -= dt;
    sp.g.scale.setScalar(Math.max(0.01, sp.life));
    for (const b of [...s.baddies]) if (b.toastCd <= 0 && b.p.distanceTo(sp.p) < b.r + 0.4) { b.toastCd = 0.5; hitBaddie(s, b, 1, b.p.clone().sub(sp.p)); }
    if (sp.life <= 0) { s.world.remove(sp.g); s.sparks.splice(s.sparks.indexOf(sp), 1); }
  }
}

function updatePickups(s: Session, dt: number) {
  const pull = has(s, 'magnet') ? 6 : 1.8;
  for (const p of [...s.pickups]) {
    p.t += dt;
    p.vy -= 14 * dt; p.y += p.vy * dt;
    if (p.y < 0.4) { p.y = 0.4; p.vy = Math.abs(p.vy) * 0.35; }
    const d = Math.hypot(s.pos.x - p.p.x, s.pos.z - p.p.z);
    if (p.t > 0.4 && d < pull && (p.kind === 'ember' || s.hearts < s.maxHearts)) {
      p.p.x += ((s.pos.x - p.p.x) / d) * dt * 9; p.p.z += ((s.pos.z - p.p.z) / d) * dt * 9;
    }
    p.g.position.set(p.p.x, p.y + Math.sin(p.t * 4) * 0.06, p.p.z);
    p.g.rotation.y += dt * 3;
    if (p.t > 0.3 && d < WICK_R + 0.35) {
      if (p.kind === 'heart') { if (s.hearts >= s.maxHearts) continue; s.hearts += 1; sfx('sparkle'); }
      else { s.save.embers += 1; if (s.run) s.run.embers += 1; sfx('coin'); }
      s.world.remove(p.g);
      s.pickups.splice(s.pickups.indexOf(p), 1);
    }
  }
}

function updateHelpers(s: Session, dt: number) {
  const ff = s.stage.scene.getObjectByName('firefly');
  if (ff) {
    const a = s.t * 2.2;
    ff.position.set(s.pos.x + Math.cos(a) * 1.3, 1.6 + Math.sin(s.t * 5) * 0.15, s.pos.z + Math.sin(a) * 1.3);
    const ud = ff.userData as { cd?: number };
    ud.cd = (ud.cd ?? 1.4) - dt;
    if (ud.cd <= 0 && s.state === 'room') {
      const aim = aimFrom(s, ff.position.clone().setY(0), null, 8, Math.PI);
      if (aim) {
        ud.cd = 1.4;
        const keep = s.pos.clone();
        s.pos.set(ff.position.x, 0, ff.position.z);
        firePuff(s, aim, 10, true);
        s.pos.copy(keep);
      }
    }
  }
  const moths = s.stage.scene.getObjectByName('moths');
  if (moths) {
    moths.children.forEach((m, i) => {
      const a = s.t * 3 + (i / 3) * Math.PI * 2;
      m.position.set(s.pos.x + Math.cos(a) * 1.6, 0.9 + Math.sin(s.t * 6 + i) * 0.15, s.pos.z + Math.sin(a) * 1.6);
      m.rotation.y = -a;
      m.children.forEach((w, j) => (w.rotation.z = (j ? 1 : -1) * Math.sin(s.t * 20) * 0.6));
      if (s.state !== 'room') return;
      for (const b of [...s.baddies]) if (b.mothCd <= 0 && Math.hypot(b.p.x - m.position.x, b.p.z - m.position.z) < b.r + 0.3) { b.mothCd = 0.7; hitBaddie(s, b, 1, b.p.clone().sub(s.pos)); }
      if (s.boss && Math.hypot(s.boss.p.x - m.position.x, s.boss.p.z - m.position.z) < s.boss.r + 0.3 && (moths.userData.bossCd ?? 0) <= 0) { moths.userData.bossCd = 0.7; hitBoss(s, 1); }
    });
    moths.userData.bossCd = (moths.userData.bossCd ?? 0) - dt;
  }
}

// ---------------------------------------------------------------- room logic each frame

function updateRoom(s: Session, dt: number, exit: Dir | null) {
  const run = s.run!;
  const room = run.floor.rooms[run.roomId];
  // Waves arrive a few at a time
  if (s.wave.length) {
    s.waveT -= dt;
    const alive = s.baddies.length;
    if (s.waveT <= 0 && alive < 4) { spawnBaddie(s, s.wave.shift()!); s.waveT = 0.45; }
  } else if (!run.cleared.has(room.id) && !s.boss && s.baddies.length === 0 && room.kind !== 'boss') clearRoom(s);
  // Treasure chest
  if (room.kind === 'treasure' && !run.opened.has(room.id) && Math.hypot(s.pos.x, s.pos.z + 1) < 1.6) {
    run.opened.add(room.id);
    const lid = s.world.getObjectByName('chest')?.getObjectByName('lid');
    let k = 0;
    if (lid) s.effects.push((d) => { k += d * 3; lid.rotation.x = -1.6 * Math.min(1, k); return k < 1; });
    sfx('rescue');
    for (let i = 0; i < 8; i++) dropPickup(s, 'ember', new THREE.Vector3(0, 0, 0.2));
    later(s, 0.6, () => offerPick(s, 50 + room.id));
  }
  // Mrs Teacup's tea
  if (room.kind === 'tea' && !run.opened.has(room.id) && Math.hypot(s.pos.x + 3.6, s.pos.z + 4.2) < 2.2) {
    run.opened.add(room.id);
    s.hearts = s.maxHearts;
    sfx('sparkle');
    s.hud.say('teacup', 'There we are. All warm and bright again!', 3200);
    s.effects.push(sparkleBurst(s.stage.scene, s.pos.clone().setY(1), '#9ED0F0'));
  }
  // Stairs
  if (s.stairs && s.stairs.scale.x > 0.9 && Math.hypot(s.pos.x, s.pos.z + 1.6) < 1.5) climb(s);
  if (exit) go(s, exit);
}

function updateTop(s: Session, dt: number) {
  const l = s.lantern;
  if (!l) return;
  if (s.lanternT < 0 && Math.hypot(s.pos.x, s.pos.z + 1.6) < 2.7) {
    s.lanternT = 0;
    s.state = 'over';
    const run = s.run!;
    run.lantern = true;
    climbTimer?.stop(climbT);
    if (!run.daily) addScore({ game: 'tower', board: 'climb-time', value: Math.round(climbT * 10) / 10, lowerIsBetter: true, assist: s.ctx.assist }, s.profile);
    s.save.lanternLit = true;
    commit();
    town.report({ game: 'tower', event: 'great_lantern_lit' }, s.profile);
    tune([0, 4, 7, 12, 16, 19, 24, 28], { step: 0.12, volume: 0.1 });
    s.hud.say('shuffle', 'You did it! The Great Lantern shines over the whole town!', 5200);
    later(s, 4.2, () => endRun(s, true));
  }
  if (s.lanternT >= 0) {
    s.lanternT += dt;
    l.light(Math.min(1, s.lanternT / 2));
    if (Math.random() < dt * 6) s.effects.push(sparkleBurst(s.stage.scene, new THREE.Vector3((Math.random() - 0.5) * 6, 2 + Math.random() * 3, -1.6 + (Math.random() - 0.5) * 3), '#FFE27A'));
  }
}

// ---------------------------------------------------------------- Cellar Camp

function toCamp(s: Session, quiet = false) {
  climbTimer?.dispose(); climbTimer = null;
  document.querySelectorAll('.tower-pick, .tower-shop').forEach((x) => x.remove());
  s.run = null;
  s.held = [];
  refreshCharmBits(s);
  s.state = 'camp';
  s.wick.flame.scale.setScalar(1);
  s.wick.group.rotation.set(0, 0, 0);
  s.wick.setHat(s.save.hat);
  s.hud.showRunBits(false);
  s.hud.power(null, 0);
  s.hud.embers(s.save.embers);
  setRoom(s, 'camp', [['rug', 0, 1], ['barrel', -8.3, 4.9], ['sack', 8.2, 4.9], ['crate', 7.9, -5.1], ['jar', -8.4, -2.4]], false, { n: true, e: true });
  s.room!.setOpen(true);
  s.pos.set(0, 0, 3.4);
  s.vel.set(0, 0, 0);
  s.face.set(0, 0, -1);
  placeCamera(s, 0, true);
  const add = (id: 'teacup' | 'bramble' | 'book', g: THREE.Object3D, x: number, z: number, r: number) => {
    g.position.set(x, 0, z); s.world.add(g);
    s.room!.solids.push({ kind: 'circle', x, z, hx: 0, hz: 0, r });
    s.friends.push({ id, at: new THREE.Vector3(x, 0, z), armed: true, g });
  };
  const tc = mrsTeacup(); tc.scale.setScalar(1.25); add('teacup', tc, -5.4, -3.6, 1.1);
  const kettle = prop('kettle', 'camp'); kettle.position.set(-7.8, 0, -4.6); s.world.add(kettle); s.helpers.push(kettle);
  s.room!.solids.push({ kind: 'box', x: -7.8, z: -4.6, hx: 0.75, hz: 0.55, r: 0 });
  const br = bramble(); br.scale.setScalar(1.3); add('bramble', br, 5.2, -3.4, 0.7);
  const anvil = prop('anvil', 'camp'); anvil.position.set(6.8, 0, -3.8); s.world.add(anvil); s.helpers.push(anvil);
  s.room!.solids.push({ kind: 'box', x: 6.8, z: -3.8, hx: 0.65, hz: 0.3, r: 0 });
  const book = new THREE.Group();
  book.add(prop('pedestal', 'camp'));
  const bk = prop('books', 'camp'); bk.position.y = 0.9; bk.scale.set(1, 0.5, 1); book.add(bk);
  const bg = glowSprite('#F2C14E', 2, 0.45); bg.position.y = 1.4; book.add(bg);
  add('book', book, -5.6, 3.0, 0.75);
  const sh = shuffle(); sh.position.set(2.4, 1.7, -4.4); s.world.add(sh); s.helpers.push(sh);
  sh.name = 'shuffle';
  // Signs over the two ways out: a flame for the climb, a gold sun for the Daily Tower
  const climbSign = glowSprite('#FFB347', 3, 0.7); climbSign.position.set(0, 3.9, -ROOM.hd - 0.3); s.world.add(climbSign); s.helpers.push(climbSign);
  // The way to climb, shown on the floor: glowing dots and a bouncing arrow to the top door
  const guide = new THREE.Group(); guide.name = 'campGuide';
  const dotMat = new THREE.MeshBasicMaterial({ color: '#FFC861', transparent: true, opacity: 0.9 });
  for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.26, 18), dotMat.clone()); d.rotation.x = -Math.PI / 2; d.position.set(0, 0.04, 1.6 - i * 1.3); d.name = 'dot'; guide.add(d); }
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 4), new THREE.MeshStandardMaterial({ color: '#FFC93C', emissive: '#F2A23E', emissiveIntensity: 0.9 }));
  arrow.rotation.x = -Math.PI / 2; arrow.position.set(0, 0.7, -ROOM.hd + 1.3); arrow.name = 'arrow'; guide.add(arrow);
  s.world.add(guide); s.helpers.push(guide);
  (s as Session & { campAt?: number; campNag?: number }).campAt = s.t;
  (s as Session & { campAt?: number; campNag?: number }).campNag = 0;
  const daily = new THREE.Group();
  const sun = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.15, 20), new THREE.MeshStandardMaterial({ color: '#FFC93C', emissive: '#F2A23E', emissiveIntensity: 0.8 }));
  sun.rotation.z = Math.PI / 2; daily.add(sun);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const r = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 6), sun.material); r.position.set(0, Math.sin(a) * 0.85, Math.cos(a) * 0.85); r.rotation.x = a; daily.add(r); }
  daily.add(glowSprite('#FFD27A', 3, 0.5));
  daily.position.set(ROOM.hw - 0.6, 2.6, 0); daily.name = 'dailySun';
  s.world.add(daily); s.helpers.push(daily);
  s.hud.map(null, 0, new Set(), new Set());
  if (!quiet) {
    if (!s.save.introSeen) {
      s.save.introSeen = true; commit();
      later(s, 0.6, () => s.hud.say('shuffle', 'Hello, Wick! The Great Lantern went out. Climb up and relight it!', 4800));
      later(s, 5.6, () => s.hud.say('shuffle', 'Go through the top door to climb. The sunny door is the Daily Tower!', 4800));
    } else later(s, 0.5, () => s.hud.say('shuffle', s.save.lanternLit ? 'The Lantern shines! Fancy another climb? Walk through the top door.' : 'Ready to climb, little flame? Walk through the top door!', 3400));
  }
}

function updateCamp(s: Session, exit: Dir | null) {
  const sun = s.world.getObjectByName('dailySun');
  if (sun) sun.rotation.x = s.t * 0.8;
  const guide = s.world.getObjectByName('campGuide');
  if (guide) {
    // Dots light up one after another towards the door, and the arrow bobs
    guide.children.forEach((c, i) => {
      if (c.name === 'dot') ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.6 * Math.max(0, Math.sin(s.t * 3 - i * 0.7));
      else c.position.z = -ROOM.hd + 1.3 - Math.abs(Math.sin(s.t * 3)) * 0.4;
    });
    // Not climbed yet? Shuffle says where to go, now and then (never while a shop is open)
    const c = s as Session & { campAt?: number; campNag?: number };
    const waited = s.t - (c.campAt ?? s.t);
    if (s.state === 'camp' && waited > 12 + (c.campNag ?? 0) * 20 && !document.querySelector('.tower-shop')) {
      c.campNag = (c.campNag ?? 0) + 1;
      s.hud.say('shuffle', c.campNag % 2 ? 'Follow the glowing dots! Walk through the top door to climb the tower.' : 'The sunny door on the right is the Daily Tower. The top door is the big climb!', 4600);
    }
  }
  const sh = s.world.getObjectByName('shuffle');
  if (sh) { sh.position.y = 1.7 + Math.sin(s.t * 2) * 0.15; sh.rotation.y = Math.sin(s.t * 0.8) * 0.4; }
  for (const f of s.friends) {
    const d = Math.hypot(s.pos.x - f.at.x, s.pos.z - f.at.z);
    if (f.id === 'teacup') { f.g.children.filter((c) => c.name === 'steam').forEach((st, i) => { st.position.y = 1.4 + ((s.t * 0.5 + i * 0.5) % 1) * 0.8; }); }
    if (f.id === 'bramble') { const hm = f.g.getObjectByName('hammer'); if (hm) hm.rotation.z = Math.max(0, Math.sin(s.t * 3)) * -1.2; }
    if (d > 2.6) f.armed = true;
    if (f.armed && d < 2.0 && s.state === 'camp' && !document.querySelector('.tower-shop')) {
      f.armed = false;
      if (f.id === 'teacup') shopPanel(s);
      else if (f.id === 'bramble') anvilPanel(s);
      else bookPanel(s);
    }
  }
  if (exit === 'n') { s.state = 'busy'; s.hud.fade(true); later(s, 0.3, () => { newRun(s, false); s.hud.fade(false); s.state = 'room'; }); }
  if (exit === 'e') { s.state = 'busy'; s.hud.fade(true); later(s, 0.3, () => { newRun(s, true); s.hud.fade(false); s.state = 'room'; s.hud.say('shuffle', 'The Daily Tower! Everyone gets this same tower today.', 4000); }); }
}

// ---------------------------------------------------------------- camp panels

const UPGRADE_ICONS: Record<UpgradeId, string> = {
  hearts: FLAME, puff: PUFF, dash: DASH,
  anvil: `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><rect x="22" y="36" width="20" height="16" rx="3" fill="#4C5872"/><path d="M8 24h40l10 6H48v8H14q-6-6-6-14z" fill="#66768D"/><circle cx="46" cy="14" r="6" fill="#F2C14E"/></svg>`,
};
const HAT_ICONS: Record<HatId, string> = {
  party: `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M32 6l16 46H16z" fill="#5EE0C8"/><circle cx="32" cy="6" r="5" fill="#FFC93C"/><path d="M22 36l20-6M19 46l26-7" stroke="#F2729B" stroke-width="4"/></svg>`,
  bow: `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M32 32L10 18v28zM32 32l22-14v28z" fill="#F2729B"/><circle cx="32" cy="32" r="7" fill="#E0457B"/></svg>`,
  flower: `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg">${[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2; return `<circle cx="${32 + Math.cos(a) * 14}" cy="${32 + Math.sin(a) * 14}" r="10" fill="#fff" stroke="#E2E8F0" stroke-width="2"/>`; }).join('')}<circle cx="32" cy="32" r="9" fill="#FFC93C"/></svg>`,
  wizard: `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><ellipse cx="32" cy="52" rx="26" ry="6" fill="#5B3FA8"/><path d="M20 50L36 6l10 44z" fill="#6C4A8C"/><circle cx="34" cy="30" r="4" fill="#FFE680"/></svg>`,
  crown: `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M8 48V18l12 12 12-18 12 18 12-12v30z" fill="#FFC93C" stroke="#C98A12" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="38" r="5" fill="#E5484D"/></svg>`,
};

function panelShell(s: Session, face: string, title: string) {
  const card = h('div', { class: 'card tower-shop-card', role: 'dialog', 'aria-label': title });
  const wrap = h('div', { class: 'panel tower-shop' }, card);
  const embers = h('span', { class: 'pill tower-embers' }, el(EMBER), h('b', {}, String(s.save.embers)));
  const close = h('button', { class: 'btn round grey', type: 'button', 'aria-label': 'Close' }, el(`<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M18 18l28 28M46 18L18 46" stroke="#fff" stroke-width="8" stroke-linecap="round"/></svg>`));
  close.addEventListener('click', () => { sfx('tap'); wrap.remove(); });
  card.append(h('div', { class: 'panel-head' }, h('div', { class: 'panel-title' }, el(FACES[face]), h('h2', {}, title)), embers, close));
  s.root.append(wrap);
  const setEmbers = () => { (embers.querySelector('b') as HTMLElement).textContent = String(s.save.embers); s.hud.embers(s.save.embers); };
  return { card, wrap, setEmbers };
}

function shake(b: HTMLElement) { sfx('oops'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }

function shopPanel(s: Session) {
  const { card, setEmbers } = panelShell(s, 'teacup', 'Mrs Teacup');
  s.hud.say('teacup', 'Hello, dear! Embers for treats. You keep them forever.', 3200);
  const grid = h('div', { class: 'tower-grid' });
  const draw = () => {
    grid.replaceChildren();
    for (const u of UPGRADES) {
      const cost = upgradeCost(s.save, u.id);
      const lvl = s.save.upgrades[u.id];
      const b = h('button', { class: `tower-tile${cost === null ? ' owned' : s.save.embers < cost ? ' cant' : ''}`, type: 'button', 'aria-label': `${u.name}${cost === null ? ', got it' : `, ${cost} embers`}` },
        h('span', { class: `pic up-${u.id}`, html: UPGRADE_ICONS[u.id] }), h('b', {}, u.name),
        h('span', { class: 'dots' }, ...u.costs.map((_, i) => h('i', { class: i < lvl ? 'on' : '' }))),
        cost === null ? h('span', { class: 'cost done' }, el(FLAME)) : h('span', { class: 'cost' }, el(EMBER), String(cost)));
      b.addEventListener('click', () => {
        if (cost === null) return;
        if (!buyUpgrade(s.save, u.id)) { shake(b); return; }
        sfx('coin'); setEmbers(); draw();
        town.report({ game: 'tower', event: 'upgrade_bought', data: { upgrade: u.id } }, s.profile);
      });
      grid.append(b);
    }
    for (const hat of HATS) {
      const own = s.save.hats.includes(hat.id);
      const on = s.save.hat === hat.id;
      const b = h('button', { class: `tower-tile hat${own ? ' owned' : s.save.embers < hat.cost ? ' cant' : ''}${on ? ' on' : ''}`, type: 'button', 'aria-label': `${hat.name}${own ? (on ? ', wearing' : ', tap to wear') : `, ${hat.cost} embers`}` },
        h('span', { class: 'pic', html: HAT_ICONS[hat.id] }), h('b', {}, hat.name),
        own ? h('span', { class: 'cost done' }, on ? 'On!' : 'Wear') : h('span', { class: 'cost' }, el(EMBER), String(hat.cost)));
      b.addEventListener('click', () => {
        if (!buyHat(s.save, hat.id)) { shake(b); return; }
        sfx(own ? 'tap' : 'coin'); setEmbers(); s.wick.setHat(s.save.hat); draw();
      });
      grid.append(b);
    }
  };
  draw();
  card.append(grid);
}

function anvilPanel(s: Session) {
  const { card } = panelShell(s, 'bramble', 'Bramble');
  if (s.save.upgrades.anvil < 1) {
    s.hud.say('bramble', 'My anvil needs fixing! Ask Mrs Teacup. Then I can give you a charm to start with.', 4200);
    card.append(h('div', { class: 'tower-empty' }, el(UPGRADE_ICONS.anvil), el(FACES.teacup)));
    return;
  }
  if (!s.save.found.length) {
    s.hud.say('bramble', 'Find charms in the tower, and I can make you one to start with!', 3800);
    card.append(h('div', { class: 'tower-empty' }, el(LOCKED_CHARM), el(UPGRADE_ICONS.anvil)));
    return;
  }
  s.hud.say('bramble', 'Pick a charm to start every climb with!', 3000);
  const grid = h('div', { class: 'tower-grid charms' });
  const draw = () => {
    grid.replaceChildren();
    for (const id of s.save.found) {
      const c = charm(id);
      const b = h('button', { class: `tower-tile charm${s.save.starter === id ? ' on' : ''}`, type: 'button', 'aria-label': `${c.name}: ${c.says}` }, h('span', { class: 'pic', html: charmIcon(id) }), h('b', {}, c.name));
      b.addEventListener('click', () => { sfx('gear'); s.save.starter = s.save.starter === id ? null : id; commit(); draw(); });
      grid.append(b);
    }
  };
  draw();
  card.append(grid);
}

function bookPanel(s: Session) {
  const { card } = panelShell(s, 'wick', `Charm Book ${s.save.found.length} / ${CHARMS.length}`);
  const grid = h('div', { class: 'tower-grid book' });
  for (const c of CHARMS) {
    const got = s.save.found.includes(c.id);
    grid.append(h('div', { class: `tower-tile charm${got ? '' : ' cant'}`, 'aria-label': got ? `${c.name}: ${c.says}` : 'Not found yet' },
      h('span', { class: 'pic', html: got ? charmIcon(c.id) : LOCKED_CHARM }), got ? h('b', {}, c.name) : null, got ? h('span', { class: 'says' }, c.says) : null));
  }
  card.append(grid);
}

// ---------------------------------------------------------------- test autopilot

function autopilot(s: Session): { mx: number; mz: number; puff: boolean; power: boolean } {
  const out = { mx: 0, mz: 0, puff: false, power: false };
  const pick = document.querySelector<HTMLElement>('.tower-charm-card');
  if (pick) { pick.click(); return out; }
  const steer = (x: number, z: number) => { const dx = x - s.pos.x, dz = z - s.pos.z, d = Math.hypot(dx, dz) || 1; out.mx = dx / d; out.mz = dz / d; return d; };
  if (!s.run) { steer(0, -ROOM.hd - 2); return out; }
  const foes = s.baddies.filter((b) => b.spawn <= 0).map((b) => b.p);
  if (s.boss && s.boss.dying <= 0) foes.push(s.boss.p);
  if (foes.length) {
    const t = foes.reduce((a, b) => (a.distanceTo(s.pos) < b.distanceTo(s.pos) ? a : b));
    const d = t.distanceTo(s.pos);
    if (d > 4.5) steer(t.x, t.z); else if (d < 2.5) { steer(t.x, t.z); out.mx = -out.mx; out.mz = -out.mz; }
    else { steer(t.x, t.z); out.mx *= 0.05; out.mz *= 0.05; }
    out.puff = true;
    out.power = true;
    return out;
  }
  if (s.lantern) { steer(0, -1.6); return out; }
  if (s.stairs) { steer(0, -1.6); return out; }
  const run = s.run;
  if (!run.cleared.has(run.roomId)) return out;
  const room = run.floor.rooms[run.roomId];
  if (room.kind === 'treasure' && !run.opened.has(room.id)) { steer(0, -1); return out; }
  const d = pathToEnd(run.floor, run.roomId);
  if (!d) return out;
  if (s.auto.phase === 0) { if (steer(0, 0) < 1.2) s.auto.phase = 1; return out; }
  const far = { n: [0, -ROOM.hd - 3], s: [0, ROOM.hd + 3], e: [ROOM.hw + 3, 0], w: [-ROOM.hw - 3, 0] }[d];
  steer(far[0], far[1]);
  return out;
}

// ---------------------------------------------------------------- the module

const tower: GameModule = {
  start(container, profile, ctx) {
    const root = h('div', { class: 'screen game-tower', style: 'position:absolute;inset:0' });
    container.append(root);
    const stage = createStage(root, { sky: '#2B1E3F', fov: 42, action: true, saverFps: 30 });
    stage.scene.fog = null;
    stage.sun.color.set('#FFD9A8');
    stage.sun.intensity = 1.5;
    stage.sun.position.set(5, 16, 9);
    stage.scene.traverse((o) => { if ((o as THREE.HemisphereLight).isHemisphereLight) { const hl = o as THREE.HemisphereLight; hl.color.set('#C9B8F0'); hl.groundColor.set('#6B4A3A'); hl.intensity = 1.0; } });
    const save = towerSave(profile);
    commit();
    const world = new THREE.Group();
    stage.scene.add(world);
    const w = wick();
    w.group.scale.setScalar(1.3);
    w.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
    stage.scene.add(w.group);
    w.setHat(save.hat);
    const light = new THREE.PointLight('#FFB347', 7, 8, 1.4);
    stage.scene.add(light);
    document.body.classList.add('tower-play');
    const sess: Session = {
      root, profile, ctx, save, stage, hud: null as unknown as TowerHud, world, room: null, theme: 'camp',
      wick: w, pos: new THREE.Vector3(), face: new THREE.Vector3(0, 0, -1), vel: new THREE.Vector3(),
      dashT: 0, dashCd: 0, dashLeft: 1, invuln: 0, puffCd: 0, puffing: 0,
      hearts: 3, maxHearts: 3, shield: false, secondWind: false, powerCd: 0, held: [],
      baddies: [], shots: [], pickups: [], sparks: [], boss: null, wave: [], waveT: 0,
      stairs: null, lantern: null, lanternT: -1, friends: [], helpers: [], run: null,
      state: 'camp', t: 0, later: [], effects: [], camX: 0, camZ: 0, light, auto: { phase: 0 },
    };
    S = sess;
    sess.hud = createTowerHud(root, { onHome: () => ctx.menu() });
    toCamp(sess);

    stage.onFrame((dt, t) => {
      sess.t = t;
      input.update();
      if (input.pressed('pause')) { ctx.menu(); return; }
      for (let i = sess.later.length - 1; i >= 0; i--) if (sess.later[i].at <= t) { const f = sess.later[i].fn; sess.later.splice(i, 1); f(); if (S !== sess) return; }
      for (let i = sess.effects.length - 1; i >= 0; i--) if (!sess.effects[i](dt)) sess.effects.splice(i, 1);
      sess.room?.update(dt, t);
      if (sess.state === 'pick') { if (TEST.autopilot) document.querySelector<HTMLElement>('.tower-charm-card')?.click(); sess.wick.update(dt, t, false, 0); placeCamera(sess, dt); return; }
      if (sess.state === 'over') { if (sess.lantern) updateTop(sess, dt); placeCamera(sess, dt); return; }
      const exit = sess.state === 'room' || sess.state === 'camp' ? updateWick(sess, dt) : null;
      if (sess.state === 'camp') updateCamp(sess, exit);
      else if (sess.state === 'room' && sess.run) {
        updateBaddies(sess, dt);
        updateBoss(sess, dt);
        updateShots(sess, dt);
        updateHelpers(sess, dt);
        if (sess.lantern) updateTop(sess, dt);
        else updateRoom(sess, dt, exit);
      }
      updatePickups(sess, dt);
      if (sess.run) sess.hud.hearts(sess.hearts, sess.maxHearts, sess.shield);
      sess.hud.embers(sess.save.embers);
      placeCamera(sess, dt);
      stage.sun.target.position.set(sess.camX, 0, sess.camZ);
      stage.sun.position.set(sess.camX + 5, 16, sess.camZ + 9);
      stage.sun.target.updateMatrixWorld();
    });
    stage.start();

    if (new URLSearchParams(location.search).has('test')) {
      (window as unknown as { __tower: unknown }).__tower = {
        state: () => ({
          state: sess.state, x: sess.pos.x, z: sess.pos.z, hearts: sess.hearts, maxHearts: sess.maxHearts, held: [...sess.held], embers: sess.save.embers,
          baddies: sess.baddies.length, boss: sess.boss ? { kind: sess.boss.kind, hp: sess.boss.hp } : null, wave: sess.wave.length,
          run: sess.run ? { floor: sess.run.floorIndex, room: sess.run.roomId, kind: sess.run.floor.rooms[sess.run.roomId]?.kind, rooms: sess.run.floor.rooms.length, cleared: sess.run.roomsCleared, daily: sess.run.daily, seed: sess.run.seed } : null,
          save: JSON.parse(JSON.stringify(sess.save)),
        }),
        start: (daily = false) => { document.querySelectorAll('.tower-shop').forEach((x) => x.remove()); newRun(sess, daily); sess.state = 'room'; },
        floor: (i: number) => { if (!sess.run) { newRun(sess, false); sess.state = 'room'; } enterFloor(sess, i); },
        room: (kind: string) => { const r = sess.run!.floor.rooms.find((x) => x.kind === kind); if (r) enterRoom(sess, r.id, null); },
        top: () => { if (!sess.run) { newRun(sess, false); sess.state = 'room'; } topRoom(sess); },
        clear: () => { sess.wave = []; for (const b of [...sess.baddies]) hitBaddie(sess, b, 99, new THREE.Vector3()); if (sess.boss) { if (sess.boss.state === 'intro') sess.boss.state = sess.boss.kind === 'mop' ? 'walk' : 'tick'; hitBoss(sess, 999); } },
        charm: (id: CharmId) => takeCharm(sess, id),
        embers: (n: number) => { sess.save.embers += n; commit(); },
        teleport: (x: number, z: number) => { sess.pos.set(x, 0, z); },
        hurt: () => { sess.invuln = 0; hurtWick(sess, sess.pos.clone().add(new THREE.Vector3(1, 0, 0))); },
        camp: () => toCamp(sess),
        panel: (id: 'teacup' | 'bramble' | 'book') => (id === 'teacup' ? shopPanel(sess) : id === 'bramble' ? anvilPanel(sess) : bookPanel(sess)),
        test: TEST,
      };
    }
  },
  stop() {
    document.body.classList.remove('tower-play');
    climbTimer?.dispose(); climbTimer = null;
    if (!S) return;
    S.hud.dispose();
    S.stage.dispose();
    document.querySelectorAll('.tower-shop, .tower-pick').forEach((x) => x.remove());
    TEST.autopilot = false; TEST.god = false;
    S = null;
  },
};

export default tower;
