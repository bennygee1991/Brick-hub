/** Dream House's people from their Blender models (`art/blender/dream/people.py`), moved by turning their parts. Null until the models are in. */
import * as THREE from 'three';
import { cloneModel, modelReady, named } from '../../core/models';
import type { Body } from '../../hub/visitors';
import type { PetKind } from './progress';

export type Neighbour = 'lulu' | 'barnaby' | 'bumble';
/** Taller than the toys they are modelled as, to stand beside the children's animals. */
const TALL: Record<Neighbour, number> = { lulu: 1.62, barnaby: 1.5, bumble: 1.62 };
type Parts = Record<string, THREE.Object3D | undefined>;

function toy(id: string, scale: number, names: string[]): { group: THREE.Group; inner: THREE.Object3D; p: Parts; blink(t: number): void } | null {
  if (!modelReady('dream', id)) return null;
  const m = cloneModel('dream', id, { lod: false });
  if (!m) return null;
  const group = new THREE.Group(), inner = new THREE.Group(), p: Parts = {};
  m.scale.multiplyScalar(scale);
  inner.add(m); group.add(inner);
  for (const n of names) p[n] = named(m, n)[0];
  const eyes = [...named(m, 'eye_l'), ...named(m, 'eye_r')].map((o) => ({ o, y: o.scale.y }));
  return { group, inner, p, blink: (t) => { for (const e of eyes) e.o.scale.y = e.y * (t % 3.7 < 0.12 ? 0.1 : 1); } };
}
const turn = (o: THREE.Object3D | undefined, x: number, z?: number) => { if (o) { o.rotation.x = x; if (z !== undefined) o.rotation.z = z; } };

export function neighbour(id: Neighbour): Body | null {
  const b = toy(`nb_${id}`, TALL[id], ['head', 'arm_l', 'arm_r', 'leg_l', 'leg_r', 'bag', 'cupcake', 'ear_l', 'ear_r', 'antenna_l', 'antenna_r', 'wing_l', 'wing_r']);
  if (!b) return null;
  const { p, inner } = b, cake = p.cupcake?.position.y ?? 0;
  let up = 0;
  return {
    group: b.group, height: 1.6,
    animate(dt, t, s) {
      const f = t * 10, walk = s.walking ? 1 : 0, air = Math.min(1, s.hop * 3);
      up += ((s.wave > 0 ? 1 : 0) - up) * Math.min(1, dt * 9);
      turn(p.leg_l, Math.sin(f) * 0.65 * walk); turn(p.leg_r, -Math.sin(f) * 0.65 * walk);
      // Waves with the hand that isn't holding anything
      turn(p.arm_l, -Math.sin(f) * 0.5 * walk, -up * (1.9 + Math.sin(t * 12) * 0.3) - air * 1.2 * (1 - up));
      turn(p.arm_r, Math.sin(f) * (id === 'barnaby' ? 0.12 : 0.4) * walk, id === 'barnaby' ? 0 : air * 1.2);
      inner.position.y = s.hop + Math.abs(Math.sin(f)) * 0.05 * walk;
      inner.rotation.z = Math.sin(f) * (id === 'bumble' ? 0.09 : 0.04) * walk;
      inner.scale.set(1, 1 + Math.sin(t * 2.4) * 0.012, 1);
      if (p.head) { p.head.rotation.y = walk ? 0 : Math.sin(t * 0.7) * 0.22; p.head.rotation.z = Math.sin(t * 1.1) * 0.05; }
      turn(p.bag, Math.sin(t * 2 + (walk ? f : 0)) * 0.15);
      // Barnaby tosses the cupcake up as he hops, and catches it
      if (p.cupcake) { p.cupcake.position.y = cake + s.hop * 0.7; p.cupcake.rotation.y = s.hop * 6; }
      for (const [n, k] of [['ear_l', 1], ['ear_r', -1], ['antenna_l', 1], ['antenna_r', -1]] as const) if (p[n]) p[n]!.rotation.z = Math.sin(t * 2.3 + k) * 0.07 + k * air * 0.2;
      const buzz = Math.sin(t * 60) * (0.12 + 0.4 * Math.max(air, walk * 0.4));
      if (p.wing_l) p.wing_l.rotation.y = buzz; if (p.wing_r) p.wing_r.rotation.y = -buzz;
      b.blink(t);
    },
  };
}

/** Pom-Pom's parts and movement. `h` is how high this hop is. */
export function pomToy(): { group: THREE.Object3D; update(t: number, h: number): void } | null {
  const b = toy('pompom', 1.18, ['tuft', 'hand_l', 'hand_r', 'foot_l', 'foot_r']);
  if (!b) return null;
  const { p, inner } = b;
  return {
    group: b.group,
    update(t, h) {
      const breathe = Math.sin(t * 3.1) * 0.025, up = Math.min(1, h * 3);
      inner.position.y = h; inner.scale.set(1 - breathe - up * 0.04, 1 + breathe + up * 0.08, 1 - breathe - up * 0.04); inner.rotation.z = Math.sin(t * 1.3) * 0.05;
      turn(p.tuft, Math.sin(t * 2) * 0.08, Math.sin(t * 3) * 0.16 + h * 0.6);
      turn(p.hand_l, 0, -up * 1.1 - Math.sin(t * 3.1) * 0.08); turn(p.hand_r, 0, up * 1.1 + Math.sin(t * 3.1) * 0.08);
      turn(p.foot_l, up * 0.5); turn(p.foot_r, up * 0.5);
      b.blink(t);
    },
  };
}

export function petToy(kind: PetKind): { group: THREE.Group; update(dt: number, t: number, walking: boolean): void } | null {
  const b = toy(`pet_${kind}`, 1.25, ['head', 'tail', 'tail_2', 'tail_3', 'ear_l', 'ear_r', 'leg_fl', 'leg_fr', 'leg_bl', 'leg_br', 'foot_l', 'foot_r', 'nose']);
  if (!b) return null;
  const { p, inner } = b, bunny = kind === 'bunny';
  let sit = 0;
  return {
    group: b.group,
    update(dt, t, walking) {
      const f = t * (bunny ? 8 : 12), w = walking ? 1 : 0, a = Math.sin(f) * 0.7 * w;
      sit += ((walking ? 0 : 1) - sit) * Math.min(1, dt * 6);
      turn(p.leg_fl, a); turn(p.leg_br, a); turn(p.leg_fr, bunny ? a : -a); turn(p.leg_bl, -a);
      turn(p.foot_l, -a); turn(p.foot_r, -a);
      inner.position.y = Math.abs(Math.sin(f / 2)) * (bunny ? 0.2 : 0.05) * w;
      inner.rotation.x = bunny ? Math.cos(f / 2) * 0.12 * w : 0;
      inner.scale.y = 1 + Math.sin(t * 2.2) * 0.015 * sit;
      if (p.head) { p.head.rotation.y = Math.sin(t * 0.7) * 0.35 * sit; p.head.rotation.z = Math.sin(t * 0.9) * 0.08 * sit; }
      const wag = Math.sin(t * (kind === 'puppy' ? (walking ? 16 : 9) : 3)) * (kind === 'puppy' ? 0.5 : 0.25);
      for (const n of ['tail', 'tail_2', 'tail_3']) if (p[n]) p[n]!.rotation.z = wag;
      for (const [n, k] of [['ear_l', 1], ['ear_r', -1]] as const) if (p[n]) p[n]!.rotation.z = Math.sin(t * 2 + k) * 0.05 - k * Math.abs(a) * (kind === 'puppy' ? 0.5 : 0.15);
      if (p.nose) p.nose.position.y = nose(p.nose) + (Math.sin(t * 25) > 0.4 && t % 2 < 0.8 ? 0.004 : 0);
      b.blink(t);
    },
  };
}
const nose = (o: THREE.Object3D): number => (o.userData.y ??= o.position.y) as number;
