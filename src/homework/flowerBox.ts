/**
 * The window box: a flower for every day with a finished round, for the last fourteen days. A day
 * off is just soil. Nothing ever wilts. A butterfly comes at seven flowers, and at thirty the box
 * becomes a big flower bed.
 */
import { FLOWERS, kitPiece } from './kit3d';
import * as THREE from 'three';
import { PAL } from '../core/palette';
import { dayKey, type Progress } from '../family/family';
import { cyl, mat, mergeStatic, put, rbox, sphere } from '../hub/toy';
import { ROOM } from './room';

export const BOX_DAYS = 14, BUTTERFLY = 7, BIG_BED = 30;
export const FLOWER_STICKER = {
  id: 'hub:flowers',
  art: `<svg viewBox="0 0 64 64" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M8 44h48l-5 14H13z" fill="${PAL.wood}" stroke="${PAL.ink}" stroke-width="3" stroke-linejoin="round"/>${[[16, 26, PAL.pink], [32, 18, PAL.yellow], [48, 26, PAL.purple]].map(([x, y, c]) => `<path d="M${x} ${y}V44" stroke="${PAL.leaf}" stroke-width="4"/>${[0, 1, 2, 3, 4].map((k) => `<circle cx="${(Number(x) + Math.cos(k * 1.257) * 6).toFixed(1)}" cy="${(Number(y) + Math.sin(k * 1.257) * 6).toFixed(1)}" r="4.6" fill="${c}"/>`).join('')}<circle cx="${x}" cy="${y}" r="4" fill="${PAL.cream}"/>`).join('')}</svg>`,
};

export interface Flowers { /** Oldest first; the last is today. */ days: boolean[]; total: number }
export function flowersFor(p: Pick<Progress, 'days'>, now = new Date()): Flowers {
  const grew = (k: string) => (p.days[k]?.rounds ?? 0) > 0;
  const days = Array.from({ length: BOX_DAYS }, (_, i) => grew(dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (BOX_DAYS - 1 - i), 12))));
  return { days, total: Object.keys(p.days).filter(grew).length };
}

const COLOURS = [PAL.pink, PAL.yellow, PAL.purple, PAL.red, PAL.blue, PAL.orange];
function flower(i: number): THREE.Object3D {
  const made = kitPiece(`flower_${i % FLOWERS}`);
  if (made) { const g = new THREE.Group(); made.scale.setScalar(1.55 + ((i * 7) % 3) * 0.08); g.add(made); return g; }
  const g = new THREE.Group(), tall = 0.3 + ((i * 7) % 4) * 0.045, c = mat(COLOURS[i % COLOURS.length], 0.6);
  put(g, cyl(0.016, 0.02, tall, 6), mat(PAL.leaf, 0.7), 0, tall / 2, 0);
  for (const s of [-1, 1]) { const l = put(g, sphere(0.05, 8, 6), mat(PAL.leaf, 0.7), s * 0.045, tall * 0.35, 0); l.scale.set(1.1, 0.4, 0.6); l.rotation.z = s * 0.6; }
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; put(g, sphere(0.05, 10, 8), c, Math.cos(a) * 0.06, tall + Math.sin(a) * 0.06, 0.02).scale.z = 0.5; }
  g.scale.setScalar(1.55);
  put(g, sphere(0.036, 10, 8), mat(i % COLOURS.length === 1 ? PAL.orange : PAL.butter, 0.6), 0, tall, 0.045);
  return g;
}

export function flowerBox(f: Flowers) {
  const group = new THREE.Group(), still = new THREE.Group(), w = 6.4, big = f.total >= BIG_BED;
  group.position.set(-7.5, 1.62, -ROOM.d / 2 + 0.5);
  const planter = kitPiece('window_box');
  if (planter) still.add(planter);
  else {
  put(still, rbox(w, 0.34, 0.42, 0.05, 1), mat(big ? PAL.pink : PAL.wood, 0.7), 0, 0, 0);
  put(still, rbox(w + 0.08, 0.08, 0.48, 0.03, 1), mat(PAL.cream, 0.7), 0, 0.17, 0);
  put(still, rbox(w - 0.14, 0.06, 0.32, 0.02, 1), mat(PAL.wood, 1), 0, 0.2, 0);
  }
  const at = (i: number) => -w / 2 + 0.3 + (i * (w - 0.6)) / (BOX_DAYS - 1);
  f.days.forEach((on, i) => { if (on) { const q = flower(f.total + i); q.name = `day${i}`; q.position.set(at(i), 0.2, 0.04); still.add(q); } });
  // Thirty flowers: leaves and little blooms all along the front too
  if (big) for (let i = 0; i < 22; i++) { const x = -w / 2 + 0.2 + (i * (w - 0.4)) / 21; put(still, sphere(0.1, 10, 8), mat(PAL.green, 0.8), x, 0.17 - (i % 3) * 0.05, 0.22); if (i % 2) put(still, sphere(0.05, 8, 6), mat(COLOURS[i % 6], 0.6), x, 0.16 - (i % 3) * 0.05, 0.31); }
  group.add(still);
  const count = f.days.filter(Boolean).length;
  if (!planter) mergeStatic(still);
  let fly: { g: THREE.Group; wings: THREE.Object3D[] } | null = null;
  if (f.total >= BUTTERFLY) {
    const g = new THREE.Group(), wings: THREE.Object3D[] = [];
    put(g, cyl(0.018, 0.018, 0.16, 8), mat(PAL.ink, 0.6), 0, 0, 0).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) { const q = new THREE.Group(); put(q, sphere(0.09, 12, 8), mat(PAL.sky, 0.5), s * 0.08, 0, 0.04).scale.set(1, 0.12, 0.9); put(q, sphere(0.065, 12, 8), mat(PAL.lilac, 0.5), s * 0.07, 0, -0.07).scale.set(1, 0.12, 0.9); g.add(q); wings.push(q); }
    const made = kitPiece('butterfly'), l = made?.getObjectByName('wing_l'), r = made?.getObjectByName('wing_r');
    if (made && l && r) { g.clear(); g.add(made); wings.splice(0, wings.length, l, r); }
    group.add(g); fly = { g, wings };
  }
  return {
    group, count, big, butterfly: !!fly,
    update(t: number) {
      if (!fly) return;
      const a = t * 0.35;
      fly.g.position.set(Math.sin(a) * 2.7, 0.85 + Math.sin(t * 1.7) * 0.16, 0.3 + Math.cos(a * 2) * 0.12);
      fly.g.rotation.y = Math.cos(a) > 0 ? 1.2 : -1.2;
      fly.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.2 + Math.abs(Math.sin(t * 9)) * 0.9); });
    },
  };
}
