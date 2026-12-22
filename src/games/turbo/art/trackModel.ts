/**
 * Turbo Town 3D circuits, built from the track data: road, kerbs, run-off,
 * fences with advert boards, grandstands with crowds, the pit lane and
 * garages, the start gantry ACROSS the track with the grid behind it, boost
 * pads, and themed scenery. Space gets a rainbow ribbon, glowing barriers
 * and planets instead.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lighter, lookKey } from '../../../core/bake';
import { cone, cyl, mat, put, rbox, sphere } from '../../../hub/toy';
import { RUN, TRACKS, atFraction, curveLength, layoutPoints, sampleCurve, type Layout, type Sample, type Theme, type TrackDef } from '../world/tracks';
import { TT, chequer, grandstand, lollipopTree, signBoard, startGantry, tyreStack } from './kit';
import { paint } from '../carModel';
import { many, parts, toy } from './toys';

const RAINBOW = ['#E5484D', '#F5A524', '#FFD84D', '#7BC74D', '#7DD3FC', '#3BA7E8', '#8B5CF6'];

interface ThemeLook { ground: string; runoff: string; road: string; kerb: [string, string]; boards: [string, string]; sky: string }
export const THEME3D: Record<Theme, ThemeLook> = {
  meadow: { ground: '#86CC63', runoff: '#7BC74D', road: '#66768D', kerb: ['#E5484D', '#FFFFFF'], boards: ['#3BA7E8', '#FFFFFF'], sky: '#7DD3FC' },
  harbour: { ground: '#D9C9A8', runoff: '#FFF4DC', road: '#66768D', kerb: ['#3BA7E8', '#FFFFFF'], boards: ['#E5484D', '#FFFFFF'], sky: '#7DD3FC' },
  forest: { ground: '#5DB143', runoff: '#A86B3C', road: '#66768D', kerb: ['#E5484D', '#FFFFFF'], boards: ['#D9A066', '#23324A'], sky: '#BFE6FF' },
  desert: { ground: '#D9C9A8', runoff: '#FFF4DC', road: '#66768D', kerb: ['#F5A524', '#FFFFFF'], boards: ['#2EC4B6', '#FFFFFF'], sky: '#7DD3FC' },
  snow: { ground: '#FFFFFF', runoff: '#BFE6FF', road: '#66768D', kerb: ['#3BA7E8', '#FFFFFF'], boards: ['#8B5CF6', '#FFFFFF'], sky: '#CFF1FF' },
  volcano: { ground: '#B5523B', runoff: '#B9AE9A', road: '#66768D', kerb: ['#F5A524', '#23324A'], boards: ['#F5A524', '#23324A'], sky: '#2B2F6B' },
  city: { ground: '#94A3B8', runoff: '#CBD5E1', road: '#66768D', kerb: ['#E5484D', '#FFFFFF'], boards: ['#F2729B', '#3BA7E8'], sky: '#2B2F6B' },
  jungle: { ground: '#5DB143', runoff: '#86CC63', road: '#66768D', kerb: ['#F5A524', '#23324A'], boards: ['#7BC74D', '#23324A'], sky: '#BFE6FF' },
  farm: { ground: '#86CC63', runoff: '#D9C9A8', road: '#66768D', kerb: ['#E5484D', '#FFFFFF'], boards: ['#F5A524', '#FFFFFF'], sky: '#7DD3FC' },
  space: { ground: '#1C1A4A', runoff: '#2B2F6B', road: '#1C1A4A', kerb: ['#FFFFFF', '#FFFFFF'], boards: ['#7DD3FC', '#8B5CF6'], sky: '#1C1A4A' },
};

const nrm = (p: Sample): [number, number] => [-p.tz, p.tx];

/** A flat band beside the centre line from offset a to b, one quad per step, coloured per step. */
function band(sm: Sample[], closed: boolean, a: number, b: number, y: number, colour: (i: number) => string, m: THREE.Material): THREE.Mesh {
  const pos: number[] = [], col: number[] = [];
  const C = new THREE.Color();
  const n = closed ? sm.length : sm.length - 1;
  for (let i = 0; i < n; i++) {
    const p = sm[i], q = sm[(i + 1) % sm.length];
    const [px, pz] = nrm(p), [qx, qz] = nrm(q);
    const v = (s: Sample, nx: number, nz: number, o: number): [number, number, number] => [s.x + nx * o, s.h + y, s.z + nz * o];
    const A = v(p, px, pz, a), B = v(p, px, pz, b), Cq = v(q, qx, qz, b), D = v(q, qx, qz, a);
    pos.push(...A, ...B, ...Cq, ...A, ...Cq, ...D);
    C.set(colour(i));
    for (let k = 0; k < 6; k++) col.push(C.r, C.g, C.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  return mesh;
}

/** An upright wall at offset d, from y0 to y1, coloured per step (advert boards). */
function wall(sm: Sample[], closed: boolean, d: number, y0: number, y1: number, colour: (i: number) => string, m: THREE.Material): THREE.Mesh {
  const pos: number[] = [], col: number[] = [];
  const C = new THREE.Color();
  const n = closed ? sm.length : sm.length - 1;
  for (let i = 0; i < n; i++) {
    const p = sm[i], q = sm[(i + 1) % sm.length];
    const [px, pz] = nrm(p), [qx, qz] = nrm(q);
    const A: [number, number, number] = [p.x + px * d, p.h + y0, p.z + pz * d], B: [number, number, number] = [p.x + px * d, p.h + y1, p.z + pz * d];
    const Cq: [number, number, number] = [q.x + qx * d, q.h + y1, q.z + qz * d], D: [number, number, number] = [q.x + qx * d, q.h + y0, q.z + qz * d];
    pos.push(...A, ...B, ...Cq, ...A, ...Cq, ...D);
    C.set(colour(i)); for (let k = 0; k < 6; k++) col.push(C.r, C.g, C.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; return mesh;
}

/** A fence: coloured advert boards with a rail and posts on top. */
function fence(g: THREE.Group, sm: Sample[], closed: boolean, d: number, look: ThemeLook, space: boolean) {
  const step = 3; // samples per board
  if (space) {
    const glow = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
    g.add(wall(sm, closed, d, 0, 1.0, (i) => (Math.floor(i / step) % 2 ? look.boards[0] : look.boards[1]), glow));
    return;
  }
  const boards = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide });
  g.add(wall(sm, closed, d, 0, 0.8, (i) => (Math.floor(i / step) % 2 ? look.boards[0] : look.boards[1]), boards));
  const rail = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.3, metalness: 0.4, side: THREE.DoubleSide });
  g.add(wall(sm, closed, d, 1.45, 1.6, () => '#FFFFFF', rail));
  const posts = sm.filter((_, i) => i % 3 === 0);
  const made = many('kit_track', { node: 'fence_post', far: true }, posts.length, (i, at) => { const p = posts[i], [nx, nz] = nrm(p); at.position.set(p.x + nx * d, p.h, p.z + nz * d); at.scale.setScalar(1.12); });
  if (made) { g.add(made); return; }
  const inst = new THREE.InstancedMesh(cyl(0.07, 0.07, 1.6, 6), rail, posts.length);
  const o = new THREE.Object3D();
  posts.forEach((p, i) => { const [nx, nz] = nrm(p); o.position.set(p.x + nx * d, p.h + 0.8, p.z + nz * d); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); });
  g.add(inst);
}

function track(g: THREE.Group, sm: Sample[], closed: boolean, w: number, look: ThemeLook, space: boolean, withFence = true) {
  let layer = 0;
  const vc = (rough: number, extra: THREE.MeshStandardMaterialParameters = {}) => { layer++; return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -layer, polygonOffsetUnits: -layer * 4, ...extra }); };
  if (space) {
    const bands = RAINBOW.length;
    for (let k = 0; k < bands; k++) {
      const a = -w / 2 + (k / bands) * w, b = -w / 2 + ((k + 1) / bands) * w;
      g.add(band(sm, closed, a, b, 0.02, () => RAINBOW[k], vc(0.25, { emissive: '#FFFFFF', emissiveIntensity: 0.12 })));
    }
    // Glowing edge strips and an underside so it reads as a ribbon
    g.add(band(sm, closed, -w / 2 - 0.5, -w / 2, 0.03, () => '#FFFFFF', new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    g.add(band(sm, closed, w / 2, w / 2 + 0.5, 0.03, () => '#FFFFFF', new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    g.add(band(sm, closed, -w / 2 - 0.5, w / 2 + 0.5, -0.25, () => '#2B2F6B', new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide })));
    if (withFence) for (const s of [-1, 1]) fence(g, sm, closed, s * (w / 2 + 0.6), look, true);
    return;
  }
  g.add(band(sm, closed, -w / 2 - RUN, w / 2 + RUN, 0.02, () => look.runoff, vc(0.9)));
  g.add(band(sm, closed, -w / 2 - 1.2, w / 2 + 1.2, 0.05, (i) => (Math.floor(i / 2) % 2 ? look.kerb[0] : look.kerb[1]), vc(0.5)));
  const road = band(sm, closed, -w / 2, w / 2, 0.08, () => look.road, vc(0.85));
  road.name = 'road'; // weather finds it to make it wet
  g.add(road);
  // White edge lines and a dashed centre line
  for (const s of [-1, 1]) g.add(band(sm, closed, s * (w / 2 - 0.6), s * (w / 2 - 0.35), 0.11, () => '#FFFFFF', vc(0.6)));
  g.add(band(sm, closed, -0.12, 0.12, 0.11, (i) => (Math.floor(i / 3) % 2 ? '#FFFFFF' : look.road), vc(0.6)));
  if (withFence) for (const s of [-1, 1]) fence(g, sm, closed, s * (w / 2 + RUN), look, false);
}

/** Raised kerb blocks round the inside and outside of the bends, in this circuit's two colours. The painted kerb runs all the way round. */
function kerbs(g: THREE.Group, sm: Sample[], w: number, look: ThemeLook): void {
  const at: { x: number; y: number; z: number; h: number; c: number }[] = [];
  sm.forEach((p, i) => {
    const q = sm[(i + 5) % sm.length], o = sm[(i - 5 + sm.length) % sm.length];
    // How sharply the road turns over the next ten metres or so
    if (Math.abs(o.tx * q.tz - o.tz * q.tx) < 0.3) return;
    const n = sm[(i + 1) % sm.length], [nx, nz] = nrm(p);
    for (const s of [-1, 1]) for (const k of [0, 0.5]) { const x = p.x + (n.x - p.x) * k, z = p.z + (n.z - p.z) * k; at.push({ x: x + nx * s * (w / 2 + 0.6), y: p.h + (n.h - p.h) * k + 0.05, z: z + nz * s * (w / 2 + 0.6), h: Math.atan2(p.tx, p.tz), c: Math.round(k * 2) }); }
  });
  if (!at.length) return;
  const made = many('kit_track', { node: 'kerb_white', far: true }, at.length, (i, o) => { const a = at[i]; o.position.set(a.x, a.y, a.z); o.rotation.y = a.h; o.scale.set(1.1, 0.8, 3.6); });
  if (!made) return;
  const col = new THREE.Color();
  for (const m of made.children as THREE.InstancedMesh[]) at.forEach((a, i) => m.setColorAt(i, col.set(look.kerb[a.c])));
  g.add(made);
}

/** A flag on a pole whose cloth ripples. Its clock is `time.value`. */
function flutter(o: THREE.Object3D, time: { value: number }): void {
  o.traverse((x) => {
    const m = x as THREE.Mesh, was = m.material as THREE.MeshStandardMaterial;
    if (!m.isMesh || was.name !== 'fabric') return;
    const mat = m.material = was.clone(), toyLook = mat.onBeforeCompile;
    mat.onBeforeCompile = (s, r) => {
      toyLook.call(mat, s, r);
      s.uniforms.uWind = time;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += sin(position.x * 5.0 - uWind * 6.0) * 0.12 * max(0.0, position.x);');
    };
    mat.customProgramCacheKey = () => 'turbo-flag';
    m.userData.keep = true;
  });
}

/** The Blender arch over the start, with its lamps, its key and two flags. */
function startArch(g: THREE.Group, w: number, s0: Sample, h: number): Pick<BuiltTrack, 'lights' | 'tick'> | null {
  const name = `prop_startarch_${Math.round(w)}`, LAMPS = ['light_1', 'light_2', 'light_3'];
  const body = toy(name, { skip: [...LAMPS, 'key'] }), key = toy(name, { node: 'key' });
  if (!body || !key) return null;
  const top = new THREE.Group(); top.position.set(s0.x, s0.h, s0.z); top.rotation.y = h; g.add(top);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(w, 2), new THREE.MeshStandardMaterial({ map: chequer(16, 2), roughness: 0.7 }));
  line.rotation.x = -Math.PI / 2; line.position.y = 0.12; top.add(line);
  // Its front looks back at the grid
  const arch = new THREE.Group(); arch.rotation.y = Math.PI; top.add(arch);
  arch.add(body);
  for (const s of [-1, 1]) { const b = signBoard(6.6, 1.65); b.position.set(0, 11.05, s * 0.3); if (s < 0) b.rotation.y = Math.PI; arch.add(b); }
  key.position.set(0, 8, -1.55); key.userData.keep = true; arch.add(key);
  const lamps = LAMPS.map((n, i) => {
    const p = parts(name, { node: n })![0], mat = (p.mat as THREE.MeshStandardMaterial).clone(), m = new THREE.Mesh(p.geo, mat);
    mat.emissive.set('#E5484D'); mat.emissiveIntensity = 0;
    m.position.set((i - 1) * 1.55, 8, 0); m.userData.keep = true; m.castShadow = false; arch.add(m);
    return mat;
  });
  const wind = { value: 0 };
  for (const s of [-1, 1]) { const f = toy('kit_trackside', { node: 'flag_chequer' }); if (!f) break; flutter(f, wind); f.position.set(s * (w / 2 + RUN - 1.2), 0, 0); f.scale.setScalar(1.7); arch.add(f); }
  return {
    lights: (n, go = false) => lamps.forEach((m, i) => { const on = go || i < n; m.color.set(on ? go ? '#7BC74D' : '#E5484D' : '#FFFFFF'); m.emissive.set(go ? '#7BC74D' : '#E5484D'); m.emissiveIntensity = on ? 1.1 : 0; }),
    tick: (t) => { wind.value = t; key.rotation.z = t * 0.7; },
  };
}

export interface BuiltTrack { group: THREE.Group; samples: Sample[]; total: number; grid: { pos: THREE.Vector3; heading: number }[]; /** Where the pit crew stands, by the pit fence near the start, looking at the road. */ crew: { x: number; y: number; z: number; h: number }[]; def: TrackDef; /** The arch's lamps: how many are lit, or all green. */ lights(n: number, go?: boolean): void; /** Each frame: the flags and the key. */ tick(t: number): void }

export function buildTrack(def: TrackDef, layout: Layout = 'standard', opts: { scenery?: boolean; merge?: boolean } = {}): BuiltTrack {
  const g = new THREE.Group();
  const look = THEME3D[def.theme];
  const space = def.theme === 'space';
  const sm = sampleCurve(layoutPoints(def, layout), true, 2);
  const total = curveLength(sm, true);
  const w = def.width;
  track(g, sm, true, w, look, space);

  // Which side is inside (for the pit lane and stands)
  const cx = sm.reduce((a, p) => a + p.x, 0) / sm.length, cz = sm.reduce((a, p) => a + p.z, 0) / sm.length;
  const s0 = sm[0]; const [n0x, n0z] = nrm(s0);
  const inside = Math.sign((cx - s0.x) * n0x + (cz - s0.z) * n0z) || 1;
  const pitSide = inside * (def.pitSide === 'out' ? -1 : 1);

  // Start gantry across the track (its beam spans the width; the chequered line lies across the road)
  const heading = (p: Sample) => Math.atan2(p.tx, p.tz);
  // Built a size up so the chase camera passes under the lights, not through them
  const GS = 1.6;
  const arch = startArch(g, w, s0, heading(s0));
  if (!arch) {
    const gantry = startGantry(w / GS, 3, false);
    gantry.scale.setScalar(GS);
    gantry.position.set(s0.x, s0.h, s0.z); gantry.rotation.y = heading(s0);
    g.add(gantry);
  }
  if (!space) kerbs(g, sm, w, look);

  // Grid: eight slots in two staggered columns behind the line, all facing forward over it
  const grid: BuiltTrack['grid'] = [];
  const slot = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  for (let k = 0; k < 8; k++) {
    const col = k % 2 ? 1 : -1, row = Math.floor(k / 2);
    const back = 7 + row * 9 + (col > 0 ? 4.5 : 0);
    const p = atFraction(sm, -back / total, total); const [nx, nz] = nrm(p);
    const pos = new THREE.Vector3(p.x + nx * col * w / 4, p.h, p.z + nz * col * w / 4);
    grid.push({ pos, heading: heading(p) });
    const box = new THREE.Group(); box.position.copy(pos); box.rotation.y = heading(p);
    put(box, new THREE.BoxGeometry(2.6, 0.02, 0.2), slot, 0, 0.06, 2.6, false);
    for (const sx of [-1, 1]) put(box, new THREE.BoxGeometry(0.2, 0.02, 1.2), slot, sx * 1.3, 0.06, 2.0, false);
    g.add(box);
  }

  // The pit crew's place: in front of the pit fence, just up from the line
  const crew = [7, 10, 13].map((d) => { const p = atFraction(sm, d / total, total), [nx, nz] = nrm(p), out = pitSide * (w / 2 + RUN - 1.1); return { x: p.x + nx * out, y: p.h, z: p.z + nz * out, h: Math.atan2(-nx * pitSide, -nz * pitSide) }; });

  // Pit lane with garages, inside the fence
  if (!space || true) {
    const ph = def.pitHalf ?? 60;
    const lane: Sample[] = [];
    for (let d = -ph; d <= ph; d += 2) { const p = atFraction(sm, d / total, total); const [nx, nz] = nrm(p); lane.push({ ...p, x: p.x + nx * pitSide * (w / 2 + 6), z: p.z + nz * pitSide * (w / 2 + 6) }); }
    const vc = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side: THREE.DoubleSide });
    g.add(band(lane, false, -4.5, 4.5, 0.06, () => '#FFFFFF', vc(space ? '#5B3FA8' : '#66768D')));
    g.add(band(lane, false, pitSide * 4.5 - 0.15, pitSide * 4.5 + 0.15, 0.07, () => '#FFFFFF', vc('#FFFFFF')));
    const garCols = [TT.red, TT.blue, TT.sky, TT.teal, TT.purple, TT.orange, TT.lime, TT.pink];
    for (let i = 4, k = 0; i < lane.length - 4; i += 6, k++) {
      const p = lane[i]; const [nx, nz] = nrm(p);
      const gar = new THREE.Group();
      gar.position.set(p.x + nx * pitSide * 10, p.h, p.z + nz * pitSide * 10);
      gar.rotation.y = heading(p) + (pitSide > 0 ? Math.PI / 2 : -Math.PI / 2);
      put(gar, rbox(10, 5, 8, 0.4), space ? mat('#2B2F6B', 0.4) : mat('#FFFFFF', 0.5), 0, 2.5, 0);
      put(gar, rbox(10.4, 0.6, 8.4, 0.25), paint(garCols[k % garCols.length]), 0, 5.2, 0);
      put(gar, rbox(7, 3.6, 0.2, 0.08), mat(garCols[k % garCols.length], 0.4), 0, 1.9, 4.05);
      for (let j = 0; j < 5; j++) put(gar, new THREE.BoxGeometry(6.6, 0.06, 0.05), mat('#FFFFFF', 0.4), 0, 0.6 + j * 0.65, 4.18, false);
      g.add(gar);
    }
  }

  // Grandstands outside the fence, facing the track
  def.stands.forEach((st) => {
    const sideSign = st.side === 'out' ? -inside : inside;
    const p = atFraction(sm, st.at, total); const [nx, nz] = nrm(p);
    const d = w / 2 + RUN + 4;
    const gs = grandstand(st.len);
    gs.position.set(p.x + nx * sideSign * d, p.h, p.z + nz * sideSign * d);
    gs.rotation.y = Math.atan2(-nx * sideSign, -nz * sideSign);
    g.add(gs);
  });

  // Boost pads
  const boostTex = chevronTexture();
  def.boosts.forEach((f) => {
    const p = atFraction(sm, f, total);
    const made = toy('prop_boostpad');
    if (made) { made.position.set(p.x, p.h + 0.08, p.z); made.rotation.y = heading(p); made.scale.set(w * 0.15, 1, 1.25); made.children.forEach((m) => { m.castShadow = false; }); g.add(made); return; }
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.45, 5), new THREE.MeshStandardMaterial({ map: boostTex, transparent: true, emissive: '#F5A524', emissiveMap: boostTex, emissiveIntensity: 0.8 }));
    pad.rotation.order = 'YXZ'; pad.rotation.y = heading(p); pad.rotation.x = -Math.PI / 2;
    pad.position.set(p.x, p.h + 0.07, p.z);
    g.add(pad);
  });

  if (opts.scenery !== false) scenery(g, def, sm);
  if (opts.merge !== false) mergeStatic(g);
  return { group: g, samples: sm, total, grid, crew, def, lights: arch?.lights ?? (() => {}), tick: arch?.tick ?? (() => {}) };
}

/** Size of a patch of ground: merged scenery is joined per patch, so patches off screen (or outside the shadow's box) are skipped. */
const CELL = 80;
/** Pieces smaller than this (radius) go in their own patches... */
const SMALL = 2.2;
/** ...which are not drawn beyond this distance from the camera. */
const FAR = 220;
/** A colour with more triangles than this is split into patches. */
const SPLIT_TRIS = 12000;

/**
 * Join every still mesh that shares a material into one per patch of ground,
 * so a circuit with hundreds of trees, posts and garages draws in a few dozen
 * calls, and only the nearby patches are drawn. Shapes get only as many
 * facets as their size needs. Instanced meshes (the crowds) and anything
 * marked userData.keep stay as they are. Call `cullFar` each frame to skip
 * small details far away.
 */
export function mergeStatic(root: THREE.Object3D): void {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const groups = new Map<string, { m: THREE.Material; cast: boolean; recv: boolean; small: boolean; geos: THREE.BufferGeometry[]; meshes: THREE.Mesh[] }>();
  const local = new THREE.Matrix4();
  const v = new THREE.Vector3(), sc = new THREE.Vector3(), q = new THREE.Quaternion();
  const pending: { key: string; lk: string; cell: string; me: THREE.Mesh; c: THREE.BufferGeometry; small: boolean; tris: number }[] = [];
  const visit = (o: THREE.Object3D, cb: (o: THREE.Object3D) => void) => { if (o.userData.keep) return; cb(o); for (const c of o.children) visit(c, cb); };
  visit(root, (o) => {
    const me = o as THREE.Mesh;
    if (!me.isMesh || (me as THREE.InstancedMesh).isInstancedMesh || Array.isArray(me.material)) return;
    local.multiplyMatrices(inv, me.matrixWorld);
    if (local.determinant() < 0) return; // mirrored: would turn inside out
    local.decompose(v, q, sc);
    const geo = lighter(me.geometry, Math.max(Math.abs(sc.x), Math.abs(sc.y), Math.abs(sc.z)));
    if (Object.keys(geo.morphAttributes).length) return;
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    const bs = geo.boundingSphere!;
    const radius = bs.radius * local.getMaxScaleOnAxis();
    const small = radius < SMALL;
    v.copy(bs.center).applyMatrix4(local);
    // Very big things (the ground, the sea, hills) stay whole
    const cell = radius > CELL ? 'all' : `${Math.floor(v.x / CELL)},${Math.floor(v.z / CELL)}`;
    const sig = Object.keys(geo.attributes).sort().join(',') + (geo.index ? '|i' : '|n');
    const lk = lookKey(me.material as THREE.Material);
    if (!lookOf.has(lk)) lookOf.set(lk, me.material as THREE.Material);
    // Named pieces (the road, which rain makes shiny) are only merged with pieces of the same name, and keep it
    const key = `${lk}|${sig}|${me.castShadow}|${me.receiveShadow}|${small ? 's' : 'b'}|${me.name}`;
    const c = geo.clone();
    for (const k of Object.keys(c.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color') c.deleteAttribute(k);
    c.applyMatrix4(local);
    pending.push({ key, lk, cell, me, c, small, tris: (c.index ? c.index.count : c.attributes.position.count) / 3 });
  });
  // A colour with lots of triangles (forests, crowds of rocks) is split into patches so far-off
  // patches can be skipped; a colour with few stays one shape, which is fewer draws
  const tris = new Map<string, number>();
  for (const p of pending) tris.set(p.key, (tris.get(p.key) ?? 0) + p.tris);
  for (const p of pending) {
    const split = p.small || (tris.get(p.key) ?? 0) > SPLIT_TRIS;
    const key = split ? `${p.key}|${p.cell}` : p.key;
    let grp = groups.get(key);
    if (!grp) { grp = { m: lookOf.get(p.lk) ?? p.me.material as THREE.Material, cast: p.me.castShadow, recv: p.me.receiveShadow, small: p.small, geos: [], meshes: [] }; groups.set(key, grp); }
    grp.geos.push(p.c); grp.meshes.push(p.me);
  }
  const smalls: THREE.Mesh[] = [];
  for (const grp of groups.values()) {
    if (grp.meshes.length < 2 && !grp.small) {
      // On its own: just swap in the lighter shape
      grp.geos.forEach((x) => x.dispose());
      const me = grp.meshes[0];
      const l = new THREE.Vector3(), lq = new THREE.Quaternion(), ls = new THREE.Vector3();
      me.matrixWorld.decompose(l, lq, ls);
      me.geometry = lighter(me.geometry, Math.max(Math.abs(ls.x), Math.abs(ls.y), Math.abs(ls.z)));
      continue;
    }
    const merged = mergeGeometries(grp.geos, false);
    grp.geos.forEach((x) => x.dispose());
    if (!merged) continue;
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, grp.m);
    mesh.castShadow = grp.cast; mesh.receiveShadow = grp.recv;
    mesh.userData.merged = true;
    mesh.name = grp.meshes[0].name;
    for (const me of grp.meshes) me.removeFromParent();
    root.add(mesh);
    if (grp.small) smalls.push(mesh);
  }
  root.userData.smalls = smalls;
}

/**
 * The same look, even if made twice: lets pieces painted with separate but
 * identical materials merge together. Anything marked userData.unique (a
 * material the game changes later) keeps its own.
 */
const lookOf = new Map<string, THREE.Material>();

const _c = new THREE.Vector3();
/** Skips small merged details far from the camera. Call each frame with the group `mergeStatic` was run on. */
export function cullFar(root: THREE.Object3D, camera: THREE.Camera): void {
  const smalls = root.userData.smalls as THREE.Mesh[] | undefined;
  if (!smalls) return;
  for (const m of smalls) {
    const bs = m.geometry.boundingSphere!;
    _c.copy(bs.center).applyMatrix4(m.matrixWorld);
    m.visible = _c.distanceTo(camera.position) - bs.radius < FAR;
  }
}

let _chev: THREE.CanvasTexture | null = null;
function chevronTexture(): THREE.CanvasTexture {
  if (_chev) return _chev;
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256;
  const c = cv.getContext('2d')!;
  c.fillStyle = 'rgba(46,196,182,.75)'; c.beginPath(); c.roundRect(4, 4, 120, 248, 20); c.fill();
  c.strokeStyle = '#FFFFFF'; c.lineWidth = 18; c.lineCap = 'round'; c.lineJoin = 'round';
  for (let i = 0; i < 3; i++) { const y = 190 - i * 64; c.beginPath(); c.moveTo(22, y + 26); c.lineTo(64, y - 14); c.lineTo(106, y + 26); c.stroke(); }
  _chev = new THREE.CanvasTexture(cv); _chev.colorSpace = THREE.SRGBColorSpace; return _chev;
}

// ---------------------------------------------------------------- scenery

function scenery(g: THREE.Group, def: TrackDef, sm: Sample[]) {
  const look = THEME3D[def.theme];
  let seed = def.id.length * 131 + 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const near = sm.filter((_, i) => i % 4 === 0);
  const clearOf = (x: number, z: number, r: number) => near.every((p) => (p.x - x) ** 2 + (p.z - z) ** 2 > (def.width / 2 + RUN + 4 + r) ** 2);
  const xs = sm.map((p) => p.x), zs = sm.map((p) => p.z);
  const minX = Math.min(...xs) - 80, maxX = Math.max(...xs) + 80, minZ = Math.min(...zs) - 80, maxZ = Math.max(...zs) + 80;

  if (def.theme === 'space') {
    // Stars, planets, rings
    const starGeo = new THREE.BufferGeometry(); const pts: number[] = [];
    for (let i = 0; i < 1800; i++) { const v = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize().multiplyScalar(260 + rnd() * 60); pts.push(v.x, v.y, v.z); }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#FFFFFF', size: 1.4, sizeAttenuation: false })));
    const planets: [number, number, number, number, string, boolean][] = [[0, -20, 10, 26, '#F5A524', true], [-60, 30, 60, 16, '#7DD3FC', false], [70, -10, 40, 12, '#7BC74D', false], [-170, -10, -90, 22, '#8B5CF6', true], [180, 10, 140, 18, '#F2729B', false], [40, 50, 200, 30, '#FFD84D', true]];
    for (const [x, y, z, r, col, ring] of planets) {
      const pl = put(g, new THREE.SphereGeometry(r, 48, 32), new THREE.MeshStandardMaterial({ color: col, roughness: 0.6, emissive: col, emissiveIntensity: 0.15 }), x, y, z);
      if (ring) { const rg = put(g, new THREE.TorusGeometry(r * 1.6, r * 0.12, 8, 64), new THREE.MeshStandardMaterial({ color: '#FFF1A8', roughness: 0.4, emissive: '#FFD84D', emissiveIntensity: 0.3 }), x, y, z); rg.rotation.x = Math.PI / 2.4; rg.scale.z = 0.25; }
      pl.castShadow = false;
    }
    return;
  }

  setPieces(g, def, rnd);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(maxX - minX + 400, maxZ - minZ + 400), new THREE.MeshStandardMaterial({ color: look.ground, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set((minX + maxX) / 2, -0.02, (minZ + maxZ) / 2); ground.receiveShadow = true; g.add(ground);

  const count = def.theme === 'forest' || def.theme === 'jungle' ? 260 : def.theme === 'city' ? 70 : 150;
  for (let i = 0; i < count; i++) {
    const x = minX + rnd() * (maxX - minX), z = minZ + rnd() * (maxZ - minZ);
    const o = themeProp(def.theme, rnd);
    if (!o) continue;
    const r = o.userData.r as number;
    if (!clearOf(x, z, r)) continue;
    if (def.theme === 'volcano' && Math.hypot(x, z - 10) < 40) continue;
    if (def.theme === 'harbour' && z < -86) continue;
    o.position.set(x, 0, z); o.rotation.y = rnd() * Math.PI * 2; g.add(o);
  }
  // A few tyre stacks on the corners
  for (let i = 0; i < sm.length; i += 40) { const p = sm[i]; const [nx, nz] = nrm(p); const t = tyreStack(); t.position.set(p.x + nx * (def.width / 2 + RUN - 1.5), 0, p.z + nz * (def.width / 2 + RUN - 1.5)); g.add(t); }
}

/** Each world's landmark: the sea, the volcano, mountains, a river and waterfall. */
function setPieces(g: THREE.Group, def: TrackDef, rnd: () => number) {
  const water = new THREE.MeshStandardMaterial({ color: '#3BA7E8', roughness: 0.15, metalness: 0.1 });
  if (def.theme === 'harbour') {
    const sea = put(g, new THREE.PlaneGeometry(900, 400), water, 0, 0.0, -88 - 200, false); sea.rotation.x = -Math.PI / 2;
    put(g, rbox(900, 1.2, 6, 0.3), mat('#D9C9A8', 0.8), 0, 0.3, -88, false);
    for (let i = 0; i < 9; i++) { // boats
      const b = new THREE.Group(); b.position.set(-180 + rnd() * 360, 0.2, -130 - rnd() * 160); b.rotation.y = rnd() * 6;
      put(b, rbox(4, 1.4, 10, 0.6), paint([TT.red, TT.orange, '#FFFFFF', TT.blue][i % 4]), 0, 0.5, 0);
      put(b, cyl(0.12, 0.12, 7, 6), mat('#A86B3C', 0.6), 0, 4, 0);
      const sail = put(b, new THREE.ConeGeometry(2.2, 5.5, 3), mat('#FFFFFF', 0.5), 0, 4.3, -0.8); sail.scale.z = 0.15;
      g.add(b);
    }
    for (const x of [-60, 60]) { put(g, cyl(3, 4, 18, 12), mat('#FFFFFF', 0.5), x * 2.6, 9, -110); put(g, cyl(3.2, 3.2, 3, 12), paint(TT.red), x * 2.6, 19, -110); }
  }
  if (def.theme === 'volcano') {
    put(g, new THREE.CylinderGeometry(12, 34, 30, 28, 1, true), mat('#B5523B', 0.9), 0, 15, 10);
    const lava = put(g, new THREE.CircleGeometry(12, 24), new THREE.MeshStandardMaterial({ color: '#F5A524', emissive: '#F5A524', emissiveIntensity: 2 }), 0, 28, 10); lava.rotation.x = -Math.PI / 2;
    const glow = new THREE.PointLight('#F5A524', 3000, 140, 1.6); glow.position.set(0, 40, 10); g.add(glow);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const r = put(g, rbox(3, 18, 3, 1.2), new THREE.MeshStandardMaterial({ color: '#F5A524', emissive: '#F5A524', emissiveIntensity: 1.3 }), Math.cos(a) * 22, 13, 10 + Math.sin(a) * 22); r.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); }
  }
  if (def.theme === 'snow' || def.theme === 'forest' || def.theme === 'desert') {
    const col = def.theme === 'snow' ? '#CBD5E1' : def.theme === 'forest' ? '#5DB143' : '#D9A066';
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.95 + rnd() * 1.1), r = 330 + rnd() * 80, h = 70 + rnd() * 70;
      const m = put(g, new THREE.ConeGeometry(55 + rnd() * 40, h, 7), mat(col, 0.9), Math.cos(a) * r, h / 2 - 4, Math.sin(a) * r * 0.8, false);
      if (def.theme !== 'desert') put(g, new THREE.ConeGeometry(20, h * 0.3, 7), mat('#FFFFFF', 0.7), m.position.x, h - h * 0.15 - 4, m.position.z, false);
    }
  }
  if (def.theme === 'jungle') {
    const river = new THREE.Mesh(new THREE.PlaneGeometry(420, 20), water); river.rotation.x = -Math.PI / 2; river.rotation.z = 0.08; river.position.set(0, 0.015, -12); g.add(river);
    put(g, rbox(60, 40, 16, 4), mat('#B9AE9A', 0.9), 40, 20, 160);
    const fall = put(g, new THREE.PlaneGeometry(16, 38), new THREE.MeshStandardMaterial({ color: '#BFE6FF', emissive: '#7DD3FC', emissiveIntensity: 0.35, roughness: 0.2 }), 40, 19, 151.9, false); fall.rotation.y = Math.PI;
    const pool = put(g, new THREE.CircleGeometry(14, 24), water, 40, 0.03, 140, false); pool.rotation.x = -Math.PI / 2;
  }
}

function themeProp(theme: Theme, rnd: () => number): THREE.Object3D | null {
  const g = new THREE.Group();
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  switch (theme) {
    case 'meadow': case 'harbour': case 'farm': {
      if (theme === 'farm' && rnd() < 0.12) { // windmill
        put(g, cyl(1.6, 2.4, 9, 12), mat('#FFF4DC', 0.6), 0, 4.5, 0); put(g, cone(2.4, 2.4, 12), mat('#B5523B', 0.5), 0, 10.2, 0);
        const blades = new THREE.Group(); blades.position.set(0, 8, 2.3); blades.rotation.z = rnd();
        for (let i = 0; i < 4; i++) { const b = put(blades, rbox(0.8, 6, 0.15, 0.1), mat('#FFFFFF', 0.5), 0, 3, 0); b.parent!.remove(b); const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI) / 2; arm.add(b); blades.add(arm); }
        g.add(blades); g.userData.r = 3; return g;
      }
      const t = lollipopTree(pick(['#5DB143', '#86CC63', '#5DB143']), 2.4 + rnd() * 1.6); t.scale.setScalar(1.6 + rnd()); g.add(t); g.userData.r = 3; return g;
    }
    case 'forest': case 'snow': {
      const h = 6 + rnd() * 6; const col = theme === 'snow' ? '#5DB143' : pick(['#5DB143', '#5DB143', '#5DB143']);
      put(g, cyl(0.4, 0.5, 2, 8), mat('#A86B3C', 0.8), 0, 1, 0);
      for (let i = 0; i < 3; i++) put(g, cone(2.6 - i * 0.6, h / 2.2, 10), mat(col, 0.7), 0, 2 + i * h / 4.5 + h / 4.4, 0);
      if (theme === 'snow') for (let i = 0; i < 3; i++) put(g, cone((2.6 - i * 0.6) * 0.6, h / 6, 10), mat('#FFFFFF', 0.6), 0, 2 + i * h / 4.5 + h / 3, 0);
      g.userData.r = 3; return g;
    }
    case 'desert': {
      if (rnd() < 0.5) { put(g, rbox(1, 5, 1, 0.45), mat('#5DB143', 0.6), 0, 2.5, 0); put(g, rbox(0.7, 2.2, 0.7, 0.3), mat('#5DB143', 0.6), 1, 3, 0); put(g, rbox(1.2, 0.6, 0.6, 0.28), mat('#5DB143', 0.6), 0.5, 2.2, 0); }
      else { const r = put(g, sphere(2 + rnd() * 2, 10, 8), mat(pick(['#D9A066', '#D9A066', '#D9C9A8']), 0.9), 0, 0.5, 0); r.scale.y = 0.6; }
      g.userData.r = 3; return g;
    }
    case 'volcano': {
      if (rnd() < 0.3) { const l = put(g, new THREE.CircleGeometry(2 + rnd() * 3, 16), new THREE.MeshStandardMaterial({ color: '#F5A524', emissive: '#F5A524', emissiveIntensity: 1.4 }), 0, 0.03, 0); l.rotation.x = -Math.PI / 2; }
      else { const r = put(g, new THREE.DodecahedronGeometry(1.5 + rnd() * 2.5), mat(pick(['#B5523B', '#B9AE9A', '#2F3B52']), 0.9), 0, 0.8, 0); r.scale.y = 0.8; }
      g.userData.r = 3; return g;
    }
    case 'city': {
      const h = 14 + rnd() * 30, w = 10 + rnd() * 8; const col = pick([TT.red, TT.blue, TT.pink, TT.teal, TT.purple, TT.orange]);
      put(g, rbox(w, h, w, 0.8), mat(col, 0.45), 0, h / 2, 0);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) put(g, cyl(w * 0.16, w * 0.16, 1, 16), mat(col, 0.45), (i - 0.5) * w * 0.5, h + 0.5, (j - 0.5) * w * 0.5);
      const winM = new THREE.MeshStandardMaterial({ color: '#FFF1A8', emissive: '#FFF1A8', emissiveIntensity: 1.1 });
      for (let y = 3; y < h - 2; y += 3.2) for (const s of [-1, 1]) put(g, new THREE.BoxGeometry(w * 0.7, 1.2, 0.1), winM, 0, y, s * (w / 2 + 0.02), false);
      g.userData.r = w * 0.8; return g;
    }
    case 'jungle': {
      put(g, cyl(0.35, 0.5, 7, 8), mat('#A86B3C', 0.8), 0, 3.5, 0);
      for (let i = 0; i < 6; i++) { const leaf = put(g, rbox(0.9, 0.15, 4, 0.07), mat(pick(['#5DB143', '#5DB143']), 0.6), 0, 7, 0); leaf.parent!.remove(leaf); const arm = new THREE.Group(); arm.position.y = 7; arm.rotation.y = (i / 6) * Math.PI * 2; leaf.position.set(0, -0.4, 2); leaf.rotation.x = 0.35; arm.add(leaf); g.add(arm); }
      g.userData.r = 3; return g;
    }
  }
  return null;
}

/** Look up a track by id. */
export const trackById = (id: string) => TRACKS.find((t) => t.id === id) ?? TRACKS[0];
/** The chequered line texture (re-exported for the HUD minimap later). */
export { chequer };
