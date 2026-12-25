/**
 * Spelling Lists (Ebony-Rose): pick a list (or the "tricky for me" pile),
 * then a game: Hear and spell, Look Say Cover Write Check, Missing letters,
 * Unjumble, or a Practice test that reads every word and marks it at the end.
 * Words spelt wrong go on the "tricky for me" pile and come first next time.
 */
import { sfx } from '../core/audio';
import { progressFor, type Child, type Ticket, type WordList } from '../family/family';
import { activeLists, practiseOrder, recordWord, testSoon } from '../family/wordLists';
import { button, h, htmlEl, iconEl } from '../ui/dom';
import { ACTIVITY_ICONS } from './activities';
import { countAnswer, countRound, endCard, shell, shuffled, type Shell } from './practice';
import { speak } from './speech';

export type SpellMode = 'hear' | 'lscwc' | 'missing' | 'unjumble' | 'test';

const svg = (b: string) => `<svg viewBox="0 0 64 64" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
export const SPELL_MODES: { id: SpellMode; name: string; icon: string; say: string }[] = [
  { id: 'hear', name: 'Hear and spell', say: 'Listen to the word, then spell it.', icon: svg(`<path d="M22 46c-6-4-10-10-10-18a18 18 0 0 1 36 0c0 8-6 10-8 14s-2 12-10 12c-5 0-7-3-8-5" fill="none" stroke="#F2729B" stroke-width="6" stroke-linecap="round"/><path d="M24 28a8 8 0 0 1 16 0c0 4-4 5-4 9" fill="none" stroke="#F2729B" stroke-width="5" stroke-linecap="round"/>`) },
  { id: 'lscwc', name: 'Look, say, cover, write, check', say: 'Look at the word, say it, cover it, write it, then check.', icon: svg(`<path d="M4 32c8-12 18-18 28-18s20 6 28 18c-8 12-18 18-28 18S12 44 4 32z" fill="#fff" stroke="#3BA7E8" stroke-width="5"/><circle cx="32" cy="32" r="10" fill="#3BA7E8"/><circle cx="35" cy="29" r="3" fill="#fff"/>`) },
  { id: 'missing', name: 'Missing letters', say: 'Fill in the missing letters.', icon: svg(`<rect x="4" y="18" width="16" height="24" rx="4" fill="#7BC74D"/><rect x="24" y="18" width="16" height="24" rx="4" fill="#fff" stroke="#7BC74D" stroke-width="3" stroke-dasharray="5 4"/><rect x="44" y="18" width="16" height="24" rx="4" fill="#7BC74D"/><path d="M28 50h8" stroke="#23324A" stroke-width="4" stroke-linecap="round"/>`) },
  { id: 'unjumble', name: 'Unjumble', say: 'Put the letters in the right order.', icon: svg(`<rect x="6" y="10" width="18" height="18" rx="4" fill="#F5A524" transform="rotate(-12 15 19)"/><rect x="38" y="8" width="18" height="18" rx="4" fill="#8B5CF6" transform="rotate(10 47 17)"/><rect x="22" y="36" width="18" height="18" rx="4" fill="#3BA7E8" transform="rotate(-6 31 45)"/>`) },
  { id: 'test', name: 'Practice test', say: 'A practice test. I will say each word. Spell it, and I will mark them all at the end.', icon: svg(`<rect x="10" y="6" width="44" height="52" rx="6" fill="#fff" stroke="#23324A" stroke-width="4"/><path d="M18 20l4 4 8-8M18 36l4 4 8-8" stroke="#7BC74D" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M36 20h10M36 36h10M18 50h28" stroke="#23324A" stroke-width="4" stroke-linecap="round"/>`) },
];

const PILE_ICON = svg(`<rect x="8" y="34" width="48" height="12" rx="4" fill="#F2729B"/><rect x="12" y="22" width="40" height="12" rx="4" fill="#F2729B"/><rect x="16" y="10" width="32" height="12" rx="4" fill="#F2729B"/>`);
const ROUND = 10;

/** The words a child has on their "tricky for me" pile, in any active list. */
export function pileWords(c: Child): string[] {
  const p = progressFor(c.key);
  const out = new Map<string, string>();
  for (const l of activeLists(c.key, 'spelling')) for (const w of l.words) if (p.words[w.toLowerCase()]?.pile) out.set(w.toLowerCase(), w);
  return [...out.values()];
}

const niceDate = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

export function openSpelling(parent: HTMLElement, o: { child: Child; rng?: () => number; /** A word was spelt right first time. */ onRight?: (word: string) => void; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  const c = o.child;
  const r = o.rng ?? Math.random;
  let ticket: Ticket | null = null;
  let closed = false;
  let offKeys: (() => void) | null = null;
  const s = shell(parent, { title: 'Spellings', icon: ACTIVITY_ICONS.spell, colour: '#F2729B', cls: 'spell', onClose: () => leave() });
  const leave = () => { if (closed) return; closed = true; offKeys?.(); window.removeEventListener('keydown', onEsc); s.close(); o.onClose({ ticket }); };
  const onEsc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !offKeys) { e.preventDefault(); if (s.main.querySelector('.spell-lists')) leave(); else chooseList(); } };
  window.addEventListener('keydown', onEsc);

  // ---------------------------------------------------------------- 1. pick a list
  function chooseList() {
    offKeys?.(); offKeys = null;
    const lists = activeLists(c.key, 'spelling');
    const pile = pileWords(c);
    if (!lists.length) {
      s.main.replaceChildren(h('div', { class: 'hw-end' }, h('div', { class: 'hw-big', html: ACTIVITY_ICONS.spell }), h('p', {}, 'No spelling lists yet. A grown-up can add one in the grown-ups area.')));
      void speak('No spelling lists yet. Ask a grown-up to add one.');
      return;
    }
    const soon = testSoon(c.key);
    const cards = lists.map((l) => {
      const p = progressFor(c.key);
      const done = l.words.filter((w) => (p.words[w.toLowerCase()]?.streak ?? 0) >= 2).length;
      const b = h('button', { class: `spell-list ${soon?.id === l.id ? 'soon' : ''}`, type: 'button', 'data-list': l.id },
        h('b', {}, l.name),
        h('span', {}, `${l.words.length} words${l.testDate ? ` · test ${niceDate(l.testDate)}` : ''}`),
        h('i', { class: 'spell-bar', style: `--f:${l.words.length ? done / l.words.length : 0}` }));
      b.addEventListener('click', () => { sfx('tap'); chooseGame(l.name, l.words, l); });
      return b;
    });
    if (pile.length) {
      const b = h('button', { class: 'spell-list pile', type: 'button', 'data-list': 'pile' }, htmlEl(PILE_ICON), h('b', {}, 'Tricky for me'), h('span', {}, `${pile.length} word${pile.length === 1 ? '' : 's'} to try again`));
      b.addEventListener('click', () => { sfx('tap'); chooseGame('Tricky for me', pile, null); });
      cards.unshift(b);
    }
    s.main.replaceChildren(h('div', { class: 'spell-lists' }, h('div', { class: 'hw-asked' }, 'Pick a list'), ...cards));
    s.setAgain(() => void speak(soon ? `Your spelling test is on ${niceDate(soon.testDate!)}. Pick a list.` : 'Pick a list to practise.'));
    if (soon) void speak(`Spelling test on ${new Date(`${soon.testDate}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long' })}! Let's practise.`);
    (cards[0] as HTMLElement).focus();
  }

  // ---------------------------------------------------------------- 2. pick a game
  function chooseGame(name: string, words: string[], list: WordList | null) {
    const btns = SPELL_MODES.map((m) => {
      const b = h('button', { class: 'spell-mode', type: 'button', 'data-mode': m.id }, htmlEl(m.icon), h('span', {}, m.name));
      b.addEventListener('click', () => { sfx('tap'); play(m.id, words, list); });
      return b;
    });
    const back = button({ icon: 'back', label: 'Lists', colour: 'white', onClick: chooseList });
    s.main.replaceChildren(h('div', { class: 'spell-games' }, h('div', { class: 'hw-asked' }, name), h('div', { class: 'spell-mode-grid' }, ...btns), h('div', { class: 'row' }, back)));
    s.setAgain(() => void speak('Pick a game.'));
    btns[0].focus();
  }

  // ---------------------------------------------------------------- 3. play
  function play(mode: SpellMode, words: string[], list: WordList | null) {
    const m = SPELL_MODES.find((x) => x.id === mode)!;
    // A practice test reads at most 20 words (a long list, like the Year 3 and 4 words, would take too long)
    const plan = mode === 'test' ? shuffled(words, r).slice(0, 20) : practiseOrder(c.key, words).slice(0, ROUND);
    offKeys = spellRound(s, {
      c, mode, plan, sentences: list?.sentences ?? {}, rng: r,
      onRight: o.onRight,
      onTicket: (t) => { ticket = t; s.toast('You earned a train ticket!'); sfx('cheer'); },
      onEnd: (right, results) => {
        offKeys = null;
        const t = countRound(c);
        if (t) ticket = t;
        const extra = mode === 'test' ? h('div', { class: 'spell-results' }, ...results.map((x) => h('div', { class: x.ok ? 'good' : 'bad' }, iconEl(x.ok ? 'tick' : 'cross'), h('b', {}, x.word), x.ok ? null : h('s', {}, x.given || '—')))) : null;
        endCard(s, { right, total: plan.length, headline: mode === 'test' ? `${right} out of ${plan.length}` : undefined, extra, ticket, onBack: () => chooseGame(list?.name ?? 'Tricky for me', list ? list.words : pileWords(c), list), onAgain: () => play(mode, list ? words : pileWords(c), list) });
      },
    });
    void speak(m.say);
  }

  if (location.search.includes('test')) (window as any).__spell = { lists: () => activeLists(c.key, 'spelling').map((l) => l.id), play: (mode: SpellMode, id: string) => { const l = activeLists(c.key, 'spelling').find((x) => x.id === id)!; play(mode, l.words, l); } };
  chooseList();
  return leave;
}

// ---------------------------------------------------------------- one game

export interface RoundO {
  c: Child; mode: SpellMode; plan: string[]; sentences: Record<string, string>; rng: () => number;
  onRight?: (word: string) => void;
  /** Is it still on the screen? */
  live?: () => boolean;
  onTicket(t: Ticket): void;
  onEnd(right: number, results: { word: string; given: string; ok: boolean }[]): void;
}

/** Which letters to hide for Missing letters: one to three, never the whole word. */
export function hideLetters(word: string, r: () => number): number[] {
  const idx = [...word].map((ch, i) => (/\p{L}/u.test(ch) ? i : -1)).filter((i) => i >= 0);
  const n = Math.max(1, Math.min(3, Math.floor(idx.length / 3)));
  return shuffled(idx, r).slice(0, n).sort((a, b) => a - b);
}

/** Letters shuffled so they're never in the right order (when that's possible). */
export function jumble(word: string, r: () => number): string[] {
  const letters = [...word];
  if (new Set(letters.map((x) => x.toLowerCase())).size < 2) return letters;
  for (let k = 0; k < 20; k++) { const j = shuffled(letters, r); if (j.join('').toLowerCase() !== word.toLowerCase()) return j; }
  return [...letters].reverse();
}

export function spellRound(s: Shell, o: RoundO): () => void {
  const { c, mode, plan } = o;
  let i = 0, right = 0, tries = 0, typed = '', locked = false, shownAt = 0, phase: 'look' | 'write' = 'write';
  let hidden: number[] = [];
  let tiles: { ch: string; used: boolean }[] = [];
  let order: number[] = [];
  const results: { word: string; given: string; ok: boolean }[] = [];
  const pips = h('div', { class: 'hw-pips', 'aria-hidden': 'true' });
  for (let k = 0; k < plan.length; k++) pips.append(h('i'));
  s.head.querySelector('.hw-pips')?.remove();
  s.head.insertBefore(pips, s.head.lastElementChild);
  const asked = h('div', { class: 'hw-asked' });
  const shown = h('div', { class: 'hw-text spell-word', 'aria-live': 'polite' });
  const slots = h('div', { class: 'hw-slots' });
  const pad = h('div', { class: 'hw-answer' });
  s.main.replaceChildren(h('div', { class: 'hw-ask' }, asked, shown, slots), pad);
  const word = () => plan[i];
  const sayIt = () => { const w = word(); const sen = o.sentences[w]; return speak(sen ? `${w}. ${sen}. ${w}.` : `${w}. ${w}.`, { rate: 0.85 }); };
  s.setAgain(() => void sayIt());

  function show() {
    if (o.live && !o.live()) return;
    locked = false; tries = 0; typed = '';
    shownAt = performance.now();
    [...pips.children].forEach((p, k) => p.classList.toggle('now', k === i));
    const w = word();
    shown.textContent = ''; shown.classList.remove('shown-answer');
    asked.textContent = '';
    if (mode === 'lscwc') {
      phase = 'look';
      shown.textContent = w;
      asked.textContent = 'Look at it. Say it. Then cover it.';
      slots.replaceChildren();
      const cover = h('button', { class: 'btn pink big hw-cover', type: 'button' }, iconEl('book'), 'Cover it');
      cover.addEventListener('click', () => { sfx('whoosh'); phase = 'write'; shown.textContent = ''; asked.textContent = 'Now write it'; keyboard(); drawSlots(); });
      pad.replaceChildren(cover);
      void speak(`Look at the word. ${w}. Say it.`);
      cover.focus();
      return;
    }
    phase = 'write';
    if (mode === 'missing') {
      hidden = hideLetters(w, o.rng);
      asked.textContent = 'Fill in the missing letters';
      keyboard(); drawSlots();
      void sayIt();
      return;
    }
    if (mode === 'unjumble') {
      tiles = jumble(w, o.rng).map((ch) => ({ ch, used: false }));
      order = [];
      asked.textContent = 'Put the letters in order';
      drawTiles(); drawSlots();
      void sayIt();
      return;
    }
    asked.textContent = mode === 'test' ? `Word ${i + 1} of ${plan.length}` : 'Listen, then spell it';
    keyboard(); drawSlots();
    void sayIt();
  }

  /** What the child has written so far (Missing letters: the full word with their letters in the gaps). */
  const given = () => {
    if (mode === 'missing') { const w = [...word()]; hidden.forEach((p, k) => (w[p] = typed[k] ?? '')); return w.join(''); }
    if (mode === 'unjumble') return order.map((k) => tiles[k].ch).join('');
    return typed;
  };

  function drawSlots(marks?: boolean[]) {
    const w = word();
    if (mode === 'missing') {
      let k = 0;
      slots.replaceChildren(...[...w].map((ch, p) => {
        const gap = hidden.includes(p);
        const el = h('span', { class: `hw-slot ${gap ? 'gap' : 'given'} ${marks ? (marks[p] ? 'good' : 'bad') : ''}` }, gap ? (typed[k++] ?? '') : ch);
        return el;
      }));
      return;
    }
    const g = given();
    const n = Math.max(w.length, g.length);
    slots.replaceChildren(...Array.from({ length: n }, (_, p) => h('span', { class: `hw-slot ${marks ? (marks[p] ? 'good' : 'bad') : ''}` }, g[p] ?? '')));
  }

  function keyboard() {
    const w = word();
    const extra = [...new Set(w.toLowerCase().replace(/[a-z]/g, '').split(''))].filter(Boolean);
    const kb = h('div', { class: 'hw-letters' });
    for (const row of ['abcdefghi', 'jklmnopqr', 'stuvwxyz']) {
      const rr = h('div', { class: 'hw-letter-row' });
      for (const ch of row) { const b = h('button', { class: 'hw-letter', type: 'button' }, ch); b.addEventListener('click', () => key(ch)); rr.append(b); }
      kb.append(rr);
    }
    const last = h('div', { class: 'hw-letter-row' });
    for (const ch of extra) { const b = h('button', { class: 'hw-letter', type: 'button', 'aria-label': ch === ' ' ? 'Space' : ch }, ch === ' ' ? '␣' : ch); b.addEventListener('click', () => key(ch)); last.append(b); }
    const del = h('button', { class: 'hw-letter wide del', type: 'button', 'aria-label': 'Rub out' }, iconEl('back'));
    del.addEventListener('click', () => key('del'));
    const ok = h('button', { class: 'hw-letter wide ok', type: 'button', 'aria-label': mode === 'test' ? 'Next word' : 'Check' }, iconEl(mode === 'test' ? 'play' : 'tick'));
    ok.addEventListener('click', () => key('ok'));
    last.append(del, ok);
    kb.append(last);
    pad.replaceChildren(kb);
  }

  function drawTiles() {
    const row = h('div', { class: 'spell-tiles' });
    tiles.forEach((t, k) => {
      const b = h('button', { class: `spell-tile ${t.used ? 'used' : ''}`, type: 'button', 'aria-label': t.ch }, t.ch);
      if (t.used) b.setAttribute('disabled', '');
      b.addEventListener('click', () => { if (locked || t.used) return; t.used = true; order.push(k); sfx('tap'); drawTiles(); drawSlots(); if (order.length === tiles.length) check(); });
      row.append(b);
    });
    const undo = h('button', { class: 'hw-letter wide del', type: 'button', 'aria-label': 'Take back a letter' }, iconEl('back'));
    undo.addEventListener('click', () => { const k = order.pop(); if (k !== undefined) { tiles[k].used = false; drawTiles(); drawSlots(); } });
    pad.replaceChildren(h('div', { class: 'spell-tile-pad' }, row, h('div', { class: 'hw-letter-row' }, undo)));
  }

  function key(k: string) {
    if (locked || phase !== 'write') return;
    if (mode === 'unjumble') {
      if (k === 'del') { const x = order.pop(); if (x !== undefined) tiles[x].used = false; drawTiles(); drawSlots(); return; }
      const t = tiles.findIndex((x) => !x.used && x.ch.toLowerCase() === k.toLowerCase());
      if (t >= 0) { tiles[t].used = true; order.push(t); drawTiles(); drawSlots(); if (order.length === tiles.length) check(); }
      return;
    }
    const max = mode === 'missing' ? hidden.length : 30;
    if (k === 'del') typed = typed.slice(0, -1);
    else if (k === 'ok') { if (typed) check(); return; }
    else if (k.length === 1 && typed.length < max) typed += k;
    sfx('tap');
    drawSlots();
    if (mode === 'missing' && typed.length === hidden.length) check();
  }

  function check() {
    const w = word();
    const g = given();
    const ok = g.trim().toLowerCase() === w.toLowerCase();
    const secs = (performance.now() - shownAt) / 1000;
    if (mode === 'test') {
      // No marking until the end
      results.push({ word: w, given: g, ok });
      if (ok) { right++; o.onRight?.(w); }
      recordWord(c.key, w, ok);
      const t = countAnswer(c, ok, secs, 'spell');
      if (t) o.onTicket(t);
      pips.children[i]?.classList.add('done');
      next();
      return;
    }
    if (ok) {
      locked = true;
      sfx('coin');
      drawSlots([...w].map(() => true));
      if (tries === 0) { right++; o.onRight?.(w); }
      recordWord(c.key, w, tries === 0);
      const t = countAnswer(c, tries === 0, secs, 'spell');
      if (t) o.onTicket(t);
      pips.children[i]?.classList.add(tries === 0 ? 'star' : 'done');
      void speak(['Brilliant!', 'Yes!', 'Spot on!', 'Great spelling!'][Math.floor(o.rng() * 4)]);
      setTimeout(next, 1000);
      return;
    }
    tries++;
    sfx('wobble');
    const marks = [...g].map((ch, p) => ch.toLowerCase() === w[p]?.toLowerCase());
    if (tries === 1) {
      void speak('Not quite. Try again!');
      if (mode === 'missing') drawSlots([...w].map((ch, p) => !hidden.includes(p) || (g[p] ?? '').toLowerCase() === ch.toLowerCase()));
      else drawSlots(marks);
      setTimeout(() => {
        if (locked) return;
        typed = '';
        if (mode === 'unjumble') { tiles.forEach((t) => (t.used = false)); order = []; drawTiles(); }
        drawSlots();
      }, 1400);
      return;
    }
    // Second miss: show it, and it goes on the "tricky for me" pile
    locked = true;
    recordWord(c.key, w, false);
    const t = countAnswer(c, false, secs, 'spell');
    if (t) o.onTicket(t);
    shown.textContent = w; shown.classList.add('shown-answer');
    void speak(`It's spelt ${[...w].join(', ')}. ${w}.`, { rate: 0.85 });
    pips.children[i]?.classList.add('done');
    const nxt = button({ icon: 'play', label: 'Next', colour: 'green', big: true, onClick: next });
    pad.replaceChildren(nxt);
    nxt.focus();
  }

  function next() {
    if (o.live && !o.live()) return;
    i++;
    if (i >= plan.length) { off(); o.onEnd(right, results); return; }
    show();
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') return;
    if (/^[a-zA-Z' -]$/.test(e.key) && !(e.target instanceof HTMLInputElement)) { key(e.key.toLowerCase()); e.preventDefault(); return; }
    if (e.key === 'Backspace') { key('del'); e.preventDefault(); return; }
    if (e.key === 'Enter' && phase === 'write' && !(document.activeElement instanceof HTMLButtonElement && !document.activeElement.classList.contains('hw-letter'))) { key('ok'); e.preventDefault(); }
  };
  window.addEventListener('keydown', onKey);
  const off = () => window.removeEventListener('keydown', onKey);
  if (location.search.includes('test')) (window as any).__spellRound = { word: () => word(), hidden: () => hidden, phase: () => phase, mode };
  setTimeout(show, 700);
  return off;
}
