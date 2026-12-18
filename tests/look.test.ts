import { beforeEach, describe, expect, it } from 'vitest';
import { addPlayer, choosePlayer } from '../src/core/profiles';
import { addCoins } from '../src/core/rewards';
import { activePlayer, initState } from '../src/core/state';
import type { Store } from '../src/core/save';
import { buyOutfit, cleanLook, DEFAULT_LOOK, lookOf, OUTFITS, owns, packLook, PACKED_LOOK, saveLook, STARTERS, unpackLook, wear } from '../src/core/look';
import { mergePlayer } from '../src/family/merge';

const mem = (): Store => { const d: Record<string, string> = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };

beforeEach(() => {
  initState(mem());
  choosePlayer(addPlayer('Mia', 'fox').id);
});

describe('Character looks', () => {
  it('an old save with no look gets the default one', () => {
    expect(lookOf(activePlayer()!)).toEqual(DEFAULT_LOOK);
  });

  it('cleans anything odd out of a look', () => {
    const l = cleanLook({ eyes: 'laser', mouth: 'grin', mood: 'dancer', accent: 'red', freckles: 'yes', hat: { id: 'stripes', c: '#000000' }, top: { id: 'hoodie', c: 'url(x)' }, shoes: { id: 'crown' } });
    expect(l).toEqual({ eyes: 'round', mouth: 'grin', mood: 'dancer', freckles: false, top: { id: 'hoodie', c: OUTFITS.find((o) => o.id === 'hoodie')!.colour } });
  });

  it('every outfit has a slot, a name and a sensible price; the free ones are starters', () => {
    const ids = new Set<string>();
    for (const o of OUTFITS) {
      expect(ids.has(o.id), o.id).toBe(false);
      ids.add(o.id);
      expect(o.price).toBeGreaterThanOrEqual(0);
      expect(o.price).toBeLessThanOrEqual(100);
      expect(o.name.length).toBeGreaterThan(1);
    }
    expect(STARTERS).toEqual(OUTFITS.filter((o) => o.price === 0).map((o) => o.id));
  });

  it('buys clothes with coins, only once, and never with coins they do not have', () => {
    const p = activePlayer()!;
    const hoodie = OUTFITS.find((o) => o.id === 'hoodie')!;
    expect(buyOutfit(p, 'hoodie')).toBe('coins');
    addCoins(hoodie.price + 5);
    expect(buyOutfit(p, 'hoodie')).toBe('bought');
    expect(p.coins).toBe(5);
    expect(owns(p, 'hoodie')).toBe(true);
    expect(buyOutfit(p, 'hoodie')).toBe('owned');
    expect(buyOutfit(p, 'tshirt')).toBe('owned');
    expect(buyOutfit(p, 'nope')).toBe('unknown');
    expect(p.coins).toBe(5);
  });

  it('only wears and saves what they own', () => {
    const p = activePlayer()!;
    const look = lookOf(p);
    expect(wear(look, p, 'hat', 'crown')).toBe(false);
    expect(wear(look, p, 'hat', 'tshirt')).toBe(false);
    expect(wear(look, p, 'hat', 'cap', '#3BA7E8')).toBe(true);
    expect(look.hat).toEqual({ id: 'cap', c: '#3BA7E8' });
    saveLook(p, { ...look, extra: { id: 'jetpack', c: '#FFFFFF' } });
    expect(p.look!.hat).toEqual({ id: 'cap', c: '#3BA7E8' });
    expect(p.look!.extra).toBeUndefined();
    expect(wear(look, p, 'hat', null)).toBe(true);
    expect(look.hat).toBeUndefined();
  });

  it('packs a look into a short code for the other tablets and back', () => {
    const look = cleanLook({ eyes: 'sparkle', mouth: 'cat', mood: 'brave', freckles: true, accent: '#7BC74D', hat: { id: 'wizard', c: '#8B5CF6' }, top: { id: 'hoodie', c: '#E5484D' }, extra: { id: 'cape', c: '#3BA7E8' } });
    const code = packLook(look);
    expect(code).toMatch(PACKED_LOOK);
    expect(code.length).toBeLessThan(120);
    expect(unpackLook(code)).toEqual(look);
    // Odd parts are dropped; a bad colour falls back to the item's own
    expect(unpackLook('e:<x>;h:crown.zzzzzz;t;x:rocket.FFFFFF')).toEqual({ ...DEFAULT_LOOK, hat: { id: 'crown', c: OUTFITS.find((o) => o.id === 'crown')!.colour } });
    expect(unpackLook(42)).toEqual({ ...DEFAULT_LOOK });
  });

  it('two tablets keep everything either one bought', () => {
    const a = { id: 'p1', name: 'A', updatedAt: '2026-12-01', coins: 3, scores: [], log: [], wardrobe: ['hoodie'] };
    const b = { id: 'p1', name: 'A', updatedAt: '2026-12-02', coins: 1, scores: [], log: [], wardrobe: ['cape', 'hoodie'] };
    expect(mergePlayer(a, b).wardrobe!.sort()).toEqual(['cape', 'hoodie']);
  });
});
