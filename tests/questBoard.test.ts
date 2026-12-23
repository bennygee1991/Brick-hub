// @vitest-environment jsdom
/** Maths Quest's box-lid map and the board above its rounds. */
import { readdirSync, readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { PAL } from '../src/core/palette';
import { fam, useFamilyStorage } from '../src/family/family';
import { regionSvg } from '../src/homework/quest/art';
import { REGIONS } from '../src/homework/quest/regions';
import { openMathsQuest, regionRecord } from '../src/homework/quest/world';
import { board } from '../src/homework/skins/board';

const kid = (key: string) => fam().family.children.find((c) => c.key === key)!;
beforeEach(() => {
  useFamilyStorage({ getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 } as Storage);
  document.body.replaceChildren();
});

describe('the board above a round', () => {
  const start = (young: boolean, total: number, place?: string) => {
    const strip = document.createElement('div'), b = board();
    b.mount(strip, { young, total, calm: false, place });
    return { b, strip, at: () => Number(strip.querySelector<SVGElement>('.pawn')!.dataset.at ?? 0), lit: () => strip.querySelectorAll('.space.lit').length };
  };
  it('has one more space than questions, and the pawn hops once for each right answer', () => {
    const { b, strip, at, lit } = start(false, 6, 'valley');
    expect(strip.querySelectorAll('.space')).toHaveLength(7);
    for (let i = 0; i < 6; i++) { b.question(i); b.right(i, i % 2 === 0, 1); expect(at()).toBe(i + 1); expect(lit()).toBe(i + 2); }
    b.right(6, true, 1);
    expect(at()).toBe(6);
  });
  it('never moves the pawn on a miss, and the chest opens however it went', async () => {
    const { b, strip, at } = start(true, 5, 'market');
    b.right(0, true, 1);
    b.miss(1, true); b.miss(1, false);
    expect(at()).toBe(1);
    await b.end(1);
    expect(strip.querySelector('.prize')).toBeTruthy();
    b.dispose();
    expect(strip.children).toHaveLength(0);
  });
  it('numbers the youngest one\'s spaces with dots', () => {
    const { strip } = start(true, 5);
    expect([...strip.querySelectorAll('.along > g[transform] > circle')]).toHaveLength(1 + 2 + 3 + 4 + 5);
    expect(start(false, 5).strip.querySelectorAll('.along > g[transform] > circle')).toHaveLength(0);
  });
});

describe('the box-lid map', () => {
  it('lights the path behind each finished place, rings the next one and keeps the rest folded', () => {
    regionRecord(kid('ezra'), 'R', 'meadow').part = '2026-12-10';
    const close = openMathsQuest(document.body, { child: kid('ezra'), onClose() {} });
    expect(document.querySelectorAll('.mq-space')).toHaveLength(15);
    expect(document.querySelectorAll('.mq-space.lit')).toHaveLength(3);
    expect(document.querySelector('.nr-planet.next')!.getAttribute('data-planet')).toBe('village');
    expect(document.querySelectorAll('.nr-planet.locked .nr-lock')).toHaveLength(4);
    close();
  });
  it('uses only the shared colours, and no grey on a locked place', () => {
    const ok = new Set(Object.values(PAL).map((c) => c.toUpperCase()));
    for (const f of (readdirSync('src/homework/quest', { recursive: true }) as string[]).filter((x) => x.endsWith('.ts'))) for (const c of readFileSync(`src/homework/quest/${f}`, 'utf8').match(/#[0-9A-Fa-f]{3,8}\b/g) ?? []) expect(ok.has(c.toUpperCase()), `${f} ${c}`).toBe(true);
    for (const rg of REGIONS) for (const c of regionSvg(rg, true).match(/#[0-9A-F]{6}/g)!) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
      expect(Math.max(r, g, b) - Math.min(r, g, b) > 5 || r > 240, `${rg.id} ${c}`).toBe(true);
    }
  });
});
