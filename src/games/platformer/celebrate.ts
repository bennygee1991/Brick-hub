/** The big happy moments: each Tinkerbot's own little dance when it's freed, and the party at the flag. */
import * as THREE from 'three';
import { bits, isCalm } from '../../core/calm';
import { PAL } from '../../core/palette';
import type { Puff } from './fx';
import type { TinkerbotDef } from './levels';
import { flower, type Robot } from './models';

const RAINBOW = [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.blue, PAL.purple];
/** How long a Tinkerbot dances before it rockets home: the first time, and when it has been before. */
export const DANCE = { first: 1.5, again: 0.6 };
/** The flag to the results card (seconds). It always shows within 3 seconds. */
export const PARTY = { full: 2.6, calm: 1.4 };
export const partyTime = (friends: number): number => (friends && !isCalm() ? PARTY.full : PARTY.calm);

/** One frame of a dance: twirls and hops, throwing about whatever goes with the job. `t` goes from 0 to `secs`. */
export function jobDance(bot: Robot, tool: TinkerbotDef['tool'], t: number, secs: number, dt: number, puff: Puff, at: THREE.Vector3): void {
  const k = t / secs;
  bot.group.position.y = Math.abs(Math.sin(k * Math.PI * 3)) * 0.45;
  bot.group.rotation.y = k * Math.PI * (secs > 1 ? 4 : 2);
  bot.arms[0].rotation.z = -2.5 + Math.sin(t * 14) * 0.35; bot.arms[1].rotation.z = 2.5 + Math.sin(t * 14) * 0.35;
  // About ten throws a second, whatever the screen does
  if (Math.floor((t - dt) * 10) === Math.floor(t * 10)) return;
  const n = Math.floor(t * 10);
  if (tool === 'brush') puff(at, RAINBOW[n % RAINBOW.length], 4, 3.4, 4.5, 0.75, 1.1);
  else if (tool === 'whisk') puff(at, n % 3 ? PAL.white : PAL.cream, 5, 2.6, 5, 0.8, 0.8);
  else if (tool === 'hammer') puff(at, n % 2 ? PAL.yellow : PAL.orange, 4, 4, 3.4, 0.5, 0.6);
  else puff(at, n % 2 ? PAL.sky : PAL.leaf, 3, 2.4, 3.6, 0.6, 0.7);
}

/** Flowers that pop up in a ring, stay a moment, and tuck themselves away. */
export function sprout(scene: THREE.Scene, middle: THREE.Vector3, n = bits(9)): (dt: number) => boolean {
  const colours = [PAL.pink, PAL.yellow, PAL.lilac, PAL.red, PAL.white], all = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const f = flower(colours[i % colours.length]), a = (i / n) * Math.PI * 2, r = 1 + (i % 2) * 0.45;
    f.position.set(middle.x + Math.cos(a) * r, middle.y, middle.z + Math.sin(a) * r);
    f.scale.setScalar(0.01);
    all.add(f);
  }
  scene.add(all);
  let t = 0;
  return (dt) => {
    t += dt;
    all.children.forEach((f, i) => { const s = Math.min(1, Math.max(0, (t - i * 0.06) * 4)), out = Math.min(1, Math.max(0, (4 - t) * 3)); f.scale.setScalar(Math.max(0.01, (s + Math.sin(s * Math.PI) * 0.5) * out * 1.3)); });
    if (t < 4) return true;
    all.removeFromParent();
    all.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    return false;
  };
}

/** Paper bits from both sides of the flag. */
export function cannons(puff: Puff, flag: THREE.Vector3): void {
  for (const side of [-1, 1]) RAINBOW.forEach((c, i) => puff(new THREE.Vector3(flag.x + side * 1.7, flag.y + 0.6, flag.z + 0.4), c, 6, 1.6 + i * 0.35, 7 + i, 1.2, 0.34));
}

/** Where friend number `i` is in the line behind Bolt, `t` seconds in: down from the sky, then wiggling along. */
export function conga(i: number, t: number, bolt: THREE.Vector3, out: THREE.Vector3): { turn: number; kick: number } {
  const land = Math.max(0, 1 - Math.max(0, t - i * 0.12) / 0.45), beat = t * 7 - i * 0.7;
  out.set(bolt.x - 1.05 * (i + 1) + Math.sin(beat) * 0.14, bolt.y + land * land * 7 + (land ? 0 : Math.abs(Math.sin(beat)) * 0.28), bolt.z - 0.4 * (i + 1));
  return { turn: Math.sin(beat) * 0.35 + 0.25, kick: land ? 0 : Math.sin(beat) };
}
