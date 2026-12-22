/**
 * Turbo Town in 3D, drawn from world/worldMap.ts: the paved town with its
 * roads and fountain square, a big toy building for each place with a giant
 * picture sign and a glowing drive-in pad at the door, the launch pad and its
 * rocket, the practice lot, roads out to every circuit, each circuit's fenced
 * compound with its name over the gate, and trees and hills between.
 */
import * as THREE from 'three';
import { cone, cyl, mat, put, rbox, sphere } from '../../../hub/toy';
import { paint } from '../carModel';
import { WORLD, WORLD_RADIUS, TOWN_PAVED, type Box, type Pad, type Seg } from '../world/worldMap';
import { PLACES, type PlaceId } from '../world/town';
import { TT, canvasTex, chequer, cloud, grandstand, hill, lampPost, signTex, trafficCone, type SignPic } from './kit';
import { THEME3D, mergeStatic } from './trackModel';
import { FINE, roadCar } from './vehicles';
import { doughnut } from './stickyVan';
import { toy } from './toys';

const ROAD = '#66768D';
const PAVED = '#FFF4DC';

/** A flat layer that sits a little above the one below without flickering. */
function flat(colour: string, layer: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: colour, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -layer, polygonOffsetUnits: -layer * 4 });
}
function picPlane(tex: THREE.Texture, w: number, h: number, glow = 0.25): THREE.Mesh {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, emissive: '#FFFFFF', emissiveMap: tex, emissiveIntensity: glow }));
}

/** A straight strip along a road segment (or a round blob at a corner). */
function strip(g: THREE.Group, s: Seg, width: number, y: number, m: THREE.Material) {
  const [ax, az] = s.a, [bx, bz] = s.b;
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 0.01) { const c = new THREE.Mesh(new THREE.CircleGeometry(width / 2, 24), m); c.rotation.x = -Math.PI / 2; c.position.set(ax, y, az); g.add(c); return; }
  const p = new THREE.Mesh(new THREE.PlaneGeometry(width, len), m);
  p.rotation.order = 'YXZ'; p.rotation.y = Math.atan2(bx - ax, bz - az); p.rotation.x = -Math.PI / 2;
  p.position.set((ax + bx) / 2, y, (az + bz) / 2);
  p.receiveShadow = true;
  g.add(p);
}

function roads(g: THREE.Group) {
  const road = flat(ROAD, 2), white = flat('#FFFFFF', 3), kerb = flat('#D9C9A8', 1);
  for (const s of WORLD.roads) {
    const outside = Math.hypot(s.a[0], s.a[1]) > TOWN_PAVED - 20 || Math.hypot(s.b[0], s.b[1]) > TOWN_PAVED;
    if (outside) strip(g, s, s.w + 2.4, 0.03, kerb);
    strip(g, s, s.w, 0.05, road);
    // Dashed centre line
    const [ax, az] = s.a, [bx, bz] = s.b, len = Math.hypot(bx - ax, bz - az);
    for (let d = 3; d < len - 3; d += 7) {
      const t0 = d / len, t1 = Math.min(1, (d + 3.5) / len);
      strip(g, { a: [ax + (bx - ax) * t0, az + (bz - az) * t0], b: [ax + (bx - ax) * t1, az + (bz - az) * t1], w: 0 }, 0.35, 0.07, white);
    }
    // Round the joins so the ring's corners are filled
    for (const p of [s.a, s.b]) strip(g, { a: p, b: p, w: s.w }, s.w, 0.05, road);
  }
}

function squareAndFountain(g: THREE.Group) {
  const f = WORLD.fountain;
  const lawn = new THREE.Mesh(new THREE.CircleGeometry(14, 40), flat(TT.grass, 4)); lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.08; g.add(lawn);
  put(g, cyl(f.r, f.r + 0.3, 0.9, 36), mat('#FFFFFF', 0.4), f.x, 0.45, f.z);
  put(g, cyl(f.r - 0.5, f.r - 0.5, 0.1, 36), new THREE.MeshPhysicalMaterial({ color: '#7DD3FC', roughness: 0.05, clearcoat: 1, emissive: '#3BA7E8', emissiveIntensity: 0.2 }), f.x, 0.85, f.z, false);
  put(g, cyl(0.8, 1.1, 2.6, 18), mat('#FFFFFF', 0.4), f.x, 1.8, f.z);
  put(g, cyl(2.4, 2.0, 0.5, 24), mat('#FFFFFF', 0.4), f.x, 3.1, f.z);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; put(g, sphere(0.35, 10, 8), mat('#BFE6FF', 0.1), f.x + Math.cos(a) * 3.2, 1.4, f.z + Math.sin(a) * 3.2, false); }
  put(g, sphere(0.9, 16, 12), paint(TT.orange), f.x, 4.0, f.z);
  // Flower beds round the lawn
  const cols = [TT.pink, '#FFFFFF', TT.red, TT.purple];
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; put(g, sphere(0.45, 8, 6), mat(cols[i % 4], 0.6), Math.cos(a) * 11, 0.35, Math.sin(a) * 11, false); }
}

export const SIGN: Partial<Record<PlaceId, { pic: SignPic; word: string; bg: string }>> = {
  showroom: { pic: 'car', word: 'SHOWROOM', bg: TT.pink },
  garage: { pic: 'wrench', word: 'GARAGE', bg: TT.orange },
  paint: { pic: 'brush', word: 'PAINT & STYLE', bg: TT.purple },
  cups: { pic: 'cup', word: 'CUPS HALL', bg: TT.blue },
  club: { pic: 'helmet', word: 'RACE CLUB', bg: TT.red },
  practice: { pic: 'flag', word: 'PRACTICE', bg: TT.lime },
  police: { pic: 'badge', word: 'POLICE', bg: TT.blue },
  dots: { pic: 'doughnut', word: 'DOUGHNUTS', bg: TT.pink },
};

/** The two shops that have Blender models: how much bigger to make them, and where their sign panel is (before that). */
const SHOPS: Partial<Record<PlaceId, { file: string; k: number; sign: [y: number, z: number, w: number]; back: number }>> = {
  dots: { file: 'bld_doughnuts', k: 2.05, sign: [5.19, 2.55, 5.9], back: 2.6 },
  police: { file: 'bld_police', k: 1.75, sign: [5.84, 2.45, 5.9], back: 2.6 },
};
/** `box`: how wide and deep its plot is. Its front is set back a little, so the bench and the flowers are inside the plot too. */
function shop(id: PlaceId, W: number, D: number): THREE.Group | null {
  const s = SHOPS[id], at = s && { x: 0, y: 0, z: D / 2 - s.back - (id === 'dots' ? 2.4 : 2.3) * s.k };
  const near = s && toy(s.file, { skip: ['pad'] }), far = s && toy(s.file, { skip: ['pad'], far: true }), p = PLACES.find((x) => x.id === id), sg = SIGN[id];
  if (!s || !at || !near || !far || !p) return null;
  const h = new THREE.Group(), lod = new THREE.LOD();
  for (const o of [near, far]) { o.scale.setScalar(s.k); o.position.set(at.x, at.y, at.z); }
  lod.addLevel(near, 0); lod.addLevel(far, 75); lod.userData.keep = true; h.add(lod);
  if (sg) { const b = picPlane(signTex(sg.pic, sg.word, sg.bg), s.sign[2] * s.k, (s.sign[2] * s.k) / 4, 0.3); b.position.set(0, s.sign[0] * s.k, at.z + (s.sign[1] + 0.12) * s.k); h.add(b); }
  // A plain store at the back fills the rest of the plot
  const wall = at.z - (id === 'dots' ? 4 : 4.5) * s.k, deep = wall + D / 2;
  if (deep > 1) { put(h, rbox(W - 3, 6, deep, 0.4), paint(p.colour), 0, 3, wall - deep / 2 + 0.2); put(h, rbox(W - 2.4, 0.5, deep + 0.4, 0.2), paint(p.roof), 0, 6.2, wall - deep / 2 + 0.1); }
  return h;
}

function buildings(g: THREE.Group) {
  for (const b of WORLD.buildings) {
    const p = b.place;
    const box = b.box;
    const door = p.door;
    // Local frame: +z out of the door
    const rot = door === 's' ? 0 : door === 'n' ? Math.PI : door === 'e' ? Math.PI / 2 : -Math.PI / 2;
    const W = door === 'e' || door === 'w' ? box.z1 - box.z0 : box.x1 - box.x0;
    const D = door === 'e' || door === 'w' ? box.x1 - box.x0 : box.z1 - box.z0;
    // The two little shops by the ring road have a narrower way in and a smaller sign
    const made = shop(p.id, W, D);
    if (made) { made.position.set((box.x0 + box.x1) / 2, 0, (box.z0 + box.z1) / 2); made.rotation.y = rot; g.add(made); continue; }
    const wee = W < 20, H = wee ? 6.5 : p.id === 'club' ? 9 : 11, open = wee ? 8 : 14;
    const h = new THREE.Group();
    h.position.set((box.x0 + box.x1) / 2, 0, (box.z0 + box.z1) / 2); h.rotation.y = rot;
    put(h, rbox(W, H, D, 0.8), paint(p.colour), 0, H / 2, 0);
    put(h, rbox(W + 1, 0.9, D + 1, 0.4), paint(p.roof), 0, H + 0.3, 0);
    const front = D / 2 + 0.05;
    // A wide drive-in opening, lit inside
    put(h, rbox(open, wee ? 5 : 6.4, 0.3, 0.3), mat('#23324A', 0.6), 0, wee ? 2.5 : 3.2, front);
    put(h, rbox(open - 1, wee ? 4.3 : 5.6, 0.1, 0.2), new THREE.MeshStandardMaterial({ color: '#FFF4DC', emissive: '#FFF1A8', emissiveIntensity: 0.55, roughness: 0.6 }), 0, wee ? 2.3 : 3.0, front + 0.12);
    put(h, rbox(open + 1.2, 0.8, 0.6, 0.3), paint(p.roof), 0, wee ? 5.2 : 6.8, front + 0.1);
    // Windows along the front, either side of the opening
    const glass = new THREE.MeshPhysicalMaterial({ color: '#BFE6FF', roughness: 0.05, clearcoat: 1, emissive: '#3BA7E8', emissiveIntensity: 0.15 });
    for (let x = -W / 2 + 3; x <= W / 2 - 3; x += 4) {
      if (Math.abs(x) < (wee ? 4.8 : 9.5)) continue;
      put(h, rbox(2.6, 3.2, 0.2, 0.4), glass, x, 4.2, front);
      put(h, rbox(3.0, 0.3, 0.5, 0.1), mat('#FFFFFF', 0.4), x, 2.45, front + 0.1);
    }
    // Giant picture sign on the roof edge
    const sg = SIGN[p.id];
    if (sg) { const sw = wee ? 13 : 18, s = picPlane(signTex(sg.pic, sg.word, sg.bg), sw, sw / 4, 0.3); s.position.set(0, H + 0.75 + sw / 8, front - 1.2); h.add(s); put(h, rbox(sw + 0.6, 0.4, 0.6, 0.15), mat('#FFFFFF', 0.4), 0, H + 0.75, front - 1.2); }
    // A bit of personality for each
    if (p.id === 'dots') { const d = doughnut(1.9); d.position.set(0, H + 5.4, -1); d.rotation.x = Math.PI / 2 - 0.15; h.add(d); put(h, cyl(0.25, 0.3, 2, 10), mat('#FFFFFF', 0.4), 0, H + 1.4, -1.4); for (let i = 0; i < 8; i++) put(h, rbox(1.05, 0.22, 1.6, 0.08), mat(i % 2 ? '#FFFFFF' : TT.pink, 0.5), -3.7 + i * 1.05, 5.0, front + 0.8).rotation.x = 0.25; }
    if (p.id === 'police') { for (const x of [-6, 6]) { put(h, cyl(0.7, 0.8, 0.5, 18), mat('#FFFFFF', 0.4), x, H + 1, 0); put(h, sphere(0.75, 18, 12), new THREE.MeshStandardMaterial({ color: '#3BA7E8', emissive: '#3BA7E8', emissiveIntensity: 0.6, roughness: 0.2 }), x, H + 1.5, 0); } put(h, rbox(W + 0.1, 0.8, D + 0.1, 0.1), mat('#3BA7E8', 0.5), 0, 1.1, 0); }
    if (p.id === 'garage') for (const x of [-10, 10]) for (let k = 0; k < 3; k++) put(h, new THREE.TorusGeometry(0.55, 0.28, 10, 20), mat('#23324A', 0.7), x, 0.3 + k * 0.55, front + 1.6).rotation.x = Math.PI / 2;
    if (p.id === 'cups') { put(h, cyl(1.4, 0.6, 2.6, 24), paint(TT.yellow), 0, H + 6.6, -2); put(h, cyl(0.4, 0.4, 1.2, 12), paint(TT.yellow), 0, H + 4.8, -2); put(h, cyl(1.2, 1.4, 0.6, 20), paint(TT.orange), 0, H + 4.0, -2); }
    if (p.id === 'paint') for (const [x, c] of [[-11, TT.red], [-9.6, TT.sky], [9.6, TT.teal], [11, TT.purple]] as const) { put(h, cyl(0.7, 0.7, 1.3, 18), mat('#FFFFFF', 0.3), x, 0.65, front + 1.4); put(h, cyl(0.68, 0.68, 0.1, 18), mat(c, 0.4), x, 1.32, front + 1.4); }
    if (p.id === 'club') for (const x of [-W / 2 + 1, W / 2 - 1]) { put(h, cyl(0.12, 0.12, 9, 8), mat('#FFFFFF', 0.4), x, H + 4.5, front - 1); const fl = picPlane(chequer(4, 3), 3, 2, 0); fl.position.set(x + (x < 0 ? 1.6 : -1.6), H + 8, front - 1); h.add(fl); }
    g.add(h);
  }
}

let _arrows: THREE.CanvasTexture | null = null;
function arrowsTex(): THREE.CanvasTexture {
  if (_arrows) return _arrows;
  _arrows = canvasTex(256, 256, (c) => {
    c.fillStyle = 'rgba(46,196,182,.4)'; c.beginPath(); c.roundRect(6, 6, 244, 244, 30); c.fill();
    c.lineWidth = 10; c.strokeStyle = TT.teal; c.stroke();
    c.fillStyle = '#FFFFFF';
    for (const y of [40, 110, 180]) { c.beginPath(); c.moveTo(60, y + 50); c.lineTo(128, y); c.lineTo(196, y + 50); c.lineTo(170, y + 50); c.lineTo(128, y + 22); c.lineTo(86, y + 50); c.closePath(); c.fill(); }
  });
  return _arrows;
}

/** Glowing arrow pads pointing in through each door, gate and onto the launch pad. */
function pads(g: THREE.Group): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  const m = new THREE.MeshStandardMaterial({ map: arrowsTex(), transparent: true, emissive: '#FFFFFF', emissiveMap: arrowsTex(), emissiveIntensity: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -24 });
  for (const p of WORLD.pads) {
    const across = Math.abs(Math.sin(p.h)) > 0.7 ? p.d : p.w, along = Math.abs(Math.sin(p.h)) > 0.7 ? p.w : p.d;
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(across - 1, along - 1), m);
    pad.rotation.order = 'YXZ'; pad.rotation.y = p.h + Math.PI; pad.rotation.x = -Math.PI / 2;
    pad.position.set(p.x, 0.12, p.z);
    pad.userData.keep = true; pad.userData.pad = p.id;
    g.add(pad); out.push(pad);
  }
  return out;
}

function launchPad(g: THREE.Group) {
  const r = WORLD.rocket;
  const base = new THREE.Mesh(new THREE.CircleGeometry(15, 48), flat('#23324A', 4)); base.rotation.x = -Math.PI / 2; base.position.set(r.x + 3, 0.09, r.z); g.add(base);
  const ring = new THREE.Mesh(new THREE.RingGeometry(14, 15, 48), flat('#C9A7FF', 5)); ring.rotation.x = -Math.PI / 2; ring.position.set(r.x + 3, 0.1, r.z); g.add(ring);
  const k = new THREE.Group(); k.position.set(r.x, 0, r.z); g.add(k);
  put(k, cyl(2.4, 2.4, 11, 28), paint('#FFFFFF'), 0, 7.5, 0);
  put(k, cone(2.4, 4.5, 28), paint(TT.red), 0, 15.2, 0);
  put(k, sphere(1.0, 20, 14), new THREE.MeshPhysicalMaterial({ color: '#7DD3FC', clearcoat: 1, roughness: 0.05, emissive: '#3BA7E8', emissiveIntensity: 0.3 }), 0, 10, 2.15).scale.set(1, 1, 0.5);
  put(k, cyl(2.5, 2.5, 0.8, 28), paint(TT.blue), 0, 4.2, 0);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; const fin = put(k, rbox(0.4, 4, 2.6, 0.15), paint(TT.red), Math.cos(a) * 2.6, 3.4, Math.sin(a) * 2.6); fin.rotation.y = -a; }
  put(k, cyl(1.6, 2.0, 1.2, 20), mat('#2F3B52', 0.5), 0, 1.6, 0);
  // Gantry tower beside it
  put(k, rbox(1.2, 16, 1.2, 0.2), paint(TT.orange), 5.5, 8, 0);
  for (let y = 3; y < 16; y += 4) put(k, rbox(3.6, 0.4, 0.6, 0.1), paint(TT.orange), 3.8, y, 0);
  const sg = picPlane(signTex('rocket', 'LAUNCH PAD', '#23324A'), 10, 2.5, 0.35); sg.position.set(5.5, 17.5, 0); sg.rotation.y = -Math.PI / 2; k.add(sg);
}

function practiceLot(g: THREE.Group) {
  const p = PLACES.find((q) => q.id === 'practice')!;
  const lot = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.d), flat('#CBD5E1', 4)); lot.rotation.x = -Math.PI / 2; lot.position.set(p.x, 0.09, p.z); g.add(lot);
  // Parking bays along the north side, clear of the slalom
  for (let i = -5; i <= 1; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 7), flat('#FFFFFF', 5)); l.rotation.x = -Math.PI / 2; l.position.set(p.x + i * 4.4, 0.1, p.z - p.d / 2 + 4.5); g.add(l); }
  for (const c of WORLD.practiceCones) { const t = trafficCone(); t.position.set(c.x, 0.1, c.z); g.add(t); }
  const sg = picPlane(signTex('flag', 'PRACTICE', TT.lime), 10, 2.5, 0.3); sg.position.set(p.x, 4.2, p.z - p.d / 2 - 0.5); g.add(sg);
  for (const x of [-4.6, 4.6]) put(g, cyl(0.15, 0.15, 4.2, 8), mat('#FFFFFF', 0.4), p.x + x, 2.1, p.z - p.d / 2 - 0.6);
}

/** Each circuit's compound: themed ground behind a fence of advert boards, stands peeking over, its name over the gate. */
function compounds(g: THREE.Group) {
  const postGeo = new THREE.BoxGeometry(0.25, 2.6, 0.25);
  let posts = 0;
  for (const c of WORLD.compounds) posts += Math.ceil(2 * ((c.box.x1 - c.box.x0) + (c.box.z1 - c.box.z0)) / 6) + 4;
  const postMesh = new THREE.InstancedMesh(postGeo, mat('#FFFFFF', 0.4), posts);
  let k = 0;
  const m4 = new THREE.Matrix4();
  for (const c of WORLD.compounds) {
    const look = THEME3D[c.track.theme];
    const b = c.box;
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, w = b.x1 - b.x0, d = b.z1 - b.z0;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(w, d), flat(look.ground, 1)); ground.rotation.x = -Math.PI / 2; ground.position.set(cx, 0.02, cz); ground.receiveShadow = true; g.add(ground);
    // Fence boards round the box, with a gap at the gate
    const gate = c.gate;
    const sides: [number, number, number, number][] = [[b.x0, b.z0, b.x1, b.z0], [b.x1, b.z0, b.x1, b.z1], [b.x1, b.z1, b.x0, b.z1], [b.x0, b.z1, b.x0, b.z0]];
    const boardA = mat(look.boards[0], 0.5), boardB = mat(look.boards[1], 0.5);
    for (const [x0, z0, x1, z1] of sides) {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 6);
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n;
        const ax = x0 + (x1 - x0) * t0, az = z0 + (z1 - z0) * t0, bx = x0 + (x1 - x0) * t1, bz = z0 + (z1 - z0) * t1;
        const mx = (ax + bx) / 2, mz = (az + bz) / 2;
        if (k < posts) { m4.makeTranslation(ax, 1.3, az); postMesh.setMatrixAt(k++, m4); }
        if (Math.hypot(mx - gate.x, mz - gate.z) < 10) continue; // the gateway
        const bd = put(g, new THREE.BoxGeometry(Math.hypot(bx - ax, bz - az), 1.4, 0.15), i % 2 ? boardA : boardB, mx, 0.8, mz);
        bd.rotation.y = -Math.atan2(bz - az, bx - ax);
      }
    }
    // Gate arch over the road with the circuit's name
    const arch = new THREE.Group(); arch.position.set(gate.x, 0, gate.z); arch.rotation.y = gate.h; g.add(arch);
    for (const s of [-1, 1]) { put(arch, rbox(1, 8, 1, 0.4), paint(look.kerb[0] === '#FFFFFF' ? TT.red : look.kerb[0]), s * 8, 4, 0); put(arch, sphere(0.8, 14, 10), paint(TT.yellow), s * 8, 8.4, 0); }
    put(arch, rbox(17.5, 2.2, 0.9, 0.5), paint(TT.orange), 0, 7.4, 0);
    const sg = picPlane(signTex('flag', c.track.name.toUpperCase(), TT.red), 15, 3.75, 0.3); sg.position.set(0, 7.4, -0.5); sg.rotation.y = Math.PI; arch.add(sg);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.6), new THREE.MeshStandardMaterial({ map: chequer(12, 2), roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -20 }));
    line.rotation.x = -Math.PI / 2; line.position.set(0, 0.1, 4); arch.add(line);
    // A grandstand inside, facing the gate, so the crowd peeks over the fence
    const gs = grandstand(30, k, 0.45);
    gs.position.set(gate.x + Math.sin(gate.h) * 30, 0, gate.z + Math.cos(gate.h) * 30); gs.rotation.y = gate.h + Math.PI; g.add(gs);
  }
  postMesh.count = k; postMesh.castShadow = true;
  g.add(postMesh);
}

function countryside(g: THREE.Group) {
  const ground = new THREE.Mesh(new THREE.CircleGeometry(WORLD_RADIUS + 400, 72), new THREE.MeshStandardMaterial({ color: TT.grass, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
  const town = new THREE.Mesh(new THREE.CircleGeometry(TOWN_PAVED, 72), flat(PAVED, 1)); town.rotation.x = -Math.PI / 2; town.position.y = 0.01; town.receiveShadow = true; g.add(town);
  // Trees: instanced trunks and crowns
  const n = WORLD.trees.length;
  const trunks = new THREE.InstancedMesh(cyl(0.18, 0.26, 2.6, 8), mat('#A86B3C', 0.7), n);
  const crowns = new THREE.InstancedMesh(sphere(1.4, 12, 9), mat('#FFFFFF', 0.5), n);
  const m4 = new THREE.Matrix4(), col = new THREE.Color(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  const greens = [TT.grassDark, '#7BC74D', '#7BC74D', '#5DB143'];
  WORLD.trees.forEach((t, i) => {
    const s = 0.9 + ((i * 37) % 10) / 14;
    m4.compose(new THREE.Vector3(t.x, 1.3 * s, t.z), q, sc.set(s, s, s)); trunks.setMatrixAt(i, m4);
    m4.compose(new THREE.Vector3(t.x, 3.3 * s, t.z), q, sc.set(s, s * 1.05, s)); crowns.setMatrixAt(i, m4);
    crowns.setColorAt(i, col.set(greens[i % greens.length]));
  });
  trunks.castShadow = crowns.castShadow = true;
  g.add(trunks, crowns);
  // Hills and a hedge round the edge of the world
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; const h = hill(70 + (i % 3) * 25, i % 2 ? '#7BC74D' : '#7BC74D'); h.position.set(Math.cos(a) * (WORLD_RADIUS + 90), 0, Math.sin(a) * (WORLD_RADIUS + 90)); g.add(h); }
  const hedge = new THREE.Mesh(new THREE.TorusGeometry(WORLD_RADIUS + 2, 2.2, 8, 120), mat(TT.grassDark, 0.8)); hedge.rotation.x = Math.PI / 2; hedge.scale.z = 0.8; hedge.position.y = 0.8; g.add(hedge);
  // Lamp posts along the avenues
  for (const l of WORLD.lamps) { const a = lampPost(false); a.position.set(l.x, 0, l.z); g.add(a); }
  // Show cars on turntables outside the Showroom
  const cols = [TT.lime, TT.blue];
  WORLD.displays.forEach((d, i) => {
    put(g, cyl(d.r, d.r + 0.15, 0.3, 32), paint(cols[i % 2]), d.x, 0.15, d.z);
    const car = roadCar(d.id, undefined, undefined, undefined, FINE.others()); car.position.set(d.x, 0.3, d.z); car.rotation.y = d.h; car.scale.setScalar(1.3); g.add(car);
  });
  for (const [x, y, z, s] of [[-200, 60, -300, 3], [250, 70, -250, 3.5], [320, 55, 200, 3], [-280, 65, 260, 3.2], [60, 75, 400, 3.6], [-420, 60, -60, 3]] as const) { const c = cloud(); c.position.set(x, y, z); c.scale.setScalar(s); g.add(c); }
}

export interface BuiltTown { group: THREE.Group; pads: THREE.Mesh[] }

export function buildTown(): BuiltTown {
  const g = new THREE.Group();
  countryside(g);
  roads(g);
  squareAndFountain(g);
  buildings(g);
  launchPad(g);
  practiceLot(g);
  compounds(g);
  const padMeshes = pads(g);
  mergeStatic(g);
  return { group: g, pads: padMeshes };
}

export { type Box, type Pad };
