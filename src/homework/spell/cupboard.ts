/**
 * Ezra's Sound Cupboard: a shelf for each set of sounds school teaches, the first at the bottom. On each are
 * its sound friends and the toys of its words. When school gets to a new set, its doors open with a Shelf Party.
 */
import { sfx } from '../../core/audio';
import { isCalm } from '../../core/calm';
import { button, h } from '../../ui/dom';
import { speak } from '../speech';
import { buildItem } from './games/build';
import { firstSoundItem } from './games/firstSound';
import { picFor } from './pics';
import { playSound, PWORDS, SETS, soundKind, type Sound } from './phonics';
import type { WorkshopState } from './save';
import type { Shop } from './shop';
import { toyLook } from './toys';

/** He knows a sound: right three times, and far more than wrong. */
export const known = (w: WorkshopState, id: string): boolean => { const r = w.sounds[id]; return !!r && r.right >= 3 && r.right > r.wrong * 2; };
export const shines = (w: WorkshopState, set: number): boolean => SETS[set].sounds.length > 0 && SETS[set].sounds.every((s) => known(w, s.id));

/** Is there a shelf he hasn't seen opened? A child's very first visit counts the ones so far as seen. */
export function newShelf(w: WorkshopState, set: number): number | null {
  if (!w.shelves.length && !w.rounds) { w.shelves = Array.from({ length: set + 1 }, (_, i) => i); return null; }
  return set > Math.max(-1, ...w.shelves) ? set : null;
}

const jiggle = (b: HTMLElement) => { b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle'); };

export function openCupboard(shop: Shop, party: number | null = null): void {
  const { kit } = shop, w = shop.w(), { s, c } = kit, upTo = kit.set(), on = shop.go('cupboard');
  const buddy = (sd: Sound) => {
    const b = h('button', { class: `ww-buddy ww-sound ${soundKind(sd.g)} ${known(w, sd.id) ? 'known' : ''}`, type: 'button', 'data-sound': sd.id, 'aria-label': `Sound ${sd.g}` }, h('b', {}, sd.g), h('span', { html: picFor(sd.key) ?? '' }));
    b.addEventListener('click', () => { jiggle(b); void kit.talk(() => playSound(c, sd.id), () => speak(sd.key, { rate: 0.8 })); });
    return b;
  };
  const toy = (word: string) => {
    const t = w.toys[word], look = toyLook(word, t), b = h('button', { class: look.cls, type: 'button', 'data-word': word, 'aria-label': word, html: look.html });
    b.addEventListener('click', () => { jiggle(b); sfx('pop'); void kit.talk(() => speak(word, { rate: 0.8 }), () => t && t.days.length < 2 && speak('Make it again on another day!')); });
    return b;
  };
  const shelves = SETS.map((set, i) => {
    if (i > upTo) return h('div', { class: 'ww-shelfrow shut', 'data-shelf': String(i), 'aria-label': 'Not opened yet' }, h('i'), h('i'));
    return h('div', { class: `ww-shelfrow ${shines(w, i) ? 'shines' : ''} ${i === party ? 'opening' : ''}`, 'data-shelf': String(i), 'aria-label': set.name },
      set.sounds.length ? null : h('span', { class: 'ww-sign' }, 'Longer words'), ...set.sounds.map(buddy), ...PWORDS.filter((p) => p.set === i).map((p) => toy(p.w)),
      i === party ? h('span', { class: 'ww-doors', 'aria-hidden': 'true' }, h('i'), h('i')) : null);
  }).reverse();
  const cup = h('div', { class: 'ww-cupboard' }, ...shelves);
  const meet = party !== null && SETS[party].sounds.length ? button({ icon: 'play', label: 'Meet the sounds', colour: 'green', big: true, onClick: () => shop.extra('meet', meetItems(shop, party)) }) : null;
  if (meet) meet.dataset.act = 'meet';
  s.main.replaceChildren(h('div', { class: 'ww-panel ww-cup-panel' }, cup, meet ? h('div', { class: 'ww-meet' }, meet) : null));
  const row = cup.querySelector<HTMLElement>(`[data-shelf="${party ?? upTo}"]`)!;
  row.scrollIntoView?.({ block: 'center' });
  const ask = () => void kit.talk(() => speak('Here are your sound friends. Tap one to hear it!'));
  s.setAgain(ask);
  if (party === null) { ask(); row.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }); return; }

  // Seen from the moment it starts, so it plays once
  w.shelves = [...new Set([...w.shelves, ...Array.from({ length: party + 1 }, (_, i) => i)])];
  w.buddies = [...new Set([...w.buddies, ...SETS[party].sounds.map((x) => x.id)])];
  shop.save();
  const friends = [...row.querySelectorAll<HTMLElement>('.ww-buddy')];
  if (!isCalm()) friends.forEach((f) => f.classList.add('hiding'));
  sfx('whoosh');
  void kit.talk(
    () => speak(friends.length ? "New sounds! Let's play with them!" : 'A new shelf! These are longer words.'),
    ...friends.map((f, i) => () => { f.classList.remove('hiding'); jiggle(f); sfx('pop'); return playSound(c, SETS[party].sounds[i].id); }),
  ).then(() => { if (on()) friends.forEach((f) => f.classList.remove('hiding')); });
  (meet ?? row.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
}

/** Three quick ones with only the new shelf's words: two to listen for, and one to build. */
function meetItems(shop: Shop, set: number) {
  const { kit } = shop, fresh = new Set(SETS[set].sounds.map((x) => x.g)), words = PWORDS.filter((p) => p.set === set);
  const starts = words.filter((p) => fresh.has(p.parts[0])), a = starts[Math.floor(kit.r() * starts.length)] ?? words[0], b = starts.find((p) => p.parts[0] !== a.parts[0]) ?? words.find((p) => p !== a) ?? a;
  const last = words.find((p) => p !== a && p !== b) ?? a;
  return [firstSoundItem(kit, a), firstSoundItem(kit, b), buildItem(kit, last)];
}
