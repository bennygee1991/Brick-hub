/**
 * Turbo Town's own music: original songs written note by note for the game.
 *
 * How a song is written down:
 *  - A bar is 16 steps (sixteenth notes).
 *  - Chords: one name per bar ("F", "Dm7", "C7"), or two in a bar split at
 *    the half ("Gm7 C7").
 *  - Tunes: "A4/2 C5/2 F5/4 ./4", a note and how many steps it lasts; "." is a rest.
 *  - Bass: steps from the chord: R root, 3 third, 5 fifth, 6 sixth, 7 seventh,
 *    8 octave, 2 ninth (an octave down), L the fifth below, "." a rest.
 *  - Arps: the same chord steps, played round and round every `rate` steps.
 *  - Drums: one letter per step, x for a hit, "." for nothing, repeated every bar.
 *
 * Pure data and a parser: no sound here (see player.ts), so it can be tested.
 */

export type Inst = 'lead' | 'whistle' | 'bell' | 'marimba' | 'brass' | 'pluck' | 'stab' | 'pad' | 'arp';
export type DrumPart = 'kick' | 'snare' | 'hat' | 'ohat' | 'clap' | 'shaker';

export interface Section {
  bars: number;
  chords: string[];
  lead?: { inst: Inst; notes: string; vol?: number };
  /** A second tune on top, answering the first. */
  echo?: { inst: Inst; notes: string; vol?: number };
  bass?: { inst: Inst; pattern: string };
  arp?: { inst: Inst; seq: string; rate: number; octave?: number; vol?: number };
  stab?: { inst: Inst; pattern: string; vol?: number };
  pad?: boolean;
  drums?: Partial<Record<DrumPart, string>>;
}

export interface Song {
  name: string;
  bpm: number;
  /** How late the off-beat eighths land, 0 straight to 0.33 bouncy. */
  swing: number;
  sections: Record<string, Section>;
  /** Sections in order; the song loops back to `loopFrom` (a jingle plays once). */
  order: string[];
  loopFrom?: number;
  volume: number;
}

const BEAT4 = 'x...x...x...x...';
const BACK = '....x.......x...';
const EIGHTHS = 'x.x.x.x.x.x.x.x.';
const OFFS = '..x...x...x...x.';

// ---------------------------------------------------------------- the songs

export const SONGS = {
  /** Driving round town: a sunny, funky stroll with a whistle tune. */
  cruise: {
    name: 'Turbo Town Cruise', bpm: 112, swing: 0.14, volume: 0.9,
    sections: {
      intro: { bars: 2, chords: ['F', 'C7'], bass: { inst: 'pluck', pattern: 'R/3 R/1 ./2 8/2 ./2 5/2 3/2 L/2' }, stab: { inst: 'stab', pattern: '..x...x...x...x.' }, drums: { kick: 'x.....x.x.......', hat: EIGHTHS } },
      A: {
        bars: 8, chords: ['F', 'Dm7', 'Bb', 'C7', 'F', 'Dm7', 'Gm7 C7', 'F'],
        lead: { inst: 'whistle', notes: `
          ./2 A4/2 C5/2 F5/4 E5/2 D5/2 C5/2 |
          D5/3 C5/1 A4/4 ./4 F4/2 G4/2 |
          A4/2 Bb4/2 D5/2 F5/2 G5/4 F5/2 D5/2 |
          E5/6 ./2 C5/2 D5/2 E5/2 G5/2 |
          A5/4 G5/2 F5/2 E5/2 F5/2 ./2 C5/2 |
          D5/2 F5/2 A5/4 G5/2 F5/2 D5/4 |
          Bb4/2 D5/2 F5/4 E5/2 G5/2 Bb5/4 |
          A5/8 ./4 C5/2 C5/2` },
        bass: { inst: 'pluck', pattern: 'R/3 R/1 ./2 8/2 ./2 5/2 3/2 L/2' },
        stab: { inst: 'stab', pattern: '..x...x...x...x.' },
        drums: { kick: 'x.....x.x.......', snare: BACK, hat: EIGHTHS },
      },
      B: {
        bars: 8, chords: ['Bb', 'C', 'Am', 'Dm', 'Bb', 'C', 'Bb C', 'F'],
        lead: { inst: 'whistle', notes: `
          D5/2 ./2 D5/2 F5/2 ./2 D5/2 C5/2 Bb4/2 |
          C5/4 ./4 E5/2 G5/2 E5/2 C5/2 |
          A4/2 ./2 C5/2 E5/2 ./2 A5/2 G5/2 E5/2 |
          F5/6 E5/2 D5/4 ./4 |
          D5/2 F5/2 Bb5/4 A5/2 G5/2 F5/4 |
          E5/2 G5/2 C6/4 Bb5/2 G5/2 E5/4 |
          D5/2 F5/2 A5/4 G5/2 E5/2 C5/4 |
          F5/4 ./2 C5/2 F5/2 ./6` },
        bass: { inst: 'pluck', pattern: 'R/3 R/1 ./2 8/2 ./2 5/2 3/2 L/2' },
        arp: { inst: 'bell', seq: '8 5 3 5', rate: 4, vol: 0.6 },
        drums: { kick: 'x.....x.x.......', snare: BACK, clap: '............x...', hat: EIGHTHS, ohat: '..............x.' },
      },
    },
    order: ['intro', 'A', 'B', 'A'], loopFrom: 1,
  },

  /** The main race song: bright, quick and catchy, for the sunny circuits. */
  greenlight: {
    name: 'Green Light Go!', bpm: 148, swing: 0, volume: 0.85,
    sections: {
      intro: { bars: 2, chords: ['D', 'A'], bass: { inst: 'pluck', pattern: 'R/2 R/2 R/2 R/2 R/2 R/2 5/2 8/2' }, arp: { inst: 'arp', seq: '1 5 8 5', rate: 1, vol: 0.5 }, drums: { kick: BEAT4, hat: EIGHTHS } },
      A: {
        bars: 8, chords: ['D', 'A', 'Bm', 'G', 'D', 'A', 'G', 'A'],
        lead: { inst: 'lead', notes: `
          F#5/2 F#5/2 E5/2 F#5/2 ./2 A5/4 F#5/2 |
          E5/2 E5/2 C#5/2 E5/2 ./2 A4/4 ./2 |
          D5/2 D5/2 C#5/2 D5/2 ./2 F#5/2 E5/2 D5/2 |
          B4/4 D5/4 G5/4 F#5/2 E5/2 |
          F#5/2 F#5/2 E5/2 F#5/2 ./2 A5/2 B5/2 A5/2 |
          C#6/4 B5/2 A5/2 ./2 E5/2 F#5/2 G5/2 |
          A5/2 G5/2 F#5/2 E5/2 D5/2 B4/2 D5/2 E5/2 |
          E5/8 ./4 A4/2 C#5/2` },
        bass: { inst: 'pluck', pattern: 'R/2 R/2 R/2 R/2 R/2 R/2 5/2 8/2' },
        arp: { inst: 'arp', seq: '1 5 8 5', rate: 1, vol: 0.7 },
        drums: { kick: 'x.......x.x.....', snare: BACK, hat: EIGHTHS },
      },
      B: {
        bars: 8, chords: ['G', 'A', 'F#m', 'Bm', 'G', 'A', 'D', 'D'],
        lead: { inst: 'lead', notes: `
          D6/4 B5/4 G5/2 A5/2 B5/4 |
          C#6/4 A5/4 E5/2 F#5/2 A5/4 |
          A5/2 F#5/2 C#5/2 F#5/2 A5/2 C#6/2 B5/2 A5/2 |
          B5/6 A5/2 F#5/4 D5/4 |
          D6/4 B5/4 G5/2 A5/2 B5/4 |
          C#6/4 E6/4 C#6/2 B5/2 A5/4 |
          D6/8 A5/4 F#5/4 |
          D5/2 F#5/2 A5/2 D6/2 ./8` },
        echo: { inst: 'bell', notes: `./16 | ./16 | ./16 | ./8 D6/2 E6/2 F#6/4 | ./16 | ./16 | ./16 | ./8 A5/2 D6/2 F#6/2 A6/2`, vol: 0.5 },
        bass: { inst: 'pluck', pattern: 'R/2 R/2 8/2 R/2 R/2 R/2 5/2 8/2' },
        pad: true,
        drums: { kick: BEAT4, snare: BACK, clap: BACK, hat: EIGHTHS, ohat: OFFS },
      },
      C: {
        bars: 4, chords: ['Bm', 'G', 'D', 'A'],
        lead: { inst: 'marimba', notes: `
          F#5/4 ./2 D5/2 F#5/4 B5/4 |
          G5/4 ./2 D5/2 G5/4 B5/4 |
          A5/4 ./2 F#5/2 A5/4 D6/4 |
          C#6/2 B5/2 A5/2 G5/2 F#5/2 E5/2 C#5/2 A4/2` },
        bass: { inst: 'pluck', pattern: 'R/4 ./2 R/2 5/4 8/4' },
        pad: true,
        drums: { kick: 'x.......x.......', snare: '............x.x.', hat: OFFS },
      },
    },
    order: ['intro', 'A', 'B', 'C', 'B'], loopFrom: 1,
  },

  /** Sand, palm trees and jungle vines: a bouncy shuffle with a marimba. */
  boogie: {
    name: 'Dune Buggy Boogie', bpm: 126, swing: 0.22, volume: 0.9,
    sections: {
      intro: { bars: 2, chords: ['E', 'F'], bass: { inst: 'pluck', pattern: 'R/2 3/2 5/2 6/2 8/2 6/2 5/2 3/2' }, drums: { kick: 'x.....x.x.......', shaker: 'xxxxxxxxxxxxxxxx' } },
      A: {
        bars: 8, chords: ['E', 'F', 'G', 'F', 'E', 'F', 'Dm', 'E'],
        lead: { inst: 'marimba', notes: `
          E5/2 F5/2 G#5/2 ./2 B5/2 A5/2 G#5/2 F5/2 |
          A5/4 G#5/1 A5/1 C6/2 A5/4 ./4 |
          B5/2 D6/2 B5/2 G5/2 ./2 F5/2 G5/2 B5/2 |
          A5/2 G#5/2 A5/2 B5/2 C6/4 ./4 |
          E6/4 D6/2 C6/2 B5/2 A5/2 G#5/4 |
          A5/2 C6/2 A5/2 F5/2 ./4 E5/4 |
          F5/2 A5/2 D6/4 C6/2 B5/2 A5/4 |
          G#5/8 ./4 E5/2 F5/2` },
        bass: { inst: 'pluck', pattern: 'R/2 3/2 5/2 6/2 8/2 6/2 5/2 3/2' },
        drums: { kick: 'x.....x.x.......', snare: '....x.......x..x', shaker: 'xxxxxxxxxxxxxxxx' },
      },
      B: {
        bars: 8, chords: ['Am', 'G', 'F', 'E', 'Am', 'G', 'F', 'E'],
        lead: { inst: 'whistle', notes: `
          C6/2 B5/2 A5/4 E5/4 A5/4 |
          B5/2 A5/2 G5/4 D5/4 G5/4 |
          A5/2 G5/2 F5/4 C5/4 F5/4 |
          G#5/4 B5/4 E6/8 |
          C6/2 B5/2 A5/2 B5/2 C6/2 D6/2 E6/4 |
          D6/2 C6/2 B5/2 C6/2 D6/4 G5/4 |
          C6/2 B5/2 A5/2 G#5/2 A5/4 F5/4 |
          E5/2 G#5/2 B5/2 E6/2 ./8` },
        bass: { inst: 'pluck', pattern: 'R/2 3/2 5/2 6/2 8/2 6/2 5/2 3/2' },
        stab: { inst: 'stab', pattern: '..x...x...x...x.', vol: 0.7 },
        drums: { kick: 'x.....x.x.......', snare: BACK, clap: '............x...', shaker: 'xxxxxxxxxxxxxxxx', ohat: '......x.......x.' },
      },
    },
    order: ['intro', 'A', 'B', 'A', 'B'], loopFrom: 1,
  },

  /** Snowy hills: sparkly glass bells over a skipping beat. */
  snowflake: {
    name: 'Snowflake Sprint', bpm: 136, swing: 0, volume: 0.85,
    sections: {
      intro: { bars: 2, chords: ['G', 'C'], arp: { inst: 'bell', seq: '1 5 8 10', rate: 2, octave: 1, vol: 0.5 }, drums: { hat: OFFS } },
      A: {
        bars: 8, chords: ['G', 'C', 'Em', 'D', 'G', 'C', 'Am D', 'G'],
        lead: { inst: 'bell', notes: `
          B5/2 D6/2 G6/4 F#6/2 D6/2 B5/4 |
          C6/2 E6/2 G6/4 F#6/2 E6/2 C6/4 |
          B5/2 G5/2 E5/4 F#5/2 G5/2 B5/4 |
          A5/6 ./2 F#5/2 A5/2 D6/4 |
          B5/2 D6/2 G6/4 A6/2 G6/2 D6/4 |
          E6/4 F#6/2 G6/2 E6/4 C6/4 |
          C6/2 B5/2 A5/4 D6/2 C6/2 A5/4 |
          G5/8 ./8` },
        bass: { inst: 'pluck', pattern: 'R/2 ./2 5/2 ./2 8/2 ./2 5/2 R/2' },
        pad: true,
        drums: { kick: BEAT4, snare: BACK, hat: OFFS },
      },
      B: {
        bars: 8, chords: ['Em', 'C', 'G', 'D', 'Em', 'C', 'G', 'D'],
        lead: { inst: 'whistle', notes: `
          E6/2 ./2 E6/2 D6/2 B5/4 G5/4 |
          G5/2 ./2 G5/2 A5/2 C6/4 E6/4 |
          D6/2 ./2 D6/2 B5/2 G5/4 B5/4 |
          A5/8 F#5/4 ./4 |
          E6/2 F#6/2 G6/4 E6/4 B5/4 |
          C6/2 D6/2 E6/4 G6/4 E6/4 |
          D6/4 B5/4 G5/4 B5/4 |
          A5/2 B5/2 C6/2 D6/2 F#6/8` },
        bass: { inst: 'pluck', pattern: 'R/2 ./2 5/2 ./2 8/2 ./2 5/2 R/2' },
        arp: { inst: 'bell', seq: '8 5 10 5', rate: 2, vol: 0.35 },
        drums: { kick: BEAT4, snare: BACK, clap: BACK, hat: EIGHTHS },
      },
    },
    order: ['intro', 'A', 'B', 'A', 'B'], loopFrom: 1,
  },

  /** City lights and glowing volcanoes: a shiny night-time synth groove. */
  neon: {
    name: 'Neon Night Drive', bpm: 120, swing: 0, volume: 0.85,
    sections: {
      intro: { bars: 2, chords: ['Am', 'F'], bass: { inst: 'pluck', pattern: 'R/2 8/2 R/2 8/2 R/2 8/2 R/2 8/2' }, arp: { inst: 'arp', seq: '1 3 5 8', rate: 1, vol: 0.5 } },
      A: {
        bars: 8, chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G'],
        lead: { inst: 'lead', notes: `
          E5/4 A5/4 C6/2 B5/2 A5/4 |
          C6/4 A5/2 F5/2 ./4 G5/2 A5/2 |
          G5/4 E5/2 C5/2 E5/2 G5/2 C6/4 |
          B5/6 A5/2 G5/4 D5/4 |
          E5/2 A5/2 C6/2 E6/2 D6/4 C6/4 |
          C6/2 A5/2 F5/4 A5/2 C6/2 F6/4 |
          E6/4 D6/2 C6/2 G5/4 E5/4 |
          D5/2 G5/2 B5/2 D6/2 ./8` },
        bass: { inst: 'pluck', pattern: 'R/2 8/2 R/2 8/2 R/2 8/2 R/2 8/2' },
        arp: { inst: 'arp', seq: '1 3 5 8', rate: 1, vol: 0.6 },
        drums: { kick: BEAT4, clap: BACK, hat: OFFS },
      },
      B: {
        bars: 8, chords: ['Dm', 'Am', 'F', 'E', 'Dm', 'Am', 'F', 'E'],
        lead: { inst: 'brass', notes: `
          F5/4 A5/4 D6/4 C6/2 A5/2 |
          C6/4 E6/4 A5/8 |
          A5/2 C6/2 F6/4 E6/2 D6/2 C6/4 |
          B5/4 G#5/4 E5/4 G#5/4 |
          D6/2 E6/2 F6/4 E6/2 D6/2 A5/4 |
          C6/2 B5/2 A5/4 E5/4 A5/4 |
          F5/2 A5/2 C6/2 F6/2 E6/4 C6/4 |
          B5/8 G#5/4 E5/4` },
        bass: { inst: 'pluck', pattern: 'R/2 8/2 R/2 8/2 R/2 8/2 R/2 8/2' },
        pad: true,
        drums: { kick: BEAT4, snare: BACK, clap: BACK, hat: EIGHTHS, ohat: OFFS },
      },
    },
    order: ['intro', 'A', 'B', 'A', 'B'], loopFrom: 1,
  },

  /** Racing through the stars: floaty, twinkly and a little bit magic. */
  starlight: {
    name: 'Starlight Ribbon', bpm: 116, swing: 0, volume: 0.9,
    sections: {
      intro: { bars: 2, chords: ['F', 'G'], pad: true, arp: { inst: 'bell', seq: '1 5 8 10', rate: 1, octave: 1, vol: 0.45 } },
      A: {
        bars: 8, chords: ['F', 'G', 'Em7', 'Am', 'F', 'G', 'Em7', 'Am'],
        lead: { inst: 'whistle', notes: `
          C6/4 A5/2 F5/2 G5/4 A5/4 |
          B5/4 D6/4 G6/4 E6/2 D6/2 |
          E6/4 D6/2 B5/2 G5/4 B5/4 |
          C6/6 B5/2 A5/4 E5/4 |
          F6/4 E6/2 C6/2 A5/4 C6/4 |
          D6/2 E6/2 B5/4 G5/4 B5/4 |
          G6/4 E6/4 D6/4 B5/4 |
          A5/8 ./8` },
        bass: { inst: 'pluck', pattern: 'R/6 5/2 8/4 5/4' },
        arp: { inst: 'bell', seq: '1 5 8 10', rate: 1, octave: 1, vol: 0.3 },
        pad: true,
        drums: { kick: 'x.......x.......', snare: BACK, hat: EIGHTHS },
      },
      B: {
        bars: 8, chords: ['Dm', 'G', 'C', 'F', 'Dm', 'G', 'Em', 'Am'],
        lead: { inst: 'bell', notes: `
          A5/2 D6/2 F6/4 E6/2 D6/2 A5/4 |
          B5/2 D6/2 G6/4 F6/2 E6/2 D6/4 |
          E6/4 G6/4 C6/8 |
          A5/2 C6/2 F6/4 E6/4 C6/4 |
          F6/2 E6/2 D6/4 A5/4 F5/4 |
          G5/2 B5/2 D6/4 G6/8 |
          G6/4 E6/2 B5/2 D6/4 B5/4 |
          C6/2 B5/2 A5/2 E5/2 A5/8` },
        bass: { inst: 'pluck', pattern: 'R/6 5/2 8/4 5/4' },
        pad: true,
        drums: { kick: BEAT4, snare: BACK, hat: EIGHTHS, ohat: OFFS },
      },
    },
    order: ['intro', 'A', 'B', 'A', 'B'], loopFrom: 1,
  },

  // ---- jingles (played once)

  /** First place! */
  win: {
    name: 'Victory Lap', bpm: 150, swing: 0, volume: 1,
    sections: { a: {
      bars: 2, chords: ['C', 'C'],
      lead: { inst: 'brass', notes: 'C5/2 E5/2 G5/2 C6/4 G5/2 C6/2 E6/2 | G6/12 ./4' },
      echo: { inst: 'bell', notes: './8 C6/2 E6/2 G6/4 | C7/8 ./8', vol: 0.6 },
      bass: { inst: 'pluck', pattern: 'R/4 R/4 5/4 8/4' },
      drums: { snare: 'xxxxxxxxxxxxxxxx', kick: 'x...............' },
    } },
    order: ['a'],
  },
  /** Second or third. */
  podium: {
    name: 'On the Podium', bpm: 140, swing: 0, volume: 1,
    sections: { a: {
      bars: 2, chords: ['F', 'C F'],
      lead: { inst: 'brass', notes: 'A4/2 C5/2 F5/4 E5/2 F5/2 A5/4 | G5/4 A5/4 F5/8' },
      bass: { inst: 'pluck', pattern: 'R/4 5/4 R/4 5/4' },
      drums: { kick: 'x.......x.......', snare: '....x.......x...' },
    } },
    order: ['a'],
  },
  /** Finished, well done. */
  finish: {
    name: 'Well Driven', bpm: 132, swing: 0.1, volume: 1,
    sections: { a: {
      bars: 2, chords: ['G', 'G'],
      lead: { inst: 'marimba', notes: 'G4/2 B4/2 D5/4 C5/2 B4/2 A4/4 | B4/4 D5/4 G5/8' },
      bass: { inst: 'pluck', pattern: 'R/4 5/4 R/4 5/4' },
      drums: { kick: 'x.......x.......', hat: EIGHTHS },
    } },
    order: ['a'],
  },
  /** A cup won: a big brassy fanfare. */
  trophy: {
    name: 'Trophy Time', bpm: 128, swing: 0, volume: 1,
    sections: { a: {
      bars: 4, chords: ['Bb', 'Eb F', 'Bb Gm', 'Bb'],
      lead: { inst: 'brass', notes: 'Bb4/2 D5/2 F5/2 Bb5/6 A5/2 Bb5/2 | C6/4 Bb5/2 G5/2 F5/4 A5/4 | Bb5/2 F5/2 D5/2 F5/2 Bb5/4 D6/4 | F6/16' },
      echo: { inst: 'bell', notes: './16 | ./16 | ./16 | Bb6/4 F6/4 D6/4 Bb5/4', vol: 0.5 },
      bass: { inst: 'pluck', pattern: 'R/4 5/4 R/4 5/4' },
      pad: true,
      drums: { kick: 'x...x...x...x...', snare: '....x.......xxxx' },
    } },
    order: ['a'],
  },
  /** Last lap! A quick rising call before the music goes up a key. */
  lastlap: {
    name: 'Last Lap', bpm: 160, swing: 0, volume: 1,
    sections: { a: {
      bars: 1, chords: ['D'],
      lead: { inst: 'brass', notes: 'D5/2 F#5/2 A5/2 D6/2 F#6/2 A6/6', vol: 1.4 },
      drums: { snare: 'x.x.x.x.xxxx....' },
    } },
    order: ['a'],
  },
} satisfies Record<string, Song>;

export type SongId = keyof typeof SONGS;

/** Which race song plays on each kind of circuit (by track theme). */
export const RACE_SONG: Record<string, SongId> = {
  meadow: 'greenlight', harbour: 'greenlight', farm: 'greenlight', forest: 'boogie',
  desert: 'boogie', jungle: 'boogie', snow: 'snowflake', city: 'neon', volcano: 'neon', space: 'starlight',
};

// ---------------------------------------------------------------- reading the notation

const NOTE = /^([A-G])([#b]?)(-?\d)$/;
const PITCH: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** MIDI number of a note name like "F#5" (middle C is C4 = 60). */
export function midi(name: string): number {
  const m = NOTE.exec(name);
  if (!m) throw new Error(`Bad note ${name}`);
  return PITCH[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (Number(m[3]) + 1);
}

export interface Chord { root: number; third: number; fifth: number; seventh: number; tones: number[] }

/** A chord name ("Bb", "F#m", "Dm7", "C7", "Fmaj7", "Em7") as notes around middle C. */
export function chord(name: string): Chord {
  const m = /^([A-G])([#b]?)(m(?!aj))?(maj7|7)?$/.exec(name);
  if (!m) throw new Error(`Bad chord ${name}`);
  let root = PITCH[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  if (root > 6) root -= 12;
  root += 60;
  const minor = !!m[3];
  const third = minor ? 3 : 4, fifth = 7;
  const seventh = m[4] === 'maj7' ? 11 : 10;
  const tones = [0, third, fifth, ...(m[4] ? [seventh] : [])].map((t) => root + t);
  return { root, third, fifth, seventh, tones };
}

export type Part = 'tune' | 'bass' | 'arp' | 'stab' | 'pad' | 'drum';
export interface Ev { step: number; len: number; note: number; inst: Inst | DrumPart | 'chord'; vol: number; part: Part; notes?: number[] }

function tokens(s: string): { v: string; len: number }[] {
  return s.replace(/\|/g, ' ').trim().split(/\s+/).filter(Boolean).map((t) => {
    const [v, l] = t.split('/');
    const len = Number(l);
    if (!v || !Number.isInteger(len) || len <= 0) throw new Error(`Bad token ${t}`);
    return { v, len };
  });
}

const BASS: Record<string, (c: Chord) => number> = {
  R: (c) => c.root, 3: (c) => c.root + c.third, 5: (c) => c.root + c.fifth, 6: (c) => c.root + 9,
  7: (c) => c.root + c.seventh, 8: (c) => c.root + 12, 2: (c) => c.root + 2, 10: (c) => c.root + 12 + c.third, L: (c) => c.root - 5, 1: (c) => c.root,
};

/** Every note of one section, steps counted from the section's start. Throws if a bar doesn't add up. */
export function sectionEvents(sec: Section): Ev[] {
  const steps = sec.bars * 16;
  if (sec.chords.length !== sec.bars) throw new Error(`Expected ${sec.bars} chords, got ${sec.chords.length}`);
  const chordAt = (s: number): Chord => {
    const names = sec.chords[Math.floor(s / 16)].split(' ');
    return chord(names.length > 1 && s % 16 >= 8 ? names[1] : names[0]);
  };
  const out: Ev[] = [];
  const tune = (inst: Inst, notes: string, vol: number) => {
    let s = 0;
    for (const t of tokens(notes)) {
      if (t.v !== '.') out.push({ step: s, len: t.len, note: midi(t.v), inst, vol, part: 'tune' });
      s += t.len;
    }
    if (s !== steps) throw new Error(`Tune is ${s} steps, the section is ${steps}`);
  };
  if (sec.lead) tune(sec.lead.inst, sec.lead.notes, sec.lead.vol ?? 1);
  if (sec.echo) tune(sec.echo.inst, sec.echo.notes, sec.echo.vol ?? 1);
  if (sec.bass) {
    const bar = tokens(sec.bass.pattern);
    if (bar.reduce((a, t) => a + t.len, 0) !== 16) throw new Error('A bass bar must be 16 steps');
    for (let b = 0; b < sec.bars; b++) {
      let s = 0;
      for (const t of bar) {
        if (t.v !== '.') {
          const f = BASS[t.v]; if (!f) throw new Error(`Bad bass step ${t.v}`);
          out.push({ step: b * 16 + s, len: t.len, note: f(chordAt(b * 16 + s)) - 24, inst: sec.bass.inst, vol: 1, part: 'bass' });
        }
        s += t.len;
      }
    }
  }
  if (sec.arp) {
    const seq = sec.arp.seq.split(/\s+/);
    for (let s = 0, i = 0; s < steps; s += sec.arp.rate, i++) {
      const f = BASS[seq[i % seq.length]]; if (!f) throw new Error(`Bad arp step ${seq[i % seq.length]}`);
      out.push({ step: s, len: sec.arp.rate, note: f(chordAt(s)) + 12 * (sec.arp.octave ?? 0), inst: sec.arp.inst, vol: sec.arp.vol ?? 1, part: 'arp' });
    }
  }
  if (sec.stab) {
    if (sec.stab.pattern.length !== 16) throw new Error('A stab pattern must be 16 steps');
    for (let s = 0; s < steps; s++) if (sec.stab.pattern[s % 16] === 'x') {
      out.push({ step: s, len: 1, note: 0, inst: 'chord', notes: chordAt(s).tones, vol: sec.stab.vol ?? 1, part: 'stab' });
    }
  }
  if (sec.pad) {
    for (let s = 0; s < steps; s += 8) {
      const c = chordAt(s);
      if (s % 16 === 8 && sec.chords[Math.floor(s / 16)].split(' ').length < 2) continue;
      const len = sec.chords[Math.floor(s / 16)].split(' ').length > 1 ? 8 : 16;
      out.push({ step: s, len, note: 0, inst: 'pad', notes: c.tones, vol: 1, part: 'pad' });
    }
  }
  for (const [part, pat] of Object.entries(sec.drums ?? {}) as [DrumPart, string][]) {
    if (pat.length !== 16) throw new Error(`Drum pattern ${part} must be 16 steps`);
    for (let s = 0; s < steps; s++) if (pat[s % 16] === 'x') out.push({ step: s, len: 1, note: 0, inst: part, vol: 1, part: 'drum' });
  }
  return out;
}

export interface Score { events: Ev[]; steps: number; loopStep: number | null }

/** The whole song laid out in steps, with where it loops back to. */
export function score(id: SongId): Score {
  const song: Song = SONGS[id];
  const events: Ev[] = [];
  let at = 0, loopStep: number | null = null;
  song.order.forEach((name, i) => {
    if (song.loopFrom !== undefined && i === song.loopFrom) loopStep = at;
    const sec = song.sections[name];
    if (!sec) throw new Error(`No section ${name}`);
    for (const e of sectionEvents(sec)) events.push({ ...e, step: e.step + at });
    at += sec.bars * 16;
  });
  events.sort((a, b) => a.step - b.step);
  return { events, steps: at, loopStep };
}
