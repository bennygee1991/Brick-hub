/** The museum hall: every gallery, and its exhibits in their cases. */
import { sfx } from '../../../core/audio';
import { exhibitFor, GALLERIES } from '../../../discovery/exhibits';
import type { DiscoveryPack } from '../../../discovery/types';
import { touchProgress } from '../../../family/family';
import { PIP } from '../pip';
import { cratesToday, RANKS, rankOf, starCount, STARS } from '../records';
import { h, iconEl } from '../../../ui/dom';
import type { MuseumApp } from '../app';
import { dayKey, packsFor, packState } from '../packs';
import { galleryColour } from './crate';

export function show(app: MuseumApp): void {
  const { child: c, young, s } = app;
  if (app.world) { s.main.replaceChildren(); app.world.enter(); return; }
  const packs = packsFor(c);
  const caseBtn = (p: DiscoveryPack) => {
    const st = packState(c, p);
    const n = app.doneCount(p), total = app.stagesOf(p).length;
    const b = h('button', { class: `mu-case disc-obj ${st === 'review' ? 'gold' : st}`, type: 'button', 'data-pack': p.id, style: `--c:${p.colour}`, 'aria-label': `${p.title}${st === 'gold' ? ', done' : st === 'new' ? ', new' : st === 'review' ? ', done' : `, ${n} of ${total} stages`}` },
      h('span', { class: 'disc-obj-pic', html: p.icon }),
      h('b', {}, p.title),
      h('span', { class: 'mu-dots', 'aria-hidden': 'true' }, ...app.stagesOf(p).map((x) => h('i', { class: app.stageDone(p, x) ? 'on' : '' }))),
      st === 'new' ? h('i', { class: 'disc-badge new' }, 'New') : null,
      h('span', { class: 'mu-case-stars', 'aria-hidden': 'true' }, ...STARS.map((_, k) => h('i', { class: k < starCount(app.rec(p)) ? 'on' : '' }, iconEl('star')))));
    b.addEventListener('click', () => { sfx('tap'); openPack(app, p); });
    return b;
  };
  const placed = new Set<string>();
  const rooms = GALLERIES.map((g) => {
    const mine = packs.filter((p) => exhibitFor(p.id)?.gallery === g.id);
    mine.forEach((p) => placed.add(p.id));
    return mine.length ? h('section', { class: 'mu-gallery', style: `--g:${g.colour}` }, h('h3', {}, young ? g.young : g.older), h('div', { class: 'mu-cases' }, ...mine.map(caseBtn))) : null;
  }).filter(Boolean) as HTMLElement[];
  const extra = packs.filter((p) => !placed.has(p.id));
  if (extra.length) rooms.push(h('section', { class: 'mu-gallery', style: '--g:#C9A7FF' }, h('h3', {}, 'New Arrivals'), h('div', { class: 'mu-cases' }, ...extra.map(caseBtn))));
  const golds = packs.filter((p) => ['gold', 'review'].includes(packState(c, p))).length;
  const line = !packs.length ? 'The museum is closed today. A grown-up can open the exhibits.'
    : young ? 'Welcome to the museum! Tap something to visit it.' : `Welcome to the Discovery Museum! Pick an exhibit to visit. (${golds} of ${packs.length} finished)`;
  const mineBtn = h('button', { class: 'mu-mine-btn', type: 'button', 'aria-label': 'My Museum' }, iconEl('star'), h('b', {}, 'My Museum'));
  mineBtn.addEventListener('click', () => { sfx('tap'); app.go('mine'); });
  const passBtn = h('button', { class: 'mu-mine-btn pass', type: 'button', 'aria-label': `Explorer Passport. ${RANKS[rankOf(c)].name}` }, iconEl('book'), h('b', {}, 'Passport'));
  passBtn.addEventListener('click', () => { sfx('tap'); app.go('passport'); });
  const crates = cratesToday(c);
  const crateWords = crates.length > 1 ? (young ? 'Two crates for you!' : 'Two Mystery Crates have come for you.') : young ? 'A crate for you!' : 'A Mystery Crate has come for you.';
  const dock = crates.length ? h('section', { class: 'mu-dock', 'aria-label': 'Crate Dock' }, h('span', { class: 'mu-pip', html: PIP }), ...crates.map((p) => {
    const b = h('button', { class: 'mu-crate-btn', type: 'button', style: `--g:${galleryColour(p.id)}`, 'aria-label': 'Open a Mystery Crate' }, h('span', { class: 'mu-crate-box' }, h('b', {}, '?')), young ? null : h('small', {}, 'Mystery Crate'));
    b.addEventListener('click', () => { sfx('tap'); app.go('crate', p); });
    return b;
  }), h('b', { class: 'mu-dock-words' }, crateWords)) : null;
  s.main.replaceChildren(h('div', { class: 'mu-hall' }, dock, h('div', { class: 'mu-galleries' }, ...rooms), h('div', { class: 'mu-foot' }, app.bubble(line), passBtn, mineBtn)));
  app.tell(line, crates.length ? `${line} ${crateWords}` : undefined);
  const all = [...s.main.querySelectorAll<HTMLElement>('.mu-case')];
  (all.find((b) => b.classList.contains('new')) ?? all.find((b) => !b.classList.contains('gold')) ?? all[0])?.focus();
}

/** Opens an exhibit. */
export function openPack(app: MuseumApp, p: DiscoveryPack): void {
  const d = app.rec(p);
  if (!d.opened) { d.opened = dayKey(); touchProgress(app.child.key); }
  app.go('exhibit', p);
}
