/**
 * What each Tinkerbot does at home. Once it's rescued it stands at its own spot on Workshop
 * Island, busy with its tool, and the thing it makes stays there for good: a painted stripe,
 * a flowerbed, a bun stall. All of it comes from who has been rescued, so nothing is saved.
 */
import * as THREE from 'three';
import { mesh } from '../../core/engine';
import { PAL } from '../../core/palette';
import { at, box, drum, paint } from './hubModels';
import { flower } from './models';

export type HatKind = 'beret' | 'straw' | 'chef' | 'hard' | 'cap';
export interface Job {
  /** For its page in the Bot Book. */
  name: string;
  /** Where it stands: x, z, and which way it faces (0 is towards the camera). */
  at: [x: number, z: number, turn: number];
  hat: HatKind;
  hatColour: string;
  /** What it says when you come by. */
  line: string;
  /** What it has made, round its feet. Only things in `live` move. */
  make(put: (o: THREE.Object3D, x: number, y: number, z: number, turn?: number) => THREE.Object3D, live: (o: THREE.Object3D, move: (t: number) => void) => void): void;
}

type Put = Parameters<Job['make']>[0];
const block = (c: string, w: number, h: number, d: number, r?: number) => mesh(box(w, h, d, r), paint(c));
const can = (c: string, r: number, h: number, seg?: number) => mesh(drum(r, h, seg), paint(c));
const ball = (c: string, r: number) => mesh(new THREE.SphereGeometry(r, 16, 12), paint(c));
const cone = (c: string, r: number, h: number) => mesh(new THREE.ConeGeometry(r, h, 16), paint(c));
/** A little table with things along the top. */
function table(put: Put, x: number, z: number, w: number, things: THREE.Object3D[], up = 0) {
  put(block(PAL.oak, w, 0.12, 0.7), x, 0.62, z);
  for (const k of [-1, 1]) put(block(PAL.wood, 0.12, 0.6, 0.6), x + k * (w / 2 - 0.12), 0.3, z);
  things.forEach((t, i) => put(t, x + (things.length > 1 ? (i / (things.length - 1) - 0.5) * (w - 0.45) : 0), 0.68 + up, z));
}
const awning = (put: Put, x: number, z: number, w: number, c: string) => {
  for (const k of [-1, 1]) put(can(PAL.cream, 0.05, 1.7, 10), x + k * (w / 2 - 0.05), 0.85, z - 0.3);
  const n = 6; for (let i = 0; i < n; i++) { const s = block(i % 2 ? PAL.cream : c, w / n + 0.01, 0.08, 1, 0.03); s.rotation.x = 0.3; put(s, x + (i - (n - 1) / 2) * (w / n), 1.75, z); }
};
const bed = (put: Put, x: number, z: number, w: number, d: number) => { put(block(PAL.oak, w, 0.3, d), x, 0.15, z); put(block(PAL.wood, w - 0.2, 0.06, d - 0.2, 0.02), x, 0.31, z); };
const pot = (c: string, r = 0.2) => { const g = new THREE.Group(); g.add(at(mesh(new THREE.CylinderGeometry(r, r * 0.7, r * 1.7, 18), paint(c)), 0, r * 0.85, 0), at(can(c, r * 1.15, r * 0.4, 18), 0, r * 1.7, 0)); return g; };
const wheel = (r: number) => { const g = new THREE.Group(); const w = can(PAL.navy, r, 0.12, 20); w.rotation.x = Math.PI / 2; const hub = can(PAL.yellow, r * 0.4, 0.16, 14); hub.rotation.x = Math.PI / 2; g.add(w, hub); return g; };
const group = (...o: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...o); return g; };
const posts = (put: Put, x: number, z: number, n: number, gap: number) => { for (let i = 0; i < n; i++) put(block(PAL.cream, 0.2, 0.9, 0.12), x + i * gap, 0.45, z); for (const y of [0.3, 0.62]) put(block(PAL.cream, n * gap, 0.1, 0.08), x + ((n - 1) * gap) / 2, y, z - 0.05); };

const jar = (c: string) => group(at(can(c, 0.16, 0.26, 16), 0, 0.13, 0), at(can(PAL.oak, 0.14, 0.07, 16), 0, 0.29, 0));
const skep = (r: number) => group(...[0, 1, 2, 3].map((i) => at(can(i % 2 ? PAL.oak : PAL.yellow, r * (1 - i * 0.2), r * 0.42, 22), 0, r * 0.21 + i * r * 0.4, 0)), at(ball(PAL.ink, r * 0.24), 0, r * 0.3, r * 0.88));

export const JOBS: Record<string, Job> = {
  painter: { name: 'Dotty the Painter', at: [-2.2, -9.7, Math.PI], hat: 'beret', hatColour: PAL.blue, line: 'I painted a pink stripe!',
    make(put) { put(block(PAL.pink, 2.05, 0.42, 0.06, 0.03), -0.1, 1.02, -0.86); const p = pot(PAL.silver, 0.16); p.add(at(can(PAL.pink, 0.14, 0.03, 16), 0, 0.31, 0)); put(p, -0.8, 0, -0.25); } },
  gardener: { name: 'Sprig the Gardener', at: [-8, 14, 0.5], hat: 'straw', hatColour: PAL.butter, line: 'My flowers are growing!',
    make(put) { bed(put, 1.4, 0.2, 1.9, 1.2); [PAL.pink, PAL.yellow, PAL.lilac, PAL.red, PAL.white, PAL.sky].forEach((c, i) => put(flower(c), 0.8 + (i % 3) * 0.6, 0.3, -0.1 + Math.floor(i / 3) * 0.55)); } },
  baker: { name: 'Crumb the Baker', at: [-13, 13, 0.35], hat: 'chef', hatColour: PAL.white, line: 'Fresh buns!',
    make(put) { table(put, 1.35, 0.1, 1.9, [0, 1, 2, 3].map(() => { const b = ball(PAL.oak, 0.17); b.scale.y = 0.7; const g = group(b, at(ball(PAL.red, 0.05), 0, 0.13, 0)); return g; }), 0.1); awning(put, 1.35, 0.1, 2.1, PAL.yellow); } },
  builder: { name: 'Tapper the Builder', at: [-6, 16.4, 0.6], hat: 'hard', hatColour: PAL.yellow, line: 'Tap, tap! A new fence!',
    make(put) { posts(put, 0.75, 0.45, 5, 0.42); } },
  tidy: { name: 'Dusty the Tidy-upper', at: [-9.4, 17, 0.5], hat: 'cap', hatColour: PAL.teal, line: 'All neat and tidy!',
    make(put) { put(block(PAL.blue, 0.7, 0.6, 0.6), 0.95, 0.3, 0); put(block(PAL.red, 0.6, 0.5, 0.55), 1.7, 0.25, 0.05); put(block(PAL.yellow, 0.55, 0.45, 0.5), 1, 0.82, 0, 0.2); } },
  chef: { name: 'Ladle the Chef', at: [-16, 11, 0.6], hat: 'chef', hatColour: PAL.white, line: 'Yum! Hot soup!',
    make(put, live) {
      for (let i = 0; i < 7; i++) put(ball(PAL.stone, 0.17), 1.2 + Math.cos(i * 0.9) * 0.55, 0.08, 0.3 + Math.sin(i * 0.9) * 0.55);
      put(can(PAL.navy, 0.48, 0.5, 24), 1.2, 0.42, 0.3); put(can(PAL.orange, 0.42, 0.04, 24), 1.2, 0.68, 0.3);
      const puffs = [0, 1, 2].map(() => ball(PAL.white, 0.12)), g = group(...puffs); put(g, 1.2, 0.8, 0.3);
      live(g, (t) => puffs.forEach((p, i) => { const k = (t * 0.45 + i / 3) % 1; p.position.set(Math.sin(k * 5 + i) * 0.14, k * 1.1, 0); p.scale.setScalar(Math.sin(k * Math.PI) + 0.01); }));
    } },
  mechanic: { name: 'Spanner the Mechanic', at: [-13, 3, 0.4], hat: 'cap', hatColour: PAL.red, line: 'This cart is good as new!',
    make(put) { put(block(PAL.red, 1.5, 0.45, 0.8), 1.5, 0.62, -0.1); for (const x of [1, 2]) put(wheel(0.32), x, 0.32, 0.38); put(block(PAL.wood, 0.9, 0.08, 0.1), 0.45, 0.5, -0.1, 0.2); for (const [x, c] of [[1.2, PAL.silver], [1.75, PAL.yellow]] as const) { const w = can(c, 0.24, 0.14, 8); w.rotation.z = 0.4; put(w, x, 0.95, -0.1); } } },
  florist: { name: 'Posy the Florist', at: [-4, 14, 0.4], hat: 'straw', hatColour: PAL.pink, line: 'Pick a flower!',
    make(put) { [PAL.terracotta, PAL.blue, PAL.teal].forEach((c, i) => { const p = pot(c, 0.2); for (let k = 0; k < 3; k++) p.add(at(flower([PAL.red, PAL.yellow, PAL.lilac][(i + k) % 3]), Math.sin(k * 2.1) * 0.1, 0.22, Math.cos(k * 2.1) * 0.1)); put(p, 0.8 + i * 0.55, 0, 0.15 + (i % 2) * 0.3); }); } },
  pastry: { name: 'Tartlet the Pastry Chef', at: [-9, 11, 0.45], hat: 'chef', hatColour: PAL.pink, line: 'A tart for you!',
    make(put) { table(put, 1.35, 0.15, 1.9, [PAL.red, PAL.purple, PAL.orange, PAL.pink].map((c) => { const g = group(at(can(PAL.oak, 0.18, 0.1, 16), 0, 0.05, 0), at(can(c, 0.14, 0.06, 16), 0, 0.11, 0), at(ball(PAL.white, 0.06), 0, 0.17, 0)); return g; })); } },
  kite: { name: 'Swoop the Kite Maker', at: [-12, -13, 0.4], hat: 'cap', hatColour: PAL.yellow, line: 'Look up! My kite!',
    make(put, live) {
      put(can(PAL.wood, 0.07, 0.8, 10), 1.1, 0.4, 0.2);
      const face = new THREE.Shape([[0, 0.75], [0.55, 0.12], [0, -0.85], [-0.55, 0.12]].map(([x, y]) => new THREE.Vector2(x, y)));
      const sail = mesh(new THREE.ExtrudeGeometry(face, { depth: 0.05, bevelEnabled: false }), paint(PAL.red)), kite = group(sail, at(block(PAL.yellow, 0.06, 1.55, 0.04, 0.01), 0, -0.05, 0.06), at(block(PAL.yellow, 1.05, 0.06, 0.04, 0.01), 0, 0.12, 0.07));
      const bows = [0, 1, 2].map((i) => block(i % 2 ? PAL.red : PAL.yellow, 0.26, 0.12, 0.05, 0.02)); kite.add(...bows);
      const string = mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 5), paint(PAL.white)); string.castShadow = false;
      const g = group(kite, string); put(g, 1.1, 0.8, 0.2);
      const end = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      live(g, (t) => {
        kite.position.set(0.8 + Math.sin(t * 0.8) * 0.5, 3.3 + Math.sin(t * 1.3) * 0.25, -0.6); kite.rotation.z = Math.sin(t * 0.8) * 0.25;
        bows.forEach((b, i) => b.position.set(Math.sin(t * 3 - i) * 0.08, -1.05 - i * 0.3, 0));
        end.copy(kite.position); string.scale.y = end.length(); string.position.copy(end).multiplyScalar(0.5); string.quaternion.setFromUnitVectors(up, end.normalize());
      });
    } },
  potter: { name: 'Clay the Potter', at: [-9, -12.6, 0.4], hat: 'beret', hatColour: PAL.terracotta, line: 'I made some pots!',
    make(put) { put(block(PAL.oak, 1.7, 0.14, 0.6), 1.3, 0.45, 0); for (const x of [0.6, 2]) put(block(PAL.wood, 0.14, 0.4, 0.5), x, 0.2, 0); [[PAL.terracotta, 0.2], [PAL.teal, 0.15], [PAL.brick, 0.22]].forEach(([c, r], i) => put(pot(c as string, r as number), 0.75 + i * 0.55, 0.52, 0)); } },
  jam: { name: 'Jammy the Jam Maker', at: [-15, -11, 0.45], hat: 'chef', hatColour: PAL.lilac, line: 'Cloudberry jam!',
    make(put) { table(put, 1.3, 0.1, 1.8, [PAL.red, PAL.purple, PAL.orange, PAL.pink].map((c) => group(at(can(c, 0.14, 0.26, 16), 0, 0.13, 0), at(can(PAL.cream, 0.155, 0.08, 16), 0, 0.3, 0)))); } },
  tailor: { name: 'Stitch the Tailor', at: [-5, -5.4, 0.4], hat: 'beret', hatColour: PAL.pink, line: 'Flags for our island!',
    make(put) { for (const x of [0.6, 3]) put(can(PAL.wood, 0.06, 1.7, 10), x, 0.85, -0.2); for (let i = 0; i < 6; i++) { const c = cone([PAL.red, PAL.yellow, PAL.teal][i % 3], 0.19, 0.42); c.rotation.x = Math.PI; c.scale.z = 0.25; put(c, 0.85 + i * 0.38, 1.42 - Math.sin(((i + 0.5) / 6) * Math.PI) * 0.22, -0.2); } } },
  beekeeper: { name: 'Bumble the Beekeeper', at: [-17, -1, 0.5], hat: 'straw', hatColour: PAL.yellow, line: 'Buzz! Lots of honey!',
    make(put, live) {
      [0.95, 1.95].forEach((x, k) => { [0.42, 0.38, 0.3, 0.18].forEach((r, i) => put(can(i % 2 ? PAL.oak : PAL.yellow, r, 0.24, 20), x, 0.42 + i * 0.22, 0.1 + k * 0.2)); put(block(PAL.wood, 0.8, 0.12, 0.7), x, 0.26, 0.1 + k * 0.2); const d = can(PAL.ink, 0.09, 0.04, 14); d.rotation.x = Math.PI / 2; put(d, x, 0.5, 0.52 + k * 0.2); });
      const bees = [0, 1, 2].map(() => group(ball(PAL.yellow, 0.07), at(ball(PAL.ink, 0.045), 0.06, 0, 0), at(ball(PAL.white, 0.04), 0, 0.07, 0))), g = group(...bees); put(g, 1.45, 0.9, 0.4);
      live(g, (t) => bees.forEach((b, i) => { const a = t * 1.6 + i * 2.1; b.position.set(Math.cos(a) * 0.9, 0.35 + Math.sin(a * 2.3) * 0.2, Math.sin(a) * 0.5); b.rotation.y = -a - Math.PI / 2; }));
    } },
  toymaker: { name: 'Choo the Toymaker', at: [3.6, -5, 0.4], hat: 'cap', hatColour: PAL.purple, line: 'A little train! Choo choo!',
    make(put) { put(block(PAL.oak, 2, 0.12, 0.8), 1.4, 0.4, 0.1); for (const x of [0.6, 2.2]) put(block(PAL.wood, 0.12, 0.38, 0.6), x, 0.19, 0.1); [[PAL.red, 0.85], [PAL.blue, 1.35], [PAL.green, 1.85]].forEach(([c, x], i) => { put(block(c as string, 0.42, 0.24, 0.3), x as number, 0.66, 0.1); for (const k of [-0.12, 0.12]) { const w = can(PAL.navy, 0.08, 0.36, 12); w.rotation.x = Math.PI / 2; put(w, (x as number) + k, 0.54, 0.1); } if (!i) put(can(PAL.yellow, 0.07, 0.22, 12), (x as number) - 0.08, 0.88, 0.1); }); } },
  clockmaker: { name: 'Tick the Clockmaker', at: [-8, -5.6, 0.4], hat: 'cap', hatColour: PAL.wood, line: 'Tick tock! Right on time!',
    make(put, live) {
      put(block(PAL.wood, 0.7, 1.7, 0.45), 1.05, 0.85, 0); const f = can(PAL.cream, 0.28, 0.05, 24); f.rotation.x = Math.PI / 2; put(f, 1.05, 1.35, 0.24); put(cone(PAL.red, 0.55, 0.4), 1.05, 1.88, 0); put(block(PAL.butter, 0.36, 0.6, 0.04, 0.02), 1.05, 0.55, 0.23);
      const long = block(PAL.ink, 0.04, 0.22, 0.02, 0.01), short = block(PAL.ink, 0.04, 0.15, 0.02, 0.01); long.position.y = 0.1; short.position.y = 0.06;
      const a = group(long), b = group(short), bob = group(at(ball(PAL.yellow, 0.09), 0, -0.36, 0), at(block(PAL.yellow, 0.03, 0.36, 0.02, 0.01), 0, -0.18, 0)), g = group(a, b, bob); bob.position.set(0, -0.55, 0.02); put(g, 1.05, 1.35, 0.28);
      live(g, (t) => { a.rotation.z = -t * 0.6; b.rotation.z = -t * 0.05; bob.rotation.z = Math.sin(t * 3) * 0.3; });
    } },
  painter2: { name: 'Splosh the Painter', at: [-18, 3, 0.6], hat: 'beret', hatColour: PAL.red, line: 'I painted a rainbow!',
    make(put) {
      for (const x of [0.75, 1.65]) put(block(PAL.wood, 0.08, 1.5, 0.08), x, 0.75, 0.05); put(block(PAL.cream, 1.3, 1, 0.08), 1.2, 1.1, 0.12);
      [PAL.red, PAL.yellow, PAL.green, PAL.blue].forEach((c, i) => { const a = mesh(new THREE.TorusGeometry(0.46 - i * 0.09, 0.045, 8, 20, Math.PI), paint(c)); put(a, 1.2, 0.85, 0.17); });
    } },
  bouncer: { name: 'Boing the Bouncer', at: [10.5, 11.5, 0.4], hat: 'cap', hatColour: PAL.red, line: 'Boing! Want a go?',
    make(put, live) {
      put(can(PAL.cream, 0.28, 0.5, 20), 1.3, 0.25, 0.1); const cap = ball(PAL.red, 0.75); cap.scale.y = 0.5; const spots = [0, 1, 2, 3, 4].map((i) => at(ball(PAL.white, 0.11), Math.sin(i * 1.26) * 0.48, 0.27, Math.cos(i * 1.26) * 0.48));
      const top = group(cap, ...spots); put(top, 1.3, 0.5, 0.1);
      const duck = group(ball(PAL.yellow, 0.2), at(ball(PAL.yellow, 0.13), 0, 0.22, 0.08), at(cone(PAL.orange, 0.05, 0.12), 0, 0.2, 0.24)); duck.children[2].rotation.x = Math.PI / 2; const hop = group(duck); put(hop, 1.3, 1, 0.1);
      live(hop, (t) => { const k = Math.abs(Math.sin(t * 2.6)); duck.position.y = k * 0.8; duck.rotation.y = t; top.scale.y = 0.85 + Math.min(1, k * 3) * 0.15; });
    } },
  bubbler: { name: 'Bubble the Bubble Maker', at: [-1.6, -2.4, 0.4], hat: 'beret', hatColour: PAL.teal, line: 'Pop! Pop! Pop!',
    make(put, live) {
      put(can(PAL.oak, 0.55, 0.45, 22), 1.25, 0.23, 0.1); put(can(PAL.sky, 0.48, 0.05, 22), 1.25, 0.45, 0.1);
      const pops = [0, 1, 2, 3, 4].map((i) => ball([PAL.glass, PAL.mint, PAL.sky][i % 3], 0.1 + (i % 3) * 0.05)), g = group(...pops); put(g, 1.25, 0.5, 0.1);
      live(g, (t) => pops.forEach((p, i) => { const k = (t * 0.32 + i / 5) % 1; p.position.set(Math.sin(k * 6 + i * 2) * 0.4, k * 1.9, Math.cos(k * 4 + i) * 0.25); p.scale.setScalar(k < 0.92 ? Math.min(1, k * 6) + 0.01 : 0.01); }));
    } },
  honeybaker: { name: 'Bun the Honey Baker', at: [16, 4, -0.4], hat: 'chef', hatColour: PAL.butter, line: 'Honey cakes! Still warm!',
    make(put) { table(put, 1.35, 0.1, 1.9, [0, 1, 2].map((i) => group(at(can(PAL.oak, 0.2, 0.18, 18), 0, 0.09, 0), at(can(PAL.yellow, 0.21, 0.07, 18), 0, 0.2, 0), at(ball([PAL.red, PAL.pink, PAL.purple][i], 0.06), 0, 0.27, 0)))); awning(put, 1.35, 0.1, 2.1, PAL.orange); } },
  petal: { name: 'Petal the Flower Painter', at: [14, -1, -0.3], hat: 'beret', hatColour: PAL.pink, line: 'Pink petals or blue ones?',
    make(put) { [PAL.blue, PAL.pink, PAL.purple].forEach((c, i) => { const g = group(at(can(PAL.leaf, 0.04, 0.9, 8), 0, 0.45, 0), at(ball(PAL.yellow, 0.13), 0, 0.95, 0.05)); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; g.add(at(ball(c, 0.13), Math.cos(a) * 0.23, 0.95 + Math.sin(a) * 0.23, 0)); } put(g, 0.85 + i * 0.55, 0, i % 2 ? -0.25 : 0.15); }); put(pot(PAL.silver, 0.15), 0.7, 0, 0.6); } },
  sweeper: { name: 'Puff the Pollen Sweeper', at: [10.5, -1, 0], hat: 'cap', hatColour: PAL.orange, line: 'Sweep, sweep! Achoo!',
    make(put) { put(at(cone(PAL.yellow, 0.55, 0.6), 0, 0, 0), 1.3, 0.3, 0.1); put(cone(PAL.butter, 0.3, 0.32), 1.95, 0.16, 0.35); put(can(PAL.wood, 0.04, 1.3, 8), 0.75, 0.75, 0.3, 0); put(block(PAL.pink, 0.42, 0.18, 0.16), 0.75, 0.1, 0.3); } },
  hive: { name: 'Combo the Hive Builder', at: [9, -12.5, 0.2], hat: 'hard', hatColour: PAL.orange, line: 'A new house for the bees!',
    make(put) { put(can(PAL.wood, 0.5, 0.3, 20), 1.3, 0.15, 0.1); put(skep(0.55), 1.3, 0.3, 0.1); put(block(PAL.oak, 0.5, 0.14, 0.4), 2.1, 0.08, 0.3, 0.3); put(block(PAL.oak, 0.5, 0.14, 0.4), 2.1, 0.22, 0.3, 0); } },
  beefriend: { name: 'Hum the Bee Friend', at: [12, -14, -0.2], hat: 'straw', hatColour: PAL.yellow, line: 'This is my best friend, Bzz!',
    make(put) { const bee = group(at(ball(PAL.yellow, 0.3), 0, 0, 0), at(can(PAL.navy, 0.305, 0.1, 22), 0, 0, 0), at(ball(PAL.white, 0.07), 0.24, 0.1, 0.12), at(ball(PAL.white, 0.07), 0.24, 0.1, -0.12), at(ball(PAL.ink, 0.035), 0.3, 0.11, 0.12), at(ball(PAL.ink, 0.035), 0.3, 0.11, -0.12)); bee.children[1].rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const w = ball(PAL.glass, 0.18); w.scale.set(0.7, 0.2, 1.2); bee.add(at(w, -0.05, 0.3, s * 0.18)); } put(can(PAL.cream, 0.36, 0.5, 20), 1.25, 0.25, 0.1); put(bee, 1.25, 0.78, 0.1, 1); } },
  jarrer: { name: 'Lid the Jam Jarrer', at: [5, 3.5, 0.3], hat: 'cap', hatColour: PAL.red, line: 'Pop goes the lid!',
    make(put) { table(put, 1.35, 0.1, 1.9, [PAL.red, PAL.orange, PAL.purple, PAL.yellow].map(jar)); put(jar(PAL.pink), 0.8, 0, 0.75); put(jar(PAL.orange), 1.2, 0, 0.8); } },
  candle: { name: 'Glow the Candle Maker', at: [8.5, 4, 0], hat: 'beret', hatColour: PAL.yellow, line: 'So cosy and bright!',
    make(put) { put(can(PAL.oak, 0.75, 0.16, 26), 1.35, 0.08, 0.1); [[1, 0.5, 0, PAL.butter], [1.45, 0.8, -0.1, PAL.pink], [1.7, 0.45, 0.35, PAL.sky], [1.2, 0.35, 0.5, PAL.mint]].forEach(([x, h, z, c]) => { put(can(c as string, 0.13, h as number, 14), x as number, 0.16 + (h as number) / 2, z as number); const f = ball(PAL.orange, 0.07); f.scale.y = 1.7; put(f, x as number, 0.28 + (h as number), z as number); }); } },
  weaver: { name: 'Willow the Basket Weaver', at: [12.5, 5, -0.2], hat: 'straw', hatColour: PAL.teal, line: 'Over, under, over, under!',
    make(put) { const basket = (r: number, c: string) => { const g = group(...[0, 1, 2].map((i) => at(can(i % 2 ? c : PAL.oak, r * (0.8 + i * 0.1), r * 0.36, 20), 0, r * 0.18 + i * r * 0.34, 0))), h = mesh(new THREE.TorusGeometry(r * 0.8, r * 0.09, 8, 22, Math.PI), paint(PAL.wood)); g.add(at(h, 0, r, 0)); return g; }; put(basket(0.45, PAL.butter), 1.05, 0, 0); put(basket(0.34, PAL.teal), 1.85, 0, 0.2); [PAL.red, PAL.orange, PAL.green].forEach((c, i) => put(ball(c, 0.14), 0.9 + i * 0.17, 0.5, (i % 2) * 0.14)); } },
  driver: { name: 'Toot the Bee-Bus Driver', at: [17, -5.6, -0.5], hat: 'cap', hatColour: PAL.blue, line: 'All aboard the bee bus!',
    make(put) { put(can(PAL.silver, 0.05, 1.9, 10), 0.8, 0.95, 0); const s = can(PAL.yellow, 0.36, 0.07, 24); s.rotation.x = Math.PI / 2; put(s, 0.8, 1.75, 0.05); const n = can(PAL.navy, 0.24, 0.08, 6); n.rotation.x = Math.PI / 2; put(n, 0.8, 1.75, 0.07); put(block(PAL.wood, 1.1, 0.12, 0.45), 1.7, 0.5, 0.1); for (const x of [1.3, 2.1]) put(block(PAL.navy, 0.1, 0.45, 0.4), x, 0.24, 0.1); } },
  queengardener: { name: "Rosie the Queen's Gardener", at: [13, 9.5, -0.4], hat: 'straw', hatColour: PAL.lilac, line: 'Roses for the Queen Bee!',
    make(put) { for (const x of [0.65, 1.95]) put(can(PAL.cream, 0.07, 1.6, 10), x, 0.8, 0); const a = mesh(new THREE.TorusGeometry(0.65, 0.08, 8, 26, Math.PI), paint(PAL.leaf)); put(a, 1.3, 1.6, 0); for (let i = 0; i < 9; i++) { const k = (i / 8) * Math.PI; put(ball([PAL.pink, PAL.red, PAL.white][i % 3], 0.13), 1.3 + Math.cos(k) * 0.65, 1.6 + Math.sin(k) * 0.65, 0.06); } } },
  gardener2: { name: 'Radish the Gardener', at: [-18.8, -4.6, 0.5], hat: 'straw', hatColour: PAL.oak, line: 'Crunchy carrots!',
    make(put) { bed(put, 1.4, 0.2, 1.9, 1.2); for (let i = 0; i < 6; i++) { const c = cone(PAL.orange, 0.13, 0.3); c.rotation.x = Math.PI; const top = group(at(cone(PAL.leaf, 0.12, 0.34), 0, 0.3, 0), at(c, 0, 0.05, 0)); put(top, 0.8 + (i % 3) * 0.6, 0.36, -0.1 + Math.floor(i / 3) * 0.55); } } },
};

/** A hat that sits on a robot's head, round its lamp. */
export function jobHat(kind: HatKind, colour: string): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'chef') { const p = ball(colour, 0.34); p.scale.set(1.05, 0.55, 1.05); g.add(at(can(colour, 0.27, 0.22, 20), 0, 0.08, 0), at(p, 0, 0.26, 0)); }
  else if (kind === 'straw') { const d = ball(colour, 0.29); d.scale.y = 0.75; g.add(at(can(colour, 0.52, 0.05, 28), 0, 0.02, 0), at(d, 0, 0.06, 0), at(can(PAL.red, 0.3, 0.07, 24), 0, 0.08, 0)); }
  else if (kind === 'beret') { const d = ball(colour, 0.36); d.scale.y = 0.4; d.rotation.z = -0.2; g.add(at(d, 0.05, 0.08, 0)); }
  else { const d = ball(colour, 0.36); d.scale.y = 0.72; g.add(at(d, 0, 0, 0)); g.add(kind === 'hard' ? at(can(colour, 0.44, 0.05, 28), 0, 0.02, 0.02) : at(block(colour, 0.46, 0.05, 0.36, 0.02), 0, 0.03, 0.4)); if (kind === 'hard') g.add(at(block(PAL.white, 0.1, 0.06, 0.5, 0.02), 0, 0.26, 0)); }
  g.position.y = 0.29;
  return g;
}

/** How a tool moves: how far its arm is lifted (0 hangs down, -1.6 is straight out), and its roll. */
export function working(tool: string, t: number): [lift: number, roll: number] {
  if (tool === 'hammer') { const k = (t * 1.4) % 1; return [-0.7 - (k < 0.7 ? k / 0.7 : (1 - k) / 0.3) * 1.3, 0]; }
  if (tool === 'whisk') return [-1.05 + Math.sin(t * 7) * 0.12, Math.cos(t * 7) * 0.16];
  if (tool === 'can') return [-1.15 + Math.sin(t * 1.6) * 0.22, 0.25];
  return [-1.7 + Math.sin(t * 3.2) * 0.45, 0];
}
