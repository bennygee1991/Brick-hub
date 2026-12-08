/**
 * Block Builder drawn in the toy-box style: rounded blocks (one instanced
 * mesh per kind), studs on the toy bricks, a soil-and-stone back wall where
 * the child digs, and a sky that turns from day to a starry night.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Stage } from '../../core/engine';
import { B, BLOCK_COUNT, BLOCKS, H, idx, surface, W, type World } from './world';

const STUDDED = new Set<number>([B.Red, B.Yellow, B.Blue, B.Green]);

export interface View {
  group: THREE.Group;
  /** Rebuild the meshes for these kinds of block (or all). */
  refresh(kinds?: Iterable<number>): void;
  /** 0 = midnight, 1 = noon. */
  setDaylight(d: number): void;
  setCursor(x: number, y: number, ok: boolean, ghost: number | null): void;
  hideCursor(): void;
  /** Make lit TNT flash. */
  setFlash(cells: Set<number>, on: boolean): void;
  burst(x: number, y: number, kind: number, n?: number): void;
  puff(x: number, y: number, r: number): void;
  update(dt: number, t: number, camX: number): void;
  dispose(): void;
}

function glowTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (g) {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,240,180,1)'); r.addColorStop(0.4, 'rgba(255,214,120,0.45)'); r.addColorStop(1, 'rgba(255,200,100,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A little painted face for natural blocks: speckles, wood grain, planks, pebbles, TNT stripes. */
function blockFace(k: number, colour: string): THREE.Texture | null {
  const kinds: number[] = [B.Dirt, B.Stone, B.Sand, B.Wood, B.Leaves, B.Plank, B.Brick, B.Tnt, B.Grass, B.Lamp];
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
  } else if (k === B.Plank) {
    g.fillStyle = shade(-0.09);
    for (let y = 0; y < 64; y += 16) g.fillRect(0, y, 64, 2);
    for (let i = 0; i < 4; i++) g.fillRect(((i * 37) % 48) + 8, i * 16 + 2, 2, 14);
  } else if (k === B.Brick) {
    g.fillStyle = shade(0.12);
    for (let y = 0; y < 64; y += 16) { g.fillRect(0, y, 64, 2); for (let x = (y / 16) % 2 ? 0 : 16; x < 64; x += 32) g.fillRect(x, y, 2, 16); }
  } else if (k === B.Tnt) {
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 24, 64, 16);
    g.fillStyle = '#FFC93C'; g.beginPath();
    for (let i = 0; i < 16; i++) { const r = i % 2 ? 5 : 11, a = (i / 16) * Math.PI * 2; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
    g.fill();
  } else if (k === B.Lamp) {
    const r = g.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, '#FFFFFF'); r.addColorStop(1, colour);
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createView(stage: Stage, world: World): View {
  const { scene } = stage;
  const group = new THREE.Group();
  scene.add(group);
  const N = W * H;
  const dummy = new THREE.Object3D();

  // ---------------------------------------------------------------- blocks
  const boxGeo = new RoundedBoxGeometry(0.98, 0.98, 0.98, 2, 0.12);
  const mats: THREE.MeshStandardMaterial[] = [];
  const meshes: (THREE.InstancedMesh | null)[] = [];
  for (let k = 0; k < BLOCK_COUNT; k++) {
    if (k === B.Air || k === B.Flower) { meshes.push(null); mats.push(new THREE.MeshStandardMaterial()); continue; }
    const def = BLOCKS[k];
    const m = new THREE.MeshStandardMaterial({ color: def.colour, roughness: STUDDED.has(k) ? 0.3 : k === B.Glass ? 0.05 : 0.75 });
    const face = blockFace(k, def.colour);
    if (face) { m.map = face; m.color.set('#FFFFFF'); }
    if (k === B.Water) { m.transparent = true; m.opacity = 0.62; m.roughness = 0.1; m.depthWrite = false; }
    if (k === B.Glass) { m.transparent = true; m.opacity = 0.42; }
    if (k === B.Lamp) { m.emissive.set('#FFB84D'); m.emissiveIntensity = 0.3; m.roughness = 0.3; }
    if (k === B.Gem) m.color.set(BLOCKS[B.Stone].colour);
    if (k === B.Base) m.roughness = 0.5;
    const mesh = new THREE.InstancedMesh(k === B.Water ? new THREE.BoxGeometry(1, 1, 0.9) : boxGeo, m, N);
    mesh.count = 0;
    mesh.castShadow = k !== B.Water && k !== B.Glass;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
    meshes.push(mesh); mats.push(m);
  }
  // Grass gets a soil skirt so it reads as a turf block
  const skirt = new THREE.InstancedMesh(new RoundedBoxGeometry(0.99, 0.5, 0.99, 2, 0.1), new THREE.MeshStandardMaterial({ color: BLOCKS[B.Dirt].colour, roughness: 0.8 }), N);
  skirt.receiveShadow = true; skirt.frustumCulled = false; group.add(skirt);
  // Studs on toy bricks
  const studGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.12, 18);
  const studs = new THREE.InstancedMesh(studGeo, new THREE.MeshStandardMaterial({ roughness: 0.3 }), N * 2);
  studs.castShadow = true; studs.frustumCulled = false; group.add(studs);
  // Gems peep out of the stone
  const gems = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.26), new THREE.MeshStandardMaterial({ color: '#FF6FB5', roughness: 0.1, emissive: '#B0306E', emissiveIntensity: 0.35 }), N);
  gems.frustumCulled = false; group.add(gems);
  // TNT band
  const band = new THREE.InstancedMesh(new THREE.BoxGeometry(1.0, 0.34, 1.0), new THREE.MeshStandardMaterial({ color: '#FFF8EC', roughness: 0.6 }), N);
  band.frustumCulled = false; group.add(band);
  // Flowers: stem and bloom
  const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.05, 0.55, 8), new THREE.MeshStandardMaterial({ color: '#3F9A3A' }), N);
  const blooms = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 14, 10), new THREE.MeshStandardMaterial({ roughness: 0.4 }), N);
  stems.frustumCulled = blooms.frustumCulled = false;
  group.add(stems, blooms);
  // Lamp glow (drawn on top, adds light at night)
  const glowMat = new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
  const glows = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.4, 3.4), glowMat, N);
  glows.frustumCulled = false; glows.renderOrder = 5; group.add(glows);
  const BLOOM_COLOURS = ['#F2729B', '#FFD84D', '#C9A7FF', '#FFFFFF', '#FF8A5B'].map((c) => new THREE.Color(c));

  const flash = { cells: new Set<number>(), on: false };

  function refresh(kinds?: Iterable<number>) {
    const want = kinds ? new Set(kinds) : null;
    const counts = new Array(BLOCK_COUNT).fill(0);
    let ns = 0, ng = 0, nb = 0, nf = 0, nl = 0, nk = 0;
    const white = new THREE.Color('#FFFFFF');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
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
      dummy.updateMatrix();
      if (!want || want.has(k)) mesh.setMatrixAt(counts[k], dummy.matrix);
      counts[k]++;
      const above = y + 1 < H ? world.cells[idx(x, y + 1)] : B.Air;
      const open = !BLOCKS[above].solid;
      if (k === B.Grass) { dummy.position.y = y + 0.26; dummy.updateMatrix(); skirt.setMatrixAt(nk++, dummy.matrix); }
      if (STUDDED.has(k) && open) {
        for (const sx of [-0.22, 0.22]) {
          dummy.position.set(x + 0.5 + sx, y + 1.02, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
          studs.setMatrixAt(ns, dummy.matrix); studs.setColorAt(ns, mats[k].color); ns++;
        }
      }
      if (k === B.Gem) {
        dummy.position.set(x + 0.5, y + 0.5, 0.42); dummy.rotation.set(0.3, (x + y) * 0.7, 0); dummy.updateMatrix();
        gems.setMatrixAt(ng++, dummy.matrix);
      }
      if (k === B.Tnt) {
        dummy.position.set(x + 0.5, y + 0.5, 0); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(lit ? 1.08 : 1); dummy.updateMatrix();
        band.setMatrixAt(nb, dummy.matrix); band.setColorAt(nb, lit ? new THREE.Color('#FFE680') : white); nb++;
      }
      if (k === B.Lamp) {
        dummy.position.set(x + 0.5, y + 0.5, 0.6); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
        glows.setMatrixAt(nl++, dummy.matrix);
      }
    }
    for (let k = 0; k < BLOCK_COUNT; k++) {
      const m = meshes[k];
      if (!m) continue;
      m.count = counts[k];
      if (!want || want.has(k)) m.instanceMatrix.needsUpdate = true;
    }
    for (const [m, n] of [[studs, ns], [gems, ng], [band, nb], [stems, nf], [blooms, nf], [glows, nl], [skirt, nk]] as const) {
      m.count = n; m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
  refresh();

  // ---------------------------------------------------------------- back wall and scenery
  const back = new THREE.Group();
  group.add(back);
  const soilBack = new THREE.MeshStandardMaterial({ color: '#6E4A30', roughness: 0.95 });
  const stoneBack = new THREE.MeshStandardMaterial({ color: '#5E5A6E', roughness: 0.95 });
  for (let x = 0; x < W; x++) {
    const s = surface(world.seed, x);
    const stone = new THREE.Mesh(new THREE.BoxGeometry(1.001, s - 3, 0.2), stoneBack);
    stone.position.set(x + 0.5, (s - 3) / 2, -0.62);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(1.001, 3.6, 0.2), soilBack);
    soil.position.set(x + 0.5, s - 3 + 1.8 - 0.1, -0.62);
    stone.receiveShadow = soil.receiveShadow = true;
    back.add(stone, soil);
  }
  // Ground strip in front so blocks look like they sit in a diorama tray
  const tray = new THREE.Mesh(new RoundedBoxGeometry(W + 1.2, 1.2, 2.4, 3, 0.3), new THREE.MeshStandardMaterial({ color: '#4F5370', roughness: 0.6 }));
  tray.position.set(W / 2, -0.55, -0.1);
  tray.receiveShadow = true;
  group.add(tray);
  // Distant hills
  const hills = new THREE.Group();
  const hillMat = new THREE.MeshStandardMaterial({ color: '#8FD06A', roughness: 1 });
  const hillMat2 = new THREE.MeshStandardMaterial({ color: '#A7DB86', roughness: 1 });
  for (let i = 0; i < 12; i++) {
    const r = 9 + (i % 3) * 3;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), i % 2 ? hillMat : hillMat2);
    m.position.set(-10 + i * 8, 10, -22 - (i % 2) * 6);
    m.scale.y = 0.6;
    hills.add(m);
  }
  scene.add(hills);
  // Clouds
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 1, transparent: true, opacity: 0.95 });
  const clouds: THREE.Group[] = [];
  for (let i = 0; i < 7; i++) {
    const c = new THREE.Group();
    for (let j = 0; j < 4; j++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(1.1 + (j % 2) * 0.5, 16, 12), cloudMat);
      p.position.set(j * 1.3 - 2, (j % 2) * 0.5, 0);
      c.add(p);
    }
    c.position.set(i * 11, 29 + (i % 3) * 2.5, -14 - (i % 2) * 4);
    scene.add(c);
    clouds.push(c);
  }
  // Sun, moon and stars
  const sun = new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 16), new THREE.MeshBasicMaterial({ color: '#FFE680' }));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.6, 24, 16), new THREE.MeshBasicMaterial({ color: '#F4F1FF' }));
  scene.add(sun, moon);
  const starGeo = new THREE.BufferGeometry();
  const sp: number[] = [];
  for (let i = 0; i < 260; i++) sp.push(Math.random() * 140 - 40, 18 + Math.random() * 30, -30 - Math.random() * 6);
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const starMat = new THREE.PointsMaterial({ color: '#FFFFFF', size: 0.35, transparent: true, opacity: 0, depthWrite: false });
  scene.add(new THREE.Points(starGeo, starMat));
  // Fireflies at night
  const flyGeo = new THREE.BufferGeometry();
  const flyPos = new Float32Array(40 * 3);
  const flySeed = Array.from({ length: 40 }, () => [Math.random() * W, 14 + Math.random() * 10, Math.random() * 6]);
  flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
  const flyMat = new THREE.PointsMaterial({ color: '#FFF27A', size: 0.25, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  scene.add(new THREE.Points(flyGeo, flyMat));

  // ---------------------------------------------------------------- cursor
  const cursor = new THREE.Group();
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.04, 1.04, 1.04)), new THREE.LineBasicMaterial({ color: '#FFFFFF' }));
  const ghostMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.45, depthWrite: false });
  const ghost = new THREE.Mesh(boxGeo, ghostMat);
  cursor.add(edges, ghost);
  cursor.visible = false;
  group.add(cursor);

  // ---------------------------------------------------------------- particles
  interface Bit { m: THREE.Mesh; v: THREE.Vector3; spin: THREE.Vector3; life: number; max: number; puff?: boolean }
  const bits: Bit[] = [];
  const bitGeo = new RoundedBoxGeometry(0.26, 0.26, 0.26, 1, 0.05);
  const puffGeo = new THREE.SphereGeometry(0.5, 14, 10);
  const bitMats = new Map<number, THREE.MeshStandardMaterial>();
  const bitMat = (k: number) => {
    let m = bitMats.get(k);
    if (!m) { m = new THREE.MeshStandardMaterial({ color: k === B.Gem ? '#FF6FB5' : BLOCKS[k].colour, roughness: 0.5 }); bitMats.set(k, m); }
    return m;
  };

  const sky = new THREE.Color();
  const DAY = new THREE.Color('#9ED8FF'), DUSK = new THREE.Color('#F7A98B'), NIGHT = new THREE.Color('#1D2550');
  let daylight = 1;

  return {
    group,
    refresh,
    setDaylight(d) {
      daylight = d;
      if (d > 0.5) sky.copy(DUSK).lerp(DAY, (d - 0.5) * 2); else sky.copy(NIGHT).lerp(DUSK, d * 2);
      (scene.background as THREE.Color).copy(sky);
      scene.fog?.color.copy(sky);
      const hemi = scene.children.find((c) => (c as THREE.HemisphereLight).isHemisphereLight) as THREE.HemisphereLight | undefined;
      if (hemi) { hemi.intensity = 0.16 + d * 1.0; hemi.color.set(d < 0.35 ? '#7F93D6' : '#DDF1FF'); }
      stage.sun.intensity = 0.08 + d * 2.35;
      scene.environmentIntensity = 0.05 + d * 0.4;
      stage.sun.color.set(d > 0.4 ? '#FFF1D6' : '#9FB4FF');
      const night = 1 - THREE.MathUtils.smoothstep(d, 0.2, 0.55);
      starMat.opacity = night;
      flyMat.opacity = night;
      glowMat.opacity = 0.25 + night * 0.75;
      mats[B.Lamp].emissiveIntensity = 0.3 + night * 1.6;
      hillMat.color.set('#8FD06A').lerp(NIGHT, night * 0.6);
      hillMat2.color.set('#A7DB86').lerp(NIGHT, night * 0.6);
      cloudMat.opacity = 0.95 - night * 0.6;
    },
    setCursor(x, y, ok, ghostKind) {
      cursor.visible = true;
      cursor.position.set(x + 0.5, y + 0.5, 0);
      (edges.material as THREE.LineBasicMaterial).color.set(ok ? '#FFFFFF' : '#FF6B6B');
      ghost.visible = ghostKind !== null && ok;
      if (ghostKind !== null) ghostMat.color.set(BLOCKS[ghostKind].colour);
    },
    hideCursor() { cursor.visible = false; },
    setFlash(cells, on) {
      flash.cells = cells; flash.on = on;
      refresh([B.Tnt]);
    },
    burst(x, y, kind, n = 6) {
      for (let i = 0; i < n; i++) {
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
        const m = new THREE.Mesh(puffGeo, new THREE.MeshStandardMaterial({ color: i % 3 ? '#FFFFFF' : '#FFE38A', transparent: true, opacity: 0.9, roughness: 1 }));
        const a = (i / 10) * Math.PI * 2;
        m.position.set(x + 0.5 + Math.cos(a) * r * 0.3, y + 0.5 + Math.sin(a) * r * 0.3, 0.8);
        group.add(m);
        bits.push({ m, v: new THREE.Vector3(Math.cos(a) * r * 1.6, Math.sin(a) * r * 1.6 + 1, 0.5), spin: new THREE.Vector3(), life: 0.7, max: 0.7, puff: true });
      }
    },
    update(dt, t, camX) {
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
      for (const [i, c] of clouds.entries()) {
        c.position.x += dt * (0.4 + (i % 3) * 0.15);
        if (c.position.x > W + 20) c.position.x = -20;
      }
      // Sun and moon arc across the sky, following the camera
      const arc = (1 - daylight) * Math.PI;
      sun.position.set(camX + 14 - daylight * 4, 20 + daylight * 10, -28);
      sun.visible = daylight > 0.25;
      moon.position.set(camX - 12 + Math.cos(arc) * 2, 22 + (1 - daylight) * 8, -28);
      moon.visible = daylight < 0.55;
      if (flyMat.opacity > 0) {
        for (let i = 0; i < flySeed.length; i++) {
          const [fx, fy, ph] = flySeed[i];
          flyPos[i * 3] = fx + Math.sin(t * 0.6 + ph) * 1.2;
          flyPos[i * 3 + 1] = fy + Math.sin(t * 0.9 + ph * 2) * 0.8;
          flyPos[i * 3 + 2] = 1.2;
        }
        flyGeo.attributes.position.needsUpdate = true;
      }
      gems.rotation.z = 0;
    },
    dispose() {
      bitMats.forEach((m) => m.dispose());
      glowMat.map?.dispose();
    },
  };
}
