/** Comet Couriers keeps to the shared palette, so it matches Brick Town. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PAL } from '../src/core/palette';
import { COMET, nebulaOf, OLD_PAINTS } from '../src/games/comet/palette';
import { cometSave } from '../src/games/comet/progress';
import { REGION_NAMES } from '../src/games/comet/regions';
import { SHIP_PAINTS } from '../src/games/comet/ship';
import { addPlayer } from '../src/core/profiles';
import { initState } from '../src/core/state';

const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : []; });
const ok = new Set<string>(Object.values(PAL));

describe('Comet Couriers colours', () => {
  it('are all on the master palette', () => {
    const off = files('src/games/comet').flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/#([0-9a-fA-F]{6})\b/g)].map((m) => `#${m[1].toUpperCase()}`).filter((c) => !ok.has(c)).map((c) => `${f} ${c}`));
    expect(off).toEqual([]);
    for (const c of Object.values(COMET)) expect(ok.has(c)).toBe(true);
  });
  it('gives every world its own sky', () => {
    const skies = Object.keys(REGION_NAMES).map((id) => nebulaOf(id as never).join(' '));
    expect(new Set(skies).size).toBe(8);
    for (const sky of skies) expect(sky).toMatch(/^(\d+,\d+,\d+ ?){5}$/);
  });
  it('keeps the paint a child chose, in its new shade, and never changes it again', () => {
    initState({ getItem: () => null, setItem: () => {} });
    const p = addPlayer('Mia', 'fox');
    expect(new Set(SHIP_PAINTS).size).toBe(10);
    for (const [old, now] of Object.entries(OLD_PAINTS)) {
      expect(SHIP_PAINTS).toContain(now);
      p.games.comet = { ship: { colour: old, trim: '#7BC74D', sticker: 'moon' } } as unknown as Record<string, unknown>;
      expect(cometSave(p).ship).toEqual({ colour: now, trim: '#7BC74D', sticker: 'moon' });
      expect(cometSave(p).ship.colour).toBe(now);
    }
  });
});
