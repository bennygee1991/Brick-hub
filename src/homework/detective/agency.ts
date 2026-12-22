/**
 * The Word Detective Agency (Tricky Words), for both children. Detective Dot,
 * a ladybird in a deerstalker, gives out cases. Every word in a case is a
 * little mystery:
 *
 * Ezra (Year R): hear the word and find it, then read it in a sentence (tap
 * the word in the sentence). The case ends with a footprint trail: Dot says
 * the case's words and he follows them to find who did it.
 *
 * Ebony-Rose (Year 3): a meaning clue, then the word in a sentence with a
 * gap, then how the word is built (split it into its parts, or clap its
 * syllables). The case ends by cracking a homophone code.
 *
 * Words the child knows come back later as "cold cases". The casebook shows
 * every word: solved, on the case, or not opened yet. Words come from the
 * child's active tricky-word lists, which include the school's own list.
 */
import { sfx } from '../../core/audio';
import { progressFor, settingsFor, touchProgress, type Child, type Ticket } from '../../family/family';
import { activeWords, listsFor, practiseOrder, recordWord, type SchoolList } from '../../family/wordLists';
import { button, h, htmlEl } from '../../ui/dom';
import { confettiBurst, fanfare } from '../celebrate';
import { animalPic } from '../french/art';
import { levelFor, noteAnswer, teaching } from '../learning';
import { countAnswer, countRound, shell, shuffled } from '../practice';
import { speak } from '../speech';
import { distractors, sayWord } from '../trickyWords';
import * as A from './art';
import { HOMOPHONES, YEAR_3, YEAR_3_WORDS, YEAR_R_WORDS, sentenceFor, word3 } from './bank';

/** The school's lists, added once for each child. */
export const SCHOOL: SchoolList[] = [
  { id: 'school-ezra-tricky', child: 'ezra', kind: 'tricky', name: 'School tricky words (booklet)', words: () => [...YEAR_R_WORDS] },
  { id: 'school-ebony-y34', child: 'ebony', kind: 'tricky', name: 'Year 3 and 4 words (reading)', words: () => [...YEAR_3_WORDS] },
];

type Kind = 'chien' | 'chat' | 'canard' | 'oiseau' | 'lapin' | 'poisson';
export const STORIES: { title: string; intro: string; who: [Kind, string]; reveal: string }[] = [
  { title: 'The missing bun', intro: 'Someone took a bun from the bakery!', who: ['chien', '#A86B3C'], reveal: 'It was the dog! He has crumbs on his nose.' },
  { title: 'The blue paw prints', intro: 'Who walked through the blue paint?', who: ['chat', '#F5A524'], reveal: 'It was the cat! Look at her blue paws.' },
  { title: 'The nibbled carrots', intro: 'Who nibbled the carrots in the garden?', who: ['lapin', '#FFFFFF'], reveal: 'It was the rabbit! Munch, munch.' },
  { title: 'Footprints by the pond', intro: 'Who left little webbed footprints by the pond?', who: ['canard', '#FFD84D'], reveal: 'It was the duck! Quack!' },
  { title: 'The splash in the night', intro: 'What made a big splash in the night?', who: ['poisson', '#F5A524'], reveal: 'It was the fish, jumping for a fly!' },
  { title: 'The missing sock', intro: 'A sock has gone from the washing line!', who: ['chien', '#23324A'], reveal: 'It was the puppy! He is playing with it.' },
  { title: 'The song at sunrise', intro: 'Who woke everyone up so early?', who: ['oiseau', '#3B5BDB'], reveal: 'It was the bird, singing good morning!' },
  { title: 'The knocked-over flowers', intro: 'Who knocked over the flowers?', who: ['chat', '#23324A'], reveal: 'It was the cat, chasing a fly!' },
];
export const storyFor = (n: number) => STORIES[n % STORIES.length];

const clean = (w: string) => w.toLowerCase().replace(/[^a-z']/g, '');
const same = (a: string, b: string) => clean(a) === clean(b);

/** Words that look a bit like `word` (same first letter or a similar length), from `pool`. */
export function lookalikes(word: string, pool: string[], n: number, r: () => number): string[] {
  const w = word.toLowerCase();
  const near = pool.filter((x) => !same(x, w) && (x[0].toLowerCase() === w[0] || Math.abs(x.length - w.length) <= 1));
  const out: string[] = [];
  for (const x of [...shuffled(near, r), ...shuffled(pool, r)]) if (out.length < n && !same(x, w) && !out.some((y) => same(y, x))) out.push(x);
  return out;
}

/** The sentence for a word in this child's lists: the grown-up's own sentence first, then the bank's. */
function sentenceOf(c: Child, word: string): string | null {
  for (const l of listsFor(c.key, 'tricky')) { const s = l.sentences?.[word] ?? l.sentences?.[word.toLowerCase()]; if (s) return s; }
  return sentenceFor(word);
}
/** The sentence with the word taken out (___), if the word is really in it. */
export function gapOf(sentence: string, word: string): string | null {
  const re = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
  return re.test(sentence) ? sentence.replace(re, '___') : null;
}

/** How a word is going, without starting a record for it (looking must not count as trying). */
const peek = (c: Child, w: string) => progressFor(c.key).words[w.toLowerCase()];

export const detectiveOf = (c: Child) => (progressFor(c.key).detective ??= { cases: 0, culprits: [] });

export function openAgency(parent: HTMLElement, o: { child: Child; rng?: () => number; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  const c = o.child;
  const young = c.track === 'rocket';
  const r = o.rng ?? Math.random;
  let ticket: Ticket | null = null;
  let closed = false;
  let offKeys: (() => void) | null = null;
  let view: 'home' | 'case' | 'book' = 'home';
  const s = shell(parent, { title: 'Word Detectives', icon: A.LENS, colour: '#F5A524', cls: 'dt', young, onClose: () => (view === 'home' ? leave() : home()) });
  const closeBtn = s.head.firstElementChild as HTMLElement;
  const setView = (v: typeof view) => { view = v; closeBtn.setAttribute('aria-label', v === 'home' ? 'Back to the classroom' : 'Back to the agency'); };
  const leave = () => { if (closed) return; closed = true; offKeys?.(); window.removeEventListener('keydown', onEsc); s.close(); o.onClose({ ticket }); };
  const onEsc = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; e.preventDefault(); if (view === 'home') leave(); else home(); };
  window.addEventListener('keydown', onEsc);
  const keys = (fn: ((e: KeyboardEvent) => void) | null) => { offKeys?.(); offKeys = null; if (fn) { window.addEventListener('keydown', fn); offKeys = () => window.removeEventListener('keydown', fn); } };
  const level = () => levelFor(progressFor(c.key), settingsFor(c.key), 'tricky');
  const teach = () => teaching(level(), young);
  /** How many cards to choose from. */
  const nChoices = () => { const t = teach(); return t.maxChoices || (young ? (level() >= 4 ? 4 : 3) : 4); };
  const caseSize = () => Math.max(3, Math.round((young ? 4 : 4) * teach().roundScale));
  const dot = (text: string) => h('div', { class: 'dt-dot' }, h('span', { class: 'dt-dot-pic', html: A.DOT }), h('div', { class: 'nr-bubble dt-bubble', role: 'status' }, text));

  const words = () => activeWords(c.key, 'tricky');
  const own = () => [...new Set([...words(), ...listsFor(c.key, 'tricky').flatMap((l) => l.words)])];

  // ---------------------------------------------------------------- the agency's front page
  function home() {
    setView('home'); keys(null);
    const d = detectiveOf(c);
    const all = words();
    if (!all.length) {
      s.main.replaceChildren(h('div', { class: 'hw-end' }, h('div', { class: 'hw-big', html: A.DOT }), h('p', {}, 'No tricky words yet. A grown-up can add a list in the grown-ups area.')));
      s.setAgain(() => void speak('No tricky words yet. Ask a grown-up to add a list.'));
      void speak('No tricky words yet. Ask a grown-up to add a list.');
      return;
    }
    const st = storyFor(d.cases);
    const known = all.filter((w) => peek(c, w)?.known).length;
    const line = d.cases === 0
      ? (young ? "Hello, detective! I'm Dot. Can you help me solve word mysteries?" : "Hello, detective! I'm Detective Dot. Every word is a mystery. Let's solve some cases!")
      : (young ? `Case ${d.cases + 1}! ${st.intro}` : `Case ${d.cases + 1}: ${st.title}. ${st.intro}`);
    const start = h('button', { class: 'dt-start', type: 'button', 'data-act': 'case' }, htmlEl(A.CASE_FILE), h('b', {}, `Case ${d.cases + 1}`), h('i', {}, st.title));
    start.addEventListener('click', () => { sfx('tap'); openCase(); });
    const book = h('button', { class: 'dt-start book', type: 'button', 'data-act': 'book' }, htmlEl(A.CASEBOOK), h('b', {}, 'My casebook'), h('i', {}, `${known} of ${all.length} solved`));
    book.addEventListener('click', () => { sfx('tap'); casebook(); });
    // The clue board: a photo of who did it, for each solved case (the last eight)
    const photos = d.culprits.slice(-8).map((k, i) => {
      const [kind, col] = k.split(':') as [Kind, string];
      return h('div', { class: 'dt-photo', style: `--tilt:${((i * 37) % 9) - 4}deg` }, h('span', { html: animalPic(kind, col) }), h('small', {}, `Case ${d.cases - Math.min(8, d.culprits.length) + i + 1}`));
    });
    const board = h('div', { class: 'dt-board', 'aria-label': `${d.cases} cases solved` },
      photos.length ? null : h('p', { class: 'dt-board-empty' }, young ? 'Solved cases go here' : 'Your solved cases will be pinned here'), ...photos);
    s.main.replaceChildren(h('div', { class: 'dt-home' },
      h('div', { class: 'dt-office', html: A.OFFICE }),
      h('div', { class: 'dt-home-left' }, dot(line), h('div', { class: 'dt-starts' }, start, book)),
      board));
    s.setAgain(() => void speak(line));
    void speak(line);
    start.focus();
  }

  // ---------------------------------------------------------------- a case
  function openCase() {
    setView('case');
    const d = detectiveOf(c);
    const st = storyFor(d.cases);
    const today = new Date().toISOString().slice(0, 10);
    const all = words();
    const order = practiseOrder(c.key, all).filter((w) => !peek(c, w)?.known);
    const pick = (order.length ? order : practiseOrder(c.key, all)).slice(0, caseSize());
    while (pick.length < Math.min(3, all.length)) { const x = all[Math.floor(r() * all.length)]; if (!pick.some((y) => same(y, x))) pick.push(x); }
    const cold = all.filter((w) => { const ws = peek(c, w); return ws?.known && ws.due && ws.due <= today; }).slice(0, young ? 1 : 2);
    let right = 0, total = 0;
    const pips = h('div', { class: 'dt-pips', 'aria-hidden': 'true' }, ...pick.map(() => h('i')));

    /** One step: something to see and hear, and buttons; calls done(firstTry). */
    function step(o: { top: (HTMLElement | null)[]; options: { el: HTMLElement; right: boolean }[]; ask: () => void; after?: () => Promise<unknown>; done: (ok: boolean) => void; cls?: string }) {
      let tries = 0, locked = false;
      const t0 = performance.now();
      const opts = o.options.map((x, k) => {
        x.el.setAttribute('data-key', String(k + 1));
        x.el.setAttribute('data-right', String(x.right));
        x.el.addEventListener('click', () => {
          if (locked) return;
          const secs = (performance.now() - t0) / 1000;
          if (x.right) {
            locked = true; x.el.classList.add('good'); sfx('coin');
            note(tries === 0, secs);
            void (o.after ?? (() => speak(['Yes!', 'Well done!', 'Brilliant!', 'Case cracked!'][Math.floor(r() * 4)])))().then(() => setTimeout(() => o.done(tries === 0), 350));
            return;
          }
          tries++; sfx('oops');
          x.el.classList.remove('shake'); void x.el.offsetWidth; x.el.classList.add('shake', 'bad'); x.el.setAttribute('disabled', '');
          if (tries >= (teach().earlyHint ? 1 : 2)) opts.find((y) => y.getAttribute('data-right') === 'true')?.classList.add('glow');
          o.ask();
        });
        return x.el;
      });
      s.main.replaceChildren(h('div', { class: `dt-case ${o.cls ?? ''}` }, h('div', { class: 'dt-case-head' }, h('b', {}, st.title), pips), ...o.top, h('div', { class: `dt-opts n${opts.length}` }, ...opts)));
      s.setAgain(o.ask);
      o.ask();
      keys((e) => { if (/^[1-9]$/.test(e.key)) opts[Number(e.key) - 1]?.click(); });
      opts[0]?.focus();
    }
    const note = (ok: boolean, secs: number) => {
      total++; if (ok) right++;
      noteAnswer(progressFor(c.key), settingsFor(c.key), 'tricky', ok);
      const t = countAnswer(c, ok, secs, 'tricky');
      if (t) { ticket = t; s.toast('You earned a train ticket!'); }
    };
    const wordCard = (w: string, cls = '') => h('button', { class: `dt-card ${cls}`, type: 'button', 'data-word': w }, w);

    // Find the word: hear it and pick it out
    const find = (word: string, label: string) => (next: (ok: boolean) => void) => {
      const opts = shuffled([word, ...distractors(word, own().filter((x) => !same(x, word)), r).slice(0, nChoices() - 1)], r);
      step({ top: [dot(label), h('div', { class: 'dt-hear' }, button({ icon: 'soundOn', aria: 'Hear the word again', colour: 'orange', big: true, onClick: () => void sayWord(c, word) }))],
        options: opts.map((w) => ({ el: wordCard(w), right: same(w, word) })),
        ask: () => void sayWord(c, word), cls: 'find', done: next });
    };
    // Read it in a sentence: tap the word in the sentence
    const inSentence = (word: string) => (next: (ok: boolean) => void) => {
      const sentence = sentenceOf(c, word)!;
      const bits = sentence.split(' ');
      const say = () => speak(sentence, { rate: 0.85 }).then(() => speak(`Tap the word: ${word}`)).then(() => sayWord(c, word));
      step({ top: [dot(young ? 'Listen! Tap the word I say in the sentence.' : `Tap "${word}" in the sentence.`)],
        options: bits.map((b) => ({ el: h('button', { class: 'dt-sword', type: 'button' }, b), right: same(b, word) })),
        ask: () => void say(), cls: 'sentence', after: () => speak(sentence, { rate: 0.85 }), done: next });
    };
    // Year 3: a meaning clue
    const meaning = (word: string) => (next: (ok: boolean) => void) => {
      const w3 = word3(word)!;
      const opts = shuffled([word, ...lookalikes(word, YEAR_3_WORDS, nChoices() - 1, r)], r);
      step({ top: [dot('Read the clue. Which word is it?'), h('div', { class: 'dt-clue' }, h('small', {}, 'Clue'), h('b', {}, `It means: ${w3.meaning}.`))],
        options: opts.map((w) => ({ el: wordCard(w), right: same(w, word) })),
        ask: () => void speak(`Clue: it means ${w3.meaning}.`), after: () => sayWord(c, word), cls: 'meaning', done: next });
    };
    // Year 3: the word in context (a sentence with a gap)
    const context = (word: string, gap: string) => (next: (ok: boolean) => void) => {
      const pool = word3(word) ? YEAR_3_WORDS : own();
      const opts = shuffled([word, ...lookalikes(word, pool, Math.min(3, nChoices()) - 1, r)], r);
      const full = gap.replace('___', word);
      step({ top: [dot('Which word fits the gap?'), h('div', { class: 'dt-clue gap' }, h('b', {}, gap.replace('___', '_____')))],
        options: opts.map((w) => ({ el: wordCard(w), right: same(w, word) })),
        ask: () => void speak('Which word fits the gap?'), after: () => speak(full), cls: 'context', done: next });
    };
    // Year 3: how the word is built
    const structure = (word: string) => (next: (ok: boolean) => void) => {
      const w3 = word3(word)!;
      if (w3.parts) {
        const [a, b, why] = w3.parts;
        const decoyFrom = shuffled(YEAR_3.filter((x) => x.parts && x.word !== w3.word), r)[0];
        const decoy = decoyFrom ? decoyFrom.parts![0] : 'un';
        let at = 0, slips = 0;
        const t0 = performance.now();
        const tiles = shuffled([a, b, decoy], r).map((t) => {
          const el = h('button', { class: 'dt-card part', type: 'button', 'data-part': t, 'data-order': t === a ? '1' : t === b ? '2' : '0' }, t);
          el.addEventListener('click', () => {
            const want = at === 0 ? a : b;
            if (t !== want) { slips++; sfx('oops'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); if (slips > 1) tiles.find((x) => x.textContent === want)?.classList.add('glow'); return; }
            sfx('tap'); el.classList.add('good'); el.setAttribute('disabled', ''); el.classList.remove('glow');
            slot.children[at].textContent = t; slot.children[at].classList.add('on'); at++;
            if (at === 2) {
              note(slips === 0, (performance.now() - t0) / 1000);
              noteEl.hidden = false; sfx('coin');
              void speak(`${a}, ${b}. ${why}.`).then(() => setTimeout(() => next(slips === 0), 600));
            }
          });
          return el;
        });
        const slot = h('div', { class: 'dt-slots' }, h('span', { class: 'dt-slot' }), h('i', {}, '+'), h('span', { class: 'dt-slot' }));
        const noteEl = h('p', { class: 'dt-why' }, `${a} + ${b}: ${why}.`);
        noteEl.hidden = true;
        s.main.replaceChildren(h('div', { class: 'dt-case parts' }, h('div', { class: 'dt-case-head' }, h('b', {}, st.title), pips),
          dot(`How is "${word}" built? Tap its two parts in order.`), h('div', { class: 'dt-big-word' }, htmlEl(A.PARTS), h('b', {}, word)), slot, h('div', { class: 'dt-opts n3' }, ...tiles), noteEl));
        const ask = () => void speak(`How is ${word} built? Tap its two parts in order.`);
        s.setAgain(ask); ask();
        tiles.forEach((t, k) => t.setAttribute('data-key', String(k + 1)));
        keys((e) => { if (/^[1-3]$/.test(e.key)) tiles[Number(e.key) - 1]?.click(); });
        tiles[0].focus();
        return;
      }
      const n = w3.syl!.length;
      const nums = [1, 2, 3, 4].slice(0, Math.max(3, Math.min(4, nChoices())));
      if (!nums.includes(n)) nums[nums.length - 1] = n;
      step({ top: [dot(`Clap it! How many syllables in "${word}"?`), h('div', { class: 'dt-big-word' }, htmlEl(A.CLAP), h('b', {}, word))],
        options: nums.map((k) => ({ el: wordCard(String(k), 'num'), right: k === n })),
        ask: () => void speak(`Clap it! How many syllables in ${word}?`).then(() => sayWord(c, word)),
        after: async () => {
          const big = s.main.querySelector('.dt-big-word b');
          if (big) big.textContent = w3.syl!.join(' • ');
          await speak(`${n} syllable${n === 1 ? '' : 's'}.`);
        },
        cls: 'syllables', done: next });
    };

    // The plan: cold cases first, then each word's steps
    type Step = (next: (ok: boolean) => void) => void;
    const plan: { word: string | null; steps: Step[]; cold?: boolean }[] = [];
    for (const w of cold) plan.push({ word: w, cold: true, steps: [find(w, young ? 'A cold case! Do you still know this one?' : 'Cold case! An old word is back. Find it.')] });
    for (const w of pick) {
      const steps: Step[] = [];
      if (young) {
        steps.push(find(w, 'Listen! Find the word I say.'));
        if (sentenceOf(c, w) && sentenceOf(c, w)!.split(' ').some((b) => same(b, w))) steps.push(inSentence(w));
      } else {
        const w3 = word3(w);
        steps.push(w3 ? meaning(w) : find(w, 'Listen. Find the word.'));
        const sent = w3 ? w3.gap : (sentenceOf(c, w) ? gapOf(sentenceOf(c, w)!, w) : null);
        if (sent) steps.push(context(w, sent));
        if (w3 && (w3.parts || (w3.syl && w3.syl.length >= 1))) steps.push(structure(w));
      }
      plan.push({ word: w, steps });
    }
    let wi = 0, si = 0, clean0 = true;
    const run = () => {
      if (closed) return;
      if (wi >= plan.length) { finale(); return; }
      const p = plan[wi];
      if (si === 0) clean0 = true;
      if (si >= p.steps.length) {
        if (p.word) recordWord(c.key, p.word, clean0);
        if (!p.cold) pips.children[pick.indexOf(p.word!)]?.classList.add(clean0 ? 'star' : 'was');
        wi++; si = 0; run(); return;
      }
      p.steps[si]((ok) => { if (!ok) clean0 = false; si++; run(); });
    };
    // Intro card
    const begin = button({ icon: 'play', label: young ? "Let's go!" : 'Start the case', colour: 'green', big: true, onClick: () => run() });
    s.main.replaceChildren(h('div', { class: 'dt-case intro' }, h('div', { class: 'dt-case-head' }, h('b', {}, `Case ${d.cases + 1}: ${st.title}`)),
      h('div', { class: 'dt-file' }, htmlEl(A.CASE_FILE), h('p', {}, st.intro), h('p', { class: 'dt-small' }, young ? `Find ${pick.length} words to solve it.` : `Solve ${pick.length} word mysteries to crack the case.`)),
      dot(young ? 'Help me find out!' : "Let's investigate!"), begin));
    const introSay = () => void speak(`${st.title}. ${st.intro} ${young ? 'Help me find out!' : "Let's investigate!"}`);
    s.setAgain(introSay); introSay();
    keys(null);
    begin.focus();

    // ---------------------------------------------------------------- the end of the case
    function finale() {
      if (young) trail(); else code();
    }
    /** Ezra: a trail of footprints, one word on each. Dot says them; follow the trail. */
    function trail() {
      const order = shuffled(pick, r);
      let k = 0, slips = 0;
      const t0 = performance.now();
      const prints = shuffled(pick, r).map((w, i) => {
        const b = h('button', { class: 'dt-print', type: 'button', 'data-word': w, style: `--i:${i}` }, htmlEl(A.FOOTPRINT), h('b', {}, w));
        b.addEventListener('click', () => {
          if (k >= order.length || b.classList.contains('good')) return;
          if (!same(w, order[k])) { slips++; sfx('oops'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); if (slips > 1) prints.find((x) => same(x.dataset.word!, order[k]))?.classList.add('glow'); void sayWord(c, order[k]); return; }
          b.classList.add('good'); b.classList.remove('glow'); sfx('coin'); k++;
          trailEl.dataset.next = order[k] ?? '';
          if (k === order.length) { note(slips === 0, (performance.now() - t0) / 1000); setTimeout(reveal, 500); }
          else void sayWord(c, order[k]);
        });
        return b;
      });
      const trailEl = h('div', { class: 'dt-trail', 'data-next': order[0] });
      s.main.replaceChildren(h('div', { class: 'dt-case trail' }, h('div', { class: 'dt-case-head' }, h('b', {}, st.title), pips),
        dot('Follow the footprints! Tap each word I say.'), trailEl));
      trailEl.append(...prints, h('span', { class: 'dt-hide', html: A.svg('<path d="M6 58c4-20 14-34 26-34s22 14 26 34z" fill="#5DB143" stroke="#23324A" stroke-width="3"/><circle cx="20" cy="40" r="6" fill="#7BC74D"/><circle cx="42" cy="36" r="7" fill="#7BC74D"/>') }));
      const ask = () => void speak('Follow the footprints! Tap each word I say.').then(() => sayWord(c, order[k]));
      s.setAgain(() => void sayWord(c, order[Math.min(k, order.length - 1)]));
      ask();
      prints.forEach((p, i) => p.setAttribute('data-key', String(i + 1)));
      keys((e) => { if (/^[1-9]$/.test(e.key)) prints[Number(e.key) - 1]?.click(); });
      prints[0].focus();
    }
    /** Ebony-Rose: crack the homophone code (two sentences, pick the right spelling). */
    function code() {
      const set = HOMOPHONES[d.cases % HOMOPHONES.length];
      const two = shuffled(set, r).slice(0, 2);
      let k = 0;
      const one = () => {
        if (k >= two.length) { reveal(); return; }
        const [w, gap] = two[k];
        step({ top: [dot(k === 0 ? 'Crack the code! These words sound the same. Which spelling fits?' : 'One more to crack the code!'), h('div', { class: 'dt-clue gap code' }, h('small', {}, 'Coded message'), h('b', {}, gap.replace('___', '_____')))],
          options: shuffled(set.map(([x]) => x), r).map((x) => ({ el: wordCard(x), right: x === w })),
          ask: () => void speak(gap.replace('___', w)).then(() => speak('Which spelling fits?')),
          after: () => speak(gap.replace('___', w)), cls: 'code', done: () => { k++; one(); } });
      };
      one();
    }
    function reveal() {
      keys(null);
      d.cases++;
      d.culprits = [...d.culprits, `${st.who[0]}:${st.who[1]}`].slice(-40);
      touchProgress(c.key);
      const t = countRound(c);
      if (t) ticket = t;
      const again = button({ icon: 'play', label: 'Next case', colour: 'green', big: true, onClick: () => openCase() });
      const back = button({ icon: 'back', label: 'The agency', colour: 'blue', big: true, onClick: () => home() });
      s.main.replaceChildren(h('div', { class: 'hw-end dt-reveal' },
        h('div', { class: 'hw-big' }, 'Case solved!'),
        h('div', { class: 'dt-culprit' }, h('span', { class: 'dt-culprit-pic', html: animalPic(st.who[0], st.who[1]) }), h('span', { class: 'dt-solved', html: A.SOLVED })),
        h('p', { class: 'dt-reveal-line' }, st.reveal),
        h('p', { class: 'dt-small' }, `${right} of ${total} right first time.`),
        h('div', { class: 'row' }, back, ticket ? null : again)));
      fanfare('part'); confettiBurst(s.box, { amount: 50 });
      s.setAgain(() => void speak(st.reveal));
      void speak(`Case solved! ${st.reveal}`);
      back.focus();
    }
  }

  // ---------------------------------------------------------------- the casebook
  function casebook() {
    setView('book'); keys(null);
    const all = words();
    const solved: string[] = [], onCase: string[] = [], fresh: string[] = [];
    for (const w of all) { const ws = peek(c, w); (ws?.known ? solved : ws && ws.right + ws.wrong > 0 ? onCase : fresh).push(w); }
    const chip = (w: string, cls: string) => {
      const b = h('button', { class: `dt-chip ${cls}`, type: 'button' }, w);
      b.addEventListener('click', () => { sfx('tap'); void sayWord(c, w).then(() => { const sn = sentenceOf(c, w); if (sn && young) return speak(sn, { rate: 0.85 }); const m = word3(w); return m ? speak(`It means ${m.meaning}.`) : undefined; }); });
      return b;
    };
    const section = (title: string, list: string[], cls: string, icon: string, empty: string) => h('section', { class: `dt-sec ${cls}` },
      h('h3', {}, htmlEl(icon), `${title} (${list.length})`),
      list.length ? h('div', { class: 'dt-chips' }, ...list.map((w) => chip(w, cls))) : h('p', { class: 'dt-small' }, empty));
    const back = button({ icon: 'back', label: 'The agency', colour: 'blue', big: true, onClick: () => home() });
    s.main.replaceChildren(h('div', { class: 'dt-book' },
      h('div', { class: 'dt-book-head' }, htmlEl(A.CASEBOOK), h('h2', {}, 'My casebook'), back),
      section('Solved', solved, 'solved', A.SOLVED, young ? 'None yet. Keep finding words!' : 'None yet: a word is solved after five right in a row.'),
      section('On the case', onCase, 'oncase', A.LENS, 'None right now.'),
      section('Not opened yet', fresh, 'fresh', A.CASE_FILE, 'Every word has been opened!')));
    const say = () => void speak(`${solved.length} words solved. ${onCase.length} on the case. Tap a word to hear it.`);
    s.setAgain(say); say();
    back.focus();
  }

  if (location.search.includes('test')) {
    (window as any).__agency = {
      view: () => view, home, casebook, openCase: () => openCase(), detective: () => ({ ...detectiveOf(c) }),
      tried: () => words().filter((w) => { const ws = peek(c, w); return ws && !ws.known && ws.right + ws.wrong > 0; }).length,
      reset: () => { const d = detectiveOf(c); d.cases = 0; d.culprits = []; for (const w of words()) delete progressFor(c.key).words[w.toLowerCase()]; touchProgress(c.key); },
    };
  }
  home();
  return leave;
}
