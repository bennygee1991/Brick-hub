/**
 * Meadowmere Valley as a toy railway diorama: a baseboard of rolling
 * patchwork hills on a big wooden table, with ballast, sleepers and rails
 * following the track graph, signals, speed signs, platforms with stars and
 * picture signs, and the stations and countryside around them.
 *
 * The sim's (x, y) grid is the table's (x, -z); one grid cell is one unit.
 * Things that never move are merged into a few meshes; trees, sleepers and
 * sheep are instanced, so the whole valley stays cheap to draw.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cone, cyl, mat, mergeStatic, put, rbox, sphere } from '../../../hub/toy';
import { PAL } from '../../../core/palette';
import type { Region, SceneryData } from '../data/schema';
import { rng } from '../core/rng';
import type { Sim, World } from '../core/sim';
import { pointOn, type Track } from '../core/track';
import { speedSignTexture, starShape, stopSignTexture } from './signs';

export const toTable = (x: number, y: number, h = 0) => new THREE.Vector3(x, h, -y);

interface Sample { x: number; y: number; tunnel: boolean; viaduct: boolean }

function trackSamples(t: Track, step = 0.25): Sample[] {
  const out: Sample[] = [];
  for (const e of t.edges) {
    const n = Math.max(2, Math.ceil(e.len / step) + 1);
    for (let i = 0; i < n; i++) {
      const p = pointOn(t, e.id, (e.len * i) / (n - 1));
      out.push({ x: p.x, y: p.y, tunnel: e.feature === 'tunnel', viaduct: e.feature === 'viaduct' });
    }
  }
  return out;
}

/** Distance from a point to a polyline. */
function distToLine(px: number, py: number, pts: [number, number][]) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(px - ax - t * dx, py - ay - t * dy));
  }
  return best;
}

/** A pitched roof: a triangular prism, ridge along x. */
const gables = new Map<string, THREE.BufferGeometry>();
function gable(w: number, d: number, h: number) {
  const key = `${w},${d},${h}`;
  if (!gables.has(key)) {
    const tri = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
    const g = new THREE.ExtrudeGeometry(tri, { depth: w, bevelEnabled: false });
    g.rotateY(Math.PI / 2);
    g.translate(-w / 2, 0, 0);
    gables.set(key, g);
  }
  return gables.get(key)!;
}

const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export interface Diorama {
  group: THREE.Group;
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
  /** Ground height at a grid point (for scenery and the camera). */
  heightAt(x: number, y: number): number;
  update(dt: number, time: number, sim: Sim): void;
  /** 0 is full day, 1 is full night: lamps and windows glow. */
  setNight(k: number): void;
  stats: { meshes: number; instances: number };
  /** Show what a finished village goal built (new cottages, the bakery stall...). */
  showGoal(id: string, on?: boolean): void;
}

export function buildDiorama(world: World, region: Region): Diorama {
  const t = world.track;
  const sc: SceneryData = region.scenery ?? { version: 1, seed: 1, trees: 0, sheep: 0, ponds: [], fields: [], props: [] };
  const R = rng(sc.seed);
  const group = new THREE.Group();
  const statics = new THREE.Group();
  group.add(statics);
  const glows: { m: THREE.MeshStandardMaterial; day: number; night: number }[] = [];
  const glow = (colour: string, day = 0.05, night = 1.4) => {
    const m = new THREE.MeshStandardMaterial({ color: colour, emissive: colour, emissiveIntensity: day, roughness: 0.3 });
    m.userData.glows = true;
    glows.push({ m, day, night });
    return m;
  };
  let instances = 0;

  const xs = t.nodes.map((n) => n.x), ys = t.nodes.map((n) => n.y);
  const pad = 3;
  const bounds = { minX: Math.min(...xs) - pad, maxX: Math.max(...xs) + pad, minY: Math.min(...ys) - pad, maxY: Math.max(...ys) + pad };
  const samples = trackSamples(t);
  const plain = samples.filter((s) => !s.tunnel && !s.viaduct);
  const tunnels = samples.filter((s) => s.tunnel);
  const near = (list: Sample[], x: number, y: number) => {
    let d = Infinity;
    for (const s of list) { const q = (s.x - x) ** 2 + (s.y - y) ** 2; if (q < d) d = q; }
    return Math.sqrt(d);
  };
  const river = sc.river;

  // ---------------------------------------------------------------- ground
  const hills = (x: number, y: number) => 0.32 * (Math.sin(x * 0.33) + Math.cos(y * 0.29 + 1)) + 0.22 * Math.sin((x + y) * 0.21 + 2) + 0.25;
  const heightAt = (x: number, y: number) => {
    const dTrack = near(plain, x, y);
    let h = Math.max(0, hills(x, y)) * smooth(0.9, 2.6, dTrack);
    if (tunnels.length) {
      const dT = near(tunnels, x, y);
      h = Math.max(h, 1.15 * (1 - smooth(0.0, 2.0, dT)) * smooth(0.45, 0.75, dTrack));
    }
    if (river) h = Math.min(h, -0.42 * (1 - smooth(river.width * 0.5, river.width * 0.5 + 0.6, distToLine(x, y, river.points))));
    for (const p of sc.ponds) h = Math.min(h, -0.38 * (1 - smooth(p.r * 0.7, p.r + 0.4, Math.hypot(x - p.at[0], y - p.at[1]))));
    // The edge of the baseboard is flat, like a real model railway board.
    const edge = Math.min(x - bounds.minX, bounds.maxX - x, y - bounds.minY, bounds.maxY - y);
    return h * smooth(0, 1.2, edge);
  };
  {
    const w = bounds.maxX - bounds.minX, d = bounds.maxY - bounds.minY;
    const seg = 2.5;
    const geo = new THREE.PlaneGeometry(w, d, Math.round(w * seg), Math.round(d * seg));
    geo.rotateX(-Math.PI / 2);
    geo.translate(bounds.minX + w / 2, 0, -(bounds.minY + d / 2));
    const pos = geo.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const greens = [[PAL.grass, PAL.grass, 0], [PAL.grass, PAL.leaf, 0.35], [PAL.grass, PAL.mint, 0.55], [PAL.grass, PAL.green, 0.2], [PAL.green, PAL.grass, 0.4], [PAL.grass, PAL.sand, 0.4]].map(([a, b, k]) => new THREE.Color(a).lerp(new THREE.Color(b), k as number));
    const ballast = new THREE.Color('#D9C9A8'), mud = new THREE.Color('#B9AE9A'), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = -pos.getZ(i);
      const h = heightAt(x, y);
      pos.setY(i, h);
      // Patchwork fields: each 4x4 patch has its own green.
      const fx = Math.floor((x + 100) / 4), fy = Math.floor((y + 100) / 4);
      c.copy(greens[(fx * 7 + fy * 13 + ((fx * fy) % 5)) % greens.length]);
      const dT = near(plain, x, y);
      if (dT < 0.55) c.lerp(ballast, 0.55);
      if (h < -0.05) c.lerp(mud, 0.7);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
    ground.receiveShadow = true;
    ground.userData.keep = true;
    group.add(ground);
    // Water: one flat sheet just under the banks.
    const water = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: '#7DD3FC', roughness: 0.12, transparent: true, opacity: 0.85 }));
    water.rotateX(-Math.PI / 2);
    water.position.set(bounds.minX + w / 2, -0.2, -(bounds.minY + d / 2));
    water.userData.keep = true;
    group.add(water);
    // Baseboard sides (painted dark green, like a model railway board) and the table.
    const boardH = 0.7;
    const side = mat('#5DB143', 0.7);
    put(statics, rbox(w, boardH, 0.12, 0.03, 1), side, bounds.minX + w / 2, -0.21 - boardH / 2 + 0.2, -bounds.minY + 0.06);
    put(statics, rbox(w, boardH, 0.12, 0.03, 1), side, bounds.minX + w / 2, -0.21 - boardH / 2 + 0.2, -bounds.maxY - 0.06);
    put(statics, rbox(0.12, boardH, d + 0.24, 0.03, 1), side, bounds.minX - 0.06, -0.21 - boardH / 2 + 0.2, -(bounds.minY + d / 2));
    put(statics, rbox(0.12, boardH, d + 0.24, 0.03, 1), side, bounds.maxX + 0.06, -0.21 - boardH / 2 + 0.2, -(bounds.minY + d / 2));
    put(statics, rbox(w, 0.05, d, 0.01, 1), mat('#A86B3C', 0.8), bounds.minX + w / 2, -0.5, -(bounds.minY + d / 2), false);
    const wood = mat('#D9A066', 0.55);
    put(statics, rbox(w + 8, 0.35, d + 8, 0.12, 2), wood, bounds.minX + w / 2, -0.75, -(bounds.minY + d / 2));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      put(statics, rbox(0.9, 9, 0.9, 0.1, 1), mat('#A86B3C', 0.6), bounds.minX + w / 2 + sx * (w / 2 + 3), -5.4, -(bounds.minY + d / 2) + sz * (d / 2 + 3));
    }
    // The playroom floor, far below.
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat('#D9C9A8', 0.9));
    floor.rotateX(-Math.PI / 2);
    floor.position.set(bounds.minX + w / 2, -9.9, -(bounds.minY + d / 2));
    floor.receiveShadow = true;
    floor.userData.keep = true;
    group.add(floor);
  }

  // ---------------------------------------------------------------- track
  {
    const ballastGeos: THREE.BufferGeometry[] = [];
    const railGeos: THREE.BufferGeometry[] = [];
    const sleepers: THREE.Matrix4[] = [];
    const sweep = (edge: number, profile: [number, number][], lift: number) => {
      const e = t.edges[edge];
      const n = Math.max(2, Math.ceil(e.len / 0.1) + 1);
      const pos: number[] = [];
      const idx: number[] = [];
      for (let i = 0; i < n; i++) {
        const p = pointOn(t, edge, (e.len * i) / (n - 1));
        const nx = -Math.sin(p.heading), ny = Math.cos(p.heading);
        for (const [lat, h] of profile) pos.push(p.x + nx * lat, h + lift + p.z, -(p.y + ny * lat));
        if (i) {
          const a = (i - 1) * profile.length, b = i * profile.length;
          for (let k = 0; k < profile.length - 1; k++) idx.push(a + k, b + k, a + k + 1, a + k + 1, b + k, b + k + 1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      const flat = g.toNonIndexed();
      flat.computeVertexNormals();
      flat.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(flat.attributes.position.count * 2), 2));
      return flat;
    };
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (const e of t.edges) {
      const lift = 0;
      ballastGeos.push(sweep(e.id, [[-0.34, 0], [-0.25, 0.06], [0.25, 0.06], [0.34, 0]], lift));
      for (const c of [-0.15, 0.15]) railGeos.push(sweep(e.id, [[c - 0.02, 0.085], [c - 0.02, 0.125], [c + 0.02, 0.125], [c + 0.02, 0.085]], lift));
      const n = Math.max(1, Math.round(e.len / 0.2));
      for (let i = 0; i < n; i++) {
        const p = pointOn(t, e.id, (e.len * (i + 0.5)) / n);
        q.setFromAxisAngle(up, p.heading);
        sleepers.push(m4.clone().compose(toTable(p.x, p.y, 0.075 + p.z), q, new THREE.Vector3(1, 1, 1)));
      }
    }
    const ballast = new THREE.Mesh(mergeGeometries(ballastGeos)!, mat('#D9C9A8', 0.95));
    ballast.receiveShadow = true;
    ballast.userData.keep = true;
    group.add(ballast);
    const rails = new THREE.Mesh(mergeGeometries(railGeos)!, new THREE.MeshStandardMaterial({ color: '#66768D', metalness: 0.6, roughness: 0.3 }));
    rails.castShadow = true;
    rails.userData.keep = true;
    group.add(rails);
    const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.03, 0.46), mat('#A86B3C', 0.85), sleepers.length);
    sleepers.forEach((mm, i) => sl.setMatrixAt(i, mm));
    sl.receiveShadow = true;
    group.add(sl);
    instances += sleepers.length;
    ballastGeos.concat(railGeos).forEach((g) => g.dispose());
  }

  /** A clear side of the track at a point: +1 left, -1 right. */
  const clearSide = (x: number, y: number, heading: number, gap: number) => {
    const nx = -Math.sin(heading), ny = Math.cos(heading);
    const score = (s: number) => near(samples, x + nx * gap * s, y + ny * gap * s);
    return score(1) >= score(-1) ? 1 : -1;
  };

  // ---------------------------------------------------------------- features
  // Viaduct: stone piers down into the river valley.
  for (const e of t.edges.filter((x) => x.feature === 'viaduct')) {
    const n = Math.max(1, Math.round(e.len));
    for (let i = 0; i <= n; i++) {
      const p = pointOn(t, e.id, (e.len * i) / n);
      const pier = put(statics, rbox(0.62, 0.8, 0.22, 0.04, 1), mat('#B9AE9A', 0.8), p.x, -0.4, -p.y);
      pier.rotation.y = p.heading;
    }
    const m = pointOn(t, e.id, e.len / 2);
    const deck = put(statics, rbox(e.len + 0.05, 0.12, 0.7, 0.03, 1), mat('#B9AE9A', 0.8), m.x, -0.04, -m.y);
    deck.rotation.y = m.heading;
    for (const s of [-1, 1]) {
      const wall = put(statics, rbox(e.len + 0.05, 0.1, 0.05, 0.02, 1), mat('#B9AE9A', 0.8), m.x - Math.sin(m.heading) * 0.36 * s, 0.07, -(m.y + Math.cos(m.heading) * 0.36 * s));
      wall.rotation.y = m.heading;
    }
  }
  // Tunnel mouths: a stone arch at each end of a tunnel run.
  for (const e of t.edges.filter((x) => x.feature === 'tunnel')) {
    for (const end of [0, 1] as const) {
      const node = t.nodes[e.nodes[end]];
      const others = node.ends.filter((r) => r.edge !== e.id);
      if (others.every((r) => t.edges[r.edge].feature === 'tunnel')) continue;
      const p = pointOn(t, e.id, end ? e.len : 0);
      const portal = new THREE.Group();
      portal.position.copy(toTable(p.x, p.y));
      portal.rotation.y = p.heading;
      const stone = mat('#B9AE9A', 0.85);
      put(portal, rbox(0.12, 1.1, 1.4, 0.03, 1), stone, 0, 0.55, 0);
      const hole = put(portal, rbox(0.13, 0.62, 0.62, 0.2, 3), mat('#2F3B52', 1), 0.005, 0.31, 0);
      hole.castShadow = false;
      // A soft lilac ring, so the way in looks magical rather than dark.
      put(portal, rbox(0.125, 0.76, 0.76, 0.26, 3), glow('#C9A7FF', 0.35), 0.005, 0.34, 0, false);
      put(portal, rbox(0.16, 0.1, 1.5, 0.03, 1), mat('#B9AE9A', 0.8), 0, 1.1, 0);
      statics.add(portal);
    }
  }
  // Level crossing: a road over the line, and gates that come down for a train.
  const gates: { arm: THREE.Object3D; x: number; y: number }[] = [];
  for (const e of t.edges.filter((x) => x.feature === 'level_crossing')) {
    const m = pointOn(t, e.id, e.len / 2);
    const road = put(statics, rbox(0.8, 0.02, 7, 0.01, 1), mat('#66768D', 0.9), m.x, 0.13, -m.y, false);
    road.rotation.y = m.heading;
    for (const s of [-1, 1]) {
      const nx = -Math.sin(m.heading), ny = Math.cos(m.heading);
      const bx = m.x + nx * 0.62 * s + Math.cos(m.heading) * 0.5 * s, by = m.y + ny * 0.62 * s + Math.sin(m.heading) * 0.5 * s;
      put(statics, cyl(0.05, 0.05, 0.4, 8), mat('#FFFFFF', 0.4), bx, 0.2, -by);
      const pivot = new THREE.Group();
      pivot.position.copy(toTable(bx, by, 0.36));
      pivot.rotation.y = m.heading + (s > 0 ? Math.PI : 0);
      const arm = new THREE.Group();
      pivot.add(arm);
      for (let i = 0; i < 4; i++) put(arm, rbox(0.2, 0.05, 0.05, 0.01, 1), mat(i % 2 ? '#E5484D' : '#FFFFFF', 0.4), 0.1 + i * 0.2, 0, 0);
      arm.rotation.z = Math.PI / 2.4;
      group.add(pivot);
      gates.push({ arm, x: m.x, y: m.y });
    }
  }

  // ---------------------------------------------------------------- signals and speed signs
  const signals: { node: number }[] = [];
  const lampAt: THREE.Vector3[] = [];
  for (const n of t.nodes.filter((x) => x.signal)) {
    const e = t.edges[n.ends[0].edge];
    const p = pointOn(t, e.id, n.ends[0].end ? e.len : 0);
    const side = clearSide(n.x, n.y, p.heading, 0.5);
    const nx = -Math.sin(p.heading) * side, ny = Math.cos(p.heading) * side;
    const g = new THREE.Group();
    g.position.copy(toTable(n.x + nx * 0.45, n.y + ny * 0.45));
    put(g, cyl(0.03, 0.035, 0.8, 8), mat('#2F3B52', 0.5), 0, 0.4, 0);
    put(g, rbox(0.14, 0.24, 0.14, 0.04, 2), mat('#2F3B52', 0.5), 0, 0.86, 0);
    // The lamp faces both ways, sticking out of the head a little.
    lampAt.push(g.position.clone().add(new THREE.Vector3(0, 0.86, 0)));
    statics.add(g);
    signals.push({ node: n.id });
  }
  const signalLamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 12, 8).scale(1.7, 1, 1.7), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), Math.max(1, lampAt.length));
  lampAt.forEach((v, i) => { signalLamps.setMatrixAt(i, new THREE.Matrix4().makeTranslation(v.x, v.y, v.z)); signalLamps.setColorAt(i, new THREE.Color('#E5484D')); });
  group.add(signalLamps);
  const RED = new THREE.Color('#E5484D'), GREEN = new THREE.Color('#7BC74D');
  const signed = new Set<string>();
  const speedMats = new Map<number, THREE.MeshStandardMaterial>();
  const speedMat = (n: number) => {
    if (!speedMats.has(n)) speedMats.set(n, new THREE.MeshStandardMaterial({ map: speedSignTexture(n), roughness: 0.5 }));
    return speedMats.get(n)!;
  };
  for (const n of t.nodes) {
    for (const r of n.ends) {
      const e = t.edges[r.edge];
      if (e.limit === undefined) continue;
      if (n.ends.every((o) => t.edges[o.edge].limit === e.limit)) continue;
      const key = `${n.id}:${e.limit}`;
      if (signed.has(key)) continue;
      signed.add(key);
      const p = pointOn(t, e.id, r.end ? e.len - 0.25 : 0.25);
      const side = clearSide(p.x, p.y, p.heading, 0.5);
      const nx = -Math.sin(p.heading) * side, ny = Math.cos(p.heading) * side;
      const g = new THREE.Group();
      g.position.copy(toTable(p.x + nx * 0.42, p.y + ny * 0.42));
      put(g, cyl(0.02, 0.02, 0.55, 6), mat('#CBD5E1', 0.4), 0, 0.27, 0);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), speedMat(e.limit));
      const backing = put(g, cyl(0.15, 0.15, 0.02, 24), mat('#94A3B8', 0.5), 0, 0.6, 0);
      backing.rotation.x = Math.PI / 2;
      backing.rotation.z = 0;
      // Face the trains coming into the limited stretch: they travel into the edge from this node.
      const face = new THREE.Group();
      face.rotation.y = p.heading + (r.end ? 0 : Math.PI) - Math.PI / 2;
      disc.position.set(0, 0.6, 0.011);
      backing.removeFromParent();
      face.add(backing, disc);
      g.add(face);
      statics.add(g);
    }
  }

  // ---------------------------------------------------------------- platforms
  const lampSpots: THREE.Vector3[] = [];
  /** Things bought for the home station in the Train Yard (flowers, benches, clock, canopy, cafe): hidden until bought. */
  const stationBits = new Map<string, THREE.Group>();
  const bit = (id: string) => { let g = stationBits.get(id); if (!g) { g = new THREE.Group(); g.visible = false; stationBits.set(id, g); group.add(g); } return g; };
  const starMatl = glow('#FFD84D', 0.25, 0.9);
  for (const pf of world.platforms) {
    const stop = region.stops.stops.find((s) => s.id === pf.stop)!;
    const p = pointOn(t, pf.edge, pf.s);
    // Island platform between two platforms of one stop, otherwise the clear side.
    const twin = world.platforms.find((o) => o !== pf && o.stop === pf.stop && Math.hypot(pointOn(t, o.edge, o.s).x - p.x, pointOn(t, o.edge, o.s).y - p.y) < 1.3);
    const nx0 = -Math.sin(p.heading), ny0 = Math.cos(p.heading);
    let side: number;
    if (twin) { const o = pointOn(t, twin.edge, twin.s); side = (o.x - p.x) * nx0 + (o.y - p.y) * ny0 > 0 ? 1 : -1; }
    else side = clearSide(p.x, p.y, p.heading, 0.75);
    const off = twin ? 0.5 : 0.62;
    const width = twin ? 0.5 : 0.6;
    const cx = p.x + nx0 * side * off, cy = p.y + ny0 * side * off;
    const slab = put(statics, rbox(2.8, 0.2, width, 0.04, 1), mat('#B9AE9A', 0.8), cx, 0.1, -cy);
    slab.rotation.y = p.heading;
    const edgeLine = put(statics, rbox(2.8, 0.01, 0.06, 0.005, 1), mat('#FFD84D', 0.5), p.x + nx0 * side * (off - width / 2 + 0.05), 0.205, -(p.y + ny0 * side * (off - width / 2 + 0.05)), false);
    edgeLine.rotation.y = p.heading;
    // The star: stop with the cab right here.
    const star = new THREE.Mesh(new THREE.ShapeGeometry(starShape(0.14)), starMatl);
    star.rotation.x = -Math.PI / 2;
    star.rotation.z = p.heading;
    star.position.copy(toTable(p.x + nx0 * side * (off - width / 2 + 0.17), p.y + ny0 * side * (off - width / 2 + 0.17), 0.212));
    statics.add(star);
    // Picture sign on two posts at the back of the platform.
    const back = off + width / 2 - 0.08;
    const sg = new THREE.Group();
    sg.position.copy(toTable(p.x + nx0 * side * back, p.y + ny0 * side * back, 0.2));
    sg.rotation.y = p.heading + (side > 0 ? 0 : Math.PI);
    for (const s of [-0.22, 0.22]) put(sg, cyl(0.02, 0.02, 0.7, 6), mat('#2F3B52', 0.5), s, 0.35, 0);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.56), new THREE.MeshStandardMaterial({ map: stopSignTexture(stop, pf.number), roughness: 0.5, side: THREE.DoubleSide }));
    board.position.y = 0.86;
    board.userData.keep = true;
    sg.add(board);
    statics.add(sg);
    // The home station's decorations, on its platforms (one set per island).
    if (pf.stop === region.stops.home && !(twin && world.platforms.indexOf(twin) < world.platforms.indexOf(pf))) {
      const decoAt = (id: string) => {
        const d = new THREE.Group();
        d.position.copy(toTable(cx, cy, 0.2));
        d.rotation.y = p.heading + (side > 0 ? 0 : Math.PI);
        bit(id).add(d);
        return d;
      };
      const hw = width / 2;
      // Flower boxes along the back edge
      const fl = decoAt('st_flowers');
      for (const a of [-0.95, -0.35, 0.35, 0.95]) {
        put(fl, rbox(0.34, 0.1, 0.1, 0.02, 1), mat('#A86B3C', 0.7), a, 0.05, -hw + 0.07);
        for (let k = 0; k < 4; k++) put(fl, sphere(0.04, 6, 5), mat(['#E5484D', '#FFD84D', '#F2729B', '#FFFFFF'][k], 0.5), a - 0.12 + k * 0.08, 0.13, -hw + 0.07, false);
      }
      // Two benches facing the track
      const be = decoAt('st_benches');
      for (const a of [-0.6, 0.6]) {
        put(be, rbox(0.36, 0.04, 0.12, 0.01, 1), mat('#A86B3C', 0.7), a, 0.12, -hw + 0.18);
        put(be, rbox(0.36, 0.12, 0.03, 0.01, 1), mat('#A86B3C', 0.7), a, 0.2, -hw + 0.12);
        for (const s2 of [-0.15, 0.15]) put(be, rbox(0.03, 0.12, 0.1, 0.005, 1), mat('#2F3B52', 0.5), a + s2, 0.06, -hw + 0.18);
      }
      // A clock on a post
      const ck = decoAt('st_clock');
      put(ck, cyl(0.025, 0.03, 0.7, 6), mat('#2F3B52', 0.4), 0, 0.35, -hw + 0.12);
      const face = put(ck, cyl(0.12, 0.12, 0.04, 20), mat('#FFFFFF', 0.4), 0, 0.78, -hw + 0.12, false);
      face.rotation.x = Math.PI / 2;
      put(ck, rbox(0.015, 0.08, 0.01, 0.003, 1), mat('#23324A', 0.5), 0, 0.81, -hw + 0.145, false);
      put(ck, rbox(0.06, 0.015, 0.01, 0.003, 1), mat('#23324A', 0.5), 0.025, 0.78, -hw + 0.145, false);
      // A canopy over the platform on posts
      const cn = decoAt('st_canopy');
      put(cn, rbox(2.6, 0.05, width + 0.06, 0.02, 1), mat('#E5484D', 0.5), 0, 0.82, 0);
      put(cn, rbox(2.62, 0.04, 0.05, 0.01, 1), mat('#FFF8EC', 0.5), 0, 0.79, hw + 0.03, false);
      for (const a of [-1.0, 0, 1.0]) put(cn, cyl(0.025, 0.025, 0.8, 6), mat('#2F3B52', 0.4), a, 0.4, -hw + 0.06);
      // A little cafe hut with a striped awning at one end
      const cf = decoAt('st_cafe');
      put(cf, rbox(0.42, 0.34, 0.26, 0.03, 1), mat('#FFF8EC', 0.6), 1.15, 0.17, -hw + 0.15);
      put(cf, rbox(0.48, 0.04, 0.34, 0.02, 1), mat('#5DB143', 0.5), 1.15, 0.38, -hw + 0.18);
      put(cf, rbox(0.3, 0.1, 0.02, 0.01, 1), mat('#BFE6FF', 0.2), 1.15, 0.22, -hw + 0.285, false);
      put(cf, cyl(0.08, 0.08, 0.02, 12), mat('#FFFFFF', 0.5), 0.75, 0.14, -hw + 0.2);
      put(cf, cyl(0.012, 0.012, 0.14, 5), mat('#A86B3C', 0.6), 0.75, 0.07, -hw + 0.2);
    }
    // Lamps at each end of the platform.
    for (const a of [-1.15, 1.15]) {
      const lx = cx + Math.cos(p.heading) * a + nx0 * side * (width / 2 - 0.1), ly = cy + Math.sin(p.heading) * a + ny0 * side * (width / 2 - 0.1);
      put(statics, cyl(0.02, 0.025, 0.6, 6), mat('#2F3B52', 0.4), lx, 0.5, -ly);
      lampSpots.push(toTable(lx, ly, 0.82));
    }
  }
  const lampMat = glow('#FFF1A8', 0.05, 2.2);
  const lamps = new THREE.InstancedMesh(sphere(0.06, 10, 8), lampMat, Math.max(1, lampSpots.length + 2));
  lampSpots.forEach((v, i) => lamps.setMatrixAt(i, new THREE.Matrix4().makeTranslation(v.x, v.y, v.z)));
  lamps.count = lampSpots.length;
  group.add(lamps);
  instances += lampSpots.length;

  // ---------------------------------------------------------------- buildings and props
  const sails: THREE.Object3D[] = [];
  const blocked: { x: number; y: number; r: number }[] = [];
  const windowGlow = glow('#FFF1A8', 0.0, 1.5);
  const houseBox = (parent: THREE.Object3D, w: number, h: number, d: number, wall: string, roof: string, x = 0, z = 0) => {
    put(parent, rbox(w, h, d, 0.05, 2), mat(wall, 0.6), x, h / 2, z);
    put(parent, gable(w + 0.16, d + 0.16, h * 0.6), mat(roof, 0.55), x, h, z);
    for (const s of [-1, 1]) put(parent, rbox(w * 0.18, h * 0.22, 0.02, 0.02, 1), windowGlow, x + s * w * 0.22, h * 0.55, z + d / 2 + 0.005, false);
    put(parent, rbox(w * 0.16, h * 0.42, 0.02, 0.02, 1), mat('#A86B3C', 0.6), x, h * 0.21, z + d / 2 + 0.005, false);
  };
  const tree = (parent: THREE.Object3D, x: number, z: number, s = 1, fruit = false) => {
    put(parent, cyl(0.05 * s, 0.07 * s, 0.4 * s, 6), mat('#A86B3C', 0.8), x, 0.2 * s, z);
    put(parent, sphere(0.32 * s, 10, 8), mat('#5DB143', 0.7), x, 0.55 * s, z);
    if (fruit) for (let i = 0; i < 4; i++) put(parent, sphere(0.045, 6, 5), mat('#E5484D', 0.4), x + Math.cos(i * 1.7) * 0.26 * s, 0.5 * s + (i % 2) * 0.12, z + Math.sin(i * 1.7) * 0.26 * s, false);
  };
  const goalGroups = new Map<string, THREE.Group>();
  for (const pr of sc.props) {
    const g = new THREE.Group();
    const [px, py] = pr.at;
    g.position.copy(toTable(px, py, heightAt(px, py)));
    g.rotation.y = (pr.turn * Math.PI) / 180;
    const size = pr.size ?? 1;
    let r = 1;
    switch (pr.kind) {
      case 'station':
        houseBox(g, 3, 0.9, 1.2, '#FFF8EC', '#E5484D');
        put(g, rbox(3.6, 0.06, 0.9, 0.02, 1), mat('#2F3B52', 0.5), 0, 0.95, 0.95);
        for (const s of [-1.6, 0, 1.6]) put(g, cyl(0.03, 0.03, 0.95, 6), mat('#2F3B52', 0.4), s, 0.47, 1.3);
        put(g, cyl(0.2, 0.2, 0.04, 20), mat('#FFFFFF', 0.4), 0, 1.25, 0.62).rotation.x = Math.PI / 2;
        r = 2;
        break;
      case 'brick_station':
        houseBox(g, 2.2, 0.9, 1.1, '#B5523B', '#B5523B');
        r = 1.6;
        break;
      case 'signal_box':
        put(g, rbox(0.8, 0.55, 0.7, 0.03, 1), mat('#B5523B', 0.6), 0, 0.28, 0);
        put(g, rbox(0.84, 0.35, 0.74, 0.03, 1), mat('#FFF8EC', 0.5), 0, 0.72, 0);
        put(g, rbox(0.7, 0.2, 0.02, 0.02, 1), windowGlow, 0, 0.74, 0.375, false);
        put(g, cone(0.68, 0.35, 4), mat('#B5523B', 0.55), 0, 1.07, 0).rotation.y = Math.PI / 4;
        r = 0.8;
        break;
      case 'footbridge': {
        const L = size;
        const blue = mat('#2F3B52', 0.45);
        // A covered walkway over the line between two little stair towers.
        put(g, rbox(L, 0.08, 0.34, 0.02, 1), blue, 0, 1.0, 0);
        put(g, rbox(L, 0.04, 0.42, 0.02, 1), mat('#FFFFFF', 0.45), 0, 1.32, 0);
        for (const s of [-1, 1]) {
          put(g, rbox(L, 0.2, 0.025, 0.01, 1), mat('#FFFFFF', 0.4), 0, 1.13, s * 0.17);
          put(g, rbox(0.42, 1.3, 0.42, 0.05, 2), mat('#FFF8EC', 0.55), s * (L / 2), 0.65, 0);
          put(g, gable(0.52, 0.52, 0.22), blue, s * (L / 2), 1.3, 0);
        }
        r = 0;
        break;
      }
      case 'shed':
        put(g, rbox(3.2, 1.0, 1.8, 0.05, 2), mat('#B5523B', 0.6), 0, 0.5, 0);
        put(g, rbox(3.4, 0.1, 2, 0.03, 1), mat('#B5523B', 0.6), 0, 1.05, 0);
        for (const s of [-1, 0, 1]) put(g, rbox(0.8, 0.55, 0.02, 0.15, 2), windowGlow, s * 1.0, 0.5, 0.905, false);
        r = 2.2;
        break;
      case 'turntable':
        put(g, cyl(0.9, 0.9, 0.06, 28), mat('#B9AE9A', 0.85), 0, 0.03, 0);
        put(g, rbox(1.7, 0.05, 0.36, 0.02, 1), mat('#A86B3C', 0.8), 0, 0.08, 0);
        r = 1.1;
        break;
      case 'barn':
        houseBox(g, 1.6, 1.0, 1.1, '#E5484D', '#66768D');
        r = 1.2;
        break;
      case 'cows':
        for (let i = 0; i < size; i++) {
          const c = new THREE.Group();
          c.position.set((R.next() - 0.5) * 2, 0, (R.next() - 0.5) * 2);
          c.rotation.y = R.next() * Math.PI * 2;
          put(c, rbox(0.4, 0.2, 0.2, 0.06, 2), mat('#FFFFFF', 0.6), 0, 0.22, 0);
          put(c, rbox(0.14, 0.14, 0.14, 0.04, 2), mat('#2F3B52', 0.6), 0.24, 0.28, 0);
          put(c, rbox(0.12, 0.1, 0.21, 0.03, 1), mat('#2F3B52', 0.6), -0.05, 0.24, 0);
          for (const lx of [-0.12, 0.12]) for (const lz of [-0.06, 0.06]) put(c, cyl(0.025, 0.025, 0.14, 5), mat('#FFF4DC', 0.6), lx, 0.07, lz);
          g.add(c);
        }
        r = 1.4;
        break;
      case 'orchard':
        for (let i = 0; i < size; i++) tree(g, (i % 3) * 0.9 - 0.9, Math.floor(i / 3) * 0.9 - 0.45, 0.8, true);
        r = 1.8;
        break;
      case 'milk_stand':
        put(g, rbox(0.5, 0.25, 0.4, 0.03, 1), mat('#A86B3C', 0.7), 0, 0.12, 0);
        for (let i = 0; i < 3; i++) put(g, cyl(0.06, 0.06, 0.16, 10), mat('#CBD5E1', 0.3), -0.14 + i * 0.14, 0.33, 0);
        r = 0.4;
        break;
      case 'cottage':
        houseBox(g, 1.0, 0.7, 0.8, R.next() > 0.5 ? '#FFF8EC' : '#FFF4DC', R.pick(['#E5484D', '#B5523B', '#2F3B52']));
        r = 0.9;
        break;
      case 'market':
        for (let i = 0; i < 3; i++) {
          const x = (i - 1) * 0.8;
          put(g, rbox(0.6, 0.25, 0.4, 0.03, 1), mat('#A86B3C', 0.7), x, 0.13, 0);
          put(g, rbox(0.7, 0.04, 0.5, 0.02, 1), mat(['#E5484D', '#FFD84D', '#3BA7E8'][i], 0.5), x, 0.55, 0);
          for (const s of [-0.3, 0.3]) put(g, cyl(0.015, 0.015, 0.55, 5), mat('#FFFFFF', 0.4), x + s, 0.28, 0.2);
        }
        r = 1.4;
        break;
      case 'windmill': {
        put(g, cyl(0.28, 0.42, 1.6, 12), mat('#FFF8EC', 0.55), 0, 0.8, 0);
        put(g, cone(0.36, 0.4, 12), mat('#B5523B', 0.6), 0, 1.8, 0);
        const hub = new THREE.Group();
        hub.position.set(0, 1.5, 0.4);
        for (let i = 0; i < 4; i++) {
          const arm = put(hub, rbox(0.16, 1.1, 0.02, 0.02, 1), mat('#A86B3C', 0.6), 0, 0.55, 0);
          const holder = new THREE.Group();
          holder.rotation.z = (i * Math.PI) / 2;
          holder.add(arm);
          hub.add(holder);
        }
        put(hub, sphere(0.07, 8, 6), mat('#2F3B52', 0.5), 0, 0, 0.02);
        // The sails turn, so they sit outside the merged scenery.
        const turning = new THREE.Group();
        turning.position.copy(g.position);
        turning.rotation.copy(g.rotation);
        turning.add(hub);
        group.add(turning);
        sails.push(hub);
        r = 0.9;
        break;
      }
      case 'mill':
        houseBox(g, 1.1, 0.8, 0.9, '#D9C9A8', '#B5523B');
        put(g, cyl(0.38, 0.38, 0.1, 16), mat('#A86B3C', 0.7), 0.62, 0.4, 0).rotation.z = Math.PI / 2;
        r = 1;
        break;
      case 'rocks':
        for (let i = 0; i < 4 + size; i++) {
          const s = 0.3 + R.next() * 0.5 * size * 0.4;
          const rk = put(g, sphere(s, 7, 5), mat(R.pick(['#94A3B8', '#CBD5E1', '#66768D']), 0.9), (R.next() - 0.5) * size, s * 0.4, (R.next() - 0.5) * size);
          rk.scale.y = 0.65;
        }
        r = size * 0.7;
        break;
      case 'crane':
        put(g, rbox(0.3, 1.6, 0.3, 0.03, 1), mat('#FFD84D', 0.5), 0, 0.8, 0);
        put(g, rbox(1.6, 0.12, 0.12, 0.02, 1), mat('#FFD84D', 0.5), 0.6, 1.6, 0);
        put(g, cyl(0.01, 0.01, 0.6, 4), mat('#2F3B52', 0.5), 1.3, 1.25, 0);
        put(g, rbox(0.2, 0.15, 0.2, 0.03, 1), mat('#94A3B8', 0.8), 1.3, 0.9, 0);
        r = 0.6;
        break;
      case 'woods':
        for (let i = 0; i < 10 * size; i++) {
          const a = R.next() * Math.PI * 2, d = 0.6 + R.next() * 1.4 * size;
          const x = Math.cos(a) * d, z = Math.sin(a) * d;
          if (near(samples, px + x, py - z) < 0.9) continue;
          put(g, cyl(0.05, 0.07, 0.5, 6), mat('#A86B3C', 0.8), x, 0.25, z);
          put(g, cone(0.32, 0.9, 8), mat(R.pick(['#5DB143', '#5DB143', '#5DB143']), 0.7), x, 0.85, z);
        }
        r = 0;
        break;
      case 'bench':
        put(g, rbox(0.5, 0.05, 0.16, 0.02, 1), mat('#A86B3C', 0.7), 0, 0.2, 0);
        put(g, rbox(0.5, 0.15, 0.03, 0.01, 1), mat('#A86B3C', 0.7), 0, 0.3, -0.07);
        r = 0.3;
        break;
      case 'lamp':
        put(g, cyl(0.02, 0.025, 0.7, 6), mat('#2F3B52', 0.4), 0, 0.35, 0);
        lampSpots.push(new THREE.Vector3(px, heightAt(px, py) + 0.72, -py));
        r = 0.2;
        break;
      case 'stall':
        // One market stall with a striped awning: the bakery.
        put(g, rbox(0.7, 0.28, 0.45, 0.03, 1), mat('#A86B3C', 0.7), 0, 0.14, 0);
        put(g, rbox(0.8, 0.05, 0.55, 0.02, 1), mat('#FFD84D', 0.5), 0, 0.6, 0);
        for (const s of [-0.34, 0.34]) put(g, cyl(0.015, 0.015, 0.6, 5), mat('#FFFFFF', 0.4), s, 0.3, 0.22);
        for (let i = 0; i < 4; i++) put(g, sphere(0.06, 8, 6), mat('#D9A066', 0.6), -0.22 + i * 0.15, 0.33, 0, false);
        r = 0.6;
        break;
      case 'stone_bridge': {
        // A little arched stone bridge over the river.
        const stone = mat('#B9AE9A', 0.8);
        put(g, rbox(2.2, 0.12, 0.6, 0.03, 1), stone, 0, 0.42, 0);
        for (const s of [-1, 1]) put(g, rbox(0.4, 0.45, 0.6, 0.04, 1), stone, s * 0.9, 0.2, 0);
        for (const s of [-1, 1]) put(g, rbox(2.2, 0.12, 0.06, 0.02, 1), mat('#94A3B8', 0.8), 0, 0.53, s * 0.27);
        r = 0;
        break;
      }
      case 'waiting_room':
        houseBox(g, 1.1, 0.7, 0.8, '#BFE6FF', '#8B5CF6');
        put(g, rbox(1.3, 0.04, 0.4, 0.02, 1), mat('#8B5CF6', 0.5), 0, 0.62, 0.55);
        r = 0.9;
        break;
      case 'tractor':
        put(g, rbox(0.5, 0.25, 0.3, 0.05, 2), mat('#5DB143', 0.45), 0, 0.3, 0);
        put(g, rbox(0.2, 0.22, 0.28, 0.04, 2), mat('#5DB143', 0.45), -0.12, 0.52, 0);
        for (const s of [-1, 1]) {
          put(g, cyl(0.16, 0.16, 0.08, 12), mat('#2F3B52', 0.6), -0.14, 0.16, s * 0.18).rotation.x = Math.PI / 2;
          put(g, cyl(0.09, 0.09, 0.06, 10), mat('#2F3B52', 0.6), 0.18, 0.09, s * 0.16).rotation.x = Math.PI / 2;
        }
        r = 0.5;
        break;
    }
    if (r) blocked.push({ x: px, y: py, r });
    if (pr.goal) {
      // Built later: kept apart from the merged scenery, hidden until the goal is done.
      let gg = goalGroups.get(pr.goal);
      if (!gg) { gg = new THREE.Group(); gg.visible = false; goalGroups.set(pr.goal, gg); group.add(gg); }
      gg.add(g);
    } else statics.add(g);
  }
  // The garden lamps join the platform lamps.
  lamps.count = Math.min(lampSpots.length, lamps.instanceMatrix.count);
  lampSpots.forEach((v, i) => { if (i < lamps.count) lamps.setMatrixAt(i, new THREE.Matrix4().makeTranslation(v.x, v.y, v.z)); });
  lamps.instanceMatrix.needsUpdate = true;

  // ---------------------------------------------------------------- trees and sheep
  const free = (x: number, y: number, clear: number) => {
    if (near(samples, x, y) < clear) return false;
    if (river && distToLine(x, y, river.points) < river.width) return false;
    if (sc.ponds.some((p) => Math.hypot(x - p.at[0], y - p.at[1]) < p.r + 0.4)) return false;
    if (sc.fields.some((f) => Math.hypot(x - f.at[0], y - f.at[1]) < f.r)) return false;
    return !blocked.some((b) => Math.hypot(x - b.x, y - b.y) < b.r + 0.5);
  };
  {
    const spots: THREE.Matrix4[] = [];
    let tries = 0;
    while (spots.length < sc.trees && tries++ < sc.trees * 30) {
      const x = bounds.minX + 0.8 + R.next() * (bounds.maxX - bounds.minX - 1.6);
      const y = bounds.minY + 0.8 + R.next() * (bounds.maxY - bounds.minY - 1.6);
      if (!free(x, y, 1.2)) continue;
      const s = 0.7 + R.next() * 0.6;
      spots.push(new THREE.Matrix4().compose(toTable(x, y, heightAt(x, y)), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), R.next() * 6.3), new THREE.Vector3(s, s, s)));
    }
    const round = Math.ceil(spots.length * 0.6);
    const trunks = new THREE.InstancedMesh(cyl(0.05, 0.07, 0.45, 6).clone().translate(0, 0.22, 0), mat('#A86B3C', 0.8), spots.length);
    const tops = new THREE.InstancedMesh(sphere(0.34, 10, 8).clone().translate(0, 0.62, 0), mat('#5DB143', 0.7), round);
    const pines = new THREE.InstancedMesh(cone(0.3, 0.9, 8).clone().translate(0, 0.8, 0), mat('#5DB143', 0.7), spots.length - round);
    spots.forEach((m, i) => { trunks.setMatrixAt(i, m); if (i < round) tops.setMatrixAt(i, m); else pines.setMatrixAt(i - round, m); });
    const tint = new THREE.Color();
    for (let i = 0; i < round; i++) tops.setColorAt(i, tint.set(R.pick(['#5DB143', '#86CC63', '#7BC74D', '#5DB143'])));
    for (const im of [trunks, tops, pines]) { im.castShadow = true; im.receiveShadow = true; group.add(im); }
    instances += spots.length * 2;
    const flock: THREE.Matrix4[] = [];
    for (const f of sc.fields) {
      for (let i = 0; i < sc.sheep; i++) {
        const a = R.next() * Math.PI * 2, d = R.next() * (f.r - 0.6);
        const x = f.at[0] + Math.cos(a) * d, y = f.at[1] + Math.sin(a) * d;
        if (near(samples, x, y) < 1) continue;
        flock.push(new THREE.Matrix4().compose(toTable(x, y, heightAt(x, y)), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), R.next() * 6.3), new THREE.Vector3(1, 1, 1)));
      }
    }
    const wool = new THREE.InstancedMesh(rbox(0.3, 0.2, 0.2, 0.09, 2).clone().translate(0, 0.2, 0), mat('#FFFFFF', 0.9), flock.length);
    const heads = new THREE.InstancedMesh(rbox(0.1, 0.11, 0.1, 0.04, 2).clone().translate(0.18, 0.25, 0), mat('#2F3B52', 0.6), flock.length);
    flock.forEach((m, i) => { wool.setMatrixAt(i, m); heads.setMatrixAt(i, m); });
    for (const im of [wool, heads]) { im.castShadow = true; group.add(im); }
    instances += flock.length * 2;
  }

  const merged = mergeStatic(statics);

  // Stars in the night sky above the table.
  const starGeo = new THREE.BufferGeometry();
  const sp: number[] = [];
  for (let i = 0; i < 400; i++) {
    const a = R.next() * Math.PI * 2, e = 0.15 + R.next() * 1.2;
    sp.push(Math.cos(a) * Math.cos(e) * 150, 20 + Math.sin(e) * 120, Math.sin(a) * Math.cos(e) * 150);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const starMat = new THREE.PointsMaterial({ color: '#FFFFFF', size: 1.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: false });
  const stars = new THREE.Points(starGeo, starMat);
  stars.position.set((bounds.minX + bounds.maxX) / 2, 0, -(bounds.minY + bounds.maxY) / 2);
  group.add(stars);

  return {
    group,
    bounds,
    heightAt,
    showGoal(id, on = true) { const g = goalGroups.get(id) ?? stationBits.get(id); if (g) g.visible = on; },
    stats: { meshes: 0, instances },
    update(dt, _time, sim) {
      for (const s of sails) s.rotation.z += dt * 0.6;
      // Signals: green when the block beyond is held by the same train as the block before.
      signals.forEach((s, i) => {
        const n = t.nodes[s.node];
        const [a, b] = n.ends.map((r) => sim.blocks.holder[t.edges[r.edge].block]);
        signalLamps.setColorAt(i, a === b && a !== -1 ? GREEN : RED);
      });
      if (signalLamps.instanceColor) signalLamps.instanceColor.needsUpdate = true;
      // Crossing gates come down when a train is close.
      for (const g of gates) {
        let close = false;
        for (const tr of sim.trains) {
          for (const s of tr.trail) {
            const e = t.edges[s.edge];
            const m = pointOn(t, e.id, e.len / 2);
            if (Math.hypot(m.x - g.x, m.y - g.y) < 2.2) close = true;
          }
        }
        const target = close ? 0 : Math.PI / 2.4;
        g.arm.rotation.z += (target - g.arm.rotation.z) * Math.min(1, dt * 3);
      }
    },
    setNight(k) {
      for (const g of glows) g.m.emissiveIntensity = g.day + (g.night - g.day) * k;
      starMat.opacity = Math.max(0, k * 1.2 - 0.2);
      void merged;
    },
  };
}
