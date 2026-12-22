/** The chase as you see it: the van, the doughnuts that pop out, Chief Hattie following with her lights on, and the raccoons saying sorry. */
import * as THREE from 'three';
import { sfx, tune } from '../../../core/audio';
import { h } from '../../../ui/dom';
import { act, lightFigure, sayHello } from '../art/characters';
import { onePiece } from '../art/onePiece';
import { doughnut, patrolCar, stickyVan } from '../art/stickyVan';
import { wayArrow } from '../art/wayArrow';
import { fmtTime } from '../race/raceHud';
import type { Kart } from '../race/kart';
import type { Particles } from '../race/kartView';
import type { WorldSense } from '../world/worldMap';
import { PAWS } from '../story/cast';
import { babble, sayAs } from '../story/card';
import { CHASE_START, Chase } from './chase';

export const DOUGHNUT = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="33" r="19" fill="none" stroke="#D9A066" stroke-width="17"/><circle cx="32" cy="31" r="19" fill="none" stroke="#F2729B" stroke-width="13"/><g stroke-width="3.500" stroke-linecap="round"><path d="M14 28l3 3M47 24l4-2" stroke="#FFD84D"/><path d="M26 13l4 1M38 49l4-3" stroke="#FFFFFF"/><path d="M42 15l2 3M16 42l4 1" stroke="#7DD3FC"/></g></svg>';

export interface ChaseShow {
  readonly chase: Chase;
  /** Where the vans still running are, for the map. */
  dots(): { x: number; z: number; colour: string }[];
  update(dt: number, t: number): void;
  stop(): void;
}

export function startChase(o: { n: number; scene: THREE.Scene; root: HTMLElement; kart: () => Kart; sense: WorldSense; fx: Particles; little: boolean; onDone(time: number): void }): ChaseShow {
  const chase = new Chase(o.n, o.kart().hd.top, o.little);
  o.kart().place(CHASE_START.x, CHASE_START.z, CHASE_START.h, o.sense);
  const g = new THREE.Group(); o.scene.add(g);
  const vans = chase.vans.map(() => { const m = onePiece(stickyVan()); g.add(m); return m; });
  // Hattie follows along the way you drove
  const car = patrolCar(), police = new THREE.Group(); police.add(onePiece(car.group), ...car.lights); g.add(police);
  for (const l of car.lights) l.castShadow = false;
  const driver = car.seat ? lightFigure('hattie') : null;
  if (driver) { driver.scale.setScalar(0.56); driver.position.set(0, car.seat!.y, car.seat!.z); police.add(driver, ...car.seat!.glass); }
  const trail: { x: number; z: number }[] = [];
  const s0 = CHASE_START; for (let i = 14; i > 0; i--) trail.push({ x: s0.x, z: s0.z + i });
  let cop = { x: s0.x, z: s0.z + 11 }, copH = s0.h, woo = 3;
  const flying: { m: THREE.Mesh; vx: number; vy: number; vz: number; t: number }[] = [];
  const ring = onePiece(doughnut(0.55));
  const arrow = wayArrow(); g.add(arrow.root);
  let aim = 0;

  const rings = Array.from({ length: chase.total }, () => h('i', { html: DOUGHNUT }));
  const clock = h('b', {}, fmtTime(0));
  const bar = h('div', { class: 'pill tt-slalom tt-chasebar', role: 'status', 'aria-label': 'Doughnuts to win back' }, ...rings, ...(o.little ? [] : [clock]));
  o.root.append(bar); o.root.classList.add('tt-chasing');

  let sorry: { paws: THREE.Group[]; t: number; park: ({ x: number; z: number; h: number } | null)[] } | null = null, over = false;
  const stop = () => { if (over) return; over = true; o.scene.remove(g); g.traverse((m) => { if ((m as THREE.Mesh).isMesh && (m as THREE.Mesh).geometry.type === 'BufferGeometry') (m as THREE.Mesh).geometry.dispose(); }); bar.remove(); o.root.classList.remove('tt-chasing'); };

  return {
    chase, stop,
    dots: () => chase.vans.filter((v) => !v.stopped).map((v) => ({ x: v.x, z: v.z, colour: '#8B5CF6' })),
    update(dt, t) {
      if (over) return;
      const k = o.kart();
      for (const e of chase.update(k, dt)) {
        const v = chase.vans[e.van];
        if (e.kind === 'bump') {
          sfx('boing'); rings[chase.bumps - 1]?.classList.add('on');
          if (chase.bumps < chase.total) { babble('nibbles', 6); setTimeout(() => { if (!over) sayAs('nibbles', 'Hee hee!'); }, 350); }
          for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(ring.geometry, ring.material); m.castShadow = false; m.position.set(v.x, 2.6, v.z); g.add(m); const a = i * 2.1 + t; flying.push({ m, vx: Math.cos(a) * 4, vy: 8 + i, vz: Math.sin(a) * 4, t: 0 }); }
          for (let i = 0; i < 14; i++) { const a = i * 0.45; o.fx.emit(v.x, 1.6, v.z, i % 2 ? '#F2729B' : '#FFD84D', { size: 0.5, life: 0.6, vx: Math.cos(a) * 6, vy: 3 + (i % 4), vz: Math.sin(a) * 6 }); }
        }
        if (e.kind === 'won') {
          // Out they hop, in front of you, either side of the van
          const fx = Math.sin(k.h), fz = Math.cos(k.h);
          const paws = PAWS.map((id, i) => {
            const p = lightFigure(id), side = [-2.7, 2.7, -4.6][i];
            p.position.set(k.x + fx * 7.5 - fz * side, 0, k.z + fz * 7.5 + fx * side);
            p.rotation.y = Math.atan2(k.x - p.position.x, k.z - p.position.z); p.scale.setScalar(1.05); g.add(p); return p;
          });
          // A van beside or behind you would block the view: it pops up behind the raccoons instead
          const park = chase.vans.map((o, i) => {
            const dx = o.x - k.x, dz = o.z - k.z, side = i ? 3 : 0;
            return dx * fx + dz * fz < 3.5 && Math.hypot(dx, dz) < 16 ? { x: k.x + fx * 11.5 - fz * side, z: k.z + fz * 11.5 + fx * side, h: k.h } : null;
          });
          sorry = { paws, t: 0, park };
          sfx('cheer'); setTimeout(() => { if (!over) sayAs('crumb', 'Sorry! Here are your doughnuts.'); }, 700);
        }
      }
      chase.vans.forEach((v, i) => {
        const m = vans[i], w = Math.max(0, 1 - v.since / 0.9);
        const p = sorry?.park[i];
        if (p) { m.position.set(p.x, Math.abs(Math.sin(sorry!.t * 11)) * Math.max(0, 0.6 - sorry!.t), p.z); m.rotation.set(0, p.h, 0); return; }
        m.position.set(v.x, Math.abs(Math.sin(v.since * 11)) * w * 0.7, v.z);
        m.rotation.set(0, v.h, Math.sin(v.since * 17) * w * 0.2 + Math.sin(t * 13) * Math.min(0.012, v.v * 0.001));
      });
      for (const f of [...flying]) { f.t += dt; f.vy -= 20 * dt; f.m.position.x += f.vx * dt; f.m.position.y = Math.max(0.3, f.m.position.y + f.vy * dt); f.m.position.z += f.vz * dt; f.m.rotation.x += dt * 7; f.m.scale.setScalar(Math.max(0.01, Math.min(1, (1.3 - f.t) * 4))); if (f.t > 1.3) { g.remove(f.m); flying.splice(flying.indexOf(f), 1); } }

      // Hattie: a dozen metres behind you, never in the way
      const last = trail[trail.length - 1];
      if (Math.hypot(k.x - last.x, k.z - last.z) > 1) { trail.push({ x: k.x, z: k.z }); if (trail.length > 13) trail.shift(); }
      const to = trail[0], dx = to.x - cop.x, dz = to.z - cop.z, d = Math.hypot(dx, dz);
      if (d > 0.05) { const s = Math.min(1, dt * 5); cop = { x: cop.x + dx * s, z: cop.z + dz * s }; if (d > 0.4) copH += Math.atan2(Math.sin(Math.atan2(dx, dz) - copH), Math.cos(Math.atan2(dx, dz) - copH)) * Math.min(1, dt * 7); }
      police.position.set(cop.x, 0, cop.z); police.rotation.y = copH;
      if (driver) sayHello(driver, t, false);
      car.lights.forEach((l, i) => { (l.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.35 + 0.95 * (0.5 + 0.5 * Math.sin(t * 5 + i * Math.PI)); });
      woo -= dt;
      if (woo <= 0 && !chase.won) { woo = 7; tune([5, 0, 5, 0], { step: 0.34, type: 'sine', volume: 0.035 }); }

      const v = chase.target(k);
      arrow.root.visible = !!v;
      if (v) {
        const turn = Math.atan2(v.x - k.x, v.z - k.z) - k.h - aim;
        aim += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 7);
        arrow.root.rotation.y = k.h; arrow.aim.rotation.z = -aim;
        // Above the car, so it never hides the van
        arrow.root.position.set(k.x + Math.sin(k.h) * 2, 3.7 + Math.sin(t * 4) * 0.2, k.z + Math.cos(k.h) * 2); arrow.root.scale.setScalar(0.75);
      }
      clock.textContent = fmtTime(chase.time);
      if (sorry) {
        // (your car stops to listen)
        k.vf = k.vl = 0;
        sorry.t += dt;
        sorry.paws.forEach((p, i) => { if (sorry!.t > 0.9 + i * 0.12) act(p, 'sorry', 9); p.position.y = Math.abs(Math.sin(sorry!.t * 5 + i)) * Math.max(0, 1.1 - sorry!.t) * 1.4; sayHello(p, sorry!.t + i, sorry!.t > 0.8); });
        if (sorry.t > 3.6) { stop(); o.onDone(chase.time); }
      }
    },
  };
}
