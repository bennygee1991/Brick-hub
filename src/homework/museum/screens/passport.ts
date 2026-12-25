/** The Explorer Passport: a page for each gallery, a stamp for each finished exhibit, and the child's rank. */
import { sfx } from '../../../core/audio';
import { exhibitFor, GALLERIES } from '../../../discovery/exhibits';
import { FOSSILS } from '../../../discovery/pics4';
import type { DiscoveryPack } from '../../../discovery/types';
import { progressFor, touchProgress } from '../../../family/family';
import { button, h, htmlEl, iconEl } from '../../../ui/dom';
import { confettiBurst, fanfare } from '../../celebrate';
import type { MuseumApp } from '../app';
import { CURIO } from '../curio';
import { dayKey, packsFor } from '../packs';
import { RANKS, rankOf, starCount, STARS, starTotal, toNext } from '../records';

/** The three Discovery Stars of one exhibit, with their names. */
export function starRow(app: MuseumApp, p: DiscoveryPack): HTMLElement {
  const got = app.rec(p).stars ?? {};
  return h('div', { class: 'mu-stars', role: 'img', 'aria-label': `${starCount(app.rec(p))} of 3 Discovery Stars` },
    ...STARS.map((x) => h('span', { class: got[x.id] ? 'on' : '' }, iconEl('star'), h('small', {}, app.young ? x.young : x.older))));
}

const ribbon = (rank: number) => h('span', { class: `mu-ribbon r${rank}` }, RANKS[rank].name);

/** Opens at the page of `at` (its stamp goes down if it is due), or at the cover. */
export function show(app: MuseumApp, at?: string): void {
  const { child: c, young, s } = app;
  app.up = () => app.go('hall');
  const packs = packsFor(c);
  const pages = GALLERIES.map((g) => ({ g, packs: packs.filter((p) => exhibitFor(p.id)?.gallery === g.id) })).filter((x) => x.packs.length);
  let page = at ? pages.findIndex((x) => x.packs.some((p) => p.id === at)) + 1 : 0;

  const book = h('div', { class: 'mu-passport' });
  const back = button({ icon: 'back', label: 'Museum', colour: 'white', onClick: () => app.go('hall') });
  const prev = button({ icon: 'back', aria: 'Page before', colour: 'blue', round: true, onClick: () => turn(-1) });
  const next = button({ icon: 'play', aria: 'Next page', colour: 'blue', round: true, onClick: () => turn(1) });
  s.main.replaceChildren(h('div', { class: 'mu-pass-wrap' }, h('div', { class: 'mu-pass-row' }, prev, book, next), h('div', { class: 'row' }, back)));

  const cover = () => {
    const t = starTotal(c), r = rankOf(c), n = toNext(c);
    book.className = 'mu-passport cover';
    book.replaceChildren(h('div', { class: 'mu-pass-crest' }, htmlEl(CURIO)), h('h2', {}, 'Explorer Passport'), h('b', { class: 'mu-pass-name' }, c.displayName), ribbon(r), ...((progressFor(c.key).museum?.fossils?.length ?? 0) >= FOSSILS.length ? [h('div', { class: 'mu-badge-stamp', role: 'img', 'aria-label': 'Fossil Hunter' }, htmlEl(FOSSILS[0].pic), h('b', {}, 'Fossil Hunter'))] : []),
      h('div', { class: 'mu-pass-count' }, iconEl('star'), h('b', {}, String(t.have)), young ? null : h('small', {}, `of ${t.of}`)),
      n ? h('div', { class: 'mu-pass-next' }, h('div', { class: 'mu-pass-bar' }, h('i', { style: `width:${Math.round(n.done * 100)}%` })), h('small', {}, `${n.left} more ${n.left === 1 ? 'star' : 'stars'} to ${n.name}`)) : h('small', {}, 'Every star in the museum!'));
    app.tell(young ? `Your explorer passport! You are ${/^[AEIOU]/.test(RANKS[r].name) ? 'an' : 'a'} ${RANKS[r].name}. You have ${t.have} ${t.have === 1 ? 'star' : 'stars'}!` : `${RANKS[r].name}: ${t.have} of ${t.of} stars.`);
  };

  const inside = () => {
    const { g, packs: mine } = pages[page - 1];
    book.className = 'mu-passport';
    book.style.setProperty('--g', g.colour);
    let due = false;
    const spots = mine.map((p, k) => {
      const d = app.rec(p), full = starCount(d) === 3, fresh = full && !d.stamped;
      if (fresh) { d.stamped = dayKey(); due = true; }
      const b = h('button', { class: `mu-stamp ${full ? 'on' : ''} ${fresh ? 'fresh' : ''}`, type: 'button', style: `--c:${p.colour};--tilt:${[-7, 5, -3, 8, -5][k % 5]}deg`, 'aria-label': `${p.title}: ${full ? 'stamped' : `${starCount(d)} of 3 stars`}` },
        h('span', { class: 'mu-stamp-ink', html: p.icon }), h('b', {}, p.title), h('span', { class: 'mu-case-stars', 'aria-hidden': 'true' }, ...STARS.map((x) => h('i', { class: d.stars?.[x.id] ? 'on' : '' }, iconEl('star')))));
      b.addEventListener('click', () => { sfx('tap'); app.go('exhibit', p); });
      return b;
    });
    const n = mine.filter((p) => app.rec(p).stamped).length;
    book.replaceChildren(h('h2', {}, young ? g.young : g.older), h('div', { class: 'mu-stamps' }, ...spots), young ? h('span') : h('small', {}, `${n} of ${mine.length} stamped`));
    const line = young ? `${g.young}! ${n ? `You have ${['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] ?? n} ${n === 1 ? 'stamp' : 'stamps'}!` : 'No stamps yet. Let\'s get one!'}` : `${g.older}: ${n} of ${mine.length} stamped.`;
    if (!due) { app.tell(line); return; }
    touchProgress(c.key);
    app.later(() => { sfx('stamp'); confettiBurst(s.box, { amount: 30 }); }, 420);
    app.tell(line, young ? `Stamp! ${line}` : `A new stamp! ${line}`);
  };

  const draw = () => {
    if (page) inside(); else cover();
    prev.style.visibility = page ? '' : 'hidden';
    next.style.visibility = page < pages.length ? '' : 'hidden';
  };
  function turn(dir: -1 | 1) {
    if (page + dir < 0 || page + dir > pages.length) return;
    page += dir; sfx('rustle'); draw();
    book.classList.remove('turn'); void book.offsetWidth; book.classList.add('turn');
  }
  app.onArrow = turn;
  let from: number | null = null, swiped = false;
  book.addEventListener('pointerdown', (e) => { from = e.clientX; swiped = false; });
  book.addEventListener('pointerup', (e) => { swiped = from !== null && Math.abs(e.clientX - from) > 50; if (swiped) turn(e.clientX < from! ? 1 : -1); from = null; });
  // A swipe that started on a stamp turns the page; it doesn't open the exhibit
  book.addEventListener('click', (e) => { if (swiped) { e.stopPropagation(); e.preventDefault(); swiped = false; } }, true);
  draw();
  (page < pages.length ? next : back).focus();
}

/** A new rank: a golden moment with Curio, and a hat to wear in Brick Town. */
export function rankUp(app: MuseumApp, then: () => void = () => app.go('hall')): void {
  const { child: c, young, s } = app;
  const m = (progressFor(c.key).museum ??= {}), old = m.rank ?? 0, r = rankOf(c);
  // Kept before anything is shown, so it can only ever be told once
  m.rank = r; touchProgress(c.key);
  app.up = then;
  const tier = (n: number) => (n >= 4 ? 3 : n >= 2 ? 2 : n >= 1 ? 1 : 0), hat = tier(r) > tier(old) ? tier(r) : 0;
  const words = young ? `Wow! You are ${/^[AEIOU]/.test(RANKS[r].name) ? 'an' : 'a'} ${RANKS[r].name} now!${hat ? ' You have won a new hat!' : ''}` : `Congratulations! You are now ${r === 4 ? 'the Curator' : `${/^[AEIOU]/.test(RANKS[r].name) ? 'an' : 'a'} ${RANKS[r].name}`}.${hat ? ' A new museum hat is waiting for you in Brick Town.' : ''}`;
  const go = button({ icon: 'play', label: young ? 'Hooray!' : 'Thank you!', colour: 'green', big: true, onClick: then });
  s.main.replaceChildren(h('div', { class: 'mu-rank' }, h('div', { class: 'mu-rank-rays' }), h('div', { class: 'mu-rank-row' }, htmlEl(CURIO), hat ? h('span', { class: 'mu-hat', html: hatPic(hat) }) : null), ribbon(r), h('p', {}, words), go));
  fanfare('world'); confettiBurst(s.box, { amount: 90 });
  app.tell(words);
  go.focus();
}

const INK = '#23324A';
export const hatPic = (tier: number) => `<svg viewBox="0 0 120 80" role="img" aria-label="A museum hat" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="58" rx="54" ry="13" fill="#1E9E92" stroke="${INK}" stroke-width="3"/><path d="M30 56C30 24 40 12 60 12S90 24 90 56C78 63 42 63 30 56z" fill="#2EC4B6" stroke="${INK}" stroke-width="3"/><path d="M30.5 44C44 52 76 52 89.5 44L90 56C78 63 42 63 30 56z" fill="${['#D9A066', '#CBD5E1', '#FFD84D'][tier - 1]}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M60 20l3.6 7.2 8 1.2-5.8 5.6 1.4 8L60 38.2 52.8 42l1.4-8-5.8-5.6 8-1.2z" fill="#FFD84D" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/></svg>`;
