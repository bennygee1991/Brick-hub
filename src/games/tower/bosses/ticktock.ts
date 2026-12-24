/**
 * Tick-Tock, the grandfather clock. First feathers, but only while the face
 * door is open (a puff in the open face gives a hiccup and shuts it), then
 * bong rings with a gap, then a big swing of the pendulum and a dizzy turn
 * that shows the golden key.
 */
import * as THREE from 'three';
import { sfx } from '../../../core/audio';
import { enemyShot, hurtWick } from '../combat';
import { tickTock } from '../models';
import { collideRoom } from '../room';
import { careful, ringOfBubbles, wayIn } from './careful';
import type { BossDef } from './index';

const BACK = -3.1, SWING = 3.6, UP = new THREE.Vector3(0, 1, 0);

export const ticktock: BossDef = {
  id: 'ticktock', save: 'tick_tock', make: tickTock, calm: [28, 38], z: BACK, scale: 0.72, r: 1.35, noise: 'gear', first: 'tick', helper: 'gear',
  lines: {
    hello: 'Tick... tock... You are LATE, little candle!',
    help: 'Gear bugs! Wind up!',
    calm: 'Ding! Right on time. Go on up, little flame!',
  },
  hit(s, b) {
    if (b.state !== 'gape' && !(b.state === 'open' && b.st < 0.6)) return;
    b.state = 'hic'; b.st = 1; b.warn = 0; b.shown ||= b.phase === 1;
    sfx('chirp');
    if (b.turn < 3) s.hud.say('ticktock', 'Hic! Not in my face!', 1800);
  },
  update(s, b, dt, { k, toWick }) {
    const g = b.model.group, door = b.model.door!, pend = b.model.pendulum!;
    let openTo = 0, turnTo = Math.sin(b.t * 1.2) * 0.12, zTo = BACK, x = b.p.x;
    let out = 0;
    b.sit = 1;
    switch (b.state) {
      case 'tick':
        x = Math.sin(b.t * 0.45) * 5.6;
        if (b.st > 0) break;
        b.turn += 1;
        // Each phase's new idea comes first, then they take turns
        if (b.phase === 3 && b.turn % 3 === 1) {
          b.state = 'reach'; b.st = 1.2;
          careful(s, b, { half: SWING }, 1.2, 0, -1 - b.p.z); sfx('gear');
        } else if (b.phase >= 2 && b.turn % (b.phase === 2 ? 2 : 3) === (b.phase === 2 ? 1 : 2)) {
          b.state = 'bong'; b.st = 1.1; b.gapAt = wayIn(b.p);
          careful(s, b, { ring: 5, gapAt: b.gapAt, gap: b.gap }, 1.1); sfx('ding');
        } else {
          b.state = 'open'; b.st = 1.1; b.aim.copy(toWick);
          careful(s, b, { fan: b.aim, spread: 0.5, long: 7 }, 1.1); sfx('beep');
        }
        break;
      case 'open':
        openTo = -1.9;
        if (b.st > 0) break;
        for (let i = -2; i <= 2; i++) enemyShot(s, 'feather', b.p.clone().add(new THREE.Vector3(0, 0, 1)), b.aim.clone().applyAxisAngle(UP, i * 0.22), 4.6);
        sfx('whoosh');
        b.state = 'gape'; b.st = 1.6; b.shown ||= b.phase === 1;
        break;
      case 'gape':
        openTo = -1.9;
        if (b.st <= 0) { b.state = 'tick'; b.st = 1.5; }
        break;
      case 'hic':
        b.sit = 1 + Math.max(0, Math.sin(b.st * 12)) * 0.1;
        if (b.st <= 0) { b.state = 'tick'; b.st = 1.2; }
        break;
      case 'bong':
        b.sit = 1 + Math.max(0, Math.sin(b.st * 12)) * 0.05;
        if (b.st <= 0) { ringOfBubbles(s, b, b.p, 3); sfx('ding'); b.shown ||= b.phase === 2; b.state = 'tick'; b.st = 1.8; }
        break;
      case 'reach':
        zTo = -1; turnTo = 0; out = 1 - b.st / 1.2;
        if (b.st <= 0) { b.state = 'swing'; b.st = 0.9; sfx('nitro'); }
        break;
      case 'swing': {
        zTo = -1; turnTo = 0; out = 1;
        const w = s.pos.clone().sub(b.p).setY(0);
        if (w.z > 0 && w.length() < SWING && b.st > 0.15) hurtWick(s, b.p);
        if (b.st <= 0) {
          b.state = 'dizzy'; b.st = 2.5; b.soft = true; b.shown = true;
          if (b.turn < 3) s.hud.say('ticktock', 'Oh, my springs! Who can see my key?', 2400);
        }
        break;
      }
      case 'dizzy':
        zTo = -1; turnTo = Math.PI + Math.sin(s.t * 5) * 0.15;
        if (b.st <= 0) { b.state = 'tick'; b.st = 1.6; b.soft = false; }
        break;
    }
    b.p.x += (x - b.p.x) * Math.min(1, dt * 2 * Math.max(0.7, k));
    b.p.z += (zTo - b.p.z) * Math.min(1, dt * 4);
    g.rotation.y += (turnTo - g.rotation.y) * Math.min(1, dt * 8);
    door.rotation.y += (openTo - door.rotation.y) * Math.min(1, dt * 8);
    // The pendulum swings behind its glass, or right out in front
    pend.scale.setScalar(1 + out * 1.3);
    pend.rotation.x = -out * 1.35;
    pend.rotation.y = 0;
    pend.rotation.z = b.state === 'swing' ? Math.cos((b.st / 0.9) * Math.PI) * 1.3 : Math.sin(b.t * 3) * 0.45 - out * 1.3;
    collideRoom(b.p, b.r, s.room!, false);
    b.model.update(dt, s.t, b.phase / 3);
  },
};
