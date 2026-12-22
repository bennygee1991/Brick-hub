/**
 * The Times Tables area (both children): ten big buttons, 1 to 10, each with
 * its own picture and a star that fills bronze, silver then gold. Pick one or
 * more tables (or Mix), then Learn, Practise (10 questions, no timer) or
 * Speed run (one minute, beat your own best; Year 2 up, as little ones are
 * never timed).
 *
 * Multiplication only; division is in the workshop machines. This is the
 * workshop's Fact practice.
 */
import { sfx } from '../core/audio';
import { progressFor, settingsFor, type Child, type Ticket } from '../family/family';
import { button, h, htmlEl } from '../ui/dom';
import { ACTIVITY_ICONS } from './activities';
import { PICKER_TABLES, type Visual } from './questions';
import { openRound } from './round';
import { shell } from './practice';
import { speak } from './speech';
import { visualSvg } from './visuals';

const svg = (b: string) => `<svg viewBox="0 0 64 64" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
const dot = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;

/** A picture for each table: something that comes in that many. */
export const TABLE_PICS: Record<number, string> = {
  1: svg(`<path d="M32 8l6.5 13.5 15 2-11 10.4 2.8 14.8L32 41.6l-13.3 7.1 2.8-14.8-11-10.4 15-2z" fill="#FFD84D" stroke="#F5A524" stroke-width="3" stroke-linejoin="round"/>`),
  2: svg(`<path d="M12 8h12v22l8 10c3 4 0 10-5 10h-6c-5 0-9-4-9-9z" fill="#3BA7E8"/><path d="M36 8h12v22l8 10c3 4 0 10-5 10h-6c-5 0-9-4-9-9z" fill="#F2729B"/><path d="M12 14h12M36 14h12" stroke="#fff" stroke-width="3"/>`),
  3: svg(`<path d="M32 56V34" stroke="#4E9A2A" stroke-width="4" stroke-linecap="round"/>${dot(32, 18, 10, '#7BC74D')}${dot(21, 33, 10, '#7BC74D')}${dot(43, 33, 10, '#7BC74D')}`),
  4: svg(`<rect x="6" y="20" width="52" height="20" rx="8" fill="#E5484D"/><path d="M16 20l6-10h20l6 10z" fill="#BFE6FF" stroke="#E5484D" stroke-width="3"/>${dot(14, 44, 6, '#23324A')}${dot(26, 44, 6, '#23324A')}${dot(38, 44, 6, '#23324A')}${dot(50, 44, 6, '#23324A')}`),
  5: svg(`<path d="M32 6l6 17h18l-14 10 5 18-15-11-15 11 5-18L8 23h18z" fill="#F5A524" stroke="#D9774B" stroke-width="3" stroke-linejoin="round"/>`),
  6: svg(`<rect x="6" y="22" width="52" height="30" rx="6" fill="#D9A066"/>${[0, 1, 2].map((i) => dot(18 + i * 14, 31, 6, '#FFF8EC') + dot(18 + i * 14, 44, 6, '#FFF8EC')).join('')}`),
  7: svg(`${['#E5484D', '#F5A524', '#FFD84D', '#7BC74D', '#3BA7E8', '#3B5BDB', '#8B5CF6'].map((c, i) => `<path d="M${6 + i * 3} 52a${26 - i * 3} ${26 - i * 3} 0 0 1 ${52 - i * 6} 0" fill="none" stroke="${c}" stroke-width="3.2"/>`).join('')}`),
  8: svg(`<g stroke="#23324A" stroke-width="3" stroke-linecap="round" fill="none">${[-1, 1].map((s) => [0, 1, 2, 3].map((i) => `<path d="M${32 + s * 8} ${30 + i * 3}q${s * 10} ${-8 + i * 5} ${s * 20} ${-2 + i * 7}"/>`).join('')).join('')}</g><ellipse cx="32" cy="34" rx="10" ry="12" fill="#23324A"/>${dot(28, 30, 2.5, '#fff')}${dot(36, 30, 2.5, '#fff')}`),
  9: svg(`${[0, 1, 2].map((r) => [0, 1, 2].map((c) => `<rect x="${8 + c * 17}" y="${8 + r * 17}" width="14" height="14" rx="4" fill="${(r + c) % 2 ? '#8B5CF6' : '#C9A7FF'}"/>`).join('')).join('')}`),
  10: svg(`<rect x="4" y="16" width="56" height="30" rx="6" fill="#fff" stroke="#23324A" stroke-width="3"/>${[0, 1, 2, 3, 4].map((i) => dot(12 + i * 10, 25, 4, '#E5484D') + dot(12 + i * 10, 37, 4, '#3BA7E8')).join('')}`),
  11: svg(`<text x="32" y="44" font-size="30" text-anchor="middle" fill="#23324A">11</text>`),
  12: svg(`<text x="32" y="44" font-size="30" text-anchor="middle" fill="#23324A">12</text>`),
};

const MODE_ICONS = {
  learn: svg(`<path d="M8 14c8-4 16-4 24 2v38c-8-6-16-6-24-2z" fill="#3BA7E8"/><path d="M56 14c-8-4-16-4-24 2v38c8-6 16-6 24-2z" fill="#7DD3FC"/><circle cx="46" cy="44" r="10" fill="#fff" stroke="#23324A" stroke-width="4"/><path d="M53 51l7 7" stroke="#23324A" stroke-width="5" stroke-linecap="round"/>`),
  practise: svg(`<rect x="8" y="8" width="38" height="48" rx="6" fill="#FFF1A8" stroke="#F5A524" stroke-width="3"/><path d="M16 22h22M16 32h22M16 42h14" stroke="#F5A524" stroke-width="3" stroke-linecap="round"/><path d="M42 50L56 16c1-3 5-2 4 1L48 52l-6 4z" fill="#F2729B" stroke="#23324A" stroke-width="3" stroke-linejoin="round"/>`),
  speed: ACTIVITY_ICONS.speed.replace('class="icon"', ''),
  mix: svg(`<path d="M6 20h12c8 0 12 24 22 24h12M6 44h12c8 0 12-24 22-24h12" fill="none" stroke="#7BC74D" stroke-width="6" stroke-linecap="round"/><path d="M48 12l8 8-8 8M48 36l8 8-8 8" fill="none" stroke="#7BC74D" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`),
};

export type Tier = 'none' | 'bronze' | 'silver' | 'gold';

/** How well a table is known: gold is mastered (90% over the last 20, answered quickly). */
export function tableTier(c: Child, t: number): Tier {
  const s = progressFor(c.key).skills[`tt-${t}`];
  if (!s) return 'none';
  if (s.mastered) return 'gold';
  const last = s.recent.slice(-20);
  const acc = last.length ? last.filter(Boolean).length / last.length : 0;
  if (last.length >= 10 && acc >= 0.8) return 'silver';
  if (s.seen >= 5 && acc >= 0.5) return 'bronze';
  return 'none';
}

/** The tables shown on a child's picker (a grown-up can hide some). */
export const shownTables = (c: Child) => { const s = settingsFor(c.key); return s.showTables?.length ? PICKER_TABLES.filter((t) => s.showTables!.includes(t)) : PICKER_TABLES; };

const STAR = (tier: Tier) => svg(`<path d="M32 6l7.6 16 17.4 2.2-12.8 12 3.4 17.4L32 45l-15.6 8.6 3.4-17.4L7 24.2l17.4-2.2z" fill="${{ none: '#CBD5E1', bronze: '#D9A066', silver: '#CBD5E1', gold: '#FFD84D' }[tier]}" stroke="${{ none: '#CBD5E1', bronze: '#A86B3C', silver: '#94A3B8', gold: '#F5A524' }[tier]}" stroke-width="4" stroke-linejoin="round"/>`);

/** The picture for k lots of t: dots in rows, or crates in two rows once there would be too many dots to see. */
export const factPicture = (k: number, t: number): Visual => (k * t <= 100 && k <= 10
  ? { kind: 'array', rows: k, cols: t }
  : { kind: 'boxes', counts: Array(k).fill(t), item: 'cog', perRow: Math.ceil(k / 2) });

export function openFactPractice(parent: HTMLElement, o: { child: Child; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  const c = o.child;
  const young = c.yearGroup === 'R' || c.yearGroup === '1';
  let ticket: Ticket | null = null;
  let sub: (() => void) | null = null;
  const s = shell(parent, { title: 'Times Tables', icon: ACTIVITY_ICONS.tables, colour: '#7BC74D', cls: 'tt-area', young, onClose: () => leave() });
  const picked = new Set<number>();
  const leave = () => { sub?.(); s.close(); window.removeEventListener('keydown', onKey); o.onClose({ ticket }); };

  function picker() {
    const set = settingsFor(c.key);
    const grid = h('div', { class: 'tt-grid', role: 'group', 'aria-label': 'Pick your times tables' });
    for (const t of shownTables(c)) {
      const tier = tableTier(c, t);
      const school = set.schoolTables.includes(t);
      const b = h('button', { class: `tt-pick ${school ? 'school' : ''} ${picked.has(t) ? 'on' : ''}`, type: 'button', 'aria-pressed': String(picked.has(t)), 'aria-label': `${t} times table${school ? ', doing this at school' : ''}, ${tier === 'none' ? 'no star yet' : `${tier} star`}`, 'data-t': String(t) },
        htmlEl(TABLE_PICS[t]), h('b', {}, String(t)), h('i', { class: `tt-star ${tier}`, html: STAR(tier) }));
      b.addEventListener('click', () => {
        if (picked.has(t)) picked.delete(t); else picked.add(t);
        b.classList.toggle('on', picked.has(t)); b.setAttribute('aria-pressed', String(picked.has(t)));
        sfx('tap');
        void speak(picked.has(t) ? `The ${t} times table` : `No ${t}s`);
        updateModes();
      });
      grid.append(b);
    }
    const mode = (id: keyof typeof MODE_ICONS, label: string, fn: () => void) => {
      const b = h('button', { class: `tt-mode ${id}`, type: 'button', 'aria-label': label }, htmlEl(MODE_ICONS[id]), young ? null : h('span', {}, label));
      b.addEventListener('click', () => { sfx('tap'); fn(); });
      return b;
    };
    const learn = mode('learn', 'Learn', () => learnTable(chosen()[0]));
    const practise = mode('practise', 'Practise', () => run('tables', chosen()));
    const speed = young ? null : mode('speed', 'Speed run', () => run('speed', chosen()));
    const mix = mode('mix', 'Mix', () => { const all = picked.size ? [...picked] : shownTables(c); run('tables', all); });
    const modes = h('div', { class: 'tt-modes' }, learn, practise, speed, mix);
    function updateModes() {
      const none = picked.size === 0;
      for (const b of [learn, practise, speed]) if (b) { b.toggleAttribute('disabled', none); b.classList.toggle('off', none); }
    }
    updateModes();
    s.main.replaceChildren(h('div', { class: 'tt-picker' }, grid, modes));
    s.setAgain(() => void speak(young ? 'Tap the times tables you want, then tap the book to learn, the pencil to practise, or the crossing arrows to mix them up.' : 'Pick one or more times tables, then choose Learn, Practise, Speed run or Mix.'));
    (grid.querySelector('.tt-pick') as HTMLElement | null)?.focus();
  }
  const chosen = () => [...picked].sort((a, b) => a - b);

  // ---------------------------------------------------------------- Practise and Speed run use the classroom round
  function run(activity: 'tables' | 'speed', tables: number[]) {
    if (!tables.length || (young && activity === 'speed')) return;
    s.box.hidden = true;
    sub = openRound(parent, { child: c, activity, tables, onClose: (sum) => { sub = null; if (sum.ticket) ticket = sum.ticket; if (sum.again) { run(activity, tables); return; } s.box.hidden = false; picker(); } });
  }

  // ---------------------------------------------------------------- Learn: count along with pictures and a number line
  function learnTable(t: number) {
    if (!t) return;
    const upTo = settingsFor(c.key).upTo12 ? 12 : 10;
    let k = 1;
    const pic = h('div', { class: 'tt-learn-pic' });
    const sum = h('div', { class: 'hw-text tt-learn-sum', 'aria-live': 'polite' });
    const line = h('div', { class: 'tt-line' });
    const prev = button({ icon: 'back', aria: 'Back one', colour: 'white', round: true, onClick: () => go(k - 1) });
    const next = button({ icon: 'play', label: young ? undefined : 'Next', aria: 'Next', colour: 'green', big: true, onClick: () => (k < upTo ? go(k + 1) : finished()) });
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
      const back = button({ icon: 'back', label: young ? undefined : 'Pick again', aria: 'Pick again', colour: 'white', big: true, onClick: picker });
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
  void speak(young ? 'Times tables! Tap the ones you want.' : 'Times tables! Pick the ones you want to practise.');
  picker();
  return () => { sub?.(); s.close(); window.removeEventListener('keydown', onKey); };
}
