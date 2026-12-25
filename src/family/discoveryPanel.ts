/**
 * Grown-ups: the Discovery Table. Every pack with its facts and where they
 * came from (as plain text), how this child got on, and a switch to take a
 * pack off (or put it back on) this child's table. New packs are written
 * together in a chat and added to the app, so there is nothing to approve here
 * that hasn't already been read; this is the place to check and to choose.
 */
import { DISCOVERY_PACKS } from '../discovery/packs';
import { button, h } from '../ui/dom';
import { progressFor, settingsFor, touchFamily, type Child } from './family';

export function discoveryPanel(c: Child, rerender: () => void): HTMLElement {
  const s = settingsFor(c.key);
  const hidden = new Set(s.discoveryHidden ?? []);
  const young = c.track === 'rocket';
  const rows = DISCOVERY_PACKS.map((p) => {
    const on = !hidden.has(p.id);
    const d = progressFor(c.key).discovery?.[p.id];
    const status = d?.passed ? `Sticker earned (${d.best}/${young ? p.youngQuiz.length : p.olderQuiz.length})` : d?.opened ? `Started${d.best ? `, best ${d.best}` : ''}` : 'Not opened yet';
    const toggle = button({ label: on ? 'On the table' : 'Taken off', colour: on ? 'green' : 'white', onClick: () => {
      const set = new Set(settingsFor(c.key).discoveryHidden ?? []);
      if (on) set.add(p.id); else set.delete(p.id);
      settingsFor(c.key).discoveryHidden = [...set];
      touchFamily(); rerender();
    } });
    toggle.setAttribute('aria-pressed', String(on));
    const facts = h('details', { class: 'disc-admin-facts' }, h('summary', {}, 'Facts, quiz and sources'),
      h('ol', {}, ...p.cards.map((cd) => {
        const t = young ? cd.young : cd.older;
        return h('li', {}, h('b', {}, t.title), ': ', t.text.join(' ').replace(/\*\*/g, ''), ` Wow: ${t.wow} `, h('span', { class: 'src' }, `(${cd.src.map((k) => p.sources[k].site).join(', ')})`));
      })),
      h('p', {}, h('b', {}, 'Try at home: '), young ? p.tryAtHome.young : p.tryAtHome.older, p.tryAtHome.grownUp ? ` (Note: ${p.tryAtHome.grownUp})` : ''),
      h('p', {}, h('b', {}, 'Quiz: '), (young ? p.youngQuiz.map((q) => `${q.q} (${q.options[q.answer].label})`) : p.olderQuiz.map((q) => q.kind === 'order' ? `${q.q} (${q.steps.join(' → ')})` : q.kind === 'tf' ? `${q.q} (${q.answer ? 'True' : 'False'})` : `${q.q} (${q.options[q.answer]})`)).join(' · ')),
      h('p', {}, h('b', {}, 'Sources: ')), h('ul', {}, ...p.sources.map((x) => h('li', { class: 'src' }, `${x.site}, "${x.title}": ${x.url}`))));
    return h('div', { class: 'disc-admin-row' }, h('span', { html: p.icon }), h('div', {}, h('b', {}, p.title), h('br'), h('small', {}, `Added ${p.added} · ${status}`)), toggle, facts);
  });
  const flat = !!s.simpleMuseum;
  const simple = button({ label: flat ? 'Simple map' : '3D museum', colour: flat ? 'white' : 'green', onClick: () => { settingsFor(c.key).simpleMuseum = !flat; touchFamily(); rerender(); } });
  simple.setAttribute('aria-pressed', String(!flat));
  return h('div', {},
    h('div', { class: 'label', style: 'margin-top:16px' }, 'Discovery Table'),
    h('p', { class: 'install-hint', style: 'text-align:left;margin:0 0 8px' }, `${young ? 'Every card is read aloud, and the quiz has picture answers.' : 'Cards are at Year 3 reading level, with tap-to-see key words and the sources listed.'} New topics are written together in a chat and added with an update. Nothing is fetched from the internet.`),
    h('div', { class: 'disc-admin-row' }, h('span'), h('div', {}, h('b', {}, 'How the museum looks'), h('br'), h('small', {}, 'A 3D place to walk round, or a simple map that is easier on an old tablet. Both have everything.')), simple),
    ...rows);
}
