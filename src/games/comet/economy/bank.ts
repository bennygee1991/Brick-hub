/**
 * The game's side of the Comet wallet: credits and reputation. When the home
 * server answers it keeps the real wallet and makes every change; this asks it
 * to and keeps a copy on the tablet. With no home server to reach, the wallet
 * lives on this device instead (deviceBank.ts), with the same rules.
 */
import { appRoot } from '../../../family/sync';
import { deviceComet, hasCometDeviceWallet } from './deviceBank';
import { isCometWallet, mendWallet, newCometWallet, type CometWallet, type CompanyOp, type Grade, type ShipOp, type StoryOp } from './rules';

export interface DeliveryReply { credits: number; rep: number; grade: Grade; stars: 1 | 2 | 3; onTime: boolean; limited: boolean }
type Reply = { wallet?: CometWallet; error?: string; token?: string; paid?: number; now?: number } & Partial<DeliveryReply>;

class Refused extends Error { constructor(public reply: Reply) { super(reply.error ?? 'Refused'); } }

/** A finished delivery the home server hasn't heard about yet. */
interface Unsent { token: string; t: number; condition: number; hops: number; at: number }
export const outboxKey = (player: string) => `comet_outbox_${player}`;

export class CometBank {
  wallet: CometWallet;
  online = false;
  where: 'home' | 'device' | null = null;
  /** How far the wallet keeper's clock is ahead of this tablet's (ms): pilots' trips are timed by it. */
  skew = 0;
  private key: string;
  private listeners = new Set<(w: CometWallet) => void>();

  constructor(public player: string) {
    this.key = `comet_wallet_${player}`;
    this.wallet = cachedCometWallet(player);
  }

  // ---------------------------------------------------------------- deliveries still to send
  private get outbox(): Unsent[] {
    try {
      const v = JSON.parse(localStorage.getItem(outboxKey(this.player)) ?? '[]') as Unsent[];
      return Array.isArray(v) ? v.filter((x) => x && typeof x.token === 'string' && [x.t, x.condition, x.hops].every(Number.isFinite)) : [];
    } catch { return []; }
  }
  private set outbox(list: Unsent[]) { try { localStorage.setItem(outboxKey(this.player), JSON.stringify(list.slice(-20))); } catch { /* private mode */ } }
  /** How many finished deliveries are waiting for their pay. */
  get waiting(): number { return this.outbox.length; }
  /** Called when a delivery that had to wait has been paid. */
  onPaid: ((r: { credits: number; rep: number }) => void) | null = null;
  private sending: Promise<void> | null = null;

  /**
   * Sends in any deliveries that finished while the home server was away. The
   * server checks each token, so none can be paid twice; one it no longer
   * wants is dropped.
   */
  sendWaiting(): Promise<void> {
    return this.sending ??= (async () => {
      for (const u of this.outbox) {
        if (this.where !== 'home') return;
        const r = await this.call({ op: 'end', token: u.token, secs: u.t, condition: u.condition, hops: u.hops });
        if (r.error === 'offline') return;
        this.outbox = this.outbox.filter((x) => x.token !== u.token);
        if (!r.error && r.grade) this.onPaid?.({ credits: r.credits ?? 0, rep: r.rep ?? 0 });
      }
    })().finally(() => { this.sending = null; });
  }

  onChange(fn: (w: CometWallet) => void): () => void { this.listeners.add(fn); return () => this.listeners.delete(fn); }

  private keep(w: CometWallet | undefined) {
    if (!w || !isCometWallet(w)) return;
    w = mendWallet(w);
    this.wallet = w;
    try { localStorage.setItem(this.key, JSON.stringify(w)); } catch { /* private mode */ }
    this.listeners.forEach((l) => l(w));
  }

  private async call(body: Record<string, unknown>): Promise<Reply> {
    if (this.where === 'device') return this.onDevice(body);
    try {
      const r = await fetchComet({ player: this.player, ...body });
      this.online = true; this.where = 'home';
      if (Number.isFinite(r.now)) this.skew = r.now! - Date.now();
      this.keep(r.wallet);
      return r;
    } catch (e) {
      if (e instanceof Refused) { this.online = true; this.where = 'home'; if (Number.isFinite(e.reply.now)) this.skew = e.reply.now! - Date.now(); this.keep(e.reply.wallet); return e.reply; }
      // The home server went away part-way through: wait for it rather than mix two wallets
      if (this.where === 'home') { this.online = false; return { error: 'offline' }; }
      this.where = 'device';
      return this.onDevice(body);
    }
  }

  private onDevice(body: Record<string, unknown>): Reply {
    const seed = hasCometDeviceWallet(this.player) ? undefined : this.wallet;
    this.skew = 0;
    const r = deviceComet(this.player, body, seed).body as Reply;
    this.online = true;
    this.keep(r.wallet);
    return r;
  }

  async load(): Promise<boolean> { await this.call({ op: 'get' }); await this.sendWaiting(); return this.online; }

  /** Buy, pick or upgrade a ship, or be thanked for a story job. Resolves to an error message, or null when done. */
  async act(o: ShipOp | StoryOp): Promise<string | null> { const r = await this.call({ ...o }); return r.error ?? null; }

  /** Grow the company: HQ, hiring, sending pilots and collecting their pay. */
  async company(o: CompanyOp): Promise<{ error: string } | { paid: number; limited: boolean }> {
    const r = await this.call({ ...o });
    return r.error ? { error: r.error } : { paid: r.paid ?? 0, limited: !!r.limited };
  }

  /** The cargo is loaded: start the clock. Resolves to the delivery token, or an error. */
  async start(contract: string): Promise<{ token: string } | { error: string }> {
    // A new run clears this player's unfinished ones, so anything waiting goes first
    await this.sendWaiting();
    const r = await this.call({ op: 'start', contract });
    return r.token ? { token: r.token } : { error: r.error ?? 'offline' };
  }

  /** Flew alongside a family member's delivery (needs the home server). */
  async escort(token: string): Promise<{ credits: number; rep: number; limited: boolean } | { error: string }> {
    if (this.where === 'device') return { error: 'offline' };
    const r = await this.call({ op: 'escort', token });
    if (r.error || r.credits === undefined) return { error: r.error ?? 'offline' };
    return { credits: r.credits, rep: r.rep ?? 0, limited: !!r.limited };
  }

  /** Delivered: the server (or this device) checks it and pays. */
  async end(token: string, secs: number, condition: number, hops: number): Promise<DeliveryReply | { error: string }> {
    const r = await this.call({ op: 'end', token, secs, condition, hops });
    // The home server is away: keep the delivery safe and send it when it is back
    if (r.error === 'offline') this.outbox = [...this.outbox, { token, t: secs, condition, hops, at: Date.now() }];
    if (r.error || !r.grade) return { error: r.error ?? 'offline' };
    return { credits: r.credits ?? 0, rep: r.rep ?? 0, grade: r.grade, stars: r.stars ?? 1, onTime: !!r.onTime, limited: !!r.limited };
  }
}

/** The last copy of a player's wallet kept on this tablet (for the ship in Brick Town, and before the wallet loads). */
export function cachedCometWallet(player: string): CometWallet {
  let w: unknown = null;
  try { w = JSON.parse(localStorage.getItem(`comet_wallet_${player}`) ?? 'null'); } catch { /* broken copy */ }
  return mendWallet(isCometWallet(w) ? w : newCometWallet());
}

/** POST api/comet on the home server; a refusal (400) comes back as Refused with the reason. */
async function fetchComet(body: unknown, ms = 5000): Promise<Reply> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(new URL('api/comet', appRoot()).toString(), {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
      signal: ctl.signal, cache: 'no-store', credentials: 'same-origin',
    });
    if (!(res.headers.get('content-type') ?? '').includes('json')) throw new Error('Not the family server');
    const reply = (await res.json()) as Reply;
    if (res.status === 400) throw new Refused(reply);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return reply;
  } finally {
    clearTimeout(timer);
  }
}
