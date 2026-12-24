/** What a finger on the furniture tray means. The tray scrolls sideways, so only an upward pull or a short hold picks a piece up. */

/** How far a finger may wander and still be a tap, in px. */
export const SLOP = 12;
/** Held still this long (ms), a piece comes loose. */
export const HOLD = 250;

export type TrayGesture = 'pending' | 'drag' | 'scroll' | 'tap';

/** `dx`, `dy`: how far from where it went down. `ms`: how long ago. `up`: it has just been lifted. */
export function trayGesture(dx: number, dy: number, ms: number, up = false): TrayGesture {
  if (dy < -SLOP && Math.abs(dy) > Math.abs(dx)) return 'drag';
  if (Math.hypot(dx, dy) > SLOP) return 'scroll';
  if (ms >= HOLD) return 'drag';
  return up ? 'tap' : 'pending';
}
