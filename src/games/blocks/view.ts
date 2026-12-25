/**
 * Block Builder drawn in the toy-box style: rounded blocks (one instanced
 * mesh per kind), studs on the toy bricks, and a soil-and-stone back wall where
 * the child digs. The sky is in sky.ts. The shapes come from the Blender kit (kit.ts);
 * the ones made here in code stand in if it did not load. Only the blocks near the
 * camera are drawn.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bits as fewer } from '../../core/calm';
import type { Stage } from '../../core/engine';
import { cloneModel } from '../../core/models';
import { PAL } from '../../core/palette';
import { C } from './colours';
import { block, piece } from './kit';
import { nightOf } from './sky';
import { B, BLOCK_COUNT, BLOCKS, H, idx, surface, W, type World } from './world';

const STUDDED = new Set<number>([B.Red, B.Yellow, B.Blue, B.Green]);

const TURNED = new Set<number>([B.Dirt, B.Stone, B.Leaves]);

export interface Ghost { x: number; y: number; k: number }

export interface View {
  group: THREE.Group;
  /** Rebuild the meshes for these kinds of block (or all). */
  refresh(kinds?: Iterable<number>): void;
  /** 0 = midnight, 1 = noon. */
  setDaylight(d: number): void;
  setCursor(x: number, y: number, ok: boolean, ghost: number | null): void;
  hideCursor(): void;
  /** Glowing see-through blocks, waiting to be built. */
  setGhosts(list: Ghost[]): void;
  /** A soft ring round the child, as far as they can touch. */
  setReach(x: number, y: number, r: number, on: boolean): void;
  /** Little footprints where the child is walking to. */
  setMarker(at: { x: number; y: number } | null): void;
  /** Make lit TNT flash. */
  setFlash(cells: Set<number>, on: boolean): void;
  /** Blocks that have just come back spring into place. */
  pop(cells: { x: number; y: number }[]): void;
  burst(x: number, y: number, kind: number, n?: number): void;
  puff(x: number, y: number, r: number): void;
  update(dt: number, t: number): void;
  dispose(): void;
}

/** Water is seen from the front and above. The faces between one block of it and the next would show as stripes. */
function waterGeo(): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(1, 1, 0.9), all = Array.from(g.index!.array);
  g.setIndex([...all.slice(12, 18), ...all.slice(24, 30)]);
  g.clearGroups();
  return g;
}
/** A ladder: two rails and four rungs. */
function ladderGeo(): THREE.BufferGeometry {
  const parts = [-0.32, 0.32].map((x) => new THREE.BoxGeometry(0.13, 1, 0.13).translate(x, 0, 0));
  for (let i = 0; i < 4; i++) parts.push(new THREE.BoxGeometry(0.6, 0.1, 0.1).translate(0, -0.375 + i * 0.25, 0.02));
  return mergeGeometries(parts)!.translate(0, 0, 0.3);
}
/** Two steps, going up towards `dir`. */
function stairsGeo(dir: 1 | -1): THREE.BufferGeometry {
  return mergeGeometries([new RoundedBoxGeometry(0.98, 0.49, 0.98, 1, 0.07).translate(0, -0.245, 0), new RoundedBoxGeometry(0.49, 0.98, 0.98, 1, 0.07).translate(dir * 0.245, 0, 0)])!;
}

function glowTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (g) {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,241,168,1)'); r.addColorStop(0.4, 'rgba(255,241,168,0.4)'); r.addColorStop(1, 'rgba(255,241,168,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The edges of a block seen from the front, as a thin frame. */
function frameGeo(): THREE.BufferGeometry {
  return mergeGeometries([[0, 0.47, 0.98, 0.05], [0, -0.47, 0.98, 0.05], [0.47, 0, 0.05, 0.98], [-0.47, 0, 0.05, 0.98]].map(([x, y, w, h]) => new THREE.PlaneGeometry(w, h).translate(x, y, 0.5)))!;
}

/** A little painted face for natural blocks: speckles, wood grain, planks, pebbles, TNT stripes. */
function blockFace(k: number, colour: string): THREE.Texture | null {
  const kinds: number[] = [B.Dirt, B.Stone, B.Sand, B.Wood, B.Leaves, B.Plank, B.Brick, B.Tnt, B.Grass, B.Lamp, B.Stairs, B.StairsL];
  if (!kinds.includes(k)) return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (!g) return null;
  const base = new THREE.Color(colour);
  const shade = (dl: number) => `#${base.clone().offsetHSL(0, 0, dl).getHexString()}`;
  g.fillStyle = colour; g.fillRect(0, 0, 64, 64);
  let seed = k * 977 + 13;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  if (k === B.Dirt || k === B.Sand || k === B.Grass) {
    for (let i = 0; i < 26; i++) { g.fillStyle = shade(rnd() > 0.5 ? 0.07 : -0.08); g.beginPath(); g.arc(rnd() * 64, rnd() * 64, 1.5 + rnd() * 2.5, 0, Math.PI * 2); g.fill(); }
  } else if (k === B.Stone) {
    for (let i = 0; i < 9; i++) { g.fillStyle = shade(rnd() > 0.5 ? 0.06 : -0.06); g.beginPath(); g.ellipse(rnd() * 64, rnd() * 64, 6 + rnd() * 6, 4 + rnd() * 4, rnd() * 3, 0, Math.PI * 2); g.fill(); }
  } else if (k === B.Wood) {
    g.strokeStyle = shade(-0.08); g.lineWidth = 3;
    for (let x = 8; x < 64; x += 14) { g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 4, 20, x - 4, 44, x + 2, 64); g.stroke(); }
  } else if (k === B.Leaves) {
    for (let i = 0; i < 14; i++) { g.fillStyle = shade(rnd() > 0.5 ? 0.09 : -0.06); g.beginPath(); g.ellipse(rnd() * 64, rnd() * 64, 5, 3, rnd() * 3, 0, Math.PI * 2); g.fill(); }
  } else if (k === B.Plank || k === B.Stairs || k === B.StairsL) {
    g.fillStyle = shade(-0.09);
    for (let y = 0; y < 64; y += 16) g.fillRect(0, y, 64, 2);
    for (let i = 0; i < 4; i++) g.fillRect(((i * 37) % 48) + 8, i * 16 + 2, 2, 14);
  } else if (k === B.Brick) {
    g.fillStyle = PAL.cream;
    for (let y = 0; y < 64; y += 16) { g.fillRect(0, y, 64, 2); for (let x = (y / 16) % 2 ? 0 : 16; x < 64; x += 32) g.fillRect(x, y, 2, 16); }
  } else if (k === B.Tnt) {
    g.fillStyle = C.band; g.fillRect(0, 24, 64, 16);
    g.fillStyle = C.star; g.beginPath();
    for (let i = 0; i < 16; i++) { const r = i % 2 ? 5 : 11, a = (i / 16) * Math.PI * 2; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
    g.fill();
  } else if (k === B.Lamp) {
    const r = g.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, PAL.white); r.addColorStop(1, colour);
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createView(stage: Stage, world: World): View {
  const { scene } = stage;
  const group = new THREE.Group();
  group.userData.live = true; // blocks come and go, so nothing here is merged into the scenery
  scene.add(group);
  /** Everything made here, to give back when the world changes. */
  const mine: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T): T => { mine.push(x); return x; };
  const N = W * H;
  /** Which columns and rows are drawn: as much as the camera sees, and a bit over. */
  const win = { x0: 0, x1: W, y0: 0, y1: H };
  const dummy = new THREE.Object3D();

  // ---------------------------------------------------------------- blocks
  const boxGeo = keep(new RoundedBoxGeometry(0.98, 0.98, 0.98, 1, 0.12));
  const mats: THREE.MeshStandardMaterial[] = [];
  const meshes: (THREE.InstancedMesh | null)[] = [];
  /** The see-through or glowing part of a block that also has a solid part (a window's glass, a lantern's light). */
  const inner: { k: number; mesh: THREE.InstancedMesh }[] = [];
  const kit = new Set<number>();
  for (let k = 0; k < BLOCK_COUNT; k++) {
    if (k === B.Air || k === B.Flower) { meshes.push(null); mats.push(keep(new THREE.MeshStandardMaterial())); continue; }
    const def = BLOCKS[k];
    const m = keep(new THREE.MeshStandardMaterial({ color: def.colour, roughness: STUDDED.has(k) ? 0.3 : k === B.Glass ? 0.05 : 0.75 }));
    const made = block(k);
    if (made && k === B.Water) { made.glass?.dispose(); made.glass = waterGeo(); }
    const only = made && !made.solid ? made.glass ?? made.glow : null;
    if (made) kit.add(k);
    const face = made ? null : blockFace(k, def.colour);
    if (face) { m.map = keep(face); m.color.set(PAL.white); }
    if (made && k !== B.Water) { m.color.set(PAL.white); m.vertexColors = true; }
    if (k === B.Water) { m.transparent = true; m.opacity = 0.62; m.roughness = 0.1; m.depthWrite = false; }
    if (k === B.Glass) { m.transparent = true; m.opacity = 0.42; }
    if (k === B.Lamp) { m.emissive.set(C.lampGlow); m.emissiveIntensity = 0.3; m.roughness = 0.3; }
    if (k === B.Gem && !made) m.color.set(BLOCKS[B.Stone].colour);
    if (k === B.Base) m.roughness = 0.5;
    const geo = made?.solid ?? only ? keep((made!.solid ?? only)!) : k === B.Water ? keep(waterGeo()) : k === B.Ladder ? keep(ladderGeo()) : k === B.Stairs ? keep(stairsGeo(1)) : k === B.StairsL ? keep(stairsGeo(-1)) : boxGeo;
    const mesh = keep(new THREE.InstancedMesh(geo, m, N));
    mesh.count = 0;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
    meshes.push(mesh);
    const part = made?.solid ? made.glass ?? made.glow : null;
    if (!part) { mats.push(m); continue; }
    // Two looks in one block: the frame keeps to itself, and the glass or the light gets the block's own look
    const frame = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }));
    mesh.material = frame;
    const second = keep(new THREE.InstancedMesh(keep(part), m, 1));
    second.instanceMatrix = mesh.instanceMatrix; second.frustumCulled = false; second.renderOrder = 1;
    group.add(second); inner.push({ k, mesh: second });
    mats.push(m);
  }
  // Grass gets a soil skirt so it reads as a turf block
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n = N) => { const m = keep(new THREE.InstancedMesh(keep(geo), keep(mat), n)); m.frustumCulled = false; group.add(m); return m; };
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  /** The Blender shape, or the code-made one. */
  const shape = (g: THREE.BufferGeometry | null | undefined, code: () => THREE.BufferGeometry) => g ?? code();
  const skirt = inst(new RoundedBoxGeometry(0.99, 0.5, 0.99, 1, 0.1), std({ color: BLOCKS[B.Dirt].colour, roughness: 0.8 }));
  skirt.receiveShadow = true;
  // Studs on toy bricks
  const studs = inst(shape(piece('stud')?.solid?.translate(0, -0.06, 0), () => new THREE.CylinderGeometry(0.16, 0.16, 0.12, 18)), std({ roughness: 0.3 }), N * 2);
  // One plain box for each block throws all the shadows. It is never seen itself, and it is far less to draw than the
  // real blocks a second time over.
  const casters = inst(new THREE.BoxGeometry(0.96, 0.96, 0.96), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  casters.castShadow = true;
  // Gems peep out of the stone
  const cut = piece('', 'gem', 'shared')?.solid?.translate(0, -0.22, 0).scale(1.25, 1.25, 1.25);
  const gems = inst(shape(cut, () => new THREE.OctahedronGeometry(0.26)), std({ color: cut ? PAL.white : C.gem, vertexColors: !!cut, roughness: 0.1, emissive: C.gemGlow, emissiveIntensity: 0.35 }));
  // TNT band
  const band = inst(new THREE.BoxGeometry(1.0, 0.34, 1.0), std({ color: C.band, roughness: 0.6 }));
  // Flowers: stem and bloom
  const stem = piece('flower_stem')?.solid, eye = piece('flower_eye')?.solid, petals = piece('flower_bloom')?.solid;
  const stalk = stem && eye ? mergeGeometries([stem.translate(0, -0.27, 0), eye.translate(0, 0.33, 0)]) : null;
  const stems = inst(shape(stalk, () => new THREE.CylinderGeometry(0.04, 0.05, 0.55, 8)), std({ color: stalk ? PAL.white : C.stem, vertexColors: !!stalk }));
  const blooms = inst(shape(petals, () => new THREE.SphereGeometry(0.17, 14, 10)), std({ roughness: 0.4 }));
  // Lamp glow (drawn on top, adds light at night)
  const glowMat = new THREE.MeshBasicMaterial({ map: keep(glowTexture()), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
  const glows = inst(new THREE.PlaneGeometry(3.4, 3.4), glowMat);
  glows.renderOrder = 5;
  const BLOOM_COLOURS = C.blooms.map((c) => new THREE.Color(c));

  /** Blocks springing back, and how long each has been at it. */
  const popping = new Map<number, number>();
  const POP = 0.3;
  const flash = { cells: new Set<number>(), on: false };

  /** Hand a mesh's new places (and colours) to the graphics chip: only the part of the list that is in use. */
  const send = (m: THREE.InstancedMesh) => {
    for (const a of [m.instanceMatrix, m.instanceColor]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, m.count * a.itemSize); a.needsUpdate = true; }
  };

  function refresh(kinds?: Iterable<number>) {
    const want = kinds ? new Set(kinds) : null;
    const counts = new Array(BLOCK_COUNT).fill(0);
    let ns = 0, nc = 0, ng = 0, nb = 0, nf = 0, nl = 0, nk = 0;
    const white = new THREE.Color(PAL.white), glow = new THREE.Color(C.lit).multiplyScalar(1.5), studCol = new THREE.Color();
    for (let y = win.y0; y < win.y1; y++) for (let x = win.x0; x < win.x1; x++) {
      const k = world.cells[idx(x, y)];
      if (k === B.Air) continue;
      if (k === B.Flower) {
        dummy.position.set(x + 0.5, y + 0.27, 0.1); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
        stems.setMatrixAt(nf, dummy.matrix);
        dummy.position.y = y + 0.6; dummy.updateMatrix();
        blooms.setMatrixAt(nf, dummy.matrix);
        blooms.setColorAt(nf, BLOOM_COLOURS[(x * 7 + y) % BLOOM_COLOURS.length]);
        nf++;
        continue;
      }
      const mesh = meshes[k];
      if (!mesh) continue;
      const lit = k === B.Tnt && flash.on && flash.cells.has(idx(x, y));
      dummy.position.set(x + 0.5, y + 0.5, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(lit ? 1.08 : 1);
      const age = popping.get(idx(x, y));
      if (age !== undefined) { const u = age / POP, q = Math.sin(u * Math.PI) * 0.22; dummy.scale.set(0.5 + u * 0.5 + q, 0.5 + u * 0.5 - q * 0.4, 1); }
      // Earth and rock are turned this way and that, so the pebbles don't make a pattern
      if (TURNED.has(k) && kit.has(k)) dummy.rotation.z = (((x * 7 + y * 13 + ((x * y) % 5)) % 4) * Math.PI) / 2;
      dummy.updateMatrix();
      dummy.rotation.z = 0;
      if (!want || want.has(k)) mesh.setMatrixAt(counts[k], dummy.matrix);
      if (k === B.Tnt && kit.has(k)) mesh.setColorAt(counts[k], lit ? glow : white);
      counts[k]++;
      if (BLOCKS[k].solid && k !== B.Glass) casters.setMatrixAt(nc++, dummy.matrix);
      const above = y + 1 < H ? world.cells[idx(x, y + 1)] : B.Air;
      const open = !BLOCKS[above].solid;
      if (k === B.Grass && !kit.has(k)) { dummy.position.y = y + 0.26; dummy.updateMatrix(); skirt.setMatrixAt(nk++, dummy.matrix); }
      if (STUDDED.has(k) && open) {
        for (const sx of [-0.22, 0.22]) {
          dummy.position.set(x + 0.5 + sx, y + 1.02, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
          studs.setMatrixAt(ns, dummy.matrix); studs.setColorAt(ns, studCol.set(BLOCKS[k].colour)); ns++;
        }
      }
      if (k === B.Gem) {
        dummy.position.set(x + 0.5, y + 0.5, 0.42); dummy.rotation.set(0.3, (x + y) * 0.7, 0); dummy.updateMatrix();
        gems.setMatrixAt(ng++, dummy.matrix);
      }
      if (k === B.Tnt && !kit.has(k)) {
        dummy.position.set(x + 0.5, y + 0.5, 0); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(lit ? 1.08 : 1); dummy.updateMatrix();
        band.setMatrixAt(nb, dummy.matrix); band.setColorAt(nb, lit ? glow : white); nb++;
      }
      if (k === B.Lamp) {
        dummy.position.set(x + 0.5, y + 0.5, 0.6); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
        glows.setMatrixAt(nl++, dummy.matrix);
      }
    }
    for (let k = 0; k < BLOCK_COUNT; k++) {
      const m = meshes[k];
      if (!m) continue;
      m.count = counts[k]; m.visible = m.count > 0;
      if (!want || want.has(k)) send(m);
    }
    for (const i of inner) { i.mesh.count = counts[i.k]; i.mesh.visible = i.mesh.count > 0; }
    for (const [m, n] of [[studs, ns], [casters, nc], [gems, ng], [band, nb], [stems, nf], [blooms, nf], [glows, nl], [skirt, nk]] as const) {
      m.count = n; m.visible = n > 0; send(m);
    }
  }
  refresh();
  /** Move the window along with the camera, a few blocks at a time. */
  const look = () => {
    const cam = stage.camera, tan = Math.tan((cam.fov * Math.PI) / 360) * cam.position.z, STEP = 4, SPARE = 2;
    const near = (v: number, most: number, up: 0 | 1) => THREE.MathUtils.clamp((Math.floor(v / STEP) + up) * STEP, 0, most);
    const x0 = near(cam.position.x - tan * cam.aspect - SPARE, W, 0), x1 = near(cam.position.x + tan * cam.aspect + SPARE, W, 1);
    const y0 = near(cam.position.y - tan - SPARE, H, 0), y1 = near(cam.position.y + tan + SPARE, H, 1);
    if (!(x1 > x0) || (x0 === win.x0 && x1 === win.x1 && y0 === win.y0 && y1 === win.y1)) return;
    Object.assign(win, { x0, x1, y0, y1 });
    refresh();
  };

  // ---------------------------------------------------------------- back wall
  const soilBack = keep(std({ color: C.backSoil, roughness: 0.95 }));
  const stoneBack = keep(std({ color: C.backStone, roughness: 0.95 }));
  const wall = (mat: THREE.Material, y0: (s: number) => number, tall: (s: number) => number) => {
    const m = keep(new THREE.InstancedMesh(keep(new THREE.BoxGeometry(1.001, 1, 0.2)), mat, W));
    for (let x = 0; x < W; x++) {
      const s = surface(world.seed, x), t = tall(s);
      dummy.position.set(x + 0.5, y0(s) + t / 2, -0.62); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, t, 1); dummy.updateMatrix();
      m.setMatrixAt(x, dummy.matrix);
    }
    m.receiveShadow = true; m.frustumCulled = false; group.add(m);
  };
  wall(stoneBack, () => 0, (s) => s - 3);
  wall(soilBack, (s) => s - 3.1, () => 3.6);
  // Ground strip in front so blocks look like they sit in a diorama tray
  const model = cloneModel('blocks', 'tray', { lod: false });
  if (model) { model.position.set(W / 2, 0.05, -0.1); group.add(model); }
  else {
    const tray = new THREE.Mesh(keep(new RoundedBoxGeometry(W + 1.2, 1.2, 2.4, 3, 0.3)), keep(std({ color: C.tray, roughness: 0.6 })));
    tray.position.set(W / 2, -0.55, -0.1);
    tray.receiveShadow = true;
    group.add(tray);
  }
  // ---------------------------------------------------------------- cursor
  const cursor = new THREE.Group();
  const edges = new THREE.LineSegments(keep(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.04, 1.04, 1.04))), keep(new THREE.LineBasicMaterial({ color: PAL.white })));
  const ghostMat = keep(std({ color: PAL.white, transparent: true, opacity: 0.45, depthWrite: false }));
  const ghost = new THREE.Mesh(boxGeo, ghostMat);
  cursor.add(edges, ghost);
  cursor.visible = false;
  group.add(cursor);

  // ---------------------------------------------------------------- blueprint ghosts, reach ring and footprints
  const MAX_GHOSTS = 80;
  const waiting = inst(new RoundedBoxGeometry(0.94, 0.94, 0.94, 1, 0.12), std({ transparent: true, opacity: 0.45, depthWrite: false, emissive: PAL.white, emissiveIntensity: 0.12, roughness: 0.4 }), MAX_GHOSTS);
  const outline = keep(new THREE.InstancedMesh(keep(frameGeo()), keep(new THREE.MeshBasicMaterial({ color: PAL.white, transparent: true, opacity: 0.8, depthWrite: false })), MAX_GHOSTS));
  outline.frustumCulled = false; group.add(outline);
  waiting.count = outline.count = 0; waiting.renderOrder = 3; outline.renderOrder = 4; waiting.visible = outline.visible = false;
  const ring = new THREE.Group();
  const dash = keep(new THREE.PlaneGeometry(0.42, 0.09)), ringMat = keep(new THREE.MeshBasicMaterial({ color: PAL.white, transparent: true, opacity: 0.55, depthTest: false }));
  const DASHES = 44, dashes = keep(new THREE.InstancedMesh(dash, ringMat, DASHES));
  dashes.frustumCulled = false; dashes.renderOrder = 8; ring.add(dashes); ring.visible = false; group.add(ring);
  let ringR = 0;
  const feet = new THREE.Group(), footMat = keep(new THREE.MeshBasicMaterial({ color: PAL.white, transparent: true, opacity: 0.9, depthTest: false })), footGeo = keep(new THREE.CircleGeometry(0.15, 14));
  for (const [x, y] of [[-0.18, 0.05], [0.18, -0.05]]) { const f = new THREE.Mesh(footGeo, footMat); f.position.set(x, y, 0.7); f.scale.set(0.8, 1.35, 1); f.renderOrder = 8; feet.add(f); const heel = new THREE.Mesh(footGeo, footMat); heel.position.set(x, y - 0.26, 0.7); heel.scale.setScalar(0.62); heel.renderOrder = 8; feet.add(heel); }
  feet.visible = false; group.add(feet);
  const colour = new THREE.Color();

  // ---------------------------------------------------------------- particles
  interface Bit { m: THREE.Mesh; v: THREE.Vector3; spin: THREE.Vector3; life: number; max: number; puff?: boolean }
  const bits: Bit[] = [];
  const bitGeo = keep(new RoundedBoxGeometry(0.26, 0.26, 0.26, 1, 0.05));
  const puffGeo = keep(new THREE.SphereGeometry(0.5, 14, 10));
  const bitMats = new Map<number, THREE.MeshStandardMaterial>();
  const bitMat = (k: number) => {
    let m = bitMats.get(k);
    if (!m) { m = keep(std({ color: k === B.Gem ? C.gem : BLOCKS[k].colour, roughness: 0.5 })); bitMats.set(k, m); }
    return m;
  };

  return {
    group,
    refresh,
    setDaylight(d) {
      const night = nightOf(d);
      glowMat.opacity = 0.25 + night * 0.75;
      mats[B.Lamp].emissiveIntensity = 0.3 + night * 1.6;
    },
    setCursor(x, y, ok, ghostKind) {
      cursor.visible = true;
      cursor.position.set(x + 0.5, y + 0.5, 0);
      (edges.material as THREE.LineBasicMaterial).color.set(ok ? PAL.white : PAL.orange);
      ghost.visible = ghostKind !== null && ok;
      if (ghostKind !== null) ghostMat.color.set(BLOCKS[ghostKind].colour);
    },
    hideCursor() { cursor.visible = false; },
    setGhosts(list) {
      const n = Math.min(MAX_GHOSTS, list.length);
      for (let i = 0; i < n; i++) {
        dummy.position.set(list[i].x + 0.5, list[i].y + 0.5, 0); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
        waiting.setMatrixAt(i, dummy.matrix); outline.setMatrixAt(i, dummy.matrix);
        waiting.setColorAt(i, colour.set(BLOCKS[list[i].k].colour));
      }
      waiting.count = outline.count = n; waiting.visible = outline.visible = n > 0;
      waiting.instanceMatrix.needsUpdate = outline.instanceMatrix.needsUpdate = true;
      if (waiting.instanceColor) waiting.instanceColor.needsUpdate = true;
    },
    setReach(x, y, r, on) {
      ring.visible = on; ring.position.set(x, y, 0.75);
      if (!on || r === ringR) return;
      ringR = r;
      for (let i = 0; i < DASHES; i++) {
        const a = (i / DASHES) * Math.PI * 2;
        dummy.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); dummy.rotation.set(0, 0, a + Math.PI / 2); dummy.scale.setScalar(1); dummy.updateMatrix();
        dashes.setMatrixAt(i, dummy.matrix);
      }
      dashes.instanceMatrix.needsUpdate = true;
    },
    setMarker(at) { feet.visible = !!at; if (at) feet.position.set(at.x + 0.5, at.y + 0.5, 0); },
    pop(cells) { for (const c of cells) popping.set(idx(c.x, c.y), 0); refresh(); },
    setFlash(cells, on) {
      flash.cells = cells; flash.on = on;
      refresh([B.Tnt]);
    },
    burst(x, y, kind, n = 6) {
      for (let i = 0; i < fewer(n); i++) {
        const m = new THREE.Mesh(bitGeo, bitMat(kind));
        m.position.set(x + 0.5 + (Math.random() - 0.5) * 0.6, y + 0.5 + (Math.random() - 0.5) * 0.6, 0.3);
        m.castShadow = true;
        group.add(m);
        const max = 0.8 + Math.random() * 0.5;
        bits.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 6, 3 + Math.random() * 5, 1 + Math.random() * 3), spin: new THREE.Vector3(Math.random() * 8, Math.random() * 8, 0), life: max, max });
      }
    },
    puff(x, y, r) {
      for (let i = 0; i < 10; i++) {
        const m = new THREE.Mesh(puffGeo, new THREE.MeshStandardMaterial({ color: i % 3 ? PAL.white : PAL.butter, transparent: true, opacity: 0.9, roughness: 1 }));
        const a = (i / 10) * Math.PI * 2;
        m.position.set(x + 0.5 + Math.cos(a) * r * 0.3, y + 0.5 + Math.sin(a) * r * 0.3, 0.8);
        group.add(m);
        bits.push({ m, v: new THREE.Vector3(Math.cos(a) * r * 1.6, Math.sin(a) * r * 1.6 + 1, 0.5), spin: new THREE.Vector3(), life: 0.7, max: 0.7, puff: true });
      }
    },
    update(dt, t) {
      look();
      if (popping.size) {
        for (const [i, age] of popping) if (age + dt >= POP) popping.delete(i); else popping.set(i, age + dt);
        refresh();
      }
      if (waiting.count) (waiting.material as THREE.MeshStandardMaterial).opacity = 0.56 + Math.sin(t * 3) * 0.14;
      if (feet.visible) feet.position.z = Math.abs(Math.sin(t * 5)) * 0.25;
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i];
        b.life -= dt;
        if (b.puff) {
          b.m.position.addScaledVector(b.v, dt);
          b.v.multiplyScalar(1 - dt * 3);
          const k = 1 - b.life / b.max;
          b.m.scale.setScalar(0.6 + k * 1.6);
          (b.m.material as THREE.MeshStandardMaterial).opacity = Math.max(0, 0.9 * (1 - k));
        } else {
          b.v.y -= 18 * dt;
          b.m.position.addScaledVector(b.v, dt);
          b.m.rotation.x += b.spin.x * dt; b.m.rotation.y += b.spin.y * dt;
          b.m.scale.setScalar(Math.min(1, b.life / b.max * 2));
        }
        if (b.life <= 0) {
          group.remove(b.m);
          if (b.puff) (b.m.material as THREE.Material).dispose();
          bits.splice(i, 1);
        }
      }
    },
    dispose() {
      scene.remove(group);
      for (const b of bits) if (b.puff) (b.m.material as THREE.Material).dispose();
      bits.length = 0;
      mine.forEach((x) => x.dispose());
    },
  };
}
