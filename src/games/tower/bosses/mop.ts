/**
 * Big Mop, who only wanted the Library tidy. First a straight sweep across the
 * floor, then rings of bubbles with a gap to stand in, then a dizzy sit-down
 * after every sweep, showing the ticklish spot.
 */
import * as THREE from 'three';
import { sfx } from '../../../core/audio';
import { bigMop } from '../models';
import { collideRoom } from '../room';
import { careful, ringOfBubbles, wayIn } from './careful';
import type { BossDef } from './index';

const FAST = 7;

export const mop: BossDef = {
  id: 'mop', save: 'big_mop', make: bigMop, calm: [22, 30], z: -2, scale: 0.85, r: 1.25, noise: 'gloop', first: 'walk', helper: 'bunny',
  lines: {
    hello: 'Who is making a MESS in my tower? Out, out!',
    help: 'Dust bunnies! Help me tidy!',
    calm: 'Oh! I only wanted it all tidy! Thank you, Wick.',
  },
  hit: () => undefined,
  update(s, b, dt, { k, toWick }) {
    const g = b.model.group;
    const want = new THREE.Vector3();
    let spin = 0;
    switch (b.state) {
      case 'walk':
        want.copy(toWick).multiplyScalar(1.7 * k);
        if (b.st > 0) break;
        b.turn += 1;
        // The bubbles are phase 2's new idea, so they come first in it, then every other turn
        if (b.phase >= 2 && (b.phase === 2 ? b.turn % 2 === 1 : b.turn % 2 === 0)) {
          b.state = 'breathe'; b.st = 1.1; b.gapAt = wayIn(b.p);
          careful(s, b, { ring: 5, gapAt: b.gapAt, gap: b.gap }, 1.1); sfx('gloop');
        } else {
          b.state = 'twirl'; b.st = 1.1; b.aim.copy(toWick);
          careful(s, b, { lane: b.aim, long: FAST * k * 1.2 + b.r, wide: b.r * 2 }, 1.1); sfx('whoosh');
        }
        break;
      case 'twirl':
        // Leans back and twirls the handle
        spin = 5;
        if (b.st <= 0) { b.state = 'sweep'; b.st = 1.2; sfx('spin'); }
        break;
      case 'sweep': {
        want.copy(b.aim).multiplyScalar(FAST * k);
        spin = 14;
        if (b.st > 0) break;
        if (b.phase >= 3) {
          b.state = 'dizzy'; b.st = 2.2; b.soft = true; b.shown = true;
          if (b.turn < 3) s.hud.say('mop', 'Ooh, so dizzy! Mind my tickly spot!', 2400);
        } else { b.state = 'rest'; b.st = 0.9; if (b.phase === 1) b.shown = true; }
        break;
      }
      case 'breathe':
        if (b.st <= 0) { ringOfBubbles(s, b, b.p, 3.2); sfx('gloop'); b.shown ||= b.phase === 2; b.state = 'rest'; b.st = 1; }
        break;
      case 'rest':
      case 'dizzy':
        if (b.st <= 0) { b.state = 'walk'; b.st = b.phase === 1 ? 2 : 1.5; b.soft = false; }
        break;
    }
    if (b.state === 'sweep') b.v.copy(want); else b.v.lerp(want, Math.min(1, dt * 6));
    const x = b.p.x, z = b.p.z;
    b.p.addScaledVector(b.v, dt);
    collideRoom(b.p, b.r, s.room!, false);
    // Bumping into a wall ends the sweep
    if (b.state === 'sweep' && Math.hypot(b.p.x - x, b.p.z - z) < b.v.length() * dt * 0.4) b.st = Math.min(b.st, 0);
    if (spin) g.rotation.y += dt * spin;
    else if (b.state !== 'dizzy') {
      let d = Math.atan2(toWick.x, toWick.z) - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      g.rotation.y += d * Math.min(1, dt * 6);
    } else { let d = -g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rotation.y += d * Math.min(1, dt * 6); }
    g.rotation.z = b.state === 'dizzy' ? Math.sin(s.t * 6) * 0.14 : b.state === 'twirl' ? Math.sin(s.t * 20) * 0.06 : 0;
    b.sit = b.state === 'dizzy' ? 0.82 : b.state === 'breathe' ? 1.12 - b.st * 0.1 : 1;
    b.model.update(dt, s.t, spin ? 1 : 0.2);
  },
};
