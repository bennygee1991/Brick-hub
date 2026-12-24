/**
 * The arcade floor: a row of cabinets along a lilac wall, and Penny on the carpet. Tap a cabinet and
 * she rolls over to it, says its name, and it opens.
 */
import { sfx } from '../../core/audio';
import { isCalm } from '../../core/calm';
import { dress } from '../../core/spriteImage';
import type { Child } from '../../family/family';
import { button, h } from '../../ui/dom';
import { speak } from '../speech';
import { smallStars } from '../stars';
import { tankButton } from './aquarium';
import { clawScreen } from './games/claw';
import { pennyIn } from './prizeArt';
import { cabinetColour } from './prizes';
import * as A from './art';
import type { Cabinet } from './cabinets';
import { arcadeOf, cabinetPlays, cabinetStars, floorBest, plaqueFor, scoreKey } from './state';

const ROLL = 400;

export interface FloorOpts {
  child: Child;
  young: boolean;
  cabinets: Cabinet[];
  line: string;
  open(cab: Cabinet): void;
  /** Opens Ezra's aquarium. */
  aquarium(): void;
  /** Opens the Prize Counter. */
  prizes(): void;
  /** Runs `fn` after this many seconds, unless the floor has gone. */
  after(seconds: number, fn: () => void): void;
}

export interface Floor { el: HTMLElement; focus(): void; say(line: string): void }

/** The stars, bests or number waiting under a cabinet's picture. Ezra never sees a score. */
function underneath(c: Child, cab: Cabinet, young: boolean): HTMLElement[] {
  const st = arcadeOf(c);
  if (cab.id === 'review') return [h('span', { class: 'la-cab-note' }, st.misses.length ? `${st.misses.length} to try` : 'All clear')];
  const out = [smallStars(cabinetStars(st.scores, cab.id))];
  if (young) return out;
  const best = floorBest(st.scores, cab.id), timed = st.scores[scoreKey(cab.id, 'challenge', true)];
  if (best || timed) out.push(h('span', { class: 'la-cab-bests' },
    best ? h('small', { class: 'la-cab-note' }, h('span', { class: 'la-cab-word' }, 'Best '), `${best.best} / ${best.out}`) : null,
    timed ? h('small', { class: 'la-cab-note timed', 'aria-label': `Best on the clock: ${timed.best}` }, h('span', { html: A.WATCH }), String(timed.best)) : null));
  return out;
}

export function buildFloor(o: FloorOpts): Floor {
  const st = arcadeOf(o.child);
  let line = o.line, going = false;
  const bubble = h('div', { class: 'nr-bubble la-bubble', role: 'status' }, line);
  const penny = h('button', { class: 'la-penny', type: 'button', 'aria-label': 'Penny' }, h('span', { class: 'la-penny-body', html: pennyIn(st.hat) }));
  const say = (t: string) => { line = t; bubble.textContent = t; void speak(t); };
  penny.addEventListener('click', () => { sfx('ding'); void speak(line); });

  const cards: HTMLElement[] = o.cabinets.map((cab) => {
    const plaque = plaqueFor(cabinetPlays(st.scores, cab.id));
    const b = h('button', { class: `la-cab${plaque ? ` ${plaque}` : ''}${cab.id === 'review' && !st.misses.length ? ' empty' : ''}`, type: 'button', 'data-cab': cab.id, style: `--cab:${cab.colour}` },
      h('span', { class: 'la-cab-pic', html: A.bigCabinet(cabinetColour(o.child, cab), cab.id === 'review' ? clawScreen(st.misses.length) : cab.screen, plaque) }),
      h('span', { class: 'la-cab-words' }, h('b', {}, cab.name), ...underneath(o.child, cab, o.young)));
    b.addEventListener('click', () => { if (going) return; sfx('tap'); rollTo(b, cab); });
    return b;
  });
  const row = h('div', { class: 'la-cabs', role: 'group', 'aria-label': 'Cabinets', style: `--n:${cards.length}` }, ...cards);

  /** Penny rolls along the carpet to the cabinet, then it opens. */
  function rollTo(card: HTMLElement, cab: Cabinet): void {
    if (cab.id === 'review' && !st.misses.length) { say('Nothing to try again. Brilliant!'); return; }
    if (cab.id === 'review') { bubble.textContent = `${st.misses.length} to try!`; void speak(`${st.misses.length} to try!`); }
    if (isCalm() || !penny.animate) { o.open(cab); return; }
    going = true;
    if (cab.id !== 'review') void speak(cab.name);
    const from = penny.getBoundingClientRect(), to = card.getBoundingClientRect(), dx = to.left + to.width / 2 - from.left - from.width / 2;
    penny.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dx}px)` }], { duration: ROLL, easing: 'ease-in-out', fill: 'forwards' });
    penny.firstElementChild!.animate([{ transform: 'rotate(0)' }, { transform: `rotate(${Math.sign(dx) * 360}deg)` }], { duration: ROLL, easing: 'ease-in-out' });
    sfx('spin');
    o.after(ROLL / 1000, () => o.open(cab));
  }

  // Big arrows, for a row wider than the screen
  const slide = (d: number) => { sfx('whoosh'); row.scrollBy({ left: d * row.clientWidth * 0.7, behavior: isCalm() ? 'auto' : 'smooth' }); };
  const back: HTMLElement = button({ icon: 'back', aria: 'More cabinets that way', colour: 'white', round: true, onClick: () => slide(-1) });
  const on: HTMLElement = button({ icon: 'play', aria: 'More cabinets this way', colour: 'white', round: true, onClick: () => slide(1) });
  back.classList.add('la-arrow', 'l'); on.classList.add('la-arrow', 'r');
  const arrows = () => {
    const more = row.scrollWidth - row.clientWidth;
    back.hidden = row.scrollLeft < 8; on.hidden = row.scrollLeft > more - 8;
  };
  row.addEventListener('scroll', arrows, { passive: true });

  // Left and right walk along the row
  row.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, at = cards.indexOf(document.activeElement as HTMLElement);
    if (!d || at < 0) return;
    e.preventDefault();
    cards[Math.max(0, Math.min(cards.length - 1, at + d))].focus();
  });

  const counter = h('button', { class: 'la-tocounter', type: 'button', 'aria-label': 'Prize Counter' }, h('span', { html: A.COUNTER }));
  counter.addEventListener('click', () => { if (going) return; sfx('tap'); o.prizes(); });

  const el = h('div', { class: 'la-floor' }, h('div', { class: 'la-bulbs', 'aria-hidden': 'true' }), h('div', { class: 'la-row' }, back, row, on), h('div', { class: 'la-carpet' }, penny, bubble, ...(o.young ? [tankButton(o.child, o.aquarium)] : []), counter));
  void dress(el);
  return {
    el, say,
    focus() {
      const last = cards.find((b) => b.dataset.cab === st.last) ?? cards[0];
      last.scrollIntoView?.({ inline: 'center', block: 'nearest' });
      last.focus({ preventScroll: true });
      arrows();
    },
  };
}
