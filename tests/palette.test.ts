import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PAL, cssVar } from '../src/core/palette';
import { GAMES } from '../src/core/game';
import { BUILDINGS } from '../src/town/buildings';

const read = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');

describe('the shared palette', () => {
  it('has 36 different colours', () => {
    expect(Object.keys(PAL)).toHaveLength(36);
    expect(new Set(Object.values(PAL)).size).toBe(36);
  });

  it('is the same in styles.css', () => {
    const css = Object.fromEntries([...read('src/ui/styles.css').matchAll(/--c-([a-z-]+): (#[0-9A-F]{6});/g)].map((m) => [m[1].replace(/-/g, '_'), m[2]]));
    expect(css).toEqual(PAL);
    expect(cssVar('french_blue')).toBe('var(--c-french-blue)');
  });

  it('is the same in the Blender library', () => {
    const block = /\nP = \{\n([\s\S]*?)\n\}/.exec(read('art/blender/lib/toybrick.py'))![1];
    expect(Object.fromEntries([...block.matchAll(/'(\w+)': '(#[0-9A-F]{6})'/g)].map((m) => [m[1], m[2]]))).toEqual(PAL);
  });

  it('gives each game one brand colour, the same in the list and on its building', () => {
    const c = Object.fromEntries(GAMES.map((g) => [g.id, g.colour]));
    expect(c).toMatchObject({ turbo: PAL.red, hollow: PAL.green, tower: PAL.purple, dragon: PAL.orange });
    for (const id of ['turbo', 'hollow', 'tower', 'dragon']) expect(BUILDINGS.find((b) => b.game === id)!.colour).toBe(c[id]);
  });
});
