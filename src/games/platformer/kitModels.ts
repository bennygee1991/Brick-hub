/** The level pieces in mechanics.ts: Blender models where there are some, and simple shapes for the rest. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mesh } from '../../core/engine';
import { PAL } from '../../core/palette';
import { piece, whole } from './art';
import { mat } from './models';

const box = (w: number, h: number, d: number, r = 0.1) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, h / 3, w / 3, d / 3));
const drum = (r: number, h: number, seg = 28) => new THREE.CylinderGeometry(r, r, h, seg);
const at = <T extends THREE.Object3D>(m: T, x: number, y: number, z: number): T => { m.position.set(x, y, z); return m; };
/** Moves by itself, so it is never merged into the scenery. */
const live = (...kids: THREE.Object3D[]) => { const g = new THREE.Group(); g.userData.live = true; g.add(...kids); return g; };

/** A button that has been pressed. */
export const PRESSED = PAL.green;

/** A coil, or a flower on a coil. `cap` is the part that squashes. */
export function spring(look: 'coil' | 'flower' = 'coil'): THREE.Group {
  const made = whole(look === 'flower' ? 'flower_spring' : 'coil_spring');
  if (made) return live(made);
  const g = live(at(mesh(drum(0.75, 0.16), mat(PAL.navy)), 0, 0.08, 0));
  for (let i = 0; i < 4; i++) { const r = mesh(new THREE.TorusGeometry(0.42, 0.07, 8, 24), mat(PAL.silver, 0.25)); r.rotation.x = Math.PI / 2; r.name = 'coil'; g.add(at(r, 0, 0.24 + i * 0.16, 0)); }
  const cap = new THREE.Group();
  cap.name = 'cap';
  cap.add(at(mesh(drum(0.95, 0.2, 32), mat(look === 'flower' ? PAL.yellow : PAL.red, 0.3)), 0, 0, 0));
  if (look === 'flower') for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, p = mesh(new THREE.SphereGeometry(0.36, 12, 8), mat(PAL.pink, 0.4)); p.scale.y = 0.35; cap.add(at(p, Math.cos(a) * 0.95, -0.03, Math.sin(a) * 0.95)); }
  else { const r = mesh(new THREE.TorusGeometry(0.62, 0.07, 8, 32), mat(PAL.white)); r.rotation.x = Math.PI / 2; cap.add(at(r, 0, 0.1, 0)); }
  g.add(at(cap, 0, 0.85, 0));
  return g;
}

/** A big toy button. Orange with a down arrow for a Bonk; blue and flat to step on; a silly face for silly ones. */
export function button(kind: 'step' | 'bonk' | 'silly', big = false): { group: THREE.Group; cap: THREE.Object3D; top: THREE.Mesh } {
  const made = piece(big ? 'hub_bonk_button' : `button_${kind}`);
  if (made) {
    const top = made.mesh('cap', 'accent');
    top.material = mat(kind === 'step' ? PAL.blue : kind === 'bonk' ? PAL.orange : PAL.pink, 0.25).clone();
    return { group: live(made.group), cap: made.part('cap'), top };
  }
  const h = kind === 'step' ? 0.16 : 0.34;
  const g = live(at(mesh(drum(1, 0.18, 32), mat(PAL.navy)), 0, 0.09, 0));
  const cap = new THREE.Group();
  const top = mesh(drum(0.8, h, 32), mat(kind === 'step' ? PAL.blue : kind === 'bonk' ? PAL.orange : PAL.pink, 0.25).clone());
  cap.add(at(top, 0, h / 2, 0));
  const white = mat(PAL.white, 0.4);
  if (kind === 'bonk') {
    // The same picture as the button on the screen: a big arrow pointing down at it
    const shape = new THREE.Shape([[-0.14, 0.42], [0.14, 0.42], [0.14, 0], [0.42, 0], [0, -0.45], [-0.42, 0], [-0.14, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
    const a = new THREE.Mesh(new THREE.ShapeGeometry(shape), white);
    a.rotation.x = -Math.PI / 2;
    cap.add(at(a, 0, h + 0.012, 0));
  } else if (kind === 'step') {
    for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.2, 20), white); f.scale.y = 1.6; f.rotation.x = -Math.PI / 2; cap.add(at(f, s * 0.27, h + 0.012, s * 0.08)); }
  } else {
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.13, 20), mat(PAL.ink)); e.rotation.x = -Math.PI / 2; cap.add(at(e, s * 0.25, h + 0.012, -0.15)); }
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 6, 20, Math.PI), mat(PAL.ink)); smile.rotation.set(Math.PI / 2, 0, 0); cap.add(at(smile, 0, h + 0.012, 0.12));
  }
  g.add(at(cap, 0, 0.18, 0));
  return { group: g, cap, top };
}

export function gate(w: number, h: number): THREE.Group {
  const g = live(at(mesh(box(w, h, 0.4), mat(PAL.oak, 0.6)), 0, h / 2, 0));
  for (const y of [h * 0.28, h * 0.72]) g.add(at(mesh(box(w * 0.94, 0.16, 0.5, 0.05), mat(PAL.wood, 0.6)), 0, y, 0));
  return g;
}

/** A door of set honey in a wooden frame. */
export function honeyDoor(w: number, h: number): THREE.Group {
  const slab = new THREE.Mesh(box(w - 0.3, h - 0.2, 0.34, 0.1), new THREE.MeshStandardMaterial({ color: PAL.orange, emissive: PAL.orange, emissiveIntensity: 0.12, roughness: 0.12, transparent: true, opacity: 0.86 }));
  const g = live(at(slab, 0, h / 2, 0), at(mesh(box(w, 0.32, 0.5, 0.08), mat(PAL.oak, 0.6)), 0, h - 0.16, 0));
  for (const s of [-1, 1]) g.add(at(mesh(box(0.32, h, 0.5, 0.08), mat(PAL.oak, 0.6)), s * (w / 2 - 0.16), h / 2, 0));
  // Cells in it, as in a comb
  const cell = new THREE.CylinderGeometry(0.42, 0.42, 0.42, 6).rotateX(Math.PI / 2);
  for (let y = 0.8, row = 0; y < h - 0.6; y += 0.8, row++) for (let x = -w / 2 + 0.95 + (row % 2 ? 0.45 : 0); x < w / 2 - 0.8; x += 0.95) if ((Math.round(x * 3) + row * 2) % 3) g.add(at(mesh(cell, mat((row + Math.round(x)) % 2 ? PAL.yellow : PAL.butter, 0.25)), x, y, 0));
  return g;
}

/** A bright plank floor, for lifts and bridges that a button moves. */
export function deck(w: number, d: number, h: number): THREE.Group {
  const g = live(at(mesh(box(w, h, d, 0.12), mat(PAL.teal, 0.4)), 0, -h / 2, 0));
  for (const s of [-1, 1]) g.add(at(mesh(box(0.14, 0.1, d * 0.96, 0.04), mat(PAL.white)), s * (w / 2 - 0.16), 0.03, 0));
  return g;
}

/** The same, in stripes. */
export function rainbow(w: number, d: number, h: number): THREE.Group {
  const g = live(), colours = [PAL.pink, PAL.orange, PAL.yellow, PAL.green, PAL.blue, PAL.purple], s = w / colours.length;
  colours.forEach((c, i) => g.add(at(mesh(new THREE.BoxGeometry(s, h, d), mat(c, 0.35)), -w / 2 + s * (i + 0.5), -h / 2, 0)));
  return g;
}

/** A fluffy white floor to stand on, flat on top. */
export function cloudFloor(w: number, d: number, h: number, round: boolean): THREE.Group {
  const g = new THREE.Group(), m = mat(PAL.white, 0.9), under = mat(PAL.lilac, 0.9), deep = Math.min(h, 2);
  if (round) g.add(at(mesh(new THREE.CylinderGeometry(w / 2, w * 0.42, 0.6, 36), m), 0, -0.3, 0));
  else g.add(at(mesh(box(w, 0.6, d, 0.25), m), 0, -0.3, 0));
  // Puffs all round the edge, a bit below the top so the floor stays flat
  const n = Math.max(6, Math.round((w + d) * 0.8));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = round ? 1 : 1 / Math.max(Math.abs(c), Math.abs(s));
    const r = 0.7 + (i % 3) * 0.18, p = mesh(new THREE.SphereGeometry(r, 14, 10), m);
    p.scale.y = 0.62;
    g.add(at(p, c * k * (w / 2 - 0.35), -0.05 - r * 0.62, s * k * (d / 2 - 0.35)));
  }
  const belly = mesh(new THREE.SphereGeometry(0.5, 20, 12), under); belly.scale.set(w * 0.86, deep, d * 0.86); g.add(at(belly, 0, -0.3 - deep * 0.5, 0));
  return g;
}

/** A pink cloudberry bush to bounce on. `cap` is the part that squashes. */
export function cloudberry(): THREE.Group {
  const made = whole('cloudberry_bush');
  if (made) return made;
  const g = new THREE.Group(), cap = new THREE.Group(), pink = mat(PAL.pink, 0.45);
  g.add(at(mesh(drum(0.22, 0.6, 12), mat(PAL.wood, 0.7)), 0, 0.3, 0));
  cap.name = 'cap';
  const top = mesh(new THREE.SphereGeometry(0.95, 24, 14), pink); top.scale.y = 0.5; cap.add(at(top, 0, 0.1, 0));
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, b = mesh(new THREE.SphereGeometry(0.36, 14, 10), pink); b.scale.y = 0.8; cap.add(at(b, Math.cos(a) * 0.72, 0.02, Math.sin(a) * 0.72)); }
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.25 + (i % 3) * 0.28; cap.add(at(mesh(new THREE.SphereGeometry(0.12, 10, 8), mat(i % 2 ? PAL.orange : PAL.butter, 0.3)), Math.cos(a) * r, 0.52 - r * 0.22, Math.sin(a) * r)); }
  g.add(at(cap, 0, 0.72, 0));
  return g;
}

/** A belt with arrows that slide along it. `arrows` moves by one gap and starts again. */
export function conveyor(w: number, d: number, h: number, dir: [number, number]): { group: THREE.Group; arrows: THREE.Group; gap: number } {
  const g = live(at(mesh(box(w, h, d), mat(PAL.slate, 0.7)), 0, -h / 2, 0));
  const alongX = Math.abs(dir[0]) > Math.abs(dir[1]), len = alongX ? w : d, wide = alongX ? d : w;
  for (const s of [-1, 1]) g.add(at(mesh(alongX ? box(w, h + 0.12, 0.16, 0.05) : box(0.16, h + 0.12, d, 0.05), mat(PAL.navy)), alongX ? 0 : s * (w / 2), -h / 2 + 0.05, alongX ? s * (d / 2) : 0));
  const n = Math.max(2, Math.floor(len / 1.1)), gap = len / n, arrows = new THREE.Group();
  const s = Math.min(0.42, wide * 0.25), shape = new THREE.Shape([[-s, -s * 0.5], [0, s * 0.5], [s, -s * 0.5], [s, -s], [0, 0], [-s, -s]].map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ShapeGeometry(shape), m = mat(PAL.white, 0.5);
  const yaw = Math.atan2(-dir[0], -dir[1]);
  for (let i = 0; i < n - 1; i++) { const a = new THREE.Mesh(geo, m); a.rotation.set(-Math.PI / 2, 0, yaw); const p = -len / 2 + gap * (i + 0.5); arrows.add(at(a, alongX ? p : 0, 0.012, alongX ? 0 : p)); }
  // They set off from the back, so there is always room for one more gap
  g.add(arrows);
  return { group: g, arrows, gap };
}

export function turner(r: number, h: number): THREE.Group {
  const g = live(at(mesh(drum(r, h, 40), mat(PAL.silver, 0.35)), 0, -h / 2, 0));
  const n = Math.max(8, Math.round(r * 5));
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, t = mesh(box(0.42, h, 0.42), mat(PAL.steel, 0.4)); t.rotation.y = -a; g.add(at(t, Math.cos(a) * (r + 0.08), -h / 2, Math.sin(a) * (r + 0.08))); }
  for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(r * 1.6, 0.02, 0.28), mat(PAL.orange, 0.5)); s.rotation.y = (i / 3) * Math.PI; g.add(at(s, 0, 0.012, 0)); }
  g.add(at(mesh(drum(r * 0.24, 0.06), mat(PAL.navy)), 0, 0.02, 0));
  return g;
}

/** Planks, one by one, so each can dip. */
export function wobble(length: number, w: number): { group: THREE.Group; planks: THREE.Object3D[] } {
  const g = live(), n = Math.max(3, Math.round(length / 0.55)), planks: THREE.Object3D[] = [];
  const geo = box(w, 0.14, length / n - 0.07, 0.05);
  const plank = (i: number) => { const p = whole('wobble_plank'); if (!p) return mesh(geo, mat(i % 2 ? PAL.oak : PAL.wood, 0.7)); p.scale.set(w - (i % 2) * 0.08, 0.14, length / n - 0.07); const o = new THREE.Group(); o.add(p); return o; };
  for (let i = 0; i < n; i++) { const p = plank(i); p.position.set(0, -0.07, -length / 2 + ((i + 0.5) * length) / n); g.add(p); planks.push(p); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const post = whole('wobble_post'); g.add(post ? at(post, x * (w / 2 + 0.1), 0, z * (length / 2)) : at(mesh(box(0.16, 1, 0.16, 0.05), mat(PAL.brick)), x * (w / 2 + 0.1), 0.35, z * (length / 2))); }
  for (const x of [-1, 1]) { const rope = mesh(new THREE.CylinderGeometry(0.04, 0.04, length, 6), mat(PAL.sand, 0.9)); rope.rotation.x = Math.PI / 2; g.add(at(rope, x * (w / 2 + 0.1), 0.72, 0)); }
  return { group: g, planks };
}

export function cloudPuff(w: number): THREE.Group {
  const made = whole('cloud_puff');
  if (made) { made.scale.set(w / 3, Math.max(0.7, w / 3), w / 3); return live(made); }
  const g = live(), m = mat(PAL.white, 0.9), r = w / 2;
  const mid = mesh(new THREE.SphereGeometry(r, 24, 14), m); mid.scale.y = 0.32; g.add(at(mid, 0, -r * 0.32, 0));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, p = mesh(new THREE.SphereGeometry(r * 0.42, 14, 10), m); p.scale.y = 0.7; g.add(at(p, Math.cos(a) * r * 0.68, -r * 0.3, Math.sin(a) * r * 0.68)); }
  return g;
}

export function honey(w: number, d: number): THREE.Group {
  const made = whole('honey_patch');
  if (made) { made.scale.set(w, 1, d); return made; }
  const g = new THREE.Group(), m = mat(PAL.orange, 0.08);
  const pool = mesh(drum(0.5, 0.06, 32), m); pool.scale.set(w, 1, d); g.add(at(pool, 0, 0.03, 0));
  for (let i = 0; i < 5; i++) { const a = i * 2.4, b = mesh(new THREE.SphereGeometry(0.12 + (i % 3) * 0.05, 12, 8), m); b.scale.y = 0.5; g.add(at(b, Math.cos(a) * w * 0.3, 0.07, Math.sin(a) * d * 0.3)); }
  return g;
}

/** A desk fan, blowing along +y before it is turned. `streaks` slide up the wind. */
export function fan(r: number, reach: number): { group: THREE.Group; blades: THREE.Object3D; streaks: THREE.Mesh[] } {
  const made = piece('fan_pipe'), blades = made?.part('fan') ?? new THREE.Group(), g = live();
  if (made) { made.group.scale.set(r, 1, r); g.add(made.group); }
  else {
    const rim = mesh(new THREE.TorusGeometry(r, 0.09, 8, 36), mat(PAL.white)); rim.rotation.x = Math.PI / 2;
    g.add(at(mesh(drum(r, 0.2, 32), mat(PAL.french_blue)), 0, 0.02, 0), at(rim, 0, 0.14, 0), blades);
  }
  if (!made) for (let i = 0; i < 4; i++) { const b = mesh(box(r * 0.85, 0.05, 0.34, 0.02), mat(PAL.sky)); b.position.set(Math.cos((i * Math.PI) / 2) * r * 0.45, 0.16, Math.sin((i * Math.PI) / 2) * r * 0.45); b.rotation.set(0.25, (-i * Math.PI) / 2, 0); blades.add(b); }
  const sm = new THREE.MeshBasicMaterial({ color: PAL.white, transparent: true, opacity: 0.45, depthWrite: false }), sg = new THREE.CylinderGeometry(0.035, 0.035, 0.9, 5), streaks: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(sg, sm); const a = i * 1.9; s.position.set(Math.cos(a) * r * 0.7, (i / 6) * reach, Math.sin(a) * r * 0.7); streaks.push(s); g.add(s); }
  return { group: g, blades, streaks };
}

export function bubble(): THREE.Group {
  const film = new THREE.MeshStandardMaterial({ color: PAL.lilac, roughness: 0.05, transparent: true, opacity: 0.38, depthWrite: false });
  const made = piece('bubble_ride');
  if (made) {
    const ball = made.mesh('bubble'), g = live(new THREE.Group().add(ball), made.part('shine'));
    ball.material = film; ball.castShadow = false;
    return g;
  }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.05, 28, 20), film);
  const shine = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshBasicMaterial({ color: PAL.white, transparent: true, opacity: 0.85 }));
  shine.scale.set(1.5, 0.8, 0.5);
  return live(ball, at(shine, -0.42, 0.55, 0.72));
}

/** The see-through skin of a bubble. */
export function filmOf(b: THREE.Object3D): THREE.MeshStandardMaterial {
  let film: THREE.MeshStandardMaterial | undefined;
  b.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (!film && m?.transparent) film = m; });
  return film!;
}

/** A kite to hang from: it floats Bolt along just as a bubble does. */
export function kite(): THREE.Group {
  const made = whole('kite_toy');
  if (made) return live(made);
  const g = live(), sail = new THREE.Group(), [t, l, r, b] = [[0, 1.05], [-0.8, 0.15], [0.8, 0.15], [0, -1.1]];
  const part = (pts: number[][], c: string) => { const m = mesh(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.06, bevelEnabled: false }), mat(c, 0.5)); sail.add(m); };
  part([t, l, [0, 0.15]], PAL.red); part([t, [0, 0.15], r], PAL.yellow); part([[0, 0.15], l, b], PAL.blue); part([[0, 0.15], b, r], PAL.green);
  sail.rotation.x = -0.5;
  g.add(at(sail, 0, 1.75, 0));
  g.add(at(mesh(drum(0.035, 1.3, 6), mat(PAL.sand, 0.9)), 0, 0.75, 0));
  const bar = mesh(drum(0.07, 0.9, 10), mat(PAL.wood)); bar.rotation.z = Math.PI / 2; g.add(at(bar, 0, 0.25, 0));
  for (let i = 0; i < 3; i++) g.add(at(mesh(box(0.3, 0.14, 0.06, 0.03), mat([PAL.pink, PAL.orange, PAL.teal][i])), 0.12 + (i % 2) * 0.1, 0.75 - i * 0.02, -0.55 - i * 0.4));
  return g;
}

/** A round woolly sheep or a bath duck, with a friendly toy face. */
export function animal(kind: 'sheep' | 'duck'): THREE.Group {
  const made = whole(kind === 'sheep' ? 'toy_sheep' : 'bath_duck');
  if (made) return live(made);
  const g = live(), cap = new THREE.Group();
  cap.name = 'cap';
  const ball = (r: number, c: string, x: number, y: number, z: number, sy = 1) => { const b = mesh(new THREE.SphereGeometry(r, 18, 12), mat(c, 0.6)); b.scale.y = sy; cap.add(at(b, x, y, z)); return b; };
  if (kind === 'sheep') {
    ball(0.7, PAL.cream, 0, 0.75, 0, 0.8);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; ball(0.32, PAL.cream, Math.cos(a) * 0.5, 0.8, Math.sin(a) * 0.5); }
    ball(0.3, PAL.navy, 0, 0.85, 0.72);
    for (const s of [-1, 1]) { ball(0.06, PAL.white, s * 0.12, 0.93, 0.98); for (const z of [-1, 1]) g.add(at(mesh(drum(0.09, 0.4, 10), mat(PAL.navy)), s * 0.32, 0.2, z * 0.3)); }
  } else {
    ball(0.7, PAL.butter, 0, 0.55, 0, 0.75);
    ball(0.4, PAL.butter, 0, 1.1, 0.35);
    const beak = ball(0.17, PAL.orange, 0, 1.05, 0.76, 0.5); beak.scale.x = 1.4;
    for (const s of [-1, 1]) ball(0.055, PAL.ink, s * 0.16, 1.2, 0.69);
  }
  g.add(cap);
  return g;
}
