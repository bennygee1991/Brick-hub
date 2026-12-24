/**
 * The Train Yard: the child's train on the front siding, spare cars and other
 * engines on the ones behind, Mabel Mole by her hut. Each train or car is one
 * shape, so a full yard is still quick to draw.
 *
 * It only shows and moves things; ui/yard.ts decides what happens. Positions
 * on the screen are handed back so each car can be a real button there.
 */
import * as THREE from 'three';
import { createStage } from '../../../core/engine';
import { cloneModel, named } from '../../../core/models';
import { PAL } from '../../../core/palette';
import { cyl, mat, mergeStatic, put, rbox, sphere } from '../../../hub/toy';
import { PHYSICS, carSpec, trainSpec, type TrainSpec } from '../data/schema';
import { makeBits } from './bits';
import { person, type Person } from './folk';
import { loadTrainArt, standing } from './trainArt';
import { carModel, engineModel, type Dress } from './trainModels';

export interface YardState { spec: TrainSpec; dress: Dress; cars: string[]; /** Kinds of spare car, and how many of each. */ spares: { id: string; n: number }[]; engines: { id: string; spec: TrainSpec; dress: Dress }[] }
export interface Spot { key: string; kind: 'mine' | 'car' | 'spare' | 'engine'; id: string; /** Place in the train, or how many more like it wait behind. */ n: number; x: number; y: number; w: number; h: number }
export interface Room { top: number; bottom: number; left: number; right: number }

const GAP = PHYSICS.carGap + 0.03, LEFT = -4.6;
/** At most this many of one kind of car stand about; the rest are a number on the last. */
const SHOW = 3;

interface Item { key: string; kind: Spot['kind']; id: string; n: number; obj: THREE.Object3D; len: number; at: THREE.Vector3; path: THREE.Vector3[]; look: string }

export function mountYard(container: HTMLElement, opts: { reduced?: boolean; onLayout(spots: Spot[], ghost: { x: number; y: number }): void; onArrive(): void }) {
  const stage = createStage(container, { sky: PAL.sky, ground: PAL.sand, fov: 22, bake: false });
  const { scene, camera, sun } = stage;
  scene.fog = null;
  scene.background = new THREE.Color(PAL.sand);
  sun.position.set(-4, 11, 6);
  sun.shadow.camera.left = -7; sun.shadow.camera.right = 7; sun.shadow.camera.top = 6; sun.shadow.camera.bottom = -6; sun.shadow.camera.updateProjectionMatrix();

  let rows = 4, ROW = 1.12, wide = 7.4;
  const zOf = (row: number) => (row - (rows - 1) / 2) * ROW;
  // ---------------------------------------------------------------- the ground, the sidings and the hut
  let set = new THREE.Group();
  let flag: THREE.Object3D[] = [], mabel: Person | null = null;
  const build = () => {
    scene.remove(set);
    set = new THREE.Group();
    const g = new THREE.Group();
    put(g, rbox(26, 0.1, 18, 0.02, 1), mat(PAL.sand, 0.9), 0, -0.08, 0);
    put(g, rbox(26, 0.12, 6, 0.02, 1), mat(PAL.mint, 0.9), 0, -0.06, zOf(0) - 4.1);
    const rail = mat(PAL.steel, 0.35), wood = mat(PAL.wood, 0.8), bed = mat(PAL.stone, 0.9);
    for (let r = 0; r < rows; r++) {
      const from = LEFT - 0.8 + r * 0.55, z = zOf(r);
      const long = 7.4 - from;
      put(g, rbox(long, 0.03, 0.62, 0.01, 1), bed, from + long / 2, -0.015, z, false);
      for (const s of [-0.15, 0.15]) put(g, rbox(long, 0.05, 0.045, 0.01, 1), rail, from + long / 2, 0.035, z + s, false);
      for (let x = from + 0.15; x < 7.4; x += 0.36) put(g, rbox(0.12, 0.03, 0.5, 0.005, 1), wood, x, 0.01, z, false);
      // The fan of points at the left: each siding leaves the last
      if (r) {
        const a = new THREE.Vector3(from - 0.55, 0.035, zOf(r - 1)), b = new THREE.Vector3(from, 0.035, z), len = a.distanceTo(b) + 0.1, turn = -Math.atan2(b.z - a.z, b.x - a.x);
        for (const s of [-0.15, 0.15]) { const m = put(g, rbox(len, 0.045, 0.045, 0.01, 1), rail, (a.x + b.x) / 2 + Math.sin(turn) * s, 0.033, (a.z + b.z) / 2 + Math.cos(turn) * s, false); m.rotation.y = turn; }
      }
      // A buffer stop at the far end
      put(g, rbox(0.14, 0.3, 0.5, 0.03, 1), mat(PAL.red, 0.5), 7.3, 0.17, z);
    }
    // The gantry crane over the back, and a few trees
    const zb = zOf(0) - 1.15;
    for (const x of [3.1, 6.1]) { put(g, rbox(0.14, 1.5, 0.14, 0.03, 1), mat(PAL.orange, 0.5), x, 0.75, zb); }
    put(g, rbox(3.4, 0.2, 0.2, 0.04, 1), mat(PAL.orange, 0.5), 4.6, 1.55, zb);
    put(g, rbox(0.4, 0.2, 0.3, 0.04, 1), mat(PAL.navy, 0.5), 4.3, 1.4, zb);
    put(g, cyl(0.014, 0.014, 0.6, 6), mat(PAL.ink, 0.5), 4.3, 1.05, zb, false);
    put(g, rbox(0.5, 0.28, 0.34, 0.03, 1), mat(PAL.oak, 0.7), 4.3, 0.66, zb);
    for (const [x, s] of [[-4.7, 1], [-3.7, 0.8], [0.9, 0.9], [7.6, 1.1]] as const) {
      put(g, cyl(0.07 * s, 0.09 * s, 0.4 * s, 8), mat(PAL.wood, 0.8), x, 0.2 * s, zb - 0.5);
      put(g, sphere(0.4 * s, 12, 9), mat(PAL.leaf, 0.8), x, 0.68 * s, zb - 0.5);
    }
    mergeStatic(g, true);
    set.add(g);
    const hut = cloneModel('clickety', 'yard_hut', { lod: false });
    if (hut) { hut.scale.setScalar(1.25); hut.position.set(-1.6, 0, zb - 0.1); hut.traverse((o) => { o.castShadow = false; }); set.add(hut); flag = named(hut, 'flag'); }
    else { put(set, rbox(0.9, 0.7, 0.7, 0.03, 1), mat(PAL.oak, 0.7), -1.6, 0.35, zb - 0.1); const r = put(set, cyl(0.02, 0.75, 0.4, 4), mat(PAL.red, 0.5), -1.6, 0.9, zb - 0.1); r.rotation.y = Math.PI / 4; flag = []; }
    const was = mabel?.root;
    if (was) was.removeFromParent();
    mabel = person('mabel', 0.86);
    mabel.root.position.set(-0.55, 0, zb + 0.25); mabel.root.rotation.y = 0.12;
    set.add(mabel.root);
    scene.add(set);
  };
  build();

  // ---------------------------------------------------------------- engines and cars
  const items = new Map<string, Item>();
  const orange = new THREE.MeshStandardMaterial({ color: PAL.orange, roughness: 0.4, emissive: PAL.orange, emissiveIntensity: 0.4 });
  const ghostMat = new THREE.MeshStandardMaterial({ color: PAL.sky, transparent: true, opacity: 0.55, depthWrite: false });
  let ghost: THREE.Object3D | null = null;
  let state: YardState | null = null, heavy = false, end = new THREE.Vector3(), held: { key: string; at: THREE.Vector3 } | null = null, leaving = 0;
  const steam = makeBits(scene, 30, { opacity: 0.8 });

  const objOf = (kind: Spot['kind'], id: string, st: YardState): { obj: THREE.Object3D; len: number; look: string } => {
    if (kind === 'mine' || kind === 'engine') {
      const e = kind === 'mine' ? { spec: st.spec, dress: st.dress } : st.engines.find((x) => x.id === id)!;
      const look = JSON.stringify([e.spec.id, e.spec.colour, e.dress]);
      const obj = standing({ spec: e.spec }, e.dress) ?? engineModel(e.spec, e.dress).root;
      return { obj, len: e.spec.length, look };
    }
    const c = carSpec(id);
    return { obj: standing({ car: c }) ?? carModel(c).root, len: c.length, look: id };
  };

  const place = (it: Item, to: THREE.Vector3, now: boolean, from?: THREE.Vector3) => {
    if (from) it.at.copy(from);
    if (now || opts.reduced) { it.at.copy(to); it.path = []; return; }
    if (it.at.distanceTo(to) < 0.01) { it.path = []; return; }
    // Onto a new siding: to the open end first, then along the rails
    it.path = Math.abs(it.at.z - to.z) > 0.2 && to.z < it.at.z ? [new THREE.Vector3(Math.max(it.at.x, to.x + 1), 0, to.z), to.clone()] : [to.clone()];
  };

  /** Show this yard. `moved`: the item the child has just moved, so it is that one that slides over. */
  const show = (st: YardState, moved?: string) => {
    state = st;
    const first = !items.size;
    // As few sidings as the cars need (one on a phone), so everything is as big as it can be
    const small = container.clientHeight < 480;
    const spots = (most: number, sidings: number): [string, number, number, number][] | null => {
      const out: [string, number, number, number][] = [];
      let row = 1, sx = LEFT + 0.75;
      for (const { id, n } of st.spares) for (let i = 0; i < Math.min(n, most); i++) {
        const len = carSpec(id).length;
        if (sx + len > 4.4) { row++; sx = LEFT + 0.2 + row * 0.55; }
        if (row > sidings) return null;
        out.push([id, i, sx, row]);
        sx += len + 0.24;
      }
      return out;
    };
    let shown: ReturnType<typeof spots> = null, sidings = 1, most = SHOW;
    for (const n of small ? [1] : [1, 2, 3]) if (!shown) { sidings = n; shown = spots(SHOW, n); }
    for (most = SHOW; !shown && most > 1;) shown = spots(--most, sidings);
    const wantRow = small ? 0.98 : 1.12, wantRows = sidings + 2;
    if (wantRows !== rows || wantRow !== ROW) { rows = wantRows; ROW = wantRow; build(); }
    const long = Math.max(st.spec.length + st.cars.reduce((a, c) => a + carSpec(c).length + GAP, 0) + 2, 1.4 + Math.max(0, ...(shown ?? []).map((q) => q[2] - LEFT)));
    wide = Math.max(small ? 7 : 6.6, Math.min(9.6, long));
    const used = new Set<string>(), old = new Map(items), pool = [...items.values()];
    const claim = (key: string, kind: Spot['kind'], id: string, n: number, x: number, row: number): Item => {
      const same = (i: Item) => i.id === id && (kind === 'car' || kind === 'spare' ? i.kind === 'car' || i.kind === 'spare' : i.kind === 'mine' || i.kind === 'engine') && !used.has(i.key);
      const src = (moved && pool.find((i) => i.key === moved && same(i) && i.kind !== kind)) || pool.find((i) => same(i) && i.key === key) || pool.find((i) => same(i) && i.kind === kind) || pool.find(same);
      if (src) used.add(src.key);
      const fresh = objOf(kind, id, st);
      const at = src ? src.at.clone() : new THREE.Vector3(x + fresh.len / 2 + (first ? 0 : 3), 0, zOf(row));
      const it: Item = { key, kind, id, n, obj: fresh.obj, len: fresh.len, at, path: [], look: fresh.look };
      place(it, new THREE.Vector3(x + fresh.len / 2, 0, zOf(row)), first);
      return it;
    };
    const next: Item[] = [];
    let x = LEFT;
    next.push(claim('mine', 'mine', st.spec.id, 0, x, 0));
    x += st.spec.length + GAP;
    st.cars.forEach((c, i) => { next.push(claim(`car-${i}`, 'car', c, i, x, 0)); x += carSpec(c).length + GAP; });
    end = new THREE.Vector3(x, 0, zOf(0));
    // Spare cars, a few of each kind, then the engines waiting on the last siding
    for (const [id, i, at, row] of shown ?? []) { const n = st.spares.find((q) => q.id === id)!.n; next.push(claim(`spare-${id}-${i}`, 'spare', id, i === Math.min(n, most) - 1 ? n - i - 1 : 0, at, row)); }
    let sx = LEFT + 0.2 + (rows - 1) * 0.55;
    for (const e of st.engines) { next.push(claim(`engine-${e.id}`, 'engine', e.id, 0, sx, rows - 1)); sx += e.spec.length + 0.3; }
    for (const i of old.values()) scene.remove(i.obj);
    items.clear();
    for (const it of next) { it.obj.rotation.y = Math.PI; it.obj.userData.live = true; scene.add(it.obj); it.obj.position.copy(it.at); items.set(it.key, it); }
    paintHeavy();
  };
  const paintHeavy = () => {
    const last = state && state.cars.length ? items.get(`car-${state.cars.length - 1}`) : null;
    for (const it of items.values()) {
      const m = it.obj as THREE.Mesh;
      if (!m.isMesh || it.kind !== 'car') continue;
      m.userData.plain ??= m.material;
      m.material = heavy && it === last ? orange : m.userData.plain;
    }
  };

  // ---------------------------------------------------------------- camera: everything inside the clear part of the screen
  let room: Room = { top: 80, bottom: 150, left: 10, right: 10 };
  const pitch = 40 * Math.PI / 180, centre = new THREE.Vector3(0.2, 0.1, 0);
  let zoom = 1, seen = wide;
  const aim = () => {
    const W = container.clientWidth || 1, H = container.clientHeight || 1;
    const cw = Math.max(100, W - room.left - room.right), ch = Math.max(80, H - room.top - room.bottom);
    // The picture eases out as the train grows
    seen += (wide - seen) * 0.08;
    centre.x = LEFT - 0.35 + seen / 2;
    const deep = ((rows - 1) * ROW + 0.6) * Math.sin(pitch) + 0.75;
    // World units to a pixel
    const u = Math.max(seen / cw, deep / ch) / zoom;
    const dist = u * H / 2 / Math.tan(camera.fov * Math.PI / 360);
    const up = new THREE.Vector3(0, Math.cos(pitch), -Math.sin(pitch));
    const to = centre.clone().addScaledVector(up, ((room.top - room.bottom) / 2) * u).add(new THREE.Vector3((room.right - room.left) / 2 * u, 0, 0));
    camera.position.set(to.x, to.y + Math.sin(pitch) * dist, to.z + Math.cos(pitch) * dist);
    camera.lookAt(to);
    camera.updateMatrixWorld();
  };
  const v = new THREE.Vector3();
  const onScreen = (x: number, y: number, z: number) => { v.set(x, y, z).project(camera); return { x: (v.x + 1) / 2 * container.clientWidth, y: (1 - v.y) / 2 * container.clientHeight }; };
  const layout = () => {
    const spots: Spot[] = [];
    for (const it of items.values()) {
      const a = onScreen(it.at.x - it.len / 2, 0.62, it.at.z), b = onScreen(it.at.x + it.len / 2, 0, it.at.z + 0.2);
      spots.push({ key: it.key, kind: it.kind, id: it.id, n: it.n, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: b.x - a.x, h: b.y - a.y });
    }
    opts.onLayout(spots, onScreen(end.x + 0.4, 0.3, end.z));
  };

  let t = 0, sent = 0;
  stage.onFrame((dt) => {
    t += dt;
    for (const it of items.values()) {
      if (held?.key === it.key) { it.at.lerp(held.at, Math.min(1, dt * 18)); it.path = []; it.obj.position.set(it.at.x, 0.16, it.at.z); continue; }
      if (it.path.length) {
        const to = it.path[0], d = it.at.distanceTo(to), step = dt * Math.max(2.4, d * 5);
        if (d <= step) {
          it.at.copy(to); it.path.shift();
          if (!it.path.length && it.kind === 'car') { opts.onArrive(); steam.add({ at: it.at.clone().add(new THREE.Vector3(-it.len / 2, 0.25, 0.25)), v: new THREE.Vector3(0, 0.4, 0), size: 0.14, life: 0.9 }); }
        } else it.at.addScaledVector(to.clone().sub(it.at).normalize(), step);
      }
      if (leaving && (it.kind === 'mine' || it.kind === 'car')) it.at.x -= dt * Math.min(6, (leaving += dt * 2.6));
      it.obj.position.copy(it.at);
    }
    sent -= dt;
    if (sent <= 0) {
      sent = leaving ? 0.12 : 0.9;
      const e = items.get('mine');
      if (e) steam.add({ at: new THREE.Vector3(e.at.x - e.len * 0.32, 0.72, e.at.z), v: new THREE.Vector3(0.1, 0.45, 0), size: 0.12, life: 1.5 });
    }
    orange.emissiveIntensity = opts.reduced ? 0.4 : 0.35 + Math.sin(t * 5) * 0.25;
    steam.update(dt);
    mabel?.update(dt);
    for (const f of flag) f.rotation.y = Math.sin(t * 3) * 0.25;
    aim(); layout();
  });
  let gone = false;
  void loadTrainArt().then(() => { if (gone) return; build(); if (state) { const s = state; for (const i of items.values()) scene.remove(i.obj); items.clear(); show(s); } });
  stage.start();

  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v2 = new THREE.Vector2();
  const ground = (px: number, py: number) => {
    const r = stage.renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(v2.set((px - r.left) / r.width * 2 - 1, -((py - r.top) / r.height) * 2 + 1), camera);
    return ray.ray.intersectPlane(plane, new THREE.Vector3()) ?? new THREE.Vector3();
  };

  return {
    stage, show,
    setRoom(r: Room) { room = r; },
    setHeavy(on: boolean) { heavy = on; paintHeavy(); },
    mabel: (name: string, seconds?: number) => mabel?.act(name, seconds),
    /** Pick up a car and carry it under the finger. Its shadow shows where it will couple on. */
    hold(key: string | null, px = 0, py = 0) {
      if (!key) { held = null; if (ghost) { scene.remove(ghost); ghost = null; } return; }
      const it = items.get(key);
      if (!it) return;
      const at = ground(px, py); at.y = 0;
      held = { key, at };
      if (it.kind === 'spare' && !ghost) {
        ghost = it.obj.clone();
        ghost.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = ghostMat; });
        ghost.rotation.y = Math.PI; ghost.position.set(end.x + it.len / 2, 0, end.z);
        scene.add(ghost);
      }
    },
    /** Which siding is this point over (0 is the child's train), and where along the train. */
    where(px: number, py: number) {
      const p = ground(px, py);
      const place = [...items.values()].filter((i) => i.kind === 'car' && i.key !== held?.key).sort((a, b) => a.n - b.n).filter((i) => i.at.x < p.x).length;
      return { train: p.z < zOf(0) + ROW * 0.55, place };
    },
    leave() { leaving = leaving || 0.4; },
    zoom(k: number) { zoom = Math.max(1, Math.min(1.6, k)); },
    get zoomed() { return zoom; },
    dispose() { gone = true; stage.dispose(); },
  };
}
export const engineName = (id: string) => trainSpec(id).name;
