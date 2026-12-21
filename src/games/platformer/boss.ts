/**
 * Baron Gloop, World 1 boss. He hops towards Bolt three times; each landing
 * sends out a goo wave to jump over. Then he gets dizzy and his big button
 * glows: Bolt Bonk it (jump, then B on top of him). Three bonks and he gives up,
 * grumpy but happy. Nobody gets hurt.
 */
import * as THREE from 'three';
import { sfx } from '../../core/audio';
import type { SpeakOpts } from '../../core/speak';
import { sparkleBurst } from '../../hub/props';
import type { baronGloop } from './models';

export interface BossDeps {
  scene: THREE.Scene;
  assist: boolean;
  /** Speed from difficulty (1 = Normal). */
  pace?: number;
  model: ReturnType<typeof baronGloop>;
  say(text: string, ms?: number, priority?: SpeakOpts['priority']): void;
  puff(at: THREE.Vector3, colour: string, n: number, spread: number, up: number, life?: number, size?: number): void;
  shake(s: number): void;
  spawnGloopy(at: THREE.Vector3): void;
  dropBolt(at: THREE.Vector3): void;
  onBeaten(): void;
  effects: ((dt: number) => boolean)[];
}

export interface PlayerLink {
  pounding: boolean;
  grounded: boolean;
  hurt(): void;
  bounce(v: number): void;
}

export interface Boss {
  update(dt: number, t: number, feet: THREE.Vector3, vel: THREE.Vector3, p: PlayerLink): void;
  onPound(feet: THREE.Vector3): void;
  position(): THREE.Vector3;
}

type Phase = 'intro' | 'hop' | 'wait' | 'dizzy' | 'hit' | 'beaten';
const ARENA = 9.5;
const HITS = 3;
const LINES_HIT = ['Ooof! My button!', 'Hey! Stop that!', 'Okay, OKAY! You win!'];

export function createBoss(d: BossDeps): Boss {
  const { model, scene } = d;
  const g = model.group;
  scene.add(g);
  const pos = new THREE.Vector3(0, 0, -2);
  g.position.copy(pos);

  let phase: Phase = 'intro';
  let timer = 2.6;
  let hopsLeft = 3;
  let hits = 0;
  let hopFrom = pos.clone(), hopTo = pos.clone(), hopT = 0;
  let squish = 0;
  let scale = 1;
  let beatenDone = false;
  let prevFeetY = 0;
  let lastLink: { vel: THREE.Vector3; p: PlayerLink } | null = null;

  const waveMat = new THREE.MeshStandardMaterial({ color: '#A78BFA', roughness: 0.1, transparent: true, opacity: 0.8 });
  const waves: { m: THREE.Mesh; r: number; centre: THREE.Vector3; hitDone: boolean }[] = [];

  // Dizzy stars
  const stars = new THREE.Group();
  const starMat = new THREE.MeshStandardMaterial({ color: '#FFD84D', emissive: '#7A5A00', roughness: 0.2 });
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), starMat);
    s.scale.z = 0.4;
    s.position.set(Math.cos((i / 4) * Math.PI * 2) * 1.1, 0, Math.sin((i / 4) * Math.PI * 2) * 1.1);
    stars.add(s);
  }
  stars.visible = false;
  scene.add(stars);

  const k = d.assist ? 1 : (d.pace ?? 1);
  const hopTime = () => ((d.assist ? 1.25 : 1.0) - hits * 0.08) / k;
  const waitTime = () => ((d.assist ? 1.6 : 1.1) - hits * 0.1) / k;
  const waveSpeed = () => ((d.assist ? 4.2 : 5.6) + hits * 0.6) * k;
  const dizzyTime = () => (d.assist ? 7 : 4.8) / k;
  const top = () => 2.05 * scale;

  d.say('Who dares un-stick my Tinkerbots?! Hmph!', 2600);

  function startHop(feet: THREE.Vector3) {
    hopFrom = pos.clone();
    const dir = new THREE.Vector3(feet.x - pos.x, 0, feet.z - pos.z);
    const dist = Math.min(dir.length(), 6);
    if (dir.lengthSq() > 0.01) dir.normalize();
    hopTo = pos.clone().addScaledVector(dir, dist * 0.8);
    const r = Math.hypot(hopTo.x, hopTo.z);
    if (r > ARENA - 2.5) hopTo.multiplyScalar((ARENA - 2.5) / r);
    hopT = 0;
    phase = 'hop';
    sfx('gloop');
  }

  function land() {
    sfx('pound');
    d.shake(0.22);
    d.puff(pos.clone().setY(0.3), '#C4B5FD', 16, 5, 0.8, 0.6, 1.6);
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.2, 10, 64), waveMat);
    m.rotation.x = Math.PI / 2;
    m.position.set(pos.x, 0.15, pos.z);
    scene.add(m);
    waves.push({ m, r: 1.6, centre: pos.clone(), hitDone: false });
    squish = 1;
  }

  function getHit(vel: THREE.Vector3, p: PlayerLink) {
    hits++;
    phase = 'hit';
    timer = 1.4;
    squish = 1.4;
    stars.visible = false;
    model.button.visible = false;
    sfx('bonk');
    d.shake(0.25);
    p.bounce(13);
    vel.x = (Math.random() - 0.5) * 4;
    vel.z = 5;
    d.effects.push(sparkleBurst(scene, pos.clone().setY(top() + 0.3), '#FFE680'));
    d.say(LINES_HIT[Math.min(hits - 1, LINES_HIT.length - 1)], 2000);
    for (let i = 0; i < 3; i++) d.dropBolt(pos.clone().add(new THREE.Vector3((i - 1) * 1.2, 2, 2)));
  }

  return {
    position: () => pos,
    onPound(feet) {
      // A Bolt Bonk that lands right beside or through him still counts.
      if (phase === 'dizzy' && lastLink && Math.hypot(feet.x - pos.x, feet.z - pos.z) < 1.9 * scale) getHit(lastLink.vel, lastLink.p);
    },
    update(dt, t, feet, vel, p) {
      lastLink = { vel, p };
      // Waves
      for (let i = waves.length - 1; i >= 0; i--) {
        const w = waves[i];
        w.r += waveSpeed() * dt;
        w.m.scale.setScalar(w.r);
        (w.m.material as THREE.MeshStandardMaterial).opacity = Math.max(0, 0.8 - w.r / 16);
        const dist = Math.hypot(feet.x - w.centre.x, feet.z - w.centre.z);
        if (!w.hitDone && Math.abs(dist - w.r) < 0.45 && feet.y < 0.55) { w.hitDone = true; p.hurt(); }
        if (w.r > 13) { scene.remove(w.m); waves.splice(i, 1); }
      }

      timer -= dt;
      switch (phase) {
        case 'intro':
          g.rotation.y = Math.sin(t * 2) * 0.2;
          if (timer <= 0) { phase = 'wait'; timer = 0.4; }
          break;
        case 'wait':
          if (timer <= 0) {
            if (hopsLeft > 0) { hopsLeft--; startHop(feet); }
            else {
              phase = 'dizzy'; timer = dizzyTime();
              stars.visible = true; model.button.visible = true;
              d.say(hits === 0 ? 'He\'s dizzy! Jump on top and press B!' : 'Dizzy again! Bolt Bonk the button!', 2600);
            }
          }
          break;
        case 'hop': {
          hopT += dt / hopTime();
          const k = Math.min(1, hopT);
          pos.lerpVectors(hopFrom, hopTo, k);
          pos.y = Math.sin(k * Math.PI) * 3.4;
          const look = Math.atan2(feet.x - pos.x, feet.z - pos.z);
          g.rotation.y += (look - g.rotation.y) * Math.min(1, dt * 4);
          if (k >= 1) { pos.y = 0; land(); phase = 'wait'; timer = waitTime(); }
          break;
        }
        case 'dizzy':
          stars.position.set(pos.x, top() + 0.6, pos.z);
          stars.rotation.y += dt * 4;
          g.rotation.z = Math.sin(t * 5) * 0.08;
          (model.button.material as THREE.MeshStandardMaterial).emissiveIntensity = 1 + Math.sin(t * 10) * 0.8;
          if (timer <= 0) {
            stars.visible = false; model.button.visible = false; g.rotation.z = 0;
            hopsLeft = 3; phase = 'wait'; timer = 0.6;
            d.say('He woke up! Watch out for the goo waves!', 2000);
          }
          break;
        case 'hit':
          if (timer <= 0) {
            if (hits >= HITS) {
              phase = 'beaten'; timer = 3.2;
              sfx('cheer');
              d.say('Fine! No more sticky goo. Can I come and play?', 3200);
              for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2;
                d.dropBolt(pos.clone().add(new THREE.Vector3(Math.cos(a) * 2.4, 2.5, Math.sin(a) * 2.4)));
              }
              (model.blob.material as THREE.MeshStandardMaterial).color.set('#C4B5FD');
            } else {
              d.spawnGloopy(new THREE.Vector3(pos.x > 0 ? -5 : 5, 0, 3));
              hopsLeft = 3; phase = 'wait'; timer = 0.6;
            }
          }
          break;
        case 'beaten':
          scale += (0.65 - scale) * Math.min(1, dt * 2);
          model.crown.rotation.y += dt * 3;
          g.rotation.y = Math.sin(t * 3) * 0.3;
          pos.y = Math.abs(Math.sin(t * 5)) * 0.4;
          if (timer <= 0 && !beatenDone) { beatenDone = true; d.onBeaten(); }
          break;
      }

      // Squish and wobble
      squish = Math.max(0, squish - dt * 2.4);
      const wob = Math.sin(t * 18) * squish * 0.18;
      const airborne = phase === 'hop' ? Math.sin(Math.min(1, hopT) * Math.PI) : 0;
      g.scale.set(scale * (1 + squish * 0.25 + wob - airborne * 0.08), scale * (1 - squish * 0.3 + airborne * 0.15), scale * (1 + squish * 0.25 - wob - airborne * 0.08));
      g.position.copy(pos);

      // Contact with Bolt
      if (phase === 'beaten') return;
      const flat = Math.hypot(feet.x - pos.x, feet.z - pos.z);
      const topY = pos.y + top();
      const fromY = prevFeetY;
      prevFeetY = feet.y;
      // Landing on top: we were above his top last frame and are at or below it now (works at any frame rate)
      if (flat < 1.45 * scale && vel.y <= 0 && fromY >= topY - 0.2 && feet.y <= topY + 0.5 && feet.y > pos.y - 0.2) {
        if (phase === 'dizzy' && (p.pounding || d.assist)) getHit(vel, p);
        else { p.bounce(11); squish = 0.6; }
      } else if (flat < 1.75 * scale && feet.y < topY - 0.6 && feet.y > pos.y - 0.5 && !p.pounding) {
        // Pushed out of the goo
        const away = new THREE.Vector3(feet.x - pos.x, 0, feet.z - pos.z).normalize();
        vel.x = away.x * 7; vel.z = away.z * 7;
        if (phase === 'hop' || phase === 'wait' || phase === 'intro') p.hurt();
      }
    },
  };
}
