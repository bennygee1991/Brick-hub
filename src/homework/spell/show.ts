/**
 * The Friday Spelling Show: Ebony-Rose's own spelling lists as episodes on a toy stage. Warm-up (missing
 * letters), Main round (hear and spell), then the Final (all the words, marked at the end). The rounds
 * themselves are the Spelling Lists' own.
 */
import { sfx, tune } from '../../core/audio';
import { dayKey, type WordList } from '../../family/family';
import { activeLists, practiseOrder } from '../../family/wordLists';
import { button, h, htmlEl } from '../../ui/dom';
import { confettiBurst, fanfare } from '../celebrate';
import { countRound, shuffled, type Shell } from '../practice';
import { animalPic } from '../french/art';
import { speak } from '../speech';
import { pileWords, spellRound, SPELL_MODES, type SpellMode } from '../spellingLists';
import { STAR } from './art';
import { quill } from './cosmetics';
import { keepWords, toyLine } from './roundEnd';
import type { Shop } from './shop';

export interface Episode { id: string; name: string; words: string[]; list: WordList | null }
/** An episode never has more than this many words: a long list is shared out, the ones that need it most first. */
export const EPISODE = 12;
export const PILE = 'pile';

export function episodes(key: Parameters<typeof activeLists>[0], pile: string[]): Episode[] {
  const out: Episode[] = activeLists(key, 'spelling').filter((l) => l.words.length).map((l) => ({ id: l.id, name: l.name, words: l.words, list: l }));
  if (pile.length >= 3) out.unshift({ id: PILE, name: 'Tricky for me', words: pile, list: null });
  return out;
}
/** Which words are in each round. */
export function episodePlan(words: string[], order: (w: string[]) => string[], r: () => number): { warm: string[]; main: string[]; final: string[] } {
  const all = words.length <= EPISODE ? [...words] : order(words).slice(0, 10), mixed = shuffled(all, r), n = Math.min(5, Math.ceil(all.length / 2));
  return { warm: mixed.slice(0, n), main: mixed.slice(n).length ? mixed.slice(n) : mixed, final: shuffled(all, r) };
}
/** Nights until a day. */
export const sleeps = (to: string, from = dayKey()): number => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);
export const sleepLine = (n: number): string => (n <= 0 ? 'Your test is today!' : n === 1 ? '1 sleep to your test' : `${n} sleeps to your test`);

const TROPHY = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 8h28v14c0 10-6 17-14 17s-14-7-14-17z" fill="#FFD84D" stroke="#23324A" stroke-width="3"/><path d="M18 13H8c0 10 4 15 12 16M46 13h10c0 10-4 15-12 16" fill="none" stroke="#23324A" stroke-width="3"/><path d="M28 39h8v8h-8z" fill="#F5A524" stroke="#23324A" stroke-width="3"/><rect x="18" y="47" width="28" height="10" rx="3" fill="#A86B3C" stroke="#23324A" stroke-width="3"/></svg>`;
const CLOCK = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="34" r="22" fill="#FFF8EC" stroke="#23324A" stroke-width="4"/><path d="M32 20v14l9 6" fill="none" stroke="#F2729B" stroke-width="5" stroke-linecap="round"/><path d="M12 14l8-7M52 14l-8-7" stroke="#23324A" stroke-width="5" stroke-linecap="round"/></svg>`;

export function openShow(shop: Shop): void {
  const { kit } = shop, { s, c, r } = kit;

  /** The stage: a sign at the top, the floor for the game, and the audience. */
  const stage = (sign: (HTMLElement | null)[], ...floor: HTMLElement[]) => {
    const crowd = h('div', { class: 'ww-crowd', 'aria-hidden': 'true' }, ...(['chien', 'lapin', 'chat', 'canard', 'oiseau', 'chien'] as const).map((a, i) => h('span', { style: `--i:${i}`, html: animalPic(a, i === 5 ? '#A86B3C' : undefined) })));
    const el = h('div', { class: 'ww-stage' }, h('div', { class: 'ww-stage-top' }, h('span', { class: 'ww-host', html: quill(shop.w().cosmetics) }), ...sign), h('div', { class: 'ww-floor' }, ...floor), crowd, h('i', { class: 'ww-curtain l', 'aria-hidden': 'true' }), h('i', { class: 'ww-curtain r', 'aria-hidden': 'true' }));
    s.main.replaceChildren(el);
    return { el, clap(big: boolean) { crowd.classList.remove('clap', 'big'); void crowd.offsetWidth; crowd.classList.add('clap'); if (big) { crowd.classList.add('big'); sfx('cheer'); } } };
  };
  const wipe = () => { const el = s.main.querySelector('.ww-stage'); el?.classList.add('shut'); sfx('whoosh'); };

  function pick(say?: string) {
    shop.go('show');
    const eps = episodes(c.key, pileWords(c)), w = shop.w(), today = dayKey();
    const next = activeLists(c.key, 'spelling').filter((l) => l.testDate && l.testDate >= today).sort((a, b) => (a.testDate! < b.testDate! ? -1 : 1))[0];
    const nights = next ? sleeps(next.testDate!) : null, clock = nights !== null && nights <= 14 ? h('div', { class: 'ww-clock' }, htmlEl(CLOCK), h('b', {}, sleepLine(nights))) : null;
    const cards = eps.map((e) => {
      const got = w.shows[e.id], n = Math.min(e.words.length, e.words.length <= EPISODE ? EPISODE : 10);
      const b = h('button', { class: `ww-ep ${e.id === next?.id ? 'soon' : ''} ${e.list ? '' : 'pile'}`, type: 'button', 'data-list': e.id }, h('b', {}, e.name), h('span', {}, `${e.words.length} words`), got ? h('span', { class: 'ww-best', 'aria-label': `Best ${got.best}` }, h('i', { html: STAR }), `Best ${got.best} of ${n}`) : null, got?.trophy ? h('i', { class: 'ww-trophy', role: 'img', 'aria-label': 'Trophy', html: TROPHY }) : null);
      b.addEventListener('click', () => { sfx('tap'); play(e); });
      return b;
    });
    const back = eps.length ? button({ icon: 'book', label: 'Backstage', colour: 'orange', onClick: () => backstage() }) : null;
    if (back) back.dataset.act = 'backstage';
    const line = say ?? (!eps.length ? 'There are no spelling lists yet. A grown-up can add one in the grown-ups area.' : `Welcome to the Friday Spelling Show!${clock ? ` ${sleepLine(nights!)}.` : ''} Pick an episode!`);
    stage([h('b', { class: 'ww-show-sign' }, 'The Friday Spelling Show'), clock, h('div', { class: 'spacer' }), back], eps.length ? h('div', { class: 'ww-eps' }, ...cards) : h('p', { class: 'ww-none' }, line));
    const tell = () => void kit.talk(() => speak(line));
    s.setAgain(tell); tell();
    cards[0]?.focus();
  }

  /** One of the Spelling Lists' rounds, played on the stage. */
  function round(e: Episode, mode: SpellMode, words: string[], sign: string, then: (right: number, got: { word: string; ok: boolean }[]) => void, onRight?: (w: string) => void) {
    const on = shop.go('show', () => pick()), head = h('div', { class: 'ww-show-head' }, h('b', { class: 'ww-show-sign' }, sign), h('i')), floor = h('div', { class: 'ww-play hw-main' });
    const st = stage([head], floor);
    let streak = 0, last = -1;
    const inner: Shell = { ...s, head, main: floor };
    const off = spellRound(inner, {
      c, mode, plan: words, sentences: e.list?.sentences ?? {}, rng: r, live: on,
      onRight(w) { onRight?.(w); const i = words.indexOf(w); streak = i === last + 1 ? streak + 1 : 1; last = i; if (mode !== 'test') st.clap(streak % 3 === 0); },
      onTicket: (t) => shop.ticket(t),
      onEnd: (right, results) => { if (on()) then(right, results); },
    });
    shop.leaving(off);
  }

  function play(e: Episode) {
    const plan = episodePlan(e.words, (w) => practiseOrder(c.key, w), r), right: string[] = [];
    const between = (say: string, go: () => void) => { const on = kit.live(); wipe(); void speak(say); setTimeout(() => { if (on()) go(); }, 1100); };
    const got = (w: string) => { right.push(w); };
    round(e, 'missing', plan.warm, 'Warm-up', () => between('What a warm-up! Now for the main round.', () =>
      round(e, 'hear', plan.main, 'Main round', () => between("And now, the final! Spell every word. I'll mark them at the end.", () =>
        round(e, 'test', plan.final, 'The final', (n, results) => finish(e, n, plan.final.length, results, right), got)), got)), got);
  }

  function finish(e: Episode, n: number, of: number, results: { word: string; ok: boolean }[], right: string[]) {
    shop.go('show', () => pick());
    const w = shop.w(), had = w.shows[e.id], win = n === of, best = n > (had?.best ?? -1);
    w.shows[e.id] = { best: Math.max(n, had?.best ?? 0), trophy: win || !!had?.trophy };
    w.rounds++;
    // A word has to be right in the final to count for its block
    const ok = new Set(results.filter((x) => x.ok).map((x) => x.word)), { made } = keepWords(shop, right.filter((x) => ok.has(x)));
    shop.save();
    const t = countRound(c); if (t) shop.ticket(t);
    const line = win ? 'Every word right! You win the trophy!' : n >= of / 2 ? 'What a show! The crowd loved it.' : 'Well done for finishing the show! The tricky ones will come back.';
    const blocks = toyLine(made, false);
    const back = button({ icon: 'back', label: 'The show', colour: 'blue', big: true, onClick: () => pick() });
    const again = button({ icon: 'play', label: 'Again', colour: 'green', big: true, onClick: () => play(e) });
    const st = stage([h('b', { class: 'ww-show-sign' }, e.name)], h('div', { class: 'ww-show-end' },
      h('div', { class: 'ww-score', role: 'img', 'aria-label': `${n} of ${of}` }, win ? h('i', { class: 'ww-trophy big', html: TROPHY }) : null, h('div', { class: 'ww-score-stars' }, ...Array.from({ length: of }, (_, i) => h('span', { class: i < n ? 'on' : '', style: `--i:${i}`, html: STAR })))),
      h('p', { class: 'dt-reveal-line' }, line), h('p', { class: 'dt-small' }, `${n} of ${of} right in the final.${best && had ? ' A new best!' : ''}${blocks ? ` ${blocks}` : ''}`),
      h('div', { class: 'ww-marks' }, ...results.map((x) => h('span', { class: x.ok ? 'good' : 'again' }, x.word))),
      h('div', { class: 'row' }, back, again)));
    st.clap(true); fanfare(win ? 'world' : 'part'); if (n >= of / 2) confettiBurst(s.box, { amount: win ? 70 : 40 });
    if (win) tune([0, 4, 7, 12, 7, 12], { step: 0.12 });
    const say = () => void kit.talk(() => speak(line), () => blocks && speak(blocks));
    s.setAgain(say); say(); back.focus();
  }

  /** Practice that isn't scored: look, say, cover, write, check; and unjumble. */
  function backstage() {
    shop.go('show', () => pick());
    const eps = episodes(c.key, pileWords(c)), modes = SPELL_MODES.filter((m) => m.id === 'lscwc' || m.id === 'unjumble');
    let e = eps[0];
    const chips = eps.map((x, i) => { const b = h('button', { class: 'ww-tab', type: 'button', 'aria-selected': String(!i), 'data-list': x.id, style: '--c:#F2729B' }, x.name); b.addEventListener('click', () => { sfx('tap'); e = x; chips.forEach((y) => y.setAttribute('aria-selected', String(y === b))); }); return b; });
    const btns = modes.map((m) => {
      const b = h('button', { class: 'ww-ep', type: 'button', 'data-mode': m.id }, h('i', { class: 'ww-mode', html: m.icon }), h('b', {}, m.name));
      b.addEventListener('click', () => { sfx('tap'); void speak(m.say); round(e, m.id, practiseOrder(c.key, e.words).slice(0, 6), 'Backstage', () => backstageDone()); });
      return b;
    });
    stage([h('b', { class: 'ww-show-sign' }, 'Backstage practice')], h('div', { class: 'ww-tabs' }, ...chips), h('div', { class: 'ww-eps' }, ...btns));
    const say = () => void kit.talk(() => speak('Backstage! Practise any words you like. Nobody is keeping score.'));
    s.setAgain(say); say(); btns[0].focus();
  }
  function backstageDone() { sfx('ding'); pick('Good practice! Ready for a show?'); }
  pick();
}
