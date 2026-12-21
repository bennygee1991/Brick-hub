/**
 * Plays Turbo Town's songs (songs.ts) with little synthesised instruments,
 * all made with Web Audio: no sound files.
 *
 *  - playSong(id): loops a song, fading from whatever was playing.
 *  - jingle(id, then): plays a short tune once, then carries on with `then`.
 *  - setLastLap(on): the music goes up a key and a touch faster.
 *  - setMuffle(on): the music sounds as if it's outside (in a shop or paused).
 *
 * Follows the Brick Town sound switch and the grown-ups' music switch.
 */
import { audioContext, isMuted } from '../../../core/audio';
import { musicOn } from '../../../core/music';
import { onSpeaking } from '../../../core/speak';
import { SONGS, score, type Ev, type Score, type SongId } from './songs';

const LOOKAHEAD = 0.3;
const LEVEL = 0.16;

/** The song dips while someone is speaking. */
let ducked = false;
onSpeaking((on) => { ducked = on; });

let out: { master: GainNode; muffle: BiquadFilterNode } | null = null;
let bus: GainNode | null = null;
let noise: AudioBuffer | null = null;
let timer: number | null = null;

let song: SongId | null = null;
let sc: Score | null = null;
let cursor = 0, step = 0, nextTime = 0;
let after: SongId | null = null;
let lastLap = false;
let muffled = false;

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function graph(c: AudioContext) {
  if (out) return out;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -18; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
  const muffle = c.createBiquadFilter();
  muffle.type = 'lowpass'; muffle.frequency.value = 18000; muffle.Q.value = 0.7;
  const master = c.createGain(); master.gain.value = 0;
  muffle.connect(master).connect(comp).connect(c.destination);
  noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  out = { master, muffle };
  return out;
}

// ---------------------------------------------------------------- instruments

/** A gain with a quick attack, a fall to `sus`, and a release at the end. */
function env(c: BaseAudioContext, t: number, dur: number, peak: number, o: { a?: number; d?: number; sus?: number; r?: number } = {}) {
  const g = c.createGain();
  const a = o.a ?? 0.008, d = o.d ?? 0.12, sus = o.sus ?? 0.6, r = o.r ?? 0.08;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.setTargetAtTime(peak * sus, t + a, d / 3);
  g.gain.setTargetAtTime(0.0001, t + Math.max(dur, a + 0.02), r / 3);
  return { g, end: t + Math.max(dur, a + 0.02) + r * 2 + 0.05 };
}
function osc(c: BaseAudioContext, type: OscillatorType, f: number, detune = 0) {
  const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; return o;
}
function lowpass(c: BaseAudioContext, f: number, q = 0.8) {
  const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = f; l.Q.value = q; return l;
}
/** A gentle wobble on long notes, like a singer's vibrato. */
function vibrato(c: BaseAudioContext, oscs: OscillatorNode[], t: number, dur: number, cents = 14) {
  if (dur < 0.3) return;
  const lfo = osc(c, 'sine', 5.6), depth = c.createGain();
  depth.gain.setValueAtTime(0, t); depth.gain.linearRampToValueAtTime(cents, t + Math.min(0.35, dur * 0.6));
  lfo.connect(depth); for (const o of oscs) depth.connect(o.detune);
  lfo.start(t); lfo.stop(t + dur + 0.3);
}
function play(oscs: AudioScheduledSourceNode[], t: number, end: number) { for (const o of oscs) { o.start(t); o.stop(end); } }

function voice(c: BaseAudioContext, dest: AudioNode, e: Ev, t: number, dur: number, shift: number) {
  const f = hz(e.note + shift), v = e.vol;
  switch (e.inst) {
    case 'lead': {
      const a = osc(c, 'sawtooth', f, -7), b = osc(c, 'square', f, 7), lp = lowpass(c, Math.min(6000, f * 5), 1.5);
      const { g, end } = env(c, t, dur, 0.18 * v, { sus: 0.7 });
      a.connect(lp); b.connect(lp); lp.connect(g).connect(dest);
      vibrato(c, [a, b], t, dur); play([a, b], t, end); return;
    }
    case 'whistle': {
      const a = osc(c, 'sine', f), b = osc(c, 'triangle', f * 2);
      a.detune.setValueAtTime(-40, t); a.detune.linearRampToValueAtTime(0, t + 0.05);
      const bg = c.createGain(); bg.gain.value = 0.12;
      const { g, end } = env(c, t, dur, 0.26 * v, { a: 0.02, sus: 0.8 });
      a.connect(g); b.connect(bg).connect(g); g.connect(dest);
      vibrato(c, [a, b], t, dur, 18); play([a, b], t, end); return;
    }
    case 'bell': {
      const car = osc(c, 'sine', f), mod = osc(c, 'sine', f * 3.5), mg = c.createGain();
      mg.gain.setValueAtTime(f * 2.2, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.5);
      mod.connect(mg).connect(car.frequency);
      const ring = Math.max(dur, 0.7);
      const { g, end } = env(c, t, 0.01, 0.17 * v, { a: 0.003, sus: 1, r: ring });
      car.connect(g).connect(dest); play([car, mod], t, end); return;
    }
    case 'marimba': {
      const a = osc(c, 'sine', f), b = osc(c, 'sine', f * 4), bg = c.createGain(); bg.gain.value = 0.25;
      bg.gain.setTargetAtTime(0.0001, t, 0.03);
      const { g, end } = env(c, t, 0.01, 0.3 * v, { a: 0.003, sus: 1, r: 0.45 });
      a.connect(g); b.connect(bg).connect(g); g.connect(dest); play([a, b], t, end); return;
    }
    case 'brass': {
      const a = osc(c, 'sawtooth', f, -6), b = osc(c, 'sawtooth', f, 6), lp = lowpass(c, f * 1.5, 2);
      lp.frequency.setValueAtTime(f * 1.5, t); lp.frequency.linearRampToValueAtTime(Math.min(7000, f * 6), t + 0.06); lp.frequency.setTargetAtTime(f * 3.5, t + 0.06, 0.15);
      const { g, end } = env(c, t, dur, 0.22 * v, { a: 0.03, sus: 0.8 });
      a.connect(lp); b.connect(lp); lp.connect(g).connect(dest);
      vibrato(c, [a, b], t, dur, 10); play([a, b], t, end); return;
    }
    case 'pluck': {
      const a = osc(c, 'sawtooth', f), sub = osc(c, 'sine', f), lp = lowpass(c, 1800, 5), sg = c.createGain(); sg.gain.value = 0.55;
      lp.frequency.setValueAtTime(2200, t); lp.frequency.setTargetAtTime(260, t, 0.06);
      const { g, end } = env(c, t, dur * 0.85, 0.17 * v, { a: 0.004, sus: 0.55, r: 0.06 });
      a.connect(lp).connect(g); sub.connect(sg).connect(g); g.connect(dest); play([a, sub], t, end); return;
    }
    case 'arp': {
      const a = osc(c, 'square', f), lp = lowpass(c, 3200);
      const { g, end } = env(c, t, Math.min(dur, 0.09), 0.16 * v, { a: 0.003, sus: 0.3, r: 0.05 });
      a.connect(lp).connect(g).connect(dest); play([a], t, end); return;
    }
    case 'chord': {
      for (const n of e.notes ?? []) {
        const a = osc(c, 'square', hz(n + shift)), b = osc(c, 'triangle', hz(n + shift) * 2), lp = lowpass(c, 2600);
        const { g, end } = env(c, t, 0.07, 0.08 * v, { a: 0.003, sus: 0.4, r: 0.08 });
        a.connect(lp); b.connect(lp); lp.connect(g).connect(dest); play([a, b], t, end);
      }
      return;
    }
    case 'pad': {
      for (const n of e.notes ?? []) {
        const a = osc(c, 'sawtooth', hz(n + shift), -10), b = osc(c, 'sawtooth', hz(n + shift), 10), lp = lowpass(c, 1100);
        const { g, end } = env(c, t, dur, 0.036 * v, { a: 0.25, d: 0.4, sus: 0.85, r: 0.35 });
        a.connect(lp); b.connect(lp); lp.connect(g).connect(dest); play([a, b], t, end);
      }
      return;
    }
    default: drum(c, dest, e.inst, t);
  }
}

function hiss(c: BaseAudioContext, dest: AudioNode, t: number, len: number, type: BiquadFilterType, freq: number, peak: number, q = 0.7) {
  if (!noise) return;
  const s = c.createBufferSource(); s.buffer = noise;
  const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain(); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(dest);
  s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02);
}

function drum(c: BaseAudioContext, dest: AudioNode, part: string, t: number) {
  switch (part) {
    case 'kick': {
      const o = osc(c, 'sine', 150), g = c.createGain();
      o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      o.connect(g).connect(dest); play([o], t, t + 0.3); return;
    }
    case 'snare': {
      hiss(c, dest, t, 0.14, 'bandpass', 1900, 0.28, 0.6);
      const o = osc(c, 'triangle', 190), g = c.createGain();
      g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      o.connect(g).connect(dest); play([o], t, t + 0.12); return;
    }
    case 'clap':
      for (const d of [0, 0.011, 0.023]) hiss(c, dest, t + d, d === 0.023 ? 0.16 : 0.02, 'bandpass', 1300, 0.22, 1.2);
      return;
    case 'hat': hiss(c, dest, t, 0.04, 'highpass', 7500, 0.07); return;
    case 'ohat': hiss(c, dest, t, 0.22, 'highpass', 7000, 0.06); return;
    case 'shaker': hiss(c, dest, t, 0.035, 'highpass', 5200, 0.035); return;
  }
}

// ---------------------------------------------------------------- the player

const wanted = () => musicOn() && !isMuted();

function tick() {
  const c = audioContext();
  if (!c || !out || !bus || !sc || !song) return;
  const def = SONGS[song];
  const on = wanted() && c.state === 'running';
  out.master.gain.setTargetAtTime(on ? LEVEL * def.volume * (ducked ? 0.3 : 1) : 0, c.currentTime, 0.12);
  if (!on) { nextTime = c.currentTime + 0.1; return; }
  const speed = lastLap && sc.loopStep !== null ? 1.06 : 1;
  const shift = lastLap && sc.loopStep !== null ? 2 : 0;
  const spb = 60 / (def.bpm * speed) / 4;
  if (nextTime < c.currentTime - 0.2) nextTime = c.currentTime + 0.05;
  while (nextTime < c.currentTime + LOOKAHEAD) {
    const swing = step % 4 === 2 ? def.swing * spb : 0;
    while (cursor < sc.events.length && sc.events[cursor].step === step) {
      const e = sc.events[cursor++];
      voice(c, bus, e, nextTime + swing, e.len * spb, e.inst === 'kick' || e.inst === 'snare' || e.inst === 'hat' || e.inst === 'ohat' || e.inst === 'clap' || e.inst === 'shaker' ? 0 : shift);
    }
    step++;
    nextTime += spb;
    if (step >= sc.steps) {
      if (sc.loopStep === null) {
        // A jingle has finished: on to the next song (after its last notes ring)
        const next = after; after = null;
        const wait = Math.max(0, (nextTime - c.currentTime) * 1000) + 250;
        const ended = song;
        song = null; sc = null;
        window.setTimeout(() => { if (song === null && ended) startSong(next); }, wait);
        return;
      }
      step = sc.loopStep;
      cursor = sc.events.findIndex((e) => e.step >= step);
      if (cursor < 0) cursor = sc.events.length;
    }
  }
}

function startSong(id: SongId | null) {
  const c = audioContext();
  // Fade out whatever was playing on its own bus
  if (bus && c) { const old = bus; old.gain.setTargetAtTime(0, c.currentTime, 0.15); window.setTimeout(() => old.disconnect(), 1200); }
  bus = null;
  song = id; sc = id ? score(id) : null;
  step = 0; cursor = 0;
  if (!id || !c) return;
  const g = graph(c);
  bus = c.createGain(); bus.gain.value = 1; bus.connect(g.muffle);
  nextTime = c.currentTime + 0.12;
  if (timer === null) timer = window.setInterval(tick, 50);
  tick();
}

/** Loop a song (the same song again carries on where it is). */
export function playSong(id: SongId | null): void {
  after = null;
  if (id === song) return;
  startSong(id);
}

/** Play a short tune once, then go on to `then` (or silence). */
export function jingle(id: SongId, then: SongId | null = null): void {
  startSong(id);
  after = then;
}

/** Last lap: up a key and a little faster, until turned off. */
export function setLastLap(on: boolean): void { lastLap = on; }

/** Sound as if heard from inside a shop, or while paused. */
export function setMuffle(on: boolean): void {
  if (on === muffled) return;
  muffled = on;
  const c = audioContext();
  if (out && c) out.muffle.frequency.setTargetAtTime(on ? 650 : 18000, c.currentTime, 0.12);
}

/** Stop the music and the clock (leaving Turbo Town). */
export function stopMusic(): void {
  startSong(null);
  after = null; lastLap = false;
  setMuffle(false);
  if (timer !== null) { clearInterval(timer); timer = null; }
  const c = audioContext();
  if (out && c) out.master.gain.setTargetAtTime(0, c.currentTime, 0.1);
}

/**
 * Render a song into any audio context (an OfflineAudioContext makes a sound
 * file): the whole song once, then `extraLoops` more times round its loop.
 */
export function renderSong(c: BaseAudioContext, dest: AudioNode, id: SongId, o: { extraLoops?: number; lastLap?: boolean; only?: (e: Ev) => boolean } = {}): number {
  if (!noise || noise.sampleRate !== c.sampleRate) {
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const def = SONGS[id], s = score(id);
  const spb = 60 / (def.bpm * (o.lastLap ? 1.06 : 1)) / 4, shift = o.lastLap ? 2 : 0;
  const drums = new Set(['kick', 'snare', 'hat', 'ohat', 'clap', 'shaker']);
  let t = 0.05;
  const pass = (from: number) => {
    for (const e of s.events) if (e.step >= from && (!o.only || o.only(e))) {
      const at = t + (e.step - from) * spb + (e.step % 4 === 2 ? def.swing * spb : 0);
      voice(c, dest, e, at, e.len * spb, drums.has(e.inst) ? 0 : shift);
    }
    t += (s.steps - from) * spb;
  };
  pass(0);
  for (let i = 0; i < (o.extraLoops ?? 0) && s.loopStep !== null; i++) pass(s.loopStep);
  return t + 1.2;
}

/** What's playing, for tests. */
export const nowPlaying = () => ({ song, lastLap, muffled });
// For the browser checks: what's playing, read from the game's own copy of this module
(window as unknown as { __turboMusic?: typeof nowPlaying }).__turboMusic = nowPlaying;
