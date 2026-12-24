/**
 * Whistles and horns, made on the spot with the Web Audio API (no sound
 * files): a steam whistle, a two-tone diesel horn and an owl's hoot.
 */
import { audioContext, isMuted } from '../../../core/audio';
import type { Horn } from '../core/yard';

export const HORN_NAMES: Record<Horn, string> = { whistle: 'Toot whistle', 'two-tone': 'Two-tone horn', owl: 'Owl hoot' };

/** One note: oscillators at these frequencies, shaped so it swells and fades like a real whistle. */
function note(c: AudioContext, at: number, len: number, freqs: number[], type: OscillatorType, vol: number, wobble = 0) {
  const g = c.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.05);
  g.gain.setValueAtTime(vol, at + len - 0.08);
  g.gain.linearRampToValueAtTime(0, at + len);
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 2600;
  g.connect(lp).connect(c.destination);
  for (const f of freqs) {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f * (wobble ? 0.97 : 1), at);
    if (wobble) o.frequency.linearRampToValueAtTime(f, at + 0.12);
    o.connect(g);
    o.start(at); o.stop(at + len + 0.02);
  }
}

export function playHorn(kind: Horn) {
  if (isMuted()) return;
  const c = audioContext();
  if (!c || c.state !== 'running') return;
  const t = c.currentTime + 0.02;
  if (kind === 'whistle') note(c, t, 0.75, [784, 988, 1175], 'sine', 0.05, 1);
  else if (kind === 'two-tone') { note(c, t, 0.32, [330, 415], 'sawtooth', 0.025); note(c, t + 0.36, 0.5, [277, 349], 'sawtooth', 0.025); }
  // Hoo, hoo-hooo
  else { note(c, t, 0.26, [392], 'sine', 0.12, 1); note(c, t + 0.42, 0.16, [392], 'sine', 0.1, 1); note(c, t + 0.6, 0.6, [370], 'sine', 0.12, 1); }
}
