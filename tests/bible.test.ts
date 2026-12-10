import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { clipRect, growUnderLines, History, paintMask, regionAt, wallMask } from '../src/bible/fill';
import { pictureSvg } from '../src/bible/pictures';
import { SCRIPTURES } from '../src/bible/scriptures';

/** A 10x10 picture with a box drawn from (2,2) to (7,7). */
function boxWall() {
  const w = 10, h = 10, m = new Uint8Array(w * h);
  for (let i = 2; i <= 7; i++) { m[2 * w + i] = 1; m[7 * w + i] = 1; m[i * w + 2] = 1; m[i * w + 7] = 1; }
  return { w, h, m };
}

describe('Paint bucket', () => {
  it('fills only the enclosed space that was tapped', () => {
    const { w, h, m } = boxWall();
    const inside = regionAt(m, w, h, 4, 4)!;
    expect(inside.mask.reduce((a, b) => a + b, 0)).toBe(16);
    expect(inside.box).toEqual({ x: 3, y: 3, w: 4, h: 4 });
    const outside = regionAt(m, w, h, 0, 0)!;
    expect(outside.mask.reduce((a, b) => a + b, 0)).toBe(100 - 36);
    expect(outside.mask[4 * w + 4]).toBe(0);
  });
  it('does nothing on an outline or off the picture', () => {
    const { w, h, m } = boxWall();
    expect(regionAt(m, w, h, 2, 4)).toBeNull();
    expect(regionAt(m, w, h, -1, 4)).toBeNull();
    expect(regionAt(m, w, h, 4, 10)).toBeNull();
  });
  it('tucks colour under the outline but never into the next space', () => {
    const { w, h, m } = boxWall();
    const r = regionAt(m, w, h, 4, 4)!;
    growUnderLines(r.mask, m, w, h, r.box, 3);
    expect(r.mask[2 * w + 4]).toBe(1); // the line pixel next to it
    expect(r.mask[1 * w + 4]).toBe(0); // outside the box stays clean
    const px = new Uint8ClampedArray(w * h * 4);
    paintMask(px, r.mask, w, { x: 0, y: 0, w, h }, [255, 0, 0]);
    expect(Array.from(px.subarray((4 * w + 4) * 4, (4 * w + 4) * 4 + 4))).toEqual([255, 0, 0, 255]);
    expect(px[(0 * w + 0) * 4 + 3]).toBe(0);
  });
  it('reads outlines from the line layer by darkness', () => {
    const rgba = new Uint8ClampedArray([0, 0, 0, 255, 0, 0, 0, 20, 0, 0, 0, 120, 0, 0, 0, 0]);
    expect(Array.from(wallMask(rgba, 4, 1))).toEqual([1, 0, 1, 0]);
  });
  it('keeps patches inside the picture', () => {
    expect(clipRect({ x: -5, y: 90, w: 20, h: 30 }, 100, 100, 2)).toEqual({ x: 0, y: 88, w: 17, h: 12 });
  });
});

describe('Undo and redo', () => {
  const step = (n: number) => ({ box: { x: n, y: 0, w: 1, h: 1 }, before: {} as ImageData, after: {} as ImageData });
  it('walks back and forward, and a new step clears redo', () => {
    const hst = new History(3);
    hst.push(step(1)); hst.push(step(2));
    expect(hst.undo()!.box.x).toBe(2);
    expect(hst.canRedo).toBe(true);
    expect(hst.redo()!.box.x).toBe(2);
    hst.undo(); hst.push(step(3));
    expect(hst.canRedo).toBe(false);
  });
  it('keeps only the most recent steps', () => {
    const hst = new History(3);
    for (let i = 0; i < 5; i++) hst.push(step(i));
    const seen: number[] = [];
    while (hst.canUndo) seen.push(hst.undo()!.box.x);
    expect(seen).toEqual([4, 3, 2]);
  });
});

describe('The scriptures and pictures', () => {
  it('has the family\'s ten scriptures, each with a title, lesson and question', () => {
    expect(SCRIPTURES.map((s) => s.ref)).toEqual(['Revelation 4:11', 'Psalm 83:18', 'Ephesians 4:32', '1 Thessalonians 5:18', 'Psalm 23:1', 'Ephesians 6:1', 'Joshua 1:9', 'Colossians 3:13', 'Acts 20:35', 'Matthew 6:9']);
    expect(new Set(SCRIPTURES.map((s) => s.id)).size).toBe(10);
    for (const s of SCRIPTURES) {
      expect(s.title.length).toBeLessThanOrEqual(30);
      expect(s.question.endsWith('?')).toBe(true);
      expect(s.question.split(' ').length).toBeLessThanOrEqual(14);
    }
  });
  it('draws an original picture for every scripture, with clean line art', () => {
    for (const s of SCRIPTURES) {
      const svg = pictureSvg(s.id);
      expect(svg.startsWith('<svg')).toBe(true);
      expect(svg).not.toMatch(/<image|href=|<text|<script|NaN|undefined/);
      expect(new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror')).toBeNull();
    }
  });
  it('is quiet: Bible Quest never plays a sound or speaks', () => {
    for (const f of ['main.ts', 'colouring.ts', 'ui.ts', 'store.ts', 'garden.ts', 'gardenUi.ts', 'gate.ts']) {
      const src = readFileSync(`src/bible/${f}`, 'utf8');
      expect(src).not.toMatch(/sfx\(|speak\(|initAudio|new Audio|AudioContext|playRecording|confetti/);
    }
  });
  it('only ever talks to the family home server', () => {
    const src = readFileSync('src/bible/store.ts', 'utf8');
    expect(src).not.toMatch(/https?:\/\//);
    expect(src).toContain('appRoot()');
  });
});

import { bookChoices, buildTiles, choices, completeStep, emptyPlant, fade, fadeLevels, isThirsty, memoryLine, nextStep, resetPlant, splitRef, stageOf, water } from '../src/bible/garden';
import { plantSvg } from '../src/bible/gardenArt';

describe('Scripture Garden', () => {
  const T0 = '2026-12-10T09:00:00.000Z';
  const day = (n: number) => new Date(new Date(T0).getTime() + n * 86400000).toISOString();
  it('grows one stage per step, in order only', () => {
    const p = emptyPlant();
    expect(stageOf(p)).toBe(0);
    expect(completeStep(p, 'match', T0)).toBe(false);
    for (const [i, st] of (['read', 'match', 'build', 'remember', 'said'] as const).entries()) {
      expect(nextStep(p)).toBe(st);
      expect(completeStep(p, st, T0)).toBe(true);
      expect(stageOf(p)).toBe(i + 1);
    }
    expect(nextStep(p)).toBeNull();
    expect(p.learnt).toBe(T0);
  });
  it('asks for a review after 1, 3, 7, 14 then 30 days, and never dies', () => {
    const p = emptyPlant();
    for (const st of ['read', 'match', 'build', 'remember', 'said'] as const) completeStep(p, st, T0);
    expect(isThirsty(p, day(0.5))).toBe(false);
    expect(isThirsty(p, day(1))).toBe(true);
    const gaps: number[] = [];
    let now = day(1);
    for (let i = 0; i < 6; i++) {
      water(p, now);
      const next = (new Date(p.due!).getTime() - new Date(now).getTime()) / 86400000;
      gaps.push(Math.round(next));
      now = p.due!;
    }
    expect(gaps).toEqual([3, 7, 14, 30, 30, 30]);
    expect(stageOf(p)).toBe(5);
    expect(isThirsty(p, day(1000))).toBe(true); // still in flower, just thirsty
  });
  it('starts again from bare soil but keeps a key scripture a tree', () => {
    const p = { ...emptyPlant(), key: true };
    completeStep(p, 'read');
    expect(resetPlant(p)).toEqual({ done: [], key: true });
  });
  it('splits every reference into book, chapter and verse', () => {
    expect(splitRef('1 Thessalonians 5:18')).toEqual({ book: '1 Thessalonians', chapter: '5', verse: '18' });
    for (const s of SCRIPTURES) expect(() => splitRef(s.ref)).not.toThrow();
  });
  it('gives the right answer among the choices, with no repeats', () => {
    for (const s of SCRIPTURES) {
      const c = choices(s, 3);
      expect(c).toContain(s);
      expect(new Set(c.map((x) => x.id)).size).toBe(3);
      const books = bookChoices(s);
      expect(books).toContain(splitRef(s.ref).book);
      expect(new Set(books).size).toBe(2);
      const tiles = buildTiles(s);
      expect(tiles.filter((t) => t.slot).map((t) => t.text).sort()).toEqual(Object.values(splitRef(s.ref)).sort());
      expect(tiles.filter((t) => !t.slot).every((t) => !Object.values(splitRef(s.ref)).includes(t.text))).toBe(true);
    }
  });
  it('hides more words each go, and never uses Bible wording', () => {
    const s = SCRIPTURES.find((x) => x.id === 'ps-23-1')!;
    const line = memoryLine(s);
    expect(line).toBe(s.teaches);
    for (const y of [true, false]) {
      const counts = Array.from({ length: fadeLevels(y) }, (_, l) => fade(line, l, y).filter((w) => w.hidden).length);
      expect(counts[0]).toBe(0);
      expect(counts[counts.length - 1]).toBe(line.split(' ').length);
      for (let i = 1; i < counts.length; i++) expect(counts[i]).toBeGreaterThanOrEqual(counts[i - 1]);
    }
    expect(fade(line, 3, false)[0].hint).toBe('J…');
  });
  it('draws every stage as a flower and a tree, thirsty or not', () => {
    for (let st = 0; st <= 5; st++) for (const tree of [false, true]) for (const thirsty of [false, true]) {
      const svg = plantSvg(st, '#E5484D', { tree, thirsty });
      expect(new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror')).toBeNull();
      expect(svg).not.toMatch(/NaN|undefined/);
    }
  });
});

describe('Key scriptures', () => {
  it('Psalm 83:18 and Matthew 6:9 grow as trees', () => {
    expect(SCRIPTURES.filter((s) => s.key).map((s) => s.ref)).toEqual(['Psalm 83:18', 'Matthew 6:9']);
  });
});
