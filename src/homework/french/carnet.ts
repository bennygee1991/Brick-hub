/**
 * Mon carnet: a sticker for every French word, a page for each place. A word not
 * met yet is a soft grey shape; met, faded with a dashed edge; heard, in colour;
 * known, with a sparkle; a star has a gold rim. Tap one to hear it.
 */
import { sfx } from '../../core/audio';
import type { Child } from '../../family/family';
import { button, h, htmlEl, iconEl } from '../../ui/dom';
import { hush } from '../speech';
import * as A from './art';
import { wordId } from './memory';
import { en, fr } from './say';
import { placeWords, wordsKnown, wordsOf } from './save';
import { PLACES, type FrenchItem, type PlaceId } from './words';

const STATE = ['met', 'heard', 'known', 'star', 'star'] as const;
const SAYS = { none: 'not met yet', met: 'met', heard: 'heard', known: 'known', star: 'a star' };

export function openCarnet(root: HTMLElement, c: Child, start: PlaceId, onClose: () => void): () => void {
  const young = c.track === 'rocket';
  let at = start;
  let again: (() => void) | null = null;
  const grid = h('div', { class: 'ft-stickers' });
  const title = h('div', { class: 'ft-carnet-title' });
  const tabs = h('div', { class: 'ft-carnet-tabs', role: 'group', 'aria-label': 'Pages' });
  const back = button({ icon: 'back', aria: 'Close the sticker book', colour: 'white', round: true, onClick: () => close() });
  const sayBtn = button({ icon: 'soundOn', aria: 'Say it again', colour: 'white', round: true, onClick: () => again?.() });
  const box = h('div', { class: `ft-carnet${young ? ' young' : ''}`, role: 'dialog', 'aria-label': 'Mon carnet, my sticker book' },
    h('div', { class: 'ft-carnet-page' }, h('div', { class: 'ft-carnet-head' }, back, title, sayBtn), grid, tabs));

  for (const p of PLACES) {
    const b = h('button', { class: 'ft-carnet-tab', type: 'button', 'data-page': p.id, 'aria-label': `${p.name}: ${p.en}`, style: `--c:${p.colour}` }, htmlEl(p.sign));
    b.addEventListener('click', () => { sfx('tap'); at = p.id; draw(); void fr(p.name); });
    tabs.append(b);
  }
  const words = () => { const seen = new Set<string>(); return placeWords(PLACES.find((p) => p.id === at)!, c).filter((i) => !seen.has(i.fr) && !!seen.add(i.fr)); };

  function tap(b: HTMLElement, it: FrenchItem) {
    const was = b.classList.contains('up');
    for (const x of grid.querySelectorAll('.up')) x.classList.remove('up');
    b.classList.add('up');
    sfx('pop');
    again = () => void fr(it.fr);
    // A second tap says what it means
    if (was && !young) void en(it.en); else void fr(it.fr);
  }
  function draw() {
    const p = PLACES.find((x) => x.id === at)!, n = wordsKnown(c, p), saved = wordsOf(c);
    title.replaceChildren(htmlEl(p.sign), h('b', { lang: 'fr' }, p.name),
      h('span', { class: `ft-known${n.known === n.of ? ' full' : ''}`, 'aria-label': `${n.known} of ${n.of} words known` }, n.known === n.of ? htmlEl(A.RIBBON) : iconEl('star'), `${n.known} / ${n.of}`));
    for (const t of tabs.children) t.setAttribute('aria-pressed', String((t as HTMLElement).dataset.page === at));
    grid.replaceChildren(...words().map((it) => {
      const w = saved[wordId(at, it.fr)], state = w ? STATE[w.level] : 'none';
      const b = h('button', { class: `ft-sticker ${state}`, type: 'button', 'data-word': it.fr, 'aria-label': `${it.fr}, ${it.en}: ${SAYS[state]}` },
        h('span', { class: 'pic', html: it.pic }), young ? null : h('span', { class: 'say' }, h('b', { lang: 'fr' }, it.fr), h('small', {}, it.en)),
        state === 'known' || state === 'star' ? h('span', { class: 'spark', html: A.SPARK }) : null);
      b.addEventListener('click', () => tap(b, it));
      return b;
    }));
    grid.scrollTop = 0;
    again = () => void fr(p.name);
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
    const all = [...grid.children] as HTMLElement[], k = all.indexOf(document.activeElement as HTMLElement);
    if (!e.key.startsWith('Arrow')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const across = Math.max(1, all.filter((x) => x.offsetTop === all[0].offsetTop).length);
    const to = k < 0 ? 0 : k + ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: across, ArrowUp: -across }[e.key] ?? 0);
    all[Math.max(0, Math.min(all.length - 1, to))]?.focus();
  };
  window.addEventListener('keydown', onKey, true);
  let shut = false;
  function close() { if (shut) return; shut = true; window.removeEventListener('keydown', onKey, true); hush(); box.remove(); onClose(); }
  draw();
  root.append(box);
  void fr(PLACES.find((p) => p.id === at)!.name);
  (grid.firstElementChild as HTMLElement)?.focus();
  return close;
}
