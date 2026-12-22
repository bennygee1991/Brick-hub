/**
 * Times Tables: the Invention Workshop. Tilly the inventor and Cog, her
 * mechanical helper, build a robot one part at a time. Each machine follows
 * the shared world journey (Watch Cog, Together, On my own, Extra).
 *
 * Year R builds the foundations (pairs, equal groups, doubling, sharing,
 * counting in 2s, 5s and 10s) without memorising. Year 3 links groups,
 * adding, multiplying and dividing for the 2, 3, 4, 5, 8 and 10 tables.
 *
 * Beside the robot: Fact practice (the old tables picker: Learn, Practise,
 * Speed run, Mix) and, for readers, My workshop: which facts are known, which
 * are still being practised, how it's going, and what to practise next.
 */
import { sfx } from '../../core/audio';
import { progressFor, settingsFor, type Child, type Progress, type Ticket } from '../../family/family';
import { button, h, htmlEl } from '../../ui/dom';
import { ACTIVITY_ICONS } from '../activities';
import { openRound } from '../round';
import { openFactPractice, shownTables, tableStars, TABLE_PICS } from '../timesTables';
import { openWorld, stationOpen, stationRecord, type Station, type Track, type WorldConfig, type WorldCtx } from '../worlds/world';
import { COG, machineSvg, robotSvg, TILLY } from './art';
import { MACHINES, type Machine } from './machines';
import { called, nameCard, robotButton, robotFace, robotName, robotParade, robotPart, robotParts } from './robot';
import { workshopEarned, workshopSpecials } from './stickers';

const svg = (b: string) => `<svg viewBox="0 0 64 64" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
const PRACTICE_ICON = ACTIVITY_ICONS.tables.replace('class="icon"', '');
const BOARD_ICON = svg(`<rect x="6" y="8" width="52" height="48" rx="6" fill="#FFF8EC" stroke="#23324A" stroke-width="4"/><rect x="14" y="36" width="8" height="14" fill="#7BC74D"/><rect x="28" y="26" width="8" height="24" fill="#F5A524"/><rect x="42" y="16" width="8" height="34" fill="#3BA7E8"/>`);

/** The tables Year 3 focuses on. */
export const FOCUS_TABLES = [2, 3, 4, 5, 8, 10];

export type FactState = 'known' | 'practising' | 'new';
/** A fact is known once it has been right first time at least twice, the last time was right, and it isn't waiting to come back. Either way round counts. */
export function factState(p: Progress, t: number, b: number): FactState {
  const logs = [p.factLog?.[`${t}x${b}`], p.factLog?.[`${b}x${t}`]].filter((x) => !!x);
  if (!logs.length) return 'new';
  const r = logs.reduce((n, l) => n + l!.r, 0);
  const miss = (p.facts?.[`${t}x${b}`]?.miss ?? 0) + (p.facts?.[`${b}x${t}`]?.miss ?? 0);
  const lastOk = logs.sort((a, z) => (a!.last < z!.last ? 1 : -1))[0]!.ok;
  return r >= 2 && lastOk && miss === 0 ? 'known' : 'practising';
}

/** Right first time over the last answers to a table (or null if too few), and the change from the ones before. */
export function tableTrend(p: Progress, t: number): { acc: number | null; change: number | null } {
  const rec = p.skills[`tt-${t}`]?.recent ?? [];
  const pc = (xs: boolean[]) => Math.round((xs.filter(Boolean).length / xs.length) * 100);
  const now = rec.slice(-10), before = rec.slice(-20, -10);
  return { acc: now.length >= 5 ? pc(now) : null, change: now.length >= 5 && before.length >= 5 ? pc(now) - pc(before) : null };
}

export type TableMood = 'growing' | 'steady' | 'practise';
/** How a table is going, in a kind word: never a number, and never "down". Null until there are enough answers to say. */
export function tableMood(p: Progress, t: number): TableMood | null {
  const { acc, change } = tableTrend(p, t);
  if (acc === null) return null;
  if (acc >= 80 || (change ?? 0) > 10) return 'growing';
  return change !== null && change >= -10 ? 'steady' : 'practise';
}
const MOODS: Record<TableMood, [string, string]> = {
  growing: ['Growing', svg(`<path d="M32 58V28" stroke="#4E9A2A" stroke-width="5" stroke-linecap="round"/><path d="M32 34C14 34 8 24 8 12c16 0 24 8 24 22zM32 28C32 14 40 6 56 6c0 14-8 22-24 22z" fill="#7BC74D" stroke="#4E9A2A" stroke-width="3" stroke-linejoin="round"/>`)],
  steady: ['Steady', svg(`<circle cx="32" cy="32" r="25" fill="#FFD84D" stroke="#F5A524" stroke-width="3"/><circle cx="23" cy="27" r="3.5" fill="#23324A"/><circle cx="41" cy="27" r="3.5" fill="#23324A"/><path d="M20 38q12 11 24 0" fill="none" stroke="#23324A" stroke-width="4" stroke-linecap="round"/>`)],
  practise: ["Let's practise", svg(`<path d="M44 6a15 15 0 0 0-14 21L8 49a5 5 0 0 0 7 7l22-22A15 15 0 0 0 57 15l-9 8-7-7z" fill="#94A3B8" stroke="#23324A" stroke-width="3" stroke-linejoin="round"/>`)],
};

/** What to practise next: the focus or school table with the most facts still to learn (ties: the lowest). */
export function suggestTable(c: Child): number {
  const p = progressFor(c.key);
  const set = settingsFor(c.key);
  const upTo = set.upTo12 ? 12 : 10;
  const pool = [...new Set([...set.schoolTables, ...FOCUS_TABLES])].filter((t) => shownTables(c).includes(t)).sort((a, b) => a - b);
  let best = pool[0] ?? 2, most = -1;
  for (const t of pool) {
    let left = 0;
    for (let b = 1; b <= upTo; b++) if (factState(p, t, b) !== 'known') left += factState(p, t, b) === 'practising' ? 2 : 1;
    if (left > most) { most = left; best = t; }
  }
  return best;
}

function board(ctx: WorldCtx) {
  const c = ctx.child;
  const p = progressFor(c.key);
  const upTo = settingsFor(c.key).upTo12 ? 12 : 10;
  const shown = shownTables(c);
  const rows = [...new Set([...FOCUS_TABLES.filter((t) => shown.includes(t)), ...shown.filter((t) => p.skills[`tt-${t}`])])].sort((a, b) => a - b);
  let known = 0, practising = 0;
  const table = h('table', { class: 'tw-facts' });
  table.append(h('tr', {}, h('th', { scope: 'col' }, '×'), ...Array.from({ length: upTo }, (_, i) => h('th', { scope: 'col' }, String(i + 1))), h('th', { scope: 'col' }, 'How it\'s going')));
  for (const t of rows) {
    const cells = Array.from({ length: upTo }, (_, i) => {
      const st = factState(p, t, i + 1);
      if (st === 'known') known++; else if (st === 'practising') practising++;
      return h('td', { class: `tw-fact ${st}`, 'aria-label': `${t} × ${i + 1}: ${st === 'new' ? 'not tried yet' : st}` }, st === 'known' ? '✓' : st === 'practising' ? '•' : '');
    });
    const mood = tableMood(p, t);
    table.append(h('tr', {}, h('th', { scope: 'row' }, h('span', { class: 'tw-row-pic', html: TABLE_PICS[t] }), String(t)), ...cells,
      h('td', { class: `tw-mood ${mood ?? ''}` }, ...(mood ? [htmlEl(MOODS[mood][1]), h('span', {}, MOODS[mood][0])] : [h('span', {}, 'Just starting')]))));
  }
  const next = suggestTable(c);
  const stars = tableStars(c, next);
  const go = button({ icon: 'play', label: `Practise the ${next}s`, colour: 'green', big: true, onClick: () => { sfx('tap'); ctx.cover((done) => openRound(ctx.parent, { child: c, activity: 'tables', tables: [next], onClose: done })); } });
  const back = button({ icon: 'back', label: 'Workshop', colour: 'white', onClick: () => { sfx('tap'); ctx.map(); } });
  ctx.shell.main.className = 'hw-main tw-board-main';
  ctx.shell.main.replaceChildren(h('div', { class: 'tw-board' },
    h('div', { class: 'tw-board-top' },
      h('div', { class: 'tw-chip known' }, h('b', {}, String(known)), h('span', {}, 'facts I know')),
      h('div', { class: 'tw-chip practising' }, h('b', {}, String(practising)), h('span', {}, 'facts I\'m practising')),
      h('div', { class: 'tw-next' }, h('span', { class: 'tw-row-pic', html: TABLE_PICS[next] }), h('p', {}, `Next: the ${next} times table${stars ? ` (${stars} star${stars === 1 ? '' : 's'} so far)` : ''}.`), go)),
    h('div', { class: 'tw-facts-wrap' }, table),
    h('p', { class: 'tw-key' }, h('i', { class: 'tw-fact known' }, '✓'), ' I know it  ', h('i', { class: 'tw-fact practising' }, '•'), ' practising  ', h('i', { class: 'tw-fact new' }), ' not tried yet'),
    back));
  ctx.say(known === 0 ? 'This board fills up as you answer times-table facts.' : `You know ${known} facts! Practise the ${next} times table next.`);
  go.focus({ preventScroll: true });
}

export const WORKSHOP: WorldConfig<Machine> = {
  id: 'workshop',
  title: 'Times Tables Workshop',
  icon: ACTIVITY_ICONS.tables,
  colour: '#7BC74D',
  theme: 'tw-shop',
  roundCls: 'tw-round',
  skin: 'conveyor',
  activity: 'tables',
  specials: workshopSpecials,
  earned: workshopEarned,
  stations: MACHINES,
  spots: [[8, 64], [20, 30], [33, 64], [46, 30], [58, 64], [70, 30], [82, 64], [93, 30]],
  art: (m, locked) => machineSvg(m, locked),
  colourOf: (m) => m.look[0],
  guide: TILLY,
  helper: COG,
  helperName: 'Cog',
  reward: (parts, glow, _all, c) => robotSvg(parts, glow, robotFace(robotName(c))),
  rewardBox: robotButton,
  partName: robotPart,
  before: nameCard,
  parade: robotParade,
  backdrop(box) {
    // Big slow gears on the wall (decoration only)
    const wall = h('div', { class: 'tw-gears', 'aria-hidden': 'true' });
    for (const [x, y, s] of [[6, 12, 120], [88, 70, 160], [70, 4, 90], [30, 86, 110]]) {
      const g = htmlEl(`<svg viewBox="0 0 100 100"><g fill="currentColor">${Array.from({ length: 10 }, (_, k) => `<rect x="44" y="2" width="12" height="16" rx="2" transform="rotate(${k * 36} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="38"/></g><circle cx="50" cy="50" r="14" fill="#23324A"/></svg>`);
      g.style.cssText = `left:${x}%;top:${y}%;width:${s}px;height:${s}px`;
      wall.append(g);
    }
    box.prepend(wall);
  },
  allOpen: (c) => !!settingsFor(c.key).workshopOpen,
  words: {
    welcome: (young, first) => (young ? `Hello! I'm Tilly, and this is Cog. Let's build a robot! Tap ${first.short} to start.` : `Welcome to my workshop! I'm Tilly, and this is Cog. We're building a robot, one part from each machine. Start at ${first.name}!`),
    next: (young, st, left) => (young ? `Next, ${st.name}!` : `Next machine: ${st.name}. ${left} parts to go!`),
    allDone: (young, c) => (young ? `${called(c, 'Our robot')} is built! Play any machine again, or practise your tables.` : `${called(c, 'The robot')} is built! Replay any machine, try Extra missions, or practise your facts.`),
    locked: (young, prev) => (young ? 'That machine is locked. Finish the one before it first!' : `Locked! Finish "On my own" at ${prev.name} to switch it on.`),
    got: 'built',
    ready: (c) => `${called(c, 'The robot')} is finished! Brilliant inventing!`,
    ownIntro: 'Your turn, inventor! Get most of them right to build the next part.',
  },
  dock(ctx) {
    const practice = h('button', { class: 'nr-fly tw-dock', type: 'button', 'aria-label': `Fact practice: ${ctx.young ? 'learn or practise' : 'learn, practise or race'} your times tables` }, htmlEl(PRACTICE_ICON), h('span', {}, ctx.young ? 'Tables' : 'Fact practice'));
    practice.addEventListener('click', () => { sfx('tap'); ctx.cover((done) => openFactPractice(ctx.parent, { child: ctx.child, onClose: done })); });
    if (ctx.young) return [practice];
    const boardBtn = h('button', { class: 'nr-fly tw-dock board', type: 'button', 'aria-label': 'My workshop: the facts I know and what to practise next' }, htmlEl(BOARD_ICON), h('span', {}, 'My workshop'));
    boardBtn.addEventListener('click', () => { sfx('tap'); board(ctx); });
    return [practice, boardBtn];
  },
};
const W = WORKSHOP as unknown as WorldConfig<Station>;

export const machineRecord = (c: Child, track: Track, id: string) => stationRecord(c, 'workshop', track, id);
export const machineOpen = (c: Child, track: Track, i: number) => stationOpen(W, c, track, i);
export const partsBuilt = robotParts;

export function openTimesTables(parent: HTMLElement, o: { child: Child; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  const close = openWorld(WORKSHOP, parent, o);
  if (location.search.includes('test')) (window as any).__workshop.board = () => board((window as any).__workshop.ctx);
  return close;
}
