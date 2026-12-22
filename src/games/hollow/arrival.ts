/**
 * The card that greets you at the door when Pebblings have wishes: who is
 * wishing, and a picture of what for. Tap one to hear it. Then in you go.
 */
import { sfx } from '../../core/audio';
import { hush, sayAgainButton, speak } from '../../core/speak';
import { button, h } from '../../ui/dom';
import { GRANITE, PEBBLING, WISH_ICON } from './hud';
import type { HollowState } from './sim';
import { BOOK } from './storybook';
import { wish } from './wishes';

const VOICE = { rate: 0.85, voice: 'big' } as const;

export function openArrival(parent: HTMLElement, s: HollowState, on: { go(): void; book(): void }): { close: () => void } {
  let open = true;
  const n = s.wishes.length;
  const line = `Welcome back! ${n === 1 ? 'Somebody has a wish' : 'Your friends have wishes'} today. Tap a picture to hear.`;
  const close = (then?: () => void) => { if (!open) return; open = false; hush(); wrap.remove(); (then ?? on.go)(); };
  const tiles = s.wishes.map((w) => {
    const p = s.pebblings.find((q) => q.id === w.who)!, t = wish(w.id)!, says = t.say(p.name);
    const b = h('button', { class: 'hollow-wish', type: 'button', 'aria-label': says },
      h('span', { class: 'who', html: PEBBLING(p.hat, 'happy') }), h('span', { class: 'want', html: WISH_ICON[w.id] }), h('b', {}, p.name));
    b.addEventListener('click', () => { sfx('pop'); speak(says, { rate: 0.95 }); });
    return b;
  });
  const go = button({ label: 'Go in!', icon: 'play', colour: 'green', big: true, onClick: () => close() });
  const book = h('button', { class: 'hollow-bookbtn', type: 'button', 'aria-label': 'Open the Hollow Storybook', html: BOOK });
  book.addEventListener('click', () => { sfx('tap'); close(on.book); });
  const card = h('div', { class: 'card hollow-arrive', role: 'dialog', 'aria-label': 'Today\'s wishes' },
    h('div', { class: 'top' }, h('span', { class: 'face', html: GRANITE }), h('span', {}, line), sayAgainButton(() => speak(line, VOICE))),
    h('div', { class: 'wishes' }, ...tiles),
    h('div', { class: 'foot' }, book, go));
  const wrap = h('div', { class: 'panel hollow-arrival' }, card);
  parent.append(wrap);
  speak(line, VOICE);
  go.focus();
  return { close: () => close() };
}
