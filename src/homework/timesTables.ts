/**
 * Fact practice: the Light-up Wall, where every row is a times table. Tap a row
 * to Learn it (count along with pictures), Practise it (ten questions, no
 * timer) or, for readers, Beat the Bell (one minute, against their own best).
 * Readers can tap several rows for a Mix. Little ones are never timed, and
 * practise by counting equal groups.
 *
 * Multiplication only; division is in the workshop machines.
 */
import { sfx } from '../core/audio';
import { progressFor, type Child, type Ticket } from '../family/family';
import { button, h, htmlEl } from '../ui/dom';
import { ACTIVITY_ICONS } from './activities';
import { factKey, pick as choose, shuffle, type Question, type Rng, type Visual } from './questions';
import { openRound, type RoundSource } from './round';
import { shell } from './practice';
import { speak } from './speech';
import { TABLE_PICS } from './tablePics';
import { visualSvg } from './visuals';
import { dueFacts, factState, isYoung, shownTables, starsOfTable, suggestTable, upToOf } from './workshop/facts';
import { BULB_ICON, celebrateWall, drawWall, wallGuide } from './workshop/wall';

export { shownTables, starsOfTable, TABLE_PICS };

const svg = (b: string) => `<svg viewBox="0 0 64 64" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;

const MODE_ICONS = {
  learn: svg(`<path d="M8 14c8-4 16-4 24 2v38c-8-6-16-6-24-2z" fill="#3BA7E8"/><path d="M56 14c-8-4-16-4-24 2v38c8-6 16-6 24-2z" fill="#7DD3FC"/><circle cx="46" cy="44" r="10" fill="#fff" stroke="#23324A" stroke-width="4"/><path d="M53 51l7 7" stroke="#23324A" stroke-width="5" stroke-linecap="round"/>`),
  practise: svg(`<rect x="8" y="8" width="38" height="48" rx="6" fill="#FFF1A8" stroke="#F5A524" stroke-width="3"/><path d="M16 22h22M16 32h22M16 42h14" stroke="#F5A524" stroke-width="3" stroke-linecap="round"/><path d="M42 50L56 16c1-3 5-2 4 1L48 52l-6 4z" fill="#F2729B" stroke="#23324A" stroke-width="3" stroke-linejoin="round"/>`),
  speed: ACTIVITY_ICONS.speed.replace('class="icon"', ''),
  mix: svg(`<path d="M6 20h12c8 0 12 24 22 24h12M6 44h12c8 0 12-24 22-24h12" fill="none" stroke="#7BC74D" stroke-width="6" stroke-linecap="round"/><path d="M48 12l8 8-8 8M48 36l8 8-8 8" fill="none" stroke="#7BC74D" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`),
};

export const tableStars = (c: Child, t: number) => starsOfTable(progressFor(c.key), t);

export type Tier = 'none' | 'bronze' | 'silver' | 'gold';
/** The same, by its old name. */
export const tableTier = (c: Child, t: number): Tier => (['none', 'bronze', 'silver', 'gold'] as const)[tableStars(c, t)];

/** The picture for k lots of t: dots in rows, or crates in two rows once there would be too many dots to see. */
export const factPicture = (k: number, t: number): Visual => (k * t <= 100 && k <= 10
  ? { kind: 'array', rows: k, cols: t }
  : { kind: 'boxes', counts: Array(k).fill(t), item: 'cog', perRow: Math.ceil(k / 2) });

/** A table as equal groups to count, with a picture and three answers. */
export function groupsQ(rng: Rng, k: number, t: number): Question {
  const answer = k * t, near = new Set([answer]);
  while (near.size < 3) { const v = answer + choose(rng, [-2, -1, 1, 2]) * t; if (v > 0) near.add(v); }
  return {
    skill: `tt-${t}`, factKey: factKey(t, k), fact: true, text: '', say: `${k} ${k === 1 ? 'lot' : 'lots'} of ${t}. How many altogether?`, answer: String(answer), input: 'choice', choices: shuffle(rng, [...near].map(String)),
    visual: factPicture(k, t), clue: t === 1 ? 'Count every dot' : `Count in ${t}s, one row at a time`, hint: Array.from({ length: k }, (_, i) => (i + 1) * t).join(', '),
  };
}
/** The next group to count: one missed before, else one of the first three bulbs not lit yet, with a lit one now and then. */
export function nextGroup(rng: Rng, c: Child, t: number, last = 0): number {
  const p = progressFor(c.key), all = Array.from({ length: upToOf(c) }, (_, i) => i + 1), due = dueFacts(p);
  const missed = all.filter((k) => k !== last && (due.includes(factKey(t, k)) || due.includes(`${k}x${t}`)));
  if (missed.length && rng() < 0.5) return choose(rng, missed);
  const dark = all.filter((k) => factState(p, t, k) !== 'known').slice(0, 3).filter((k) => k !== last), lit = all.filter((k) => factState(p, t, k) === 'known' && k !== last);
  return choose(rng, dark.length && (!lit.length || rng() < 0.75) ? dark : lit.length ? lit : all.filter((k) => k !== last));
}

export function openFactPractice(parent: HTMLElement, o: { child: Child; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  const c = o.child;
  const young = isYoung(c);
  let ticket: Ticket | null = null;
  let sub: (() => void) | null = null;
  const s = shell(parent, { title: 'Light-up Wall', icon: BULB_ICON, colour: '#7BC74D', cls: 'tt-area', young, onClose: () => leave() });
  const picked = new Set<number>();
  const leave = () => { sub?.(); s.close(); window.removeEventListener('keydown', onKey); o.onClose({ ticket }); };

  const say = (text: string) => { s.setAgain(() => void speak(text)); void speak(text); };
  const chosen = () => [...picked].sort((a, b) => a - b);
  let top = 0;

  function picker() {
    const wall = drawWall({ child: c, young, picked, box: s.box, say, tap });
    const news = celebrateWall({ child: c, box: s.box }, wall);
    const next = suggestTable(c);
    const words = news ?? `Light it up! Try the ${next} times table.`;
    const side = h('div', { class: 'tw-wall-side' }), guide = wallGuide();
    s.main.className = 'hw-main tw-wall-main';
    s.main.replaceChildren(wall, side);
    draw(words);
    if (news) guide.cheer();
    if (news || !picked.size) say(young && !news ? `Light it up! Tap the ${next} times table.` : words);
    const at = wall.querySelector<HTMLElement>(`[data-t="${chosen()[0] ?? next}"]`) ?? wall.querySelector<HTMLElement>('.tw-lights');
    at?.focus({ preventScroll: true });
    if (top) wall.scrollTop = top; else at?.scrollIntoView?.({ block: 'nearest' });
    wall.addEventListener('scroll', () => { top = wall.scrollTop; });

    function tap(t: number) {
      const was = picked.has(t);
      if (young) picked.clear();
      if (was) picked.delete(t); else picked.add(t);
      for (const b of wall.querySelectorAll<HTMLElement>('.tw-lights')) { const on = picked.has(+b.dataset.t!); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
      draw(picked.size > 1 ? `A mix of the ${chosen().join(', ').replace(/, (\d+)$/, ' and $1')}!` : picked.size ? `The ${chosen()[0]} times table!` : words);
      if (!picked.has(t)) return;
      say(young ? `The ${t} times table! Tap the book to learn it, or the pencil to practise.` : picked.size > 1 ? `And the ${t} times table` : `The ${t} times table`);
    }
    function draw(text: string) {
      const ts = chosen(), one = ts.length === 1;
      const mode = (id: keyof typeof MODE_ICONS, label: string, fn: () => void) => {
        const b = h('button', { class: `tt-mode ${id}`, type: 'button', 'aria-label': label }, htmlEl(MODE_ICONS[id]), young ? null : h('span', {}, label));
        b.addEventListener('click', () => { sfx('tap'); fn(); });
        return b;
      };
      guide.tell(text);
      side.replaceChildren(guide.el, h('div', { class: 'tt-modes' },
        one ? mode('learn', 'Learn', () => learnTable(ts[0])) : null,
        one ? mode('practise', 'Practise', () => run('tables', ts)) : null,
        one || young ? null : mode('mix', ts.length ? 'Mix' : 'Mix them all', () => run('tables', ts.length ? ts : shownTables(c))),
        ts.length && !young ? mode('speed', 'Beat the Bell', () => run('speed', ts)) : null));
    }
  }

  // ---------------------------------------------------------------- Practise and Beat the Bell use the classroom round
  function run(activity: 'tables' | 'speed', tables: number[]) {
    if (!tables.length || (young && activity === 'speed')) return;
    s.box.hidden = true;
    let last = 0;
    // Little ones count equal groups along the row
    const source: RoundSource | undefined = young ? { name: `The ${tables[0]} times table`, colour: '#7BC74D', icon: ACTIVITY_ICONS.tables, total: 10, cls: 'tw-round', skin: 'conveyor', next: (_, rng) => groupsQ(rng, (last = nextGroup(rng, c, tables[0], last)), tables[0]) } : undefined;
    sub = openRound(parent, { child: c, activity, tables, source, onClose: (sum) => { sub = null; if (sum.ticket) ticket = sum.ticket; if (sum.again) { run(activity, tables); return; } s.box.hidden = false; picker(); } });
  }

  // ---------------------------------------------------------------- Learn: count along with pictures and a number line
  function learnTable(t: number) {
    if (!t) return;
    const upTo = upToOf(c);
    let k = 1;
    const pic = h('div', { class: 'tt-learn-pic' });
    const sum = h('div', { class: 'hw-text tt-learn-sum', 'aria-live': 'polite' });
    const line = h('div', { class: 'tt-line' });
    const prev = button({ icon: 'back', aria: 'Back one', colour: 'white', round: true, onClick: () => go(k - 1) });
    const next = button({ icon: 'play', label: young ? undefined : 'Next', aria: 'Next', colour: 'green', big: true, onClick: () => (k < upTo ? go(k + 1) : finished()) });
    s.main.className = 'hw-main';
    s.main.replaceChildren(h('div', { class: 'tt-learn' }, h('div', { class: 'tt-learn-head', html: TABLE_PICS[t] }), pic, sum, line, h('div', { class: 'row' }, prev, next)));
    function drawLine() {
      const W = 600, H = 90, max = t * upTo, x = (v: number) => 20 + (v / max) * (W - 40);
      let g = `<line x1="20" y1="60" x2="${W - 20}" y2="60" stroke="#23324A" stroke-width="4"/>`;
      for (let i = 0; i <= upTo; i++) g += `<line x1="${x(i * t)}" y1="52" x2="${x(i * t)}" y2="68" stroke="#23324A" stroke-width="3"/><text x="${x(i * t)}" y="88" font-size="16" text-anchor="middle" fill="${i === k ? '#E5484D' : '#23324A'}" font-weight="${i === k ? 700 : 400}">${i * t}</text>`;
      for (let i = 0; i < k; i++) g += `<path d="M${x(i * t)} 50q${(x((i + 1) * t) - x(i * t)) / 2} -40 ${x((i + 1) * t) - x(i * t)} 0" fill="none" stroke="#7BC74D" stroke-width="4"/>`;
      line.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Number line: ${k} jumps of ${t} land on ${k * t}" xmlns="http://www.w3.org/2000/svg">${g}</svg>`;
    }
    function go(n: number) {
      k = Math.max(1, Math.min(upTo, n));
      pic.innerHTML = visualSvg(factPicture(k, t));
      sum.textContent = `${k} × ${t} = ${k * t}`;
      prev.toggleAttribute('disabled', k === 1);
      drawLine();
      sfx('tap');
      void speak(young ? `${k} lot${k > 1 ? 's' : ''} of ${t} make${k > 1 ? '' : 's'} ${k * t}` : `${k} times ${t} is ${k * t}`);
      next.focus();
    }
    function finished() {
      void speak(`That's the ${t} times table! Now practise it.`);
      const p = button({ icon: 'play', label: young ? undefined : 'Practise it', aria: 'Practise it', colour: 'green', big: true, onClick: () => run('tables', [t]) });
      const back = button({ icon: 'back', label: young ? undefined : 'The wall', aria: 'Back to the wall', colour: 'white', big: true, onClick: picker });
      s.main.replaceChildren(h('div', { class: 'hw-end' }, h('div', { class: 'tt-learn-head', html: TABLE_PICS[t] }), h('div', { class: 'hw-big' }, young ? '' : `The ${t} times table!`), h('div', { class: 'row' }, back, p)));
      p.focus();
    }
    s.setAgain(() => go(k));
    go(1);
  }

  const onKey = (e: KeyboardEvent) => {
    if (sub || s.box.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); if (s.main.querySelector('.tt-learn, .hw-end')) picker(); else leave(); }
  };
  window.addEventListener('keydown', onKey);
  if (location.search.includes('test')) (window as any).__tables = { pick: (ts: number[]) => { picked.clear(); ts.forEach((t) => picked.add(t)); picker(); }, learn: (t: number) => learnTable(t), run: (a: 'tables' | 'speed', ts: number[]) => run(a, ts) };
  picker();
  return () => { sub?.(); s.close(); window.removeEventListener('keydown', onKey); };
}
