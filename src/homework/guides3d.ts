/**
 * The guides of the three maths worlds, standing by their tables: Captain Nova, Tilly and Rowan. They are
 * the same moving pictures as in their worlds, on a card that always faces the child, so they
 * cost next to nothing to draw. Each waves when somebody comes near. With no pictures, nobody stands there.
 */
import * as THREE from 'three';
import type { ActivityId } from './activities';
import { questActor } from './quest/actors';
import { crew } from './rocket/actors';
import type { Spot } from './room';
import { actor } from './workshop/actors';
import type { ActorOptions } from './worlds/actors';
import type { Actor } from './worlds/world';

const WHO: Partial<Record<ActivityId, { make: (o: ActorOptions) => Actor; /** Beside the table, and how tall the picture is. */ dx: number; dz: number; tall: number }>> = {
  rocket: { make: (o) => crew('nova', o), dx: 3.1, dz: -0.9, tall: 2 },
  tables: { make: (o) => actor('tilly', o), dx: 1.5, dz: 1.15, tall: 2 },
  maths3: { make: (o) => questActor('rowan', o), dx: 1.95, dz: -0.3, tall: 2 },
};
const NEAR = 3, FAR = 4.2;

export interface Guide { sprite: THREE.Sprite; /** Somebody is standing at `p`. */ update(p: Spot): void; wave(): void }
export function guideFor(id: ActivityId): Guide | null {
  const who = WHO[id];
  if (!who) return null;
  const mat = new THREE.SpriteMaterial({ transparent: true, alphaTest: 0.02 }), sprite = new THREE.Sprite(mat);
  sprite.visible = false;
  sprite.position.set(who.dx, 0, who.dz);
  sprite.center.set(0.5, 0.06);
  sprite.userData.table = id;
  // Waiting is one still picture here, so nothing is drawn again until they wave
  const a = who.make({ still: true, drawn: (c) => {
    if (!mat.map) { mat.map = new THREE.CanvasTexture(c); mat.map.colorSpace = THREE.SRGBColorSpace; mat.needsUpdate = true; sprite.scale.set((who.tall * c.width) / c.height, who.tall, 1); sprite.visible = true; }
    mat.map.needsUpdate = true;
  } });
  let met = false;
  return {
    sprite,
    wave: () => a.act('wave'),
    update(p) {
      const d = Math.hypot(p.x - (sprite.parent?.position.x ?? 0) - who.dx, p.z - (sprite.parent?.position.z ?? 0) - who.dz);
      if (!met && d < NEAR) { met = true; a.act('wave'); } else if (met && d > FAR) met = false;
    },
  };
}
