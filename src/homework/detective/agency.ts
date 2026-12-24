/**
 * Word Detectives (tricky words), for both children. Detective Dot, a ladybird in a deerstalker, has an
 * agency on Puzzle Lane: six neighbourhoods with seven little mysteries in each. Every word in a case is a
 * clue, and every mystery ends with a new friend who had a kind reason.
 *
 * Here: the front page, moving between the pages, and the school's lists. case.ts plays a case, plan.ts says
 * which clues each word gets, clues/ has one file for each kind, map.ts is Puzzle Lane, album.ts the two albums.
 * How words are chosen and counted as known is in family/wordLists.ts.
 */
import { sfx } from '../../core/audio';
import { isCalm } from '../../core/calm';
import { progressFor, touchProgress, type Child, type Ticket } from '../../family/family';
import { activeWords, type SchoolList } from '../../family/wordLists';
import { h, htmlEl } from '../../ui/dom';
import { shell, type Shell } from '../practice';
import { hush, speak } from '../speech';
import { watch } from '../spell/sprites';
import { openCasebook, openWhosWho } from './album';
import * as A from './art';
import { YEAR_3_WORDS, YEAR_R_WORDS } from './bank';
import { openCase } from './case';
import { dot, drawDot } from './clues/kit';
import { friendPic, FRIENDS, legacyFriend } from './friends';
import { openMap } from './map';
import { badge, gadgetsAt, rankAt, RANKS } from './ranks';
import { detectiveOf, nextStory } from './save';
import { HOODS, hoodOf } from './stories';

export { STORIES } from './stories';
export { detectiveOf } from './save';
export { gapOf, lookalikes } from './words';

/** The school's lists, added once for each child. */
export const SCHOOL: SchoolList[] = [
  { id: 'school-ezra-tricky', child: 'ezra', kind: 'tricky', name: 'School tricky words (booklet)', words: () => [...YEAR_R_WORDS] },
  { id: 'school-ebony-y34', child: 'ebony', kind: 'tricky', name: 'Year 3 and 4 words (reading)', words: () => [...YEAR_3_WORDS] },
];
drawDot(() => A.DOT);

type View = 'home' | 'case' | 'map' | 'book' | 'who';
/** What every page can use. */
export interface Desk {
  c: Child; young: boolean; r: () => number; s: Shell;
  /** Moves to a page: hushes, forgets the keys, and gives back whether it is still the page being shown. */
  go(v: View): () => boolean;
  later(fn: () => void, ms: number): void;
  keys(fn: ((e: KeyboardEvent) => void) | null): void;
  home(): void;
  map(justOpened?: number): void;
  ticket(t: Ticket): void;
  hasTicket(): boolean;
  /** Remembers which clues the case has, for tests. */
  plan(ids: string[][]): void;
}

export function openAgency(parent: HTMLElement, o: { child: Child; rng?: () => number; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  const c = o.child, young = c.track === 'rocket', timers = new Set<ReturnType<typeof setTimeout>>();
  let ticket: Ticket | null = null, closed = false, offKeys: (() => void) | null = null, view: View = 'home', page = 0, ids: string[][] = [];
  const s = shell(parent, { title: 'Word Detectives', icon: A.LENS, colour: '#F5A524', cls: `dt${isCalm() ? ' calm' : ''}`, young, onClose: () => (view === 'home' ? leave() : home()) }), undress = watch(s.box);
  const leave = () => {
    if (closed) return;
    closed = true; page++; offKeys?.(); undress(); timers.forEach(clearTimeout); window.removeEventListener('keydown', onEsc); s.close(); o.onClose({ ticket });
  };
  const onEsc = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; e.preventDefault(); if (view === 'home') leave(); else home(); };
  window.addEventListener('keydown', onEsc);
  const d: Desk = {
    c, young, r: o.rng ?? Math.random, s,
    go(v) { view = v; const mine = ++page; hush(); d.keys(null); s.head.firstElementChild!.setAttribute('aria-label', v === 'home' ? 'Back to the classroom' : 'Back to the agency'); return () => mine === page && !closed; },
    later(fn, ms) { const t = setTimeout(() => { timers.delete(t); if (!closed) fn(); }, ms); timers.add(t); },
    keys(fn) { offKeys?.(); offKeys = null; if (fn) { window.addEventListener('keydown', fn); offKeys = () => window.removeEventListener('keydown', fn); } },
    home: () => home(), map: (n) => openMap(d, n), ticket: (t) => { ticket = t; }, hasTicket: () => !!ticket, plan: (x) => { ids = x; },
  };

  function home() {
    d.go('home');
    const save = detectiveOf(c), all = activeWords(c.key, 'tricky');
    if (!all.length) {
      s.main.replaceChildren(h('div', { class: 'hw-end' }, h('div', { class: 'hw-big', html: A.DOT }), h('p', {}, 'No tricky words yet. A grown-up can add a list in the grown-ups area.')));
      const line = 'No tricky words yet. Ask a grown-up to add a list.';
      s.setAgain(() => void speak(line)); void speak(line);
      return;
    }
    const st = nextStory(save), hood = HOODS[hoodOf(st)], known = all.filter((w) => progressFor(c.key).words[w.toLowerCase()]?.known).length, rank = rankAt(save.cases), after = RANKS[rank + 1];
    const line = save.cases === 0 ? (young ? "Hello! I'm Dot. Can you help me solve word mysteries?" : "Hello! I'm Detective Dot. Every word is a mystery. Let's solve some!") : `Case ${save.cases + 1}! ${st.intro}`;
    const go = (cls: string, act: string, svg: string, name: string, sub: string, fn: () => void) => { const b = h('button', { class: `dt-start ${cls}`, type: 'button', 'data-act': act }, htmlEl(svg), h('span', {}, h('b', {}, name), h('i', {}, sub))); b.addEventListener('click', () => { sfx('tap'); fn(); }); return b; };
    const start = go('case', 'case', A.CASE_FILE, 'Next case', st.title, () => openCase(d));
    start.style.setProperty('--hood', hood.colour);
    // The clue board: a photo of who it was, for the last eight mysteries
    const photos = save.culprits.slice(-8).map((k, i) => h('div', { class: 'dt-photo', style: `--tilt:${((i * 37) % 9) - 4}deg` }, h('span', { html: friendPic(k.includes(':') ? legacyFriend(k) ?? 'puppy-pip' : k) })));
    const again = () => void speak(line);
    s.main.replaceChildren(h('div', { class: 'dt-home' },
      h('div', { class: 'dt-kiosk' }, htmlEl(A.KIOSK), h('div', { class: 'dt-board', role: 'img', 'aria-label': `${save.cases} mysteries solved` }, ...(photos.length ? photos : [h('span', { class: 'dt-board-empty', html: A.LENS })]))),
      h('div', { class: 'dt-greet' }, dot(line)),
      go('map', 'map', A.MAP, 'Map', 'Puzzle Lane', () => openMap(d)), start,
      h('div', { class: 'dt-shelf' },
        go('rank', 'rank', badge(rank), RANKS[rank].name, after ? `${after.at - save.cases} more for a new badge` : 'The top badge!', () => void speak(after ? `You are a ${RANKS[rank].name}. Solve ${after.at - save.cases} more to be a ${after.name}!` : `You are the ${RANKS[rank].name}!`)),
        go('book', 'book', A.CASEBOOK, 'My casebook', `${known} of ${all.length} solved`, () => openCasebook(d)), go('who', 'who', A.ALBUM, "Who's Who", `${save.friends.length} of ${FRIENDS.length} friends`, () => openWhosWho(d)))));
    s.setAgain(again); again();
    start.focus({ preventScroll: true });
  }

  if (location.search.includes('test')) {
    (window as unknown as { __agency: unknown }).__agency = {
      view: () => view, home, map: () => openMap(d), casebook: () => openCasebook(d), whosWho: () => openWhosWho(d), openCase: (id?: string) => openCase(d, id), detective: () => ({ ...detectiveOf(c) }), plan: () => ids,
      /** As if this many mysteries had been solved, for the ranks. */
      cases: (n: number) => { const x = detectiveOf(c); x.cases = n; x.rank = Math.min(x.rank, rankAt(n)); x.gadgets = gadgetsAt(n); touchProgress(c.key); },
      tried: () => activeWords(c.key, 'tricky').filter((w) => { const ws = progressFor(c.key).words[w.toLowerCase()]; return ws && !ws.known && ws.right + ws.wrong > 0; }).length,
      reset: () => { progressFor(c.key).detective = undefined; detectiveOf(c); for (const w of activeWords(c.key, 'tricky')) delete progressFor(c.key).words[w.toLowerCase()]; touchProgress(c.key); },
    };
  }
  home();
  return leave;
}
