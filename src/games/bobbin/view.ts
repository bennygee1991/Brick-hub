/**
 * Draws a Bobbin level as a pop-up storybook page: the play layer in painted
 * card, with hills, trees and clouds on layers further back, so the layers
 * shift past each other as the camera follows Bobbin.
 */
import * as THREE from 'three';
import { createStage, type Stage } from '../../core/engine';
import { mat, put, rbox, sphere } from '../../hub/toy';
import { coverGroups, underground } from './covers';
import type { LevelData, Theme } from './levels';
import {
  acornModel, baddieModel, leafModel, bellModel, gongModel, bloomModel, bobbinModel, cartModel, clueProp, clueStoneModel, decoModel, doorModel, dragonCoinModel, honkington,
  itemModel, pageModel, PAL, sailModel, snailModel, spoolModel, wispModel, type BaddieModel, type BobbinModel,
} from './models';
import type { Outfit } from './outfits';
import { atticBackdrop, boatModel, clockModel, cloudBackdrop, handModel, lanternModel, npcModel, plankModel, puffGeo, PUFF_PINK, rideModel, vaneModel, villageBackdrop } from './rooftops';
import { B, isPretend, isSolid, tileAt } from './physics';
import type { Sim } from './sim';

interface Look { sky: string; grass: string; earth: string; earthDark: string; back: string; hills: [string, string, string]; fog: [number, number]; /** Moonlight in place of the sun. */ night?: boolean }
const LOOKS: Record<Theme, Look> = {
  meadow: { sky: '#7DD3FC', grass: '#86CC63', earth: '#D9774B', earthDark: '#A86B3C', back: '#7A5233', hills: ['#86CC63', '#86CC63', '#9EE6C9'], fog: [40, 110] },
  cart: { sky: '#FFC2A1', grass: '#86CC63', earth: '#D9774B', earthDark: '#A86B3C', back: '#7A5233', hills: ['#D9A066', '#86CC63', '#FFF4DC'], fog: [40, 110] },
  burrow: { sky: '#7DD3FC', grass: '#86CC63', earth: '#D9774B', earthDark: '#A86B3C', back: '#7A5233', hills: ['#86CC63', '#86CC63', '#9EE6C9'], fog: [60, 140] },
  wood: { sky: '#9EE6C9', grass: '#5DB143', earth: '#A86B3C', earthDark: '#7A5233', back: '#7A5233', hills: ['#86CC63', '#5DB143', '#9EE6C9'], fog: [30, 95] },
  dusk: { sky: '#FFC2A1', grass: '#5DB143', earth: '#A86B3C', earthDark: '#7A5233', back: '#7A5233', hills: ['#86CC63', '#5DB143', '#C9A7FF'], fog: [30, 95] },
  glade: { sky: '#FFF1A8', grass: '#86CC63', earth: '#D9774B', earthDark: '#A86B3C', back: '#7A5233', hills: ['#FFF1A8', '#86CC63', '#FFF8EC'], fog: [40, 110] },
  rooftops: { sky: '#2B2F6B', grass: '#5DB143', earth: '#D9774B', earthDark: '#B5523B', back: '#5B3FA8', hills: ['#5B3FA8', '#8B5CF6', '#C9A7FF'], fog: [30, 95], night: true },
  attic: { sky: '#2B2F6B', grass: '#D9A066', earth: '#D9A066', earthDark: '#A86B3C', back: '#7A5233', hills: ['#5B3FA8', '#8B5CF6', '#C9A7FF'], fog: [40, 110], night: true },
  cloudpeak: { sky: '#FFC2A1', grass: '#9EE6C9', earth: '#C9A7FF', earthDark: '#8B5CF6', back: '#C9A7FF', hills: ['#FFF1A8', '#FFC2A1', '#C9A7FF'], fog: [40, 110] },
  castle: { sky: '#FFC2A1', grass: '#F7A8B8', earth: '#FFF1DC', earthDark: '#D9C9A8', back: '#C9A7FF', hills: ['#FFF1A8', '#FFC2A1', '#C9A7FF'], fog: [40, 110] },
};

const DEPTH = 1.8;
const NONE = new THREE.Matrix4().makeScale(0, 0, 0);

function cardTexture(base: string, kind: 'hay' | 'earth' | 'crack' | 'roots' | 'wood' | 'stone' | 'roof' | 'brick' | 'pillow'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!;
  x.fillStyle = base; x.fillRect(0, 0, 64, 64);
  let seed = kind.length * 77;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  if (kind === 'hay' || kind === 'crack') {
    x.strokeStyle = 'rgba(160,110,30,.45)'; x.lineWidth = 2;
    for (let i = 0; i < 22; i++) { const y = r() * 64; x.beginPath(); x.moveTo(0, y); x.lineTo(64, y + (r() - 0.5) * 10); x.stroke(); }
    x.strokeStyle = 'rgba(255,240,180,.6)';
    for (let i = 0; i < 10; i++) { const y = r() * 64; x.beginPath(); x.moveTo(r() * 20, y); x.lineTo(30 + r() * 34, y + (r() - 0.5) * 8); x.stroke(); }
    x.fillStyle = 'rgba(120,70,20,.5)'; x.fillRect(0, 0, 64, 3); x.fillRect(0, 61, 64, 3);
    if (kind === 'crack') {
      x.strokeStyle = '#7A5233'; x.lineWidth = 4;
      x.beginPath(); x.moveTo(30, 0); x.lineTo(24, 18); x.lineTo(36, 30); x.lineTo(26, 46); x.lineTo(34, 64); x.stroke();
      x.lineWidth = 2; x.beginPath(); x.moveTo(36, 30); x.lineTo(48, 36); x.stroke();
    }
  } else if (kind === 'earth') {
    for (let i = 0; i < 9; i++) { x.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.08)'; x.beginPath(); x.ellipse(r() * 64, r() * 64, 4 + r() * 6, 3 + r() * 4, 0, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = 'rgba(230,220,200,.5)';
    for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(r() * 64, r() * 64, 3, 2, 0, 0, Math.PI * 2); x.fill(); }
  } else if (kind === 'roots') {
    x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(0, 0, 64, 64);
    x.strokeStyle = '#D9A066'; x.lineWidth = 4;
    for (let i = 0; i < 6; i++) { const x0 = 4 + i * 11; x.beginPath(); x.moveTo(x0, 0); x.bezierCurveTo(x0 + 8, 20, x0 - 8, 40, x0 + 3, 64); x.stroke(); }
  } else if (kind === 'wood') {
    x.strokeStyle = 'rgba(90,50,20,.35)'; x.lineWidth = 2;
    for (let i = 0; i < 5; i++) { const y = 6 + i * 12; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(20, y + 4, 40, y - 4, 64, y); x.stroke(); }
    x.fillStyle = 'rgba(60,30,10,.6)'; x.beginPath(); x.arc(10, 10, 2.5, 0, Math.PI * 2); x.arc(54, 54, 2.5, 0, Math.PI * 2); x.fill();
  } else if (kind === 'stone') {
    x.strokeStyle = 'rgba(0,0,0,.2)'; x.lineWidth = 2;
    x.strokeRect(2, 2, 28, 28); x.strokeRect(34, 2, 28, 28); x.strokeRect(18, 34, 28, 28);
  } else if (kind === 'roof') {
    // Scalloped tiles, each row half a tile along
    x.lineWidth = 2.5;
    for (let row = 3; row >= 0; row--) for (let i = -1; i < 4; i++) {
      const cx = i * 21.33 + (row % 2) * 10.67 + 10.67, y = row * 16;
      x.fillStyle = base; x.strokeStyle = 'rgba(35,50,74,.3)';
      x.beginPath(); x.moveTo(cx - 10.67, y - 2); x.lineTo(cx - 10.67, y + 8); x.arc(cx, y + 8, 10.67, Math.PI, 0, true); x.lineTo(cx + 10.67, y - 2); x.fill(); x.stroke();
      x.fillStyle = (i + row) % 3 ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.17)'; x.beginPath(); x.arc(cx, y + 7, 8, Math.PI, 0, true); x.fill();
    }
  } else if (kind === 'brick') {
    x.strokeStyle = 'rgba(255,248,236,.5)'; x.lineWidth = 3;
    for (let row = 0; row < 4; row++) for (let i = -1; i < 3; i++) { const bx = i * 32 + (row % 2) * 16; x.fillStyle = (i * 3 + row) % 4 ? 'rgba(0,0,0,.04)' : 'rgba(0,0,0,.13)'; x.fillRect(bx, row * 16, 32, 16); x.strokeRect(bx, row * 16, 32, 16); }
  } else if (kind === 'pillow') {
    const g = x.createRadialGradient(28, 24, 4, 32, 32, 44); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.6, 'rgba(255,255,255,.08)'); g.addColorStop(1, 'rgba(35,50,74,.22)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    x.strokeStyle = 'rgba(255,248,236,.8)'; x.lineWidth = 2; x.setLineDash([4, 4]); x.strokeRect(5, 5, 54, 54);
    x.fillStyle = 'rgba(35,50,74,.35)'; x.beginPath(); x.arc(32, 32, 4, 0, Math.PI * 2); x.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Painted card, shared by every level that is open (only one, except for a moment as one takes over from another). */
const texCache = new Map<string, { tex: THREE.CanvasTexture; uses: Set<object> }>();
const cardFor = (view: object) => (base: string, kind: Parameters<typeof cardTexture>[1], rough = 0.9) => {
  const k = `${base}|${kind}`;
  let c = texCache.get(k);
  if (!c) texCache.set(k, (c = { tex: cardTexture(base, kind), uses: new Set() }));
  c.uses.add(view);
  return new THREE.MeshStandardMaterial({ map: c.tex, color: '#FFFFFF', roughness: rough });
};
function letGo(view: object): void {
  for (const [k, c] of texCache) if (c.uses.delete(view) && !c.uses.size) { c.tex.dispose(); texCache.delete(k); }
}

export interface ViewOpts { outfit: Outfit; wispTrail: boolean; /** Slower to look ahead and to follow. */ calmCamera?: boolean }

export interface View {
  stage: Stage;
  bobbin: BobbinModel;
  update(dt: number, t: number): void;
  burst(x: number, y: number, n: number, colour: string, kind?: 'dot' | 'star' | 'fluff' | 'leaf', speed?: number): void;
  ringBell(): void;
  honkAway(t: number): void;
  setCalm(on: boolean): void;
  setOutfit(o: Outfit): void;
  /** Screen position of a tile point (for little pop-up numbers). */
  toScreen(x: number, y: number): { x: number; y: number };
  dispose(): void;
}

/** A calm camera is slow until Bobbin gets far from the middle: he must never run off the page. */
export const keepUp = (gap: number, slow: number): number => slow + (1 - slow) * Math.min(1, Math.max(0, Math.abs(gap) - 2) / 2);

export function createView(container: HTMLElement, sim: Sim, o: ViewOpts): View {
  const d: LevelData = sim.d;
  let calmCam = !!o.calmCamera;
  const look = LOOKS[d.theme];
  const me = {}, texMat = cardFor(me);
  const stage = createStage(container, { sky: look.sky, fov: 34, action: true, saverFps: 30 });
  const { scene, camera } = stage;
  scene.fog = new THREE.Fog(look.sky, look.fog[0], look.fog[1]);
  stage.sun.position.set(-6, 14, 10);
  if (look.night) {
    // Moonlight: cool and bright enough to be cosy, never murky
    stage.sun.color.set('#C9A7FF').lerp(new THREE.Color('#FFFFFF'), 0.55); stage.sun.intensity = 1.9;
    scene.traverse((o) => { if ((o as THREE.HemisphereLight).isHemisphereLight) { const m = o as THREE.HemisphereLight; m.color.set('#C9A7FF'); m.groundColor.set('#5B3FA8'); m.intensity = 1.35; } });
  }
  const g = d.grid;
  const level = new THREE.Group();
  scene.add(level);
  const W = (x: number) => x, Y = (y: number) => -y;

  // ---------------------------------------------------------------- tiles
  const isFront = (t: B) => isSolid(t) || isPretend(t);
  // Up on the rooftops and in the clouds, only a hidden room has a wall behind it
  const airy = ['rooftops', 'attic', 'cloudpeak', 'castle'].includes(d.theme);
  const deepAt = (x: number, y: number) => underground(g, x, y) && (!airy || d.secrets.some((s) => x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h));

  type Inst = { geo: THREE.BufferGeometry; mat: THREE.Material; list: THREE.Matrix4[]; colours?: THREE.Color[]; cast?: boolean };
  const buckets = new Map<string, Inst>();
  const add = (k: string, geo: THREE.BufferGeometry, m: THREE.Material, mx: THREE.Matrix4, col?: THREE.Color, cast = true) => {
    let b = buckets.get(k);
    if (!b) buckets.set(k, (b = { geo, mat: m, list: [], colours: col ? [] : undefined, cast }));
    b.list.push(mx);
    if (col) b.colours!.push(col);
  };
  const M = (x: number, y: number, z = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz));
  const box = new THREE.BoxGeometry(1, 1, DEPTH);
  const backBox = new THREE.BoxGeometry(1, 1, 0.3);
  const earthMat = texMat(look.earth, 'earth');
  const dirtMat = texMat(look.earthDark, 'earth');
  const hayMat = texMat(PAL.hay, 'hay');
  const woodMat = texMat(PAL.wood, 'wood', 0.7);
  const stoneMat = texMat('#B9AE9A', 'stone');
  const grassMat = mat(look.grass, 0.85);
  const grassDark = mat(new THREE.Color(look.grass).multiplyScalar(0.8).getStyle(), 0.9);
  const edgeMat = mat(look.night && d.theme !== 'attic' ? '#23324A' : '#7A5233', 0.9);
  const backMat = mat(look.back, 0.95);
  const cap = rbox(1.02, 0.34, DEPTH + 0.14, 0.12, 2);
  const lip = new THREE.SphereGeometry(0.19, 8, 6);
  const ledgeGeo = rbox(1, 0.2, 1.3, 0.06, 2);
  const cloudPuff = new THREE.SphereGeometry(0.42, 12, 8);
  // World 3's roofs, made only where a map has them
  const roofMat = () => (roofs.r ??= texMat('#C2410C', 'roof', 0.8)), slateMat = () => (roofs.s ??= texMat('#66768D', 'roof', 0.7)), brickMat = () => (roofs.b ??= texMat('#D9774B', 'brick', 0.9));
  const sky = d.theme === 'cloudpeak' || d.theme === 'castle', pillowBlock = rbox(1.06, 1.06, DEPTH + 0.1, 0.2, 1), pillows = new Map<string, THREE.Material>();
  const pillowMat = (c: string) => { let m = pillows.get(c); if (!m) pillows.set(c, (m = texMat(c, 'pillow', 0.95))); return m; };
  const roofs: { r?: THREE.Material; s?: THREE.Material; b?: THREE.Material } = {};
  const ridge = rbox(1.02, 0.16, DEPTH + 0.16, 0.06, 1);
  const gutterGeo = rbox(1.01, 0.34, DEPTH * 0.7, 0.14, 2), gutterLip = rbox(1.01, 0.1, DEPTH * 0.7 + 0.14, 0.04, 1);
  const tint = (base: number, x: number, y: number) => { const v = ((x * 73856093) ^ (y * 19349663)) & 255; return new THREE.Color().setScalar(base + (v / 255) * 0.12); };
  // Made once each, however many ponds, edges and puddles a level has
  const pondMat = new THREE.MeshStandardMaterial({ color: '#3BA7E8', roughness: 0.15, transparent: true, opacity: 0.85 });
  const edgeBox = new THREE.BoxGeometry(1.1, 1.1, 0.2);

  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const t = tileAt(g, x, y);
    const cx = W(x) + 0.5, cy = Y(y) - 0.5;
    const open = !isFront(tileAt(g, x, y - 1)) && tileAt(g, x, y - 1) !== B.Pond;
    if (t === B.Ground || t === B.Dirt) {
      const deep = t === B.Dirt || deepAt(x, y) && !open;
      add(deep ? 'dirt' : 'earth', box, deep ? dirtMat : earthMat, M(cx, cy), tint(0.86, x, y));
      if (open && y > 0) {
        add('cap', cap, grassMat, M(cx, cy + 0.38, 0.02));
        if ((x + y) % 2 === 0) add('lip', lip, grassDark, M(cx, cy + 0.27, DEPTH / 2 + 0.06, 1.3, 0.8, 0.6), undefined, false);
      }
    } else if (t === B.Roof || t === B.Slate) {
      add(t === B.Roof ? 'roof' : 'slate', box, t === B.Roof ? roofMat() : slateMat(), M(cx, cy), tint(0.88, x, y));
      if (open) add('ridge', ridge, mat(t === B.Roof ? '#D9774B' : '#94A3B8', 0.7), M(cx, cy + 0.5, 0));
    } else if (sky && t === B.Brick) {
      const c = (x * 3 + y * 5) % 4 ? '#C9A7FF' : '#9EE6C9';
      add(`pillow${c}`, pillowBlock, pillowMat(c), M(cx, cy), tint(0.9, x, y));
    } else if (t === B.Brick || t === B.Chimney) {
      add('brick', box, brickMat(), M(cx, cy), tint(0.88, x, y));
      if (open && t === B.Chimney) add('chimcap', ridge, mat('#FFF8EC', 0.7), M(cx, cy + 0.42, 0, 1.12, 1.9, 1.04));
      else if (open) add('coping', ridge, mat('#D9C9A8', 0.8), M(cx, cy + 0.48, 0));
    } else if (t === B.Sill) {
      if (sky) { add('quilt', ledgeGeo, mat(['#C9A7FF', '#9EE6C9', '#FFF1A8'][x % 3], 0.95), M(cx, cy + 0.4, 0)); continue; }
      add('sill', ledgeGeo, mat('#FFF8EC', 0.7), M(cx, cy + 0.4, 0));
      add('sillbox', rbox(0.96, 0.22, 0.3, 0.05, 1), mat('#A86B3C', 0.8), M(cx, cy + 0.24, 0.62), undefined, false);
      for (const dx of [-0.3, 0, 0.3]) add('bloom', lip, mat('#F2729B', 0.7), M(cx + dx, cy + 0.42, 0.66, 0.6, 0.6, 0.6), undefined, false);
    } else if (t === B.Gutter) { add('gutter', gutterGeo, mat('#94A3B8', 0.35), M(cx, cy + 0.3, 0)); add('gutterlip', gutterLip, mat('#CBD5E1', 0.35), M(cx, cy + 0.45, 0)); }
    else if (t === B.Hay) add('hay', box, hayMat, M(cx, cy, 0, 0.98, 0.98, 0.98), tint(0.9, x, y));
    else if (t === B.Wood) add('wood', box, woodMat, M(cx, cy, 0, 1, 1, 1), tint(0.9, x, y));
    else if (t === B.Stone) add('stone', box, stoneMat, M(cx, cy), tint(0.85, x, y));
    else if (t === B.Ledge) {
      add('ledge', ledgeGeo, mat(PAL.wood, 0.6), M(cx, cy + 0.4, 0));
    } else if (t === B.Cloud) {
      for (const [dx, dy, s] of [[-0.25, 0.3, 0.9], [0.22, 0.35, 1], [0, 0.48, 0.8]] as const) add('cloud', cloudPuff, mat('#FFFFFF', 0.95), M(cx + dx, cy + dy, 0, s * 1.1, s * 0.75, s * 1.2));
    } else if (t === B.Pond) {
      add('pond', box, pondMat, M(cx, cy - (open ? 0.08 : 0), 0, 1, open ? 0.84 : 1, 1), undefined, false);
    }
    // Back wall behind open spaces underground
    if (!isSolid(t) && deepAt(x, y)) add('back', backBox, backMat, M(cx, cy, -DEPTH / 2 - 0.1), tint(0.8, x, y), false);
    if (t === B.Puddle && d.theme !== 'rooftops') add('cap', cap, grassMat, M(cx, cy + 0.38, 0.02));
  }
  // Secret walls and covers: one drawing for each kind of wall a secret has, all fading together when it is found
  const secretMats = new Map<string, THREE.Material[]>();
  const covers = coverGroups(d);
  if (covers.length) {
    const lid = new THREE.BoxGeometry(1.001, 1.001, 0.25);
    const wall = { crackhay: () => texMat(PAL.hay, 'crack'), hay: () => texMat(PAL.hay, 'hay'), roots: () => texMat(look.earthDark, 'roots'), puddle: () => texMat(look.earth, 'earth'), lid: () => texMat(look.earth, 'earth'), lidDeep: () => texMat(look.earthDark, 'earth') };
    // Behind a brick wall the hidden part is brick, a shade paler where Bobbin can walk in; in the attic it is planks
    if (d.theme === 'rooftops') Object.assign(wall, { roots: () => texMat('#D9A066', 'brick', 0.9), lid: () => texMat('#D9774B', 'brick', 0.9), lidDeep: () => texMat('#D9774B', 'brick', 0.9), puddle: () => texMat('#C2410C', 'roof', 0.8) });
    if (d.theme === 'attic') Object.assign(wall, { roots: () => texMat('#D9A066', 'wood'), lid: () => texMat(PAL.wood, 'wood'), lidDeep: () => texMat(PAL.wood, 'wood') });
    if (sky) Object.assign(wall, { roots: () => texMat('#F2729B', 'pillow', 0.95), lid: () => texMat('#C9A7FF', 'pillow', 0.95), lidDeep: () => texMat('#C9A7FF', 'pillow', 0.95) });
    for (const c of covers) {
      const m = wall[c.kind]();
      m.transparent = !!c.secret;
      const thin = c.kind === 'lid' || c.kind === 'lidDeep';
      const im = new THREE.InstancedMesh(thin ? lid : box, m, c.cells.length);
      c.cells.forEach(([x, y], i) => im.setMatrixAt(i, M(W(x) + 0.5, Y(y) - 0.5, thin ? DEPTH / 2 - 0.1 : 0)));
      im.receiveShadow = true; im.renderOrder = 2;
      level.add(im);
      if (c.secret) secretMats.set(c.secret, [...(secretMats.get(c.secret) ?? []), m]);
    }
    const wet = covers.filter((c) => c.kind === 'puddle').flatMap((c) => c.cells);
    if (wet.length) {
      const disc = new THREE.CircleGeometry(0.62, 24); disc.rotateX(-Math.PI / 2);
      const im = new THREE.InstancedMesh(disc, new THREE.MeshStandardMaterial({ color: '#BFE6FF', roughness: 0.05, metalness: 0.2, emissive: '#3BA7E8', emissiveIntensity: 0.25 }), wet.length);
      wet.forEach(([x, y], i) => im.setMatrixAt(i, M(W(x) + 0.5, Y(y) + 0.02, 0.3, 1.2, 1, 1.9)));
      level.add(im);
    }
  }
  // Paper edge: a darker card just behind the whole play layer
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const t = tileAt(g, x, y);
    if (isSolid(t) && !(isSolid(tileAt(g, x - 1, y)) && isSolid(tileAt(g, x + 1, y)) && isSolid(tileAt(g, x, y - 1)) && isSolid(tileAt(g, x, y + 1)))) add('edge', edgeBox, edgeMat, M(W(x) + 0.5, Y(y) - 0.5, -DEPTH / 2 - 0.05), undefined, false);
  }
  for (const b of buckets.values()) {
    const im = new THREE.InstancedMesh(b.geo, b.mat, b.list.length);
    b.list.forEach((m, i) => im.setMatrixAt(i, m));
    if (b.colours) b.colours.forEach((c, i) => im.setColorAt(i, c));
    im.castShadow = !!b.cast; im.receiveShadow = true;
    level.add(im);
  }

  // ---------------------------------------------------------------- the layers behind
  const back = new THREE.Group();
  scene.add(back);
  const surface = (x: number) => { for (let y = 0; y < g.h; y++) if (isFront(tileAt(g, Math.max(0, Math.min(g.w - 1, x)), y))) return y; return g.h; };
  const hillCard = (z: number, colour: string, amp: number, base: number, seed: number) => {
    const sh = new THREE.Shape();
    const x0 = -30, x1 = g.w + 30;
    sh.moveTo(x0, -g.h - 20);
    for (let x = x0; x <= x1; x += 2) sh.lineTo(x, base + Math.sin(x * 0.07 + seed) * amp + Math.sin(x * 0.19 + seed * 2) * amp * 0.4);
    sh.lineTo(x1, -g.h - 20);
    const geo = new THREE.ShapeGeometry(sh, 2);
    const m = new THREE.Mesh(geo, mat(colour, 0.95));
    m.position.z = z;
    back.add(m);
    const edge = new THREE.Mesh(geo, mat(new THREE.Color(colour).multiplyScalar(0.75).getStyle(), 0.95));
    edge.position.set(0, 0.14, z - 0.05);
    back.add(edge);
  };
  const groundTop = -(d.theme === 'burrow' ? 6 : surface(Math.floor(d.start.x)));
  const clouded = d.theme === 'cloudpeak' || d.theme === 'castle';
  const behind = d.theme === 'rooftops' ? villageBackdrop(d, groundTop) : d.theme === 'attic' ? atticBackdrop(d) : clouded ? cloudBackdrop(d, groundTop) : null;
  if (behind) back.add(behind.group);
  else if (d.theme === 'burrow') {
    // A sky with hills at the top, and the deep warm earth below
    hillCard(-16, look.hills[2], 2, groundTop + 5, 1);
    hillCard(-9, look.hills[0], 1.5, groundTop + 2.5, 3);
    const earthBack = new THREE.Mesh(new THREE.PlaneGeometry(g.w + 80, g.h + 40), mat(look.back, 1));
    earthBack.position.set(g.w / 2, groundTop - 0.6 - (g.h + 40) / 2, -6);
    back.add(earthBack);
  } else {
    hillCard(-26, look.hills[2], 3, groundTop + 6, 1);
    hillCard(-16, look.hills[0], 2.4, groundTop + 3.5, 4);
    hillCard(-8, look.hills[1], 1.6, groundTop + 1, 7);
  }
  // Card trees on the hills
  if (!behind) for (let x = 4; x < g.w; x += 9) {
    const tr = d.theme === 'wood' || d.theme === 'dusk' ? decoModel('trunk', 9 + ((x * 7) % 5)).group : decoModel('tree', 0.9 + ((x * 7) % 5) * 0.12).group;
    const z = x % 2 ? -8.5 : -15.5;
    tr.position.set(x + ((x * 13) % 5), groundTop + (z < -10 ? 3.3 : 0.9), z);
    if (d.theme !== 'burrow' || z > -10) back.add(tr);
  }
  // Clouds and the sun
  const clouds: THREE.Group[] = [];
  if (!behind) for (let i = 0; i < Math.ceil(g.w / 14); i++) {
    const c = new THREE.Group();
    for (const [dx, dy, r] of [[0, 0, 1.2], [1.1, 0.2, 0.9], [-1.1, 0.1, 0.85], [0.3, 0.6, 0.8]] as const) put(c, sphere(r, 12, 8), mat('#FFFFFF', 0.95), dx, dy, 0, false).scale.z = 0.35;
    c.position.set(i * 14 + (i % 3) * 3, groundTop + 8 + (i % 3) * 1.6, -22 - (i % 2) * 6);
    back.add(c);
    clouds.push(c);
  }
  const sun = new THREE.Mesh(new THREE.CircleGeometry(2.4, 32), new THREE.MeshBasicMaterial({ color: d.theme === 'cart' || d.theme === 'dusk' ? '#D9A066' : '#FFF1A8' }));
  sun.position.set(g.w * 0.3, groundTop + 12, -40);
  if (!behind) back.add(sun);
  // Foreground grass tufts in front of the page
  const tuftGeo = new THREE.ConeGeometry(0.12, 0.5, 4);
  const tufts = new THREE.InstancedMesh(tuftGeo, mat(look.grass, 0.85), Math.ceil(g.w * 1.2));
  let tn = 0;
  for (let x = 0; x < g.w && tn < tufts.count; x += 0.8) {
    const sy = surface(Math.floor(x));
    if (sy >= g.h || deepAt(Math.floor(x), sy) || tileAt(g, Math.floor(x), sy) !== B.Ground) continue;
    tufts.setMatrixAt(tn++, M(x, Y(sy) + 0.15, DEPTH / 2 + 0.15 + ((x * 10) % 3) * 0.05, 1, 0.7 + ((x * 7) % 4) * 0.15, 1));
  }
  tufts.count = tn;
  level.add(tufts);

  // ---------------------------------------------------------------- things
  const bobbin = bobbinModel(o.outfit);
  scene.add(bobbin.group);
  const wisp = wispModel();
  scene.add(wisp.group);
  wisp.group.position.set(d.start.x - 1, Y(d.start.y) + 1, 0.6);
  const baddies: { m: BaddieModel; b: (typeof sim.baddies)[number] }[] = sim.baddies.map((b) => { const m = baddieModel(b.kind); scene.add(m.group); return { m, b }; });
  const platforms = sim.platforms.map((p) => {
    if (p.def.kind === 'snail') { const m = snailModel(); scene.add(m.group); return { p, group: m.group, update: (t: number) => m.update(t, p.dir) }; }
    if (p.def.kind === 'cart') { const m = p.def.look ? boatModel(p.def.look) : cartModel(); scene.add(m.group); return { p, group: m.group, update: (t: number) => m.update(t, !p.done) }; }
    if (p.def.kind === 'leaf') { const m = leafModel(p.w); scene.add(m.group); return { p, group: m.group, update: (t: number) => m.update(t, p.sink) }; }
    if (p.def.kind === 'hand') { const m = plankModel(p.w); scene.add(m); return { p, group: m, update: () => {} }; }
    const m = p.w === 2 && p.def.kind === 'sail' ? sailModel() : plankModel(p.w, '#CBD5E1'); scene.add(m); return { p, group: m, update: () => {} };
  });
  // Windmill hubs and arms for the sail platforms
  const hubs = new Map<string, { cx: number; cy: number; r: number; speed: number; arms: THREE.Group }>();
  for (const p of d.platforms) if (p.kind === 'sail') {
    const k = `${p.cx},${p.cy}`;
    if (hubs.has(k)) continue;
    const arms = new THREE.Group();
    arms.position.set(p.cx!, -p.cy!, -0.6);
    put(arms, new THREE.CylinderGeometry(0.4, 0.4, 0.5, 14), mat(PAL.woodDark, 0.6), 0, 0, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) { const h = new THREE.Group(); h.rotation.z = (p.phase ?? 0) * Math.PI * 2 + (i / 4) * Math.PI * 2; put(h, rbox(p.r!, 0.16, 0.12, 0.04, 1), mat('#FFF8EC', 0.7), p.r! / 2, 0, 0); arms.add(h); }
    const tower = put(arms, new THREE.CylinderGeometry(0.7, 1.3, 7, 10), mat('#FFF8EC', 0.7), 0, -3.6, -1.2);
    void tower;
    put(arms, new THREE.ConeGeometry(1, 1.3, 10), mat('#E5484D', 0.5), 0, 0.4, -1.2);
    scene.add(arms);
    hubs.set(k, { cx: p.cx!, cy: p.cy!, r: p.r!, speed: p.speed, arms });
  }
  // Weathervanes turn like windmills; clock hands each at their own speed
  const drop = (x: number, y: number) => { let n = 0; const cx = Math.max(0, Math.min(g.w - 1, Math.floor(x))); while (y + n < g.h && !isSolid(tileAt(g, cx, Math.floor(y + n)))) n++; return Math.max(1, Math.min(24, Math.floor(y + n) - y)); };
  for (const p of d.platforms) {
    if (p.kind === 'vane' && !hubs.has(`${p.cx},${p.cy}`)) {
      const v = vaneModel(p.r!, 0, p.look ?? 'fish', drop(p.cx!, p.cy!));
      v.group.position.set(p.cx!, -p.cy!, 0); scene.add(v.group);
      v.arms.userData.from = p.phase ?? 0;
      hubs.set(`${p.cx},${p.cy}`, { cx: p.cx!, cy: p.cy!, r: p.r!, speed: p.speed, arms: v.arms });
    }
    if (p.kind === 'hand') {
      const at = `${p.cx},${p.cy}`, big = Math.max(...d.platforms.filter((q) => q.kind === 'hand' && q.cx === p.cx && q.cy === p.cy).map((q) => q.r!));
      if (!hubs.has(at)) { const c = clockModel(big); c.position.set(p.cx!, -p.cy!, 0); scene.add(c); hubs.set(at, { cx: p.cx!, cy: p.cy!, r: big, speed: 0, arms: new THREE.Group() }); }
      const arm = handModel(p.r!, p.r === big); arm.position.set(p.cx!, -p.cy!, 0); arm.userData.from = p.phase ?? 0; scene.add(arm);
      hubs.set(`${at}#${p.r}`, { cx: p.cx!, cy: p.cy!, r: p.r!, speed: p.speed / 60, arms: arm });
    }
  }
  const rides = d.rides.map((q) => { const m = rideModel(q, drop); scene.add(m.group); return { m, boing: 0 }; });
  const lanterns = d.lanterns.map((l) => { const m = lanternModel(); m.group.position.set(l.x + 0.5, Y(l.y) - 1, 0); scene.add(m.group); return m; });
  const npcs = d.npcs.map((n) => { const m = npcModel(n.who); m.group.position.set(n.x + 0.5, Y(n.y) - 1, -0.45); scene.add(m.group); return { n, m, talk: 0 }; });
  // Bouncy clouds (pillows in the castle), each squashing by itself
  const puffCells: { x: number; y: number; t: number }[] = [];
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (tileAt(g, x, y) === B.Puff) puffCells.push({ x, y, t: 0 });
  const puffAt = new Map(puffCells.map((c) => [c.y * g.w + c.x, c]));
  const puffMesh = puffCells.length ? new THREE.InstancedMesh(d.theme === 'castle' ? rbox(1.02, 0.62, DEPTH * 0.95, 0.24, 2) : puffGeo(), d.theme === 'castle' ? mat('#FFFFFF', 0.95) : mat(PUFF_PINK, 0.95), puffCells.length) : null;
  if (puffMesh) { if (d.theme === 'castle') puffCells.forEach((c, i) => puffMesh.setColorAt(i, new THREE.Color(c.x >> 1 & 1 ? '#C9A7FF' : '#9EE6C9'))); puffMesh.castShadow = true; scene.add(puffMesh); }
  const drawPuff = (c: { x: number; y: number; t: number }, i: number) => { const k = Math.sin(c.t * 14) * c.t * 0.9; puffMesh!.setMatrixAt(i, mx4.compose(v3.set(c.x + 0.5, Y(c.y) - 0.42, 0), q.identity(), s3.set(1 + k * 0.25, 1 - k * 0.5, 1 + k * 0.25))); };
  // Cloud stairs: a star marks the step to land on, and the rest wait as faint outlines
  const stairs = d.stairs.map((st) => {
    const star = put(scene, new THREE.OctahedronGeometry(0.28), mat('#FFD84D', 0.4, '#F5A524'), st.x + st.w / 2, Y(st.y) + 0.9, 0.5, false);
    star.scale.z = 0.5;
    const clouds = st.cells.map(([x, y]) => { const c = new THREE.Mesh(puffGeo(), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.95, transparent: true, opacity: 0.18, depthWrite: false })); c.position.set(x + 0.5, Y(y) - 0.42, 0); scene.add(c); return { c, k: 0 }; });
    return { star, clouds };
  });
  const coins = sim.coins.map((c) => { const m = dragonCoinModel(c.had); m.position.set(c.x + 0.5, Y(c.y) - 0.5, 0.2); scene.add(m); return { c, m }; });
  const page = sim.page ? (() => { const m = pageModel(); m.position.set(sim.page!.x + 0.5, Y(sim.page!.y) - 0.5, 0.25); scene.add(m); return m; })() : null;
  const items = sim.items.map((it) => { const m = itemModel(it.kind); m.position.set(it.x + 0.5, Y(it.y) - 0.5, 0.2); scene.add(m); return { it, m }; });
  const spools = d.spools.map((s) => { const m = spoolModel(); m.group.position.set(s.x + 0.5, Y(s.y) - 1, -0.3); scene.add(m.group); return m; });
  const bell = d.bell ? (() => { const m = d.theme === 'castle' ? gongModel() : bellModel(); m.group.position.set(d.bell!.x + 0.5, Y(d.bell!.y) - 1, -0.3); scene.add(m.group); return m; })() : null;
  const stones = d.clues.filter((c) => c.kind === 'stone').map((c) => { const m = clueStoneModel(c.pic); m.group.position.set(c.x + 0.5, Y(c.y) - 1, -0.55); scene.add(m.group); return { c, m }; });
  for (const dr of d.doors) { const m = doorModel(dr.kind); m.position.set(dr.x, Y(dr.y) - 1, -0.2); scene.add(m); }
  for (const br of d.bridges) {
    // Posts at each end of the Counting Bridge, and a little sign
    for (const x of [br.x - 0.2, br.x + br.w + 0.2]) put(scene, rbox(0.18, 1.2, 0.18, 0.04, 1), mat(PAL.woodDark, 0.6), x, Y(br.y) + 0.4, 0.5);
  }
  const bridgePlanks: THREE.Mesh[] = [];
  for (const br of d.bridges) for (let x = br.x; x < br.x + br.w; x++) {
    const pl = put(scene, rbox(0.9, 0.22, 1.5, 0.05, 2), mat(x % 2 ? PAL.wood : '#D9A066', 0.6), x + 0.5, Y(br.y) - 0.12, 0);
    pl.visible = sim.bridgeBuilt;
    bridgePlanks.push(pl);
  }
  const deco = d.deco.map((dc) => {
    const m = dc.kind === 'honkington' ? honkington() : decoModel(dc.kind, dc.s);
    m.group.position.set(dc.x, Y(dc.y), m.group.position.z);
    scene.add(m.group);
    return { dc, m };
  });
  // Wind gusts: a soft column with leaves whirling up through it
  const gusts = d.gusts.map((q) => {
    if (q.period) {
      // A chimney that huffs, then puffs: soft smoke, lilac going to cream, for as long as it blows
      const smoke = Array.from({ length: 5 }, (_, i) => { const c = new THREE.Mesh(cloudPuff, new THREE.MeshStandardMaterial({ color: new THREE.Color('#C9A7FF').lerp(new THREE.Color('#FFF8EC'), i / 4), roughness: 1, transparent: true, depthWrite: false })); scene.add(c); return c; });
      const cap = put(scene, rbox(q.w + 0.3, 0.3, DEPTH + 0.24, 0.1, 2), mat('#FFF8EC', 0.7), q.x + q.w / 2, Y(q.y + q.h) - 0.1, 0);
      return () => {
        const p = sim.time % q.period!, on = q.on!, huff = Math.max(0, 1 - (q.period! - p) / 0.5), k = p / on;
        cap.scale.set(1 + huff * 0.18, 1 - huff * 0.4, 1 + huff * 0.1);
        smoke.forEach((c, i) => {
          const u = k * 1.5 - i * 0.12, show = u > 0 && u < 1.15;
          c.visible = show; if (!show) return;
          const r = (0.7 + u * 1.3) * Math.min(1.6, q.w * 0.75);
          c.scale.set(r, r * 0.9, r * 0.7);
          c.position.set(q.x + q.w / 2 + Math.sin(i * 2.1 + u * 3) * 0.3, Y(q.y + q.h) + u * q.h, -0.2 - i * 0.1);
          (c.material as THREE.MeshStandardMaterial).opacity = 0.75 * Math.min(1, u * 6) * Math.max(0, 1.15 - u);
        });
      };
    }
    const col = new THREE.Mesh(new THREE.PlaneGeometry(q.w, q.h), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.14, depthWrite: false }));
    col.position.set(q.x + q.w / 2, Y(q.y + q.h / 2), -0.75);
    scene.add(col);
    const n = Math.ceil(q.w * q.h * 0.9);
    const leafGeo = new THREE.SphereGeometry(0.12, 6, 4);
    const leaves = new THREE.InstancedMesh(leafGeo, mat('#86CC63', 0.7), n);
    const seeds = Array.from({ length: n }, (_, i) => [((i * 0.618) % 1), ((i * 0.377) % 1), 0.6 + ((i * 0.53) % 1) * 0.8] as const);
    scene.add(leaves);
    const curls: THREE.Mesh[] = [];
    for (let i = 0; i < Math.max(2, Math.round(q.h / 3)); i++) {
      const c = put(scene, new THREE.TorusGeometry(Math.min(0.8, q.w * 0.35), 0.03, 4, 18, Math.PI * 1.4), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.55 }), q.x + q.w / 2, 0, -0.4, false);
      curls.push(c);
    }
    const mx = new THREE.Matrix4(), qt = new THREE.Quaternion(), sc = new THREE.Vector3(1.2, 0.45, 0.7), pos = new THREE.Vector3();
    return (t: number) => {
      seeds.forEach(([a, b, sp], i) => {
        const k = (b + t * sp * 0.35) % 1;
        pos.set(q.x + 0.2 + a * (q.w - 0.4) + Math.sin(t * 3 + i) * 0.25, Y(q.y + q.h * (1 - k)), -0.3 + (i % 3) * 0.3);
        qt.setFromEuler(new THREE.Euler(0, 0, t * 4 + i));
        leaves.setMatrixAt(i, mx.compose(pos, qt, sc));
      });
      leaves.instanceMatrix.needsUpdate = true;
      curls.forEach((c, i) => { const k = (i / curls.length + t * 0.25) % 1; c.position.y = Y(q.y + q.h * (1 - k)); c.rotation.z = t * 2 + i; (c.material as THREE.MeshBasicMaterial).opacity = 0.5 * Math.sin(k * Math.PI); });
    };
  });
  const honk = deco.find((x) => x.dc.kind === 'honkington' || x.dc.kind === 'balloon')?.m as ReturnType<typeof honkington> | undefined;
  // In the parade the goslings and the lanterns each have a little boat
  const parade = d.platforms.find((p) => p.kind === 'cart')?.look;
  const small = (parent: THREE.Object3D, y: number) => { const b = boatModel(parade === 'leaf' ? 'leaf' : 'little'); b.group.scale.set(0.45, 0.6, 0.6); b.group.position.set(-0.68, y, 0.35); parent.add(b.group); return b; };
  const fleet = parade ? [...lanterns.map((l) => small(l.group, 0.02)), ...baddies.filter((b) => b.b.kind === 'nightgosling').map((b) => small(b.m.group, 0.08))] : [];

  const props = d.clues.map((c) => {
    const p = c.kind === 'birds' || c.kind === 'rabbit' || c.kind === 'chimes' || c.kind === 'wobble' ? clueProp(c.kind) : null;
    if (p) { p.group.position.set(c.x + 0.5, Y(c.y) - 1, -0.2); scene.add(p.group); }
    return { c, p };
  }).filter((x) => x.p);
  // A shimmering coin in the puddle that isn't really above it
  const reflections = d.clues.filter((c) => c.kind === 'reflection').map((c) => {
    const m = dragonCoinModel();
    m.scale.set(0.5, -0.35, 0.5);
    m.position.set(c.x + 0.5, Y(c.y) + 0.05, 0.5);
    m.traverse((x) => { const me = x as THREE.Mesh; if (me.material) { me.material = (me.material as THREE.Material).clone(); (me.material as THREE.MeshStandardMaterial).transparent = true; (me.material as THREE.MeshStandardMaterial).opacity = 0.55; } });
    scene.add(m);
    return m;
  });
  const blooms: { m: ReturnType<typeof bloomModel>; i: number }[] = [];
  const acorns: THREE.Group[] = [];

  // Buttons: one instanced mesh, each a little sewing button
  const bc = document.createElement('canvas');
  bc.width = bc.height = 64;
  const bx = bc.getContext('2d')!;
  bx.fillStyle = '#FFFFFF'; bx.beginPath(); bx.arc(32, 32, 30, 0, Math.PI * 2); bx.fill();
  bx.strokeStyle = 'rgba(0,0,0,.18)'; bx.lineWidth = 4; bx.beginPath(); bx.arc(32, 32, 24, 0, Math.PI * 2); bx.stroke();
  bx.fillStyle = 'rgba(0,0,0,.45)'; for (const [hx, hy] of [[24, 24], [40, 24], [24, 40], [40, 40]]) { bx.beginPath(); bx.arc(hx, hy, 4.5, 0, Math.PI * 2); bx.fill(); }
  const btex = new THREE.CanvasTexture(bc);
  btex.colorSpace = THREE.SRGBColorSpace;
  const btnGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.07, 20);
  btnGeo.rotateX(Math.PI / 2);
  const capMat = new THREE.MeshStandardMaterial({ map: btex, roughness: 0.35 });
  const sideMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.35 });
  const buttons = new THREE.InstancedMesh(btnGeo, [sideMat, capMat, capMat], sim.buttons.length);
  const BTN_COLOURS = ['#E5484D', '#2EC4B6', '#FFD84D', '#8B5CF6', '#D9774B', '#3BA7E8', '#7BC74D', '#F2729B'].map((c) => new THREE.Color(c));
  sim.buttons.forEach((b, i) => { if (!b.ghost) buttons.setColorAt(i, BTN_COLOURS[i % BTN_COLOURS.length]); });
  // Ones collected before: pale ghosts
  const ghostMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', map: btex, roughness: 0.6, transparent: true, opacity: 0.4 });
  const ghosts = new THREE.InstancedMesh(btnGeo, ghostMat, sim.buttons.length);
  ghosts.visible = sim.buttons.some((b) => b.ghost);
  scene.add(ghosts);
  buttons.castShadow = true;
  scene.add(buttons);
  const btnPop = new Float32Array(sim.buttons.length);

  // Wisp's dotted trail to the nearest Dragon Coin
  const trail = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 6, 5), new THREE.MeshBasicMaterial({ color: '#FFF1A8', transparent: true, opacity: 0.8 }), 14);
  trail.visible = o.wispTrail;
  scene.add(trail);

  // ---------------------------------------------------------------- particles
  interface P { x: number; y: number; z: number; vx: number; vy: number; life: number; max: number; size: number; kind: string }
  const PMAX = 220;
  const parts: P[] = [];
  const pmesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), PMAX);
  pmesh.count = 0;
  pmesh.frustumCulled = false;
  scene.add(pmesh);
  const pcol: THREE.Color[] = [];
  const burst: View['burst'] = (x, y, n, colour, kind = 'dot', speed = 4) => {
    for (let i = 0; i < n && parts.length < PMAX; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.6);
      parts.push({ x, y: -y, z: 0.6 + Math.random() * 0.4, vx: Math.cos(a) * v, vy: Math.sin(a) * v + (kind === 'fluff' ? 1 : 2), life: kind === 'fluff' ? 2 : 0.8, max: kind === 'fluff' ? 2 : 0.8, size: kind === 'star' ? 0.11 : kind === 'fluff' ? 0.07 : 0.06, kind });
      pcol.push(new THREE.Color(colour));
    }
  };

  // ---------------------------------------------------------------- camera
  const cam = { x: d.start.x, y: Y(d.start.y), look: 0 };
  const DIST = 16.5;
  const halfH = Math.tan(THREE.MathUtils.degToRad(17)) * DIST;
  const mx4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();

  const update = (dt: number, t: number) => {
    const h = sim.hero;
    const hx = h.x + h.w / 2, hy = h.y + h.h;
    // Bobbin
    bobbin.group.position.set(hx, Y(hy), 0.15);
    bobbin.update(dt, t, {
      speed: Math.min(1, Math.abs(h.vx) / 7), air: !h.onGround, vy: h.vy, glide: h.gliding && h.bubble <= 0, scamper: h.scampering, facing: h.facing,
      hang: !!h.ride && d.rides[h.ride.i].kind === 'line', tumble: sim.tumbleT > 0 ? 1 - sim.tumbleT / 0.9 : 0, flash: sim.invuln > 0, bubble: h.bubble > 0,
    });
    bobbin.group.visible = sim.tumbleT <= 0.45 || Math.floor(t * 12) % 2 === 0 ? bobbin.group.visible : false;
    // Wisp floats behind Bobbin's shoulder and glows near secrets
    const near = sim.secretNear();
    const wx = hx - h.facing * 0.8, wy = Y(h.y) + 0.5 + Math.sin(t * 2.5) * 0.15;
    wisp.group.position.x += (wx - wisp.group.position.x) * Math.min(1, dt * 4);
    wisp.group.position.y += (wy - wisp.group.position.y) * Math.min(1, dt * 4);
    wisp.update(dt, t, near * (sim.prof.clues === 'strong' ? 1 : 0.7));
    if (o.wispTrail) {
      const c = sim.nextCoin();
      trail.visible = !!c;
      if (c) {
        const ax = wisp.group.position.x, ay = wisp.group.position.y, tx = c.x + 0.5, ty = Y(c.y) - 0.5;
        const n = Math.min(14, Math.max(2, Math.floor(Math.hypot(tx - ax, ty - ay) / 0.8)));
        for (let i = 0; i < 14; i++) {
          const k = (i + ((t * 1.5) % 1)) / n;
          mx4.compose(v3.set(ax + (tx - ax) * k, ay + (ty - ay) * k, 0.4), q.identity(), s3.setScalar(i < n && k < 1 ? 1 : 0));
          trail.setMatrixAt(i, mx4);
        }
        trail.instanceMatrix.needsUpdate = true;
      }
    }
    // Baddies
    for (const { m, b } of baddies) { m.group.position.set(b.x + b.w / 2, Y(b.y + b.h), 0.1); m.update(dt, t, b); }
    // Platforms
    for (const pl of platforms) { pl.group.position.set(pl.p.x, Y(pl.p.y), 0); pl.update(t); }
    for (const gu of gusts) gu(t);
    for (const hb of hubs.values()) hb.arms.rotation.z = -(sim.time * hb.speed + (hb.arms.userData.from ?? 0)) * Math.PI * 2;
    behind?.update(t);
    fleet.forEach((b, i) => b.update(t + i, false));
    for (const e of sim.events) {
      if (e.t === 'sock') { const n = rides.reduce((b, _, i) => (Math.hypot(d.rides[i].x - hx, d.rides[i].y - h.y) < Math.hypot(d.rides[b].x - hx, d.rides[b].y - h.y) ? i : b), 0); rides[n].boing = 1; }
      if (e.t === 'puff') { const c = puffAt.get(e.y * g.w + e.x); if (c) c.t = 1; }
      if (e.t === 'npc') npcs[e.i].talk = 3;
    }
    rides.forEach((rd) => { rd.boing = Math.max(0, rd.boing - dt * 2); rd.m.update(t, rd.boing); });
    lanterns.forEach((m, i) => m.update(t, sim.lit[i], dt));
    npcs.forEach((n) => { n.talk = Math.max(0, n.talk - dt); n.m.update(t, n.talk > 0); });
    if (puffMesh) { let moved = t === 0; puffCells.forEach((c, i) => { if (c.t > 0 || t === 0) { c.t = Math.max(0, c.t - dt * 1.8); drawPuff(c, i); moved = true; } }); if (moved) puffMesh.instanceMatrix.needsUpdate = true; }
    stairs.forEach((st, i) => {
      const got = sim.stairs[i];
      st.star.visible = !got.on; st.star.rotation.y = t * 2; st.star.position.y += Math.sin(t * 3) * 0.002;
      st.clouds.forEach((c, n) => { if (n < got.n && c.k < 1) { c.k = Math.min(1, c.k + dt * 4); const m = c.c.material as THREE.MeshStandardMaterial; m.opacity = 0.18 + c.k * 0.82; m.transparent = c.k < 1; m.depthWrite = c.k > 0.5; c.c.scale.setScalar(1 + Math.sin(c.k * Math.PI) * 0.3); c.c.castShadow = true; } });
    });
    // Coins, page, items
    for (const { c, m } of coins) { m.visible = !c.taken; m.rotation.y = t * 2.2; m.position.y = Y(c.y) - 0.5 + Math.sin(t * 2 + c.x) * 0.08; }
    if (page && sim.page) {
      page.visible = !sim.page.taken && !sim.page.hidden;
      page.rotation.y = Math.sin(t * 1.5) * 0.4;
      page.position.y = Y(sim.page.y) - 0.5 + Math.sin(t * 2) * 0.1;
    }
    for (const { it, m } of items) { m.visible = !it.taken; m.position.y = Y(it.y) - 0.5 + Math.sin(t * 3 + it.x) * 0.08; m.rotation.y = t; }
    spools.forEach((s, i) => { s.set(i === sim.spool); s.update(t); });
    bell?.update(dt);
    stones.forEach(({ c, m }) => m.update(t, Math.abs(c.x + 0.5 - hx) < 1.2 && Math.abs(c.y + 1 - hy) < 1.3));
    for (const { c, p } of props) p!.update(t, Math.max(0, 1 - Math.hypot(c.x - hx, c.y - hy) / 7), dt);
    reflections.forEach((m) => { m.rotation.y = t * 2; });
    for (const dc of deco) dc.m.update?.(t);
    // Secrets fade open once found
    for (const s of d.secrets) {
      const ms = secretMats.get(s.id);
      if (!ms) continue;
      const target = sim.revealed(s) ? 0.22 : 1;
      for (const m of ms) { const mm = m as THREE.MeshStandardMaterial; mm.opacity += (target - mm.opacity) * Math.min(1, dt * 4); mm.depthWrite = mm.opacity > 0.9; }
    }
    // Bridge planks
    bridgePlanks.forEach((p, i) => { if (sim.bridgeBuilt && !p.visible) { p.visible = true; p.scale.setScalar(0.01); p.userData.t = i * 0.08; } if (p.visible && p.scale.x < 1) { p.userData.t -= dt; if (p.userData.t < 0) p.scale.setScalar(Math.min(1, p.scale.x + dt * 5)); } });
    // Blooms and acorns
    while (blooms.length < sim.blooms.length) { const i = blooms.length; const m = bloomModel(); m.group.position.set(sim.blooms[i].x, Y(sim.blooms[i].y) - 1, 0); scene.add(m.group); blooms.push({ m, i }); }
    blooms.forEach(({ m, i }) => m.update(t, sim.blooms[i].squash));
    while (acorns.length < sim.acorns.length) { const a = acornModel(); scene.add(a); acorns.push(a); }
    acorns.forEach((a, i) => { const s = sim.acorns[i]; a.visible = !!s; if (s) { a.position.set(s.x + 0.15, Y(s.y) - 0.15, 0.2); a.rotation.z = s.t * 6; } });
    // Buttons spin; collected ones pop up and vanish
    sim.buttons.forEach((b, i) => {
      if (b.taken && btnPop[i] < 1) btnPop[i] = Math.min(1, btnPop[i] + dt * 4);
      const pop = btnPop[i];
      const sc = b.taken ? Math.max(0, 1 - pop) * 1.4 : 1;
      q.setFromAxisAngle(v3.set(0, 1, 0), t * 2.5 + i * 0.5);
      mx4.compose(v3.set(b.x + 0.5, Y(b.y) - 0.5 + pop * 0.8 + Math.sin(t * 3 + i) * 0.04, 0.2), q, s3.setScalar(sc));
      (b.ghost ? ghosts : buttons).setMatrixAt(i, mx4);
      if (ghosts.visible) (b.ghost ? buttons : ghosts).setMatrixAt(i, NONE);
    });
    buttons.instanceMatrix.needsUpdate = true;
    if (ghosts.visible) ghosts.instanceMatrix.needsUpdate = true;
    // Particles
    let n = 0;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); pcol.splice(i, 1); continue; }
      p.vy -= (p.kind === 'fluff' ? 0.6 : 9) * dt;
      p.x += p.vx * dt * (p.kind === 'fluff' ? 0.4 : 1); p.y += p.vy * dt;
    }
    parts.forEach((p, i) => {
      const k = p.life / p.max;
      mx4.compose(v3.set(p.x, p.y, p.z), q.setFromAxisAngle(v3.set(0, 0, 1), p.life * 6), s3.setScalar(p.size * (0.4 + k)));
      mx4.setPosition(p.x, p.y, p.z);
      pmesh.setMatrixAt(n, mx4);
      pmesh.setColorAt(n, pcol[i]);
      n++;
    });
    pmesh.count = n;
    pmesh.instanceMatrix.needsUpdate = true;
    if (pmesh.instanceColor) pmesh.instanceColor.needsUpdate = true;
    // Clouds drift
    clouds.forEach((c, i) => { c.position.x += dt * (0.2 + (i % 3) * 0.1); if (c.position.x > g.w + 20) c.position.x = -20; });
    // Camera: follow Bobbin with a little look-ahead, stay inside the page
    const aspect = camera.aspect;
    const halfW = halfH * aspect;
    const slow = calmCam ? 0.5 : 1;
    cam.look += (h.facing * 2.2 * slow - cam.look) * Math.min(1, dt * 2 * slow);
    let tx = hx + cam.look, ty = Y(h.y) + 1.2;
    if (sim.cart) tx = sim.cart.x + 1.5 + halfW * 0.35;
    tx = Math.max(halfW - 0.5, Math.min(g.w - halfW + 0.5, tx));
    ty = Math.min(halfH - 0.8, Math.max(-g.h + halfH - 0.3, ty));
    cam.x += (tx - cam.x) * Math.min(1, dt * 5 * keepUp(tx - cam.x, slow));
    cam.y += (ty - cam.y) * Math.min(1, dt * 3.5 * keepUp(ty - cam.y, slow));
    camera.position.set(cam.x, cam.y + 1.4, DIST);
    camera.lookAt(cam.x, cam.y, 0);
    stage.sun.position.set(cam.x - 6, cam.y + 14, 10);
    stage.sun.target.position.set(cam.x, cam.y, 0);
    stage.sun.target.updateMatrixWorld();
    back.position.x = cam.x * 0.25;
    sun.position.x = cam.x * 0.75 + g.w * 0.1;
  };
  cam.x = Math.max(d.start.x, 10);
  update(0, 0);

  return {
    stage, bobbin, update, burst,
    ringBell() { bell?.ring(); },
    setCalm(on) { calmCam = on; },
    honkAway(t) { if (honk) honk.flyAway = t; },
    setOutfit(x) { bobbin.setOutfit(x); },
    toScreen(x, y) {
      const v = new THREE.Vector3(x, -y, 0).project(camera);
      const r = stage.renderer.domElement.getBoundingClientRect();
      return { x: (v.x * 0.5 + 0.5) * r.width, y: (-v.y * 0.5 + 0.5) * r.height };
    },
    dispose() { stage.dispose(); letGo(me); },
  };
}
