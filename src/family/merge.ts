/**
 * How two copies of the family's data are joined together: the tablet's copy
 * and the home server's copy. Used by both the apps and the server, so this
 * file holds only plain functions, and imports only others like it.
 *
 * Rules:
 * - Tickets: matched by id; used time only ever goes up, an ended ticket stays ended.
 * - Homework progress: the newer copy wins, but each day's counts keep the higher number, and
 *   nothing won is lost: best scores, stations, stars, stickers and trophies come from both,
 *   and a robot named on one tablet keeps its name. The Word Workshop's words, toys and cards likewise.
 *   Word Detectives keeps every mystery solved, friend and sticker.
 *   The Learning Arcade keeps the best of every score, and its tokens and prizes.
 *   French Town keeps every stamp and the better-practised copy of each word.
 *   A Treasure Hunt carries on from whichever tablet got furthest.
 * - Family settings: the newer copy wins.
 * - Word lists: matched by id, the newer copy wins (a deleted list stays as a marker).
 * - Brick Town players: the newer copy wins for name, looks and settings. Scores, play
 *   log, Weekly Challenge wins, clothes, decorations and town unlocks from both copies are
 *   kept. Each game takes the best of both (gameMerge.ts), and coins add up (purse.ts).
 *
 * Joining is safe to repeat, and gives the same whichever tablet asks first.
 */
import { mergeFrench } from './frenchMerge.ts';
import { mergeGames } from './gameMerge.ts';
import { balance, mergePurse, purseOf, type Purse } from './purse.ts';

export interface Stamped { updatedAt: string }

export interface TicketLike extends Stamped {
  id: string;
  child: string;
  minutes: number;
  usedSeconds: number;
  startedAt: string | null;
  endedAt: string | null;
  earnedAt: string;
}

const earliest = (a: string | null, b: string | null) => (a && b ? (a < b ? a : b) : a ?? b);
const later = <T extends Stamped>(a: T, b: T) => (b.updatedAt > a.updatedAt ? b : a);

export function mergeTicket<T extends TicketLike>(a: T, b: T): T {
  const base = later(a, b);
  return {
    ...base,
    minutes: Math.max(a.minutes, b.minutes),
    usedSeconds: Math.max(a.usedSeconds, b.usedSeconds),
    startedAt: earliest(a.startedAt, b.startedAt),
    endedAt: earliest(a.endedAt, b.endedAt),
    updatedAt: a.updatedAt > b.updatedAt ? a.updatedAt : b.updatedAt,
  };
}

export function mergeTickets<T extends TicketLike>(mine: T[], theirs: T[]): T[] {
  const out = new Map<string, T>();
  for (const t of [...mine, ...theirs]) {
    const have = out.get(t.id);
    out.set(t.id, have ? mergeTicket(have, t) : t);
  }
  return [...out.values()].sort((x, y) => (x.earnedAt < y.earnedAt ? -1 : x.earnedAt > y.earnedAt ? 1 : 0));
}

export interface DayLike { [k: string]: number | boolean | Partial<Record<string, number>> | undefined }
type Scores = Partial<Record<string, number>>;
interface StationLike { watched?: boolean; part?: string; stars?: Scores; [k: string]: unknown }
export interface ProgressLike extends Stamped {
  days: Record<string, DayLike>;
  bests?: Record<string, number>;
  stickers?: Record<string, string>;
  trophies?: Record<string, string>;
  robot?: { name: string; colour: string };
}

/** The higher of each score. */
function mostOf(a: Scores = {}, b: Scores = {}): Record<string, number> {
  const out: Record<string, number> = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) out[k] = Math.max(a[k] ?? 0, b[k] ?? 0);
  return out;
}

/** One world's stations: watched if either has, the best of each score and star, and a part once won stays won. */
function mergeStations(a: Record<string, StationLike>, b: Record<string, StationLike>): Record<string, StationLike> {
  const out: Record<string, StationLike> = { ...b, ...a };
  for (const id of Object.keys(a)) {
    const x = a[id], y = b[id];
    if (!y) continue;
    const st: StationLike = { ...y, ...x };
    for (const k of Object.keys(st)) if (typeof x[k] === 'number' && typeof y[k] === 'number') st[k] = Math.max(x[k] as number, y[k] as number);
    if (x.watched || y.watched) st.watched = true;
    if (x.stars || y.stars) st.stars = mostOf(x.stars, y.stars);
    out[id] = st;
  }
  return out;
}

/** Word Workshop: a type of its own, as an older copy has only the first few fields. */
interface WorkshopLike {
  v?: number; stars?: Scores; rounds?: number; jar?: string[]; jarTotal?: number; seen?: string[]; sounds?: Record<string, { right: number; wrong: number }>;
  toys?: Record<string, { made: number; days: string[] }>; buddies?: string[]; medals?: Scores; rules?: Record<string, { right: number; days: string[] }>;
  shows?: Record<string, { best: number; trophy: boolean }>; papers?: string[]; cosmetics?: { owned: string[]; [k: string]: unknown }; parties?: number;
  lastVisit?: string; lastParade?: string; shelves?: number[];
}
const both = <T>(a: T[] = [], b: T[] = []) => [...new Set([...a, ...b])];
const latest = (a?: string, b?: string) => ((a ?? '') > (b ?? '') ? a : b);
function eachOf<T>(a: Record<string, T> = {}, b: Record<string, T> = {}, join: (x: T, y: T) => T): Record<string, T> {
  const out: Record<string, T> = { ...b, ...a };
  for (const k of Object.keys(a)) if (k in b) out[k] = join(a[k], b[k]);
  return out;
}
/** The words from both jars; `base` is the newer copy, for what the characters wear. */
function mergeWords(base: WorkshopLike, older: WorkshopLike): WorkshopLike {
  const out: WorkshopLike = { ...older, ...base, stars: mostOf(older.stars, base.stars), rounds: Math.max(base.rounds ?? 0, older.rounds ?? 0), jar: both(older.jar, base.jar).slice(-120) };
  out.sounds = eachOf(base.sounds, older.sounds, (x, y) => ({ right: Math.max(x.right, y.right), wrong: Math.max(x.wrong, y.wrong) }));
  if (base.v !== 2 && older.v !== 2) return out;
  const seenOf = (w: WorkshopLike) => w.seen ?? w.jar ?? [], uncounted = (w: WorkshopLike) => Math.max(0, (w.jarTotal ?? 0) - seenOf(w).length);
  out.v = 2;
  out.seen = both(seenOf(older), seenOf(base));
  out.jarTotal = out.seen.length + Math.max(uncounted(base), uncounted(older));
  out.toys = eachOf(base.toys, older.toys, (x, y) => ({ made: Math.max(x.made, y.made), days: both(x.days, y.days).sort() }));
  out.rules = eachOf(base.rules, older.rules, (x, y) => ({ right: Math.max(x.right, y.right), days: both(x.days, y.days).sort() }));
  out.shows = eachOf(base.shows, older.shows, (x, y) => ({ best: Math.max(x.best, y.best), trophy: x.trophy || y.trophy }));
  out.medals = mostOf(older.medals, base.medals);
  out.buddies = both(older.buddies, base.buddies); out.papers = both(older.papers, base.papers);
  out.shelves = both(older.shelves, base.shelves).sort((x, y) => x - y); out.parties = Math.max(base.parties ?? 0, older.parties ?? 0);
  out.cosmetics = { ...older.cosmetics, ...base.cosmetics, owned: both(older.cosmetics?.owned, base.cosmetics?.owned) };
  if (base.lastVisit || older.lastVisit) out.lastVisit = latest(base.lastVisit, older.lastVisit);
  if (base.lastParade || older.lastParade) out.lastParade = latest(base.lastParade, older.lastParade);
  return out;
}
/** Word Detectives: an older copy has only cases and culprits. */
interface DetectiveLike {
  v?: number; cases?: number; culprits?: string[]; solved?: string[]; friends?: string[]; gadgets?: string[]; disguises?: string[]; dailyStreakDays?: string[];
  rank?: number; open?: number; lastDaily?: string; stickers?: Record<string, string>; met?: Record<string, number>;
}
/** Mysteries, friends, ranks and stickers from both; `base` is the newer copy, for where they were and what Dot wears. */
export function mergeDetective(base: DetectiveLike, older: DetectiveLike): DetectiveLike {
  const cases = Math.max(base.cases ?? 0, older.cases ?? 0), culprits = (older.cases ?? 0) > (base.cases ?? 0) ? older.culprits : base.culprits;
  const out: DetectiveLike = { ...older, ...base, cases, culprits: culprits ?? [] };
  if (base.v !== 2 && older.v !== 2) return out;
  if (base.v !== 2 || older.v !== 2) return { ...(base.v === 2 ? base : older), cases, culprits: culprits ?? [] };
  for (const k of ['solved', 'friends', 'gadgets', 'disguises', 'dailyStreakDays'] as const) out[k] = both(older[k], base[k]);
  out.rank = Math.max(base.rank ?? 0, older.rank ?? 0); out.open = Math.max(base.open ?? 0, older.open ?? 0);
  out.stickers = eachOf(base.stickers, older.stickers, (x, y) => (x < y ? x : y));
  out.met = eachOf(base.met, older.met, Math.min);
  if (base.lastDaily || older.lastDaily) out.lastDaily = latest(base.lastDaily, older.lastDaily);
  return out;
}
interface ArcadeScoreLike { best: number; last: number; plays: number; acc: number; stars?: number }
interface ArcadeLike { scores?: Record<string, ArcadeScoreLike>; tokens?: number; spent?: number; tokenDay?: { day: string; n: number }; aquarium?: Scores; prizes?: Record<string, string>; emptied?: string; [k: string]: unknown }
/** Learning Arcade: the best of each score, and tokens from whichever has earned more. The questions to try again are the newer copy's. */
export function mergeArcade(base: ArcadeLike, older: ArcadeLike): ArcadeLike {
  const out: ArcadeLike = { ...older, ...base };
  out.scores = eachOf(base.scores, older.scores, (x, y) => ({ ...y, ...x, best: Math.max(x.best, y.best), plays: Math.max(x.plays, y.plays), ...(x.stars || y.stars ? { stars: Math.max(x.stars ?? 0, y.stars ?? 0) } : {}) }));
  if (base.prizes || older.prizes) out.prizes = { ...base.prizes, ...older.prizes };
  if (base.emptied || older.emptied) out.emptied = [base.emptied ?? '', older.emptied ?? ''].sort()[1];
  if (base.aquarium || older.aquarium) out.aquarium = mostOf(base.aquarium, older.aquarium);
  for (const k of ['tokens', 'spent'] as const) if (base[k] !== undefined || older[k] !== undefined) out[k] = Math.max(base[k] ?? 0, older[k] ?? 0);
  if (base.tokenDay && older.tokenDay && base.tokenDay.day === older.tokenDay.day) out.tokenDay = { day: base.tokenDay.day, n: Math.max(base.tokenDay.n, older.tokenDay.n) };
  return out;
}
interface MuseumItemLike { best?: number; passed?: string; opened?: string; stages?: Record<string, string>; made?: number[]; play?: Scores; stars?: Record<string, string>; stamped?: string; reviewStep?: number; nextReview?: string; notebook?: string[]; [k: string]: unknown }
const firstDay = (a?: string, b?: string) => (a && b ? (a < b ? a : b) : a ?? b);
const firstDays = (a?: Record<string, string>, b?: Record<string, string>) => eachOf(a, b, (x, y) => (x < y ? x : y));
/** One museum exhibit: every stage, star, stamp and notebook line from both; the crate that is further on. */
export function mergeExhibit(base: MuseumItemLike, older: MuseumItemLike): MuseumItemLike {
  const out: MuseumItemLike = { ...older, ...base, best: Math.max(base.best ?? 0, older.best ?? 0) };
  const set = (k: string, v: unknown) => { if (v !== undefined) out[k] = v; };
  set('passed', base.passed || older.passed ? latest(base.passed, older.passed) : undefined);
  set('opened', firstDay(base.opened, older.opened)); set('stamped', firstDay(base.stamped, older.stamped));
  if (base.stages || older.stages) out.stages = firstDays(base.stages, older.stages);
  if (base.stars || older.stars) out.stars = firstDays(base.stars, older.stars);
  if (base.play || older.play) out.play = mostOf(base.play, older.play);
  if (base.notebook || older.notebook) out.notebook = both(older.notebook, base.notebook).slice(-16);
  const ahead = (base.nextReview ?? '') >= (older.nextReview ?? '') ? base : older;
  set('nextReview', ahead.nextReview); set('reviewStep', ahead.reviewStep);
  return out;
}
interface MuseumLike { rank?: number; fossils?: string[]; crates?: { day: string; ids: string[] }; [k: string]: unknown }
export function mergeMuseum(base: MuseumLike, older: MuseumLike): MuseumLike {
  const out: MuseumLike = { ...older, ...base };
  if (base.rank || older.rank) out.rank = Math.max(base.rank ?? 0, older.rank ?? 0);
  if (base.fossils || older.fossils) out.fossils = both(older.fossils, base.fossils);
  if (base.crates && older.crates && older.crates.day > base.crates.day) out.crates = older.crates;
  return out;
}
interface HuntLike { seed?: number; stop: number; right: number; asked: number; runs: number; told?: boolean }
/** Whichever has finished more Hunts; in the same Hunt, whichever has got further; otherwise the newer one, `a`, unless it isn't hunting. */
export function mergeHunt(a: HuntLike | undefined, b: HuntLike | undefined): HuntLike | undefined {
  if (!a || !b) return a ?? b;
  const further = a.runs !== b.runs ? (a.runs > b.runs ? a : b) : a.seed === b.seed ? (b.stop > a.stop ? b : a) : a.seed === undefined ? b : a;
  return { ...further, ...(a.told || b.told ? { told: true } : {}) };
}
const WORLDS = ['rocket', 'workshop', 'quest'];

export function mergeDays(a: Record<string, DayLike>, b: Record<string, DayLike>): Record<string, DayLike> {
  const out: Record<string, DayLike> = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[key] ?? {}, y = b[key] ?? {};
    const day: DayLike = {};
    for (const f of new Set([...Object.keys(x), ...Object.keys(y)])) {
      const u = x[f], v = y[f];
      if (typeof u === 'object' || typeof v === 'object') day[f] = mostOf(typeof u === 'object' ? u : {}, typeof v === 'object' ? v : {});
      else if (typeof u === 'boolean' || typeof v === 'boolean') day[f] = Boolean(u) || Boolean(v);
      else day[f] = Math.max(Number(u ?? 0), Number(v ?? 0));
    }
    out[key] = day;
  }
  return out;
}

export function mergeProgress<T extends ProgressLike>(a: T | undefined, b: T | undefined): T | undefined {
  if (!a) return b;
  if (!b) return a;
  const base = later(a, b);
  const older = base === a ? b : a;
  const out = { ...base, days: mergeDays(a.days ?? {}, b.days ?? {}) } as T & Record<string, unknown>;
  if (a.bests || b.bests) out.bests = mostOf(a.bests, b.bests) as T['bests'];
  if (a.trophies || b.trophies) out.trophies = { ...older.trophies, ...base.trophies } as T['trophies'];
  // Named on one tablet only: it keeps that name
  if (!base.robot && older.robot) out.robot = older.robot;
  if (a.stickers || b.stickers) {
    // The day it was first won
    const all: Record<string, string> = { ...older.stickers, ...base.stickers };
    for (const id of Object.keys(all)) all[id] = earliest(a.stickers?.[id] ?? null, b.stickers?.[id] ?? null)!;
    out.stickers = all as T['stickers'];
  }
  const wx = (base as { wordWorkshop?: WorkshopLike }).wordWorkshop, wy = (older as { wordWorkshop?: WorkshopLike }).wordWorkshop;
  if (wx || wy) (out as Record<string, unknown>).wordWorkshop = wx && wy ? mergeWords(wx, wy) : wx ?? wy;
  const dx = (base as { detective?: DetectiveLike }).detective, dy = (older as { detective?: DetectiveLike }).detective;
  if (dx || dy) (out as Record<string, unknown>).detective = dx && dy ? mergeDetective(dx, dy) : dx ?? dy;
  const ax = (base as { arcade?: ArcadeLike }).arcade, ay = (older as { arcade?: ArcadeLike }).arcade;
  if (ax || ay) (out as Record<string, unknown>).arcade = ax && ay ? mergeArcade(ax, ay) : ax ?? ay;
  type Museum = { discovery?: Record<string, MuseumItemLike>; museum?: MuseumLike };
  const mx = base as Museum, my = older as Museum;
  if (mx.discovery || my.discovery) (out as Museum).discovery = eachOf(mx.discovery, my.discovery, mergeExhibit);
  if (mx.museum || my.museum) (out as Museum).museum = mergeMuseum(mx.museum ?? {}, my.museum ?? {});
  const town = mergeFrench((base as Record<string, unknown>).frenchTown, (older as Record<string, unknown>).frenchTown, base.updatedAt.slice(0, 10));
  if (town) (out as Record<string, unknown>).frenchTown = town;
  for (const k of ['questHunt', 'questTogether']) {
    const hunt = mergeHunt((base as Record<string, unknown>)[k] as HuntLike | undefined, (older as Record<string, unknown>)[k] as HuntLike | undefined);
    if (hunt) (out as Record<string, unknown>)[k] = hunt;
  }
  for (const w of WORLDS) {
    const x = (base as Record<string, unknown>)[w], y = (older as Record<string, unknown>)[w];
    if (x || y) (out as Record<string, unknown>)[w] = mergeStations((x ?? {}) as Record<string, StationLike>, (y ?? {}) as Record<string, StationLike>);
  }
  return out;
}

/** Joins two lists of records matched by id; the newer copy of each wins. */
export function mergeById<T extends Stamped & { id: string }>(mine: T[], theirs: T[]): T[] {
  const out = new Map<string, T>();
  for (const x of [...mine, ...theirs]) {
    const have = out.get(x.id);
    out.set(x.id, have ? later(have, x) : x);
  }
  return [...out.values()];
}

export function newer<T extends Stamped>(a: T | undefined, b: T | undefined): T | undefined {
  if (!a) return b;
  if (!b) return a;
  return later(a, b);
}

// ---------------------------------------------------------------- Brick Town players

interface ScoreLike { board: string; value: number; date: string }
interface LogLike { start: string; game: string }
interface WinLike { week: string; challenge: string }
interface ItemLike { id: string; spot: string | null }
interface TownLike { unlocked?: string[]; pending?: string[]; stats?: Record<string, Record<string, number>>; last?: Record<string, unknown> }
export interface PlayerLike {
  id: string;
  updatedAt?: string;
  createdAt?: string;
  coins?: number;
  purse?: Purse;
  scores?: ScoreLike[];
  log?: LogLike[];
  weeklyWins?: WinLike[];
  wardrobe?: string[];
  helpSeen?: string[];
  shop?: ItemLike[];
  town?: TownLike;
  games?: Record<string, unknown>;
  saveV?: Record<string, number>;
}

function union<T>(a: T[] | undefined, b: T[] | undefined, key: (x: T) => string): T[] {
  const seen = new Map<string, T>();
  for (const x of [...(a ?? []), ...(b ?? [])]) if (!seen.has(key(x))) seen.set(key(x), x);
  return [...seen.values()];
}
const same = (x: string) => x;

/** Decorations: the newer copy's, where it put them, and any more of a kind that the older one bought. */
function mergeShop(a: ItemLike[], b: ItemLike[]): ItemLike[] {
  const out = a.map((x) => ({ ...x }));
  const spots = new Set(out.map((x) => x.spot));
  const left = new Map<string, number>();
  for (const x of a) left.set(x.id, (left.get(x.id) ?? 0) + 1);
  for (const x of b) {
    const n = left.get(x.id) ?? 0;
    if (n > 0) { left.set(x.id, n - 1); continue; }
    // Its place may be taken now: then it waits to be placed again
    out.push({ ...x, spot: x.spot !== null && spots.has(x.spot) ? null : x.spot });
    spots.add(x.spot);
  }
  return out;
}

function mergeTown(a: TownLike, b: TownLike): TownLike {
  const unlocked = union(a.unlocked, b.unlocked, same);
  const shown = new Set(unlocked);
  const stats: Record<string, Record<string, number>> = {};
  for (const t of [a, b]) for (const [g, events] of Object.entries(t.stats ?? {})) for (const [e, n] of Object.entries(events)) (stats[g] ??= {})[e] = Math.max(stats[g][e] ?? 0, n);
  return { ...b, ...a, unlocked, pending: union(a.pending, b.pending, same).filter((x) => !shown.has(x)), stats, last: { ...(b.last ?? {}), ...(a.last ?? {}) } };
}

export function mergePlayer<T extends PlayerLike>(a: T, b: T): T {
  const [base, older] = (b.updatedAt ?? '') > (a.updatedAt ?? '') ? [b, a] : [a, b];
  const out = { ...base };
  out.scores = union(a.scores, b.scores, (s) => `${s.board}|${s.date}|${s.value}`).sort((x, y) => (x.date < y.date ? -1 : 1));
  out.log = union(a.log, b.log, (l) => `${l.game}|${l.start}`).sort((x, y) => (x.start < y.start ? -1 : 1));
  if (a.weeklyWins || b.weeklyWins) out.weeklyWins = union(a.weeklyWins, b.weeklyWins, (w) => `${w.week}|${w.challenge}`);
  // Clothes bought on either tablet stay bought
  if (a.wardrobe || b.wardrobe) out.wardrobe = union(base.wardrobe, older.wardrobe, same);
  if (a.helpSeen || b.helpSeen) out.helpSeen = union(base.helpSeen, older.helpSeen, same);
  if (a.shop || b.shop) out.shop = mergeShop(base.shop ?? [], older.shop ?? []);
  if (a.town || b.town) out.town = mergeTown(base.town ?? {}, older.town ?? {});
  if (a.games || b.games) {
    const g = mergeGames(base, older);
    out.games = g.games;
    if (g.saveV) out.saveV = g.saveV; else delete out.saveV;
  }
  // Coins from both add up, once either copy has a purse. Before that there is nothing to tell them apart by.
  if (a.purse || b.purse) {
    out.purse = mergePurse(purseOf(base), purseOf(older));
    out.coins = balance(out.purse);
  }
  return out;
}

/** Joins two player lists; ids in `gone` were deleted by a grown-up and stay deleted. */
export function mergePlayers<T extends PlayerLike>(mine: T[], theirs: T[], gone: string[] = []): T[] {
  const dead = new Set(gone);
  const out = new Map<string, T>();
  for (const p of mine) if (!dead.has(p.id)) out.set(p.id, p);
  for (const p of theirs) {
    if (dead.has(p.id)) continue;
    const have = out.get(p.id);
    out.set(p.id, have ? mergePlayer(have, p) : p);
  }
  return [...out.values()];
}
