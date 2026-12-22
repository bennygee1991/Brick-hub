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
import { HOMOPHONES, YEAR_3, YEAR_3_WORDS, word3 } from '../detective/bank';
import { levelFor, noteAnswer, teaching } from '../learning';
import { countAnswer, countRound, shell, shuffled } from '../practice';
import { speak } from '../speech';
import { openSpelling } from '../spellingLists';
import * as A from './art';
import { CAPTIONS, CAPTION_TRICKY, captionSet, playSound, rime, soundIdIn, soundOut, soundsUpTo, setByDate, wordsUpTo, type PWord, type Sound } from './phonics';
import { picFor } from './pics';
import { APOSTROPHES, MISTAKES, MORPH, SOUND_ITEMS } from './year3';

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

export type StationId = 'studio' | 'builder' | 'machine' | 'factory' | 'desk';
export const STATIONS: { id: StationId; name: string; icon: string; young: string; old: string }[] = [
  { id: 'studio', name: 'Sound Studio', icon: A.STUDIO, young: 'Listen to the sounds', old: 'Ways to spell a sound' },
  { id: 'builder', name: 'Letter Builder', icon: A.BUILDER, young: 'Build a word', old: 'My spelling lists' },
  { id: 'machine', name: 'Word Machine', icon: A.MACHINE, young: 'Read a word', old: 'Prefixes and suffixes' },
  { id: 'factory', name: 'Sentence Factory', icon: A.FACTORY, young: 'Make a sentence', old: 'Words in sentences' },
  { id: 'desk', name: 'Proofreading Desk', icon: A.DESK, young: "Fix Pipkin's label", old: 'Find the mistakes' },
];

export interface WorkshopState { stars: Partial<Record<StationId, number>>; rounds: number; jar: string[]; sounds: Record<string, { right: number; wrong: number }> }
export const workshopOf = (c: Child): WorkshopState => (progressFor(c.key).wordWorkshop ??= { stars: {}, rounds: 0, jar: [], sounds: {} });

/** How far school has got with phonics: the grown-up's setting, or by the date. */
export const phonicsSet = (c: Child) => settingsFor(c.key).phonicsUpTo ?? setByDate();

/** Stars for a round: 3 for nearly all right first time, 2 for most, 1 for finishing. */
export const starsFor = (right: number, total: number) => (total && right / total >= 0.85 ? 3 : total && right / total >= 0.6 ? 2 : 1);

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const pick = <T,>(xs: T[], r: () => number) => xs[Math.floor(r() * xs.length)];

export function openWordWorkshop(parent: HTMLElement, o: { child: Child; rng?: () => number; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  const c = o.child;
  const young = c.track === 'rocket';
  const r = o.rng ?? Math.random;
  let ticket: Ticket | null = null;
  let closed = false;
  let offKeys: (() => void) | null = null;
  let view: 'home' | StationId = 'home';
  let nested: (() => void) | null = null;
  const s = shell(parent, { title: 'Word Workshop', icon: A.BOOK, colour: '#8B5CF6', cls: 'ww', young, onClose: () => (view === 'home' ? leave() : home()) });
  const closeBtn = s.head.firstElementChild as HTMLElement;
  const setView = (v: typeof view) => { view = v; closeBtn.setAttribute('aria-label', v === 'home' ? 'Back to the classroom' : 'Back to the workshop'); };
  const leave = () => { if (closed) return; closed = true; offKeys?.(); nested?.(); window.removeEventListener('keydown', onEsc); s.close(); o.onClose({ ticket }); };
  const onEsc = (e: KeyboardEvent) => { if (e.key !== 'Escape' || nested) return; e.preventDefault(); if (view === 'home') leave(); else home(); };
  window.addEventListener('keydown', onEsc);
  const keys = (fn: ((e: KeyboardEvent) => void) | null) => { offKeys?.(); offKeys = null; if (fn) { window.addEventListener('keydown', fn); offKeys = () => window.removeEventListener('keydown', fn); } };
  const level = () => levelFor(progressFor(c.key), settingsFor(c.key), 'spelling');
  const teach = () => teaching(level(), young);
  const nChoices = () => { const t = teach(); return t.maxChoices || (young ? (level() >= 4 ? 4 : 3) : 4); };
  const roundSize = () => Math.max(4, Math.round(6 * teach().roundScale));
  const quill = (text: string, who: 'quill' | 'pipkin' = 'quill') => h('div', { class: `ww-guide ${who}` }, h('span', { class: 'ww-guide-pic', html: who === 'quill' ? A.QUILL : A.PIPKIN }), h('div', { class: 'nr-bubble ww-bubble', role: 'status' }, text));
  const picEl = (w: string, cls = '') => h('span', { class: `ww-pic ${cls}`, html: picFor(w) ?? '' });
  const hearBtn = (fn: () => void, label = 'Hear it again') => h('div', { class: 'ww-hear' }, button({ icon: 'soundOn', aria: label, colour: 'orange', big: true, onClick: fn }));

  // ---------------------------------------------------------------- the workshop
  function home() {
    setView('home'); keys(null);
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
    const jar = h('div', { class: 'ww-jar', 'aria-label': `${w.jar.length} words in the jar` }, htmlEl(A.JAR), h('b', {}, String(w.jar.length)), h('small', {}, young ? 'words' : 'words in the jar'));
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
  type Item = (done: (ok: boolean, word?: string) => void) => void;
  let pips: HTMLElement = h('div');
  let right = 0, total = 0;
  const gotWords: string[] = [];

  function station(id: StationId) {
    if (!young && id === 'builder') { lists(); return; }
    setView(id);
    right = 0; total = 0; gotWords.length = 0;
    const items = (young ? itemsR : items3)(id, roundSize());
    pips = h('div', { class: 'dt-pips ww-pips', 'aria-hidden': 'true' }, ...items.map(() => h('i')));
    let k = 0;
    const next = () => {
      if (closed || view !== id) return;
      if (k >= items.length) { finish(id); return; }
      items[k]((ok, word) => {
        total++; if (ok) { right++; if (word) gotWords.push(word); }
        pips.children[k]?.classList.add(ok ? 'star' : 'was');
        k++; setTimeout(next, 250);
      });
    };
    next();
  }
  const head = (id: StationId) => { const st = STATIONS.find((x) => x.id === id)!; return h('div', { class: 'dt-case-head ww-head' }, h('span', { class: 'ww-head-icon', html: st.icon }), h('b', {}, st.name), pips); };
  /** Counts one answer: the learning level, today's goal and tickets. */
  const note = (ok: boolean, secs: number) => {
    noteAnswer(progressFor(c.key), settingsFor(c.key), 'spelling', ok);
    const t = countAnswer(c, ok, secs, 'spell');
    if (t) { ticket = t; s.toast('You earned a train ticket!'); }
  };

  /** A step with buttons to choose from; one is right. */
  function choose(id: StationId, o: { top: (HTMLElement | null)[]; options: { el: HTMLElement; right: boolean }[]; ask: () => void; after?: (tries: number) => Promise<unknown>; done: (ok: boolean) => void; cls?: string; count?: boolean }) {
    let tries = 0, locked = false;
    const t0 = performance.now();
    const opts = o.options.map((x, k) => {
      x.el.setAttribute('data-key', String(k + 1));
      x.el.setAttribute('data-right', String(x.right));
      x.el.addEventListener('click', () => {
        if (locked) return;
        if (x.right) {
          locked = true; x.el.classList.add('good'); sfx('coin');
          if (o.count !== false) note(tries === 0, (performance.now() - t0) / 1000);
          void (o.after ? o.after(tries) : speak(pick(['Yes!', 'Well done!', 'Brilliant!', 'Spot on!'], r))).then(() => setTimeout(() => o.done(tries === 0), 350));
          return;
        }
        tries++; sfx('oops');
        x.el.classList.remove('shake'); void x.el.offsetWidth; x.el.classList.add('shake', 'bad'); x.el.setAttribute('disabled', '');
        if (tries >= (teach().earlyHint ? 1 : 2)) opts.find((y) => y.getAttribute('data-right') === 'true')?.classList.add('glow');
        o.ask();
      });
      return x.el;
    });
    s.main.replaceChildren(h('div', { class: `ww-step ${o.cls ?? ''}` }, head(id), ...o.top, h('div', { class: `dt-opts ww-opts n${opts.length}` }, ...opts)));
    s.setAgain(o.ask);
    o.ask();
    keys((e) => { if (/^[1-9]$/.test(e.key)) opts[Number(e.key) - 1]?.click(); });
    opts[0]?.focus();
  }
  const picBtn = (w: string) => h('button', { class: 'ww-pic-btn', type: 'button', 'data-word': w, 'aria-label': w }, picEl(w));
  const wordBtn = (w: string, cls = '') => h('button', { class: `dt-card ww-card ${cls}`, type: 'button', 'data-word': w }, w);
  const why = (text: string) => { const p = h('p', { class: 'dt-why ww-why' }, text); s.main.querySelector('.ww-step')?.append(p); return speak(text); };

  // ---------------------------------------------------------------- Ezra's stations
  function itemsR(id: StationId, n: number): Item[] {
    const set = phonicsSet(c);
    const pool = wordsUpTo(set);
    const sounds = soundsUpTo(set);
    // Newer words come up more often
    const weighted = shuffled(pool.flatMap((p) => (p.set >= set - 1 ? [p, p, p] : [p])), r);
    const words: PWord[] = [];
    for (const p of weighted) if (words.length < n && !words.includes(p)) words.push(p);
    while (words.length < n) words.push(pick(pool, r));
    const others = (p: PWord, k: number, ok: (q: PWord) => boolean = () => true) => shuffled(pool.filter((q) => q.w !== p.w && ok(q)), r).slice(0, k);
    if (id === 'studio') return words.map((p, i) => [firstSound, rhyme, blendByEar][i % 3](p));
    if (id === 'builder') return words.map(build);
    if (id === 'machine') return words.map(readIt);
    if (id === 'factory') {
      const caps = shuffled(CAPTIONS.filter((x) => captionSet(x.text) <= Math.max(set, 2)), r);
      return Array.from({ length: Math.min(n, 4) }, (_, i) => sentence(caps[i % caps.length]));
    }
    return words.map(fixLabel);

    /** Which picture starts with this sound? */
    function firstSound(p: PWord): Item {
      return (done) => {
        const sd: Sound = sounds.find((x) => x.g === p.parts[0]) ?? sounds[0];
        const opts = shuffled([p, ...others(p, nChoices() - 1, (q) => q.parts[0] !== p.parts[0])], r);
        const ask = () => void speak('Which one starts with').then(() => playSound(c, sd.id));
        choose('studio', { top: [quill('Which picture starts with this sound?', 'pipkin'), h('div', { class: 'ww-big-sound' }, h('b', {}, sd.g), hearBtn(() => void playSound(c, sd.id), 'Hear the sound'))],
          options: opts.map((q) => ({ el: picBtn(q.w), right: q.w === p.w })), ask, cls: 'first',
          after: (tries) => { const rec = (workshopOf(c).sounds[sd.id] ??= { right: 0, wrong: 0 }); if (tries === 0) rec.right++; else rec.wrong++; return speak(p.w, { rate: 0.8 }).then(() => playSound(c, sd.id)); },
          done: (ok) => done(ok, p.w) });
      };
    }
    /** Which picture rhymes with this one? */
    function rhyme(p0: PWord): Item {
      // A word with a rhyming partner (this one, if it has one)
      const hasMate = (x: PWord) => pool.some((q) => q.w !== x.w && rime(q) === rime(x));
      const p = hasMate(p0) ? p0 : shuffled(pool.filter(hasMate), r)[0];
      if (!p) return blendByEar(p0);
      const mates = pool.filter((q) => q.w !== p.w && rime(q) === rime(p));
      return (done) => {
        const mate = pick(mates, r);
        const opts = shuffled([mate, ...others(p, nChoices() - 1, (q) => rime(q) !== rime(p) && q.w !== mate.w)], r);
        const ask = () => void speak(`Which one rhymes with ${p.w}?`);
        choose('studio', { top: [quill('Which one rhymes?', 'pipkin'), h('div', { class: 'ww-target' }, picEl(p.w, 'big'), hearBtn(() => void speak(p.w, { rate: 0.8 })))],
          options: opts.map((q) => ({ el: picBtn(q.w), right: q.w === mate.w })), ask, cls: 'rhyme',
          after: () => speak(`${p.w}, ${mate.w}. They rhyme!`), done: (ok) => done(ok, p.w) });
      };
    }
    /** Hear the sounds, find the picture (blending by ear). */
    function blendByEar(p: PWord): Item {
      return (done) => {
        const opts = shuffled([p, ...others(p, nChoices() - 1)], r);
        const ask = () => void speak('Listen.').then(() => soundOut(c, p, false)).then(() => speak('What is it?'));
        choose('studio', { top: [quill('Listen to the sounds. What is it?', 'pipkin'), hearBtn(ask, 'Hear the sounds again')],
          options: opts.map((q) => ({ el: picBtn(q.w), right: q.w === p.w })), ask, cls: 'blend',
          after: () => speak(p.w, { rate: 0.8 }), done: (ok) => done(ok, p.w) });
      };
    }
    /** Spell a picture word from sound tiles. */
    function build(p: PWord): Item {
      return (done) => {
        const extra = shuffled(sounds.map((x) => x.g).filter((g) => !p.parts.includes(g)), r).slice(0, Math.max(1, nChoices() - 1));
        const tileGs = shuffled([...new Set(p.parts)].concat(extra), r);
        let at = 0, slips = 0;
        const t0 = performance.now();
        const boxes = h('div', { class: 'ww-boxes' }, ...p.parts.map(() => h('span', { class: 'ww-box' })));
        const tiles = tileGs.map((g, k) => {
          const b = h('button', { class: 'ww-tile', type: 'button', 'data-g': g, 'data-key': String(k + 1) }, g);
          b.addEventListener('click', () => {
            if (at >= p.parts.length) return;
            void playSound(c, soundIdIn(p.w, g));
            if (g !== p.parts[at]) {
              slips++; sfx('oops'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
              if (slips >= (teach().earlyHint ? 1 : 2)) tiles.find((x) => x.dataset.g === p.parts[at])?.classList.add('glow');
              return;
            }
            sfx('tap'); tiles.forEach((x) => x.classList.remove('glow'));
            boxes.children[at].textContent = g; boxes.children[at].classList.add('on'); at++;
            boxes.dataset.next = p.parts[at] ?? '';
            if (at === p.parts.length) {
              sfx('coin'); note(slips === 0, (performance.now() - t0) / 1000);
              void soundOut(c, p, true, (i) => [...boxes.children].forEach((x, j) => x.classList.toggle('lit', j === i))).then(() => setTimeout(() => done(slips === 0, p.w), 400));
            }
          });
          return b;
        });
        boxes.dataset.next = p.parts[0];
        const ask = () => void speak(`${p.w}.`, { rate: 0.8 }).then(() => soundOut(c, p, false));
        s.main.replaceChildren(h('div', { class: 'ww-step build' }, head('builder'), quill('Say the sounds. Build the word!', 'pipkin'),
          h('div', { class: 'ww-target' }, picEl(p.w, 'big'), hearBtn(ask)), boxes, h('div', { class: 'ww-tiles' }, ...tiles)));
        s.setAgain(ask); ask();
        keys((e) => { if (/^[1-9]$/.test(e.key)) tiles[Number(e.key) - 1]?.click(); });
        tiles[0].focus();
      };
    }
    /** Read a written word with sound buttons, then find its picture. */
    function readIt(p: PWord): Item {
      return (done) => {
        const word = h('div', { class: 'ww-read' }, ...p.parts.map((g, i) => {
          const b = h('button', { class: `ww-gr ${g.length > 1 ? 'dg' : ''}`, type: 'button', 'aria-label': `Sound ${g}` }, h('span', {}, g), h('i'));
          b.addEventListener('click', () => { b.classList.add('lit'); void playSound(c, soundIdIn(p.w, p.parts[i])); });
          return b;
        }));
        const lever = h('button', { class: 'ww-lever', type: 'button', 'aria-label': 'Say all the sounds' }, htmlEl(A.MACHINE));
        lever.addEventListener('click', () => { sfx('whoosh'); void soundOut(c, p, false, (i) => [...word.children].forEach((x, j) => x.classList.toggle('lit', j === i))); });
        const opts = shuffled([p, ...others(p, nChoices() - 1)], r);
        choose('machine', { top: [quill(teach().earlyHint ? 'Tap each sound, or pull the lever. Then find the picture!' : 'Read the word. Find the picture!', 'pipkin'), h('div', { class: 'ww-machine' }, word, lever)],
          options: opts.map((q) => ({ el: picBtn(q.w), right: q.w === p.w })),
          ask: () => void speak('Read the word. Which picture is it?'), after: () => speak(p.w, { rate: 0.8 }), cls: 'read', done: (ok) => done(ok, p.w) });
      };
    }
    /** Build a short sentence from word cards. */
    function sentence(cap: { text: string; pics: string[] }): Item {
      return (done) => {
        const ws = cap.text.split(' ');
        let at = 0, slips = 0;
        const t0 = performance.now();
        const slots = h('div', { class: 'ww-sent' }, ...ws.map(() => h('span', { class: 'ww-slot' })));
        const cards = shuffled(ws.map((w, i) => ({ w, i })), r).map(({ w }, k) => {
          const b = h('button', { class: `dt-card ww-card ${CAPTION_TRICKY.has(w) ? 'tricky' : ''}`, type: 'button', 'data-word': w, 'data-key': String(k + 1) }, w);
          b.addEventListener('click', () => {
            if (b.disabled) return;
            void speak(w, { rate: 0.85 });
            if (w !== ws[at]) { slips++; sfx('oops'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); if (slips >= 2) cards.find((x) => x.dataset.word === ws[at] && !x.disabled)?.classList.add('glow'); return; }
            sfx('tap'); b.disabled = true; b.classList.add('used'); cards.forEach((x) => x.classList.remove('glow'));
            slots.children[at].textContent = w; slots.children[at].classList.add('on'); at++;
            slots.dataset.next = ws[at] ?? '';
            if (at === ws.length) { sfx('coin'); note(slips === 0, (performance.now() - t0) / 1000); void speak(cap.text, { rate: 0.85 }).then(() => setTimeout(() => done(slips <= 1), 400)); }
          });
          return b;
        });
        slots.dataset.next = ws[0];
        const ask = () => void speak(cap.text, { rate: 0.8 }).then(() => speak('Put the words in order.'));
        s.main.replaceChildren(h('div', { class: 'ww-step sentence' }, head('factory'), quill('Listen, then make the sentence!', 'pipkin'),
          h('div', { class: 'ww-target' }, ...cap.pics.map((w) => picEl(w, 'mid')), hearBtn(ask)), slots, h('div', { class: 'dt-opts ww-opts' }, ...cards)));
        s.setAgain(ask); ask();
        keys((e) => { if (/^[1-9]$/.test(e.key)) cards[Number(e.key) - 1]?.click(); });
        cards[0].focus();
      };
    }
    /** Pipkin's label has one wrong sound: find it, then fix it. */
    function fixLabel(p: PWord): Item {
      return (done) => {
        const at = Math.floor(r() * p.parts.length);
        const good = p.parts[at];
        const isV = (g: string) => /^[aeiou]$/.test(g);
        const swaps = sounds.map((x) => x.g).filter((g) => g !== good && (isV(g) === isV(good)));
        const bad = pick(swaps.length ? swaps : ['a', 'e', 'i', 'o', 'u'].filter((x) => x !== good), r);
        const label = p.parts.map((g, i) => (i === at ? bad : g));
        let first = true;
        choose('desk', { top: [quill(`Oh no! I wrote the label for the ${p.w} and got a sound wrong. Which one?`, 'pipkin'), h('div', { class: 'ww-target' }, picEl(p.w, 'big'), hearBtn(() => void speak(p.w, { rate: 0.8 })))],
          options: label.map((g, i) => ({ el: h('button', { class: 'ww-tile label', type: 'button', 'data-g': g }, g), right: i === at })),
          ask: () => void speak(`It should say ${p.w}. Which sound is wrong?`), cls: 'fix', count: false,
          after: (tries) => { first = tries === 0; return speak('Yes, that one!'); },
          done: () => {
            const fixes = shuffled([good, bad, ...shuffled(swaps.filter((g) => g !== bad), r).slice(0, Math.max(0, nChoices() - 2))], r);
            choose('desk', { top: [quill('Which sound should it be?', 'pipkin'), h('div', { class: 'ww-target' }, picEl(p.w, 'big'), h('div', { class: 'ww-label' }, ...label.map((g, i) => h('span', { class: i === at ? 'gap' : '' }, i === at ? '?' : g))))],
              options: fixes.map((g) => ({ el: h('button', { class: 'ww-tile', type: 'button', 'data-g': g }, g), right: g === good })),
              ask: () => void speak(`${p.w}. Which sound goes in the gap?`), cls: 'fix2',
              after: () => soundOut(c, p, true), done: (ok) => done(ok && first, p.w) });
          } });
      };
    }
  }

  // ---------------------------------------------------------------- Ebony-Rose's stations
  function items3(id: StationId, n: number): Item[] {
    if (id === 'studio') return shuffled(SOUND_ITEMS, r).slice(0, n).map(soundItem);
    if (id === 'machine') {
      const joins = shuffled(MORPH.filter((m) => m.kind === 'join'), r);
      const fams = shuffled(MORPH.filter((m) => m.kind === 'family'), r);
      return Array.from({ length: n }, (_, i) => (i % 3 === 2 ? fams[i % fams.length] : joins[i])).map(morph);
    }
    if (id === 'factory') {
      const kinds = shuffled(['homo', 'apo', 'dict', 'homo', 'apo', 'dict', 'dict', 'homo'], r).slice(0, n);
      let hi = Math.floor(r() * HOMOPHONES.length), ai = Math.floor(r() * APOSTROPHES.length);
      const dict = shuffled(YEAR_3.filter((w) => w.gap.includes('___') && !/[^a-z]/.test(w.word)), r);
      return kinds.map((k, i) => (k === 'homo' ? homophone(HOMOPHONES[hi++ % HOMOPHONES.length]) : k === 'apo' ? apostrophe(APOSTROPHES[ai++ % APOSTROPHES.length]) : dictation(dict[i].word, dict[i].gap)));
    }
    // desk
    const pool = shuffled(Object.keys(MISTAKES).filter((w) => word3(w)), r).slice(0, n);
    return pool.map(proofread);

    function soundItem(it: typeof SOUND_ITEMS[number]): Item {
      return (done) => {
        const opts = shuffled([it.right, ...it.wrong.slice(0, Math.max(1, nChoices() - 1))], r);
        choose('studio', { top: [quill(`Listen for the "${it.sound}" sound. Which spelling is right?`), h('div', { class: 'ww-big-sound old' }, h('small', {}, 'The sound'), h('b', {}, it.sound), hearBtn(() => void speak(it.right, { rate: 0.85 }), 'Hear the word'))],
          options: opts.map((w) => ({ el: wordBtn(w), right: w === it.right })),
          ask: () => void speak(`${it.right}. Which spelling is right?`, { rate: 0.9 }), after: () => why(it.tip), cls: 'alt', done: (ok) => done(ok, it.right) });
      };
    }
    function morph(m: typeof MORPH[number]): Item {
      return (done) => {
        if (m.kind === 'family') {
          const opts = shuffled([m.right, ...m.wrong], r);
          choose('machine', { top: [quill(`Word families! Which word is NOT in the "${m.a}" family?`), h('div', { class: 'ww-sum family' }, h('b', {}, m.a))],
            options: opts.map((w) => ({ el: wordBtn(w), right: w === m.right })),
            ask: () => void speak(`Which word is not in the ${m.a} family?`), after: () => why(m.why), cls: 'family', done: (ok) => done(ok, m.a) });
          return;
        }
        const opts = shuffled([m.right, ...m.wrong.slice(0, Math.max(1, nChoices() - 1))], r);
        choose('machine', { top: [quill('Feed the machine! What comes out?'), h('div', { class: 'ww-sum' }, h('b', {}, m.a), h('i', {}, '+'), h('b', { class: 'affix' }, m.b), h('i', {}, '='), h('b', { class: 'q' }, '?'))],
          options: opts.map((w) => ({ el: wordBtn(w), right: w === m.right })),
          ask: () => void speak(`${m.a} plus ${m.b}. Which spelling is right?`),
          after: () => { const q = s.main.querySelector('.ww-sum .q'); if (q) q.textContent = m.right; return why(m.why); }, cls: 'join', done: (ok) => done(ok, m.right) });
      };
    }
    function homophone(set: [string, string][]): Item {
      return (done) => {
        const [w, gap] = pick(set, r);
        choose('factory', { top: [quill('These words sound the same. Which one fits?'), h('div', { class: 'dt-clue gap' }, h('b', {}, gap.replace('___', '_____')))],
          options: shuffled(set.map(([x]) => x), r).map((x) => ({ el: wordBtn(x), right: x === w })),
          ask: () => void speak(gap.replace('___', w)), after: () => speak(gap.replace('___', w)), cls: 'homo', done: (ok) => done(ok, w) });
      };
    }
    function apostrophe(a: typeof APOSTROPHES[number]): Item {
      return (done) => {
        const opts = shuffled([a.right, ...a.wrong], r);
        choose('factory', { top: [quill(`Who owns it? (${a.note})`), h('div', { class: 'dt-clue gap' }, h('small', {}, a.note), h('b', {}, a.gap.replace('___', '_____')))],
          options: opts.map((w) => ({ el: wordBtn(w, 'apo'), right: w === a.right })),
          ask: () => void speak(`${a.note}. Which one fits?`), after: () => why(a.why), cls: 'apo', done: (ok) => done(ok, a.right) });
      };
    }
    /** Dictation: hear the sentence, type the missing word. */
    function dictation(word: string, gap: string): Item {
      return (done) => {
        const full = gap.replace('___', word);
        let typed = '', tries = 0, locked = false;
        const t0 = performance.now();
        const out = h('div', { class: 'ww-typed', 'aria-live': 'polite', 'data-word': word });
        const draw = () => { out.replaceChildren(...Array.from({ length: Math.max(word.length, typed.length) }, (_, i) => h('span', { class: 'hw-slot' }, typed[i] ?? ''))); };
        const check = () => {
          if (locked || !typed) return;
          const ok = same(typed, word);
          if (ok || tries >= 1) {
            locked = true;
            note(ok && tries === 0, (performance.now() - t0) / 1000);
            if (ok) { sfx('coin'); out.classList.add('good'); void speak(pick(['Spot on!', 'Perfect spelling!', 'Yes!'], r)).then(() => setTimeout(() => done(tries === 0, word), 500)); return; }
            sfx('oops'); typed = word; draw(); out.classList.add('shown');
            void speak(`It's spelt ${[...word].join(', ')}. ${word}.`, { rate: 0.85 });
            const nx = button({ icon: 'play', label: 'Next', colour: 'green', big: true, onClick: () => done(false, word) });
            pad.replaceChildren(nx); nx.focus();
            return;
          }
          tries++; sfx('oops');
          out.classList.remove('shake'); void out.offsetWidth; out.classList.add('shake');
          void speak('Not quite. Listen again and have another go.').then(() => speak(word, { rate: 0.8 }));
          typed = ''; draw();
        };
        const key = (k: string) => { if (locked) return; if (k === 'del') typed = typed.slice(0, -1); else if (k === 'ok') { check(); return; } else if (typed.length < 20) typed += k; sfx('tap'); draw(); };
        const pad = h('div', { class: 'hw-letters ww-keys' });
        for (const row of ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']) {
          const rr = h('div', { class: 'hw-letter-row' });
          for (const ch of row) { const b = h('button', { class: 'hw-letter', type: 'button' }, ch); b.addEventListener('click', () => key(ch)); rr.append(b); }
          pad.append(rr);
        }
        const del = h('button', { class: 'hw-letter wide del', type: 'button', 'aria-label': 'Rub out' }, iconEl('back'));
        del.addEventListener('click', () => key('del'));
        const ok = h('button', { class: 'hw-letter wide ok', type: 'button', 'aria-label': 'Check' }, iconEl('tick'));
        ok.addEventListener('click', () => key('ok'));
        pad.lastElementChild!.append(del, ok);
        draw();
        const ask = () => void speak(full, { rate: 0.85 }).then(() => speak(`Write the word: ${word}.`, { rate: 0.85 }));
        s.main.replaceChildren(h('div', { class: 'ww-step dict' }, head('factory'), quill('Dictation! Listen, then write the missing word.'),
          h('div', { class: 'dt-clue gap' }, h('b', {}, gap.replace('___', '_____'))), hearBtn(ask), out, pad));
        s.setAgain(ask); ask();
        keys((e) => {
          if (e.target instanceof HTMLInputElement) return;
          if (/^[a-zA-Z]$/.test(e.key)) { key(e.key.toLowerCase()); e.preventDefault(); }
          else if (e.key === 'Backspace') { key('del'); e.preventDefault(); }
          else if (e.key === 'Enter' && !(document.activeElement instanceof HTMLButtonElement && !document.activeElement.classList.contains('hw-letter'))) { key('ok'); e.preventDefault(); }
        });
      };
    }
    /** A sentence with one spelling mistake: find it, then fix it. */
    function proofread(word: string): Item {
      return (done) => {
        const w3 = word3(word)!;
        const wrong = pick(MISTAKES[word], r);
        const starts = w3.gap.startsWith('___');
        const cap = (x: string) => (starts ? x[0].toUpperCase() + x.slice(1) : x);
        const text = w3.gap.replace('___', cap(wrong));
        const bits = text.split(' ');
        let first = true;
        choose('desk', { top: [quill('One word in this sentence is spelt wrong. Can you find it?'), h('div', { class: 'ww-page' }, htmlEl(A.DESK))],
          options: bits.map((b) => ({ el: h('button', { class: 'dt-sword ww-word', type: 'button' }, b), right: b.replace(/[^A-Za-z']/g, '').toLowerCase() === wrong.toLowerCase() })),
          ask: () => void speak('Read the sentence. Which word is spelt wrong?'), cls: 'proof', count: false,
          after: (tries) => { first = tries === 0; return speak('Found it!'); },
          done: () => {
            const fixes = shuffled([word, ...MISTAKES[word]], r);
            choose('desk', { top: [quill('How should it be spelt?'), h('div', { class: 'dt-clue gap' }, h('b', {}, w3.gap.replace('___', '_____')))],
              options: fixes.map((x) => ({ el: wordBtn(cap(x)), right: x === word })),
              ask: () => void speak(`Which is the right spelling of ${word}?`), cls: 'proof2',
              after: () => speak(w3.gap.replace('___', word)), done: (ok) => done(ok && first, word) });
          } });
      };
    }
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
    const fresh = gotWords.filter((x) => !w.jar.includes(x));
    w.jar = [...w.jar, ...fresh].slice(-120);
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
      reset: () => { delete progressFor(c.key).wordWorkshop; touchProgress(c.key); },
    };
  }
  home();
  return leave;
}

