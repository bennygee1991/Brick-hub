/**
 * My Garden as a real 3D garden room. The child walks up and down the paths
 * (thumb stick, arrow keys, or tap where to go) between wooden planters with
 * glass fronts, so the roots can be seen growing in the soil. Tap a planter
 * (or walk up to it) to plant a seed, water it, or look closer. The watering
 * can can also be dragged with a finger and dropped on any planter.
 *
 * The growing itself (real time, only while the soil is wet) and the saving
 * live in growGarden.ts, shared with the tests.
 */
import * as THREE from 'three';
import { pickRay } from '../../core/bake';
import { sfx } from '../../core/audio';
import { buildAvatar } from '../../core/avatar3d';
import { createStage } from '../../core/engine';
import { input } from '../../core/input';
import type { AnimalId } from '../../core/types';
import { cone, cyl, mat, mergeStatic, put, rbox, sphere } from '../../hub/toy';
import { button, h, htmlEl } from '../../ui/dom';
import { touchControls } from '../../ui/touchControls';
import {
  aboutTime, canGrowGarden, done, growGarden, isDry, msToNext, plant, SEEDS, seedInfo, stage, stageFact, stageNames,
  stageProgress, tallyBlooms, TREES_AFTER, treesOpen, water, type MyGarden, type SeedId,
} from './growGarden';
import { BIGGER_ICON, DROP_ICON, LOOK_ICON, SEED_ICON, seedPacket, SPADE_ICON, WATER_CAN } from './gardenRoomArt';
import { buildPlant, disposePlant, type PlantModel } from './plants3d';

export interface GardenRoomOpts {
  parent: HTMLElement;
  young: boolean;
  /** The child's garden, read fresh each time (a sync with the home server can swap the saved copy). */
  garden(): MyGarden;
  look: { animal: AnimalId; colour: string };
  save(): void;
  say(text: string): void;
  onClose(): void;
  now?: () => number;
  /** Visiting someone else's garden: their name. You can walk round and look, but only they can plant and water. */
  visitOf?: string;
  /** What the back button says (default: back to the museum). */
  backLabel?: string;
}

// ---------------------------------------------------------------- layout
const BED = { w: 2.0, d: 1.1, h: 0.8 };
/** The plant sits a little forward in its planter, so its roots press against the glass. */
const PLANT_Z = 0.3;
const ROWS = [2.2, -1.8, -5.8];
const BOUNDS = { x0: -9.3, x1: 9.3, z0: -9.0, z1: 6.4 };
export function bedPos(i: number): { x: number; z: number } {
  const outer = i >= 6, j = outer ? i - 6 : i;
  const x = (j % 2 ? 1 : -1) * (outer ? 6.6 : 2.4);
  return { x, z: ROWS[Math.floor(j / 2)] };
}
/** Where the child stands to tend a planter: to its left and a little in front, out of the camera's way. */
const standAt = (i: number) => { const b = bedPos(i); return new THREE.Vector3(b.x - 1.5, 0, b.z - 0.1); };

const SOIL = { wet: '#A86B3C', damp: '#A86B3C', dry: '#A86B3C', empty: '#A86B3C' };

interface Bed {
  i: number;
  x: number; z: number;
  group: THREE.Group;
  soilMat: THREE.MeshStandardMaterial;
  holder: THREE.Group;
  model: PlantModel | null;
  label: THREE.Mesh;
  glow: THREE.Mesh;
  shown: number;
  pop: number;
}

export function openGardenRoom(o: GardenRoomOpts): () => void {
  let g = o.garden();
  const young = o.young;
  const visit = o.visitOf ?? null;
  const onlyOwner = () => say(young ? `This is ${visit}'s garden. Only ${visit} can plant and water here.` : `This is ${visit}'s garden: you can look round, but only ${visit} can plant, water and dig here.`);
  const save = () => { if (!visit) o.save(); };
  /** Test runs can jump ahead in time (see `__garden.skip`). */
  let skew = 0;
  const now = () => (o.now ?? Date.now)() + skew;
  const root = h('div', { class: 'mg3', role: 'dialog', 'aria-label': 'My Garden', tabindex: '-1' });
  o.parent.append(root);
  const stage3 = createStage(root, { sky: '#BFE6FF', fov: 42, rest: () => false });
  const { scene, camera, sun } = stage3;
  scene.fog = new THREE.Fog('#BFE6FF', 26, 60);
  sun.position.set(-5, 13, 9);
  sun.shadow.camera.left = -14; sun.shadow.camera.right = 14; sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -14;

  // ---------------------------------------------------------------- the garden around the planters
  const world = new THREE.Group();
  scene.add(world);
  const lawn = put(world, rbox(40, 0.4, 40, 0.1, 1), mat('#86CC63', 0.95), 0, -0.2, -4, false);
  lawn.receiveShadow = true;
  // Mown stripes
  for (let i = -9; i <= 9; i += 2) put(world, rbox(1, 0.02, 17, 0.01, 1), mat('#7BC74D', 0.95), i, 0.005, -1.4, false);
  // Stone path down the middle and gravel paths across
  for (let z = 6; z > -9.4; z -= 1.05) {
    const s = put(world, rbox(1.45, 0.08, 0.9, 0.06, 2), mat(Math.round(z) % 2 ? '#D9C9A8' : '#D9C9A8', 0.85), (Math.sin(z * 3.1) * 0.06), 0.03, z, false);
    s.rotation.y = Math.sin(z * 1.7) * 0.05;
  }
  for (const z of [4.0, 0.2, -3.8, -7.8]) put(world, rbox(18.6, 0.03, 1.2, 0.02, 1), mat('#D9C9A8', 0.95), 0, 0.012, z, false);
  for (const x of [-4.5, 4.5]) put(world, rbox(1.1, 0.025, 12.6, 0.02, 1), mat('#D9C9A8', 0.95), x, 0.01, -1.8, false);
  // White picket fence on three sides
  const picket = (x: number, z: number, along: 'x' | 'z') => {
    put(world, rbox(along === 'x' ? 0.16 : 0.07, 1.05, along === 'x' ? 0.07 : 0.16, 0.03, 1), mat('#FFFFFF', 0.5), x, 0.52, z);
    put(world, cone(0.11, 0.16, 4), mat('#FFFFFF', 0.5), x, 1.12, z).rotation.y = Math.PI / 4;
  };
  for (let x = -10; x <= 10.01; x += 0.42) picket(x, -10, 'x');
  for (let z = -10; z <= 7; z += 0.42) { picket(-10, z, 'z'); picket(10, z, 'z'); }
  for (const y of [0.35, 0.8]) {
    put(world, rbox(20, 0.1, 0.05, 0.02, 1), mat('#FFF8EC', 0.5), 0, y, -10.05);
    for (const s of [-1, 1]) put(world, rbox(0.05, 0.1, 17, 0.02, 1), mat('#FFF8EC', 0.5), s * 10.05, y, -1.5);
  }
  // Hedges and trees beyond the fence, hills far away
  const blob = (x: number, y: number, z: number, r: number, col: string) => put(world, sphere(r, 18, 12), mat(col, 0.9), x, y, z);
  for (let x = -14; x <= 14; x += 1.6) blob(x, 0.7, -11.6 + Math.sin(x) * 0.3, 1.1 + Math.abs(Math.sin(x * 1.3)) * 0.3, x % 3.2 === 0 ? '#5DB143' : '#5DB143');
  for (const [x, z, s] of [[-13, -15, 1.4], [-7, -17, 1.8], [2, -16, 1.5], [9, -15.5, 1.7], [14, -13, 1.3], [-14, -4, 1.4], [14, -2, 1.6]] as const) {
    put(world, cyl(0.22 * s, 0.3 * s, 2.4 * s, 10), mat('#A86B3C', 0.85), x, 1.2 * s, z);
    blob(x, 2.8 * s, z, 1.3 * s, '#5DB143'); blob(x - 0.8 * s, 2.3 * s, z + 0.3, 0.9 * s, '#5DB143'); blob(x + 0.8 * s, 2.4 * s, z + 0.2, 0.95 * s, '#5DB143');
  }
  for (const [x, z, r, col] of [[-20, -30, 12, '#86CC63'], [0, -34, 14, '#86CC63'], [22, -30, 12, '#86CC63']] as const) {
    const hill = put(world, sphere(r, 28, 16), mat(col, 0.95), x, -r * 0.55, z, false);
    hill.scale.y = 0.6;
  }
  // A garden shed in the back corner
  const shed = new THREE.Group();
  shed.position.set(-7.6, 0, -8.4);
  put(shed, rbox(2.6, 2.0, 2.0, 0.06, 1), mat('#3BA7E8', 0.7), 0, 1.0, 0);
  for (let k = -1.1; k <= 1.1; k += 0.37) put(shed, rbox(0.04, 1.95, 0.02, 0.01, 1), mat('#3BA7E8', 0.7), k, 1.0, 1.01, false);
  const roofL = put(shed, rbox(1.6, 0.12, 2.4, 0.04, 1), mat('#B5523B', 0.7), -0.66, 2.33, 0);
  roofL.rotation.z = 0.48;
  const roofR = put(shed, rbox(1.6, 0.12, 2.4, 0.04, 1), mat('#B5523B', 0.7), 0.66, 2.33, 0);
  roofR.rotation.z = -0.48;
  put(shed, cone(1.32, 0.68, 3), mat('#3BA7E8', 0.7), 0, 2.33, 0.98).rotation.set(Math.PI / 2, 0, 0);
  put(shed, rbox(0.8, 1.5, 0.08, 0.04, 1), mat('#FFF8EC', 0.6), 0.6, 0.78, 1.02);
  put(shed, sphere(0.06, 10, 8), mat('#FFD84D', 0.3), 0.85, 0.8, 1.08);
  put(shed, rbox(0.7, 0.55, 0.08, 0.04, 1), mat('#FFFFFF', 0.5), -0.6, 1.25, 1.02);
  put(shed, rbox(0.58, 0.44, 0.09, 0.03, 1), mat('#BFE6FF', 0.15, '#3BA7E8'), -0.6, 1.25, 1.03);
  world.add(shed);
  // A bench and a bird bath
  const bench = new THREE.Group();
  bench.position.set(7.4, 0, -8.6);
  put(bench, rbox(2.2, 0.1, 0.6, 0.04, 1), mat('#A86B3C', 0.7), 0, 0.5, 0);
  put(bench, rbox(2.2, 0.5, 0.08, 0.04, 1), mat('#A86B3C', 0.7), 0, 0.85, -0.28);
  for (const x of [-0.9, 0.9]) put(bench, rbox(0.1, 0.5, 0.5, 0.03, 1), mat('#A86B3C', 0.7), x, 0.25, 0);
  world.add(bench);
  put(world, cyl(0.16, 0.22, 0.9, 14), mat('#D9C9A8', 0.8), 7.6, 0.45, 4.6);
  put(world, cyl(0.62, 0.4, 0.18, 24), mat('#D9C9A8', 0.8), 7.6, 0.95, 4.6);
  put(world, cyl(0.52, 0.52, 0.04, 24), mat('#7DD3FC', 0.1, '#3BA7E8'), 7.6, 1.03, 4.6, false);
  // A border of flowers along the back fence
  const border = ['#F2729B', '#FFD84D', '#C9A7FF', '#FFFFFF', '#F5A524'];
  for (let x = -5.5; x <= 5.5; x += 0.55) {
    const col = border[Math.abs(Math.round(x * 7)) % border.length];
    put(world, cyl(0.012, 0.012, 0.45, 5), mat('#5DB143', 0.6), x, 0.22, -9.3 + Math.sin(x * 4) * 0.2, false);
    put(world, sphere(0.1, 10, 8), mat(col, 0.5), x, 0.48, -9.3 + Math.sin(x * 4) * 0.2);
    put(world, sphere(0.16, 10, 8), mat('#5DB143', 0.8), x + 0.2, 0.12, -9.1 + Math.cos(x * 3) * 0.2);
  }
  mergeStatic(world);

  // ---------------------------------------------------------------- planters
  const glassMat = new THREE.MeshStandardMaterial({ color: '#BFE6FF', transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0, depthWrite: false });
  const shineMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.18, depthWrite: false });
  const glowMat = new THREE.MeshBasicMaterial({ color: '#FFD84D', transparent: true, opacity: 0.75, depthWrite: false });
  const labelTex = new Map<SeedId, THREE.CanvasTexture>();
  const packetTexture = (id: SeedId) => {
    let t = labelTex.get(id);
    if (t) return t;
    const cv = document.createElement('canvas');
    cv.width = 200; cv.height = 240;
    t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    const img = new Image();
    const tex = t;
    img.onload = () => { cv.getContext('2d')!.drawImage(img, 0, 0, 200, 240); tex.needsUpdate = true; };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(seedPacket(id, '').replace('<svg ', '<svg width="200" height="240" '))}`;
    labelTex.set(id, t);
    return t;
  };
  const beds: Bed[] = [];
  function makeBed(i: number, rise = false): Bed {
    const { x, z } = bedPos(i);
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.userData.bed = i;
    const wood = mat('#A86B3C', 0.7), dark = mat('#A86B3C', 0.75), rim = mat('#D9A066', 0.6);
    const W = BED.w, D = BED.d, H = BED.h;
    // Back and sides in planks
    for (let k = 0; k < 3; k++) {
      put(grp, rbox(W, H / 3 - 0.02, 0.08, 0.03, 1), k % 2 ? dark : wood, 0, H / 6 + (k * H) / 3, -D / 2 + 0.04);
      for (const s of [-1, 1]) put(grp, rbox(0.08, H / 3 - 0.02, D, 0.03, 1), k % 2 ? dark : wood, s * (W / 2 - 0.04), H / 6 + (k * H) / 3, 0);
    }
    // Front: a frame round a glass window
    put(grp, rbox(W, 0.14, 0.1, 0.03, 1), wood, 0, 0.07, D / 2 - 0.05);
    put(grp, rbox(W, 0.1, 0.1, 0.03, 1), wood, 0, H - 0.05, D / 2 - 0.05);
    for (const s of [-1, 1]) put(grp, rbox(0.14, H, 0.12, 0.03, 1), dark, s * (W / 2 - 0.07), H / 2, D / 2 - 0.05);
    // The rim on top
    put(grp, rbox(W + 0.14, 0.07, 0.16, 0.03, 1), rim, 0, H + 0.03, D / 2 - 0.02);
    put(grp, rbox(W + 0.14, 0.07, 0.16, 0.03, 1), rim, 0, H + 0.03, -D / 2 + 0.02);
    for (const s of [-1, 1]) put(grp, rbox(0.16, 0.07, D + 0.14, 0.03, 1), rim, s * (W / 2 + 0.0), H + 0.03, 0);
    // Soil: a block behind the roots, a top layer, and a few stones against the glass
    const soilMat = mat(SOIL.empty, 0.95).clone();
    put(grp, rbox(W - 0.16, H - 0.12, D - 0.36, 0.02, 1), mat('#A86B3C', 1), 0, 0.1 + (H - 0.12) / 2, -0.17, false);
    const top = put(grp, rbox(W - 0.16, 0.06, D - 0.14, 0.03, 1), soilMat, 0, H - 0.03, 0, false);
    top.receiveShadow = true;
    put(grp, rbox(W - 0.16, 0.05, 0.3, 0.01, 1), mat('#A86B3C', 0.95), 0, 0.12, D / 2 - 0.25, false);
    // Glass with a shine
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.28, H - 0.24), glassMat);
    glass.position.set(0, 0.14 + (H - 0.24) / 2, D / 2 - 0.06);
    glass.renderOrder = 2;
    grp.add(glass);
    const shine = new THREE.Mesh(new THREE.PlaneGeometry(0.08, H - 0.3), shineMat);
    shine.position.set(-0.55, glass.position.y, D / 2 - 0.055);
    shine.rotation.z = -0.35;
    shine.renderOrder = 3;
    grp.add(shine);
    // A seed-packet label on a stick at the front corner
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.41), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.7, transparent: true }));
    label.position.set(-W / 2 + 0.3, H + 0.42, D / 2 - 0.12);
    label.rotation.x = -0.25;
    label.visible = false;
    const stick = put(label, cyl(0.015, 0.015, 0.4, 6), mat('#D9A066', 0.7), 0, -0.36, -0.02);
    stick.castShadow = false;
    grp.add(label);
    // A soft glow on the grass when the watering can is over it
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.7, D + 0.7), glowMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.03;
    glow.visible = false;
    grp.add(glow);
    const holder = new THREE.Group();
    holder.position.set(0, H, PLANT_Z - 0.17);
    grp.add(holder);
    if (rise) grp.position.y = -1.2;
    scene.add(grp);
    const b: Bed = { i, x, z, group: grp, soilMat, holder, model: null, label, glow, shown: -1, pop: 0 };
    beds.push(b);
    return b;
  }
  for (let i = 0; i < g.size; i++) makeBed(i);
  /** Pick up the saved garden if a sync swapped it, adding planters if it grew on another tablet. */
  function fresh() {
    const ng = o.garden();
    if (ng === g) return;
    g = ng;
    for (let i = beds.length; i < g.size; i++) makeBed(i);
    beds.forEach((b) => refreshBed(b, true));
  }

  // Thirsty drops floating over dry planters
  const dropTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    const img = new Image();
    img.onload = () => { const x = cv.getContext('2d')!; x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(64, 64, 60, 0, Math.PI * 2); x.fill(); x.drawImage(img, 14, 10, 100, 100); t.needsUpdate = true; };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(DROP_ICON.replace('<svg ', '<svg width="128" height="128" '))}`;
    return t;
  })();
  const drops = new Map<number, THREE.Sprite>();
  const dropFor = (b: Bed) => {
    let s = drops.get(b.i);
    if (!s) {
      s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dropTex, transparent: true, depthWrite: false }));
      s.scale.set(0.62, 0.62, 1);
      s.renderOrder = 6;
      scene.add(s);
      drops.set(b.i, s);
    }
    return s;
  };

  // ---------------------------------------------------------------- the child
  const av = buildAvatar(o.look.animal, o.look.colour);
  scene.add(av.group);
  const pos = new THREE.Vector3(0, 0, 5.2);
  const vel = new THREE.Vector3();
  let facing = 0;
  let path: THREE.Vector3[] = [];
  let pathGoal: number | null = null;

  const R = 0.42;
  const blocked = (x: number, z: number, pad = R) => {
    if (x < BOUNDS.x0 || x > BOUNDS.x1 || z < BOUNDS.z0 || z > BOUNDS.z1) return true;
    return beds.some((b) => Math.abs(x - b.x) < BED.w / 2 + pad && Math.abs(z - b.z) < BED.d / 2 + pad);
  };
  const collide = (p: THREE.Vector3) => {
    p.x = Math.max(BOUNDS.x0, Math.min(BOUNDS.x1, p.x));
    p.z = Math.max(BOUNDS.z0, Math.min(BOUNDS.z1, p.z));
    for (const b of beds) {
      const hx = BED.w / 2 + R, hz = BED.d / 2 + R;
      const dx = p.x - b.x, dz = p.z - b.z;
      if (Math.abs(dx) < hx && Math.abs(dz) < hz) {
        // Push out the shortest way
        if (hx - Math.abs(dx) < hz - Math.abs(dz)) p.x = b.x + Math.sign(dx || 1) * hx;
        else p.z = b.z + Math.sign(dz || 1) * hz;
      }
    }
  };
  /** A path round the planters (grid search, then smoothed). */
  function route(to: THREE.Vector3): THREE.Vector3[] {
    const C = 0.4, nx = Math.ceil((BOUNDS.x1 - BOUNDS.x0) / C) + 1, nz = Math.ceil((BOUNDS.z1 - BOUNDS.z0) / C) + 1;
    const cell = (v: THREE.Vector3) => [Math.round((v.x - BOUNDS.x0) / C), Math.round((v.z - BOUNDS.z0) / C)];
    const at = (cx: number, cz: number) => new THREE.Vector3(BOUNDS.x0 + cx * C, 0, BOUNDS.z0 + cz * C);
    const free = (cx: number, cz: number) => cx >= 0 && cz >= 0 && cx < nx && cz < nz && !blocked(BOUNDS.x0 + cx * C, BOUNDS.z0 + cz * C, R + 0.05);
    const [sx, sz] = cell(pos), [gx, gz] = cell(to);
    const prev = new Int32Array(nx * nz).fill(-2);
    const q: number[] = [sx + sz * nx];
    prev[q[0]] = -1;
    let found = -1;
    for (let qi = 0; qi < q.length; qi++) {
      const c = q[qi], cx = c % nx, cz = (c / nx) | 0;
      if (cx === gx && cz === gz) { found = c; break; }
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const ax = cx + dx, az = cz + dz, n = ax + az * nx;
        if (ax < 0 || az < 0 || ax >= nx || az >= nz || prev[n] !== -2) continue;
        if (!free(ax, az) && !(ax === gx && az === gz)) continue;
        if (dx && dz && (!free(cx + dx, cz) || !free(cx, cz + dz))) continue;
        prev[n] = c; q.push(n);
      }
    }
    if (found < 0) return [to.clone()];
    const cells: THREE.Vector3[] = [];
    for (let c = found; c >= 0; c = prev[c]) cells.unshift(at(c % nx, (c / nx) | 0));
    cells[cells.length - 1] = to.clone();
    // Smooth: skip any corner the child could walk straight past
    const clear = (a: THREE.Vector3, b: THREE.Vector3) => {
      const n = Math.ceil(a.distanceTo(b) / 0.15);
      for (let k = 1; k < n; k++) { const p = a.clone().lerp(b, k / n); if (blocked(p.x, p.z, R - 0.02)) return false; }
      return true;
    };
    const out: THREE.Vector3[] = [];
    let from = pos.clone(), k = 0;
    while (k < cells.length) {
      let far = k;
      for (let j = cells.length - 1; j > k; j--) if (clear(from, cells[j])) { far = j; break; }
      out.push(cells[far]); from = cells[far]; k = far + 1;
    }
    return out;
  }
  function walkToBed(i: number) {
    closePanel(false);
    path = route(standAt(i));
    pathGoal = i;
  }

  // ---------------------------------------------------------------- HUD
  const back = button({ icon: 'back', aria: o.backLabel ?? 'Back to the museum', colour: 'white', round: true, onClick: () => leave() });
  const sayBtn = button({ icon: 'soundOn', aria: 'What do I do?', colour: 'white', round: true, onClick: () => explain() });
  const bloomPill = h('div', { class: 'pill mg3-pill', role: 'status' });
  const biggerBtn = h('button', { class: 'btn green mg3-bigger', type: 'button', hidden: '' }, htmlEl(BIGGER_ICON), h('b', {}, young ? 'More room!' : 'Make my garden bigger'));
  biggerBtn.addEventListener('click', () => { sfx('cheer'); makeBigger(); });
  const top = h('div', { class: 'mg3-top' }, back, h('div', { class: 'pill mg3-title' }, htmlEl(SEED_ICON), visit ? `${visit}'s Garden` : 'My Garden'), bloomPill, h('div', { class: 'spacer' }), biggerBtn, sayBtn);
  const msg = h('div', { class: 'mg3-msg', role: 'status', 'aria-live': 'polite' });
  const near = h('div', { class: 'mg3-near', hidden: '' });
  const canBtn = h('button', { class: 'mg3-can', type: 'button', 'aria-label': young ? 'Watering can: drag it to a plant' : 'Watering can: drag it onto a planter, or tap it next to one' }, htmlEl(WATER_CAN), h('b', {}, 'Water'));
  const panel = h('div', { class: 'mg3-panel', hidden: '', role: 'group' });
  if (visit) canBtn.style.display = 'none';
  root.append(top, msg, near, canBtn, panel);
  const offTouch = touchControls(root, [], { onTap: (e) => tapAt(e) });

  let msgTimer = 0;
  const say = (t: string, speak = true) => {
    msg.textContent = t; msg.classList.add('on');
    clearTimeout(msgTimer);
    msgTimer = window.setTimeout(() => msg.classList.remove('on'), 5200);
    if (speak) o.say(t);
  };
  const drawPill = () => {
    bloomPill.replaceChildren(htmlEl(`<svg viewBox="0 0 64 64" aria-hidden="true">${Array.from({ length: 8 }, (_, k) => `<ellipse cx="32" cy="16" rx="7" ry="12" fill="#FFD84D" stroke="#23324A" stroke-width="2.5" transform="rotate(${k * 45} 32 32)"/>`).join('')}<circle cx="32" cy="32" r="9" fill="#A86B3C" stroke="#23324A" stroke-width="2.5"/></svg>`), String(g.bloomed));
    bloomPill.setAttribute('aria-label', `${g.bloomed} grown in your garden`);
    biggerBtn.hidden = !canGrowGarden(g, now());
  };
  drawPill();

  function explain() {
    if (visit) { onlyOwner(); return; }
    const planted = g.spots.filter(Boolean).length;
    const thirsty = g.spots.some((s) => s && isDry(s, now()));
    const line = !planted
      ? (young ? 'Welcome to your garden! Walk to a planter and plant a seed.' : 'Welcome to your garden! Walk up to a planter, or tap one, to plant a seed. Then water it and watch it grow, roots and all.')
      : thirsty ? (young ? 'Some plants are thirsty! Drag the watering can onto them.' : 'Some plants are thirsty: look for the water drops. Drag the watering can onto them, or walk up and tap Water.')
        : (young ? 'Your garden is growing! Come back soon to see.' : 'Your garden is growing. Look through the glass to see the roots. Come back later to see how it has grown.');
    say(line);
  }

  // ---------------------------------------------------------------- near a planter: quick buttons
  let nearBed: number | null = null;
  let nearKey = '';
  function drawNear() {
    if (panelBed !== null || nearBed === null) { near.hidden = true; nearKey = ''; return; }
    const s = g.spots[nearBed];
    const t = now();
    const key = s ? `${nearBed}-${stage(s, t)}-${isDry(s, t)}-${done(s, t)}-${Math.ceil((msToNext(s, t) ?? 0) / 5000)}` : `${nearBed}-empty`;
    if (key === nearKey) return;
    nearKey = key;
    near.hidden = false;
    const i = nearBed;
    const btn = (icon: string, label: string, cls: string, fn: () => void) => {
      const b = h('button', { class: `btn ${cls} mg3-act`, type: 'button' }, htmlEl(icon), h('b', {}, label));
      b.addEventListener('click', () => { sfx('tap'); fn(); });
      return b;
    };
    if (!s) {
      near.replaceChildren(h('p', {}, young ? 'An empty planter' : 'An empty planter, ready for a seed'), ...(visit ? [] : [h('div', { class: 'row' }, btn(SEED_ICON, 'Plant a seed', 'green', () => openPanel(i)))]));
      return;
    }
    const info = seedInfo(s.seed), k = stage(s, t);
    const status = done(s, t) ? (young ? 'All grown!' : 'Fully grown') : isDry(s, t) ? 'Thirsty!' : young ? 'Growing' : `Next: ${stageNames(s)[k + 1].toLowerCase()} in ${aboutTime(msToNext(s, t)!)}`;
    near.replaceChildren(
      h('p', {}, h('b', {}, `${info.name}: ${stageNames(s)[k].toLowerCase()}`), ` ${status}`),
      h('div', { class: 'row' }, done(s, t) || visit ? null : btn(DROP_ICON, 'Water', 'blue', () => waterBed(i)), btn(LOOK_ICON, 'Look closer', 'white', () => openPanel(i))));
  }

  // ---------------------------------------------------------------- watering
  const canModel = new THREE.Group();
  {
    const blue = mat('#3BA7E8', 0.35), deep = mat('#3BA7E8', 0.4);
    put(canModel, cyl(0.2, 0.22, 0.36, 20), blue, 0, 0, 0);
    const spout = put(canModel, cyl(0.035, 0.05, 0.55, 10), blue, 0.3, 0.06, 0);
    spout.rotation.z = -0.95;
    put(canModel, cyl(0.07, 0.05, 0.06, 12), deep, 0.52, 0.22, 0).rotation.z = -0.95;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 8, 16, Math.PI), deep);
    handle.position.set(-0.05, 0.18, 0); handle.rotation.z = 0.2;
    canModel.add(handle);
  }
  canModel.visible = false;
  scene.add(canModel);
  const dropGeo = sphere(0.025, 8, 6), dropMat = mat('#7DD3FC', 0.1, '#3BA7E8');
  const pours: { mesh: THREE.Mesh; v: THREE.Vector3; life: number }[] = [];
  let pourT = 0, pourBed: Bed | null = null;

  function waterBed(i: number) {
    if (visit) { onlyOwner(); return; }
    fresh();
    const s = g.spots[i];
    if (!s) { sfx('wobble'); say(young ? 'Plant a seed there first!' : 'Plant a seed in that planter first.'); return; }
    if (done(s, now())) { say(young ? 'It is all grown already!' : 'That one is fully grown, so it does not need watering.'); return; }
    water(s, now());
    save();
    sfx('splash');
    pourBed = beds[i]; pourT = 1.6;
    canModel.visible = true;
    refreshBed(beds[i], true);
    say(young ? 'Splish splash! Now it can grow.' : `Watered! The ${seedInfo(s.seed).name.toLowerCase()} will grow for about 2 and a half minutes, then it will need more water.`);
    if (panelBed === i) drawPanel(true);
    nearKey = '';
  }

  // Dragging the can with a finger (or mouse)
  const ray = pickRay();
  const ndc = new THREE.Vector2();
  const bedUnder = (x: number, y: number): number | null => {
    const r = stage3.renderer.domElement.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(beds.map((b) => b.group), true);
    for (const hit of hits) {
      let ob: THREE.Object3D | null = hit.object;
      while (ob && ob.userData.bed === undefined) ob = ob.parent;
      if (ob) return ob.userData.bed as number;
    }
    // Near miss: the closest planter to where the finger points on the ground
    const p = new THREE.Vector3();
    if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.6), p)) {
      let best: number | null = null, bd = 1.0;
      for (const b of beds) { const d = Math.max(Math.abs(p.x - b.x) - BED.w / 2, Math.abs(p.z - b.z) - BED.d / 2, 0); if (d < bd) { bd = d; best = b.i; } }
      return best;
    }
    return null;
  };
  let drag: { id: number; ghost: HTMLElement; x0: number; y0: number; moved: boolean; over: number | null } | null = null;
  const setGlow = (i: number | null) => beds.forEach((b) => { b.glow.visible = b.i === i; });
  canBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { canBtn.setPointerCapture(e.pointerId); } catch { /* fine */ }
    const ghost = h('div', { class: 'mg3-ghost', html: WATER_CAN });
    ghost.style.left = `${e.clientX}px`; ghost.style.top = `${e.clientY}px`;
    root.append(ghost);
    drag = { id: e.pointerId, ghost, x0: e.clientX, y0: e.clientY, moved: false, over: null };
    canBtn.classList.add('held');
  });
  canBtn.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.ghost.style.left = `${e.clientX}px`; drag.ghost.style.top = `${e.clientY}px`;
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 14) drag.moved = true;
    const cr = canBtn.getBoundingClientRect();
    const onCan = e.clientX >= cr.left && e.clientX <= cr.right && e.clientY >= cr.top && e.clientY <= cr.bottom;
    drag.over = drag.moved && !onCan ? bedUnder(e.clientX, e.clientY) : null;
    setGlow(drag.over);
    drag.ghost.classList.toggle('over', drag.over !== null);
  });
  const endDrag = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    d.ghost.remove(); setGlow(null); canBtn.classList.remove('held');
    if (e.type === 'pointercancel') return;
    if (d.moved && d.over !== null) { waterBed(d.over); return; }
    if (d.moved) { say(young ? 'Drop the can on a planter!' : 'Drop the watering can right on a planter to water it.'); return; }
    canTap();
  };
  canBtn.addEventListener('pointerup', endDrag);
  canBtn.addEventListener('pointercancel', endDrag);
  // Keyboard: Enter or Space on the can waters the planter you are next to
  canBtn.addEventListener('click', (e) => { if ((e as MouseEvent).detail === 0) canTap(); });
  function canTap() {
    const i = panelBed ?? nearBed;
    if (i !== null) { waterBed(i); return; }
    say(young ? 'Drag the can to a plant!' : 'Drag the watering can onto a planter, or walk up to one first.');
  }

  // ---------------------------------------------------------------- the close-up panel
  let panelBed: number | null = null;
  let panelShown = '';
  function openPanel(i: number) {
    path = []; pathGoal = null;
    vel.set(0, 0, 0);
    input.reset();
    panelBed = i;
    // Step to the side so the camera can see through the glass
    const sa = standAt(i);
    if (pos.distanceTo(sa) < 2.2) pos.copy(sa);
    facing = Math.atan2(beds[i].x - pos.x, beds[i].z - pos.z);
    panelShown = '';
    drawPanel(true);
    near.hidden = true;
    root.classList.add('closeup');
  }
  function closePanel(talk = true) {
    if (panelBed === null) return;
    panelBed = null;
    panel.hidden = true;
    panel.replaceChildren();
    root.classList.remove('closeup');
    nearKey = '';
    if (talk) root.focus();
  }
  let panelLine = '';
  function drawPanel(force = false) {
    if (panelBed === null) return;
    const i = panelBed;
    const s = g.spots[i];
    const t = now();
    if (!s && visit) { closePanel(false); onlyOwner(); return; }
    if (!s) {
      if (!force && panelShown === 'seeds') return;
      panelShown = 'seeds';
      const trees = treesOpen(g);
      const list = SEEDS.filter((sd) => trees || !sd.tree);
      const packs = list.map((sd) => {
        const b = h('button', { class: 'mg3-packet', type: 'button', 'data-seed': sd.id, 'aria-label': `${sd.name} seeds` }, htmlEl(seedPacket(sd.id, '')), h('b', {}, sd.name));
        b.addEventListener('click', () => {
          sfx('pop');
          fresh();
          g.spots[i] = plant(sd.id as SeedId, now());
          save();
          refreshBed(beds[i], true);
          drawPanel(true);
          say(young ? 'Planted! Now give it some water.' : `You planted a ${sd.name.toLowerCase()} seed. Look: you can see it through the glass. Now water it so it can start to grow.`);
        });
        return b;
      });
      const shut = button({ icon: 'back', label: 'Garden', colour: 'white', onClick: () => closePanel() });
      panel.replaceChildren(
        h('h2', {}, young ? 'Pick a seed' : 'Choose a seed to plant'),
        h('div', { class: 'mg3-packets' }, ...packs),
        ...(trees ? [] : [h('p', { class: 'mg3-tip' }, young ? `Grow ${TREES_AFTER} flowers to get tree seeds!` : `Grow ${TREES_AFTER} flowers to unlock apple and oak tree seeds (${g.bloomed} so far).`)]),
        h('div', { class: 'row' }, shut));
      panel.hidden = false;
      panelLine = young ? 'Pick a seed to plant!' : 'Which seed would you like to plant?';
      if (force) { say(panelLine); packs[0].focus(); }
      return;
    }
    const info = seedInfo(s.seed), k = stage(s, t), dry = isDry(s, t), fin = done(s, t);
    const key = `${s.seed}-${k}-${dry}-${fin}`;
    const names = stageNames(s);
    const statusText = fin ? (young ? 'All grown!' : 'Fully grown. It will stay in your garden.')
      : dry ? (young ? 'Thirsty! Water it to keep growing.' : 'Thirsty: the soil is dry, so it has stopped growing. Water it to carry on.')
        : `Next: ${names[k + 1].toLowerCase()} in ${aboutTime(msToNext(s, t)!)}.`;
    const pct = Math.round(stageProgress(s, t) * 100);
    if (!force && key === panelShown) {
      panel.querySelector('.mg3-status')!.textContent = statusText;
      const bar = panel.querySelector<HTMLElement>('.mg-bar')!;
      (bar.firstElementChild as HTMLElement).style.width = `${pct}%`;
      bar.setAttribute('aria-valuenow', String(pct));
      return;
    }
    const grewNow = panelShown.startsWith(`${s.seed}-`) && Number(panelShown.split('-')[1]) < k;
    panelShown = key;
    const fill = h('i', { style: `width:${pct}%` });
    const bar = h('div', { class: `mg-bar${dry ? ' dry' : ''}`, role: 'progressbar', 'aria-label': 'Growing to the next stage', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct) }, fill);
    const waterBtn = fin || visit ? null : button({ label: 'Water it', colour: 'blue', onClick: () => waterBed(i) });
    waterBtn?.prepend(htmlEl(DROP_ICON));
    waterBtn?.classList.add('mg3-water');
    const shut = button({ icon: 'back', label: 'Garden', colour: 'white', onClick: () => closePanel() });
    let digBtn: HTMLElement | null = null;
    if (fin && !visit) {
      digBtn = button({ label: 'Plant something new', colour: 'grey', onClick: () => {
        const keep = button({ icon: 'back', label: 'Keep it', colour: 'green', onClick: () => { ask.remove(); digBtn!.focus(); } });
        const dig = button({ label: 'Dig it up', colour: 'red', onClick: () => {
          const m = beds[i].model;
          if (m) { beds[i].holder.remove(m.group); disposePlant(m); beds[i].model = null; }
          fresh(); g.spots[i] = null; save(); refreshBed(beds[i], true); drawPanel(true);
        } });
        dig.prepend(htmlEl(SPADE_ICON));
        const ask = h('div', { class: 'mg-ask', role: 'group', 'aria-label': 'Dig it up?' }, h('p', {}, young ? 'Dig it up and plant a new seed?' : `Dig up the ${info.name.toLowerCase()} and plant a new seed here?`), h('div', { class: 'row' }, keep, dig));
        digBtn!.after(ask); keep.focus();
      } });
      digBtn.prepend(htmlEl(SPADE_ICON));
    }
    panel.replaceChildren(
      h('div', { class: 'mg3-head' }, h('span', { class: 'mg3-mini', html: seedPacket(s.seed, '') }), h('h2', {}, `${info.name}: ${names[k]}`)),
      h('p', { class: 'mg3-fact' }, stageFact(s, k, young)),
      bar,
      h('p', { class: 'mg3-status' }, statusText),
      h('div', { class: 'row' }, waterBtn, digBtn, shut));
    panel.hidden = false;
    panelLine = `${info.name}: ${names[k]}. ${stageFact(s, k, young)}`;
    if (grewNow) say(`It grew! ${stageFact(s, k, young)}`);
    else if (force && !msg.classList.contains('on')) say(panelLine);
    if (force) (waterBtn ?? shut).focus();
  }

  // ---------------------------------------------------------------- keeping the planters up to date
  function refreshBed(b: Bed, force = false) {
    const s = g.spots[b.i];
    const t = now();
    b.soilMat.color.set(!s ? SOIL.empty : done(s, t) ? SOIL.damp : isDry(s, t) ? SOIL.dry : SOIL.wet);
    b.label.visible = !!s;
    if (s) { const lm = b.label.material as THREE.MeshStandardMaterial; const tex = packetTexture(s.seed); if (lm.map !== tex) { lm.map = tex; lm.needsUpdate = true; } }
    const drop = drops.get(b.i);
    const thirsty = !!s && isDry(s, t);
    if (thirsty) dropFor(b).visible = true; else if (drop) drop.visible = false;
    if (!s) { if (b.model) { b.holder.remove(b.model.group); disposePlant(b.model); b.model = null; } b.shown = -1; return; }
    const next = buildPlant(s, b.i, t);
    if (!force && b.model && b.model.key === next.key) { disposePlant(next); return; }
    if (b.model) { b.holder.remove(b.model.group); disposePlant(b.model); }
    b.model = next;
    b.holder.add(next.group);
    const k = stage(s, t);
    if (b.shown >= 0 && k > b.shown) {
      b.pop = 1;
      sfx('sparkle');
      if (panelBed !== b.i && nearBed !== b.i) say(`${visit ? `${visit}'s` : 'Your'} ${seedInfo(s.seed).name.toLowerCase()} ${young ? 'grew!' : `has grown: ${stageNames(s)[k].toLowerCase()}.`}`, false);
    }
    b.shown = k;
  }
  beds.forEach((b) => refreshBed(b, true));

  function makeBigger() {
    if (visit) return;
    fresh();
    if (!canGrowGarden(g, now())) return;
    growGarden(g);
    save();
    for (let i = beds.length; i < g.size; i++) refreshBed(makeBed(i, true), true);
    drawPill();
    say(young ? 'More room to grow! Six new planters!' : 'Your garden is bigger: six new planters at the sides, ready for seeds.');
  }

  const tick = window.setInterval(() => {
    if (!root.isConnected) return;
    fresh();
    // (Someone else's garden is only looked at: its owner's tablet does the counting)
    const grownNow = visit ? [] : tallyBlooms(g, now());
    beds.forEach((b) => refreshBed(b));
    if (grownNow.length) {
      save();
      sfx('cheer');
      const names = grownNow.map((i) => seedInfo(g.spots[i]!.seed).name.toLowerCase());
      let line = young ? `Your ${names[0]} is all grown!` : `Your ${names.join(' and ')} ${names.length > 1 ? 'are' : 'is'} fully grown!`;
      const tree = grownNow.some((i) => seedInfo(g.spots[i]!.seed).tree);
      if (!tree && g.bloomed >= TREES_AFTER && g.bloomed - grownNow.length < TREES_AFTER) line += young ? ' You can plant trees now!' : ' Apple and oak tree seeds are now in the seed packets.';
      if (canGrowGarden(g, now())) line += young ? ' Tap More room!' : ' Every planter is full grown: you can make your garden bigger!';
      grownNow.forEach((i) => sparkle(beds[i]));
      say(line);
      drawPill();
    }
    biggerBtn.hidden = !!visit || !canGrowGarden(g, now());
    drawPanel();
    drawNear();
  }, 1000);

  // Sparkles when something finishes growing
  const sparkles: { s: THREE.Mesh; life: number; v: THREE.Vector3 }[] = [];
  const starGeo = new THREE.OctahedronGeometry(0.07, 0);
  function sparkle(b: Bed) {
    const hgt = (b.model?.height ?? 0.5) + BED.h;
    for (let k = 0; k < 18; k++) {
      const m = new THREE.Mesh(starGeo, mat(['#FFD84D', '#FFFFFF', '#F2729B'][k % 3], 0.3, '#FFD84D'));
      m.position.set(b.x, hgt, b.z + PLANT_Z);
      scene.add(m);
      const a = (k / 18) * Math.PI * 2;
      sparkles.push({ s: m, life: 1.4, v: new THREE.Vector3(Math.cos(a) * 1.2, 1.5 + (k % 4) * 0.4, Math.sin(a) * 1.2) });
    }
  }

  // Bees visit the flowers
  const bees: THREE.Group[] = [];
  for (let k = 0; k < 3; k++) {
    const bee = new THREE.Group();
    put(bee, sphere(0.07, 12, 8), mat('#FFD84D', 0.4), 0, 0, 0).scale.set(1.3, 1, 1);
    for (const x of [-0.03, 0.04]) put(bee, cyl(0.072, 0.072, 0.025, 12), mat('#23324A', 0.5), x, 0, 0).rotation.z = Math.PI / 2;
    const wingM = new THREE.MeshStandardMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.7 });
    for (const zz of [-1, 1]) { const w = put(bee, sphere(0.05, 10, 6), wingM, 0, 0.06, zz * 0.04, false); w.scale.set(1, 0.3, 0.6); w.name = 'wing'; }
    bee.visible = false;
    scene.add(bee);
    bees.push(bee);
  }

  // ---------------------------------------------------------------- taps on the garden
  function tapAt(ev: PointerEvent) {
    if (drag) return;
    const i = bedUnder(ev.clientX, ev.clientY);
    if (i !== null) {
      // Tapping the planter you are looking at closely does nothing new
      if (panelBed === i) return;
      sfx('tap');
      if (pos.distanceTo(standAt(i)) < 1.6) openPanel(i); else walkToBed(i);
      return;
    }
    if (panelBed !== null) { closePanel(); return; }
    const r = stage3.renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const p = new THREE.Vector3();
    if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p)) { path = route(p.setY(0)); pathGoal = null; }
  }
  stage3.renderer.domElement.addEventListener('pointerup', (ev) => tapAt(ev));

  // Keyboard: arrows walk; Space waters the planter you are next to; Enter looks closer; Escape steps back
  const onKey = (e: KeyboardEvent) => {
    if (!root.isConnected) return;
    const tgt = e.target as HTMLElement | null;
    const onButton = !!tgt?.closest?.('button');
    if (e.key === 'Escape') {
      e.preventDefault();
      if (root.querySelector('.mg-ask')) { root.querySelector('.mg-ask')!.remove(); return; }
      if (panelBed !== null) closePanel(); else leave();
      return;
    }
    if (onButton || panelBed !== null) return;
    if (nearBed === null) return;
    const s = g.spots[nearBed];
    if (e.code === 'Space') { e.preventDefault(); if (s && !done(s, now())) waterBed(nearBed); else openPanel(nearBed); }
    else if (e.key === 'Enter') { e.preventDefault(); openPanel(nearBed); }
  };
  window.addEventListener('keydown', onKey);

  // ---------------------------------------------------------------- every frame
  const camPos = new THREE.Vector3(0, 7, 14), camLook = new THREE.Vector3(0, 1, 4);
  const wantPos = new THREE.Vector3(), wantLook = new THREE.Vector3();
  stage3.onFrame((dt, t) => {
    input.update();
    if (panelBed === null) {
      let mx = input.move.x, mz = -input.move.y;
      if (Math.hypot(mx, mz) > 0.1) { path = []; pathGoal = null; }
      else if (path.length) {
        const nx = path[0];
        const dx = nx.x - pos.x, dz = nx.z - pos.z, d = Math.hypot(dx, dz);
        if (d < 0.25) {
          path.shift();
          if (!path.length && pathGoal !== null) { const goal = pathGoal; pathGoal = null; openPanel(goal); }
          mx = mz = 0;
        } else { mx = dx / d; mz = dz / d; }
      }
      const speed = 4.2;
      const mag = Math.min(1, Math.hypot(mx, mz));
      const k = Math.min(1, dt * (mag > 0.05 ? 10 : 14));
      vel.x += ((mag > 0.05 ? (mx / Math.hypot(mx, mz)) * mag * speed : 0) - vel.x) * k;
      vel.z += ((mag > 0.05 ? (mz / Math.hypot(mx, mz)) * mag * speed : 0) - vel.z) * k;
      pos.x += vel.x * dt; pos.z += vel.z * dt;
      if (mag > 0.05) facing = Math.atan2(mx, mz);
      collide(pos);
      // Which planter am I next to?
      let best: number | null = null, bd = 0.85;
      for (const b of beds) {
        const d = Math.max(Math.abs(pos.x - b.x) - BED.w / 2, Math.abs(pos.z - b.z) - BED.d / 2, 0);
        if (d < bd) { bd = d; best = b.i; }
      }
      if (best !== nearBed) { nearBed = best; nearKey = ''; drawNear(); }
    } else vel.set(0, 0, 0);
    const moving = Math.hypot(vel.x, vel.z) > 0.4;
    av.group.position.set(pos.x, 0, pos.z);
    av.speed = moving ? 1 : 0;
    let dr = facing - av.group.rotation.y;
    dr = Math.atan2(Math.sin(dr), Math.cos(dr));
    av.group.rotation.y += dr * Math.min(1, dt * 10);
    av.update(dt, t);

    // Planters: new ones rise out of the ground; a plant that grows a stage gives a little bounce
    for (const b of beds) {
      if (b.group.position.y < 0) b.group.position.y = Math.min(0, b.group.position.y + dt * 1.5);
      if (b.pop > 0) { b.pop = Math.max(0, b.pop - dt * 1.8); b.holder.scale.setScalar(1 + Math.sin(b.pop * Math.PI) * 0.12); }
      if (b.glow.visible) (b.glow.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(t * 8) * 0.2;
      // Flowers sway gently
      if (b.model) b.model.group.rotation.z = Math.sin(t * 1.3 + b.i) * 0.03;
      const drop = drops.get(b.i);
      if (drop?.visible) drop.position.set(b.x + 0.55, BED.h + Math.max(0.6, (b.model?.height ?? 0) + 0.35) + Math.sin(t * 3 + b.i) * 0.08, b.z + PLANT_Z);
    }
    // Watering: the can tips over the planter and drops fall into the soil
    if (pourT > 0 && pourBed) {
      pourT -= dt;
      const b = pourBed;
      const hgt = BED.h + Math.max(0.9, (b.model?.height ?? 0) + 0.35);
      canModel.position.set(b.x - 0.5, hgt, b.z + 0.05);
      canModel.rotation.z = -Math.min(0.6, (1.6 - pourT) * 2) + (pourT < 0.3 ? (0.3 - pourT) * 2 : 0);
      if (pourT > 0.3) for (let n = 0; n < 2; n++) {
        const m = new THREE.Mesh(dropGeo, dropMat);
        const sp = new THREE.Vector3(0.58, 0.2, 0).applyEuler(canModel.rotation).add(canModel.position);
        m.position.copy(sp).add(new THREE.Vector3((Math.random() - 0.5) * 0.1, 0, (Math.random() - 0.5) * 0.2));
        scene.add(m);
        pours.push({ mesh: m, v: new THREE.Vector3(0.3 + Math.random() * 0.3, -0.5, (Math.random() - 0.5) * 0.3), life: 1.2 });
      }
      if (pourT <= 0) { canModel.visible = false; pourBed = null; }
    }
    for (let n = pours.length - 1; n >= 0; n--) {
      const p = pours[n];
      p.v.y -= 9 * dt;
      p.mesh.position.addScaledVector(p.v, dt);
      p.life -= dt;
      if (p.life <= 0 || p.mesh.position.y < BED.h) { scene.remove(p.mesh); pours.splice(n, 1); }
    }
    for (let n = sparkles.length - 1; n >= 0; n--) {
      const p = sparkles[n];
      p.v.y -= 2.5 * dt;
      p.s.position.addScaledVector(p.v, dt);
      p.s.rotation.y += dt * 6;
      p.life -= dt;
      p.s.scale.setScalar(Math.max(0.01, p.life));
      if (p.life <= 0) { scene.remove(p.s); sparkles.splice(n, 1); }
    }
    // Bees loop round flowers in bloom
    const blooms = beds.filter((b) => { const s = g.spots[b.i]; return s && !seedInfo(s.seed).tree && done(s, now()) && b.model?.head; });
    bees.forEach((bee, k) => {
      const b = blooms[k % Math.max(1, blooms.length)];
      bee.visible = !!b && k < blooms.length + 1 && blooms.length > 0;
      if (!bee.visible || !b) return;
      const hp = new THREE.Vector3();
      b.model!.head!.getWorldPosition(hp);
      const a = t * (1.6 + k * 0.3) + k * 2;
      bee.position.set(hp.x + Math.cos(a) * 0.45, hp.y + 0.15 + Math.sin(a * 2) * 0.1, hp.z + Math.sin(a) * 0.45);
      bee.rotation.y = -a;
      bee.children.forEach((c) => { if (c.name === 'wing') c.rotation.x = Math.sin(t * 60) * 0.6; });
    });

    // Camera: follows from in front and above; leans in close to a planter you are looking at
    if (panelBed !== null) {
      const b = beds[panelBed];
      const ph = b.model?.height ?? 0.3;
      const wide = root.clientWidth > root.clientHeight * 1.2;
      // Fit the whole planter and plant, from the bottom of the glass to the top of the flower or tree
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const span = BED.h + ph + 0.45;
      const dist = Math.max(3.3, span / (2 * tan * (wide ? 0.8 : 0.42)));
      const half = tan * dist;
      // Keep the planter to the left of the panel on a wide screen, above it on a tall one
      wantLook.set(b.x + (wide ? 0.46 * half * camera.aspect : 0), 0.1 + span / 2 - (wide ? 0 : 0.45 * half), b.z + 0.2);
      wantPos.set(wantLook.x + 0.7, wantLook.y + 0.9 + dist * 0.12, b.z + dist);
    } else {
      const tx = pos.x * 0.75, tz = pos.z;
      wantLook.set(tx, 0.9, tz - 1.4);
      wantPos.set(tx, 6.6, tz + 8.4);
    }
    const ease = Math.min(1, dt * (panelBed !== null ? 3.5 : 4));
    camPos.lerp(wantPos, ease); camLook.lerp(wantLook, ease);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
  });
  stage3.start();
  setTimeout(() => { if (root.isConnected) explain(); }, 400);
  root.focus();

  let closed = false;
  function leave() {
    if (closed) return;
    closed = true;
    clearInterval(tick); clearTimeout(msgTimer);
    window.removeEventListener('keydown', onKey);
    offTouch();
    input.reset();
    beds.forEach((b) => { if (b.model) disposePlant(b.model); });
    labelTex.forEach((t) => t.dispose()); dropTex.dispose();
    stage3.dispose();
    root.remove();
    o.onClose();
  }

  if (location.search.includes('test')) {
    (window as any).__garden = {
      state: () => ({ x: pos.x, z: pos.z, near: nearBed, panel: panelBed, beds: beds.length, path: path.length, goal: pathGoal }),
      walkTo: (i: number) => walkToBed(i),
      open: (i: number) => openPanel(i),
      water: (i: number) => waterBed(i),
      close: () => closePanel(),
      bigger: () => makeBigger(),
      skip: (ms: number) => { skew += ms; },
      save: () => o.save(),
      bedScreen: (i: number) => {
        const v = new THREE.Vector3(beds[i].x, BED.h * 0.7, beds[i].z + BED.d / 2).project(camera);
        const r = stage3.renderer.domElement.getBoundingClientRect();
        return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
      },
    };
  }
  return leave;
}
