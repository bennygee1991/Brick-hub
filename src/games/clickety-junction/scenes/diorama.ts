/**
 * Meadowmere Valley as a toy railway diorama: a baseboard of rolling
 * patchwork hills on a big wooden table, with ballast, sleepers and rails
 * following the track graph, signals, speed signs, platforms with stars and
 * picture signs, and the stations and countryside around them.
 *
 * The sim's (x, y) grid is the table's (x, -z); one grid cell is one unit.
 * Things that never move are merged into a few meshes; trees, sleepers and
 * sheep are instanced, so the whole valley stays cheap to draw.
 *
 * Buildings, signals and trees are the Blender toys (sceneryArt.ts). Each one is
 * built in code here instead whenever its file hasn't arrived.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cone, cyl, mat, mergeStatic, put, rbox, sphere } from '../../../hub/toy';
import { PAL } from '../../../core/palette';
import type { Region, SceneryData } from '../data/schema';
import { rng } from '../core/rng';
import type { Sim, World } from '../core/sim';
import { pointOn, type Track } from '../core/track';
import { sharedMaterial } from '../../../core/models';
import { moving, onePiece, paints, Pour, sceneryReady, shapeOf } from './sceneryArt';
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
  /** Show what a finished village goal built (new cottages, the bakery stall...). `pop`: its pieces spring up one by one. */
  showGoal(id: string, on?: boolean, pop?: boolean): void;
  /** Made with the Blender toys (they may arrive a moment after the first picture). */
  art: boolean;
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
  // The Blender toys: still pieces are poured together, and the rest are placed on their own
  const art = sceneryReady();
  const pour = new Pour();
  if (art) { glows.push({ m: paints().glass, day: 0, night: 1.5 }, { m: paints().glow, day: 0.35, night: 1.4 }); }
  const UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
  const stand = (x: number, y: number, h: number, turn: number, size = ONE) => new THREE.Matrix4().compose(toTable(x, y, h), new THREE.Quaternion().setFromAxisAngle(UP, turn), size);
  /** Many copies of one shape, in patches so that only the part in view is drawn. */
  const repeat = (geo: THREE.BufferGeometry, m: THREE.Material, spots: THREE.Matrix4[], shadow = false, cell = 18) => {
    const patches = new Map<string, THREE.Matrix4[]>();
    for (const s of spots) { const k = cell ? `${Math.floor(s.elements[12] / cell)},${Math.floor(s.elements[14] / cell)}` : ''; (patches.get(k) ?? patches.set(k, []).get(k)!).push(s); }
    for (const list of patches.values()) {
      const im = new THREE.InstancedMesh(geo, m, list.length);
      list.forEach((s, i) => im.setMatrixAt(i, s));
      im.computeBoundingSphere();
      im.castShadow = shadow; im.receiveShadow = true;
      group.add(im);
    }
    instances += spots.length;
  };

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
  let shade: (spots: THREE.Matrix4[]) => void = () => {};
  {
    const w = bounds.maxX - bounds.minX, d = bounds.maxY - bounds.minY;
    const seg = 2.2;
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
    // Felt, as on a real model railway
    const felt = art ? sharedMaterial('fabric')?.map?.clone() : undefined;
    if (felt) { felt.repeat.set(w * 0.9, d * 0.9); felt.wrapS = felt.wrapT = THREE.RepeatWrapping; }
    const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, map: felt ?? null }));
    // Trees throw no shadow of their own (there are hundreds): the felt is a little darker under each one instead
    shade = (spots) => {
      const nx = Math.round(w * seg) + 1, c2 = geo.attributes.color as THREE.BufferAttribute;
      for (const s of spots) {
        const i = Math.round((s.elements[12] - bounds.minX) * (nx - 1) / w), k = Math.round((s.elements[14] + bounds.maxY) * Math.round(d * seg) / d);
        const at = k * nx + i;
        if (at >= 0 && at < c2.count) c2.setXYZ(at, c2.getX(at) * 0.62, c2.getY(at) * 0.68, c2.getZ(at) * 0.62);
      }
    };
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
    if (!art) {
      put(statics, rbox(w, boardH, 0.12, 0.03, 1), side, bounds.minX + w / 2, -0.21 - boardH / 2 + 0.2, -bounds.minY + 0.06);
      put(statics, rbox(w, boardH, 0.12, 0.03, 1), side, bounds.minX + w / 2, -0.21 - boardH / 2 + 0.2, -bounds.maxY - 0.06);
      put(statics, rbox(0.12, boardH, d + 0.24, 0.03, 1), side, bounds.minX - 0.06, -0.21 - boardH / 2 + 0.2, -(bounds.minY + d / 2));
      put(statics, rbox(0.12, boardH, d + 0.24, 0.03, 1), side, bounds.maxX + 0.06, -0.21 - boardH / 2 + 0.2, -(bounds.minY + d / 2));
    }
    put(statics, rbox(w, 0.05, d, 0.01, 1), mat('#A86B3C', 0.8), bounds.minX + w / 2, -0.5, -(bounds.minY + d / 2), false);
    const wood = mat('#D9A066', 0.55);
    const midX = bounds.minX + w / 2, midZ = -(bounds.minY + d / 2);
    put(statics, rbox(w + 8, 0.35, d + 8, 0.12, 2), wood, midX, -0.75, midZ);
    const boards = art ? sharedMaterial('plank')?.map : undefined;
    if (art) {
      // Planks on the table top, the painted edge, turned legs, and the playroom beyond
      if (boards) {
        const m = boards.clone();
        m.wrapS = m.wrapT = THREE.RepeatWrapping;
        m.repeat.set((w + 8) / 9, (d + 8) / 9);
        const top = new THREE.Mesh(new THREE.PlaneGeometry(w + 7.8, d + 7.8), new THREE.MeshStandardMaterial({ color: PAL.oak, map: m, roughness: 0.6 }));
        top.rotateX(-Math.PI / 2);
        top.position.set(midX, -0.57, midZ);
        top.receiveShadow = true;
        top.userData.keep = true;
        group.add(top);
      }
      const edge = shapeOf('baseboard_edge');
      if (edge) {
        const row = (len: number, x: number, z: number, turn: number) => pour.add('baseboard_edge', 'side', new THREE.Matrix4().compose(new THREE.Vector3(x, 0.03, z), new THREE.Quaternion().setFromAxisAngle(UP, turn), new THREE.Vector3(len, 0.85, 1)));
        row(w + 0.2, midX, -bounds.minY + 0.07, 0); row(w + 0.2, midX, -bounds.maxY - 0.07, Math.PI);
        row(d + 0.2, bounds.maxX + 0.07, midZ, Math.PI / 2); row(d + 0.2, bounds.minX - 0.07, midZ, -Math.PI / 2);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) pour.add('baseboard_edge', 'leg', new THREE.Matrix4().makeTranslation(midX + sx * (w / 2 + 3), -0.9, midZ + sz * (d / 2 + 3) - 2.5));
      }
      pour.still('playroom_floor', new THREE.Matrix4().compose(new THREE.Vector3(midX, -9.75, midZ), new THREE.Quaternion(), new THREE.Vector3(9, 1, 9)));
      // Ordinary playroom things, enormous beside the little railway
      const toys = shapeOf('giant_props');
      const lay = (part: string, x: number, z: number, turn: number) => {
        if (!toys?.has(part)) return;
        // Each toy was made in a row: stand it on its own spot
        const off = toys.get(part)!.at;
        pour.add('giant_props', part, new THREE.Matrix4().compose(new THREE.Vector3(x, -0.57, z), new THREE.Quaternion().setFromAxisAngle(UP, turn), ONE).multiply(new THREE.Matrix4().makeTranslation(-off.x, -off.y, -off.z)));
      };
      lay('block', bounds.minX + 5, -bounds.minY + 2.2, 0.35);
      lay('crayons', bounds.maxX - 6, -bounds.maxY - 2.1, 0.2);
      lay('teacup', bounds.maxX + 2.2, -bounds.minY - 6, -0.6);
      lay('book', midX - 4, -bounds.maxY - 2.2, 0);
    } else for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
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
      // Straight, level track needs only its two ends; bends and slopes are cut finely enough to look smooth
      const a0 = pointOn(t, edge, 0), am = pointOn(t, edge, e.len * 0.37), a1 = pointOn(t, edge, e.len);
      const plainRun = [am, a1].every((q) => Math.abs(q.heading - a0.heading) < 1e-4 && Math.abs(q.z - a0.z) < 1e-4);
      const n = plainRun ? 2 : Math.max(2, Math.ceil(e.len / 0.16) + 1);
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
    rails.userData.keep = true;
    group.add(rails);
    const sleeper = onePiece('track_straight', 'sleeper');
    repeat(sleeper ?? new THREE.BoxGeometry(0.09, 0.03, 0.46), sleeper ? paints().paint : mat('#A86B3C', 0.85), sleepers);
    // Buffer stops where a line ends
    for (const n of t.nodes.filter((x) => x.ends.length === 1)) {
      const e = t.edges[n.ends[0].edge], end = n.ends[0].end;
      const p = pointOn(t, e.id, end ? e.len : 0);
      const turn = p.heading + (end ? Math.PI : 0), at = stand(n.x, n.y, 0.03 + p.z, turn);
      const stop = pour.still('buffer_stop', at);
      if (stop) for (const k of ['buffer_L', 'buffer_R']) pour.add('buffer_stop', k, at);
      else { const g = new THREE.Group(); g.applyMatrix4(at); put(g, rbox(0.08, 0.14, 0.5, 0.02, 1), mat(PAL.red, 0.5), 0.05, 0.22, 0); for (const z of [-0.15, 0.15]) put(g, rbox(0.06, 0.36, 0.06, 0.01, 1), mat(PAL.wood, 0.8), 0, 0.18, z); statics.add(g); }
    }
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
  // The hill over each tunnel: a grassy hump along the run, with nothing drawn on its inside
  for (const e of t.edges.filter((x) => x.feature === 'tunnel')) {
    const rows = Math.max(2, Math.ceil(e.len / 0.25) + 1), cols = 11, half = 1.2;
    const pos: number[] = [], idx: number[] = [];
    for (let i = 0; i < rows; i++) {
      const p = pointOn(t, e.id, (e.len * i) / (rows - 1)), nx = -Math.sin(p.heading), ny = Math.cos(p.heading);
      for (let k = 0; k < cols; k++) {
        const a = Math.PI * k / (cols - 1), lat = Math.cos(a) * half;
        // Lumpy, but the same lumps from both sides of a join
        const lump = 1 + 0.06 * Math.sin((p.x + p.y) * 2.6 + k * 1.3);
        const h = Math.sin(a) ** 0.75 * 0.98 * lump - 0.05;
        const x = p.x + nx * lat, y = p.y + ny * lat;
        pos.push(x, Math.max(h, k === 0 || k === cols - 1 ? -0.05 : h), -y);
        if (i && k) { const v = i * cols + k, u = v - cols; idx.push(u - 1, u, v - 1, v - 1, u, v); }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    // Whichever way the run was laid, the outside of the hill is the side that shows
    if ((geo.attributes.normal as THREE.BufferAttribute).getY(Math.floor(cols / 2)) < 0) { for (let k = 0; k < idx.length; k += 3) [idx[k], idx[k + 1]] = [idx[k + 1], idx[k]]; geo.setIndex(idx); geo.computeVertexNormals(); }
    const hill = put(group, geo, mat(PAL.grass, 0.9), 0, 0, 0);
    hill.userData.keep = true;
  }
  // Tunnel mouths: a stone arch at each end of a tunnel run.
  for (const e of t.edges.filter((x) => x.feature === 'tunnel')) {
    for (const end of [0, 1] as const) {
      const node = t.nodes[e.nodes[end]];
      const others = node.ends.filter((r) => r.edge !== e.id);
      if (others.every((r) => t.edges[r.edge].feature === 'tunnel')) continue;
      const p = pointOn(t, e.id, end ? e.len : 0);
      // The arch faces the open air: +x at the far end of the run, -x at the near end
      if (pour.still('tunnel_portal', stand(p.x, p.y, 0, p.heading + (end ? 0 : Math.PI)))) continue;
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
  const gates: { arm: THREE.Object3D; x: number; y: number; swing?: boolean; close?: boolean }[] = [];
  const crossLamps: { m: THREE.MeshStandardMaterial; odd: number; x: number; y: number }[] = [];
  for (const e of t.edges.filter((x) => x.feature === 'level_crossing')) {
    const m = pointOn(t, e.id, e.len / 2);
    const at = stand(m.x, m.y, 0, m.heading);
    const made = pour.still('level_crossing', at);
    if (made) {
      for (const k of ['gate_L', 'gate_R']) {
        const g = moving('level_crossing', k, at);
        if (g) { group.add(g.holder); gates.push({ arm: g.mesh, x: m.x, y: m.y, swing: true }); }
      }
      ['lamp_L', 'lamp_R'].forEach((k, odd) => {
        const g = moving('level_crossing', k, at);
        if (!g) return;
        const lm = new THREE.MeshStandardMaterial({ color: PAL.red, emissive: PAL.red, emissiveIntensity: 0.1, roughness: 0.3 });
        lm.userData.glows = true;
        g.mesh.material = lm;
        g.mesh.castShadow = false;
        group.add(g.holder);
        crossLamps.push({ m: lm, odd, x: m.x, y: m.y });
      });
      continue;
    }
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
  const signalShape = shapeOf('signal');
  const signalSpots: THREE.Matrix4[] = [];
  for (const n of t.nodes.filter((x) => x.signal)) {
    const e = t.edges[n.ends[0].edge];
    const p = pointOn(t, e.id, n.ends[0].end ? e.len : 0);
    const side = clearSide(n.x, n.y, p.heading, 0.5);
    const nx = -Math.sin(p.heading) * side, ny = Math.cos(p.heading) * side;
    if (signalShape) {
      // The arm reaches away from the line, so it can be seen from both ways along it
      const at = stand(n.x + nx * 0.45, n.y + ny * 0.45, 0, Math.atan2(ny, nx));
      pour.add('signal', '', at);
      signalSpots.push(at);
      signals.push({ node: n.id });
      continue;
    }
    const g = new THREE.Group();
    g.position.copy(toTable(n.x + nx * 0.45, n.y + ny * 0.45));
    put(g, cyl(0.03, 0.035, 0.8, 8), mat('#2F3B52', 0.5), 0, 0.4, 0);
    put(g, rbox(0.14, 0.24, 0.14, 0.04, 2), mat('#2F3B52', 0.5), 0, 0.86, 0);
    // The lamp faces both ways, sticking out of the head a little.
    lampAt.push(g.position.clone().add(new THREE.Vector3(0, 0.86, 0)));
    statics.add(g);
    signals.push({ node: n.id });
  }
  /** Signals with an arm: where each arm is (0 across for stop, 1 up for go) and how fast it is swinging. */
  const arms = signalShape ? (() => {
    const n = Math.max(1, signalSpots.length);
    const own = (part: string) => signalShape.get(part)!;
    const make = (part: string, m: THREE.Material) => { const im = new THREE.InstancedMesh(onePiece('signal', part)!, m, n); im.count = signalSpots.length; im.frustumCulled = false; group.add(im); return im; };
    const arm = make('arm', paints().paint), red = make('lamp_red', new THREE.MeshBasicMaterial()), green = make('lamp_green', new THREE.MeshBasicMaterial());
    const at = (part: string) => new THREE.Matrix4().makeTranslation(own(part).at.x, own(part).at.y, own(part).at.z);
    signalSpots.forEach((s, i) => { red.setMatrixAt(i, s.clone().multiply(at('lamp_red'))); green.setMatrixAt(i, s.clone().multiply(at('lamp_green'))); });
    // The lamp shapes are painted already: the light is chosen here instead
    for (const im of [red, green]) { im.geometry = im.geometry.clone(); im.geometry.deleteAttribute('color'); }
    const state = signalSpots.map(() => ({ k: 0, v: 0, go: false, new: true }));
    const turn = new THREE.Matrix4(), base = signalSpots.map((s) => s.clone().multiply(at('arm')));
    const lit = { red: new THREE.Color(PAL.red), green: new THREE.Color(PAL.green), redOff: new THREE.Color(PAL.red).lerp(new THREE.Color(PAL.navy), 0.78), greenOff: new THREE.Color(PAL.green).lerp(new THREE.Color(PAL.navy), 0.78) };
    return {
      set(i: number, go: boolean, dt: number) {
        const s = state[i];
        if (s.new || s.go !== go) {
          s.go = go;
          red.setColorAt(i, go ? lit.redOff : lit.red); green.setColorAt(i, go ? lit.green : lit.greenOff);
          red.instanceColor!.needsUpdate = green.instanceColor!.needsUpdate = true;
          if (s.new) s.k = go ? 1 : 0;
        } else if (Math.abs(s.k - (go ? 1 : 0)) < 0.002 && Math.abs(s.v) < 0.01) return;
        s.new = false;
        // A quick clack with a little bounce
        const h = Math.min(dt, 0.03);
        s.v += ((go ? 1 : 0) - s.k) * 420 * h - s.v * 18 * h;
        s.k += s.v * h;
        arm.setMatrixAt(i, turn.copy(base[i]).multiply(new THREE.Matrix4().makeRotationZ(s.k * Math.PI / 4)));
        arm.instanceMatrix.needsUpdate = true;
      },
    };
  })() : null;
  const signalLamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 12, 8).scale(1.7, 1, 1.7), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), Math.max(1, lampAt.length));
  lampAt.forEach((v, i) => { signalLamps.setMatrixAt(i, new THREE.Matrix4().makeTranslation(v.x, v.y, v.z)); signalLamps.setColorAt(i, new THREE.Color('#E5484D')); });
  signalLamps.count = lampAt.length;
  if (lampAt.length) group.add(signalLamps);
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
    // The line runs along the platform's +z side in the file
    const kit = shapeOf('platform_kit'), deep = width / 0.56;
    if (kit) {
      const base = stand(cx, cy, 0, p.heading + (side > 0 ? 0 : Math.PI));
      const put2 = (part: string, x: number, sx: number, off2 = 0) => pour.add('platform_kit', part, base.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, 0, off2), new THREE.Quaternion(), new THREE.Vector3(sx, 0.96, deep))));
      put2('mid', -0.6, 1.2); put2('mid', 0.6, 1.2);
      // The ramps are made beside the slab in the file, so bring them back into line
      const back2 = -kit.get('ramp')!.at.z * deep;
      put2('ramp', 1.2, 0.5, back2); put2('ramp', -1.2, -0.5, back2);
    } else {
    const slab = put(statics, rbox(2.8, 0.2, width, 0.04, 1), mat('#B9AE9A', 0.8), cx, 0.1, -cy);
    slab.rotation.y = p.heading;
    const edgeLine = put(statics, rbox(2.8, 0.01, 0.06, 0.005, 1), mat('#FFD84D', 0.5), p.x + nx0 * side * (off - width / 2 + 0.05), 0.205, -(p.y + ny0 * side * (off - width / 2 + 0.05)), false);
    edgeLine.rotation.y = p.heading;
    }
    // The star: stop with the cab right here.
    const star = new THREE.Mesh(new THREE.ShapeGeometry(starShape(0.14)), starMatl);
    star.rotation.x = -Math.PI / 2;
    star.rotation.z = p.heading;
    star.position.copy(toTable(p.x + nx0 * side * (off - width / 2 + 0.17), p.y + ny0 * side * (off - width / 2 + 0.17), 0.212));
    statics.add(star);
    // Picture sign on two posts at the back of the platform. Two back to back stand apart, so each can be seen.
    const back = off + width / 2 - 0.08;
    const along = twin && art ? (world.platforms.indexOf(pf) < world.platforms.indexOf(twin) ? 0.45 : -0.45) : 0;
    const sg = new THREE.Group();
    sg.position.copy(toTable(p.x + nx0 * side * back + Math.cos(p.heading) * along, p.y + ny0 * side * back + Math.sin(p.heading) * along, 0.2));
    sg.rotation.y = p.heading + (side > 0 ? 0 : Math.PI);
    sg.updateMatrix();
    const frame = pour.still('platform_sign', sg.matrix);
    if (!frame) for (const s of [-0.22, 0.22]) put(sg, cyl(0.02, 0.02, 0.7, 6), mat('#2F3B52', 0.5), s, 0.35, 0);
    const signMat = new THREE.MeshStandardMaterial({ map: stopSignTexture(stop, pf.number), roughness: 0.5, side: frame ? THREE.FrontSide : THREE.DoubleSide });
    // The picture shows on both sides of the board
    for (const s of frame ? [1, -1] : [1]) {
      const board = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.56), signMat);
      board.position.set(0, 0.86, frame ? s * 0.031 : 0);
      if (s < 0) board.rotation.y = Math.PI;
      board.userData.keep = true;
      sg.add(board);
    }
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
    for (const a of art ? [-1.08, 1.08] : [-1.15, 1.15]) {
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
  const pops: { o: THREE.Object3D; wait: number; t: number }[] = [];
  const spins: { o: THREE.Object3D; axis: 'x' | 'y' | 'z'; rate: number }[] = [];
  let sway: THREE.Object3D | null = null;
  const hands: { hour: THREE.Object3D; minute: THREE.Object3D }[] = [];
  /** Which Blender toy stands for each kind of prop, and the parts of it that move. */
  const TOYS: Record<string, { file: string; r: number; parts?: string[]; turn?: number; back?: number }> = {
    // The station and the engine shed look towards the line
    station: { file: 'junction_station', r: 2, turn: Math.PI, back: 0.45, parts: ['clock_hour', 'clock_minute'] }, brick_station: { file: 'brick_station', r: 1.6 },
    signal_box: { file: 'signal_box', r: 0.9 }, footbridge: { file: 'footbridge', r: 0 }, shed: { file: 'engine_shed_ext', r: 2.2, turn: Math.PI },
    barn: { file: 'farm_barn', r: 1.3, parts: ['vane'] }, cottage: { file: 'cottage', r: 0.9 }, market: { file: 'market_stalls', r: 1.5 },
    turntable: { file: 'turntable', r: 1.1 }, windmill: { file: 'windmill', r: 0.9, parts: ['sails'] }, mill: { file: 'mill_house', r: 1, parts: ['water_wheel'] }, crane: { file: 'quarry_hut', r: 1.2, parts: ['crane_arm'] },
  };
  const GOALS: Record<string, { file: string; r: number }> = {
    cottages: { file: 'goal_cottages', r: 1.8 }, bakery: { file: 'goal_bakery', r: 0.7 }, bridge: { file: 'goal_bridge', r: 0 }, waiting_room: { file: 'goal_waiting_room', r: 1.3 },
  };
  /** One of the Blender toys in this prop's place, or false if there isn't one. */
  const toy = (pr: SceneryData['props'][number], px: number, py: number): number | false => {
    const turn = (pr.turn * Math.PI) / 180, h = heightAt(px, py);
    if (pr.goal) {
      const g = GOALS[pr.goal], shape = g && shapeOf(g.file);
      if (!shape) return false;
      if (goalGroups.has(pr.goal)) return 0;
      // A goal of several houses is one row: it stands in the middle of their places
      const all = sc.props.filter((o) => o.goal === pr.goal);
      const x = all.reduce((k, o) => k + o.at[0], 0) / all.length, y = all.reduce((k, o) => k + o.at[1], 0) / all.length;
      const gg = new THREE.Group();
      gg.visible = false;
      gg.applyMatrix4(stand(x, y, Math.max(0, heightAt(x, y)), all.length > 1 ? 0 : turn));
      for (const [part, { at }] of [...shape].sort(([a], [b]) => a.localeCompare(b))) {
        const holder = new THREE.Group();
        holder.position.copy(at);
        const own = new Pour(0);
        own.add(g.file, part, new THREE.Matrix4().makeTranslation(-at.x, -at.y, -at.z));
        own.finish(holder);
        gg.add(holder);
      }
      goalGroups.set(pr.goal, gg);
      group.add(gg);
      blocked.push({ x, y, r: g.r });
      return 0;
    }
    const T = TOYS[pr.kind];
    const at = stand(px, py, h, turn + (T?.turn ?? 0)).multiply(new THREE.Matrix4().makeTranslation(0, 0, -(T?.back ?? 0)));
    if (T) {
      if (!pour.still(T.file, at)) return false;
      if (T.file === 'signal_box') for (const k of ['levers', 'door']) pour.add(T.file, k, at);
      const bits = (T.parts ?? []).map((k) => { const m = moving(T.file, k, at); if (m) group.add(m.holder); return m?.mesh; });
      if (pr.kind === 'station' && bits[0] && bits[1]) hands.push({ hour: bits[0], minute: bits[1] });
      if (pr.kind === 'barn' && bits[0]) spins.push({ o: bits[0], axis: 'y', rate: 0.25 });
      if (pr.kind === 'windmill' && bits[0]) sails.push(bits[0]);
      if (pr.kind === 'mill' && bits[0]) spins.push({ o: bits[0], axis: 'x', rate: 0.5 });
      if (pr.kind === 'crane' && bits[0]) sway = bits[0];
      return T.r;
    }
    // Herds, orchards, woods and rocks: the same places as ever, with the new toys standing in them
    const near2 = (x: number, z: number, a: number, s = 1) => at.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(UP, a), new THREE.Vector3(s, s, s)));
    const size = pr.size ?? 1;
    if (pr.kind === 'cows' && shapeOf('cow')) {
      for (let i = 0; i < size; i++) { const x = (R.next() - 0.5) * 2, z = (R.next() - 0.5) * 2; pour.still('cow', near2(x, z, R.next() * Math.PI * 2)); }
      return 1.4;
    }
    if (pr.kind === 'orchard' && shapeOf('apple_tree')) {
      for (let i = 0; i < size; i++) pour.still('apple_tree', near2((i % 3) * 0.9 - 0.9, Math.floor(i / 3) * 0.9 - 0.45, i * 1.3));
      return 1.8;
    }
    if (pr.kind === 'rocks' && shapeOf('rock_set')) {
      for (let i = 0; i < Math.ceil(size / 1.5); i++) pour.still('rock_set', near2((R.next() - 0.5) * size, (R.next() - 0.5) * size, R.next() * 6, 0.8 + R.next() * 0.7));
      return size * 0.7;
    }
    if (pr.kind === 'woods' && shapeOf('tree_pine')) {
      for (let i = 0; i < 10 * size; i++) {
        const a = R.next() * Math.PI * 2, d = 0.6 + R.next() * 1.4 * size, x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (near(samples, px + x, py - z) >= 0.9) woods.push(stand(px + x, py - z, heightAt(px + x, py - z), R.next() * 6, new THREE.Vector3().setScalar(0.85 + R.next() * 0.5)));
      }
      return 0;
    }
    return false;
  };
  const woods: THREE.Matrix4[] = [];
  for (const pr of sc.props) {
    const [px, py] = pr.at;
    const stood = art ? toy(pr, px, py) : false;
    if (stood !== false) { if (stood) blocked.push({ x: px, y: py, r: stood }); continue; }
    const g = new THREE.Group();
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
    const roundTree = onePiece('tree_round'), pine = onePiece('tree_pine');
    if (roundTree && pine) {
      repeat(roundTree, paints().paint, spots.slice(0, round));
      repeat(pine, paints().paint, [...spots.slice(round), ...woods]);
      shade([...spots, ...woods]);
    } else {
    const trunks = new THREE.InstancedMesh(cyl(0.05, 0.07, 0.45, 6).clone().translate(0, 0.22, 0), mat('#A86B3C', 0.8), spots.length);
    const tops = new THREE.InstancedMesh(sphere(0.34, 10, 8).clone().translate(0, 0.62, 0), mat('#5DB143', 0.7), round);
    const pines = new THREE.InstancedMesh(cone(0.3, 0.9, 8).clone().translate(0, 0.8, 0), mat('#5DB143', 0.7), spots.length - round);
    spots.forEach((m, i) => { trunks.setMatrixAt(i, m); if (i < round) tops.setMatrixAt(i, m); else pines.setMatrixAt(i - round, m); });
    const tint = new THREE.Color();
    for (let i = 0; i < round; i++) tops.setColorAt(i, tint.set(R.pick(['#5DB143', '#86CC63', '#7BC74D', '#5DB143'])));
    for (const im of [trunks, tops, pines]) { im.castShadow = true; im.receiveShadow = true; group.add(im); }
    instances += spots.length * 2;
    }
    const flock: THREE.Matrix4[] = [];
    for (const f of sc.fields) {
      for (let i = 0; i < sc.sheep; i++) {
        const a = R.next() * Math.PI * 2, d = R.next() * (f.r - 0.6);
        const x = f.at[0] + Math.cos(a) * d, y = f.at[1] + Math.sin(a) * d;
        if (near(samples, x, y) < 1) continue;
        flock.push(new THREE.Matrix4().compose(toTable(x, y, heightAt(x, y)), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), R.next() * 6.3), new THREE.Vector3(1, 1, 1)));
      }
    }
    const sheep = onePiece('sheep');
    if (sheep) { repeat(sheep, paints().paint, flock); shade(flock); }
    else {
    const wool = new THREE.InstancedMesh(rbox(0.3, 0.2, 0.2, 0.09, 2).clone().translate(0, 0.2, 0), mat('#FFFFFF', 0.9), flock.length);
    const heads = new THREE.InstancedMesh(rbox(0.1, 0.11, 0.1, 0.04, 2).clone().translate(0.18, 0.25, 0), mat('#2F3B52', 0.6), flock.length);
    flock.forEach((m, i) => { wool.setMatrixAt(i, m); heads.setMatrixAt(i, m); });
    for (const im of [wool, heads]) { im.castShadow = true; group.add(im); }
    instances += flock.length * 2;
    }
    const clump = onePiece('flowers_clump');
    if (clump) {
      // Little flowers beside the line and round the houses, and a low hedge round each field
      const F = rng(sc.seed + 91), beds: THREE.Matrix4[] = [], hedge: THREE.Matrix4[] = [];
      for (let i = 0; i < 900 && beds.length < 90; i++) {
        const x = bounds.minX + 1 + F.next() * (bounds.maxX - bounds.minX - 2), y = bounds.minY + 1 + F.next() * (bounds.maxY - bounds.minY - 2);
        const d = near(samples, x, y);
        if (d < 0.75 || d > 1.7 || heightAt(x, y) < -0.05 || gates.some((g) => Math.hypot(g.x - x, g.y - y) < 2.4) || blocked.some((b) => Math.hypot(x - b.x, y - b.y) < b.r + 0.1) || world.platforms.some((q) => { const o = pointOn(t, q.edge, q.s); return Math.hypot(o.x - x, o.y - y) < 1.9; })) continue;
        beds.push(stand(x, y, heightAt(x, y), F.next() * 6, new THREE.Vector3().setScalar(0.9 + F.next() * 0.5)));
      }
      repeat(clump, paints().paint, beds);
      for (const f of sc.fields) {
        const n = Math.round(f.r * 14);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2, x = f.at[0] + Math.cos(a) * f.r, y = f.at[1] + Math.sin(a) * f.r;
          if (near(samples, x, y) < 0.9 || heightAt(x, y) < -0.02 || blocked.some((b) => Math.hypot(x - b.x, y - b.y) < b.r)) continue;
          hedge.push(stand(x, y, heightAt(x, y) + 0.08, a + Math.PI / 2, new THREE.Vector3(1.5, 0.95, 0.85)));
        }
      }
      repeat(sphere(0.17, 8, 6), mat(PAL.leaf, 0.85), hedge);
      // Lily pads and a paler rim round each pond
      for (const p of sc.ponds) {
        for (let i = 0; i < 6; i++) {
          const a = F.next() * 6.3, d = F.next() * p.r * 0.6;
          const pad2 = put(statics, cyl(0.13, 0.13, 0.015, 12), mat(PAL.leaf, 0.6), p.at[0] + Math.cos(a) * d, -0.185, -(p.at[1] + Math.sin(a) * d), false);
          if (i % 2) put(statics, sphere(0.05, 7, 5), mat(PAL.pink, 0.5), pad2.position.x, -0.15, pad2.position.z, false);
        }
      }
    }
  }
  pour.finish(group);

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
    art,
    showGoal(id, on = true, pop = false) {
      const g = goalGroups.get(id) ?? stationBits.get(id);
      if (!g) return;
      g.visible = on;
      if (on && pop) g.children.forEach((o, i) => { o.scale.setScalar(0.001); pops.push({ o, wait: i * 0.16, t: 0 }); });
    },
    stats: { meshes: 0, instances },
    update(dt, time, sim) {
      for (const s of sails) s.rotation.z += dt * 0.6;
      for (const s of spins) s.o.rotation[s.axis] += dt * s.rate;
      if (sway) sway.rotation.y = Math.sin(time * 0.25) * 0.5;
      // The station clock goes round once in a day of the game
      for (const h of hands) { h.minute.rotation.z = -time * 0.1; h.hour.rotation.z = -time * 0.1 / 12 - 0.9; }
      for (const p of [...pops]) {
        if ((p.wait -= dt) > 0) continue;
        p.t = Math.min(1, p.t + dt / 0.45);
        // Up from nothing, a little too big, then just right
        p.o.scale.setScalar(p.t >= 1 ? 1 : p.t < 0.6 ? Math.max(0.001, 1.15 * Math.sin((p.t / 0.6) * Math.PI / 2)) : 1.15 - 0.15 * ((p.t - 0.6) / 0.4));
        if (p.t >= 1) pops.splice(pops.indexOf(p), 1);
      }
      // Signals: green when the block beyond is held by the same train as the block before.
      signals.forEach((s, i) => {
        const n = t.nodes[s.node];
        const [a, b] = n.ends.map((r) => sim.blocks.holder[t.edges[r.edge].block]);
        const go = a === b && a !== -1;
        if (arms) arms.set(i, go, dt); else signalLamps.setColorAt(i, go ? GREEN : RED);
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
        g.close = close;
        // The old barrier lifts; the gates swing round to stand beside the road
        if (g.swing) { g.arm.rotation.y += ((close ? 0 : -Math.PI / 2) - g.arm.rotation.y) * Math.min(1, dt * 3); continue; }
        const target = close ? 0 : Math.PI / 2.4;
        g.arm.rotation.z += (target - g.arm.rotation.z) * Math.min(1, dt * 3);
      }
      // Two red lamps take turns, slowly, while a train is near
      for (const l of crossLamps) {
        const near2 = gates.some((g) => g.close && g.x === l.x && g.y === l.y);
        l.m.emissiveIntensity = near2 ? (Math.floor(time * 1.4) % 2 === l.odd ? 1.6 : 0.1) : 0.1;
      }
    },
    setNight(k) {
      for (const g of glows) g.m.emissiveIntensity = g.day + (g.night - g.day) * k;
      starMat.opacity = Math.max(0, k * 1.2 - 0.2);
      void merged;
    },
  };
}
