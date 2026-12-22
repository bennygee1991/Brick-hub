/** The slalom as you see it: a glowing spot to aim for past each cone, and a clock (cones only, for a Little Driver). */
import * as THREE from 'three';
import { sfx } from '../../../core/audio';
import { h } from '../../../ui/dom';
import { TT } from '../art/kit';
import { fmtTime } from '../race/raceHud';
import type { Kart } from '../race/kart';
import { SLALOM, type WorldSense } from '../world/worldMap';
import { AIM, Slalom, sideOf } from './slalom';

export interface PracticeResult { time: number; misses: number }
export interface Practice {
  /** Call every frame. False once the run is over. */
  update(dt: number, t: number): boolean;
  stop(): void;
}

const CONE = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="50" width="44" height="8" rx="3" fill="#C9800E"/><path d="M27 8h10l11 42H16z" fill="#F5A524"/><path d="M22.400 26h19.200l3 11H19.400z" fill="#FFFFFF"/></svg>';

export function startPractice(o: { scene: THREE.Scene; root: HTMLElement; kart: () => Kart; sense: WorldSense; timed: boolean; onDone(r: PracticeResult): void }): Practice {
  const run = new Slalom();
  o.kart().place(SLALOM.start + 7, SLALOM.z, -Math.PI / 2, o.sense);

  // Spots to aim for, the start and finish lines
  const g = new THREE.Group();
  const flat = (geo: THREE.BufferGeometry, colour: string, opacity = 1) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colour, transparent: opacity < 1, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -28 }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.14; g.add(m); return m;
  };
  const spots = SLALOM.cones.map((c, i) => { const m = flat(new THREE.CircleGeometry(1.5, 28), TT.teal, 0.9); m.position.set(c.x, 0.14, c.z + sideOf(i) * AIM); return m; });
  for (const x of [SLALOM.start, SLALOM.finish]) for (let i = 0; i < 12; i++) { const m = flat(new THREE.PlaneGeometry(0.8, 1), i % 2 ? '#23324A' : '#FFFFFF'); m.position.set(x, 0.13, SLALOM.z - 5.5 + i); }
  o.scene.add(g);

  const cones = SLALOM.cones.map(() => h('i', { html: CONE }));
  const clock = h('b', {}, fmtTime(0));
  const bar = h('div', { class: 'pill tt-slalom', role: 'status', 'aria-label': 'Slalom' }, ...cones, ...(o.timed ? [clock] : []));
  o.root.append(bar);

  let over = false;
  const stop = () => { if (over) return; over = true; o.scene.remove(g); g.traverse((m) => { (m as THREE.Mesh).geometry?.dispose(); ((m as THREE.Mesh).material as THREE.Material | undefined)?.dispose(); }); bar.remove(); };
  return {
    stop,
    update(dt, t) {
      if (over) return false;
      const k = o.kart(), e = run.update(k.x, k.z, dt);
      spots.forEach((m, i) => {
        m.visible = i >= run.next;
        const now = i === run.next;
        (m.material as THREE.MeshBasicMaterial).opacity = now ? 0.75 + 0.25 * Math.sin(t * 7) : 0.3;
        m.scale.setScalar(now ? 1.1 + 0.12 * Math.sin(t * 7) : 0.7);
      });
      clock.textContent = fmtTime(run.time);
      if (e?.kind === 'go') sfx('go');
      if (e?.kind === 'cone') { cones[e.i].classList.add(e.ok ? 'on' : 'miss'); sfx(e.ok ? 'checkpoint' : 'pop'); }
      if (e?.kind === 'left') { stop(); return false; }
      if (e?.kind === 'done') { stop(); o.onDone({ time: run.time, misses: run.misses }); return false; }
      return true;
    },
  };
}
