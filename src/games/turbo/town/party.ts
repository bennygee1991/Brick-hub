/** The Finale Party in the square: golden light, bunting, the Turbo Cup on a podium, everyone waving, confetti, and the Mayor eating the bunting. */
import * as THREE from 'three';
import { bunting, podium } from '../art/kit';
import { lightFigure, sayHello } from '../art/characters';
import { onePiece } from '../art/onePiece';
import { turboCup } from '../art/stickyVan';
import type { Particles } from '../race/kartView';
import type { CastId } from '../story/cast';
import { WORLD } from '../world/worldMap';

const GUESTS: CastId[] = ['hattie', 'zebra', 'nibbles', 'crumb', 'sprinkles', 'rhino', 'toad', 'dot'];
const CONFETTI = ['#E5484D', '#FFD84D', '#7DD3FC', '#7BC74D', '#F2729B', '#C9A7FF'];
export interface Party { update(dt: number, t: number, car: { x: number; z: number }): void; dispose(): void }

export function startParty(scene: THREE.Scene, sun: THREE.DirectionalLight, fx: Particles): Party {
  const g = new THREE.Group(); scene.add(g);
  // The cup, on the grass between the fountain and where you arrive
  const base = podium(2.2); base.position.set(0, 0.08, 11.4); g.add(base);
  const cup = onePiece(turboCup()); cup.position.set(0, 0.46, 11.4); cup.scale.setScalar(1.25); g.add(cup);
  const guests = GUESTS.map((id, i) => { const f = lightFigure(id), s = i % 2 ? 1 : -1, n = Math.floor(i / 2), x = s * (3.7 + n * 1.75); f.position.set(x, 0.08, 11.6 - n * 1.5); f.scale.setScalar(1.15); f.rotation.y = -s * 0.12 * n; g.add(f); return f; });
  // Flags from lamp post to lamp post, over the roads (the car goes under)
  const L = 9.5, up = 6.2, flags = new THREE.Group();
  for (const [a, b] of [[[-L, 30], [L, 30]], [[-L, 30], [-30, L]], [[L, 30], [30, L]], [[-L, -30], [L, -30]], [[-30, -L], [-30, L]], [[30, -L], [30, L]], [[-L, -30], [-30, -L]], [[L, -30], [30, -L]]]) flags.add(bunting(new THREE.Vector3(a[0], up, a[1]), new THREE.Vector3(b[0], up, b[1]), 16));
  const flagMesh = onePiece(flags); flagMesh.material = (flagMesh.material as THREE.MeshStandardMaterial).clone(); (flagMesh.material as THREE.Material).side = THREE.DoubleSide; flagMesh.castShadow = false; g.add(flagMesh);
  // Mayor Nanny has got hold of a string of it
  const mayor = lightFigure('nanny'); mayor.position.set(-5.6, 0.08, 14.2); mayor.rotation.y = 0.5; mayor.scale.setScalar(1.25); g.add(mayor);
  const snack = onePiece(bunting(new THREE.Vector3(-4.75, 1.75, 14.95), new THREE.Vector3(-1.5, 0.9, 14.6), 6)); snack.material = flagMesh.material; g.add(snack);
  // You can't drive through the guests
  const solid = [{ x: 0, z: 11.4, r: 2.6 }, { x: -5.2, z: 14.3, r: 1.4 }, ...guests.map((f) => ({ x: f.position.x, z: f.position.z, r: 0.9 }))];
  WORLD.circles.push(...solid);

  // Golden hour
  const was = { sun: sun.color.clone(), sky: (scene.background as THREE.Color).clone(), fog: (scene.fog as THREE.Fog).color.clone() };
  sun.color.set('#F5A524').lerp(new THREE.Color('#FFFFFF'), 0.35);
  // (the same colour object: the sky dome follows it)
  (scene.background as THREE.Color).set('#FFC2A1'); (scene.fog as THREE.Fog).color.set('#FFC2A1');
  let pop = 0;
  return {
    update(dt, t, car) {
      cup.rotation.y = t * 0.7;
      guests.forEach((f, i) => { sayHello(f, t + i * 0.7, true); f.position.y = 0.08 + Math.abs(Math.sin(t * 3.4 + i)) * 0.28; });
      // Munch, munch
      mayor.rotation.x = Math.max(0, Math.sin(t * 6)) * 0.08; snack.position.x = -Math.abs(Math.sin(t * 0.5)) * 0.4;
      pop -= dt;
      if (pop <= 0 && Math.hypot(car.x, car.z) < 60) { pop = 0.05; for (let i = 0; i < 2; i++) fx.emit((Math.random() - 0.5) * 34, 11, 10 + (Math.random() - 0.3) * 26, CONFETTI[Math.floor(Math.random() * 6)], { size: 0.32, life: 2.6, vx: (Math.random() - 0.5) * 2, vy: -3.6, vz: (Math.random() - 0.5) * 2, additive: false }); }
    },
    dispose() {
      scene.remove(g); sun.color.copy(was.sun); (scene.background as THREE.Color).copy(was.sky); (scene.fog as THREE.Fog).color.copy(was.fog);
      for (const s of solid) { const i = WORLD.circles.indexOf(s); if (i >= 0) WORLD.circles.splice(i, 1); }
    },
  };
}
