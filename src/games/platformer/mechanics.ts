/**
 * The pieces a level is built from besides plain platforms: springs, buttons and what they
 * move, belts, turning gears, clouds, honey, wind and bubbles (LevelDef.kit). Each says what it
 * does by its shape and colour, and none of them can hurt or trap Bolt.
 *
 * world.ts asks the kit a few plain questions each step: is Bolt being carried, how sticky is
 * the floor, which way does the wind push. The kit never moves Bolt by itself.
 */
import * as THREE from 'three';
import { PAL } from '../../core/palette';
import type { sfx as Sfx } from '../../core/audio';
import type { Rapier } from '../../core/physics';
import type { Puff } from './fx';
import * as models from './kitModels';
import type { Piece, PlatformDef, V3, Prank } from './levels';

export interface Platform {
  def: PlatformDef;
  mesh: THREE.Object3D;
  body: InstanceType<Rapier['RigidBody']>;
  collider: InstanceType<Rapier['Collider']>;
  pos: THREE.Vector3;
  from: THREE.Vector3;
  to: THREE.Vector3;
  delta: THREE.Vector3;
  moving: boolean;
  /** Not there just now (a cloud that has faded). */
  gone?: boolean;
}
/** Something that throws Bolt back up. */
export interface Bouncer { root: THREE.Object3D; up: number; sound: Parameters<typeof Sfx>[0] }

export interface KitDeps {
  scene: THREE.Scene;
  R: Rapier;
  world: InstanceType<Rapier['World']>;
  /** Clouds stay put, and landing on a Bonk button is enough. */
  easy: boolean;
  /** Seconds are this much longer or shorter (1 = Normal). */
  pace: number;
  addPlatform(def: PlatformDef, mesh: THREE.Object3D, moving?: boolean): Platform;
  addBouncer(at: V3, r: number, h: number, b: Bouncer): void;
  sfx: typeof Sfx;
  puff: Puff;
  onButton?(id: string): void;
  /** A Silly Switch was Bonked. */
  onSilly?(prank: Prank): void;
}

export interface Kit {
  /** Moves lifts, bridges, gates and bubbles. First thing each step. */
  before(dt: number): void;
  /** In a bubble: where Bolt's feet are now. `popped` on the step it lets him go. */
  ride(feet: THREE.Vector3, busy: boolean, dt: number): { feet: THREE.Vector3; popped: boolean } | null;
  readonly riding: boolean;
  /** Adds how far the floor and the wind carry Bolt this step. */
  carry(on: Platform | null, feet: THREE.Vector3, dt: number, out: THREE.Vector3): void;
  /** Wind from below: the new upward speed. */
  lift(feet: THREE.Vector3, up: number, grounded: boolean, dt: number): number;
  /** How the floor slows him: 1 and 1 on plain ground. */
  grip(feet: THREE.Vector3): { speed: number; jump: number };
  stand(on: Platform | null, feet: THREE.Vector3): void;
  land(feet: THREE.Vector3, bonk: boolean): void;
  frame(dt: number, t: number, feet: THREE.Vector3): void;
  /** Sets off everything that listens for this. */
  trigger(id: string): void;
  /** One more bubble, till it is used or put away. `hump` takes it up and over. */
  addBubble(from: THREE.Vector3, to: THREE.Vector3, o: { hump: number; done(): void }): { board(): void; remove(): void };
  /** Bolt has been put back at a checkpoint. */
  respawn(): void;
}

export const SPRING_UP = 16 * Math.sqrt(1.4); // 1.4 times as high as a mushroom
export const CLOUD = { stays: 1.2, back: 2.5 };
export const HONEY = { speed: 0.55, jump: Math.SQRT1_2 }; // half as high
const FAN_UP = 5.5;
const BUBBLE_SPEED = 4;
const smooth = (k: number) => k * k * (3 - 2 * k);
const v3 = (a: V3) => new THREE.Vector3(...a);

export function createKit(pieces: Piece[], d: KitDeps): Kit {
  const { scene, R, world, sfx, puff } = d;
  /** Things a button sets off: k goes from 0 to 1 once. */
  const movers: { id: string; go: boolean; k: number; secs: number; move(k: number): void; done?(): void }[] = [];
  const buttons: { at: THREE.Vector3; id: string; kind: 'step' | 'bonk' | 'silly'; cap: THREE.Group; top: THREE.Mesh; down: number; pressed: boolean; again: boolean; prank?: Prank }[] = [];
  const belts = new Map<Platform, { x: number; z: number }>();
  const turners = new Map<Platform, number>();
  const clouds = new Map<Platform, { t: number; on: boolean }>();
  const pools: { at: THREE.Vector3; w: number; d: number }[] = [];
  const fans: { at: THREE.Vector3; dir: THREE.Vector3; reach: number; r: number; strength: number }[] = [];
  const bubbles: { from: THREE.Vector3; to: THREE.Vector3; m: THREE.Group; k: number; secs: number; rest: number ; hump: number; done?: () => void }[] = [];
  const looks: ((dt: number, t: number, feet: THREE.Vector3) => void)[] = [];
  let inBubble: (typeof bubbles)[number] | null = null;
  const tmp = new THREE.Vector3(), seat = new THREE.Vector3();
  const still = { speed: 1, jump: 1 };

  /** A platform that a button moves from one place to another. */
  function mover(id: string, p: Platform, from: THREE.Vector3, to: THREE.Vector3) {
    const h = p.def.h!;
    const put = (k: number) => {
      tmp.lerpVectors(from, to, smooth(k));
      p.delta.subVectors(tmp, p.pos);
      p.pos.copy(tmp);
      p.mesh.position.copy(tmp);
      p.body.setNextKinematicTranslation({ x: tmp.x, y: tmp.y - h / 2, z: tmp.z });
    };
    p.moving = false;
    movers.push({ id, go: false, k: 0, secs: Math.max(1.2, from.distanceTo(to) / 3), move: (k) => { p.moving = true; put(k); }, done: () => { p.moving = false; p.delta.set(0, 0, 0); } });
  }

  for (const p of pieces) {
    if (p.type === 'spring') {
      const m = models.spring(p.look);
      d.addBouncer(p.at, 0.95, 0.95, { root: m, up: SPRING_UP, sound: 'boing' });
    } else if (p.type === 'animal') {
      const m = models.animal(p.kind);
      const noise = p.kind === 'sheep' ? 'baa' as const : 'quack' as const;
      d.addBouncer(p.at, 0.7, 1.1, { root: m, up: 12, sound: noise });
      // A nudge from the side sends it round once
      let spin = 0;
      looks.push((dt, t, feet) => {
        const near = Math.abs(feet.y - p.at[1]) < 0.6 && Math.hypot(feet.x - p.at[0], feet.z - p.at[2]) < 1.12;
        if (near && spin <= 0) { spin = 1; sfx(noise); }
        else if (spin > 0) spin = Math.max(near ? 0.001 : 0, spin - dt / 0.7);
        m.rotation.y = Math.sin(t * 0.6 + p.at[0]) * 0.5 + smooth(1 - Math.min(1, spin)) * Math.PI * 2 * (spin > 0 ? 1 : 0);
      });
    } else if (p.type === 'button' || p.type === 'silly') {
      const kind = p.type === 'silly' ? 'silly' : p.mode;
      const b = models.button(kind);
      b.group.position.set(...p.at);
      scene.add(b.group);
      const hh = kind === 'step' ? 0.13 : 0.2;
      world.createCollider(R.ColliderDesc.cylinder(hh, 0.9), world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(p.at[0], p.at[1] + hh, p.at[2])));
      buttons.push({ at: v3(p.at), id: p.id, kind, cap: b.cap, top: b.top, down: 0, pressed: false, again: p.type === 'silly' || !!p.again, prank: p.type === 'silly' ? p.prank : undefined });
    } else if (p.type === 'gate') {
      const m = p.look === 'honey' ? models.honeyDoor(p.w, p.h) : models.gate(p.w, p.h);
      m.position.set(...p.at);
      scene.add(m);
      const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(p.at[0], p.at[1] + p.h / 2, p.at[2]));
      world.createCollider(R.ColliderDesc.cuboid(p.w / 2, p.h / 2, 0.2), body);
      movers.push({ id: p.listen, go: false, k: 0, secs: 1.4, move: (k) => {
        const y = p.at[1] - smooth(k) * (p.h + 0.1);
        m.position.y = y;
        body.setNextKinematicTranslation({ x: p.at[0], y: y + p.h / 2, z: p.at[2] });
      }, done: () => { m.visible = false; } });
    } else if (p.type === 'bridge' || p.type === 'lift') {
      const h = 0.6, to = v3(p.type === 'lift' ? p.to : p.at), from = v3(p.at);
      if (p.type === 'bridge') from.y -= 7;
      mover(p.listen, d.addPlatform({ at: from.toArray() as V3, w: p.w, d: p.d, h }, p.type === 'bridge' && p.look === 'rainbow' ? models.rainbow(p.w, p.d, h) : models.deck(p.w, p.d, h), true), from, to);
    } else if (p.type === 'conveyor') {
      const h = 0.7, m = models.conveyor(p.w, p.d, h, p.dir), l = Math.hypot(...p.dir) || 1, x = p.dir[0] / l, z = p.dir[1] / l;
      belts.set(d.addPlatform({ at: p.at, w: p.w, d: p.d, h }, m.group), { x: x * p.speed, z: z * p.speed });
      const back = x + z < 0 ? m.gap : 0;
      looks.push((_dt, t) => { const a = ((t * p.speed) % m.gap); m.arrows.position.set(x * a + (x < 0 ? back : 0), 0, z * a + (z < 0 ? back : 0)); });
    } else if (p.type === 'turner') {
      const h = 0.7, m = models.turner(p.r, h), w = (p.speed / 60) * Math.PI * 2 * d.pace;
      turners.set(d.addPlatform({ at: p.at, w: p.r * 2, round: true, h }, m), w);
      looks.push((dt) => { m.rotation.y += w * dt; });
    } else if (p.type === 'wobble') {
      const a = v3(p.from), b = v3(p.to), len = a.distanceTo(b), w = p.w ?? 2.2, alongX = Math.abs(b.x - a.x) > Math.abs(b.z - a.z);
      const mid = a.add(b).multiplyScalar(0.5), m = models.wobble(len, w);
      if (alongX) m.group.rotation.y = Math.PI / 2;
      const plat = d.addPlatform({ at: mid.toArray() as V3, w: alongX ? len : w, d: alongX ? w : len, h: 0.3 }, m.group);
      let deep = 0;
      looks.push((dt, t, feet) => {
        const on = Math.abs(feet.x - mid.x) < (alongX ? len : w) / 2 + 0.3 && Math.abs(feet.z - mid.z) < (alongX ? w : len) / 2 + 0.3 && Math.abs(feet.y - plat.pos.y) < 0.3;
        deep += ((on ? 1 : 0) - deep) * Math.min(1, dt * 7);
        const s = alongX ? feet.x - mid.x : feet.z - mid.z;
        for (const pl of m.planks) { const near = Math.exp(-((pl.position.z - s) ** 2) / 1.6); pl.position.y = -0.07 - deep * near * 0.16 + Math.sin(t * 2 + pl.position.z) * 0.015; }
      });
    } else if (p.type === 'cloudPuff') {
      const m = models.cloudPuff(p.w), plat = d.addPlatform({ at: p.at, w: p.w * 0.94, round: true, h: 0.5 }, m), c = { t: -1, on: true };
      clouds.set(plat, c);
      looks.push((dt) => {
        const to = c.on ? 1 - Math.max(0, c.t / CLOUD.stays) * 0.35 : 0.001;
        m.scale.setScalar(m.scale.x + (to - m.scale.x) * Math.min(1, dt * 9));
        m.visible = m.scale.x > 0.02;
      });
    } else if (p.type === 'honey') {
      const m = models.honey(p.w, p.d);
      m.position.set(...p.at);
      scene.add(m);
      pools.push({ at: v3(p.at), w: p.w, d: p.d });
    } else if (p.type === 'fan') {
      const dir = v3(p.dir).normalize(), m = models.fan(Math.min(p.r, 1.4), p.reach);
      m.group.position.set(...p.at);
      m.group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      scene.add(m.group);
      fans.push({ at: v3(p.at), dir, reach: p.reach, r: p.r, strength: p.strength });
      looks.push((dt) => {
        m.blades.rotation.y += dt * 14;
        for (const s of m.streaks) { s.position.y += dt * (3 + p.strength); if (s.position.y > p.reach) s.position.y = 0.3; }
      });
    } else if (p.type === 'bubble') {
      const m = p.look === 'kite' ? models.kite() : models.bubble(), from = v3(p.from), to = v3(p.to);
      m.position.copy(from);
      scene.add(m);
      const b = { from, to, m, k: 0, secs: from.distanceTo(to) / BUBBLE_SPEED, rest: 0, hump: 0, done: undefined as (() => void) | undefined };
      bubbles.push(b);
      looks.push((dt, t) => {
        m.visible = b.rest <= 0;
        const s = Math.min(1, m.scale.x + dt * 3);
        m.scale.set(s + Math.sin(t * 3) * 0.03, s + Math.cos(t * 3) * 0.03, s);
        if (inBubble !== b) m.position.y = b.from.y + Math.sin(t * 1.6) * 0.12;
      });
    }
  }

  function trigger(id: string) { for (const m of movers) if (m.id === id) m.go = true; }

  function press(b: (typeof buttons)[number]) {
    if (b.pressed) return;
    b.pressed = true;
    b.down = 1;
    if (!b.again) (b.top.material as THREE.MeshStandardMaterial).color.set(models.PRESSED);
    sfx('clunk');
    if (b.prank) { sfx('kazoo'); d.onSilly?.(b.prank); } else sfx('checkpoint');
    puff(tmp.copy(b.at).setY(b.at.y + 0.5), '#FFFFFF', 10, 3, 2, 0.5);
    trigger(b.id);
    d.onButton?.(b.id);
  }

  return {
    get riding() { return !!inBubble; },
    trigger,
    before(dt) {
      for (const m of movers) {
        if (!m.go || m.k >= 1) continue;
        m.k = Math.min(1, m.k + dt / m.secs);
        m.move(m.k);
        if (m.k >= 1) m.done?.();
      }
      for (const [p, c] of clouds) {
        if (c.t < 0) continue;
        c.t += dt;
        if (c.on && c.t >= CLOUD.stays) { c.on = false; p.gone = true; p.collider.setEnabled(false); puff(p.pos, '#FFFFFF', 8, 1.6, 0.8, 0.5, 1.4); }
        else if (!c.on && c.t >= CLOUD.stays + CLOUD.back) { c.on = true; c.t = -1; p.gone = false; p.collider.setEnabled(true); }
      }
      for (const b of bubbles) if (b.rest > 0) { b.rest -= dt; if (b.rest <= 0) { b.m.position.copy(b.from); b.m.scale.setScalar(0.01); } }
    },
    ride(feet, busy, dt) {
      if (!inBubble) {
        if (busy) return null;
        const b = bubbles.find((x) => x.rest <= 0 && tmp.copy(feet).setY(feet.y + 0.7).distanceTo(x.m.position) < 1.25);
        if (!b) return null;
        inBubble = b; b.k = 0;
        sfx('bubble');
      }
      const b = inBubble;
      b.k = Math.min(1, b.k + dt / b.secs);
      b.m.position.lerpVectors(b.from, b.to, smooth(b.k));
      b.m.position.y += Math.sin(b.k * Math.PI * 4) * 0.12 + Math.sin(b.k * Math.PI) * b.hump;
      seat.copy(b.m.position).setY(b.m.position.y - 0.7);
      const popped = b.k >= 1;
      if (popped) { puff(b.m.position, '#FFFFFF', 12, 3, 2, 0.45); sfx('pop'); b.rest = 1.5; inBubble = null; b.done?.(); }
      return { feet: seat, popped };
    },
    carry(on, feet, dt, out) {
      if (on) {
        const belt = belts.get(on), w = turners.get(on);
        if (belt) { out.x += belt.x * dt; out.z += belt.z * dt; }
        if (w) {
          // Round with the gear
          const x = feet.x - on.pos.x, z = feet.z - on.pos.z, c = Math.cos(w * dt), s = Math.sin(w * dt);
          out.x += x * c + z * s - x; out.z += z * c - x * s - z;
        }
      }
      for (const f of fans) if (Math.abs(f.dir.y) < 0.7 && inWind(f, feet)) { out.x += f.dir.x * f.strength * dt; out.z += f.dir.z * f.strength * dt; }
    },
    lift(feet, up, grounded, dt) {
      for (const f of fans) {
        if (f.dir.y < 0.7 || !inWind(f, feet)) continue;
        if (grounded) return 4;
        return up < FAN_UP ? Math.min(FAN_UP, up + (36 + f.strength) * dt) : up;
      }
      return up;
    },
    grip(feet) {
      for (const p of pools) if (Math.abs(feet.y - p.at.y) < 0.2 && ((feet.x - p.at.x) / (p.w / 2)) ** 2 + ((feet.z - p.at.z) / (p.d / 2)) ** 2 < 1) return HONEY;
      return still;
    },
    stand(on, feet) {
      const c = on && clouds.get(on);
      if (c && c.t < 0 && !d.easy) { c.t = 0; sfx('land'); }
      for (const b of buttons) if (b.kind === 'step' && Math.abs(feet.y - b.at.y) < 0.6 && Math.hypot(feet.x - b.at.x, feet.z - b.at.z) < 0.95) press(b);
    },
    land(feet, bonk) {
      for (const b of buttons) {
        if (b.kind === 'step' || Math.abs(feet.y - b.at.y) > 0.8) continue;
        const far = Math.hypot(feet.x - b.at.x, feet.z - b.at.z);
        // A Bonk that lands beside it still counts; on Easy so does a jump on top
        if (bonk ? far < 1.6 : d.easy && far < 1) press(b);
      }
    },
    frame(dt, t, feet) {
      for (const f of looks) f(dt, t, feet);
      for (const b of buttons) {
        const rest = b.kind === 'step' ? 0.1 : 0.2;
        if (b.again && b.pressed) { b.down -= dt * 1.2; if (b.down <= 0) { b.down = 0; b.pressed = false; } }
        b.cap.position.y += (0.18 - b.down * rest - b.cap.position.y) * Math.min(1, dt * 14);
        // One waiting to be Bonked bobs a little, to say "me!"
        b.cap.scale.y = b.pressed || b.kind === 'step' ? 1 : 1 + Math.max(0, Math.sin(t * 4)) * 0.18;
      }
    },
    addBubble(from, to, o) {
      const m = models.bubble(), ball = (m.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial;
      ball.color.set(PAL.yellow); ball.emissive.set(PAL.orange); ball.emissiveIntensity = 0.55;
      m.position.copy(from);
      m.scale.setScalar(0.01);
      scene.add(m);
      const b = { from: from.clone(), to: to.clone(), m, k: 0, secs: Math.min(5, from.distanceTo(to) / BUBBLE_SPEED), rest: 0, hump: o.hump, done: () => { away(); o.done(); } };
      const look = (dt: number, t: number) => { const s = Math.min(1, m.scale.x + dt * 3); m.scale.setScalar(s); if (inBubble !== b) m.position.y = b.from.y + Math.sin(t * 2.2) * 0.14; ball.emissiveIntensity = 0.5 + Math.sin(t * 5) * 0.2; };
      const away = () => { m.removeFromParent(); m.traverse((x) => (x as THREE.Mesh).geometry?.dispose()); const i = bubbles.indexOf(b), j = looks.indexOf(look); if (i >= 0) bubbles.splice(i, 1); if (j >= 0) looks.splice(j, 1); if (inBubble === b) inBubble = null; };
      bubbles.push(b); looks.push(look);
      return { board() { if (inBubble || !bubbles.includes(b)) return; inBubble = b; b.k = 0; sfx('bubble'); }, remove: away };
    },
    respawn() { if (inBubble) { inBubble.rest = 0.5; inBubble = null; } },
  };

  function inWind(f: (typeof fans)[number], feet: THREE.Vector3): boolean {
    tmp.copy(feet).setY(feet.y + 0.4).sub(f.at);
    const along = tmp.dot(f.dir);
    if (along < -0.3 || along > f.reach) return false;
    return tmp.addScaledVector(f.dir, -along).length() < f.r;
  }
}
