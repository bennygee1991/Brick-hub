/** The camera, and turning fingers, the mouse and keys into blocks. */
import * as THREE from 'three';
import { pickRay } from '../../core/bake';
import { cam as calmCam } from '../../core/calm';
import { input } from '../../core/input';
import { act, setBlock, setTool, undo } from './acts';
import type { Session } from './session';
import { B, get, H, idx, inside, PALETTE, solidAt, W } from './world';

/** `drift`: how far the camera has wandered, behind the Quarry gate. */
export function placeCamera(s: Session, dt: number, drift = 0): void {
  const cam = s.stage.camera;
  const tan = Math.tan((cam.fov * Math.PI) / 360);
  const dist = Math.max(12.5 / (tan * cam.aspect), 8 / tan);
  const hw = tan * dist * cam.aspect, hh = tan * dist;
  const tx = THREE.MathUtils.clamp(s.p.x + drift, Math.min(W / 2, hw - 0.5), Math.max(W / 2, W - hw + 0.5));
  const ty = THREE.MathUtils.clamp(s.p.y + 1.4, hh - 2.6, H - hh + 4);
  const k = dt ? Math.min(1, dt * calmCam(4)) : 1;
  s.cam.x += (tx - s.cam.x) * k; s.cam.y += (ty - s.cam.y) * k;
  const sx = s.shake > 0 ? (Math.random() - 0.5) * s.shake : 0, sy = s.shake > 0 ? (Math.random() - 0.5) * s.shake : 0;
  cam.position.set(s.cam.x + sx, s.cam.y + 1.6 + sy, dist);
  cam.lookAt(s.cam.x + sx, s.cam.y + sy, 0);
  const sun = s.stage.sun;
  sun.position.set(s.cam.x + 8, s.cam.y + 16, 14);
  sun.target.position.set(s.cam.x, s.cam.y, 0);
  sun.target.updateMatrixWorld();
}

/** The block in front of the child, for keys and buttons. */
export function frontCell(s: Session, forPlace: boolean): [number, number] {
  const fx = Math.floor(s.p.x + s.p.facing * 0.9), feet = Math.floor(s.p.y + 0.1);
  if (input.move.y < -0.4) return Math.abs(input.move.x) > 0.4 ? [fx, feet - 1] : [Math.floor(s.p.x), feet - 1];
  if (input.move.y > 0.4) return [fx, feet + 2];
  if (forPlace) return get(s.world, fx, feet) === B.Air || get(s.world, fx, feet) === B.Water ? [fx, feet] : [fx, feet + 1];
  return solidAt(s.world, fx, feet + 1) || get(s.world, fx, feet + 1) === B.Tnt ? [fx, feet + 1] : [fx, feet];
}

const ray = pickRay();
const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.49);
const hitV = new THREE.Vector3(), ndc = new THREE.Vector2();

export function cellAtPointer(s: Session, clientX: number, clientY: number): [number, number] | null {
  const r = s.stage.renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1), s.stage.camera);
  if (!ray.ray.intersectPlane(plane, hitV)) return null;
  return [Math.floor(hitV.x), Math.floor(hitV.y)];
}
/** Screen position of a cell's centre (for tests and screenshots). */
export function cellToScreen(s: Session, x: number, y: number): [number, number] {
  const v = new THREE.Vector3(x + 0.5, y + 0.5, 0.49).project(s.stage.camera);
  const r = s.stage.renderer.domElement.getBoundingClientRect();
  return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height];
}

export function bindPointer(s: Session): void {
  const el = s.stage.renderer.domElement;
  const cell = (c: [number, number]) => idx(THREE.MathUtils.clamp(c[0], 0, W - 1), THREE.MathUtils.clamp(c[1], 0, H - 1));
  const down = (e: PointerEvent) => {
    if (s.paused || e.button > 0) return;
    if (s.hud.pickerOpen()) { s.hud.openPicker(); return; } // a tap outside shuts it
    const c = cellAtPointer(s, e.clientX, e.clientY);
    if (!c) return;
    s.pointer = { id: e.pointerId, last: cell(c), x: c[0], y: c[1] };
    act(s, c[0], c[1]);
  };
  const move = (e: PointerEvent) => {
    const c = cellAtPointer(s, e.clientX, e.clientY);
    if (!c) return;
    s.hover = inside(c[0], c[1]) ? idx(c[0], c[1]) : -1;
    if (!s.pointer || s.pointer.id !== e.pointerId || s.paused || !inside(c[0], c[1])) return;
    const i = idx(c[0], c[1]);
    if (i === s.pointer.last) return;
    Object.assign(s.pointer, { last: i, x: c[0], y: c[1] });
    act(s, c[0], c[1], true);
  };
  const up = (e: PointerEvent) => { if (s.pointer?.id === e.pointerId) s.pointer = null; };
  const leave = () => { s.hover = -1; };
  const key = (e: KeyboardEvent) => {
    if (s.paused || s.gate) return;
    const n = Number(e.key);
    if (((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') || (e.code === 'KeyU' && !e.ctrlKey && !e.metaKey)) { e.preventDefault(); undo(s); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key >= '1' && e.key <= '9' && PALETTE[n - 1] !== undefined) { setBlock(s, PALETTE[n - 1]); setTool(s, 'build'); }
    else if (e.key === '0') setTool(s, 'dig');
    else if (e.code === 'KeyQ' || e.code === 'KeyE') {
      setBlock(s, PALETTE[(PALETTE.indexOf(s.block as B) + (e.code === 'KeyE' ? 1 : PALETTE.length - 1)) % PALETTE.length]);
      setTool(s, 'build');
    } else if (e.code === 'KeyT' && e.target === document.body) setTool(s, s.tool === 'dig' ? 'build' : 'dig');
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerleave', leave);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  window.addEventListener('keydown', key);
  s.offs.push(() => {
    el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave);
    window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); window.removeEventListener('keydown', key);
  });
}
