/**
 * Bobbin's Blender toys (art/blender/bobbin, public/models/bobbin). Every maker gives back null while its file is not
 * there, and models.ts, rooftops.ts and marmalade.ts build the old one in code instead. World 1's friends load before
 * the game opens (core/gameArt.ts); the rest come in quietly while the map is up.
 */
import * as THREE from 'three';
import { cloneModel, loadSome, ownMaterial, swapMaterial } from '../../core/models';
import { keepShared, mat, put, rbox } from '../../hub/toy';
import type { BaddieModel } from './models';
import type { Baddie } from './sim';

const AREA = 'bobbin';

/** Needed a little later: the other worlds, and what is behind the Door. */
export const LATER_ART = ['thistlehog', 'crow', 'owl', 'seed', 'berry', 'dandelion', 'snail', 'cart', 'lantern', 'countess',
  'gosling_night', 'pigeon', 'roly', 'gosling_kite', 'dozy', 'sock_teal', 'sock_pink', 'sock_lilac', 'line_post', 'paper_boat', 'paper_boat_little', 'honk_balloon', 'gong',
  'crumpet', 'crumpet_bare', 'marmalade', 'egg_cosy'];
/** The rest, after the first picture: the game never waits for these. */
let rest: Promise<void> | null = null;
export const loadRest = (): Promise<void> => (rest ??= loadSome(AREA, LATER_ART, 60_000));
/** Wait a moment for them, if they are still on their way: never longer than `ms`. */
export const artReady = (ms = 2500): Promise<void> => Promise.race([rest ?? Promise.resolve(), new Promise<void>((go) => { setTimeout(go, ms); })]);

/** Lamps shine in their own colour, whatever the light. */
const lamp = new THREE.MeshBasicMaterial({ vertexColors: true, name: 'glow' });
lamp.userData.shared = true;

/** A copy of a model, or null if its file is not in yet. */
export function toy(name: string): THREE.Group | null {
  const o = cloneModel(AREA, name, { lod: false });
  if (!o) return null;
  swapMaterial(o, 'glow', lamp);
  const g = new THREE.Group();
  g.add(keepShared(o));
  return g;
}

/** The same, turned to face along the page (+x), like everything that walks there. */
export function sideways(name: string): THREE.Group | null {
  const o = toy(name);
  if (!o) return null;
  const g = new THREE.Group();
  o.rotation.y = Math.PI / 2;
  g.add(o);
  return g;
}

/** A named part of a toy. Moving one that is not there does nothing. */
export const joint = (root: THREE.Object3D, name: string): THREE.Object3D => root.getObjectByName(name) ?? new THREE.Object3D();
/** The paint on one part, for this copy alone. */
export const paintOf = (root: THREE.Object3D, part: string): THREE.MeshStandardMaterial[] => ownMaterial(joint(root, part), 'accent');

export function dizzyStars(parent: THREE.Object3D, y: number): THREE.Group {
  const g = new THREE.Group();
  g.position.y = y;
  for (let i = 0; i < 3; i++) {
    const s = put(g, new THREE.OctahedronGeometry(0.07), mat('#FFD84D', 0.3, '#7A5233'), Math.cos((i / 3) * Math.PI * 2) * 0.3, 0, Math.sin((i / 3) * Math.PI * 2) * 0.3, false);
    s.scale.z = 0.5;
  }
  g.visible = false;
  parent.add(g);
  return g;
}

/** Three little z's drifting up from someone asleep. */
export function sleepyZs(parent: THREE.Object3D, y: number): THREE.Group {
  const g = new THREE.Group();
  g.position.y = y;
  const ink = mat('#FFFFFF', 0.5, '#CBD5E1');
  for (let i = 0; i < 3; i++) {
    const z = new THREE.Group(), k = 0.7 + i * 0.3;
    for (const [w, x, yy, a] of [[0.16, 0, 0.08, 0], [0.2, 0, 0, 0.9], [0.16, 0, -0.08, 0]]) put(z, rbox(w, 0.035, 0.03, 0.01, 1), ink, x, yy, 0, false).rotation.z = a;
    z.scale.setScalar(k); z.position.set(0.1 + i * 0.2, i * 0.28, 0.2);
    g.add(z);
  }
  g.visible = false;
  parent.add(g);
  return g;
}

const FILES: Record<Baddie['kind'], string> = {
  beetle: 'beetle', puffball: 'puffball', gosling: 'gosling', thistlehog: 'thistlehog', crow: 'crow',
  nightgosling: 'gosling_night', pigeon: 'pigeon', roly: 'roly', skygosling: 'gosling_kite',
};

/** A cheeky one from its file, moving the same way as the code-made one. */
export function baddieToy(kind: Baddie['kind']): BaddieModel | null {
  const inner = sideways(FILES[kind]);
  if (!inner) return null;
  if (kind === 'crow') inner.children[0].scale.setScalar(0.85);
  const group = new THREE.Group();
  group.add(inner);
  const part = (n: string) => joint(inner, n);
  const wings = [part('wing_l'), part('wing_r')], feet = [part('foot_l'), part('foot_r')], head = part('head'), beak = part('beak'), eyes = part('eyes'), ball = part('ball'), kite = part('kite');
  const bows = [0, 1, 2, 3].map((i) => part(`bow_${i}`)), bowY = bows.map((b) => b.position.y);
  const stars = kind === 'beetle' ? dizzyStars(group, 0.85) : kind === 'gosling' ? dizzyStars(group, 1.15) : null, zs = kind === 'nightgosling' ? sleepyZs(group, 1.15) : null;
  /** Both wings lifted by `a`. */
  const flap = (a: number) => { wings[0].rotation.z = -a; wings[1].rotation.z = a; };
  let spin = 0, blink = 1 + Math.random() * 3, faded = false;
  const fade = (k: number) => inner.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    if (!faded) { m.material = (m.material as THREE.Material).clone(); (m.material as THREE.Material).transparent = true; }
    (m.material as THREE.Material).opacity = k;
  });
  return {
    group,
    update(dt, t, b) {
      group.visible = b.state !== 'gone';
      if (!group.visible) return;
      const face = b.dir > 0 ? -0.35 : Math.PI + 0.35;
      inner.rotation.y += (face - inner.rotation.y) * Math.min(1, dt * 8);
      const dizzy = b.state === 'dizzy', leaving = b.state === 'leaving';
      if (stars) { stars.visible = dizzy; stars.rotation.y = t * 4; }
      if (zs) { zs.visible = dizzy && b.t > 0.8; zs.position.y = 1.15 + Math.sin(t * 2) * 0.06; }
      group.scale.setScalar(kind === 'puffball' && leaving ? 1 + b.t * 2 : 1);
      if (leaving) { fade(Math.max(0, 1 - b.t / 2)); faded = true; }
      blink -= dt;
      if (blink < 0) blink = 2 + Math.random() * 3;
      eyes.scale.y = blink < 0.1 ? 0.12 : 1;
      switch (kind) {
        case 'beetle':
          inner.position.y = b.state === 'walk' ? Math.abs(Math.sin(t * 9)) * 0.04 : 0;
          inner.rotation.z = dizzy ? Math.sin(t * 6) * 0.2 : 0;
          flap(0.2 + Math.sin(t * 30) * 0.3);
          break;
        case 'puffball': {
          const squash = b.y > b.def.y + 1 - b.h - 0.05 ? 0.2 : -0.05;
          inner.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5);
          break;
        }
        case 'gosling':
          inner.rotation.z = dizzy ? 0.5 : Math.sin(t * 10) * 0.1;
          inner.position.y = dizzy ? -0.04 : 0;
          feet.forEach((f, i) => { f.rotation.x = Math.sin(t * 10 + i * Math.PI) * 0.45; });
          beak.rotation.x = Math.max(0, Math.sin(t * 5)) * 0.4;
          flap(leaving ? 0.8 + Math.sin(t * 16) * 0.4 : Math.sin(t * 10) * 0.08);
          break;
        case 'thistlehog':
          // He faces you while he rolls along
          inner.rotation.y = -Math.PI / 2 + 0.35 * b.dir;
          spin -= (b.dir * 3 * dt) / 0.35;
          ball.rotation.z = spin;
          break;
        case 'nightgosling': {
          const nap = dizzy ? Math.min(1, b.t * 1.5) : 0;
          inner.rotation.z = nap ? 0.12 : Math.sin(t * 8) * 0.08;
          inner.scale.set(1 + nap * 0.12, 1 - nap * 0.26, 1 + nap * 0.12);
          head.rotation.x = nap * 0.45;
          feet.forEach((f, i) => { f.visible = !nap; f.rotation.x = Math.sin(t * 8 + i * Math.PI) * 0.45; });
          beak.rotation.x = nap && b.t < 1 ? Math.sin(b.t * Math.PI) * 0.5 : leaving ? Math.abs(Math.sin(t * 2)) * 0.5 : 0;
          if (nap > 0.6) eyes.scale.y = 0.12;
          break;
        }
        case 'pigeon': {
          const up = b.y < b.def.y + 1 - b.h - 0.05;
          inner.position.y = leaving ? b.t * 2.4 : 0;
          inner.scale.y = up || leaving ? 1.05 : 0.93;
          flap(up || leaving ? 0.7 + Math.sin(t * 22) * 0.7 : 0.06);
          break;
        }
        case 'roly':
          inner.rotation.y = -Math.PI / 2;
          spin -= (b.dir * 2.6 * dt) / 0.4;
          ball.rotation.z = spin;
          break;
        case 'skygosling':
          inner.rotation.z = Math.sin(t * 1.6) * 0.12;
          inner.position.y = leaving ? b.t * 1.4 : 0;
          kite.rotation.y = leaving ? b.t * 7 : 0;
          bows.forEach((k, i) => { k.position.y = bowY[i] + Math.sin(t * 5 - i) * 0.07; k.visible = !leaving; });
          flap(leaving ? 0.9 + Math.sin(t * 9) * 0.3 : 0.05);
          break;
        case 'crow':
          flap(Math.sin(t * 12) * 0.6);
          break;
      }
    },
  };
}
