/** The camera views, and the part of the screen the buttons leave clear. Plain data, so the screen's own code needs no 3D. */
export type CameraMode = 'chase' | 'cab' | 'window' | 'bird';
export const CAMERA_MODES: CameraMode[] = ['chase', 'cab', 'window', 'bird'];

/** How much of each edge of the screen is covered (px). */
export interface SafeArea { top: number; bottom: number; left: number; right: number }

/**
 * Where to look from behind a train so that it sits clear of the bands: the camera is `back` cells
 * behind and `up` above the front vehicle, and the train reaches `tail` cells back from it.
 * Returns how far down to look (radians), with the back of the train just above the bottom band.
 */
export function chasePitch(o: { back: number; up: number; tail: number; fov: number; height: number; safe: SafeArea }): number {
  const f = o.height / 2 / Math.tan((o.fov * Math.PI) / 360);
  const tailDown = Math.atan2(o.up - 0.2, Math.max(0.3, o.back - o.tail));
  const room = o.height / 2 - o.safe.bottom;
  return tailDown - Math.atan(room / f);
}
