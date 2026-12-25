/** Bolt's paint jobs and hats from the Paint and Hat Shop, and Bolt dressed in them. */
import * as THREE from 'three';
import { mesh } from '../../core/engine';
import { PAL } from '../../core/palette';
import { spendCoins } from '../../core/rewards';
import { commit } from '../../core/state';
import type { Profile } from '../../core/types';
import { at, box, drum, paint } from './hubModels';
import { jobHat } from './jobs';
import { flower, PAL as BOT, type Robot } from './models';
import { progress, totals, type BoltProgress } from './progress';
import { lightRobot } from './robots';

export interface Paint { id: string; name: string; price: number; colour: string; with?: 'stripes' | 'sparkle' }
export const PAINTS: Paint[] = [
  { id: 'blue', name: 'Bolt Blue', price: 0, colour: PAL.blue },
  { id: 'yellow', name: 'Sunny Yellow', price: 20, colour: PAL.yellow },
  { id: 'pink', name: 'Berry Pink', price: 20, colour: PAL.pink },
  { id: 'mint', name: 'Mint', price: 30, colour: PAL.mint },
  { id: 'lilac', name: 'Lilac', price: 30, colour: PAL.lilac },
  { id: 'orange', name: 'Orange', price: 40, colour: PAL.orange },
  { id: 'stripes', name: 'Stripes', price: 50, colour: PAL.blue, with: 'stripes' },
  { id: 'sparkle', name: 'Sparkle', price: 60, colour: PAL.blue, with: 'sparkle' },
];

export interface Hat { id: string; name: string; price: number; /** Not for sale: the Tinkerbot who brings it, when it comes home from a bonus level. */ from?: string }
export const HATS: Hat[] = [
  { id: 'propeller', name: 'Propeller cap', price: 30 },
  { id: 'straw', name: 'Straw hat', price: 30 },
  { id: 'chef', name: 'Chef hat', price: 40 },
  { id: 'flowers', name: 'Flower crown', price: 40 },
  { id: 'explorer', name: 'Explorer hat', price: 50 },
  { id: 'bobble', name: 'Bobble hat', price: 50 },
  { id: 'crown', name: 'Tiny crown', price: 70 },
  { id: 'cone', name: 'Traffic cone', price: 80 },
  { id: 'mushroom', name: 'Mushroom hat', price: 0, from: 'bouncer' },
  { id: 'bubbles', name: 'Bubble hat', price: 0, from: 'bubbler' },
  { id: 'queen', name: "Queen Bee's flower crown", price: 0, from: 'queengardener' },
];

export type Look = Pick<BoltProgress['looks'], 'paint' | 'hat'>;
export const paintOf = (id: string): Paint => PAINTS.find((p) => p.id === id) ?? PAINTS[0];
export type LookKind = 'paint' | 'hat';
const item = (kind: LookKind, id: string) => (kind === 'paint' ? PAINTS : HATS).find((x) => x.id === id);

/** Still a secret: its Tinkerbot isn't home. */
export const secretHat = (p: Profile, id: string): boolean => { const by = HATS.find((x) => x.id === id)?.from; return !!by && !totals(p).rescued.includes(by); };
export const ownsLook = (p: Profile, kind: LookKind, id: string): boolean => (kind === 'hat' && secretHat(p, id) ? false : item(kind, id)?.price === 0) || progress(p).looks.owned.includes(`${kind}:${id}`);

/** Puts on something that is theirs already. A hat can also be taken off. */
export function wearLook(p: Profile, kind: LookKind, id: string | null): boolean {
  const { looks } = progress(p);
  if (id === null) { if (kind === 'paint') return false; looks.hat = null; }
  else if (!item(kind, id) || !ownsLook(p, kind, id)) return false;
  else if (kind === 'paint') looks.paint = id;
  else looks.hat = id;
  commit();
  return true;
}

/** Buys it with town coins, once, and puts it on. */
export function buyLook(p: Profile, kind: LookKind, id: string): 'bought' | 'owned' | 'coins' | 'unknown' {
  const it = item(kind, id);
  if (!it) return 'unknown';
  if (ownsLook(p, kind, id)) return 'owned';
  if (kind === 'hat' && secretHat(p, id)) return 'unknown';
  if (!spendCoins(it.price, p)) return 'coins';
  progress(p).looks.owned.push(`${kind}:${id}`);
  wearLook(p, kind, id);
  return 'bought';
}

const ball = (c: string, r: number, squash = 1) => { const m = mesh(new THREE.SphereGeometry(r, 18, 14), paint(c)); m.scale.y = squash; return m; };

/** A hat for a robot's head: it sits round the lamp. */
export function hatModel(id: string): THREE.Group {
  if (id === 'straw') return jobHat('straw', PAL.butter);
  if (id === 'chef') return jobHat('chef', PAL.white);
  const g = new THREE.Group();
  if (id === 'propeller') {
    g.add(jobHat('cap', PAL.red).children[0], at(ball(PAL.yellow, 0.3, 0.86), 0, 0.02, 0), at(mesh(drum(0.035, 0.24, 10), paint(PAL.navy)), 0, 0.36, 0));
    const fan = new THREE.Group();
    [PAL.green, PAL.blue].forEach((c, i) => fan.add(at(mesh(box(0.34, 0.04, 0.14, 0.02), paint(c)), i ? 0.18 : -0.18, 0, 0)));
    fan.name = 'fan';
    g.add(at(fan, 0, 0.48, 0));
  } else if (id === 'flowers') {
    const band = mesh(new THREE.TorusGeometry(0.33, 0.05, 10, 28), paint(PAL.leaf)); band.rotation.x = Math.PI / 2;
    g.add(at(band, 0, 0.03, 0));
    [PAL.pink, PAL.yellow, PAL.white, PAL.lilac, PAL.red, PAL.sky, PAL.pink, PAL.yellow].forEach((c, i) => {
      const f = flower(c), a = (i / 8) * Math.PI * 2, one = new THREE.Group();
      f.scale.setScalar(0.62); f.position.y = -0.14;
      one.add(f); one.rotation.set(Math.cos(a) * 0.7, 0, -Math.sin(a) * 0.7);
      g.add(at(one, Math.sin(a) * 0.33, 0.05, Math.cos(a) * 0.33));
    });
  } else if (id === 'explorer') {
    g.add(at(mesh(drum(0.52, 0.06, 28), paint(PAL.wood)), 0, 0.02, 0), at(mesh(new THREE.CylinderGeometry(0.25, 0.32, 0.3, 24), paint(PAL.oak)), 0, 0.18, 0), at(mesh(drum(0.325, 0.08, 24), paint(PAL.teal)), 0, 0.09, 0));
  } else if (id === 'bobble') {
    g.add(at(ball(PAL.red, 0.37, 0.85), 0, 0, 0), at(mesh(drum(0.395, 0.13, 26), paint(PAL.cream)), 0, 0.03, 0), at(mesh(drum(0.345, 0.07, 26), paint(PAL.cream)), 0, 0.16, 0), at(ball(PAL.cream, 0.13), 0, 0.4, 0));
  } else if (id === 'crown') {
    g.add(at(mesh(drum(0.27, 0.13, 24), paint(PAL.yellow)), 0, 0.06, 0));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, x = Math.sin(a) * 0.23, z = Math.cos(a) * 0.23; g.add(at(mesh(new THREE.ConeGeometry(0.08, 0.2, 10), paint(PAL.yellow)), x, 0.21, z), at(ball([PAL.red, PAL.teal, PAL.pink][i % 3], 0.045), x, 0.33, z)); }
  } else if (id === 'cone') {
    g.add(at(mesh(box(0.72, 0.07, 0.72, 0.03), paint(PAL.orange)), 0, 0.03, 0));
    // Orange, white, orange, white, orange, each a slice of one cone
    for (let i = 0; i < 5; i++) { const r = (k: number) => 0.29 - k * 0.043; g.add(at(mesh(new THREE.CylinderGeometry(r(i + 1), r(i), 0.13, 22), paint(i % 2 ? PAL.white : PAL.orange)), 0, 0.12 + i * 0.13, 0)); }
  }
  else if (id === 'mushroom') {
    const cap = mesh(new THREE.SphereGeometry(0.5, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2), paint(PAL.red)); cap.scale.y = 0.8;
    g.add(at(cap, 0, 0.08, 0), at(mesh(drum(0.5, 0.06, 26), paint(PAL.cream)), 0, 0.07, 0));
    for (let i = 0; i < 7; i++) { const a = i * 1.05, up = i === 6 ? Math.PI / 2 : 0.62, d = ball(PAL.white, 0.085, 0.6); g.add(at(d, Math.sin(a) * Math.cos(up) * 0.5, 0.08 + Math.sin(up) * 0.4, Math.cos(a) * Math.cos(up) * 0.5)); }
  } else if (id === 'bubbles') {
    g.add(at(mesh(drum(0.36, 0.1, 26), paint(PAL.teal)), 0, 0.03, 0));
    [[0, 0.24, 0, 0.23], [0.2, 0.2, 0.1, 0.16], [-0.2, 0.2, 0.08, 0.17], [0.05, 0.16, -0.22, 0.17], [-0.1, 0.44, 0.04, 0.13], [0.12, 0.46, -0.04, 0.1], [0.02, 0.6, 0.02, 0.07]].forEach(([x, y, z, r], i) => g.add(at(ball(i % 3 === 1 ? PAL.mint : i % 3 ? PAL.sky : PAL.glass, r), x, y, z)));
  }
  else if (id === 'queen') {
    g.add(at(mesh(drum(0.42, 0.16, 6), paint(PAL.yellow)), 0, 0.06, 0), at(mesh(drum(0.34, 0.17, 6), paint(PAL.orange)), 0, 0.065, 0));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, x = Math.cos(a) * 0.4, z = Math.sin(a) * 0.4; g.add(at(mesh(new THREE.ConeGeometry(0.1, 0.26, 6), paint(PAL.yellow)), x, 0.24, z)); for (let k = 0; k < 5; k++) { const b = (k / 5) * Math.PI * 2; g.add(at(ball([PAL.pink, PAL.white, PAL.lilac][i % 3], 0.05), x * 1.12 - Math.sin(a) * Math.cos(b) * 0.075, 0.1 + Math.sin(b) * 0.075, z * 1.12 + Math.cos(a) * Math.cos(b) * 0.075)); } g.add(at(ball(PAL.yellow, 0.04), x * 1.17, 0.1, z * 1.17)); }
  }
  g.position.y = 0.29;
  return g;
}

/** White bands, or little gold flecks, over the plain paint. */
function pattern(r: Robot, kind: 'stripes' | 'sparkle') {
  if (kind === 'stripes') {
    for (const x of [-0.2, 0.2]) r.head.add(at(mesh(box(0.13, 0.632, 0.632, 0.06), paint(PAL.white)), x, 0, -0.004));
    r.body.add(at(mesh(box(0.672, 0.1, 0.512, 0.05), paint(PAL.white)), 0, 0.46, 0), at(mesh(box(0.672, 0.1, 0.512, 0.05), paint(PAL.white)), 0, 0.68, 0));
    return;
  }
  // Even dots over the back, the sides and the top, never on the screen
  for (let i = 0; i < 46; i++) {
    const y = 1 - ((i + 0.5) / 46) * 2, a = i * 2.39996, k = Math.sqrt(1 - y * y), d = new THREE.Vector3(Math.sin(a) * k, y, Math.cos(a) * k);
    const onHead = i % 3 !== 0, half = onHead ? [0.4, 0.31, 0.31] : [0.33, 0.23, 0.25];
    if (d.z > 0.35 && onHead) continue;
    // A rounded box, near enough: between a ball and a box
    const s = Math.pow(Math.abs(d.x / half[0]) ** 5 + Math.abs(d.y / half[1]) ** 5 + Math.abs(d.z / half[2]) ** 5, -0.2);
    const dot = mesh(new THREE.SphereGeometry(i % 2 ? 0.022 : 0.032, 8, 6), paint(PAL.yellow));
    dot.position.copy(d).multiplyScalar(s * 0.985);
    if (onHead) r.head.add(dot); else { dot.position.y += 0.58; r.body.add(dot); }
  }
}

/** Bolt, painted and dressed. `springs` puts the Spring Boots on. */
export function boltModel(look: Look = { paint: 'blue', hat: null }, scale = 0.92, springs = false): Robot {
  const p = paintOf(look.paint);
  let fan: THREE.Object3D | undefined;
  const r = lightRobot(p.id === 'blue' ? BOT.boltBlue : p.colour, scale, { kind: 'bolt' }, (g) => {
    if (p.with) pattern(g, p.with);
    if (springs) for (const l of g.legs) for (const y of [-0.12, -0.19]) { const c = mesh(new THREE.TorusGeometry(0.12, 0.028, 8, 18), paint(PAL.yellow)); c.rotation.x = Math.PI / 2; l.add(at(c, 0, y, 0)); }
    if (!look.hat) return;
    const hat = hatModel(look.hat);
    fan = hat.getObjectByName('fan');
    g.head.add(hat);
    if (fan) { hat.remove(fan); fan.position.y += hat.position.y; }
  });
  if (fan) { r.head.add(fan); const f = fan; f.children[0].onBeforeRender = () => { f.rotation.y = performance.now() / 160; }; }
  return r;
}
