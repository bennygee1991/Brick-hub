/**
 * Cheap robots. A robot is about forty little shapes, which is fine for one but not for a
 * whole workshop of them. `fuse` joins the shapes of each moving part (head, arm, leg) into
 * one, painted at the corners; `crowd` draws any number of small robots in a handful of goes.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lighter, plain as unpack } from '../../core/bake';
import { robot, toolModel, type Robot } from './models';

const plain = new THREE.MeshStandardMaterial({ color: '#FFFFFF', vertexColors: true, roughness: 0.32 });
/** Lights: cheeks, eyes and lamps shine the same in shade. */
const shining = new THREE.MeshBasicMaterial({ color: '#FFFFFF', vertexColors: true });

/** Some shapes joined into one, in `to`'s own space, each keeping its colour. */
function join(parts: THREE.Mesh[], to: THREE.Object3D, glow: boolean, picture = false): THREE.BufferGeometry | null {
  if (!parts.length) return null;
  const inv = to.matrixWorld.clone().invert();
  const geos = parts.map((m) => {
    const scale = m.matrixWorld.getMaxScaleOnAxis();
    const from = lighter(m.geometry, scale).clone(), g = from.index ? from.toNonIndexed() : from;
    // Blender parts are packed small, and have soft shading on their corners
    const shade = (m.material as THREE.MeshStandardMaterial).vertexColors ? unpack(g.attributes.color as THREE.BufferAttribute) : null;
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && !(picture && (k === 'uv' || (shade && k === 'color')))) g.deleteAttribute(k); else g.setAttribute(k, unpack(g.attributes[k] as THREE.BufferAttribute));
    if (picture) return g.applyMatrix4(inv.clone().multiply(m.matrixWorld));
    const mt = m.material as THREE.MeshStandardMaterial;
    const c = mt.color.clone();
    if (glow && mt.emissive) c.multiplyScalar(0.75).add(mt.emissive.clone().multiplyScalar(0.4));
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      c.toArray(col, i * 3);
      if (shade) { col[i * 3] *= shade.getX(i); col[i * 3 + 1] *= shade.getY(i); col[i * 3 + 2] *= shade.getZ(i); }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g.applyMatrix4(inv.clone().multiply(m.matrixWorld));
  });
  const out = mergeGeometries(geos, false);
  geos.forEach((g) => g.dispose());
  return out;
}

const glows = (m: THREE.Mesh) => { const x = m.material as THREE.MeshStandardMaterial; return x.type === 'MeshBasicMaterial' || (!!x.emissive && x.emissive.getHex() !== 0); };

/** Joins what can be joined, pictures too. Anything in `keep` (blinking eyes, a changing lamp) stays as it is, and so do see-through bits. */
export function fuse(root: THREE.Object3D, joints: THREE.Object3D[], keep: THREE.Object3D[] = []): void {
  root.updateMatrixWorld(true);
  const at = new Map<THREE.Object3D, THREE.Mesh[]>(joints.map((j) => [j, []]));
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || keep.includes(m) || (m.material as THREE.Material).transparent) return;
    for (let x: THREE.Object3D | null = m; x; x = x.parent) if (at.has(x)) { at.get(x)!.push(m); return; }
  });
  for (const [j, list] of at) {
    const map = (m: THREE.Mesh) => (m.material as THREE.MeshStandardMaterial).map;
    for (const look of new Set(list.filter(map).map((m) => m.material as THREE.Material))) {
      const some = list.filter((m) => m.material === look), geo = join(some, j, false, true);
      if (!geo) continue;
      some.forEach((m) => m.removeFromParent());
      const one = new THREE.Mesh(geo, look);
      one.castShadow = some[0].castShadow; one.receiveShadow = some[0].receiveShadow;
      j.add(one);
    }
    // Flat things on the ground cast no shadow, so they are joined apart
    for (const [glow, casts] of [[false, true], [false, false], [true, false]]) {
      const some = list.filter((m) => !map(m) && glows(m) === glow && (glow || m.castShadow === casts));
      const geo = join(some, j, glow);
      if (!geo) continue;
      const one = new THREE.Mesh(geo, glow ? shining : plain);
      one.castShadow = casts; one.receiveShadow = !glow;
      some.forEach((m) => m.removeFromParent());
      j.add(one);
    }
  }
}

/** A robot with far fewer pieces, that still walks, waves and blinks. */
export function lightRobot(colour: string, scale = 1, opts: Parameters<typeof robot>[2] = {}, dress?: (r: Robot) => void): Robot {
  const r = robot(colour, scale, opts);
  dress?.(r);
  // The wind-up key turns by itself, so it is its own part
  const key = r.body.children[r.body.children.length - 1];
  // An eye may be a mesh, or a joint with one in it
  const eyes = r.eyes.map((e) => ((e as THREE.Mesh).isMesh ? e : e.children[0]));
  fuse(r.group, [r.body, r.head, key, ...r.arms, ...r.legs], [r.lamp, ...eyes]);
  const turner = key.children.find((c) => (c as THREE.Mesh).isMesh);
  if (turner) turner.onBeforeRender = () => { key.rotation.z = performance.now() / 600; };
  r.group.userData.live = true;
  return r;
}

export interface Crowd {
  group: THREE.Group;
  /** Puts robot `i` somewhere, facing `turn`. `swing` moves its arms and legs, unless `arms` says where its arms are: how far each is lifted, and rolled out. */
  place(i: number, x: number, y: number, z: number, turn: number, swing: number, arms?: [lift: number, roll: number][]): void;
  done(): void;
}

/** Lots of small robots, one colour each, and a tool each if they have one. */
export function crowd(colours: string[], scale: number, tools: string[] = []): Crowd {
  const group = new THREE.Group();
  group.userData.live = true;
  const SHELL = '#FFFFFF';
  const r = robot(SHELL, 1, { far: true });
  r.group.updateMatrixWorld(true);
  const n = colours.length, tints = colours.map((c) => new THREE.Color(c));
  /** The part's shapes: its painted shell (tinted for each robot), the rest, and its lights. */
  const part = (joint: THREE.Object3D, copies: number, skip: THREE.Object3D[] = []) => {
    const list: THREE.Mesh[] = [];
    const walk = (o: THREE.Object3D) => { if (skip.includes(o)) return; const m = o as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) list.push(m); o.children.forEach(walk); };
    walk(joint);
    const isShell = (m: THREE.Mesh) => m.material === r.shell.material;
    return ([[list.filter(isShell), false, true], [list.filter((m) => !isShell(m) && !glows(m)), false, false], [list.filter((m) => !isShell(m) && glows(m)), true, false]] as [THREE.Mesh[], boolean, boolean][]).flatMap(([some, glow, tint]) => {
      const geo = join(some, joint, glow);
      if (!geo) return [];
      const im = new THREE.InstancedMesh(geo, glow ? shining : plain, n * copies);
      im.frustumCulled = false;
      im.castShadow = tint; im.receiveShadow = !glow;
      if (tint) for (let i = 0; i < n * copies; i++) im.setColorAt(i, tints[Math.floor(i / copies)]);
      group.add(im);
      return [im];
    });
  };
  const body = part(r.body, 1, [...r.arms, ...r.legs]), arms = part(r.arms[0], 2), legs = part(r.legs[0], 2);
  // One set of shapes for each kind of tool, and which robot holds which one
  const kinds = [...new Set(tools)].map((k) => {
    const m = toolModel(k), list: THREE.Mesh[] = [];
    m.updateMatrixWorld(true);
    m.traverse((o) => { if ((o as THREE.Mesh).isMesh) list.push(o as THREE.Mesh); });
    const has = tools.flatMap((t, i) => (t === k ? [i] : []));
    const im = new THREE.InstancedMesh(join(list, m, false)!, plain, has.length);
    im.frustumCulled = false;
    group.add(im);
    return { im, has };
  });
  const grip = new THREE.Matrix4().makeTranslation(0, -0.3, 0.08);
  const base = new THREE.Matrix4(), limb = new THREE.Matrix4(), spin = new THREE.Matrix4();
  const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(scale, scale, scale);
  const bend = new THREE.Euler();
  const put = (set: THREE.InstancedMesh[], i: number, joint: THREE.Object3D, turn: number, roll = 0) => {
    limb.multiplyMatrices(base, spin.makeRotationFromEuler(bend.set(turn, 0, roll)).setPosition(joint.position));
    for (const m of set) m.setMatrixAt(i, limb);
  };
  return {
    group,
    place(i, x, y, z, turn, swing, pose) {
      base.compose(p.set(x, y, z), q.setFromAxisAngle(up, turn), s);
      for (const m of body) m.setMatrixAt(i, base);
      for (const k of [0, 1]) { const sw = k ? -swing : swing; put(legs, i * 2 + k, r.legs[k], sw); put(arms, i * 2 + k, r.arms[k], pose ? pose[k][0] : -sw, pose?.[k][1]); }
      // The last arm put is the one with the tool in it
      for (const { im, has } of kinds) { const j = has.indexOf(i); if (j >= 0) im.setMatrixAt(j, spin.multiplyMatrices(limb, grip)); }
    },
    done() { for (const m of [...body, ...arms, ...legs, ...kinds.map((k) => k.im)]) m.instanceMatrix.needsUpdate = true; },
  };
}
