/** One exhibit: its picture, Curio, and the stages as a trail. */
import { sfx } from '../../../core/audio';
import { exhibitFor, GALLERIES, STAGE_ABOUT, STAGE_NAMES, type Stage } from '../../../discovery/exhibits';
import { miniGame, type MiniGame } from '../../../discovery/minigames';
import { photosFor } from '../../../discovery/photos';
import type { DiscoveryPack } from '../../../discovery/types';
import { button, h, iconEl } from '../../../ui/dom';
import type { MuseumApp } from '../app';
import { starCount } from '../records';
import { starRow } from './passport';

export function show(app: MuseumApp, p: DiscoveryPack, focus?: Stage): void {
  const { young, s } = app;
  app.up = () => app.go('hall');
  const e = exhibitFor(p.id);
  const list = app.stagesOf(p);
  const next = list.find((st) => !app.stageDone(p, st));
  const photo = photosFor(p.id)[0];
  const step = (o: { id: string; cls: string; label: string; badge: HTMLElement | string; name: string; about: string; tap(): void }) => {
    const b = h('button', { class: `nr-mission mu-step ${o.cls}`, type: 'button', 'data-stage': o.id, 'aria-label': o.label },
      h('span', { class: 'mu-step-n' }, o.badge), h('span', { class: 'nr-mission-words' }, h('b', {}, o.name), h('small', {}, o.about)));
    b.addEventListener('click', () => { sfx('tap'); o.tap(); });
    return b;
  };
  const rows = list.map((st, k) => {
    const open = app.stageOpen(p, k), done = app.stageDone(p, st);
    return step({
      id: st, cls: `${done ? 'ticked' : ''} ${st === next ? 'next' : ''} ${open ? '' : 'locked'}`,
      label: `${k + 1}. ${STAGE_NAMES[st]}${done ? ', done' : open ? '' : ', locked'}`,
      badge: done ? iconEl('tick') : String(k + 1), name: STAGE_NAMES[st], about: young ? STAGE_ABOUT[st].young : STAGE_ABOUT[st].older,
      tap: () => {
        if (!open) { void app.say(young ? "Let's do the one before first!" : `Finish ${STAGE_NAMES[list[k - 1]]} first.`); return; }
        app.go('stage', p, st);
      },
    });
  });
  // The mini games are always open: they are there for fun
  const plays = (e?.miniGames ?? []).map(miniGame).filter((g): g is MiniGame => !!g).map((g) => {
    const stars = app.rec(p).play?.[g.id] ?? 0;
    const title = young ? g.title.young : g.title.older;
    const b = step({ id: 'play', cls: 'play', label: `Play: ${title}${stars ? `, ${stars} of 3 stars` : ''}`, badge: iconEl('play'), name: title, about: '', tap: () => app.go('game', p, g.id) });
    b.dataset.game = g.id;
    b.querySelector('small')!.replaceChildren(...[0, 1, 2].map((k) => h('i', { class: `mu-play-star ${k < stars ? 'on' : ''}` }, iconEl('star'))));
    return b;
  });
  const line = next ? app.curio.line('nextStage', { do: next === 'meet' ? 'say hello' : `do ${STAGE_NAMES[next]}`, stage: STAGE_NAMES[next], about: STAGE_ABOUT[next].older }) : app.curio.line('allDone', { pack: p.title });
  // Between two stages is the place for a joke, now and then
  const joke = focus && next && next !== list[0] ? app.curio.joke() : null;
  const say = joke ? `${joke} ${line}` : line;
  const stamp = starCount(app.rec(p)) === 3 && !app.rec(p).stamped
    ? button({ icon: 'star', label: 'Stamp my Passport!', colour: 'orange', onClick: () => app.go('passport', p.id) }) : null;
  const back = button({ icon: 'back', label: 'Museum', colour: 'white', onClick: () => app.go('hall') });
  const room = e && GALLERIES.find((g) => g.id === e.gallery)!;
  s.main.replaceChildren(h('div', { class: 'mu-exhibit nr-planet-main', style: `--c:${p.colour}` },
    h('div', { class: 'mu-ex-left' },
      photo ? h('figure', { class: 'mu-photo' }, h('img', { src: photo.src, alt: photo.alt })) : h('div', { class: 'mu-ex-icon', html: p.icon }),
      h('h2', {}, p.title),
      room ? h('small', { class: 'nr-about' }, young ? room.young : room.older) : null, starRow(app, p),
      app.bubble(say), h('div', { class: 'row' }, stamp, back)),
    h('div', { class: 'nr-missions mu-steps' }, ...rows, ...plays)));
  app.tell(say);
  (rows[list.indexOf(focus ?? next ?? 'discover')] ?? rows[0]).focus();
}
