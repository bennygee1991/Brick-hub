// @vitest-environment jsdom
/** The classroom's own sounds: they play, they stop when muted, and the tune is quiet and stops with the room. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let notes: { f: number; stop: number }[] = [];
class FakeAudio {
  state = 'running'; currentTime = 0; sampleRate = 100; destination = {};
  resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); }
  private param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime(v: number) { if (!(v > 0)) throw new Error('a slide must end above zero'); }, setTargetAtTime() {} });
  createOscillator() { const n = { f: 0, stop: 0 }; notes.push(n); const o: any = { type: '', frequency: { ...this.param(), setValueAtTime: (f: number) => { n.f = f; } }, connect: (x: any) => x, start() {}, stop: (t: number) => { n.stop = t; } }; return o; }
  createGain() { return { gain: this.param(), connect: (x: any) => x, disconnect() {} }; }
  createBiquadFilter() { return { type: '', frequency: this.param(), connect: (x: any) => x }; }
  createBuffer() { return { getChannelData: () => new Float32Array(10) }; }
  createBufferSource() { return { connect: (x: any) => x, start() {}, stop() {} }; }
}
let audio: typeof import('../src/core/audio'), music: typeof import('../src/core/music');
beforeEach(async () => {
  vi.resetModules(); notes = []; vi.stubGlobal('AudioContext', FakeAudio);
  const st = await import('../src/core/state'); localStorage.clear(); st.initState(null);
  audio = await import('../src/core/audio'); music = await import('../src/core/music');
});
afterEach(() => { music.setMusic(null); vi.unstubAllGlobals(); });

const NEW = ['printer', 'peel', 'slap', 'page', 'wheek', 'munch', 'streak', 'wobble'] as const;
describe('classroom sounds', () => {
  it('each one plays, is over inside a second and a half, and is silent when muted', () => {
    for (const n of NEW) { notes = []; audio.sfx(n); expect(notes.length, n).toBeGreaterThan(0); expect(Math.max(...notes.map((x) => x.stop)), n).toBeLessThan(1.5); }
    audio.setMuted(true); notes = [];
    for (const n of NEW) audio.sfx(n);
    expect(notes).toEqual([]);
    audio.setMuted(false);
  });
  it('five right in a row climb', async () => {
    const { STREAK_NOTES } = await import('../src/homework/round');
    const f = STREAK_NOTES.map((n) => { notes = []; audio.sfx('streak', n); return notes[0].f; });
    expect(f).toHaveLength(5); expect([...f].sort((a, b) => a - b)).toEqual(f);
  });
  it('the tune is the quietest of all, with no drums', () => {
    const m = music.MOODS;
    expect(m.classroom.bpm).toBe(85); expect(m.classroom.drums).toBe(0);
    expect(Math.min(...Object.values(m).map((x) => x.volume))).toBe(m.classroom.volume);
    expect(music.compose('classroom').some((n) => n.part === 'lead')).toBe(true);
  });
});
