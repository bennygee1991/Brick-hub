/**
 * One place in French Town: Lucie's welcome, then the things to do there.
 *
 * - Learn: picture cards, said by the tablet's French voice, with a
 *   "your turn" pause to say it out loud (nothing is recorded).
 * - Listen: hear the French, tap the picture.
 * - Read (Year 3): see the French, tap the picture, or the other way round.
 * - Build (Year 3): put word tiles in order to make a sentence.
 * - The job: a little real-life scene (buy a croissant, fill the basket,
 *   follow directions...). Finishing it stamps the child's passport.
 *
 * Every answer counts towards today's goal, like the other tables.
 */
import { sfx } from '../../core/audio';
import { dayKey, progressFor, settingsFor, touchProgress, type Child, type Ticket } from '../../family/family';
import { button, h, htmlEl, iconEl } from '../../ui/dom';
import { confettiBurst, fanfare } from '../celebrate';
import { countAnswer, countRound, shuffled } from '../practice';
import { levelFor, noteAnswer, teaching } from '../learning';
import { frenchClipsThere, hasFrench, hush } from '../speech';
import * as A from './art';
import { openCarnet } from './carnet';
import { meet, pickWords, record, wordId } from './memory';
import { giveStamp, hasStamp, placeWords, wordsKnown, wordsOf, type StampKind } from './save';
import { stampRow } from './stampRow';
import { en, fr, thenEn, thenFr } from './say';
import { OLDER_ROUTES, YOUNG_ROUTES } from './route';
import { satnav } from './satnav';
import { ANIMALS, FAMILY, FOOD, FRUIT, FRUIT_PLURAL, LIKES, NUMBERS, THEIRS, bareFamily, colouredAnimals, sentenceText, setItems, setsFor, type FrenchItem, type Place, type Sentence, type WordSet } from './words';
import { FRENCH_TOPICS } from './topics';

export interface PlaceHost {
  root: HTMLElement;
  child: Child;
  young: boolean;
  rng: () => number;
  onTicket(t: Ticket): void;
  onClose(): void;
}

/** Deals `n` from a shuffled pool in order. A new shuffle only when the pool runs out, and never the same one twice running. */
export function deal<T>(pool: T[], n: number, r: () => number): T[] {
  const out: T[] = [];
  while (pool.length && out.length < n) {
    const deck = shuffled(pool, r);
    if (deck.length > 1 && deck[0] === out[out.length - 1]) deck.push(deck.shift()!);
    out.push(...deck.slice(0, n - out.length));
  }
  return out;
}
/** Four ages to choose from, round the child's own (Year 3 is 7). */
export const agesFor = (yearGroup: string): number[] => {
  const age = Math.min(18, (Number(yearGroup) || 3) + 4);
  return [age - 1, age, age + 1, age + 2];
};

export const bestOf = (c: Child, key: string) => progressFor(c.key).bests[`ft-${key}`] ?? 0;
function setBest(c: Child, key: string, v: number) {
  const p = progressFor(c.key);
  if (v > (p.bests[`ft-${key}`] ?? 0)) { p.bests[`ft-${key}`] = v; touchProgress(c.key); }
}

export function openPlace(host: PlaceHost, place: Place): () => void {
  const { child: c, young } = host;
  const r = host.rng;
  const name = c.displayName;
  /** How much help the learning level gives, read once a visit. */
  const teach = teaching(levelFor(progressFor(c.key), settingsFor(c.key), 'french'), young);
  const today = dayKey();
  const pool = placeWords(place, c);
  /** How many answers to choose from: the level's, and never more than four for Ezra. */
  const choicesOf = (usual: number) => Math.min(young ? 4 : 9, Math.max(teach.minChoices, teach.maxChoices ? Math.min(usual, teach.maxChoices) : usual));
  const long = (n: number) => Math.max(3, Math.round(n * teach.roundScale));
  /** What an answer says about the words in it. */
  const know = (firstTry: boolean, ...words: string[]) => { for (const w of words) if (pool.some((i) => i.fr === w)) record(wordsOf(c), wordId(place.id, w), firstTry, today); touchProgress(c.key); };
  /** Words for a round: ones that are due, a few new, then round again if the place has too few. */
  function roundWords(n: number): FrenchItem[] {
    const byId = new Map(pool.map((i) => [wordId(place.id, i.fr), i]));
    const first = pickWords(wordsOf(c), today, [...byId.keys()], n, r, { young }).map((id) => byId.get(id)!);
    const more = first.length < n ? deal(pool, n, r) : [];
    while (first.length < n) { const it = more.shift()!; if (it !== first[first.length - 1] || !more.length) first.push(it); else more.push(it); }
    return first;
  }
  let againFn: (() => void) | null = null;
  let offKeys: (() => void) | null = null;
  let closed = false;
  let welcomed = false;
  /** Did this job need the pointing hand or a glow? Ezra's silver stamp is for doing it all himself. */
  let helped = false;
  /** Goes up each time the screen changes, so nothing left over from the last one runs or speaks. */
  let screen = 0;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  function later(fn: () => void, ms: number) { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); }
  /** Once `p` is over (something said, or a walk), and after a moment, unless the child has moved on. */
  function after(p: Promise<unknown>, ms: number, fn: () => void) { const was = screen; void p.then(() => { if (was === screen && !closed) later(fn, ms); }); }
  function fresh() { screen++; timers.forEach(clearTimeout); timers.clear(); hush(); }

  // ---------------------------------------------------------------- the frame
  const box = h('div', { class: `hw-round ft-place ${young ? 'young' : ''}`, role: 'dialog', 'aria-label': place.name, style: `--act:${place.colour}` });
  const againBtn = button({ icon: 'soundOn', aria: 'Say it again', colour: 'white', round: true, onClick: () => againFn?.() });
  const closeBtn = button({ icon: 'back', aria: 'Back to the town', colour: 'white', round: true, onClick: () => back() });
  const head = h('div', { class: 'hw-head' }, closeBtn, h('div', { class: 'hw-title' }, htmlEl(place.sign), h('b', { lang: 'fr' }, place.name)), h('div', { class: 'spacer' }), againBtn);
  const main = h('div', { class: 'hw-main' });
  box.append(head, main);
  host.root.append(box);
  const setAgain = (fn: (() => void) | null) => { againFn = fn; againBtn.style.visibility = fn ? '' : 'hidden'; };
  const keys = (fn: (e: KeyboardEvent) => void) => { offKeys?.(); window.addEventListener('keydown', fn); offKeys = () => window.removeEventListener('keydown', fn); };
  const lucie = (text: string) => h('div', { class: 'ft-lucie' }, h('span', { class: 'ft-lucie-face', html: A.LUCIE }), h('div', { class: 'nr-bubble ft-bubble', role: 'status' }, text));
  let view: 'home' | 'game' = 'home';
  function back() { if (view === 'game') home(); else close(); }
  function close() { if (closed) return; closed = true; fresh(); offKeys?.(); window.removeEventListener('keydown', onEsc); box.remove(); host.onClose(); }
  const onEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); back(); } };
  window.addEventListener('keydown', onEsc);
  const answer = (right: boolean, secs: number) => { noteAnswer(progressFor(c.key), settingsFor(c.key), 'french', right); const t = countAnswer(c, right, secs, 'french'); if (t) host.onTicket(t); };
  const round = () => { const t = countRound(c); if (t) host.onTicket(t); };

  // ---------------------------------------------------------------- the place's own page
  function home() {
    fresh(); offKeys?.(); offKeys = null; view = 'home';
    const sets = setsFor(place, young);
    const stamped = hasStamp(c, place.id, 'bronze');
    const tile = (label: string, sub: string, icon: string, cls: string, key: string, fn: () => void, under?: HTMLElement) => {
      const best = bestOf(c, key);
      const b = h('button', { class: `ft-act ${cls}`, type: 'button', 'data-act': key, 'aria-label': label }, htmlEl(icon), h('b', {}, label), sub ? h('i', { lang: 'fr' }, sub) : null, under ?? null,
        best && !under ? h('span', { class: 'ft-done', 'aria-label': 'done before' }, iconEl('star')) : null);
      b.addEventListener('click', () => {
        sfx('tap');
        // Ezra hears what it is first; it opens by itself, or at a second tap
        if (!young || b.classList.contains('said')) { fn(); return; }
        fresh();
        for (const x of main.querySelectorAll('.ft-act')) x.classList.toggle('said', x === b);
        void en(label);
        later(fn, 1200);
      });
      return b;
    };
    const btns: HTMLElement[] = [];
    if (young) {
      // One "Look and listen", which goes on to the next set of words each time
      const next = sets.find((s) => !bestOf(c, `${place.id}-${s.id}-learn`)) ?? sets[Math.floor(r() * sets.length)];
      btns.push(tile('Look and listen', '', setItems(next, young, name)[0].pic, 'learn', `${place.id}-${next.id}-learn`, () => learn(next, 0)));
    } else for (const s of sets) btns.push(tile(`Learn: ${s.name}`, s.fr, setItems(s, young, name)[0].pic, 'learn', `${place.id}-${s.id}-learn`, () => learn(s, 0)));
    btns.push(tile(young ? 'Find it' : 'Listen', young ? '' : 'Écoute !', LISTEN_ICON, 'listen', `${place.id}-listen`, () => listen()));
    if (!young) btns.push(tile('Read', 'Lis !', READ_ICON, 'read', `${place.id}-read`, () => read()));
    if (!young) btns.push(tile('Make a sentence', 'Une phrase', BUILD_ICON, 'build', `${place.id}-build`, () => build()));
    const jobBtn = tile(young ? place.job.young : place.job.older, '', JOB_ICON, 'job', `${place.id}-job`, () => job(), stampRow(c, place));
    btns.push(jobBtn);
    if (stamped) btns.push(tile(young ? 'All by myself' : 'Just by listening', '', A.stampSvg(place.sign, SILVER), `job hard${hasStamp(c, place.id, 'silver') ? ' stamped' : ''}`, `${place.id}-hard`, () => job(true)));
    const carnetBtn = tile(young ? 'My sticker book' : 'Mon carnet', '', CARNET_ICON, 'book', `${place.id}-carnet`, () => { fresh(); openCarnet(host.root, c, place.id, () => home()); });
    btns.push(carnetBtn);
    const line = young ? place.hello.young : place.hello.older;
    const guides = !hasFrench() && !frenchClipsThere();
    const note = !guides ? null : h('p', { class: 'fr-note' }, 'This tablet has no French voice yet, so each word has a "say it like" guide. A grown-up can add a French voice in the tablet\'s settings.');
    main.replaceChildren(h('div', { class: 'ft-home' }, lucie(line), h('div', { class: 'ft-acts' }, ...btns), note));
    const say = () => { void en(line); void thenFr(place.name); };
    setAgain(say);
    // The whole welcome once; back from an activity, just where we are
    if (welcomed) void fr(place.name); else { welcomed = true; say(); }
    if (gold()) {
      const line = young ? 'You know every word here! A gold sticker!' : `You know every word here. A gold sticker for ${place.name}!`;
      main.prepend(h('div', { class: 'ft-goldline', role: 'status' }, stampRow(c, place, { big: true, fresh: 'gold' }), h('b', {}, line)));
      fanfare('part'); confettiBurst(box, { amount: 60 }); void thenEn(line);
      jobBtn.querySelector('.ft-circles')?.replaceWith(stampRow(c, place));
    }
    (stamped ? btns[0] : btns.find((b) => !b.querySelector('.ft-done')) ?? jobBtn).focus();
  }

  // ---------------------------------------------------------------- learn
  function learn(s: WordSet, k: number) {
    fresh(); view = 'game';
    meet(wordsOf(c), wordId(place.id, setItems(s, young, name)[k].fr)); touchProgress(c.key);
    const items = setItems(s, young, name);
    const it = items[k];
    const hear = button({ icon: 'soundOn', label: young ? '' : 'Hear it', aria: `Hear ${it.fr}`, colour: 'blue', big: true, onClick: () => { stopTurn(card); void fr(it.fr); } });
    const turn = h('button', { class: 'btn green big ft-turn', type: 'button', 'aria-label': 'Your turn: say it' }, htmlEl(MOUTH_ICON), young ? null : 'Your turn');
    turn.addEventListener('click', () => yourTurn(card, it));
    const prev = button({ icon: 'back', aria: 'Back one', colour: 'white', round: true, onClick: () => learn(s, k - 1) });
    if (k === 0) prev.setAttribute('disabled', '');
    const last = k === items.length - 1;
    const next = button({ icon: last ? 'tick' : 'play', label: last ? 'Done' : 'Next', colour: 'white', big: true, onClick: () => {
      if (!last) { learn(s, k + 1); return; }
      setBest(c, `${place.id}-${s.id}-learn`, 1); round(); home();
    } });
    const card = h('div', { class: `fr-card ft-card${young ? ' ft-look' : ''}`, style: `--c:${place.colour}` },
      h('div', { class: 'fr-pic', html: it.pic }),
      h('div', { class: 'fr-word', lang: 'fr' }, it.fr),
      young ? null : teach.pictures ? h('div', { class: 'fr-en' }, it.en) : enButton(it.en),
      young || hasFrench() || frenchClipsThere() ? null : h('div', { class: 'fr-sound' }, `Say it like: ${it.sound}`),
      h('div', { class: 'ft-dots', 'aria-label': `${k + 1} of ${items.length}` }, ...items.map((_, j) => h('i', { class: j === k ? 'on' : j < k ? 'was' : '' }))),
      h('div', { class: 'row' }, prev, hear, turn, next));
    main.replaceChildren(card);
    setAgain(() => void fr(it.fr));
    if (k === 0) { void en(young ? `Listen, then say it!` : `Listen to each word, then say it yourself.`); void thenFr(it.fr); } else void fr(it.fr);
    keys((e) => { if (e.key === 'ArrowRight' && !last) learn(s, k + 1); if (e.key === 'ArrowLeft' && k > 0) learn(s, k - 1); });
    hear.focus();
  }

  /** At the top levels the English waits to be asked for. */
  function enButton(text: string) {
    const b = h('button', { class: 'fr-en ft-peek', type: 'button', 'aria-label': 'Show the English' }, 'In English?');
    b.addEventListener('click', () => { b.textContent = text; b.classList.add('on'); });
    return b;
  }

  /** "Your turn": the tablet says it, then waits while the child says it out loud. Nothing is recorded. */
  function stopTurn(card: HTMLElement) { fresh(); card.querySelector('.ft-wait')?.remove(); }
  function yourTurn(card: HTMLElement, it: FrenchItem) {
    stopTurn(card);
    const ring = h('div', { class: 'ft-wait', role: 'status' }, htmlEl(MOUTH_ICON), h('b', {}, young ? 'Your turn!' : 'Your turn: say it out loud!'));
    card.append(ring);
    after(fr(it.fr), 0, () => {
      ring.classList.add('go');
      later(() => { ring.classList.remove('go'); ring.querySelector('b')!.textContent = young ? 'Brilliant!' : 'Très bien !'; sfx('coin'); void fr('Très bien !'); later(() => ring.remove(), 1600); }, 2600);
    });
  }

  // ---------------------------------------------------------------- a picture-choice quiz (Listen and Read share it)
  interface Q { ask: () => void; askText: string; prompt: HTMLElement; options: { el: HTMLElement; right: boolean }[]; after: string; /** A bit of help after the first wrong try, at the levels that give it. */ hint: () => Promise<unknown> }
  function quiz(key: string, qs: Q[], done: (right: number) => void) {
    fresh(); view = 'game';
    let i = 0, right = 0, tries = 0, locked = false, t0 = 0, shown = false;
    const pips = h('div', { class: 'ft-dots big', 'aria-hidden': 'true' }, ...qs.map(() => h('i')));
    const askEl = h('div', { class: 'hw-asked' });
    const promptEl = h('div', { class: 'fr-prompt' });
    const choices = h('div', { class: `fr-choices ft-choices n${qs[0].options.length}` });
    main.replaceChildren(h('div', { class: 'fr-quiz' }, pips, askEl, promptEl, choices));
    const show = () => {
      locked = false; shown = false; tries = 0; t0 = performance.now();
      const q = qs[i];
      [...pips.children].forEach((p, k) => p.classList.toggle('on', k === i));
      askEl.textContent = q.askText;
      promptEl.replaceChildren(q.prompt);
      choices.replaceChildren(...q.options.map((o, k) => {
        o.el.setAttribute('data-key', String(k + 1));
        o.el.setAttribute('data-right', String(o.right));
        o.el.onclick = () => pick(o.el, o.right);
        return o.el;
      }));
      setAgain(q.ask);
      q.ask();
      (choices.firstElementChild as HTMLElement)?.focus();
    };
    const pick = (el: HTMLElement, ok: boolean) => {
      if (locked || el.hasAttribute('disabled')) return;
      const secs = (performance.now() - t0) / 1000;
      if (ok) {
        locked = true; el.classList.add('good'); sfx('coin');
        if (tries === 0) right++;
        if (!shown) { answer(tries === 0, secs); know(tries === 0, qs[i].after); }
        pips.children[i]?.classList.add(tries === 0 ? 'star' : 'was');
        after(fr(qs[i].after), 350, next);
        return;
      }
      tries++; sfx('oops'); el.classList.add('bad'); el.setAttribute('disabled', '');
      const left = [...choices.children].filter((x) => !x.hasAttribute('disabled'));
      if (young && (tries >= teach.tries || left.length === 1)) {
        // The hand shows him; he still taps it himself
        shown = true; answer(false, secs); know(false, qs[i].after);
        showHim(choices, '[data-right="true"]');
        after(fr(qs[i].after), 0, () => undefined);
        return;
      }
      if (tries >= teach.tries) {
        locked = true; answer(false, secs); know(false, qs[i].after);
        choices.querySelector('[data-right="true"]')?.classList.add('glow');
        pips.children[i]?.classList.add('was');
        after(fr(qs[i].after), 900, next);
      } else after(en(young ? 'Try again!' : 'Not quite. Listen again!'), 0, () => { if (teach.earlyHint && tries === 1) void qs[i].hint(); else qs[i].ask(); });
    };
    const next = () => { i++; if (i < qs.length) show(); else { offKeys?.(); offKeys = null; setBest(c, key, right); round(); done(right); } };
    keys((e) => { if (/^[1-6]$/.test(e.key)) choices.querySelector<HTMLButtonElement>(`[data-key="${e.key}"]`)?.click(); });
    show();
  }
  const picBtn = (it: FrenchItem, showWord = false) => h('button', { class: 'fr-choice pic', type: 'button', 'aria-label': it.en }, h('span', { html: it.pic }), showWord ? h('small', { lang: 'fr' }, it.fr) : null);
  const wordBtn = (it: FrenchItem) => h('button', { class: 'fr-choice', type: 'button', lang: 'fr' }, it.fr);
    /** Choices: the answer and some others from the same place (never two of the same picture). */
  const others = (it: FrenchItem, pool: FrenchItem[], n: number) => shuffled(pool.filter((x) => x.fr !== it.fr && x.pic !== it.pic), r).slice(0, n);

  function endCard(right: number, total: number, again: () => void) {
    const stars = h('div', { class: 'hw-stars' });
    for (let k = 0; k < right; k++) { const s = iconEl('star'); s.style.animationDelay = `${k * 0.08}s`; stars.append(s); }
    const line = right === total ? (young ? 'Super ! Every one!' : 'Parfait ! Every one right!') : right >= total / 2 ? 'Très bien !' : 'Good practice!';
    main.replaceChildren(h('div', { class: 'hw-end' }, h('div', { class: 'hw-big' }, line), stars,
      h('div', { class: 'row' }, button({ icon: 'back', label: place.name, colour: 'blue', big: true, onClick: home }), button({ icon: 'again', label: 'Again', colour: 'green', big: true, onClick: again }))));
    fanfare('part');
    if (right === total) confettiBurst(box, { amount: 40 });
    void fr(right === total ? 'Parfait !' : 'Très bien !');
    setAgain(null);
    (main.querySelector('.btn.blue') as HTMLElement)?.focus();
  }

  // ---------------------------------------------------------------- listen
  function listen() {
    const n = long(young ? 5 : 6);
    const plan = roundWords(n);
    const qs: Q[] = plan.map((it) => ({
      ask: () => void fr(it.fr), askText: young ? 'Listen. Tap the picture!' : 'Listen. Which picture is it?',
      prompt: hearBtn(() => void fr(it.fr)),
      options: shuffled([it, ...others(it, pool, choicesOf(young ? 3 : 4) - 1)], r).map((x) => ({ el: picBtn(x), right: x === it })),
      after: it.fr, hint: () => fr(it.fr, { rate: 0.75 }),
    }));
    quiz(`${place.id}-listen`, qs, (right) => endCard(right, n, listen));
  }

  /** What it means, in small, under the French being read. */
  function promptHint(text: string) { const p = main.querySelector('.fr-prompt'); if (p && !p.querySelector('.ft-en')) p.append(h('small', { class: 'ft-en' }, text)); }

  // ---------------------------------------------------------------- read (Year 3)
  function read() {
    const n = long(6);
    const plan = roundWords(n);
    const qs: Q[] = plan.map((it, k) => k % 2 === 0
      ? { ask: () => void en('Read the French. Which picture is it?'), askText: 'Read it. Which picture is it?', prompt: h('b', { class: 'ft-read', lang: 'fr' }, it.fr),
        options: shuffled([it, ...others(it, pool, choicesOf(4) - 1)], r).map((x) => ({ el: picBtn(x), right: x === it })), after: it.fr, hint: () => { promptHint(it.en); return fr(it.fr); } }
      : { ask: () => void en(`Which is ${it.en} in French?`), askText: 'Which is the French for this?', prompt: h('span', { class: 'fr-pic small', html: it.pic }),
        options: shuffled([it, ...others(it, pool, choicesOf(4) - 1)], r).map((x) => ({ el: wordBtn(x), right: x === it })), after: it.fr, hint: () => fr(it.fr, { rate: 0.75 }) });
    quiz(`${place.id}-read`, qs, (right) => endCard(right, n, read));
  }

  // ---------------------------------------------------------------- build a sentence (Year 3)
  function build(k = 0, right = 0) {
    fresh(); view = 'game';
    const list = place.sentences(name);
    const s: Sentence = list[k];
    const order = s.tiles;
    let at = 0, slips = 0;
    const t0 = performance.now();
    const slots = h('div', { class: 'ft-slots' }, ...order.map(() => h('span', { class: 'ft-slot' })));
    const tiles = shuffled(order.map((t, j) => ({ t, j })), r).map(({ t, j }) => {
      const b = h('button', { class: 'ft-tile', type: 'button', lang: 'fr', 'data-pos': String(j) }, t);
      b.addEventListener('click', () => place1(b, t));
      return b;
    });
    const place1 = (b: HTMLElement, t: string) => {
      // The same word twice (rare) can fill either slot
      if (t !== order[at]) {
        slips++; sfx('oops'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
        void en(slips > 1 ? `Next comes: ${order[at]}` : 'Not that one yet.');
        if (slips > 1) tiles.find((x) => x.textContent === order[at] && !x.hidden)?.classList.add('glow');
        return;
      }
      sfx('tap'); void (t === name ? en(t) : fr(t));
      slots.children[at].textContent = t; slots.children[at].classList.add('on');
      b.hidden = true; at++;
      tiles.forEach((x) => x.classList.remove('glow'));
      if (at === order.length) {
        const ok = slips === 0;
        answer(ok, (performance.now() - t0) / 1000); know(ok, ...wordsIn(sentenceText(order), pool));
        sfx('coin');
        const say = sentenceText(order);
        enEl.hidden = false;
        after(fr(say), 900, () => {
          if (k + 1 < list.length) build(k + 1, right + (ok ? 1 : 0));
          else { setBest(c, `${place.id}-build`, right + (ok ? 1 : 0)); round(); endCard(right + (ok ? 1 : 0), list.length, () => build()); }
        });
      } else (tiles.find((x) => !x.hidden) as HTMLElement)?.focus();
    };
    const enEl = h('p', { class: 'ft-en' }, s.en);
    enEl.hidden = true;
    main.replaceChildren(h('div', { class: 'ft-build' },
      h('div', { class: 'hw-asked' }, 'Make the sentence: tap the words in order'),
      h('div', { class: 'ft-build-row' }, h('span', { class: 'fr-pic small', html: s.pic }), h('div', { class: 'ft-build-say' }, h('b', {}, s.en.replace(/\.$/, '')), button({ icon: 'soundOn', aria: 'Hear it in French', colour: 'blue', round: true, onClick: () => void fr(sentenceText(order)) }))),
      slots, h('div', { class: 'ft-tiles' }, ...tiles), enEl,
      h('div', { class: 'ft-dots', 'aria-hidden': 'true' }, ...list.map((_, j) => h('i', { class: j === k ? 'on' : j < k ? 'was' : '' })))));
    setAgain(() => void fr(sentenceText(order)));
    void en(`Make this in French: ${s.en}`); void thenFr(sentenceText(order));
    tiles[0].focus();
  }

  // ---------------------------------------------------------------- the job (a scene), different at each place
  function job(hard = false) {
    fresh(); view = 'game'; helped = false;
    ctx.hard = hard;
    const steps = JOBS[place.id](ctx);
    let i = 0, right = 0;
    const run = () => {
      if (i >= steps.length) { finish(); return; }
      steps[i]((ok) => { if (ok) right++; i++; run(); });
    };
    const finish = () => {
      setBest(c, `${place.id}-job`, Math.max(1, right));
      round();
      // The harder job: Ebony-Rose's is all listening, Ezra's is without the hand
      const silver = hard && (!young || !helped);
      const kind: StampKind | null = hard ? (silver ? 'silver' : null) : 'bronze';
      const first = !!kind && giveStamp(c, place.id, kind);
      const line = hard && !silver ? 'Well done! Try again without the hand for a silver stamp.'
        : !first ? (young ? 'Well done!' : 'You have this stamp already. Well done!')
          : young ? `A ${kind} stamp for your passport!` : `A ${kind} stamp in your passport: ${place.name}.`;
      main.replaceChildren(h('div', { class: 'hw-end' }, h('div', { class: 'hw-big' }, young ? 'Bravo !' : 'Bravo ! Job done!'),
        stampRow(c, place, { big: true, fresh: first ? kind : null }),
        h('p', { class: 'ft-en' }, line),
        h('div', { class: 'row' }, button({ icon: 'back', label: place.name, colour: 'blue', big: true, onClick: home }), button({ icon: 'again', label: 'Again', colour: 'green', big: true, onClick: () => job(hard) }))));
      fanfare('part'); confettiBurst(box, { amount: 50 });
      void fr('Bravo !'); if (young || first) void thenEn(line);
      setAgain(young ? () => void en(line) : null);
      (main.querySelector('.btn.blue') as HTMLElement)?.focus();
    };
    run();
  }

  /** Every word of the place known: the gold sticker, the next time the child is back on the place's page. */
  function gold(): boolean {
    const n = wordsKnown(c, place);
    return n.of > 0 && n.known === n.of && giveStamp(c, place.id, 'gold');
  }

  // What the jobs need from here
  const ctx: JobCtx = {
    hard: false,
    young, name, r, main, place, after,
    ages: agesFor(c.yearGroup),
    lucie, setAgain, answer, keys, know, choices: choicesOf,
    choose: (o) => chooseStep(o),
  };

  /** Lucie's hand points at the right answer. The child still taps it themselves. */
  function pointAt(el: HTMLElement) {
    helped = true;
    if (el.querySelector('.ft-hand')) return;
    el.append(h('span', { class: 'ft-hand', 'aria-hidden': 'true', html: A.HAND }));
  }
  /** Only the right one is left to tap, with the hand on it. */
  function showHim(all: HTMLElement, sel: string) {
    const right = all.querySelector(sel) as HTMLElement | null;
    if (!right) return;
    for (const x of all.querySelectorAll('button')) if (x !== right) { x.classList.add('bad'); x.setAttribute('disabled', ''); }
    right.classList.add('glow'); pointAt(right);
  }

  /** One step of a job: something to see and hear, and buttons to pick from. */
  function chooseStep(o: ChooseOpts) {
    let tries = 0, locked = false;
    const t0 = performance.now();
    // Fewer to choose from at the first levels, and never more than four for Ezra; a "how do you feel?" keeps them all
    const most = o.free ? 9 : Math.min(teach.maxChoices || 99, young ? 4 : 99);
    const wrongs = new Set(shuffled(o.options.filter((x) => !x.right), r).slice(0, Math.max(1, most - 1)));
    const opts = o.options.filter((x) => x.right || wrongs.has(x)).map((x, k) => {
      const b = x.el;
      b.setAttribute('data-key', String(k + 1));
      b.setAttribute('data-right', String(x.right));
      b.addEventListener('click', () => {
        if (locked || b.hasAttribute('disabled')) return;
        if (x.right) {
          locked = true; b.classList.add('good'); sfx('coin');
          // "How do you feel?" has no wrong answer, so it isn't a right one either
          if (!o.free) { ctx.answer(tries === 0, (performance.now() - t0) / 1000); know(tries === 0, ...(o.words ?? [])); }
          after((x.then ?? o.then ?? (() => Promise.resolve()))(), 450, () => o.done(tries === 0));
          return;
        }
        tries++; sfx('oops'); b.classList.add('bad'); b.setAttribute('disabled', '');
        const only = opts.length - tries <= 1;
        if (young && (tries >= teach.tries || only)) showHim(b.parentElement!, '[data-right="true"]');
        else if (tries >= teach.tries && !o.noGiveaway) { helped = true; (opts.find((y) => y.getAttribute('data-right') === 'true'))?.classList.add('glow'); }
        if (o.point && only) pointAt(opts.find((y) => y.getAttribute('data-right') === 'true')!);
        after(o.wrong ? o.wrong(x) : en(young ? 'Try again!' : 'Not quite. Try again!'), 0, () => o.ask());
      });
      return b;
    });
    // Ezra always has a big "hear it again" beside what is being asked
    if (young && !o.top.querySelector('.ft-hear')) o.top.append(hearBtn(o.ask));
    main.replaceChildren(h('div', { class: `ft-job ${o.cls ?? ''}` }, o.top, h('div', { class: `ft-job-opts n${opts.length}` }, ...opts)));
    setAgain(o.ask);
    o.ask();
    keys((e) => { if (/^[1-9]$/.test(e.key)) opts[Number(e.key) - 1]?.click(); });
    opts[0]?.focus();
  }

  if (location.search.includes('test')) (window as any).__place = { home, learn: (k = 0) => learn(setsFor(place, young)[k], 0), listen, read, build: () => build(), job, hard: () => job(true), close };
  home();
  return close;
}

// ---------------------------------------------------------------- jobs
interface ChooseOpts {
  top: HTMLElement;
  options: { el: HTMLElement; right: boolean; then?: () => Promise<unknown> }[];
  ask: () => void;
  then?: () => Promise<unknown>;
  wrong?: (x: { el: HTMLElement }) => Promise<unknown>;
  done: (firstTry: boolean) => void;
  cls?: string;
  noGiveaway?: boolean;
  /** Every answer is a good one (how you feel, your age): it isn't counted. */
  free?: boolean;
  /** The words this step is about, for the word memory. */
  words?: string[];
  /** Lucie's hand points once only the right one is left. */
  point?: boolean;
}
interface JobCtx {
  young: boolean; name: string; r: () => number; main: HTMLElement; place: Place;
  /** The harder job, for silver. For a reader: nothing written, just listening. */
  hard: boolean;
  ages: number[];
  know(firstTry: boolean, ...words: string[]): void;
  /** How many answers this level shows, given the usual number. */
  choices(usual: number): number;
  after(p: Promise<unknown>, ms: number, fn: () => void): void;
  lucie(text: string): HTMLElement;
  setAgain(fn: (() => void) | null): void;
  answer(right: boolean, secs: number): void;
  keys(fn: (e: KeyboardEvent) => void): void;
  choose(o: ChooseOpts): void;
}
/** Which of a place's words are in a sentence ("Je voudrais trois pommes" has "une pomme"). */
export function wordsIn(sentence: string, pool: FrenchItem[]): string[] {
  const bare = (t: string) => t.toLowerCase().replace(/^(un|une|des|le|la|les) |^l'/, '').replace(/ ?[?!.]$/, '').trim();
  const s = ` ${sentence.toLowerCase().replace(/[,.?!]/g, ' ').replace(/\s+/g, ' ')} `;
  return pool.filter((i) => { const b = bare(i.fr); return b.length > 1 && (s.includes(` ${b} `) || s.includes(` ${b}s `) || s.includes(`'${b} `)); }).map((i) => i.fr);
}
type Step = (next: (ok: boolean) => void) => void;
const hearBtn = (onClick: () => void) => { const b = button({ icon: 'soundOn', aria: 'Hear it again', colour: 'blue', big: true, onClick }); b.classList.add('ft-hear'); return b; };
const card = (pic: string, text: string, cls = '') => h('button', { class: `ft-opt ${cls}`, type: 'button', lang: 'fr' }, h('span', { html: pic }), text ? h('b', {}, text) : null);
const pic = (p: string, label: string) => h('button', { class: 'ft-opt pic', type: 'button', 'aria-label': label }, h('span', { html: p }));
const scene = (cls: string, ...kids: (HTMLElement | string | null)[]) => h('div', { class: `ft-scene ${cls}` }, ...kids);
const greet = FRENCH_TOPICS.find((t) => t.id === 'greetings')!.items('');
const moods = FRENCH_TOPICS.find((t) => t.id === 'howareyou')!.items('');

/** What the bubble says when nothing is to be read. */
const ECOUTE = 'Écoute !';
const SILVER = '#94A3B8';

const JOBS: Record<Place['id'], (x: JobCtx) => Step[]> = {
  // Say hello to Lucie / introduce yourself
  ecole: (x) => {
    const lucieSays = (f: string, e: string) => scene('talk', x.lucie(x.hard && !x.young ? ECOUTE : x.young ? e : `${f}  (${e})`));
    const bonjour = greet[0], revoir = greet[2], merci = greet[5];
    if (x.young) return [
      (next) => x.choose({ top: lucieSays('Bonjour !', 'Lucie says: Bonjour! What does it mean?'), ask: () => void fr('Bonjour !'), words: ['Bonjour'],
        options: shuffled([bonjour, revoir, merci], x.r).map((it) => ({ el: pic(it.pic, it.en), right: it === bonjour })), then: () => fr('Bonjour Lucie !'), done: next }),
      (next) => x.choose({ top: lucieSays('Comment ça va ?', 'Lucie asks: Comment ça va? How are you? Tap a face.'), ask: () => void fr('Comment ça va ?'),
        free: true, options: moods.slice(1, 4).map((it) => ({ el: pic(it.pic, it.en), right: true, then: () => fr(it.fr) })), done: next }),
      (next) => x.choose({ top: lucieSays('Au revoir !', 'Now Lucie says: Au revoir! What does it mean?'), ask: () => void fr('Au revoir !'), words: ['Au revoir'],
        options: shuffled([bonjour, revoir, merci], x.r).map((it) => ({ el: pic(it.pic, it.en), right: it === revoir })), then: () => fr('Au revoir Lucie !'), done: next }),
    ];
    let age = 7, like = LIKES[0];
    const myName = `Je m'appelle ${x.name}`;
    return [
      (next) => x.choose({ top: lucieSays("Bonjour ! Comment tu t'appelles ?", "Hello! What's your name?"), ask: () => void fr("Bonjour ! Comment tu t'appelles ?"), words: ["Comment tu t'appelles ?"],
        options: shuffled([myName, "J'ai sept ans", 'Ça va bien, merci'], x.r).map((t) => ({ el: card('', t, 'text'), right: t === myName, then: () => fr(t) })), done: next }),
      (next) => x.choose({ top: lucieSays('Comment ça va ?', 'How are you? Pick how you feel.'), ask: () => void fr('Comment ça va ?'),
        free: true, options: [...moods.slice(1, 4).map((it) => ({ el: card(it.pic, it.fr), right: true, then: () => fr(it.fr) })), { el: card(greet[2].pic, 'Au revoir'), right: false }], done: next }),
      (next) => x.choose({ top: lucieSays('Tu as quel âge ?', 'How old are you?'), ask: () => void fr('Tu as quel âge ?'),
        free: true, options: x.ages.map((n) => ({ el: card('', `J'ai ${NUMBERS[n]} ans`, 'text'), right: true, then: () => { age = n; return fr(`J'ai ${NUMBERS[n]} ans`); } })), done: next }),
      (next) => x.choose({ top: lucieSays("Qu'est-ce que tu aimes ?", 'What do you like?'), ask: () => void fr("Qu'est-ce que tu aimes ?"),
        free: true, options: LIKES.slice(0, 6).map((it) => ({ el: card(it.pic, it.fr.replace("J'aime ", '')), right: true, then: () => { like = it; return fr(it.fr); } })), done: next }),
      (next) => {
        // My card: what was said, written down in French
        const lines = [myName, `J'ai ${NUMBERS[age]} ans`, like.fr];
        const read = () => fr(`${lines.join('. ')}.`);
        x.main.replaceChildren(h('div', { class: 'ft-idcard' }, h('h2', { lang: 'fr' }, 'Ma carte'),
          h('div', { class: 'ft-idcard-in' }, h('span', { html: like.pic }), h('div', { lang: 'fr' }, ...lines.map((l) => h('p', {}, `${l}.`)))),
          h('div', { class: 'row' }, button({ icon: 'soundOn', label: 'Hear it', colour: 'blue', onClick: () => void read() }), button({ icon: 'tick', label: 'Done', colour: 'green', big: true, onClick: () => next(true) }))));
        x.setAgain(() => void read());
        void read();
        (x.main.querySelector('.btn.green') as HTMLElement).focus();
      },
    ];
  },

  // Buy what is wanted at the bakery
  boulangerie: (x) => {
    const shelf = FOOD.slice(0, x.young ? 4 : 6);
    const wants = shuffled(shelf, x.r).slice(0, 3);
    return wants.map((it): Step => (next) => {
      if (x.young) {
        const say = () => fr(`${it.fr} !`);
        x.choose({ top: scene('shop', x.lucie('Lucie would like…'), hearBtn(() => void say())), cls: 'shelf',
          words: [it.fr], ask: () => { void en('Lucie would like'); void thenFr(`${it.fr} !`); },
          options: shelf.map((f) => ({ el: pic(f.pic, f.en), right: f === it })), then: () => fr('Voilà ! Merci !'), done: next });
        return;
      }
      if (x.hard) {
        // Just by listening: a customer asks, and the child finds it on the shelf
        const say = () => fr(`Je voudrais ${it.fr}, s'il vous plaît.`);
        x.choose({ top: scene('shop', x.lucie(ECOUTE), hearBtn(() => void say())), cls: 'shelf', words: [it.fr], ask: () => void say(),
          options: shelf.map((f) => ({ el: pic(f.pic, f.en), right: f === it })), then: () => fr('Voilà ! Merci, au revoir !'), done: next });
        return;
      }
      const ask = (f: typeof it) => `Je voudrais ${f.fr}, s'il vous plaît.`;
      const choices = shuffled([it, ...shuffled(shelf.filter((f) => f !== it), x.r).slice(0, x.choices(3) - 1)], x.r);
      x.choose({ words: [it.fr], top: scene('shop', h('div', { class: 'ft-want' }, h('span', { html: it.pic }), h('b', {}, 'You want this. Ask for it!')), x.lucie('Bonjour ! Vous désirez ?')),
        ask: () => void fr('Bonjour ! Vous désirez ?'),
        options: choices.map((f) => ({ el: card('', ask(f), 'text'), right: f === it })),
        then: () => { void fr(ask(it)); return thenFr('Voilà ! Merci, au revoir !'); }, done: next });
    });
  },

  // Fill the basket with the right number of fruit
  marche: (x) => {
    const fruit = FRUIT.slice(0, x.young ? 4 : 6);
    const rounds = shuffled(fruit, x.r).slice(0, 3).map((f, k) => ({ f, n: x.young ? [3, 2, 5][k] : [4, 7, 6][k] }));
    return rounds.map(({ f, n }): Step => (next) => {
      const want = `${NUMBERS[n]} ${FRUIT_PLURAL[f.fr]}`;
      const line = x.young ? `${want} !` : `Je voudrais ${want}, s'il vous plaît.`;
      const say = () => fr(line);
      let got = 0, slips = 0;
      const t0 = performance.now();
      const basket = h('div', { class: 'ft-basket', 'aria-live': 'polite', 'aria-label': 'The basket', 'data-n': String(n) });
      const count = h('b', { class: 'ft-count' }, '0');
      const stall = fruit.map((g) => {
        const b = pic(g.pic, g.en);
        b.setAttribute('data-right', String(g === f));
        b.addEventListener('click', () => {
          if (g !== f) { slips++; sfx('oops'); void fr(`Non, ${g.fr}.`); void thenEn(x.young ? 'Listen again!' : 'Not that fruit.'); void thenFr(line); return; }
          if (got >= 10) return;
          got++; sfx('pop'); void fr(NUMBERS[got]);
          basket.append(h('span', { class: 'ft-in', html: g.pic }));
          count.textContent = String(got);
        });
        return b;
      });
      const undo = button({ icon: 'back', label: 'Take one out', colour: 'white', onClick: () => { if (!got) return; got--; basket.lastElementChild?.remove(); count.textContent = String(got); } });
      const done = button({ icon: 'tick', label: 'Voilà !', colour: 'green', big: true, onClick: () => {
        if (got === n) {
          x.answer(slips === 0, (performance.now() - t0) / 1000); x.know(slips === 0, f.fr); sfx('coin');
          x.after(fr(`${want}. Merci !`), 400, () => next(slips === 0));
        } else {
          slips++; sfx('oops');
          void en(got < n ? (x.young ? 'More please!' : 'Not enough yet. Count them again.') : (x.young ? 'Too many!' : 'Too many. Take some out.')); void thenFr(line);
        }
      } });
      x.main.replaceChildren(h('div', { class: 'ft-job market' },
        scene('shop', x.lucie(x.young ? 'Listen! How many?' : x.hard ? ECOUTE : `Read and listen: ${want}`), hearBtn(() => void say())),
        h('div', { class: 'ft-stall' }, ...stall),
        h('div', { class: 'ft-basket-row' }, basket, count),
        h('div', { class: 'row' }, undo, done)));
      x.setAgain(() => void say());
      void say();
      x.keys((e) => { if (/^[1-6]$/.test(e.key)) stall[Number(e.key) - 1]?.click(); if (e.key === 'Backspace') undo.click(); });
      stall[0].focus();
    });
  },

  // Find the animal in the park (Year 3: the animal of the right colour)
  parc: (x) => {
    const kinds = ['chien', 'chat', 'canard', 'oiseau', 'lapin', 'poisson'] as const;
    const SPOTS = [[8, 58], [30, 66], [54, 60], [76, 64], [18, 26], [44, 30], [70, 24], [86, 40], [62, 44], [36, 46], [6, 40], [90, 70]];
    const all = x.young
      ? kinds.map((k, i) => ({ k, col: '', label: ANIMALS[i].fr, en: ANIMALS[i].en, art: ANIMALS[i].pic }))
      : colouredAnimals();
    const placed = shuffled(all, x.r).map((a, i) => ({ ...a, at: SPOTS[i % SPOTS.length] }));
    const targets = shuffled(all, x.r).slice(0, x.young ? 3 : x.hard ? 5 : 4);
    return targets.map((t): Step => (next) => {
      const say = () => fr(`Trouve ${t.label} !`);
      x.choose({ top: scene('park-top', x.lucie(x.young ? 'Find it in the park!' : x.hard ? ECOUTE : 'Trouve… (Find…) Listen for the colour!'), hearBtn(() => void say())),
        cls: 'park', words: [ANIMALS.find((a) => t.label.startsWith(a.fr))!.fr, ...(t.col ? [t.col] : [])], ask: () => void say(), noGiveaway: false,
        options: placed.map((a) => { const b = h('button', { class: 'ft-animal', type: 'button', 'aria-label': a.en, style: `left:${a.at[0]}%;top:${a.at[1]}%` }, h('span', { html: a.art })); return { el: b, right: a.k === t.k && a.col === t.col }; }),
        wrong: () => fr(x.young ? 'Non !' : 'Non, écoute !'),
        then: () => fr(`Bravo ! C'est ${t.label}.`), done: next });
    });
  },

  // Follow the directions to the station, on a map that turns so you always face up
  gare: (x) => {
    const route = shuffled(x.young ? YOUNG_ROUTES : OLDER_ROUTES, x.r)[0];
    const say = { gauche: 'Tournez à gauche !', droite: 'Tournez à droite !', droit: 'Allez tout droit !' };
    const map = satnav(route, { straight: !x.young, step: () => sfx('land') });
    const arrows = [
      { d: 'gauche', it: A.LEFT, label: x.young || x.hard ? '' : 'à gauche', en: 'left' },
      { d: 'droit', it: A.STRAIGHT, label: x.young || x.hard ? '' : 'tout droit', en: 'straight on' },
      { d: 'droite', it: A.RIGHT, label: x.young || x.hard ? '' : 'à droite', en: 'right' },
    ].filter((a) => !x.young || a.d !== 'droit');
    return route.map((d, k): Step => (next) => {
      const tell = () => fr(say[d]);
      x.choose({ top: h('div', { class: 'ft-map-wrap' }, map.el, x.lucie(x.young ? 'Listen: left or right?' : x.hard ? ECOUTE : 'Listen, then go that way to the station.')),
        cls: 'station', ask: () => void tell(), point: true, words: [{ gauche: 'à gauche', droite: 'à droite', droit: 'tout droit' }[d]],
        options: arrows.map((a) => { const el = card(a.it, a.label, `arrow ${a.d}`); el.setAttribute('aria-label', a.en); return { el, right: a.d === d }; }),
        then: () => { const walked = map.go(); return fr(k === route.length - 1 ? 'Voilà la gare !' : 'Oui !').then(() => walked); }, done: next });
    });
  },

  // Who is who in the family?
  maison: (x) => {
    const fam = FAMILY.slice(0, x.young ? 3 : 7);
    const picks = shuffled(fam, x.r).slice(0, x.young ? 3 : 4);
    return picks.map((p, k): Step => (next) => {
      const wall = () => fam.map((f) => ({ el: h('button', { class: 'ft-frame', type: 'button', 'aria-label': f.en }, h('span', { html: f.pic })), right: f === p }));
      if (x.young || x.hard || k % 2 === 0) {
        const say = () => fr(`Où est ${p.fr} ?`);
        x.choose({ top: scene('home-top', x.lucie(x.young ? 'Where is…? Tap them!' : x.hard ? ECOUTE : 'Où est… ? (Where is…?)'), hearBtn(() => void say())),
          cls: 'family', words: [p.fr], ask: () => void say(), options: wall(), then: () => fr(THEIRS[p.fr]), done: next });
        return;
      }
      // Year 3: the person glows; pick what to say
      const options = shuffled([p, ...shuffled(fam.filter((f) => f !== p), x.r).slice(0, 2)], x.r);
      x.choose({ top: scene('home-top', h('div', { class: 'ft-want' }, h('span', { html: p.pic }), h('b', {}, 'Who is this?')), x.lucie('Qui est-ce ? (Who is it?)')),
        words: [p.fr], ask: () => void fr('Qui est-ce ?'),
        options: options.map((f) => ({ el: card('', THEIRS[f.fr] ?? `C'est ${bareFamily(f.fr)}`, 'text'), right: f === p })),
        then: () => fr(THEIRS[p.fr]), done: next });
    });
  },
};

// ---------------------------------------------------------------- icons for the activities
const W = '#FFFFFF';
export const LISTEN_ICON = A.svg(`<path d="M18 22c0-10 6-16 14-16s14 6 14 16c0 8-6 10-8 16-2 6-4 10-10 10" fill="none" stroke="#23324A" stroke-width="5" stroke-linecap="round"/><path d="M26 22c0-4 2-6 6-6s6 2 6 6c0 3-3 4-4 6" fill="none" stroke="#23324A" stroke-width="4" stroke-linecap="round"/><path d="M50 18q6 8 0 16M56 12q10 14 0 28" fill="none" stroke="#3BA7E8" stroke-width="4" stroke-linecap="round"/>`);
export const READ_ICON = A.svg(`<path d="M6 14c10-4 18-2 26 4v36c-8-6-16-8-26-4z" fill="${W}" stroke="#23324A" stroke-width="3.5" stroke-linejoin="round"/><path d="M58 14c-10-4-18-2-26 4v36c8-6 16-8 26-4z" fill="#BFE6FF" stroke="#23324A" stroke-width="3.5" stroke-linejoin="round"/><path d="M12 24h12M12 32h12M40 24h12M40 32h12" stroke="#94A3B8" stroke-width="3" stroke-linecap="round"/>`);
export const BUILD_ICON = A.svg(`<rect x="4" y="22" width="18" height="20" rx="4" fill="#FFD84D" stroke="#23324A" stroke-width="3"/><rect x="24" y="22" width="18" height="20" rx="4" fill="#7BC74D" stroke="#23324A" stroke-width="3"/><rect x="44" y="22" width="16" height="20" rx="4" fill="#3BA7E8" stroke="#23324A" stroke-width="3"/><path d="M10 32h6M30 32h6M49 32h6" stroke="#23324A" stroke-width="3" stroke-linecap="round"/>`);
export const JOB_ICON = A.svg(`<rect x="8" y="12" width="48" height="40" rx="8" fill="#FFF1D6" stroke="#23324A" stroke-width="3.5"/><circle cx="32" cy="32" r="13" fill="none" stroke="#E5484D" stroke-width="3.5" stroke-dasharray="5 3"/><path d="M26 32l4 4 8-8" fill="none" stroke="#E5484D" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`);
export const MOUTH_ICON = A.svg(`<circle cx="32" cy="32" r="26" fill="#FFD84D" stroke="#23324A" stroke-width="3.5"/><path d="M18 34q14 16 28 0z" fill="#E5484D" stroke="#23324A" stroke-width="3" stroke-linejoin="round"/><path d="M24 42q8 4 16 0" fill="#F2729B"/><circle cx="23" cy="24" r="3.5" fill="#23324A"/><circle cx="41" cy="24" r="3.5" fill="#23324A"/><path d="M54 14q6 6 0 12M58 8q10 10 0 24" fill="none" stroke="#3BA7E8" stroke-width="3" stroke-linecap="round"/>`);
export const CARNET_ICON = A.svg(`<rect x="12" y="6" width="42" height="52" rx="6" fill="#A86B3C" stroke="#23324A" stroke-width="3"/><rect x="18" y="10" width="32" height="44" rx="3" fill="#FFF8EC"/><path d="M8 16h8M8 26h8M8 36h8M8 46h8" stroke="#94A3B8" stroke-width="4" stroke-linecap="round"/><circle cx="34" cy="26" r="9" fill="#FFD84D" stroke="#F5A524" stroke-width="2.5"/><path d="M26 44h16" stroke="#3B5BDB" stroke-width="4" stroke-linecap="round"/>`);
