import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PAL } from '../src/core/palette';
import { BODY_COLOURS, STRIPE_COLOURS } from '../src/games/clickety-junction/core/yard';

/** Colours that are not in the palette but are allowed here: the cab buttons' darker bases, and the shared lights. */
const ALSO = ['#4E9A2E', '#A8323A', '#B8740F', '#2478B0', '#5F35C2', '#45526A', '#C9D8FF', '#FFD9A8', '#FFE2B0', '#D6EEFF', '#F2D7B0', '#FFF1D6'];
const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? files(p) : /\.(ts|json)$/.test(n) ? [p] : []; });

describe('Clickety colours', () => {
  it('are all in the master palette', () => {
    const ok = new Set([...Object.values(PAL), ...ALSO].map((c) => c.toUpperCase()));
    const off: string[] = [];
    for (const f of files(resolve(__dirname, '../src/games/clickety-junction'))) {
      for (const [, hex, alpha] of readFileSync(f, 'utf8').matchAll(/(#[0-9a-fA-F]{6})([0-9a-fA-F]{2})?\b/g)) if (!ok.has(hex.toUpperCase())) off.push(`${f.split('clickety-junction/')[1]} ${hex}${alpha ?? ''}`);
    }
    expect(off).toEqual([]);
  });
  it('there are twelve different paints', () => {
    expect(new Set(BODY_COLOURS).size).toBe(12);
    expect(new Set(STRIPE_COLOURS).size).toBe(STRIPE_COLOURS.length);
  });
});
