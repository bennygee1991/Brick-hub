/**
 * A learning world: a map of stations (planets, machines, places), each with
 * the same teaching journey: Watch (a worked example, step by step), Together
 * (guided practice with clues that never give the answer away), On my own (the
 * mission: two thirds right earns a part and opens the next station) and
 * Extra (an optional stretch). Number Rocket and the Times Tables workshop are
 * both worlds; each brings its own look, characters, words and reward.
 *
 * Year R and Year 3 see the same stations with their own maths and stories.
 */
import { sfx } from '../../core/audio';
import { PAL } from '../../core/palette';
import { progressFor, settingsFor, touchProgress, type Child, type Progress, type Ticket } from '../../family/family';
import { button, h, htmlEl } from '../../ui/dom';
import type { ActivityId } from '../activities';
import { pickSkill } from '../adaptive';
import { SUBJECT_OF, levelFor } from '../learning';
import { celebrate, confettiBurst, fanfare } from '../celebrate';
import { shell, type Shell } from '../practice';
import { shuffle, skillById, type Question, type Rng, type Skill, type Visual } from '../questions';
import { openRound, type RoundOpts, type RoundSource, type RoundSummary } from '../round';
import { openPlay, playMenu, type PlayGame } from '../play/play';
import { COVER_LOCK } from './locked';
import type { SkinId } from '../skins/skin';
import { hush, speak } from '../speech';
import { award, showStickers, type StickerKind } from '../stickers';
import { passMark, smallStars, starRow, starsFor } from '../stars';
import { visualSvg } from '../visuals';

export type Track = 'R' | '3';
export type Mission = 'together' | 'own' | 'extra';
export const MISSION_SIZE: Record<Mission, number> = { together: 5, own: 6, extra: 4 };
export const PASS = passMark;
export const trackOf = (yearGroup: string): Track => (yearGroup === 'R' || yearGroup === '1' || yearGroup === '2' ? 'R' : '3');

export interface ExampleStep {
  /** Written big (readers) and said. */
  text?: string;
  say: string;
  /** Change the picture for this step. */
  visual?: Visual;
  /** Count the picture's items out loud, lighting each one. */
  count?: boolean;
}
export interface Example { visual: Visual; steps: ExampleStep[] }

export interface Side {
  /** What this station is about, in a few words (for grown-ups and readers). */
  about: string;
  /** What the child is learning to do here, in plain words for the grown-ups' page. */
  goals: string[];
  /** The guide's story, said when the station opens. */
  story: string;
  skills: string[];
  extra: string[];
  example: Example;
}

export interface Station {
  id: string;
  name: string;
  /** Short name for the map label. */
  short: string;
  part: { id: string; name: string };
  /** A station can be for one year group only (Maths Quest's maps differ); the rest have both. */
  R?: Side;
  '3'?: Side;
}

/** What a child has done at one station (kept in their homework progress). */
export interface StationRecord {
  watched?: boolean; together?: number; own?: number; extra?: number; part?: string;
  /** The most stars (1 to 3) each mission has been given. Only ever goes up. */
  stars?: Partial<Record<Mission, number>>;
}

/** A sticker that isn't one of the three at every station. */
/** Someone who can be asked to do something: 'wave', 'cheer', 'point', 'think', 'oops', 'count_point'. What they can't do, they leave out. */
export interface Actor { el: Element; act(name: string): void }
export interface StickerSpec { id: string; name: string; art: string; how: string }

export interface WorldCtx {
  child: Child;
  parent: HTMLElement;
  track: Track;
  young: boolean;
  shell: Shell;
  say(text: string): void;
  /** A round of questions over the world (the world hides while it runs, then shows the map again). */
  round(o: Omit<RoundOpts, 'child' | 'onClose'>): void;
  /** Another screen over the world (e.g. the tables picker); call back when it closes. */
  cover(open: (done: (sum: { ticket: Ticket | null; again?: boolean }) => void) => () => void): void;
  /** A mix of every open station's skills. */
  mixSource(total: number, name: string, intro: string): RoundSource;
  map(): void;
  /** Straight into a station's mission. */
  mission(station: string, kind: Mission): void;
  stationsOpen(): number[];
  /** Every skill of the open stations (for Play games). */
  openSkills(): string[];
}

export interface WorldConfig<S extends Station> {
  /** Test hook name, and the key it saves under in progress. */
  id: 'rocket' | 'workshop' | 'quest';
  title: string;
  icon: string;
  colour: string;
  /** Classes on the world and on its rounds, for the look. */
  theme: string;
  roundCls: string;
  /** Short arcade games, each opened by winning a station's part. */
  games?: PlayGame[];
  /** A picture of its own for each station's three stickers (otherwise the station itself). */
  stickerArt?(st: S, kind: 'watch' | 'mission' | 'extra', track: Track): string;
  /** Every station's stickers, when they aren't the usual three (watched, mission, extra). `earned` gives the ones beyond the mission and the extra. */
  stationStickers?(st: S, track: Track): StickerSpec[];
  /** What its first page in the Sticker Book is called (default: the title). */
  pageName?(track: Track): string;
  /** Its other stickers, and which of them have been earned so far. */
  specials?(track: Track, c?: Child, have?: Record<string, string>): StickerSpec[];
  earned?(p: Progress, track: Track): StickerSpec[];
  /** The little scene above every round's question. */
  skin?: SkinId;
  activity: ActivityId;
  stations: S[];
  /** Where each station sits on the map, as % of the map's width and height (one list, or one per year group). */
  spots: [number, number][] | Record<Track, [number, number][]>;
  /** The optional last step's name and note (default "Extra", "A tricky bonus mission"). */
  extra?: { name: string; note: string; intro: string };
  /** The last step's rounds, when they are more than a mix of the `extra` skills. `finish` adds up a round that was played in two sittings. */
  extraRound?(c: Child, st: S, track: Track): { source: RoundSource; finish(sum: RoundSummary): RoundSummary } | null;
  /** Something the guide would rather say on the map just now. */
  greet?(ctx: WorldCtx): string | null;
  /** Retell a question borrowed from another world in this world's words and pictures. */
  retell?(q: Question): Question;
  art(st: S, locked: boolean): string;
  /** The guide and the helper as moving characters. Left out, their drawings are used. `voice`: is the reading voice theirs on this screen? */
  actors?: Record<'guide' | 'helper', (screen: 'map' | 'games' | 'station' | 'watch', voice: boolean) => Actor>;
  /** The reward as a moving picture, for the page where a part has just been won. Left out, `reward` is used. */
  rewardPicture?(parts: Set<string>, won: string, child: Child): Element;
  /** A finished picture to show instead on the map and on the station's own page (`big`). */
  picture?(st: S, locked: boolean, big: boolean): HTMLElement;
  colourOf(st: S): string;
  guide: string;
  helper: string;
  helperName: string;
  reward(parts: Set<string>, glow: string | undefined, stations: Station[], child: Child): string;
  /** The reward in the dock, if it's more than a picture (the robot can be tapped). */
  rewardBox?(ctx: WorldCtx, parts: Set<string>): HTMLElement;
  /** What a part is called for this child ("Rivet's arms"). */
  partName?(c: Child, st: Station): string;
  /** Something to do before the map shows (naming the robot). True while it's up. */
  before?(ctx: WorldCtx, parts: Set<string>): boolean;
  /** The first look at the map after winning the last part. */
  parade?(ctx: WorldCtx, area: HTMLElement, spots: [number, number][]): void;
  /** Something that waits by the station to visit next (a little ship). */
  marker?: string;
  /** Paints the map itself, in place of the plain dashed line between stations. `done`: which stations are finished. */
  mapArt?(area: HTMLElement, spots: [number, number][], done: boolean[]): void;
  /** Anything more on the map, each time it is shown. */
  onMap?(ctx: WorldCtx, area: HTMLElement): void;
  /** Background decoration (stars, gears). */
  backdrop?(box: HTMLElement): void;
  allOpen(c: Child): boolean;
  words: {
    welcome(young: boolean, first: S): string;
    next(young: boolean, st: S, left: number): string;
    allDone(young: boolean, c: Child): string;
    locked(young: boolean, prev: S): string;
    /** "mended" / "built" */
    got: string;
    ready: string | ((c: Child) => string);
    ownIntro: string;
  };
  /** Buttons for the dock beside the reward (free play, a tables picker, a progress board). */
  dock(ctx: WorldCtx): HTMLElement[];
}

export function worldStore(p: Progress, id: string): Record<string, StationRecord> {
  const w = p as unknown as Record<string, Record<string, StationRecord> | undefined>;
  return (w[id] ??= {});
}
const peekStore = (p: Progress, id: string) => (p as unknown as Record<string, Record<string, StationRecord> | undefined>)[id];

export const stationRecord = (c: Child, world: string, track: Track, id: string): StationRecord => (worldStore(progressFor(c.key), world)[`${track}:${id}`] ??= {});
const peek = (c: Child, world: string, track: Track, id: string): StationRecord => peekStore(progressFor(c.key), world)?.[`${track}:${id}`] ?? {};

/** Skills an extra mission shares with the station's own missions. There should be none, or the extra is just a re-run. */
export const repeats = (d: Pick<Side, 'skills' | 'extra'>): string[] => d.extra.filter((x) => d.skills.includes(x));
/** The stations a year group sees, in map order. */
export const stationsFor = <S extends Station>(cfg: WorldConfig<S>, track: Track): S[] => cfg.stations.filter((st) => st[track]);
export const spotsFor = (cfg: WorldConfig<Station>, track: Track): [number, number][] => (Array.isArray(cfg.spots) ? cfg.spots : cfg.spots[track]);
export const partName = (cfg: WorldConfig<Station>, c: Child, st: Station): string => cfg.partName?.(c, st) ?? st.part.name;
export const sideOf = (st: Station, track: Track): Side => st[track]!;

export function stationOpen(cfg: WorldConfig<Station>, c: Child, track: Track, i: number): boolean {
  if (i === 0 || cfg.allOpen(c)) return true;
  const all = stationsFor(cfg, track), got = (k: number) => !!peek(c, cfg.id, track, all[k].id).part;
  // A finished place stays open, even when a new one has since been added before it
  return got(i) || got(i - 1);
}

/** The best stars for a mission. Ones played before stars were kept are worked out from the best score. */
export function missionStars(rec: StationRecord, kind: Mission, young: boolean): number {
  const best = rec[kind];
  return rec.stars?.[kind] ?? (best === undefined ? 0 : starsFor(best, MISSION_SIZE[kind], young));
}

export function partsGot(cfg: WorldConfig<Station>, c: Child, track: Track): Set<string> {
  return new Set(stationsFor(cfg, track).filter((st) => peek(c, cfg.id, track, st.id).part).map((st) => st.part.id));
}

const skillsOf = (ids: string[]): Skill[] => ids.map((id) => skillById(id)).filter((s): s is Skill => !!s);

/** A toy joystick. */
const PLAY_ICON = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="38" width="48" height="18" rx="8" fill="${PAL.pink}" stroke="${PAL.ink}" stroke-width="4"/><path d="M30 38V20" stroke="${PAL.ink}" stroke-width="6" stroke-linecap="round"/><circle cx="30" cy="16" r="10" fill="${PAL.yellow}" stroke="${PAL.ink}" stroke-width="4"/><circle cx="46" cy="46" r="4" fill="${PAL.white}"/></svg>`;
export const MISSION_ICONS = {
  watch: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M4 32c8-14 18-20 28-20s20 6 28 20c-8 14-18 20-28 20S12 46 4 32z" fill="#fff" stroke="#23324A" stroke-width="4"/><circle cx="32" cy="32" r="11" fill="#3BA7E8" stroke="#23324A" stroke-width="4"/><circle cx="32" cy="32" r="4" fill="#23324A"/></svg>`,
  together: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="22" cy="20" r="9" fill="#F5A524" stroke="#23324A" stroke-width="4"/><circle cx="44" cy="22" r="8" fill="#3BA7E8" stroke="#23324A" stroke-width="4"/><path d="M8 56c0-12 6-20 14-20s14 8 14 20zM30 56c0-10 6-18 14-18s14 8 14 18z" fill="#fff" stroke="#23324A" stroke-width="4"/></svg>`,
  own: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4l8 17 18 2-13 13 4 19-17-9-17 9 4-19L6 23l18-2z" fill="#FFD84D" stroke="#23324A" stroke-width="4" stroke-linejoin="round"/></svg>`,
  extra: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6l7 14 15 2-11 11 3 15-14-7-14 7 3-15L10 22l15-2z" fill="#C9A7FF" stroke="#23324A" stroke-width="4" stroke-linejoin="round"/><path d="M50 40v16M42 48h16" stroke="#7BC74D" stroke-width="6" stroke-linecap="round"/></svg>`,
};

/** The questions of one mission, in a fair order that comes from the round's own dice: the same dice give the same round. */
export function missionPicker(c: Child, activity: ActivityId, kind: Mission | 'fly', skills: Skill[]): (index: number, rng: Rng) => Question {
  let order: Skill[] | null = null;
  return (index, rng) => {
    const all = (order ??= shuffle(rng, [...skills]));
    const level = levelFor(progressFor(c.key), settingsFor(c.key), SUBJECT_OF[activity] ?? 'number');
    // Together goes round every skill in turn; On my own is half what the child needs most, half round the station
    if (kind === 'together') return all[index % all.length].gen(rng, level);
    if (kind === 'own' || kind === 'fly') return (index % 2 ? all[Math.floor(index / 2) % all.length] : pickSkill(progressFor(c.key), skills, rng)).gen(rng, level);
    return skills[Math.floor(rng() * skills.length)].gen(rng, level);
  };
}

export function openWorld<S extends Station>(cfgIn: WorldConfig<S>, parent: HTMLElement, o: { child: Child; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  const cfg = cfgIn as unknown as WorldConfig<Station>;
  const c = o.child;
  const track = trackOf(c.yearGroup);
  const ST = stationsFor(cfg, track);
  if (import.meta.env?.DEV) for (const st of ST) if (repeats(sideOf(st, track)).length) console.warn(`${cfg.id}: ${st.id} (${track}) repeats its own skills in its extra mission: ${repeats(sideOf(st, track)).join(', ')}`);
  const SPOTS = spotsFor(cfg, track);
  const EXTRA = cfg.extra ?? { name: 'Extra', note: 'A tricky bonus mission', intro: 'An extra tricky mission. Good luck!' };
  const young = track === 'R';
  const set = settingsFor(c.key);
  let ticket: Ticket | null = null;
  let sub: (() => void) | null = null;
  /** The last part has just been won, and the map not seen since. */
  let fresh = false;
  const s = shell(parent, { title: cfg.title, icon: cfg.icon, colour: cfg.colour, cls: `nr-world ${cfg.theme} ${set.access?.calm ? 'calm' : ''} ${set.access?.bigText ? 'access-big' : ''}`, young, onClose: () => leave() });
  const leave = () => { sub?.(); hush(); s.close(); o.onClose({ ticket }); };
  cfg.backdrop?.(s.box);
  const title = (t: string) => { s.head.querySelector('.hw-title b')!.textContent = t; };

  /** The guide says something: written for readers, always spoken. */
  const bubble = h('div', { class: 'nr-bubble', 'aria-live': 'polite' });
  const cast: (who: 'guide' | 'helper', screen: 'map' | 'games' | 'station' | 'watch', voice?: boolean) => Actor = (who, screen, voice = false) => cfg.actors?.[who](screen, voice) ?? { el: htmlEl(cfg[who]), act() {} };
  /** The first time on the map, the guide waves. */
  let met = false;
  function say(text: string) { bubble.textContent = text; s.setAgain(() => speak(text)); speak(text); }
  const isOpen = (i: number) => stationOpen(cfg, c, track, i);
  /** A sticker for a first time, with this place's own picture. */
  const sticker = (st: Station, kind: StickerKind & ('watch' | 'mission' | 'extra')) => award(c, `${cfg.id}:${st.id}:${kind}`, cfg.stickerArt ? { art: cfg.stickerArt(st, kind, track), kind } : { art: cfg.art(st, false), kind, badge: MISSION_ICONS[kind === 'mission' ? 'own' : kind] });
  const specials = () => { for (const x of cfg.earned?.(progressFor(c.key), track) ?? []) award(c, x.id, { art: x.art, kind: 'special' }); };

  const ctx: WorldCtx = {
    child: c, parent, track, young, shell: s, say,
    round(ro) {
      ctx.cover((done) => openRound(parent, { ...ro, child: c, onClose: done } as RoundOpts));
    },
    cover(open) {
      s.box.hidden = true;
      sub = open((sum) => {
        sub = null;
        if (sum.ticket) ticket = sum.ticket;
        // Again: the same thing once more, still over the world, and still closed with it
        if (sum.again) { ctx.cover(open); return; }
        s.box.hidden = false;
        map();
        specials();
        showStickers(s.box, c);
      });
    },
    mixSource: (total, name, intro) => source(null, 'fly', total, name, intro),
    map: () => map(),
    mission: (id, kind) => run(ST.findIndex((st) => st.id === id), kind),
    stationsOpen: () => ST.map((_, i) => i).filter(isOpen),
    openSkills: () => [...new Set(ST.filter((_, i) => isOpen(i)).flatMap((x) => sideOf(x, track).skills))],
  };

  // ---------------------------------------------------------------- the map
  function map() {
    const parts = partsGot(cfg, c, track);
    if (cfg.before?.(ctx, parts)) return;
    s.main.className = 'hw-main nr-map-main';
    title(cfg.title);
    const area = h('div', { class: 'nr-map' }), guide = cast('guide', 'map', true), helper = cast('helper', 'map');
    const pts = SPOTS.map(([x, y]) => `${x},${y}`).join(' ');
    if (cfg.mapArt) cfg.mapArt(area, SPOTS, ST.map((st) => !!peek(c, cfg.id, track, st.id).part));
    else area.append(htmlEl(`<svg class="nr-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-dasharray="1.5 2.2" vector-effect="non-scaling-stroke" style="stroke-width:5px"/></svg>`));
    ST.forEach((st, i) => {
      const open = isOpen(i);
      const done = !!peek(c, cfg.id, track, st.id).part;
      const btn = h('button', { class: `nr-planet ${open ? '' : 'locked'} ${done ? 'done' : ''}`, type: 'button', style: `left:${SPOTS[i][0]}%;top:${SPOTS[i][1]}%`, 'aria-label': `${st.name}${open ? '' : ', locked'}${done ? `, ${cfg.words.got}` : ''}`, 'data-planet': st.id },
        cfg.picture?.(st, !open, false) ?? htmlEl(cfg.art(st, !open)), h('span', { class: 'nr-pname' }, st.short), done ? h('i', { class: 'nr-done', html: MISSION_ICONS.own }) : null);
      btn.addEventListener('click', () => {
        sfx('tap');
        if (!open) { guide.act('oops'); say(cfg.words.locked(young, ST[i - 1])); return; }
        station(i);
      });
      area.append(btn);
    });
    const firstOpenUndone = ST.findIndex((st, i) => isOpen(i) && !peek(c, cfg.id, track, st.id).part);
    const current = firstOpenUndone < 0 ? ST.length - 1 : firstOpenUndone;
    if (cfg.marker) {
      const m = htmlEl(cfg.marker);
      m.classList.add('nr-ship');
      m.style.left = `calc(${SPOTS[current][0]}% + 46px)`; m.style.top = `calc(${SPOTS[current][1]}% - 52px)`;
      area.append(m);
    }
    if (firstOpenUndone >= 0) area.querySelector(`[data-planet="${ST[current].id}"]`)?.classList.add('next');
    const crew = h('div', { class: 'nr-crew' }, guide.el, helper.el, bubble);
    const dock = h('div', { class: 'nr-dock' }, cfg.rewardBox?.(ctx, parts) ?? h('div', { class: 'nr-rocket-box' }, htmlEl(cfg.reward(parts, undefined, ST, c)), h('b', {}, `${parts.size} / ${ST.length}`)), ...(cfg.games?.length ? [playButton()] : []), ...cfg.dock(ctx));
    s.main.replaceChildren(area, crew, dock);
    cfg.onMap?.(ctx, area);
    if (fresh || parts.size === ST.length) { guide.act('cheer'); helper.act('cheer'); } else guide.act(met ? 'think' : 'wave');
    met = true;
    if (fresh && cfg.parade) cfg.parade(ctx, area, SPOTS);
    else if (cfg.greet?.(ctx)) say(cfg.greet(ctx)!);
    else if (parts.size === ST.length) say(cfg.words.allDone(young, c));
    else if (parts.size === 0) say(cfg.words.welcome(young, ST[0]));
    else say(cfg.words.next(young, ST[current], ST.length - parts.size));
    ((area.querySelector('.nr-planet.next') ?? area.querySelector('.nr-planet:not(.locked)')) as HTMLElement | null)?.focus({ preventScroll: true });
    fresh = false;
  }

  // ---------------------------------------------------------------- Play games
  const opener = (g: PlayGame) => ST.find((st) => st.id === (typeof g.unlockAfter === 'string' ? g.unlockAfter : g.unlockAfter[track]));
  const gameOpen = (g: PlayGame) => { const st = opener(g); return !st || cfg.allOpen(c) || !!peek(c, cfg.id, track, st.id).part; };
  function playButton() {
    const b = h('button', { class: 'nr-fly play-open', type: 'button', 'aria-label': 'Play games' }, htmlEl(PLAY_ICON), h('span', {}, 'Play'));
    b.addEventListener('click', () => { sfx('tap'); games(); });
    return b;
  }
  function games() {
    s.main.className = 'hw-main play-menu-main';
    title('Play');
    const menu = playMenu({
      games: cfg.games!, child: c, padlock: COVER_LOCK, say, open: gameOpen, play,
      opens: (g) => { const st = opener(g)!; return `Win ${partName(cfg, c, st)} at ${st.name} to open ${g.name}!`; },
    });
    const back = button({ icon: 'back', label: 'Map', colour: 'white', onClick: () => { sfx('tap'); map(); } });
    s.main.replaceChildren(menu, h('div', { class: 'nr-crew' }, cast('helper', 'games', true).el, bubble), back);
    say(young ? 'Pick a game!' : 'Pick a game to play!');
    (menu.querySelector('.play-card:not(.locked)') as HTMLElement | null ?? back).focus({ preventScroll: true });
  }
  function play(g: PlayGame) {
    ctx.cover((done) => openPlay(parent, { child: c, world: cfg.id, activity: cfg.activity, game: g, ctx, onClose: done }));
  }

  // ---------------------------------------------------------------- a station
  function station(i: number) {
    const st = ST[i];
    const side = sideOf(st, track);
    const rec = peek(c, cfg.id, track, st.id);
    s.main.className = 'hw-main nr-planet-main';
    title(st.name);
    const mission = (id: 'watch' | Mission, label: string, note: string, fn: () => void, extraCls = '') => {
      const stars = id === 'watch' ? 0 : missionStars(rec, id, young);
      const b = h('button', { class: `nr-mission ${id} ${extraCls}`, type: 'button', 'aria-label': `${label}. ${note}${stars ? `. ${stars} star${stars === 1 ? '' : 's'}` : ''}` }, htmlEl(MISSION_ICONS[id]), h('span', {}, h('b', {}, label), h('small', {}, note), id === 'watch' ? null : smallStars(stars)));
      b.addEventListener('click', () => { sfx('tap'); fn(); });
      return b;
    };
    const best = (n?: number) => (n === undefined ? '' : `Best: ${n} right`);
    const missions = h('div', { class: 'nr-missions' },
      mission('watch', `Watch ${cfg.helperName}`, rec.watched ? 'Watched' : 'See how it works', () => example(i), rec.watched ? 'ticked' : 'next'),
      mission('together', 'Together', best(rec.together) || 'Practise with clues', () => run(i, 'together'), rec.together !== undefined ? 'ticked' : rec.watched ? 'next' : ''),
      mission('own', 'On my own', rec.part ? `${cap(cfg.words.got)} ${partName(cfg, c, st)}! ${best(rec.own)}` : `Get ${partName(cfg, c, st)}`, () => run(i, 'own'), rec.part ? 'ticked' : rec.together !== undefined ? 'next' : ''),
      rec.part ? mission('extra', EXTRA.name, best(rec.extra) || EXTRA.note, () => run(i, 'extra'), rec.extra !== undefined ? 'ticked' : '') : null,
    );
    const back = button({ icon: 'back', label: 'Map', colour: 'white', onClick: () => { sfx('tap'); map(); } });
    const guide = cast('guide', 'station', true);
    const art = h('div', { class: 'nr-planet-big' }, cfg.picture?.(st, false, true) ?? htmlEl(cfg.art(st, false)), h('div', { class: 'nr-crew small' }, guide.el, cast('helper', 'station').el));
    s.main.replaceChildren(h('div', { class: 'nr-planet-left' }, art, bubble, young ? null : h('p', { class: 'nr-about' }, side.about), back), missions);
    guide.act('point');
    say(side.story);
    (missions.querySelector('.next') as HTMLElement | null ?? missions.querySelector('button'))?.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- Watch
  function example(i: number) {
    const st = ST[i];
    const ex = sideOf(st, track).example;
    let step = 0;
    let timers: number[] = [];
    const pic = h('div', { class: 'nr-ex-pic' });
    const words = h('div', { class: 'nr-ex-text', 'aria-live': 'polite' });
    /** What the helper says, written under the picture too (so it works with the sound off). */
    const said = h('p', { class: 'nr-ex-say' }), helper = cast('helper', 'watch', true);
    const next = button({ icon: 'play', label: 'Next', colour: 'green', big: true, onClick: () => go(step + 1) });
    const again = button({ icon: 'again', label: 'Again', colour: 'white', onClick: () => go(step) });
    const dots = h('div', { class: 'hw-pips' }, ...ex.steps.map(() => h('i')));
    s.main.className = 'hw-main nr-ex-main';
    s.main.replaceChildren(h('div', { class: 'nr-ex' }, h('div', { class: 'nr-crew small' }, helper.el), dots, pic, words, said, h('div', { class: 'row' }, again, next)));
    function go(n: number) {
      timers.forEach(clearTimeout); timers = [];
      if (n >= ex.steps.length) {
        stationRecord(c, cfg.id, track, st.id).watched = true;
        touchProgress(c.key);
        sfx('cheer');
        const fresh = !cfg.stationStickers && sticker(st, 'watch');
        station(i);
        // They know the story by now, so the sticker is what gets said
        if (fresh) showStickers(s.box, c, true);
        return;
      }
      step = n;
      // The picture for this step is the last one set up to here
      let visual = ex.visual;
      for (let k = 0; k <= n; k++) if (ex.steps[k].visual) visual = ex.steps[k].visual!;
      pic.replaceChildren(htmlEl(visualSvg(visual)));
      [...dots.children].forEach((d, k) => d.classList.toggle('now', k === n));
      const stp = ex.steps[n];
      said.textContent = stp.say;
      words.textContent = stp.text ?? '';
      words.hidden = !stp.text || (young && !/\d/.test(stp.text));
      const lbl = n === ex.steps.length - 1 ? 'Got it!' : 'Next';
      next.lastChild!.textContent = lbl; next.setAttribute('aria-label', lbl);
      if (stp.count) {
        // The helper counts the items one by one, lighting each
        const items = [...pic.querySelectorAll<SVGElement>('.it:not(.gone)')];
        hush();
        const lead = 500;
        items.forEach((it, k) => timers.push(window.setTimeout(() => { it.classList.add('lit'); words.hidden = false; words.textContent = String(k + 1); speak(String(k + 1)); sfx('tap'); helper.act('count_point'); }, lead + k * 900)));
        timers.push(window.setTimeout(() => next.focus(), lead + items.length * 900));
      } else if (stp.say) say(stp.say);
      next.focus({ preventScroll: true });
    }
    go(0);
  }

  // ---------------------------------------------------------------- missions
  function source(i: number | null, kind: Mission | 'fly', flyTotal = 8, flyName = 'Mix', flyIntro = ''): RoundSource {
    const st = i === null ? null : ST[i];
    const ids = st ? (kind === 'extra' ? sideOf(st, track).extra : sideOf(st, track).skills) : ST.filter((_, k) => isOpen(k)).flatMap((x) => sideOf(x, track).skills);
    const skills = skillsOf([...new Set(ids)]);
    const total = kind === 'fly' ? flyTotal : MISSION_SIZE[kind];
    const pick = missionPicker(c, cfg.activity, kind, skills);
    return {
      name: st ? `${st.name}: ${{ together: 'Together', own: 'On my own', extra: EXTRA.name }[kind as Mission]}` : flyName,
      colour: st ? cfg.colourOf(st) : cfg.colour,
      icon: cfg.icon,
      total,
      guided: kind === 'together',
      cls: cfg.roundCls,
      skin: cfg.skin,
      art: st ? cfg.art(st, false) : undefined,
      place: st?.id,
      intro: kind === 'together' ? `Let's do these together. If you get stuck, ${cfg.helperName} will give you a clue.` : kind === 'own' ? cfg.words.ownIntro : kind === 'extra' ? EXTRA.intro : flyIntro,
      next: (index: number, rng: Rng): Question => (cfg.retell ?? ((q: Question) => q))(pick(index, rng)),
    };
  }

  function run(i: number, kind: Mission) {
    const own = kind === 'extra' ? cfg.extraRound?.(c, ST[i], track) : null, src = own?.source ?? source(i, kind);
    s.box.hidden = true;
    sub = openRound(parent, { child: c, activity: cfg.activity, source: src, onClose: (sum) => { sub = null; s.box.hidden = false; done(i, kind, own && !sum.early ? own.finish(sum) : sum); } });
  }

  function done(i: number, kind: Mission, sum: RoundSummary) {
    if (sum.ticket) ticket = sum.ticket;
    if (sum.early) return station(i);
    const st = ST[i];
    const rec = stationRecord(c, cfg.id, track, st.id);
    const total = sum.total ?? MISSION_SIZE[kind];
    const stars = starsFor(sum.right, total, young), had = missionStars(rec, kind, young);
    rec[kind] = Math.max(rec[kind] ?? 0, sum.right);
    (rec.stars ??= {})[kind] = Math.max(had, stars);
    const passed = sum.right >= PASS(total);
    const got = kind === 'own' && passed && !rec.part;
    if (got) rec.part = new Date().toISOString().slice(0, 10);
    touchProgress(c.key);
    if (got) sticker(st, 'mission');
    if (kind === 'extra' && passed) sticker(st, 'extra');
    specials();

    s.main.className = 'hw-main nr-end-main';
    const parts = partsGot(cfg, c, track);
    const ready = typeof cfg.words.ready === 'string' ? cfg.words.ready : cfg.words.ready(c);
    if (got && parts.size === ST.length) fresh = true;
    const headline = got ? `You ${cfg.words.got} ${partName(cfg, c, st)}!` : sum.right === 0 || (kind === 'own' && !passed) ? 'Good try!' : sum.right === total ? 'Every one right!' : 'Brilliant work!';
    const line = got
      ? parts.size === ST.length ? ready : `${ST[i + 1] && !cfg.allOpen(c) ? `${ST[i + 1].name} is open now!` : 'Back to the map for the next one!'}`
      : kind === 'own' && !passed ? `${sum.right} right. Get ${PASS(total)} right to win ${partName(cfg, c, st)}. Try Together first, then have another go!`
        : kind === 'together' ? 'Now try it on your own!' : `${sum.right} out of ${total}.`;
    const back = button({ icon: 'back', label: st.short, colour: 'blue', big: true, onClick: () => station(i) });
    const again = button({ icon: 'again', label: 'Again', colour: 'white', big: true, onClick: () => run(i, kind) });
    const toMap = button({ icon: 'play', label: 'Map', colour: 'green', big: true, onClick: () => map() });
    s.main.replaceChildren(h('div', { class: 'hw-end nr-end' },
      got ? h('div', { class: 'nr-end-rocket' }, cfg.rewardPicture?.(parts, st.part.id, c) ?? htmlEl(cfg.reward(parts, st.part.id, ST, c))) : null,
      h('div', { class: 'hw-big' }, headline), starRow(stars), h('p', { class: 'nr-end-line' }, line),
      h('div', { class: 'row' }, got ? toMap : back, again, got ? null : toMap)));
    // The whole world finished is the big one: it covers the screen until it's done, or one tap
    const showNew = () => showStickers(s.box, c);
    if (got && parts.size === ST.length) void celebrate(s.box, 'world', { words: `${ready.split('!')[0]}!` }).then(showNew);
    else {
      // Once the stars are in
      setTimeout(showNew, 1500);
      fanfare('part'); if (sum.right > 0) confettiBurst(s.box, { amount: got ? 80 : 50 });
    }
    say(`${headline} ${line}`);
    (got ? toMap : kind === 'together' ? back : again).focus();
  }

  if (location.search.includes('test')) (window as any)[`__${cfg.id}`] = { map, planet: station, station, example, run, done, track, ctx, games, play };
  map();
  return leave;
}

const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
