/** Opens a stage (or a mini game) with everything it needs. */
import { exhibitFor, type Exhibit, type Stage } from '../../../discovery/exhibits';
import { miniGame } from '../../../discovery/minigames';
import { photosFor } from '../../../discovery/photos';
import type { DiscoveryPack } from '../../../discovery/types';
import { touchProgress } from '../../../family/family';
import { button, h } from '../../../ui/dom';
import { endCard } from '../../practice';
import type { MuseumApp } from '../app';
import { PLAY } from '../minigames';
import { create, experiment, investigate, type StageCtx } from '../stages';

function context(app: MuseumApp, p: DiscoveryPack, done: (made?: number[]) => void): StageCtx {
  const plan = app.plan();
  const { alive, later } = app;
  return {
    s: app.s, young: plan.easy, r: app.rng, curio: app.curio, plan, alive, later,
    say: (t) => { if (alive()) void app.say(t); },
    answered: (first, secs) => { app.answered(first, secs); },
    note(key) {
      const d = app.rec(p);
      d.notebook = [...(d.notebook ?? []).filter((k) => k !== key), key].slice(-16);
      touchProgress(app.child.key);
    },
    done: (made) => { if (alive()) done(made); },
  };
}

export function show(app: MuseumApp, p: DiscoveryPack, st: Stage): void {
  const e: Exhibit | undefined = exhibitFor(p.id);
  if (st === 'meet') return app.go('meet', p);
  if (st === 'explore') return app.go('card', p, 0);
  if (st === 'discover') return app.go('quiz', p);
  if (!e) return app.go('exhibit', p);
  app.up = () => app.go('exhibit', p);
  const ctx = context(app, p, (made) => app.stageThen(p, st, made));
  if (st === 'investigate') investigate(ctx, e);
  else if (st === 'experiment') experiment(ctx, e);
  else create(ctx, e);
}

export function meet(app: MuseumApp, p: DiscoveryPack): void {
  const { s } = app;
  app.up = () => app.go('exhibit', p);
  const e = exhibitFor(p.id), easy = app.plan().easy;
  const text = e ? (easy ? e.meet.young : e.meet.older) : easy ? `Hello! I'm Curio. Let's find out about ${p.title.toLowerCase()}!` : `Welcome! I'm Curio, your guide. Let's find out about ${p.title.toLowerCase()}.`;
  const photo = photosFor(p.id)[0];
  const go = button({ icon: 'play', label: "Let's explore!", colour: 'green', big: true, onClick: () => app.stageThen(p, 'meet') });
  s.main.replaceChildren(h('div', { class: 'mu-stage mu-meet', style: `--c:${p.colour}` },
    photo ? h('figure', { class: 'mu-photo big' }, h('img', { src: photo.src, alt: photo.alt }), h('figcaption', {}, easy ? '' : photo.caption)) : h('div', { class: 'mu-ex-icon big', html: p.icon }),
    h('div', { class: 'mu-meet-words' }, h('h2', {}, p.title), app.bubble(text), h('div', { class: 'row' }, go))));
  app.tell(text);
  go.focus();
}

/** A mini game: always open, just for fun, with up to three play stars (the best is kept). */
export function game(app: MuseumApp, p: DiscoveryPack, id: string): void {
  const g = miniGame(id), play = PLAY[id];
  if (!g || !play) return app.go('exhibit', p);
  app.up = () => app.go('exhibit', p);
  play({
    ...context(app, p, () => app.go('exhibit', p)), game: g, child: app.child,
    finish(right, total) {
      if (!app.alive()) return;
      const stars = right >= total ? 3 : right >= total * 0.6 ? 2 : 1;
      const d = app.rec(p), best = (d.play ??= {});
      best[id] = Math.max(best[id] ?? 0, stars);
      touchProgress(app.child.key);
      endCard(app.s, { right: stars, total: 3, headline: stars === 3 ? 'Three stars!' : 'Well played!', ticket: null, onBack: () => app.go('exhibit', p), onAgain: () => app.go('game', p, id) });
    },
  });
}
