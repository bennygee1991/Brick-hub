/**
 * Three.js shell shared by the town and every game: renderer with the pixel
 * ratio capped at 2, toy-box diorama lighting, resize handling and a frame
 * loop that pauses when the tab is hidden.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getSave } from './state';
import { gamePause, setGamePaused } from './pause';
import { report, type Perf } from './perf';
import { batterySaver, touchDevice } from './saver';
import { bakeWhenSettled, type Baker } from './bake';

export interface Stage {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  sun: THREE.DirectionalLight;
  /** Called every frame with seconds since the last frame (capped at 1/20 s). */
  onFrame(fn: (dt: number, time: number) => void): () => void;
  /** Nothing much is going on: draw only this many frames a second, until told null. */
  idle(fps: number | null): void;
  start(): void;
  stop(): void;
  dispose(): void;
}

export interface StageOptions {
  sky?: string;
  /** The sky's colour low down, if it fades into another one. */
  horizon?: string;
  ground?: string;
  fov?: number;
  /** A fast-moving game (racing, platforming, flying): keeps 60 fps even in Battery saver. */
  action?: boolean;
  /** When to draw slowly (default: any card, menu or homework round is up). */
  rest?: () => boolean;
  /** Real-time shadows (default on with Fancy graphics). Space has nothing to cast them on. */
  shadows?: boolean;
  /** Frames a second in Battery saver for an action game (default 60). */
  saverFps?: number;
  /**
   * Merge still scenery into a few big meshes once things settle (default on;
   * see core/bake.ts). Off for areas that do their own merging.
   */
  bake?: boolean;
  /** A single room, always all in view: its still things are merged right across it. */
  oneRoom?: boolean;
  /** When the scene is completely covered: nothing is drawn at all (default: a homework round or the loading toy box is on top). */
  hidden?: () => boolean;
}

export { batterySaver, gamePause, setGamePaused, touchDevice };

/**
 * How hard the graphics chip works, worked out once per scene. Heat comes from
 * pixels times frames: phones have 3x screens and some iPads run at 120 Hz, so
 * both are capped. Calm scenes (the town, the classroom, building games) draw
 * 30 frames a second in Battery saver; action games keep 60 with fewer pixels.
 */
export function renderBudget(fancy: boolean, saver: boolean, action: boolean, dpr: number) {
  const pixelRatio = Math.min(dpr || 1, !fancy ? 1 : saver ? 1.5 : 2);
  return {
    pixelRatio,
    fps: saver && !action ? 30 : 60,
    // Antialiasing is wasted work once there are this many pixels
    antialias: fancy && !(saver && pixelRatio >= 1.5),
    shadowSize: fancy && !saver ? 2048 : 1024,
    /** Frames a second behind a menu or card (the game is waiting). */
    restFps: 12,
    /** How often shadows are redrawn (0 = every frame). Shadows cost about as much as the picture. */
    shadowHz: saver ? (action ? 30 : 15) : 0,
  };
}

// ---------------------------------------------------------------- the house look
/**
 * Every glossy plastic material gets a soft coloured rim, as if lit from
 * behind: shapes read clearly and colours glow like sweets. Done once for
 * the whole app, so each game's own materials get it too.
 */
const RIM = 0.3;
const std = THREE.MeshStandardMaterial.prototype as THREE.MeshStandardMaterial & { __toyRim?: boolean };
if (!std.__toyRim) {
  std.__toyRim = true;
  std.onBeforeCompile = function (shader) {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        float rimF = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
        totalEmissiveRadiance += mix(diffuseColor.rgb, vec3(1.0), 0.35) * pow(rimF, 3.0) * ${RIM.toFixed(2)};
      }`);
  };
  std.customProgramCacheKey = () => 'toy-rim-1';
}

/** A gradient sky behind everything, from the scene's sky colour: deeper above, paler at the horizon. */
function skyDome(horizon?: string): { mesh: THREE.Mesh; update(sky: THREE.Color, camera: THREE.PerspectiveCamera): void } {
  const top = new THREE.Color(), mid = new THREE.Color(), low = new THREE.Color();
  const mat = new THREE.ShaderMaterial({
    uniforms: { top: { value: top }, mid: { value: mid }, low: { value: low } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vDir;
      void main() { float y = vDir.y; vec3 c = y > 0.0 ? mix(mid, top, pow(smoothstep(0.0, 0.85, y), 0.8)) : mix(mid, low, smoothstep(0.0, -0.4, y)); gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mat);
  mesh.renderOrder = -1000;
  mesh.frustumCulled = false;
  const hsl = { h: 0, s: 0, l: 0 };
  return {
    mesh,
    update(sky, camera) {
      sky.getHSL(hsl);
      // Dark skies (space, night-time towers) keep their plain colour and stars
      mesh.visible = hsl.l > 0.42;
      if (!mesh.visible) return;
      top.setHSL(hsl.h + 0.015, Math.min(1, hsl.s + 0.25), Math.max(0.42, hsl.l - 0.2));
      mid.setHSL(hsl.h - 0.01, Math.min(1, hsl.s * 0.9 + 0.05), Math.min(0.95, hsl.l + 0.07));
      if (horizon) mid.set(horizon);
      low.copy(mid);
      mesh.position.copy(camera.position);
      mesh.scale.setScalar(camera.far * 0.5);
    },
  };
}

/** Full-screen, solid things that go over a scene. */
const COVERS = '.hw-round, .toybox-loading:not(.here)';
/** Is something solid over the whole scene? (A scene inside a homework round isn't covered by its own round.) */
export function fullyCovered(container: Element): boolean {
  for (const el of document.querySelectorAll(COVERS)) if (!el.contains(container)) return true;
  return false;
}

export function graphicsFancy(): boolean {
  return getSave().settings.graphics === 'fancy';
}

export function createStage(container: HTMLElement, opts: StageOptions = {}): Stage {
  const fancy = graphicsFancy();
  const saver = batterySaver();
  const budget = renderBudget(fancy, saver, !!opts.action, window.devicePixelRatio || 1);
  if (saver && opts.action && opts.saverFps) budget.fps = opts.saverFps;
  // 'default' lets laptops with two graphics chips use the cooler one
  const renderer = new THREE.WebGLRenderer({ antialias: budget.antialias, powerPreference: 'default' });
  // Pixel ratio from the budget; lowered further on its own if frames run slow
  let pixelRatio = budget.pixelRatio;
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Neutral tone mapping keeps bright toy colours bright (ACES greys them out)
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.92;
  // Fast mode skips real-time shadows: the biggest saving on a cheap tablet
  renderer.shadowMap.enabled = fancy && opts.shadows !== false;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  if (budget.shadowHz) renderer.shadowMap.autoUpdate = false;
  let lastShadow = -1e9;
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
  const dome = skyDome(opts.horizon);
  scene.add(dome.mesh);

  // One warm sun with soft shadows, a cool sky fill.
  const hemi = new THREE.HemisphereLight('#D6EEFF', opts.ground ?? '#F2D7B0', 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#FFF1D6', 2.4);
  sun.position.set(6, 12, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(budget.shadowSize, budget.shadowSize);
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
  // Frame-rate watch: if the last few seconds ran under 45 fps, draw fewer pixels
  const perf = { frames: 0, since: 0, slow: 0, fps: 60, cpu: 0 };
  const watch = (raw: number) => {
    perf.frames++; perf.since += raw;
    if (perf.since < 1) return;
    perf.fps = perf.frames / perf.since;
    const cpuMs = perf.cpu / perf.frames;
    perf.frames = 0; perf.since = 0; perf.cpu = 0;
    // Slow means well under the frame rate we asked for (not while resting behind a menu)
    perf.slow = !resting && idleFps === null && perf.fps < budget.fps * 0.75 ? perf.slow + 1 : 0;
    if (perf.slow >= 3 && pixelRatio > 1) {
      pixelRatio = Math.max(1, Math.round((pixelRatio - 0.25) * 4) / 4);
      renderer.setPixelRatio(pixelRatio);
      resize();
      perf.slow = 0;
    }
    report({ fps: Math.round(perf.fps), cap: resting ? budget.restFps : budget.fps, cpuMs: Math.round(cpuMs * 10) / 10, pixelRatio, shadows: renderer.shadowMap.enabled, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, baked: baker?.stats(), rebakes } as Perf);
  };
  // Frame cap: skip screen refreshes we don't need (120 Hz screens, Battery saver, menus open)
  let lastDraw = -1e9;
  let resting = false;
  let idleFps: number | null = null;
  let covered = false;
  let restCheck = 0;
  const tick = (now: number) => {
    if (now - restCheck > 500) {
      restCheck = now;
      // A full-screen card or menu is up: the game behind is waiting, so draw it slowly
      resting = gamePause.on || (opts.rest ? opts.rest() : !!document.querySelector('.panel, .hw-round, .hw-busy, .results'));
      const was = covered;
      covered = opts.hidden ? opts.hidden() : fullyCovered(container);
      if (was && !covered) timer.reset();
    }
    if (covered) return;
    const gap = 1000 / Math.min(resting ? budget.restFps : budget.fps, idleFps ?? Infinity);
    if (now - lastDraw < gap - 3) return;
    lastDraw = now;
    timer.update(now);
    const raw = timer.getDelta();
    // Only judge speed while frames are flowing (not the first frame after a pause)
    if (raw < 2) watch(raw);
    const c0 = performance.now();
    const dt = Math.min(raw, 1 / 20);
    if (!gamePause.on) {
      elapsed += dt;
      const t = elapsed;
      frames.forEach((f) => f(dt, t));
    }
    if (scene.background instanceof THREE.Color) dome.update(scene.background, camera); else dome.mesh.visible = false;
    if (budget.shadowHz && now - lastShadow >= 1000 / budget.shadowHz - 3) { renderer.shadowMap.needsUpdate = true; lastShadow = now; }
    if (!resting && !gamePause.on) bakeTick(raw < 2 ? raw : 0);
    renderer.render(scene, camera);
    perf.cpu += performance.now() - c0;
  };
  // Still scenery is merged once the scene settles, and again after a new level or
  // area is built (a dozen or more new pieces). Small effects coming and going
  // (sparkles, coins) don't restart it.
  let baker: Baker | null = null;
  /** ?test&nobake turns merging off, to compare. */
  const noBake = typeof location !== 'undefined' && location.search.includes('nobake');
  let count = 0, bakedCount = 0, stable = 0, since = 0, rebakes = 0;
  const countMeshes = () => { let n = 0; scene.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.userData.baked) n++; }); return n; };
  const bakeTick = (raw: number) => {
    if (opts.bake === false || noBake) return;
    since += raw;
    if (since >= 0.5) {
      const n = countMeshes();
      stable = Math.abs(n - count) <= 3 ? stable + since : 0;
      count = n; since = 0;
      if (stable >= 1 && (!baker || count - bakedCount >= 12)) { baker?.dispose(); baker = bakeWhenSettled(scene, { room: opts.oneRoom }); bakedCount = count; rebakes++; }
    }
    baker?.update(Math.min(raw, 0.5), camera);
  };
  // Test hook: the scene being drawn (only with ?test in the address)
  if (typeof location !== 'undefined' && location.search.includes('test')) Object.assign(globalThis, { __scene: scene, __camera: camera, __renderer: renderer });
  const onVis = () => {
    if (document.hidden) renderer.setAnimationLoop(null);
    else if (running) { timer.reset(); renderer.setAnimationLoop(tick); }
  };
  document.addEventListener('visibilitychange', onVis);

  return {
    renderer, scene, camera, sun,
    onFrame(fn) { frames.add(fn); return () => frames.delete(fn); },
    idle(fps) { if (idleFps !== null && fps === null) lastDraw = -1e9; idleFps = fps; },
    start() { running = true; timer.reset(); renderer.setAnimationLoop(tick); },
    stop() { running = false; renderer.setAnimationLoop(null); },
    dispose() {
      running = false;
      renderer.setAnimationLoop(null);
      document.removeEventListener('visibilitychange', onVis);
      ro.disconnect();
      timer.dispose();
      baker?.dispose(); baker = null;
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
