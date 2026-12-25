/**
 * Runs one Bolt's Big Rescue scene (the hub island, a level or the boss):
 * builds the diorama and its physics from a LevelDef, then each frame moves
 * Bolt with a Rapier character controller, runs the baddies, pickups, Pip and
 * the follow camera.
 */
import { GhostRecorder, ghostAt, type Ghost } from '../../core/timing';
import { tuneFor, type Tune } from '../../core/difficulty';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { sfx } from '../../core/audio';
import { cam, isCalm, jolt } from '../../core/calm';
import { PAL as TOY } from '../../core/palette';
import type { SpeakOpts } from '../../core/speak';
import { createStage, mesh, type Stage } from '../../core/engine';
import { input } from '../../core/input';
import { sceneTimers } from '../../core/timers';
import type { Rapier } from '../../core/physics';
import { bush, sparkleBurst, tree } from '../../hub/props';
import { canBonk, glide, headSlide, ledgeNudge, pressOnce, rideUp, type Block } from './feel';
import { boltDrops, PuffPool } from './fx';
import { createHearts } from './hearts';
import { cloudberry, cloudFloor } from './kitModels';
import { BOOTS, createGadgets, floatDown, MAGNET } from './gadgetKit';
import type { GadgetId } from './gadgets';
import { boltModel, paintOf, type Look } from './looks';
import { daisy, honeycomb, honeySplats, rideBee } from './woodsModels';
import { cannons, conga, DANCE, jobDance, PARTY, partyTime, sprout } from './celebrate';
import { fallCounter, landingSpot, LIFT, nextIsland } from './lift';
import { setKazoo } from '../../core/music';
import { cloudSheep, createAntics, IDLE, moustache, PRANKS, topHat, type Antic } from './silly';
import { createKit, HONEY, type Bouncer, type Platform } from './mechanics';
import { themeOf, type EnemyDef, type LevelDef, type PlatformDef, type Prank, type Theme, type V3 } from './levels';
import {
  PAL, boltGeometry, boltPaint, buzzbee, checkpoint, fence, finishFlag, flower, gloopy, goldenGear,
  grumbleGear, mat, mushroom, pip, robot, signpost, stuckTinkerbot, windmill, type Robot,
} from './models';
import { JOBS, jobHat } from './jobs';
import { bossOf, type Boss } from './bosses';
import { fuse } from './robots';
import { riding, trims } from './trim';

// Bolt's feel. Gravity is stronger falling than rising for a snappy, bouncy arc.
const MOVE = { speed: 6.5, accelGround: 45, accelAir: 24, friction: 40 };
const JUMP = { v1: 10.5, v2: 9, cut: 0.45, gravityUp: 28, gravityDown: 36, maxFall: 24, coyote: 0.12, buffer: 0.14 };
const SPIN = { time: 0.45, cooldown: 0.25, radius: 1.6 };
const POUND = { hang: 0.14, speed: 26, radius: 2.4 };
const MUSHROOM_BOUNCE = 16;
const PLAYER = { radius: 0.36, half: 0.34 };
const FIXED = 1 / 60;

// Used every frame, so nothing new is made while playing
const was = new THREE.Vector3(), dir = new THREE.Vector3(), step3 = new THREE.Vector3(), pipTarget = new THREE.Vector3(), dotEnd = new THREE.Vector3(), dotAt = new THREE.Vector3(), lookTarget = new THREE.Vector3(), camWant = new THREE.Vector3(), dotMx = new THREE.Matrix4();

export interface LevelRunStats {
  bolts: number;
  /** Of the level's own bolts. */
  placed: number;
  rescued: string[];
  gear: boolean;
  time: number;
  heartsLost: number;
  /** Had a ride in Pip's Bubble Lift. */
  lifted: boolean;
  /** The run, for replaying as a ghost. */
  ghost: Ghost | null;
}

export interface WorldOptions {
  container: HTMLElement;
  def: LevelDef;
  R: Rapier;
  assist: boolean;
  /** The hub: nothing here costs a heart, and Pip catches every fall. */
  safe?: boolean;
  /** Difficulty numbers (pace, hearts, checkpoints, restart). */
  tune?: Tune;
  /**
   * Ids rescued on an earlier go. They are stuck again (the stars are for each go), but they
   * know Bolt now: they wear their job hat and wave, and are cheered a little less.
   */
  alreadyRescued?: string[];
  gearAlready?: boolean;
  /** Granny Sprocket's gadgets, made and switched on (gadgets.ts). */
  gadgets?: ReadonlySet<GadgetId>;
  /** Bolt's paint and hat, and the paint of whoever made the ghost. */
  look?: Look;
  ghostPaint?: string;
  /** `placed` leaves out the ones that popped out of grumpy things. */
  onBolt?: (total: number, placed: number) => void;
  onRescue?: (id: string, first: boolean, rescued: string[]) => void;
  onGear?: (first: boolean) => void;
  onHearts?: (n: number, max: number) => void;
  /** Escape or P: the shared pause card. */
  onPause?: () => void;
  onComplete?: (s: LevelRunStats) => void;
  /** A button in the level was pressed. */
  onButton?: (id: string) => void;
  /** A Silly Switch did its thing. */
  onSilly?: (prank: Prank) => void;
  /** Pip is offering a lift past a tricky bit (call it to go), or not any more. */
  onLift?: (go: (() => void) | null) => void;
  /** Nobody has touched anything for this long (IDLE.joke seconds). */
  onIdle?: () => void;
  onPad?: (id: string) => void;
  onPadLeave?: () => void;
  /** In the hub: the next thing to do. Pip's dots always point to it. */
  guideTo?: () => V3 | undefined;
  /** Pip says it, or the Tinkerbot whose colour is `who`. */
  say?: (text: string, ms?: number, priority?: SpeakOpts['priority'], who?: string) => void;
  /** What Pip says as the scene opens, `delay` seconds in. */
  greet?: { text: string; ms: number; delay: number };
  /** A fastest run to race against (drawn see-through). */
  ghost?: Ghost;
  /** Run time so far, every frame until the finish. */
  onTime?: (t: number) => void;
  /** What B does right now changed: a spin, a Bonk, and whether it's time to Bonk the boss. */
  onAction?: (bonk: boolean, now: boolean) => void;
  /** Called once a frame, after the update. */
  onTick?: (dt: number) => void;
  /** Decorates the scene (hub extras). */
  extras?: (scene: THREE.Scene, add: (u: (dt: number, t: number) => void) => void, solid: (x: number, y: number, z: number, r: number, half: number) => void, feet: THREE.Vector3) => void;
}

interface Enemy {
  def: EnemyDef;
  group: THREE.Group;
  pos: THREE.Vector3;
  radius: number;
  height: number;
  alive: boolean;
  t: number;
  popT: number;
  update(e: Enemy, dt: number, t: number): void;
  wings?: THREE.Object3D[];
  wheel?: THREE.Object3D;
  blob?: THREE.Object3D;
  /** Turns that frown upside down. */
  cheer?(colour: string): void;
}

export interface World {
  stage: Stage;
  /** Puts Bolt in another paint or hat. */
  wear(look: Look): void;
  /** Changes which gadgets are on. */
  setGadgets(on: ReadonlySet<GadgetId>): void;
  /** A screen is open on top: Bolt stands still. */
  hold(on: boolean): void;
  respawnAll(): void;
  dispose(): void;
}

const LOOKS: Record<string, { top: string; side: string }> = {
  wood: { top: '#D9A066', side: '#A86B3C' },
  stone: { top: '#D9C9A8', side: '#B9AE9A' },
  goo: { top: '#C9A7FF', side: '#8B5CF6' },
};

function platformMesh(p: PlatformDef, theme: Theme): THREE.Group {
  const g = new THREE.Group();
  const look = LOOKS[p.look ?? 'grass'] ?? { top: theme.grassTop, side: theme.grassSide };
  const edge = (!LOOKS[p.look ?? 'grass'] && theme.grassLip) || look.top;
  const h = p.h ?? 1.2;
  const d = p.d ?? p.w;
  if (p.look === 'daisy') return daisy(p.w, Math.round(p.at[2]));
  if (p.look === 'comb') return honeycomb(p.w, d, h, !!p.round);
  if (p.look === 'bee') return rideBee(p.w);
  if (p.look === 'cloud') return cloudFloor(p.w, d, h, !!p.round);
  if (p.round) {
    const r = p.w / 2;
    const side = mesh(new THREE.CylinderGeometry(r * 0.97, r * 0.82, h - 0.12, 48), mat(look.side, 0.8));
    side.position.y = -h / 2 - 0.06;
    g.add(side);
    const top = mesh(new THREE.CylinderGeometry(r, r, 0.3, 48), mat(look.top, 0.65));
    top.position.y = -0.15;
    g.add(top);
    const lip = mesh(new THREE.TorusGeometry(r - 0.02, 0.15, 10, 48), mat(edge, 0.65));
    lip.rotation.x = Math.PI / 2;
    lip.position.y = -0.15;
    g.add(lip);
  } else {
    const side = mesh(new RoundedBoxGeometry(p.w * 0.97, Math.max(0.2, h - 0.12), d * 0.97, 3, Math.min(0.3, h / 3)), mat(look.side, 0.8));
    side.position.y = -h / 2 - 0.06;
    g.add(side);
    const top = mesh(new RoundedBoxGeometry(p.w, Math.min(0.36, h), d, 3, Math.min(0.16, h / 3)), mat(edge, 0.65));
    top.position.y = -Math.min(0.36, h) / 2;
    g.add(top);
    if (edge !== look.top) {
      const lawn = mesh(new RoundedBoxGeometry(p.w - 0.36, 0.06, d - 0.36, 2, 0.025), mat(look.top, 0.65));
      lawn.position.y = -0.015;
      g.add(lawn);
    }
    if (p.look === 'wood') {
      const n = Math.max(2, Math.floor(d / 0.7));
      for (let i = 1; i < n; i++) {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(p.w * 0.98, 0.02, 0.04), mat('#A86B3C', 0.8));
        plank.position.set(0, 0.005, -d / 2 + (i * d) / n);
        g.add(plank);
      }
    }
  }
  if ((p.look ?? 'grass') === 'grass' && p.w >= 3) grassDetail(g, p.w, d, !!p.round);
  return g;
}

const tuftGeo = new THREE.ConeGeometry(0.07, 0.22, 5);
const dotGeo = new THREE.SphereGeometry(0.07, 8, 6);
const tuftMat = mat('#86CC63', 0.9);
const dotMat = mat('#FFFFFF', 0.6);
const DOTS = ['#F2729B', '#FFFFFF', '#FFD84D', '#C9A7FF', '#FFC2A1'].map((c) => new THREE.Color(c));

/** Little grass tufts and flower dots so big grassy tops are not one flat green. */
function grassDetail(g: THREE.Group, w: number, d: number, round: boolean) {
  let seed = Math.floor(w * 131 + d * 17);
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const n = Math.min(w > 35 ? 180 : 60, Math.floor(w * d * 0.6));
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, n);
  const dots = new THREE.InstancedMesh(dotGeo, dotMat, Math.ceil(n / 3));
  const m = new THREE.Matrix4();
  let ti = 0, di = 0;
  for (let i = 0; i < n * 3 && ti < n; i++) {
    const x = (rnd() - 0.5) * (w - 0.6), z = (rnd() - 0.5) * (d - 0.6);
    if (round && x * x + z * z > ((w - 0.6) / 2) ** 2) continue;
    if (ti % 3 === 0 && di < dots.count) {
      m.makeTranslation(x, 0.04, z);
      dots.setMatrixAt(di, m);
      dots.setColorAt(di, DOTS[di % DOTS.length]);
      di++;
    }
    m.makeTranslation(x + 0.1, 0.08, z);
    tufts.setMatrixAt(ti++, m);
  }
  tufts.count = ti; dots.count = di;
  g.add(tufts, dots);
}

/** How far a spot on the floor is from a straight line between two others. */
function nearLine(a: V3, b: V3, x: number, z: number): number {
  const dx = b[0] - a[0], dz = b[2] - a[2];
  const k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(a[0] + dx * k - x, a[2] + dz * k - z);
}

export function createWorld(o: WorldOptions): World {
  const { def, R } = o;
  const theme = themeOf(def);
  const stage = createStage(o.container, { sky: def.sky ?? theme.sky, horizon: theme.horizon, action: true, saverFps: 30 });
  const { scene, camera, sun } = stage;
  scene.fog = new THREE.Fog(theme.horizon ?? def.sky ?? theme.fog, 35, 110);
  const updates: ((dt: number, t: number) => void)[] = [];

  // Distant soft hills so the diorama sits in a world
  const hillMat = mat(theme.hills ?? '#86CC63', 0.9);
  for (let i = 0; i < 9; i++) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(14 + (i % 3) * 5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), hillMat);
    hill.position.set(-70 + i * 18, -14, -60 - (i % 2) * 25 - 40);
    hill.scale.y = 0.7;
    scene.add(hill);
  }
  const sea = new THREE.Mesh(new THREE.CircleGeometry(220, 48), new THREE.MeshStandardMaterial({ color: theme.sea ?? '#3BA7E8', roughness: 0.2 }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = def.killY - 2;
  sea.receiveShadow = true;
  scene.add(sea);
  // Clouds
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.9 });
  const CLOUDS = 10, PUFFS = 4;
  const sky = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), cloudMat, CLOUDS * PUFFS);
  sky.frustumCulled = false;
  const puffsAt = Array.from({ length: CLOUDS * PUFFS }, (_, i) => ({ x: (i % PUFFS) * 1.6 - 2.4, y: Math.random() * 0.6, z: Math.random() * 0.8, r: 1.4 + Math.random() }));
  const cloudAt = Array.from({ length: CLOUDS }, () => ({ x: (Math.random() - 0.5) * 90, y: 14 + Math.random() * 10, z: -Math.random() * 120 + 10, speed: 0.3 + Math.random() * 0.4 }));
  const drift = (dt: number) => {
    cloudAt.forEach((c, i) => {
      c.x += c.speed * dt;
      if (c.x > 50) c.x = -50;
      for (let k = i * PUFFS; k < (i + 1) * PUFFS; k++) { const q = puffsAt[k]; sky.setMatrixAt(k, dotMx.makeScale(q.r, q.r, q.r).setPosition(c.x + q.x, c.y + q.y, c.z + q.z)); }
    });
    sky.instanceMatrix.needsUpdate = true;
  };
  drift(0);
  scene.add(sky);
  const treesAt: THREE.Object3D[] = [];
  updates.push(drift);

  // ---------------------------------------------------------------- physics
  const world = new R.World({ x: 0, y: 0, z: 0 });
  const platforms: Platform[] = [];
  const colliderToPlatform = new Map<number, Platform>();
  const bouncers = new Map<number, Bouncer>();

  function addPlatform(p: PlatformDef, m: THREE.Object3D, moving = !!p.move): Platform {
    const pos = new THREE.Vector3(...p.at);
    m.position.copy(pos);
    scene.add(m);
    const h = p.h ?? 1.2;
    const bodyDesc = moving ? R.RigidBodyDesc.kinematicPositionBased() : R.RigidBodyDesc.fixed();
    bodyDesc.setTranslation(pos.x, pos.y - h / 2, pos.z);
    const body = world.createRigidBody(bodyDesc);
    const cd = p.round ? R.ColliderDesc.cylinder(h / 2, p.w / 2) : R.ColliderDesc.cuboid(p.w / 2, h / 2, (p.d ?? p.w) / 2);
    const collider = world.createCollider(cd, body);
    const plat: Platform = {
      def: p, mesh: m, body, collider, pos: pos.clone(), from: pos.clone(),
      to: p.move ? new THREE.Vector3(...p.move.to) : pos.clone(), delta: new THREE.Vector3(), moving,
    };
    platforms.push(plat);
    colliderToPlatform.set(collider.handle, plat);
    return plat;
  }
  for (const p of def.platforms) {
    const look = platformMesh(p, theme);
    if (p.move) look.add(...riding(p));
    const plat = addPlatform(p, look), wings = plat.mesh.userData.wings as THREE.Object3D[] | undefined;
    // A bee looks where it is going, and flaps
    if (wings) updates.push((dt, t) => {
      if (Math.hypot(plat.delta.x, plat.delta.z) > 0.004) { const to = Math.atan2(plat.delta.x, plat.delta.z) - plat.mesh.rotation.y; plat.mesh.rotation.y += Math.atan2(Math.sin(to), Math.cos(to)) * Math.min(1, dt * 3); }
      wings.forEach((w) => { w.rotation.z = (w.userData.side as number) * (0.2 + Math.sin(t * 34) * 0.55); });
    });
  }
  scene.add(...trims(def.platforms, theme.grassLip ?? theme.grassTop, theme.grassSide));
  const honey = honeySplats(scene);
  updates.push((dt) => honey.frame(dt));

  const solid = (x: number, y: number, z: number, r: number, hh: number) => {
    const b = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(x, y + hh, z));
    return world.createCollider(R.ColliderDesc.cylinder(hh, r), b);
  };

  /** Something to bounce on: its top is `r` wide and `h` high, and squashes. */
  function addBouncer(at: V3, r: number, h: number, b: Bouncer) {
    b.root.position.set(...at);
    scene.add(b.root);
    solid(at[0], at[1], at[2], 0.35, (h - 0.45) / 2);
    const top = world.createCollider(R.ColliderDesc.cylinder(0.2, r), world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(at[0], at[1] + h - 0.2, at[2])));
    bouncers.set(top.handle, b);
    const cap = b.root.getObjectByName('cap')!, sy = cap.scale.y;
    b.root.userData.squish = 0;
    updates.push((dt) => {
      const s = b.root.userData.squish as number;
      b.root.userData.squish = Math.max(0, s - dt * 3);
      cap.scale.set(1 + s * 0.25, sy * (1 - s * 0.45), 1 + s * 0.25);
    });
  }
  for (const at of def.mushrooms) addBouncer(at, 1, 1.25, { root: theme.bouncer === 'cloudberry' ? cloudberry() : mushroom(['#F2729B', '#F5A524', '#8B5CF6'][Math.abs(Math.round(at[2])) % 3]), up: MUSHROOM_BOUNCE, sound: 'boing' });

  // ---------------------------------------------------------------- decoration
  for (const [x, y, z, s] of def.deco.trees ?? []) {
    const t = tree(s ?? 1);
    t.position.set(x, y, z);
    t.rotation.y = x * 1.7;
    scene.add(t); treesAt.push(t); t.userData.size = s ?? 1;
    solid(x, y, z, 0.25 * (s ?? 1), 0.8);
  }
  for (const [x, y, z, rot] of def.deco.windmills ?? []) {
    const w = windmill();
    fuse(w.group, [w.group, w.rotor]);
    w.group.position.set(x, y, z);
    w.group.rotation.y = rot ?? 0;
    scene.add(w.group);
    solid(x, y, z, 0.95, 2);
    updates.push((dt) => { w.rotor.rotation.z += dt * 0.9; });
  }
  for (const at of def.deco.flowers ?? []) {
    for (let i = 0; i < 3; i++) {
      const f = flower(['#F2729B', '#FFFFFF', '#C9A7FF', '#F2729B'][(i + Math.round(at[0])) & 3]);
      f.position.set(at[0] + (i - 1) * 0.32, at[1], at[2] + (i % 2) * 0.3);
      scene.add(f);
    }
  }
  for (const [x, y, z, len, rot] of def.deco.fences ?? []) {
    const f = fence(len);
    f.position.set(x, y, z);
    f.rotation.y = rot ?? 0;
    scene.add(f);
  }
  for (const at of def.deco.bushes ?? []) { const b = bush(); b.position.set(...at); scene.add(b); }
  for (const s of def.signs) {
    const sign = signpost(s.kind);
    sign.position.set(...s.at);
    sign.rotation.y = s.rot ?? 0;
    scene.add(sign);
  }

  // ---------------------------------------------------------------- player
  let gadgets: ReadonlySet<GadgetId> = o.gadgets ?? new Set<GadgetId>();
  let look = o.look;
  let bolt = boltModel(look, 0.92, gadgets.has('boots'));
  scene.add(bolt.group);
  const redress = () => {
    const old = bolt.group;
    bolt = boltModel(look, 0.92, gadgets.has('boots'));
    bolt.group.position.copy(old.position); bolt.group.rotation.copy(old.rotation);
    old.removeFromParent();
    old.traverse((m) => (m as THREE.Mesh).geometry?.dispose());
    scene.add(bolt.group);
  };
  let cheerT = 0;
  /** Seconds since anything was pressed, and what Bolt is up to. */
  let still = 0, antic: Antic = 'none';
  const antics = createAntics(scene);
  let gear = createGadgets(scene, gadgets), floating = false;
  // Ghost: a see-through Bolt replaying the run to beat
  const rec = new GhostRecorder();
  let ghostBot: ReturnType<typeof robot> | null = null;
  if (o.ghost && o.ghost.d.length) {
    ghostBot = robot(o.ghostPaint && o.ghostPaint !== 'blue' ? paintOf(o.ghostPaint).colour : '#BFE6FF', 0.92, { kind: 'bolt' });
    ghostBot.group.traverse((m) => {
      const mesh = m as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mm = (mesh.material as THREE.MeshStandardMaterial).clone();
      mm.transparent = true; mm.opacity = 0.38; mm.depthWrite = false;
      mm.emissive?.set('#7DD3FC'); mm.emissiveIntensity = 0.35;
      mesh.material = mm; mesh.castShadow = false;
    });
    ghostBot.group.visible = false;
    scene.add(ghostBot.group);
  }
  const shadowBlob = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ color: TOY.ink, transparent: true, opacity: 0.25, depthWrite: false }));
  shadowBlob.rotation.x = -Math.PI / 2;
  scene.add(shadowBlob);
  const landRingMat = new THREE.MeshBasicMaterial({ color: TOY.yellow, transparent: true, opacity: 0, depthWrite: false });
  const landRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 8, 32), landRingMat);
  landRing.rotation.x = Math.PI / 2;
  landRing.visible = false;
  scene.add(landRing);
  let ringSee = 0;

  const start = new THREE.Vector3(...o.def.start);
  const playerBody = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(start.x, start.y + PLAYER.half + PLAYER.radius + 0.05, start.z));
  const playerCol = world.createCollider(R.ColliderDesc.capsule(PLAYER.half, PLAYER.radius), playerBody);
  const cc = world.createCharacterController(0.02);
  cc.enableAutostep(0.35, 0.25, false);
  cc.enableSnapToGround(0.25);
  cc.setMaxSlopeClimbAngle((50 * Math.PI) / 180);
  cc.setMinSlopeSlideAngle((60 * Math.PI) / 180);
  cc.setSlideEnabled(true);

  // Everything that happens "in a moment" waits while the game is paused, and never happens once this scene has gone
  const timers = sceneTimers();
  let disposed = false;

  const vel = new THREE.Vector3();
  const feet = new THREE.Vector3().copy(start);
  /** Seconds since Bolt left the ground, and how far below him it is. */
  let airTime = 0, above = 0;
  let action = '';
  let grounded = false, wasGrounded = false, coyote = 0, buffer = 0, jumps = 0, jumpHeld = false;
  let spinT = 0, spinCd = 0, pounding = 0, poundHang = 0, hurtT = 0, squash = 0, facing = Math.PI;
  let standing: Platform | null = null;
  let onMushroom: number | null = null;
  const lastSafe = start.clone();
  let safeTimer = 0;
  let respawnPoint = start.clone();
  const tune = o.tune ?? tuneFor(o.assist ? 'easy' : 'normal');
  /** Enemies, buzzbees and the boss move at this speed (slower on Easy, quicker on Hard). */
  const pace = o.assist ? 0.7 : tune.pace;
  /** No hearts to lose: on Easy, and in the hub. */
  const gentle = o.assist || !!o.safe;
  const maxHearts = o.assist ? 3 : tune.hearts;
  let frozen = false;
  let time = 0;
  let celebrate = 0;

  // ---------------------------------------------------------------- particles
  const puffs = new PuffPool(scene);
  const { puff } = puffs;
  const effects: ((dt: number) => boolean)[] = [];
  let shake = 0;

  const kit = createKit(def.kit ?? [], { scene, R, world, easy: o.assist || tune.id === 'easy', pace, addPlatform, addBouncer, sfx, puff, onSilly: prank, onButton: (id) => o.onButton?.(id) });
  const floor = new THREE.Vector3();

  // ---------------------------------------------------------------- bolts (instanced)
  const boltGeo = boltGeometry();
  const boltMat = boltPaint();
  const boltMesh = new THREE.InstancedMesh(boltGeo, boltMat, Math.max(1, def.bolts.length));
  boltMesh.castShadow = true;
  scene.add(boltMesh);
  const boltPos = def.bolts.map((b) => new THREE.Vector3(...b));
  const boltAlive = def.bolts.map(() => true);
  /** Every bolt picked up, and the ones that belong to the level (the rest popped out of grumpy things). */
  let boltsGot = 0, placedGot = 0;
  /** Bolts picked up in a run climb a scale, a step at a time. */
  let streak = 0, lastBolt = -9;
  const chime = () => { streak = time - lastBolt < 1 ? Math.min(8, streak + 1) : 0; lastBolt = time; sfx('coin', streak); };
  const dummy = new THREE.Object3D();

  // ---------------------------------------------------------------- tinkerbots, gear, checkpoints, finish
  const rescued = new Set<string>(o.alreadyRescued ?? []);
  const runRescued = new Set<string>();
  const bots = def.tinkerbots.map((tb) => {
    const m = stuckTinkerbot(tb.colour, tb.tool);
    m.group.position.set(...tb.at);
    m.group.rotation.y = 0.4;
    const friend = rescued.has(tb.id), job = JOBS[tb.id];
    if (friend && job) m.bot.head.add(jobHat(job.hat, job.hatColour));
    scene.add(m.group);
    return { def: tb, m, friend, freed: false, t: 0, dance: 0 };
  });

  let gearObj: THREE.Group | null = null;
  let gearGot = false;
  if (def.gear) {
    gearObj = goldenGear();
    gearObj.position.set(...def.gear);
    scene.add(gearObj);
  }
  const cps = def.checkpoints.map((at) => {
    const c = checkpoint();
    c.group.position.set(...at);
    scene.add(c.group);
    // Expert: no checkpoints at all
    c.group.visible = tune.checkpoints || o.assist;
    return { at: new THREE.Vector3(...at), c, on: false, lamp: c.lamp.color.getHex(), lampE: c.lamp.emissive.getHex(), flag: c.cloth.color.getHex() };
  });
  function resetCheckpoint(c: (typeof cps)[number]) {
    c.on = false;
    c.c.lamp.color.setHex(c.lamp); c.c.lamp.emissive.setHex(c.lampE);
    c.c.cloth.color.setHex(c.flag);
  }
  let flag: ReturnType<typeof finishFlag> | null = null;
  if (def.finish) {
    flag = finishFlag();
    flag.group.position.set(...def.finish);
    scene.add(flag.group);
  }

  // ---------------------------------------------------------------- enemies
  const enemies: Enemy[] = def.enemies.map((d) => makeEnemy(d));
  function makeEnemy(d: EnemyDef): Enemy {
    if (d.type === 'gloopy' || d.type === 'sticky') {
      const g = gloopy(d.type === 'sticky' ? '#F5A524' : undefined, d.type === 'sticky');
      let drip = 0;
      const a = new THREE.Vector3(...d.at), b = new THREE.Vector3(...d.to);
      const e: Enemy = { def: d, group: g.group, pos: a.clone(), radius: 0.5, height: 0.8, alive: true, t: Math.random() * 4, popT: 0, blob: g.blob, cheer: g.cheer,
        update(e, dt) {
          e.t += dt * pace;
          const len = a.distanceTo(b);
          const speed = 1.3 / Math.max(0.1, len);
          const k = (Math.sin(e.t * speed * Math.PI) + 1) / 2;
          was.copy(e.pos);
          e.pos.lerpVectors(a, b, k);
          const hop = Math.abs(Math.sin(e.t * 5));
          e.group.position.set(e.pos.x, e.pos.y + hop * 0.18, e.pos.z);
          if (d.type === 'sticky' && (drip -= dt) <= 0) { drip = 0.7; honey.add(e.pos.x, e.pos.y, e.pos.z, 0.55, o.assist ? 1.6 : 2.6); }
          g.blob.scale.set(1 + (1 - hop) * 0.15, 0.9 - (1 - hop) * 0.15, 1 + (1 - hop) * 0.15);
          const dx = e.pos.x - was.x, dz = e.pos.z - was.z;
          if (Math.abs(dx) + Math.abs(dz) > 1e-4) e.group.rotation.y = Math.atan2(dx, dz) * 0.5;
        } };
      g.group.position.copy(a);
      scene.add(g.group);
      return e;
    }
    if (d.type === 'buzzbee') {
      const b = buzzbee();
      const c = new THREE.Vector3(...d.at);
      const e: Enemy = { def: d, group: b.group, pos: c.clone(), radius: 0.42, height: 0.7, alive: true, t: Math.random() * 6, popT: 0, wings: b.wings,
        update(e, dt, t) {
          e.t += dt * (d.speed ?? 1) * pace;
          const x = c.x + Math.cos(e.t) * d.radius, z = c.z + Math.sin(e.t) * d.radius;
          e.pos.set(x, c.y + Math.sin(e.t * 2) * 0.35, z);
          e.group.position.copy(e.pos);
          e.group.rotation.y = -e.t;
          b.wings.forEach((w, i) => (w.rotation.z = Math.sin(t * 40) * 0.6 * (i ? 1 : -1)));
        } };
      e.pos.y -= 0.35;
      scene.add(b.group);
      return e;
    }
    const gg = grumbleGear();
    const a = new THREE.Vector3(...d.at), b2 = new THREE.Vector3(...d.to);
    const e: Enemy = { def: d, group: gg.group, pos: a.clone(), radius: 0.62, height: 1.25, alive: true, t: 0, popT: 0, wheel: gg.wheel, cheer: gg.cheer,
      update(e, dt) {
        e.t += dt * (o.assist ? 0.65 : pace);
        const len = a.distanceTo(b2);
        const k = (1 - Math.cos((e.t * 2.4 / len) * Math.PI)) / 2;
        was.copy(e.pos);
        e.pos.lerpVectors(a, b2, k);
        e.group.position.copy(e.pos);
        dir.subVectors(b2, a).normalize();
        e.group.rotation.y = Math.atan2(dir.x, dir.z);
        const moved = step3.subVectors(e.pos, was).dot(dir);
        gg.wheel.rotation.z -= moved / 0.6;
      } };
    scene.add(gg.group);
    return e;
  }

  function bonk(e: Enemy, kind: 'stomp' | 'spin' | 'pound') {
    if (!e.alive) return;
    e.alive = false;
    e.popT = 0.001;
    sfx('bonk');
    puff(e.pos.clone().setY(e.pos.y + 0.5), '#FFFFFF', 8, 2.2, 2.5, 0.45);
    effects.push(sparkleBurst(scene, e.pos.clone().setY(e.pos.y + 0.6), kind === 'stomp' ? '#FFF1A8' : '#BFE6FF'));
    // Bonked baddies turn happy (pink, smiling) and bounce away home.
    // A Sticky Gloopy turns into a happy drop of honey
    if (e.cheer) e.cheer(e.def.type === 'sticky' ? '#FFD84D' : '#F2729B');
    else e.group.traverse((ob) => {
      const m = ob as THREE.Mesh;
      if (m.isMesh && (m.material as THREE.MeshStandardMaterial).color) {
        const mm = (m.material as THREE.MeshStandardMaterial).clone();
        if (e.def.type === 'gloopy' && m === e.blob) mm.color.set('#F2729B');
        if (e.def.type === 'sticky' && m === e.blob) mm.color.set('#FFD84D');
        m.material = mm;
      }
    });
    // A few bolts pop out as a thank-you
    for (let i = 0; i < 2; i++) dropBolt(e.pos.clone().add(new THREE.Vector3((i - 0.5) * 0.8, 0.9, 0)));
  }

  const drops = boltDrops(scene, boltGeo, boltMat);
  function dropBolt(at: THREE.Vector3) {
    const d = drops.take();
    d.m.position.copy(at);
    d.m.visible = true;
    d.v.set((Math.random() - 0.5) * 2, 5, (Math.random() - 0.5) * 2);
    d.settle = at.y - 0.3;
  }

  // ---------------------------------------------------------------- pads (hub)
  const pads = [...(def.pads ?? []), ...(def.spots ?? [])].map((p) => ({ id: p.id, at: new THREE.Vector3(...p.at), r: p.r ?? 1.3 }));
  let padInside: string | null = null;

  // ---------------------------------------------------------------- Pip
  const pipModel = pip();
  pipModel.group.position.copy(start).add(new THREE.Vector3(1, 2, 1));
  scene.add(pipModel.group);
  const dotMat = new THREE.MeshBasicMaterial({ color: '#F5A524', transparent: true, opacity: 0.9, depthWrite: false });
  const dotGeo = new THREE.SphereGeometry(0.13, 12, 10);
  const DOTS_N = 16;
  const dots = new THREE.InstancedMesh(dotGeo, dotMat, DOTS_N);
  dots.frustumCulled = false;
  dots.visible = false;
  scene.add(dots);

  // ---------------------------------------------------------------- boss
  let boss: Boss | null = null;
  /** A boss who has made friends is giving Bolt a ride. */
  let seat: THREE.Vector3 | null = null;
  const kindOf = bossOf(def);
  if (kindOf) {
    boss = kindOf.make({
      scene, assist: o.assist, pace, solid,
      say: (t, ms, p) => o.say?.(t, ms, p),
      puff, shake: (s) => (shake = Math.max(shake, jolt(s))),
      spawnGloopy: (at) => { const e = makeEnemy({ type: 'gloopy', at: [at.x - 1.5, 0, at.z], to: [at.x + 1.5, 0, at.z] }); enemies.push(e); },
      onBeaten: () => { finishLevel(); },
      dropBolt,
      effects,
      honey: (x, y, z, r, secs) => honey.add(x, y, z, r, secs),
      seat: (at) => { seat = at?.clone() ?? null; },
    });
  }

  o.extras?.(scene, (u) => updates.push(u), solid, feet);

  // ---------------------------------------------------------------- helpers
  const rayDown = new R.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  function groundAt(x: number, y: number, z: number, max: number) {
    rayDown.origin = { x, y, z };
    return world.castRay(rayDown, max, true, undefined, undefined, playerCol);
  }

  function setPlayer(p: THREE.Vector3) {
    if (disposed) return;
    kit.respawn();
    feet.copy(p);
    playerBody.setTranslation({ x: p.x, y: p.y + PLAYER.half + PLAYER.radius + 0.02, z: p.z }, true);
    playerBody.setNextKinematicTranslation({ x: p.x, y: p.y + PLAYER.half + PLAYER.radius + 0.02, z: p.z });
    // Feel the floor from here on, not from where he was
    world.propagateModifiedBodyPositionsToColliders();
    grounded = wasGrounded = false; standing = null; pounding = 0;
    vel.set(0, 0, 0);
  }

  const kind = o.assist || tune.id === 'easy' || tune.id === 'normal';
  const block: Block = { x: 0, y: 0, z: 0, w: 0, d: 0, h: 0, round: false };
  const blockOf = (p: Platform) => { block.x = p.pos.x; block.y = p.pos.y; block.z = p.pos.z; block.w = p.def.w; block.d = p.def.d ?? p.def.w; block.h = p.def.h ?? 1.2; block.round = !!p.def.round; return block; };
  const rayAim = new R.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });

  /** Moves Bolt without stopping him. */
  function setFeet(x: number, y: number, z: number) {
    feet.set(x, y, z);
    playerBody.setNextKinematicTranslation({ x, y: y + PLAYER.half + PLAYER.radius + 0.02, z });
  }
  function catchEdge() {
    for (const p of platforms) {
      if (p.gone || Math.abs(p.pos.y - feet.y) > 0.3) continue;
      const to = ledgeNudge(blockOf(p), feet, vel);
      if (!to) continue;
      // Is there room to stand there? The first thing below head height must be this top
      const down = groundAt(to.x, to.y + 1.5, to.z, 2);
      if (down && Math.abs(down.timeOfImpact - 1.5) < 0.05) return to;
    }
    return null;
  }
  function clip(x: number, y: number, z: number) {
    for (const p of platforms) {
      const s = p.gone ? null : headSlide(blockOf(p), { x, y, z });
      if (!s) continue;
      const len = Math.hypot(s.x, s.z);
      rayAim.origin = { x, y: y - 0.4, z }; rayAim.dir = { x: s.x / len, y: 0, z: s.z / len };
      if (!world.castRay(rayAim, len + PLAYER.radius, true, undefined, undefined, playerCol)) return s;
    }
    return null;
  }

  // ---------------------------------------------------------------- silliness, and a lift
  let pranked = false;
  function prank(what: Prank) {
    if (pranked) return;
    pranked = true;
    o.onSilly?.(what);
    o.say?.(PRANKS[what].line, 2600);
    const pop = (at: THREE.Vector3) => puff(at, '#FFFFFF', 5, 1.6, 1.4, 0.4);
    if (what === 'hats') for (const t of treesAt) {
      const high = new THREE.Box3().setFromObject(t).max.y, s = t.userData.size as number, hat = topHat(s);
      hat.position.set(t.position.x, high - 0.12 * s, t.position.z); hat.rotation.z = 0.12;
      scene.add(hat); pop(hat.position);
    } else if (what === 'moustaches') {
      for (const e of enemies) if (e.def.type === 'gloopy' || e.def.type === 'sticky') { const m = moustache(); m.position.set(0, 0.24, 0.5); e.group.add(m); pop(e.pos); }
    } else if (what === 'kazoo') setKazoo(true);
    else updates.push(cloudSheep(scene, cloudAt));
  }

  const falls = fallCounter(o.assist || tune.id === 'easy' ? LIFT.easy : LIFT.falls);
  let lift: { board(): void; remove(): void; to: THREE.Vector3; at: THREE.Vector3 } | null = null, lifted = false, due: V3 | null = null;
  function noLift() { if (!lift) return; lift.remove(); lift = null; o.onLift?.(null); }
  /** Bolt has just been put back after a fall: is it time for Pip to help? */
  function offerLift() {
    if (!due || finished) return;
    const isle = nextIsland(def, due);
    due = null;
    if (!isle) return;
    noLift();
    const to = new THREE.Vector3(...landingSpot(def, isle)).setY(isle.at[1] + 0.9);
    // Beside Bolt, over solid ground if there is any, but not so near that he's in it at once
    const at = new THREE.Vector3(feet.x, feet.y + 1.1, feet.z - 2.4);
    for (const [x, z] of [[2.3, 0], [-2.3, 0], [1.7, -1.7], [-1.7, -1.7], [0, -2.4], [0, 2.4]]) if (groundAt(feet.x + x, feet.y + 0.6, feet.z + z, 1)) { at.set(feet.x + x, feet.y + 1.1, feet.z + z); break; }
    const b = kit.addBubble(at, to, { hump: 2.5, done: () => { lift = null; o.onLift?.(null); } });
    lift = { to, at, remove: b.remove, board: () => { if (celebrate > 0) return; lifted = true; b.board(); o.onLift?.(null); } };
    o.onLift?.(lift.board);
    o.say?.('Want a lift?', 2600);
  }

  function hurt(from: THREE.Vector3) {
    if (hurtT > 0 || celebrate > 0 || kit.riding) return;
    hurtT = 1.3;
    sfx('oops');
    const away = new THREE.Vector3(feet.x - from.x, 0, feet.z - from.z);
    if (away.lengthSq() < 1e-3) away.set(0, 0, 1);
    away.normalize().multiplyScalar(6);
    vel.set(away.x, 7, away.z);
    shake = Math.max(shake, jolt(0.12));
    if (gear.shield) {
      // The bubble takes the first one
      gear.pop(); sfx('pop');
      puff(feet.clone().setY(feet.y + 0.7), PAL.eye, 16, 3.4, 2, 0.5);
    } else if (!gentle) hearts.lose('bump');
  }

  // No game over: out of hearts, Bolt pops back with full ones
  const hearts = createHearts({ max: maxHearts, timers, onChange: (n) => { if (!o.safe) o.onHearts?.(n, maxHearts); }, onOut: outOfHearts });

  /** Out of hearts: Normal goes back to the last checkpoint; Hard and Expert start the level again. */
  function outOfHearts() {
    if (finished) return; // the flag came first
    if (tune.restartLevel && !def.boss) {
      respawnPoint = start.clone();
      for (const c of cps) resetCheckpoint(c);
      o.say?.('Out of hearts! Back to the start!', 2200);
    } else o.say?.('Beep! Let\'s try again!', undefined, 'chatter');
    setPlayer(respawnPoint);
    offerLift();
    puff(respawnPoint.clone().setY(respawnPoint.y + 0.6), '#FFFFFF', 12, 2, 2);
  }

  function fellOff() {
    sfx('whoosh');
    if (kind && !o.safe && !hearts.recovering && falls.fell(lastSafe)) due = lastSafe.toArray() as V3;
    if (gentle) {
      setPlayer(lastSafe);
      o.say?.('Whoops! Pip caught you!', 1800, 'chatter');
    } else {
      hurtT = 1.0;
      // Already out of hearts and about to pop back: just keep Bolt out of the drop until then
      if (hearts.recovering) { setPlayer(respawnPoint); return; }
      if (hearts.lose('fall')) return;
      setPlayer(respawnPoint);
      o.say?.('Whoops!', 1400, 'chatter');
    }
    hurtT = 1.0;
    offerLift();
    puff(feet.clone().setY(feet.y + 0.6), '#FFFFFF', 12, 2, 2);
  }

  let finished = false;
  /** Seconds since the flag, and who is dancing. */
  let partyT = 0, dancers: typeof bots = [];
  function finishLevel() {
    if (finished) return;
    finished = true;
    noLift();
    celebrate = 99;
    sfx('cheer');
    o.onTime?.(time);
    const ghost = rec.done(time);
    // The friends found on this go drop in for a dance
    partyT = 0;
    const friends = bots.filter((b) => b.freed), wait = flag ? partyTime(friends.length) : PARTY.calm;
    if (wait === PARTY.full) dancers = friends;
    if (flag) { cannons(puff, flag.group.position); sfx('boing'); }
    timers.after(wait, () => o.onComplete?.({ bolts: boltsGot, placed: placedGot, rescued: [...runRescued], gear: gearGot, time, heartsLost: hearts.lost, lifted, ghost }));
  }

  // ---------------------------------------------------------------- frame
  const camOff = new THREE.Vector3(0, def.camera?.height ?? 6.3, def.camera?.back ?? 10.4);
  const home = { height: camOff.y, back: camOff.z, lookAhead: 0, side: 0 }, held = start.clone();
  const camRay = new R.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
  const camLook = new THREE.Vector3().copy(start);
  const tmp2 = new THREE.Vector3();
  let camFloor = start.y, ahead = 0;
  let wide = 0;
  const wideAt = new THREE.Vector3();
  camera.position.copy(start).add(camOff);
  camera.lookAt(start);
  const tmp = new THREE.Vector3();
  let acc = 0;
  const FEET = PLAYER.half + PLAYER.radius + 0.02;
  const taps = pressOnce<'a' | 'b'>();

  function step(dt: number) {
    time += dt;
    // Moving platforms
    for (const p of platforms) {
      if (!p.moving || !p.def.move) continue;
      const k = (1 - Math.cos(((time + (p.def.move.phase ?? 0)) / p.def.move.period) * Math.PI * 2)) / 2;
      const next = tmp.lerpVectors(p.from, p.to, k);
      p.delta.subVectors(next, p.pos);
      p.pos.copy(next);
      const h = p.def.h ?? 1.2;
      p.body.setNextKinematicTranslation({ x: next.x, y: next.y - h / 2, z: next.z });
      p.mesh.position.copy(next);
    }

    kit.before(dt);
    if (seat) {
      setFeet(seat.x, seat.y, seat.z);
      vel.set(0, 0, 0); grounded = wasGrounded = false; standing = null; jumps = 1; pounding = 0; airTime += dt; buffer = coyote = 0;
      return;
    }
    // Floating along in a bubble
    const ride = kit.ride(feet, frozen || celebrate > 0 || pounding > 0, dt);
    if (ride) {
      setFeet(ride.feet.x, ride.feet.y, ride.feet.z);
      vel.set(0, ride.popped ? 6 : 0, 0);
      grounded = wasGrounded = false; standing = null; jumps = ride.popped ? 1 : 0; airTime += dt; buffer = coyote = 0;
      return;
    }
    const grip = grounded ? (honey.under(feet) ? HONEY : kit.grip(feet)) : { speed: 1, jump: 1 };

    // Input → wanted velocity (camera looks down -z, so stick up = -z)
    const mx = frozen || celebrate > 0 ? 0 : input.move.x;
    const mz = frozen || celebrate > 0 ? 0 : -input.move.y;
    const wantLen = Math.min(1, Math.hypot(mx, mz));
    const speed = MOVE.speed * (o.assist ? 0.95 : 1) * grip.speed;
    const accel = grounded ? MOVE.accelGround : MOVE.accelAir;
    if (pounding <= 0) {
      const tx = mx * speed, tz = mz * speed;
      const ax = tx - vel.x, az = tz - vel.z;
      const a = wantLen > 0.05 ? accel : grounded ? MOVE.friction : MOVE.accelAir * 0.4;
      const al = Math.hypot(ax, az);
      if (al > 0) {
        const s = Math.min(al, a * dt) / al;
        vel.x += ax * s; vel.z += az * s;
      }
      if (wantLen > 0.1) facing = Math.atan2(mx, mz);
    }

    // Jump with buffer, coyote time and a double jump
    if (!frozen && celebrate <= 0 && taps.take('a')) buffer = JUMP.buffer;
    buffer = Math.max(0, buffer - dt);
    coyote = grounded ? JUMP.coyote : Math.max(0, coyote - dt);
    if (buffer > 0 && pounding <= 0) {
      if (grounded || coyote > 0) {
        vel.y = JUMP.v1 * grip.jump; jumps = 1; buffer = 0; coyote = 0; grounded = false; jumpHeld = true;
        squash = -0.25; sfx('jump');
        puff(feet.clone().setY(feet.y + 0.05), '#FFFFFF', 5, 1.4, 0.6, 0.35);
      } else if (jumps < 2) {
        vel.y = JUMP.v2 * (gadgets.has('boots') ? BOOTS.jump : 1); jumps = 2; buffer = 0; jumpHeld = false;
        squash = -0.2; sfx('jump2');
        puff(feet.clone().setY(feet.y + 0.2), '#F5A524', 6, 0.8, -2.5, 0.4, 0.9);
        puff(feet.clone().setY(feet.y + 0.2), '#FFF1A8', 4, 0.5, -3, 0.3, 0.6);
      }
    }
    if (jumpHeld && !input.held('a') && vel.y > 0) { vel.y *= JUMP.cut; jumpHeld = false; }
    if (vel.y <= 0) jumpHeld = false;

    // B: spin on the ground, ground-pound in the air
    spinCd = Math.max(0, spinCd - dt);
    if (!frozen && celebrate <= 0 && taps.take('b')) {
      if (canBonk({ grounded, bonking: pounding > 0, airTime, above, rising: vel.y })) {
        pounding = 1; poundHang = POUND.hang; vel.set(0, 0, 0); sfx('spin');
      } else if (grounded && spinT <= 0 && spinCd <= 0) {
        spinT = SPIN.time; sfx('spin');
      }
    }
    if (spinT > 0) { spinT -= dt; if (spinT <= 0) spinCd = SPIN.cooldown; }

    // Gravity
    if (pounding > 0) {
      floating = false;
      if (poundHang > 0) { poundHang -= dt; vel.y = 0; } else vel.y = -POUND.speed;
    } else {
      const was = floating;
      floating = gadgets.has('brolly') && !grounded && vel.y <= 0 && !frozen && celebrate <= 0 && input.held('a');
      if (floating && !was) sfx('whirr');
      if (floating) vel.y = floatDown(vel.y, JUMP.gravityDown, dt);
      else vel.y -= (vel.y > 0 ? JUMP.gravityUp : JUMP.gravityDown) * dt;
      vel.y = Math.max(vel.y, -JUMP.maxFall);
      vel.y = kit.lift(feet, vel.y, grounded, dt);
    }

    // Move through the world
    if (standing?.moving) floor.copy(standing.delta); else floor.set(0, 0, 0);
    kit.carry(standing, feet, dt, floor);
    const desired = { x: vel.x * dt + floor.x, y: vel.y * dt + floor.y, z: vel.z * dt + floor.z };
    const { moved, floor: onFloor } = glide(cc, playerCol, desired);
    const cur = playerBody.translation();
    const next = { x: cur.x + moved.x, y: cur.y + moved.y, z: cur.z + moved.z };
    const up = floor.y > 0 && standing && vel.y <= 0 ? rideUp(next.y - FEET, standing.pos.y) : null;
    if (up !== null) next.y = up + FEET;
    playerBody.setNextKinematicTranslation(next);
    feet.set(next.x, next.y - FEET, next.z);

    wasGrounded = grounded;
    grounded = (onFloor && vel.y <= 0.01) || up !== null;
    airTime = grounded ? 0 : airTime + dt;
    // Bumped head: a clipped edge slides Bolt round it, anything more stops the jump
    if (vel.y > 0 && moved.y < desired.y * 0.5) {
      const slide = clip(next.x, next.y + PLAYER.half + PLAYER.radius, next.z);
      if (slide) setFeet(feet.x + slide.x, feet.y, feet.z + slide.z); else vel.y = 0;
    }
    // Only just missed it: up onto the edge (not on Hard or Expert)
    if (kind && !grounded && vel.y < 0 && pounding <= 0) {
      const to = catchEdge();
      if (to) { setFeet(to.x, to.y, to.z); vel.y = 0; }
    }
    // Blocked sideways: stop pushing into walls
    if (Math.abs(moved.x - desired.x) > 1e-3 && Math.abs(desired.x) > 1e-4) vel.x *= 0.5;
    if (Math.abs(moved.z - desired.z) > 1e-3 && Math.abs(desired.z) > 1e-4) vel.z *= 0.5;

    // What are we standing on?
    standing = null; onMushroom = null;
    const hit = groundAt(feet.x, feet.y + 0.3, feet.z, 0.6);
    if (hit) {
      const h = hit.collider.handle;
      standing = colliderToPlatform.get(h) ?? null;
      if (bouncers.has(h) && vel.y <= 0.01 && (grounded || hit.timeOfImpact < 0.4)) onMushroom = h;
    }

    if (onMushroom !== null) {
      const b = bouncers.get(onMushroom)!;
      vel.y = b.up * (gadgets.has('boots') ? BOOTS.bounce : 1); jumps = 1; grounded = false; pounding = 0; jumpHeld = false;
      squash = -0.35; sfx(b.sound);
      b.root.userData.squish = 1;
    } else if (grounded) {
      if (!wasGrounded) {
        // Landing
        squash = Math.min(0.35, 0.12 + Math.abs(vel.y) * 0.01);
        if (pounding > 0) {
          sfx('pound'); shake = Math.max(shake, jolt(0.2));
          puff(feet.clone().setY(feet.y + 0.1), '#FFFFFF', 14, 4, 0.8, 0.5, 1.3);
          for (const e of enemies) if (e.alive && e.pos.distanceTo(feet) < POUND.radius) bonk(e, 'pound');
          kit.land(feet, true);
          boss?.onPound(feet);
        } else {
          kit.land(feet, false);
          sfx('land');
          puff(feet.clone().setY(feet.y + 0.05), '#FFFFFF', 4, 1.2, 0.4, 0.3);
        }
      }
      // A boss that has just been Bonked bounces him off again
      if (vel.y > 0) grounded = false; else { vel.y = 0; jumps = 0; }
      pounding = 0;
      kit.stand(standing, feet);
      // Remember a safe spot well inside a still platform
      safeTimer -= dt;
      if (safeTimer <= 0 && standing && !standing.moving) {
        safeTimer = 0.25;
        const ok = [[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]].every(([dx, dz]) => !!groundAt(feet.x + dx, feet.y + 0.3, feet.z + dz, 0.6));
        if (ok) lastSafe.copy(feet);
      }
    }

    if (feet.y < def.killY) fellOff();
    if (kit.riding && lift && !lifted) { lifted = true; o.onLift?.(null); }
    // Got there without it, or gone off somewhere else
    if (lift && !kit.riding && grounded && (feet.distanceTo(lift.to) < 3.4 || feet.z < lift.to.z || feet.distanceTo(lift.at) > 16)) noLift();
  }

  stage.onFrame((dtRaw, t) => {
    input.update();
    if (input.pressed('pause')) o.onPause?.();
    taps.frame({ a: input.pressed('a'), b: input.pressed('b') });
    acc += dtRaw;
    let steps = 0;
    while (acc >= FIXED && steps < 4) { step(FIXED); taps.done(); world.step(); acc -= FIXED; steps++; }
    if (steps === 4) acc = 0;
    const dt = dtRaw;

    // Bolt's look: face, squash and stretch, spin, blink of hurt
    let dr = facing - bolt.group.rotation.y;
    dr = Math.atan2(Math.sin(dr), Math.cos(dr));
    bolt.group.rotation.y += dr * Math.min(1, dt * 14);
    bolt.group.position.copy(feet);
    if (!finished) {
      rec.add(time, feet.x, feet.y, feet.z, bolt.group.rotation.y);
      o.onTime?.(time);
    }
    if (ghostBot && o.ghost) {
      const g = ghostAt(o.ghost, time);
      ghostBot.group.visible = !!g;
      if (g) { ghostBot.group.position.set(g.x, g.y, g.z); ghostBot.group.rotation.y = g.facing; }
    }
    squash += (0 - squash) * Math.min(1, dt * 10);
    const s = squash;
    bolt.body.scale.set(1 + s * 0.6, 1 - s, 1 + s * 0.6);
    if (!grounded) bolt.body.scale.set(1 - Math.max(0, vel.y) * 0.01, 1 + Math.max(0, vel.y) * 0.02, 1 - Math.max(0, vel.y) * 0.01);
    bolt.body.rotation.y = spinT > 0 ? (1 - spinT / SPIN.time) * Math.PI * 4 : 0;
    bolt.body.rotation.x = pounding > 0 && poundHang > 0 ? (1 - poundHang / POUND.hang) * Math.PI * 2 : 0;
    const walk = grounded ? Math.hypot(vel.x, vel.z) / MOVE.speed : 0;
    const swing = Math.sin(t * 14) * 0.7 * walk;
    bolt.legs[0].rotation.x = swing; bolt.legs[1].rotation.x = -swing;
    bolt.arms[0].rotation.x = -swing; bolt.arms[1].rotation.x = swing;
    if (!grounded) { bolt.arms[0].rotation.z = -0.9; bolt.arms[1].rotation.z = 0.9; } else { bolt.arms[0].rotation.z = 0; bolt.arms[1].rotation.z = 0; }
    if (celebrate > 0) {
      bolt.arms[0].rotation.z = -2.6 + Math.sin(t * 12) * 0.3; bolt.arms[1].rotation.z = 2.6 - Math.sin(t * 12) * 0.3;
      bolt.body.position.y = Math.abs(Math.sin(t * 8)) * 0.5;
      facing = 0;
    } else if (cheerT > 0) {
      cheerT -= dt;
      bolt.arms[0].rotation.z = -2.6; bolt.arms[1].rotation.z = 2.6;
      bolt.body.position.y = grounded ? Math.abs(Math.sin(cheerT * 9)) * 0.22 : 0;
    } else bolt.body.position.y = 0;
    // Nobody playing: a yawn, a yo-yo, a sit down
    const busy = !grounded || !wasGrounded || celebrate > 0 || hurtT > 0 || frozen || kit.riding || input.held('a') || input.held('b') || Math.hypot(vel.x, vel.z) > 0.15 || Math.hypot(input.move.x, input.move.y) > 0.1;
    const before = still;
    still = busy ? 0 : still + dt;
    if (still > IDLE.yawn && still <= IDLE.sit + 1) facing = 0;
    if (before < IDLE.joke && still >= IDLE.joke) o.onIdle?.();
    antic = antics.frame(bolt, still, t);
    if (finished) partyT += dt;
    hurtT = Math.max(0, hurtT - dt);
    bolt.group.visible = hurtT <= 0 || Math.floor(t * 16) % 2 === 0;
    if (Math.floor(t * 8) % 24 === 0) bolt.eyes.forEach((e) => (e.scale.y = 0.2)); else bolt.eyes.forEach((e) => (e.scale.y = 1.35));

    // Blob shadow under Bolt
    const g = groundAt(feet.x, feet.y + 0.3, feet.z, 30);
    above = g ? g.timeOfImpact - 0.3 : 30;
    if (g) {
      const gy = feet.y + 0.3 - g.timeOfImpact;
      shadowBlob.visible = true;
      shadowBlob.position.set(feet.x, gy + 0.02, feet.z);
      const k = Math.max(0.35, 1 - (feet.y - gy) * 0.12);
      shadowBlob.scale.setScalar(k);
      (shadowBlob.material as THREE.MeshBasicMaterial).opacity = 0.22 * k;
    } else shadowBlob.visible = false;
    // In the air, a ring shows where he'll land. No ring means there's nothing there
    const ringTo = g && !grounded && above > 0.8 ? 1 : 0;
    ringSee += Math.max(-dt / 0.1, Math.min(dt / 0.1, ringTo - ringSee));
    landRing.visible = ringSee > 0.01 && !!g;
    if (g && landRing.visible) {
      landRing.position.set(feet.x, feet.y + 0.3 - g.timeOfImpact + 0.05, feet.z);
      landRingMat.opacity = ringSee;
    }

    // B is a spin on the ground and a Bonk in the air: the button shows which
    const inAir = pounding > 0 || canBonk({ grounded, bonking: false, airTime, above, rising: vel.y });
    const nowBonk = !!boss?.dizzy();
    if (action !== `${inAir}${nowBonk}`) { action = `${inAir}${nowBonk}`; o.onAction?.(inAir, nowBonk); }

    // Bolts
    const centre = tmp.copy(feet).setY(feet.y + 0.7);
    const reach = o.assist ? 1.05 : 0.85;
    const [pullFrom, pull] = gadgets.has('magnet') ? [MAGNET.reach, MAGNET.pull] : o.assist ? [2.2, 4] : [0, 0];
    for (let i = 0; i < boltPos.length; i++) {
      if (!boltAlive[i]) { dummy.scale.setScalar(0); }
      else {
        const p = boltPos[i];
        if (pull && p.distanceTo(centre) < pullFrom) p.lerp(centre, Math.min(1, dt * pull));
        if (p.distanceTo(centre) < reach) {
          boltAlive[i] = false; boltsGot++; placedGot++; chime(); o.onBolt?.(boltsGot, placedGot);
          effects.push(sparkleBurst(scene, p.clone(), '#FFF1A8'));
          dummy.scale.setScalar(0);
        } else {
          dummy.position.set(p.x, p.y + Math.sin(t * 3 + i) * 0.08, p.z);
          dummy.rotation.set(0, t * 2.5 + i * 0.4, 0);
          dummy.scale.setScalar(1);
        }
      }
      if (!boltAlive[i]) dummy.position.set(0, -999, 0);
      dummy.updateMatrix();
      boltMesh.setMatrixAt(i, dummy.matrix);
    }
    boltMesh.instanceMatrix.needsUpdate = true;
    for (let i = drops.out.length - 1; i >= 0; i--) {
      const b = drops.out[i];
      b.v.y -= 20 * dt;
      b.m.position.addScaledVector(b.v, dt);
      if (b.m.position.y < b.settle) { b.m.position.y = b.settle; b.v.set(0, 0, 0); }
      b.m.rotation.y += dt * 4;
      if (gadgets.has('magnet') && b.m.position.distanceTo(centre) < MAGNET.reach) b.m.position.lerp(centre, Math.min(1, dt * MAGNET.pull));
      if (b.m.position.distanceTo(centre) < reach + 0.2) {
        drops.give(i);
        boltsGot++; chime(); o.onBolt?.(boltsGot, placedGot);
      }
    }

    // Tinkerbots
    let nearBot = Infinity;
    for (const b of bots) {
      const p = b.m.group.position;
      if (!b.freed) {
        b.m.goo.scale.setScalar(1 + Math.sin(t * 3 + p.x) * 0.04);
        b.m.bot.body.rotation.z = Math.sin(t * 2 + p.z) * 0.08;
        if (b.friend) b.m.bot.arms[0].rotation.z = -2.3 + Math.sin(t * 9) * 0.35;
        const d = p.distanceTo(feet);
        nearBot = Math.min(nearBot, d);
        if (d < 1.3 && celebrate <= 0) {
          const first = !rescued.has(b.def.id);
          b.freed = true; b.t = 0; b.dance = first ? DANCE.first : DANCE.again; cheerT = first ? 1.1 : 0.5;
          rescued.add(b.def.id); runRescued.add(b.def.id);
          b.m.goo.visible = false;
          sfx(first ? 'sploot' : 'pop'); if (first) timers.after(0.22, () => sfx('rescue'));
          puff(p.clone().setY(p.y + 0.6), '#C9A7FF', first ? 18 : 8, first ? 4.5 : 3, first ? 4 : 3, 0.6, first ? 1.5 : 1.2);
          if (first) puff(p.clone().setY(p.y + 0.8), PAL.gloop, 10, 3.2, 5, 0.7, 0.9);
          if (first && b.def.tool === 'can') effects.push(sprout(scene, p));
          effects.push(sparkleBurst(scene, p.clone().setY(p.y + 0.8), '#FFFFFF'));
          if (first) { effects.push(sparkleBurst(scene, p.clone().setY(p.y + 1.4), '#FFD84D')); }
          o.onRescue?.(b.def.id, first, [...runRescued]);
          const left = bots.filter((x) => !x.freed).length;
          const more = left ? `${left} more to find!` : 'All Tinkerbots found! Now the flag!';
          o.say?.(first ? `${left ? 'Yay! ' : ''}${more}` : `Thanks again! ${more}`);
        }
      } else if (dancers.includes(b)) {
        // Back again, in the line behind Bolt
        const { turn, kick } = conga(dancers.indexOf(b), partyT, feet, b.m.group.position);
        b.m.group.visible = true;
        b.m.bot.group.position.y = 0; b.m.bot.group.rotation.y = turn;
        b.m.bot.arms[0].rotation.set(0, 0, -1.6 - kick * 0.9); b.m.bot.arms[1].rotation.set(0, 0, 1.6 - kick * 0.9);
        b.m.bot.legs[0].rotation.x = kick * 0.7; b.m.bot.legs[1].rotation.x = -kick * 0.7;
      } else if (b.t < b.dance + 1.8) {
        // Its own little dance, then it rockets off home to the workshop
        b.t += dt;
        const bt = b.t;
        if (bt < b.dance) jobDance(b.m.bot, b.def.tool, bt, b.dance, dt, puff, pipTarget.copy(p).setY(p.y + 1));
        else {
          b.m.bot.arms[0].rotation.z = -2.5; b.m.bot.arms[1].rotation.z = 2.5; b.m.bot.group.position.y = 0;
          p.y += dt * (bt - b.dance + 0.1) * 9;
          if (Math.random() < 0.7) puff(p, Math.random() < 0.6 ? b.def.colour : PAL.lamp, 1, 0.3, -2, 0.45, 0.8);
        }
        if (bt >= b.dance + 1.8) b.m.group.visible = false;
      }
    }
    // Bolt's lamp glows when a Tinkerbot is near
    const glow = nearBot < 7 ? 1 - nearBot / 7 : 0;
    bolt.lampMat.emissive.setRGB(0.72 + glow * 0.3, 0.52 + glow * 0.4, 0.05 + glow * 0.2);
    bolt.lampMat.emissiveIntensity = 0.6 + glow * 2.2 + (glow > 0 ? Math.sin(t * 10) * glow * 0.6 : 0);

    // Golden Gear
    if (gearObj && !gearGot) {
      gearObj.rotation.y += dt * 1.6;
      gearObj.position.y = (def.gear![1]) + Math.sin(t * 2) * 0.12;
      if (gearObj.position.distanceTo(centre) < 1.2) {
        gearGot = true; gearObj.visible = false; sfx('gear');
        effects.push(sparkleBurst(scene, gearObj.position.clone(), '#FFD84D'));
        o.onGear?.(!o.gearAlready);
        o.say?.('The Golden Gear! Shiny!');
      }
    }

    // Checkpoints
    for (const c of cps) {
      if (!c.on && c.c.group.visible && c.at.distanceTo(feet) < 1.6) {
        c.on = true; respawnPoint = c.at.clone(); sfx('checkpoint');
        c.c.lamp.color.set('#7BC74D'); c.c.lamp.emissive.set('#5DB143');
        c.c.cloth.color.set(PAL.boltBlue);
        effects.push(sparkleBurst(scene, c.at.clone().setY(c.at.y + 1.8), '#BFE6FF'));
        if (!o.assist) hearts.refill();
      }
      c.c.flag.rotation.y = Math.sin(t * 3 + c.at.z) * 0.2;
    }

    // Finish flag
    if (flag) {
      const pos = flag.flag.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = (i % 13) / 12;
        pos.setZ(i, Math.sin(t * 5 + x * 4) * 0.12 * x);
      }
      pos.needsUpdate = true;
      if (finished && partyT < 1.4) flag.group.rotation.y = (1 - (1 - partyT / 1.4) ** 3) * Math.PI * 4;
      if (!finished && flag.group.position.distanceTo(feet) < 1.7) {
        finishLevel();
        effects.push(sparkleBurst(scene, flag.group.position.clone().setY(flag.group.position.y + 3), '#FFF1A8'));
      }
    }

    // Baddies
    for (const e of enemies) {
      if (e.alive) {
        e.update(e, dt, t);
        const dx = feet.x - e.pos.x, dz = feet.z - e.pos.z;
        const flat = Math.hypot(dx, dz);
        const yRel = feet.y - e.pos.y;
        if (flat < e.radius + PLAYER.radius + 0.1 && yRel > -0.8 && yRel < e.height + 0.2) {
          if (pounding > 0) bonk(e, 'pound');
          else if (vel.y < -0.5 && yRel > e.height * 0.45) {
            bonk(e, 'stomp'); vel.y = 9.5; jumps = 1; squash = -0.25;
          } else if (spinT > 0) bonk(e, 'spin');
          else hurt(e.pos);
        } else if (spinT > 0 && flat < SPIN.radius && Math.abs(yRel) < 1.2) bonk(e, 'spin');
      } else if (e.popT > 0) {
        e.popT += dt;
        const k = e.popT;
        e.group.scale.set(1 + Math.sin(k * 20) * 0.2 * Math.max(0, 1 - k), Math.max(0.05, 1 - k * 1.2), 1 + Math.sin(k * 20) * 0.2 * Math.max(0, 1 - k));
        e.group.position.y += dt * (k > 0.4 ? 3 : 0);
        if (k > 1.1) { e.group.visible = false; e.popT = 0; }
      }
    }

    // Boss
    boss?.update(dt, t, feet, vel, { pounding: pounding > 0, grounded, hurt: (from) => hurt(from ?? boss!.position()), bounce: (v) => { vel.y = v; jumps = 1; pounding = 0; squash = -0.3; sfx('boing'); } });

    // Pads (hub)
    let inPad: string | null = null;
    for (const p of pads) if (Math.hypot(p.at.x - feet.x, p.at.z - feet.z) < p.r && feet.y < p.at.y + 0.6 && feet.y > p.at.y - 1) inPad = p.id;
    if (inPad !== padInside) {
      padInside = inPad;
      if (inPad) { sfx('pop'); o.onPad?.(inPad); } else o.onPadLeave?.();
    }

    // Pip: hovers by Bolt; with assist on, dots point the way
    pipTarget.set(feet.x + Math.sin(t * 0.7) * 0.6 - 1, feet.y + 2.1 + Math.sin(t * 2.2) * 0.15, feet.z + 0.9);
    if (antic === 'sit') pipTarget.set(feet.x, feet.y + 1.42, feet.z);
    pipModel.group.position.lerp(pipTarget, Math.min(1, dt * 3));
    pipModel.rotor.rotation.y += dt * 30;
    pipModel.group.lookAt(camera.position.x, pipModel.group.position.y, camera.position.z);
    let goal: THREE.Vector3 | null = null;
    if (o.assist && celebrate <= 0) {
      let near = Infinity;
      for (const b of bots) { const d = b.m.group.position.distanceTo(feet); if (!b.freed && d < near) { near = d; goal = b.m.group.position; } }
      if (!goal && flag) goal = flag.group.position;
    }
    const next = celebrate <= 0 && !goal ? o.guideTo?.() : undefined;
    if (next) goal = tmp2.set(...next);
    if (goal) {
      const from = pipModel.group.position;
      const to = dotEnd.copy(goal).setY(goal.y + 1);
      const dist = from.distanceTo(to);
      const len = Math.min(dist, 9);
      dir.copy(to).sub(from).normalize();
      dots.visible = true;
      for (let i = 0; i < DOTS_N; i++) {
        const k = ((i + ((t * 2) % 1)) / DOTS_N);
        const p = dotAt.copy(from).addScaledVector(dir, k * len);
        p.y += Math.sin(k * Math.PI) * Math.min(1.5, len * 0.15);
        const s = k * len > 0.6 && dist > 2 ? 1 - k * 0.5 : 0;
        dots.setMatrixAt(i, dotMx.makeScale(s, s, s).setPosition(p));
      }
      dots.instanceMatrix.needsUpdate = true;
    } else dots.visible = false;

    // Particles & effects
    puffs.update(dt);
    for (let i = effects.length - 1; i >= 0; i--) if (!effects[i](dt)) effects.splice(i, 1);
    for (const u of updates) u(dt, t);
    kit.frame(dt, t, feet);
    gear.frame(dt, t, { feet, floating: floating && !grounded, spinning: spinT > 0, hidden: !bolt.group.visible && hurtT <= 0 });
    if (celebrate > 0 && celebrate < 99) celebrate -= dt;

    // Camera: gentle lagging follow, looking a little ahead
    // Height only follows where Bolt lands (or a big climb or fall), so jumps don't bob the view
    if (grounded || feet.y < camFloor - 0.5 || feet.y > camFloor + 3) camFloor += (feet.y - camFloor) * Math.min(1, dt * cam(grounded ? 4 : 3));
    // Some places have their own view: ease over to it, and back again after
    const zone = def.cameras?.find(({ box: [a, b] }) => feet.x > a[0] && feet.x < b[0] && feet.y > a[1] && feet.y < b[1] && feet.z > a[2] && feet.z < b[2]) ?? home, ease = Math.min(1, dt * cam(4));
    camOff.x += ((zone.side ?? 0) - camOff.x) * ease; camOff.y += (zone.height - camOff.y) * ease; camOff.z += (zone.back - camOff.z) * ease; ahead += ((zone.lookAhead ?? 0) - ahead) * ease;
    // Calm: small steps this way and that don't move the view at all
    const slack = isCalm() ? 0.9 : 0, off = Math.hypot(feet.x - held.x, feet.z - held.z);
    if (off > slack) { const n = (off - slack) / off; held.x += (feet.x - held.x) * n; held.z += (feet.z - held.z) * n; }
    lookTarget.set(held.x * 0.9, camFloor + 1.1, held.z - ahead - (def.pads ? 3.5 : 1.8));
    // On one of the hub's paths: draw back to show where it goes
    let along: { from: V3; to: V3 } | null = null;
    for (const p of def.paths ?? []) if (nearLine(p.from, p.to, feet.x, feet.z) < 1.5) along = p;
    wide += ((along ? 1 : 0) - wide) * Math.min(1, dt * cam(1.6));
    if (along) wideAt.set((along.from[0] + along.to[0]) / 2, 0, (along.from[2] + along.to[2]) / 2);
    if (wide > 0.01) { lookTarget.x += (wideAt.x - lookTarget.x) * 0.45 * wide; lookTarget.z += (wideAt.z - 2 - lookTarget.z) * 0.45 * wide; }
    // At the flag: round to the front, for a good look at Bolt and his friends
    const party = finished && !!flag;
    if (party) lookTarget.set(feet.x - dancers.length * 0.45, feet.y + 1, feet.z);
    camLook.lerp(lookTarget, Math.min(1, dt * cam(5)));
    if (party) camWant.set(feet.x + 2.2, feet.y + 2.6, feet.z + 7.4);
    else camWant.copy(camLook).addScaledVector(camOff, 1 + wide * 0.3);
    // Never behind a wall or under the floor: come in closer instead
    camWant.y = Math.max(camWant.y, feet.y + 1.5);
    const eye = tmp2.set(feet.x, feet.y + 1.3, feet.z), way = dir.subVectors(camWant, eye), far = way.length();
    way.divideScalar(far);
    camRay.origin = { x: eye.x, y: eye.y, z: eye.z }; camRay.dir = { x: way.x, y: way.y, z: way.z };
    const wall = world.castRay(camRay, far, true, undefined, undefined, playerCol, undefined, (c) => { const q = colliderToPlatform.get(c.handle); return !!q && !q.moving; });
    if (wall) camWant.copy(eye).addScaledVector(way, Math.max(3.2, wall.timeOfImpact - 0.5));
    camera.position.lerp(camWant, Math.min(1, dt * cam(party ? 2.6 : 4)));
    shake = Math.max(0, shake - dt * 0.8);
    const sx = shake > 0 ? (Math.random() - 0.5) * shake * 0.5 : 0;
    const sy = shake > 0 ? (Math.random() - 0.5) * shake * 0.5 : 0;
    camera.lookAt(camLook.x + sx, camLook.y + sy, camLook.z);
    sun.position.set(feet.x + 6, feet.y + 14, feet.z + 7);
    sun.target.position.set(feet.x, feet.y, feet.z - 2);
    sun.target.updateMatrixWorld();

    o.onTick?.(dt);
  });

  hearts.refill();
  stage.start();
  const { greet } = o;
  if (greet) timers.after(greet.delay, () => o.say?.(greet.text, greet.ms));

  // Test hook for automated checks (only with ?test in the address).
  if (typeof location !== 'undefined' && location.search.includes('test')) {
    (window as any).__bolt = {
      teleport: (x: number, y: number, z: number) => setPlayer(new THREE.Vector3(x, y, z)),
      idle: (s: number) => { still = s; },
      fall: () => setPlayer(new THREE.Vector3(feet.x, def.killY - 1, feet.z)),
      push: (x: number, y: number, z: number) => vel.set(x, y, z),
      bonk: () => { pounding = 1; poundHang = 0; },
      spots: () => platforms.map((q) => [q.pos.x, q.pos.y, q.pos.z, q.gone ? 0 : 1]),
      boss: (n: number, ready?: boolean) => boss?.skip?.(n, ready),
      dizzy: () => boss?.dizzy() ? boss.position().toArray() : null,
      bossDrop: () => { if (boss) { const b = boss.position(); setPlayer(new THREE.Vector3(b.x, b.y + 4, b.z)); vel.y = -1; pounding = 1; poundHang = 0; } },
      platforms: () => platforms.filter((q) => q.moving).map((q) => [q.pos.x, q.pos.y, q.pos.z]),
      state: () => ({ x: feet.x, y: feet.y, z: feet.z, grounded, bolts: boltsGot, rescued: [...runRescued], gear: gearGot, ring: landRing.visible, hearts: hearts.now, heartsLost: hearts.lost, finished, time, ghost: ghostBot?.group.visible ? ghostBot.group.position.toArray() : null }),
    };
  }

  return {
    stage,
    wear(l) { look = l; redress(); },
    setGadgets(on) {
      gear.dispose();
      gadgets = on; gear = createGadgets(scene, on);
      redress();
    },
    hold(on) { frozen = on; input.reset(); },
    respawnAll() { setPlayer(start); },
    dispose() {
      if (disposed) return;
      disposed = true;
      timers.close();
      puffs.dispose();
      stage.dispose();
      world.free();
    },
  };
}

export type { Robot, V3 };
