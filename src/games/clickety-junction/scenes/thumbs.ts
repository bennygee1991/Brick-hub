/** Small pictures of an engine or a car, drawn once with a scene's own renderer (never a second one). */
import * as THREE from 'three';
import { PAL } from '../../../core/palette';
import { carSpec, type TrainSpec } from '../data/schema';
import { artReady, loadGeo } from './trainArt';
import { carModel, engineModel, type Dress } from './trainModels';

const SRGB = Uint8Array.from({ length: 256 }, (_, i) => { const c = i / 255; return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)); });
const made = new Map<string, string>();
export function thumb(renderer: THREE.WebGLRenderer, what: { spec?: TrainSpec; dress?: Dress; car?: string }): string {
  const key = JSON.stringify([artReady(), what.spec?.id, what.spec?.colour, what.dress, what.car]);
  const got = made.get(key);
  if (got) return got;
  const W = 240, H = 150;
  const m = what.spec ? engineModel(what.spec, what.dress) : carModel(carSpec(what.car!));
  if (m.load) { m.load.count = 5; const g = m.art && loadGeo('crates'); if (g) m.load.geometry = g; }
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
  const sc = new THREE.Scene(); sc.background = new THREE.Color(PAL.sky);
  sc.add(new THREE.HemisphereLight(PAL.white, PAL.cream, 1.9));
  const l = new THREE.DirectionalLight(PAL.white, 2.2); l.position.set(3, 5, 4); sc.add(l);
  sc.add(m.root);
  const box = new THREE.Box3().setFromObject(m.root), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()).length();
  const cm = new THREE.PerspectiveCamera(30, W / H, 0.05, 50);
  cm.position.set(c.x + s * 0.55, c.y + s * 0.42, c.z + s * 1.25); cm.lookAt(c);
  const was = renderer.getRenderTarget();
  renderer.setRenderTarget(rt); renderer.render(sc, cm); renderer.setRenderTarget(was);
  const px = new Uint8Array(W * H * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
  rt.dispose();
  // Drawn in linear light: brighten it for the screen
  for (let i = 0; i < px.length; i++) if (i % 4 !== 3) px[i] = SRGB[px[i]];
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d')!, img = cx.createImageData(W, H);
  for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
  cx.putImageData(img, 0, 0);
  const url = cv.toDataURL('image/png');
  made.set(key, url);
  return url;
}
