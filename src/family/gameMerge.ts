/**
 * How each game's saved progress is joined when two tablets have both played it. Used by the
 * apps and the home server, so it imports only plain functions.
 *
 * The newer copy is the starting point (it has the right world, room and place on the map).
 * Then, by these rules, stars, bests, finds and unlocks take the best of both copies, and
 * lists are joined. A field with no rule is the newer copy's; one it doesn't have is the
 * older copy's. A game only one tablet has played is always kept.
 *
 * A game's own save change adds its new fields here.
 */
import { latestVersion, migrate } from '../core/saveSteps.ts';

type Json = any;
type Rule =
  | 'max' | 'min'      // best numbers (an empty one never wins)
  | 'or'               // true once true
  | 'union'            // both lists, without repeats
  | 'flags'            // a list of yes/no: yes if either is
  | 'ghost'            // the faster replay
  | { each: Rule }     // a table: every row by this rule
  | { of: Rules }      // a group of fields, each by its own rule
  | ((newer: Json, older: Json, newerWhole: Json, olderWhole: Json) => Json);
type Rules = Record<string, Rule>;

const isObj = (v: unknown): v is Record<string, Json> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const key = (v: unknown) => (typeof v === 'object' ? JSON.stringify(v) : `${typeof v}:${String(v)}`);

function join(rule: Rule, a: Json, b: Json, A: Json, B: Json): Json {
  if (typeof rule === 'function') return rule(a, b, A, B);
  if (b === undefined || b === null) return a;
  if (a === undefined || a === null) return b;
  if (rule === 'max') return isNum(a) && isNum(b) ? Math.max(a, b) : isNum(a) ? a : b;
  if (rule === 'min') return isNum(a) && isNum(b) ? Math.min(a, b) : isNum(a) ? a : b;
  if (rule === 'or') return !!a || !!b;
  if (rule === 'ghost') return isNum(b.t) && (!isNum(a.t) || b.t < a.t) ? b : a;
  if (rule === 'union' || rule === 'flags') {
    if (!Array.isArray(a) || !Array.isArray(b)) return Array.isArray(a) ? a : b;
    if (rule === 'flags') return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => !!a[i] || !!b[i]);
    const have = new Set(a.map(key));
    return [...a, ...b.filter((x: Json) => { const k = key(x); if (have.has(k)) return false; have.add(k); return true; })];
  }
  if (!isObj(a) || !isObj(b)) return isObj(a) ? a : isObj(b) ? b : a;
  if ('of' in rule) return fields(rule.of, a, b);
  const out: Record<string, Json> = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = join(rule.each, a[k], v, a, b);
  return out;
}

function fields(rules: Rules, a: Record<string, Json>, b: Record<string, Json>): Record<string, Json> {
  const out: Record<string, Json> = { ...b, ...a };
  for (const [k, r] of Object.entries(rules)) if (k in a || k in b) out[k] = join(r, a[k], b[k], a, b);
  return out;
}

/** Only joined when both copies are of the same world (it was made from the same seed). */
const sameWorld = (r: Rule): Rule => (a, b, A, B) => (A.seed === B.seed ? join(r, a, b, A, B) : a);

/** Today's list: joined if both are for the same day, else the later day's. */
const today = (list: string, day: string, r: Rule): Rule => (a, b) => {
  if (!isObj(a) || !isObj(b)) return isObj(a) ? a : b;
  if (a[day] === b[day]) return { ...a, [list]: join(r, a[list], b[list], a, b) };
  return String(a[day]) > String(b[day]) ? a : b;
};

/**
 * Money that is spent inside a game, where the save has no record of what went where. It is the
 * newer copy's, unless the older one has bought more: then the smaller of the two, so what was
 * spent isn't handed back along with the thing it bought.
 */
const spent = (bought: (s: Json) => number): Rule => (a, b, A, B) => {
  if (!isNum(a) || !isNum(b)) return isNum(a) ? a : b;
  return bought(B) > bought(A) ? Math.min(a, b) : a;
};
const total = (o: unknown) => (isObj(o) ? Object.values(o).reduce((n: number, v) => n + (isNum(v) ? v : Array.isArray(v) ? v.length : 0), 0) : 0);
const count = (l: unknown) => (Array.isArray(l) ? l.length : 0);

/** Block Builder's three worlds: the newer copy of each, unless that place has been cleared since. */
const shelf: Rule = (a, b, A, B) => [0, 1, 2].map((i) => {
  const gone = [A, B].map((s) => String(s.cleared?.[i] ?? '')).sort().pop()!;
  const [x, y] = [a, b].map((l) => (isObj(l?.[i]) && String(l[i].made ?? '') >= gone ? l[i] : null));
  return x && y ? (String(y.upd) > String(x.upd) ? y : x) : x ?? y;
});

const RULES: Record<string, Rules> = {
  bolt: {
    levels: { each: { of: {
      done: 'or', rescued: 'union', gear: 'or', bestTime: 'min', bestStars: 'max', ghost: 'ghost',
      badges: { of: { bolts: 'or', speedy: 'or', nobump: 'or' } }, bestBolts: 'max', silly: 'or',
    } } },
    // What is switched on, and the paint and hat worn, are the newer copy's
    gadgets: { of: { built: 'union' } }, looks: { of: { owned: 'union' } },
    stickers: 'union', seen: { of: { worldIntro: 'union', bonkPractice: 'or', jokes: 'max' } },
  },
  dragon: {
    levels: { each: { of: { done: 'or', scales: 'flags', shard: 'or', bestTime: 'min', dragonTime: 'min', ghost: 'ghost' } } },
    coins: 'union', endings: 'union', gems: 'max', seenIntro: 'or',
    // Race mode, Flicker, what is on each shelf and what Wren wears are the newer copy's
    lair: { of: { owned: 'union', seenKeepers: 'union' } }, stamps: { each: 'union' }, stickers: 'union',
    lanterns: { each: { of: { done: 'or', stars: 'max', best: 'min' } } },
  },
  bobbin: {
    levels: { each: { of: { done: 'or', coins: 'flags', page: 'or', secrets: 'union', bestTime: 'min' } } },
    owned: 'union', buttonsAll: 'max', seenIntro: 'or', seenFinale: 'or', glade: 'or', seenWood: 'or',
    version: 'max', worlds: { each: { of: { seenWelcome: 'or', done: 'or' } } }, found: { each: 'or' }, door: { of: { opened: 'or', flown: 'or' } },
    lanterns: { each: 'max' }, glideSeconds: 'max', buttonsTaken: { each: 'union' },
    // Every Button ever found, less the most that either copy has spent
    buttons: (a, b, A, B) => {
      const all = Math.max(A.buttonsAll ?? 0, B.buttonsAll ?? 0);
      const out = Math.max((A.buttonsAll ?? 0) - (a ?? 0), (B.buttonsAll ?? 0) - (b ?? 0), 0);
      return Math.max(0, all - out);
    },
  },
  comet: {
    upgrades: { each: 'max' }, stars: 'max', done: { each: 'max' }, visited: 'union', deliveries: 'max', painted: 'or', patrolBest: 'max',
    regions: 'union', finds: 'union', board: today('done', 'day', 'union'),
  },
  turbo: {
    tracks: { each: { of: { races: 'max', wins: 'max', bestLap: 'min', bestPlace: 'min' } } },
    cupWins: 'max', chaseWins: 'max', chaseBest: 'min', built: 'or',
  },
  tower: {
    upgrades: { each: 'max' }, hats: 'union', found: 'union', bestFloor: 'max', lanternLit: 'or', bosses: 'union', runs: 'max', introSeen: 'or',
    stars: { each: 'flags' }, lanternStars: { each: 'union' }, friends: 'union', stickers: 'union', lifts: 'union', campRooms: 'union', campDecor: 'union', littleClimbs: 'max',
    flame: { of: { size: 'max' } },
    // Tries at a boss go back to none when it is calmed, so they are the newer copy's, like the stripes worn
    daily: today('best', 'date', 'max'), embers: spent((s) => total(s.upgrades) + count(s.hats)),
  },
  hollow: { goal: sameWorld('max'), ideas: sameWorld('union'), flags: sameWorld({ each: 'or' }), stats: sameWorld({ each: 'max' }) },
  blocks: {
    worlds: shelf, cleared: (a, b) => [0, 1, 2].map((i) => (String(a?.[i] ?? '') > String(b?.[i] ?? '') ? a[i] : b?.[i] ?? '')),
    gems: 'max', gemsFound: 'max', gemsPaid: 'max', snaps: 'max', booms: 'max', rank: 'max', challenges: 'union',
    blueprints: { each: 'max' }, bugs: 'union', treasure: 'union', packs: 'union', orders: { each: 'max' }, tips: 'union',
  },
  // The rooms are the newer copy's: joining two would put pieces on top of each other
  dream: { paid: 'max', shown: 'max', lastPaidDay: 'max', hearts: 'max', level: 'max', unlockedRooms: 'union', owned: 'union', guestBook: 'union', sets: 'union', photos: 'union', pet: { of: {} } },
  clickety: {
    stage: 'max', jobsDone: 'max', stars: 'max', goals: { each: 'max' }, built: 'union',
    coppers: spent((s) => count(s.owned) + total(s.fleet) + total(s.parts) + total(s.painted) + count(s.station)),
    owned: 'union', fleet: { each: 'max' }, parts: { each: 'union' }, painted: { each: 'max' }, station: 'union', capSeen: 'max',
  },
};

/** Joins one game's progress from two copies. */
export function mergeGame(id: string, newer: unknown, older: unknown): unknown {
  if (newer === undefined || newer === null) return older;
  if (!isObj(newer) || !isObj(older)) return newer;
  return fields(RULES[id] ?? {}, newer, older);
}

/** Joins every game, taking each game's save version into account: only like is joined with like. */
export function mergeGames(newer: Games, older: Games): Games {
  const games: Record<string, unknown> = {}, saveV: Record<string, number> = {};
  for (const id of new Set([...Object.keys(newer.games ?? {}), ...Object.keys(older.games ?? {})])) {
    let a = newer.games?.[id], b = older.games?.[id];
    let va = newer.saveV?.[id] ?? 1, vb = older.saveV?.[id] ?? 1;
    // A tablet still on yesterday's app sends yesterday's save: bring it up to date, so nothing in it is lost
    if (isObj(a) && isObj(b) && va !== vb && Math.max(va, vb) <= latestVersion(id)) {
      ({ saved: a, version: va } = migrate(id, a, va));
      ({ saved: b, version: vb } = migrate(id, b, vb));
    }
    // A copy from a later version than this app knows is whole as it is: an older one can't be mixed into it
    games[id] = !isObj(a) || !isObj(b) || va === vb ? mergeGame(id, a, b) : va > vb ? a : b;
    const v = !isObj(a) ? vb : !isObj(b) ? va : Math.max(va, vb);
    if (v > 1) saveV[id] = v;
  }
  return { games, saveV: Object.keys(saveV).length ? saveV : undefined };
}
interface Games { games?: Record<string, unknown>; saveV?: Record<string, number> }
