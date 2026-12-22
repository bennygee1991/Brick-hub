/**
 * The Learning Arcade (the old Speed Run), for both children. Penny, a
 * cheerful golden token, looks after a bright arcade of challenge cabinets,
 * each one quick practice of something the children already learn in the Hub
 * (cabinets.ts).
 *
 * Every cabinet has three ways to play:
 *   Warm-up    a few easy ones (fewer choices)
 *   Practice   untimed, with clues and hints
 *   Challenge  a longer round; Ebony-Rose can switch on a 60-second clock
 *
 * Ezra's arcade is never timed. Each cabinet keeps a personal best and the
 * last score, so the end of a round shows accuracy, a best and how it went
 * compared with last time (never with anyone else). Questions missed come back
 * in the Try Again cabinet and in a review at the end of the round.
 */
import { sfx } from '../../core/audio';
import { progressFor, settingsFor, touchProgress, type Child, type Ticket } from '../../family/family';
import { activeWords } from '../../family/wordLists';
import { button, h, iconEl } from '../../ui/dom';
import { confettiBurst, fanfare } from '../celebrate';
import { fitChoices, levelFor, noteAnswer, teaching } from '../learning';
import { countAnswer, countRound, shell, shuffled } from '../practice';
import { speak } from '../speech';
import { phonicsSet } from '../spell/workshop';
import { playSound } from '../spell/phonics';
import { sayWord } from '../trickyWords';
import { visualSvg } from '../visuals';
import * as A from './art';
import { ROUND, asChoices, cabinetsFor, makeQ, sameQ, warmUp, type ArcadeQ, type Cabinet, type CabinetId, type Ctx, type Mode } from './cabinets';

export interface Score { best: number; last: number; plays: number; acc: number }
export interface ArcadeState { scores: Record<string, Score>; misses: ArcadeQ[] }
export const arcadeOf = (c: Child): ArcadeState => (progressFor(c.key).arcade ??= { scores: {}, misses: [] }) as ArcadeState;

/** At most this many questions wait in the Try Again cabinet. */
export const MAX_MISSES = 20;

/** Where a score is kept: one per cabinet and way of playing. */
export const scoreKey = (cab: CabinetId, mode: Mode, timed: boolean) => `${cab}:${mode}${timed ? ':timed' : ''}`;

/**
 * Records a round's score. Returns whether it is a new personal best, the
 * change since last time (null the first time) and the best so far.
 */
export function scoreRound(scores: Record<string, Score>, key: string, right: number, total: number): { isBest: boolean; first: boolean; change: number | null; best: number } {
  const prev = scores[key];
  const acc = total ? Math.round((right / total) * 100) : 0;
  const best = Math.max(prev?.best ?? 0, right);
  scores[key] = { best, last: right, plays: (prev?.plays ?? 0) + 1, acc };
  return { isBest: !!prev && right > prev.best, first: !prev, change: prev ? right - prev.last : null, best };
}

/** Adds a missed question to Try Again (no repeats, newest kept). */
export function addMiss(st: ArcadeState, q: ArcadeQ): void {
  st.misses = [...st.misses.filter((m) => !sameQ(m, q)), q].slice(-MAX_MISSES);
}
export function clearMiss(st: ArcadeState, q: ArcadeQ): void {
  st.misses = st.misses.filter((m) => !sameQ(m, q));
}

/** Kind words for the end of a round: about the child's own progress, never speed or anyone else. */
export function endLine(o: { right: number; total: number; isBest: boolean; first: boolean; change: number | null; young: boolean }): string {
  if (o.isBest) return o.young ? 'A new best! Brilliant!' : 'A new personal best! Brilliant!';
  if (o.total && o.right === o.total) return 'Every one right first time!';
  if (o.first) return o.young ? 'Well played! Can you beat it next time?' : 'Your first score here. Next time, try to beat it!';
  if (o.change !== null && o.change > 0) return `That's ${o.change} more than last time!`;
  if (o.change === 0) return 'The same as last time. Nice and steady!';
  return o.young ? 'Well played! Every go makes your brain stronger.' : 'Every go makes your brain stronger. Have a look at the ones to practise.';
}

const MODE_NAMES: Record<Mode, { young: string; old: string; about: string }> = {
  warm: { young: 'Warm-up', old: 'Warm-up', about: `${ROUND.warm} easy ones` },
  practice: { young: 'Play', old: 'Practice', about: `${ROUND.practice}, no clock` },
  challenge: { young: 'Big round', old: 'Challenge', about: `${ROUND.challenge} in a row` },
};

export function openArcade(parent: HTMLElement, o: { child: Child; rng?: () => number; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  const c = o.child;
  const young = c.track === 'rocket';
  const r = o.rng ?? Math.random;
  let ticket: Ticket | null = null;
  let closed = false;
  let offKeys: (() => void) | null = null;
  let clock: number | null = null;
  let view: 'home' | 'modes' | 'play' | 'end' = 'home';
  let timedPref = false;
  let current: ArcadeQ | null = null;
  const s = shell(parent, { title: 'Learning Arcade', icon: A.PENNY, colour: '#5B3FA8', cls: 'la', young, onClose: () => (view === 'home' ? leave() : home()) });
  const closeBtn = s.head.firstElementChild as HTMLElement;
  const setView = (v: typeof view) => { view = v; closeBtn.setAttribute('aria-label', v === 'home' ? 'Back to the classroom' : 'Back to the arcade'); };
  const stopClock = () => { if (clock !== null) { clearInterval(clock); clock = null; } };
  const leave = () => { if (closed) return; closed = true; stopClock(); offKeys?.(); window.removeEventListener('keydown', onEsc); s.close(); o.onClose({ ticket }); };
  const onEsc = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; e.preventDefault(); if (view === 'home') leave(); else home(); };
  window.addEventListener('keydown', onEsc);
  const keys = (fn: ((e: KeyboardEvent) => void) | null) => { offKeys?.(); offKeys = null; if (fn) { window.addEventListener('keydown', fn); offKeys = () => window.removeEventListener('keydown', fn); } };
  const penny = (text: string) => h('div', { class: 'la-guide' }, h('span', { class: 'la-guide-pic', html: A.PENNY }), h('div', { class: 'nr-bubble la-bubble', role: 'status' }, text));
  const cabs = cabinetsFor(young);
  const cabPic = (cab: Cabinet) => h('span', { class: 'la-cab-pic', html: A.cabinet(cab.colour, cab.screen) });

  const ctx = (): Ctx => {
    const set = settingsFor(c.key);
    const tricky = young ? activeWords(c.key, 'tricky') : [];
    return {
      r, young, phonicsSet: phonicsSet(c), tricky,
      tables: set.schoolTables?.length ? set.schoolTables : young ? [2, 5, 10] : [3, 4, 8],
      upTo: set.upTo12 ? 12 : 10,
      focus: Object.keys(progressFor(c.key).facts ?? {}),
    };
  };

  // ---------------------------------------------------------------- the arcade floor
  function home() {
    stopClock(); setView('home'); keys(null); current = null;
    const st = arcadeOf(c);
    const played = Object.keys(st.scores).length > 0;
    const line = !played
      ? (young ? "Hi! I'm Penny. Welcome to the Learning Arcade! Pick a game." : "Hello! I'm Penny. Welcome to the Learning Arcade. Pick a cabinet, warm up, then see if you can beat your own best!")
      : (young ? 'Pick a game!' : 'Which cabinet today?');
    const cards = cabs.map((cab) => {
      const best = Math.max(0, ...Object.entries(st.scores).filter(([k]) => k.startsWith(`${cab.id}:`)).map(([, v]) => v.best));
      const extra = cab.id === 'review'
        ? h('small', { class: 'la-cab-note' }, st.misses.length ? `${st.misses.length} to try` : 'All clear')
        : best ? h('small', { class: 'la-cab-note' }, `Best ${best}`) : null;
      const b = h('button', { class: `la-cab ${cab.id === 'review' && !st.misses.length ? 'empty' : ''}`, type: 'button', 'data-cab': cab.id, style: `--cab:${cab.colour}` },
        cabPic(cab), h('b', {}, cab.name), young ? null : h('i', {}, cab.about), extra);
      b.addEventListener('click', () => { sfx('tap'); openCabinet(cab); });
      return b;
    });
    s.main.replaceChildren(h('div', { class: 'la-home' },
      h('div', { class: 'la-room', html: A.ROOM }),
      h('div', { class: 'la-home-top' }, penny(line)),
      h('div', { class: 'la-cabs' }, ...cards)));
    s.setAgain(() => void speak(line));
    void speak(line);
    cards[0].focus();
  }

  // ---------------------------------------------------------------- choosing how to play
  function openCabinet(cab: Cabinet) {
    if (cab.id === 'review') {
      const st = arcadeOf(c);
      if (!st.misses.length) {
        const line = young ? 'Nothing to try again. Brilliant!' : 'Nothing to try again yet. Brilliant!';
        const bubble = s.main.querySelector('.la-home .la-bubble');
        if (bubble) bubble.textContent = line;
        void speak(line); return;
      }
      play(cab, 'practice', false, shuffled(st.misses, r).slice(0, ROUND.practice), 'review');
      return;
    }
    setView('modes'); keys(null);
    const st = arcadeOf(c);
    const modes: Mode[] = ['warm', 'practice', 'challenge'];
    const timer = young ? null : h('button', { class: 'la-timer', type: 'button', 'aria-pressed': String(timedPref) }, h('span', { class: 'la-timer-ic', html: A.WATCH }), h('span', {}, ''));
    const timerText = () => { if (!timer) return; timer.setAttribute('aria-pressed', String(timedPref)); timer.querySelector('span')!.textContent = timedPref ? `Clock on: ${ROUND.timedSeconds} seconds` : 'Clock off'; };
    timerText();
    timer?.addEventListener('click', () => { sfx('tap'); timedPref = !timedPref; timerText(); draw(); });
    const row = h('div', { class: 'la-modes' });
    const draw = () => row.replaceChildren(...modes.map((m) => {
      const timed = m === 'challenge' && timedPref;
      const sc = st.scores[scoreKey(cab.id, m, timed)];
      const b = h('button', { class: `la-mode ${m}`, type: 'button', 'data-mode': m },
        h('b', {}, young ? MODE_NAMES[m].young : MODE_NAMES[m].old),
        young ? null : h('i', {}, timed ? `${ROUND.timedSeconds} seconds` : MODE_NAMES[m].about),
        h('span', { class: 'la-mode-dots', 'aria-hidden': 'true' }, ...Array.from({ length: m === 'warm' ? 1 : m === 'practice' ? 2 : 3 }, () => h('i'))),
        sc ? h('small', {}, `Best ${sc.best}`) : null);
      b.addEventListener('click', () => { sfx('tap'); play(cab, m, timed); });
      return b;
    }));
    draw();
    const line = young ? `${cab.name}! Warm up first, or have a big round?` : `${cab.name}. Warm up, practise, or take the challenge. The clock is up to you.`;
    s.main.replaceChildren(h('div', { class: 'la-pick', style: `--cab:${cab.colour}` },
      h('div', { class: 'la-pick-top' }, cabPic(cab), h('div', {}, h('h2', {}, cab.name), penny(line))),
      row, timer));
    s.setAgain(() => void speak(line));
    void speak(line);
    (row.children[young ? 0 : 1] as HTMLElement | undefined)?.focus();
  }

  // ---------------------------------------------------------------- a round
  function play(cab: Cabinet, mode: Mode, timed: boolean, fixed?: ArcadeQ[], kind: 'normal' | 'review' | 'retry' = 'normal') {
    setView('play'); stopClock();
    const st = arcadeOf(c);
    const total = fixed ? fixed.length : ROUND[mode];
    const level = () => levelFor(progressFor(c.key), settingsFor(c.key), current?.subject ?? cab.subject);
    let k = 0, right = 0, answered = 0;
    const missed: ArcadeQ[] = [];
    const pips = timed ? null : h('div', { class: 'dt-pips la-pips', 'aria-hidden': 'true' }, ...Array.from({ length: total }, () => h('i')));
    const clockEl = timed ? h('div', { class: 'la-clock', role: 'timer' }, h('i'), h('b', {}, String(ROUND.timedSeconds))) : null;
    const scoreEl = timed ? h('span', { class: 'la-score' }, '0') : null;
    const head = h('div', { class: 'dt-case-head la-head', style: `--cab:${cab.colour}` }, cabPic(cab), h('b', {}, cab.name), pips, clockEl, scoreEl);
    let ended = false;
    const end = () => { if (ended) return; ended = true; stopClock(); keys(null); finish(cab, mode, timed, right, answered, missed, kind); };
    if (timed) {
      const until = performance.now() + ROUND.timedSeconds * 1000;
      clock = window.setInterval(() => {
        const left = Math.max(0, until - performance.now());
        (clockEl!.firstElementChild as HTMLElement).style.width = `${(left / (ROUND.timedSeconds * 1000)) * 100}%`;
        clockEl!.lastElementChild!.textContent = String(Math.ceil(left / 1000));
        if (left <= 0) end();
      }, 200);
    }

    const next = () => {
      if (closed || view !== 'play' || ended) return;
      if (!timed && k >= total) { end(); return; }
      let q = fixed ? fixed[k] : makeQ(cab.id, ctx());
      if (young || timed) q = asChoices(q, r);
      if (mode === 'warm') q = warmUp(q, r);
      else if (q.input === 'choice' && q.choices && !q.choiceVisuals) q = { ...q, choices: fitChoices(q.choices, q.answer, teaching(level(), young), r) };
      ask(q);
    };

    const ask = (q: ArcadeQ) => {
      current = q;
      const t0 = performance.now();
      let tries = 0, locked = false;
      const allowed = teaching(level(), young).earlyHint ? 1 : 2;
      const hear = () => {
        if (q.sound) return playSound(c, q.sound);
        if (q.hear) return sayWord(c, q.hear);
        return Promise.resolve();
      };
      const say = () => { void (young || q.sound || q.hear ? speak(q.say).then(hear) : speak(q.ask ?? q.say)); };
      const note = h('p', { class: 'dt-why la-note', role: 'status' });
      const done = (ok: boolean) => {
        locked = true;
        answered++;
        if (ok) right++;
        if (scoreEl) scoreEl.textContent = String(right);
        pips?.children[k]?.classList.add(ok ? 'star' : 'was');
        noteAnswer(progressFor(c.key), settingsFor(c.key), q.subject, ok);
        const tk = countAnswer(c, ok, (performance.now() - t0) / 1000, 'arcade');
        if (tk) { ticket = tk; s.toast('You earned a train ticket!'); }
        if (ok && kind !== 'normal') clearMiss(st, q);
        if (!ok) { missed.push(q); addMiss(st, q); }
        touchProgress(c.key);
        k++;
      };
      const wrongAgain = (reveal: () => void) => {
        tries++; sfx('oops');
        if (timed) { done(false); reveal(); setTimeout(next, 1100); return true; }
        if (tries >= allowed) { if (q.hint) note.textContent = q.hint; reveal(); return false; }
        if (q.clue) note.textContent = q.clue;
        return false;
      };
      const good = () => { sfx('coin'); const first = tries === 0; if (!locked) done(first); setTimeout(next, timed ? 350 : 700); if (!timed) void speak(first ? ['Yes!', 'Brilliant!', 'Spot on!', 'Great!'][Math.floor(r() * 4)] : 'Got it!'); };

      const top: (HTMLElement | null)[] = [
        !young && q.ask ? h('p', { class: 'la-ask' }, q.ask) : null,
        q.visual ? h('div', { class: 'la-visual', html: visualSvg(q.visual) }) : null,
        q.text ? h('div', { class: 'la-text' }, q.text) : null,
        q.sound || q.hear || young ? h('div', { class: 'la-hear' }, button({ icon: 'soundOn', aria: 'Hear it again', colour: 'orange', big: true, onClick: () => { if (q.sound || q.hear) void hear(); else say(); } })) : null,
      ];
      let answers: HTMLElement;
      if (q.input === 'choice' && q.choices) {
        const opts = q.choices.map((ch, i) => {
          const pic = q.choiceVisuals?.[i];
          const b = h('button', { class: `la-choice ${pic ? 'pic' : ''} ${q.choices!.some((x) => x.length > 8) ? 'long' : ''}`, type: 'button', 'data-key': String(i + 1), 'data-right': String(ch === q.answer), 'aria-label': ch },
            pic ? h('span', { html: visualSvg(pic) }) : ch);
          b.addEventListener('click', () => {
            if (locked && !(ch === q.answer && !timed)) return;
            if (ch === q.answer) { if (b.classList.contains('good')) return; b.classList.add('good'); good(); return; }
            b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake', 'bad'); b.setAttribute('disabled', '');
            wrongAgain(() => opts.find((x) => x.getAttribute('data-right') === 'true')?.classList.add('glow'));
          });
          return b;
        });
        answers = h('div', { class: `la-choices n${opts.length} ${q.choiceVisuals ? 'pics' : ''}` }, ...opts);
        keys((e) => { if (/^[1-9]$/.test(e.key)) opts[Number(e.key) - 1]?.click(); });
        requestAnimationFrame(() => opts[0]?.focus());
      } else {
        let entry = '';
        const shown = h('div', { class: 'la-entry', 'aria-live': 'polite' }, '');
        const show = () => { shown.textContent = entry || ' '; };
        const press = (d: string) => {
          if (locked) return;
          if (d === 'del') entry = entry.slice(0, -1);
          else if (d === 'ok') {
            if (!entry) return;
            if (entry === q.answer) { shown.classList.add('good'); good(); return; }
            shown.classList.remove('shake'); void shown.offsetWidth; shown.classList.add('shake');
            entry = '';
            const out = wrongAgain(() => { entry = q.answer; shown.classList.add('glow'); });
            show();
            // After the hint in an untimed round, the answer is shown and the round moves on
            if (!timed && tries >= allowed && !out) { if (!locked) done(false); setTimeout(next, 2200); }
            return;
          } else if (entry.length < 5) entry += d;
          show();
        };
        const keysEls = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'].map((d) => {
          const b = h('button', { class: `la-key ${d}`, type: 'button', 'data-k': d, 'aria-label': d === 'del' ? 'Delete' : d === 'ok' ? 'Check' : d },
            d === 'del' ? iconEl('back') : d === 'ok' ? iconEl('tick') : d);
          b.addEventListener('click', () => { sfx('tap'); press(d); });
          return b;
        });
        answers = h('div', { class: 'la-padwrap' }, shown, h('div', { class: 'la-pad' }, ...keysEls));
        show();
        keys((e) => {
          if (/^[0-9]$/.test(e.key)) press(e.key);
          else if (e.key === 'Backspace') { e.preventDefault(); press('del'); }
          else if (e.key === 'Enter') { e.preventDefault(); press('ok'); }
        });
        requestAnimationFrame(() => (keysEls[0] as HTMLElement).focus());
      }
      s.main.replaceChildren(h('div', { class: `la-step ${q.input === 'pad' ? 'padq' : ''} ${q.choiceVisuals ? 'pics' : ''}` }, head, h('div', { class: 'la-qbox' }, ...top, note), answers));
      s.setAgain(say);
      if (young || !timed || q.sound || q.hear) say();
    };
    next();
  }

  // ---------------------------------------------------------------- the end of a round
  function finish(cab: Cabinet, mode: Mode, timed: boolean, right: number, total: number, missed: ArcadeQ[], kind: 'normal' | 'review' | 'retry') {
    setView('end'); keys(null); current = null;
    const st = arcadeOf(c);
    const res = kind === 'normal' ? scoreRound(st.scores, scoreKey(cab.id, mode, timed), right, total) : { isBest: false, first: false, change: null, best: 0 };
    touchProgress(c.key);
    const tk = countRound(c);
    if (tk) ticket = tk;
    const acc = total ? Math.round((right / total) * 100) : 0;
    const line = kind === 'normal'
      ? endLine({ right, total, isBest: res.isBest, first: res.first, change: res.change, young })
      : right === total ? (young ? 'You got them all this time!' : 'All of them right this time. They are learnt!') : 'Good practice! The tricky ones will come back.';
    const headline = timed ? `${right} right in ${ROUND.timedSeconds} seconds` : young ? `${right} right first time!` : `${right} of ${total} right first time`;
    const dots = timed ? null : h('div', { class: 'la-dots', 'aria-hidden': 'true' }, ...Array.from({ length: total }, (_, i) => h('i', { class: i < right ? 'on' : '' })));
    const stats = young ? null : h('div', { class: 'la-stats' },
      h('span', {}, h('b', {}, `${acc}%`), ' accuracy'),
      kind === 'normal' ? h('span', {}, h('b', {}, String(res.best)), ' your best') : null,
      kind === 'normal' && res.change !== null ? h('span', {}, h('b', {}, res.change > 0 ? `+${res.change}` : res.change === 0 ? '=' : '·'), ' since last time') : null);
    const review = missed.length ? h('div', { class: 'la-review' },
      h('h3', {}, young ? "Let's look again" : 'The ones to practise'),
      h('ul', {}, ...missed.slice(0, 8).map((q) => {
        const prompt = q.sound ? 'The sound' : q.hear && young ? 'The word' : q.ask ?? (q.text || q.say);
        const li = h('li', { class: 'la-rev-item' }, h('span', { class: 'la-rev-q' }, prompt), h('span', { class: 'la-rev-to', 'aria-hidden': 'true' }, '→'), h('b', { class: 'la-rev-a' }, q.answer));
        if (young || q.hear || q.sound) {
          const hb = h('button', { class: 'la-rev-hear', type: 'button', 'aria-label': `Hear ${q.answer}` }, iconEl('soundOn'));
          hb.addEventListener('click', () => { if (q.sound) void playSound(c, q.sound); else if (q.hear) void sayWord(c, q.hear); else void speak(q.hint ?? q.answer); });
          li.prepend(hb);
        }
        return li;
      }))) : null;
    const backB = button({ icon: 'back', label: 'Arcade', colour: 'blue', big: true, onClick: () => home() });
    const againB = button({ icon: 'play', label: 'Again', colour: 'green', big: true, onClick: () => (kind === 'normal' ? play(cab, mode, timed) : openCabinet(cab)) });
    const retryB = missed.length ? button({ icon: 'again', label: young ? 'Try these' : 'Practise these', colour: 'pink', big: true, onClick: () => play(cab, 'practice', false, [...missed], 'retry') }) : null;
    backB.setAttribute('data-act', 'home'); againB.setAttribute('data-act', 'again'); retryB?.setAttribute('data-act', 'retry');
    s.main.replaceChildren(h('div', { class: `hw-end la-end ${review ? 'has-review' : ''}` },
      h('div', { class: 'la-end-top' },
        res.isBest ? h('span', { class: 'la-rosette', html: A.ROSETTE }) : h('span', { class: 'la-guide-pic', html: A.PENNY }),
        h('div', {}, h('p', { class: 'la-headline' }, headline), dots, h('p', { class: 'dt-reveal-line' }, line), stats)),
      review,
      h('div', { class: 'row' }, backB, retryB, againB)));
    fanfare('part');
    if (res.isBest || (total && right === total)) confettiBurst(s.box, { amount: 40 });
    s.setAgain(() => void speak(line));
    void speak(`${headline}. ${line}`);
    (retryB ?? againB).focus();
  }

  if (location.search.includes('test')) {
    (window as any).__arcade = {
      view: () => view, home, current: () => (current ? { answer: current.answer, input: current.input, cabinet: current.cabinet } : null),
      state: () => JSON.parse(JSON.stringify(arcadeOf(c))),
      reset: () => { delete progressFor(c.key).arcade; touchProgress(c.key); },
    };
  }
  home();
  return leave;
}


