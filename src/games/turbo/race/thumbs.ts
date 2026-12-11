/**
 * Small pictures of the cars and circuits for cards and pickers. Cars are
 * drawn once with the game's own renderer (no second WebGL context); circuits
 * are drawn as a 2D outline from the track data.
 */
import * as THREE from 'three';
import { buildVehicle } from '../art/vehicles';
import { THEME3D } from '../art/trackModel';
import { layoutPoints, sampleCurve, type Layout, type TrackDef } from '../world/tracks';

const cars = new Map<string, string>();

export function carThumb(r: THREE.WebGLRenderer, id: string, c1?: string, c2?: string, bg = '#FFE7F1'): string {
  const key = `${id}|${c1 ?? ''}|${c2 ?? ''}|${bg}`;
  const got = cars.get(key); if (got) return got;
  const W = 240, H = 150;
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
  const sc = new THREE.Scene(); sc.background = new THREE.Color(bg);
  sc.add(new THREE.HemisphereLight('#FFFFFF', '#B0A0C0', 1.6));
  const l = new THREE.DirectionalLight('#FFFFFF', 2.2); l.position.set(3, 5, 4); sc.add(l);
  const car = buildVehicle(id, c1, c2); car.rotation.y = 0.9; sc.add(car);
  const box = new THREE.Box3().setFromObject(car); const c = box.getCenter(new THREE.Vector3()); const s = box.getSize(new THREE.Vector3()).length();
  const cm = new THREE.PerspectiveCamera(30, W / H, 0.1, 50);
  cm.position.set(c.x + s * 0.72, c.y + s * 0.4, c.z + s * 0.98); cm.lookAt(c);
  const prev = r.getRenderTarget();
  r.setRenderTarget(rt); r.render(sc, cm); r.setRenderTarget(prev);
  const px = new Uint8Array(W * H * 4);
  r.readRenderTargetPixels(rt, 0, 0, W, H, px);
  rt.dispose();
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
  c.fillStyle = def.theme === 'space' ? '#141A3A' : look.ground; c.beginPath(); c.roundRect(0, 0, size, size, size * 0.18); c.fill();
  const path = () => { c.beginPath(); sm.forEach((p, i) => (i ? c.lineTo(X(p.x), Y(p.z)) : c.moveTo(X(p.x), Y(p.z)))); c.closePath(); };
  c.lineJoin = 'round';
  path(); c.lineWidth = size * 0.1; c.strokeStyle = '#FFFFFF'; c.stroke();
  path(); c.lineWidth = size * 0.065; c.strokeStyle = def.theme === 'space' ? '#B067FF' : look.road; c.stroke();
  const s0 = sm[0];
  c.save(); c.translate(X(s0.x), Y(s0.z)); c.rotate(Math.atan2(s0.tz, s0.tx) + Math.PI / 2);
  for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#1F2430' : '#FFFFFF'; c.fillRect(-size * 0.05 + i * size * 0.025, -size * 0.02, size * 0.025, size * 0.04); }
  c.restore();
  return cv;
}
