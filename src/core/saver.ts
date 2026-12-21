/** Small facts about the device, with no 3D code attached, so 2D pages can ask too. */
import { getSave } from './state';

/** Phones and tablets: a finger, not a mouse. */
export const touchDevice = (): boolean => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

/** Battery saver: on by default on phones and tablets, unless a grown-up turns it off. */
export function batterySaver(): boolean {
  const s = getSave().settings.saver;
  return s ?? touchDevice();
}
