/** How the Workshop says "well done": a note that climbs with each one in a row, sparkles, and three different endings. */
import { sfx, tune } from '../../core/audio';
import { bits, isCalm } from '../../core/calm';
import { h } from '../../ui/dom';
import { confettiBurst } from '../celebrate';
import { pipkin, quill } from './cosmetics';
import type { Shop } from './shop';

/** A major scale: the note for the first, second… eighth right in a row, then round again. */
const SCALE = [0, 2, 4, 5, 7, 9, 11, 12];

/** Something was right: it squashes and sparkles, and the guide is pleased. */
export function good(el: Element | null, streak: number): void {
  sfx('coin');
  tune([SCALE[(Math.max(1, streak) - 1) % 8]], { type: 'sine', step: 0.2 });
  if (!el) return;
  el.classList.add('ww-yes');
  const box = h('span', { class: 'ww-sparks', 'aria-hidden': 'true' }, ...Array.from({ length: bits(6) }, (_, i) => h('i', { style: `--a:${i * 60 + 30}deg` })));
  el.append(box);
  setTimeout(() => { el.classList.remove('ww-yes'); box.remove(); }, 700);
}

export const ENDINGS = ['confetti', 'cartwheel', 'hat'] as const;
const MORTAR = '<svg viewBox="30 18 54 40" aria-hidden="true"><path d="M34 34l22-12 22 12-22 10z" fill="#23324A" stroke="#23324A" stroke-width="2"/><path d="M78 34v12" stroke="#F5A524" stroke-width="2.5"/><circle cx="78" cy="48" r="3.5" fill="#FFD84D"/></svg>';
/** The end of a round, a different way each time: confetti, Pipkin's cartwheel, or Quill's hat in the air. */
export function ending(shop: Shop, big: boolean): void {
  const { s, r } = shop.kit, w = shop.w().cosmetics, how = ENDINGS[Math.floor(r() * 3)];
  s.box.dataset.ending = how;
  if (big && (how === 'confetti' || isCalm())) { confettiBurst(s.box, { amount: 40 }); return; }
  if (isCalm() || how === 'confetti') return;
  const el = h('div', { class: `ww-ending ${how}`, 'aria-hidden': 'true' }, how === 'cartwheel' ? h('span', { html: pipkin(w) }) : h('div', {}, h('i', { html: MORTAR }), h('span', { html: quill(w) })));
  s.main.append(el);
  setTimeout(() => el.remove(), 2500);
}

/** One rising chime for each star, as it lands. */
export function starChimes(n: number): void { for (let i = 0; i < n; i++) setTimeout(() => tune([[7, 12, 16][i]], { type: 'sine', step: 0.3 }), 750 + i * 200); }
