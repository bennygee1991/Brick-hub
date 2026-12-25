/**
 * One round at a table: a few questions with big answer buttons or a number
 * pad (or letter keys for spellings), friendly feedback, and a card at the end.
 * Every answer counts towards today's goal and the train ticket.
 */
import { dueFacts } from './workshop/facts';
import { sfx } from '../core/audio';
import { isCalm } from '../core/calm';
import { sceneTimers } from '../core/timers';
import { checkTicket, progressFor, settingsFor, today, touchProgress, type Child, type Ticket } from '../family/family';
import { button, h, htmlEl, iconEl } from '../ui/dom';
import { ACTIVITIES, type ActivityId } from './activities';
import { currentStage, mastered, pickSkill } from './adaptive';
import { ROCKET, YEAR3, spellingQ, tablesQ, type Question, type Rng } from './questions';
import { DEFAULT_LEVEL, SUBJECT_OF, fitChoices, levelFor, teaching } from './learning';
import { confettiBurst, fanfare, streakSparkle } from './celebrate';
import { FINALE_MS, seatSkin, SKINS, type SkinId } from './skins/skin';
import { scoreAnswer } from './scoring';
import { hush, speak } from './speech';
import { speedStars, starRow, starsFor } from './stars';
import { visualSvg } from './visuals';

export interface RoundSummary { right: number; wrong: number; ticket: Ticket | null; best?: number; newBest?: boolean; total?: number; early?: boolean; /** They tapped Again: whoever opened the round opens it once more. */ again?: boolean }

export interface RoundOpts {
  child: Child;
  activity: ActivityId;
  rng?: Rng;
  /** Times Tables area: the tables the child picked (Practise and Speed run). */
  tables?: number[];
  onClose(summary: RoundSummary): void;
  /** Number Rocket missions: where the questions come from, instead of the activity's own. */
  source?: RoundSource;
}

/** A story told over a round, in steps (Maths Quest's Quests). It shows and remembers; the round asks, checks and scores. */
export interface StoryBoard {
  mount(main: HTMLElement): void;
  question(index: number): void;
  /** `told`: the answer had to be shown. */
  done(index: number, firstTry: boolean, told: boolean): void;
}

export interface RoundSource {
  /** Every question is one step of a story, so the round is never made longer or shorter. */
  story?: StoryBoard;
  name: string;
  colour: string;
  icon: string;
  /** Questions in the round (before the level's scaling). */
  total: number;
  next(index: number, rng: Rng): Question;
  /** "Together": clues straight away and every picture, whatever the level. */
  guided?: boolean;
  /** Said at the start. */
  intro?: string;
  /** A little scene that plays along with the answers. */
  skin?: SkinId;
  /** A picture of the place this round is at, for the scene. */
  art?: string;
  /** Which place that is: a machine, for the conveyor. */
  place?: string;
  /** Extra class for the round's look (e.g. Number Rocket's space). */
  cls?: string;
}

const SPEED_SECONDS = 60;
/** Right answers in a row climb a little tune (semitones), and stay at the top. */
export const STREAK_NOTES = [0, 2, 4, 7, 9];
const STAGE_NAMES = ['', 'Launch Pad', 'Lift-off', 'Orbit', 'the Moon', 'Mars', 'Jupiter', 'Saturn', 'Deep Space'];

/** Spelling words with the fewest right answers first, then a few at random. */
function spellingPlan(c: Child): { word: string; test: boolean }[] {
  const s = settingsFor(c.key);
  const p = progressFor(c.key);
  const words = [...s.spellings].sort((a, b) => (p.words[a.toLowerCase()]?.right ?? 0) - (p.words[b.toLowerCase()]?.right ?? 0));
  return words.slice(0, 8).map((w) => ({ word: w, test: (p.words[w.toLowerCase()]?.right ?? 0) >= 2 }));
}

/** The question written above the picture: in the maths areas always (unless the sum on screen already says it all), elsewhere for readers only. */
export function writtenFor(q: Question, writeAll: boolean, young: boolean): string {
  if (q.input === 'letters') return '';
  const plainReading = q.text !== '' && /^What is /.test(q.say);
  if (writeAll) return q.ask ?? (plainReading ? '' : q.say);
  return young ? '' : q.ask ?? (q.text === '' ? q.say : '');
}

export function openRound(parent: HTMLElement, opts: RoundOpts): () => void {
  // Reception and Year 1 are never timed: whoever asks for a speed run gets the same tables with no clock
  const o: RoundOpts = opts.activity === 'speed' && ['R', '1'].includes(opts.child.yearGroup) ? { ...opts, activity: 'tables' } : opts;
  const rng = o.rng ?? Math.random;
  const act = o.source ? { name: o.source.name, colour: o.source.colour, icon: o.source.icon } : ACTIVITIES[o.activity];
  const c = o.child;
  const young = c.yearGroup === 'R' || c.yearGroup === '1';
  const set = settingsFor(c.key);
  /** Always the live copy (a sync can swap it for a joined one mid-round). */
  const P = () => progressFor(c.key);
  const isSpeed = o.activity === 'speed';
  const spellings = o.activity === 'spell' ? spellingPlan(c) : [];
  // The child's level in this subject shapes the teaching (Develop = as before levels)
  const subject = SUBJECT_OF[o.activity];
  const levelTeach = teaching(subject ? levelFor(P(), set, subject) : DEFAULT_LEVEL, young);
  const teach = o.source?.guided ? { ...levelTeach, earlyHint: true, pictures: true, typeAnswers: false, tries: Math.max(2, levelTeach.tries) } : levelTeach;
  const readAloud = !!set.access?.readAloud;
  /** Number Rocket, the Times Tables workshop and other maths: every spoken question is written too. */
  const writeAll = !!o.source || ['rocket', 'tables', 'maths3', 'speed'].includes(o.activity);
  const base = o.activity === 'tables' ? 10 : o.activity === 'rocket' && currentStage(P(), ROCKET, set.maxStage) <= 2 ? 6 : 8;
  const total = o.source?.story ? o.source.total : o.source ? Math.max(3, Math.round(o.source.total * teach.roundScale)) : o.activity === 'spell' ? spellings.length : isSpeed ? 0 : Math.max(4, Math.round(base * teach.roundScale));
  const picked = o.tables?.length ? o.tables : set.schoolTables.length ? set.schoolTables : [2, 5, 10];
  const speedBoard = `speed:${[...picked].sort((a, b) => a - b).join('-')}`;
  const stageAtStart = currentStage(P(), ROCKET, set.maxStage);

  /** Right first time in a row. */
  let streak = 0;
  let right = 0, wrong = 0, index = 0, tries = 0, shownAt = 0, ticket: Ticket | null = null;
  let q: Question | null = null;
  let typed = '';
  let locked = false;
  let speedEnd = 0, speedTimer = 0;
  let spellPhase: 'look' | 'write' = 'look';
  let closed = false;
  /** Everything this round has planned stops with it. */
  const timers = sceneTimers();

  // ---------------------------------------------------------------- layout
  const box = h('div', { class: `hw-round ${young ? 'young' : ''} ${set.access?.bigText ? 'access-big' : ''} ${set.access?.calm ? 'calm' : ''} ${o.source?.cls ?? ''}`, role: 'dialog', 'aria-label': act.name, style: `--act:${act.colour}` });
  const close = button({ icon: 'cross', aria: 'Back to the classroom', colour: 'white', round: true, onClick: () => finish(true) });
  const pips = h('div', { class: 'hw-pips', 'aria-hidden': 'true' });
  const clock = h('div', { class: 'hw-speed-clock', role: 'timer' });
  const again = button({ icon: 'soundOn', aria: 'Say it again', colour: 'white', round: true, onClick: () => q && speak(q.say) });
  const head = h('div', { class: 'hw-head' }, close, h('div', { class: 'hw-title' }, htmlEl(act.icon), h('b', {}, act.name)), isSpeed ? clock : pips, again);
  const picture = h('div', { class: 'hw-picture' });
  const text = h('div', { class: 'hw-text', 'aria-live': 'polite' });
  const help = h('div', { class: 'hw-help' });
  /** The question written out, for children who read. */
  const asked = h('div', { class: 'hw-asked' });
  const ask = h('div', { class: 'hw-ask' }, asked, picture, text, help);
  const pad = h('div', { class: 'hw-answer' });
  const main = h('div', { class: 'hw-main' }, ask, pad);
  // The scene above the question, unless a grown-up has turned scenes off
  const strip = h('div', { class: 'hw-skin', 'aria-hidden': 'true' });
  // Rounds with no source of their own: the long counting journey fuels the rocket, and fact practice runs the conveyor
  const skinId = o.source ? o.source.skin : o.activity === 'rocket' ? 'launch' : o.activity === 'tables' || isSpeed ? 'conveyor' : undefined;
  const useSkin = skinId && set.access?.scenes !== false ? SKINS[skinId] : undefined;
  if (useSkin) { main.classList.add('has-skin'); main.prepend(strip); }
  const skin = useSkin ? seatSkin(useSkin, strip, { young, total, calm: isCalm(), child: c, art: o.source?.art, place: o.source?.place, story: !!o.source?.story }) : null;
  const story = o.source?.story;
  story?.mount(main);
  let gone = false;
  box.append(head, main);
  parent.append(box);
  for (let i = 0; i < total; i++) pips.append(h('i'));

  const rocketQ = () => pickSkill(P(), ROCKET, rng, { maxStage: set.maxStage }).gen(rng);
  const nextQuestion = (): Question => {
    if (o.source) return o.source.next(index, rng);
    if (o.activity === 'rocket') return rocketQ();
    if (o.activity === 'maths3') return pickSkill(P(), YEAR3, rng).gen(rng);
    if (o.activity === 'spell') return spellingQ(spellings[index].word);
    // Times tables (multiplication only): tables not yet known come up more often, and missed facts come back
    const learning = picked.filter((t) => !mastered(P(), `tt-${t}`));
    const use = learning.length && rng() < 0.7 ? learning : picked;
    const focus = dueFacts(P());
    return tablesQ(rng, use, { upTo: set.upTo12 ? 12 : 10, pictures: young && !isSpeed, missing: !young, focus });
  };

  // ---------------------------------------------------------------- show a question
  function show() {
    if (closed) return;
    locked = false; tries = 0; typed = '';
    q = fitQuestion(nextQuestion());
    shownAt = performance.now();
    skin?.question(index, q);
    story?.question(index);
    picture.replaceChildren();
    // The mission's opening words (e.g. "Let's do these together...") stay written under the first question
    help.textContent = index === 0 && o.source?.intro ? o.source.intro : '';
    help.classList.toggle('intro', index === 0 && !!o.source?.intro);
    // The question is written down as well as said, so the maths areas work with the sound off
    // (a plain "What is 3 add 4?" over "3 + 4" isn't repeated). Elsewhere only readers see it written.
    const written = writtenFor(q, writeAll, young);
    asked.textContent = written;
    asked.hidden = !written;
    text.classList.remove('shown-answer');
    box.classList.remove('right', 'wrong');
    [...pips.children].forEach((p, i) => p.classList.toggle('now', i === index));
    if (q.input === 'letters') return showSpelling();
    // A helper picture goes at the higher levels; a picture that IS the question stays
    if (q.visual && (teach.pictures || q.text === '')) {
      const pic = htmlEl(visualSvg(q.visual));
      picture.append(pic);
      if (q.visual.kind === 'dots' && q.visual.flash) timers.after(1.5, () => pic.classList.add('hidden-dots'));
    }
    if (q.mark !== undefined && q.text[q.mark]) {
      // Place value: the digit the question is about stands out
      text.replaceChildren(q.text.slice(0, q.mark), h('span', { class: 'hw-mark' }, q.text[q.mark]), q.text.slice(q.mark + 1));
    } else text.textContent = q.text;
    text.classList.toggle('long', q.text.length > 14);
    if (young || readAloud || q.text === '' || q.text.length > 18) speak(q.say);
    else if (index === 0 && !isSpeed) speak(q.say);
    if (q.input === 'choice') showChoices(q);
    else showPad();
  }

  /** Shapes a question to the level: fewer or more choices, or typing a number answer. */
  function fitQuestion(qq: Question): Question {
    if (qq.input !== 'choice' || !qq.choices) return qq;
    if (qq.choiceVisuals) {
      // Picture answers: trim to the level's number of choices, keeping each picture with its answer
      const keep = fitChoices(qq.choices, qq.answer, { ...teach, minChoices: 0 }, rng);
      return { ...qq, choices: keep, choiceVisuals: keep.map((c) => qq.choiceVisuals![qq.choices!.indexOf(c)]) };
    }
    if (teach.typeAnswers && /^\d+$/.test(qq.answer)) return { ...qq, input: 'pad', choices: undefined };
    return { ...qq, choices: fitChoices(qq.choices, qq.answer, teach, rng) };
  }

  function showChoices(qq: Question) {
    const pics = qq.choiceVisuals;
    const wide = pics && pics.some((v) => v.kind === 'tenframe' || (v.kind === 'thing' && v.item === 'snake') || (v.kind === 'coins' && v.pence.length > 1));
    const row = h('div', { class: `hw-choices n${qq.choices!.length}${pics ? ' pics' : ''}${wide ? ' wide' : ''}` });
    qq.choices!.forEach((ch, i) => {
      const b = pics
        ? h('button', { class: 'hw-choice pic', type: 'button', 'data-key': String(i + 1), 'aria-label': ch }, htmlEl(visualSvg(pics[i])))
        : h('button', { class: 'hw-choice', type: 'button', 'data-key': String(i + 1) }, ch);
      b.addEventListener('click', () => { if (!locked && !b.disabled) answer(ch, b); });
      row.append(b);
    });
    pad.replaceChildren(row);
  }

  const display = h('div', { class: 'hw-typed', 'aria-live': 'polite' });
  function showPad() {
    display.textContent = '';
    display.classList.remove('good');
    const grid = h('div', { class: 'hw-pad' });
    for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok']) {
      const b = h('button', { class: `hw-key ${k === 'ok' ? 'ok' : k === 'del' ? 'del' : ''}`, type: 'button', 'aria-label': k === 'del' ? 'Rub out' : k === 'ok' ? 'Check' : k }, k === 'del' ? iconEl('back') : k === 'ok' ? iconEl('tick') : k);
      b.addEventListener('click', () => key(k));
      grid.append(b);
    }
    pad.replaceChildren(display, grid);
  }

  function key(k: string) {
    if (locked || !q) return;
    if (q.input === 'letters') return letterKey(k);
    if (q.input !== 'pad') return;
    if (k === 'del') typed = typed.slice(0, -1);
    else if (k === 'ok') { if (typed) answer(typed); return; }
    else if (/^\d$/.test(k) && typed.length < 5) typed += k;
    sfx('tap');
    display.textContent = typed;
  }

  // ---------------------------------------------------------------- spellings (Look, Say, Cover, Write, Check)
  const slots = h('div', { class: 'hw-slots' });
  function showSpelling() {
    const plan = spellings[index];
    spellPhase = plan.test ? 'write' : 'look';
    text.textContent = plan.test ? '' : q!.answer;
    text.classList.toggle('long', q!.answer.length > 10);
    if (plan.test) { help.textContent = 'Listen, then spell it'; speak(`Spell ${q!.answer}`); showLetters(); return; }
    help.textContent = 'Look at it. Say it. Then cover it up!';
    speak(`Look at the word. ${q!.answer}. Say it.`);
    const cover = h('button', { class: 'btn pink big hw-cover', type: 'button' }, iconEl('book'), 'Cover it');
    cover.addEventListener('click', () => { sfx('whoosh'); spellPhase = 'write'; text.textContent = ''; help.textContent = 'Now write it'; speak(q!.answer); showLetters(); });
    pad.replaceChildren(cover);
    cover.focus({ preventScroll: true });
  }

  function showLetters() {
    typed = '';
    drawSlots();
    const word = q!.answer;
    const extra = [...new Set(word.toLowerCase().replace(/[a-z]/g, '').split(''))].filter(Boolean);
    const rows = ['abcdefghi', 'jklmnopqr', 'stuvwxyz'];
    const kb = h('div', { class: 'hw-letters' });
    for (const row of rows) {
      const r = h('div', { class: 'hw-letter-row' });
      for (const ch of row) { const b = h('button', { class: 'hw-letter', type: 'button' }, ch); b.addEventListener('click', () => key(ch)); r.append(b); }
      kb.append(r);
    }
    const last = h('div', { class: 'hw-letter-row' });
    for (const ch of extra) { const b = h('button', { class: 'hw-letter', type: 'button', 'aria-label': ch === ' ' ? 'Space' : ch }, ch === ' ' ? '␣' : ch); b.addEventListener('click', () => key(ch)); last.append(b); }
    const del = h('button', { class: 'hw-letter wide del', type: 'button', 'aria-label': 'Rub out' }, iconEl('back'));
    del.addEventListener('click', () => key('del'));
    const ok = h('button', { class: 'hw-letter wide ok', type: 'button', 'aria-label': 'Check' }, iconEl('tick'));
    ok.addEventListener('click', () => key('ok'));
    last.append(del, ok);
    kb.append(last);
    pad.replaceChildren(slots, kb);
  }

  function drawSlots(marks?: boolean[]) {
    const word = q!.answer;
    slots.replaceChildren();
    const n = Math.max(word.length, typed.length);
    for (let i = 0; i < n; i++) {
      const s = h('span', { class: `hw-slot ${marks ? (marks[i] ? 'good' : 'bad') : ''}` }, typed[i] ?? '');
      slots.append(s);
    }
  }

  function letterKey(k: string) {
    if (spellPhase !== 'write') return;
    if (k === 'del') typed = typed.slice(0, -1);
    else if (k === 'ok') { if (typed) answer(typed); return; }
    else if (k.length === 1 && typed.length < 30) typed += k;
    sfx('tap');
    drawSlots();
  }

  // ---------------------------------------------------------------- answers
  function answer(given: string, choiceBtn?: HTMLElement) {
    if (!q || locked) return;
    const secs = (performance.now() - shownAt) / 1000;
    const ok = q.input === 'letters' ? given.trim().toLowerCase() === q.answer.toLowerCase() : given.trim() === q.answer;
    if (ok) {
      locked = true;
      if (tries === 0) sfx('streak', STREAK_NOTES[Math.min(streak, STREAK_NOTES.length - 1)]); else sfx('coin');
      box.classList.add('right');
      if (tries === 0) right++; else wrong++;
      if (q.input === 'letters') { drawSlots(q.answer.split('').map(() => true)); bumpWord(q.answer, tries === 0); }
      else if (choiceBtn) choiceBtn.classList.add('good');
      else display.classList.add('good');
      streak = tries === 0 ? streak + 1 : 0;
      streakSparkle(choiceBtn ?? (q.input === 'letters' ? slots : display), streak);
      const wait = (skin?.right(index, tries === 0, streak) ?? 0) / 1000;
      learnt(tries === 0, secs);
      story?.done(index, tries === 0, false);
      const pip = pips.children[index];
      pip?.classList.add(tries === 0 ? 'star' : 'done');
      if (!young && !isSpeed) speak(pick(['Brilliant!', 'Yes!', 'Spot on!', 'Great!']));
      else if (young) speak(pick(['Yes! Well done!', 'Brilliant!', 'You got it!']));
      const cancel = timers.after(Math.max(isSpeed ? 0.35 : 0.9, wait), advance);
      if (wait > 0.9) tapOn(() => { cancel(); advance(); });
      return;
    }
    tries++;
    streak = 0;
    sfx('wobble');
    box.classList.remove('wrong'); void box.offsetWidth; box.classList.add('wrong');
    if (choiceBtn) { choiceBtn.setAttribute('disabled', ''); choiceBtn.classList.add('bad'); }
    if (isSpeed) { wrong++; learnt(false, secs, true); timers.after(0.25, advance); locked = true; return; }
    const choicesLeft = q.input === 'choice' ? q.choices!.length - tries : Infinity;
    if (tries < teach.tries && choicesLeft >= 2 && !(q.input === 'choice' && q.choices!.length <= 2)) {
      skin?.miss(index, true);
      const clue = teach.earlyHint && q.clue ? q.clue : '';
      speak(`${young ? 'Nearly! Have another go.' : 'Not quite. Try again!'}${clue ? ` ${clue}.` : ''}`);
      help.textContent = clue || 'Try again';
      typed = '';
      if (q.input === 'pad') display.textContent = '';
      if (q.input === 'letters') { drawSlots(markLetters(given, q.answer)); timers.after(1.4, () => { if (!locked) { typed = ''; drawSlots(); } }); }
      return;
    }
    // Second miss: show the answer, kindly, and move on
    locked = true;
    wrong++;
    skin?.miss(index, false);
    learnt(false, secs, true);
    story?.done(index, false, true);
    if (q.input === 'letters') bumpWord(q.answer, false);
    P().tricky = [...P().tricky, { q: q.text || q.say, day: new Date().toISOString().slice(0, 10) }].slice(-20);
    if (q.choiceVisuals) {
      // Picture answers: show the right picture, big
      const k = q.choices!.indexOf(q.answer);
      picture.replaceChildren(htmlEl(visualSvg(q.choiceVisuals[k])));
      text.textContent = '';
    } else text.textContent = q.input === 'letters' ? q.answer : q.text ? `${q.text.replace('?', q.answer)}${q.text.includes('?') ? '' : ` = ${q.answer}`}` : q.answer;
    text.classList.add('shown-answer');
    help.textContent = q.hint ?? '';
    speak(`The answer is ${q.answer}.${q.hint ? ` ${q.hint}.` : ''}`);
    pips.children[index]?.classList.add('done');
    const next = button({ icon: 'play', label: 'Next', colour: 'green', big: true, onClick: advance });
    pad.replaceChildren(next);
    next.focus();
  }

  /**
   * The scene is having a silly moment: a tap moves on. Whole taps only (not the finger going down), so the same
   * tap can't also land on the next question's answers. A second tap on the answer just given doesn't count.
   */
  function tapOn(go: () => void) {
    const at = index;
    timers.after(0.6, () => box.addEventListener('click', () => { if (!closed && index === at) go(); }, { once: true }));
  }

  const pick = (xs: string[]) => xs[Math.floor(rng() * xs.length)];
  const markLetters = (given: string, word: string) => given.split('').map((ch, i) => ch.toLowerCase() === word[i]?.toLowerCase());
  function bumpWord(word: string, ok: boolean) {
    const w = (P().words[word.toLowerCase()] ??= { right: 0, wrong: 0 });
    if (ok) w.right++; else w.wrong++;
  }

  function learnt(firstTry: boolean, secs: number, miss = false) {
    if (!q) return;
    const got = scoreAnswer(c, q, { activity: o.activity, firstTry, miss, secs, young });
    if (got.mastered) {
      const now = currentStage(P(), ROCKET, set.maxStage);
      if (o.activity === 'rocket' && now > stageAtStart) toastIn(`Blast off to ${STAGE_NAMES[now]}!`);
    }
    if (got.ticket) { ticket = got.ticket; toastIn('You earned a train ticket!'); sfx('cheer'); }
  }

  function toastIn(msg: string, ms = 2600) {
    const t = h('div', { class: 'hw-toast', role: 'status' }, iconEl('star'), msg);
    box.append(t);
    setTimeout(() => t.remove(), ms);
  }

  function advance() {
    if (closed) return;
    index++;
    if (isSpeed) { if (performance.now() < speedEnd) show(); return; }
    if (index >= total) return finish(false);
    show();
  }

  // ---------------------------------------------------------------- the end
  function finish(early: boolean) {
    if (closed) return;
    closed = true;
    timers.close();
    clearInterval(speedTimer);
    window.removeEventListener('keydown', onKey);
    hush();
    if (!early || isSpeed) { today(c.key).rounds += early ? 0 : 1; touchProgress(c.key); const t = checkTicket(c.key); if (t) ticket = t; }
    let best: number | undefined, newBest = false;
    const stars = isSpeed ? speedStars(right, P().bests[speedBoard] ?? 0) : starsFor(right, total, young);
    if (isSpeed && !early) {
      best = P().bests[speedBoard] ?? 0;
      if (right > best) { newBest = best > 0 || right > 0; P().bests[speedBoard] = right; P().bests.speed = Math.max(P().bests.speed ?? 0, right); touchProgress(c.key); }
    }
    // The scene's finale comes first: everything is already saved, one tap skips it, and it can't get stuck
    if (skin && !early) {
      let shown = false;
      const go = () => { if (shown || gone) return; shown = true; skin.dispose(); results(); };
      setTimeout(go, FINALE_MS);
      setTimeout(() => box.addEventListener('pointerdown', go, { once: true }), 300);
      void skin.end(stars).then(go);
      return;
    }
    skin?.dispose();
    results();

    function results() {
      if (early && !ticket) { box.remove(); o.onClose({ right, wrong, ticket, total, early }); return; }
      // Number Rocket missions show their own ending on the planet
      if (o.source) { box.remove(); o.onClose({ right, wrong, ticket, total, early }); return; }
      // Results card
      main.remove();
      head.replaceChildren(h('div', { class: 'hw-title' }, htmlEl(act.icon), h('b', {}, act.name)));
      const card = h('div', { class: 'hw-end' },
        h('div', { class: 'hw-big' }, isSpeed ? `${right} in a minute!` : right === total ? 'Every one right!' : right >= total / 2 ? 'Brilliant work!' : 'Good practice!'),
        starRow(stars),
        isSpeed && best !== undefined ? h('div', { class: 'hw-best' }, newBest ? 'New best!' : `Best: ${Math.max(best, right)}`) : null,
      );
      const done = button({ icon: 'home', label: 'Back to class', colour: 'blue', big: true, onClick: () => { box.remove(); o.onClose({ right, wrong, ticket, best, newBest }); } });
      const more = button({ icon: 'again', label: 'Again', colour: 'green', big: true, onClick: () => { box.remove(); o.onClose({ right, wrong, ticket: null, best, newBest, again: true }); } });
      card.append(h('div', { class: 'row' }, done, more));
      box.append(card);
      if (right > 0) confettiBurst(box, { amount: 50 });
      fanfare('part');
      speak(isSpeed ? `${right} in a minute!${newBest ? ' A new best!' : ''}` : right === total ? 'Every one right! Amazing!' : 'Brilliant work!');
      if (ticket) more.remove();
      done.focus();
    }
  }

  // ---------------------------------------------------------------- keyboard
  const onKey = (e: KeyboardEvent) => {
    if (!q || closed) return;
    if (e.key === 'Escape') { e.preventDefault(); finish(true); return; }
    if (q.input === 'choice' && /^[1-4]$/.test(e.key)) { (pad.querySelector(`[data-key="${e.key}"]`) as HTMLButtonElement | null)?.click(); return; }
    if (q.input === 'pad' && /^\d$/.test(e.key)) { key(e.key); e.preventDefault(); return; }
    if (q.input === 'letters' && /^[a-zA-Z' -]$/.test(e.key)) { key(e.key.toLowerCase()); e.preventDefault(); return; }
    if (e.key === 'Backspace') { key('del'); e.preventDefault(); return; }
    if (e.key === 'Enter' && (q.input === 'pad' || (q.input === 'letters' && spellPhase === 'write')) && !(document.activeElement instanceof HTMLButtonElement && box.contains(document.activeElement) && !document.activeElement.classList.contains('hw-key') && !document.activeElement.classList.contains('hw-letter'))) { key('ok'); e.preventDefault(); }
  };
  window.addEventListener('keydown', onKey);

  if (o.activity === 'spell' && !spellings.length) {
    main.replaceChildren(h('div', { class: 'hw-end' }, h('div', { class: 'hw-big' }, 'No spellings yet'), h('p', {}, 'A grown-up can type in this week\'s words from school in the grown-ups area.')));
    speak('No spellings yet. Ask a grown-up to type in this week\'s words.');
    return () => { window.removeEventListener('keydown', onKey); timers.close(); box.remove(); };
  }
  if (location.search.includes('test')) (window as any).__round = { q: () => q, phase: () => spellPhase, closed: () => closed };
  speak(o.source ? o.source.intro ?? '' : (act as { say: string }).say);
  if (isSpeed) {
    speedEnd = performance.now() + SPEED_SECONDS * 1000;
    const tickClock = () => {
      const left = Math.max(0, Math.ceil((speedEnd - performance.now()) / 1000));
      clock.textContent = `${left}`;
      clock.style.setProperty('--frac', String(left / SPEED_SECONDS));
      clock.classList.toggle('low', left <= 10);
      if (left <= 0) finish(false);
    };
    tickClock();
    speedTimer = window.setInterval(tickClock, 250);
  }
  timers.after(young ? 1.6 : 0.7, show);
  return () => { window.removeEventListener('keydown', onKey); closed = true; gone = true; skin?.dispose(); timers.close(); clearInterval(speedTimer); hush(); box.remove(); };
}
