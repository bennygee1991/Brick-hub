/** Big Mop, who only wanted the Library tidy: walks, spins across the floor, then a ring of bubbles. */
import * as THREE from 'three';
import { sfx } from '../../../core/audio';
import { enemyShot } from '../combat';
import { bigMop } from '../models';
import { collideRoom } from '../room';
import type { BossDef } from './index';

export const mop: BossDef = {
  id: 'mop', save: 'big_mop', make: bigMop, calm: [22, 30], z: -2, scale: 0.85, r: 1.25, noise: 'gloop', first: 'walk', helper: 'bunny',
  lines: {
    hello: 'Who is making a MESS in my tower? Out, out!',
    help: 'Dust bunnies! Help me tidy!',
    calm: 'Oh! I only wanted it all tidy. Sorry, Wick. Up you go!',
  },
  update(s, b, dt, { k, angry, toWick }) {
    const g = b.model.group;
    let want = new THREE.Vector3();
    switch (b.state) {
      case 'walk':
        want = toWick.clone().multiplyScalar(1.7 * k);
        if (b.st <= 0) { b.state = 'spin'; b.st = 1.5; b.v.copy(toWick).multiplyScalar(7 * k); sfx('spin'); }
        break;
      case 'spin':
        want = b.v.clone().normalize().multiplyScalar(7 * k);
        g.rotation.y += dt * 14;
        if (b.st <= 0) { b.state = 'bubbles'; b.st = 1.2; }
        break;
      case 'bubbles':
        if (b.st < 0.9 && b.st + dt >= 0.9) {
          const n = angry ? 12 : 9;
          for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + b.t; enemyShot(s, 'bubble', b.p, new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), 3.4); }
          sfx('gloop');
        }
        if (b.st <= 0) { b.state = 'walk'; b.st = angry ? 1.6 : 2.4; }
        break;
    }
    const before = b.p.clone();
    if (b.state !== 'spin') b.v.lerp(want, Math.min(1, dt * 4)); else b.v.copy(want);
    b.p.addScaledVector(b.v, dt);
    collideRoom(b.p, b.r, s.room!, false);
    if (b.state === 'spin') {
      const moved = b.p.clone().sub(before), exp = b.v.clone().multiplyScalar(dt);
      if (Math.abs(moved.x - exp.x) > 1e-3) b.v.x = -b.v.x;
      if (Math.abs(moved.z - exp.z) > 1e-3) b.v.z = -b.v.z;
    } else {
      const face = Math.atan2(toWick.x, toWick.z);
      let d = face - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      g.rotation.y += d * Math.min(1, dt * 4);
    }
    b.model.update(dt, s.t, b.state === 'spin' ? 1 : angry ? 0.6 : 0.2);
  },
};
