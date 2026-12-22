// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseList } from '../src/core/sprites';

const file = (g: string) => resolve(__dirname, `../public/assets/sprites/${g}.json`);
const list = (g: string) => parseList(JSON.parse(readFileSync(file(g), 'utf8')));
let missing = '';
beforeEach(() => {
  vi.resetModules(); missing = '';
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:,x');
  vi.doMock('../src/core/sprites', async (real) => ({ ...(await real<object>()), loadAtlas: async (a: string, g: string) => (`${a}/${g}` === missing ? null : { ...list(`${a}/${g}`), image: {}, scale: 1 }) }));
});
afterEach(() => { vi.doUnmock('../src/core/sprites'); vi.restoreAllMocks(); });
const box = (html: string) => { const e = document.createElement('div'); e.innerHTML = html; return e; };

describe('pictures inside drawings', () => {
  it('takes the drawing\'s place, fitted in its square', async () => {
    const { dress, picture } = await import('../src/core/spriteImage');
    const e = box(`<svg>${picture('homework/workshop_wall/bulb_known', 20, 20, 32, '<circle/>')}</svg>`);
    await dress(e);
    const im = e.querySelector('image')!, n = (k: string) => Number(im.getAttribute(k));
    expect(e.querySelector('circle')).toBeNull();
    expect(Math.max(n('width'), n('height'))).toBeCloseTo(32);
    expect(n('x') + n('width') / 2).toBeCloseTo(20);
  });
  it('keeps the drawing when the picture is not there', async () => {
    const { dress, picture } = await import('../src/core/spriteImage');
    missing = 'homework/workshop_wall';
    const e = box(`<svg>${picture('homework/workshop_wall/bulb_known', 20, 20, 32, '<circle/>')}${picture('homework/workshop_crates/nothing', 1, 1, 2, '<rect/>')}</svg>`);
    await dress(e);
    expect([e.querySelectorAll('circle, rect').length, e.querySelectorAll('image').length]).toEqual([2, 0]);
  });
  it('has the picture that every workshop sticker and the game ask for', async () => {
    const { MACHINES } = await import('../src/homework/workshop/machines'), { machineSticker, workshopSpecials } = await import('../src/homework/workshop/stickers'), { CRATE_ICON } = await import('../src/homework/workshop/play/crateSort');
    const all = [...MACHINES.flatMap((m) => (['watch', 'mission', 'extra'] as const).map((k) => machineSticker(m, k))), ...workshopSpecials('3').map((x) => x.art), CRATE_ICON];
    const pics = all.flatMap((a) => [...a.matchAll(/data-pic="([^"]+)"/g)].map((m) => m[1]));
    expect(pics.length).toBeGreaterThan(8 * 4);
    for (const p of pics) {
      const [area, group, frame] = p.split('/');
      expect(existsSync(file(`${area}/${group}`)) && !!list(`${area}/${group}`).frames[frame], p).toBe(true);
    }
  });
});
