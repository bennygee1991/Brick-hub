/**
 * The village buildings made in Blender (art/blender/hub/*.py, loaded from
 * public/models/hub/). Each one is wired up like the code-made version in
 * buildings3d.ts: the same door, night windows, footprint and moving parts, found
 * by node name. Returns null if the model has not loaded, and the village then
 * builds the code-made one.
 */
import * as THREE from 'three';
import { cloneModel, named, ownMaterial, sharedMaterial } from '../core/models';
import type { BuildingModel } from './buildings3d';

/** Footprint half-sizes, the same as the code-made buildings (paths and collisions use them). */
const HALF: Record<string, [number, number]> = {
  station: [2.6, 1.6], workshop: [2.9, 2.2], crooked_tower: [1.9, 1.9], shop: [2.7, 2], boutique: [2.7, 2], townhall: [4.5, 3.2],
  garage: [3, 2.2], cottage: [2.4, 2], burrow: [3.2, 2.8], launchpad: [3.6, 2.8], quarry: [3.6, 2.4],
  mountain: [3.4, 2.6], dragongate: [3.4, 2.6], engineshed: [2.5, 2], soon: [2.5, 2],
};

type Anim = (dt: number, t: number) => void;

/** Moving parts, by model. `all(name)` is that node in every detail level. */
const MOVES: Record<string, (all: (n: string) => THREE.Object3D[], ctx: { playerColours: string[]; group: THREE.Group }) => Anim | undefined> = {
  workshop: (all) => {
    const gear = all('gear');
    return (dt) => gear.forEach((g) => (g.rotation.z += dt * 0.7));
  },
  townhall: (all) => {
    const hour = all('hand_hour'), minute = all('hand_minute');
    return () => {
      const now = new Date();
      minute.forEach((m) => (m.rotation.z = -(now.getMinutes() / 60) * Math.PI * 2));
      hour.forEach((h) => (h.rotation.z = -((now.getHours() % 12) / 12 + now.getMinutes() / 720) * Math.PI * 2));
    };
  },
  launchpad: (all) => {
    const rocket = all('rocket');
    const y0 = rocket.map((r) => r.position.y);
    return (_dt, t) => rocket.forEach((r, i) => (r.position.y = y0[i] + Math.max(0, Math.sin(t * 0.7)) * 0.05));
  },
  quarry: (all) => {
    const arm = all('arm'), cart = all('cart');
    const z0 = cart.map((c) => c.position.z);
    return (_dt, t) => {
      arm.forEach((a) => (a.rotation.y = Math.sin(t * 0.3) * 0.5));
      cart.forEach((c, i) => (c.position.z = z0[i] + Math.sin(t * 0.5) * 1.4));
    };
  },
  soon: (all) => {
    const arm = all('bot_arm'), bot = all('bot');
    return (_dt, t) => {
      arm.forEach((a) => (a.rotation.x = -Math.abs(Math.sin(t * 5)) * 1.4));
      bot.forEach((b) => (b.rotation.y = Math.sin(t * 0.8) * 0.4));
    };
  },
  engineshed: (all) => {
    const eng = all('engine');
    const z0 = eng.map((e) => e.position.z);
    return (_dt, t) => eng.forEach((e, i) => (e.position.z = z0[i] + Math.sin(t * 0.6) * 0.15));
  },
  station: (all) => {
    const minute = all('hand_minute'), train = all('train');
    const y0 = train.map((x) => x.position.y);
    return (_dt, t) => {
      minute.forEach((m) => (m.rotation.z = -t * 0.5));
      train.forEach((x, i) => (x.position.y = y0[i] + Math.abs(Math.sin(t * 6)) * 0.02));
    };
  },
  mountain: (all) => {
    const ember = all('ember');
    return (_dt, t) => ember.forEach((e) => (e.scale.y = 1 + Math.sin(t * 1.6) * 0.04));
  },
  dragongate: (all) => {
    const dragon = all('dragon');
    return (_dt, t) => dragon.forEach((d) => (d.scale.y = 1 + Math.sin(t * 1.2) * 0.03));
  },
};

/** Models whose 'accent' parts take the building's colour (a child's house, a coming-soon plot). */
const ACCENTED = new Set(['cottage', 'soon']);

function smokeRings(g: THREE.Group, p: THREE.Vector3): Anim {
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.1, 8, 20), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.9, transparent: true, opacity: 0.8 }));
    r.rotation.x = Math.PI / 2;
    g.add(r);
    rings.push(r);
  }
  return (_dt, t) => rings.forEach((r, i) => {
    const k = (t * 0.4 + i / 3) % 1;
    r.position.set(p.x, p.y + k * 2.4, p.z);
    r.scale.setScalar(1 + k * 1.2);
    (r.material as THREE.MeshStandardMaterial).opacity = 0.8 * (1 - k);
  });
}

function playerFlags(g: THREE.Group, p: THREE.Vector3, colours: string[]): Anim {
  const cols = colours.length ? colours : ['#3BA7E8'];
  const pole = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.4 });
  const poleGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.6, 8);
  const flags = cols.map((c, i) => {
    const x = p.x + (i - (cols.length - 1) / 2) * 1.3;
    const st = new THREE.Mesh(poleGeo, pole);
    st.position.set(x, p.y + 0.8, p.z);
    st.castShadow = true;
    g.add(st);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45, 6, 2), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.6 }));
    f.position.set(x + 0.36, p.y + 1.35, p.z);
    g.add(f);
    return f;
  });
  return (_dt, t) => flags.forEach((f, i) => (f.rotation.y = Math.sin(t * 3 + i) * 0.25));
}

function puffs(g: THREE.Group, p: THREE.Vector3): Anim {
  const puff = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.9 }));
  g.add(puff);
  return (_dt, t) => {
    const k = (t * 0.6) % 1;
    puff.position.set(p.x + k * 0.6, p.y - 0.2 + k * 1.6, p.z);
    puff.scale.setScalar(0.6 + k * 1.2);
  };
}

function sleepy(g: THREE.Group, p: THREE.Vector3): Anim {
  const z = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.9 }));
  g.add(z);
  return (_dt, t) => {
    const k = (t * 0.4) % 1;
    z.position.set(p.x + k * 0.5, p.y + k * 1.3, p.z);
    z.scale.setScalar(0.5 + k * 1.2);
  };
}

export function glbBuilding(model: string, colour: string, playerColours: string[]): BuildingModel | null {
  const file = HALF[model] ? model : 'soon';
  const lod = cloneModel('hub', file, { lod: false });
  if (!lod) return null;
  const group = new THREE.Group();
  group.add(lod);
  group.name = `glb:${file}`;
  if (ACCENTED.has(file)) for (const n of ['accent', 'accent_tile']) ownMaterial(lod, n, (m) => m.color.set(colour));
  const all = (n: string) => named(lod, n);
  const anims: Anim[] = [];
  // Lamps and candles that flicker get their own glow
  const glows = ownMaterial(lod, 'glow');
  if (file === 'crooked_tower') anims.push((_dt, t) => glows.forEach((g) => (g.emissiveIntensity = 1 + Math.sin(t * 7) * 0.25 + Math.sin(t * 13) * 0.15)));
  const windows: THREE.MeshStandardMaterial[] = [];
  const glass = sharedMaterial('glass');
  if (glass) windows.push(glass);
  if (file !== 'crooked_tower') windows.push(...glows);
  // The door (in each detail level): the village swings the first, the others follow
  const doors = all('door'), rollers = all('roller');
  let door: THREE.Object3D;
  if (rollers.length) {
    door = new THREE.Group();
    door.userData.roller = rollers[0];
    group.add(door);
    const y0 = rollers.map((r) => r.position.y);
    anims.push(() => rollers.forEach((r, i) => { if (i) r.position.y = y0[i] + (rollers[0].position.y - y0[0]); }));
  } else if (doors.length) {
    door = doors[0];
    anims.push(() => doors.forEach((d, i) => { if (i) d.rotation.y = doors[0].rotation.y; }));
  } else {
    door = new THREE.Group();
    group.add(door);
  }
  const move = MOVES[file]?.(all, { playerColours, group });
  if (move) anims.push(move);
  // Effects the game adds at the model's markers
  const at = (n: string): THREE.Vector3 | null => {
    const m = all(n)[0];
    if (!m) return null;
    group.updateMatrixWorld(true);
    return group.worldToLocal(m.getWorldPosition(new THREE.Vector3()));
  };
  const smoke = file === 'workshop' ? at('smoke') : null;
  if (smoke) anims.push(smokeRings(group, smoke));
  const flags = file === 'townhall' ? at('flags') : null;
  if (flags) anims.push(playerFlags(group, flags, playerColours));
  const puff = file === 'station' ? at('puff') : null;
  if (puff) anims.push(puffs(group, puff));
  const zzz = at('zzz');
  if (zzz) anims.push(sleepy(group, zzz));
  return {
    group, door, windows, half: HALF[file],
    anim: anims.length ? (dt, t) => anims.forEach((a) => a(dt, t)) : undefined,
  };
}
