/**
 * The game's side of the Turbo Town wallet. When the home server answers it
 * keeps the real wallet and makes every change; this asks it to, and keeps a
 * copy on the tablet. When there's no home server to reach (a phone away from
 * home, or a copy of the app without one), the wallet lives on this device
 * instead (deviceBank.ts), with the same rules, so the game always works.
 *
 * Who's playing is the Brick Town player chosen on this tablet.
 */
import { activePlayer, getSave } from '../../../core/state';
import { appRoot } from '../../../family/sync';
import { deviceTurbo, hasDeviceWallet } from './deviceBank';
import { STARTER_TUNE, isWallet, newWallet, upToDate, type LayoutId, type Medal, type Op, type RaceMode, type Trophy, type Tune, type Wallet } from './rules';

export interface Driver { id: string; name: string }

/** The Brick Town player on this tablet, if one is chosen. */
export function currentDriver(): Driver | null {
  const p = activePlayer();
  return p ? { id: p.id, name: p.name } : null;
}
/** Everyone who plays on this tablet, for choosing when nobody is chosen yet. */
export const allDrivers = (): Driver[] => getSave().players.map((p) => ({ id: p.id, name: p.name }));

export interface CupReply { id: string; round: number; points: number; done: boolean; trophy?: Trophy; bonus?: number }
export interface RaceReply { coins: number; medal: Medal; newBest: boolean; limited: boolean; /** Stars held on this circuit and layout now, and the ones just won (bits, see STAR). */ stars: number; newStars: number; cup?: CupReply }
type Reply = { wallet?: Wallet; error?: string; token?: string; cupToken?: string } & Partial<RaceReply>;

export class Bank {
  wallet: Wallet;
  /** True once the wallet can be used: on the home server or on this device. */
  online = false;
  /** Where the wallet lives: the home server, or this device when there's no server. */
  where: 'home' | 'device' | null = null;
  private key: string;
  private listeners = new Set<(w: Wallet) => void>();

  constructor(public driver: Driver) {
    this.key = `turbo_wallet_${driver.id}`;
    this.wallet = upToDate(cachedTurboWallet(driver.id) ?? newWallet());
  }

  onChange(fn: (w: Wallet) => void): () => void { this.listeners.add(fn); return () => this.listeners.delete(fn); }

  private keep(w: Wallet | undefined) {
    if (!w || !isWallet(w)) return;
    w = upToDate(w);
    this.wallet = w;
    try { localStorage.setItem(this.key, JSON.stringify(w)); } catch { /* private mode */ }
    this.listeners.forEach((l) => l(w));
  }

  private async call(body: Record<string, unknown>): Promise<Reply> {
    if (this.where === 'device') return this.onDevice(body);
    try {
      const r = await fetchTurbo({ player: this.driver.id, ...body });
      this.online = true; this.where = 'home';
      this.keep(r.wallet);
      return r;
    } catch (e) {
      // A refusal from the server still means it's there
      if (e instanceof Refused) { this.online = true; this.where = 'home'; this.keep(e.reply.wallet); return e.reply; }
      // The home server went away part-way through: wait for it rather than mix two wallets
      if (this.where === 'home') { this.online = false; return { error: 'offline' }; }
      // No home server at all: keep the wallet on this device from now on
      this.where = 'device';
      return this.onDevice(body);
    }
  }

  private onDevice(body: Record<string, unknown>): Reply {
    // First time on this device: start from the last copy the home server sent, if any
    const seed = hasDeviceWallet(this.driver.id) ? undefined : this.wallet;
    const r = deviceTurbo(this.driver.id, body, seed).body as Reply;
    this.online = true;
    this.keep(r.wallet);
    return r;
  }

  /** Fetch the wallet. Resolves true when it can be used (home server or this device). */
  async load(): Promise<boolean> { await this.call({ op: 'get' }); return this.online; }

  /** Shop, garage or paint action. Resolves to an error message, or null when done. */
  async act(o: Op): Promise<string | null> { const r = await this.call({ ...o }); return r.error ?? null; }

  /** Start a cup; resolves to its token, or null. */
  async cupStart(cup: string): Promise<string | null> {
    const r = await this.call({ op: 'cupStart', cup });
    return r.cupToken ?? null;
  }

  async raceStart(track: string, layout: LayoutId, car: string, mode: RaceMode = 'trial', cupToken?: string): Promise<string | null> {
    const r = await this.call({ op: 'raceStart', track, layout, car, mode, cupToken });
    return r.token ?? null;
  }

  /** Finish a race: lap times, and the place when racing others. */
  async raceEnd(token: string, time: number, lapTimes: number[], place?: number, seen: { challenge?: boolean; little?: boolean } = {}): Promise<RaceReply | { error: string }> {
    const r = await this.call({ op: 'raceEnd', token, time, lapTimes, place, ...seen });
    if (r.error) return { error: r.error };
    return { coins: r.coins ?? 0, medal: r.medal ?? 'bronze', newBest: !!r.newBest, limited: !!r.limited, stars: r.stars ?? 0, newStars: r.newStars ?? 0, cup: r.cup };
  }

  /** The car being driven (or null before a starter is chosen). */
  get car(): string | null { return this.wallet.current && this.wallet.cars[this.wallet.current] ? this.wallet.current : null; }
  tuneOf(car: string): Tune { return this.wallet.cars[car]?.tune ?? { ...STARTER_TUNE }; }
  paintOf(car: string): { c1?: string; c2?: string; helmet?: string } { const c = this.wallet.cars[car]; return { c1: c?.c1, c2: c?.c2, helmet: c?.helmet }; }
  owns(car: string): boolean { return !!this.wallet.cars[car]; }
}

/** The last copy of a player's wallet on this tablet, or null when there is none yet (the village parks their car from it). */
export function cachedTurboWallet(player: string): Wallet | null {
  try { const w: unknown = JSON.parse(localStorage.getItem(`turbo_wallet_${player}`) ?? 'null'); return isWallet(w) ? w : null; } catch { return null; }
}

class Refused extends Error { constructor(public reply: Reply) { super(reply.error ?? 'Refused'); } }

/** POST api/turbo on the home server; a refusal (400) comes back as Refused with the server's reason. */
async function fetchTurbo(body: unknown, ms = 5000): Promise<Reply> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(new URL('api/turbo', appRoot()).toString(), {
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
