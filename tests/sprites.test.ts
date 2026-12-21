import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type Atlas, boundsOf, drawSprite, frameAt, loadAtlas, parseList, spriteEl, wantSmall } from '../src/core/sprites';
import { getSave } from '../src/core/state';
// @ts-expect-error plain JavaScript, used by scripts/sprites.mjs
import { pack } from '../scripts/lib/pack.mjs';

const dir = resolve(__dirname, '../public/assets/sprites/dragon');
const cube = () => parseList(JSON.parse(readFileSync(resolve(dir, 'test.json'), 'utf8')));
const list = parseList({
  frames: { a_0: { x: 0, y: 0, w: 20, h: 40, ox: 10, oy: 40 }, a_1: { x: 20, y: 0, w: 40, h: 20, ox: 20, oy: 20 }, dot: { x: 0, y: 50, w: 8, h: 8, ox: 4, oy: 4 } },
  anims: { a: { frames: ['a_0', 'a_1'], fps: 4, loop: true }, once: { frames: ['a_0', 'a_1'], fps: 4, loop: false } },
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('sprite lists', () => {
  it('reads the test cube made by the pipeline', () => {
    const c = cube();
    expect(c.anims.test_cube_idle).toEqual({ frames: ['test_cube_idle_00', 'test_cube_idle_01'], fps: 2, loop: true });
    // The pivot is the cube's feet: at the bottom, in the middle
    const f = c.frames.test_cube_still;
    expect(f.ox / f.w).toBeCloseTo(0.5, 1);
    expect(f.oy / f.h).toBeGreaterThan(0.85);
    expect(Object.values(c.frames).every((x) => x.w % 2 === 0 && x.h % 2 === 0)).toBe(true);
    for (const s of ['@1x', '@2x']) expect(existsSync(resolve(dir, `test${s}.webp`))).toBe(true);
  });

  it('will not take a broken list', () => {
    expect(() => parseList(null)).toThrow();
    expect(() => parseList({ frames: { a: { x: 0 } }, anims: {} })).toThrow('bad sprite frame');
    expect(() => parseList({ frames: {}, anims: { a: { frames: ['gone'], fps: 1, loop: true } } })).toThrow('bad sprite animation');
  });

  it('picks the right frame, looping or stopping at the end', () => {
    expect(frameAt(list, 'a', 0)).toBe(list.frames.a_0);
    expect(frameAt(list, 'a', 0.25)).toBe(list.frames.a_1);
    expect(frameAt(list, 'a', 0.5)).toBe(list.frames.a_0);
    expect(frameAt(list, 'once', 9)).toBe(list.frames.a_1);
    expect(frameAt(list, 'dot', 3)).toBe(list.frames.dot);
    expect(frameAt(list, 'nope', 0)).toBeNull();
  });

  it('measures one box for a whole animation', () => {
    expect(boundsOf(list, 'a')).toEqual({ x: -20, y: -40, w: 40, h: 40 });
  });
});

describe('drawing', () => {
  const ctx = () => ({ drawImage: vi.fn(), save: vi.fn(), restore: vi.fn(), translate: vi.fn(), scale: vi.fn(), globalAlpha: 1 });
  it('puts the pivot where it is asked, from either picture size', () => {
    for (const scale of [1, 0.5]) {
      const c = ctx(), image = {} as CanvasImageSource;
      expect(drawSprite(c as unknown as CanvasRenderingContext2D, { ...list, image, scale } as Atlas, 'a', 0, 100, 200, 64)).toBe(true);
      expect(c.drawImage).toHaveBeenCalledWith(image, 0, 0, 20 * scale, 40 * scale, 95, 180, 10, 20);
    }
  });
  it('turns round about the pivot', () => {
    const c = ctx();
    drawSprite(c as unknown as CanvasRenderingContext2D, { ...list, image: {} as CanvasImageSource, scale: 1 }, 'a', 0, 100, 200, 128, true, 0.5);
    expect(c.translate).toHaveBeenCalledWith(100, 200);
    expect(c.scale).toHaveBeenCalledWith(-1, 1);
    expect(c.globalAlpha).toBe(0.5);
    expect(c.drawImage.mock.calls[0].slice(5)).toEqual([-10, -40, 20, 40]);
  });
});

describe('loading', () => {
  it('uses the small picture in battery saver and on small screens', () => {
    getSave().settings.saver = false;
    expect(wantSmall(1600)).toBe(false);
    expect(wantSmall(600)).toBe(true);
    getSave().settings.saver = true;
    expect(wantSmall(1600)).toBe(true);
  });

  it('says so quietly when a file is missing, and tries again next time', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const get = vi.fn(async () => ({ ok: false, status: 404 }));
    vi.stubGlobal('fetch', get);
    expect(await loadAtlas('dragon', 'missing')).toBeNull();
    expect(warn).toHaveBeenCalled();
    const n = get.mock.calls.length;
    await loadAtlas('dragon', 'missing');
    expect(get.mock.calls.length).toBeGreaterThan(n);
  });

  it('spriteEl falls back when the sprites are not there, and still says it has ended', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.stubGlobal('fetch', async () => ({ ok: false, status: 404 }));
    const onEnd = vi.fn();
    const el = spriteEl('dragon', 'missing2', 'x', { size: 64, label: 'A cube', onEnd });
    expect(el.tagName).toBe('CANVAS');
    expect(el.getAttribute('aria-label')).toBe('A cube');
    await vi.waitFor(() => expect(el.dataset.sprite).toBe('fallback'));
    expect(onEnd).toHaveBeenCalledOnce();
    expect(el.style.width).toBe('64px');
  });
});

describe('packing', () => {
  it('fits every picture in, with none overlapping', () => {
    const rects = Array.from({ length: 40 }, (_, i) => ({ w: 20 + ((i * 37) % 90), h: 20 + ((i * 53) % 70) }));
    const s = pack(rects) as { w: number; h: number; at: { x: number; y: number }[] };
    const area = rects.reduce((t, r) => t + r.w * r.h, 0);
    expect(area / (s.w * s.h)).toBeGreaterThan(0.6);
    s.at.forEach((p, i) => {
      expect(p.x >= 2 && p.y >= 2 && p.x + rects[i].w <= s.w && p.y + rects[i].h <= s.h).toBe(true);
      s.at.forEach((q, j) => { if (i < j) expect(p.x + rects[i].w <= q.x || q.x + rects[j].w <= p.x || p.y + rects[i].h <= q.y || q.y + rects[j].h <= p.y).toBe(true); });
    });
  });
  it('says when a group is too big', () => {
    expect(() => pack([{ w: 3000, h: 10 }])).toThrow('do not fit');
  });
});
