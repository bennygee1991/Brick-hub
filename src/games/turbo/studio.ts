/**
 * The garage showroom: a bright round studio with a turntable, built far
 * away from the island so nothing else is in the picture, and a little
 * second renderer that draws car pictures for the garage cards.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mat, put } from '../../hub/toy';
import type { CarConfig } from './car';
import { buildCar, type CarModel } from './carModel';
import type { Driver } from './models';

export const STUDIO = { x: 600, z: 600 };

export interface Studio {
  group: THREE.Group;
  turntable: THREE.Group;
  car: CarModel | null;
  setCar(cfg: CarConfig, driver: Driver): void;
  dispose(): void;
}

function gradientDome(r: number, top: string, bottom: string): THREE.Mesh {
  const geo = new THREE.SphereGeometry(r, 40, 24);
  const a = new THREE.Color(top), b = new THREE.Color(bottom);
  const col: number[] = [];
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = THREE.MathUtils.clamp((pos.getY(i) / r + 0.15) / 0.9, 0, 1);
    const c = b.clone().lerp(a, t);
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
}

export function createStudio(scene: THREE.Scene): Studio {
  const group = new THREE.Group();
  group.position.set(STUDIO.x, 0, STUDIO.z);
  group.add(gradientDome(16, '#BFE3FF', '#FFF4E4'));
  const floor = put(group, new THREE.CircleGeometry(16, 48), mat('#F6EEE2', 0.8), 0, 0, 0, false);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  // Turntable: a white disc with a blue ring and a soft rim of lights
  const turntable = new THREE.Group();
  group.add(turntable);
  const disc = put(turntable, new THREE.CylinderGeometry(3.1, 3.2, 0.08, 64), mat('#FFFFFF', 0.35), 0, 0.04, 0, false);
  disc.receiveShadow = true;
  const ring = put(turntable, new THREE.TorusGeometry(3.15, 0.06, 8, 64), mat('#3A86FF', 0.3), 0, 0.08, 0, false);
  ring.rotation.x = Math.PI / 2;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    put(turntable, new THREE.SphereGeometry(0.06, 8, 6), mat('#FFF3B0', 0.2, '#FFD84D'), Math.cos(a) * 2.85, 0.09, Math.sin(a) * 2.85, false);
  }
  // Bunting arc behind, in toy colours
  const flags = ['#E8443A', '#FFC93C', '#8AC926', '#3A86FF', '#8B5CF6', '#F2729B'];
  for (let i = 0; i < 18; i++) {
    const a = Math.PI * 0.15 + (i / 17) * Math.PI * 0.7;
    const f = put(group, new THREE.ConeGeometry(0.35, 0.7, 3), mat(flags[i % flags.length], 0.5), Math.cos(a) * 11, 6.2 - Math.sin((i / 17) * Math.PI) * 0.9, -Math.sin(a) * 11, false);
    f.rotation.set(Math.PI, 0, 0);
  }
  scene.add(group);

  const st: Studio = {
    group, turntable, car: null,
    setCar(cfg, driver) {
      if (st.car) turntable.remove(st.car.group);
      st.car = buildCar(cfg, driver);
      st.car.group.position.y = 0.08;
      turntable.add(st.car.group);
    },
    dispose() { scene.remove(group); },
  };
  return st;
}

// ---------------------------------------------------------------- car pictures for the cards

let thumbR: THREE.WebGLRenderer | null = null;
let thumbScene: THREE.Scene | null = null;
let thumbCam: THREE.PerspectiveCamera | null = null;
const thumbCache = new Map<string, string>();
const W = 240, H = 170;

function thumbSetup() {
  if (thumbR) return;
  thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  thumbR.setPixelRatio(1);
  thumbR.setSize(W, H, false);
  thumbR.outputColorSpace = THREE.SRGBColorSpace;
  thumbR.toneMapping = THREE.NeutralToneMapping;
  thumbR.toneMappingExposure = 0.95;
  thumbScene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(thumbR);
  thumbScene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  thumbScene.environmentIntensity = 0.5;
  thumbScene.add(new THREE.HemisphereLight('#E4F3FF', '#F2D7B0', 1.3));
  const sun = new THREE.DirectionalLight('#FFF1D6', 2.2); sun.position.set(4, 8, 6); thumbScene.add(sun);
  thumbCam = new THREE.PerspectiveCamera(30, W / H, 0.1, 50);
}

export type ThumbView = 'front' | 'rear' | 'wheel' | 'top' | 'side';

/** A picture of the car as a data URL (cached by its parts). */
export function carThumb(cfg: CarConfig, driver: Driver, view: ThumbView = 'front'): string {
  const key = JSON.stringify([cfg, driver, view]);
  const hit = thumbCache.get(key);
  if (hit) return hit;
  thumbSetup();
  const car = buildCar(cfg, driver);
  car.update(0, 0, 0, false, 0.4);
  const box = new THREE.Box3().setFromObject(car.group);
  const c = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3()).length();
  const cam = thumbCam!;
  if (view === 'front') cam.position.set(c.x + size * 0.95, c.y + size * 0.5, c.z + size * 1.25);
  else if (view === 'rear') cam.position.set(c.x - size * 0.95, c.y + size * 0.55, c.z - size * 1.2);
  else if (view === 'side') cam.position.set(c.x + size * 1.45, c.y + size * 0.32, c.z + size * 0.35);
  else if (view === 'top') cam.position.set(c.x + size * 0.3, c.y + size * 1.6, c.z + size * 0.8);
  else cam.position.set(c.x + size * 0.75, c.y + 0.1, c.z + size * 0.45);
  const look = view === 'wheel' ? new THREE.Vector3(car.wheels[1].parent!.position.x, car.wheels[1].parent!.position.y, car.wheels[1].parent!.position.z) : c;
  if (view === 'wheel') { cam.position.copy(look).add(new THREE.Vector3(2.2, 0.35, 0.9)); }
  cam.lookAt(look);
  thumbScene!.add(car.group);
  thumbR!.render(thumbScene!, cam);
  const url = thumbR!.domElement.toDataURL('image/png');
  thumbScene!.remove(car.group);
  thumbCache.set(key, url);
  if (thumbCache.size > 120) thumbCache.delete(thumbCache.keys().next().value!);
  return url;
}

export function disposeThumbs(): void {
  if (!thumbR) return;
  thumbR.dispose();
  thumbR.forceContextLoss();
  thumbR = null; thumbScene = null; thumbCam = null;
}
