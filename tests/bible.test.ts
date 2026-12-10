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
    for (const f of ['main.ts', 'colouring.ts', 'ui.ts', 'store.ts']) {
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
