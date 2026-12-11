/**
 * Turbo Town style board (development only): scenes built from the art kit so
 * the look can be agreed before the game is rebuilt. Open
 * /turbo-style.html?shot=grid|town|lineup&weather=sun|rain|fog|evening
 */
import * as THREE from 'three';
import { createStage } from '../../../core/engine';
import { buildCar } from '../carModel';
import { defaultCar, type CarConfig } from '../car';
import { VEHICLES, buildVehicle } from './vehicles';
import { THEME3D, buildTrack, trackById } from './trackModel';
import { atFraction } from '../world/tracks';
import { TT, buildKart, building, bunting, cloud, grandstand, helmet, hill, lampPost, lollipopTree, podium, racer, rain, startGantry, straight, trafficCone, tyreStack } from './kit';

const q = new URLSearchParams(location.search);
const shot = q.get('shot') ?? 'grid';
const weather = q.get('weather') ?? 'sun';
const root = document.getElementById('app')!;

const SKY: Record<string, string> = { sun: TT.sky, rain: '#8FA3BD', fog: '#C9D6E2', evening: '#F29A6B' };
const trackDef = shot === 'track' ? trackById(q.get('id') ?? 'sunny') : null;
const stage = createStage(root, { sky: trackDef ? THEME3D[trackDef.theme].sky : shot === 'lineup' || shot === 'car' ? '#FFE7F1' : SKY[weather] ?? TT.sky, fov: 42 });
const { scene, camera, sun } = stage;
const wet = weather === 'rain';

// Light and air for each weather
if (weather === 'rain') { sun.intensity *= 0.45; scene.environmentIntensity = 0.7; }
if (weather === 'fog') { scene.fog = new THREE.Fog('#C9D6E2', 10, 46); sun.intensity *= 0.6; }
if (weather === 'evening') { sun.color.set('#FFB27A'); sun.intensity *= 0.55; scene.environmentIntensity = 0.3; }

const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: wet ? '#5DB24E' : TT.grass, roughness: 0.95 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number, ry = 0): T { o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); return o; }
function scenery(spread = 1) {
  for (const [x, z, r, c] of [[-40, -70, 26, '#5CC94F'], [10, -80, 30, '#4DB548'], [50, -60, 22, '#7ADB5E'], [-70, -30, 20, '#7ADB5E']] as const) at(hill(r, c), x * spread, 0, z, 0);
  if (weather === 'sun' || weather === 'evening') for (const [x, y, z, s] of [[-24, 18, -55, 1.3], [14, 22, -60, 1.6], [40, 16, -45, 1.1], [-50, 20, -40, 1]] as const) at(cloud(), x, y, z).scale.setScalar(s);
}
const look = (from: [number, number, number], to: [number, number, number]) => { camera.position.set(...from); camera.lookAt(...to); };

const kartDriver = (n: number, animal: Parameters<typeof racer>[0], suit: string, hc: string, st: string) => racer(animal, suit, hc, st, n);
function car(cfg: Partial<CarConfig>, animal: Parameters<typeof racer>[0], colour: string, hc: string, st: string, number: number) {
  const m = buildCar({ ...defaultCar(cfg.colour), ...cfg }, { animal, colour });
  m.driver.add(helmet(hc, st, number));
  m.update(0, 0, 0, false, 0);
  return m.group;
}
const headlights = (o: THREE.Object3D) => { const l = new THREE.SpotLight('#FFF1C9', 30, 20, 0.5, 0.6, 1.4); l.position.set(0, 0.8, 1.6); l.target.position.set(0, 0, 8); o.add(l, l.target); };

let rainFx: ReturnType<typeof rain> | null = null;

if (shot === 'grid') {
  at(straight(70, 12, wet), 0, 0, -10);
  at(startGantry(12, weather === 'evening' ? 5 : 3, false), 0, 0, 5);
  const kart = at(buildKart({ colour: TT.red, colour2: TT.yellow, number: 1, driver: kartDriver(1, 'fox', TT.orange, TT.red, TT.yellow) }), -2.6, 0, 2.2);
  const f1 = at(car({ colour: TT.blue, body: 'formula', pattern: 'stripes', colour2: '#FFFFFF', spoiler: 'wing', sticker: 'bolt', number: 7 }, 'panda', TT.teal, TT.blue, '#FFFFFF', 7), 2.6, 0, -1.6);
  const bug = at(car({ colour: TT.lime, body: 'buggy', pattern: 'twotone', colour2: TT.purple, wheels: 'mud', sticker: 'star', number: 3 }, 'frog', TT.purple, TT.lime, TT.purple, 3), -2.6, 0, -5.4);
  if (weather === 'evening') [kart, f1, bug].forEach(headlights);
  at(grandstand(22), -12.5, 0, -6, Math.PI / 2);
  scene.add(bunting(new THREE.Vector3(-7, 5.6, 5), new THREE.Vector3(-12, 5, -4)));
  for (const z of [-2, -6, -10, -14]) at(tyreStack(), 8.2, 0, z);
  for (const z of [10, 13]) at(trafficCone(), 7.6, 0, z);
  for (const [x, z, c] of [[12, -4, TT.grassDark], [15, -12, '#8ED957'], [11, -20, TT.grassDark], [-20, 8, '#8ED957'], [16, 6, TT.grassDark]] as const) at(lollipopTree(c), x, 0, z);
  if (weather === 'evening') for (const z of [-4, -16]) at(lampPost(true), 7.4, 0, z);
  scenery();
  look([9.5, 3.6, 13.5], [-0.6, 1.4, -1.5]);
} else if (shot === 'town') {
  const road = new THREE.MeshStandardMaterial({ color: TT.road, roughness: 0.9 });
  for (const [w, d, x, z] of [[80, 9, 0, 0], [9, 80, 0, 0]] as const) { const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), road); r.rotation.x = -Math.PI / 2; r.position.set(x, 0.01, z); r.receiveShadow = true; scene.add(r); }
  for (let x = -38; x < 38; x += 4) if (Math.abs(x) > 6) { const d = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.25), new THREE.MeshStandardMaterial({ color: '#FFFFFF' })); d.rotation.x = -Math.PI / 2; d.position.set(x, 0.02, 0); scene.add(d); }
  const pave = new THREE.MeshStandardMaterial({ color: '#F4E7CF', roughness: 0.8 });
  for (const [x, z] of [[-13, -13], [13, -13], [-13, 13], [13, 13]] as const) { const p = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), pave); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.015, z); p.receiveShadow = true; scene.add(p); }
  at(building({ w: 12, h: 6, d: 8, colour: TT.purple, roof: TT.yellow, glass: true, sign: { pic: 'car', word: 'SHOWROOM', bg: TT.pink } }), -13, 0, -15);
  at(building({ w: 10, h: 5.5, d: 8, colour: TT.blue, roof: TT.red, door: 'roller', sign: { pic: 'wrench', word: 'GARAGE', bg: TT.orange } }), 13, 0, -15);
  at(building({ w: 9, h: 7.5, d: 7, colour: TT.yellow, roof: TT.teal, door: 'arch', sign: { pic: 'flag', word: 'PIT LANE', bg: TT.red } }), 17, 0, 9, -Math.PI / 2);
  at(building({ w: 8, h: 5, d: 7, colour: '#FF9E6B', roof: TT.lime, door: 'arch', sign: { pic: 'cup', word: 'CUPS', bg: TT.blue } }), -17, 0, 9, Math.PI / 2);
  at(podium(2.4), -9, 0, -7.4);
  at(car({ colour: TT.pink, body: 'racer', pattern: 'flames', colour2: TT.yellow, spoiler: 'big', sticker: 'heart', number: 9 }, 'unicorn', TT.pink, TT.pink, TT.yellow, 9), -9, 0.38, -7.4, 0.7);
  at(buildKart({ colour: TT.red, colour2: TT.yellow, number: 1, driver: kartDriver(1, 'fox', TT.orange, TT.red, TT.yellow) }), 1.8, 0, 6, Math.PI);
  at(car({ colour: TT.teal, body: 'bubble', pattern: 'spots', colour2: '#FFFFFF', number: 4 }, 'penguin', TT.blue, TT.teal, '#FFFFFF', 4), -2, 0, -9, 0);
  for (const [x, z] of [[-5.6, -5.6], [5.6, -5.6], [5.6, 5.6], [-5.6, 5.6]] as const) at(lampPost(false), x, 0, z);
  for (const [x, z, c] of [[-22, -6, TT.grassDark], [22, -6, '#8ED957'], [-6, -24, '#8ED957'], [6, -26, TT.grassDark], [24, 6, TT.grassDark], [-24, 24, '#8ED957']] as const) at(lollipopTree(c), x, 0, z);
  scene.add(bunting(new THREE.Vector3(-5.6, 4, -5.6), new THREE.Vector3(5.6, 4, -5.6)));
  scenery(1.4);
  look([0, 17, 30], [0, 1.5, -6]);
} else if (shot === 'lineup') {
  scene.background = new THREE.Color('#FFE7F1');
  ground.material = new THREE.MeshStandardMaterial({ color: '#FFF2F7', roughness: 0.6 });
  const kart = buildKart({ colour: TT.red, colour2: TT.yellow, number: 1, driver: kartDriver(1, 'fox', TT.orange, TT.red, TT.yellow) });
  const f1 = car({ colour: TT.blue, body: 'formula', pattern: 'stripes', colour2: '#FFFFFF', spoiler: 'wing', sticker: 'bolt', number: 7 }, 'panda', TT.teal, TT.blue, '#FFFFFF', 7);
  const bug = car({ colour: TT.lime, body: 'buggy', pattern: 'twotone', colour2: TT.purple, wheels: 'mud', sticker: 'star', number: 3 }, 'frog', TT.purple, TT.lime, TT.purple, 3);
  for (const [o, x, c] of [[kart, -5.2, TT.orange], [f1, 0, TT.blue], [bug, 5.2, TT.purple]] as const) { at(podium(2.2, c), x, 0, 0); at(o, x, 0.38, 0, 0.75); }
  look([0, 4.6, 12.5], [0, 1, 0]);
}

else if (shot === 'car') {
  scene.background = new THREE.Color('#FFE7F1'); scene.fog = null;
  ground.material = new THREE.MeshStandardMaterial({ color: '#FFF2F7', roughness: 0.6 });
  const id = q.get('id') ?? 'zoomer';
  const v = buildVehicle(id);
  at(podium(2.3, VEHICLES.find((x) => x.id === id)?.colours[0] ?? TT.purple), 0, 0, 0);
  at(v, 0, 0.38, 0, 1.45);
  const box = new THREE.Box3().setFromObject(v); const h = box.max.y - box.min.y;
  look([3.3, 1.4 + h * 0.75, 4.6], [0, 0.35 + h * 0.5, 0]);
} else if (shot === 'track' && trackDef) {
  ground.visible = false;
  const night = trackDef.theme === 'city' || trackDef.theme === 'volcano';
  const space = trackDef.theme === 'space';
  scene.fog = space ? null : new THREE.Fog(THEME3D[trackDef.theme].sky, 260, 900);
  camera.far = 2000; camera.near = 0.5; camera.updateProjectionMatrix();
  if (night || space) { sun.intensity *= space ? 0.8 : 0.45; scene.environmentIntensity = space ? 0.5 : 0.35; }
  if (trackDef.theme === 'snow') scene.environmentIntensity = 0.6;
  sun.shadow.camera.left = -90; sun.shadow.camera.right = 90; sun.shadow.camera.top = 90; sun.shadow.camera.bottom = -90; sun.shadow.camera.far = 400;
  const built = buildTrack(trackDef, (q.get('layout') as 'short' | 'standard' | 'long') ?? 'standard');
  scene.add(built.group);
  const ids = ['zoomer', 'pocketgp', 'vroom', 'dustdevil', 'rallyroo', 'pebble', 'rumblerod', 'cometjet'];
  built.grid.forEach((gp, i) => { const v = buildVehicle(ids[i]); v.position.copy(gp.pos); v.rotation.y = gp.heading; scene.add(v); });
  const cam = q.get('cam') ?? 'start';
  const sm = built.samples, T = built.total, w = trackDef.width;
  if (cam === 'hero') {
    const xs = sm.map((p) => p.x), zs = sm.map((p) => p.z);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const s0 = sm[0]; const ox = s0.x - cx, oz = s0.z - cz; const ol = Math.hypot(ox, oz) || 1;
    const spaceUp = space ? 30 : 0;
    camera.position.set(s0.x + (ox / ol) * 75 + s0.tx * -55, 48 + spaceUp, s0.z + (oz / ol) * 75 + s0.tz * -55);
    camera.lookAt(cx * 0.55 + s0.x * 0.45, space ? 12 : 0, cz * 0.55 + s0.z * 0.45);
    camera.fov = 50; camera.updateProjectionMatrix();
    sun.position.set(s0.x + 60, 120, s0.z + 80); sun.target.position.set(s0.x, 0, s0.z); scene.add(sun.target);
    sun.shadow.camera.left = -140; sun.shadow.camera.right = 140; sun.shadow.camera.top = 140; sun.shadow.camera.bottom = -140; sun.shadow.mapSize.set(4096, 4096);
  } else if (cam === 'start') {
    const a = atFraction(sm, -46 / T, T), b = atFraction(sm, 6 / T, T);
    const side = Number(q.get('side') ?? -1);
    camera.position.set(a.x - a.tz * side * w * 0.95, a.h + 8.5, a.z + a.tx * side * w * 0.95);
    camera.lookAt(b.x, b.h + 1.5, b.z);
    sun.position.set(a.x + 40, 80, a.z + 30); sun.target.position.set(a.x, 0, a.z); scene.add(sun.target);
  } else {
    const xs = sm.map((p) => p.x), zs = sm.map((p) => p.z);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
    camera.position.set(cx + span * 0.1, span * 0.75, cz + span * 0.95);
    camera.lookAt(cx, 0, cz + span * 0.05);
    sun.position.set(cx + 60, 140, cz + 80); sun.target.position.set(cx, 0, cz); scene.add(sun.target);
    sun.shadow.camera.left = -span; sun.shadow.camera.right = span; sun.shadow.camera.top = span; sun.shadow.camera.bottom = -span; sun.shadow.mapSize.set(4096, 4096);
  }
  if (night) { const hemi = new THREE.HemisphereLight('#6A7BD8', '#2A2030', 0.9); scene.add(hemi); }
} else if (shot === 'garage') {
  at(straight(40, 30, false), 0, 0, -6);
  VEHICLES.forEach((v, i) => { const row = Math.floor(i / 5), col = i % 5; at(buildVehicle(v.id), (col - 2) * 3.6, 0, -row * 4.2, 0.35); });
  scenery();
  look([0, 7.5, 12], [0, 0.4, -2.6]);
}
if (wet) { rainFx = rain(60); scene.add(rainFx.obj); stage.onFrame((dt) => rainFx!.update(dt)); }
if (weather === 'evening') scene.background = new THREE.Color('#F29A6B');
stage.start();
(window as unknown as { __ready: boolean }).__ready = true;
