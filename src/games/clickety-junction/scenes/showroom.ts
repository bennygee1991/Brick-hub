/**
 * The shop window of the Train Yard and the inside of the Engine Shed: one
 * train standing on rails in a warm brick shed, turning a little when you drag
 * it. Also draws the small train pictures for the tiles, with the same
 * renderer (no second WebGL context).
 */
import * as THREE from 'three';
import { createStage } from '../../../core/engine';
import { cyl, mat, put, rbox } from '../../../hub/toy';
import { PHYSICS, carSpec, type TrainSpec } from '../data/schema';
import { artReady } from './trainArt';
import { carModel, engineModel, type Dress, type Model } from './trainModels';

export interface ShowTrain { spec?: TrainSpec; dress?: Dress; cars: string[] }

export interface Showroom {
  show(t: ShowTrain): void;
  /** A picture of an engine or a car, for a tile. */
  thumb(t: ShowTrain): string;
  dispose(): void;
}

/** The engine and its cars in a row, front at +x, centred on 0. */
function lineUp(t: ShowTrain): { group: THREE.Group; length: number; models: Model[] } {
  const group = new THREE.Group();
  const models: Model[] = [];
  const parts: { m: Model; len: number }[] = [];
  if (t.spec) parts.push({ m: engineModel(t.spec, t.dress), len: t.spec.length });
  for (const c of t.cars) parts.push({ m: carModel(carSpec(c)), len: carSpec(c).length });
  const gap = PHYSICS.carGap + 0.04;
  const length = parts.reduce((a, p) => a + p.len, 0) + gap * Math.max(0, parts.length - 1);
  let x = length / 2;
  for (const p of parts) {
    p.m.root.position.x = x - p.len / 2;
    x -= p.len + gap;
    // Show a full wagon in the window
    if (p.m.load) p.m.load.count = 5;
    group.add(p.m.root);
    models.push(p.m);
  }
  return { group, length, models };
}

function disposeGroup(g: THREE.Object3D) {
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !m.userData.shared) m.geometry.dispose(); });
}

export function mountShowroom(container: HTMLElement): Showroom {
  const stage = createStage(container, { sky: '#FFF4DC', fov: 34, bake: false });
  const { scene, camera, renderer } = stage;
  scene.fog = null;
  // The shed: wooden floor, brick back wall with tall windows, two rails
  const room = new THREE.Group();
  put(room, rbox(40, 0.1, 14, 0.02, 1), mat('#D9A066', 0.8), 0, -0.05, 0);
  put(room, rbox(40, 7, 0.3, 0.02, 1), mat('#B5523B', 0.85), 0, 3.4, -3.2);
  for (let i = -4; i <= 4; i++) {
    put(room, rbox(1.3, 2.4, 0.06, 0.2, 2), mat('#FFF1A8', 0.3), i * 2.6, 2.6, -3.02, false);
    put(room, rbox(0.08, 2.4, 0.08, 0.02, 1), mat('#B5523B', 0.6), i * 2.6, 2.6, -2.98, false);
  }
  for (const z of [-0.15, 0.15]) put(room, rbox(40, 0.05, 0.05, 0.01, 1), mat('#66768D', 0.35), 0, 0.03, z, false);
  for (let x = -20; x <= 20; x += 0.45) put(room, rbox(0.12, 0.03, 0.55, 0.01, 1), mat('#A86B3C', 0.8), x, 0.005, 0, false);
  // A little oil can, for company
  put(room, cyl(0.12, 0.14, 0.3, 10), mat('#5DB143', 0.4), 3.6, 0.15, 1.6);
  scene.add(room);

  let current: THREE.Group | null = null;
  let length = 2;
  let yaw = 0.42, want = 0.42;
  const frame = () => {
    // Fit the whole train in the window, seen a little from the front and above
    const d = Math.max(3.2, length * 1.25 + 1.4);
    camera.position.set(Math.sin(yaw) * d, 0.9 + d * 0.22, Math.cos(yaw) * d);
    camera.lookAt(0, 0.35, 0);
  };
  stage.onFrame((dt) => {
    yaw += (want - yaw) * Math.min(1, dt * 6);
    frame();
  });
  // Drag to turn the train a little
  let dragX: number | null = null;
  const el = renderer.domElement;
  el.style.touchAction = 'none';
  el.addEventListener('pointerdown', (e) => { dragX = e.clientX; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => { if (dragX === null) return; want = Math.max(-1.2, Math.min(1.2, want + (e.clientX - dragX) * 0.008)); dragX = e.clientX; });
  el.addEventListener('pointerup', () => { dragX = null; });

  const thumbs = new Map<string, string>();
  stage.start();

  return {
    show(t) {
      if (current) { scene.remove(current); disposeGroup(current); }
      const lu = lineUp(t);
      current = lu.group;
      length = lu.length;
      scene.add(current);
      frame();
    },
    thumb(t) {
      const key = JSON.stringify([artReady(), t.spec?.id, t.spec?.colour, t.dress, t.cars]);
      const got = thumbs.get(key); if (got) return got;
      const W = 240, H = 150;
      const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
      const sc = new THREE.Scene(); sc.background = new THREE.Color('#FFF8EC');
      sc.add(new THREE.HemisphereLight('#FFFFFF', '#D9C9A8', 1.7));
      const l = new THREE.DirectionalLight('#FFFFFF', 2.2); l.position.set(3, 5, 4); sc.add(l);
      const lu = lineUp(t);
      sc.add(lu.group);
      const box = new THREE.Box3().setFromObject(lu.group);
      const c = box.getCenter(new THREE.Vector3()); const s = box.getSize(new THREE.Vector3()).length();
      const cm = new THREE.PerspectiveCamera(30, W / H, 0.05, 50);
      cm.position.set(c.x + s * 0.55, c.y + s * 0.42, c.z + s * 1.25); cm.lookAt(c);
      const prev = renderer.getRenderTarget();
      renderer.setRenderTarget(rt); renderer.render(sc, cm); renderer.setRenderTarget(prev);
      const px = new Uint8Array(W * H * 4);
      renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
      rt.dispose();
      disposeGroup(lu.group);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const cx = cv.getContext('2d')!; const img = cx.createImageData(W, H);
      for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
      cx.putImageData(img, 0, 0);
      const url = cv.toDataURL('image/png');
      thumbs.set(key, url);
      return url;
    },
    dispose() {
      if (current) disposeGroup(current);
      stage.dispose();
    },
  };
}
