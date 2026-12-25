/**
 * Background music: little original tunes composed in code and played with
 * Web Audio, one mood for the village by day, one for night, and one per
 * game. Each mood is an 8-bar loop (chords, bass, a sparkly arpeggio, a
 * melody and soft drums) worked out from a seed, so it is the same tune
 * every time. Quiet on purpose. Follows the sound switch, and grown-ups can
 * turn music off on its own.
 */
import { audioContext, isMuted } from './audio';
import { onSpeaking } from './speak';
import { commit, getSave } from './state';

export type MoodId = 'village' | 'night' | 'bolt' | 'bolt_hub' | 'bolt_w1' | 'bolt_w2' | 'bolt_w3' | 'bolt_boss' | 'turbo' | 'tower' | 'comet' | 'hollow' | 'blocks' | 'dream' | 'dragon' | 'keeper' | 'bobbin' | 'clickety' | 'goose' | 'rooftops' | 'cloudpeak' | 'museum' | 'sleepover' | 'classroom' | 'demo';

interface Mood {
  bpm: number;
  /** MIDI note of the key's root. */
  root: number;
  scale: number[];
  /** Scale degrees, one chord per bar (4 bars, played twice). */
  chords: number[];
  lead: OscillatorType;
  arp: OscillatorType;
  /** 0 none, 1 shaker, 2 shaker and drum. */
  drums: 0 | 1 | 2;
  seed: number;
  /** How busy the melody is (0..1). */
  busy: number;
  volume: number;
  /** What plays the tune, if it isn't a plain tone. */
  tone?: Tone;
}

/** Little toy instruments. Marimba and glockenspiel ring and fade; the bassoon hums; the kazoo buzzes. */
type Tone = 'marimba' | 'glock' | 'bassoon' | 'kazoo';

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const MIXO = [0, 2, 4, 5, 7, 9, 10];
const LYDIAN = [0, 2, 4, 6, 7, 9, 11];

export const MOODS: Record<MoodId, Mood> = {
  village: { bpm: 96, root: 60, scale: MAJOR, chords: [0, 5, 3, 4], lead: 'triangle', arp: 'sine', drums: 1, seed: 11, busy: 0.45, volume: 1 },
  night: { bpm: 72, root: 57, scale: MINOR, chords: [0, 5, 2, 6], lead: 'sine', arp: 'sine', drums: 0, seed: 23, busy: 0.3, volume: 0.8 },
  bolt: { bpm: 126, root: 55, scale: MAJOR, chords: [0, 3, 4, 3], lead: 'square', arp: 'triangle', drums: 2, seed: 37, busy: 0.6, volume: 0.8 },
  // The Toy Box Town tune (the same one, from the same seed) on a different toy in each world
  bolt_hub: { bpm: 112, root: 55, scale: MAJOR, chords: [0, 3, 4, 3], lead: 'triangle', arp: 'sine', drums: 1, seed: 37, busy: 0.6, volume: 0.75, tone: 'marimba' },
  bolt_w1: { bpm: 126, root: 55, scale: MAJOR, chords: [0, 3, 4, 3], lead: 'triangle', arp: 'triangle', drums: 2, seed: 37, busy: 0.6, volume: 0.8, tone: 'marimba' },
  bolt_w2: { bpm: 104, root: 60, scale: LYDIAN, chords: [0, 4, 1, 4], lead: 'sine', arp: 'sine', drums: 1, seed: 37, busy: 0.6, volume: 0.8, tone: 'glock' },
  bolt_w3: { bpm: 118, root: 53, scale: MIXO, chords: [0, 3, 6, 3], lead: 'triangle', arp: 'triangle', drums: 2, seed: 37, busy: 0.6, volume: 0.8, tone: 'bassoon' },
  bolt_boss: { bpm: 138, root: 57, scale: MAJOR, chords: [0, 5, 3, 4], lead: 'triangle', arp: 'square', drums: 2, seed: 37, busy: 0.6, volume: 0.8, tone: 'marimba' },
  turbo: { bpm: 138, root: 52, scale: MIXO, chords: [0, 6, 3, 0], lead: 'sawtooth', arp: 'square', drums: 2, seed: 41, busy: 0.55, volume: 0.6 },
  tower: { bpm: 100, root: 50, scale: MINOR, chords: [0, 6, 5, 6], lead: 'triangle', arp: 'triangle', drums: 1, seed: 53, busy: 0.5, volume: 0.9 },
  comet: { bpm: 108, root: 53, scale: LYDIAN, chords: [0, 1, 0, 1], lead: 'sine', arp: 'triangle', drums: 1, seed: 67, busy: 0.4, volume: 1 },
  hollow: { bpm: 84, root: 60, scale: MAJOR, chords: [0, 3, 0, 4], lead: 'triangle', arp: 'sine', drums: 0, seed: 71, busy: 0.4, volume: 1 },
  blocks: { bpm: 104, root: 58, scale: MAJOR, chords: [0, 4, 5, 3], lead: 'square', arp: 'triangle', drums: 1, seed: 83, busy: 0.5, volume: 0.8 },
  dream: { bpm: 88, root: 65, scale: MAJOR, chords: [0, 2, 3, 4], lead: 'sine', arp: 'sine', drums: 0, seed: 97, busy: 0.45, volume: 1 },
  dragon: { bpm: 112, root: 57, scale: MIXO, chords: [0, 3, 4, 6], lead: 'triangle', arp: 'square', drums: 1, seed: 131, busy: 0.5, volume: 0.85 },
  keeper: { bpm: 120, root: 50, scale: MINOR, chords: [0, 5, 6, 4], lead: 'square', arp: 'triangle', drums: 2, seed: 149, busy: 0.55, volume: 0.75 },
  clickety: { bpm: 96, root: 60, scale: MAJOR, chords: [0, 4, 3, 4], lead: 'triangle', arp: 'sine', drums: 1, seed: 211, busy: 0.4, volume: 0.8 },
  bobbin: { bpm: 104, root: 62, scale: MAJOR, chords: [0, 3, 4, 0], lead: 'triangle', arp: 'sine', drums: 1, seed: 167, busy: 0.55, volume: 0.9 },
  goose: { bpm: 132, root: 60, scale: MIXO, chords: [0, 6, 3, 4], lead: 'triangle', arp: 'square', drums: 2, seed: 173, busy: 0.6, volume: 0.8 },
  // A music box over the rooftops at night, and bells above the clouds
  rooftops: { bpm: 84, root: 60, scale: MAJOR, chords: [0, 5, 3, 4], lead: 'sine', arp: 'triangle', drums: 0, seed: 233, busy: 0.4, volume: 0.9 },
  cloudpeak: { bpm: 92, root: 62, scale: MAJOR, chords: [0, 3, 5, 4], lead: 'sine', arp: 'sine', drums: 1, seed: 239, busy: 0.5, volume: 0.95 },
  // A thumb piano and a soft reed, and the same tune slowed down for bedtime
  museum: { bpm: 92, root: 62, scale: MAJOR, chords: [0, 3, 5, 4], lead: 'triangle', arp: 'sine', drums: 0, seed: 227, busy: 0.35, volume: 0.8 },
  sleepover: { bpm: 60, root: 57, scale: MAJOR, chords: [0, 3, 5, 4], lead: 'sine', arp: 'sine', drums: 0, seed: 227, busy: 0.2, volume: 0.65 },
  // A glockenspiel, very quiet, for choosing what to do
  classroom: { bpm: 85, root: 60, scale: MAJOR, chords: [0, 5, 3, 4], lead: 'sine', arp: 'sine', drums: 0, seed: 251, busy: 0.3, volume: 0.45, tone: 'glock' },
  demo: { bpm: 96, root: 60, scale: MAJOR, chords: [0, 3, 4, 0], lead: 'triangle', arp: 'sine', drums: 1, seed: 5, busy: 0.4, volume: 1 },
};

export interface Note { step: number; note: number; len: number; part: 'bass' | 'arp' | 'lead' | 'kick' | 'hat' }

function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const degree = (m: Mood, d: number) => m.root + m.scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);

/** The whole 8-bar loop as notes on a 16th-note grid (128 steps). */
export function compose(id: MoodId): Note[] {
  const m = MOODS[id];
  const r = rng(m.seed);
  const out: Note[] = [];
  // Two 4-bar melodies, A then B, each over the same chords
  const phrases: number[][] = [];
  for (let p = 0; p < 2; p++) {
    let pos = 7 + Math.floor(r() * 3);
    const mel: number[] = [];
    for (let i = 0; i < 32; i++) {
      const bar = Math.floor(i / 8), beatStart = i % 8 === 0;
      const rest = !beatStart && r() > m.busy + 0.25;
      if (rest || (i % 8 === 7 && bar === 3)) { mel.push(-1); continue; }
      const chord = m.chords[bar];
      if (beatStart || r() < 0.5) {
        // Land on a chord note near where the tune is
        const tones = [chord, chord + 2, chord + 4, chord + 7, chord + 9].map((d) => d + 7);
        pos = tones.reduce((a, b) => (Math.abs(b - pos) < Math.abs(a - pos) ? b : a));
      } else pos += r() < 0.5 ? 1 : -1;
      pos = Math.max(5, Math.min(15, pos));
      mel.push(pos);
    }
    phrases.push(mel);
  }
  for (let bar = 0; bar < 8; bar++) {
    const chord = m.chords[bar % 4];
    const s0 = bar * 16;
    // Bass: root on beats 1 and 3, fifth on beat 3 every other bar
    out.push({ step: s0, note: degree(m, chord) - 12, len: 6, part: 'bass' });
    out.push({ step: s0 + 8, note: degree(m, chord + (bar % 2 ? 4 : 0)) - 12, len: 6, part: 'bass' });
    // Arpeggio up the chord in 8ths
    for (let i = 0; i < 8; i++) out.push({ step: s0 + i * 2, note: degree(m, chord + [0, 2, 4, 7][i % 4]) + 12, len: 2, part: 'arp' });
    // Melody (A for bars 1-4, B for 5-8, with the last bar of B resolving home)
    const mel = phrases[bar < 4 ? 0 : 1];
    for (let i = 0; i < 8; i++) {
      let d = mel[(bar % 4) * 8 + i];
      if (bar === 7 && i === 0) d = 7;
      if (bar === 7 && i > 0) d = -1;
      if (d < 0) continue;
      let len = 2;
      while (i + len / 2 < 8 && mel[(bar % 4) * 8 + i + len / 2] === -1 && len < 6) len += 2;
      out.push({ step: s0 + i * 2, note: degree(m, d), len, part: 'lead' });
    }
    if (m.drums >= 2) for (const b of [0, 8]) out.push({ step: s0 + b, note: 0, len: 1, part: 'kick' });
    if (m.drums >= 1) for (let i = 0; i < 8; i++) if (i % 2) out.push({ step: s0 + i * 2, note: 0, len: 1, part: 'hat' });
  }
  return out.sort((a, b) => a.step - b.step);
}

// ---------------------------------------------------------------- player

let current: MoodId | null = null;
let timer: number | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let song: Note[] = [];
let stepAt = 0;
let nextTime = 0;
let cursor = 0;

/** The tune dips while someone is speaking, so the words are easy to hear. */
const DIP = 0.3;
let ducked = false;
onSpeaking((on) => { ducked = on; });

export const musicOn = () => getSave().settings.music !== false;
export function setMusicOn(on: boolean): void {
  getSave().settings.music = on;
  commit();
  if (master) master.gain.value = on && !isMuted() ? 0.05 : 0;
}
export const currentMood = () => current;

/** The tune is on a kazoo, for as long as this level lasts (a Silly Switch did it). */
let kazoo = false;
export const setKazoo = (on: boolean): void => { kazoo = on; };

/** One note on a toy instrument. */
function toy(c: AudioContext, out: AudioNode, tone: Tone, f: number, t: number, dur: number, peak: number) {
  const g = c.createGain();
  g.connect(out);
  const osc = (type: OscillatorType, freq: number, level: number, end: number, to: AudioNode = g) => {
    const o = c.createOscillator(), a = c.createGain();
    o.type = type; o.frequency.value = freq;
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(level, t + 0.008); a.gain.exponentialRampToValueAtTime(0.001, t + end);
    o.connect(a).connect(to); o.start(t); o.stop(t + end + 0.02);
    return o;
  };
  if (tone === 'marimba') { osc('sine', f, peak, 0.34); osc('sine', f * 3.93, peak * 0.3, 0.07); return; }
  if (tone === 'glock') { osc('sine', f * 2, peak * 0.62, 0.9); osc('sine', f * 5.4, peak * 0.12, 0.25); return; }
  // Held notes, through a soft filter
  const soft = c.createBiquadFilter();
  soft.type = 'lowpass'; soft.frequency.value = tone === 'kazoo' ? 2400 : 900; soft.connect(g);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak * (tone === 'kazoo' ? 0.42 : 0.6), t + 0.03);
  g.gain.setValueAtTime(peak * (tone === 'kazoo' ? 0.42 : 0.6), t + Math.max(0.04, dur * 0.75)); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.04);
  const o = c.createOscillator();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(tone === 'kazoo' ? f * 0.95 : f / 2, t); if (tone === 'kazoo') o.frequency.linearRampToValueAtTime(f, t + 0.05);
  o.connect(soft); o.start(t); o.stop(t + dur + 0.06);
}

function voice(c: AudioContext, out: AudioNode, n: Note, t: number, spb: number, m: Mood) {
  const dur = n.len * spb;
  if (n.part === 'hat' || n.part === 'kick') {
    if (n.part === 'kick') {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(g).connect(out); o.start(t); o.stop(t + 0.2);
    } else if (noise) {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = noise; f.type = 'highpass'; f.frequency.value = 6000;
      g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + 0.06);
    }
    return;
  }
  const f = 440 * Math.pow(2, (n.note - 69) / 12), tone = kazoo && n.part === 'lead' ? 'kazoo' : m.tone;
  if (tone && (n.part === 'lead' || (n.part === 'arp' && tone === 'marimba'))) { toy(c, out, tone, f, t, dur, n.part === 'lead' ? 0.34 : 0.13); return; }
  const o = c.createOscillator(), g = c.createGain();
  o.type = n.part === 'bass' ? 'triangle' : n.part === 'arp' ? m.arp : m.lead;
  o.frequency.value = f;
  const peak = (n.part === 'bass' ? 0.55 : n.part === 'arp' ? 0.14 : 0.3) * (o.type === 'sawtooth' || o.type === 'square' ? 0.35 : 1);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + 0.012);
  g.gain.exponentialRampToValueAtTime(peak * 0.5, t + Math.min(dur, 0.2));
  g.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.95 + 0.06);
  o.connect(g).connect(out);
  o.start(t); o.stop(t + dur + 0.1);
}

function tick() {
  const c = audioContext();
  if (!c || !current || !master) return;
  const m = MOODS[current];
  const on = musicOn() && !isMuted() && c.state === 'running';
  master.gain.setTargetAtTime(on ? 0.05 * m.volume * (ducked ? DIP : 1) : 0, c.currentTime, 0.15);
  if (!on) { nextTime = c.currentTime + 0.1; return; }
  const spb = 60 / m.bpm / 4;
  if (nextTime < c.currentTime - 0.2) nextTime = c.currentTime + 0.05;
  while (nextTime < c.currentTime + 0.25) {
    while (cursor < song.length && song[cursor].step === stepAt) { voice(c, master, song[cursor], nextTime, spb, m); cursor++; }
    stepAt++;
    if (stepAt >= 128) { stepAt = 0; cursor = 0; }
    nextTime += spb;
  }
}

/** Change the background tune (null for silence). Same mood again carries on. */
export function setMusic(mood: MoodId | null): void {
  kazoo = false;
  if (mood === current) return;
  const c = audioContext();
  current = mood;
  if (!c) return;
  if (!noise) {
    noise = c.createBuffer(1, c.sampleRate * 0.1, c.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  // Fade the old tune out on its own gain, start the new one fresh
  if (master) { const old = master; old.gain.setTargetAtTime(0, c.currentTime, 0.2); setTimeout(() => old.disconnect(), 1200); }
  master = null;
  if (timer !== null) { clearInterval(timer); timer = null; }
  if (!mood) return;
  master = c.createGain();
  master.gain.value = 0;
  master.connect(c.destination);
  song = compose(mood);
  stepAt = 0; cursor = 0; nextTime = c.currentTime + 0.3;
  timer = window.setInterval(tick, 60);
  tick();
}
