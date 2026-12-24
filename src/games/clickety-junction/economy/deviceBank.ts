/**
 * Changes to the Copper tin that are waiting on this tablet to be sent to the
 * home server, and the tin as it was before them. Ids and numbers only.
 */
import { isSentOp, mendWallet, type SentOp, type Wallet } from './rules';

export interface Waiting { base: Wallet | null; ops: SentOp[] }
export const waitingKey = (player: string) => `clickety_waiting_${player}`;

export function loadWaiting(player: string): Waiting {
  try {
    const v = JSON.parse(localStorage.getItem(waitingKey(player)) ?? 'null');
    if (v && Array.isArray(v.ops)) return { base: v.base ? mendWallet(v.base) : null, ops: v.ops.filter(isSentOp) };
  } catch { /* a broken copy: the tin itself is in the child's save */ }
  return { base: null, ops: [] };
}
export function saveWaiting(player: string, w: Waiting) {
  try { localStorage.setItem(waitingKey(player), JSON.stringify(w)); } catch { /* full or private */ }
}
