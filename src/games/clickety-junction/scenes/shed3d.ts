/**
 * Inside the Engine Shed: the hub's room, and the workshop for Paint and Fix.
 * The child's own engine stands on the turntable, steaming gently. Warm lamps,
 * brick and oak (art/blender/clickety/shed.py), or a code-made room without it.
 */
import * as THREE from 'three';
import { createStage } from '../../../core/engine';
import { cloneModel, named } from '../../../core/models';
import { PAL } from '../../../core/palette';
import { cyl, mat, mergeStatic, put, rbox } from '../../../hub/toy';
import type { TrainSpec } from '../data/schema';
import { makeBits } from './bits';
import { person, type FolkId, type Person } from './folk';
import { loadTrainArt, setDust } from './trainArt';
import { engineModel, type Dress, type Model } from './trainModels';

const TABLE = new THREE.Vector3(0, 0.17, 0.6);

export interface Shed3D {
  setEngine(spec: TrainSpec, dress: Dress): void;
  /** Turn the turntable an eighth of the way round (1 or -1), or right round. */
  turn(way: number): void;
  spin(): void;
  /** How dusty the engine looks while it is being washed, 0 to 1. */
  dust(k: number): void;
  /** Is the engine under this point of the screen? */
  over(x: number, y: number): THREE.Vector3 | null;
  bubbles(at: THREE.Vector3): void;
  spray(colour: string): void;
  sparkle(): void;
  /** Slide the picture sideways (screen pixels), so a panel never covers the engine. */
  shift(px: number): void;
  folk: Partial<Record<FolkId, Person>>;
  add(id: FolkId, at: [number, number, number], turn: number, tall?: number): Person;
  dispose(): void;
}

function codeRoom(): THREE.Group {
  const g = new THREE.Group();
  put(g, rbox(13, 0.12, 6.6, 0.02, 1), mat(PAL.oak, 0.8), 0, -0.06, 0.4);
  put(g, rbox(13, 4.2, 0.3, 0.02, 1), mat(PAL.brick_dark, 0.85), 0, 2.1, -2.75);
  put(g, rbox(13, 0.3, 0.34, 0.04, 1), mat(PAL.wood, 0.8), 0, 3.75, -2.48);
  for (const x of [-5.4, -1.8, 1.8, 5.4]) put(g, rbox(0.28, 4, 0.22, 0.03, 1), mat(PAL.wood, 0.8), x, 2, -2.52);
  put(g, cyl(2, 2.02, 0.08, 36), mat(PAL.stone, 0.8), 0, 0.02, 0.6);
  mergeStatic(g, true);
  const deck = new THREE.Group(); deck.name = 'turntable_deck'; deck.position.set(0, 0, 0.6);
  put(deck, rbox(3.5, 0.09, 1.5, 0.02, 1), mat(PAL.wood, 0.8), 0, 0.09, 0);
  for (const s of [-1, 1]) put(deck, rbox(3.5, 0.07, 0.07, 0.01, 1), mat(PAL.steel, 0.4), 0, 0.14, s * 0.33);
  g.add(deck);
  return g;
}

export function mountShed(container: HTMLElement, opts: { view: 'hub' | 'workshop'; reduced?: boolean }): Shed3D {
  const stage = createStage(container, { sky: PAL.butter, fov: 34, bake: false });
  const { scene, camera, sun } = stage;
  scene.fog = null;
  scene.background = new THREE.Color(PAL.brick_dark);
  // Cosy indoor light: soft all round, and two warm lamps
  const hemi = scene.children.find((o) => (o as THREE.HemisphereLight).isHemisphereLight) as THREE.HemisphereLight;
  hemi.color.set(PAL.butter); hemi.groundColor.set(PAL.oak); hemi.intensity = 1.1;
  sun.position.set(3.5, 8, 7); sun.intensity = 1.7;
  sun.shadow.camera.left = -5; sun.shadow.camera.right = 5; sun.shadow.camera.top = 5; sun.shadow.camera.bottom = -5; sun.shadow.camera.updateProjectionMatrix();
  for (const x of [-3.4, 3.4]) { const l = new THREE.PointLight(PAL.yellow, 9, 9, 1.8); l.position.set(x, 3, 0.4); scene.add(l); }

  let room: THREE.Object3D, decks: THREE.Object3D[] = [];
  const furnish = () => {
    if (room) scene.remove(room);
    room = cloneModel('clickety', 'shed_interior', { lod: false }) ?? codeRoom();
    room.traverse((o) => { o.castShadow = false; });
    decks = named(room, 'turntable_deck');
    scene.add(room);
  };
  furnish();

  const holder = new THREE.Group(); holder.position.copy(TABLE); holder.userData.live = true; scene.add(holder);
  let engine: Model | null = null, now: { spec: TrainSpec; dress: Dress } | null = null, dusty = 0;
  const steam = makeBits(scene, 26, { opacity: 0.75, glow: 0.45 }), foam = makeBits(scene, 60, { opacity: 0.7, rough: 0.1 }), dots = makeBits(scene, 90, { rough: 0.4, shape: new THREE.OctahedronGeometry(1) });
  const folk: Partial<Record<FolkId, Person>> = {}, places: [FolkId, [number, number, number], number, number][] = [];

  let gone = false;
  void loadTrainArt().then(() => {
    if (gone) return;
    furnish();
    if (now) api.setEngine(now.spec, now.dress);
    for (const [id, at, turn, tall] of places) { scene.remove(folk[id]!.root); stand(id, at, turn, tall); }
  });
  const stand = (id: FolkId, at: [number, number, number], turn: number, tall: number) => {
    const p = person(id, tall);
    p.root.position.set(...at); p.root.rotation.y = turn;
    scene.add(p.root); folk[id] = p;
    return p;
  };

  // A little to the front, so the plate and the wheels both show
  const REST = opts.view === 'hub' ? -0.5 : -0.42;
  let yaw = REST, want = REST, puffIn = 0;
  let across = 0;
  const aim = () => {
    const W = container.clientWidth || 1, H = container.clientHeight || 1;
    camera.setViewOffset(W, H, across, 0, W, H);
    const a = W / H;
    if (opts.view === 'hub') {
      // Doors stand along the back wall: the turntable sits in the bottom of the picture
      const d = 9.4 + Math.max(0, 1.7 - a) * 3.2;
      camera.position.set(0, 3.3, d); camera.lookAt(0, 1.75, -0.4);
    } else {
      const d = 7.7 + Math.max(0, 1.6 - a) * 3;
      camera.position.set(0, 2.7, d); camera.lookAt(0, 0.95, 0);
    }
  };
  stage.onFrame((dt, t) => {
    yaw += (want - yaw) * Math.min(1, dt * (Math.abs(want - yaw) > 2 ? 3 : 6));
    holder.rotation.y = yaw;
    for (const d of decks) d.rotation.y = yaw;
    aim();
    if (engine?.chimney) {
      puffIn -= dt;
      if (puffIn <= 0) {
        puffIn = opts.reduced ? 1.4 : 0.7;
        const at = engine.chimney.getWorldPosition(new THREE.Vector3());
        steam.add({ at, v: new THREE.Vector3(Math.sin(t) * 0.06, 0.45, 0), size: 0.13, life: 1.8 });
      }
    }
    steam.update(dt); foam.update(dt); dots.update(dt);
    for (const p of Object.values(folk)) p.update(dt);
  });
  stage.start();

  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  const box = () => new THREE.Box3().setFromObject(engine!.root);
  const some = (n: number, f: (p: THREE.Vector3) => void) => {
    if (!engine) return;
    const b = box();
    for (let i = 0; i < n; i++) f(new THREE.Vector3(THREE.MathUtils.lerp(b.min.x, b.max.x, Math.random()), THREE.MathUtils.lerp(b.min.y + 0.1, b.max.y, Math.random()), THREE.MathUtils.lerp((b.min.z + b.max.z) / 2, b.max.z, Math.random())));
  };

  const api: Shed3D = {
    setEngine(spec, dress) {
      if (engine) holder.remove(engine.root);
      now = { spec, dress };
      engine = engineModel(spec, dress);
      dusty = (dress.dust ?? 0) / 3;
      // Big enough to look at, whatever its length
      engine.root.scale.setScalar(Math.min(2.7, 3.1 / spec.length));
      engine.root.traverse((o) => { o.castShadow = true; });
      holder.add(engine.root);
    },
    turn(way) { want += way * Math.PI / 4; },
    spin() { want += Math.PI * 2; },
    dust(k) { dusty = k; if (engine) setDust(engine, dusty); },
    over(x, y) {
      if (!engine) return null;
      const r = stage.renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(v2.set((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
      // A generous target: anywhere near the engine counts
      return ray.ray.intersectBox(box().expandByScalar(0.25), new THREE.Vector3());
    },
    bubbles(at) {
      for (let i = 0; i < 3; i++) foam.add({ at: at.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.3, 0.1)), v: new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.3 + Math.random() * 0.4, 0.15), size: 0.05 + Math.random() * 0.07, life: 0.9 + Math.random() * 0.5, colour: i ? PAL.white : PAL.sky });
    },
    spray(colour) { some(46, (p) => dots.add({ at: p, v: new THREE.Vector3((Math.random() - 0.5) * 0.7, Math.random() * 0.6, 0.5), size: 0.035 + Math.random() * 0.035, life: 0.7 + Math.random() * 0.4, colour, fall: 1.6 })); },
    sparkle() { some(26, (p) => dots.add({ at: p, v: new THREE.Vector3(0, 0.25, 0.1), size: 0.05, life: 0.6 + Math.random() * 0.7, colour: Math.random() < 0.5 ? PAL.yellow : PAL.white })); },
    shift(px) { across = px; },
    folk,
    add(id, at, turn, tall = 1.5) { places.push([id, at, turn, tall]); return stand(id, at, turn, tall); },
    dispose() { gone = true; stage.dispose(); },
  };
  return api;
}
