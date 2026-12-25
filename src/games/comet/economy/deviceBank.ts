/**
 * The Comet wallet kept on this device, for when there's no home computer to
 * ask. It answers the same calls as the home server's api/comet with the same
 * rules from rules.ts.
 *
 * Honest limit: anything kept on a device can be changed by someone who knows
 * how, so only the home server's wallet is protected.
 */
import { STORY_OPS, applyStoryOp, type StoryOp, COMPANY_OPS, applyCompanyOp, type CompanyOp, SHIP_OPS, applyShipOp, checkDelivery, checkStart, contractById, dayKey, isCometWallet, mendWallet, newCometWallet, payDelivery, rollDay, type CometWallet, type ShipOp } from './rules';

interface Run { token: string; contract: string; day: string; started: number; used: boolean }
interface Store { wallet: CometWallet; runs: Run[] }
type Reply = { status: number; body: Record<string, unknown> };

export const cometDeviceKey = (player: string) => `comet_device_${player}`;
export const hasCometDeviceWallet = (player: string) => { try { return !!localStorage.getItem(cometDeviceKey(player)); } catch { return false; } };

function load(player: string, seed?: CometWallet): Store {
  try {
    const s = JSON.parse(localStorage.getItem(cometDeviceKey(player)) ?? 'null') as Store | null;
    if (s && isCometWallet(s.wallet) && Array.isArray(s.runs)) return { ...s, wallet: mendWallet(s.wallet) };
  } catch { /* broken copy: start again */ }
  return { wallet: mendWallet(seed && isCometWallet(seed) ? seed : newCometWallet()), runs: [] };
}
function save(player: string, s: Store) { try { localStorage.setItem(cometDeviceKey(player), JSON.stringify(s)); } catch { /* private mode */ } }

/** One call for everything, like the home server's api/comet. */
export function deviceComet(player: string, body: Record<string, any>, seed?: CometWallet, clock = Date.now()): Reply {
  const s = load(player, seed);
  const day = dayKey(new Date(clock));
  s.wallet = rollDay(s.wallet, day);
  const done = (status: number, out: Record<string, unknown>): Reply => { save(player, s); return { status, body: { wallet: s.wallet, ...out } }; };
  if (body.op === 'get') return done(200, {});
  if (body.op === 'start') {
    const id = String(body.contract ?? '');
    const bad = checkStart(s.wallet, id, day);
    if (bad) return done(400, { error: bad });
    const token = `run-${clock.toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    // One contract at a time
    s.runs = [{ token, contract: id, day, started: clock, used: false }];
    return done(200, { token });
  }
  if (body.op === 'end') {
    const run = s.runs.find((r) => r.token === body.token);
    if (!run) return done(400, { error: 'No such delivery' });
    if (run.used) return done(400, { error: 'Already paid' });
    run.used = true;
    const c = contractById(run.contract, run.day);
    if (!c) return done(400, { error: 'No such contract' });
    const r = { secs: Number(body.secs), condition: Number(body.condition), hops: Number(body.hops) };
    const bad = checkDelivery(c, r, clock - run.started) ?? (s.wallet.done.includes(c.id) ? 'Already delivered today' : null);
    if (bad) return done(400, { error: bad });
    const paid = payDelivery(s.wallet, c, r, day);
    s.wallet = paid.wallet;
    return done(200, { credits: paid.credits, rep: paid.rep, grade: paid.grade, stars: paid.stars, onTime: paid.onTime, limited: paid.limited });
  }
  if (STORY_OPS.includes(body.op)) {
    const res = applyStoryOp(s.wallet, { op: 'story', job: String(body.job ?? '') } as StoryOp);
    if ('error' in res) return done(400, { error: res.error });
    s.wallet = res.wallet;
    return done(200, {});
  }
  if (SHIP_OPS.includes(body.op)) {
    const res = applyShipOp(s.wallet, { op: body.op, ship: body.ship, slot: body.slot, stars: body.stars, levels: body.levels } as ShipOp);
    if ('error' in res) return done(400, { error: res.error });
    s.wallet = res.wallet;
    return done(200, {});
  }
  if (COMPANY_OPS.includes(body.op)) {
    const res = applyCompanyOp(s.wallet, { op: body.op, part: body.part, pilot: body.pilot, ship: body.ship, to: body.to } as CompanyOp, clock, day);
    if ('error' in res) return done(400, { error: res.error });
    s.wallet = res.wallet;
    return done(200, { paid: res.paid, limited: res.limited });
  }
  return done(400, { error: 'Unknown action' });
}
