import { describe, expect, it } from 'vitest';
import { DISCOVERY_PACKS } from '../src/discovery/packs';
import { checkPack, TRUSTED_SITES, type DiscoveryPack } from '../src/discovery/types';

describe('Discovery packs', () => {
  it('has the seven first topics, then the science exhibitions (two batches)', () => {
    expect(DISCOVERY_PACKS.map((p) => p.id)).toEqual(['sunflowers', 'tigers', 'monkeys', 'hamsters', 'octopuses', 'moon', 'planets', 'light', 'magnets', 'rocks', 'weather', 'plants', 'skeleton', 'senses', 'materials', 'bee-and-flower', 'minibeasts', 'food-and-teeth', 'seasons', 'soil-sandwich', 'toys-long-ago']);
  });
  for (const p of DISCOVERY_PACKS) {
    it(`${p.title}: follows every rule (sources, short sentences, quiz answers on the cards, no links, safe pictures)`, () => {
      expect(checkPack(p)).toEqual([]);
    });
  }
  it('ids are unique', () => {
    expect(new Set(DISCOVERY_PACKS.map((p) => p.id)).size).toBe(DISCOVERY_PACKS.length);
  });
});

describe('The pack checker catches problems', () => {
  const base = () => structuredClone(DISCOVERY_PACKS[0]) as DiscoveryPack;
  it('a source from a site that is not trusted', () => {
    const p = base(); p.sources[0].url = 'https://example.com/sunflowers';
    expect(checkPack(p).join()).toMatch(/not on the trusted list/);
  });
  it('a quiz answer that is not on its card', () => {
    const p = base(); p.youngQuiz[0].evidence = 'sunflowers are blue';
    expect(checkPack(p).join()).toMatch(/answer isn't on card/);
  });
  it('a link in the children\'s text', () => {
    const p = base(); p.cards[0].older.text[0] = 'See www.example.com for more.';
    expect(checkPack(p).join()).toMatch(/no links/);
  });
  it('a long sentence for Ezra', () => {
    const p = base(); p.cards[0].young.text[0] = 'This sentence is far too long for a four year old to follow along with easily.';
    expect(checkPack(p).join()).toMatch(/short/);
  });
  it('a picture with a script or an outside image', () => {
    const p = base(); p.cards[0].pic = '<svg><image href="https://x.y/z.png"/></svg>';
    expect(checkPack(p).join()).toMatch(/safe drawing/);
  });
  it('a key word with no meaning', () => {
    const p = base(); p.cards[0].words = {};
    expect(checkPack(p).join()).toMatch(/needs a meaning/);
  });
  it('a card with no source', () => {
    const p = base(); p.cards[1].src = [];
    expect(checkPack(p).join()).toMatch(/needs a source/);
  });
  it('the trusted list is the one agreed, plus the RHS for gardening', () => {
    expect(TRUSTED_SITES).toContain('rhs.org.uk');
    expect(TRUSTED_SITES).toContain('nasa.gov');
  });
});

import { beforeEach } from 'vitest';
import { fam, progressFor, settingsFor, useFamilyStorage } from '../src/family/family';
import { packState, packsFor, passMark } from '../src/homework/discovery';
import { tablesFor } from '../src/homework/activities';

describe('The Discovery Table for each child', () => {
  const mem = () => { const d: Record<string, string> = {}; return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } }; };
  beforeEach(() => useFamilyStorage(mem()));
  const kids = () => fam().family.children;

  it('both children have every pack until a grown-up takes one off', () => {
    const [ezra, ebony] = kids();
    expect(packsFor(ezra)).toHaveLength(DISCOVERY_PACKS.length);
    settingsFor('ebony').discoveryHidden = ['tigers'];
    expect(packsFor(ebony).map((p) => p.id)).not.toContain('tigers');
    expect(packsFor(ezra).map((p) => p.id)).toContain('tigers');
  });

  it('new, then opened, then gold, then asks for a review after three weeks', () => {
    const ezra = kids()[0];
    const p = DISCOVERY_PACKS[1];
    const day = (s: string) => new Date(s + 'T12:00:00');
    expect(packState(ezra, p, day('2026-12-10'))).toBe('new');
    expect(packState(ezra, p, day('2027-02-01'))).toBe('open');
    progressFor('ezra').discovery!.tigers = { best: 0, opened: '2026-12-10' };
    expect(packState(ezra, p, day('2026-12-10'))).toBe('open');
    progressFor('ezra').discovery!.tigers = { best: 4, opened: '2026-12-10', passed: '2026-12-10' };
    expect(packState(ezra, p, day('2026-12-20'))).toBe('gold');
    expect(packState(ezra, p, day('2027-01-05'))).toBe('review');
  });

  it('a sticker needs all but one right (3 of 4 for Ezra, 4 of 5 for Ebony-Rose)', () => {
    expect(passMark(4)).toBe(3);
    expect(passMark(5)).toBe(4);
  });

  it('the Discovery Table stands apart, so the practice tables are unchanged', () => {
    for (const c of kids()) expect(tablesFor(c)).not.toContain('discover');
  });
});
