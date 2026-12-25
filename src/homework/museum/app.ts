/**
 * The museum's middle: who is visiting, what they have done, and the way from
 * one screen to the next. Each screen lives in screens/ and exports `show`.
 *
 * Every screen has a "life". Going anywhere else ends it: its waiting timers
 * are cleared, and anything still on its way (the end of a spoken line, say)
 * can ask `alive()` first. So nothing from a screen the child has left can
 * ever pull them back, or speak over what they are doing now.
 */
import { sfx } from '../../core/audio';
import { exhibitFor, STAGES, type Stage } from '../../discovery/exhibits';
import type { DiscoveryPack } from '../../discovery/types';
import { progressFor, settingsFor, touchProgress, type Child, type DiscoveryRecord, type Ticket } from '../../family/family';
import { h, htmlEl } from '../../ui/dom';
import { noteAnswer } from '../learning';
import { countAnswer, type Shell } from '../practice';
import { hush, speak } from '../speech';
import { babble, CURIO } from './curio';
import { curioVoice, type CurioVoice } from './curioLines';
import { onSpeaking } from '../../core/speak';
import { museumLevel, planFor, type MuseumPlan } from './levels';
import { dayKey } from './packs';
import { fillRecord, rankOf } from './records';
import * as crate from './screens/crate';
import * as exhibit from './screens/exhibit';
import * as explore from './screens/explore';
import * as hall from './screens/hall';
import * as mine from './screens/mine';
import * as passport from './screens/passport';
import * as quiz from './screens/quiz';
import * as stage from './screens/stage';
import { freshStreak } from './juice';
import type { MuseumWorld } from './world3d';

const SCREENS = {
  hall: hall.show, exhibit: exhibit.show, stage: stage.show, meet: stage.meet, game: stage.game,
  card: explore.card, photos: explore.photos, tryIt: explore.tryIt, quiz: quiz.show, mine: mine.show,
  passport: passport.show, rank: passport.rankUp, crate: crate.show,
};
type Screens = typeof SCREENS;
export type ScreenId = keyof Screens;
type Args<K extends ScreenId> = Screens[K] extends (app: MuseumApp, ...a: infer A) => void ? A : never;

export interface Life {
  /** False once the child has gone to another screen, or home. */
  alive(): boolean;
  /** A timer that goes when the screen goes. */
  later(fn: () => void, ms: number): void;
}

export interface MuseumApp extends Life {
  child: Child;
  young: boolean;
  rng: () => number;
  /** What Curio says, and his jokes. */
  curio: CurioVoice;
  s: Shell;
  /** The museum to walk round, when this device can show it (none: the flat hall). */
  world: MuseumWorld | null;
  /** The train ticket earned on this visit, if any. */
  ticket: Ticket | null;
  /** Where Back and Escape go from here (none: out of the museum). */
  up: (() => void) | null;
  /** What the left and right arrows and the number keys do here. */
  onArrow: ((dir: -1 | 1) => void) | null;
  onDigit: ((n: number) => void) | null;
  go<K extends ScreenId>(id: K, ...args: Args<K>): void;
  plan(): MuseumPlan;
  say(text: string, o?: { queue?: boolean }): Promise<unknown>;
  /** Says it now, and again from the speaker button. */
  tell(text: string, first?: string): void;
  bubble(text: string): HTMLElement;
  answered(first: boolean, secs: number): boolean;
  gotTicket(t: Ticket | null): boolean;
  rec(p: DiscoveryPack): DiscoveryRecord;
  stagesOf(p: DiscoveryPack): Stage[];
  stageDone(p: DiscoveryPack, st: Stage): boolean;
  stageOpen(p: DiscoveryPack, k: number): boolean;
  doneCount(p: DiscoveryPack): number;
  markStage(p: DiscoveryPack, st: Stage, made?: number[]): void;
  /** After a stage: back to the exhibit, with the next stage ready. */
  stageThen(p: DiscoveryPack, st: Stage, made?: number[]): void;
  close(): void;
}

export function museumApp(child: Child, s: Shell, rng: () => number): MuseumApp {
  const young = child.track === 'rocket';
  let token = 0, closed = false;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const endLife = () => { token++; timers.forEach(clearTimeout); timers.clear(); };

  freshStreak();
  // Curio bobs, wherever he is on the screen, while anybody is talking
  const offTalk = onSpeaking((on) => s.box.parentElement?.classList.toggle('curio-talks', on));
  /** In the 3D museum the hall is the museum itself, and everything else is a panel over it. */
  const panel = (on: boolean) => { if (!app.world) return; if (on) app.world.cover(s.box); s.box.classList.toggle('mu3-away', !on); };
  const app: MuseumApp = {
    child, young, rng, s, world: null, curio: curioVoice(young, rng), ticket: null, up: null, onArrow: null, onDigit: null,
    alive: () => !closed,
    later: () => {},
    go(id, ...args) {
      if (closed) return;
      endLife();
      const mine = token;
      app.alive = () => !closed && token === mine;
      const { alive } = app;
      app.later = (fn, ms) => {
        if (!alive()) return;
        const t = setTimeout(() => { timers.delete(t); if (alive()) fn(); }, ms);
        timers.add(t);
      };
      // A new rank is told on the way to the next quiet screen
      if ((id === 'hall' || id === 'exhibit') && rankOf(child) > (progressFor(child.key).museum?.rank ?? 0)) { panel(true); passport.rankUp(app, () => app.go(id, ...args)); return; }
      app.up = null; app.onArrow = null; app.onDigit = null;
      panel(id !== 'hall');
      s.head.querySelector('.hw-pips')?.remove();
      (SCREENS[id] as (a: MuseumApp, ...x: unknown[]) => void)(app, ...args);
    },
    plan: () => planFor(museumLevel(child), young),
    say: (text, o) => { if (closed) return Promise.resolve(); babble(text); return speak(text, o); },
    tell(text, first) { s.setAgain(() => void app.say(text)); void app.say(first ?? text); },
    bubble: (text) => h('div', { class: 'mu-crew' }, htmlEl(CURIO), h('div', { class: 'nr-bubble mu-bubble', role: 'status' }, text)),
    answered(first, secs) {
      noteAnswer(progressFor(child.key), settingsFor(child.key), 'discovery', first);
      return app.gotTicket(countAnswer(child, first, secs, 'discover'));
    },
    gotTicket(t) {
      if (!t) return false;
      app.ticket = t;
      if (!closed) { s.toast('You earned a train ticket!'); sfx('cheer'); }
      return true;
    },
    rec: (p) => fillRecord(progressFor(child.key).discovery![p.id] ??= { best: 0 }, p.id),
    stagesOf: (p) => (exhibitFor(p.id) ? [...STAGES] : ['meet', 'explore', 'discover']),
    stageDone: (p, st) => !!app.rec(p).stages?.[st] || (st === 'discover' && !!app.rec(p).passed),
    stageOpen: (p, k) => k === 0 || !!app.rec(p).passed || app.stageDone(p, app.stagesOf(p)[k - 1]),
    doneCount: (p) => app.stagesOf(p).filter((st) => app.stageDone(p, st)).length,
    markStage(p, st, made) {
      const d = app.rec(p);
      (d.stages ??= {})[st] = d.stages[st] ?? dayKey();
      if (made) d.made = made;
      touchProgress(child.key);
    },
    stageThen(p, st, made) {
      app.markStage(p, st, made);
      const list = app.stagesOf(p);
      app.go('exhibit', p, list[list.indexOf(st) + 1]);
    },
    close() { if (closed) return; closed = true; endLife(); hush(); offTalk(); s.box.parentElement?.classList.remove('curio-talks'); app.world?.dispose(); s.close(); },
  };
  return app;
}
