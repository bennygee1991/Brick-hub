/**
 * Turbo Town art kit (the transformation's look): the go-kart, racing helmets,
 * the circuit start (gantry and lights, chequered line, kerbs, stands and crowd,
 * bunting, tyre stacks) and the town's rounded buildings with picture signs.
 * Bright toy plastic, chunky rounded shapes, big wheels. All original.
 */
import * as THREE from 'three';
import { buildAvatar } from '../../../core/avatar3d';
import type { Look } from '../../../core/look';
import { ANIMALS } from '../../../core/animals';
import { recolour } from '../../../core/models';
import { crowdCards } from './crowd';
import { toy } from './toys';
import type { AnimalId } from '../../../core/types';
import { cone, cyl, mat, put, rbox, sphere } from '../../../hub/toy';
import { paint, tyreGeo } from '../carModel';

/** Turbo Town's jobs for the shared palette. Yellow is only for things to collect: coins, stars and trophies, never scenery. */
export const TT = {
  sky: '#7DD3FC', skyLow: '#CFF1FF', grass: '#86CC63', grassDark: '#5DB143', road: '#66768D', line: '#FFFFFF',
  kerbRed: '#E5484D', kerbWhite: '#FFFFFF', red: '#E5484D', orange: '#F5A524', yellow: '#FFD84D', lime: '#7BC74D',
  teal: '#2EC4B6', blue: '#3BA7E8', purple: '#8B5CF6', pink: '#F2729B', cream: '#FFF8EC', ink: '#23324A',
};

// ---------------------------------------------------------------- canvas pictures

export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export const chequer = (n = 8, m = 2) => canvasTex(n * 32, m * 32, (c) => {
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { c.fillStyle = (i + j) % 2 ? '#23324A' : '#FFFFFF'; c.fillRect(i * 32, j * 32, 32, 32); }
});
/** A round number disc for karts and cars. */
export const numberTex = (n: number, bg = '#FFFFFF', fg = '#23324A') => canvasTex(128, 128, (c) => {
  c.fillStyle = bg; c.beginPath(); c.arc(64, 64, 60, 0, Math.PI * 2); c.fill();
  c.lineWidth = 8; c.strokeStyle = fg; c.stroke();
  c.fillStyle = fg; c.font = '800 72px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), 64, 70);
});

export type SignPic = 'wrench' | 'car' | 'flag' | 'cup' | 'helmet' | 'brush' | 'rocket' | 'badge' | 'doughnut';
const PICS: Record<SignPic, (c: CanvasRenderingContext2D) => void> = {
  badge: (c) => { c.fillStyle = '#FFD84D'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 20 : 44; c.lineTo(64 + Math.cos(a) * r, 66 + Math.sin(a) * r); } c.closePath(); c.fill(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(64, 66, 13, 0, Math.PI * 2); c.fill(); },
  doughnut: (c) => { c.lineWidth = 27; c.strokeStyle = '#D9A066'; c.beginPath(); c.arc(64, 66, 29, 0, Math.PI * 2); c.stroke(); c.lineWidth = 18; c.strokeStyle = '#FFF4DC'; c.beginPath(); c.arc(64, 64, 29, 0, Math.PI * 2); c.stroke(); const dots = ['#E5484D', '#3BA7E8', '#7BC74D', '#F5A524']; for (let i = 0; i < 9; i++) { const a = i * 0.7; c.fillStyle = dots[i % 4]; c.beginPath(); c.arc(64 + Math.cos(a) * (26 + (i % 2) * 6), 64 + Math.sin(a) * (26 + (i % 2) * 6), 3.6, 0, Math.PI * 2); c.fill(); } },
  brush: (c) => { c.save(); c.translate(64, 64); c.rotate(0.7); c.fillStyle = '#FFFFFF'; c.beginPath(); c.roundRect(-7, -6, 14, 50, 7); c.fill(); c.fillStyle = '#CBD5E1'; c.fillRect(-11, -14, 22, 10); c.fillStyle = '#F2729B'; c.beginPath(); c.moveTo(-12, -14); c.quadraticCurveTo(0, -60, 12, -14); c.fill(); c.restore(); },
  rocket: (c) => { c.save(); c.translate(64, 66); c.rotate(0.6); c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(0, -46); c.quadraticCurveTo(20, -20, 14, 22); c.lineTo(-14, 22); c.quadraticCurveTo(-20, -20, 0, -46); c.fill(); c.fillStyle = '#3BA7E8'; c.beginPath(); c.arc(0, -10, 7, 0, Math.PI * 2); c.fill(); c.fillStyle = '#F5A524'; c.beginPath(); c.moveTo(-10, 24); c.lineTo(0, 46); c.lineTo(10, 24); c.fill(); c.restore(); },
  wrench: (c) => { c.save(); c.translate(64, 64); c.rotate(-0.8); c.fillStyle = '#FFFFFF'; c.beginPath(); c.roundRect(-9, -8, 18, 54, 9); c.fill(); c.beginPath(); c.arc(0, -22, 22, 0, Math.PI * 2); c.fill(); c.fillStyle = '#3BA7E8'; c.beginPath(); c.roundRect(-8, -48, 16, 26, 4); c.fill(); c.restore(); },
  car: (c) => { c.fillStyle = '#FFFFFF'; c.beginPath(); c.roundRect(14, 58, 100, 30, 14); c.fill(); c.beginPath(); c.roundRect(36, 36, 56, 30, 14); c.fill(); c.fillStyle = '#23324A'; for (const x of [38, 90]) { c.beginPath(); c.arc(x, 90, 13, 0, Math.PI * 2); c.fill(); } },
  flag: (c) => { c.fillStyle = '#FFFFFF'; c.fillRect(28, 20, 7, 90); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { c.fillStyle = (i + j) % 2 ? '#23324A' : '#FFFFFF'; c.fillRect(35 + i * 17, 22 + j * 15, 17, 15); } },
  cup: (c) => { c.fillStyle = '#FFD84D'; c.beginPath(); c.moveTo(34, 24); c.lineTo(94, 24); c.lineTo(88, 62); c.quadraticCurveTo(64, 82, 40, 62); c.closePath(); c.fill(); c.fillRect(57, 74, 14, 18); c.beginPath(); c.roundRect(40, 92, 48, 12, 4); c.fill(); },
  helmet: (c) => { c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(64, 70, 40, Math.PI, 0); c.lineTo(104, 92); c.lineTo(24, 92); c.closePath(); c.fill(); c.fillStyle = '#23324A'; c.beginPath(); c.roundRect(60, 58, 46, 18, 8); c.fill(); },
};
/** Draw a sign picture into a 128 x 128 space (for cards as well as signs). */
export const drawSignPic = (c: CanvasRenderingContext2D, pic: SignPic) => PICS[pic](c);
/** A rounded picture sign: a picture in a circle, then a short word. */
export function signTex(pic: SignPic, word: string, bg: string): THREE.CanvasTexture {
  return canvasTex(512, 128, (c) => {
    c.fillStyle = bg; c.beginPath(); c.roundRect(4, 4, 504, 120, 56); c.fill();
    c.lineWidth = 8; c.strokeStyle = '#FFFFFF'; c.stroke();
    c.save(); c.translate(0, 0); c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.arc(64, 64, 50, 0, Math.PI * 2); c.fill(); PICS[pic](c); c.restore();
    c.fillStyle = '#FFFFFF'; let fs = 64; c.font = `800 ${fs}px Fredoka, system-ui, sans-serif`;
    while (c.measureText(word).width > 350 && fs > 30) { fs -= 2; c.font = `800 ${fs}px Fredoka, system-ui, sans-serif`; }
    c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(word, 314, 68);
  });
}
function plane(tex: THREE.Texture, w: number, h: number, emissive = false): THREE.Mesh {
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, transparent: true, ...(emissive ? { emissive: '#FFFFFF', emissiveMap: tex, emissiveIntensity: 0.25 } : {}) });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}

// ---------------------------------------------------------------- drivers

/** A racing helmet over an animal driver's head (avatar space: head centre near y 1.42). */
const POCKETS: Partial<Record<string, string>> = { round: 'ears_round', pointy: 'ears_pointy', long: 'ears_long' };
/** The Blender helmet in these colours, its ear pockets shaped for this animal. The middle of the head is (0, 0, 0). */
function toyHelmet(animal: AnimalId, colour: string, stripe: string): THREE.Group | null {
  const shape = POCKETS[(ANIMALS.find((a) => a.id === animal)?.ears ?? 'none')];
  // (a frog's eyes are where the raised visor goes)
  const g = toy('char_helmet', { shape: shape ?? 'none', skip: [...(shape ? [] : ['ears']), ...(animal === 'frog' ? ['visor'] : [])] });
  if (!g) return null;
  recolour(g, 'accent', colour); recolour(g, 'accent2', stripe);
  g.position.y = 1.42;
  return g;
}
export function helmet(colour: string, stripe: string, number?: number, open = false): THREE.Group {
  const g = new THREE.Group();
  // Open: just the top, tipped back with its visor up, so the whole face shows
  if (open) { g.rotation.order = 'YXZ'; g.rotation.x = -0.42; }
  const shell = put(g, new THREE.SphereGeometry(0.6, 36, 24, 0, Math.PI * 2, 0, Math.PI * (open ? 0.5 : 0.62)), paint(colour), 0, 0, 0);
  shell.scale.set(1.04, 0.98, 1.02);
  put(g, new THREE.TorusGeometry(0.585, 0.06, 10, 40), paint(stripe), 0, 0.02, 0).rotation.x = Math.PI / 2;
  // Visor: a dark glossy band across the front (the face shows below it)
  const visor = put(g, new THREE.SphereGeometry(0.615, 32, 12, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * (open ? 0.2 : 0.3), Math.PI * (open ? 0.14 : 0.16)), new THREE.MeshPhysicalMaterial({ color: '#23324A', roughness: 0.05, clearcoat: 1, metalness: 0.2 }), 0, 0, 0);
  visor.rotation.y = Math.PI / 2;
  put(g, rbox(0.14, 0.5, 0.06, 0.03), paint(stripe), 0, 0.35, -0.08).rotation.x = -0.5;
  if (number !== undefined) {
    const n = plane(numberTex(number, '#FFFFFF', TT.ink), 0.32, 0.32);
    n.position.set(0.6, 0.12, 0); n.rotation.y = Math.PI / 2; g.add(n);
    const n2 = n.clone(); n2.position.x = -0.6; n2.rotation.y = -Math.PI / 2; g.add(n2);
  }
  g.position.y = 1.5;
  return g;
}

/** An animal driver in a racing suit and helmet. `own`: a real player's animal, in its own fur with its face showing. */
export function racer(animal: AnimalId, suit: string, helmetColour: string, stripe: string, number?: number, own?: { colour?: string; look?: Partial<Look> }): THREE.Group {
  const face = own?.look ? { eyes: own.look.eyes, mouth: own.look.mouth } : undefined;
  const av = own ? buildAvatar(animal, own.colour, face) : buildAvatar(animal, suit);
  if (own) { const m = paint(suit); for (const part of av.parts.suit) part.material = m; av.group.getObjectByName('marks')?.removeFromParent(); }
  const hat = toyHelmet(animal, helmetColour, stripe) ?? helmet(helmetColour, stripe, number, !!own);
  av.group.add(hat);
  av.group.userData.waves = { turns: [av.parts.head, hat], arm: av.parts.hands[1] };
  return av.group;
}

// ---------------------------------------------------------------- the go-kart

export interface KartLook { colour: string; colour2: string; number: number; driver: THREE.Object3D }

/** A chunky toy go-kart (faces +z): low tray, side pods, nose fairing, big rear slicks. */
export function buildKart(k: KartLook): THREE.Group {
  const g = new THREE.Group();
  const body = paint(k.colour), body2 = paint(k.colour2);
  const dark = mat('#23324A', 0.55), chrome = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.15, metalness: 0.9 });
  put(g, rbox(1.2, 0.16, 2.2, 0.07), dark, 0, 0.3, 0);
  for (const s of [-1, 1]) {
    put(g, rbox(0.34, 0.34, 1.15, 0.15), body, 0.62 * s, 0.46, -0.05);
    put(g, rbox(0.36, 0.08, 0.9, 0.04), body2, 0.62 * s, 0.64, -0.05);
  }
  const nose = put(g, rbox(1.12, 0.34, 0.62, 0.16), body, 0, 0.47, 0.98); nose.rotation.x = 0.16;
  put(g, rbox(0.7, 0.06, 0.5, 0.03), body2, 0, 0.66, 0.95).rotation.x = 0.16;
  const num = plane(numberTex(k.number), 0.36, 0.36); num.position.set(0, 0.56, 1.3); num.rotation.x = -0.25; g.add(num);
  put(g, new THREE.CapsuleGeometry(0.06, 1.2, 4, 10), chrome, 0, 0.32, 1.38).rotation.z = Math.PI / 2;
  put(g, rbox(1.56, 0.18, 0.22, 0.08), body2, 0, 0.42, -1.2);
  // Seat, engine and exhausts
  put(g, rbox(0.62, 0.5, 0.5, 0.18), dark, 0, 0.62, -0.42).rotation.x = -0.2;
  put(g, rbox(0.46, 0.36, 0.36, 0.1), chrome, 0.12, 0.6, -0.9);
  for (const x of [-0.12, 0.08]) put(g, cyl(0.06, 0.07, 0.4, 12), chrome, x, 0.72, -1.12).rotation.x = Math.PI / 2.4;
  // Steering wheel
  const col = put(g, cyl(0.03, 0.03, 0.5, 8), dark, 0, 0.7, 0.32); col.rotation.x = -0.9;
  const wheelRing = put(g, new THREE.TorusGeometry(0.17, 0.035, 8, 24), dark, 0, 0.88, 0.16); wheelRing.rotation.x = -0.9;
  // Wheels: small fronts, big rear slicks
  const tyre = mat('#23324A', 0.85);
  for (const [x, z, r, w] of [[0.8, 0.82, 0.3, 0.3], [-0.8, 0.82, 0.3, 0.3], [0.86, -0.82, 0.4, 0.44], [-0.86, -0.82, 0.4, 0.44]] as const) {
    const wh = new THREE.Group(); wh.position.set(x, r, z); g.add(wh);
    put(wh, tyreGeo(r, w), tyre);
    const rim = put(wh, cyl(r * 0.58, r * 0.58, w + 0.02, 18), body2); rim.rotation.z = Math.PI / 2;
    const hub = put(wh, cyl(r * 0.2, r * 0.2, w + 0.06, 12), chrome); hub.rotation.z = Math.PI / 2;
  }
  k.driver.scale.setScalar(0.5);
  k.driver.position.set(0, 0.42, -0.36);
  g.add(k.driver);
  return g;
}

// ---------------------------------------------------------------- the circuit

/** A straight piece of track along z, with kerbs and white edge lines. */
export function straight(len: number, width: number, wet = false): THREE.Group {
  const g = new THREE.Group();
  const road = new THREE.MeshStandardMaterial({ color: TT.road, roughness: wet ? 0.12 : 0.9, metalness: wet ? 0.25 : 0 });
  const r = put(g, new THREE.PlaneGeometry(width, len), road, 0, 0.01, 0, false); r.rotation.x = -Math.PI / 2;
  for (const s of [-1, 1]) {
    const line = put(g, new THREE.PlaneGeometry(0.18, len), mat(TT.line, 0.6), s * (width / 2 - 0.35), 0.02, 0, false); line.rotation.x = -Math.PI / 2;
    for (let z = -len / 2; z < len / 2; z += 1.2) put(g, rbox(0.7, 0.12, 1.2, 0.04), mat(Math.round((z + len) / 1.2) % 2 ? TT.kerbRed : TT.kerbWhite, 0.5), s * (width / 2 + 0.35), 0.06, z + 0.6, false);
  }
  return g;
}

/** TURBO TOWN, for over the start. */
export const signBoard = (w: number, h: number): THREE.Mesh => plane(signTex('flag', 'TURBO TOWN', TT.red), w, h, true);

/** The start: chequered line and an arch with five lights (lit = how many are on, red). */
export function startGantry(width: number, lit: number, green = false): THREE.Group {
  const g = new THREE.Group();
  const line = new THREE.Mesh(new THREE.PlaneGeometry(width, 1.2), new THREE.MeshStandardMaterial({ map: chequer(16, 2), roughness: 0.7 }));
  line.rotation.x = -Math.PI / 2; line.position.y = 0.025; g.add(line);
  const post = paint(TT.blue), beam = paint(TT.orange);
  for (const s of [-1, 1]) { put(g, rbox(0.7, 6, 0.7, 0.3), post, s * (width / 2 + 1), 3, 0); put(g, sphere(0.5), paint(TT.red), s * (width / 2 + 1), 6.2, 0); }
  put(g, rbox(width + 2.8, 1.4, 0.8, 0.5), beam, 0, 5.4, 0);
  const sign = plane(signTex('flag', 'TURBO TOWN', TT.red), 6.4, 1.6, true); sign.position.set(0, 5.4, 0.42); g.add(sign);
  const back = sign.clone(); back.position.z = -0.42; back.rotation.y = Math.PI; g.add(back);
  const pod = new THREE.Group(); pod.position.set(0, 4.05, 0.1); g.add(pod);
  put(pod, rbox(4.2, 0.95, 0.5, 0.3), mat(TT.ink, 0.4));
  for (let i = 0; i < 5; i++) {
    const on = green || i < lit;
    const c = green ? '#7BC74D' : '#E5484D';
    put(pod, sphere(0.3, 18, 14), new THREE.MeshStandardMaterial({ color: on ? c : '#2F3B52', emissive: c, emissiveIntensity: on ? 1.4 : 0, roughness: 0.2 }), -1.6 + i * 0.8, 0, 0.22);
  }
  return g;
}

/** A grandstand with a cheering crowd (animals with flags, or round heads in bright shirts) and a roof. */
/** `fill` is the share of seats with someone in (far-away stands need fewer people). */
export function grandstand(len: number, seed = 3, fill = 1): THREE.Group {
  const g = new THREE.Group();
  let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  // The Blender stand is 10 m long and joins end to end (seats as in prop_stand.py)
  const n10 = Math.max(1, Math.round(len / 10)), k10 = len / 10 / n10, seats: [number, number, number][] = [];
  for (let j = 0; j < n10; j++) for (let row = 0; row < 4; row++) for (let i = 0; i < 10; i++) if (rnd() < fill * 0.85) seats.push([-len / 2 + (j * 10 + 5 - 4.62 + i + 0.25 * (row % 2)) * k10, 0.6 * (row + 1) + (rnd() > 0.6 ? 0.12 : 0), -row * 1.1 + 0.1]);
  const piece = toy('prop_stand', { far: fill < 1 }), cards = piece && crowdCards(seats, rnd);
  if (piece && cards) {
    for (let j = 0; j < n10; j++) { const p = j ? piece.clone() : piece; p.scale.x = k10; p.position.x = -len / 2 + (j * 10 + 5) * k10; g.add(p); }
    g.add(cards);
    return g;
  }
  for (let row = 0; row < 4; row++) put(g, new THREE.BoxGeometry(len, 0.6, 1.2), mat(row % 2 ? '#FFFFFF' : '#CBD5E1', 0.6), 0, 0.3 + row * 0.6, -row * 1.1);
  const shirts = [TT.red, TT.orange, TT.yellow, TT.lime, TT.teal, TT.blue, TT.purple, TT.pink];
  const skin = ['#F6D2B4', '#E2A97F', '#B97A55', '#8A5A3C', '#FBE2CF'];
  const n = Math.floor(len / 0.7) * 4;
  // Low-poly people: they are small and far away, and a long stand holds hundreds
  const bodyGeo = new THREE.CapsuleGeometry(0.2, 0.22, 1, 6), headGeo = new THREE.SphereGeometry(0.2, 7, 4);
  const bodies = new THREE.InstancedMesh(bodyGeo, mat('#FFFFFF', 0.5), n), heads = new THREE.InstancedMesh(headGeo, mat('#FFFFFF', 0.5), n);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  let k = 0;
  for (let row = 0; row < 4; row++) for (let i = 0; i < Math.floor(len / 0.7); i++) {
    if (fill < 1 && rnd() > fill) continue;
    const x = -len / 2 + 0.35 + i * 0.7 + (rnd() - 0.5) * 0.15, y = 0.6 + row * 0.6, z = -row * 1.1 + 0.1;
    const cheer = rnd() > 0.6 ? 0.15 : 0;
    m.makeTranslation(x, y + 0.3 + cheer, z); bodies.setMatrixAt(k, m); bodies.setColorAt(k, c.set(shirts[Math.floor(rnd() * shirts.length)]));
    m.makeTranslation(x, y + 0.72 + cheer, z); heads.setMatrixAt(k, m); heads.setColorAt(k, c.set(skin[Math.floor(rnd() * skin.length)]));
    k++;
  }
  bodies.count = heads.count = k;
  bodies.castShadow = heads.castShadow = true;
  g.add(bodies, heads);
  // Striped roof on posts
  for (const x of [-len / 2, len / 2]) put(g, cyl(0.12, 0.12, 4.4, 10), mat('#FFFFFF', 0.4), x, 2.6, -3.4);
  // Plain boxes: a long stand has dozens of stripes
  const slabGeo = new THREE.BoxGeometry(1.5, 0.2, 4.6);
  for (let i = 0; i < Math.ceil(len / 1.5); i++) put(g, slabGeo, paint(i % 2 ? TT.red : '#FFFFFF'), -len / 2 + 0.75 + i * 1.5, 4.8, -1.9).rotation.x = 0.12;
  return g;
}

/** A string of triangle flags between two points. */
export function bunting(a: THREE.Vector3, b: THREE.Vector3, n = 14): THREE.Group {
  const g = new THREE.Group();
  const cols = [TT.red, TT.sky, '#FFFFFF', TT.orange];
  const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.25, 0, 0), new THREE.Vector3(0.25, 0, 0), new THREE.Vector3(0, -0.5, 0)]);
  geo.computeVertexNormals();
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * 0.8;
    const f = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide, roughness: 0.6 }));
    f.position.copy(p); f.lookAt(p.clone().add(new THREE.Vector3(b.z - a.z, 0, a.x - b.x))); g.add(f);
  }
  return g;
}

/** A stack of tyres with a red and white band (soft barrier). */
export function tyreStack(): THREE.Group {
  const made = toy('kit_trackside', { node: 'tyre_stack', far: true });
  if (made) return made;
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) put(g, new THREE.TorusGeometry(0.42, 0.2, 10, 20), mat(i === 1 ? TT.red : '#23324A', 0.8), 0, 0.2 + i * 0.36, 0).rotation.x = Math.PI / 2;
  return g;
}
export function trafficCone(): THREE.Group {
  const made = toy('kit_trackside', { node: 'cone' });
  if (made) { made.scale.setScalar(1.45); return made; }
  const g = new THREE.Group();
  put(g, rbox(0.6, 0.08, 0.6, 0.03), mat(TT.orange, 0.5), 0, 0.04, 0);
  put(g, cone(0.24, 0.8, 16), paint(TT.orange), 0, 0.46, 0);
  put(g, cyl(0.16, 0.19, 0.12, 16), mat('#FFFFFF', 0.4), 0, 0.5, 0);
  return g;
}

// ---------------------------------------------------------------- scenery

export function lollipopTree(colour = TT.grassDark, h = 2.4): THREE.Group {
  const g = new THREE.Group();
  put(g, cyl(0.14, 0.2, h, 10), mat('#A86B3C', 0.7), 0, h / 2, 0);
  put(g, sphere(1.1, 16, 11), paint(colour), 0, h + 0.7, 0);
  put(g, sphere(0.35, 10, 6), paint('#FFFFFF'), 0.45, h + 1.2, 0.6).scale.set(1, 0.6, 1);
  return g;
}
export function cloud(): THREE.Group {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 1, emissive: '#FFFFFF', emissiveIntensity: 0.35 });
  for (const [x, y, r] of [[0, 0, 2.2], [2.2, -0.3, 1.7], [-2.1, -0.4, 1.6], [0.9, 1.1, 1.5]] as const) { const s = new THREE.Mesh(sphere(r, 18, 12), m); s.position.set(x, y, 0); g.add(s); }
  return g;
}
export function hill(r: number, colour: string): THREE.Mesh {
  const m = new THREE.Mesh(sphere(r, 28, 16), mat(colour, 0.9));
  m.scale.y = 0.45; m.receiveShadow = true;
  return m;
}
export function lampPost(on = false): THREE.Group {
  const g = new THREE.Group();
  put(g, cyl(0.1, 0.14, 4, 10), mat(TT.ink, 0.4), 0, 2, 0);
  put(g, sphere(0.38, 16, 12), new THREE.MeshStandardMaterial({ color: '#FFF1A8', emissive: '#FFF1A8', emissiveIntensity: on ? 2.2 : 0.2, roughness: 0.2 }), 0, 4.2, 0);
  if (on) { const l = new THREE.PointLight('#FFF1A8', 14, 12, 1.6); l.position.y = 4; g.add(l); }
  return g;
}

/** A rounded toy building with windows, a door, a roof slab and a picture sign. */
export function building(o: { w: number; h: number; d: number; colour: string; roof: string; sign?: { pic: SignPic; word: string; bg: string }; glass?: boolean; door?: 'arch' | 'roller' | 'glass' }): THREE.Group {
  const g = new THREE.Group();
  put(g, rbox(o.w, o.h, o.d, 0.5), paint(o.colour), 0, o.h / 2, 0);
  put(g, rbox(o.w + 0.6, 0.5, o.d + 0.6, 0.25), paint(o.roof), 0, o.h + 0.2, 0);
  const glass = new THREE.MeshPhysicalMaterial({ color: '#BFE6FF', roughness: 0.05, clearcoat: 1, emissive: '#3BA7E8', emissiveIntensity: 0.12 });
  const front = o.d / 2 + 0.02;
  if (o.glass) {
    put(g, rbox(o.w - 1, o.h * 0.62, 0.12, 0.05), glass, 0, o.h * 0.38, front);
    for (let x = -o.w / 2 + 0.5; x <= o.w / 2 - 0.5; x += (o.w - 1) / 4) put(g, rbox(0.12, o.h * 0.64, 0.18, 0.04), mat('#FFFFFF', 0.4), x, o.h * 0.38, front + 0.02);
  } else {
    const cols = Math.max(2, Math.floor(o.w / 2.2));
    for (let i = 0; i < cols; i++) {
      const x = -o.w / 2 + (i + 0.5) * (o.w / cols);
      if (Math.abs(x) < 1.4 && o.door) continue;
      put(g, rbox(1.1, 1.1, 0.16, 0.25), glass, x, o.h * 0.62, front);
      put(g, rbox(1.3, 0.16, 0.24, 0.06), mat('#FFFFFF', 0.4), x, o.h * 0.62 - 0.62, front + 0.04);
    }
  }
  if (o.door === 'roller') {
    put(g, rbox(2.8, 2.6, 0.12, 0.2), mat('#FFFFFF', 0.5), 0, 1.3, front);
    for (let y = 0.3; y < 2.6; y += 0.35) put(g, rbox(2.7, 0.05, 0.16, 0.02), mat('#CBD5E1', 0.5), 0, y, front + 0.02);
  } else if (o.door === 'arch') {
    put(g, rbox(1.4, 2.2, 0.14, 0.5), paint(TT.ink), 0, 1.1, front);
  }
  if (o.sign) {
    const s = plane(signTex(o.sign.pic, o.sign.word, o.sign.bg), Math.min(o.w - 0.6, 6), Math.min(o.w - 0.6, 6) / 4, true);
    s.position.set(0, o.h - 0.15, front + 0.12); g.add(s);
  }
  return g;
}

/** A round turntable podium (showroom). */
export function podium(r: number, colour = TT.purple): THREE.Group {
  const g = new THREE.Group();
  put(g, cyl(r, r + 0.15, 0.35, 40), paint(colour), 0, 0.17, 0);
  put(g, cyl(r - 0.2, r - 0.2, 0.06, 40), mat('#FFFFFF', 0.3), 0, 0.37, 0);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; put(g, sphere(0.09, 8, 6), new THREE.MeshStandardMaterial({ color: '#FFF1A8', emissive: '#FFF1A8', emissiveIntensity: 1.2 }), Math.cos(a) * (r + 0.05), 0.2, Math.sin(a) * (r + 0.05), false); }
  return g;
}

/** Rain: falling streaks (a light LineSegments cloud) to move each frame. */
/** Soft snowflakes drifting down (dots, not streaks), in a box that follows the camera. */
export function snowfall(area: number, count = 1400): { obj: THREE.Points; update(dt: number): void } {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) pos.set([(Math.random() - 0.5) * area, Math.random() * 18, (Math.random() - 0.5) * area], i * 3);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d')!; const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  const obj = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.28, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, color: '#FFFFFF' }));
  let t = 0;
  return {
    obj,
    update(dt) {
      t += dt;
      const a = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < count; i++) {
        let y = a.getY(i) - dt * (1.6 + (i % 5) * 0.25);
        if (y < 0) y += 18;
        a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(t * 1.3 + i) * dt * 0.4);
      }
      a.needsUpdate = true;
    },
  };
}

export function rain(area: number, count = 1600): { obj: THREE.LineSegments; update(dt: number): void } {
  const pos = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) { const x = (Math.random() - 0.5) * area, y = Math.random() * 18, z = (Math.random() - 0.5) * area; pos.set([x, y, z, x - 0.05, y - 0.7, z], i * 6); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const obj = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#BFE6FF', transparent: true, opacity: 0.55 }));
  return {
    obj,
    update(dt) {
      const a = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < count; i++) { let y = a.getY(i * 2) - dt * 22; if (y < 0) y += 18; a.setY(i * 2, y); a.setY(i * 2 + 1, y - 0.7); }
      a.needsUpdate = true;
    },
  };
}
