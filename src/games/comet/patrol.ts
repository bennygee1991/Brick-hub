/**
 * Asteroid Patrol: the old Star Patrol shooter, rebuilt. Three minutes of
 * zapping space rocks into stardust with star zaps. Big rocks break into
 * smaller ones; the smallest turn into stardust stars to catch. Rocks that
 * reach you just bonk you away (no lives to lose), and the combo resets.
 * Power-up comets give triple zaps or a bubble shield.
 */
import * as THREE from 'three';
import { sfx, tune } from '../../core/audio';
import { input } from '../../core/input';
import type { Stage } from '../../core/engine';
import { sparkleBurst } from '../../hub/props';
import { mat, put, sphere } from '../../hub/toy';
import { glow } from './system';
import { magpie } from './models';
import type { ShipModel } from './ship';

export interface PatrolHooks {
  onScore(score: number, combo: number, time: number): void;
  onSay(face: string, text: string): void;
  onBig(text: string, colour?: string): void;
  onEnd(score: number): void;
}

interface Rock { obj: THREE.Mesh; x: number; z: number; vx: number; vz: number; size: 1 | 2 | 3; r: number; spin: THREE.Vector3 }
interface Zap { obj: THREE.Object3D; x: number; z: number; vx: number; life: number }
interface Dust { obj: THREE.Object3D; x: number; z: number; life: number }
interface Power { obj: THREE.Object3D; x: number; z: number; kind: 'triple' | 'shield' }
interface Bird { obj: THREE.Group; x: number; z: number; vx: number; bubbled: number }

export const PATROL_SECONDS = 180;
const W = 26, TOP = -46, BOTTOM = 22;
const ROCK_R = { 1: 1.3, 2: 2.2, 3: 3.4 } as const;
export const ROCK_POINTS = { 1: 30, 2: 20, 3: 10 } as const;

export function patrolMode(stage: Stage, ship: ShipModel, assist: boolean, hooks: PatrolHooks, opts: { autopilot: () => boolean; timeScale: () => number; /** Rock speed and spawn rate from difficulty. */ pace?: number } = { autopilot: () => false, timeScale: () => 1 }) {
  const group = new THREE.Group();
  stage.scene.add(group);
  const rocks: Rock[] = [], zaps: Zap[] = [], dust: Dust[] = [], powers: Power[] = [], birds: Bird[] = [];
  const effects: ((dt: number) => boolean)[] = [];
  const rockGeo = new THREE.IcosahedronGeometry(1, 1);
  const rockMats = ['#A39882', '#B9AE9A', '#8E8AA8', '#B48CF2'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true }));
  // Streaming stars give the feeling of flying forwards
  const streak: THREE.Sprite[] = [];
  for (let i = 0; i < 60; i++) { const s = glow(['#FFF3B0', '#BFEFFF', '#FFC2D6'][i % 3], 0.8 + Math.random() * 1.6, 0.8); s.position.set((Math.random() - 0.5) * 90, -6 - Math.random() * 20, TOP - 20 + Math.random() * 90); group.add(s); streak.push(s); }

  let x = 0, z = 14, vx = 0, vz = 0;
  let time = PATROL_SECONDS, score = 0, combo = 1, comboT = 0, spawnT = 1, zapT = 0, powerT = 18, birdT = 40;
  let triple = 0, shield = false, bonked = 0, ended = false;
  ship.group.position.set(x, 0, z);
  ship.group.rotation.y = Math.PI; // nose up the screen (-z)
  stage.camera.position.set(0, 58, 34);
  stage.camera.lookAt(0, 0, -6);
  stage.camera.fov = 52; stage.camera.updateProjectionMatrix();

  const spawnRock = (size: 1 | 2 | 3, px = (Math.random() - 0.5) * W * 1.8, pz = TOP - 6, pvx = (Math.random() - 0.5) * 4, pvz = 0) => {
    const r = ROCK_R[size];
    const o = new THREE.Mesh(rockGeo, rockMats[Math.floor(Math.random() * rockMats.length)]);
    o.scale.set(r, r * 0.85, r);
    o.castShadow = true;
    group.add(o);
    const speed = ((assist ? 7 : 9) + Math.random() * 5 + (PATROL_SECONDS - time) * 0.03) * (opts.pace ?? 1);
    rocks.push({ obj: o, x: px, z: pz, vx: pvx, vz: pvz || speed, size, r, spin: new THREE.Vector3(Math.random() * 2, Math.random() * 2, Math.random() * 2) });
  };
  const zapGeo = new THREE.OctahedronGeometry(0.5, 0);
  const zapMat = new THREE.MeshBasicMaterial({ color: '#FFF3B0' });
  const fire = () => {
    const shots = triple > 0 ? [-0.35, 0, 0.35] : [0];
    for (const a of shots) {
      const o = new THREE.Group();
      o.add(new THREE.Mesh(zapGeo, zapMat));
      o.add(glow('#FFE680', 3.2, 0.9));
      group.add(o);
      zaps.push({ obj: o, x, z: z - 3, vx: Math.sin(a) * 60, life: 1.1 });
    }
    sfx('tap');
  };
  const addScore = (n: number, at: THREE.Vector3) => {
    score += n * combo;
    combo = Math.min(5, combo + 0.25);
    comboT = 2.5;
    effects.push(sparkleBurst(stage.scene, at, '#FFE680'));
  };
  const breakRock = (k: Rock, byZap: boolean) => {
    group.remove(k.obj);
    rocks.splice(rocks.indexOf(k), 1);
    const at = new THREE.Vector3(k.x, 0, k.z);
    if (byZap) addScore(ROCK_POINTS[k.size], at);
    if (k.size > 1) {
      for (const s of [-1, 1]) spawnRock((k.size - 1) as 1 | 2, k.x + s * k.r * 0.6, k.z, k.vx + s * 6, k.vz * 0.9);
      sfx('bonk');
    } else {
      sfx('pop');
      if (byZap) {
        const d = new THREE.Group();
        put(d, sphere(0.6, 12, 8), mat('#FFC93C', 0.2, '#FFB84D'), 0, 0, 0);
        d.add(glow('#FFE680', 4, 0.9));
        group.add(d);
        dust.push({ obj: d, x: k.x, z: k.z, life: 6 });
      }
    }
  };
  hooks.onSay('nova', 'Zap the space rocks into stardust, then catch the stars!');

  return {
    get score() { return score; },
    update(rawDt: number, t: number) {
      if (ended) return;
      const dt = rawDt * opts.timeScale();
      time -= dt;
      if (time <= 0) { ended = true; hooks.onEnd(Math.round(score)); return; }
      // Ship: stick moves it round the bottom of the screen
      let mx = input.move.x, mz = -input.move.y; // the camera looks up the screen, so right is +x
      if (opts.autopilot()) {
        const near = rocks.filter((k) => k.z < z).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
        const threat = rocks.find((k) => k.z > z - 10 && k.z < z + 2 && Math.abs(k.x - x) < k.r + 3);
        mx = threat ? (threat.x > x ? -1 : 1) : near ? THREE.MathUtils.clamp((near.x - x) * 0.3, -1, 1) : 0;
        const st = dust[0];
        if (st && !threat) mx = THREE.MathUtils.clamp((st.x - x) * 0.3, -1, 1);
        mz = 0;
      }
      vx += (mx * 30 - vx) * Math.min(1, dt * 8);
      vz += (mz * 22 - vz) * Math.min(1, dt * 8);
      x = THREE.MathUtils.clamp(x + vx * dt, -W, W);
      z = THREE.MathUtils.clamp(z + vz * dt, 2, BOTTOM - 4);
      bonked = Math.max(0, bonked - dt);
      ship.group.position.set(x, 0, z);
      ship.update(dt, t, THREE.MathUtils.clamp(vx / 30, -1, 1) * -1, false, 0.6);
      ship.group.visible = bonked <= 0 || Math.floor(t * 14) % 2 === 0;
      ship.shield.visible = shield;
      // Fire: automatically with the helper or on touch, otherwise hold A
      zapT -= dt;
      const auto = assist || input.device === 'touch' || opts.autopilot();
      if ((auto || input.held('a')) && zapT <= 0) { fire(); zapT = triple > 0 ? 0.22 : 0.28; }
      triple = Math.max(0, triple - dt);
      comboT -= dt; if (comboT <= 0) combo = 1;
      // Spawn rocks, faster as time goes on
      spawnT -= dt;
      if (spawnT <= 0) { spawnRock(Math.random() < 0.55 ? 3 : 2); spawnT = Math.max(assist ? 0.9 : 0.6, 1.8 - (PATROL_SECONDS - time) * 0.008) / (opts.pace ?? 1); }
      powerT -= dt;
      if (powerT <= 0) {
        powerT = 22 + Math.random() * 10;
        const kind: Power['kind'] = Math.random() < 0.5 ? 'triple' : 'shield';
        const o = new THREE.Group();
        put(o, sphere(1.1, 16, 12), mat(kind === 'triple' ? '#FFB84D' : '#5EE0C8', 0.2, kind === 'triple' ? '#FFB84D' : '#5EE0C8'), 0, 0, 0);
        o.add(glow(kind === 'triple' ? '#FFD27A' : '#9FF5E6', 7, 0.8));
        group.add(o);
        powers.push({ obj: o, x: (Math.random() - 0.5) * W * 1.5, z: TOP, kind });
      }
      // Now and then a cheeky Magpie swoops across: bubble it for a bonus
      birdT -= dt;
      if (birdT <= 0) {
        birdT = 35 + Math.random() * 20;
        const b = magpie(Math.random() < 0.3);
        b.scale.setScalar(1.6);
        const from = Math.random() < 0.5 ? -1 : 1;
        b.rotation.y = from < 0 ? Math.PI / 2 : -Math.PI / 2;
        group.add(b);
        birds.push({ obj: b, x: from * (W + 8), z: -20 + Math.random() * 10, vx: -from * 12, bubbled: 0 });
      }
      for (const s of streak) { s.position.z += dt * 40; if (s.position.z > BOTTOM + 30) s.position.z -= 120; }

      for (const k of [...rocks]) {
        k.x += k.vx * dt; k.z += k.vz * dt;
        if (Math.abs(k.x) > W + 4) k.vx = -k.vx;
        k.obj.position.set(k.x, 0, k.z);
        k.obj.rotation.x += k.spin.x * dt; k.obj.rotation.y += k.spin.y * dt;
        if (k.z > BOTTOM + 8) { group.remove(k.obj); rocks.splice(rocks.indexOf(k), 1); continue; }
        if (Math.hypot(k.x - x, k.z - z) < k.r + 1.6 && bonked <= 0) {
          breakRock(k, false);
          if (shield) { shield = false; sfx('pop'); hooks.onSay('nova', 'Your bubble shield saved you!'); }
          else { sfx('boing'); bonked = 1.4; combo = 1; vx += (x - k.x) * 8; hooks.onBig('Bonk!', '#FFB84D'); }
        }
      }
      for (const zp of [...zaps]) {
        zp.x += zp.vx * dt; zp.z -= 70 * dt; zp.life -= dt;
        zp.obj.position.set(zp.x, 0, zp.z); zp.obj.rotation.y += dt * 10;
        let used = zp.life <= 0;
        if (!used) for (const k of rocks) if (Math.hypot(k.x - zp.x, k.z - zp.z) < k.r + 0.6) { breakRock(k, true); used = true; break; }
        if (!used) for (const b of birds) if (!b.bubbled && Math.hypot(b.x - zp.x, b.z - zp.z) < 2.6) {
          b.bubbled = 1; used = true; score += 100 * combo;
          const bub = new THREE.Mesh(new THREE.SphereGeometry(2.2, 18, 12), new THREE.MeshPhysicalMaterial({ color: '#BFEFFF', transparent: true, opacity: 0.35, roughness: 0, depthWrite: false }));
          b.obj.add(bub); sfx('pop'); tune([12, 16, 19], { step: 0.06, volume: 0.08 });
          hooks.onSay('glint', 'Oh! A bubble! Sorry, I was only looking for shiny things.');
        }
        if (used) { group.remove(zp.obj); zaps.splice(zaps.indexOf(zp), 1); }
      }
      for (const d of [...dust]) {
        d.z += 10 * dt; d.life -= dt;
        const dx = x - d.x, dz = z - d.z, dd = Math.hypot(dx, dz);
        if (dd < 9) { d.x += (dx / dd) * 25 * dt; d.z += (dz / dd) * 25 * dt; } // stars drift towards you
        d.obj.position.set(d.x, 0, d.z);
        if (dd < 2.4) { score += 50 * combo; sfx('coin'); group.remove(d.obj); dust.splice(dust.indexOf(d), 1); continue; }
        if (d.life <= 0 || d.z > BOTTOM + 6) { group.remove(d.obj); dust.splice(dust.indexOf(d), 1); }
      }
      for (const p of [...powers]) {
        p.z += 9 * dt; p.obj.position.set(p.x, 0, p.z); p.obj.rotation.y += dt * 2;
        if (Math.hypot(p.x - x, p.z - z) < 3) {
          if (p.kind === 'triple') { triple = 10; hooks.onBig('Triple zap!', '#FFB84D'); } else { shield = true; hooks.onBig('Bubble shield!', '#5EE0C8'); }
          sfx('sparkle'); group.remove(p.obj); powers.splice(powers.indexOf(p), 1); continue;
        }
        if (p.z > BOTTOM + 6) { group.remove(p.obj); powers.splice(powers.indexOf(p), 1); }
      }
      for (const b of [...birds]) {
        if (b.bubbled) { b.bubbled += dt; b.obj.position.y = b.bubbled * 3; b.x += b.vx * 0.3 * dt; }
        else { b.x += b.vx * dt; (b.obj.userData.flap as (t: number) => void)(t); }
        b.obj.position.x = b.x; b.obj.position.z = b.z;
        if (Math.abs(b.x) > W + 12 || b.bubbled > 3) { group.remove(b.obj); birds.splice(birds.indexOf(b), 1); }
      }
      for (let i = effects.length - 1; i >= 0; i--) if (!effects[i](dt)) effects.splice(i, 1);
      hooks.onScore(Math.round(score), combo, time);
    },
    dispose() {
      stage.scene.remove(group);
      ship.shield.visible = false;
      ship.group.visible = true;
    },
  };
}
