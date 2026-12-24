import { describe, expect, it } from 'vitest';
import { history, UNDO_STEPS } from '../src/games/dream/history';
import { addItem, freeSpot, newDream, removeItem, rotateItem } from '../src/games/dream/house';
import { LINES, line, type LineId } from '../src/games/dream/lines';

describe('Undo in Dream House', () => {
  it('puts a piece back from the toy box with its colour, turn and place', () => {
    const d = newDream(), h = history();
    const bed = addItem(d.rooms[2], freeSpot(d.rooms[2], 'sofa'))!;
    bed.c = 5; rotateItem(bed);
    const was = structuredClone(bed);
    h.push(d, 2); removeItem(d.rooms[2], bed);
    expect(d.rooms[2].items).toHaveLength(0);
    expect(h.undo(d)).toBe(2);
    expect(d.rooms[2].items).toEqual([was]);
    expect(h.undo(d)).toBeNull();
  });
  it('goes back one change at a time, in whichever room it was', () => {
    const d = newDream(), h = history(), walls = d.rooms.map((r) => r.wall);
    h.push(d, 0); d.rooms[0].wall = '#000001';
    h.push(d, 3); d.rooms[3].wall = '#000002';
    h.push(d, 0); d.rooms[0].floor = 'grass';
    expect(h.undo(d)).toBe(0); expect(d.rooms[0].wall).toBe('#000001');
    expect(h.undo(d)).toBe(3); expect(d.rooms[3].wall).toBe(walls[3]);
    expect(h.undo(d)).toBe(0); expect(d.rooms.map((r) => r.wall)).toEqual(walls);
  });
  it('remembers twenty changes, and forgets one that did not happen', () => {
    const d = newDream(), h = history();
    for (let i = 0; i < 30; i++) { h.push(d, 0); addItem(d.rooms[0], freeSpot(d.rooms[0], 'duck')); }
    expect(h.size).toBe(UNDO_STEPS);
    while (h.undo(d) !== null);
    expect(d.rooms[0].items).toHaveLength(10);
    h.push(d, 0); h.drop();
    expect(h.size).toBe(0);
  });
});

describe('what Dream House says', () => {
  it('is short enough to hear', () => {
    for (const id of Object.keys(LINES) as LineId[]) expect(line(id, 'Robin').split(' ').length, id).toBeLessThanOrEqual(12);
  });
});
