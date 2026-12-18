/**
 * Little pictures of the child's own character wearing one thing, for the
 * dressing room and the Outfit Shop's tiles. Drawn one at a time (a few each
 * frame) by one small hidden renderer, and kept until the screen closes.
 */
import * as THREE from 'three';
import { buildAvatar } from '../core/avatar3d';
import type { Look } from '../core/look';
import type { AnimalId } from '../core/types';

export type Framing = 'head' | 'body' | 'feet' | 'back';

const SIZE = 192;

export interface Thumbs {
  /** A picture (data address) of this animal in this look, framed on one part. */
  get(animal: AnimalId, colour: string, look: Partial<Look>, frame: Framing, label?: string): Promise<string>;
  dispose(): void;
}

export function thumbMaker(): Thumbs {
  let renderer: THREE.WebGLRenderer | null = null;
  const cache = new Map<string, Promise<string>>();
  const queue: (() => void)[] = [];
  let pumping = false;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#B9C8D8', 1.7));
  const sun = new THREE.DirectionalLight('#FFFFFF', 2.1);
  sun.position.set(2, 4, 5);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);

  function draw(animal: AnimalId, colour: string, look: Partial<Look>, frame: Framing, label?: string): string {
    if (!renderer) {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      renderer.setSize(SIZE, SIZE, false);
      renderer.setPixelRatio(1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.setClearColor(0x000000, 0);
    }
    const av = buildAvatar(animal, colour, look, label);
    av.update(0.016, 0.3);
    av.group.rotation.y = frame === 'back' ? Math.PI * 0.8 : -0.4;
    scene.add(av.group);
    const at = { head: [1.5, 2.3], body: [0.85, 2.6], feet: [0.15, 1.6], back: [0.95, 3.4] }[frame];
    camera.position.set(0, at[0] + 0.25, at[1]);
    camera.lookAt(0, at[0], 0);
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL('image/png');
    scene.remove(av.group);
    av.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); for (const mt of [m.material].flat()) mt.dispose(); } });
    return url;
  }

  function pump() {
    pumping = true;
    // A couple each frame, so the screen keeps moving
    const t0 = performance.now();
    while (queue.length && performance.now() - t0 < 12) queue.shift()!();
    if (queue.length) requestAnimationFrame(pump); else pumping = false;
  }

  return {
    get(animal, colour, look, frame, label) {
      const key = JSON.stringify([animal, colour, look, frame, label]);
      let p = cache.get(key);
      if (!p) {
        p = new Promise<string>((done) => queue.push(() => { try { done(draw(animal, colour, look, frame, label)); } catch { done(''); } }));
        cache.set(key, p);
        if (!pumping) requestAnimationFrame(pump);
      }
      return p;
    },
    dispose() {
      queue.length = 0;
      renderer?.dispose();
      renderer?.forceContextLoss();
      renderer = null;
    },
  };
}
