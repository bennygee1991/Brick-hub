/** Tumbledown Tower: floor stars, and the three Lantern Stars hiding on every floor. */
import * as THREE from 'three';
import { sfx, tune } from '../../core/audio';
import { commit } from '../../core/state';
import { town } from '../../core/town';
import { PAL } from '../../core/palette';
import { sparkleBurst } from '../../hub/props';
import * as art from './art';
import { glowSprite } from './models';
import { ROOM, type BuiltRoom } from './room';
import { FLOORS, floorStars, rng, type FloorId } from './rules';
import { clone, later, type Session } from './session';
import { roomFor } from './walk';

/** A star someone has just earned is saved at once, so puffing out later never loses it. */
export function earn(s: Session, floor: FloorId, n: 0 | 1 | 2) {
  const had = floorStars(s.save, floor);
  if (had[n]) return;
  had[n] = true;
  s.save.stars[floor] = had;
  s.run?.earned.push({ floor, n });
  commit();
  sfx('rescue');
  s.hud.floorStars(had, n);
  if (!had.every(Boolean)) return;
  town.report({ game: 'tower', event: 'floor_page_done', data: { floor } }, s.profile);
  later(s, 1.8, () => s.hud.say('shuffle', `All three stars! Your page for ${FLOORS.find((f) => f.id === floor)!.name.replace('The', 'the')} is full!`, 4200));
}

/** Where a Lantern Star hides: tucked in beside or behind some furniture, always somewhere Wick can stand. */
export function starSpot(room: Pick<BuiltRoom, 'solids'>, seed: number): { x: number; z: number } {
  const r = rng(seed), spots: { x: number; z: number }[] = [];
  // Not in the middle, where the chest and the stairs go, and not in a doorway
  const fair = (x: number, z: number) => Math.abs(x) < ROOM.hw - 0.8 && Math.abs(z) < ROOM.hd - 0.8 && !(Math.abs(x) < 2.6 && z < 1.4 && z > -4.2)
    && !(Math.abs(x) < 2 && Math.abs(z) > ROOM.hd - 1.8) && !(Math.abs(z) < 2 && Math.abs(x) > ROOM.hw - 1.8) && roomFor(x, z, room);
  for (const o of room.solids) {
    const out = (o.kind === 'circle' ? o.r : Math.max(o.hx, o.hz)) + 0.75;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, x = o.x + Math.cos(a) * out, z = o.z + Math.sin(a) * out; if (fair(x, z)) spots.push({ x, z }); }
  }
  // Behind is best: that is a proper hiding place
  const behind = spots.filter((p) => room.solids.some((o) => Math.abs(o.x - p.x) < 0.6 && o.z > p.z));
  const from = behind.length ? behind : spots.length ? spots : [[-6.5, -3.6], [6.5, -3.6], [-6.5, 3.6], [6.5, 3.6]].map(([x, z]) => ({ x, z })).filter((p) => fair(p.x, p.z));
  return from[Math.floor(r() * from.length)] ?? { x: -6.5, z: 3.6 };
}

function lamp(on: boolean): THREE.Object3D {
  return clone(`star${on}`, () => {
    const made = art.lanternStar(on);
    if (made) return made;
    const g = new THREE.Group(), shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.2 : 0.42; if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }).center(),
      new THREE.MeshStandardMaterial(on ? { color: PAL.yellow, emissive: PAL.orange, emissiveIntensity: 0.9, roughness: 0.4 } : { color: PAL.lilac, emissive: PAL.purple, emissiveIntensity: 0.5, roughness: 0.5 }));
    g.add(m, glowSprite(on ? PAL.yellow : PAL.lilac, on ? 2.4 : 1.2, on ? 0.7 : 0.35));
    return g;
  });
}

/** Puts this room's Lantern Star in its place: lit already, or waiting for a puff. */
export function placeStar(s: Session) {
  s.star = null;
  const run = s.run!, n = run.floor.rooms[run.roomId].star;
  if (n === undefined) return;
  const at = starSpot(s.room!, run.floor.seed + run.floorIndex * 31 + run.roomId), on = (s.save.lanternStars[run.floor.id] ?? []).includes(n);
  const g = lamp(on);
  g.position.set(at.x, g.userData.stands ? 0 : 0.8, at.z);
  s.world.add(g);
  s.star = { n, at, on, g };
}

export function lightStar(s: Session) {
  const star = s.star, run = s.run;
  if (!star || star.on || !run) return;
  star.on = true;
  const floor = run.floor.id, have = [...new Set([...(s.save.lanternStars[floor] ?? []), star.n])].sort();
  s.save.lanternStars[floor] = have;
  commit();
  s.world.remove(star.g);
  star.g = lamp(true); star.g.position.set(star.at.x, star.g.userData.stands ? 0 : 0.8, star.at.z); s.world.add(star.g);
  s.effects.push(sparkleBurst(s.stage.scene, star.g.position.clone().setY(0.8), PAL.yellow));
  tune([7, 12, 16], { step: 0.09, volume: 0.1 });
  s.hud.map(run.floor, run.roomId, run.visited, run.cleared, have);
  if (have.length === 3) earn(s, floor, 2);
  else s.hud.say('shuffle', have.length === 1 ? 'You lit a Lantern Star! Two more are hiding on this floor.' : 'Another Lantern Star! Only one more to find.', 3200);
}

export function updateStar(s: Session) {
  const star = s.star;
  if (!star) return;
  star.g.rotation.y = Math.sin(s.t * 1.6) * 0.5;
  star.g.position.y = star.g.userData.stands ? 0 : 0.8 + Math.sin(s.t * 2.4) * 0.08;
  // A touch lights it too, for anyone who can't aim a puff
  if (!star.on && s.state === 'room' && Math.hypot(s.pos.x - star.at.x, s.pos.z - star.at.z) < 1) lightStar(s);
}
