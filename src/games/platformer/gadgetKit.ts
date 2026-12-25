/** What the gadgets look like in a level: the brolly over Bolt, his bubble, and paint on the ground. */
import * as THREE from 'three';
import { mesh } from '../../core/engine';
import { PAL } from '../../core/palette';
import { at, drum, paint } from './hubModels';
import type { GadgetId } from './gadgets';

export const FLOAT = { /** Of ordinary gravity. */ gravity: 0.3, fall: 3.2 };
export const BOOTS = { /** 20% higher is this much faster. */ jump: Math.sqrt(1.2), bounce: Math.sqrt(1.2) };
export const MAGNET = { reach: 2.5, pull: 9 };
const SPLATS = 60, LIFE = 3.5, RAINBOW = [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.blue, PAL.purple];

/** How fast Bolt is going down or up after `dt` under the brolly. */
export const floatDown = (up: number, gravity: number, dt: number): number => Math.max(-FLOAT.fall, up - gravity * FLOAT.gravity * dt);

export interface GadgetKit {
  /** The bubble is still there to take a bump. */
  readonly shield: boolean;
  pop(): void;
  dispose(): void;
  frame(dt: number, t: number, s: { feet: THREE.Vector3; floating: boolean; spinning: boolean; hidden: boolean }): void;
}

export function createGadgets(scene: THREE.Scene, on: ReadonlySet<GadgetId>): GadgetKit {
  const brolly = new THREE.Group();
  if (on.has('brolly')) {
    for (let i = 0; i < 8; i++) brolly.add(at(mesh(new THREE.SphereGeometry(0.85, 6, 10, (i * Math.PI) / 4, Math.PI / 4 + 0.01, 0, Math.PI * 0.42), paint(i % 2 ? PAL.cream : PAL.pink)), 0, 1.65, 0));
    brolly.children.forEach((o) => { const x = o as THREE.Mesh, inside = (x.material as THREE.Material).clone(); inside.side = THREE.DoubleSide; x.material = inside; });
    brolly.add(at(mesh(drum(0.035, 1.5, 10), paint(PAL.wood)), 0, 1.75, 0), at(mesh(new THREE.SphereGeometry(0.07, 12, 8), paint(PAL.yellow)), 0, 2.53, 0));
    brolly.scale.setScalar(0.01); brolly.visible = false; brolly.userData.live = true;
    scene.add(brolly);
  }
  let shield = on.has('shield');
  const bubble = shield ? new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 18), new THREE.MeshStandardMaterial({ color: PAL.sky, emissive: PAL.sky, emissiveIntensity: 0.25, roughness: 0.05, transparent: true, opacity: 0.26, depthWrite: false })) : null;
  if (bubble) scene.add(bubble);

  const splats = on.has('spinner') ? new THREE.InstancedMesh(new THREE.CircleGeometry(0.3, 18).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2 }), SPLATS) : null;
  const life = new Float32Array(SPLATS), where = Array.from({ length: SPLATS }, () => new THREE.Vector3()), m = new THREE.Matrix4(), c = new THREE.Color();
  let next = 0, wait = 0, open = 0;
  if (splats) {
    splats.frustumCulled = false; splats.receiveShadow = true; splats.userData.live = true;
    for (let i = 0; i < SPLATS; i++) { splats.setMatrixAt(i, m.makeScale(0, 0, 0)); splats.setColorAt(i, c.set(RAINBOW[i % RAINBOW.length])); }
    scene.add(splats);
  }
  return {
    get shield() { return shield; },
    dispose() { brolly.removeFromParent(); bubble?.removeFromParent(); splats?.removeFromParent(); splats?.dispose(); },
    pop() { shield = false; bubble?.removeFromParent(); },
    frame(dt, t, s) {
      if (on.has('brolly')) {
        open += ((s.floating ? 1 : 0) - open) * Math.min(1, dt * 14);
        brolly.visible = open > 0.03 && !s.hidden;
        brolly.position.copy(s.feet); brolly.scale.setScalar(Math.max(0.01, open)); brolly.rotation.set(Math.sin(t * 2.4) * 0.08, t * 0.8, Math.cos(t * 2.1) * 0.08);
      }
      if (bubble && shield) { bubble.position.set(s.feet.x, s.feet.y + 0.72, s.feet.z); const k = 1 + Math.sin(t * 3) * 0.03; bubble.scale.set(k, 2 - k, k); bubble.visible = !s.hidden; }
      if (!splats) return;
      wait -= dt;
      if (s.spinning && wait <= 0) {
        wait = 0.028;
        const a = next * 2.4, far = 0.45 + (next % 5) * 0.16;
        // A hair higher each time, so two never flicker on the same spot
        where[next].set(s.feet.x + Math.cos(a) * far, s.feet.y + 0.02 + (next % 12) * 0.0015, s.feet.z + Math.sin(a) * far);
        life[next] = LIFE; next = (next + 1) % SPLATS;
      }
      for (let i = 0; i < SPLATS; i++) {
        if (life[i] <= 0) continue;
        life[i] = Math.max(0, life[i] - dt);
        const k = Math.min(1, (LIFE - life[i]) * 9) * Math.min(1, life[i] * 1.6) * (0.75 + (i % 4) * 0.16);
        splats.setMatrixAt(i, m.makeScale(k, 1, k).setPosition(where[i]));
      }
      splats.instanceMatrix.needsUpdate = true;
    },
  };
}
