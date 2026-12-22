/**
 * The Turbo Town wallet kept on this device, for when there's no home
 * computer to ask (a phone or tablet away from home, or a copy of the app
 * with no home server). It answers the same calls as the home server and
 * uses the same rules from rules.ts: prices, upgrade costs, race checks,
 * pay, cups and the daily limit.
 *
 * Honest limit: anything kept on a device can be changed by someone who
 * knows how, so only the home server's wallet is protected. Coins won here
 * stay on this device.
 */
import { CAR_PRICES, OPS, CUP_POINTS, FIELD, TRACK_FACTS, applyOp, checkPlace, checkRace, cupById, isWallet, newWallet, payCup, payRace, upToDate, type LayoutId, type Op, type RaceMode, type RaceResult, type Wallet } from './rules';

interface RaceRow { token: string; track: string; layout: LayoutId; car: string; started: number; used: boolean; mode: RaceMode; cup: string | null }
interface CupRow { token: string; cup: string; round: number; points: number; started: number }
interface Store { wallet: Wallet; races: RaceRow[]; cups: CupRow[] }

type Reply = { status: number; body: Record<string, unknown> };

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const newToken = (kind: string) => `${kind}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export const deviceKey = (player: string) => `turbo_device_${player}`;

/** Does this device already keep a Turbo wallet for this player? */
export const hasDeviceWallet = (player: string) => { try { return !!localStorage.getItem(deviceKey(player)); } catch { return false; } };

function load(player: string, seed?: Wallet): Store {
  try {
    const s = JSON.parse(localStorage.getItem(deviceKey(player)) ?? 'null') as Store | null;
    if (s && isWallet(s.wallet) && Array.isArray(s.races) && Array.isArray(s.cups)) return { ...s, wallet: upToDate(s.wallet) };
  } catch { /* broken copy: start again */ }
  return { wallet: upToDate(seed && isWallet(seed) ? seed : newWallet()), races: [], cups: [] };
}
function save(player: string, s: Store) { try { localStorage.setItem(deviceKey(player), JSON.stringify(s)); } catch { /* private mode: lasts this visit */ } }

/** One call for everything, like the home server's api/turbo. */
export function deviceTurbo(player: string, body: Record<string, any>, seed?: Wallet, clock = Date.now()): Reply {
  const s = load(player, seed);
  const w = s.wallet;
  const done = (status: number, out: Record<string, unknown>): Reply => { save(player, s); return { status, body: out }; };
  const op = body.op;
  if (op === 'get') return done(200, { wallet: w });
  if (op === 'cupStart') {
    const cup = cupById(String(body.cup ?? ''));
    if (!cup) return done(400, { error: 'Unknown cup' });
    if (!w.starter) return done(400, { error: 'Choose a starter car first' });
    const token = newToken('cup');
    s.cups = [{ token, cup: cup.id, round: 0, points: 0, started: clock }];
    return done(200, { cupToken: token, cup: { id: cup.id, round: 0, points: 0 }, wallet: w });
  }
  if (op === 'raceStart') {
    const { track, layout, car } = body;
    const mode: RaceMode = body.mode === 'race' || body.mode === 'cup' ? body.mode : 'trial';
    if (typeof track !== 'string' || !TRACK_FACTS[track] || !['short', 'standard', 'long'].includes(layout)) return done(400, { error: 'Unknown track' });
    if (typeof car !== 'string' || !w.cars[car]) return done(400, { error: 'You do not own this car' });
    let cupToken: string | null = null;
    if (mode === 'cup') {
      const c = s.cups.find((x) => x.token === body.cupToken);
      const def = c && cupById(c.cup);
      if (!c || !def) return done(400, { error: 'No such cup' });
      if (def.tracks[c.round] !== track || layout !== 'standard') return done(400, { error: 'Not this cup\'s next race' });
      cupToken = c.token;
    }
    const token = newToken('race');
    s.races = [{ token, track, layout, car, started: clock, used: false, mode, cup: cupToken }];
    return done(200, { token, wallet: w });
  }
  if (op === 'raceEnd') {
    const race = s.races.find((x) => x.token === body.token);
    if (!race) return done(400, { error: 'No such race' });
    if (race.used) return done(400, { error: 'Already paid' });
    const r: RaceResult = { track: race.track, layout: race.layout, time: Number(body.time), lapTimes: body.lapTimes, car: race.car, tune: w.cars[race.car]?.tune, challenge: body.challenge === true, little: body.little === true };
    if (race.mode !== 'trial') { r.place = body.place; r.of = FIELD; }
    const bad = checkRace(r, clock - race.started) ?? checkPlace(race.mode, body.place);
    race.used = true;
    if (bad) return done(400, { error: bad });
    const paid = payRace(w, r, today());
    let wl = paid.wallet;
    let cup: unknown;
    const c = race.cup ? s.cups.find((x) => x.token === race.cup) : undefined;
    const def = c && cupById(c.cup);
    if (c && def) {
      const points = c.points + CUP_POINTS[(r.place ?? FIELD) - 1], round = c.round + 1;
      if (round >= def.tracks.length) {
        const cp = payCup(wl, def, points, today());
        wl = cp.wallet;
        s.cups = s.cups.filter((x) => x !== c);
        cup = { id: def.id, round, points, done: true, trophy: cp.trophy, bonus: cp.bonus };
      } else {
        c.round = round; c.points = points;
        cup = { id: def.id, round, points, done: false };
      }
    }
    s.wallet = wl;
    return done(200, { wallet: wl, coins: paid.coins, medal: paid.medal, newBest: paid.newBest, limited: paid.limited, stars: paid.stars, newStars: paid.newStars, cup });
  }
  if (!OPS.includes(op) || typeof body.car !== 'string' || !(body.car in CAR_PRICES)) return done(400, { error: 'Unknown action' });
  const res = applyOp(w, { op, car: body.car, part: body.part, c1: body.c1, c2: body.c2, helmet: body.helmet, time: body.time, beat: body.beat, chase: body.chase } as Op);
  if ('error' in res) return done(400, { error: res.error, wallet: w });
  s.wallet = res.wallet;
  return done(200, { wallet: res.wallet });
}
