/**
 * The child's Copper tin. Every change is made here on the tablet at once, so
 * the shop never waits, and is sent to the home server, which keeps the real
 * tin and checks each change with the same rules (rules.ts).
 *
 * Each change has its own ticket number, so a double tap or a message sent
 * twice counts once. When the home server can't be reached the changes wait
 * on the tablet (deviceBank.ts) and are sent next time: nothing earned is lost.
 */
import { appRoot } from '../../../family/sync';
import { loadWaiting, saveWaiting, type Waiting } from './deviceBank';
import { applyOp, mendWallet, walletOf, type Op, type OpResult, type SentOp, type Wallet } from './rules';

export interface Tin extends Wallet {}
export interface Bank {
  /** The progress this tin belongs to. The bank writes the tin's fields into it and calls `save`. */
  attach(p: Tin, save: () => void, onChange?: () => void): void;
  /** Buy, sell or paint: done now, checked by the server after. */
  act(o: Op): OpResult;
  /** Coppers a finished job has already put in the tin. */
  earned(n: number): void;
  /** Ask the home server for the real tin, and send anything waiting. */
  sync(): Promise<boolean>;
}

export type Send = (body: unknown) => Promise<{ wallet?: unknown }>;

async function post(body: unknown, ms = 5000): Promise<{ wallet?: unknown }> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(new URL('api/clickety', appRoot()).toString(), {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
      signal: ctl.signal, cache: 'no-store', credentials: 'same-origin',
    });
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) throw new Error('Not the family server');
    return await res.json() as { wallet?: unknown };
  } finally { clearTimeout(timer); }
}

const ticket = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`.toLowerCase();

/** `player` null: looking round someone else's railway, or a test page. Changes are made but never sent or kept. */
export function makeBank(player: string | null, send: Send = post): Bank {
  let p: Tin | null = null, save = () => {}, changed: (() => void) | undefined;
  let waiting: Waiting = player ? loadWaiting(player) : { base: null, ops: [] };
  let busy: Promise<boolean> | null = null;
  const keep = () => { if (player) saveWaiting(player, waiting); };
  const note = (o: Op) => {
    if (!player) return;
    if (!waiting.ops.length && p) waiting.base ??= walletOf(p);
    waiting.ops.push({ nonce: ticket(), o });
    keep();
    void bank.sync();
  };

  const once = async (): Promise<boolean> => {
    if (!player || !p) return false;
    // With nothing waiting, the tin on the tablet is the whole story
    const base = waiting.ops.length && waiting.base ? waiting.base : walletOf(p);
    const sent: SentOp[] = waiting.ops.slice(0, 200);
    let real: Wallet;
    try {
      const r = await send({ player, base, ops: sent });
      if (!r.wallet) return false;
      real = mendWallet(r.wallet);
    } catch { return false; }
    const done = new Set(sent.map((s) => s.nonce));
    waiting = { base: real, ops: waiting.ops.filter((x) => !done.has(x.nonce)) };
    keep();
    // Anything done while the message was on its way goes on top
    let now = real;
    for (const { o } of waiting.ops) { const r = applyOp(now, o); if (r.ok) now = r.wallet; }
    if (p) {
      const before = JSON.stringify(walletOf(p));
      Object.assign(p, now);
      if (JSON.stringify(walletOf(p)) !== before) { save(); changed?.(); }
    }
    return true;
  };

  const bank: Bank = {
    attach(progress, s, onChange) { p = progress; save = s; changed = onChange; },
    act(o) {
      if (!p) return { ok: false, error: 'unknown' };
      const before = walletOf(p);
      const r = applyOp(p, o);
      if (!r.ok) return r;
      if (player && !waiting.ops.length) waiting.base = before;
      Object.assign(p, r.wallet);
      save();
      note(o);
      return r;
    },
    earned(n) {
      if (n <= 0 || !p) return;
      if (player && !waiting.ops.length) waiting.base = { ...walletOf(p), coppers: p.coppers - n };
      note({ op: 'earn', n });
    },
    async sync() {
      while (busy) await busy;
      busy = once();
      try { return await busy; } finally { busy = null; }
    },
  };
  return bank;
}
