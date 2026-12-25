/**
 * The Word Workshop (Spellings), for both children. Professor Quill (a
 * hedgehog scholar) and Pipkin (a little feathered friend) run a cosy
 * library workshop with five stations:
 *
 *   Sound Studio      listen to sounds
 *   Letter Builder    build words
 *   Word Machine      spelling patterns
 *   Sentence Factory  words in sentences
 *   Proofreading Desk find and fix mistakes
 *
 * Ezra (Year R) does phonics in the order school teaches it (phonics.ts):
 * first sounds, rhymes and blending by ear; spelling a picture word from
 * sound tiles; reading a word with sound buttons; building a short sentence;
 * and fixing Pipkin's label. Ebony-Rose (Year 3) does other ways to spell a
 * sound, her spelling lists, prefixes and suffixes (and why), homophones,
 * apostrophes and dictation, and proofreading (year3.ts).
 *
 * A round is a few items. Each station keeps its best stars; words got right
 * first time go into Pipkin's word jar.
 */
import { watch } from './sprites';
import { sfx } from '../../core/audio';
import { progressFor, settingsFor, touchProgress, type Child, type Ticket } from '../../family/family';
import type { SchoolList } from '../../family/wordLists';
import { button, h } from '../../ui/dom';
import { YEAR_3_WORDS } from '../detective/bank';
import { levelFor, noteAnswer, teaching } from '../learning';
import { countAnswer, countRound, shell, shuffled } from '../practice';
import { hush, speak } from '../speech';
import { openSpelling } from '../spellingLists';
import * as A from './art';
import { openCabinet } from './cabinet';
import { good } from './cheer';
import { pipkin, quill as quillPic } from './cosmetics';
import { newShelf, openCupboard } from './cupboard';
import { digits, pick, shake, type Choice, type Item, type Kit } from './games/kit';
import { setByDate, soundKind, soundsUpTo, startOf, wordsUpTo } from './phonics';
import { picFor } from './pics';
import { endRound, keepWords, toyLine } from './roundEnd';
import { workshopOf } from './save';
import type { Shop, View } from './shop';
import { byRule } from './rules';
import { openShow } from './show';
import { gamesFor, makeRound, STATIONS, type StationId } from './stations';
import { pickWords } from './toys';

/**
 * The words marked in red on Ebony-Rose's school word sheets (Year 1 and
 * Foundation, Year 2 and Higher): the ones to focus on. Each has a short
 * sentence, said in Hear and spell, so sound-alikes (two, too) are clear.
 */
export const FOCUS_WORDS: Record<string, string> = {
  which: 'Which coat is yours?',
  too: 'I want to come too.',
  their: 'The children put on their coats.',
  two: 'I have two hands.',
  knew: 'I knew the answer.',
  because: 'I wore a coat because it was cold.',
  every: 'I brush my teeth every day.',
  everybody: 'Everybody clapped at the end.',
  hour: 'The film lasted one hour.',
  improve: 'Practice helps you improve.',
  sure: 'Are you sure?',
  sugar: 'Cake has sugar in it.',
  should: 'You should wear a helmet on your bike.',
  whole: 'She ate the whole apple.',
  clothes: 'Put your clothes in the drawer.',
  does: 'What does a cow say?',
  goes: 'The bus goes into town.',
  these: 'These shoes are too small.',
  whose: 'Whose bag is this?',
  while: 'Read a book while you wait.',
  enough: 'Have you had enough to eat?',
  double: 'Double two is four.',
  won: 'Our team won the race.',
  little: 'A little mouse ran past.',
  answer: 'Put your hand up to answer.',
  listen: 'Listen to the birds singing.',
  often: 'We often go to the park.',
};

/** Ebony-Rose's built-in spelling lists, added once like the tricky-word lists. */
export const SCHOOL_SPELL: SchoolList[] = [
  { id: 'school-ebony-focus-spell', child: 'ebony', kind: 'spelling', name: 'My focus words (red on the sheet)', words: () => Object.keys(FOCUS_WORDS), sentences: FOCUS_WORDS },
  { id: 'school-ebony-y34-spell', child: 'ebony', kind: 'spelling', name: 'Year 3 and 4 words (spelling)', words: () => [...YEAR_3_WORDS] },
];

export { STATIONS, type StationId } from './stations';
export { workshopOf, type WorkshopState } from './save';

/** How far school has got with phonics: the grown-up's setting, or by the date. */
export const phonicsSet = (c: Child) => settingsFor(c.key).phonicsUpTo ?? setByDate();

export { starsFor } from './roundEnd';

export function openWordWorkshop(parent: HTMLElement, o: { child: Child; rng?: () => number; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  const c = o.child;
  const young = c.track === 'rocket';
  const r = o.rng ?? Math.random;
  let ticket: Ticket | null = null;
  let closed = false;
  let offKeys: (() => void) | null = null;
  let view: View = 'home';
  let nested: (() => void) | null = null;
  const s = shell(parent, { title: 'Word Workshop', icon: A.BOOK, colour: '#F2729B', cls: 'ww', young, onClose: () => goBack() }), undress = watch(s.box);
  /** Where Back goes when it isn't the front page, and what to stop first. */
  let up: (() => void) | null = null, stop: (() => void) | null = null;
  const goBack = () => (view === 'home' ? leave() : up ? up() : home());
  const closeBtn = s.head.firstElementChild as HTMLElement;
  const setView = (v: typeof view) => { view = v; closeBtn.setAttribute('aria-label', v === 'home' ? 'Back to the classroom' : 'Back to the workshop'); };
  const leave = () => { if (closed) return; closed = true; offKeys?.(); nested?.(); stop?.(); window.removeEventListener('keydown', onEsc); undress(); s.close(); o.onClose({ ticket }); };
  const onEsc = (e: KeyboardEvent) => { if (e.key !== 'Escape' || nested) return; e.preventDefault(); goBack(); };
  window.addEventListener('keydown', onEsc);
  const keys = (fn: ((e: KeyboardEvent) => void) | null) => { offKeys?.(); offKeys = null; if (fn) { window.addEventListener('keydown', fn); offKeys = () => window.removeEventListener('keydown', fn); } };
  // Each screen has a number. Anything still waiting from an old one checks it, and stops.
  let screen = 0, talking = 0;
  const live = () => { const mine = screen; return () => mine === screen && !closed; };
  const newScreen = () => { hush(); screen++; return live(); };
  const talk = async (...steps: (() => unknown)[]) => {
    const on = live(), mine = ++talking;
    s.box.classList.add('talking');
    for (const st of steps) { if (!on() || mine !== talking) return; await st(); }
    if (mine === talking) s.box.classList.remove('talking');
  };
  /** The guide jumps for joy, or tilts its head. */
  const mood = (m: 'cheer' | 'oops') => { const g = s.main.querySelector('.ww-guide-pic'); if (!g) return; g.classList.remove('cheer', 'oops'); void (g as HTMLElement).offsetWidth; g.classList.add(m); };
  const level = () => levelFor(progressFor(c.key), settingsFor(c.key), 'spelling');
  const teach = () => teaching(level(), young);
  const nChoices = () => { const t = teach(); return t.maxChoices || (young ? (level() >= 4 ? 4 : 3) : 4); };
  const roundSize = () => Math.max(4, Math.round(6 * teach().roundScale));
  const quill = (text: string, who: 'quill' | 'pipkin' = 'quill') => h('div', { class: `ww-guide ${who}` }, h('span', { class: 'ww-guide-pic', html: who === 'quill' ? quillPic(workshopOf(c).cosmetics) : pipkin(workshopOf(c).cosmetics) }), h('div', { class: 'nr-bubble ww-bubble', role: 'status' }, text));
  const picEl = (w: string, cls = '') => h('span', { class: `ww-pic ${cls}`, html: picFor(w) ?? '' });
  const hearBtn = (fn: () => void, label = 'Hear it again') => h('div', { class: 'ww-hear' }, button({ icon: 'soundOn', aria: label, colour: 'orange', big: true, onClick: fn }));

  const shop: Shop = {
    kit: null as unknown as Kit,
    w: () => workshopOf(c), save: () => touchProgress(c.key),
    go(v, to) { stop?.(); stop = null; up = to ?? null; const on = newScreen(); setView(v); keys(null); s.setAgain(null); return on; },
    leaving(fn) { stop = fn; },
    ticket(t) { ticket = t; s.toast('You earned a train ticket!'); },
    home: (say) => openCabinet(shop, say), station, lists,
    extra(v, items) { play(v, () => items, () => shop.home()); },
    games: (id) => gamesFor(id, young, level(), phonicsSet(c)).length,
  };
  const home = () => shop.home();

  // ---------------------------------------------------------------- Ezra's school spellings
  function lists() {
    newScreen();
    const got: string[] = [];
    nested = openSpelling(parent, {
      child: c, rng: r, onRight: (word) => { got.push(word); },
      onClose: (sum) => {
        nested = null; if (sum.ticket) ticket = sum.ticket;
        const { made } = keepWords(shop, got);
        if (got.length) shop.save();
        shop.home(toyLine(made, young) || undefined);
      },
    });
  }

  // ---------------------------------------------------------------- a round at a station
  let pips: HTMLElement = h('div');
  let right = 0, total = 0, streak = 0;
  const gotWords: string[] = [];
  let used: { rule: string; ok: boolean }[] = [];
  /** Picture words already in this round. */
  const taken = new Set<string>();

  const kit: Kit = {
    c, young, r, s, level, teach, nChoices, live, talk, keys, picEl, hearBtn, guide: quill,
    set: () => phonicsSet(c), sound: (id) => (workshopOf(c).sounds[id] ??= { right: 0, wrong: 0 }), byRule: (xs, key) => byRule(xs, key, workshopOf(c).rules, r),
    sounds: () => soundsUpTo(phonicsSet(c)), pool: () => wordsUpTo(phonicsSet(c)),
    take(n) {
      const out = pickWords(kit.pool(), n, { set: phonicsSet(c), toys: workshopOf(c).toys, not: taken }, r);
      out.forEach((p) => taken.add(p.w));
      while (out.length < n) out.push(pick(kit.pool(), r));
      return out;
    },
    others: (p, k, ok = () => true) => shuffled(kit.pool().filter((q) => q.w !== p.w && ok(q)), r).slice(0, k),
    good(el, first = true) { streak = first ? streak + 1 : 0; good(el, streak); mood('cheer'); if (young) setTimeout(() => sfx('chirp'), 180); },
    later(fn, ms) { const on = live(); setTimeout(() => { if (on()) fn(); }, ms); },
    note(ok, secs) {
      noteAnswer(progressFor(c.key), settingsFor(c.key), 'spelling', ok);
      const t = countAnswer(c, ok, secs, 'spell');
      if (t) shop.ticket(t);
    },
    show(id, cls, ...parts) { s.main.replaceChildren(h('div', { class: `ww-step ${cls}` }, head(id), ...parts)); },
    choose,
    picBtn: (w) => h('button', { class: 'ww-pic-btn', type: 'button', 'data-word': w, 'aria-label': w }, picEl(w)),
    wordBtn: (w, cls = '') => h('button', { class: `dt-card ww-card ${cls}`, type: 'button', 'data-word': w }, w),
    why(text) { s.main.querySelector('.ww-step')?.append(h('p', { class: 'dt-why ww-why' }, text)); return speak(text); },
  };

  shop.kit = kit;

  function station(id: StationId) {
    if (!young && id === 'builder') { openShow(shop); return; }
    taken.clear();
    play(id, () => makeRound(kit, id, roundSize()), () => station(id));
  }
  function play(v: View, make: () => Item[], again: () => void) {
    const on = shop.go(v);
    right = 0; total = 0; gotWords.length = 0; used = []; streak = 0;
    const items = make();
    pips = h('div', { class: 'ww-power ww-pips', role: 'img', 'aria-label': `${items.length} to do` }, ...items.map(() => h('i')));
    let k = 0;
    const next = () => {
      if (!on()) return;
      if (k >= items.length) { keys(null); const t = countRound(c); if (t) ticket = t; endRound(shop, v, { right, total, words: gotWords, rules: used, again }); return; }
      const mine = k;
      items[k]((ok, word, rule) => {
        if (!on() || mine !== k) return;
        total++; if (ok) { right++; if (word) gotWords.push(word); }
        if (rule) used.push({ rule, ok });
        pips.children[k]?.classList.add(ok ? 'star' : 'was');
        k++; dropBlock(word); setTimeout(next, 250);
      });
    };
    next();
  }
  const head = (id: StationId) => {
    const st = STATIONS.find((x) => x.id === id)!;
    return h('div', { class: `ww-head ${id}` }, h('b', {}, view === 'meet' ? 'Meet the sounds' : st.name), pips, h('span', { class: `ww-mini ${total ? '' : 'wake'}`, 'aria-hidden': 'true', html: st.icon }));
  };
  /** One done: a letter block drops out of the machine, the colour of the word's first sound. */
  function dropBlock(word?: string) {
    const from = s.main.querySelector('.ww-mini'), g = startOf(word ?? '');
    if (!from) return;
    const b = h('i', { class: `ww-drop ${g ? soundKind(g) : 'consonant'}` }, g);
    from.append(b); sfx('block');
    setTimeout(() => b.remove(), 1300);
  }

  /** A step with buttons to choose from; one is right. */
  function choose(id: StationId, o: Choice) {
    let tries = 0, locked = false;
    const t0 = performance.now(), on = live();
    const opts = o.options.map((x, k) => {
      x.el.setAttribute('data-key', String(k + 1));
      x.el.setAttribute('data-right', String(x.right));
      x.el.addEventListener('click', () => {
        if (locked || !on()) return;
        if (x.right) {
          locked = true; x.el.classList.add('good'); if (o.count === false) sfx('coin'); else kit.good(x.el, tries === 0);
          if (o.count !== false) kit.note(tries === 0, (performance.now() - t0) / 1000);
          void (o.after ? o.after(tries) : speak(pick(['Yes!', 'Well done!', 'Brilliant!', 'Spot on!'], r))).then(() => { if (on()) kit.later(() => o.done(tries === 0), 350); });
          return;
        }
        tries++; sfx('wobble'); shake(x.el); mood('oops');
        x.el.classList.add('bad'); x.el.setAttribute('disabled', '');
        if (tries >= (teach().earlyHint ? 1 : 2)) opts.find((y) => y.getAttribute('data-right') === 'true')?.classList.add('glow');
        o.ask();
      });
      return x.el;
    });
    kit.show(id, o.cls ?? '', ...o.top, h('div', { class: `dt-opts ww-opts n${opts.length}` }, ...opts));
    s.setAgain(o.ask);
    o.ask();
    keys(digits(opts));
    opts[0]?.focus();
  }

  if (location.search.includes('test')) {
    (window as any).__workshop = {
      view: () => view, home, station, state: () => JSON.parse(JSON.stringify(workshopOf(c))), set: () => phonicsSet(c),
      games: () => Object.fromEntries(STATIONS.map((x) => [x.id, gamesFor(x.id, young, level(), phonicsSet(c)).map((g) => g.id)])),
      reset: () => { delete progressFor(c.key).wordWorkshop; touchProgress(c.key); },
    };
  }
  const w0 = workshopOf(c), shelf = young ? newShelf(w0, phonicsSet(c)) : null;
  if (shelf !== null) openCupboard(shop, shelf); else home();
  return leave;
}

