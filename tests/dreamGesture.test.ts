import { describe, expect, it } from 'vitest';
import { HOLD, lifted, trayGesture } from '../src/games/dream/gesture';

describe('a finger on the furniture tray', () => {
  it('pulls a piece out when it goes up', () => {
    expect(trayGesture(0, -20, 40)).toBe('drag');
    expect(trayGesture(15, -20, 40)).toBe('drag');
  });
  it('scrolls the tray when it goes mostly sideways, or down', () => {
    expect(trayGesture(20, 0, 40)).toBe('scroll');
    expect(trayGesture(-30, -25, 40)).toBe('scroll');
    expect(trayGesture(0, 20, 40)).toBe('scroll');
    // Moving counts first, however long it took
    expect(trayGesture(40, 0, 900)).toBe('scroll');
  });
  it('picks a piece up when held still', () => {
    expect(trayGesture(3, -4, HOLD - 1)).toBe('pending');
    expect(trayGesture(3, -4, HOLD)).toBe('drag');
  });
  it('is a tap when it is quick and still', () => {
    expect(trayGesture(2, 3, 120, true)).toBe('tap');
    expect(trayGesture(2, 3, 120)).toBe('pending');
    expect(trayGesture(30, 0, 120, true)).toBe('scroll');
  });
});

describe('a slanting pull from the tray', () => {
  it('counts once the finger is well above the tray, and not for a wobbly scroll', () => {
    expect(lifted(250, 300)).toBe(true);
    expect(lifted(280, 300)).toBe(false);
    expect(lifted(340, 300)).toBe(false);
  });
});
