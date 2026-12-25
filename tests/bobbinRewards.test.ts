import { describe, expect, it } from 'vitest';
import { levelStars, shopButtons, townCoins, type Run } from '../src/games/bobbin/rewards';
import { FINDS } from '../src/games/bobbin/worlds';

const lp = (coins: number, page: boolean, secrets: number, of = 3) => ({ coins: Array.from({ length: of }, (_, i) => i < coins), page, secrets: Array.from({ length: secrets }, (_, i) => `s${i}`) });
const run = (o: Partial<Run> = {}): Run => ({ firstClear: false, bell: true, newButtons: 0, ghosts: 0, newCoins: 0, newSecrets: 0, worldDone: false, ...o });

describe('Bobbin’s stars', () => {
  it('is always at least one for getting to the end, and never fewer than before', () => {
    const d = FINDS['1-1'];
    expect(levelStars(lp(0, false, 0), d)).toBe(1);
    expect(levelStars(lp(2, true, 2), d)).toBe(1);
    expect(levelStars(lp(3, false, 0), d)).toBe(2);
    expect(levelStars(lp(3, true, 1), d)).toBe(2);
    expect(levelStars(lp(3, true, 2), d)).toBe(3);
  });
  it('a level with no page needs only the coins and secrets, and one with nothing to find gives three', () => {
    expect(levelStars(lp(3, false, 2), { coins: 3, page: false, secrets: 2 })).toBe(3);
    expect(levelStars(lp(0, false, 0, 0), { coins: 0, page: false, secrets: 0 })).toBe(3);
  });
});

describe('Bobbin’s Buttons', () => {
  it('the first time round a level pays for every Button and find', () => {
    const r = run({ firstClear: true, newButtons: 91, newCoins: 1, newSecrets: 2 });
    expect(shopButtons(r)).toBe(91);
    expect(townCoins(r)).toBe(5 + 9 + 3 + 4);
    expect(townCoins(run({ firstClear: true, worldDone: true }))).toBe(25);
  });
  it('going round again is still worth a little, but cannot empty the shop', () => {
    const again = run({ ghosts: 91 });
    expect(shopButtons(again)).toBe(10);
    expect(townCoins(again)).toBe(2);
    expect(shopButtons(run({ ghosts: 12 }))).toBe(4);
    expect(townCoins(run({ newButtons: 80 }))).toBe(4);
    // A secret way out has no bell to ring
    expect(shopButtons(run({ bell: false, ghosts: 91 }))).toBe(0);
    // Something new is always paid for
    expect(townCoins(run({ newCoins: 2 }))).toBe(8);
  });
});
