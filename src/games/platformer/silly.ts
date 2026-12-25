/**
 * The silly bits: what Bolt gets up to when nobody is playing, what a Silly Switch does to a
 * level, and Pip's jokes. None of it matters, and all of it stops the moment anyone moves.
 */
import * as THREE from 'three';
import { sfx } from '../../core/audio';
import { mesh } from '../../core/engine';
import { mat, sphere } from '../../hub/toy';
import { PAL } from '../../core/palette';
import { commit } from '../../core/state';
import type { Profile } from '../../core/types';
import { at, drum } from './hubModels';
import type { Prank } from './levels/types';
import type { Robot } from './models';
import { progress } from './progress';

const ball = (c: string, r: number) => mesh(sphere(r, 14, 10), mat(c));

/** Seconds of standing still. */
export const IDLE = { yawn: 5, yawned: 6.6, yoyo: 10, sit: 20, joke: 8 };
export type Antic = 'none' | 'yawn' | 'yoyo' | 'sit';
export const anticAt = (still: number): Antic =>
  still >= IDLE.sit ? 'sit' : still >= IDLE.yoyo ? 'yoyo' : still >= IDLE.yawn && still < IDLE.yawned ? 'yawn' : 'none';

export interface Antics {
  /** Poses Bolt. Called after his ordinary pose, every frame. */
  frame(bolt: Robot, still: number, t: number): Antic;
  dispose(): void;
}

export function createAntics(scene: THREE.Scene): Antics {
  const yoyo = new THREE.Group(), string = mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, -0.5, 0), mat(PAL.white)), toy = new THREE.Group();
  for (const s of [-1, 1]) { const half = mesh(drum(0.13, 0.05, 20), mat(s < 0 ? PAL.red : PAL.yellow, 0.3)); half.rotation.z = Math.PI / 2; toy.add(at(half, s * 0.035, 0, 0)); }
  yoyo.add(string, toy);
  yoyo.visible = false; yoyo.userData.live = true;
  scene.add(yoyo);
  let was: Antic = 'none';
  const hand = new THREE.Vector3();
  return {
    frame(bolt, still, t) {
      const now = anticAt(still);
      if (now !== was) { was = now; if (now === 'yawn') sfx('bleep', -9); if (now === 'sit') sfx('land'); }
      yoyo.visible = now === 'yoyo';
      if (now === 'yawn') {
        const k = Math.sin(((still - IDLE.yawn) / (IDLE.yawned - IDLE.yawn)) * Math.PI);
        bolt.arms[0].rotation.z = -2.4 * k; bolt.arms[1].rotation.z = 2.4 * k;
        bolt.eyes.forEach((e) => (e.scale.y = Math.max(0.15, 1.35 * (1 - k * 1.2))));
        bolt.body.scale.set(1 - k * 0.05, 1 + k * 0.1, 1 - k * 0.05);
      } else if (now === 'yoyo') {
        const down = Math.abs(Math.sin(t * 2.6));
        bolt.arms[1].rotation.x = -1.2 + down * 0.25;
        bolt.group.updateWorldMatrix(true, false);
        yoyo.position.copy(bolt.group.localToWorld(hand.set(0.42, 0.62, 0.38)));
        string.scale.y = 0.06 + down * 0.42;
        toy.position.y = -string.scale.y - 0.1; toy.rotation.x = t * 16;
        yoyo.rotation.y = bolt.group.rotation.y;
      } else if (now === 'sit') {
        bolt.body.position.y = -0.24;
        bolt.legs.forEach((l, i) => { l.rotation.x = -1.45; l.rotation.z = i ? 0.18 : -0.18; });
        bolt.arms[0].rotation.x = bolt.arms[1].rotation.x = -0.5;
      }
      if (now !== 'sit') bolt.legs.forEach((l) => { l.rotation.z = 0; });
      return now;
    },
    dispose() { yoyo.removeFromParent(); },
  };
}

// ---------------------------------------------------------------- Silly Switches

/** What Pip says when one is Bonked. */
export const PRANKS: Record<Prank, { name: string; line: string }> = {
  hats: { name: 'Hats for trees', line: 'Ha ha! The trees have got hats on!' },
  kazoo: { name: 'Kazoo music', line: 'Ha ha! Everyone is playing the kazoo!' },
  moustaches: { name: 'Moustaches', line: 'Ha ha! Look at those moustaches!' },
  sheep: { name: 'Sheepy clouds', line: 'Baa! The clouds are sheep!' },
};

export function topHat(size = 1): THREE.Group {
  const g = new THREE.Group();
  g.add(at(mesh(drum(0.62, 0.08, 28), mat(PAL.navy, 0.5)), 0, 0.04, 0), at(mesh(drum(0.4, 0.62, 28), mat(PAL.navy, 0.5)), 0, 0.38, 0), at(mesh(drum(0.415, 0.14, 28), mat(PAL.red, 0.5)), 0, 0.18, 0));
  g.scale.setScalar(size);
  g.userData.live = true;
  return g;
}

/** Two curly halves, to go under a pair of eyes. */
export function moustache(): THREE.Group {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const a = ball(PAL.navy, 0.1), b = ball(PAL.navy, 0.07), c = ball(PAL.navy, 0.045);
    a.scale.set(1.3, 0.75, 0.6);
    g.add(at(a, s * 0.1, 0, 0), at(b, s * 0.23, 0.02, -0.02), at(c, s * 0.31, 0.08, -0.04));
  }
  g.userData.live = true;
  g.scale.setScalar(1.7);
  return g;
}

/** Heads and legs for the clouds. Puts them on wherever the clouds are now. */
export function cloudSheep(scene: THREE.Scene, clouds: { x: number; y: number; z: number }[]): () => void {
  const per = 7, parts = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color: PAL.white, roughness: 0.8 }), clouds.length * per), m = new THREE.Matrix4();
  const dark = new THREE.Color(PAL.navy), white = new THREE.Color(PAL.white);
  // Head, four legs, two eyes
  const at7 = [[3.9, 0.7, 1.3, 1, 1.1, 1], [-1.9, -2.1, 1, 0.32, 1, 0.32], [-0.6, -2.1, 1.3, 0.32, 1, 0.32], [1.1, -2.1, 1.3, 0.32, 1, 0.32], [2.3, -2.1, 1, 0.32, 1, 0.32], [3.75, 1, 2.2, 0.2, 0.24, 0.14], [4.35, 1, 2.1, 0.2, 0.24, 0.14]];
  for (let i = 0; i < parts.count; i++) parts.setColorAt(i, i % per > 4 ? white : dark);
  parts.frustumCulled = false; parts.userData.live = true;
  scene.add(parts);
  return () => {
    clouds.forEach((c, i) => at7.forEach(([x, y, z, sx, sy, sz], k) => parts.setMatrixAt(i * per + k, m.makeScale(sx, sy, sz).setPosition(c.x + x, c.y + y, c.z + z))));
    parts.instanceMatrix.needsUpdate = true;
  };
}

// ---------------------------------------------------------------- Pip's jokes

export const JOKES: string[] = [
  'Why did the robot go on holiday? To recharge!',
  'What do robots eat for a snack? Micro chips!',
  'Why was the robot so tired? It had a very hard drive!',
  'What is a robot\'s favourite music? Heavy metal!',
  'What is a robot\'s favourite dance? The nuts and bolts!',
  'Why did the sheep hop in the bubble? To go for a baa-loon ride!',
  'What do you give a robot who feels poorly? A get well spoon!',
  'Why did the bolt go to school? To get a bit tighter!',
  'What did the big gear say to the little gear? You go round and round my head!',
  'Why did the cloud bring a blanket? It was feeling a bit puffy!',
  'What is a duck\'s favourite snack? Quackers!',
  'Why can\'t a bicycle stand up? It is two tyred!',
  'What do you call a sheep with no legs? A cloud!',
  'Knock knock! Who is there? Beep. Beep who? Beep beep, let me through!',
  'What did one mushroom say to the other? You are a fun guy!',
  'Why did the robot sit on the clock? To be on time!',
  'What goes boing, boing, splat? A jelly on a mushroom!',
  'What does a robot say when it sneezes? A, a, a-ding dong!',
  'Why did the propeller giggle? It was having a whirly good time!',
  'What do robots wear when it rains? Their well-ing-tin boots!',
];
/** The next one: never the same again until all of them have been told. */
export function nextJoke(p: Profile): string {
  const { seen } = progress(p), n = seen.jokes ?? 0;
  seen.jokes = n + 1;
  commit();
  return JOKES[n % JOKES.length];
}
