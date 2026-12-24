/**
 * Visitors from the games, out and about in Brick Town: Bolt walks the
 * high street, Bobbin the mouse potters by the Dragon Gate, two Pebblings
 * hop to and from the Burrow, Ember the dragon circles Dragon Mountain and a
 * Comet Couriers rocket zooms over now and then.
 *
 * Kept small: the characters come from the games' own model files (loaded
 * only when the town opens, and shared with the games), each walks a fixed
 * loop of points, and nothing is saved. They stop and wave when you come
 * close, and tapping one makes it say hello and invite you to its game.
 * Each one wears a name tag, so it is clear they are game characters.
 */
import * as THREE from 'three';
import { cone, cyl, mat, put, sphere } from './toy';
import { BUILDING_ICONS, playerTag } from './signs';

export interface Visitor {
  id: string;
  name: string;
  /** Who they say hello as, and which building they invite you to. */
  line: string;
  building: string;
  group: THREE.Group;
  tag: THREE.Sprite;
  /** Where they are (for "come close" and taps). */
  at: THREE.Vector3;
  flying: boolean;
  /** Say hello: a hop or a loop. */
  greet(): void;
}

export interface Visitors {
  list: Visitor[];
  update(dt: number, t: number, player: THREE.Vector3, night: boolean): void;
  /** The visitor a tapped object belongs to. */
  find(obj: THREE.Object3D | null): Visitor | null;
  dispose(): void;
}

export type Pose = { walking: boolean; speed: number; wave: number; hop: number };
export interface Body { group: THREE.Group; animate(dt: number, t: number, p: Pose): void; height: number }

/** A walker follows its loop of points, waiting a little at each end. */
interface Walker { body: Body; route: [number, number][]; leg: number; dir: 1 | -1; wait: number; speed: number; heading: number; hop: number; wave: number }

/** Ember: a small round dragon with flapping wings (original, made from simple shapes). */
function dragon(): Body {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const orange = mat('#F28C28', 0.5), belly = mat('#FFD58A', 0.6), dark = mat('#2B2320', 0.4), wingM = mat('#E5484D', 0.6);
  put(body, sphere(0.55, 18, 14), orange, 0, 0, 0).scale.set(1, 0.85, 1.3);
  put(body, sphere(0.42, 16, 12), belly, 0, -0.12, 0.25).scale.set(1, 0.8, 1.1);
  const head = new THREE.Group();
  head.position.set(0, 0.42, 0.72);
  body.add(head);
  put(head, sphere(0.36, 16, 12), orange, 0, 0, 0);
  put(head, sphere(0.2, 12, 10), belly, 0, -0.1, 0.25).scale.set(1.2, 0.8, 1);
  for (const s of [-1, 1]) {
    put(head, sphere(0.07, 10, 8), dark, 0.14 * s, 0.1, 0.29, false);
    const horn = put(head, cone(0.06, 0.22, 8), belly, 0.16 * s, 0.32, -0.08);
    horn.rotation.x = -0.4;
  }
  const tail = put(body, cone(0.18, 1.0, 10), orange, 0, -0.05, -0.95);
  tail.rotation.x = -Math.PI / 2 - 0.3;
  const wings = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(0.4 * s, 0.25, 0.05);
    body.add(pivot);
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.lineTo(1.1, 0.25); shape.lineTo(0.9, -0.15); shape.lineTo(1.05, -0.45); shape.lineTo(0.55, -0.35); shape.lineTo(0.35, -0.6); shape.lineTo(0, -0.3);
    const w = new THREE.Mesh(new THREE.ShapeGeometry(shape), wingM);
    (w.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    w.rotation.x = -Math.PI / 2;
    w.scale.x = s;
    pivot.add(w);
    return pivot;
  });
  return {
    group, height: 1.6,
    animate(_dt, t, p) {
      const flap = Math.sin(t * 7) * 0.7;
      wings[0].rotation.z = flap; wings[1].rotation.z = -flap;
      body.position.y = Math.sin(t * 7 + 1) * 0.12;
      body.rotation.z = Math.sin(t * 0.8) * 0.25 - 0.25;
      head.rotation.x = p.wave > 0 ? -0.4 * Math.sin(p.wave * 10) : 0;
    },
  };
}

/** A little Comet Couriers rocket with a flame. */
function rocket(): Body {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  body.rotation.x = Math.PI / 2;
  put(body, cyl(0.35, 0.35, 1.3, 16), mat('#FFFFFF', 0.3), 0, 0, 0);
  put(body, cone(0.35, 0.6, 16), mat('#8B5CF6', 0.4), 0, 0.95, 0);
  put(body, cyl(0.16, 0.16, 0.06, 16), mat('#7DD3FC', 0.2, '#3BA7E8'), 0, 0.25, 0.33).rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) {
    const fin = put(body, new THREE.BoxGeometry(0.06, 0.45, 0.35), mat('#8B5CF6', 0.4), 0, -0.5, 0);
    fin.rotation.y = (i / 3) * Math.PI * 2;
    fin.translateZ(0.38);
  }
  const flame = put(body, cone(0.22, 0.7, 12), mat('#FFC93C', 0.3, '#F28C28'), 0, -0.95, 0, false);
  flame.rotation.x = Math.PI;
  return {
    group, height: 1.2,
    animate(_dt, t) { flame.scale.y = 0.8 + Math.sin(t * 30) * 0.25; body.rotation.y = t * 1.5; },
  };
}

/** Bolt from the Robot Workshop. */
export async function boltBody(): Promise<Body> {
  const { robot, PAL } = await import('../games/platformer/models');
  const r = robot(PAL.boltBlue, 0.95);
  const group = new THREE.Group();
  group.add(r.group);
  let phase = 0;
  return {
    group, height: 1.9,
    animate(dt, t, p) {
      phase += dt * (p.walking ? 9 : 0);
      const sw = p.walking ? Math.sin(phase) * 0.6 : 0;
      r.legs.forEach((l, i) => (l.rotation.x = i ? -sw : sw));
      r.arms.forEach((a, i) => {
        a.rotation.x = i ? sw : -sw;
        a.rotation.z = 0;
      });
      if (p.wave > 0) { r.arms[1].rotation.z = 2.4 + Math.sin(t * 14) * 0.4; r.arms[1].rotation.x = 0; }
      r.body.position.y = (p.walking ? Math.abs(Math.sin(phase)) * 0.05 : Math.sin(t * 2) * 0.01) + p.hop;
      r.lampMat.emissiveIntensity = 0.6 + Math.sin(t * 4) * 0.4;
    },
  };
}

/** Bobbin the mouse, in the teal scarf. */
export async function bobbinBody(): Promise<Body> {
  const [{ bobbinModel }, { OUTFITS }] = await Promise.all([import('../games/bobbin/models'), import('../games/bobbin/outfits')]);
  const m = bobbinModel(OUTFITS[0]);
  const group = new THREE.Group();
  const inner = new THREE.Group();
  inner.scale.setScalar(1.7);
  inner.rotation.y = -0.7; // the model turns itself to face sideways; this turns it back to face forwards
  inner.add(m.group);
  group.add(inner);
  return {
    group, height: 1.5,
    animate(dt, t, p) {
      m.update(dt, t, { speed: p.walking ? 0.5 : 0, air: p.hop > 0.02, vy: 0, glide: false, scamper: false, facing: 1, tumble: 0, flash: false, bubble: false });
      inner.position.y = p.hop;
    },
  };
}

/** A Pebbling from the Burrow, in a mossy hat. */
export async function pebblingBody(hat: string): Promise<Body> {
  const { pebblingModel } = await import('../games/hollow/models');
  const m = pebblingModel(hat, 1);
  const group = new THREE.Group();
  const inner = new THREE.Group();
  inner.scale.setScalar(1.8);
  inner.add(m.group);
  group.add(inner);
  return {
    group, height: 1.4,
    animate(dt, t, p) {
      m.update(dt, t, { walking: p.walking, working: false, asleep: false, feeling: 'happy', face: 1 });
      m.group.rotation.y -= 0.5; // keep facing the way it walks
      inner.position.y = p.hop + (p.walking ? Math.abs(Math.sin(t * 8)) * 0.12 : 0);
    },
  };
}

export async function makeVisitors(scene: THREE.Scene, saver: boolean): Promise<Visitors> {
  const list: Visitor[] = [];
  const walkers = new Map<Visitor, Walker>();
  const fliers = new Map<Visitor, { body: Body; kind: 'circle' | 'cross'; t: number; wave: number }>();
  const tagFor = (building: string, name: string, colour: string) => {
    const tag = playerTag(BUILDING_ICONS[building] ?? BUILDING_ICONS.townhall, name, colour);
    tag.scale.multiplyScalar(0.75);
    tag.userData.live = true;
    scene.add(tag);
    return tag;
  };
  const add = (id: string, name: string, line: string, building: string, colour: string, body: Body, flying: boolean): Visitor => {
    body.group.userData.live = true;
    body.group.traverse((o) => { o.userData.visitor = id; if ((o as THREE.Mesh).isMesh) o.castShadow = !flying; });
    scene.add(body.group);
    const v: Visitor = {
      id, name, line, building, group: body.group, tag: tagFor(building, name, colour), at: body.group.position, flying,
      greet() {
        const w = walkers.get(v); if (w) { w.hop = 0.6; w.wave = 1.6; }
        const f = fliers.get(v); if (f) f.wave = 1.2;
      },
    };
    list.push(v);
    return v;
  };
  const walker = (v: Visitor, body: Body, route: [number, number][], speed: number) => {
    walkers.set(v, { body, route, leg: 0, dir: 1, wait: Math.random() * 2, speed, heading: 0, hop: 0, wave: 0 });
    v.group.position.set(route[0][0], 0, route[0][1]);
  };

  const [bolt, bobbin, pebA, pebB] = await Promise.all([boltBody(), bobbinBody(), pebblingBody('#6FC04A'), pebblingBody('#F2A833')]);
  // Bolt: up and down the high street on Ezra's side
  walker(add('bolt', 'Bolt', 'Beep boop! The Tinkerbots need rescuing. Meet me at the Robot Workshop!', 'workshop', '#3BA7E8', bolt, false), bolt,
    [[-31, 1.2], [-22, 1.2], [-13, 1.4], [-6, 1.4]], 2.2);
  // Bobbin: along the road by the Dragon Gate
  walker(add('bobbin', 'Bobbin', 'Hello! I am looking for the Moonscale Door. It is through the Dragon Gate!', 'dragongate', '#2EC4B6', bobbin, false), bobbin,
    [[6, 22.6], [16, 22.8], [24, 23.2], [31, 22.6]], 1.6);
  // Two Pebblings: back and forth between the Burrow and the high street
  if (!saver) {
    walker(add('pebbling1', 'Pebbling', 'We are off to the Burrow for snacks. Come and help!', 'burrow', '#7BC74D', pebA, false), pebA,
      [[22, -1.4], [27, -1.6], [27, -5.6], [33, -4.8]], 1.3);
  }
  walker(add('pebbling2', 'Pebbling', 'Have you seen Old Granite? He lives in the Burrow!', 'burrow', '#F2A833', pebB, false), pebB,
    [[34, 1.6], [25, 1.4], [16, 1.6]], 1.2);
  // Ember: circling high over Dragon Mountain
  const ember = dragon();
  fliers.set(add('ember', 'Ember', 'Rooaar! Come and find my Dragon Coins in Dragon Mountain!', 'mountain', '#F28C28', ember, true), { body: ember, kind: 'circle', t: 0, wave: 0 });
  // A courier rocket, now and then, right across the sky
  const rock = rocket();
  fliers.set(add('rocket', 'Comet Couriers', 'Whoosh! Parcels to deliver all round the Sparkle System!', 'launchpad', '#8B5CF6', rock, true), { body: rock, kind: 'cross', t: 12, wave: 0 });

  const tmp = new THREE.Vector3();
  return {
    list,
    update(dt, t, player, night) {
      for (const v of list) {
        const w = walkers.get(v);
        if (w) {
          const p = v.group.position;
          const near = Math.hypot(player.x - p.x, player.z - p.z) < 2.4;
          let walking = false;
          if (near) {
            // Stop and look at you
            w.heading = Math.atan2(player.x - p.x, player.z - p.z);
            if (w.wave <= 0 && w.hop <= 0 && Math.random() < dt * 0.4) w.wave = 1.2;
          } else if (w.wait > 0) w.wait -= dt;
          else {
            const next = w.route[w.leg + w.dir];
            const dx = next[0] - p.x, dz = next[1] - p.z, d = Math.hypot(dx, dz);
            if (d < 0.1) {
              w.leg += w.dir;
              if (w.leg === 0 || w.leg === w.route.length - 1) { w.dir = (w.dir * -1) as 1 | -1; w.wait = 2 + Math.random() * 3; }
            } else {
              const step = Math.min(d, w.speed * dt);
              p.x += (dx / d) * step; p.z += (dz / d) * step;
              w.heading = Math.atan2(dx, dz);
              walking = true;
            }
          }
          let dh = w.heading - v.group.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
          v.group.rotation.y += dh * Math.min(1, dt * 8);
          w.wave = Math.max(0, w.wave - dt);
          const hopY = w.hop > 0 ? Math.sin((0.6 - w.hop) / 0.6 * Math.PI) * 0.5 : 0;
          w.hop = Math.max(0, w.hop - dt);
          w.body.animate(dt, t, { walking, speed: w.speed, wave: w.wave, hop: hopY });
          v.tag.position.set(p.x, w.body.height + 0.6, p.z);
          v.tag.visible = true;
          continue;
        }
        const f = fliers.get(v)!;
        f.t += dt;
        f.wave = Math.max(0, f.wave - dt);
        if (f.kind === 'circle') {
          const a = f.t * 0.25 + (f.wave > 0 ? f.wave * 4 : 0);
          v.group.position.set(12 + Math.cos(a) * 9, 11 + Math.sin(f.t * 0.6) * 1.2, 26 + Math.sin(a) * 7);
          tmp.set(12 + Math.cos(a + 0.1) * 9, v.group.position.y, 26 + Math.sin(a + 0.1) * 7);
          v.group.lookAt(tmp);
          v.group.visible = true;
        } else {
          // Every 40 seconds a pass from one side of town to the other (rests on the pad at night)
          const cycle = 40, k = (f.t % cycle) / 9;
          const show = k < 1 && !night;
          v.group.visible = show;
          if (show) {
            v.group.position.set(-60 + k * 120, 15 + Math.sin(k * Math.PI) * 4, -14 + k * 10);
            tmp.copy(v.group.position).add(new THREE.Vector3(1, 0.05 * Math.cos(k * Math.PI), 0.08));
            v.group.lookAt(tmp);
          }
        }
        f.body.animate(dt, t, { walking: false, speed: 0, wave: f.wave, hop: 0 });
        v.tag.visible = v.group.visible;
        v.tag.position.set(v.group.position.x, v.group.position.y + f.body.height + 0.6, v.group.position.z);
      }
    },
    find(obj) {
      for (let x = obj; x; x = x.parent) {
        const id = x.userData.visitor as string | undefined;
        if (id) return list.find((v) => v.id === id) ?? null;
      }
      return null;
    },
    dispose() {
      // (Shapes and materials are shared caches, kept for next time)
      for (const v of list) {
        v.group.removeFromParent(); v.tag.removeFromParent();
        (v.tag.material as THREE.SpriteMaterial).map?.dispose(); (v.tag.material as THREE.SpriteMaterial).dispose();
      }
      list.length = 0;
    },
  };
}
