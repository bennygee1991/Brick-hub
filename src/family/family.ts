/**
 * The family's shared data, used by the launcher, Homework Hub and Brick Town:
 * the children, the grown-ups' homework and ticket settings, train tickets and
 * each child's homework progress. Kept in localStorage on the tablet and
 * joined with the home server's copy by sync.ts when the server is reachable.
 */
import type { AnimalId } from '../core/types';
import { mergeById, mergeProgress, mergeTickets, newer } from './merge';

import type { FrenchTownSave } from './frenchMerge';
import type { SubjectId, SubjectSetting, SubjectState } from '../homework/learning';
import type { PlanetRecord } from '../homework/rocket/planets';
import type { Plant as GardenPlant } from '../bible/garden';
import type { MyGarden } from '../homework/museum/growGarden';

export const FAMILY_KEY = 'learnplay_family_v1';

export type ChildKey = string;
export type GoalKind = 'correct' | 'minutes' | 'rounds';
export type TicketRule = 'on' | 'gentle' | 'off';

export interface Child {
  key: ChildKey;
  displayName: string;
  /** 'R' for Reception, then '1' to '6'. */
  yearGroup: string;
  animal: AnimalId;
  colour: string;
  /** Random id for anything that might ever leave the home server. Never the name. */
  pid: string;
  /** Which classroom look and which tables. */
  track: 'rocket' | 'quest';
}

export interface HomeworkSettings {
  /** What earns a ticket: this many right answers, minutes of practice or finished rounds today. */
  goal: { kind: GoalKind; target: number };
  /** Old setting (Phase 1): the tables being practised. Now copied into `schoolTables`. */
  tables: number[];
  /** The Light-up Wall: which of the 1 to 10 tables to show (null = all ten). */
  showTables: number[] | null;
  /** Tables they're doing at school: these have a gold edge on the wall. */
  schoolTables: number[];
  /** Each table goes up to × 12 instead of × 10. */
  upTo12: boolean;
  /** Saved since 11 and 12 became Year 3's usual, so what `upTo12` says now is what a grown-up wants. */
  to12Known?: boolean;
  /** Highest Number Rocket stage allowed (1 to 8). */
  maxStage: number;
  /** Old single list of spellings (Phase 1). Moved into a word list on first load. */
  spellings: string[];
  ticketMinutes: number;
  rule: TicketRule;
  /** Saturday and Sunday need no ticket. */
  weekendFree: boolean;
  /** Doing the goal twice in a day earns one extra ticket. */
  bonus: boolean;
  /** The classroom tables this child sees (none or null: every one). `tables` above is the old times tables setting. */
  roomTables?: string[] | null;
  /** Discovery packs a grown-up has taken off this child's table. */
  discoveryHidden?: string[];
  /** The Discovery Museum as a flat map instead of a 3D place. */
  simpleMuseum?: boolean;
  /** Learning level per subject, set by a grown-up, and whether it adjusts itself (see homework/learning.ts). */
  subjects?: Partial<Record<SubjectId, SubjectSetting>>;
  /** Access needs, kept apart from learning level: they never make the work easier or harder. */
  access?: { bigText?: boolean; readAloud?: boolean; calm?: boolean; /** The little scenes above a round's questions (on unless turned off). */ scenes?: boolean; /** The arcade's answers as plain big buttons instead of toy games. */ bigButtons?: boolean };
  /** Number Rocket: every planet open, not one after another. */
  rocketOpen?: boolean;
  /** Word Workshop phonics: the last sound set school has taught (index into phonics SETS). Unset = by the date. */
  phonicsUpTo?: number;
  /** Times Tables workshop: every machine open, not one after another. */
  workshopOpen?: boolean;
  /** Maths Quest: every region open, not one after another. */
  questOpen?: boolean;
  /** A finished sticker page brings coins in Brick Town (on unless a grown-up turns it off). */
  learningCoins?: boolean;
}

/** A word list a grown-up pasted or uploaded: tricky words (to read) or spellings (to write). */
export interface WordList {
  id: string;
  child: ChildKey;
  kind: 'tricky' | 'spelling';
  name: string;
  words: string[];
  /** Optional example sentences, by word (said in Hear and spell). Stay on the home server. */
  sentences?: Record<string, string>;
  /** The list's date, e.g. the week it is for (yyyy-mm-dd). */
  date?: string;
  /** Spelling test date (yyyy-mm-dd), for the daily quest slot. */
  testDate?: string;
  active: boolean;
  /** Kept as a marker so a deleted list stays deleted on every tablet. */
  deleted?: boolean;
  createdAt: string;
  updatedAt: string;
}

/** How a single word is going (spellings and tricky words). */
export interface WordState {
  right: number;
  wrong: number;
  /** Right in a row. Five in a row and a tricky word is known. */
  streak?: number;
  known?: boolean;
  /** Comes back first on or after this day (yyyy-mm-dd). */
  due?: string;
  /** Spelt wrong: on the "tricky for me" pile until spelt right twice. */
  pile?: boolean;
  last?: string;
}

export interface FamilyDoc {
  children: Child[];
  settings: Record<ChildKey, HomeworkSettings>;
  /** Grown-ups PIN (hashed), or null for the hold-the-button lock only. */
  pin: string | null;
  updatedAt: string;
}

export interface Ticket {
  id: string;
  child: ChildKey;
  minutes: number;
  reason: 'homework' | 'bonus' | 'grant';
  earnedAt: string;
  /** Brick Town play time used so far. The clock only runs while Brick Town is open. */
  usedSeconds: number;
  /** First arrival in Brick Town with this ticket. */
  startedAt: string | null;
  endedAt: string | null;
  updatedAt: string;
}

export interface SkillState {
  /** Last answers, newest last (true = right first time). */
  recent: boolean[];
  /** Seconds taken on the last answers. */
  times: number[];
  mastered: boolean;
  /** Spaced review box (0 to 4) and the day it is next due. */
  box: number;
  due: string | null;
  seen: number;
}

export interface DayStats {
  correct: number;
  wrong: number;
  seconds: number;
  rounds: number;
  ticket: boolean;
  bonus: boolean;
  /** Biscuit has had today's carrot. */
  fed?: boolean;
  /** Answers given today at each table, for Today's Plan. */
  byActivity?: Partial<Record<string, number>>;
  [k: string]: number | boolean | Partial<Record<string, number>> | undefined;
}

/** A Hunt, half-way or waiting for the next: where the clues came from (none between Hunts), stops done, the answers so far, and how many Hunts have been finished. */
export interface HuntSave { seed?: number; stop: number; right: number; asked: number; runs: number; /** Rowan has told them about it. */ told?: boolean }

export interface FactLog { r: number; w: number; ok: boolean; last: string }

/** One Discovery Museum pack, for one child. */
export interface DiscoveryRecord {
  best: number;
  passed?: string;
  opened?: string;
  /** The day each stage was first finished. */
  stages?: Partial<Record<string, string>>;
  /** What the child designed in Create. */
  made?: number[];
  /** Mini games: the best play stars (1 to 3), by game id. */
  play?: Record<string, number>;
  /** Discovery Stars: the day each was earned. */
  stars?: { explored?: string; tested?: string; quizzed?: string };
  /** The day its Passport stamp went down (all three stars). */
  stamped?: string;
  /** Mystery Crates: how far along the days in between are, and the next one. */
  reviewStep?: number;
  nextReview?: string;
  /** The Experiment Notebook: what was tried (the notebook works out the words). */
  notebook?: string[];
}
/** The museum itself, for one child. */
export interface MuseumRecord {
  /** The best explorer rank reached (0 to 4). */
  rank?: number;
  /** The crates delivered on one day. */
  crates?: { day: string; ids: string[] };
  /** Fossils found in the Fossil Dig, by id: they stay on the shelf in My Museum. */
  fossils?: string[];
}

export interface Progress {
  skills: Record<string, SkillState>;
  days: Record<string, DayStats>;
  /** Best scores, e.g. speed run answers in a minute, or "play:<id>" for a Play game. A bigger number is always better. */
  bests: Record<string, number>;
  /** Spelling and tricky words: how each one is going, by lower-case word. */
  words: Record<string, WordState>;
  /** Times tables facts that were missed ("7x4"), so they come back sooner. */
  facts?: Record<string, { miss: number; due: string }>;
  /** Every times-table fact answered ("7x4"): right and wrong first tries, whether the last was right, and the day. */
  factLog?: Record<string, FactLog>;
  /** Last few tricky questions, for the grown-ups' report. */
  tricky: { q: string; day: string }[];
  /** Discovery Table: best quiz score, when it was passed, and when last opened, by pack id. */
  discovery?: Record<string, DiscoveryRecord>;
  /** Discovery Museum: rank and today's crates. */
  museum?: MuseumRecord;
  /** Learning level per subject, as the Hub has learnt it (see homework/learning.ts). */
  levels?: Partial<Record<SubjectId, SubjectState>>;
  /** Number Rocket: what is done on each planet, by "track:planet" (see homework/rocket/planets.ts). */
  rocket?: Record<string, PlanetRecord>;
  /** Times Tables workshop machines, the same shape as the rocket planets. */
  workshop?: Record<string, PlanetRecord>;
  /** The robot built there: its name, and the colour of its body. */
  robot?: { name: string; colour: string };
  /** Maths Quest regions, the same shape again. */
  quest?: Record<string, PlanetRecord>;
  /** A Maths Quest story left half-way: which one, the seed its numbers came from, the next step, and the round so far (see homework/quest/story.ts). */
  questInProgress?: { templateId: string; seed: number; step: number; at: number; right: number; asked: number };
  /** The Great Treasure Hunt, alone and with a brother or sister (see homework/quest/hunt.ts). */
  questHunt?: HuntSave;
  questTogether?: HuntSave;
  /** Bible Quest's Scripture Garden: one plant per scripture id (see bible/garden.ts). */
  garden?: Record<string, GardenPlant>;
  /** Discovery Museum's My Garden: seeds growing in real time (see homework/museum/growGarden.ts). */
  myGarden?: MyGarden;
  /** French Town. Read it through frenchOf() (homework/french/save.ts), which brings an older one up to date. */
  frenchTown?: FrenchTownSave;
  /** Word Detectives. Read it through detectiveOf() (homework/detective/save.ts), which brings an older one up to date. */
  detective?: DetectiveSave;
  /** Word Workshop (Spellings). Read it through workshopOf() (homework/spell/save.ts), which brings an older one up to date. */
  wordWorkshop?: WordWorkshopSave;
  /** Learning Arcade: per cabinet and mode, the best score, last score and plays; and questions to try again. */
  arcade?: ArcadeSave;
  /** Sticker Book: the day each sticker was won, by sticker id. */
  stickers?: Record<string, string>;
  /** Today's Plan: the tables chosen for that day. */
  plan?: { day: string; ids: string[] };
  /** Trophy shelf: a finished world's once-only celebration has been seen, by world. */
  trophies?: Record<string, 'celebrated'>;
  updatedAt: string;
}

/** Word Detectives, version 2. Version 1 had only cases and culprits. */
export interface DetectiveSave {
  v: 2;
  /** Mysteries solved, replays too. */
  cases: number;
  /** Who did it in the last 40, for the clue board: friend ids, or "chien:#23324A" from version 1. */
  culprits: string[];
  /** Stories solved, by id. */
  solved: string[];
  /** Mystery friends met, by id. */
  friends: string[];
  /** The last rank that has been celebrated, and the gadgets won. */
  rank: number;
  gadgets: string[];
  disguise?: string;
  disguises: string[];
  /** The neighbourhood last visited, and the furthest one open. */
  hood: number;
  open: number;
  lastDaily?: string;
  dailyStreakDays: string[];
  /** The day each word was solved, by lower-case word. */
  stickers: Record<string, string>;
  /** The neighbourhood where each word was first met. */
  met: Record<string, number>;
}

/** The Learning Arcade. Everything but scores and misses came later, so a missing one means none yet. */
export interface ArcadeSave {
  /** By cabinet and way of playing. `stars` is the most won. */
  scores: Record<string, { best: number; last: number; plays: number; acc: number; stars?: number }>;
  /** Questions to try again, checked as they are read (homework/arcade/state.ts). */
  misses: { skill: string; answer: string; input: string; id?: string }[];
  /** Answers given in rounds too short to count as one. */
  shortAnswers?: number;
  /** The day each of Ezra's cabinets was last warmed up. */
  warmed?: Record<string, string>;
  /** Penny Tokens ever earned, and ever spent. */
  tokens?: number;
  spent?: number;
  tokenDay?: { day: string; n: number };
  /** The cabinet played last. */
  last?: string;
  /** Prizes chosen at the Prize Counter, and the day. */
  prizes?: Record<string, string>;
  /** The hat Penny is wearing, and which cabinet wears which wrap. */
  hat?: string;
  wraps?: Record<string, string>;
  /** The last day the Second-Go Claw was emptied (its bonus is once a day). */
  emptied?: string;
  /** Words Ezra has caught in Word Fishing, and how many times. */
  aquarium?: Record<string, number>;
}

/** Word Workshop, version 2. Version 1 had only stars, rounds, jar and sounds. */
export interface WordWorkshopSave {
  v: 2;
  /** Best stars per station. */
  stars: Partial<Record<'studio' | 'builder' | 'machine' | 'factory' | 'desk', number>>;
  rounds: number;
  /** The newest 120 words in Pipkin's jar, to look at; `jarTotal` is how many there have ever been, and `seen` which. */
  jar: string[];
  jarTotal: number;
  seen: string[];
  /** How each phonics sound is going. */
  sounds: Record<string, { right: number; wrong: number }>;
  /** Word Toys: the days each word was built right first time. */
  toys: Record<string, { made: number; days: string[] }>;
  buddies: string[];
  medals: Partial<Record<string, number>>;
  /** Quill's Rule Cards. */
  rules: Record<string, { right: number; days: string[] }>;
  /** The Friday Spelling Show, by list. */
  shows: Record<string, { best: number; trophy: boolean }>;
  papers: string[];
  cosmetics: { pipkinHat?: string; quillGlasses?: string; paint?: string; owned: string[] };
  /** Jar Parties thrown so far (one every 25 words). */
  parties: number;
  lastVisit?: string;
  lastParade?: string;
  /** Sound Cupboard shelves whose party has been seen. */
  shelves: number[];
}

export interface FamilyState {
  family: FamilyDoc;
  tickets: Ticket[];
  progress: Record<ChildKey, Progress>;
  /** Word lists from the grown-ups (tricky words and spellings). */
  lists: WordList[];
  /** Brick Town player ids a grown-up deleted, so the server copy doesn't bring them back. */
  deletedPlayers: string[];
  /** Random id for this tablet. */
  device: string;
  /** Last successful sync with the home server. */
  lastSync: string | null;
}

// ---------------------------------------------------------------- defaults

export const nowIso = () => new Date().toISOString();
const rid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;

export function defaultSettings(track: Child['track']): HomeworkSettings {
  return track === 'rocket'
    ? { goal: { kind: 'correct', target: 15 }, tables: [2, 5, 10], showTables: null, schoolTables: [2, 5, 10], upTo12: false, to12Known: true, maxStage: 8, spellings: [], ticketMinutes: 30, rule: 'on', weekendFree: false, bonus: true }
    : { goal: { kind: 'correct', target: 25 }, tables: [3, 4, 8], showTables: null, schoolTables: [3, 4, 8], upTo12: true, to12Known: true, maxStage: 8, spellings: [], ticketMinutes: 30, rule: 'on', weekendFree: false, bonus: true };
}

/** Fills in settings added since a copy was saved (keeps the grown-ups' old choices). */
function upgradeSettings(track: Child['track'], old: Partial<HomeworkSettings> | undefined): HomeworkSettings {
  const s = { ...defaultSettings(track), ...(old ?? {}) };
  // Phase 1's picked tables become the "doing this at school" tables
  if (old && old.schoolTables === undefined && Array.isArray(old.tables)) s.schoolTables = old.tables.filter((t) => t >= 1 && t <= 10);
  // It used to be off for everyone. A Year 3 child's tables now go to 12, once; a grown-up can still switch it off
  if (old && track === 'quest' && !old.to12Known) s.upTo12 = true;
  if (s.showTables !== null && !Array.isArray(s.showTables)) s.showTables = null;
  return s;
}

/** The two children, as first set up. A grown-up can rename them and change everything else. */
export function defaultFamily(): FamilyDoc {
  const children: Child[] = [
    { key: 'ezra', displayName: 'Ezra', yearGroup: 'R', animal: 'robot', colour: '#3BA7E8', pid: rid('child'), track: 'rocket' },
    { key: 'ebony', displayName: 'Ebony-Rose', yearGroup: '3', animal: 'unicorn', colour: '#C9A7FF', pid: rid('child'), track: 'quest' },
  ];
  return {
    children,
    settings: Object.fromEntries(children.map((c) => [c.key, defaultSettings(c.track)])),
    pin: null,
    // Old date, so a copy already on the server always wins over a fresh tablet.
    updatedAt: '2000-01-01T00:00:00.000Z',
  };
}

export function emptyProgress(): Progress {
  return { skills: {}, days: {}, bests: {}, words: {}, tricky: [], updatedAt: '2000-01-01T00:00:00.000Z' };
}

export function emptyDay(): DayStats {
  return { correct: 0, wrong: 0, seconds: 0, rounds: 0, ticket: false, bonus: false };
}

// ---------------------------------------------------------------- the live copy

/** `quiet` is true when the change came from the server (no need to send it back). */
type Listener = (s: FamilyState, quiet: boolean) => void;
let state: FamilyState | null = null;
const listeners = new Set<Listener>();
let storage: Pick<Storage, 'getItem' | 'setItem'> | null = typeof localStorage !== 'undefined' ? localStorage : null;

/** For tests: use a different storage (or none). */
export function useFamilyStorage(s: Pick<Storage, 'getItem' | 'setItem'> | null): void {
  storage = s;
  state = null;
}

function load(): FamilyState {
  const fresh: FamilyState = { family: defaultFamily(), tickets: [], progress: {}, lists: [], deletedPlayers: [], device: rid('tablet'), lastSync: null };
  try {
    const raw = storage?.getItem(FAMILY_KEY);
    if (!raw) return fresh;
    const s = JSON.parse(raw) as Partial<FamilyState>;
    const family = s.family && Array.isArray(s.family.children) ? s.family : fresh.family;
    for (const c of family.children) family.settings[c.key] = upgradeSettings(c.track, family.settings[c.key]);
    return {
      family,
      tickets: Array.isArray(s.tickets) ? s.tickets : [],
      progress: s.progress ?? {},
      lists: Array.isArray(s.lists) ? s.lists : [],
      deletedPlayers: s.deletedPlayers ?? [],
      device: s.device ?? fresh.device,
      lastSync: s.lastSync ?? null,
    };
  } catch {
    return fresh;
  }
}

export function fam(): FamilyState {
  if (!state) state = load();
  return state;
}

/** Saves and tells listeners (screens and the sync). */
export function saveFamily(quiet = false): void {
  const s = fam();
  try { storage?.setItem(FAMILY_KEY, JSON.stringify(s)); } catch { /* storage full: keep going in memory */ }
  listeners.forEach((l) => l(s, quiet));
}

/** Joins the server's copy into this tablet's copy (see merge.ts for the rules). */
export function mergeIn(r: Partial<FamilyState>): void {
  const s = fam();
  if (r.family && Array.isArray(r.family.children)) {
    s.family = newer(s.family, r.family)!;
    for (const c of s.family.children) s.family.settings[c.key] = upgradeSettings(c.track, s.family.settings[c.key]);
  }
  if (Array.isArray(r.tickets)) s.tickets = mergeTickets(s.tickets, r.tickets);
  if (Array.isArray(r.lists)) s.lists = mergeById(s.lists, r.lists);
  if (r.progress) for (const [k, p] of Object.entries(r.progress)) s.progress[k] = mergeProgress(s.progress[k], p) as Progress;
  if (Array.isArray(r.deletedPlayers)) s.deletedPlayers = [...new Set([...s.deletedPlayers, ...r.deletedPlayers])];
  saveFamily(true);
}

export function onFamily(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Call after changing the family document (children, settings, PIN). */
export function touchFamily(): void {
  fam().family.updatedAt = nowIso();
  saveFamily();
}

export const child = (key: ChildKey | null | undefined): Child | undefined => fam().family.children.find((c) => c.key === key);
export const settingsFor = (key: ChildKey): HomeworkSettings => (fam().family.settings[key] ??= defaultSettings(child(key)?.track ?? 'quest'));

export function progressFor(key: ChildKey): Progress {
  const s = fam();
  if (!s.progress[key]) s.progress[key] = emptyProgress();
  const p = s.progress[key];
  p.words ??= {}; p.tricky ??= []; p.bests ??= {}; p.skills ??= {}; p.days ??= {}; p.discovery ??= {};
  return p;
}

export function touchProgress(key: ChildKey): void {
  progressFor(key).updatedAt = nowIso();
  saveFamily();
}

/** yyyy-mm-dd in the tablet's own time zone. */
export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function today(key: ChildKey, now = new Date()): DayStats {
  const p = progressFor(key);
  const k = dayKey(now);
  // Same object every time (fill in missing counts in place), so changes stick
  const d = (p.days[k] ??= emptyDay());
  for (const [f, v] of Object.entries(emptyDay())) if (d[f] === undefined) d[f] = v;
  return d;
}

// ---------------------------------------------------------------- goal and tickets

/** How far through today's goal, 0 to 1 (can go past 1 towards the bonus). */
export function goalProgress(key: ChildKey, now = new Date()): { done: number; target: number; kind: GoalKind; frac: number } {
  const g = settingsFor(key).goal;
  const d = today(key, now);
  const done = g.kind === 'correct' ? d.correct : g.kind === 'minutes' ? Math.floor(d.seconds / 60) : d.rounds;
  const target = Math.max(1, g.target);
  return { done, target, kind: g.kind, frac: done / target };
}

const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;

/** The rule that applies right now (weekend free play counts as Off). */
export function ruleNow(key: ChildKey, now = new Date()): TicketRule {
  const s = settingsFor(key);
  if (s.rule === 'on' && s.weekendFree && isWeekend(now)) return 'off';
  return s.rule;
}

const ticketLeft = (t: Ticket) => (t.endedAt ? 0 : Math.max(0, t.minutes * 60 - t.usedSeconds));

export function activeTickets(key: ChildKey): Ticket[] {
  return fam().tickets.filter((t) => t.child === key && ticketLeft(t) > 0);
}

/** Seconds of Brick Town time left on all of a child's tickets together. */
export function ticketSeconds(key: ChildKey): number {
  return activeTickets(key).reduce((n, t) => n + ticketLeft(t), 0);
}

export const hasTicket = (key: ChildKey) => ticketSeconds(key) > 0;

function addTicket(key: ChildKey, minutes: number, reason: Ticket['reason']): Ticket {
  const t: Ticket = { id: rid('ticket'), child: key, minutes, reason, earnedAt: nowIso(), usedSeconds: 0, startedAt: null, endedAt: null, updatedAt: nowIso() };
  fam().tickets.push(t);
  // Keep the list short: drop used-up tickets older than a fortnight.
  const cutoff = new Date(Date.now() - 14 * 864e5).toISOString();
  fam().tickets = fam().tickets.filter((x) => ticketLeft(x) > 0 || x.earnedAt > cutoff);
  saveFamily();
  return t;
}

/**
 * Checks today's goal and hands out a ticket the first time it is reached,
 * and a bonus ticket at twice the goal (when the grown-ups allow it).
 * Returns the new ticket, if any.
 */
export function checkTicket(key: ChildKey, now = new Date()): Ticket | null {
  const d = today(key, now);
  const s = settingsFor(key);
  const g = goalProgress(key, now);
  if (!d.ticket && g.frac >= 1) {
    d.ticket = true;
    touchProgress(key);
    return addTicket(key, s.ticketMinutes, 'homework');
  }
  if (s.bonus && d.ticket && !d.bonus && g.frac >= 2) {
    d.bonus = true;
    touchProgress(key);
    return addTicket(key, Math.max(10, Math.round(s.ticketMinutes / 2)), 'bonus');
  }
  return null;
}

export function grantTicket(key: ChildKey, minutes: number): Ticket {
  return addTicket(key, minutes, 'grant');
}

/**
 * Uses up Brick Town time from the oldest ticket first. `seconds` is capped so
 * a tablet that slept doesn't eat the ticket. Returns the seconds left in all.
 */
export function useTicketTime(key: ChildKey, seconds: number): number {
  let left = Math.min(Math.max(0, seconds), 15);
  for (const t of activeTickets(key)) {
    if (left <= 0) break;
    t.startedAt ??= nowIso();
    const take = Math.min(left, ticketLeft(t));
    t.usedSeconds += take;
    left -= take;
    if (ticketLeft(t) <= 0) t.endedAt = nowIso();
    t.updatedAt = nowIso();
  }
  saveFamily();
  return ticketSeconds(key);
}

/** Marks the oldest ticket as started (the child just arrived by train). */
export function startTicket(key: ChildKey): void {
  const t = activeTickets(key)[0];
  if (t && !t.startedAt) { t.startedAt = nowIso(); t.updatedAt = nowIso(); saveFamily(); }
}

/** Can this child go into a Brick Town game now? */
export function gamesOpen(key: ChildKey | null | undefined, now = new Date()): boolean {
  if (!key || !child(key)) return true;
  return ruleNow(key, now) !== 'on' || hasTicket(key);
}

/** Gentle rule with a ticket: a gold carriage and double coins. */
export function goldCarriage(key: ChildKey | null | undefined, now = new Date()): boolean {
  return !!key && !!child(key) && ruleNow(key, now) === 'gentle' && hasTicket(key);
}

// ---------------------------------------------------------------- grown-ups PIN

/** Not strong security: it keeps a curious 8-year-old out of the settings. */
export function hashPin(pin: string): string {
  let h = 2166136261;
  for (const c of `learnplay:${pin}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}

export function setPin(pin: string | null): void {
  fam().family.pin = pin ? hashPin(pin) : null;
  touchFamily();
}

export const pinMatches = (pin: string) => fam().family.pin === hashPin(pin);
