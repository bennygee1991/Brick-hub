/**
 * Small pictures of the cars and circuits for cards and pickers. Cars are
 * drawn once with the game's own renderer (no second WebGL context); circuits
 * are drawn as a 2D outline from the track data.
 */
import * as THREE from 'three';
import { modelReady } from '../../../core/models';
import { buildVehicle } from '../art/vehicles';
import { THEME3D } from '../art/trackModel';
import { character } from '../art/characters';
import { stickyVan } from '../art/stickyVan';
import { CAST, type CastId } from '../story/cast';
import { portrait } from '../story/portraits';
import { layoutPoints, sampleCurve, type Layout, type TrackDef } from '../world/tracks';

const cars = new Map<string, string>();
/** Which way to look at it, as a share of its size. */
const CAR_VIEW = [0.72, 0.4, 0.98] as const;

export function carThumb(r: THREE.WebGLRenderer, id: string, c1?: string, c2?: string, bg = '#FFF8EC'): string {
  return shot(r, `${id}|${c1 ?? ''}|${c2 ?? ''}|${bg}`, bg, 240, 150, CAR_VIEW, () => { const car = buildVehicle(id, c1, c2); car.rotation.y = 0.9; return car; });
}
/** Someone from Cup Week, head and shoulders. */
export function castThumb(r: THREE.WebGLRenderer, id: CastId, mood: 'talk' | 'happy' = 'talk'): string {
  return portrait(id, mood) ?? shot(r, `cast|${id}`, CAST[id].bg, 256, 256, null, () => character(id), true);
}
/** A small picture of the Sticky Paws' van. */
export const vanThumb = (r: THREE.WebGLRenderer): string => shot(r, modelReady('turbo', 'car_doughnutvan') ? 'van2' : 'van', '#FFF1A8', 240, 150, CAR_VIEW, () => { const v = stickyVan(); v.rotation.y = 0.9; return v; }, true);

function shot(r: THREE.WebGLRenderer, key: string, bg: string, W: number, H: number, from: readonly [number, number, number] | null, make: () => THREE.Object3D, vivid = false): string {
  const got = cars.get(key); if (got) return got;
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
  // (three.js leaves a render target's colours unconverted: `vivid` pictures convert them, so they match the scene)
  const dim = vivid ? 0.62 : 1;
  const sc = new THREE.Scene(); sc.background = new THREE.Color(bg);
  sc.add(new THREE.HemisphereLight('#FFFFFF', '#CBD5E1', 1.6 * dim * (vivid ? 1.5 : 1)));
  const l = new THREE.DirectionalLight('#FFFFFF', 2.2 * dim); l.position.set(3, 5, 4); sc.add(l);
  const car = make(); sc.add(car);
  const box = new THREE.Box3().setFromObject(car); const c = box.getCenter(new THREE.Vector3()); const s = box.getSize(new THREE.Vector3()).length();
  const cm = new THREE.PerspectiveCamera(30, W / H, 0.1, 50);
  if (from) { cm.position.set(c.x + s * from[0], c.y + s * from[1], c.z + s * from[2]); cm.lookAt(c); }
  else { cm.position.set(1.1, 1.75, 4.1); cm.lookAt(0, 1.36, 0.1); }
  const prev = r.getRenderTarget();
  r.setRenderTarget(rt); r.render(sc, cm); r.setRenderTarget(prev);
  const px = new Uint8Array(W * H * 4);
  r.readRenderTargetPixels(rt, 0, 0, W, H, px);
  rt.dispose();
  if (vivid) for (let i = 0; i < px.length; i++) if (i % 4 !== 3) { const v = px[i] / 255; px[i] = Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d')!; const img = cx.createImageData(W, H);
  for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
  cx.putImageData(img, 0, 0);
  const url = cv.toDataURL('image/png');
  cars.set(key, url);
  return url;
}

/** A circuit's outline on its own ground colour, start line marked. */
export function trackThumb(def: TrackDef, layout: Layout = 'standard', size = 192): HTMLCanvasElement {
  const look = THEME3D[def.theme];
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const c = cv.getContext('2d')!;
  const sm = sampleCurve(layoutPoints(def, layout), true, 4);
  const xs = sm.map((p) => p.x), zs = sm.map((p) => p.z);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const k = (size * 0.78) / Math.max(x1 - x0, z1 - z0);
  const X = (x: number) => size / 2 + (x - (x0 + x1) / 2) * k, Y = (z: number) => size / 2 + (z - (z0 + z1) / 2) * k;
  c.fillStyle = def.theme === 'space' ? '#2B2F6B' : look.ground; c.beginPath(); c.roundRect(0, 0, size, size, size * 0.18); c.fill();
  const path = () => { c.beginPath(); sm.forEach((p, i) => (i ? c.lineTo(X(p.x), Y(p.z)) : c.moveTo(X(p.x), Y(p.z)))); c.closePath(); };
  c.lineJoin = 'round';
  path(); c.lineWidth = size * 0.1; c.strokeStyle = '#FFFFFF'; c.stroke();
  path(); c.lineWidth = size * 0.065; c.strokeStyle = def.theme === 'space' ? '#8B5CF6' : look.road; c.stroke();
  const s0 = sm[0];
  c.save(); c.translate(X(s0.x), Y(s0.z)); c.rotate(Math.atan2(s0.tz, s0.tx) + Math.PI / 2);
  for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#23324A' : '#FFFFFF'; c.fillRect(-size * 0.05 + i * size * 0.025, -size * 0.02, size * 0.025, size * 0.04); }
  c.restore();
  return cv;
}
