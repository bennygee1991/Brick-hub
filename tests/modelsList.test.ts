import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error plain JavaScript, shared by the two art scripts
import { listAreas, listScripts, pick, updateList } from '../scripts/lib/art.mjs';

let art = '';
type Job = { area: string; script: string; only: string[] | null };
const brief = (r: { jobs: Job[]; unknown: string[] }) => ({ jobs: r.jobs.map((j) => [j.area, j.script, j.only]), unknown: r.unknown });

beforeAll(() => {
  art = mkdtempSync(join(tmpdir(), 'art-'));
  const put = (p: string, text = '') => { mkdirSync(join(art, p, '..'), { recursive: true }); writeFileSync(join(art, p), text); };
  put('lib/toybrick.py');
  put('tools/look.py');
  put('town/_rig.py');
  put('town/bench.py', "tb.run(build, 'bench')");
  put('town/shops.py', "tb.run_many({'bakery': a, 'toy_shop': b})");
  put('town/sprites/coin.py', "'coin'");
  mkdirSync(join(art, 'empty/sprites'), { recursive: true });
});
afterAll(() => rmSync(art, { recursive: true, force: true }));

describe('choosing which Blender scripts to run', () => {
  it('skips the library, tools, helpers and sprites', () => {
    expect(listAreas(art)).toEqual(['empty', 'town']);
    expect(listScripts(art, 'town').map((s: Job) => s.script)).toEqual(['bench', 'shops']);
    expect(listScripts(art, 'town', 'sprites').map((s: Job) => s.script)).toEqual(['coin']);
  });

  it('takes an area, a script, or one model of a script', () => {
    expect(brief(pick(art, ['town']))).toEqual({ jobs: [['town', 'bench', null], ['town', 'shops', null]], unknown: [] });
    expect(brief(pick(art, ['town', 'shops']))).toEqual({ jobs: [['town', 'shops', null]], unknown: [] });
    // never built yet, so found by its name in the script
    expect(brief(pick(art, ['town', 'bakery', 'nope']))).toEqual({ jobs: [['town', 'shops', ['bakery']]], unknown: ['nope'] });
    expect(brief(pick(art, ['toy_shop'], { made: () => ({ toy_shop: 'shops' }) }))).toEqual({ jobs: [['town', 'shops', ['toy_shop']]], unknown: [] });
  });

  it('finds nothing in an empty area, without failing', () => {
    expect(pick(art, ['empty'])).toEqual({ jobs: [], unknown: [] });
  });
});

describe('models.json', () => {
  const e = (script?: string) => ({ bytes: 1, tris: { lod0: 1 }, ...(script ? { script } : {}) });
  it('keeps models of other scripts, and drops ones that are no longer made', () => {
    const before = { bench: e(), bakery: e('shops'), old_shop: e('shops'), gone: e('gone') };
    const after = updateList(before, [{ name: 'bakery', script: 'shops', only: null, bytes: 9, tris: { lod0: 2 } }], ['bench', 'shops']);
    expect(Object.keys(after)).toEqual(['bakery', 'bench']);
    expect(after.bakery).toEqual({ bytes: 9, tris: { lod0: 2 }, script: 'shops' });
  });
  it('keeps the rest of a script when only one of its models was built', () => {
    const after = updateList({ bakery: e('shops'), toy_shop: e('shops') }, [{ name: 'bakery', script: 'shops', only: ['bakery'], bytes: 9, tris: { lod0: 2 } }], ['shops']);
    expect(Object.keys(after)).toEqual(['bakery', 'toy_shop']);
  });
});
