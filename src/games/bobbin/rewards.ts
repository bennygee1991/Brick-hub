/** What finishing a Bobbin level is worth: stars, shop Buttons and town coins. Plain sums, no screen. */
import type { BLevel } from './progress';
import type { Finds } from './worlds';

/** One star for getting there, two for every Dragon Coin, three for the Story Page and every secret as well (over all your visits). */
export function levelStars(lp: Pick<BLevel, 'coins' | 'page' | 'secrets'>, d: Finds): 1 | 2 | 3 {
  if (lp.coins.filter(Boolean).length < d.coins) return 1;
  return (!d.page || lp.page) && lp.secrets.length >= d.secrets ? 3 : 2;
}

export interface Run {
  firstClear: boolean;
  /** The bell was rung (not a secret way out). */
  bell: boolean;
  /** Buttons never collected before, and ones that had been. */
  newButtons: number;
  ghosts: number;
  newCoins: number;
  newSecrets: number;
  worldDone: boolean;
}

/** Buttons for Mrs Thimbleby's shop: every new one, and a small thank-you for coming back. */
export const shopButtons = (r: Run): number => r.newButtons + (!r.firstClear && r.bell ? Math.min(10, 3 + Math.floor(r.ghosts / 10)) : 0);

/** Town coins. Going round again pays a little, never more than 4; anything new is always paid in full. */
export function townCoins(r: Run): number {
  const buttons = Math.floor(r.newButtons / 10);
  return (r.firstClear ? 5 + buttons : Math.min(4, 2 + buttons)) + r.newCoins * 3 + r.newSecrets * 2 + (r.worldDone ? 20 : 0);
}
