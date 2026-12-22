/**
 * Gloop's Bubble Blower, the World 2 boss: a silly toy machine, not a creature.
 * It blows a stream of big bubbles to jump over, then hiccups. Up pops a spring beside one of
 * its three big buttons: bounce up and Bolt Bonk it (on Easy, landing on it will do). Each one
 * makes it blow a funny shape. After three it coughs out a heap of bolts and falls asleep.
 */
import * as THREE from 'three';
import { sfx } from '../../../core/audio';
import { PAL } from '../../../core/palette';
import { sparkleBurst } from '../../../hub/props';
import { Pool } from '../fx';
import { goldArrow } from '../hubModels';
import { spring as springModel } from '../kitModels';
import { BLOWER } from '../levels/w2';
import { bubbleBlower, bubbleShape, SHAPES } from './blowerModel';
import type { Boss, BossDeps, PlayerLink } from './types';

type Phase = 'intro' | 'blow' | 'ready' | 'shape' | 'asleep';
const EDGE = 11.4, MOUTH = 3.1;

/** How each round goes. A little quicker every time; on Easy fewer, slower, bigger bubbles. */
export const round = (n: number, easy: boolean) => ({
  bubbles: (easy ? 4 : 6) + n * (easy ? 1 : 2),
  every: (easy ? 1.15 : 0.8) - n * 0.08,
  /** Easy is also slowed by its pace, 0.7. */
  speed: 4.4 + n * 0.5,
  size: easy ? 0.95 : 0.8,
  /** How long the spring stays. */
  ready: easy ? 10 : 6,
});
/** Is he in the bubble? Smaller than it looks, so a jump that looks clear is clear. On Easy only the very middle counts. */
export const booped = (feet: THREE.Vector3, at: THREE.Vector3, size: number, easy: boolean): boolean =>
  Math.hypot(feet.x - at.x, feet.z - at.z) < (easy ? size * 0.45 + 0.12 : size * 0.7 + 0.2) && feet.y < size * (easy ? 0.7 : 1);

interface Bubble { m: THREE.Mesh; v: THREE.Vector3; size: number }

export function createBubbleBlower(d: BossDeps): Boss {
  const { scene, assist: easy } = d, k = d.pace ?? 1;
  const m = bubbleBlower(BLOWER.buttons);
  scene.add(m.group);
  d.solid(0, 0, 0, 2.7, 4);

  const geo = new THREE.SphereGeometry(1, 24, 16);
  const film = new THREE.MeshStandardMaterial({ color: PAL.purple, roughness: 0.05, transparent: true, opacity: 0.5, depthWrite: false });
  const bubbles = new Pool<Bubble>(14, () => { const b = new THREE.Mesh(geo, film); scene.add(b); return { m: b, v: new THREE.Vector3(), size: 1 }; }, (b) => { b.m.visible = false; });

  const pop = springModel('flower'), arrow = goldArrow();
  pop.visible = arrow.visible = false;
  scene.add(pop, arrow);
  const shapes = SHAPES.map((s) => { const g = bubbleShape(s); g.visible = false; scene.add(g); return g; });

  let phase: Phase = 'intro', timer = 2.6, n = 0, left = 0, next = 0, aim = 0, wobble = 0, shown = 0, squish = 0, coughs = 0, done = false, snore = 0;
  const spot = new THREE.Vector3(), at = new THREE.Vector3();
  const button = (i: number) => spot.set(...BLOWER.buttons[Math.min(i, 2)]);
  let link: PlayerLink | null = null, push: THREE.Vector3 | null = null;

  function blow() {
    phase = 'blow'; left = round(n, easy).bubbles; next = 0.5; pop.visible = arrow.visible = false;
    m.light(n, false);
  }
  function hiccup() {
    phase = 'ready'; timer = round(n, easy).ready / (easy ? 1 : k); shown = 0;
    const [x, y, z] = BLOWER.springs[n];
    pop.position.set(x, y, z); pop.visible = arrow.visible = true;
    m.light(n, true);
    wobble = 1; d.shake(0.15); sfx('boing');
    d.puff(at.set(x, 0.3, z), PAL.pink, 10, 2.4, 1.4);
    d.say(n === 0 ? `Hic! Bounce on the spring, then ${easy ? 'land on' : 'Bonk'} the big button!` : 'Hic! Quick, the spring!', 2600);
  }
  function press() {
    // Boing, back down to the cloud, the way he came up
    link?.bounce(11);
    const [bx, , bz] = BLOWER.buttons[n], [sx, , sz] = BLOWER.springs[n], far = Math.hypot(sx - bx, sz - bz);
    push?.set((sx - bx) / far * 6, push.y, (sz - bz) / far * 6);
    m.press(n);
    pop.visible = arrow.visible = false;
    wobble = 1.6; d.shake(0.22); sfx('bonk');
    d.effects.push(sparkleBurst(scene, button(n).clone(), PAL.yellow));
    phase = 'shape'; timer = 2.6;
    shapes[n].visible = true; shapes[n].position.set(0, 4, 0.5);
    d.say(['Ha ha! A bubble duck!', 'Ooh! A bubble heart!', 'It looks like me! A robot!'][n], 2200);
    n++;
  }
  function sleep() {
    phase = 'asleep'; timer = 6; coughs = 0; snore = 1.6;
    sfx('cheer');
    d.say("It's off! Cloudberry Hills is free!", 3200);
  }
  const near = (feet: THREE.Vector3) => { const b = button(n); return Math.hypot(feet.x - b.x, feet.z - b.z) < 1.45 && feet.y > b.y - 0.3 && feet.y < b.y + 1; };

  d.say("Gloop left his Bubble Blower on! Let's switch it off!", 2600);

  return {
    position: () => button(n).clone().setY(button(n).y - 1),
    dizzy: () => phase === 'ready',
    onPound(feet) { if (phase === 'ready' && near(feet)) press(); },
    skip(to, ready = false) {
      for (n = 0; n < Math.min(to, 3); n++) m.press(n);
      shapes.forEach((s) => { s.visible = false; });
      if (to >= 3) sleep(); else if (ready) hiccup(); else blow();
    },
    update(dt, t, feet, vel, p) {
      link = p; push = vel;
      timer -= dt;
      const r = round(Math.min(n, 2), easy);

      // The bubbles, drifting out along the floor
      for (let i = bubbles.out.length - 1; i >= 0; i--) {
        const b = bubbles.out[i], q = b.m.position;
        q.addScaledVector(b.v, dt);
        b.size = Math.min(r.size, b.size + dt * 1.6);
        q.y = b.size + Math.abs(Math.sin(t * 3 + i)) * 0.1;
        const w = Math.sin(t * 7 + i) * 0.05;
        b.m.scale.set(b.size * (1 + w), b.size * (1 - w), b.size * (1 + w));
        const hit = booped(feet, q, b.size, easy);
        if (hit) { sfx('pop'); p.hurt(q); }
        // They pop on the button stands too, so there is somewhere to shelter
        if (hit || Math.hypot(q.x, q.z) > EDGE || BLOWER.buttons.some((s) => Math.hypot(q.x - s[0], q.z - s[2]) < 1.3 + b.size * 0.5)) {
          d.puff(q, PAL.lilac, 6, 1.6, 0.6, 0.4);
          bubbles.give(i);
        }
      }

      if (phase === 'intro') { if (timer <= 0) blow(); }
      else if (phase === 'blow') {
        next -= dt * k;
        if (left > 0 && next <= 0) {
          left--; next = r.every;
          // Towards Bolt, then to one side of him and the other
          aim = Math.atan2(feet.x, feet.z) + [0, 0.45, 0, -0.45, 0.15][left % 5];
          const b = bubbles.take();
          b.m.visible = true; b.size = 0.3;
          b.m.position.set(Math.sin(aim) * MOUTH, 0.3, Math.cos(aim) * MOUTH);
          b.v.set(Math.sin(aim), 0, Math.cos(aim)).multiplyScalar(r.speed * k);
          squish = 1; sfx('gloop');
        } else if (left <= 0 && next < -0.9) hiccup();
      } else if (phase === 'ready') {
        shown += dt;
        const s = pop.position, high = feet.y > 1.2 && Math.hypot(feet.x - s.x, feet.z - s.z) < 5;
        pop.scale.setScalar(Math.min(1, shown * 4) * (timer < 1.5 ? 0.9 + Math.sin(t * 20) * 0.08 : 1));
        // The arrow shows the spring, then, once he is in the air, the button
        const b = button(n);
        arrow.position.set(high ? b.x : s.x, (high ? b.y : 0) + 2.4 + Math.abs(Math.sin(t * 4)) * 0.4, high ? b.z : s.z);
        if (shown > 0.4 && vel.y <= 0 && feet.y < 0.9 && Math.hypot(feet.x - s.x, feet.z - s.z) < 1.05) { p.bounce(15.4); pop.userData.squish = 1; }
        if (easy && p.grounded && near(feet)) press();
        else if (timer <= 0) { d.say('Off it goes again! Jump the bubbles!', 2000); d.puff(s, PAL.pink, 8, 2, 1); blow(); }
      } else if (phase === 'shape') {
        const s = shapes[n - 1], q = 2.6 - timer;
        s.position.y = 4 + q * 1.5; s.rotation.y = Math.sin(t * 2) * 0.35;
        s.scale.setScalar(Math.min(1, q * 2) * (1 + Math.sin(t * 6) * 0.04));
        if (timer <= 0) { s.visible = false; sfx('pop'); d.effects.push(sparkleBurst(scene, s.position.clone(), PAL.pink)); if (n >= 3) sleep(); else blow(); }
      } else if (phase === 'asleep') {
        // Three big coughs, eight bolts in each, and paper bits
        if (coughs < 3 && timer < 5.6 - coughs * 0.7) {
          coughs++; wobble = 1; sfx('kazoo'); d.shake(0.12);
          for (let i = 0; i < 8; i++) {
            const a = (i / 8 + coughs / 24) * Math.PI * 2, far = 3.4 + coughs * 0.8;
            d.dropBolt(at.set(Math.sin(a) * far, 3.4, Math.cos(a) * far).clone());
            d.puff(at, [PAL.pink, PAL.yellow, PAL.teal, PAL.orange][i % 4], 4, 2.4, 2.4, 1, 0.8);
          }
        }
        snore -= dt;
        if (coughs >= 3 && snore <= 0) { snore = 1.7; sfx('gloop'); d.puff(at.set(0, 4.6, 0.6), PAL.white, 3, 0.3, 1.2, 1.1, 1.3); }
        if (timer <= 0 && !done) { done = true; d.onBeaten(); }
      }

      wobble = Math.max(0, wobble - dt * 0.9);
      squish = Math.max(0, squish - dt * 4);
      const zz = phase === 'asleep' && coughs >= 3;
      m.pose({ t, aim, wobble, squish, on: phase !== 'asleep', breath: zz ? Math.sin(t * 2.2) * 0.03 : 0 }, dt);
      const cap = pop.getObjectByName('cap');
      if (cap) { pop.userData.squish = Math.max(0, (pop.userData.squish ?? 0) - dt * 3); cap.position.y = 0.85 - pop.userData.squish * 0.4; }
    },
  };
}
