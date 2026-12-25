/**
 * Stickers for everything learnt. Each is won once and kept for good, with the
 * day it was won. A new one waits its turn, peels off and flies to the book.
 */
import { sfx } from '../core/audio';
import { isCalm } from '../core/calm';
import { PAL } from '../core/palette';
import { dress } from '../core/spriteImage';
import { dress as dressLayers, layeredSvg } from './spell/sprites';
import { progressFor, touchProgress, type Child } from '../family/family';
import { h, iconEl } from '../ui/dom';
import { starPop } from './celebrate';
import { speak } from './speech';

export type StickerKind = 'watch' | 'mission' | 'extra' | 'special';

/** A picture as a shiny sticker with a white edge. The corner says how it was won. */
export function stickerEl(art: string, kind: StickerKind, badge = ''): HTMLElement {
  const el = h('span', { class: `hw-sticker ${kind}` }, h('span', { class: 'sticker-art', html: art }), badge ? h('i', { class: 'sticker-badge', html: badge }) : null);
  void dress(el);
  dressLayers(el);
  return el;
}

/** Where each of the classroom's own stickers stands in its square. */
const FEET = { ticket: 32, plan: 34.5, biscuit: 48.5, flowers: 60.8 };
/** One of the classroom's own stickers: a drawing, and the picture that takes its place. */
export const hubArt = (name: keyof typeof FEET, drawing: string): string => layeredSvg(drawing, 'classroom/stickers', `hub_${name}`, 32, FEET[name], 0.25);

/** The gold one, for a whole plan in one day. */
export const PLAN_STICKER = {
  id: 'hub:plan',
  art: hubArt('plan', `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="${PAL.yellow}" stroke="${PAL.orange}" stroke-width="4"/><path d="M32 12l6 13 14 2-10 10 3 14-13-7-13 7 3-14-10-10 14-2z" fill="${PAL.butter}" stroke="${PAL.orange}" stroke-width="3" stroke-linejoin="round"/></svg>`),
};

interface Moment { child: string; art: string; kind: StickerKind; badge: string }
let queue: Moment[] = [];
let busy = false;

export const hasSticker = (c: Child, id: string): boolean => !!progressFor(c.key).stickers?.[id];

/** Gives a sticker, once. A quiet one goes straight in the book (for things won before there were stickers). */
export function award(c: Child, id: string, look: { art: string; kind: StickerKind; badge?: string } | null, day = new Date().toISOString().slice(0, 10)): boolean {
  if (hasSticker(c, id)) return false;
  (progressFor(c.key).stickers ??= {})[id] = day;
  touchProgress(c.key);
  if (look) queue.push({ child: c.key, badge: '', ...look });
  return true;
}

/** Forgets the stickers waiting to be shown (they are already in the book). */
export function clearStickerQueue(): void { queue = []; busy = false; }

/**
 * Shows the stickers that are waiting, one at a time, over `box`. It never
 * covers a button or stops play, and it waits if `box` is not on show or is asking something.
 */
export function showStickers(box: HTMLElement, c: Child, sayNow = false): void {
  queue = queue.filter((m) => m.child === c.key);
  if (busy || !queue.length || !box.isConnected || box.hidden || box.querySelector('[data-hold-stickers]')) return;
  busy = true;
  const m = queue.shift()!;
  const own = box.querySelector<HTMLElement>('.book-btn');
  const book = own ?? h('span', { class: 'sticker-book-icon' }, iconEl('book'));
  const st = stickerEl(m.art, m.kind, m.badge);
  const lay = h('div', { class: 'sticker-moment', 'aria-hidden': 'true' }, own ? null : book, h('div', { class: 'sticker-sheet' }), st);
  box.append(lay);
  void speak('A new sticker for your book!', sayNow ? {} : { queue: true, key: 'sticker' });
  const from = st.getBoundingClientRect(), to = book.getBoundingClientRect();
  const dx = to.left + to.width / 2 - from.left - from.width / 2, dy = to.top + to.height / 2 - from.top - from.height / 2;
  const calm = isCalm();
  const slow = calm ? 1.3 : 1;
  sfx('peel');
  // Peels off the sheet, waits to be admired, then flies to the book
  st.animate?.(calm
    ? [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
    : [
      { transform: 'scale(.7) rotate(0)', opacity: 0 },
      { transform: 'scale(.8) rotate(-6deg)', opacity: 1, offset: 0.12 },
      { transform: 'scale(1.25) rotate(8deg)', offset: 0.35 },
      { transform: 'scale(1.2) rotate(4deg)', offset: 0.62 },
      { transform: `translate(${dx}px, ${dy}px) scale(.25) rotate(-20deg)`, opacity: 1 },
    ], { duration: 2200 * slow, easing: 'ease-in-out', fill: 'forwards' });
  window.setTimeout(() => {
    sfx('slap');
    st.remove(); lay.querySelector('.sticker-sheet')?.remove();
    if (!calm) book.animate?.([{ transform: 'rotate(0)' }, { transform: 'rotate(-14deg) scale(1.15)' }, { transform: 'rotate(12deg) scale(1.15)' }, { transform: 'rotate(0)' }], 450);
    if (box.isConnected) { const b = box.getBoundingClientRect(), k = book.getBoundingClientRect(); starPop(box, k.left + k.width / 2 - b.left, k.top + k.height / 2 - b.top); }
  }, 2200 * slow);
  window.setTimeout(() => { lay.remove(); busy = false; showStickers(box, c); }, 2900 * slow);
}

