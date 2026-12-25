/** My Museum: what the child has made and finished, in frames. */
import { sfx } from '../../../core/audio';
import { DESIGNS } from '../../../discovery/designs';
import { exhibitFor, orderSteps } from '../../../discovery/exhibits';
import { FOSSILS } from '../../../discovery/pics4';
import { progressFor } from '../../../family/family';
import { button, h } from '../../../ui/dom';
import type { MuseumApp } from '../app';
import { pageEl, rowsFor } from '../notebook';
import { packsFor } from '../packs';
import { orderStrip } from '../stages';

export function show(app: MuseumApp): void {
  const { child: c, young, s } = app;
  app.up = () => app.go('hall');
  const packs = packsFor(c).filter((p) => app.rec(p).passed || app.rec(p).stages?.create);
  const frames = packs.map((p) => {
    const e = exhibitFor(p.id);
    const d = app.rec(p);
    let made: HTMLElement | null = null;
    if (e && d.stages?.create) {
      const cr = e.create;
      made = cr.kind === 'design' ? h('div', { class: 'mu-design-preview', html: DESIGNS[cr.design].draw(d.made ?? []) })
        : cr.kind === 'order' ? orderStrip(orderSteps(cr, young))
          : h('div', { class: 'mu-mine-sorted' }, ...cr.bins.map((label) => h('small', {}, label)));
    }
    const b = h('button', { class: 'mu-frame', type: 'button', style: `--c:${p.colour}`, 'aria-label': `${p.title}${d.passed ? ', sticker earned' : ''}${e && d.stages?.create ? `, with ${e.create.title}` : ''}` },
      made ?? h('span', { class: 'disc-obj-pic', html: p.icon }),
      h('b', {}, e && d.stages?.create ? e.create.title : p.title),
      d.passed ? h('span', { class: 'mu-frame-sticker', html: p.icon, title: `${p.title} sticker` }) : null);
    b.addEventListener('click', () => { sfx('tap'); app.go('exhibit', p); });
    return b;
  });
  // The Experiment Notebook: a page for every experiment tried
  const pages = packsFor(c).flatMap((p) => {
    const lab = exhibitFor(p.id)?.experiment.lab, keys = app.rec(p).notebook ?? [];
    if (!lab || !rowsFor(lab, keys).length) return [];
    const b = h('button', { class: 'mu-nb mu-nb-kept', type: 'button', 'aria-label': `Notebook: ${p.title}` }, h('b', { class: 'mu-nb-title' }, h('span', { html: p.icon }), p.title), pageEl(lab, keys, young));
    b.addEventListener('click', () => { sfx('tap'); app.go('exhibit', p, 'experiment'); });
    return [b];
  });
  // The fossil shelf: found in the Fossil Dig, with a gap for each one still in the sand
  const have = progressFor(c.key).museum?.fossils ?? [];
  const shelf = have.length ? [h('h3', {}, young ? 'My fossils' : 'My fossil shelf'), h('div', { class: 'mu-fossils', role: 'img', 'aria-label': `${have.length} of ${FOSSILS.length} fossils` }, ...FOSSILS.map((f) => h('span', { class: have.includes(f.id) ? 'on' : '' }, h('span', { html: f.pic }), young ? null : h('small', {}, have.includes(f.id) ? f.name : '?'))))] : [];
  const line = packs.length || have.length ? (young ? 'Look at your museum! You made all this!' : `My Museum: ${packs.length} ${packs.length === 1 ? 'exhibit' : 'exhibits'} on show. Tap one to visit it again.`)
    : (young ? 'Your museum is empty. Make something to put in it!' : 'My Museum is empty for now. Finish Create, or the quiz, in any exhibit to put it on show.');
  const back = button({ icon: 'back', label: 'Museum', colour: 'white', onClick: () => app.go('hall') });
  s.main.replaceChildren(h('div', { class: 'mu-mine' }, h('h2', {}, 'My Museum'), h('div', { class: 'mu-frames' }, ...frames), ...shelf, ...(pages.length ? [h('h3', {}, young ? 'My notebook' : 'My Experiment Notebook'), h('div', { class: 'mu-nb-pages' }, ...pages)] : []), h('div', { class: 'mu-foot' }, app.bubble(line), back)));
  app.tell(line);
  (frames[0] ?? back).focus();
}
