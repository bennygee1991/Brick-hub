/**
 * The people of Cup Week, built from toy shapes (the Blender models replace
 * them in T28). The same size and shape as the children's own animals: about
 * two units tall, head centre at 1.42, looking along +z, so any of them can sit
 * in a car. The head and right arm are separate parts so they can look and wave.
 */
import * as THREE from 'three';
import { animate, type Moves } from '../../../core/animate';
import { clipsOf, cloneModel, named } from '../../../core/models';
import { cone, cyl, mat, put, rbox, sphere } from '../../../hub/toy';
import { onePiece } from './onePiece';
import type { CastId } from '../story/cast';

const INK = '#23324A', WHITE = '#FFFFFF';
const M = (c: string, r = 0.5) => mat(c, r);
const both = (f: (s: number) => void) => { f(-1); f(1); };

/** Big glossy eyes with a shine in each. */
function eyes(h: THREE.Object3D, y: number, z: number, gap = 0.2, r = 0.115) {
  both((s) => {
    put(h, sphere(r, 16, 12), M(INK, 0.15), gap * s, y, z, false).scale.set(0.85, 1.15, 0.5);
    put(h, sphere(r * 0.34, 8, 6), M(WHITE, 0.2), gap * s + r * 0.25, y + r * 0.5, z + r * 0.42, false);
  });
}
function smile(h: THREE.Object3D, y: number, z: number, w = 0.1) {
  const m = put(h, new THREE.TorusGeometry(w, 0.02, 6, 14, Math.PI), M(INK, 0.4), 0, y, z, false); m.rotation.z = Math.PI;
}
const nose = (h: THREE.Object3D, y: number, z: number, c = INK) => put(h, sphere(0.08, 12, 8), M(c, 0.25), 0, y, z, false).scale.set(1.25, 0.85, 0.8);

interface Look { fur: string; body: string; hand?: string; head(h: THREE.Group, g: THREE.Group): void }
const raccoon = (extra: (h: THREE.Group) => void): Look => ({
  fur: '#94A3B8', body: '#94A3B8', hand: INK,
  head(h, g) {
    both((s) => { put(h, sphere(0.19, 14, 10), M('#94A3B8'), 0.38 * s, 0.44, -0.03).scale.set(1, 1, 0.55); put(h, sphere(0.11, 10, 8), M('#FFC2A1'), 0.38 * s, 0.44, 0.06, false).scale.set(1, 1, 0.5); });
    // White brows and muzzle round the dark mask
    put(h, sphere(0.5, 20, 12), M('#2F3B52'), 0, 0.03, 0.12).scale.set(1.02, 0.36, 0.9);
    put(h, sphere(0.25, 16, 12), M(WHITE), 0, -0.2, 0.37).scale.set(1.2, 0.8, 0.8);
    both((s) => put(h, sphere(0.155, 14, 10), M(WHITE), 0.2 * s, 0.05, 0.47, false).scale.set(1, 1.1, 0.4));
    eyes(h, 0.05, 0.54, 0.2, 0.1); nose(h, -0.12, 0.58); smile(h, -0.22, 0.56, 0.07);
    // A purple cap with a peak
    put(h, new THREE.SphereGeometry(0.5, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.38), M('#8B5CF6'), 0, 0.17, -0.02);
    put(h, rbox(0.56, 0.05, 0.34, 0.02), M('#8B5CF6'), 0, 0.34, 0.45).rotation.x = 0.12;
    for (let i = 0; i < 5; i++) put(g, sphere(0.17 - i * 0.012, 12, 10), M(i % 2 ? '#2F3B52' : '#94A3B8'), 0, 0.42 + i * 0.13, -0.42 - i * 0.07);
    extra(h);
  },
});

const LOOKS: Record<Exclude<CastId, 'nanny'>, Look> = {
  hattie: { fur: '#D9A066', body: '#2F3B52', head(h, g) {
    both((s) => { const e = put(h, sphere(0.22, 14, 12), M('#A86B3C'), 0.55 * s, -0.05, -0.02); e.scale.set(0.5, 1.6, 0.85); e.rotation.z = 0.18 * s; });
    put(h, sphere(0.27, 18, 12), M('#FFF4DC'), 0, -0.18, 0.4).scale.set(1.2, 0.8, 0.85);
    eyes(h, 0.08, 0.5); nose(h, -0.08, 0.63); smile(h, -0.22, 0.61);
    // Peaked cap with a star badge, and a whistle
    put(h, cyl(0.58, 0.47, 0.24, 28), M('#2F3B52', 0.4), 0, 0.5, -0.03); put(h, cyl(0.485, 0.485, 0.12, 28), M('#3BA7E8', 0.4), 0, 0.37, -0.02);
    const pk = put(h, cyl(0.42, 0.42, 0.05, 24), M(INK, 0.2), 0, 0.3, 0.27); pk.scale.z = 0.75; pk.rotation.x = 0.2;
    put(h, sphere(0.1, 5, 4), M('#FFD84D', 0.3), 0, 0.51, 0.53).scale.z = 0.4;
    put(g, sphere(0.06, 5, 4), M('#FFD84D', 0.3), 0.22, 0.83, 0.33).scale.z = 0.5; put(g, cyl(0.06, 0.06, 0.1, 12), M('#CBD5E1', 0.2), -0.05, 0.86, 0.4).rotation.z = Math.PI / 2;
  } },
  dot: { fur: '#FFC2A1', body: '#FFC2A1', head(h, g) {
    // Rows of spikes, leaning back, and a stripy apron
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const a = Math.PI * (0.04 + (i / 8) * 0.92), t = 0.12 - r * 0.2; const q = put(h, cone(0.13, 0.36, 7), M(i % 2 ? '#D9A066' : '#A86B3C', 0.6), Math.cos(a) * 0.58 * Math.cos(t), Math.sin(a) * 0.6 + 0.02, -0.08 - r * 0.15); q.rotation.order = 'ZYX'; q.rotation.set(-0.35 - r * 0.3, 0, a - Math.PI / 2); }
    put(h, sphere(0.2, 14, 10), M('#FFF4DC'), 0, -0.16, 0.44).scale.set(1.1, 0.8, 0.9);
    both((s) => put(h, sphere(0.09, 10, 8), M('#F2729B'), 0.34 * s, -0.12, 0.4, false).scale.z = 0.4);
    eyes(h, 0.06, 0.5); nose(h, -0.08, 0.62); smile(h, -0.2, 0.58, 0.08);
    for (let i = -2; i <= 2; i++) put(g, rbox(0.12, 0.52, 0.06, 0.03), M(i % 2 ? '#FFF4DC' : '#F2729B'), i * 0.12, 0.56, 0.4 - Math.abs(i) * 0.035);
  } },
  nibbles: raccoon(() => {}),
  crumb: raccoon((h) => { put(h, sphere(0.09, 10, 8), M('#F2729B'), 0, 0.68, -0.02); }),
  sprinkles: raccoon((h) => {
    both((s) => put(h, new THREE.TorusGeometry(0.17, 0.032, 8, 24), M('#F2729B', 0.3), 0.2 * s, 0.05, 0.56, false));
    put(h, cyl(0.02, 0.02, 0.1, 6), M('#F2729B', 0.3), 0, 0.07, 0.58, false).rotation.z = Math.PI / 2;
    ['#FFD84D', '#7DD3FC', '#7BC74D', '#FFFFFF', '#FFD84D', '#7DD3FC'].forEach((c, i) => { const a = (i % 3) * 2.1 + 0.6; put(h, sphere(0.03, 6, 5), M(c), (i < 3 ? -0.2 : 0.2) + Math.cos(a) * 0.17, 0.05 + Math.sin(a) * 0.17, 0.59, false); });
  }),
  zebra: { fur: WHITE, body: '#E5484D', head(h) {
    both((s) => { const e = put(h, sphere(0.14, 12, 10), M(WHITE), 0.28 * s, 0.6, -0.04); e.scale.set(0.7, 1.8, 0.5); e.rotation.z = -0.15 * s; put(h, sphere(0.09, 8, 6), M(INK), 0.28 * s, 0.62, 0.02, false).scale.set(0.6, 1.6, 0.4); });
    // Stripes over the top, and a flick of mane
    for (const z of [-0.36, -0.16, 0.04]) { const r = Math.sqrt(0.55 ** 2 - z * z) + 0.012; put(h, new THREE.TorusGeometry(r, 0.042, 6, 26, Math.PI * 0.84), M(INK, 0.4), 0, 0, z).rotation.z = Math.PI * 0.08; }
    for (let i = 0; i < 6; i++) put(h, sphere(0.11, 8, 6), M(i % 2 ? WHITE : INK), 0, 0.52 - Math.max(0, i - 2) * 0.12, 0.24 - i * 0.16).scale.y = 1.5;
    put(h, sphere(0.27, 18, 12), M('#94A3B8'), 0, -0.2, 0.38).scale.set(1.15, 0.78, 0.9);
    both((s) => put(h, sphere(0.03, 6, 5), M(INK), 0.09 * s, -0.14, 0.62, false)); smile(h, -0.24, 0.6);
    // Gold-rimmed shades pushed up, so his eyes still show
    eyes(h, 0.05, 0.5, 0.2, 0.1);
    both((s) => { put(h, new THREE.TorusGeometry(0.15, 0.03, 8, 22), M('#FFD84D', 0.25), 0.18 * s, 0.32, 0.46, false).rotation.x = -0.5; const l = put(h, cyl(0.14, 0.14, 0.02, 20), M(INK, 0.1), 0.18 * s, 0.32, 0.46, false); l.rotation.x = Math.PI / 2 - 0.5; });
  } },
  rhino: { fur: '#B9AE9A', body: '#7BC74D', head(h) {
    both((s) => put(h, sphere(0.15, 12, 10), M('#B9AE9A'), 0.4 * s, 0.44, -0.08).scale.set(0.8, 1.25, 0.5));
    put(h, sphere(0.37, 20, 14), M('#D9C9A8'), 0, -0.2, 0.33).scale.set(1.15, 0.78, 0.95);
    put(h, cone(0.13, 0.42, 16), M('#FFF4DC', 0.35), 0, 0.12, 0.66).rotation.x = 0.45; put(h, cone(0.08, 0.2, 12), M('#FFF4DC', 0.35), 0, 0.2, 0.52).rotation.x = 0.2;
    both((s) => put(h, sphere(0.035, 6, 5), M('#A86B3C'), 0.14 * s, -0.14, 0.68, false)); smile(h, -0.28, 0.65, 0.13); eyes(h, 0.13, 0.47, 0.26, 0.1);
    // Muddy goggles on his forehead
    both((s) => { put(h, new THREE.TorusGeometry(0.14, 0.045, 8, 20), M('#A86B3C'), 0.17 * s, 0.4, 0.38, false).rotation.x = -0.75; const l = put(h, cyl(0.13, 0.13, 0.03, 18), M('#7DD3FC', 0.1), 0.17 * s, 0.4, 0.38, false); l.rotation.x = Math.PI / 2 - 0.75; });
  } },
  toad: { fur: '#5DB143', body: '#FFF1A8', head(h, g) {
    put(h, sphere(0.5, 22, 14), M('#FFF1A8'), 0, -0.16, 0.12).scale.set(1.08, 0.62, 0.95);
    both((s) => { put(h, sphere(0.2, 16, 12), M('#5DB143'), 0.28 * s, 0.42, 0.14); put(h, sphere(0.15, 14, 10), M(WHITE), 0.28 * s, 0.45, 0.25, false); put(h, sphere(0.09, 12, 10), M(INK, 0.15), 0.27 * s, 0.45, 0.36, false); put(h, sphere(0.03, 6, 5), M(WHITE), 0.3 * s, 0.5, 0.44, false); put(h, sphere(0.025, 6, 5), M(INK), 0.07 * s, 0.05, 0.56, false); });
    const m = put(h, new THREE.TorusGeometry(0.3, 0.024, 6, 26, Math.PI), M(INK, 0.4), 0, -0.02, 0.5, false); m.rotation.z = Math.PI; m.scale.y = 0.5;
    both((s) => { const b = put(g, cone(0.12, 0.2, 10), M('#F5A524'), 0.11 * s, 0.86, 0.38); b.rotation.z = (Math.PI / 2) * s; }); put(g, sphere(0.06, 8, 6), M('#F5A524'), 0, 0.86, 0.4);
  } },
};

/** Mayor Nanny goes on four legs, like a proper goat. */
function nanny(): THREE.Group {
  const g = new THREE.Group(), fur = M('#FFF4DC'), oak = M('#D9A066');
  put(g, sphere(0.48, 22, 16), fur, 0, 0.82, -0.2).scale.set(0.9, 0.88, 1.35);
  both((s) => { for (const z of [-0.6, 0.18]) { put(g, cyl(0.1, 0.09, 0.5, 10), fur, 0.24 * s, 0.3, z); put(g, cyl(0.1, 0.11, 0.12, 10), M('#A86B3C'), 0.24 * s, 0.06, z); } });
  put(g, sphere(0.13, 10, 8), fur, 0, 1.05, -0.86).scale.y = 1.3;
  const h = new THREE.Group(); h.position.set(0, 1.42, 0.45); g.add(h);
  put(h, sphere(0.4, 22, 16), fur); put(h, sphere(0.22, 16, 12), fur, 0, -0.14, 0.3).scale.set(1, 0.85, 1);
  both((s) => { const e = put(h, sphere(0.13, 10, 8), fur, 0.42 * s, 0.04, -0.04); e.scale.set(1.5, 0.6, 0.5); e.rotation.z = -0.3 * s; const k = put(h, new THREE.TorusGeometry(0.2, 0.055, 8, 14, Math.PI * 0.75), oak, 0.17 * s, 0.36, -0.12); k.rotation.y = Math.PI / 2; k.rotation.x = 0.1 * s; });
  eyes(h, 0.06, 0.36, 0.16, 0.09); nose(h, -0.09, 0.51, '#F2729B'); smile(h, -0.18, 0.49, 0.06); put(h, cone(0.09, 0.28, 10), fur, 0, -0.42, 0.3).rotation.x = Math.PI;
  // The mayor's chain
  const c = put(g, new THREE.TorusGeometry(0.33, 0.04, 8, 26), M('#FFD84D', 0.25), 0, 1.12, 0.28); c.rotation.x = 1.15; put(g, sphere(0.1, 12, 8), M('#FFD84D', 0.25), 0, 0.92, 0.5).scale.z = 0.5;
  g.userData.waves = { turns: [h], arm: null };
  return g;
}

export interface Pose { turns: THREE.Object3D[]; arm: THREE.Object3D | null }
export function character(id: CastId): THREE.Group {
  if (id === 'nanny') return nanny();
  const l = LOOKS[id], g = new THREE.Group();
  put(g, sphere(0.42, 22, 16), M(l.body), 0, 0.56, 0).scale.set(1, 1.05, 0.9);
  both((s) => put(g, sphere(0.16, 12, 10), M(l.fur), 0.2 * s, 0.13, 0.1).scale.set(1, 0.8, 1.3));
  const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(0.4 * s, 0.86, 0.04); put(a, sphere(0.11, 10, 8), M(l.body), 0.03 * s, -0.12, 0.03).scale.y = 1.7; put(a, sphere(0.12, 12, 10), M(l.hand ?? l.fur), 0.06 * s, -0.33, 0.07); g.add(a); return a; });
  const h = new THREE.Group(); h.position.y = 1.42; g.add(h);
  put(h, sphere(0.55, 30, 22), M(l.fur));
  l.head(h, g);
  const pose: Pose = { turns: [h], arm: arms[1] };
  g.userData.waves = pose;
  return g;
}

interface Folk { moves: Moves; last: number; busy: number }
/** The Blender friends: which file, and for the raccoons how each one wears it (as in art/blender/turbo/char_raccoon.py). */
const FOLK: Partial<Record<CastId, { file: string; cap?: number; glasses?: boolean; stretch?: [number, number, number] }>> = {
  hattie: { file: 'char_hattie' }, dot: { file: 'char_dot' },
  nibbles: { file: 'char_raccoon', cap: 0, stretch: [1.08, 0.97, 1.08] },
  crumb: { file: 'char_raccoon', cap: Math.PI, stretch: [0.93, 1.08, 0.93] },
  sprinkles: { file: 'char_raccoon', cap: -1.05, glasses: true },
};
/** Someone who can move, or null if they are not in. `crew`: the raccoons in their pit overalls. */
function folk(id: CastId, crew: boolean): THREE.Group | null {
  const f = FOLK[id], o = f && cloneModel('turbo', f.file);
  if (!f || !o) return null;
  const show = (name: string, on: boolean) => { for (const x of named(o, name)) x.visible = on; };
  if (f.cap !== undefined) {
    for (const x of named(o, 'hat_cap')) x.rotateY(f.cap);
    show('glasses', !!f.glasses); show('box', false);
    for (const n of ['overalls', 'overalls_l', 'overalls_r']) show(n, crew);
  }
  if (f.stretch) o.scale.set(...f.stretch);
  // Only the biggest shape casts a shadow: the party has five of them at once, and every shadow is drawn again
  for (const level of (o as THREE.LOD).isLOD ? (o as THREE.LOD).levels.map((l) => l.object) : [o]) {
    let big: THREE.Mesh | null = null;
    const count = (m: THREE.Mesh) => m.geometry.index?.count ?? m.geometry.attributes.position.count;
    level.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh) return; m.castShadow = false; if (!big || count(m) > count(big)) big = m; });
    if (big) (big as THREE.Mesh).castShadow = true;
  }
  const g = new THREE.Group(), moves = animate(o, clipsOf('turbo', f.file));
  g.add(o);
  moves.play('idle');
  g.userData.folk = { moves, last: NaN, busy: 0 } satisfies Folk;
  g.userData.live = true;
  return g;
}
/** Do one movement ('sorry', 'cheer'...) to the end, then go back to what they were doing. Nothing for a code-made friend. */
export function act(g: THREE.Object3D, name: string, seconds: number): void {
  const f = g.userData.folk as Folk | undefined;
  if (!f || f.busy > 0 || !f.moves.has(name)) return;
  f.moves.play(name, { loop: false }); f.busy = seconds;
}

/** A gentle hello: looks about, bobs, and waves one arm while `on`. */
export function sayHello(g: THREE.Object3D, t: number, on: boolean): void {
  const f = g.userData.folk as Folk | undefined;
  if (f) {
    const dt = Number.isFinite(f.last) ? Math.max(0, t - f.last) : 0;
    f.last = t; f.busy -= dt;
    if (f.busy <= 0) f.moves.play(on ? 'wave' : 'idle', { loop: true });
    f.moves.update(dt);
    return;
  }
  const p = g.userData.waves as Pose | undefined;
  if (!p) return;
  for (const o of p.turns) o.rotation.y = Math.sin(t * 0.8) * 0.3;
  if (p.arm) p.arm.rotation.z = on ? 2.5 + Math.sin(t * 9) * 0.35 : 0;
}

/** Someone to stand about: the Blender friend with all their movements, or the code-made one as a body in one piece and an arm that waves. */
export function lightFigure(id: CastId, crew = false): THREE.Group {
  const made = folk(id, crew);
  if (made) return made;
  const full = character(id), p = full.userData.waves as Pose, g = new THREE.Group();
  g.add(onePiece(full, p.arm ? [p.arm] : []));
  let arm: THREE.Object3D | null = null;
  if (p.arm) { const at = p.arm.position.clone(); p.arm.removeFromParent(); p.arm.position.set(0, 0, 0); const m = onePiece(p.arm); m.castShadow = false; m.position.copy(at); g.add(m); arm = m; }
  g.userData.waves = { turns: [], arm } satisfies Pose;
  return g;
}
