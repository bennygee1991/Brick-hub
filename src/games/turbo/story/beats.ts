/**
 * Cup Week, told in little cards: each beat has a time to be told (from the
 * wallet) and a line or two. Town beats come one at a time when you drive into
 * town; grid beats are called out over the start lights of a cup. Nothing waits
 * for the story: every card closes with one tap. No Three.js.
 */
import { STORY_BEATS, allChases, cupById, type Wallet } from '../economy/rules';
import type { CastId } from './cast';

export interface Line { who: CastId; text: string }
export interface Beat {
  id: string;
  /** Told in town once this is true... */
  when?(w: Wallet): boolean;
  /** ...or on the grid of this cup. */
  grid?: string;
  lines: Line[];
  /** What the last card offers to do. */
  then?: { chase: number } | 'party';
}

export const BEATS: Beat[] = [
  { id: 'welcome', when: (w) => !!w.starter, lines: [{ who: 'hattie', text: "Welcome to Turbo Town! It's Cup Week!" }] },
  { id: 'doughnuts', when: (w) => w.races > 0, then: { chase: 1 }, lines: [
    { who: 'dot', text: 'Oh no! My doughnuts have gone!' },
    { who: 'hattie', text: 'The Sticky Paws again! Can you help?' }] },
  { id: 'meet_zebra', grid: 'sunshine', lines: [{ who: 'zebra', text: 'Look at me! This is my winning pose!' }] },
  { id: 'zebra_beaten', when: (w) => !!w.cups?.sunshine, lines: [{ who: 'zebra', text: "Next time I'll do my best pose even faster!" }] },
  { id: 'meet_rhino', grid: 'wild', lines: [{ who: 'rhino', text: 'Hoo-hoo! I love mud. Do you love mud?' }] },
  { id: 'rhino_beaten', when: (w) => !!w.cups?.wild, then: { chase: 2 }, lines: [
    { who: 'rhino', text: 'Hoo-hoo! That was muddy good fun!' },
    { who: 'hattie', text: 'The Sticky Paws are back, and so is their van! Can you catch them?' }] },
  { id: 'meet_toad', grid: 'bigcity', lines: [{ who: 'toad', text: 'I talk... very... slowly. I drive... very... fast.' }] },
  { id: 'toad_beaten', when: (w) => !!w.cups?.bigcity, then: { chase: 3 }, lines: [
    { who: 'toad', text: 'Well... driven... my... friend.' },
    { who: 'hattie', text: 'Now the Sticky Paws have two vans! One last chase?' }] },
  { id: 'crew', when: allChases, lines: [
    { who: 'nibbles', text: "We're sorry we took all the doughnuts." },
    { who: 'crumb', text: 'We want to help now. We are very good at wheels!' },
    { who: 'sprinkles', text: 'Can we be your pit crew? Hooray!' }] },
  { id: 'champions', grid: 'star', lines: [{ who: 'zebra', text: "All three of us, all at once! It's the Champions' Race!" }] },
  { id: 'finale', when: (w) => !!w.cups?.star, then: 'party', lines: [
    { who: 'hattie', text: "You won the Champions' Race! Everyone, to the square!" },
    { who: 'nanny', text: 'Maaa! This bunting is delicious.' }] },
];

const seen = (w: Wallet, id: string) => !!w.story?.includes(id);
/** The next story card to tell in town, if there is one. */
export const townBeat = (w: Wallet): Beat | null => BEATS.find((b) => b.when && !seen(w, b.id) && b.when(w)) ?? null;
/** What the champion of this cup calls out on the start line, the first time. */
export const gridBeat = (w: Wallet, cup: string): Beat | null => BEATS.find((b) => b.grid === cup && !!cupById(cup) && !seen(w, b.id)) ?? null;
/** Are the Sticky Paws your pit crew now? */
export const crewed = (w: Wallet) => allChases(w);
/** (The order here and the list the home server checks must be the same.) */
export const inOrder = BEATS.every((b, i) => STORY_BEATS[i] === b.id);
