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
import { sfx } from '../../core/audio';
import { progressFor, settingsFor, touchProgress, type Child, type Ticket } from '../../family/family';
import { activeLists, type SchoolList } from '../../family/wordLists';
import { button, h, htmlEl, iconEl } from '../../ui/dom';
import { confettiBurst, fanfare } from '../celebrate';
import { YEAR_3_WORDS } from '../detective/bank';
import { levelFor, noteAnswer, teaching } from '../learning';
import { countAnswer, countRound, shell, shuffled } from '../practice';
import { hush, speak } from '../speech';
import { openSpelling } from '../spellingLists';
import * as A from './art';
import { digits, pick, shake, type Choice, type Kit } from './games/kit';
import { playSound, setByDate, soundsUpTo, wordsUpTo, type PWord } from './phonics';
import { picFor } from './pics';
import { fillJar, workshopOf } from './save';
import { gamesFor, makeRound, STATIONS, type StationId } from './stations';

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

/** Stars for a round: 3 for nearly all right first time, 2 for most, 1 for finishing. */
export const starsFor = (right: number, total: number) => (total && right / total >= 0.85 ? 3 : total && right / total >= 0.6 ? 2 : 1);

export function openWordWorkshop(parent: HTMLElement, o: { child: Child; rng?: () => number; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  const c = o.child;
  const young = c.track === 'rocket';
  const r = o.rng ?? Math.random;
  let ticket: Ticket | null = null;
  let closed = false;
  let offKeys: (() => void) | null = null;
  let view: 'home' | StationId = 'home';
  let nested: (() => void) | null = null;
  const s = shell(parent, { title: 'Word Workshop', icon: A.BOOK, colour: '#F2729B', cls: 'ww', young, onClose: () => (view === 'home' ? leave() : home()) });
  const closeBtn = s.head.firstElementChild as HTMLElement;
  const setView = (v: typeof view) => { view = v; closeBtn.setAttribute('aria-label', v === 'home' ? 'Back to the classroom' : 'Back to the workshop'); };
  const leave = () => { if (closed) return; closed = true; offKeys?.(); nested?.(); window.removeEventListener('keydown', onEsc); s.close(); o.onClose({ ticket }); };
  const onEsc = (e: KeyboardEvent) => { if (e.key !== 'Escape' || nested) return; e.preventDefault(); if (view === 'home') leave(); else home(); };
  window.addEventListener('keydown', onEsc);
  const keys = (fn: ((e: KeyboardEvent) => void) | null) => { offKeys?.(); offKeys = null; if (fn) { window.addEventListener('keydown', fn); offKeys = () => window.removeEventListener('keydown', fn); } };
  // Each screen has a number. Anything still waiting from an old one checks it, and stops.
  let screen = 0, talking = 0;
  const live = () => { const mine = screen; return () => mine === screen && !closed; };
  const newScreen = () => { hush(); screen++; return live(); };
  const talk = async (...steps: (() => unknown)[]) => { const on = live(), mine = ++talking; for (const st of steps) { if (!on() || mine !== talking) return; await st(); } };
  const level = () => levelFor(progressFor(c.key), settingsFor(c.key), 'spelling');
  const teach = () => teaching(level(), young);
  const nChoices = () => { const t = teach(); return t.maxChoices || (young ? (level() >= 4 ? 4 : 3) : 4); };
  const roundSize = () => Math.max(4, Math.round(6 * teach().roundScale));
  const quill = (text: string, who: 'quill' | 'pipkin' = 'quill') => h('div', { class: `ww-guide ${who}` }, h('span', { class: 'ww-guide-pic', html: who === 'quill' ? A.QUILL : A.PIPKIN }), h('div', { class: 'nr-bubble ww-bubble', role: 'status' }, text));
  const picEl = (w: string, cls = '') => h('span', { class: `ww-pic ${cls}`, html: picFor(w) ?? '' });
  const hearBtn = (fn: () => void, label = 'Hear it again') => h('div', { class: 'ww-hear' }, button({ icon: 'soundOn', aria: label, colour: 'orange', big: true, onClick: fn }));

  // ---------------------------------------------------------------- the workshop
  function home() {
    newScreen(); setView('home'); keys(null);
    const w = workshopOf(c);
    const line = w.rounds === 0
      ? (young ? "Hello! I'm Professor Quill, and this is Pipkin. Let's play with sounds and words!" : "Welcome to the Word Workshop! I'm Professor Quill. Pick a station and we'll investigate how words are spelt.")
      : (young ? 'Pick a station!' : 'Which station today?');
    const cards = STATIONS.map((st) => {
      const stars = w.stars[st.id] ?? 0;
      const lists = !young && st.id === 'builder';
      const b = h('button', { class: `ww-station ${st.id}`, type: 'button', 'data-station': st.id },
        htmlEl(st.icon), h('b', {}, st.name), h('i', {}, young ? st.young : st.old),
        lists ? null : h('span', { class: 'ww-stars', 'aria-label': `${stars} of 3 stars` }, ...[1, 2, 3].map((k) => h('span', { class: k <= stars ? 'on' : '', html: A.STAR }))));
      b.addEventListener('click', () => { sfx('tap'); station(st.id); });
      return b;
    });
    const extras: HTMLElement[] = [];
    if (young && activeLists(c.key, 'spelling').length) {
      const lb = h('button', { class: 'ww-extra', type: 'button', 'data-act': 'lists' }, iconEl('book'), h('b', {}, 'School spellings'));
      lb.addEventListener('click', () => { sfx('tap'); lists(); });
      extras.push(lb);
    }
    // Ezra: the sounds he knows, to tap and hear
    const shelf = young ? h('div', { class: 'ww-shelf', 'aria-label': 'Sounds' }, ...soundsUpTo(phonicsSet(c)).map((sd) => {
      const rec = w.sounds[sd.id];
      const b = h('button', { class: `ww-sound ${rec && rec.right >= 3 && rec.right > rec.wrong * 2 ? 'known' : ''}`, type: 'button', 'data-sound': sd.id, 'aria-label': `Sound ${sd.g}` }, sd.g);
      b.addEventListener('click', () => { void playSound(c, sd.id).then(() => speak(sd.key, { rate: 0.8 })); });
      return b;
    })) : null;
    const jar = h('div', { class: 'ww-jar', 'aria-label': `${w.jarTotal} words in the jar` }, htmlEl(A.JAR), h('b', {}, String(w.jarTotal)), h('small', {}, young ? 'words' : 'words in the jar'));
    s.main.replaceChildren(h('div', { class: 'ww-home' },
      h('div', { class: 'ww-library', html: A.LIBRARY }),
      h('div', { class: 'ww-home-top' }, quill(line), jar),
      h('div', { class: 'ww-stations' }, ...cards, ...extras),
      shelf));
    s.setAgain(() => void speak(line));
    void speak(line);
    cards[0].focus();
  }

  function lists() {
    nested = openSpelling(parent, { child: c, rng: r, onClose: (sum) => { nested = null; if (sum.ticket) ticket = sum.ticket; home(); } });
  }

  // ---------------------------------------------------------------- a round at a station
  let pips: HTMLElement = h('div');
  let right = 0, total = 0;
  const gotWords: string[] = [];
  /** Picture words already in this round. */
  const taken = new Set<string>();

  const kit: Kit = {
    c, young, r, s, level, teach, nChoices, live, talk, keys, picEl, hearBtn, guide: quill,
    set: () => phonicsSet(c), sounds: () => soundsUpTo(phonicsSet(c)), pool: () => wordsUpTo(phonicsSet(c)),
    take(n) {
      const set = phonicsSet(c), pool = kit.pool(), out: PWord[] = [];
      // Newer words come up more often
      for (const p of shuffled(pool.flatMap((p) => (p.set >= set - 1 ? [p, p, p] : [p])), r)) if (out.length < n && !taken.has(p.w)) { out.push(p); taken.add(p.w); }
      while (out.length < n) out.push(pick(pool, r));
      return out;
    },
    others: (p, k, ok = () => true) => shuffled(kit.pool().filter((q) => q.w !== p.w && ok(q)), r).slice(0, k),
    later(fn, ms) { const on = live(); setTimeout(() => { if (on()) fn(); }, ms); },
    note(ok, secs) {
      noteAnswer(progressFor(c.key), settingsFor(c.key), 'spelling', ok);
      const t = countAnswer(c, ok, secs, 'spell');
      if (t) { ticket = t; s.toast('You earned a train ticket!'); }
    },
    show(id, cls, ...parts) { s.main.replaceChildren(h('div', { class: `ww-step ${cls}` }, head(id), ...parts)); },
    choose,
    picBtn: (w) => h('button', { class: 'ww-pic-btn', type: 'button', 'data-word': w, 'aria-label': w }, picEl(w)),
    wordBtn: (w, cls = '') => h('button', { class: `dt-card ww-card ${cls}`, type: 'button', 'data-word': w }, w),
    why(text) { s.main.querySelector('.ww-step')?.append(h('p', { class: 'dt-why ww-why' }, text)); return speak(text); },
  };

  function station(id: StationId) {
    if (!young && id === 'builder') { lists(); return; }
    const on = newScreen();
    setView(id);
    right = 0; total = 0; gotWords.length = 0; taken.clear();
    const items = makeRound(kit, id, roundSize());
    pips = h('div', { class: 'dt-pips ww-pips', 'aria-hidden': 'true' }, ...items.map(() => h('i')));
    let k = 0;
    const next = () => {
      if (!on()) return;
      if (k >= items.length) { finish(id); return; }
      const mine = k;
      items[k]((ok, word) => {
        if (!on() || mine !== k) return;
        total++; if (ok) { right++; if (word) gotWords.push(word); }
        pips.children[k]?.classList.add(ok ? 'star' : 'was');
        k++; setTimeout(next, 250);
      });
    };
    next();
  }
  const head = (id: StationId) => { const st = STATIONS.find((x) => x.id === id)!; return h('div', { class: 'dt-case-head ww-head' }, h('span', { class: 'ww-head-icon', html: st.icon }), h('b', {}, st.name), pips); };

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
          locked = true; x.el.classList.add('good'); sfx('coin');
          if (o.count !== false) kit.note(tries === 0, (performance.now() - t0) / 1000);
          void (o.after ? o.after(tries) : speak(pick(['Yes!', 'Well done!', 'Brilliant!', 'Spot on!'], r))).then(() => { if (on()) kit.later(() => o.done(tries === 0), 350); });
          return;
        }
        tries++; sfx('oops'); shake(x.el);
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

  // ---------------------------------------------------------------- the end of a round
  function finish(id: StationId) {
    keys(null);
    const w = workshopOf(c);
    const stars = starsFor(right, total);
    const best = Math.max(w.stars[id] ?? 0, stars);
    const isBest = stars > (w.stars[id] ?? 0);
    w.stars[id] = best;
    w.rounds++;
    const fresh = fillJar(w, gotWords);
    touchProgress(c.key);
    const t = countRound(c);
    if (t) ticket = t;
    const again = button({ icon: 'play', label: 'Again', colour: 'green', big: true, onClick: () => station(id) });
    const back = button({ icon: 'back', label: 'The workshop', colour: 'blue', big: true, onClick: () => home() });
    const line = stars === 3 ? (young ? 'Wow! Three stars!' : 'Three stars! Superb spelling.') : stars === 2 ? 'Two stars! Great work.' : 'Well done for finishing! Try again for more stars.';
    s.main.replaceChildren(h('div', { class: 'hw-end ww-end' },
      h('div', { class: 'ww-end-stars' }, ...[1, 2, 3].map((k) => h('span', { class: k <= stars ? 'on' : '', html: A.STAR }))),
      h('div', { class: 'ww-end-pair' }, h('span', { class: 'ww-guide-pic', html: A.QUILL }), h('span', { class: 'ww-guide-pic small', html: A.PIPKIN })),
      h('p', { class: 'dt-reveal-line' }, line),
      h('p', { class: 'dt-small' }, `${right} of ${total} right first time.${fresh.length ? ` ${fresh.length} new word${fresh.length === 1 ? '' : 's'} in Pipkin's jar.` : ''}${isBest && (w.stars[id] ?? 0) > 1 ? ' A new best!' : ''}`),
      h('div', { class: 'row' }, back, again)));
    fanfare('part'); if (stars >= 2) confettiBurst(s.box, { amount: 40 });
    s.setAgain(() => void speak(line));
    void speak(line);
    back.focus();
  }

  if (location.search.includes('test')) {
    (window as any).__workshop = {
      view: () => view, home, station, state: () => JSON.parse(JSON.stringify(workshopOf(c))), set: () => phonicsSet(c),
      games: () => Object.fromEntries(STATIONS.map((x) => [x.id, gamesFor(x.id, young, level(), phonicsSet(c)).map((g) => g.id)])),
      reset: () => { delete progressFor(c.key).wordWorkshop; touchProgress(c.key); },
    };
  }
  home();
  return leave;
}

