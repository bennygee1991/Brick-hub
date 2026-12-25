/**
 * Sound. Music and recorded effects go through Howler (CC0 files in
 * public/assets/audio, listed in CREDITS.md). Until those files arrive, the
 * small built-in synth below gives every button and reward a friendly sound.
 * iPad Safari only allows sound after the first tap: `unlockAudio()` is wired
 * to the first pointer event.
 */
import { Howl, Howler } from 'howler';
import { commit, getSave } from './state';

export type Sfx = 'tap' | 'coin' | 'cheer' | 'pop' | 'sploot' | 'bleep' | 'baa' | 'bubble' | 'clunk' | 'whirr' | 'whoosh' | 'oops' | 'sparkle' | 'jump' | 'jump2' | 'bonk' | 'boing' | 'land' | 'rescue' | 'checkpoint' | 'spin' | 'pound' | 'gloop' | 'gear' | 'nitro' | 'beep' | 'go' | 'splash' | 'skid' | 'kazoo' | 'block' | 'ding' | 'chirp' | 'rustle' | 'quack' | 'squeak' | 'horn' | 'chime' | 'stamp' | 'brush' | 'clink' | 'rattle' | 'unwrap' | 'hoot' | 'printer' | 'peel' | 'slap' | 'page' | 'wheek' | 'munch' | 'streak' | 'wobble';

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

/** The shared Web Audio context (null where there is no audio, e.g. tests). */
export function audioContext(): AudioContext | null { return audioCtx(); }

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
  if (m) window.dispatchEvent(new Event('hub:muted'));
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
  nitro: [{ f: 180, t: 0, d: 0.5, type: 'sawtooth', v: 0.1, slide: 720 }, { f: 360, t: 0.05, d: 0.45, type: 'square', v: 0.05, slide: 1400 }],
  beep: [{ f: 523, t: 0, d: 0.22, type: 'square', v: 0.12 }],
  go: [{ f: 1047, t: 0, d: 0.5, type: 'square', v: 0.13 }, { f: 1319, t: 0, d: 0.5, type: 'triangle', v: 0.1 }],
  splash: [{ f: 900, t: 0, d: 0.25, type: 'sawtooth', v: 0.04, slide: 200 }, { f: 300, t: 0.05, d: 0.2, type: 'triangle', v: 0.08, slide: 120 }],
  skid: [{ f: 420, t: 0, d: 0.18, type: 'sawtooth', v: 0.03, slide: 380 }],
  tap: [{ f: 660, t: 0, d: 0.07, type: 'triangle', v: 0.25 }],
  coin: [{ f: 988, t: 0, d: 0.08, type: 'square', v: 0.12 }, { f: 1319, t: 0.07, d: 0.18, type: 'square', v: 0.12 }],
  pop: [{ f: 420, t: 0, d: 0.12, type: 'sine', v: 0.35, slide: 900 }],
  // A big wet pop: goo giving way
  sploot: [{ f: 190, t: 0, d: 0.16, type: 'sine', v: 0.38, slide: 70 }, { f: 260, t: 0.12, d: 0.14, type: 'sine', v: 0.4, slide: 980 }, { f: 700, t: 0.22, d: 0.1, type: 'triangle', v: 0.14, slide: 1500 }],
  // Bolt saying something, a sheep, a bubble closing round you, a big button, and a gadget
  bleep: [[740, 0], [988, 0.09], [831, 0.18], [1175, 0.27]].map(([f, t]) => ({ f, t, d: 0.08, type: 'triangle' as OscillatorType, v: 0.13, slide: f * 1.12 })),
  baa: [0, 1, 2, 3, 4].map((i) => ({ f: 330 - i * 9, t: i * 0.075, d: 0.09, type: 'sawtooth' as OscillatorType, v: 0.045, slide: 296 - i * 9 })),
  bubble: [{ f: 300, t: 0, d: 0.16, type: 'sine', v: 0.26, slide: 760 }, { f: 620, t: 0.13, d: 0.12, type: 'sine', v: 0.14, slide: 1240 }, { f: 940, t: 0.23, d: 0.1, type: 'sine', v: 0.08, slide: 1760 }],
  clunk: [{ f: 170, t: 0, d: 0.1, type: 'triangle', v: 0.34, slide: 88 }, { f: 520, t: 0.015, d: 0.05, type: 'triangle', v: 0.14, slide: 300 }],
  whirr: [{ f: 210, t: 0, d: 0.24, type: 'triangle', v: 0.1, slide: 520 }, { f: 420, t: 0.05, d: 0.22, type: 'sine', v: 0.08, slide: 1040 }],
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
  // "Ta-daa!" on a kazoo: buzzy, sliding up into each note
  kazoo: [[392, 0, 0.16], [523, 0.2, 0.7]].flatMap(([f, t, d]) => [{ f: f * 0.94, t, d, type: 'sawtooth' as OscillatorType, v: 0.09, slide: f }, { f: f * 1.89, t, d, type: 'square' as OscillatorType, v: 0.035, slide: f * 2.01 }]),
  // A wooden block landing, and a machine's bell
  block: [{ f: 760, t: 0, d: 0.05, type: 'triangle', v: 0.3, slide: 420 }, { f: 1140, t: 0, d: 0.03, type: 'sine', v: 0.14 }, { f: 620, t: 0.09, d: 0.05, type: 'triangle', v: 0.14, slide: 380 }],
  ding: [{ f: 2093, t: 0, d: 0.6, type: 'sine', v: 0.2 }, { f: 4186, t: 0, d: 0.3, type: 'sine', v: 0.06 }],
  // A small bird, pleased
  chirp: [[1900, 0], [2300, 0.1], [2050, 0.21]].map(([f, t]) => ({ f, t, d: 0.09, type: 'sine' as OscillatorType, v: 0.07, slide: f * 1.35 })),
  // A paper screen folding up, four quick flicks
  rustle: [0, 1, 2, 3].flatMap((i) => [{ f: 2600 - i * 260, t: i * 0.07, d: 0.045, type: 'sawtooth' as OscillatorType, v: 0.035, slide: 900 }, { f: 3400, t: i * 0.07 + 0.01, d: 0.03, type: 'square' as OscillatorType, v: 0.012, slide: 1800 }]),
  // The classroom: the ticket printer chugging, a sticker peeling off and going on, a page turning, and Biscuit
  printer: Array.from({ length: 9 }, (_, i) => ({ f: i % 2 ? 236 : 208, t: i * 0.12, d: 0.1, type: 'triangle' as OscillatorType, v: 0.12, slide: i % 2 ? 300 : 262 })),
  peel: Array.from({ length: 6 }, (_, i) => ({ f: 700 + i * 260, t: i * 0.045, d: 0.05, type: 'sawtooth' as OscillatorType, v: 0.022, slide: 980 + i * 300 })),
  slap: [{ f: 260, t: 0, d: 0.08, type: 'triangle', v: 0.34, slide: 96 }, { f: 1800, t: 0, d: 0.025, type: 'square', v: 0.03, slide: 700 }],
  page: [{ f: 1500, t: 0, d: 0.16, type: 'sawtooth', v: 0.014, slide: 3400 }, { f: 3200, t: 0.12, d: 0.14, type: 'sawtooth', v: 0.012, slide: 1100 }, { f: 210, t: 0.24, d: 0.06, type: 'triangle', v: 0.12, slide: 120 }],
  wheek: [[820, 0, 0.13], [980, 0.17, 0.2]].flatMap(([f, t, d]) => [{ f, t, d, type: 'sine' as OscillatorType, v: 0.13, slide: f * 1.9 }, { f: f * 2, t, d: d * 0.8, type: 'triangle' as OscillatorType, v: 0.03, slide: f * 3.7 }]),
  munch: [0, 1, 2, 3, 4, 5].flatMap((i) => [{ f: 520 - (i % 3) * 60, t: i * 0.17, d: 0.05, type: 'square' as OscillatorType, v: 0.035, slide: 190 }, { f: 1900, t: i * 0.17 + 0.015, d: 0.03, type: 'sawtooth' as OscillatorType, v: 0.016, slide: 800 }]),
  // One glockenspiel note: five right in a row climb up a little tune
  streak: [{ f: 1047, t: 0, d: 0.5, type: 'sine', v: 0.2 }, { f: 2827, t: 0, d: 0.16, type: 'sine', v: 0.045 }, { f: 4186, t: 0, d: 0.06, type: 'sine', v: 0.03 }],
  // "Nearly!": round and soft, and it doesn't fall away sadly
  wobble: [{ f: 330, t: 0, d: 0.13, type: 'sine', v: 0.22, slide: 294 }, { f: 294, t: 0.13, d: 0.2, type: 'sine', v: 0.2, slide: 349 }],
  // A rubber duck: a soft double quack, and its squeak
  quack: [[420, 0], [380, 0.13]].flatMap(([f, t]) => [{ f, t, d: 0.1, type: 'sawtooth' as OscillatorType, v: 0.05, slide: f * 0.62 }, { f: f * 2.02, t, d: 0.08, type: 'triangle' as OscillatorType, v: 0.05, slide: f * 1.3 }]),
  squeak: [{ f: 900, t: 0, d: 0.12, type: 'triangle', v: 0.12, slide: 1900 }, { f: 1700, t: 0.12, d: 0.1, type: 'triangle', v: 0.08, slide: 1100 }],
  // The Discovery Museum: a case opening (ding-dong), a passport stamp, a dig brush, a magnet, Mr Bones, crate tape, and Curio
  chime: [[1319, 0], [1047, 0.22]].flatMap(([f, t]) => [{ f, t, d: 0.7, type: 'sine' as OscillatorType, v: 0.17 }, { f: f * 2, t, d: 0.35, type: 'sine' as OscillatorType, v: 0.05 }]),
  stamp: [{ f: 150, t: 0, d: 0.16, type: 'sine', v: 0.42, slide: 58 }, { f: 420, t: 0, d: 0.04, type: 'triangle', v: 0.2, slide: 180 }],
  brush: [0, 1, 2].map((i) => ({ f: 3000 - i * 350, t: i * 0.05, d: 0.06, type: 'sawtooth' as OscillatorType, v: 0.014, slide: 1500 })),
  clink: [{ f: 2637, t: 0, d: 0.12, type: 'triangle', v: 0.13 }, { f: 3520, t: 0.05, d: 0.2, type: 'sine', v: 0.1 }],
  rattle: [0, 1, 2, 3, 4].map((i) => ({ f: i % 2 ? 880 : 1180, t: i * 0.055, d: 0.04, type: 'triangle' as OscillatorType, v: 0.13, slide: 620 })),
  unwrap: [0, 1, 2, 3, 4].map((i) => ({ f: 1500 + i * 420, t: i * 0.035, d: 0.045, type: 'sawtooth' as OscillatorType, v: 0.028, slide: 2600 + i * 420 })),
  hoot: [[466, 0, 0.13], [392, 0.2, 0.34]].map(([f, t, d]) => ({ f, t, d, type: 'sine' as OscillatorType, v: 0.2, slide: f * 0.94 })),
  // A soft toy horn
  horn: [{ f: 392, t: 0, d: 0.16, type: 'triangle', v: 0.16 }, { f: 330, t: 0.17, d: 0.24, type: 'triangle', v: 0.16 }],
  cheer: [523, 659, 784, 1047].map((f, i) => ({ f, t: i * 0.11, d: i === 3 ? 0.45 : 0.14, type: 'triangle' as OscillatorType, v: 0.25 })),
};

/** `up` raises it by that many semitones (a run of taps can climb). */
export function sfx(name: Sfx, up = 0): void {
  if (isMuted()) return;
  const c = audioCtx();
  if (!c || c.state !== 'running') return;
  const now = c.currentTime, k = Math.pow(2, up / 12);
  for (const n of SFX[name]) {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = n.type ?? 'sine';
    osc.frequency.setValueAtTime(n.f * k, now + n.t);
    if (n.slide) osc.frequency.exponentialRampToValueAtTime(n.slide * k, now + n.t + n.d);
    gain.gain.setValueAtTime(0, now + n.t);
    gain.gain.linearRampToValueAtTime(n.v ?? 0.2, now + n.t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
    osc.connect(gain).connect(c.destination);
    osc.start(now + n.t);
    osc.stop(now + n.t + n.d + 0.02);
  }
}

/** A little tune: semitones above middle C. */
export function tune(notes: number[], opts: { step?: number; type?: OscillatorType; volume?: number } = {}): void {
  if (isMuted()) return;
  const c = audioCtx();
  if (!c || c.state !== 'running') return;
  const step = opts.step ?? 0.14;
  const now = c.currentTime + 0.02;
  notes.forEach((n, i) => {
    const f = 261.63 * Math.pow(2, n / 12);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = opts.type ?? 'triangle';
    osc.frequency.value = f;
    const t = now + i * step;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(opts.volume ?? 0.12, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + step * 1.6);
    osc.connect(g).connect(c.destination);
    osc.start(t);
    osc.stop(t + step * 1.7);
  });
}

/**
 * Soft village sounds: a fountain hiss whose loudness follows distance,
 * birds by day, an owl at night, and a far-off train now and then.
 */
export interface Ambient { setFountain(level: number): void; setNight(night: boolean): void; stop(): void }

export function startAmbient(): Ambient {
  const c = audioCtx();
  let night = false;
  let stopped = false;
  let fountainGain: GainNode | null = null;
  let src: AudioBufferSourceNode | null = null;
  const timers: number[] = [];
  const setup = () => {
    if (!c || fountainGain || stopped) return;
    const len = c.sampleRate * 2;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    src = c.createBufferSource();
    src.buffer = buf; src.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.6;
    fountainGain = c.createGain();
    fountainGain.gain.value = 0;
    src.connect(bp).connect(fountainGain).connect(c.destination);
    src.start();
  };
  const chirp = () => {
    if (stopped) return;
    if (!isMuted() && c && c.state === 'running') {
      setup();
      if (!night) {
        const base = 2200 + Math.random() * 1600;
        const n = 2 + Math.floor(Math.random() * 4);
        for (let i = 0; i < n; i++) {
          const o = c.createOscillator(), g = c.createGain();
          const t = c.currentTime + i * 0.11;
          o.type = 'sine';
          o.frequency.setValueAtTime(base, t);
          o.frequency.exponentialRampToValueAtTime(base * (1.2 + Math.random() * 0.4), t + 0.06);
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.025, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
          o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.1);
        }
      } else if (Math.random() < 0.4) {
        tune([-5, -8], { step: 0.45, type: 'sine', volume: 0.05 });
      }
    }
    timers.push(window.setTimeout(chirp, 2500 + Math.random() * 5000));
  };
  const train = () => {
    if (stopped) return;
    tune([7, 4, 7, 4], { step: 0.35, type: 'sawtooth', volume: 0.012 });
    timers.push(window.setTimeout(train, 50000 + Math.random() * 40000));
  };
  timers.push(window.setTimeout(chirp, 800));
  timers.push(window.setTimeout(train, 20000));
  return {
    setFountain(level) { setup(); if (fountainGain && c) fountainGain.gain.setTargetAtTime(isMuted() ? 0 : level * 0.05, c.currentTime, 0.2); },
    setNight(n) { night = n; },
    stop() {
      stopped = true;
      timers.forEach(clearTimeout);
      if (fountainGain && c) fountainGain.gain.setTargetAtTime(0, c.currentTime, 0.1);
      setTimeout(() => { try { src?.stop(); } catch { /* already stopped */ } }, 300);
    },
  };
}


/** A soft toy-car engine hum whose pitch follows speed. */
export interface Engine { set(speed01: number, nitro: boolean): void; stop(): void }

export function startEngine(volume = 0.05): Engine {
  const c = audioCtx();
  if (!c || isMuted()) return { set() {}, stop() {} };
  const o1 = c.createOscillator(), o2 = c.createOscillator();
  const lp = c.createBiquadFilter();
  const g = c.createGain();
  o1.type = 'sawtooth'; o2.type = 'square';
  o1.frequency.value = 55; o2.frequency.value = 82;
  lp.type = 'lowpass'; lp.frequency.value = 500;
  g.gain.value = 0;
  o1.connect(lp); o2.connect(lp); lp.connect(g).connect(c.destination);
  o1.start(); o2.start();
  let stopped = false;
  return {
    set(v, nitro) {
      if (stopped) return;
      const now = c.currentTime;
      const f = 50 + v * 120 + (nitro ? 40 : 0);
      o1.frequency.setTargetAtTime(f, now, 0.08);
      o2.frequency.setTargetAtTime(f * 1.5, now, 0.08);
      lp.frequency.setTargetAtTime(400 + v * 900 + (nitro ? 800 : 0), now, 0.1);
      g.gain.setTargetAtTime(isMuted() ? 0 : volume * (0.5 + v * 0.6), now, 0.1);
    },
    stop() {
      if (stopped) return;
      stopped = true;
      g.gain.setTargetAtTime(0, c.currentTime, 0.05);
      setTimeout(() => { try { o1.stop(); o2.stop(); } catch { /* already stopped */ } }, 300);
    },
  };
}
