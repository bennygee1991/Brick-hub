/** La liste de Lucie on the town's screen: three errands as pictures. Tap one to hear it, then "Take me there". */
import { sfx } from '../../core/audio';
import type { Child } from '../../family/family';
import { button, h, htmlEl, iconEl } from '../../ui/dom';
import { confettiBurst, fanfare } from '../celebrate';
import { hush } from '../speech';
import * as A from './art';
import { errandPic, errandsFor, type Errand } from './errands';
import { en, fr, thenEn, thenFr } from './say';
import { PLACES, type PlaceId } from './words';

const placeOf = (id: PlaceId) => PLACES.find((p) => p.id === id)!;

export interface ListePanel { el: HTMLElement; draw(): void; close(): void }
/** `frenchOnly`: a reader who is doing well hears only the French. */
export function listePanel(c: Child, o: { frenchOnly: boolean; go(id: PlaceId): void; onOpen(): void }): ListePanel {
  const young = c.track === 'rocket';
  let open = -1, shown = true;
  const rows = h('div', { class: 'ft-liste-rows' });
  const pinned = h('button', { class: 'ft-liste-head', type: 'button', 'aria-expanded': 'true' }, htmlEl(LISTE_ICON), h('b', { lang: 'fr' }, 'La liste de Lucie'), h('span', { class: 'ft-liste-n' }));
  pinned.addEventListener('click', () => { sfx('tap'); shown = !shown; open = -1; draw(); if (shown) void fr('La liste de Lucie'); });
  const go = button({ icon: 'play', label: 'Take me there', colour: 'green', big: true, onClick: () => { const e = errandsFor(c).list[open]; if (e) { close(); hush(); o.go(e.place); } } });
  go.classList.add('ft-liste-go');
  go.querySelector('.icon')?.replaceWith(htmlEl(FEET_ICON));
  const el = h('div', { class: 'ft-liste', role: 'group', 'aria-label': 'La liste de Lucie, today\'s errands' }, pinned, rows, go);
  const say = (e: Errand) => { void fr(e.say.fr); if (young) { void thenEn(e.say.en); void thenFr(e.say.fr); } else if (!o.frenchOnly) void thenEn(e.say.en); };
  function draw() {
    const { list, done } = errandsFor(c);
    el.classList.toggle('shut', !shown);
    pinned.setAttribute('aria-expanded', String(shown));
    pinned.querySelector('.ft-liste-n')!.textContent = `${done.filter(Boolean).length}/3`;
    go.hidden = open < 0;
    rows.replaceChildren(...list.map((e, k) => {
      const p = placeOf(e.place), pic = errandPic(e, c.displayName);
      const b = h('button', { class: `ft-errand${done[k] ? ' done' : ''}${open === k ? ' on' : ''}`, type: 'button', 'data-errand': String(k), 'data-place': e.place,
        'aria-label': `${e.say.en} ${done[k] ? 'Done' : `At ${p.en}`}`, style: `--c:${p.colour}` },
      h('span', { class: 'sign' }, htmlEl(p.sign)),
      h('span', { class: `pic n${e.n ?? 1}` }, ...Array.from({ length: e.n ?? 1 }, () => htmlEl(pic))),
      young ? null : h('b', { lang: 'fr' }, e.say.fr.replace(/^Achète /, '').replace(/^Trouve /, '').replace(/ ?[!?]$/, '')),
      h('span', { class: 'box' }, done[k] ? iconEl('tick') : null));
      b.addEventListener('click', () => { sfx('tap'); open = done[k] || open === k ? -1 : k; o.onOpen(); draw(); (rows.children[k] as HTMLElement)?.focus(); say(e); });
      return b;
    }));
  }
  function close() { open = -1; draw(); }
  draw();
  return { el, draw, close };
}

/** All three done: a postcard from Lucie. */
export function postcard(root: HTMLElement, c: Child, onClose: () => void): () => void {
  const bye = new Date().getDate() % 2 ? 'À demain !' : 'À bientôt !';
  let shut = false;
  const say = () => { void fr('Merci !'); void thenEn(c.displayName); void thenFr(bye); };
  const close = () => { if (shut) return; shut = true; window.removeEventListener('keydown', onKey, true); hush(); el.remove(); onClose(); };
  const el = h('div', { class: `ft-post${c.track === 'rocket' ? ' young' : ''}`, role: 'dialog', 'aria-label': 'A postcard from Lucie' },
    h('div', { class: 'ft-card-post' },
      h('div', { class: 'view', html: TOWN_PIC }),
      h('div', { class: 'back' }, h('span', { class: 'stamp', html: A.LUCIE }), h('p', { lang: 'fr' }, `Merci ${c.displayName} !`), h('p', { lang: 'fr' }, bye), h('i', { lang: 'fr' }, 'Lucie'))),
    h('div', { class: 'row' }, button({ icon: 'soundOn', aria: 'Hear it again', colour: 'white', big: true, onClick: say }), button({ icon: 'tick', aria: 'Lovely! Back to town', colour: 'green', big: true, onClick: close })));
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } };
  window.addEventListener('keydown', onKey, true);
  root.append(el);
  fanfare('part'); confettiBurst(el, { amount: 90 });
  void en('A postcard from Lucie!'); void thenFr('Merci !'); void thenEn(c.displayName); void thenFr(bye);
  (el.querySelector('.btn.green') as HTMLElement).focus();
  return close;
}

const INK = '#23324A';
export const LISTE_ICON = A.svg(`<rect x="12" y="10" width="40" height="50" rx="5" fill="#FFF8EC" stroke="${INK}" stroke-width="3"/><path d="M26 4v14a5 5 0 0 0 10 0V8a3 3 0 0 0-6 0v10" fill="none" stroke="#94A3B8" stroke-width="3" stroke-linecap="round"/><path d="M19 30l3 3 6-6M19 44l3 3 6-6" fill="none" stroke="#5DB143" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M33 31h12M33 45h12" stroke="#94A3B8" stroke-width="4" stroke-linecap="round"/>`);
const FEET_ICON = A.svg(`<g fill="#FFFFFF" stroke="${INK}" stroke-width="2.5"><path d="M14 40c-4-10-2-20 6-20s9 10 6 20c-1 5-10 5-12 0z"/><ellipse cx="20" cy="54" rx="5.5" ry="6"/><path d="M36 26c-4-10-2-20 6-20s9 10 6 20c-1 5-10 5-12 0z"/><ellipse cx="42" cy="40" rx="5.5" ry="6"/></g>`);
/** The square in the evening sun: houses, the fountain and the bunting. */
const house = (x: number, w: number, y: number, wall: string, door: string, aw: string) => `<path d="M${x - 3} ${y}l8-16h${w - 10}l8 16z" fill="#66768D"/><rect x="${x}" y="${y}" width="${w}" height="${150 - y}" fill="${wall}"/>${[0.18, 0.62].map((k) => `<rect x="${x + w * k}" y="${y + 12}" width="${w * 0.2}" height="16" rx="2" fill="#BFE6FF"/>`).join('')}<rect x="${x + w * 0.38}" y="118" width="${w * 0.26}" height="32" rx="6" fill="${door}"/><path d="M${x + 4} 108h${w - 8}l5 10H${x - 1}z" fill="${aw}"/>`;
export const TOWN_PIC = `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="320" height="200" fill="#BFE6FF"/><circle cx="262" cy="42" r="20" fill="#FFF1A8"/><path d="M20 40q10-14 24-6 10-12 22 0 14 0 12 12H18q-8-2 2-6z" fill="#FFFFFF"/>${house(14, 62, 74, '#FFF1A8', '#2EC4B6', '#F5A524')}${house(88, 76, 60, '#FFC2A1', '#3B5BDB', '#E5484D')}${house(176, 58, 78, '#C9A7FF', '#8B5CF6', '#F2729B')}${house(246, 62, 68, '#BFE6FF', '#23324A', '#3B5BDB')}<rect y="150" width="320" height="50" fill="#D9C9A8"/><ellipse cx="160" cy="176" rx="44" ry="13" fill="#B9AE9A"/><ellipse cx="160" cy="173" rx="37" ry="9" fill="#7DD3FC"/><path d="M160 173v-22M160 151q-14-4-18 14M160 151q14-4 18 14" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/><path d="M0 52q80 26 160 8t160-6" fill="none" stroke="#FFF8EC" stroke-width="2"/>${[20, 55, 90, 125, 160, 195, 230, 265, 300].map((x, k) => `<path d="M${x} ${58 + Math.sin(x / 52) * 7}h14l-7 14z" fill="${['#3B5BDB', '#FFFFFF', '#E5484D'][k % 3]}"/>`).join('')}</svg>`;
