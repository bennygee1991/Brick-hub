/** Mon passeport: a little book, a page for each place, with its three stamps. */
import { sfx } from '../../core/audio';
import type { Child } from '../../family/family';
import { button, h, htmlEl } from '../../ui/dom';
import { hush, speak } from '../speech';
import { thenFr } from './say';
import { STAMPS, STAMPS_IN_ALL, hasStamp, stampCount, wordsKnown } from './save';
import { stampRow } from './stampRow';
import { PLACES } from './words';

export function openPassport(root: HTMLElement, c: Child, onClose: () => void): () => void {
  const young = c.track === 'rocket';
  let k = Math.max(0, PLACES.findIndex((p) => !hasStamp(c, p.id, 'bronze')));
  const page = h('div', { class: 'ft-pages' });
  const dots = h('div', { class: 'ft-dots', 'aria-hidden': 'true' });
  const turn = (d: number) => { k = (k + d + PLACES.length) % PLACES.length; sfx('tap'); draw(); say(); };
  const prev = button({ icon: 'back', aria: 'Page before', colour: 'white', round: true, onClick: () => turn(-1) });
  const next = button({ icon: 'play', aria: 'Next page', colour: 'white', round: true, onClick: () => turn(1) });
  const shut = button({ icon: 'tick', aria: 'Close the passport', colour: 'blue', big: true, onClick: () => close() });
  const again = button({ icon: 'soundOn', aria: 'Say it again', colour: 'white', round: true, onClick: () => say() });
  const card = h('div', { class: `ft-passport${young ? ' young' : ''}`, role: 'dialog', 'aria-label': 'My passport' },
    h('div', { class: 'ft-booklet' },
      h('div', { class: 'ft-book-top' }, h('h2', { lang: 'fr' }, 'Mon passeport'), h('b', { class: 'ft-count-pill' }, `${stampCount(c)}/${STAMPS_IN_ALL}`), again),
      h('div', { class: 'ft-book-row' }, prev, page, next),
      h('div', { class: 'ft-book-foot' }, dots, shut)));
  /** What to do for the next stamp here, in a few words. */
  const todo = () => {
    const p = PLACES[k], n = wordsKnown(c, p);
    if (!hasStamp(c, p.id, 'bronze')) return 'Do the job for a bronze stamp.';
    if (!hasStamp(c, p.id, 'silver')) return young ? 'Do it all by yourself for silver.' : 'Do it just by listening for silver.';
    if (!hasStamp(c, p.id, 'gold')) return young ? 'Learn all the words for gold.' : `Know every word for gold: ${n.known} of ${n.of} so far.`;
    return 'All three! Bravo!';
  };
  const draw = () => {
    const p = PLACES[k];
    page.replaceChildren(
      h('div', { class: 'ft-page' }, htmlEl(p.sign), h('b', { lang: 'fr' }, p.name), young ? null : h('small', {}, p.en)),
      h('div', { class: 'ft-page' }, stampRow(c, p, { big: true }), h('p', {}, todo())));
    dots.replaceChildren(...PLACES.map((x, j) => h('i', { class: j === k ? 'on' : STAMPS.some((s) => hasStamp(c, x.id, s)) ? 'star' : '' })));
  };
  const say = () => { void speak(todo()); void thenFr(PLACES[k].name); };
  // A swipe turns the page too
  let x0: number | null = null;
  page.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
  page.addEventListener('pointerup', (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) turn(e.clientX < x0 ? 1 : -1); x0 = null; });
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') turn(1); else if (e.key === 'ArrowLeft') turn(-1); else if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); } else return;
    e.preventDefault();
  };
  window.addEventListener('keydown', onKey, true);
  function close() { window.removeEventListener('keydown', onKey, true); hush(); card.remove(); onClose(); }
  draw();
  root.append(card);
  const n = stampCount(c);
  void speak(n ? `You have ${n} stamp${n === 1 ? '' : 's'}!` : 'No stamps yet. Do the job in a place to get one!');
  shut.focus();
  return close;
}
