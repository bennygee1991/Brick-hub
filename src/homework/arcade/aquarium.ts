/** Ezra's aquarium: the tricky words he has caught in Word Fishing. Tap a fish and it says its word. */
import { sfx } from '../../core/audio';
import { h } from '../../ui/dom';
import type { Child } from '../../family/family';
import { sayWord } from '../trickyWords';
import { FISH, TANK, fishSvg } from './games/wordFishing';
import { arcadeOf } from './state';

export const AQUARIUM_FISH = 12;

/** The words he has caught most, the most caught first. */
export const caughtWords = (c: Child): string[] => {
  const tank = arcadeOf(c).aquarium ?? {};
  return Object.keys(tank).sort((a, b) => tank[b] - tank[a] || a.localeCompare(b)).slice(0, AQUARIUM_FISH);
};

const colourOf = (i: number) => FISH[i % FISH.length];

/** The little tank by the door, with his fish in it. */
export function tankButton(c: Child, open: () => void): HTMLElement {
  const words = caughtWords(c);
  const b = h('button', { class: 'la-tank', type: 'button', 'aria-label': `Your aquarium: ${words.length} fish` },
    h('span', { html: TANK }), h('span', { class: 'wf-in', 'aria-hidden': 'true', html: words.map((_, i) => fishSvg(colourOf(i))).join('') }));
  b.addEventListener('click', () => { sfx('splash'); open(); });
  return b;
}

/** The big tank. */
export function bigTank(c: Child): HTMLElement {
  return h('div', { class: 'la-aqua' }, ...caughtWords(c).map((w, i) => {
    const b = h('button', { class: 'la-aqua-fish', type: 'button', 'data-word': w, 'aria-label': w },
      h('span', { class: 'wf-fish la-drift', style: `--i:${i}` }, h('span', { class: 'wf-side', html: fishSvg(colourOf(i)) }), h('b', { class: w.length > 5 ? 'long' : '' }, w)));
    b.addEventListener('click', () => { sfx('gloop'); void sayWord(c, w); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); });
    return b;
  }));
}
