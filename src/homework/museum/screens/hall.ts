/**
 * The museum's front hall. Where there is 3D it is the museum itself
 * (world3d.ts); otherwise it is this map, drawn like a toy playset from above:
 * the round hall in the middle, and a room for each gallery. Tap a room to
 * zoom in to its cases.
 */
import { sfx } from '../../../core/audio';
import { exhibitFor, GALLERIES } from '../../../discovery/exhibits';
import type { DiscoveryPack } from '../../../discovery/types';
import { touchProgress } from '../../../family/family';
import { button, h, htmlEl, iconEl } from '../../../ui/dom';
import type { MuseumApp } from '../app';
import { CURIO } from '../curio';
import { dayKey, packsFor, packState } from '../packs';
import { DOOR_PICS } from '../doorPics';
import { PIP } from '../pip';
import { cratesToday, RANKS, rankOf, starCount, STARS } from '../records';
import { galleryColour } from './crate';

interface MapRoom { id: string; name: string; colour: string; packs: DiscoveryPack[] }

/** The six stages as a ring round a case, filled in as they are done. */
function ring(done: boolean[]): HTMLElement {
  const n = done.length, len = 100 / n;
  return htmlEl(`<svg class="mu-ring" viewBox="0 0 100 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${done.map((on, k) => `<circle cx="50" cy="50" r="46" fill="none" stroke="${on ? '#2EC4B6' : '#CBD5E1'}" stroke-width="7" stroke-linecap="round" pathLength="100" stroke-dasharray="${(len - 5).toFixed(2)} 100" transform="rotate(${-90 + ((k + 0.12) * 360) / n} 50 50)"/>`).join('')}</svg>`);
}

export function show(app: MuseumApp, inRoom?: string): void {
  const { child: c, young, s } = app;
  if (app.world) { s.main.replaceChildren(); app.world.enter(); return; }
  const packs = packsFor(c);
  const rooms: MapRoom[] = GALLERIES.map((g) => ({ id: g.id as string, name: young ? g.young : g.older, colour: g.colour, packs: packs.filter((p) => exhibitFor(p.id)?.gallery === g.id) }));
  rooms.push({ id: 'new', name: 'New Arrivals', colour: '#C9A7FF', packs: packs.filter((p) => !exhibitFor(p.id)) });
  const open = rooms.filter((r) => r.packs.length);

  const caseBtn = (p: DiscoveryPack) => {
    const st = packState(c, p);
    const n = app.doneCount(p), total = app.stagesOf(p).length;
    const b = h('button', { class: `mu-case disc-obj ${st === 'review' ? 'gold' : st}`, type: 'button', 'data-pack': p.id, style: `--c:${p.colour}`, 'aria-label': `${p.title}${st === 'gold' ? ', done' : st === 'new' ? ', new' : st === 'review' ? ', done' : `, ${n} of ${total} stages`}` },
      h('span', { class: 'mu-case-pic' }, ring(app.stagesOf(p).map((x) => app.stageDone(p, x))), h('span', { class: 'disc-obj-pic', html: p.icon })),
      h('b', {}, p.title),
      st === 'new' ? h('i', { class: 'disc-badge new' }, 'New') : null,
      h('span', { class: 'mu-case-stars', 'aria-hidden': 'true' }, ...STARS.map((_, k) => h('i', { class: k < starCount(app.rec(p)) ? 'on' : '' }, iconEl('star')))));
    b.addEventListener('click', () => { sfx('tap'); openPack(app, p); });
    return b;
  };

  const bubble = h('div', { class: 'nr-bubble mu-bubble', role: 'status' });
  const words = (text: string, first?: string) => { bubble.textContent = text; app.tell(text, first); };
  const map = h('div', { class: 'mu-map' });
  const foot = h('div', { class: 'mu-map-foot' });

  /** Zoomed in to one room, growing out of where it was on the map. */
  function zoom(r: MapRoom, from?: HTMLElement) {
    app.up = () => { sfx('whoosh'); whole(r.id); };
    const next = r.packs.find((p) => !app.rec(p).passed);
    const room = h('section', { class: 'mu-room', 'aria-label': r.name, style: `--g:${r.colour}`, 'data-room': r.id }, h('h3', {}, htmlEl(DOOR_PICS[r.id]), r.name), h('div', { class: 'mu-cases' }, ...r.packs.map(caseBtn)));
    if (from) {
      const a = map.getBoundingClientRect(), b = from.getBoundingClientRect();
      if (a.width) room.style.transformOrigin = `${(((b.left + b.width / 2 - a.left) / a.width) * 100).toFixed(1)}% ${(((b.top + b.height / 2 - a.top) / a.height) * 100).toFixed(1)}%`;
      room.classList.add('in');
    }
    map.className = 'mu-map zoomed';
    map.replaceChildren(room);
    foot.replaceChildren(button({ icon: 'back', label: young ? 'Map' : 'Back to the map', colour: 'white', onClick: () => whole(r.id) }));
    words(young ? (next ? `${r.name}! Tap a glass case!` : `${r.name}! You did them all!`) : next ? `${r.name}. ${app.curio.line('followMe', { pack: next.title })}` : `${r.name}. You have finished everything in here.`);
    const all = [...room.querySelectorAll<HTMLElement>('.mu-case')];
    (all.find((b) => b.dataset.pack === next?.id) ?? all[0])?.focus();
  }

  /** The whole map. */
  function whole(back?: string) {
    app.up = null;
    const roomBtn = (r: MapRoom) => {
      const done = r.packs.filter((p) => app.rec(p).passed).length;
      const b = h('button', { class: 'mu-room-btn', type: 'button', 'data-room': r.id, style: `--g:${r.colour}`, 'aria-label': `${r.name}: ${done} of ${r.packs.length} finished` },
        h('span', { class: 'mu-room-pic', html: DOOR_PICS[r.id] }), h('b', {}, r.name),
        h('span', { class: 'mu-room-lights', 'aria-hidden': 'true' }, ...r.packs.map((p) => { const st = packState(c, p); return h('i', { class: st === 'review' ? 'gold' : st === 'open' && !app.doneCount(p) ? 'new' : st }); })));
      b.addEventListener('click', () => { sfx('whoosh'); zoom(r, b); });
      return b;
    };
    const half = Math.ceil(open.length / 2);
    const crates = cratesToday(c);
    const mineBtn = h('button', { class: 'mu-stairs', type: 'button', 'aria-label': 'My Museum' }, h('span', { class: 'mu-steps-pic', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), iconEl('star'), h('b', {}, 'My Museum'));
    mineBtn.addEventListener('click', () => { sfx('tap'); app.go('mine'); });
    const passBtn = h('button', { class: 'mu-mine-btn pass', type: 'button', 'aria-label': `Explorer Passport. ${RANKS[rankOf(c)].name}` }, iconEl('book'), h('b', {}, 'Passport'), h('small', {}, `${packs.filter((p) => app.rec(p).stamped).length}/${packs.length}`));
    passBtn.addEventListener('click', () => { sfx('tap'); app.go('passport'); });
    const dock = crates.length ? h('section', { class: 'mu-dock', 'aria-label': 'Crate Dock' }, h('span', { class: 'mu-pip', html: PIP }), ...crates.map((p) => {
      const b = h('button', { class: 'mu-crate-btn', type: 'button', style: `--g:${galleryColour(p.id)}`, 'aria-label': 'Open a Mystery Crate' }, h('span', { class: 'mu-crate-box' }, h('b', {}, '?')));
      b.addEventListener('click', () => { sfx('tap'); app.go('crate', p); });
      return b;
    })) : null;
    const guide = h('button', { class: 'mu-guide', type: 'button', 'aria-label': 'Curio. Say it again' }, htmlEl(CURIO));
    guide.addEventListener('click', () => { sfx('hoot'); hello(); });
    map.className = `mu-map n${open.length}`;
    map.replaceChildren(h('div', { class: 'mu-side' }, ...open.slice(0, half).map(roomBtn)), h('div', { class: 'mu-atrium' }, guide, mineBtn), h('div', { class: 'mu-side' }, ...open.slice(half).map(roomBtn)));
    foot.replaceChildren(...[dock, passBtn].filter((x): x is HTMLElement => !!x));
    const line = packs.length ? app.curio.line('helloMap', { name: c.displayName }) : 'The museum is closed today. A grown-up can open the exhibits.';
    const extra = crates.length ? ` ${app.curio.line(crates.length > 1 ? 'cratesArrive' : 'crateArrives')}` : '';
    const hello = () => words(line, line + extra);
    if (back) { bubble.textContent = line; s.setAgain(hello); } else hello();
    const all = [...map.querySelectorAll<HTMLElement>('.mu-room-btn')];
    (all.find((b) => b.dataset.room === back) ?? all[0])?.focus();
  }

  s.main.replaceChildren(h('div', { class: 'mu-hall map' }, map, h('div', { class: 'mu-foot' }, h('div', { class: 'mu-crew' }, bubble), foot)));
  const r = open.find((x) => x.id === inRoom);
  if (r) zoom(r); else whole();
}

/** Opens an exhibit. */
export function openPack(app: MuseumApp, p: DiscoveryPack): void {
  const d = app.rec(p);
  if (!d.opened) { d.opened = dayKey(); touchProgress(app.child.key); }
  app.go('exhibit', p);
}
