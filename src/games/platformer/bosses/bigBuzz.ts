/**
 * Big Buzz, the World 3 boss: a giant wind-up toy bee, grumpy because his wings are stuck.
 * He bumbles round in a slow figure of eight, dripping honey, then sits down for a rest and a
 * flower pops up beside him: bounce up and Bolt Bonk the goo that glows (on Easy, landing on it
 * will do). Three blobs, and his wings are free. He laughs, and takes Bolt for a ride.
 */
import * as THREE from 'three';
import { sfx } from '../../../core/audio';
import { PAL } from '../../../core/palette';
import { sparkleBurst } from '../../../hub/props';
import { goldArrow } from '../hubModels';
import { spring as springModel } from '../kitModels';
import { BUZZ } from '../levels/w3';
import { bigBuzz } from './buzzModel';
import type { Boss, BossDeps, PlayerLink } from './types';

type Phase = 'intro' | 'bumble' | 'land' | 'rest' | 'laugh' | 'free' | 'ride' | 'home';
/** The flower's bounce: right over his back. */
export const FLOWER_UP = 18;
const RIDE = 6, SEAT = 3.75;

export const round = (n: number, easy: boolean) => ({
  bumble: (easy ? 5 : 6.5) + n * 0.8,
  /** How fast he goes round the eight. */
  speed: 0.36 + n * 0.05,
  drip: easy ? 2.4 : 1.5 - n * 0.15,
  rest: easy ? 14 : 8,
});
/** Where he is on his figure of eight. */
export const eight = (a: number, out: THREE.Vector3): THREE.Vector3 => out.set(7 * Math.sin(a), 0, 3.4 * Math.sin(a * 2));

export function createBigBuzz(d: BossDeps): Boss {
  const { scene, assist: easy } = d, k = d.pace ?? 1;
  const rest = new THREE.Vector3(...BUZZ.rest), m = bigBuzz(BUZZ.goo.map((g) => new THREE.Vector3(...g).sub(rest)));
  scene.add(m.group);
  const at = m.group.position.copy(rest);
  const shade = new THREE.Mesh(new THREE.CircleGeometry(1.9, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: PAL.ink, transparent: true, opacity: 0.22, depthWrite: false }));
  shade.position.y = 0.03;
  const flower = springModel('flower'), arrow = goldArrow();
  flower.visible = arrow.visible = false;
  scene.add(shade, flower, arrow);

  let phase: Phase = 'intro', timer = 2.8, n = 0, a = Math.PI, drip = 1.5, shown = 0, laugh = 0, squish = 0, fly = 0, high = 0, done = false, link: PlayerLink | null = null, seated = false, dropped = 0;
  const tmp = new THREE.Vector3(), from = new THREE.Vector3(), seat = new THREE.Vector3();
  const goo = () => tmp.set(...BUZZ.goo[Math.min(n, 2)]);
  const face = (to: number, dt: number, rate = 4) => { const g = m.group; g.rotation.y += Math.atan2(Math.sin(to - g.rotation.y), Math.cos(to - g.rotation.y)) * Math.min(1, dt * rate); };

  function bumble() { phase = 'bumble'; timer = round(n, easy).bumble; drip = 0.8; flower.visible = arrow.visible = false; m.light(n, false); }
  function land() { phase = 'land'; timer = 1.3; from.copy(at); }
  function sit() {
    phase = 'rest'; timer = round(n, easy).rest / (easy ? 1 : k); shown = 0;
    at.copy(rest); high = 0; squish = 1; d.shake(0.14); sfx('land');
    flower.position.set(...BUZZ.springs[n]); flower.visible = arrow.visible = true;
    m.light(n, true);
    d.puff(tmp.copy(flower.position).setY(0.3), PAL.pink, 10, 2.4, 1.4);
    sfx('boing');
    d.say(n === 0 ? `Phew! He's having a rest! Bounce on the flower, then ${easy ? 'land on' : 'Bonk'} the goo!` : 'The flower! Quick!', 2800);
  }
  function hit() {
    m.splat(n); m.light(n, false);
    flower.visible = arrow.visible = false;
    sfx('sploot'); d.shake(0.18); squish = 1;
    d.puff(goo(), PAL.purple, 18, 4, 4, 0.7, 1.2); d.effects.push(sparkleBurst(scene, goo().clone(), PAL.yellow));
    link?.bounce(11);
    n++; laugh = 1.8; phase = 'laugh'; timer = 1.8;
    d.say(['Hee hee! That tickles!', 'Ha ha! One more bit!', 'My wings! They work!'][n - 1], 2200);
    if (n >= 3) { phase = 'free'; timer = 2; sfx('cheer'); }
  }
  /** Over the goo that glows? He is so big that anywhere near it will do. */
  const near = (f: THREE.Vector3) => { const g = goo(); return Math.hypot(f.x - g.x, f.z - g.z) < (easy ? 1.6 : 1.3); };

  return {
    position: () => goo().clone().setY(goo().y - 1),
    dizzy: () => phase === 'rest',
    onPound(feet) { if (phase === 'rest' && near(feet)) hit(); },
    skip(to, ready = false) {
      for (n = 0; n < Math.min(to, 3); n++) m.splat(n);
      if (to >= 3) { phase = 'free'; timer = 0.5; at.copy(rest); high = 0; } else if (ready) sit(); else bumble();
    },
    update(dt, t, feet, vel, p) {
      link = p;
      timer -= dt;
      const r = round(Math.min(n, 2), easy), free = n >= 3;
      const flying = phase === 'bumble' || phase === 'land' || phase === 'ride' || phase === 'home' ? 1 : 0;
      fly += (flying - fly) * Math.min(1, dt * 4);

      if (phase === 'intro') { face(0, dt); if (timer <= 0) { a = 0; bumble(); } }
      else if (phase === 'bumble') {
        a += dt * r.speed * k * Math.min(1, (r.bumble - timer) * 0.8);
        const want = eight(a, tmp);
        const dx = want.x - at.x, dz = want.z - at.z;
        at.x += dx * Math.min(1, dt * 1.6); at.z += dz * Math.min(1, dt * 1.6);
        if (Math.hypot(dx, dz) > 0.05) face(Math.atan2(dx, dz), dt, 2.5);
        high += (0.85 + Math.sin(t * 2.6) * 0.18 - high) * Math.min(1, dt * 2.5);
        drip -= dt;
        if (drip <= 0) { drip = r.drip; d.honey?.(at.x, 0, at.z, 1.1, easy ? 4 : 6); sfx('gloop'); }
        if (feet.y < 2.6 && Math.hypot(feet.x - at.x, feet.z - at.z) < (easy ? 1.5 : 1.95)) p.hurt(at);
        if (timer <= 0) land();
      } else if (phase === 'land') {
        const q = Math.min(1, 1 - timer / 1.3), s = q * q * (3 - 2 * q);
        at.lerpVectors(from, rest, s); at.y = 0; high = 0.85 * (1 - s) + Math.sin(q * Math.PI) * 0.9;
        face(0, dt, 6);
        if (timer <= 0) sit();
      } else if (phase === 'rest') {
        face(0, dt, 8);
        shown += dt;
        const s = flower.position, up = feet.y > 1.4 && Math.hypot(feet.x - rest.x, feet.z - rest.z) < 6.5, g = goo();
        flower.scale.setScalar(Math.min(1, shown * 4) * (timer < 1.5 ? 0.9 + Math.sin(t * 20) * 0.08 : 1));
        arrow.position.set(up ? g.x : s.x, (up ? g.y : 0) + 2 + Math.abs(Math.sin(t * 4)) * 0.4, up ? g.z : s.z);
        if (shown > 0.4 && vel.y <= 0 && feet.y < 0.95 && Math.hypot(feet.x - s.x, feet.z - s.z) < 1.1) { p.bounce(FLOWER_UP); flower.userData.squish = 1; }
        const dx = feet.x - rest.x, dz = feet.z - rest.z;
        if (near(feet) && vel.y < 0 && feet.y < goo().y + 0.65 && feet.y > 2 && (p.pounding || easy)) hit();
        else if (vel.y < 0 && !p.pounding && feet.y < 3.7 && feet.y > 2.2 && Math.hypot(dx, dz) < 1.7) {
          // Boing, off his tummy: down by the flower to try again
          p.bounce(8); squish = 0.7;
          const l = Math.hypot(dx, dz) || 1; vel.x = (dx / l) * 5; vel.z = (dz / l || 1) * 5;
        } else if (feet.y <= 2.2 && Math.hypot(dx / 1.9, dz / 2.6) < 1) { const l = Math.hypot(dx, dz) || 1; vel.x += (dx / l) * dt * 90; vel.z += (dz / l || 1) * dt * 90; }
        if (phase === 'rest' && timer <= 0) { d.say('Off he goes again! Mind the honey!', 2000); d.puff(s, PAL.pink, 8, 2, 1); a = 0; bumble(); }
      } else if (phase === 'laugh') { if (timer <= 0) { a = 0; bumble(); } }
      else if (phase === 'free') {
        if (timer <= 0) { phase = 'ride'; timer = RIDE; laugh = 0; seated = true; from.copy(feet); d.say('Hop on! Wheee! All round the woods!', 3000); sfx('whirr'); }
      } else if (phase === 'ride' || phase === 'home') {
        const q = Math.min(1, 1 - Math.max(0, timer) / RIDE), turn = q * Math.PI * 2, out = Math.sin(q * Math.PI);
        // Once round the clearing, up over the trees and back
        const wasX = at.x, wasZ = at.z;
        at.set(rest.x + Math.sin(turn) * 10 * out, 0, rest.z + (1 - Math.cos(turn)) * -5 * out); high = out * 5.5;
        if (Math.hypot(at.x - wasX, at.z - wasZ) > 0.003 && q < 0.9) face(Math.atan2(at.x - wasX, at.z - wasZ), dt, 5); else face(0, dt, 6);
        if (phase === 'ride' && dropped < 24 && q * 26 > dropped + 1) { dropped++; const w = dropped * 2.4; d.dropBolt(seat.set(Math.sin(w) * (4 + (dropped % 3)), 3.5, 3 + Math.cos(w) * 4).clone()); if (dropped % 4 === 0) sfx('sparkle'); }
        if (phase === 'ride' && timer <= 0) { phase = 'home'; timer = 0.8; seated = false; d.seat?.(null); p.bounce(7); vel.z = 6; squish = 1; }
        else if (phase === 'home' && timer <= 0 && !done) { done = true; d.onBeaten(); }
      }
      if (phase === 'home') { at.copy(rest); high = 0; }
      m.group.position.y = high;
      if (seated) { seat.set(at.x, high + SEAT, at.z); const q = Math.min(1, (RIDE - timer) * 2.5); d.seat?.(q < 1 ? seat.lerpVectors(from, seat.clone(), q) : seat); }
      shade.position.set(at.x, 0.03, at.z); (shade.material as THREE.MeshBasicMaterial).opacity = 0.24 / (1 + high * 0.4);
      laugh = Math.max(0, laugh - dt);
      squish = Math.max(0, squish - dt * 2.5);
      m.pose({ t, flying: fly, free, laugh: free ? Math.max(laugh, phase === 'free' ? 0.1 : 0) : laugh, sleepy: phase === 'rest' ? 1 : 0, squish }, dt);
      const cap = flower.getObjectByName('cap');
      if (cap) { flower.userData.squish = Math.max(0, (flower.userData.squish ?? 0) - dt * 3); cap.position.y = 0.85 - flower.userData.squish * 0.4; }
    },
  };
}
