/**
 * Gran's Chapter Map: seven worlds on a dotted path, one story in each. A
 * chapter is never saved; it is worked out from the jobs done and the stamps
 * collected. Pick a world to see its jobs, or press the big Next job button.
 */
import { sfx } from '../../core/audio';
import { button, h, iconEl } from '../../ui/dom';
import { REGION_REP, type RegionKey } from './economy/rules';
import { CHAPTERS, chapterState, nextStoryJob, type Chapter, type JobDef } from './jobs';
import { STAR } from './hud';

/** The big green one: the next job, with its picture. */
export function nextJobButton(j: JobDef, pic: string, go: () => void): HTMLElement {
  const b = h('button', { class: 'btn green big comet-next', type: 'button', 'aria-label': `Next job: ${j.title}` }, h('span', { class: 'pic', html: pic }), h('span', {}, h('small', {}, 'Next job'), j.title), iconEl('play'));
  b.addEventListener('click', () => { sfx('go'); go(); });
  return b;
}

export interface ChapterMapOpts {
  done: Record<string, number>;
  rep: number;
  /** Pictures. */
  gran: string; stamp: string;
  world: (id: RegionKey) => string;
  jobPic: (j: JobDef) => string;
  say: (line: string) => void;
  pick: (j: JobDef) => void;
  next: (j: JobDef) => void;
  /** Buttons along the bottom: daily jobs, flying and so on. */
  buttons: () => HTMLElement[];
  greet?: boolean;
}

/** Fills a card with the map. Returns the picture tiles for a chapter's jobs when one is tapped. */
export function chapterMap(card: HTMLElement, o: ChapterMapOpts): void {
  const nj = nextStoryJob(o.done, o.rep);
  const now = nj ? CHAPTERS.find((c) => c.n === nj.chapter)! : null;

  const drawMap = () => {
    const row = h('ol', { class: 'comet-chapters', 'aria-label': 'Gran’s chapters' });
    for (const c of CHAPTERS) {
      const st = chapterState(c, o.done, o.rep);
      const got = c.jobs.reduce((n, id) => n + (o.done[id] ?? 0), 0);
      const full = c.jobs.length * 3;
      const stamps = Math.max(0, REGION_REP[c.region] - o.rep);
      const isNow = c === now;
      const note = st === 'done' || (st === 'open' && c.jobs.length)
        ? h('span', { class: 'note' }, h('span', { class: 'star', html: STAR }), `${got}/${full}`)
        : stamps ? h('span', { class: 'note' }, h('span', { class: 'star', html: o.stamp }), `${stamps} more`)
          : h('span', { class: 'note soon' }, 'Soon');
      const words = st === 'done' ? 'finished' : isNow ? 'now' : st === 'open' && c.jobs.length ? 'open' : stamps ? `opens after ${stamps} more ${stamps === 1 ? 'stamp' : 'stamps'}` : 'coming soon';
      const b = h('button', { class: `ch ${st}${isNow ? ' now' : ''}${st === 'open' && !c.jobs.length ? ' soon' : ''}`, type: 'button', 'aria-label': `Chapter ${c.n}: ${c.title}, ${words}` },
        h('span', { class: 'ball', html: o.world(c.region) }, st === 'done' ? h('i', { class: 'tick' }, '✓') : st === 'locked' ? h('i', { class: 'lock', html: LOCK }) : isNow ? h('i', { class: 'here' }, 'NOW') : ''),
        h('b', {}, c.title), note);
      b.addEventListener('click', () => {
        if (c.jobs.length && st !== 'locked') { sfx('tap'); drawJobs(c); return; }
        sfx('boing');
        o.say(stamps ? `${c.title} needs ${stamps} more thank-you ${stamps === 1 ? 'stamp' : 'stamps'}.` : `${c.title} is coming soon!`);
      });
      row.append(h('li', {}, b));
    }
    card.replaceChildren(h('div', { class: 'comet-card-head' }, h('span', { class: 'host', html: o.gran }), h('h2', {}, 'Gran’s Chapters')), row);
    if (nj) card.append(nextJobButton(nj, o.jobPic(nj), () => o.next(nj)));
    else card.append(h('p', { class: 'comet-board-note' }, 'Every job is done! Tap a world to fly one again.'));
    card.append(h('div', { class: 'row' }, ...o.buttons()));
  };

  const drawJobs = (c: Chapter) => {
    const grid = h('div', { class: 'comet-jobs' });
    for (const j of c.list()) {
      const got = o.done[j.id] ?? 0;
      const b = h('button', { class: `comet-job-tile${got ? '' : ' new'}`, type: 'button', 'aria-label': j.title },
        h('span', { class: 'n' }, String(c.jobs.indexOf(j.id) + 1)), h('span', { class: 'pic', html: o.jobPic(j) }),
        h('span', { class: 'got' }, ...[1, 2, 3].map((i) => h('i', { class: i <= got ? 'on' : '', html: STAR }))));
      b.addEventListener('click', () => { sfx('tap'); o.pick(j); });
      grid.append(b);
      if (!got) break; // one new job at a time
    }
    card.replaceChildren(h('div', { class: 'comet-card-head' }, h('span', { class: 'pic', html: o.world(c.region) }), h('h2', {}, c.title)), grid,
      h('div', { class: 'row' }, button({ icon: 'back', label: 'Back', aria: 'Back to the chapters', colour: 'white', big: true, onClick: () => { sfx('tap'); drawMap(); } })));
    o.say(`${c.title}. Pick a job!`);
  };

  drawMap();
  o.say(`${o.greet ? 'Welcome back, Captain! ' : ''}${nj ? `Next job: ${nj.title}${/[!?.]$/.test(nj.title) ? '' : '.'}` : 'Every job done! You can fly any of them again.'}`);
}

const LOCK = '<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M20 30v-9a12 12 0 0 1 24 0v9" fill="none" stroke="#66768D" stroke-width="7"/><rect x="12" y="28" width="40" height="28" rx="8" fill="#FFD84D" stroke="#2F3B52" stroke-width="3"/><circle cx="32" cy="41" r="5" fill="#2F3B52"/></svg>';
