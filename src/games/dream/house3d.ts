/** The dolls' house in 3D: every room, the hall and landings, the stairs and the roof. The furniture is put in by index.ts. */
import * as THREE from 'three';
import { cloneModel } from '../../core/models';
import { PAL } from '../../core/palette';
import { mat, mergeStatic, put, rbox } from '../../hub/toy';
import { FLOORS, RX, RZ, WALL_H } from './catalog';
import { ALL, ARCH, FLIGHT, HALL, OUT, roomIndex, SPACES, spaceY, STOREY, type Space, type SpaceId } from './layout';
import type { Room } from './progress';

function floorTexture(a: string, b: string): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  if (g) {
    g.fillStyle = a; g.fillRect(0, 0, 128, 128);
    g.fillStyle = b;
    g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(RX, RZ);
  t.magFilter = THREE.NearestFilter;
  return t;
}

/** Wallpaper: the wall colour with a soft pattern on top and a deeper band along the bottom. */
function wallTexture(colour: string, pattern: number): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  if (g) {
    const base = new THREE.Color(colour);
    const hsl = { h: 0, s: 0, l: 0 }; base.getHSL(hsl);
    const tint = (dl: number, ds = 0) => `#${new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s + ds), Math.max(0, Math.min(1, hsl.l + dl))).getHexString()}`;
    g.fillStyle = colour; g.fillRect(0, 0, 256, 256);
    g.fillStyle = tint(hsl.l > 0.92 ? -0.06 : 0.06);
    if (pattern === 0) {
      // Little stars
      for (let i = 0; i < 8; i++) {
        const x = (i % 4) * 64 + 32 + (Math.floor(i / 4) % 2) * 32, y = Math.floor(i / 4) * 128 + 40;
        g.beginPath();
        for (let k = 0; k < 10; k++) { const r = k % 2 ? 6 : 14, a = (k / 10) * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
        g.fill();
      }
    } else if (pattern === 1) {
      // Polka dots
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.beginPath(); g.arc(x * 64 + (y % 2) * 32 + 16, y * 64 + 32, 9, 0, Math.PI * 2); g.fill(); }
    } else {
      // Soft stripes
      for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 28, 256);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1.6);
  return t;
}

/** The walls, floor and trimmings of one space. Made once: painting only swaps the pictures on them. */
export interface Shell {
  group: THREE.Group; floor: THREE.MeshStandardMaterial; wall: THREE.MeshStandardMaterial; band: THREE.MeshStandardMaterial; key: string;
  /** In the way while decorating: the right-hand wall. */
  front: THREE.Group;
  /** The tray it stands on while decorating. */
  tray: THREE.Mesh;
}

const T = 0.1;
/** A side wall, with an archway in it or not. `x` is its inside face and `out` which way is outside. */
function sideWall(g: THREE.Group, sh: { wall: THREE.Material; band: THREE.Material; rail: THREE.Material }, x: number, out: -1 | 1, arch: boolean, thick: number, back = -RZ) {
  const box = (h: number, y: number, z0: number, z1: number, m: THREE.Material, t = thick, at = x + (out * thick) / 2) => {
    const b = new THREE.Mesh(scaled(t, h, z1 - z0), m);
    b.position.set(at, y + h / 2, (z0 + z1) / 2);
    b.receiveShadow = true;
    g.add(b);
  };
  const a0 = ARCH.z - ARCH.w / 2, a1 = ARCH.z + ARCH.w / 2, runs = arch ? [[back, a0], [a1, RZ]] : [[back, RZ]];
  for (const [z0, z1] of runs) {
    box(WALL_H, 0, z0, z1, sh.wall);
    box(1.1, 0, z0, z1, sh.band, 0.04, x - out * 0.02);
    box(0.1, 1.07, z0, z1, sh.rail, 0.1, x - out * 0.05);
    box(0.24, 0, z0, z1, sh.rail, 0.08, x - out * 0.04);
  }
  if (!arch) return;
  box(WALL_H - ARCH.h, ARCH.h, a0, a1, sh.wall);
  // A chunky white frame
  const e = 0.13, mid = x + (out * thick) / 2, wide = thick + 0.1;
  box(ARCH.h, 0, a0 - e / 2, a0 + e / 2, sh.rail, wide, mid); box(ARCH.h, 0, a1 - e / 2, a1 + e / 2, sh.rail, wide, mid);
  box(e, ARCH.h - e / 2, a0 - e / 2, a1 + e / 2, sh.rail, wide, mid);
}
/** A box whose wallpaper is the same size whatever size the box is. */
function scaled(w: number, h: number, d: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, long = Math.max(w, d);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * long) / (RX * 2), (uv.getY(i) * h) / WALL_H);
  return g;
}

function shellOf(sp: Space): Shell {
  const g = new THREE.Group(), front = new THREE.Group(), hall = roomIndex(sp.id) < 0 && !sp.locked, garden = sp.id === 'garden', hx = sp.hx;
  const floor = new THREE.MeshStandardMaterial({ roughness: 0.7 }), wall = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  const band = new THREE.MeshStandardMaterial({ roughness: 0.8 }), rail = mat(PAL.white, 0.5), sh = { wall, band, rail };
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
    const b = new THREE.Mesh(m === wall ? scaled(w, h, d) : new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    b.receiveShadow = true;
    g.add(b);
    return b;
  };
  // The floor, with a gap where stairs come up
  const holeZ = sp.id === 'landing1' ? FLIGHT.back : sp.id === 'landing2' ? FLIGHT.near : null;
  if (holeZ === null) box(hx * 2 + 0.2, 0.3, RZ * 2, floor, 0, -0.15, 0);
  else {
    const z0 = holeZ - FLIGHT.deep / 2, z1 = holeZ + FLIGHT.deep / 2;
    if (z0 > -RZ + 0.05) box(hx * 2 + 0.2, 0.3, z0 + RZ, floor, 0, -0.15, (z0 - RZ) / 2);
    box(hx * 2 + 0.2, 0.3, RZ - z1, floor, 0, -0.15, (z1 + RZ) / 2);
    put(g, rbox(0.4, 0.3, z1 - z0, 0.02), rail, hx - 0.1, -0.15, holeZ, false);
  }
  const wide = hx * 2 + (hall ? 0.2 : 0.3), dx = hall ? 0 : sp.x < 0 ? -0.05 : 0.05;
  box(wide, WALL_H, 0.3, wall, dx, WALL_H / 2, -RZ - 0.15);
  box(hx * 2, 1.1, 0.04, band, 0, 0.55, -RZ + 0.02);
  box(hx * 2, 0.1, 0.1, rail, 0, 1.12, -RZ + 0.05);
  put(g, rbox(hx * 2, 0.24, 0.08, 0.03), rail, 0, 0.12, -RZ + 0.04, false);
  for (const side of [-1, 1] as const) {
    const arch = sp.arches.some((a) => a.side === side), to = side > 0 ? front : g;
    if (garden) { if (side < 0) continue; fence(to); continue; }
    sideWall(to, sh, side * hx, side, arch, arch ? T : 0.3);
    if (!arch) {
      // A window with sky in it
      const x = side * hx, s = -side;
      put(to, rbox(0.1, 1.7, 1.9, 0.06), rail, x + s * 0.02, 2.5, -0.2, false);
      put(to, rbox(0.12, 1.4, 1.6, 0.05), mat(PAL.sky, 0.1, PAL.sky), x + s * 0.03, 2.5, -0.2, false);
      put(to, rbox(0.14, 1.4, 0.07, 0.02), rail, x + s * 0.04, 2.5, -0.2, false);
      put(to, rbox(0.14, 0.07, 1.6, 0.02), rail, x + s * 0.04, 2.5, -0.2, false);
    }
  }
  g.add(front);
  // The base it sits on while decorating, like a dolls' house tray
  const tray = put(g, rbox(RX * 2 + 1, 0.5, RZ * 2 + 1, 0.2), mat(PAL.sand, 0.6), -0.2, -0.55, 0.2, false) as THREE.Mesh;
  tray.visible = false;
  return { group: g, floor, wall, band, key: '', front, tray };
}

/** Low pickets along the garden's far side. */
function fence(g: THREE.Group) {
  const w = mat(PAL.white, 0.5);
  for (let i = 0; i < 9; i++) put(g, rbox(0.12, 1.1, 0.3, 0.06), w, RX - 0.05, 0.55, -2.6 + i * 0.66, false);
  put(g, rbox(0.08, 0.14, RZ * 2, 0.03), w, RX, 0.35, 0, false); put(g, rbox(0.08, 0.14, RZ * 2, 0.03), w, RX, 0.8, 0, false);
}

/** Puts the paint and floor on. The old pictures are thrown away, so painting all day costs nothing. */
export function dressShell(sh: Shell, wall: string, floor: string, pattern: number) {
  const key = `${wall}|${floor}|${pattern}`;
  if (sh.key === key) return;
  sh.key = key;
  const f = FLOORS.find((x) => x.id === floor) ?? FLOORS[0];
  sh.floor.map?.dispose(); sh.wall.map?.dispose();
  sh.floor.map = floorTexture(f.a, f.b);
  sh.wall.map = wallTexture(wall, pattern);
  sh.floor.needsUpdate = sh.wall.needsUpdate = true;
  sh.band.color.set(wall).offsetHSL(0, 0.08, -0.1);
}


/** Something drawn in code until its model is in (art/blender/dream/house.py). */
function standIn(id: string, drawn: THREE.Group): THREE.Group {
  const g = new THREE.Group();
  g.name = 'stand-in'; g.userData.model = id;
  g.add(drawn);
  mergeStatic(drawn);
  drawn.traverse((o) => (o.userData.keep = true));
  return g;
}
/** One flight of chunky toy steps, up from right to left. */
function flight(at: number): THREE.Group { const g = standIn('house_stairs', steps(0)); g.position.z = at; return g; }
function steps(z: number): THREE.Group {
  const g = new THREE.Group(), n = 8, run = FLIGHT.from + 0.35 - FLIGHT.to, w = run / n, cols = [PAL.pink, PAL.white, PAL.mint, PAL.white];
  for (let i = 0; i < n; i++) {
    const h = (STOREY / n) * (i + 1), x = FLIGHT.from + 0.35 - w * (i + 0.5);
    put(g, rbox(w + 0.02, 0.2, FLIGHT.deep, 0.05), mat(cols[i % 4], 0.4), x, h - 0.1, z);
    put(g, rbox(w - 0.04, 0.42, FLIGHT.deep - 0.16, 0.03), mat(PAL.cream, 0.6), x, h - 0.36, z, false);
  }
  // A rail along the front, on three posts
  const y = (x: number) => ((FLIGHT.from + 0.35 - x) / run) * STOREY, len = Math.hypot(run, STOREY);
  const r = put(g, rbox(len, 0.12, 0.12, 0.05), mat(PAL.oak, 0.5), (FLIGHT.from + 0.35 + FLIGHT.to) / 2, STOREY / 2 + 0.75, z + FLIGHT.deep / 2, false);
  r.rotation.z = -Math.atan2(STOREY, run);
  for (const x of [1.2, 0.2, -0.8]) put(g, rbox(0.1, 0.85, 0.1, 0.03), mat(PAL.oak, 0.5), x, y(x) + 0.35, z + FLIGHT.deep / 2, false);
  return g;
}

const DECOR: Partial<Record<SpaceId, (g: THREE.Group) => void>> = {
  hall(g) {
    g.add(flight(FLIGHT.back));
    // The front door stands open at the front, with a mat to wipe your feet on
    const door = new THREE.Group(), coats = new THREE.Group();
    put(door, rbox(1.2, 2.5, 0.12, 0.05), mat(PAL.teal, 0.4), 0.6, 1.25, 0);
    put(door, rbox(0.8, 0.7, 0.14, 0.05), mat(PAL.butter, 0.3), 0.6, 1.85, 0, false);
    put(door, new THREE.SphereGeometry(0.08, 12, 8), mat(PAL.yellow, 0.3), 1.05, 1.15, 0.1, false);
    const hinge = standIn('house_door', door);
    hinge.position.set(-HALL + 0.06, 0, RZ - 0.05); hinge.rotation.y = -1.25;
    g.add(hinge);
    put(g, rbox(1.4, 0.05, 0.7, 0.02), mat(PAL.pink, 0.9), 0.1, 0.03, RZ - 0.55, false);
    // Coat hooks, low enough for everyone
    put(coats, rbox(1.5, 0.16, 0.06, 0.03), mat(PAL.oak, 0.6), 0, 2.05, 0.04, false);
    [PAL.red, PAL.blue, PAL.yellow].forEach((c, i) => put(coats, rbox(0.34, 0.62, 0.16, 0.07), mat(c, 0.8), (i - 1) * 0.5, 1.72, 0.14));
    const rail = standIn('house_hooks', coats);
    rail.position.set(HALL, 0, -0.55); rail.rotation.y = -Math.PI / 2;
    g.add(rail);
  },
  landing1(g) { g.add(flight(FLIGHT.near)); rug(g, PAL.mint); },
  landing2(g) { rug(g, PAL.lilac); plant(g); },
  attic(g) {
    // Not ready yet: a closed curtain, and nothing scary behind it
    const a = mat(PAL.lilac, 0.9), b = mat(PAL.purple, 0.9);
    for (let i = 0; i < 16; i++) put(g, new THREE.CylinderGeometry(0.27, 0.3, WALL_H - 0.15, 10), i % 2 ? a : b, -RX + 0.25 + i * 0.5, WALL_H / 2 - 0.05, RZ - 0.3, false);
    put(g, rbox(RX * 2, 0.16, 0.16, 0.07), mat(PAL.yellow, 0.3), 0, WALL_H - 0.12, RZ - 0.05, false);
    for (let i = 0; i < 16; i++) put(g, new THREE.CylinderGeometry(0.1, 0.1, 2, 8), i % 2 ? a : b, -RX - 0.05, 1.4, ARCH.z - 0.75 + i * 0.1, false).scale.y = ARCH.h / 2;
  },
  garden(g) { path(g); },
};
function rug(g: THREE.Group, c: string) { const m = put(g, new THREE.CylinderGeometry(0.85, 0.85, 0.04, 28), mat(c, 0.95), 0, 0.02, 1.5, false); m.scale.z = 0.8; const n = put(g, new THREE.CylinderGeometry(0.55, 0.55, 0.05, 28), mat(PAL.cream, 0.95), 0, 0.025, 1.5, false); n.scale.z = 0.8; }
function plant(g: THREE.Group) {
  put(g, new THREE.CylinderGeometry(0.24, 0.18, 0.4, 14), mat(PAL.brick, 0.7), 1.1, 0.2, 0.05);
  for (let i = 0; i < 5; i++) { const l = put(g, new THREE.SphereGeometry(0.2, 10, 8), mat(PAL.leaf, 0.7), 1.1 + Math.cos(i * 1.26) * 0.14, 0.62 + (i % 2) * 0.16, 0.05 + Math.sin(i * 1.26) * 0.14); l.scale.y = 1.4; }
}
function path(g: THREE.Group) { for (let i = 0; i < 3; i++) put(g, new THREE.CylinderGeometry(0.42, 0.42, 0.06, 16), mat(PAL.stone, 0.9), -RX + 0.5 + i * 0.95, 0.03, ARCH.z + (i % 2) * 0.12, false); }

export interface House3D {
  group: THREE.Group;
  shells: Record<SpaceId, Shell>;
  /** Where furniture for a space goes. */
  spaces: Record<SpaceId, THREE.Group>;
  /** Moves it all so that this space is in the middle of everything, as each room has always been. */
  centre(id: SpaceId): void;
  /** Puts the models in, once they have loaded. */
  upgrade(): void;
  /** Shows only one room (decorating), or the house. The floors above lift away to show the one you are on, and come back for the whole house. */
  show(at: SpaceId, only: boolean, whole: boolean, dt: number, calm: boolean): void;
  readonly moving: boolean;
  dispose(): void;
}

export function makeHouse(rooms: Room[]): House3D {
  const group = new THREE.Group(), floors = [0, 1, 2].map(() => new THREE.Group()), lift = [0, 0, 0, 0];
  const shells = {} as House3D['shells'], spaces = {} as House3D['spaces'];
  floors.forEach((f) => group.add(f));
  // Merged here, not by the engine
  group.userData.live = true;
  for (const sp of ALL) {
    const g = new THREE.Group(), sh = shellOf(sp), i = roomIndex(sp.id);
    g.position.x = sp.x;
    // Behind the attic's closed curtain there is nothing to see
    g.add(sp.locked ? sh.front : sh.group);
    DECOR[sp.id]?.(g);
    if (i >= 0) dressShell(sh, rooms[i].wall, rooms[i].floor, i % 3); else dressShell(sh, sp.locked ? PAL.lilac : PAL.butter, 'wood', 2);
    // One mesh for each surface. The wall that hides, and the tray, stay apart
    sh.tray.userData.keep = true;
    mergeStatic(sh.front);
    sh.front.children.forEach((c) => (c.userData.keep = true));
    mergeStatic(g);
    floors[sp.floor].add(g);
    shells[sp.id] = sh; spaces[sp.id] = g;
  }
  // White fronts to the floors, so that it reads as one house
  const white = mat(PAL.white, 0.5), outer = OUT + RX + 0.3;
  floors.forEach((f, i) => {
    put(f, rbox(outer * 2 + 0.2, 0.34, 0.24, 0.08), i ? white : mat(PAL.oak, 0.6), 0, -0.16, RZ + 0.08, false);
    for (const x of [-outer, outer]) put(f, rbox(0.24, STOREY, 0.24, 0.08), white, x, STOREY / 2 - 0.15, RZ + 0.05, false);
    for (const x of [-HALL - 0.1, HALL + 0.1]) put(f, rbox(0.2, STOREY, 0.14, 0.05), white, x, STOREY / 2 - 0.15, RZ + 0.03, false);
  });
  floors.forEach((f) => mergeStatic(f, true));
  // The roof
  const roof = new THREE.Group(), top = new THREE.Group();
  const tri = new THREE.Shape([new THREE.Vector2(-outer - 0.7, 0), new THREE.Vector2(outer + 0.7, 0), new THREE.Vector2(0, 3.8)]);
  const gable = put(top, new THREE.ExtrudeGeometry(tri, { depth: RZ * 2 + 0.8, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2 }), mat(PAL.pink, 0.45), 0, 0.12, -RZ - 0.4);
  gable.castShadow = false;
  const eye = (r: number, m: THREE.Material, z: number) => { const c = put(top, new THREE.CylinderGeometry(r, r, 0.14, 28), m, 0, 1.6, RZ + 0.55 + z, false); c.rotation.x = Math.PI / 2; };
  eye(0.95, white, 0); eye(0.75, mat(PAL.sky, 0.2, PAL.sky), 0.05);
  put(top, rbox(1.5, 0.09, 0.08, 0.02), white, 0, 1.6, RZ + 0.7, false); put(top, rbox(0.09, 1.5, 0.08, 0.02), white, 0, 1.6, RZ + 0.7, false);
  put(top, rbox(1.1, 2.2, 1.1, 0.08), mat(PAL.brick, 0.7), 5.6, 2.6, -0.5, false); put(top, rbox(1.35, 0.3, 1.35, 0.08), white, 5.6, 3.75, -0.5, false);
  roof.add(standIn('house_roof', top));
  group.add(roof);
  const lawn = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshStandardMaterial({ color: PAL.grass, roughness: 1 }));
  lawn.rotation.x = -Math.PI / 2; lawn.receiveShadow = true;
  group.add(lawn);

  let moving = false;
  return {
    group, shells, spaces,
    centre(id) { const s = SPACES[id]; group.position.set(-s.x, -spaceY(s), 0); },
    upgrade() {
      const waiting: THREE.Object3D[] = [];
      group.traverse((o) => { if (o.name === 'stand-in') waiting.push(o); });
      for (const o of waiting) {
        const m = cloneModel('dream', o.userData.model as string, { lod: false });
        if (!m) continue;
        o.traverse((x) => { if ((x as THREE.Mesh).isMesh) (x as THREE.Mesh).geometry.dispose(); });
        o.clear(); o.add(m); o.name = '';
        m.traverse((x) => { x.userData.keep = true; });
      }
    },
    show(at, only, whole, dt, calm) {
      const f = SPACES[at].floor, k = calm ? 1 : 1 - Math.exp(-dt / 0.16);
      moving = false;
      for (let i = 0; i < 4; i++) {
        const to = !whole && i > f ? 1 : 0;
        lift[i] += (to - lift[i]) * k;
        if (Math.abs(to - lift[i]) < 0.004) lift[i] = to; else moving = true;
        const o = floors[i] ?? roof;
        o.position.y = i * STOREY + lift[i] * 9;
        o.visible = lift[i] < 0.97 && !(only && (i !== f));
      }
      // Only a sliver of the floors below shows, so their furniture isn't drawn
      for (const sp of ALL) { const g = spaces[sp.id].getObjectByName('furniture'); if (g) g.visible = whole || sp.floor === f || lift[sp.floor] > 0; }
      floors[f].children.forEach((c) => { c.visible = !only || c === spaces[at]; });
      for (const sp of ALL) { const sh = shells[sp.id], one = only && sp.id === at; sh.front.visible = !one; sh.tray.visible = one; }
      lawn.position.y = only ? spaceY(SPACES[at]) - 0.8 : -0.34;
    },
    get moving() { return moving; },
    dispose() { for (const s of Object.values(shells)) { s.floor.map?.dispose(); s.wall.map?.dispose(); } },
  };
}
