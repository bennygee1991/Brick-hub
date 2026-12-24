/** The case board: a slot for each word, tied with string to a mystery friend who fills with colour, a slice for each clue found. */
import { h } from '../../ui/dom';
import { friendPic } from './friends';

export interface CaseBoard { el: HTMLElement; fill(i: number, word: string, first: boolean): void; /** Sends the card that was just found up to its slot. */ fly(from: Element | null, i: number): void }

export function caseBoard(title: string, words: string[], friend: string): CaseBoard {
  const n = words.length;
  const slots = words.map(() => h('span', { class: 'dt-slotcard' }));
  const colour = h('span', { class: 'dt-who-colour', html: friendPic(friend) });
  const who = h('span', { class: 'dt-who', style: '--done:0' }, h('span', { class: 'dt-who-grey', html: friendPic(friend) }), colour);
  const el = h('div', { class: 'dt-strip', role: 'img', 'aria-label': `${title}: ${n} clues to find` },
    h('b', { class: 'dt-strip-name' }, title), h('div', { class: 'dt-strip-slots' }, ...slots), who);
  let found = 0;
  return {
    el,
    fill(i, word, first) {
      const s = slots[i];
      if (!s || s.classList.contains('on')) return;
      s.textContent = word; s.classList.add('on', first ? 'star' : 'was');
      found++;
      who.style.setProperty('--done', String(found / n));
      who.classList.remove('bump'); void who.offsetWidth; who.classList.add('bump');
      el.setAttribute('aria-label', `${title}: ${found} of ${n} clues found`);
    },
    fly(from, i) {
      const to = slots[i];
      if (!from || !to || typeof from.animate !== 'function') return;
      const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
      if (!a.width || !b.width) return;
      const ghost = h('span', { class: 'dt-fly', style: `left:${a.x + a.width / 2}px;top:${a.y + a.height / 2}px` }, words[i]);
      (el.closest('.hw-round') ?? el).append(ghost);
      const x = b.x + b.width / 2 - a.x - a.width / 2, y = b.y + b.height / 2 - a.y - a.height / 2;
      ghost.animate([{ transform: 'translate(-50%, -50%) scale(1)' }, { transform: `translate(calc(-50% + ${x * 0.5}px), calc(-50% + ${y * 0.7 - 50}px)) scale(1.1)`, offset: 0.5 }, { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(.5)` }], { duration: 350, easing: 'ease-in-out' })
        .finished.catch(() => {}).then(() => ghost.remove());
    },
  };
}
