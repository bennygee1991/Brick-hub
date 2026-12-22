/**
 * The frame round every Play game: short arcade games that use skills already
 * learnt. The frame keeps the score, the goal, the stars and the best, so a
 * game only has to be a game.
 *
 * Rules for every game: no lives and no game over; wrong picks bounce off with
 * a soft boop; one finger only; and for the youngest no clock (the game ends
 * after so many answers) and nothing to tap smaller than 72 px.
 */
import { dress } from '../../core/spriteImage';
import { sfx } from '../../core/audio';
import { isCalm } from '../../core/calm';
import { progressFor, settingsFor, touchProgress, type Child, type Ticket } from '../../family/family';
import { button, h, htmlEl } from '../../ui/dom';
import type { ActivityId } from '../activities';
import { pickSkill } from '../adaptive';
import { confettiBurst, fanfare } from '../celebrate';
import { countRound, shell } from '../practice';
import { skillById, type Question, type Rng, type Skill } from '../questions';
import type { RoundSummary } from '../round';
import { SUBJECT_OF, levelFor } from '../learning';
import { scoreAnswer } from '../scoring';
import { hush, speak } from '../speech';
import { starRow, type Stars } from '../stars';
import { award } from '../stickers';
import type { Track, WorldCtx } from '../worlds/world';

export interface PlayApi {
  /** A question from the game's skills, the ones most in need of practice more often. */
  question(): Question;
  /** Every answer goes through here, so today's goal, the skills and the facts all count. */
  answer(q: Question, given: string, ok: boolean, secs: number): void;
  /** The game is over. */
  end(score: number): void;
  /** Says something, and "say it again" says it too. */
  say(text: string): void;
}
export interface PlayGame {
  id: string;
  name: string;
  /** Its picture (SVG), also used for its sticker. */
  icon: string;
  colour: string;
  /** Winning this station's part opens the game (it can differ for each map). */
  unlockAfter: string | Record<Track, string>;
  /** Which skills it asks about (ctx.openSkills() has those of every open station). */
  skills(ctx: WorldCtx): string[];
  /** The stars for a score. Finishing is always at least one. */
  stars(score: number, young: boolean): Stars;
  /** The score in words, if the number alone wouldn't mean much. A higher score is always the better one. */
  show?(score: number): string;
  start(el: HTMLElement, api: PlayApi, o: { young: boolean; calm: boolean; child: Child }): () => void;
}

export const playBest = (c: Child, id: string): number | undefined => progressFor(c.key).bests[`play:${id}`];
export const playSticker = (world: string, id: string): string => `${world}:play:${id}`;

export interface PlayOpts { child: Child; world: string; activity: ActivityId; game: PlayGame; ctx: WorldCtx; rng?: Rng; onClose(sum: RoundSummary): void }

export function openPlay(parent: HTMLElement, o: PlayOpts): () => void {
  const { child: c, game, ctx } = o, young = ctx.young, set = settingsFor(c.key), rng = o.rng ?? Math.random;
  const skills = [...new Set(game.skills(ctx))].map((id) => skillById(id)).filter((s): s is Skill => !!s);
  let ticket: Ticket | null = null, right = 0, wrong = 0, over = false, closed = false;
  const s = shell(parent, { title: game.name, icon: game.icon, colour: game.colour, young, cls: `play-game play-${o.world} ${set.access?.bigText ? 'access-big' : ''}`, onClose: () => close({ early: true }) });
  const el = h('div', { class: 'play-area' });
  s.main.classList.add('play-main');
  s.main.append(el);
  const shown = (n: number) => game.show?.(n) ?? `${n}`;
  const say = (text: string) => { s.setAgain(() => void speak(text)); void speak(text); };

  function close(extra: Partial<RoundSummary> = {}) {
    if (closed) return;
    closed = true;
    if (!over) { over = true; stop(); }
    s.close();
    o.onClose({ right, wrong, ticket, total: right + wrong, ...extra });
  }

  const api: PlayApi = {
    question: () => pickSkill(progressFor(c.key), skills, rng).gen(rng, levelFor(progressFor(c.key), set, SUBJECT_OF[o.activity] ?? 'number')),
    answer(q, _given, ok, secs) {
      if (over) return;
      if (ok) right++; else wrong++;
      const got = scoreAnswer(c, q, { activity: o.activity, firstTry: ok, miss: !ok, secs, young });
      if (got.ticket) { ticket = got.ticket; s.toast('You earned a train ticket!'); sfx('cheer'); }
    },
    end(score) {
      if (over) return;
      over = true;
      stop();
      ticket = countRound(c) ?? ticket;
      const had = playBest(c, game.id), stars = game.stars(score, young);
      if (had === undefined || score > had) { progressFor(c.key).bests[`play:${game.id}`] = score; touchProgress(c.key); }
      award(c, playSticker(o.world, game.id), { art: game.icon, kind: 'special' });
      // Only ever against their own best
      const newBest = had !== undefined && score > had;
      const headline = stars === 3 ? 'Wow! Three stars!' : stars === 2 ? 'Brilliant playing!' : 'Good playing!';
      const back = button({ icon: 'back', label: 'Map', colour: 'blue', big: true, onClick: () => close() });
      const again = button({ icon: 'again', label: 'Again', colour: 'green', big: true, onClick: () => close({ again: true }) });
      s.main.classList.remove('play-main');
      s.main.replaceChildren(h('div', { class: 'hw-end' }, h('div', { class: 'hw-big' }, headline), starRow(stars),
        h('div', { class: 'hw-best' }, newBest ? `New best: ${shown(score).replace(/!$/, '')}!` : shown(score), !newBest && had !== undefined ? h('small', {}, ` Best: ${shown(Math.max(had, score))}`) : null),
        h('div', { class: 'row' }, back, ticket ? null : again)));
      confettiBurst(s.box, { amount: stars * 20 });
      fanfare('part');
      say(newBest ? `${headline} A new best!` : headline);
      back.focus();
    },
    say,
  };
  let stopGame: (() => void) | null = null, stopped = false;
  function stop() { stopped = true; stopGame?.(); stopGame = null; hush(); }
  stopGame = game.start(el, api, { young, calm: isCalm(), child: c });
  // A game that ended before it had finished starting
  if (stopped) { stopGame?.(); stopGame = null; }
  if (location.search.includes('test')) (window as unknown as Record<string, unknown>).__play = { api, id: game.id };
  return () => { if (closed) return; closed = true; if (!over) { over = true; stop(); } s.close(); };
}

/** The games on a world's shelf. Locked ones wear a padlock and say what opens them. */
export function playMenu(o: { games: PlayGame[]; open(g: PlayGame): boolean; opens(g: PlayGame): string; say(t: string): void; play(g: PlayGame): void; child: Child; padlock: string }): HTMLElement {
  const menu = h('div', { class: 'play-menu' }, ...o.games.map((g) => {
    const on = o.open(g), best = playBest(o.child, g.id);
    const b = h('button', { class: `play-card${on ? '' : ' locked'}`, type: 'button', 'data-play': g.id, style: `--act:${g.colour}`, 'aria-label': on ? g.name : `${g.name}, locked. ${o.opens(g)}` },
      htmlEl(g.icon), h('b', {}, g.name), on ? h('small', {}, best === undefined ? 'New!' : `Best: ${g.show?.(best) ?? best}`) : htmlEl(o.padlock));
    b.addEventListener('click', () => { sfx('tap'); if (on) o.play(g); else o.say(o.opens(g)); });
    return b;
  }));
  void dress(menu);
  return menu;
}
