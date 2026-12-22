/** Pipkin's jar of letter marbles: one for each word. Look inside, dress up, and the Jar Party every 25 words. */
import { sfx, tune } from '../../core/audio';
import { bits, isCalm } from '../../core/calm';
import { button, h } from '../../ui/dom';
import { confettiBurst } from '../celebrate';
import { speak } from '../speech';
import * as C from './cosmetics';
import { picFor } from './pics';
import { soundKind, startOf } from './phonics';
import type { Shop } from './shop';
import { layered } from './sprites';
import { toyLook } from './toys';

const LINE = 'stroke="#23324A" stroke-linejoin="round" stroke-linecap="round"';
/** The jar, with up to 60 marbles, the newest on top, each the colour of its word's first sound. */
export function jarPic(words: string[]): string {
  const show = words.slice(-60);
  const m = show.map((w, i) => {
    const row = Math.floor(i / 8), x = 28.5 + (i % 8) * 9 + (row % 2 ? 4.4 : 0), y = 113 - row * 8.4;
    const kind = soundKind(startOf(w)), cx = +(row % 2 && i % 8 === 7 ? x - 4 : x).toFixed(1);
    return layered('ww_machines', `marble_${kind}_still`, cx, +(y + 4.8).toFixed(1), 0.22, `<circle class="ww-m ${kind}" cx="${cx}" cy="${y.toFixed(1)}" r="4.8"/>`);
  }).join('');
  return `<svg viewBox="12 4 96 120" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M34 26h52c8 8 13 15 13 27v52a14 14 0 0 1-14 14H35a14 14 0 0 1-14-14V53c0-12 5-19 13-27z" fill="#BFE6FF" fill-opacity=".8"/>${m}`
    + `<path d="M34 26h52c8 8 13 15 13 27v52a14 14 0 0 1-14 14H35a14 14 0 0 1-14-14V53c0-12 5-19 13-27z" fill="none" ${LINE} stroke-width="3"/><path d="M30 54v44" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity=".8"/>`
    + layered('ww_machines', 'cork_still', 60, 25, 0.44, `<rect x="33" y="10" width="54" height="16" rx="4" fill="#A86B3C" ${LINE} stroke-width="3"/><path d="M42 18h36" stroke="#D9A066" stroke-width="3" stroke-linecap="round"/>`) + '</svg>';
}

/** Inside the jar: the newest words to hear, and the way to dressing up. */
export function openJar(shop: Shop): void {
  const { kit } = shop, w = shop.w(), { s, young } = kit;
  shop.go('jar');
  const words = [...w.jar].reverse().slice(0, 30);
  const chip = (word: string) => {
    const pic = young ? picFor(word) : null;
    const b = h('button', { class: `ww-chip ${soundKind(startOf(word))}`, type: 'button', 'data-word': word, 'aria-label': word }, pic ? h('span', { html: pic }) : null, h('b', {}, word));
    b.addEventListener('click', () => { sfx('pop'); void speak(word, { rate: 0.85 }); });
    return b;
  };
  const block = (word: string) => {
    const t = w.toys[word], look = toyLook(word, t), b = h('button', { class: look.cls, type: 'button', 'data-word': word, 'aria-label': word, html: look.html });
    b.addEventListener('click', () => { sfx('pop'); b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle'); void speak(t.days.length > 1 ? word : `${word}. Spell it again on another day to make it solid.`, { rate: 0.85 }); });
    return b;
  };
  const blocks = young ? [] : Object.keys(w.toys).filter((x) => !kit.pool().some((p) => p.w === x)).reverse().slice(0, 60);
  const dress = button({ icon: 'star', label: 'Dress up', colour: 'orange', big: true, onClick: () => openDressUp(shop) });
  dress.dataset.act = 'dress';
  const line = !words.length ? 'The jar is empty. Get a word right first time, and it goes in as a marble!' : young ? 'Here are your words. Tap one to hear it!' : 'Your newest words. Tap one to hear it.';
  s.main.replaceChildren(h('div', { class: 'ww-panel ww-jar-panel' },
    h('div', { class: 'ww-jar-side' }, h('div', { class: 'ww-jar-big', html: jarPic(w.jar) }), h('b', {}, String(w.jarTotal)), h('small', {}, w.jarTotal === 1 ? 'word' : 'words'), w.cosmetics.owned.length ? dress : null),
    h('div', { class: 'ww-jar-words' }, words.length ? h('div', { class: 'ww-chips' }, ...words.map(chip)) : kit.guide(line, 'pipkin'),
      blocks.length ? h('div', { class: 'ww-blocks' }, h('h3', {}, 'My word blocks'), ...blocks.map(block)) : null)));
  const say = () => void kit.talk(() => speak(line));
  s.setAgain(say); say();
  s.main.querySelector<HTMLElement>('button')?.focus();
}

/** Pick Pipkin's hat, Quill's glasses and the machines' paint, from the ones won. */
export function openDressUp(shop: Shop): void {
  const { kit } = shop, w = shop.w(), { s } = kit, own = w.cosmetics;
  shop.go('dress');
  const draw = (focus?: string) => {
    const row = (kind: C.Cosmetic['kind']) => {
      const mine = C.COSMETICS.filter((k) => k.kind === kind && own.owned.includes(k.id));
      if (!mine.length) return null;
      return h('div', { class: 'ww-dress-row' }, ...mine.map((k) => {
        const slot = C.slotOf(k), on = own[slot] === k.id;
        const b = h('button', { class: `ww-dress ${on ? 'on' : ''}`, type: 'button', 'data-id': k.id, 'aria-pressed': String(on), 'aria-label': k.name, html: C.preview(k) });
        b.addEventListener('click', () => {
          if (on) delete own[slot]; else own[slot] = k.id;
          shop.save(); sfx(on ? 'pop' : 'sparkle'); void speak(on ? `Off comes the ${k.name}.` : `The ${k.name}!`); draw(k.id);
        });
        return b;
      }));
    };
    s.main.replaceChildren(h('div', { class: 'ww-panel ww-dress-panel', style: paintOf(shop) },
      h('div', { class: 'ww-dress-who' }, h('span', { html: C.quill(own) }), h('span', { html: C.pipkin(own) })),
      h('div', { class: 'ww-dress-rows' }, row('hat'), row('glasses'), row('paint'))));
    (focus ? s.main.querySelector<HTMLElement>(`[data-id="${focus}"]`) : s.main.querySelector<HTMLElement>('.ww-dress'))?.focus();
  };
  draw();
  const say = () => void kit.talk(() => speak('Dressing up! Tap one to try it on.'));
  s.setAgain(say); say();
}
export const paintOf = (shop: Shop): string => { const p = C.cosmetic(shop.w().cosmetics.paint); return p ? `--ww-paint:${p.draw}` : ''; };

/** "a bobble hat", "some red paint". */
const a = (k: C.Cosmetic) => `${k.kind === 'hat' ? 'a' : 'some'} ${k.name}`;

/** Over the cabinet: Pipkin pops out, marbles fountain up, and there is something new to wear. */
export function jarParty(shop: Shop, cab: HTMLElement): void {
  const { kit } = shop, w = shop.w(), { s } = kit, on = kit.live();
  // Counted before it starts, so leaving half way loses nothing and it never comes twice
  const won = C.throwParty(w);
  shop.save();
  const kinds = ['consonant', 'vowel', 'digraph', 'trigraph'];
  const fountain = isCalm() ? [] : Array.from({ length: bits(60) }, (_, i) => h('i', { class: `ww-fount ${kinds[i % 4]}`, style: `--x:${Math.round((kit.r() - 0.5) * 520)}px;--y:${-Math.round(120 + kit.r() * 190)}px;--d:${(kit.r() * 1.1).toFixed(2)}s` }));
  const wear = button({ icon: 'tick', label: 'Put it on', colour: 'green', big: true, onClick: () => { if (won) w.cosmetics[C.slotOf(won)] = won.id; shop.save(); sfx('sparkle'); shop.home(); } });
  wear.dataset.act = 'wear';
  const later = button({ icon: 'back', label: won ? 'Later' : 'The workshop', colour: 'blue', big: true, onClick: () => shop.home() });
  later.dataset.act = 'later';
  const count = w.parties * C.PARTY_EVERY;
  const box = h('div', { class: 'ww-party', role: 'dialog', 'aria-label': 'Jar party' }, h('div', { class: 'ww-founts', 'aria-hidden': 'true' }, ...fountain),
    h('div', { class: 'ww-party-card' }, h('div', { class: 'ww-party-pics' }, h('span', { class: 'ww-party-pip', html: C.pipkin(w.cosmetics) }), won ? h('span', { class: 'ww-party-won', html: C.preview(won) }) : null),
      h('b', {}, `${count} words!`), won ? h('p', {}, `You won ${a(won)}.`) : null, h('div', { class: 'row' }, later, won ? wear : null)));
  cab.append(box);
  cab.querySelectorAll<HTMLElement>('.ww-cab > button, .ww-spot').forEach((b) => b.setAttribute('tabindex', '-1'));
  tune([0, 4, 7, 12, 16, 19, 24, 19, 24], { step: 0.09, type: 'sine' });
  confettiBurst(s.box, { amount: 30 });
  const say = () => void kit.talk(() => speak(`Jar party! ${count} words are in the jar!`), () => won && speak(`You won ${a(won)}! Do you want to put ${won.kind === 'glasses' ? 'them' : 'it'} on?`));
  s.setAgain(say); say();
  if (on()) (won ? wear : later).focus();
}
