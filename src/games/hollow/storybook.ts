/**
 * The Hollow Storybook: a felt-covered book that fills the screen, with pages for the Chapters,
 * the buried treasures (Finds) and the wish Stickers. More pages (hats, the album) join as they arrive.
 */
import { sfx } from '../../core/audio';
import { hush, speak } from '../../core/speak';
import { button, h, iconEl } from '../../ui/dom';
import { TREASURES } from './finds';
import { WISH_ICON } from './hud';
import { WISHES } from './wishes';
import { CHAPTERS, chapterDone, chapterOf, GOALS, type HollowState } from './sim';

const pic = (inner: string) => `<svg class="icon" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inner}</svg>`;
const peb = (x: number, y: number, hat: string, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-12 0a12 13 0 0 1 24 0z" fill="#B9AE9A"/><path d="M-11-9L4-26 11-9z" fill="${hat}"/><circle cx="4" cy="-27" r="4" fill="#F5A524"/><circle cx="-4" cy="-5" r="1.8" fill="#23324A"/><circle cx="4" cy="-5" r="1.8" fill="#23324A"/></g>`;
/** A small picture for each chapter, until the painted ones are ready. */
const CHAPTER_PIC: Record<string, string> = {
  home: pic(`<rect width="160" height="100" fill="#BFE6FF"/><path d="M0 46Q80 4 160 46V100H0z" fill="#86CC63"/><rect y="52" width="160" height="48" fill="#A86B3C"/><rect x="34" y="58" width="92" height="32" rx="10" fill="#FFF1A8"/><path d="M36 60q44 14 88 0" stroke="#FFF8EC" stroke-width="2" fill="none"/>${['#E5484D', '#FFD84D', '#7BC74D', '#3BA7E8', '#F2729B'].map((c, i) => `<path d="M${46 + i * 16} 63h9l-4.5 9z" fill="${c}"/>`).join('')}${peb(60, 90, '#7BC74D')}${peb(82, 90, '#F2729B')}${peb(104, 90, '#F5A524')}`),
  caves: pic(`<rect width="160" height="100" fill="#5B3FA8"/><path d="M0 0h160v16q-24 14-40 2t-44 4-40-4T0 20z" fill="#2B2F6B"/><path d="M18 100l10-46 12 46zM34 100l10-28 9 28z" fill="#C9A7FF"/><path d="M118 100l11-54 13 54zM138 100l8-30 9 30z" fill="#C9A7FF"/><path d="M28 54l3 46h-8zM129 46l3 54h-9z" fill="#FFF8EC" opacity=".45"/><path d="M66 100q0-18 14-18t14 18z" fill="#8B5CF6"/>${peb(80, 88, '#7BC74D', 1.2)}`),
  cosy: pic(`<rect width="160" height="100" fill="#2B2F6B"/>${[14, 34, 60, 88, 112, 138, 150].map((x, i) => `<circle cx="${x}" cy="${10 + (i * 7) % 18}" r="3" fill="#FFF1A8"/>`).join('')}<path d="M0 84h160v16H0z" fill="#3BA7E8"/><path d="M8 78h60v8H8zM100 78h52v8h-52z" fill="#A86B3C"/><path d="M80 30l12 20-12 32-12-32z" fill="#7DD3FC"/><path d="M80 30l4 20-4 32-4-32z" fill="#FFF8EC"/>${peb(34, 78, '#F5A524')}${peb(116, 78, '#C9A7FF')}${peb(138, 78, '#F2729B')}`),
  forest: pic(`<rect width="160" height="100" fill="#9EE6C9"/><path d="M0 0h160v14q-30 12-60 2t-56 6T0 18z" fill="#A86B3C"/><rect y="86" width="160" height="14" fill="#A86B3C"/>${[[34, 60, 26, '#F2729B'], [118, 52, 32, '#F5A524'], [76, 72, 17, '#F2729B']].map(([x, y, r, c]) => { const [a, b, q] = [Number(x), Number(y), Number(r)]; return `<path d="M${a - q / 4} ${b}h${q / 2}l${q / 8} ${88 - b}h-${q * 0.75}z" fill="#FFF8EC"/><path d="M${a - q} ${b}a${q} ${q * 0.85} 0 0 1 ${q * 2} 0q-${q} ${q / 4}-${q * 2} 0z" fill="${c}"/><circle cx="${a - q * 0.4}" cy="${b - q * 0.35}" r="${q / 6}" fill="#FFF8EC"/><circle cx="${a + q * 0.25}" cy="${b - q * 0.5}" r="${q / 5}" fill="#FFF8EC"/>`; }).join('')}${peb(76, 46, '#8B5CF6')}<path d="M62 56v8M90 56v8" stroke="#FFF8EC" stroke-width="3" stroke-linecap="round"/>`),
  warm: pic(`<rect width="160" height="100" fill="#FFC2A1"/><path d="M0 0h160v14q-24 12-46 2t-54 4T0 18z" fill="#B5523B"/><rect y="84" width="160" height="16" fill="#D9774B"/><path d="M96 86a28 38 0 0 1 56 0z" fill="#D9774B"/><path d="M106 60l7 6 5-7 8 6M138 66l5 6" stroke="#F5A524" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M112 74q4 4 8 0M128 74q4 4 8 0" stroke="#23324A" stroke-width="2.5" fill="none" stroke-linecap="round"/><ellipse cx="46" cy="84" rx="40" ry="11" fill="#B9AE9A"/><ellipse cx="46" cy="82" rx="33" ry="7" fill="#7DD3FC"/>${peb(34, 82, '#3BA7E8')}${peb(58, 82, '#F2729B')}${[20, 46, 72].map((x) => `<path d="M${x} 50q-6-7 0-13t0-13" stroke="#FFF8EC" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>`).join('')}`),
  deep: pic(`<rect width="160" height="100" fill="#5B3FA8"/><circle cx="80" cy="52" r="58" fill="#FFF1A8" opacity=".25"/><circle cx="80" cy="52" r="40" fill="#FFF1A8" opacity=".3"/><path d="M80 6l20 22v58H60V28z" fill="#FFF1A8"/><path d="M80 6v80h20V28z" fill="#FFD84D" opacity=".5"/><path d="M46 88l6-30 12 30zM114 88l-6-30-12 30z" fill="#F5A524"/><path d="M69 44q4 4 8 0M84 44q4 4 8 0M76 54q4 3 8 0" stroke="#23324A" stroke-width="2.5" fill="none" stroke-linecap="round"/><rect y="86" width="160" height="14" fill="#2B2F6B"/>${peb(22, 86, '#7BC74D')}${peb(42, 86, '#F2729B')}${peb(120, 86, '#F5A524')}${peb(140, 86, '#3BA7E8')}`),
};
const LOCK = '<svg class="icon" viewBox="0 0 64 64" aria-hidden="true"><path d="M20 30V20a12 12 0 0 1 24 0v10" fill="none" stroke="#94A3B8" stroke-width="7"/><rect x="12" y="28" width="40" height="30" rx="8" fill="#F5A524"/><circle cx="32" cy="41" r="5" fill="#23324A"/><rect x="29.5" y="41" width="5" height="10" fill="#23324A"/></svg>';
const TICK = '<svg class="icon" viewBox="0 0 64 64" aria-hidden="true"><path d="M12 34l14 14 26-32" fill="none" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/** The book on its button. */
export const BOOK = '<svg class="icon" viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="6" width="48" height="52" rx="7" fill="#7BC74D"/><path d="M18 6v52" stroke="#5DB143" stroke-width="5"/><rect x="23" y="11" width="28" height="42" rx="4" fill="none" stroke="#D9A066" stroke-width="2.5" stroke-dasharray="5 4"/><path d="M27 40a10 11 0 0 1 20 0z" fill="#B9AE9A"/><path d="M28 31l12-13 6 13z" fill="#FFF8EC"/><circle cx="40" cy="18" r="3.5" fill="#F5A524"/><path d="M8 52q0 6 7 6h41v-5H15" fill="#FFF8EC"/></svg>';

const STICKER = '<svg class="icon" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#FFF8EC"/><circle cx="32" cy="32" r="23" fill="#FFD84D"/><path d="M32 47L17 32a9 9 0 0 1 15-11 9 9 0 0 1 15 11z" fill="#F2729B"/></svg>';
const COUNT = ['one', 'two', 'three', 'four', 'five', 'six'];
/** Opens the book. `start` starts the voice; `onClose` runs once, however it is closed. */
export function openStorybook(parent: HTMLElement, s: HollowState, onClose: () => void): { close: () => void } {
  let open = true;
  const wrap = h('div', { class: 'panel hollow-book' });
  const close = () => {
    if (!open) return;
    open = false;
    hush();
    wrap.remove();
    onClose();
  };
  const now = chapterOf(s.goal);
  const page = h('div', { class: 'hollow-chapters' });
  CHAPTERS.forEach((c, i) => {
    const done = chapterDone(s, i), locked = !done && i > now, stars = s.chapterStars[i] ?? 0;
    const n = c.last - c.first + 1, got = Math.max(0, Math.min(n, s.goal - c.first));
    const line = locked ? `Chapter ${COUNT[i]} is still a surprise. Finish the chapter before it first!`
      : done ? `Chapter ${COUNT[i]}. ${c.name}. You have ${stars} ${stars === 1 ? 'star' : 'stars'}!`
        : `Chapter ${COUNT[i]}. ${c.name}. ${got ? `${got} ${got === 1 ? 'goal' : 'goals'} done, and ${n - got} to go` : `${n} goals to do`}!`;
    const b = h('button', { class: `hollow-chapter${locked ? ' locked' : done ? ' done' : ' now'}`, type: 'button', 'aria-label': line },
      h('span', { class: 'art', html: CHAPTER_PIC[c.id] }),
      h('span', { class: 'n' }, String(i + 1)),
      ...(done ? [h('span', { class: 'mark', html: TICK })] : locked ? [h('span', { class: 'mark lock', html: LOCK })] : []),
      h('b', {}, locked ? '?' : c.name),
      done ? h('span', { class: 'got' }, ...[1, 2, 3].map((k) => { const e = iconEl('star'); if (k > stars) e.classList.add('off'); return e; }))
        : h('span', { class: 'dots' }, ...Array.from({ length: n }, (_, k) => h('i', { class: k < got ? 'on' : '' }))));
    b.addEventListener('click', () => { sfx(locked ? 'oops' : 'pop'); speak(line, { rate: 0.9 }); });
    page.append(b);
  });
  /** A page of small pictures: the ones not found yet are only outlines. */
  const album = (kind: 'finds' | 'stickers', items: { pic: string; got: boolean; line: string }[]) => {
    const got = items.filter((i) => i.got).length;
    const p2 = h('div', { class: `hollow-album ${kind}` }, h('div', { class: 'count' }, `${got} of ${items.length}`));
    for (const i of items) {
      const b = h('button', { class: `slot${i.got ? '' : ' missing'}`, type: 'button', 'aria-label': i.line, html: i.pic });
      b.addEventListener('click', () => { sfx(i.got ? 'pop' : 'tap'); speak(i.line, { rate: 0.9 }); });
      p2.append(b);
    }
    return p2;
  };
  const FLOOR_SAY = ['in the Topsoil', 'in the Crystal Caves', 'by Glowworm Lake', 'in the Mushroom Forest', 'in the Warm Rocks', 'in the Deep Glow'];
  const pages: { name: string; icon: string; say: string; el: HTMLElement }[] = [
    { name: 'Chapters', icon: BOOK, say: 'The chapters.', el: page },
    { name: 'Finds', icon: WISH_ICON.treasure, say: `Buried treasures. You have found ${s.found.length || 'none yet. Look for a twinkle in the hill'}.`, el: album('finds', TREASURES.map((t) => ({ pic: t.pic, got: s.found.includes(t.id), line: s.found.includes(t.id) ? `${t.name[0].toUpperCase()}${t.name.slice(1)}, found ${FLOOR_SAY[t.floor]}.` : t.floor <= 2 || s.goal > t.floor * 5 ? `Something is still buried ${FLOOR_SAY[t.floor]}.` : 'Something is buried further down.' }))) },
    { name: 'Stickers', icon: STICKER, say: `Wish stickers. You have ${s.stickers.length || 'none yet. Make a wish come true to get one'}.`, el: album('stickers', WISHES.map((w) => ({ pic: WISH_ICON[w.id], got: s.stickers.includes(w.id), line: s.stickers.includes(w.id) ? 'You made this wish come true!' : 'Not yet. Somebody may wish for this one day.' }))) },
  ];
  const tabs = h('div', { class: 'hollow-tabs' });
  const show = (i: number, quiet = false) => {
    pages.forEach((q, k) => { q.el.hidden = k !== i; tabs.children[k].classList.toggle('on', k === i); });
    card.scrollTop = 0;
    if (!quiet) { sfx('whoosh'); speak(pages[i].say, { rate: 0.9 }); }
  };
  pages.forEach((q, i) => {
    const b = h('button', { class: 'hollow-tab', type: 'button', 'aria-label': q.name }, h('span', { html: q.icon }), h('b', {}, q.name));
    b.addEventListener('click', () => show(i));
    tabs.append(b);
  });
  const card = h('div', { class: 'card hollow-book-card', role: 'dialog', 'aria-label': 'The Hollow Storybook' },
    h('div', { class: 'panel-head' }, h('div', { class: 'panel-title' }, h('h2', { class: 'sr-only' }, 'The Hollow Storybook'), tabs), button({ icon: 'cross', aria: 'Close the book', colour: 'grey', round: true, onClick: close })),
    ...pages.map((q) => q.el));
  show(0, true);
  wrap.append(card);
  wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
  parent.append(wrap);
  sfx('whoosh');
  speak(s.goal >= GOALS.length ? 'Here is your Hollow Storybook. Every chapter is finished!' : 'Here is your Hollow Storybook. Tap a picture to hear about it.', { rate: 0.9 });
  (page.querySelector('.now') as HTMLElement ?? page.firstElementChild as HTMLElement)?.focus();
  return { close };
}
