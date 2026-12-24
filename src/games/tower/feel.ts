/** Tumbledown Tower: the little things that make puffing feel good. Streaks, and mischief-makers waving goodbye. */
import * as THREE from 'three';
import { sfx, tune } from '../../core/audio';
import { sparkleBurst } from '../../hub/props';
import { PAL } from '../../core/palette';
import { freeOwn, mat, put } from '../../hub/toy';
import { BAD_SCALE, clone, type Baddie, type Session } from './session';

/** How many of these times are in the last `sec` seconds. */
export const lately = (times: number[], now: number, sec: number) => times.filter((t) => now - t <= sec).length;

/** Every puff that lands pops a little higher than the last, while they keep coming. */
export function popUp(s: Session) {
  s.pops = s.t - s.popAt < 1.2 ? Math.min(12, s.pops + 1) : 0;
  s.popAt = s.t;
  sfx('pop', s.pops);
}

/** Three tucked out in two seconds is a puff party; five in four is a super one. */
export function tucked(s: Session) {
  s.freeze = Math.max(s.freeze, 0.04);
  s.tucks = [...s.tucks.filter((t) => s.t - t < 4), s.t];
  if (lately(s.tucks, s.t, 4) >= 5) { s.tucks = []; s.hud.big('Super puff party!', PAL.yellow); tune([0, 4, 7, 12, 16], { step: 0.08, volume: 0.1 }); }
  else if (lately(s.tucks, s.t, 2) === 3) { s.hud.big('Puff party!', PAL.yellow); tune([0, 4, 7], { step: 0.09, volume: 0.1 }); }
}

const paw = () => clone('paw', () => {
  const g = new THREE.Group(), m = mat(PAL.cream, 0.6);
  put(g, new THREE.SphereGeometry(0.15, 12, 8), m, 0, 0.4, 0, false);
  for (const x of [-0.11, 0, 0.11]) put(g, new THREE.SphereGeometry(0.06, 8, 6), m, x, 0.55 - Math.abs(x) * 0.4, 0, false);
  return g;
});

/** Not hurt, just tuckered out: up they float, waving a paw, and off home with a sparkle. */
export function waveGoodbye(s: Session, b: Baddie) {
  const g = b.model.group, p = paw(), k = (b.small ? 0.7 : 1) * BAD_SCALE, y = g.position.y;
  p.position.set(0.55, 0.45, 0.25); g.add(p);
  s.effects.push(sparkleBurst(s.stage.scene, b.p.clone().setY(0.6), PAL.butter));
  let t = 0;
  s.effects.push((dt) => {
    t += dt;
    g.position.y = y + t * t * 1.1 + t * 0.6;
    g.position.x += Math.sin(t * 5) * dt * 0.6;
    let turn = -g.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    g.rotation.y += turn * Math.min(1, dt * 8);
    p.rotation.z = Math.sin(t * 16) * 0.55;
    g.scale.setScalar(Math.max(0.01, k * Math.min(1, (1.7 - t) / 0.35)));
    b.model.update(dt, s.t, 0);
    if (t < 1.7 && g.parent) return true;
    s.world.remove(g); freeOwn(g);
    return false;
  });
}
