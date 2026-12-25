/**
 * The Learning Arcade (the old Speed Run), for both children. Penny, a
 * cheerful golden token, looks after a bright arcade of challenge cabinets,
 * each one quick practice of something the children already learn in the Hub
 * (cabinets.ts). Most cabinets are a little toy game (games/): the answers are
 * things in it, and a right one plays it.
 *
 * Ebony-Rose's cabinets have three ways to play:
 *   Warm-up    a few easy ones (fewer choices)
 *   Practice   untimed, with clues and hints
 *   Challenge  a longer round, with a 60-second clock if she switches it on
 *
 * Ezra taps a cabinet and plays: the day's first two questions are warm-ups, and once he has
 * played it twice the end card offers a big round. His arcade is never timed.
 *
 * Each cabinet keeps a personal best, the last score and its stars, so the end of a round shows
 * how it went compared with last time (never with anyone else). Questions missed come back in the
 * Try Again cabinet. Right answers earn Penny Tokens (state.ts), and nothing is ever taken away.
 */
import { sfx } from '../../core/audio';
import { isCalm } from '../../core/calm';
import { dress } from '../../core/spriteImage';
import { sceneTimers } from '../../core/timers';
import { dayKey, progressFor, settingsFor, touchProgress, type Child, type Ticket } from '../../family/family';
import { activeWords } from '../../family/wordLists';
import { button, h, htmlEl, iconEl } from '../../ui/dom';
import { confettiBurst, fanfare } from '../celebrate';
import { fitChoices, levelFor, teaching } from '../learning';
import { shell, shuffled } from '../practice';
import { scoreAnswer } from '../scoring';
import { speak } from '../speech';
import { phonicsSet } from '../spell/workshop';
import { playSound } from '../spell/phonics';
import { smallStars, starRow } from '../stars';
import { award, showStickers } from '../stickers';
import { sayWord } from '../trickyWords';
import { visualSvg } from '../visuals';
import './arcade.css';
import './games/games.css';
import { bigTank, caughtWords } from './aquarium';
import * as A from './art';
import { buildCounter } from './counter';
import { ROUND, WARM_FIRST, asChoices, cabinetsFor, makeQ, roundOf, warmUp, withId, type ArcadeQ, type Cabinet, type Ctx, type Mode } from './cabinets';
import { playClock, type PlayClock } from './clock';
import { buildFloor, type Floor } from './floor';
import { GAMES, type CabinetGame, type Kit, type Target } from './games/game';
import { greeting, JAR_FULL } from './penny';
import { addMiss, arcadeOf, cabinetPlays, clearMiss, creditRound, earnTokens, emptiedBonus, endLine, findTokens, jarFull, plaqueFor, pushedOff, scoreKey, scoreRound, tidyMisses, tokensFor, tokensOf } from './state';

export * from './state';

const MODE_NAMES: Record<Mode, { name: string; about: string }> = {
  warm: { name: 'Warm-up', about: `${ROUND.warm} easy ones` },
  practice: { name: 'Practice', about: `${ROUND.practice}, no clock` },
  challenge: { name: 'Challenge', about: `${ROUND.challenge} in a row` },
};
/** After this many rounds of a cabinet, Ezra is offered a big round. */
const BIG_AFTER = 2;

type Kind = 'normal' | 'review' | 'retry';
/** How a round went, for its end card. */
interface Round { cab: Cabinet; mode: Mode; timed: boolean; kind: Kind; right: number; total: number; missed: ArcadeQ[]; tokens: number }

export function openArcade(parent: HTMLElement, o: { child: Child; rng?: () => number; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  const c = o.child;
  const young = c.track === 'rocket';
  const r = o.rng ?? Math.random;
  let ticket: Ticket | null = null;
  let closed = false;
  let offKeys: (() => void) | null = null;
  let clock: PlayClock | null = null;
  const timers = sceneTimers();
  let view: 'home' | 'aquarium' | 'prizes' | 'modes' | 'play' | 'end' = 'home';
  let timedPref = false;
  let current: ArcadeQ | null = null;
  let game: CabinetGame | null = null;
  let floor: Floor | null = null;
  const access = settingsFor(c.key).access;
  /** Plain big buttons instead of the toy games: a grown-up's switch, and part of "moving scenes off". */
  const plain = () => { const a = settingsFor(c.key).access; return !!a?.bigButtons || a?.scenes === false; };
  const s = shell(parent, { title: 'Learning Arcade', icon: A.PENNY, colour: '#5B3FA8', cls: `la${access?.bigText ? ' access-big' : ''}`, young, onClose: () => (view === 'home' ? leave() : home()) });
  const closeBtn = s.head.firstElementChild as HTMLElement;
  const setView = (v: typeof view) => { view = v; s.box.dataset.view = v; closeBtn.setAttribute('aria-label', v === 'home' ? 'Back to the classroom' : 'Back to the arcade'); queueMicrotask(() => void dress(s.box)); };

  // The top bar: the sign on the floor, the round's pips or clock while playing, and always the token jar
  const slot = h('div', { class: 'la-top' });
  const jar = h('div', { class: 'la-tokens', role: 'status' }, htmlEl(A.TOKEN), h('b', {}, '0'));
  s.head.insertBefore(slot, s.head.children[2]);
  s.head.append(jar);
  const showJar = (n = tokensOf(c)) => { jar.lastElementChild!.textContent = String(n); jar.setAttribute('aria-label', `${n} ${n === 1 ? 'token' : 'tokens'}`); };

  /** Everything belonging to the screen before stops. */
  const stopAll = () => { clock?.stop(); clock = null; timers.clear(); keys(null); game?.dispose(); game = null; floor = null; current = null; slot.replaceChildren(); };
  const leave = () => { if (closed) return; closed = true; stopAll(); timers.close(); window.removeEventListener('keydown', onEsc); s.close(); o.onClose({ ticket }); };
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
  function home(words?: string) {
    if (closed) return;
    stopAll(); setView('home');
    slot.append(h('div', { class: 'la-sign', html: A.SIGN }));
    showJar();
    const st = arcadeOf(c);
    const line = words ?? greeting({ young, played: Object.keys(st.scores).length > 0, tokens: tokensOf(c), r });
    floor = buildFloor({ child: c, young, cabinets: cabs, line, open: openCabinet, aquarium, prizes: openPrizes, after: (sec, fn) => { timers.after(sec, fn); } });
    s.main.replaceChildren(floor.el);
    s.setAgain(() => void speak(line));
    void speak(line);
    floor.focus();
    showStickers(s.box, c);
  }

  /** The fish he has caught. An empty tank tells him how to fill it. */
  function aquarium() {
    if (!caughtWords(c).length) { floor?.say('Your aquarium is empty. Play the pink one to catch some fish!'); return; }
    stopAll(); setView('aquarium');
    const line = 'Your aquarium! Tap a fish to hear its word.', back = button({ label: 'Arcade', icon: 'back', colour: 'blue', big: true, onClick: () => home() });
    back.setAttribute('data-act', 'home');
    s.main.replaceChildren(h('div', { class: 'la-aqua-view' }, bigTank(c), h('div', { class: 'la-aqua-foot' }, back)));
    s.setAgain(() => void speak(line));
    void speak(line);
    s.main.querySelector<HTMLElement>('.la-aqua-fish')?.focus({ preventScroll: true });
  }

  /** The Prize Counter, where tokens become something they choose. */
  function openPrizes() {
    stopAll(); setView('prizes'); showJar();
    const say = (line: string) => { s.setAgain(() => void speak(line)); void speak(line); };
    const counter = buildCounter({ child: c, young, cabinets: cabs, say, back: () => home(), paid: showJar, after: (sec, fn) => { timers.after(sec, fn); } });
    s.main.replaceChildren(counter.el);
    counter.focus();
    say(tokensOf(c) ? 'The Prize Counter! Pick the one you want.' : 'The Prize Counter! Play some games to fill your jar, then pick a prize.');
  }

  // ---------------------------------------------------------------- choosing how to play
  function openCabinet(cab: Cabinet) {
    if (closed) return;
    const st = arcadeOf(c);
    st.last = cab.id;
    if (cab.id === 'review') {
      if (!st.misses.length) { home('You emptied it! Nothing left to try again. Brilliant!'); return; }
      play(cab, 'practice', false, shuffled(st.misses, r).slice(0, roundOf('practice', young)), 'review');
      return;
    }
    if (young) { play(cab, 'practice', false); return; }
    stopAll(); setView('modes');
    const modes: Mode[] = ['warm', 'practice', 'challenge'];
    const timer = h('button', { class: 'la-timer', type: 'button', 'aria-pressed': String(timedPref) }, h('span', { class: 'la-timer-ic', html: A.WATCH }), h('span', { class: 'la-timer-words' }));
    const timerText = () => { timer.setAttribute('aria-pressed', String(timedPref)); timer.lastElementChild!.textContent = timedPref ? `Clock on: ${ROUND.timedSeconds} seconds` : 'Clock off'; };
    timerText();
    timer.addEventListener('click', () => { sfx('tap'); timedPref = !timedPref; timerText(); draw(); });
    const row = h('div', { class: 'la-modes' });
    const draw = () => row.replaceChildren(...modes.map((m) => {
      const timed = m === 'challenge' && timedPref;
      const sc = st.scores[scoreKey(cab.id, m, timed)];
      const b = h('button', { class: `la-mode ${m}`, type: 'button', 'data-mode': m },
        h('b', {}, MODE_NAMES[m].name),
        h('i', {}, timed ? `${ROUND.timedSeconds} seconds` : MODE_NAMES[m].about),
        smallStars(sc?.stars ?? 0),
        sc ? h('small', {}, timed ? `Best ${sc.best} in ${ROUND.timedSeconds} s` : `Best ${sc.best}`) : null);
      b.addEventListener('click', () => { sfx('tap'); play(cab, m, timed); });
      return b;
    }));
    draw();
    const line = `${cab.name}. Warm up, practise, or take the challenge. The clock is up to you.`;
    s.main.replaceChildren(h('div', { class: 'la-pick', style: `--cab:${cab.colour}` },
      h('div', { class: 'la-pick-top' }, cabPic(cab), h('div', {}, h('h2', {}, cab.name), penny(line))),
      row, timer));
    s.setAgain(() => void speak(line));
    void speak(line);
    (row.children[1] as HTMLElement | undefined)?.focus();
  }

  // ---------------------------------------------------------------- a round
  /** Fetches the cabinet's game first. If it has none, or it won't load or draw, the answers are plain big buttons. */
  function play(cab: Cabinet, mode: Mode, timed: boolean, fixed?: ArcadeQ[], kind: Kind = 'normal') {
    stopAll(); setView('play');
    const make = plain() ? undefined : GAMES[cab.id];
    if (!make) { round(cab, mode, timed, null, fixed, kind); return; }
    s.main.replaceChildren(h('div', { class: 'la-opening' }, cabPic(cab)));
    const mine = {}; opening = mine;
    const go = (g: CabinetGame | null) => { if (!closed && view === 'play' && opening === mine) round(cab, mode, timed, g, fixed, kind); else g?.dispose(); };
    make().then(go, (e) => { console.warn(`The ${cab.id} game did not load`, e); go(null); });
  }
  let opening: object | null = null;

  function round(cab: Cabinet, mode: Mode, timed: boolean, toyGame: CabinetGame | null, fixed: ArcadeQ[] | undefined, kind: Kind) {
    opening = null;
    const st = arcadeOf(c);
    const total = fixed ? fixed.length : roundOf(mode, young);
    // Ezra's first round of the day in a cabinet starts gently
    let gentle = 0;
    if (young && kind === 'normal' && mode === 'practice') {
      const warmed = (st.warmed ??= {}), day = dayKey();
      if (warmed[cab.id] !== day) { warmed[cab.id] = day; gentle = WARM_FIRST; }
    }
    const level = () => levelFor(progressFor(c.key), settingsFor(c.key), current?.subject ?? cab.subject);
    let k = 0, right = 0, answered = 0, streak = 0, tokens = 0, pushes = 0, told = false;
    const missed: ArcadeQ[] = [];
    const pips = timed ? null : h('div', { class: 'la-pips', 'aria-hidden': 'true' }, ...Array.from({ length: total }, () => h('i')));
    const clockEl = timed ? h('div', { class: 'la-clock', role: 'timer' }, h('i'), h('b', {}, String(ROUND.timedSeconds)), h('span', { class: 'la-clock-wait', 'aria-hidden': 'true' })) : null;
    const scoreEl = timed ? h('span', { class: 'la-score' }, '0') : null;
    slot.replaceChildren(...[h('b', { class: 'la-now' }, cab.name), pips, clockEl, scoreEl].filter((x): x is HTMLElement => !!x));

    // The field stays from question to question; the strip and the answers change
    const field = h('div', { class: 'la-field' }), side = h('div', { class: 'la-side' });
    const kit: Kit = { young, calm: isCalm(), timed, total: timed ? null : total, pictures: teaching(level(), young).pictures, waiting: () => st.misses.length, wait: (ms) => new Promise((ok) => { timers.after(ms / 1000, ok); }) };
    if (toyGame) {
      s.main.replaceChildren(h('div', { class: 'la-game', 'data-game': cab.id, style: `--cab:${cab.colour}` }, field, side));
      // A game that can't draw itself steps aside
      try { toyGame.mount(field, kit); game = toyGame; } catch (e) { console.warn(`The ${cab.id} game did not start`, e); toyGame.dispose(); }
    }

    let ended = false;
    const end = async () => {
      if (ended) return;
      ended = true; clock?.stop(); clock = null; keys(null);
      const sum: Round = { cab, mode, timed, kind, right, total: answered, missed, tokens };
      if (game) {
        field.querySelectorAll('.la-target').forEach((x) => x.remove());
        side.replaceChildren();
        const g = game;
        let skip!: () => void;
        const tapped = new Promise<void>((ok) => { skip = ok; });
        field.addEventListener('pointerdown', skip, { once: true });
        await Promise.race([g.end({ right, total: answered, stars: scoreStars(sum) }).catch(() => {}), kit.wait(3000), tapped]);
        if (closed || game !== g) return;
      }
      finish(sum);
    };
    if (timed) {
      const [bar, num] = [...clockEl!.children] as HTMLElement[];
      clock = playClock(ROUND.timedSeconds * 1000, {
        tick(left, waiting) {
          bar.style.width = `${(left / (ROUND.timedSeconds * 1000)) * 100}%`;
          num.textContent = String(Math.ceil(left / 1000));
          clockEl!.classList.toggle('waiting', waiting);
        },
        end: () => void end(),
      });
    }

    const next = () => {
      if (closed || view !== 'play' || ended) return;
      if (!timed && k >= total) { void end(); return; }
      // `raw` goes into Try Again; `q` is as gentle or as hard as this child needs just now
      const raw = withId(fixed ? fixed[k] : makeQ(cab.id, ctx()));
      let q = raw;
      if (young || timed) q = asChoices(q, r);
      if (mode === 'warm' || k < gentle) q = warmUp(q, r);
      else if (q.input === 'choice' && q.choices && !q.choiceVisuals) q = { ...q, choices: fitChoices(q.choices, q.answer, teaching(level(), young), r) };
      ask(q, raw);
    };

    const ask = (q: ArcadeQ, raw: ArcadeQ) => {
      current = q;
      const t0 = performance.now();
      let tries = 0, locked = false;
      const allowed = teaching(level(), young).earlyHint ? 1 : 2;
      const hear = () => {
        if (q.sound) return playSound(c, q.sound);
        if (q.hear) return sayWord(c, q.hear);
        return Promise.resolve();
      };
      const say = () => {
        const said = young || q.sound || q.hear ? speak(q.say).then(hear) : speak(q.ask ?? q.say);
        // Listening doesn't use up the clock
        if (timed) clock?.during(said); else void said;
      };
      const note = h('p', { class: 'dt-why la-note', role: 'status' });
      const done = (ok: boolean) => {
        locked = true;
        answered++;
        if (ok) right++;
        streak = ok ? streak + 1 : 0;
        if (scoreEl) scoreEl.textContent = String(right);
        pips?.children[k]?.classList.add(ok ? 'star' : 'was');
        const got = scoreAnswer(c, q, { activity: 'arcade', subject: q.subject, firstTry: ok, miss: !ok, secs: (performance.now() - t0) / 1000, young });
        if (got.ticket) { ticket = got.ticket; s.toast('You earned a train ticket!'); }
        if (ok && kind !== 'normal') clearMiss(st, raw);
        if (!ok) { missed.push(q); addMiss(st, raw); }
        // A word he caught swims in his aquarium
        if (ok && young && q.cabinet === 'words') { const tank = (st.aquarium ??= {}); tank[q.answer] = (tank[q.answer] ?? 0) + 1; }
        touchProgress(c.key);
        k++;
      };
      /** Tokens for a right answer hop into the jar. */
      const pay = (from: HTMLElement | undefined, bonus: number) => {
        const own = tokensFor({ ok: true, tries, streak, young }), n = own && own + bonus;
        if (!n) return;
        const was = jarFull(c), got = earnTokens(c, n);
        tokens += got;
        if (got) { showJar(); hop(from, got); }
        else if (was && !told) { told = true; s.toast(JAR_FULL); }
      };
      const wrongAgain = (given: string, el: HTMLElement | undefined, reveal: () => void) => {
        tries++; sfx('wobble');
        const over = timed || tries >= allowed;
        game?.miss(given, { el, willRetry: !over });
        const showIt = () => { reveal(); game?.reveal(q.answer); };
        if (timed) { done(false); showIt(); timers.after(1.1, next); return true; }
        if (over) { if (q.hint) note.textContent = q.hint; showIt(); return false; }
        if (q.clue) note.textContent = q.clue;
        return false;
      };
      const good = (el?: HTMLElement) => {
        sfx('coin');
        const first = tries === 0;
        if (!locked) done(first);
        // In Mixed Bag, each right answer also pushes something off the edge
        const bonus = cab.id === 'mixed' && tries <= 1 ? pushedOff(++pushes) : 0;
        pay(el, bonus);
        const story = game && !timed && mode === 'practice' ? game.after : undefined;
        if (!timed && !story) void speak(first ? ['Yes!', 'Brilliant!', 'Spot on!', 'Ding-ding!'][Math.floor(r() * 4)] : 'Got it!');
        if (!game) { timers.after(timed ? 0.35 : 0.7, next); return; }
        const g = game;
        keys(null);
        void Promise.race([g.right(q.answer, { firstTry: first, streak, el, golden: false, bonus }).catch((e) => console.warn(e)), kit.wait(timed ? 500 : 1200)]).then(async () => {
          const more = game === g && !closed ? story?.call(g, q.answer) : null;
          if (more) {
            // Long enough to hear, and a tap anywhere in the field moves on
            const tapped = new Promise<void>((ok) => field.addEventListener('pointerdown', () => ok(), { once: true }));
            await Promise.race([Promise.all([speak(more.say), kit.wait(1500)]), kit.wait(7000), tapped]);
          }
          if (game === g) timers.after(timed ? 0.05 : 0.15, next);
        });
      };

      // ------------------------------------------------ the answers: toys in the field, or big buttons
      const picks: HTMLElement[] = [];
      /** Makes a button for one of the choices. The same rules whether it is a toy or a plain button. */
      const choice = (ch: string, i: number, cls: string, ...inside: (Node | string)[]): HTMLElement => {
        const b = h('button', { class: cls, type: 'button', 'data-key': String(i + 1), 'data-right': String(ch === q.answer), 'aria-label': ch }, ...inside);
        b.addEventListener('click', () => {
          if (locked && !(ch === q.answer && !timed)) return;
          if (ch === q.answer) { if (b.classList.contains('good')) return; b.classList.add('good'); good(b); return; }
          b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake', 'bad'); b.setAttribute('disabled', '');
          wrongAgain(ch, b, () => picks.find((x) => x.getAttribute('data-right') === 'true')?.classList.add('glow'));
        });
        picks[i] = b;
        return b;
      };
      const plainChoices = () => {
        const all = q.choices!.map((ch, i) => {
          const pic = q.choiceVisuals?.[i];
          return choice(ch, i, `la-choice ${pic ? 'pic' : ''} ${q.choices!.some((x) => x.length > 8) ? 'long' : ''}`, pic ? h('span', { html: visualSvg(pic) }) : ch);
        });
        return h('div', { class: `la-choices n${all.length} ${q.choiceVisuals ? 'pics' : ''}` }, ...all);
      };
      const pad = () => {
        let entry = '';
        const shown = h('div', { class: 'la-entry', 'aria-live': 'polite' }, '');
        const show = () => { shown.textContent = entry || ' '; };
        const press = (d: string) => {
          if (locked) return;
          if (d === 'del') entry = entry.slice(0, -1);
          else if (d === 'ok') {
            if (!entry) return;
            if (entry === q.answer) { shown.classList.add('good'); good(shown); return; }
            shown.classList.remove('shake'); void shown.offsetWidth; shown.classList.add('shake');
            const given = entry;
            entry = '';
            const out = wrongAgain(given, undefined, () => { entry = q.answer; shown.classList.add('glow'); });
            show();
            // After the hint in an untimed round, the answer is shown and the round moves on
            if (!timed && tries >= allowed && !out) { if (!locked) done(false); timers.after(2.2, next); }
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
        show();
        keys((e) => {
          if (/^[0-9]$/.test(e.key)) press(e.key);
          else if (e.key === 'Backspace') { e.preventDefault(); press('del'); }
          else if (e.key === 'Enter') { e.preventDefault(); press('ok'); }
        });
        requestAnimationFrame(() => (keysEls[0] as HTMLElement).focus({ preventScroll: true }));
        return h('div', { class: 'la-padwrap' }, shown, h('div', { class: 'la-pad' }, ...keysEls));
      };

      field.querySelectorAll('.la-target').forEach((x) => x.remove());
      const targets: Target[] | null = game ? game.present(q, k) : null;
      const isChoice = q.input === 'choice' && !!q.choices;
      const hearB = q.sound || q.hear ? h('div', { class: 'la-hear' }, button({ icon: 'soundOn', aria: 'Hear it again', colour: 'orange', big: true, onClick: () => void hear() })) : null;
      const top: (HTMLElement | null)[] = [
        !young && q.ask ? h('p', { class: 'la-ask' }, q.ask) : null,
        q.visual && !game?.shows?.(q) ? h('div', { class: 'la-visual', html: visualSvg(q.visual) }) : null,
        q.text ? h('div', { class: 'la-text' }, q.text) : null,
        hearB,
      ];
      const answers = !isChoice ? pad() : targets ? null : plainChoices();
      if (game) {
        const box = field.parentElement!;
        box.classList.toggle('padq', !isChoice);
        box.classList.toggle('under', isChoice && !targets);
        if (isChoice && targets) for (const [i, ch] of q.choices!.entries()) {
          const t = targets.find((x) => x.value === ch)!, b = choice(ch, i, 'la-target');
          b.style.left = `${t.slot.x * 100}%`; b.style.top = `${t.slot.y * 100}%`; b.style.width = `${t.slot.w * 100}%`; b.style.height = `${t.slot.h * 100}%`;
          // What moves by itself holds still under a finger
          b.addEventListener('pointerdown', () => b.setAttribute('data-hold', ''));
          for (const e of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(e, () => b.removeAttribute('data-hold'));
          t.paint(b);
          field.append(b);
        }
        side.replaceChildren(h('div', { class: 'la-qstrip' }, h('span', { class: 'la-strip-penny', html: A.PENNY }), ...top, note), ...(answers ? [answers] : []));
      } else {
        s.main.replaceChildren(h('div', { class: `la-step ${isChoice ? '' : 'padq'} ${q.choiceVisuals ? 'pics' : ''}` }, h('div', { class: 'la-qbox' }, ...top, note), answers));
      }
      void dress(s.main);
      if (isChoice) {
        keys((e) => { if (/^[1-9]$/.test(e.key)) picks[Number(e.key) - 1]?.click(); });
        requestAnimationFrame(() => picks[0]?.focus({ preventScroll: true }));
      }
      s.setAgain(say);
      if (young || !timed || q.sound || q.hear) say();
    };
    next();
  }

  const scoreStars = (x: Round) => {
    // What the end card will say, without writing it down yet
    const scores = structuredClone(arcadeOf(c).scores);
    return scoreRound(scores, scoreKey(x.cab.id, x.mode, x.timed), x.right, x.total, young).stars;
  };

  /** Tokens hop from the answer up into the jar. */
  function hop(from: HTMLElement | undefined, n: number) {
    sfx('ding');
    jar.classList.remove('bump'); void jar.offsetWidth; jar.classList.add('bump');
    if (!from || isCalm() || !from.animate) return;
    const box = s.box.getBoundingClientRect(), a = from.getBoundingClientRect(), b = jar.getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const t = h('span', { class: 'la-fly', 'aria-hidden': 'true', html: A.TOKEN });
      t.style.left = `${a.left - box.left + a.width / 2}px`; t.style.top = `${a.top - box.top + a.height / 2}px`;
      s.box.append(t);
      void dress(t);
      t.animate([{ transform: 'translate(-50%,-50%) scale(.6)' }, { transform: `translate(calc(-50% + ${(b.left - a.left) / 2}px), calc(-50% - 60px)) scale(1.2)`, offset: 0.4 }, { transform: `translate(calc(-50% + ${b.left + b.width / 4 - a.left - a.width / 2}px), calc(-50% + ${b.top + b.height / 2 - a.top - a.height / 2}px)) scale(.6)` }], { duration: 560, delay: i * 110, easing: 'ease-in', fill: 'both' }).onfinish = () => t.remove();
      setTimeout(() => t.remove(), 1200);
    }
  }

  // ---------------------------------------------------------------- the end of a round
  function finish(x: Round) {
    const { cab, mode, timed, kind, right, total, missed } = x;
    stopAll(); setView('end');
    slot.append(h('div', { class: 'la-sign', html: A.SIGN }));
    const st = arcadeOf(c);
    const before = plaqueFor(cabinetPlays(st.scores, cab.id));
    const res = kind === 'normal' ? scoreRound(st.scores, scoreKey(cab.id, mode, timed), right, total, young) : null;
    const plaque = plaqueFor(cabinetPlays(st.scores, cab.id));
    touchProgress(c.key);
    const tk = creditRound(c, total);
    if (tk) ticket = tk;
    const acc = total ? Math.round((right / total) * 100) : 0;
    const big = young && kind === 'normal' && (st.scores[scoreKey(cab.id, 'practice', false)]?.plays ?? 0) >= BIG_AFTER && mode === 'practice';
    const emptied = kind !== 'normal' && !st.misses.length;
    if (emptied) {
      const extra = emptiedBonus(c);
      x.tokens += extra;
      if (extra) showJar();
      award(c, 'arcade:claw', { art: A.CLAW_CLEANER, kind: 'special' });
    }
    const words = res
      ? endLine({ right, total, isBest: res.isBest, first: res.first, change: res.change, young })
      : emptied ? 'You emptied it! Nothing left to try again!' : right === total ? (young ? 'You got them all this time!' : 'All of them right this time. They are learnt!') : 'Good practice! The tricky ones will come back.';
    const said = [words];
    if (plaque && plaque !== before) said.push(`Your ${cab.name} has a ${plaque} plaque now! You've played it ${cabinetPlays(st.scores, cab.id)} times!`);
    if (big) said.push('Want a big round? Tap the star!');
    const line = said.join(' ');
    const headline = timed ? `${right} right in ${ROUND.timedSeconds} seconds` : young ? `${right} right first time!` : `${right} of ${total} right first time`;
    const dots = timed || !young ? null : h('div', { class: 'la-dots', 'aria-hidden': 'true' }, ...Array.from({ length: total }, (_, i) => h('i', { class: i < right ? 'on' : '' })));
    const stats = young ? null : h('div', { class: 'la-stats' },
      h('span', {}, h('b', {}, `${acc}%`), ' accuracy'),
      res ? h('span', {}, h('b', {}, String(res.best)), ' your best') : null,
      res && res.change !== null ? h('span', {}, h('b', {}, res.change > 0 ? `+${res.change}` : res.change === 0 ? '=' : '·'), ' since last time') : null);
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
    const act = (name: string, b: HTMLElement) => { b.setAttribute('data-act', name); return b; };
    const backB = act('home', button({ icon: 'back', label: 'Arcade', colour: 'blue', big: true, onClick: () => home() }));
    const againB = act('again', button({ icon: 'play', label: 'Again', colour: 'green', big: true, onClick: () => (kind === 'normal' ? play(cab, mode, timed) : openCabinet(cabs.find((y) => y.id === 'review')!)) }));
    const retryB = missed.length ? act('retry', button({ icon: 'again', label: young ? 'Try these' : 'Practise these', colour: 'pink', big: true, onClick: () => play(cab, 'practice', false, [...missed], 'retry') })) : null;
    const bigB = big ? act('big', button({ icon: 'star', label: 'Big round!', colour: 'orange', big: true, onClick: () => play(cab, 'challenge', false) })) : null;
    bigB?.classList.add('la-big');
    const won = h('p', { class: 'la-won', 'aria-label': `${x.tokens} tokens` }, htmlEl(A.JAR), h('b', {}, `+${x.tokens}`), young ? null : x.tokens === 1 ? ' token' : ' tokens');
    s.main.replaceChildren(h('div', { class: `hw-end la-end ${review ? 'has-review' : ''}`, 'data-hold-stickers': '' },
      h('div', { class: 'la-end-top' },
        res?.isBest ? h('span', { class: 'la-rosette', html: A.ROSETTE }) : h('span', { class: 'la-guide-pic', html: A.PENNY }),
        h('div', { class: 'la-end-words' }, res ? starRow(res.stars) : null, h('p', { class: 'la-headline' }, headline), dots, won, h('p', { class: 'la-line' }, words), stats)),
      review,
      h('div', { class: 'row' }, backB, retryB, againB, bigB)));
    countUp(won.querySelector('b')!, x.tokens);
    fanfare('part');
    if (res?.isBest || emptied || (total && right === total)) confettiBurst(s.box, { amount: 40 });
    if (plaque === 'gold' && before !== 'gold') award(c, `arcade:plaque:${cab.id}`, { art: A.plaqueArt('gold', cab.screen), kind: 'special' });
    s.setAgain(() => void speak(line));
    void speak(`${headline} ${line}`.replace(/([^!?.]) /, (m, a: string) => (headline.endsWith(a) ? `${a}. ` : m)));
    (retryB ?? againB).focus();
  }

  /** The tokens drop into the jar one by one. A tap anywhere, or calm mode, shows them all at once. */
  function countUp(el: HTMLElement, n: number) {
    if (n < 2 || isCalm()) return;
    let at = 0, stop = () => {};
    const all = () => { stop(); el.textContent = `+${n}`; s.main.removeEventListener('pointerdown', all); };
    el.textContent = '+0';
    stop = timers.every(Math.min(0.12, 1.4 / n), () => { at++; el.textContent = `+${at}`; if (at >= n) all(); });
    s.main.addEventListener('pointerdown', all);
  }

  if (location.search.includes('test')) {
    (window as any).__arcade = {
      view: () => view, home: () => home(), current: () => (current ? { answer: current.answer, input: current.input, cabinet: current.cabinet, factKey: current.factKey } : null),
      focus: () => ctx().focus,
      game: () => game?.id ?? null,
      tokens: () => tokensOf(c),
      addTokens: (n: number) => { earnTokens(c, n); showJar(); },
      state: () => JSON.parse(JSON.stringify(arcadeOf(c))),
      reset: () => { delete progressFor(c.key).arcade; touchProgress(c.key); },
    };
  }

  // Saved questions as they should be, and tokens for someone who played before there were any
  const saved = arcadeOf(c);
  saved.misses = tidyMisses(saved.misses);
  const found = findTokens(c);
  home(found ? `Ding-ding! I found ${found} tokens for you! They're in your jar.` : undefined);
  return leave;
}
