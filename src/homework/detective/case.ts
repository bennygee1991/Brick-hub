/** One case: its words, the clues for each, the ending, and who it was. */
import { sfx } from '../../core/audio';
import { isCalm } from '../../core/calm';
import { dayKey, progressFor, settingsFor } from '../../family/family';
import { activeWords, listsFor, practiseOrder, recordWord } from '../../family/wordLists';
import { button, h, htmlEl, iconEl } from '../../ui/dom';
import { confettiBurst } from '../celebrate';
import { fanfare, stamp, tiptoe } from './sounds';
import { levelFor, noteAnswer, teaching } from '../learning';
import { countAnswer, countRound } from '../practice';
import { speak } from '../speech';
import type { Desk } from './agency';
import * as A from './art';
import { caseBoard } from './caseBoard';
import { code } from './clues/code';
import { clean, dot, same, type Kit } from './clues/kit';
import { trail } from './clues/trail';
import { friendById, friendPic } from './friends';
import { buildPlan, CLUES, RECIPES } from './plan';
import { badge, GADGETS, gadgetsAt, rankAt, RANKS } from './ranks';
import { detectiveOf, nextStory, solve } from './save';
import { HOODS, hoodOf, storyById } from './stories';
import { sentenceOf } from './words';

/** Words in a case, before the child's level makes it a little shorter or longer. */
export const CASE_WORDS = 4;

/** The words for a case, most needed first, and up to `n` old ones to check again. No word is in both. */
export function chooseWords(d: Desk, size: number): { pick: string[]; cold: string[] } {
  const { c, r } = d, today = dayKey(), known = (w: string) => progressFor(c.key).words[clean(w)] ?? progressFor(c.key).words[w.toLowerCase()];
  const all = activeWords(c.key, 'tricky').filter((w, i, xs) => xs.findIndex((x) => same(x, w)) === i);
  const cold = all.filter((w) => { const ws = known(w); return ws?.known && ws.due && ws.due <= today; }).slice(0, Math.min(d.young ? 1 : 2, Math.max(0, all.length - 3)));
  const free = practiseOrder(c.key, all).filter((w) => !cold.some((x) => same(x, w)));
  const pick = free.filter((w) => !known(w)?.known).slice(0, size);
  // Every word solved, or nearly: top up from the rest
  if (pick.length < Math.min(3, free.length)) for (const w of [...free].sort(() => r() - 0.5)) if (pick.length < Math.min(size, free.length) && !pick.some((x) => same(x, w))) pick.push(w);
  return { pick, cold };
}

export function openCase(d: Desk, storyId?: string): void {
  const live = d.go('case'), { c, young, r, s } = d, save = detectiveOf(c);
  const story = (storyId && storyById(storyId)) || nextStory(save), hood = HOODS[hoodOf(story)];
  save.hood = hoodOf(story);
  const level = () => levelFor(progressFor(c.key), settingsFor(c.key), 'tricky'), teach = () => teaching(level(), young);
  const { pick, cold } = chooseWords(d, Math.max(3, Math.round(CASE_WORDS * teach().roundScale)));
  const own = [...new Set([...activeWords(c.key, 'tricky'), ...listsFor(c.key, 'tricky').flatMap((l) => l.words)])];
  let right = 0, total = 0, at = -1;
  const board = caseBoard(story.title, pick, story.friend), body = h('div', { class: 'dt-body' });
  const frame = h('div', { class: 'dt-case', style: `--hood:${hood.colour};--hood-dark:${hood.dark}` }, board.el, body);
  const later = (fn: () => void, ms: number) => d.later(() => { if (live()) fn(); }, ms);
  const k: Kit = {
    c, young, r, s, story, words: pick, teach, live, later, keys: d.keys,
    choices: () => teach().maxChoices || (young ? (level() >= 4 ? 4 : 3) : 4),
    own: () => own, sentence: (w) => sentenceOf(c, w),
    note(ok, secs) {
      total++; if (ok) right++;
      noteAnswer(progressFor(c.key), settingsFor(c.key), 'tricky', ok);
      const t = countAnswer(c, ok, secs, 'tricky');
      if (t) { d.ticket(t); s.toast('You earned a train ticket!'); }
    },
    record: (w, ok) => void recordWord(c.key, w, ok),
    show(cls, ...els) { body.className = `dt-body ${cls}`; body.replaceChildren(...els.filter((x): x is HTMLElement => !!x)); if (!frame.isConnected) s.main.replaceChildren(frame); body.scrollTop = 0; },
  };
  const plan = buildPlan(c, pick, cold, level());
  d.plan(plan.map((p) => p.clues));

  function word(i: number): void {
    if (!live()) return;
    if (i >= plan.length) { finale(); return; }
    const p = plan[i]; at = p.cold ? -1 : i - cold.length;
    let clean0 = true;
    const clue = (j: number): void => {
      if (!live()) return;
      if (j >= p.clues.length) {
        recordWord(c.key, p.word, clean0);
        if (at >= 0) { board.fly(body.querySelector('.good'), at); board.fill(at, p.word, clean0); }
        word(i + 1); return;
      }
      CLUES[p.clues[j]].make(k, p.word, p.cold ? (young ? 'A cold case! Do you still know this one?' : 'Cold case! An old word is back. Find it.') : undefined)((ok) => { if (!ok) clean0 = false; clue(j + 1); });
      if (p.cold) body.classList.add('cold');
    };
    clue(0);
  }
  function finale(): void {
    if (RECIPES[young ? 'young' : 'old'].finale === 'trail') trail(k, reveal); else code(k, save.cases, reveal);
  }

  // ---------------------------------------------------------------- the first page of the file
  const begin = button({ icon: 'play', label: young ? "Let's go!" : 'Start the case', colour: 'green', big: true, onClick: () => word(0) });
  const line = `${story.title}. ${story.intro} ${young ? 'Help me find out!' : "Let's investigate!"}`;
  k.show('intro', h('div', { class: 'dt-file' }, h('small', {}, `Case ${save.cases + 1} in ${hood.name}`), h('p', {}, story.intro), h('div', { class: 'dt-file-row' }, htmlEl(A.CASE_FILE), h('p', { class: 'dt-small' }, young ? `Find ${pick.length} words.` : `Find ${pick.length} clues to solve it.`))),
    dot(young ? 'Help me find out!' : "Let's investigate!"), begin);
  frame.classList.add('intro');
  tiptoe();
  begin.addEventListener('click', () => frame.classList.remove('intro'));
  s.setAgain(() => void speak(line)); void speak(line);
  d.keys(null);
  begin.focus({ preventScroll: true });

  // ---------------------------------------------------------------- who it was
  function reveal(): void {
    if (!live()) return;
    d.keys(null);
    const was = rankAt(save.cases), now = solve(c, story, [...pick, ...cold], dayKey()), t = countRound(c);
    if (t) d.ticket(t);
    const rank = rankAt(save.cases), up = rank > Math.max(was, save.rank);
    save.rank = Math.max(save.rank, rank); save.gadgets = [...new Set([...save.gadgets, ...gadgetsAt(save.cases)])];
    const friend = friendById(story.friend)!, how = isCalm() ? 0 : Math.floor(r() * 3), bravo = now.friend && !story.big ? `${friend.name} is in your Who's Who now.` : '';
    const next = button({ icon: 'play', label: 'Next case', colour: 'green', big: true, onClick: () => openCase(d) });
    const cast = story.big ? h('span', { class: 'dt-party' }, ...[...new Set([story.friend, ...save.friends.filter((f) => friendById(f)?.hood === story.hood)])].map((f, i) => h('span', { style: `--i:${i}`, html: friendPic(f, 'cheer') })))
      : h('span', { class: `dt-culprit-pic way${how}`, html: friendPic(story.friend, 'cheer') });
    const mapBtn = button({ label: 'Map', colour: 'blue', big: true, onClick: () => d.map(now.opened ?? undefined) });
    mapBtn.prepend(htmlEl(A.MAP));
    s.main.replaceChildren(h('div', { class: 'dt-reveal', style: `--hood:${hood.colour}` },
      h('div', { class: 'dt-reveal-title' }, 'Mystery solved!'),
      h('div', { class: 'dt-culprit' }, how === 2 && !story.big ? h('span', { class: 'dt-five', html: A.DOT }) : null, cast, how === 1 && !story.big ? h('span', { class: 'dt-hiding', html: A.BUSH }) : null, h('span', { class: 'dt-solved', html: A.SOLVED }),
        h('div', { class: 'nr-bubble dt-reveal-line' }, story.reveal)),
      h('p', { class: 'dt-small' }, `${right} of ${total} right first time.`, bravo ? ` ${bravo}` : ''),
      d.hasTicket() ? h('p', { class: 'dt-train' }, iconEl('star'), 'You have a ticket. Ride the train!') : null,
      h('div', { class: 'row' }, button({ icon: 'back', label: 'The agency', colour: 'blue', big: true, onClick: () => d.home() }), mapBtn, next)));
    sfx('pop'); fanfare(!!story.big); later(stamp, 900); confettiBurst(s.box, { amount: story.big ? 90 : 50 });
    const say = () => speak(`Mystery solved! ${story.reveal}`);
    s.setAgain(() => void say());
    void say().then(() => { if (live() && bravo) return speak(bravo); }).then(() => { if (live() && !up && now.opened !== null) return speak(`${HOODS[now.opened].name} is open now! Look on the map.`); });
    if (up) later(() => rankUp(rank), 1600);
    next.focus({ preventScroll: true });
  }
  /** A badge drops down on its ribbon, and Dot shows the new gadget. */
  function rankUp(i: number): void {
    const R = RANKS[i], line = `You are a ${R.name}! ${R.say}`;
    const ok = button({ icon: 'tick', label: 'Hooray!', colour: 'green', big: true, onClick: () => { card.remove(); (s.main.querySelector('.row .btn.green') as HTMLElement | null)?.focus(); } });
    const card = h('div', { class: 'dt-rank', role: 'dialog', 'aria-label': R.name }, h('div', { class: 'dt-rank-card' }, h('span', { class: 'dt-rank-badge', html: badge(i) }), h('b', {}, R.name), h('div', { class: 'dt-rank-row' }, h('span', { html: GADGETS[R.gadget] }), h('p', {}, R.say)), ok));
    s.main.append(card);
    fanfare(true); void speak(line); s.setAgain(() => void speak(line));
    ok.focus({ preventScroll: true });
  }
}
