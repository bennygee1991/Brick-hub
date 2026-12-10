/**
 * The plants in the 3D garden room, built from simple shapes in the toy style.
 * A plant is rebuilt as it grows (about once a second), so it gets taller
 * smoothly within each stage: seed, roots, shoot, leaves, bud, flower (or
 * sapling, young tree, tree). Roots grow in a thin layer behind the planter's
 * glass front, so a child can watch them push down through the soil.
 *
 * Plant space: y = 0 is the soil surface; +z faces the glass (and the camera).
 */
import * as THREE from 'three';
import { mat, sphere, cyl, cone } from '../../hub/toy';
import { toyMaterial } from '../../core/engine';
import { grown, isDry, LAST, seedInfo, stage, STAGE_AT, type GrowSpot, type SeedId } from './growGarden';

/** Where the roots grow: just behind the glass. */
export const ROOT_Z = 0.17;
/** How deep the soil goes below the surface. */
export const SOIL_DEPTH = 0.62;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => 1 - (1 - clamp01(v)) ** 2;

// ---------------------------------------------------------------- materials (shared)
const sided = new Map<string, THREE.MeshStandardMaterial>();
/** Leaves and petals are thin, so both sides are drawn. */
function leafMat(colour: string): THREE.MeshStandardMaterial {
  let m = sided.get(colour);
  if (!m) { m = toyMaterial(colour, { rough: 0.55 }); m.side = THREE.DoubleSide; sided.set(colour, m); }
  return m;
}

// ---------------------------------------------------------------- shapes made once
const shapeCache = new Map<string, THREE.BufferGeometry>();
function once(key: string, make: () => THREE.BufferGeometry) {
  let g = shapeCache.get(key);
  if (!g) { g = make(); shapeCache.set(key, g); }
  return g;
}

/** A leaf pointing along +x, about 1 long, gently cupped and curving down at the tip. */
function leafGeo(kind: 'long' | 'heart' | 'round' | 'oak'): THREE.BufferGeometry {
  return once(`leaf-${kind}`, () => {
    const s = new THREE.Shape();
    if (kind === 'oak') {
      // Wavy-edged oak leaf
      s.moveTo(0, 0);
      const lobes = 4;
      for (let i = 0; i <= lobes; i++) { const x = 0.12 + (i / lobes) * 0.82; s.quadraticCurveTo(x - 0.06, 0.2 + 0.05 * (i % 2), x, 0.11 + (i === lobes ? -0.1 : 0.04)); }
      s.quadraticCurveTo(1.02, 0, 0.94, -0.02);
      for (let i = lobes; i >= 0; i--) { const x = 0.12 + (i / lobes) * 0.82; s.quadraticCurveTo(x + 0.06, -0.2 - 0.05 * (i % 2), x - 0.04, -0.1); }
      s.lineTo(0, 0);
    } else {
      const w = kind === 'heart' ? 0.42 : kind === 'round' ? 0.4 : 0.24;
      s.moveTo(0, 0);
      s.bezierCurveTo(0.15, w * (kind === 'heart' ? 1.2 : 0.9), 0.7, w, 1, 0);
      s.bezierCurveTo(0.7, -w, 0.15, -w * (kind === 'heart' ? 1.2 : 0.9), 0, 0);
    }
    const g = new THREE.ShapeGeometry(s, 10);
    // Cup it a little and let the tip curve down
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      p.setZ(i, -0.35 * x * x + 0.5 * y * y);
    }
    g.computeVertexNormals();
    // Lay it flat: the leaf's face points up (+y), its length along +x
    g.rotateX(-Math.PI / 2);
    return g;
  });
}

/** A petal: a flattened, slightly cupped teardrop along +x. */
function petalGeo(kind: 'long' | 'wide' | 'cup'): THREE.BufferGeometry {
  return once(`petal-${kind}`, () => {
    const s = new THREE.Shape();
    const w = kind === 'long' ? 0.18 : kind === 'wide' ? 0.42 : 0.62;
    s.moveTo(0, 0);
    s.bezierCurveTo(0.2, w * 0.8, 0.85, w * 1.05, 1, kind === 'cup' ? 0.12 : 0);
    if (kind === 'cup') s.bezierCurveTo(1.05, 0, 1, -0.12, 1, -0.12);
    s.bezierCurveTo(0.85, -w * 1.05, 0.2, -w * 0.8, 0, 0);
    const g = new THREE.ShapeGeometry(s, 10);
    const p = g.attributes.position;
    const cupK = kind === 'cup' ? 0.9 : 0.35;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, cupK * y * y + (kind === 'cup' ? 0.45 * x * x : 0.08 * x)); }
    g.computeVertexNormals();
    g.rotateX(-Math.PI / 2);
    return g;
  });
}

/** Leafy clumps for a tree's crown: a softly bumpy ball. */
function crownGeo(): THREE.BufferGeometry {
  return once('crown', () => {
    const g = new THREE.IcosahedronGeometry(1, 2);
    const p = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = 1 + 0.07 * Math.sin(v.x * 7.1 + v.y * 3.3) * Math.cos(v.z * 6.2 - v.y * 2.1);
      v.multiplyScalar(n); p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  });
}

// ---------------------------------------------------------------- small seeded randomness (roots look the same each visit)
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// ---------------------------------------------------------------- per-species look
interface Look {
  stemColour: string; leaf: 'long' | 'heart' | 'round' | 'oak'; leafSize: number; leafColour: string;
  /** Final stem height above the soil. */
  height: number; stemR: number;
}
const LOOKS: Record<SeedId, Look> = {
  sunflower: { stemColour: '#5E9E35', leaf: 'heart', leafSize: 0.34, leafColour: '#5DAA3A', height: 1.55, stemR: 0.035 },
  daisy: { stemColour: '#6DAE45', leaf: 'round', leafSize: 0.17, leafColour: '#6DB548', height: 0.62, stemR: 0.018 },
  poppy: { stemColour: '#7CA85A', leaf: 'long', leafSize: 0.24, leafColour: '#86AE5E', height: 0.9, stemR: 0.016 },
  cornflower: { stemColour: '#7FA670', leaf: 'long', leafSize: 0.26, leafColour: '#8DB07E', height: 0.85, stemR: 0.016 },
  marigold: { stemColour: '#4E8F33', leaf: 'oak', leafSize: 0.2, leafColour: '#4E9A2C', height: 0.6, stemR: 0.022 },
  apple: { stemColour: '#8A5A34', leaf: 'round', leafSize: 0.2, leafColour: '#5DB040', height: 2.2, stemR: 0.09 },
  oak: { stemColour: '#7A5232', leaf: 'oak', leafSize: 0.24, leafColour: '#4E9A2C', height: 2.4, stemR: 0.1 },
};
const DRY_LEAF = '#B5C77A';

// ---------------------------------------------------------------- building blocks
function track<T extends THREE.BufferGeometry>(g: THREE.Group, geo: T): T { (g.userData.own as THREE.BufferGeometry[]).push(geo); return geo; }

/** A tube along points (roots, curving stems). */
function tube(g: THREE.Group, pts: THREE.Vector3[], r: number, colour: string, taper = true) {
  if (pts.length < 2) return;
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = track(g, new THREE.TubeGeometry(curve, Math.max(4, pts.length * 4), r, 6, false));
  if (taper) {
    // Thin towards the tip
    const p = geo.attributes.position, n = geo.attributes.normal;
    const rings = geo.parameters.tubularSegments + 1, sides = geo.parameters.radialSegments + 1;
    for (let i = 0; i < rings; i++) {
      const k = 1 - 0.75 * (i / (rings - 1));
      const c = curve.getPointAt(i / (rings - 1));
      for (let j = 0; j < sides; j++) {
        const idx = i * sides + j;
        if (idx >= p.count) break;
        p.setXYZ(idx, c.x + (p.getX(idx) - c.x) * k, c.y + (p.getY(idx) - c.y) * k, c.z + (p.getZ(idx) - c.z) * k);
      }
    }
    p.needsUpdate = true; n.needsUpdate = true;
  }
  const m = new THREE.Mesh(geo, mat(colour, 0.6));
  m.castShadow = false;
  g.add(m);
}

/** A leaf on a stem at height y, turned to `turn` radians, tilted up (or drooping). */
function leaf(g: THREE.Group, look: Look, y: number, turn: number, size: number, dry: boolean, lift = 0.45) {
  const holder = new THREE.Group();
  holder.position.set(0, y, 0);
  holder.rotation.y = turn;
  const m = new THREE.Mesh(leafGeo(look.leaf), leafMat(dry ? DRY_LEAF : look.leafColour));
  m.scale.setScalar(size);
  m.rotation.z = dry ? -0.55 : lift;
  m.position.x = look.stemR * 0.8;
  m.castShadow = true;
  holder.add(m);
  g.add(holder);
}

const GOLDEN = 2.39996;

// ---------------------------------------------------------------- flower heads (facing up and towards the camera)
function flowerHead(id: SeedId, open: number): THREE.Group {
  const head = new THREE.Group();
  const info = seedInfo(id);
  const o = 0.35 + 0.65 * ease(open);
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = true; head.add(me); return me; };
  const ring = (n: number, kind: 'long' | 'wide' | 'cup', len: number, colour: string, lift: number, offset = 0, r0 = 0) => {
    for (let i = 0; i < n; i++) {
      const h = new THREE.Group();
      h.rotation.y = offset + (i / n) * Math.PI * 2;
      const p = add(petalGeo(kind), leafMat(colour));
      head.remove(p); h.add(p);
      p.position.x = r0;
      p.scale.setScalar(len * o);
      p.rotation.z = lift * (1.6 - o * 0.6);
      head.add(h);
    }
  };
  if (id === 'sunflower') {
    ring(16, 'long', 0.3, '#FFC928', 0.18, 0, 0.12);
    ring(16, 'long', 0.26, '#F5B000', 0.3, Math.PI / 16, 0.1);
    const disc = add(cyl(0.15, 0.15, 0.06, 28), mat('#5A3A1E', 0.8), 0, 0.02, 0);
    disc.scale.setScalar(o);
    const dome = add(sphere(0.14, 24, 10), mat('#7A4E2D', 0.9), 0, 0.04, 0);
    dome.scale.set(o, 0.3 * o, o);
    // Seeds in a spiral
    for (let i = 0; i < 40; i++) { const r = 0.02 * Math.sqrt(i) * o, a = i * GOLDEN; add(sphere(0.012, 6, 4), mat('#3A2410', 0.9), Math.cos(a) * r, 0.06 * o, Math.sin(a) * r); }
  } else if (id === 'daisy') {
    ring(22, 'long', 0.17, '#FFFFFF', 0.12, 0, 0.03);
    ring(12, 'long', 0.13, '#F4F1EA', 0.32, 0.13, 0.02);
    const dome = add(sphere(0.05, 18, 10), mat('#FFD84D', 0.6), 0, 0.015, 0);
    dome.scale.set(o, 0.6 * o, o);
  } else if (id === 'poppy') {
    ring(4, 'cup', 0.2, '#E5484D', 0.7, 0, 0.01);
    ring(4, 'cup', 0.17, '#D93A40', 0.95, Math.PI / 4, 0.0);
    // The black blotches and the seed pod in the middle
    add(sphere(0.045, 16, 10), mat('#2A2A33', 0.7), 0, 0.03, 0).scale.set(o, 0.7 * o, o);
    add(cyl(0.035, 0.03, 0.03, 12), mat('#8FA678', 0.6), 0, 0.06 * o, 0).scale.setScalar(o);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; add(sphere(0.008, 6, 4), mat('#2A2A33', 0.6), Math.cos(a) * 0.05 * o, 0.05 * o, Math.sin(a) * 0.05 * o); }
  } else if (id === 'cornflower') {
    // A ring of frilly trumpet florets around a darker middle
    for (let i = 0; i < 14; i++) {
      const h = new THREE.Group();
      h.rotation.y = (i / 14) * Math.PI * 2;
      const t = new THREE.Mesh(cone(0.035, 0.11, 10), mat(info.petal, 0.45));
      t.rotation.z = -Math.PI / 2 - 0.35 * (1.4 - o * 0.4);
      t.position.set(0.065 * o, 0.03, 0);
      t.scale.setScalar(o);
      t.castShadow = true;
      h.add(t);
      head.add(h);
    }
    add(sphere(0.045, 14, 10), mat('#2B3A67', 0.6), 0, 0.03, 0).scale.set(o, 0.8 * o, o);
    for (let i = 0; i < 7; i++) { const a = i * GOLDEN; add(cone(0.015, 0.05, 6), mat('#3E5BB8', 0.5), Math.cos(a) * 0.025, 0.07 * o, Math.sin(a) * 0.025); }
  } else {
    // Marigold: a ruffled pompom
    for (let layer = 0; layer < 4; layer++) {
      const n = 14 - layer * 3, r = (0.12 - layer * 0.03) * o;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + layer * 0.4;
        const p = add(sphere(0.05, 10, 8), mat(layer % 2 ? '#F5A524' : '#E8871A', 0.55), Math.cos(a) * r, 0.02 + layer * 0.03 * o, Math.sin(a) * r);
        p.scale.set(0.9 * o, 0.45 * o, 0.9 * o);
      }
    }
    add(sphere(0.035, 10, 8), mat('#C9631A', 0.6), 0, 0.12 * o, 0).scale.setScalar(o);
  }
  // Green cup underneath
  add(sphere(0.05, 12, 8), mat('#5E9E35', 0.6), 0, -0.03, 0).scale.set(1, 0.6, 1);
  return head;
}

function bud(id: SeedId, k: number): THREE.Group {
  const b = new THREE.Group();
  const s = 0.55 + 0.45 * ease(k);
  const body = new THREE.Mesh(sphere(0.06, 14, 10), mat('#6DAE45', 0.55));
  body.scale.set(s, 1.5 * s, s);
  body.position.y = 0.07 * s;
  b.add(body);
  // A peek of petal colour at the tip
  const tip = new THREE.Mesh(sphere(0.04, 12, 8), mat(seedInfo(id).petal, 0.5));
  tip.position.y = 0.15 * s;
  tip.scale.set(s, (0.8 + k * 0.6) * s, s);
  b.add(tip);
  for (let i = 0; i < 4; i++) {
    const h = new THREE.Group();
    h.rotation.y = (i / 4) * Math.PI * 2;
    const sep = new THREE.Mesh(leafGeo('long'), leafMat('#5E9E35'));
    sep.scale.setScalar(0.1 * s);
    sep.rotation.z = 1.2;
    sep.position.y = 0.02;
    h.add(sep);
    b.add(h);
  }
  return b;
}

// ---------------------------------------------------------------- the seed and roots
function seedMesh(id: SeedId, swell: number): THREE.Mesh {
  const info = seedInfo(id);
  const tree = !!info.tree;
  const colour = id === 'sunflower' ? '#3A3A44' : id === 'oak' ? '#B07A3C' : id === 'apple' ? '#5A3A1E' : id === 'poppy' ? '#4A4F66' : '#B89559';
  const r = tree ? 0.095 : id === 'sunflower' ? 0.08 : 0.065;
  const m = new THREE.Mesh(sphere(r, 14, 10), mat(colour, 0.5));
  m.scale.set(1 + swell * 0.25, (id === 'sunflower' || id === 'apple' ? 0.7 : 0.85) + swell * 0.2, 0.7);
  if (id === 'sunflower') m.rotation.z = 0.5;
  return m;
}

function roots(g: THREE.Group, spot: GrowSpot, index: number, f: number) {
  if (f <= 0) return;
  const tree = !!seedInfo(spot.seed).tree;
  const colour = tree ? '#D7B88A' : '#F3E4C4';
  const R = rng(index * 977 + spot.planted % 10007);
  const depth = SOIL_DEPTH - 0.06;
  // The main root goes down, wiggling a little
  const main: THREE.Vector3[] = [];
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * f;
    main.push(new THREE.Vector3(Math.sin(t * 9 + R() * 2) * 0.03 * t, -0.1 - t * depth, ROOT_Z + Math.sin(t * 5) * 0.01));
  }
  tube(g, main, tree ? 0.03 : 0.02, colour);
  // Side roots branch off and spread
  const n = tree ? 9 : 7;
  for (let i = 0; i < n; i++) {
    const at = 0.12 + (i / n) * 0.75;
    if (f < at + 0.04) continue;
    const grow = Math.min(1, (f - at) / 0.45);
    const base = main[Math.min(main.length - 1, Math.round((at / f) * steps))] ?? main[main.length - 1];
    const side = i % 2 ? 1 : -1;
    const len = (0.16 + R() * 0.16) * (tree ? 1.5 : 1) * grow * (1 - at * 0.4);
    const pts = [base.clone()];
    for (let s = 1; s <= 4; s++) {
      const t = s / 4;
      pts.push(new THREE.Vector3(base.x + side * len * t, base.y - len * t * (0.45 + R() * 0.2) - 0.02 * Math.sin(t * 3), ROOT_Z + (R() - 0.5) * 0.02));
    }
    tube(g, pts, tree ? 0.017 : 0.011, colour);
    // Tiny root hairs near the tip of the longest ones
    if (grow > 0.7 && !tree) {
      const tip = pts[pts.length - 1];
      tube(g, [tip, new THREE.Vector3(tip.x + side * 0.04, tip.y - 0.05, ROOT_Z)], 0.006, colour, false);
    }
  }
}

// ---------------------------------------------------------------- one plant
export interface PlantModel { group: THREE.Group; key: string; head?: THREE.Object3D; height: number }

/** Build the plant as it is at `now`. `index` keeps its roots the same each visit. */
export function buildPlant(spot: GrowSpot, index: number, now: number): PlantModel {
  const g = new THREE.Group();
  g.userData.own = [] as THREE.BufferGeometry[];
  const info = seedInfo(spot.seed);
  const look = LOOKS[spot.seed];
  const tree = !!info.tree;
  const gMs = grown(spot, now);
  const k = stage(spot, now);
  const dry = isDry(spot, now);
  const at = (a: number, b: number) => clamp01((gMs - STAGE_AT[a]) / (STAGE_AT[b] - STAGE_AT[a]));

  // The seed sits against the glass until the shoot is well up
  if (k <= 2) {
    const sd = seedMesh(spot.seed, at(0, 1));
    sd.position.set(0, -0.12, ROOT_Z);
    if (k === 2) sd.scale.multiplyScalar(0.8);
    g.add(sd);
  }
  // Roots: from stage 1, growing until the plant is grown
  const rootF = k >= 1 ? 0.12 + 0.88 * ease((gMs - STAGE_AT[1]) / (STAGE_AT[LAST] - STAGE_AT[1]) * 1.4) : 0;
  roots(g, spot, index, rootF);
  // A white tip pushing up just before the shoot
  if (k === 1) {
    const up = at(1, 2);
    tube(g, [new THREE.Vector3(0, -0.1, ROOT_Z), new THREE.Vector3(0.01, -0.1 + up * 0.09, ROOT_Z * 0.6)], 0.008, '#EAF2C8', false);
  }

  let height = 0;
  let head: THREE.Object3D | undefined;
  if (k >= 2) {
    // The stem: from under the soil up to the top
    const grow = tree
      ? 0.12 + (look.height - 0.12) * clamp01((gMs - STAGE_AT[2]) / (STAGE_AT[LAST] - STAGE_AT[2])) ** 1.5
      : 0.1 + (look.height - 0.1) * ease((gMs - STAGE_AT[2]) / (STAGE_AT[4] + 25_000 - STAGE_AT[2]));
    height = grow;
    const lean = dry ? 0.12 : 0;
    const woody = tree && k >= 3;
    const r = woody ? look.stemR * (0.4 + 0.6 * at(3, LAST)) : tree ? 0.012 : look.stemR;
    const top = new THREE.Vector3(lean * height, height - (dry ? 0.04 * height : 0), 0);
    const stemPts = [new THREE.Vector3(0, -0.06, ROOT_Z * 0.5), new THREE.Vector3(0, 0, 0), new THREE.Vector3(lean * 0.3 * height, height * 0.5, 0), top];
    const curve = new THREE.CatmullRomCurve3(stemPts);
    const geo = track(g, new THREE.TubeGeometry(curve, 16, r, 8, false));
    const stemM = new THREE.Mesh(geo, mat(woody ? look.stemColour : tree ? '#6DAE45' : look.stemColour, woody ? 0.85 : 0.5));
    stemM.castShadow = true;
    g.add(stemM);
    // Seed leaves on a new shoot
    if (k === 2) {
      const s = 0.35 + 0.65 * at(2, 3);
      for (const side of [0, Math.PI]) {
        const h = new THREE.Group(); h.position.copy(top); h.rotation.y = side + 0.3;
        const m = new THREE.Mesh(leafGeo('round'), leafMat(dry ? DRY_LEAF : '#7BC74D'));
        m.scale.setScalar(0.11 * s); m.rotation.z = dry ? -0.5 : 0.35; m.castShadow = true;
        h.add(m); g.add(h);
      }
    }
    if (!tree && k >= 3) {
      // True leaves up the stem, turning like a spiral staircase
      const n = k === 3 ? 2 + Math.round(at(3, 4) * 2) : k === 4 ? 5 : 6;
      for (let i = 0; i < n; i++) {
        const y = height * (0.12 + (i / Math.max(1, n)) * (spot.seed === 'daisy' || spot.seed === 'marigold' ? 0.4 : 0.62));
        const size = look.leafSize * (1 - i * 0.07) * (k === 3 && i >= n - 2 ? 0.5 + 0.5 * at(3, 4) : 1);
        leaf(g, look, y, i * GOLDEN + 0.5, size, dry);
      }
      if (spot.seed === 'daisy' || spot.seed === 'marigold') for (let i = 0; i < 5; i++) leaf(g, look, 0.01, i * 1.25, look.leafSize * 1.1, dry, 0.12);
    }
    if (!tree && k === 4) {
      const b = bud(spot.seed, at(4, 5));
      b.position.copy(top);
      g.add(b);
      head = b;
    }
    if (!tree && k === LAST) {
      const fh = flowerHead(spot.seed, 1);
      fh.position.copy(top);
      fh.rotation.x = spot.seed === 'sunflower' ? 1.05 : 0.75;
      g.add(fh);
      head = fh;
    }
    if (tree && k >= 3) height += treeTop(g, spot, look, k, at, top, dry);
  }
  g.traverse((o) => { o.userData.plantOf = index; });
  return { group: g, key: `${k}-${Math.round(gMs / 3000)}-${dry}`, head, height };
}

/** Adds the leaves or crown; returns how far the crown reaches above the trunk. */
function treeTop(g: THREE.Group, spot: GrowSpot, look: Look, k: number, at: (a: number, b: number) => number, top: THREE.Vector3, dry: boolean): number {
  const leafy = dry ? '#A9C46F' : spot.seed === 'oak' ? '#4E9A2C' : '#5DB040';
  const leafy2 = dry ? '#9DB866' : spot.seed === 'oak' ? '#3F8A26' : '#4FA238';
  if (k === 3) {
    // A sapling: a few leaves on a thin woody stem
    const n = 6 + Math.round(at(3, 4) * 4);
    for (let i = 0; i < n; i++) leaf(g, look, top.y * (0.3 + (i / n) * 0.72), i * GOLDEN, look.leafSize * (0.75 + 0.25 * at(3, 4)), dry);
    return 0.1;
  }
  // Branches and a crown of leafy clumps
  const grow = k === 4 ? 0.45 + 0.35 * at(4, 5) : 1;
  const R = rng(spot.planted % 7919 + 3);
  const crownY = top.y;
  const branchCol = look.stemColour;
  for (const side of [-1, 1]) {
    const from = new THREE.Vector3(0, crownY * 0.62, 0);
    const to = new THREE.Vector3(side * 0.45 * grow, crownY * 0.9, (R() - 0.5) * 0.2);
    tube(g, [from, from.clone().lerp(to, 0.5).add(new THREE.Vector3(0, 0.05, 0)), to], look.stemR * 0.45, branchCol);
  }
  const blobs = k === 4 ? 5 : 9;
  const r0 = (spot.seed === 'oak' ? 0.68 : 0.6) * grow;
  const spots: THREE.Vector3[] = [new THREE.Vector3(0, crownY + r0 * 0.5, 0)];
  for (let i = 1; i < blobs; i++) {
    const a = i * GOLDEN;
    spots.push(new THREE.Vector3(Math.cos(a) * r0 * 0.95, crownY + r0 * (0.1 + 0.55 * R()), Math.sin(a) * r0 * 0.7));
  }
  spots.forEach((p, i) => {
    const m = new THREE.Mesh(crownGeo(), mat(i % 3 === 0 ? leafy2 : leafy, 0.7));
    m.position.copy(p);
    m.scale.setScalar(r0 * (i === 0 ? 0.95 : 0.7 + 0.15 * R()));
    m.rotation.set(R() * 3, R() * 3, 0);
    m.castShadow = true;
    g.add(m);
  });
  if (k === LAST) {
    // Apples or acorns hanging round the front of the crown
    for (let i = 0; i < 9; i++) {
      // Spread round the front of the crown, facing the camera
      const a = (i / 9) * Math.PI * 2 + (R() - 0.5) * 0.4;
      const c = spots[0];
      const rr = r0 * (0.55 + 0.4 * R());
      const p = new THREE.Vector3(c.x + Math.cos(a) * rr * 1.3, c.y - r0 * 0.15 + Math.sin(a) * rr * 0.8, c.z + r0 * 0.95);
      if (spot.seed === 'apple') {
        const ap = new THREE.Mesh(sphere(0.095, 14, 10), mat('#E5484D', 0.35));
        ap.scale.set(1, 0.92, 1);
        ap.position.copy(p); ap.castShadow = true; g.add(ap);
        const st = new THREE.Mesh(cyl(0.008, 0.008, 0.05, 5), mat('#6E4A2A', 0.8));
        st.position.set(p.x, p.y + 0.1, p.z); g.add(st);
      } else {
        const nut = new THREE.Mesh(sphere(0.04, 12, 8), mat('#C98A4B', 0.45));
        nut.scale.set(1, 1.35, 1); nut.position.copy(p); g.add(nut);
        const cap = new THREE.Mesh(sphere(0.045, 12, 6, ), mat('#7A5A32', 0.9));
        cap.scale.set(1, 0.55, 1); cap.position.set(p.x, p.y + 0.04, p.z); g.add(cap);
      }
    }
  }
  return r0 * 1.9;
}

/** Free a plant's own shapes (shared ones stay). */
export function disposePlant(m: PlantModel): void {
  (m.group.userData.own as THREE.BufferGeometry[]).forEach((geo) => geo.dispose());
}
