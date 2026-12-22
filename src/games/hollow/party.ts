/**
 * The party at the end of each chapter, played in the hill itself before the results card.
 * Everyone hurries to the spot, the decorations pop up (and stay for good), then they all dance.
 * About eight seconds; a tap or a key moves on after two.
 */
import * as THREE from 'three';
import { tune } from '../../core/audio';
import { bits, isCalm } from '../../core/calm';
import { confettiBurst } from '../../ui/celebrate';
import { h } from '../../ui/dom';
import { cake } from './models';
import { gather, PARTY_AT, partyThings, type HollowState } from './sim';
import { floorY, wx, wy, type View } from './view';

const LONG = 8, SKIP_AFTER = 2, GLIDE = 1.2;
/** A little tune for each party. */
const TUNES = [
  [0, 4, 7, 12, 7, 4, 5, 9, 12, 17, 12, 9, 7, 11, 14, 19, 14, 11, 12, 7, 4, 0, 4, 7, 12, 12],
  [7, 7, 9, 7, 12, 11, 7, 7, 9, 7, 14, 12, 7, 7, 19, 16, 12, 11, 9, 17, 17, 16, 12, 14, 12, 12],
  [0, 7, 12, 16, 19, 16, 12, 7, 5, 9, 12, 17, 21, 17, 12, 9, 7, 11, 14, 19, 23, 19, 14, 11, 12, 24],
  [0, 12, 4, 12, 7, 12, 4, 12, 5, 17, 9, 17, 7, 19, 11, 19, 0, 12, 7, 16, 4, 12, 11, 19, 12, 24],
  [12, 11, 9, 7, 9, 7, 5, 4, 5, 4, 2, 0, 2, 4, 5, 7, 9, 11, 12, 16, 14, 12, 11, 14, 12, 12],
  [0, 7, 12, 16, 12, 7, 5, 12, 17, 21, 17, 12, 7, 14, 19, 23, 26, 23, 24, 19, 16, 12, 16, 19, 24, 28],
];

export interface Party { update(dt: number): boolean; tap(): void }

export function playParty(root: HTMLElement, view: View, s: HollowState, chapter: number, cam: { get(): { cx: number; cy: number; w: number }; set(cx: number, cy: number, w: number): void }, onDone: () => void): Party {
  const [px, py] = PARTY_AT[chapter];
  const calm = isCalm();
  const from = cam.get();
  const to = { cx: wx(px), cy: wy(py) + (chapter === 2 || chapter === 5 ? 1.2 : 0.7), w: Math.min(from.w, 13) };
  const bars = h('div', { class: `hollow-party${calm ? ' calm' : ''}`, 'aria-hidden': 'true' }, h('i', {}), h('i', {}));
  root.append(bars);
  root.classList.add('hollow-partying');
  const extra = new THREE.Group();
  let t = 0, there = false, dressed = false, danced = -1, over = false;
  if (calm) cam.set(to.cx, to.cy, to.w);

  const dress = () => {
    if (dressed) return;
    dressed = true;
    partyThings(s, chapter);
    if (chapter === 0) {
      const c = cake();
      c.position.set(wx(px) + 1.5, floorY(py), 0.42);
      extra.add(c);
      view.group.add(extra);
    }
  };
  const finish = () => {
    if (over) return;
    over = true;
    dress();
    if (!there) gather(s, chapter, 0, true);
    view.dance(null);
    view.group.remove(extra);
    bars.remove();
    root.classList.remove('hollow-partying');
    onDone();
  };
  bars.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (t >= SKIP_AFTER) finish(); });

  return {
    tap: () => { if (t >= SKIP_AFTER) finish(); },
    update(dt) {
      if (over) return false;
      t += dt;
      if (!calm && t - dt < GLIDE) {
        const k = Math.min(1, t / GLIDE), e = k * k * (3 - 2 * k);
        cam.set(from.cx + (to.cx - from.cx) * e, from.cy + (to.cy - from.cy) * e, from.w + (to.w - from.w) * e);
      }
      if (t > 0.5 && !there) there = gather(s, chapter, dt, t > 2.6);
      if (t > GLIDE) dress();
      if (extra.children.length) { const k = Math.min(1, (t - GLIDE) / 0.35); extra.children[0].scale.setScalar(calm ? 1 : Math.max(0.01, k * (1 + Math.sin(k * Math.PI) * 0.35))); }
      if (there && danced < 0) {
        danced = t;
        view.dance({ glow: chapter === 2 || chapter === 5, caps: chapter === 3 });
        tune(TUNES[chapter % TUNES.length], { step: 0.17, type: 'triangle', volume: 0.12 });
        confettiBurst(root, { amount: bits(50), ms: 2400 });
      } else if (danced > 0 && t - danced > 2.2 && t - dt - danced <= 2.2) confettiBurst(root, { amount: bits(40), ms: 2400 });
      if (t >= LONG) finish();
      return !over;
    },
  };
}
