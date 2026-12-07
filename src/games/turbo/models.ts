/**
 * Turbo Town models: shiny toy cars built from the garage parts, with the
 * driver waving from the window, the rival racers, Chief Hattie Hound and
 * the Sticky Paws raccoons. Cars face +z.
 */
import * as THREE from 'three';
import { buildAvatar } from '../../core/avatar3d';
import type { AnimalId } from '../../core/types';
import { cone, cyl, mat, put, rbox, sphere } from '../../hub/toy';
import type { CarConfig, Sticker } from './car';

export type Character = 'zebra' | 'toad' | 'rhino' | 'raccoon' | 'hattie';
export type Driver = { animal: AnimalId; colour: string } | { character: Character };

const glass = new THREE.MeshPhysicalMaterial({ color: '#9ED7F5', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.38, clearcoat: 1 });
const paneGlass = glass.clone(); paneGlass.side = THREE.DoubleSide; paneGlass.opacity = 0.32;
const paintCache = new Map<string, THREE.MeshPhysicalMaterial>();
export function paint(colour: string): THREE.MeshPhysicalMaterial {
  let m = paintCache.get(colour);
  if (!m) { m = new THREE.MeshPhysicalMaterial({ color: colour, roughness: 0.28, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12 }); paintCache.set(colour, m); }
  return m;
}

// ---------------------------------------------------------------- characters

function eyes(head: THREE.Object3D, y: number, z: number, gap = 0.16, r = 0.075) {
  for (const s of [-1, 1]) {
    put(head, sphere(r, 12, 10), mat('#FBFBF8', 0.3), gap * s, y, z, false);
    put(head, sphere(r * 0.55, 10, 8), mat('#1B1B24', 0.2), gap * s, y, z + r * 0.6, false);
  }
}

/** A round character head on a little body, about 1 unit tall. */
export function character(kind: Character): THREE.Group {
  const g = new THREE.Group();
  const col = { zebra: '#F4F1E8', toad: '#7BB661', rhino: '#9AA3AF', raccoon: '#9AA3AF', hattie: '#C48A52' }[kind];
  put(g, sphere(0.3, 18, 14), mat(kind === 'hattie' ? '#1F3A8A' : col, 0.5), 0, 0.3, 0).scale.set(1, 1.1, 0.9);
  const head = new THREE.Group();
  head.position.y = 0.82;
  g.add(head);
  put(head, sphere(0.38, 28, 20), mat(col, 0.5), 0, 0, 0);
  if (kind === 'zebra') {
    for (const s of [-1, 1]) put(head, sphere(0.1, 10, 8), mat(col, 0.5), 0.16 * s, 0.42, 0).scale.set(0.8, 2.2, 0.6);
    for (const x of [-0.22, -0.08, 0.08, 0.22]) put(head, new THREE.TorusGeometry(0.37, 0.025, 6, 20, Math.PI * 0.55), mat('#1B1B24', 0.4), x, 0.02, 0).rotation.set(0, Math.PI / 2, Math.PI * 0.45);
    put(head, sphere(0.07, 10, 8), mat('#1B1B24'), 0, -0.08, 0.36).scale.set(1.3, 0.8, 0.8);
    eyes(head, 0.06, 0.3);
  } else if (kind === 'toad') {
    put(head, sphere(0.24, 16, 12), mat('#A6D18A', 0.5), 0, -0.12, 0.22).scale.set(1.3, 0.75, 0.8);
    for (const s of [-1, 1]) put(head, sphere(0.03, 6, 6), mat('#1B1B24'), 0.07 * s, -0.08, 0.41, false);
    for (const s of [-1, 1]) put(head, sphere(0.12, 12, 10), mat(col, 0.5), 0.17 * s, 0.3, 0.12);
    eyes(head, 0.33, 0.21, 0.17, 0.08);
  } else if (kind === 'rhino') {
    put(head, sphere(0.22, 14, 12), mat('#B8C0CA', 0.5), 0, -0.12, 0.24).scale.set(1.2, 0.8, 0.9);
    put(head, cone(0.09, 0.3, 12), mat('#FBFBF8', 0.4), 0, 0.06, 0.42).rotation.x = 0.5;
    for (const s of [-1, 1]) put(head, sphere(0.09, 10, 8), mat(col, 0.5), 0.26 * s, 0.32, 0).scale.set(0.8, 1.4, 0.6);
    eyes(head, 0.08, 0.3, 0.17);
  } else if (kind === 'raccoon') {
    for (const s of [-1, 1]) put(head, sphere(0.13, 12, 10), mat(col, 0.5), 0.27 * s, 0.3, -0.02).scale.set(1, 1, 0.5);
    put(head, sphere(0.3, 18, 10), mat('#2B2F45', 0.5), 0, 0.06, 0.12).scale.set(1.25, 0.32, 0.9);
    put(head, sphere(0.06, 10, 8), mat('#1B1B24'), 0, -0.1, 0.37);
    eyes(head, 0.06, 0.3, 0.15);
    // Stripy tail
    for (let i = 0; i < 4; i++) put(g, sphere(0.1, 10, 8), mat(i % 2 ? '#2B2F45' : col, 0.5), 0, 0.25 + i * 0.06, -0.3 - i * 0.12);
  } else {
    for (const s of [-1, 1]) put(head, sphere(0.14, 12, 10), mat('#7A5230', 0.5), 0.36 * s, -0.05, 0).scale.set(0.6, 1.5, 0.8);
    put(head, sphere(0.065, 10, 8), mat('#1B1B24'), 0, -0.1, 0.37).scale.set(1.3, 0.9, 0.8);
    eyes(head, 0.06, 0.3);
    put(head, cyl(0.36, 0.38, 0.14, 20), mat('#1F3A8A', 0.4), 0, 0.3, 0);
    put(head, cyl(0.42, 0.42, 0.04, 20), mat('#141C33', 0.4), 0, 0.22, 0.05);
    put(head, sphere(0.06, 10, 8), mat('#FFC93C', 0.3), 0, 0.33, 0.35).scale.set(1, 1, 0.4);
  }
  g.userData.head = head;
  return g;
}

// ---------------------------------------------------------------- stickers

function stickerCanvas(_sticker: Sticker, number: number, colour: string): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!;
  x.fillStyle = '#FBFBF8'; x.beginPath(); x.arc(64, 64, 60, 0, Math.PI * 2); x.fill();
  x.lineWidth = 8; x.strokeStyle = colour === '#FBFBF8' ? '#1F2430' : colour; x.stroke();
  x.fillStyle = '#1F2430';
  x.font = '700 68px Fredoka, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(String(number), 64, 70);
  return c;
}

function stickerShape(s: Sticker): THREE.Shape | null {
  const sh = new THREE.Shape();
  switch (s) {
    case 'star': for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.16 : 0.36, a = (i / 10) * Math.PI * 2 + Math.PI / 2; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return sh;
    case 'heart': sh.moveTo(0, -0.3); sh.bezierCurveTo(-0.45, 0, -0.3, 0.38, 0, 0.16); sh.bezierCurveTo(0.3, 0.38, 0.45, 0, 0, -0.3); return sh;
    case 'bolt': sh.moveTo(0.08, 0.4); sh.lineTo(-0.22, -0.02); sh.lineTo(-0.02, -0.02); sh.lineTo(-0.1, -0.4); sh.lineTo(0.22, 0.06); sh.lineTo(0.02, 0.06); sh.closePath(); return sh;
    case 'flame': sh.moveTo(-0.4, -0.15); sh.quadraticCurveTo(-0.1, 0.05, 0.1, -0.02); sh.quadraticCurveTo(0.25, 0.25, 0.42, 0.1); sh.quadraticCurveTo(0.3, -0.12, 0.42, -0.25); sh.quadraticCurveTo(0, -0.18, -0.4, -0.15); return sh;
    case 'paw': sh.absarc(0, -0.08, 0.2, 0, Math.PI * 2, false); return sh;
    case 'flower': for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2, r = 0.22 + Math.abs(Math.sin(a * 2.5)) * 0.14; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(r, 0); } return sh;
    default: return null;
  }
}
const STICKER_COLOUR: Record<Sticker, string> = { none: '#fff', star: '#FFC93C', flame: '#FF8A3D', bolt: '#FFC93C', heart: '#F2729B', paw: '#1F2430', flower: '#F2729B' };

function addSticker(parent: THREE.Object3D, s: Sticker, colour: string, x: number, y: number, z: number, side: 1 | -1, scale = 1) {
  const sh = stickerShape(s);
  if (!sh) return;
  const c = STICKER_COLOUR[s] === colour ? '#FBFBF8' : STICKER_COLOUR[s];
  const m = put(parent, new THREE.ShapeGeometry(sh, 6), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }), x, y, z, false);
  m.rotation.y = side * Math.PI / 2;
  m.scale.setScalar(scale);
  if (s === 'paw') for (const [px, py] of [[-0.2, 0.18], [-0.07, 0.27], [0.07, 0.27], [0.2, 0.18]]) {
    const toe = put(parent, new THREE.CircleGeometry(0.08, 12), m.material as THREE.Material, x, y + py * scale, z + px * scale * -side, false);
    toe.rotation.y = side * Math.PI / 2;
  }
}

// ---------------------------------------------------------------- the car

export interface CarModel {
  group: THREE.Group;
  /** Tilts and bobs with the driving. */
  body: THREE.Group;
  wheels: THREE.Object3D[];
  steer: THREE.Object3D[];
  flames: THREE.Object3D[];
  driver: THREE.Object3D;
  /** Police light on the roof (Cop Chase). */
  siren: THREE.Group;
  update(dt: number, speed: number, steer: number, nitro: boolean, t: number, lean?: number): void;
}

// Sizes per body. len/wid: footprint; h: height of the lower body; ride: gap
// under it; wr/ww: wheel radius and width; cabin: [width, height, length,
// centre z]; nose/tail: how much the bonnet and boot drop at the ends.
const DIMS = {
  racer: { len: 3.3, wid: 1.8, h: 0.62, ride: 0.24, wr: 0.38, ww: 0.36, cabin: [1.35, 0.5, 1.45, -0.25], nose: 0.22, tail: 0.08, wb: 0.68 },
  buggy: { len: 2.8, wid: 1.4, h: 0.5, ride: 0.5, wr: 0.56, ww: 0.48, cabin: [1.4, 0.72, 1.2, -0.15], nose: 0.2, tail: 0.1, wb: 0.62 },
  muscle: { len: 3.5, wid: 1.92, h: 0.7, ride: 0.3, wr: 0.45, ww: 0.42, cabin: [1.5, 0.55, 1.4, -0.35], nose: 0.08, tail: 0.04, wb: 0.72 },
} as const;
const BEV = 0.07;

/** Extrudes a side profile (shape x = forward, y = up) across the car's width, centred on x = 0. */
function sideExtrude(sh: THREE.Shape, width: number, bevel = BEV): THREE.BufferGeometry {
  const geo = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.01, width - bevel * 2), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 });
  geo.translate(0, 0, -(width - bevel * 2) / 2);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

/** A round tyre with a soft shoulder, axle along x. */
function tyreGeo(r: number, w: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const s = Math.min(0.12, w * 0.3);
  pts.push(new THREE.Vector2(r * 0.6, -w / 2));
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2); pts.push(new THREE.Vector2(r - s + Math.cos(a) * s, -w / 2 + s + Math.sin(a) * s)); }
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); pts.push(new THREE.Vector2(r - s + Math.cos(a) * s, w / 2 - s + Math.sin(a) * s)); }
  pts.push(new THREE.Vector2(r * 0.6, w / 2));
  const g = new THREE.LatheGeometry(pts, 28);
  g.rotateZ(Math.PI / 2);
  return g;
}

export function buildCar(cfg: CarConfig, driver: Driver): CarModel {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const d = DIMS[cfg.body];
  const p = paint(cfg.colour);
  const dark = mat('#2A2F3D', 0.55);
  const trim = mat('#1F2430', 0.4);
  const chrome = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.15, metalness: 0.9 });
  const L = d.len, y0 = d.ride, H = d.h, top = y0 + H;
  const zf = L / 2 - d.wb, zr = -L / 2 + d.wb; // wheel centres
  // The buggy's big wheels stand outside its body; the others sit in arches
  const open = cfg.body === 'buggy';
  const archY = Math.max(y0, d.wr);
  const ra = Math.min(d.wr + 0.1, top - archY - 0.06); // wheel arch radius
  const baseY = y0 + H / 2;

  // ---- lower body: side profile with wheel arches, bonnet and boot
  const lo = new THREE.Shape();
  lo.moveTo(-L / 2 + 0.08, y0);
  if (!open) {
  lo.lineTo(zr - ra, y0);
  lo.lineTo(zr - ra, archY);
  lo.absarc(zr, archY, ra, Math.PI, 0, true);
  lo.lineTo(zr + ra, y0);
  lo.lineTo(zf - ra, y0);
  lo.lineTo(zf - ra, archY);
  lo.absarc(zf, archY, ra, Math.PI, 0, true);
  lo.lineTo(zf + ra, y0);
  }
  lo.lineTo(L / 2 - 0.1, y0);
  lo.quadraticCurveTo(L / 2, y0, L / 2, y0 + 0.18);
  lo.lineTo(L / 2, top - d.nose - 0.08);
  lo.quadraticCurveTo(L / 2, top - d.nose, L / 2 - 0.25, top - d.nose * 0.6);
  lo.lineTo(d.cabin[3] + d.cabin[2] / 2 + 0.3, top);
  lo.lineTo(-L / 2 + 0.3, top);
  lo.quadraticCurveTo(-L / 2, top - d.tail * 0.3, -L / 2, top - d.tail - 0.12);
  lo.lineTo(-L / 2, y0 + 0.12);
  lo.quadraticCurveTo(-L / 2, y0, -L / 2 + 0.08, y0);
  put(body, sideExtrude(lo, d.wid), p, 0, 0, 0);

  // Bumpers, sills and a dark under-tray
  put(body, rbox(d.wid + 0.06, 0.2, 0.22, 0.08), trim, 0, y0 + 0.12, L / 2 + 0.02);
  put(body, rbox(d.wid + 0.06, 0.2, 0.22, 0.08), trim, 0, y0 + 0.12, -L / 2 - 0.02);
  if (!open) for (const s of [-1, 1]) put(body, rbox(0.08, 0.1, zf - zr - ra * 2 - 0.05, 0.03), trim, (d.wid / 2 + 0.03) * s, y0 + 0.08, (zf + zr) / 2, false);
  else for (const s of [-1, 1]) for (const z of [zf, zr]) {
    // Mudguards over the outside wheels, on little arms
    const guard = new THREE.Mesh(new THREE.TorusGeometry(d.wr + 0.08, 0.06, 6, 14, Math.PI * 0.75), p);
    guard.scale.set(1, 1, (d.ww + 0.1) / 0.12);
    guard.rotation.set(0, Math.PI / 2, Math.PI * 0.125);
    guard.position.set((d.wid / 2 + d.ww / 2 + 0.02) * s, d.wr, z);
    guard.castShadow = true;
    body.add(guard);
    put(body, rbox(d.ww * 0.6, 0.06, 0.2, 0.02), trim, (d.wid / 2 + d.ww * 0.3) * s, top - 0.15, z, false);
  }
  put(body, rbox(d.wid - 0.2, 0.08, L - 0.3, 0.03), dark, 0, y0 + 0.04, 0, false);
  if (cfg.body === 'muscle') {
    put(body, rbox(0.62, 0.16, 0.95, 0.07), p, 0, top + 0.07, L * 0.24);
    put(body, rbox(0.46, 0.06, 0.2, 0.03), trim, 0, top + 0.15, L * 0.24 + 0.4);
    for (const s of [-1, 1]) put(body, rbox(0.16, 0.01, L * 0.95, 0.005), mat('#FBFBF8', 0.3), 0.22 * s, top + BEV + 0.002, 0, false);
  }
  if (cfg.body === 'buggy') {
    // Chunky bash plate and side pods
    put(body, rbox(1.1, 0.12, 0.5, 0.05), chrome, 0, y0 + 0.02, L / 2 - 0.05).rotation.x = -0.35;
  }

  // ---- cabin: painted roof and pillars over glass all round
  const [cw, ch, cl, cz] = d.cabin;
  const yb = top - 0.02;
  const rz = cz - cl / 2, fz = cz + cl / 2;
  const rake = cfg.body === 'racer' ? 0.55 : 0.42;
  if (cfg.body !== 'buggy') {
    // Roof on pillars, so you can see the driver through the glass
    const roofR = rz + 0.18, roofF = fz - rake;
    put(body, rbox(cw, 0.09, roofF - roofR + 0.1, 0.04), p, 0, yb + ch - 0.02, (roofR + roofF) / 2);
    const pillar = (az: number, ay: number, bz: number, by: number, x: number, t = 0.09) => {
      const len = Math.hypot(bz - az, by - ay);
      const m = put(body, rbox(t, len + 0.04, t, 0.03), p, x, (ay + by) / 2, (az + bz) / 2);
      m.rotation.x = Math.atan2(bz - az, by - ay);
    };
    for (const sx of [-1, 1]) {
      const x = (cw / 2 - 0.05) * sx;
      pillar(fz + 0.2, yb, roofF, yb + ch, x);
      pillar(rz - 0.2, yb, roofR, yb + ch, x, 0.14);
      if (cfg.body !== 'racer') pillar((rz + fz) / 2 - 0.1, yb, (roofR + roofF) / 2 - 0.1, yb + ch, x, 0.07);
    }
    put(body, rbox(cw, 0.08, fz - rz + 0.4, 0.03), p, 0, yb + 0.02, cz);
    // Side windows: thin glass panes between the pillars
    const win = new THREE.Shape();
    win.moveTo(rz - 0.12, yb + 0.05);
    win.lineTo(roofR + 0.02, yb + ch - 0.05);
    win.lineTo(roofF - 0.02, yb + ch - 0.05);
    win.lineTo(fz + 0.12, yb + 0.05);
    win.closePath();
    const wg = new THREE.ShapeGeometry(win); wg.rotateY(-Math.PI / 2);
    for (const sx of [-1, 1]) { const pane = new THREE.Mesh(wg, paneGlass); pane.position.x = (cw / 2 - 0.05) * sx; body.add(pane); }
    // ...and the windscreen and back window sit on the slopes
    const slope = (ax: number, ay: number, bx: number, by: number, w: number) => {
      const len = Math.hypot(bx - ax, by - ay);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, len * 0.82), paneGlass);
      const nx = by - ay, ny = -(bx - ax); // outward normal in the side view
      const nl = Math.hypot(nx, ny);
      pane.position.set(0, (ay + by) / 2 + (ny / nl) * 0.01, (ax + bx) / 2 + (nx / nl) * 0.01);
      pane.rotation.x = Math.atan2(bx - ax, by - ay);
      body.add(pane);
    };
    slope(fz + 0.2, yb, fz - rake, yb + ch, cw * 0.86);
    slope(rz + 0.18, yb + ch, rz - 0.2, yb, cw * 0.8);
    // Mirrors
    for (const s of [-1, 1]) {
      put(body, rbox(0.08, 0.04, 0.1, 0.02), trim, (cw / 2 + 0.1) * s, yb + 0.12, fz - 0.05, false);
      put(body, rbox(0.14, 0.12, 0.08, 0.03), p, (cw / 2 + 0.17) * s, yb + 0.16, fz - 0.05, false);
    }
  } else {
    // Buggy: seat tub and a curved roll cage
    put(body, rbox(cw - 0.2, 0.3, cl * 0.8, 0.1), trim, 0, top + 0.12, cz - 0.1);
    for (const zc of [rz + 0.15, fz - 0.2]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(cw / 2 - 0.05, 0.05, 8, 18, Math.PI), chrome);
      hoop.position.set(0, yb + ch - (cw / 2 - 0.05), zc);
      hoop.scale.set(1, (ch + 0.0) / (cw / 2 - 0.05) * 0.55, 1);
      hoop.castShadow = true;
      body.add(hoop);
      for (const s of [-1, 1]) put(body, cyl(0.05, 0.05, ch * 0.5, 8), chrome, (cw / 2 - 0.05) * s, yb + ch * 0.25 - 0.02, zc);
    }
    for (const s of [-1, 1]) {
      const bar = put(body, cyl(0.04, 0.04, fz - rz - 0.35, 8), chrome, (cw / 2 - 0.12) * s * 0.0 + 0.28 * s, yb + ch + 0.02, (rz + fz) / 2 - 0.02);
      bar.rotation.x = Math.PI / 2;
    }
  }

  // ---- lights, grille, plate
  for (const s of [-1, 1]) {
    put(body, rbox(0.36, 0.14, 0.06, 0.05), mat('#FFF6C9', 0.15, '#FFF3B0'), (d.wid / 2 - 0.32) * s, top - d.nose - 0.12, L / 2 + 0.02, false);
    put(body, rbox(0.38, 0.13, 0.06, 0.04), mat('#E8443A', 0.25, '#C2261E'), (d.wid / 2 - 0.3) * s, top - d.tail - 0.16, -L / 2 - 0.02, false);
  }
  put(body, rbox(0.7, 0.16, 0.05, 0.04), trim, 0, top - d.nose - 0.16, L / 2 + 0.02, false);
  put(body, rbox(0.5, 0.16, 0.03, 0.02), mat('#FBFBF8', 0.4), 0, y0 + 0.36, -L / 2 - 0.04, false);

  // Spoiler
  if (cfg.spoiler !== 'none') {
    const sz = -L / 2 + 0.25;
    const [w, hgt, dep] = cfg.spoiler === 'small' ? [d.wid * 0.9, 0.0, 0.28] : cfg.spoiler === 'big' ? [d.wid * 0.95, 0.32, 0.4] : [d.wid * 1.05, 0.55, 0.5];
    const sy = top - d.tail * 0.5 + hgt + 0.02;
    if (hgt > 0) for (const s of [-1, 1]) put(body, rbox(0.08, hgt, 0.16, 0.03), trim, (w / 2 - 0.3) * s, sy - hgt / 2, sz);
    put(body, rbox(w, 0.08, dep, 0.04), cfg.spoiler === 'wing' ? trim : p, 0, sy + 0.03, sz);
    if (cfg.spoiler === 'wing') for (const s of [-1, 1]) put(body, rbox(0.06, 0.3, dep + 0.06, 0.03), p, (w / 2) * s, sy + 0.08, sz);
  }
  // Engine
  const flames: THREE.Object3D[] = [];
  const pipes = cfg.engine === 'rocket' ? [-0.35, 0.35] : cfg.engine === 'turbo' ? [0.5] : [0.55];
  for (const x of pipes) {
    put(body, cyl(0.08, 0.1, 0.3, 12), chrome, x, y0 + 0.1, -L / 2 - 0.08).rotation.x = Math.PI / 2;
    const fl = new THREE.Mesh(cone(0.12, 0.6, 10), new THREE.MeshBasicMaterial({ color: '#FFB347', transparent: true, opacity: 0.85 }));
    fl.rotation.x = -Math.PI / 2;
    fl.position.set(x, y0 + 0.1, -L / 2 - 0.5);
    fl.visible = false;
    body.add(fl);
    if (cfg.engine !== 'zippy') flames.push(fl);
  }
  if (cfg.engine === 'rocket') {
    put(body, cyl(0.16, 0.2, 0.25, 12), chrome, 0, top + 0.12, L * 0.28);
    put(body, cyl(0.1, 0.1, 0.06, 12), trim, 0, top + 0.26, L * 0.28);
  }
  if (cfg.engine === 'turbo') put(body, rbox(0.5, 0.06, 0.6, 0.03), trim, 0, top + 0.06, L * 0.3);
  // Stickers on both doors, number on the bonnet
  for (const s of [-1, 1] as const) addSticker(body, cfg.sticker, cfg.colour, (d.wid / 2 + 0.012) * s, baseY + 0.02, (zf + zr) / 2, s, cfg.body === 'buggy' ? 0.8 : 0.95);
  const numTex = new THREE.CanvasTexture(stickerCanvas(cfg.sticker, cfg.number, cfg.colour));
  numTex.colorSpace = THREE.SRGBColorSpace;
  const num = new THREE.Mesh(new THREE.CircleGeometry(0.28, 24), new THREE.MeshStandardMaterial({ map: numTex, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }));
  num.rotation.x = -Math.PI / 2;
  const roofY = cfg.body === 'buggy' ? top + 0.28 : yb + ch + 0.065;
  if (cfg.body === 'buggy') num.position.set(0, top + BEV + 0.005, L / 2 - 0.55);
  else num.position.set(0, roofY, (rz + 0.18 + fz - rake) / 2);
  body.add(num);

  // ---- wheels: round tyres, spoked rims
  const wheels: THREE.Object3D[] = [];
  const steer: THREE.Object3D[] = [];
  const tyre = mat(cfg.wheels === 'snow' ? '#2F3A52' : '#23262E', 0.75);
  const rimM = cfg.wheels === 'snow' ? mat('#DFE9F1', 0.3) : cfg.wheels === 'mud' ? mat('#FFC93C', 0.4) : chrome;
  const tg = tyreGeo(d.wr, d.ww);
  for (const sz of [1, -1]) for (const sx of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set((open ? d.wid / 2 + d.ww / 2 + 0.02 : d.wid / 2 - d.ww / 2 + 0.06) * sx, d.wr, sz === 1 ? zf : zr);
    g.add(pivot);
    const w = new THREE.Group();
    pivot.add(w);
    put(w, tg, tyre, 0, 0, 0);
    const out = (d.ww / 2 - 0.02) * sx;
    const rim = put(w, cyl(d.wr * 0.6, d.wr * 0.6, 0.06, 20), rimM, out, 0, 0, false); rim.rotation.z = Math.PI / 2;
    const dish = put(w, cyl(d.wr * 0.5, d.wr * 0.5, 0.07, 20), dark, out + 0.004 * sx, 0, 0, false); dish.rotation.z = Math.PI / 2;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const sp = put(w, rbox(0.04, d.wr * 0.95, 0.09, 0.02), rimM, out + 0.03 * sx, 0, 0, false);
      sp.rotation.x = a;
    }
    const cap = put(w, cyl(d.wr * 0.16, d.wr * 0.16, 0.1, 12), cfg.wheels === 'road' ? p : chrome, out + 0.03 * sx, 0, 0, false); cap.rotation.z = Math.PI / 2;
    if (cfg.wheels === 'mud') {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        for (const side of [-1, 1]) {
          const lug = put(w, rbox(d.ww * 0.4, 0.05, 0.1, 0.02), tyre, side * d.ww * 0.24, Math.cos(a + side * 0.12) * (d.wr + 0.01), Math.sin(a + side * 0.12) * (d.wr + 0.01), false);
          lug.rotation.x = a + side * 0.12;
        }
      }
    } else if (cfg.wheels === 'snow') {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        put(w, sphere(0.035, 6, 5), mat('#DFE9F1', 0.3), ((i % 2) - 0.5) * d.ww * 0.5, Math.cos(a) * d.wr, Math.sin(a) * d.wr, false);
      }
    }
    wheels.push(w);
    if (sz === 1) steer.push(pivot);
  }

  // Driver, waving from the window
  let drv: THREE.Object3D;
  if ('animal' in driver) {
    const av = buildAvatar(driver.animal, driver.colour);
    av.group.scale.setScalar(0.52);
    drv = av.group;
  } else {
    drv = character(driver.character);
    drv.scale.setScalar(0.62);
  }
  drv.position.set(0, top - 0.5 + (cfg.body === 'buggy' ? 0.12 : 0), cz + 0.05);
  body.add(drv);

  // Police light (hidden unless on a Cop Chase)
  const siren = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: '#E8443A', emissive: '#E8443A', emissiveIntensity: 0.4, roughness: 0.3 });
  const blue = new THREE.MeshStandardMaterial({ color: '#3A86FF', emissive: '#3A86FF', emissiveIntensity: 0.4, roughness: 0.3 });
  put(siren, rbox(0.8, 0.08, 0.3, 0.04), dark, 0, 0, 0, false);
  put(siren, rbox(0.34, 0.2, 0.28, 0.08), red, -0.2, 0.12, 0, false);
  put(siren, rbox(0.34, 0.2, 0.28, 0.08), blue, 0.2, 0.12, 0, false);
  siren.position.set(0, roofY + 0.02, cz);
  siren.visible = false;
  body.add(siren);

  let spin = 0;
  return {
    group: g, body, wheels, steer, flames, driver: drv, siren,
    update(dt, speed, st, nitro, t, lean = 0) {
      spin += (speed / d.wr) * dt;
      for (const w of wheels) w.rotation.x = spin;
      for (const s of steer) s.rotation.y = -st * 0.45;
      body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, lean * 0.08, Math.min(1, dt * 8));
      body.position.y = Math.sin(t * 18) * 0.012 * Math.min(1, Math.abs(speed) / 10);
      for (const f of flames) { f.visible = nitro; f.scale.set(1, 1 + Math.sin(t * 40) * 0.25, 1); }
      if (siren.visible) { const on = Math.sin(t * 12) > 0; red.emissiveIntensity = on ? 2 : 0.2; blue.emissiveIntensity = on ? 0.2 : 2; }
      // Wave now and then
      const arm = drv.children[0]?.children?.find((c) => c.position.x > 0.4);
      if (arm) arm.position.y = 0.66 + Math.max(0, Math.sin(t * 1.3)) * 0.25;
    },
  };
}

/** The Sticky Paws getaway van: purple, with a giant doughnut on the roof. */
export function getawayVan(): CarModel {
  const cfg: CarConfig = { colour: '#8B5CF6', body: 'muscle', spoiler: 'none', engine: 'zippy', wheels: 'road', sticker: 'paw', number: 0, horn: 'honk' };
  const car = buildCar(cfg, { character: 'raccoon' });
  const dn = new THREE.Group();
  put(dn, new THREE.TorusGeometry(0.42, 0.22, 12, 24), mat('#E8B26A', 0.6), 0, 0, 0).rotation.x = Math.PI / 2;
  put(dn, new THREE.TorusGeometry(0.42, 0.18, 12, 24), mat('#F2729B', 0.4), 0, 0.08, 0).rotation.x = Math.PI / 2;
  dn.position.set(0, 2.15, -0.9);
  car.body.add(dn);
  car.group.userData.doughnut = dn;
  return car;
}
