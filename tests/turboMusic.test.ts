import { describe, expect, it } from 'vitest';
import { RACE_SONG, SONGS, chord, midi, score, sectionEvents, type SongId } from '../src/games/turbo/audio/songs';
import { TRACKS } from '../src/games/turbo/world/tracks';

const ids = Object.keys(SONGS) as SongId[];
const JINGLES: SongId[] = ['win', 'podium', 'finish', 'trophy', 'lastlap'];

describe('Turbo Town music', () => {
  it('reads note names and chord names', () => {
    expect(midi('C4')).toBe(60);
    expect(midi('A4')).toBe(69);
    expect(midi('F#5')).toBe(78);
    expect(midi('Bb3')).toBe(58);
    expect(chord('C').tones).toEqual([60, 64, 67]);
    expect(chord('Am').tones).toEqual([57, 60, 64]);
    expect(chord('G7').tones).toEqual([55, 59, 62, 65]);
    expect(chord('Fmaj7').tones).toEqual([65, 69, 72, 76]);
    expect(chord('F#m').tones).toEqual([66, 69, 73]);
    expect(() => chord('H')).toThrow();
  });

  it('has every bar of every song add up, and songs loop past their intro', () => {
    for (const id of ids) {
      const s = score(id);
      expect(s.events.length, id).toBeGreaterThan(10);
      if (JINGLES.includes(id)) expect(s.loopStep, id).toBeNull();
      else { expect(s.loopStep, id).toBeGreaterThan(0); expect(s.steps - s.loopStep!, id).toBeGreaterThanOrEqual(16 * 16); }
    }
  });

  it('keeps the songs long enough not to get boring and the jingles short', () => {
    for (const id of ids) {
      const secs = (score(id).steps * 15) / SONGS[id].bpm;
      if (JINGLES.includes(id)) expect(secs, id).toBeLessThan(10);
      else expect(secs, id).toBeGreaterThan(40);
    }
  });

  it('has a song for every circuit', () => {
    for (const t of TRACKS) expect(RACE_SONG[t.theme], t.id).toBeDefined();
  });

  it('keeps tunes in a bright, comfortable range', () => {
    for (const id of ids) for (const e of score(id).events.filter((x) => x.part === 'tune')) {
      expect(e.note, `${id} ${e.step}`).toBeGreaterThanOrEqual(midi('E4'));
      expect(e.note, `${id} ${e.step}`).toBeLessThanOrEqual(midi('C7'));
    }
  });

  it('never holds a tune note a semitone above the chord root on the beat (a sour clash)', () => {
    for (const id of ids) for (const sec of Object.values(SONGS[id].sections)) {
      for (const e of sectionEvents(sec)) {
        if (e.part !== 'tune' || e.step % 4 !== 0 || e.len < 2) continue;
        const names = sec.chords[Math.floor(e.step / 16)].split(' ');
        const c = chord(names.length > 1 && e.step % 16 >= 8 ? names[1] : names[0]);
        expect((e.note - c.root + 120) % 12, `${id} step ${e.step}`).not.toBe(1);
      }
    }
  });

  it('refuses a bar that does not add up', () => {
    expect(() => sectionEvents({ bars: 1, chords: ['C'], lead: { inst: 'lead', notes: 'C5/4 D5/4' } })).toThrow(/8 steps/);
    expect(() => sectionEvents({ bars: 2, chords: ['C'] })).toThrow(/chords/);
  });
});
