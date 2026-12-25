/**
 * Gran Galaxy's story jobs, as plain data, in chapters: one for each world.
 * Jobs open one after another; any finished job can be flown again for more stars.
 */
import { REGION_REP, type RegionKey, type StopId } from './economy/rules';

export type PlanetId = 'jellybean' | 'hootle' | 'fizz';
export type JobKind = 'deliver' | 'race' | 'tow' | 'magpie' | 'post' | 'nest';
export type ParcelKind = 'cake' | 'telescope' | 'penguin' | 'letter' | 'spoon' | 'acorns' | 'bell' | 'honey' | 'seedling';

export interface JobDef {
  id: string;
  n: number;
  /** Which chapter it belongs to. */
  chapter: number;
  kind: JobKind;
  title: string;
  /** Gran Galaxy's line when you take the job. */
  brief: string;
  /** Who you meet at the end. */
  thanks: string;
  /** Any landing place in the galaxy: the Star Lanes lead there. */
  from: StopId;
  to: StopId;
  /** Parcels: for 'post' jobs, one per planet in `drops`. */
  parcel?: ParcelKind;
  drops?: StopId[];
  /** Ring races: which planet the rings loop round. */
  course?: PlanetId;
  /** Magpies to bubble (magpie and nest jobs). */
  magpies?: number;
  /** Seconds for 3 stars and 2 stars. */
  par: [number, number];
}

export const JOBS: JobDef[] = [
  { id: 'cake', n: 1, chapter: 1, kind: 'deliver', title: 'A cake for tea', from: 'jellybean', to: 'hootle', parcel: 'cake', par: [40, 70],
    brief: "Your very first parcel, Captain! A cake for Hootle Moon's tea party. Follow the arrow!", thanks: 'Hoo-ray! Cake for tea at the post office. Thank you!' },
  { id: 'race_jelly', n: 2, chapter: 1, kind: 'race', title: 'Ring race: Jellybean', from: 'jellybean', to: 'jellybean', course: 'jellybean', par: [38, 55],
    brief: 'Zip and Zap want a race round Jellybean! Fly through every ring.', thanks: 'Wow, you are speedy! Race us again any time.' },
  { id: 'telescope', n: 3, chapter: 1, kind: 'deliver', title: 'A telescope', from: 'jellybean', to: 'fizz', parcel: 'telescope', par: [45, 80],
    brief: 'The whales on Fizz want to look at the stars. Take them this telescope!', thanks: 'Splendid! Now we can see the Sparkle System from the sea!' },
  { id: 'spoon', n: 4, chapter: 1, kind: 'magpie', title: 'Catch that Magpie!', from: 'jellybean', to: 'jellybean', parcel: 'spoon', magpies: 1, par: [40, 75],
    brief: "Oh no! Captain Glint snatched a shiny spoon! Press the bubble button to bubble him, then grab the parcel.", thanks: 'My spoon! Captain Glint just loves shiny things.' },
  { id: 'bus', n: 5, chapter: 1, kind: 'tow', title: 'Tow the space bus', from: 'jellybean', to: 'hootle', par: [55, 95],
    brief: 'The space bus has run out of fizz! Fly up to it to hook it, then tow it to Hootle Moon.', thanks: 'Ding ding! The bus passengers say thank you, Captain!' },
  { id: 'penguin', n: 6, chapter: 1, kind: 'deliver', title: 'A lost penguin', from: 'hootle', to: 'fizz', parcel: 'penguin', par: [45, 80],
    brief: 'The owls found a lost penguin! Pick it up on Hootle Moon and fly it home to Fizz.', thanks: 'Squeak! The penguin is home with its family. Hooray!' },
  { id: 'race_hootle', n: 7, chapter: 1, kind: 'race', title: 'Ring race: Hootle Moon', from: 'hootle', to: 'hootle', course: 'hootle', par: [36, 52],
    brief: 'Zip and Zap are waiting at Hootle Moon for a ring race!', thanks: 'Too fast! The owls were cheering for you.' },
  { id: 'post', n: 8, chapter: 1, kind: 'post', title: 'The post round', from: 'jellybean', to: 'jellybean', parcel: 'letter', drops: ['hootle', 'fizz'], par: [80, 130],
    brief: 'Two letters today: one for Hootle Moon and one for Fizz. A bigger cargo bay carries both at once!', thanks: 'All the post is delivered. What a captain!' },
  { id: 'acorns', n: 9, chapter: 1, kind: 'magpie', title: 'Two Magpies!', from: 'fizz', to: 'hootle', parcel: 'acorns', magpies: 2, par: [60, 100],
    brief: "Two Magpies grabbed the owls' golden acorns over Fizz! Bubble them both, then take the acorns to Hootle Moon.", thanks: 'Our golden acorns! You are the best courier in the sky.' },
  { id: 'race_fizz', n: 10, chapter: 1, kind: 'race', title: 'Ring race: Fizz', from: 'fizz', to: 'fizz', course: 'fizz', par: [40, 58],
    brief: 'The last ring race is round Fizz. Zip and Zap have been practising!', thanks: 'Champion of the rings! We give you our shiniest medal.' },
  { id: 'bus_rocks', n: 11, chapter: 1, kind: 'tow', title: 'Stuck in the rocks', from: 'fizz', to: 'jellybean', par: [70, 115],
    brief: 'The space bus is stuck in the asteroid belt! Tow it gently back to Jellybean.', thanks: 'Phew! Back home safe and sound. Thank you, Captain!' },
  { id: 'nest', n: 12, chapter: 1, kind: 'nest', title: 'The Magpie nest', from: 'jellybean', to: 'jellybean', parcel: 'bell', magpies: 3, par: [80, 130],
    brief: "Nova has found the Magpies' comet nest! Fly there and bubble Captain Glint's gang.", thanks: 'The Magpies just love shiny things. Now they sort the parcels for Comet Couriers!' },
  // After the nest: the Magpies help out, and the Sparkle System gets busier
  { id: 'honey', n: 13, chapter: 1, kind: 'deliver', title: 'Moon honey', from: 'hootle', to: 'fizz', parcel: 'honey', par: [45, 80],
    brief: 'The owls made a jar of moon honey for the whales. Pick it up on Hootle Moon and fly it to Fizz!', thanks: 'Mmm, moon honey on our sea biscuits. Thank you, Captain!' },
  { id: 'pip', n: 14, chapter: 1, kind: 'magpie', title: 'Little Magpies', from: 'fizz', to: 'jellybean', parcel: 'telescope', magpies: 3, par: [70, 115],
    brief: "Three little Magpies haven't heard the news yet! They took the whales' shiny telescope. Bubble all three, then bring it to HQ.", thanks: 'Now the little Magpies know: we share shiny things here!' },
  { id: 'seedling', n: 15, chapter: 1, kind: 'deliver', title: 'A sea flower', from: 'fizz', to: 'hootle', parcel: 'seedling', par: [45, 80],
    brief: "The whales grew a sea flower for the owls' garden. Carry it gently from Fizz to Hootle Moon!", thanks: 'Hoo! It will look lovely by the post office tree.' },
  { id: 'bus_hootle', n: 16, chapter: 1, kind: 'tow', title: 'The sleepy bus', from: 'hootle', to: 'jellybean', par: [60, 100],
    brief: 'The space bus fell asleep by Hootle Moon! Hook it and tow it home to Jellybean.', thanks: 'Yawn! Ding ding! Thank you for the lift home, Captain.' },
  { id: 'post3', n: 17, chapter: 1, kind: 'post', title: 'Three letters', from: 'jellybean', to: 'jellybean', parcel: 'letter', drops: ['fizz', 'hootle', 'fizz'], par: [100, 160],
    brief: 'Three letters today: two for Fizz and one for Hootle Moon. Pick the quickest way round!', thanks: 'Three letters, three happy faces. Super flying!' },
  { id: 'party', n: 18, chapter: 1, kind: 'post', title: 'Party invitations', from: 'jellybean', to: 'jellybean', parcel: 'letter', drops: ['hootle', 'fizz', 'hootle', 'fizz'], par: [120, 190],
    brief: "Gran Galaxy is having a party at HQ! Take four invitations: two to Hootle Moon and two to Fizz.", thanks: 'Everyone is coming to the party! You are the star of Comet Couriers.' },
];

export const PLANET_NAMES: Record<PlanetId, string> = { jellybean: 'Jellybean', hootle: 'Hootle Moon', fizz: 'Fizz' };

/** 1 to 3 stars from the time taken. */
export function jobStars(job: JobDef, seconds: number, place?: number, little = false): number {
  // Little Courier has no clock: finishing is always three stars
  if (little) return 3;
  if (job.kind === 'race' && place !== undefined) return place === 1 ? 3 : place === 2 ? 2 : 1;
  return seconds <= job.par[0] ? 3 : seconds <= job.par[1] ? 2 : 1;
}

export interface Chapter {
  n: number; id: string;
  /** The world it happens in, which must be open (enough thank-you stamps). */
  region: RegionKey;
  title: string;
  /** Who tells the story: a face from hud.ts. */
  host: string;
  /** Its jobs in order. The last is the finale. None yet: "Coming soon". */
  jobs: string[];
  finale: string;
  list(): JobDef[];
}
const chapter = (n: number, id: string, region: RegionKey, title: string, host: string): Chapter => {
  const list = JOBS.filter((j) => j.chapter === n);
  return { n, id, region, title, host, jobs: list.map((j) => j.id), finale: list[list.length - 1]?.id ?? '', list: () => list };
};
export const CHAPTERS: Chapter[] = [
  chapter(1, 'sparkle', 'sparkle', 'The Sparkle Post', 'gran'),
  chapter(2, 'spaceport', 'central', 'Spaceport Day', 'skye'),
  chapter(3, 'harvest', 'bloom', 'The Great Harvest', 'bloomling'),
  chapter(4, 'snow', 'crystal', 'Snow Science', 'penguin'),
  chapter(5, 'lumpy', 'mining', 'Lumpy’s Song', 'digger'),
  chapter(6, 'lights', 'neon', 'Lights Out', 'zipzap'),
  chapter(7, 'parade', 'edge', 'Star Post Parade', 'gran'),
];

/** Locked, open, or finished. A chapter opens when the one before it is finished and its world is open. */
export function chapterState(c: Chapter, done: Record<string, number>, rep: number): 'locked' | 'open' | 'done' {
  if (c.jobs.length && c.jobs.every((id) => done[id])) return 'done';
  // A job already flown keeps its chapter open, whatever happens to the rules later
  if (c.jobs.some((id) => done[id])) return 'open';
  const before = CHAPTERS[c.n - 2];
  return (!before || (before.finale !== '' && !!done[before.finale])) && rep >= REGION_REP[c.region] ? 'open' : 'locked';
}

/** Jobs that can be started: every finished job, plus the next new one in each open chapter. */
export function openJobs(done: Record<string, number>, rep = 0): JobDef[] {
  return CHAPTERS.filter((c) => chapterState(c, done, rep) !== 'locked').flatMap((c) => {
    const next = c.list().findIndex((j) => !done[j.id]);
    return next < 0 ? c.list() : c.list().slice(0, next + 1);
  });
}
/** The next new job in the story, if there is one. */
export const nextStoryJob = (done: Record<string, number>, rep = 0): JobDef | null => openJobs(done, rep).find((j) => !done[j.id]) ?? null;

/** A post round: what is in the ship (`hold`), and what is still to go out (`left`, which counts the hold too). */
export function postRound(drops: StopId[], cargo: number) {
  const left = [...drops], hold: StopId[] = [];
  return {
    hold, left,
    /** Fill the empty ship at HQ. */
    load() { hold.splice(0, hold.length, ...left.slice(0, cargo)); },
    /** Landed: every letter on board for this planet goes at once. How many that was. */
    drop(at: StopId): number {
      const n = hold.filter((p) => p === at).length;
      for (let k = 0; k < n; k++) { hold.splice(hold.indexOf(at), 1); left.splice(left.indexOf(at), 1); }
      return n;
    },
  };
}
