/**
 * The 3D railway: the diorama, the trains drawn from the sim, puffs of
 * steam, four camera views and a gentle day and night. The sim steps at a
 * fixed 20 a second; trains are drawn between two ticks so they glide at
 * the screen's own frame rate.
 */
import * as THREE from 'three';
import { createStage, type Stage } from '../../../core/engine';
import type { Region } from '../data/schema';
import type { Sim } from '../core/sim';
import { vehicles, type Vehicle } from '../core/train';
import { buildDiorama, toTable, type Diorama } from './diorama';
import { starShape } from './signs';
import { artReady, loadGeo, loadTrainArt } from './trainArt';
import { carModel, engineModel, LOAD_COLOUR, type Dress, type Model } from './trainModels';
import { freeOwn, sphere } from '../../../hub/toy';
import { loadValleyArt, sceneryReady } from './sceneryArt';
import { cam } from '../../../core/calm';
import { chasePitch, type CameraMode, type SafeArea } from './view';
import { seeThrough } from './seeThrough';

export { CAMERA_MODES, type CameraMode } from './view';

/** TODO(guess): one whole day and night every 6 minutes of play. */
const DAY_SECONDS = 360;

interface TrainView { models: Model[]; prev: Vehicle[]; cur: Vehicle[]; odo: number; prevOdo: number; puffTimer: number; doors: number; doorsOpen: boolean; loads: { counts: number[]; kind: string } | null }

export interface Railway3D {
  stage: Stage;
  readonly diorama: Diorama;
  /** Show something the child has built; `pop`: its pieces spring up one by one. */
  showGoal(id: string, pop?: boolean): void;
  /** Call before each sim step, so trains can be drawn between ticks. */
  beforeStep(): void;
  setCamera(mode: CameraMode): void;
  readonly camera: CameraMode;
  follow(train: number): void;
  /** Slide a train's doors open or shut. */
  setDoors(train: number, open: boolean): void;
  /** The bands of the screen the buttons cover: the train is kept in the part left clear. */
  setSafeArea(a: SafeArea): void;
  /** Where the star is (grid cells), ringed in the bird's eye view; null for none. */
  setStar(at: { x: number; y: number } | null): void;
  /** Fix the time of day (0 noon, 1 midnight), or null to let it go round. */
  setNight(k: number | null): void;
  readonly night: number;
  /** Fill a train's wagons: how many loads in each car (front of the consist first, after the engine), and what. */
  setLoads(train: number, counts: number[], kind: string): void;
  dispose(): void;
}

const lerpAngle = (a: number, b: number, t: number) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};

export interface Railway3DOptions {
  reducedMotion?: boolean;
  /**
   * Called every frame with the seconds gone by: step the sim (calling
   * beforeStep before each step) and return how far we are towards the next tick (0 to 1).
   */
  advance(dt: number): number;
  /** The child's stripe, number board and lamps for a train (by index). */
  dress?: (train: number) => Dress | undefined;
}

export function mountRailway3D(container: HTMLElement, sim: Sim, region: Region, opts: Railway3DOptions): Railway3D {
  const stage = createStage(container, { sky: '#BFE6FF', ground: '#86CC63', fov: 42 });
  const { scene, camera, sun, renderer } = stage;
  let diorama = buildDiorama(sim.world, region);
  // While the Blender toys are still on their way the valley is not baked, because it is about to be made again
  diorama.group.userData.live = !diorama.art;
  scene.add(diorama.group);
  // Trees, signals and roofs between the camera and the train thin out so the train is always in sight.
  let veil = seeThrough(diorama.group);
  const b = diorama.bounds;
  const centre = new THREE.Vector3((b.minX + b.maxX) / 2, 0, -(b.minY + b.maxY) / 2);
  scene.fog = new THREE.Fog(new THREE.Color('#BFE6FF'), 60, 180);
  camera.far = 400;
  camera.updateProjectionMatrix();
  // One sun. Its shadows are drawn only round the child's train (24 cells across), or over the whole table from the sky.
  const span = Math.max(b.maxX - b.minX, b.maxY - b.minY) / 2 + 4;
  const sunAt = centre.clone();
  let reach = 0;
  const shadowsRound = (at: THREE.Vector3, half: number) => {
    if (reach !== half) {
      reach = half;
      Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, far: 120 });
      sun.shadow.camera.updateProjectionMatrix();
    }
    // In steps of a cell, so the edges of the shadows don't shimmer as it moves
    sunAt.set(Math.round(at.x), 0, Math.round(at.z));
    sun.target.position.copy(sunAt);
  };
  shadowsRound(centre, 12);
  scene.add(sun.target);
  const hemi = scene.children.find((o) => (o as THREE.HemisphereLight).isHemisphereLight) as THREE.HemisphereLight;
  const reduced = opts.reducedMotion ?? (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---------------------------------------------------------------- trains
  const gap = sim.physics.carGap;
  const makeTrain = (i: number) => {
    const models = [engineModel(sim.trains[i].spec, opts.dress?.(i)), ...sim.trains[i].cars.map(carModel)];
    models.forEach((m) => scene.add(m.root));
    return models;
  };
  const views: TrainView[] = sim.trains.map((tr, i) => {
    const models = makeTrain(i);
    const v = vehicles(sim.t, tr, gap);
    return { models, prev: v, cur: v, odo: tr.odometer, prevOdo: tr.odometer, puffTimer: 0, doors: 0, doorsOpen: false, loads: null };
  });
  // The Blender trains arrive a moment later the first time: change over to them without stopping the game.
  let gone = false;
  /** Everything the child has built, kept in case the valley is made again. */
  const shown = new Set<string>();
  if (!artReady() || !diorama.art) void Promise.all([loadTrainArt(), loadValleyArt()]).then(() => {
    diorama.group.userData.live = false;
    if (gone) return;
    if (!diorama.art && sceneryReady()) {
      // The valley too: built again with the Blender toys, with the same village as before
      const old = diorama;
      veil.dispose();
      scene.remove(old.group);
      freeOwn(old.group);
      diorama = buildDiorama(sim.world, region);
      scene.add(diorama.group);
      veil = seeThrough(diorama.group);
      for (const id of shown) diorama.showGoal(id);
    }
    if (artReady() && !views[0]?.models[0].art) views.forEach((v, i) => {
      v.models.forEach((m) => scene.remove(m.root));
      v.models = makeTrain(i);
      if (v.loads) showLoads(v, v.loads.counts, v.loads.kind);
    });
  });
  const showLoads = (v: TrainView, counts: number[], kind: string) => {
    v.loads = { counts, kind };
    v.models.slice(1).forEach((m, i) => {
      if (!m.load) return;
      m.load.count = Math.max(0, Math.min(5, counts[i] ?? 0));
      const geo = m.art ? loadGeo(kind) : null;
      if (geo) m.load.geometry = geo;
      else if (!m.art) (m.load.material as THREE.MeshStandardMaterial).color.set(LOAD_COLOUR[kind] ?? LOAD_COLOUR.crates);
    });
  };
  const order = (i: number, m: Model[]) => (sim.trains[i].engineFront ? m : [...m].reverse());

  // ---------------------------------------------------------------- steam: soft round puffs, one draw call
  const PUFFS = 90;
  const puffMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.9, transparent: true, opacity: 0.75, depthWrite: false });
  const puffMesh = new THREE.InstancedMesh(sphere(1, 8, 6), puffMat, PUFFS);
  puffMesh.frustumCulled = false;
  scene.add(puffMesh);
  const puffs = Array.from({ length: PUFFS }, () => ({ life: 0, age: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), size: 0 }));
  let nextPuff = 0;
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < PUFFS; i++) puffMesh.setMatrixAt(i, hidden);
  const emit = (at: THREE.Vector3, drift: THREE.Vector3, big: number) => {
    const p = puffs[nextPuff];
    nextPuff = (nextPuff + 1) % PUFFS;
    p.p.copy(at);
    p.v.set(drift.x * 0.4 + (Math.random() - 0.5) * 0.1, 0.55 + Math.random() * 0.2, drift.z * 0.4 + (Math.random() - 0.5) * 0.1);
    p.age = 0;
    p.life = reduced ? 1.0 : 1.6;
    p.size = (reduced ? 0.09 : 0.12) * big;
  };

  // ---------------------------------------------------------------- cameras
  let mode: CameraMode = 'chase';
  let followed = 0;
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
  let snap = true;
  let safe: SafeArea = { top: 0, bottom: 0, left: 0, right: 0 };
  let pace = 0;
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();

  const placeCamera = (dt: number) => {
    const vw = views[followed];
    if (!vw) return;
    const models = order(followed, vw.models);
    const lead = models[0].root;
    const engine = vw.models[0];
    const dir = new THREE.Vector3(1, 0, 0).applyQuaternion(lead.quaternion);
    if (!sim.trains[followed].engineFront && lead === engine.root) dir.negate();
    const want = new THREE.Vector3(), look = new THREE.Vector3();
    let fov = 42;
    if (mode === 'chase') {
      // Further back and higher the faster it goes, to see more of the line ahead.
      const tr = sim.trains[followed];
      pace += (Math.min(1, tr.v / (4 * sim.unit)) - pace) * (1 - Math.exp(-dt * cam(1.2)));
      const h = container.clientHeight || 1;
      // The engine and two cars; going backwards, the whole of a short train, so the engine still shows.
      const tail = tr.engineFront ? 2 : Math.min(3.2, tr.length);
      const back = 3.8 + 0.8 * pace + (tail - 2) * 0.8, up = 2.9 + 0.4 * pace;
      fov = 56;
      want.copy(lead.position).addScaledVector(dir, -back).add(new THREE.Vector3(0, up, 0));
      want.y = Math.max(want.y, diorama.heightAt(want.x, -want.z) + 1.2);
      const pitch = chasePitch({ back, up, tail, fov, height: h, safe });
      look.copy(want).addScaledVector(dir, Math.cos(pitch) * 5).add(new THREE.Vector3(0, -Math.sin(pitch) * 5, 0));
    } else if (mode === 'cab') {
      engine.cab!.getWorldPosition(want);
      const fwd = new THREE.Vector3(1, 0, 0).applyQuaternion(engine.root.quaternion);
      if (!sim.trains[followed].engineFront) fwd.negate();
      look.copy(want).addScaledVector(fwd, 5).add(new THREE.Vector3(0, -0.45, 0));
      fov = 62;
    } else if (mode === 'window') {
      const coach = vw.models[Math.min(1, vw.models.length - 1)].root;
      const side = new THREE.Vector3(0, 0, 1).applyQuaternion(coach.quaternion);
      // Just outside the window glass, looking out across the countryside.
      want.copy(coach.position).add(new THREE.Vector3(0, 0.52, 0)).addScaledVector(side, 0.32);
      look.copy(want).addScaledVector(side, 3).addScaledVector(dir, 0.6).add(new THREE.Vector3(0, -0.2, 0));
      fov = 58;
    } else {
      want.copy(centre).add(new THREE.Vector3(0, span * 1.55, span * 1.3));
      look.copy(centre).add(new THREE.Vector3(0, 0, -1));
      fov = 40;
    }
    const k = snap || mode === 'cab' || mode === 'window' ? 1 : 1 - Math.exp(-dt * cam(4));
    camPos.lerp(want, k);
    camLook.lerp(look, k);
    if (snap) { camPos.copy(want); camLook.copy(look); snap = false; }
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    // The middle of the picture is the middle of the clear part of the screen, a little to the left.
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    const shift = mode === 'chase' ? Math.round((safe.right - safe.left) / 2 + w * 0.02) : 0;
    if (camera.fov !== fov || camera.view?.offsetX !== shift || camera.view?.fullWidth !== w || camera.view?.fullHeight !== h) {
      camera.fov = fov;
      camera.setViewOffset(w, h, shift, 0, w, h);
      camera.updateProjectionMatrix();
    }
    veil.set(mode === 'chase' ? camera.position : null, lead.position, dt);
    rings.group.visible = mode === 'bird';
  };

  // ---------------------------------------------------------------- bird's eye: rings round the child's train and the star
  const rings = (() => {
    const group = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({ color: '#FFD84D', transparent: true, depthTest: false, fog: false, side: THREE.DoubleSide });
    const edgeMat = new THREE.MeshBasicMaterial({ color: '#23324A', transparent: true, depthTest: false, fog: false, side: THREE.DoubleSide });
    const make = () => {
      const g = new THREE.Group();
      const outer = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.75, 40), edgeMat), inner = new THREE.Mesh(new THREE.RingGeometry(1.32, 1.68, 40), ringMat);
      outer.renderOrder = 8; inner.renderOrder = 9;
      g.add(outer, inner);
      g.rotation.x = -Math.PI / 2;
      group.add(g);
      return g;
    };
    const train = make(), star = make();
    const mark = new THREE.Mesh(new THREE.ShapeGeometry(starShape(1)), ringMat);
    mark.renderOrder = 9;
    star.add(mark);
    star.visible = false;
    group.visible = false;
    scene.add(group);
    return { group, train, star };
  })();

  // ---------------------------------------------------------------- the sky, paler towards the edge of the table
  const sky = (() => {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() } },
      vertexShader: 'varying float vH; void main(){ vH = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 low; varying float vH; void main(){ gl_FragColor = vec4(mix(low, top, smoothstep(0.0, 0.55, vH)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(200, 24, 12), mat);
    dome.position.copy(centre);
    dome.renderOrder = -5;
    dome.frustumCulled = false;
    scene.add(dome);
    return mat.uniforms;
  })();

  // ---------------------------------------------------------------- day and night
  let fixedNight: number | null = null;
  let clock = DAY_SECONDS * 0.15;
  let night = 0;
  // Each time of day: the sky overhead, and at the edge.
  const C = (hex: string) => new THREE.Color(hex);
  const day = [C('#7DD3FC'), C('#BFE6FF')], dusk = [C('#C9A7FF'), C('#FFC2A1')], dark = [C('#2B2F6B'), C('#5B3FA8')];
  const skyNow = new THREE.Color();
  const applyLight = () => {
    // night 0..1; the sun swings low as it gets late.
    const elev = 1 - night;
    const lead = views[followed]?.models[0].root.position;
    if (mode === 'bird' || !lead) shadowsRound(centre, span); else shadowsRound(lead, 12);
    sun.position.copy(sunAt).add(new THREE.Vector3(Math.cos(night * 2) * 20, 8 + elev * 26, 18));
    sun.intensity = 0.12 + 2.3 * Math.pow(elev, 1.3);
    sun.color.set(night > 0.35 && night < 0.75 ? '#FFC2A1' : night >= 0.75 ? '#C9D8FF' : '#FFF1D6');
    hemi.intensity = 0.4 + 0.75 * elev;
    scene.environmentIntensity = 0.08 + 0.37 * elev;
    hemi.color.set(night > 0.7 ? '#C9A7FF' : '#D6EEFF');
    const tone = (out: THREE.Color, i: 0 | 1) => (night < 0.5 ? out.copy(day[i]).lerp(dusk[i], night * 2) : out.copy(dusk[i]).lerp(dark[i], (night - 0.5) * 2));
    tone(sky.top.value, 0);
    tone(sky.low.value, 1);
    skyNow.copy(sky.low.value);
    (scene.background as THREE.Color).copy(skyNow);
    (scene.fog as THREE.Fog).color.copy(skyNow);
    renderer.toneMappingExposure = 0.92 - night * 0.2;
    diorama.setNight(Math.max(0, (night - 0.45) / 0.55));
    const lampK = Math.max(0, (night - 0.45) / 0.55);
    for (const v of views) for (const m of v.models) for (const g of m.glows) g.emissiveIntensity = 0.15 + lampK * 1.8;
  };

  // ---------------------------------------------------------------- per frame
  let dirty = false;
  const frame = (dt: number, now: number, alpha: number) => {
    // Trains, drawn between ticks.
    if (dirty) {
      dirty = false;
      views.forEach((vw, i) => { vw.cur = vehicles(sim.t, sim.trains[i], gap); vw.odo = sim.trains[i].odometer; });
    }
    views.forEach((vw, i) => {
      const models = order(i, vw.models);
      const odo = vw.prevOdo + (vw.odo - vw.prevOdo) * alpha;
      for (let k = 0; k < models.length; k++) {
        const a = vw.prev[k] ?? vw.cur[k], c = vw.cur[k];
        if (!c) continue;
        const m = models[k];
        const pos = toTable(a.x + (c.x - a.x) * alpha, a.y + (c.y - a.y) * alpha, a.z + (c.z - a.z) * alpha);
        m.root.position.copy(pos);
        let h = lerpAngle(a.heading, c.heading, alpha);
        if (m === vw.models[0] && !sim.trains[i].engineFront) h += Math.PI;
        m.root.rotation.y = h;
        const spin = odo / m.wheelRadius;
        for (const w of m.wheels) w.rotation.z = -(odo / ((w.userData.r as number) ?? m.wheelRadius)) * (m === vw.models[0] && !sim.trains[i].engineFront ? -1 : 1);
        const way = m === vw.models[0] && !sim.trains[i].engineFront ? -1 : 1;
        for (const f of m.fans ?? []) f.rotation.y = odo * 6;
        const slide = (vw.doors += ((vw.doorsOpen ? 1 : 0) - vw.doors) * Math.min(1, dt / 0.12 / models.length));
        for (const d of m.doors ?? []) d.position.x = (d.userData.x ??= d.position.x) + slide * 0.09;
        m.rods.forEach((r, j) => {
          r.userData.base ??= r.position.clone();
          const ph = -spin * way + j * Math.PI / 2;
          r.position.set(r.userData.base.x + Math.cos(ph) * 0.05, r.userData.base.y + Math.sin(ph) * 0.05, r.userData.base.z);
        });
      }
      // Steam from the chimney: more puffs when working hard.
      const eng = vw.models[0];
      if (eng.chimney) {
        const v = sim.trains[i].v;
        vw.puffTimer -= dt;
        if (vw.puffTimer <= 0) {
          eng.chimney.getWorldPosition(tmp);
          const back = tmp2.set(-1, 0, 0).applyQuaternion(eng.root.quaternion).multiplyScalar(v);
          emit(tmp, back, v > 0.05 ? 1 : 0.6);
          const rate = v > 0.05 ? 2.5 + v * 5 : 0.8;
          vw.puffTimer = (reduced ? 2 : 1) / rate;
        }
      }
    });
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    for (let i = 0; i < PUFFS; i++) {
      const p = puffs[i];
      if (p.life <= 0) continue;
      p.age += dt;
      if (p.age >= p.life) { p.life = 0; puffMesh.setMatrixAt(i, hidden); continue; }
      p.p.addScaledVector(p.v, dt);
      p.v.multiplyScalar(1 - dt * 0.8);
      const u = p.age / p.life;
      const s = p.size * (u < 0.3 ? 0.5 + u / 0.3 * 0.7 : 1.2 * (1 - (u - 0.3) / 0.7) + 0.0001) * (1 + u);
      puffMesh.setMatrixAt(i, m4.compose(p.p, q, sc.set(s, s, s)));
    }
    puffMesh.instanceMatrix.needsUpdate = true;
    // Day and night.
    if (fixedNight === null) {
      clock = (clock + dt) % DAY_SECONDS;
      // Mostly day, a short dusk, a night, and back.
      const u = clock / DAY_SECONDS;
      night = u < 0.55 ? 0 : u < 0.65 ? (u - 0.55) / 0.1 : u < 0.85 ? 1 : 1 - (u - 0.85) / 0.15;
    } else night = fixedNight;
    applyLight();
    diorama.update(dt, now, sim);
    if (rings.group.visible) {
      const lead = views[followed]?.models[0].root.position;
      if (lead) rings.train.position.set(lead.x, 0.9, lead.z);
      const beat = reduced ? 1 : 1 + Math.sin(now * 4) * 0.12;
      rings.train.scale.setScalar(beat);
      rings.star.scale.setScalar(beat);
    }
    placeCamera(dt);
  };

  const offFrame = stage.onFrame((dt, time) => frame(dt, time, opts.advance(dt)));
  stage.start();

  return {
    stage,
    get diorama() { return diorama; },
    showGoal(id, pop = false) { shown.add(id); diorama.showGoal(id, true, pop); },
    beforeStep() {
      views.forEach((vw, i) => {
        const tr = sim.trains[i];
        vw.prev = vehicles(sim.t, tr, gap);
        vw.prevOdo = tr.odometer;
      });
      dirty = true;
    },
    setCamera(m) { mode = m; snap = true; },
    get camera() { return mode; },
    follow(i) { followed = i; snap = true; },
    setDoors(train, open) { if (views[train]) views[train].doorsOpen = open; },
    setSafeArea(a) { safe = a; },
    setStar(at) { rings.star.visible = !!at; if (at) rings.star.position.copy(toTable(at.x, at.y, 0.9)); },
    setNight(k) { fixedNight = k; },
    get night() { return night; },
    setLoads(train, counts, kind) {
      if (views[train]) showLoads(views[train], counts, kind);
    },
    dispose() { gone = true; offFrame(); veil.dispose(); stage.dispose(); },
  };
}
