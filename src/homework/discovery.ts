/**
 * The Discovery Table (both children). One object on the table for each
 * topic; open it for picture cards, a "try it at home" idea and a small quiz.
 * Ezra hears every card read aloud and answers with pictures. Ebony-Rose
 * reads at her level, taps key words to see what they mean, and sees where
 * the facts came from (as text, never links). Passing the quiz fills the
 * object with gold and earns its sticker; after three weeks it asks for a
 * quick quiz again, so the facts come back.
 */
import { sfx } from '../core/audio';
import { progressFor, settingsFor, touchProgress, type Child, type Ticket } from '../family/family';
import { DISCOVERY_PACKS } from '../discovery/packs';
import type { CardText, DiscoveryPack, OlderQ, YoungQ } from '../discovery/types';
import { button, h, iconEl } from '../ui/dom';
import { ACTIVITY_ICONS } from './activities';
import { countAnswer, countRound, endCard, shell, shuffled } from './practice';
import { speak } from './speech';

const REVIEW_DAYS = 21;
const NEW_DAYS = 21;
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const daysSince = (iso: string, now = new Date()) => Math.floor((new Date(dayKey(now)).getTime() - new Date(iso).getTime()) / 864e5);

/** The packs on this child's table (a grown-up can take any off). */
export function packsFor(c: Child): DiscoveryPack[] {
  const hidden = new Set(settingsFor(c.key).discoveryHidden ?? []);
  return DISCOVERY_PACKS.filter((p) => !hidden.has(p.id));
}

export type PackState = 'new' | 'open' | 'gold' | 'review';
export function packState(c: Child, p: DiscoveryPack, now = new Date()): PackState {
  const d = progressFor(c.key).discovery?.[p.id];
  if (d?.passed) return daysSince(d.passed, now) >= REVIEW_DAYS ? 'review' : 'gold';
  if (!d?.opened && daysSince(p.added, now) < NEW_DAYS) return 'new';
  return 'open';
}

/** What a quiz needs to fill the object with gold: all but one right. */
export const passMark = (total: number) => Math.max(1, total - 1);

export function openDiscovery(parent: HTMLElement, o: { child: Child; rng?: () => number; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  const c = o.child;
  const young = c.track === 'rocket';
  const r = o.rng ?? Math.random;
  let ticket: Ticket | null = null;
  let closed = false;
  let offKeys: (() => void) | null = null;
  let onArrow: ((dir: -1 | 1) => void) | null = null;
  const s = shell(parent, { title: 'Discovery Table', icon: ACTIVITY_ICONS.discover, colour: '#14A39A', cls: 'discovery', young, onClose: () => leave() });
  const leave = () => { if (closed) return; closed = true; offKeys?.(); window.removeEventListener('keydown', onKey); s.close(); o.onClose({ ticket }); };
  const clearPips = () => s.head.querySelector('.hw-pips')?.remove();

  // ---------------------------------------------------------------- the table
  function table() {
    offKeys?.(); offKeys = null; onArrow = null; clearPips();
    const packs = packsFor(c);
    const objs = packs.map((p) => {
      const st = packState(c, p);
      const b = h('button', { class: `disc-obj ${st}`, type: 'button', 'data-pack': p.id, style: `--c:${p.colour}`, 'aria-label': `${p.title}${st === 'gold' ? ', done' : st === 'new' ? ', new' : st === 'review' ? ', quiz again' : ''}` },
        h('span', { class: 'disc-obj-pic', html: p.icon }),
        h('b', {}, p.title),
        st === 'new' ? h('i', { class: 'disc-badge new' }, 'New') : st === 'review' ? h('i', { class: 'disc-badge review' }, 'Quiz again') : null);
      b.addEventListener('click', () => { sfx('tap'); openPack(p); });
      return b;
    });
    const golds = packs.filter((p) => ['gold', 'review'].includes(packState(c, p))).length;
    const empty = !packs.length ? h('p', { class: 'fr-note' }, 'The table is empty. A grown-up can add topics.') : null;
    s.main.replaceChildren(h('div', { class: 'disc-room' },
      h('div', { class: 'hw-asked' }, young ? 'Pick something to find out about!' : `What shall we find out about? (${golds} of ${packs.length} done)`),
      h('div', { class: 'disc-table' }, h('div', { class: 'disc-objects', style: `--cols:${packs.length > 5 ? Math.ceil(packs.length / 2) : Math.max(packs.length, 1)}` }, ...objs), h('div', { class: 'disc-top', 'aria-hidden': 'true' }), h('div', { class: 'disc-legs', 'aria-hidden': 'true' })),
      empty));
    s.setAgain(() => void speak(young ? 'Pick something to find out about!' : 'What shall we find out about? Pick a topic.'));
    void speak(young ? 'Pick something to find out about!' : 'What shall we find out about?');
    (objs.find((b) => b.classList.contains('new')) ?? objs[0])?.focus();
  }

  function openPack(p: DiscoveryPack) {
    const prog = progressFor(c.key);
    const d = (prog.discovery![p.id] ??= { best: 0 });
    if (!d.opened) { d.opened = dayKey(); touchProgress(c.key); }
    // Coming back for a review goes straight to the quiz, with a peek at the cards
    if (packState(c, p) === 'review') { void speak(young ? `Do you remember ${p.title}? Let's do the quiz!` : `Time for a quick ${p.title} quiz. How much do you remember?`); quiz(p); return; }
    card(p, 0);
  }

  // ---------------------------------------------------------------- cards
  const sayCard = (t: CardText) => `${t.title}. ${t.text.map((x) => x.replace(/\*\*/g, '')).join(' ')} Wow! ${t.wow}`;

  function richText(line: string, words: Record<string, string> | undefined, meaning: HTMLElement): HTMLElement {
    const p = h('p', {});
    line.split(/(\*\*.+?\*\*)/).forEach((bit) => {
      const m = bit.match(/^\*\*(.+)\*\*$/);
      if (!m) { if (bit) p.append(bit); return; }
      const w = m[1];
      const b = h('button', { class: 'disc-key', type: 'button', 'aria-label': `What does ${w} mean?` }, w);
      b.addEventListener('click', () => {
        sfx('tap');
        meaning.replaceChildren(h('b', {}, w), `: ${words?.[w] ?? ''}`);
        meaning.classList.add('on');
        void speak(`${w} means ${words?.[w] ?? ''}`);
      });
      p.append(b);
    });
    return p;
  }

  function card(p: DiscoveryPack, k: number) {
    clearPips();
    const cd = p.cards[k];
    const t = young ? cd.young : cd.older;
    const total = p.cards.length + 1;
    const meaning = h('div', { class: 'disc-meaning', role: 'status' });
    const body = young ? t.text.map((x) => h('p', {}, x)) : t.text.map((x) => richText(x, cd.words, meaning));
    const hear = button({ icon: 'soundOn', aria: 'Read it to me', colour: 'blue', big: true, onClick: () => void speak(sayCard(t)) });
    const prev = button({ icon: 'back', aria: k === 0 ? 'Back to the table' : 'Back one', colour: 'white', round: true, onClick: () => (k === 0 ? table() : card(p, k - 1)) });
    const next = button({ icon: 'play', label: 'Next', colour: 'green', big: true, onClick: () => (k < p.cards.length - 1 ? card(p, k + 1) : tryIt(p)) });
    s.main.replaceChildren(h('div', { class: `disc-card ${young ? 'young' : ''}`, style: `--c:${p.colour}` },
      h('div', { class: 'disc-pic', html: cd.pic }),
      h('div', { class: 'disc-words' },
        h('h2', {}, t.title),
        ...body,
        meaning,
        h('div', { class: 'disc-wow' }, iconEl('star'), h('b', {}, 'Wow! '), t.wow),
        h('div', { class: 'fr-count' }, `${k + 1} of ${total}`),
        h('div', { class: 'row' }, prev, hear, next))));
    s.setAgain(() => void speak(sayCard(t)));
    onArrow = (dir) => (dir > 0 ? next.click() : prev.click());
    // Ezra hears every card; Ebony-Rose reads, with the speaker there if she wants it
    void speak(young ? sayCard(t) : t.title);
    next.focus();
  }

  function tryIt(p: DiscoveryPack) {
    clearPips();
    const t = p.tryAtHome;
    const text = young ? t.young : t.older;
    const sources = young ? null : h('div', { class: 'disc-sources' }, h('b', {}, 'Where we found this'),
      h('ul', {}, ...p.sources.map((x) => h('li', {}, `${x.site}: ${x.title}`))));
    const prev = button({ icon: 'back', aria: 'Back one', colour: 'white', round: true, onClick: () => card(p, p.cards.length - 1) });
    const go = button({ icon: 'star', label: 'Quiz!', colour: 'green', big: true, onClick: () => quiz(p) });
    s.main.replaceChildren(h('div', { class: `disc-card ${young ? 'young' : ''}`, style: `--c:${p.colour}` },
      h('div', { class: 'disc-pic', html: t.pic }),
      h('div', { class: 'disc-words' },
        h('h2', {}, 'Try it at home'),
        h('p', {}, text),
        t.grownUp ? h('p', { class: 'disc-grownup' }, h('b', {}, 'For grown-ups: '), t.grownUp) : null,
        sources,
        h('div', { class: 'fr-count' }, `${p.cards.length + 1} of ${p.cards.length + 1}`),
        h('div', { class: 'row' }, prev, button({ icon: 'soundOn', aria: 'Read it to me', colour: 'blue', big: true, onClick: () => void speak(`Try it at home. ${text}`) }), go))));
    s.setAgain(() => void speak(`Try it at home. ${text}`));
    onArrow = (dir) => (dir > 0 ? go.click() : prev.click());
    void speak(young ? `Try it at home! ${text}` : 'Try it at home!');
    go.focus();
  }

  // ---------------------------------------------------------------- quiz
  function quiz(p: DiscoveryPack) {
    onArrow = null;
    const qs: (YoungQ | OlderQ)[] = young ? shuffled(p.youngQuiz, r) : shuffled(p.olderQuiz, r);
    let i = 0, right = 0, tries = 0, locked = false, shownAt = 0;
    const pips = h('div', { class: 'hw-pips', 'aria-hidden': 'true' });
    qs.forEach(() => pips.append(h('i')));
    clearPips();
    s.head.insertBefore(pips, s.head.lastElementChild);
    const askEl = h('div', { class: 'hw-asked' });
    const prompt = h('div', { class: 'fr-prompt' });
    const choices = h('div', { class: 'fr-choices' });
    s.main.replaceChildren(h('div', { class: 'fr-quiz disc-quiz', style: `--c:${p.colour}` }, askEl, prompt, choices));
    const qKey = (e: KeyboardEvent) => { if (/^[1-5]$/.test(e.key)) choices.querySelector<HTMLButtonElement>(`[data-key="${e.key}"]:not([disabled])`)?.click(); };
    window.addEventListener('keydown', qKey);
    offKeys?.();
    offKeys = () => window.removeEventListener('keydown', qKey);

    const choice = (label: HTMLElement | string, ok: boolean, k: number, cls = '') => {
      const b = h('button', { class: `fr-choice ${cls}`, type: 'button', 'data-key': String(k + 1), 'data-right': String(ok) }, label);
      b.addEventListener('click', () => answer(b, ok));
      return b;
    };

    function show() {
      locked = false; tries = 0; shownAt = performance.now();
      prompt.className = 'fr-prompt';
      [...pips.children].forEach((x, k) => x.classList.toggle('now', k === i));
      const q = qs[i];
      askEl.textContent = q.q;
      s.setAgain(() => void speak(q.q));
      void speak(q.q);
      if (young) {
        const yq = q as YoungQ;
        prompt.replaceChildren(button({ icon: 'soundOn', aria: 'Say it again', colour: 'blue', big: true, onClick: () => void speak(yq.q) }));
        const order = shuffled(yq.options.map((_, k) => k), r);
        choices.replaceChildren(...order.map((k, n) => { const opt = yq.options[k]; const b = choice(h('span', {}, h('span', { html: opt.pic }), h('small', {}, opt.label)), k === yq.answer, n, 'pic'); b.setAttribute('aria-label', opt.label); return b; }));
        return;
      }
      const oq = q as OlderQ;
      prompt.replaceChildren();
      if (oq.kind === 'pick') {
        const order = shuffled(oq.options.map((_, k) => k), r);
        choices.replaceChildren(...order.map((k, n) => choice(oq.options[k], k === oq.answer, n)));
      } else if (oq.kind === 'tf') {
        choices.replaceChildren(
          choice(h('span', { class: 'disc-tf' }, iconEl('tick'), 'True'), oq.answer === true, 0, 'tf true'),
          choice(h('span', { class: 'disc-tf' }, iconEl('cross'), 'False'), oq.answer === false, 1, 'tf false'));
      } else orderQ(oq);
    }

    // Tap the steps in the right order
    function orderQ(q: Extract<OlderQ, { kind: 'order' }>) {
      let at = 0;
      const placed = h('ol', { class: 'disc-order' }, ...q.steps.map(() => h('li', {}, '')));
      prompt.replaceChildren(placed);
      prompt.classList.add('wide');
      const tiles = shuffled(q.steps.map((st, k) => ({ st, k })), r).map(({ st, k }, n) => {
        const b = h('button', { class: 'fr-choice disc-step', type: 'button', 'data-key': String(n + 1), 'data-step': String(k), 'data-right': String(k === 0) }, st);
        b.addEventListener('click', () => {
          if (locked) return;
          if (k === at) {
            sfx('tap');
            placed.children[at].textContent = st;
            placed.children[at].classList.add('on');
            b.setAttribute('disabled', ''); b.classList.add('good');
            at++;
            choices.querySelectorAll<HTMLElement>('.disc-step').forEach((x) => x.setAttribute('data-right', String(Number(x.dataset.step) === at)));
            if (at === q.steps.length) finishQ(tries === 0, 'Brilliant, all in order!');
            return;
          }
          tries++;
          sfx('oops');
          b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400);
          if (tries >= 2) choices.querySelector<HTMLElement>(`[data-step="${at}"]`)?.classList.add('glow');
          void speak('Not that one yet. What comes next?');
        });
        return b;
      });
      choices.replaceChildren(...tiles);
    }

    function answer(b: HTMLElement, ok: boolean) {
      if (locked) return;
      if (ok) { b.classList.add('good'); finishQ(tries === 0); return; }
      tries++;
      sfx('oops');
      b.classList.add('bad'); b.setAttribute('disabled', '');
      if (tries >= 2 || choices.querySelectorAll('button:not([disabled])').length <= 1) {
        locked = true;
        const tk = countAnswer(c, false, (performance.now() - shownAt) / 1000);
        if (tk) ticket = tk;
        choices.querySelector('[data-right="true"]')?.classList.add('glow');
        pips.children[i]?.classList.add('done');
        void speak("Here's the answer.").then(() => setTimeout(nextQ, 1400));
      } else void speak('Not quite. Try again!');
    }

    function finishQ(first: boolean, cheer?: string) {
      locked = true;
      sfx('coin');
      if (first) right++;
      const tk = countAnswer(c, first, (performance.now() - shownAt) / 1000);
      if (tk) { ticket = tk; s.toast('You earned a train ticket!'); sfx('cheer'); }
      pips.children[i]?.classList.add(first ? 'star' : 'done');
      void speak(cheer ?? ['Yes!', 'Well done!', 'Brilliant!', 'You got it!'][Math.floor(r() * 4)]).then(() => setTimeout(nextQ, 300));
    }

    function nextQ() {
      i++;
      if (i < qs.length) { show(); return; }
      offKeys?.(); offKeys = null;
      clearPips();
      const d = (progressFor(c.key).discovery![p.id] ??= { best: 0 });
      d.best = Math.max(d.best, right);
      const passed = right >= passMark(qs.length);
      if (passed) d.passed = dayKey();
      touchProgress(c.key);
      const tk = countRound(c);
      if (tk) ticket = tk;
      const sticker = passed
        ? h('div', { class: 'disc-sticker', style: `--c:${p.colour}` }, h('span', { html: p.icon }), h('b', {}, `${p.title} sticker!`))
        : h('p', { class: 'fr-note' }, young ? 'Have another go to fill it with gold!' : `Get ${passMark(qs.length)} right to fill it with gold.`);
      endCard(s, { right, total: qs.length, ticket, extra: sticker, headline: passed ? (right === qs.length ? 'Every one right!' : 'You found out!') : undefined, onBack: table, onAgain: () => quiz(p) });
      if (passed) setTimeout(() => void speak(`You earned the ${p.title} sticker!`, { queue: true }), 200);
    }
    show();
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (s.main.querySelector('.disc-room')) leave(); else table();
      return;
    }
    if (e.key === 'ArrowRight' && onArrow) { e.preventDefault(); onArrow(1); }
    if (e.key === 'ArrowLeft' && onArrow) { e.preventDefault(); onArrow(-1); }
  };
  window.addEventListener('keydown', onKey);
  if (location.search.includes('test')) (window as any).__disc = { open: (id: string) => openPack(DISCOVERY_PACKS.find((x) => x.id === id)!), card: (id: string, k: number) => card(DISCOVERY_PACKS.find((x) => x.id === id)!, k), tryIt: (id: string) => tryIt(DISCOVERY_PACKS.find((x) => x.id === id)!), quiz: (id: string) => quiz(DISCOVERY_PACKS.find((x) => x.id === id)!), table };
  table();
  return leave;
}
