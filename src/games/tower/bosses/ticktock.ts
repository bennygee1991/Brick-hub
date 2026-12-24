/** Tick-Tock, the grandfather clock: waddles along the back wall, throwing feathers from its door and ringing bong rings. */
import * as THREE from 'three';
import { sfx } from '../../../core/audio';
import { enemyShot } from '../combat';
import { tickTock } from '../models';
import { collideRoom } from '../room';
import type { BossDef } from './index';

const SCALE = 0.72;

export const ticktock: BossDef = {
  id: 'ticktock', save: 'tick_tock', make: tickTock, calm: [28, 38], z: -3.9, scale: SCALE, r: 1.35, noise: 'gear', first: 'tick', helper: 'gear',
  lines: {
    hello: 'Tick... tock... You are LATE, little candle!',
    help: 'Gear bugs! Wind up!',
    calm: 'Ding! You are right on time after all. Go on up, little flame!',
  },
  update(s, b, dt, { angry, toWick }) {
    const g = b.model.group;
    const x = Math.sin(b.t * 0.45) * 5.6;
    b.p.x += (x - b.p.x) * Math.min(1, dt * 2);
    g.rotation.y = Math.sin(b.t * 1.2) * 0.12;
    b.model.pendulum!.rotation.z = Math.sin(b.t * 3) * 0.45;
    const door = b.model.door!;
    const from = () => b.p.clone().add(new THREE.Vector3(0, 0, 1));
    switch (b.state) {
      case 'tick':
        door.rotation.y += (0 - door.rotation.y) * Math.min(1, dt * 6);
        if (b.st <= 0) { b.state = Math.random() < 0.5 ? 'feathers' : 'bong'; b.st = 1.4; }
        break;
      case 'feathers':
        door.rotation.y += (-1.9 - door.rotation.y) * Math.min(1, dt * 6);
        if (b.st < 0.8 && b.st + dt >= 0.8) {
          const n = angry ? 7 : 5;
          for (let i = 0; i < n; i++) enemyShot(s, 'feather', from(), toWick.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), (i - (n - 1) / 2) * 0.22), 4.8);
          sfx('beep');
        }
        if (b.st <= 0) { b.state = 'tick'; b.st = angry ? 1.3 : 2; }
        break;
      case 'bong':
        g.scale.setScalar(SCALE * (1 + Math.max(0, Math.sin(b.st * 10)) * 0.04));
        if (b.st < 0.7 && b.st + dt >= 0.7) {
          const n = angry ? 14 : 11;
          for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI + 0.05 + (b.t % 1) * 0.2; enemyShot(s, 'bubble', from(), new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), 3.0); }
          sfx('gear');
        }
        if (b.st <= 0) { b.state = 'tick'; b.st = angry ? 1.3 : 2; g.scale.setScalar(SCALE); }
        break;
    }
    collideRoom(b.p, b.r, s.room!, false);
    b.model.update(dt, s.t, angry ? 1 : 0);
  },
};
