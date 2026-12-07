/**
 * Three.js shell shared by the town and every game: renderer with the pixel
 * ratio capped at 2, toy-box diorama lighting, resize handling and a frame
 * loop that pauses when the tab is hidden.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getSave } from './state';

export interface Stage {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  sun: THREE.DirectionalLight;
  /** Called every frame with seconds since the last frame (capped at 1/20 s). */
  onFrame(fn: (dt: number, time: number) => void): () => void;
  start(): void;
  stop(): void;
  dispose(): void;
}

export interface StageOptions {
  sky?: string;
  ground?: string;
  fov?: number;
}

export function graphicsFancy(): boolean {
  return getSave().settings.graphics === 'fancy';
}

export function createStage(container: HTMLElement, opts: StageOptions = {}): Stage {
  const fancy = graphicsFancy();
  const renderer = new THREE.WebGLRenderer({ antialias: fancy, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, fancy ? 2 : 1.25));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.className = 'stage-canvas';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const sky = new THREE.Color(opts.sky ?? '#BFE6FF');
  scene.background = sky;
  scene.fog = new THREE.Fog(sky, 30, 90);

  // Soft studio reflections make plastic and paint look glossy.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.45;

  const camera = new THREE.PerspectiveCamera(opts.fov ?? 40, 1, 0.1, 200);

  // One warm sun with soft shadows, a cool sky fill.
  const hemi = new THREE.HemisphereLight('#DDF1FF', opts.ground ?? '#E9D9B8', 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#FFF1D6', 2.4);
  sun.position.set(6, 12, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(fancy ? 2048 : 1024, fancy ? 2048 : 1024);
  sun.shadow.camera.left = -12; sun.shadow.camera.right = 12;
  sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -12;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 40;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 4;
  scene.add(sun);

  const resize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const frames = new Set<(dt: number, t: number) => void>();
  const timer = new THREE.Timer();
  let running = false;

  renderer.setAnimationLoop(null);
  let elapsed = 0;
  const tick = (now: number) => {
    timer.update(now);
    const dt = Math.min(timer.getDelta(), 1 / 20);
    elapsed += dt;
    const t = elapsed;
    frames.forEach((f) => f(dt, t));
    renderer.render(scene, camera);
  };
  const onVis = () => {
    if (document.hidden) renderer.setAnimationLoop(null);
    else if (running) { timer.reset(); renderer.setAnimationLoop(tick); }
  };
  document.addEventListener('visibilitychange', onVis);

  return {
    renderer, scene, camera, sun,
    onFrame(fn) { frames.add(fn); return () => frames.delete(fn); },
    start() { running = true; timer.reset(); renderer.setAnimationLoop(tick); },
    stop() { running = false; renderer.setAnimationLoop(null); },
    dispose() {
      running = false;
      renderer.setAnimationLoop(null);
      document.removeEventListener('visibilitychange', onVis);
      ro.disconnect();
      timer.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose?.();
      });
      env.dispose(); pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

/** Glossy painted-plastic material, the house style. */
export function toyMaterial(colour: THREE.ColorRepresentation, opts: { rough?: number; emissive?: THREE.ColorRepresentation } = {}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: colour,
    roughness: opts.rough ?? 0.38,
    metalness: 0,
    emissive: opts.emissive ?? '#000000',
  });
}

/** Mesh helper that casts and receives shadows. */
export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
