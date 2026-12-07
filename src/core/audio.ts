/**
 * Sound. Music and recorded effects go through Howler (CC0 files in
 * public/assets/audio, listed in CREDITS.md). Until those files arrive, the
 * small built-in synth below gives every button and reward a friendly sound.
 * iPad Safari only allows sound after the first tap: `unlockAudio()` is wired
 * to the first pointer event.
 */
import { Howl, Howler } from 'howler';
import { commit, getSave } from './state';

export type Sfx = 'tap' | 'coin' | 'cheer' | 'pop' | 'whoosh' | 'oops' | 'sparkle' | 'jump' | 'jump2' | 'bonk' | 'boing' | 'land' | 'rescue' | 'checkpoint' | 'spin' | 'pound' | 'gloop' | 'gear';

let ctx: AudioContext | null = null;
const howls = new Map<string, Howl>();
let music: Howl | null = null;

function audioCtx(): AudioContext | null {
  if (ctx) return ctx;
  const AC = (globalThis as any).AudioContext ?? (globalThis as any).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

export function unlockAudio(): void {
  const c = audioCtx();
  if (c && c.state === 'suspended') void c.resume();
}

export function isMuted(): boolean {
  return getSave().settings.muted;
}

export function setMuted(m: boolean): void {
  getSave().settings.muted = m;
  Howler.mute(m);
  commit();
}

export function initAudio(): void {
  Howler.mute(isMuted());
  const once = () => { unlockAudio(); window.removeEventListener('pointerdown', once); window.removeEventListener('keydown', once); };
  window.addEventListener('pointerdown', once);
  window.addEventListener('keydown', once);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { ctx?.suspend(); Howler.mute(true); }
    else { unlockAudio(); Howler.mute(isMuted()); }
  });
}

/** Load a recorded sound once; later calls reuse it. */
export function sound(src: string, opts: { volume?: number; loop?: boolean } = {}): Howl {
  let h = howls.get(src);
  if (!h) {
    h = new Howl({ src: [src], volume: opts.volume ?? 0.8, loop: !!opts.loop, preload: true });
    howls.set(src, h);
  }
  return h;
}

export function playMusic(src: string | null, volume = 0.35): void {
  if (music) { music.fade(music.volume(), 0, 400); const m = music; setTimeout(() => m.stop(), 450); }
  music = null;
  if (!src) return;
  music = sound(src, { loop: true, volume });
  music.volume(0);
  music.play();
  music.fade(0, volume, 600);
}

// ---------------------------------------------------------------- synth

interface Note { f: number; t: number; d: number; type?: OscillatorType; v?: number; slide?: number }

const SFX: Record<Sfx, Note[]> = {
  tap: [{ f: 660, t: 0, d: 0.07, type: 'triangle', v: 0.25 }],
  coin: [{ f: 988, t: 0, d: 0.08, type: 'square', v: 0.12 }, { f: 1319, t: 0.07, d: 0.18, type: 'square', v: 0.12 }],
  pop: [{ f: 420, t: 0, d: 0.12, type: 'sine', v: 0.35, slide: 900 }],
  whoosh: [{ f: 200, t: 0, d: 0.3, type: 'sawtooth', v: 0.06, slide: 900 }],
  oops: [{ f: 440, t: 0, d: 0.16, type: 'triangle', v: 0.25, slide: 260 }, { f: 330, t: 0.15, d: 0.22, type: 'triangle', v: 0.25, slide: 220 }],
  sparkle: [1568, 2093, 2637, 3136].map((f, i) => ({ f, t: i * 0.06, d: 0.14, type: 'sine' as OscillatorType, v: 0.12 })),
  jump: [{ f: 330, t: 0, d: 0.14, type: 'square', v: 0.08, slide: 660 }],
  jump2: [{ f: 520, t: 0, d: 0.12, type: 'square', v: 0.07, slide: 1040 }, { f: 180, t: 0, d: 0.2, type: 'sawtooth', v: 0.04, slide: 90 }],
  bonk: [{ f: 260, t: 0, d: 0.1, type: 'square', v: 0.14, slide: 120 }, { f: 880, t: 0.06, d: 0.12, type: 'sine', v: 0.18, slide: 1400 }],
  boing: [{ f: 180, t: 0, d: 0.35, type: 'sine', v: 0.3, slide: 720 }],
  land: [{ f: 140, t: 0, d: 0.07, type: 'triangle', v: 0.18, slide: 80 }],
  rescue: [659, 784, 988, 1319, 1568].map((f, i) => ({ f, t: i * 0.08, d: 0.18, type: 'triangle' as OscillatorType, v: 0.2 })),
  checkpoint: [{ f: 784, t: 0, d: 0.12, type: 'triangle', v: 0.2 }, { f: 1175, t: 0.1, d: 0.25, type: 'triangle', v: 0.2 }],
  spin: [{ f: 300, t: 0, d: 0.25, type: 'sawtooth', v: 0.05, slide: 1200 }],
  pound: [{ f: 600, t: 0, d: 0.12, type: 'square', v: 0.08, slide: 120 }, { f: 90, t: 0.1, d: 0.25, type: 'sine', v: 0.4, slide: 40 }],
  gloop: [{ f: 160, t: 0, d: 0.3, type: 'sine', v: 0.3, slide: 60 }, { f: 300, t: 0.05, d: 0.2, type: 'sine', v: 0.15, slide: 140 }],
  gear: [1047, 1319, 1568, 2093, 1568, 2093].map((f, i) => ({ f, t: i * 0.07, d: 0.2, type: 'sine' as OscillatorType, v: 0.16 })),
  cheer: [523, 659, 784, 1047].map((f, i) => ({ f, t: i * 0.11, d: i === 3 ? 0.45 : 0.14, type: 'triangle' as OscillatorType, v: 0.25 })),
};

export function sfx(name: Sfx): void {
  if (isMuted()) return;
  const c = audioCtx();
  if (!c || c.state !== 'running') return;
  const now = c.currentTime;
  for (const n of SFX[name]) {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = n.type ?? 'sine';
    osc.frequency.setValueAtTime(n.f, now + n.t);
    if (n.slide) osc.frequency.exponentialRampToValueAtTime(n.slide, now + n.t + n.d);
    gain.gain.setValueAtTime(0, now + n.t);
    gain.gain.linearRampToValueAtTime(n.v ?? 0.2, now + n.t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
    osc.connect(gain).connect(c.destination);
    osc.start(now + n.t);
    osc.stop(now + n.t + n.d + 0.02);
  }
}
