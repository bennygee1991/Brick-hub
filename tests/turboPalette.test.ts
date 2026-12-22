/** Turbo Town keeps to the shared palette, so it matches Brick Town. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PAL } from '../src/core/palette';
import { PLACES } from '../src/games/turbo/world/town';

const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : /\.(ts|css)$/.test(p) ? [p] : []; });
const allow = JSON.parse(readFileSync('scripts/palette-allow.json', 'utf8')) as { everywhere: Record<string, string>; folders: Record<string, Record<string, string>> };
/** The crowd has all sorts of skin. */
const SKIN = ['#F6D2B4', '#E2A97F', '#B97A55', '#8A5A3C', '#FBE2CF'];

describe('Turbo Town colours', () => {
  it('are all on the master palette', () => {
    const ok = new Set<string>([...Object.values(PAL), ...Object.keys(allow.everywhere), ...Object.keys(allow.folders['src/games/turbo']), ...SKIN]);
    const off = ['town', 'race', 'art', 'world'].flatMap((d) => files(`src/games/turbo/${d}`)).flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/(?:0x|#)([0-9a-fA-F]{6})\b/g)].map((m) => `#${m[1].toUpperCase()}`).filter((c) => !ok.has(c)).map((c) => `${f} ${c}`));
    expect(off).toEqual([]);
  });
  it('has no yellow buildings: yellow means "you can collect me"', () => {
    for (const p of PLACES) { expect(p.roof, p.id).not.toBe(PAL.yellow); expect(p.colour, p.id).not.toBe(PAL.yellow); }
  });
});
