/**
 * The people of the railway, passenger size: Barnaby Brock the conductor,
 * Mabel Mole who runs the Yard, Gus Gearwhistle the mechanic and Toot. They
 * come from art/blender/clickety/people.py with their own movements; until the
 * file is in, a simple code-made toy stands there instead.
 */
import * as THREE from 'three';
import { animate, type Moves } from '../../../core/animate';
import { clipsOf, cloneModel } from '../../../core/models';
import { PAL } from '../../../core/palette';
import { cone, cyl, mat, mergeStatic, put, rbox, sphere } from '../../../hub/toy';

export type FolkId = 'barnaby' | 'mabel' | 'gus' | 'toot';
const FILE: Record<FolkId, string> = { barnaby: 'barnaby_brock', mabel: 'mabel_mole', gus: 'gus_gearwhistle', toot: 'toot_robot' };

export interface Person {
  root: THREE.Group;
  /** One movement ('talk', 'cheer', 'wave', 'thumbs_up'...), then back to standing. `loop` keeps it going until 'idle'. */
  act(name: string, seconds?: number): void;
  update(dt: number): void;
}

/** The code-made one: about 2 tall like the file, looking along +z. */
function made(id: FolkId): THREE.Group {
  const g = new THREE.Group();
  const [fur, body] = { barnaby: [PAL.slate, PAL.navy], mabel: [PAL.navy, PAL.orange], gus: [PAL.cream, PAL.blue], toot: [PAL.orange, PAL.orange] }[id];
  put(g, sphere(0.44, 18, 12), mat(body, 0.5), 0, 0.56, 0);
  for (const s of [-1, 1]) {
    put(g, sphere(0.16, 10, 8), mat(fur, 0.5), 0.2 * s, 0.12, 0.08);
    put(g, sphere(0.13, 10, 8), mat(fur, 0.5), 0.5 * s, 0.6, 0.08);
    put(g, sphere(0.09, 10, 8), mat(id === 'toot' ? PAL.sky : PAL.white, 0.2), 0.18 * s, 1.48, 0.46);
    if (id !== 'toot') put(g, sphere(0.055, 8, 6), mat(PAL.ink, 0.2), 0.18 * s, 1.48, 0.53);
  }
  put(g, sphere(0.5, 20, 14), mat(id === 'barnaby' ? PAL.white : fur, 0.5), 0, 1.42, 0);
  if (id === 'barnaby') { for (const s of [-1, 1]) put(g, sphere(0.34, 14, 10), mat(PAL.navy, 0.5), 0.25 * s, 1.46, 0.02).scale.set(0.66, 1.1, 1.25); put(g, cyl(0.44, 0.42, 0.24, 18), mat(PAL.red, 0.5), 0, 1.95, 0); }
  if (id === 'mabel') { put(g, sphere(0.5, 18, 10), mat(PAL.yellow, 0.3), 0, 1.66, -0.02).scale.set(1.02, 0.8, 1.02); put(g, sphere(0.12, 10, 8), mat(PAL.pink, 0.3), 0, 1.3, 0.6); }
  if (id === 'gus') { for (const s of [-1, 1]) put(g, cone(0.09, 0.26, 10), mat(PAL.oak, 0.5), 0.2 * s, 1.95, 0); put(g, sphere(0.08, 10, 8), mat(PAL.pink, 0.3), 0, 1.33, 0.5); }
  if (id === 'toot') { put(g, cyl(0.5, 0.5, 0.14, 18), mat(PAL.blue, 0.5), 0, 1.88, 0); put(g, sphere(0.09, 10, 8), mat(PAL.yellow, 0.3), 0.3, 2.15, 0); put(g, rbox(0.8, 0.34, 0.2, 0.08, 1), mat(PAL.ink, 0.3), 0, 1.48, 0.36); }
  else put(g, sphere(0.07, 8, 6), mat(PAL.ink, 0.3), 0, 1.34, 0.52);
  mergeStatic(g, true);
  return g;
}

/** Someone to stand about, `tall` high. */
export function person(id: FolkId, tall = 0.4): Person {
  const root = new THREE.Group();
  const file = cloneModel('clickety', FILE[id], { lod: false });
  const inner = file ?? made(id);
  inner.scale.setScalar(tall / 2.1);
  root.add(inner);
  root.userData.live = true;
  let moves: Moves | null = null, left = 0, t = 0, hop = 0;
  if (file) { moves = animate(file, clipsOf('clickety', FILE[id])); moves.play('idle'); }
  return {
    root,
    act(name, seconds = 2) { left = seconds; hop = 1; if (moves?.has(name)) moves.play(name, { loop: name === 'talk' || name === 'scrub' }); },
    update(dt) {
      t += dt;
      if (left > 0) { left -= dt; if (left <= 0) moves?.play('idle'); }
      if (moves) moves.update(dt);
      // The code-made one just bobs
      else { hop = Math.max(0, hop - dt); inner.position.y = Math.abs(Math.sin(t * (left > 0 ? 9 : 2))) * (left > 0 ? 0.03 : 0.006); }
    },
  };
}
