/**
 * A helper that plays Pebble Hollow's goals by doing whatever Old Granite's
 * chalk marks suggest. Used by the tests (to prove that following the chalk
 * finishes every goal, in both play styles) and by the screenshot script.
 * Never used during normal play.
 */
import { buyIdea, canAfford, goalNow, hazelHere, shooAt, sing, trade, TRADES, type HollowState } from './sim';
import { suggest, useSuggestion } from './suggest';

export function autoStep(s: HollowState) {
  // Shoo any Gobblegrub straight away
  for (const g of s.grubs) if (g.state !== 'out') shooAt(s, g.x, g.y);
  // Swap with Hazel when wood runs low
  if (hazelHere(s) && s.inv.wood < 6) {
    for (let i = 0; i < TRADES.length; i++) if (TRADES[i].get.wood && canAfford(s, TRADES[i].give) && (TRADES[i].give.food ? s.inv.food > 10 : true) && !(TRADES[i].give.gem && goalNow(s)?.id === 'gems')) trade(s, i);
  }
  sing(s);
  if (s.inv.gem >= 3 && goalNow(s)?.id !== 'paths') buyIdea(s, 'shovels') || buyIdea(s, 'barrows');
  const g = suggest(s);
  if (g) useSuggestion(s, g);
}
