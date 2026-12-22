import { existsSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseList } from '../src/core/sprites';
import * as A from '../src/homework/spell/art';
import { CABINET, THEATRE } from '../src/homework/spell/cabinetArt';
import { COSMETICS, pipkin, preview, quill } from '../src/homework/spell/cosmetics';
import { jarPic } from '../src/homework/spell/jar';
import { PWORDS } from '../src/homework/spell/phonics';
import { watch } from '../src/homework/spell/sprites';
import { toyLook } from '../src/homework/spell/toys';

const DIR = 'public/assets/sprites/homework';
const sheets = new Map<string, ReturnType<typeof parseList>>();
const list = (s: string) => { if (!sheets.has(s)) sheets.set(s, parseList(JSON.parse(readFileSync(`${DIR}/${s}.json`, 'utf8')))); return sheets.get(s)!; };
const asked = (html: string) => [...html.matchAll(/data-ww="([^|]+)\|([^|]+)\|/g)].flatMap(([, s, l]) => l.split(' ').map((x) => [s, x.split(':')[0]]));

describe("the Workshop's Blender pictures", () => {
  const hats = COSMETICS.filter((k) => k.kind === 'hat'), specs = COSMETICS.filter((k) => k.kind === 'glasses');
  const drawings = [A.STUDIO, A.BUILDER, A.MACHINE, A.FACTORY, A.DESK, THEATRE, CABINET, jarPic(['sun', 'ant', 'ship', 'light', 'mat']),
    pipkin({ owned: [] }), quill({ owned: [] }), ...hats.map(preview), ...specs.map(preview), ...PWORDS.map((p) => toyLook(p.w).html)];
  it('every picture a drawing asks for has been made', () => {
    const missing = drawings.flatMap(asked).filter(([s, f]) => !list(s).frames[f]).map((x) => x.join('/'));
    expect(missing).toEqual([]);
    expect(drawings.every((d) => asked(d).length)).toBe(true);
  });
  it('every picture word has its toy', () => {
    for (const p of PWORDS) expect(list('ww_toys').frames[`toy_${p.w}`], p.w).toBeTruthy();
  });
  it('the first screen is small to load', () => {
    const size = ['ww_cabinet', 'ww_machines', 'ww_people'].flatMap((s) => [`${s}.json`, `${s}@2x.webp`]).reduce((n, f) => { expect(existsSync(`${DIR}/${f}`)).toBe(true); return n + readFileSync(`${DIR}/${f}`).length; }, 0);
    expect(size).toBeLessThan(1.2e6);
  });
  describe('when they cannot load', () => {
    afterEach(() => vi.unstubAllGlobals());
    it('the drawings stay', async () => {
      const f = vi.fn(async () => { throw new Error('offline'); });
      vi.stubGlobal('fetch', f);
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const box = document.createElement('div');
      document.body.append(box);
      const stop = watch(box);
      box.innerHTML = quill({ owned: [] }) + A.STUDIO;
      const before = box.querySelectorAll('path, circle').length;
      await new Promise((r) => setTimeout(r, 20));
      expect(box.querySelectorAll('path, circle').length).toBe(before);
      expect(box.querySelector('image')).toBeNull();
      const asks = f.mock.calls.length;
      box.innerHTML = quill({ owned: [] }) + A.STUDIO;
      await new Promise((r) => setTimeout(r, 20));
      expect(f.mock.calls.length, 'it does not keep asking').toBe(asks);
      stop(); warn.mockRestore(); box.remove();
    });
  });
});
