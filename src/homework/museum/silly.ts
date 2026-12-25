/** Little silly moments in the galleries: each at most once in a visit, and never in the middle of a question. */
import type { GalleryId, Two } from '../../discovery/exhibits';

export type SillyId = 'cap' | 'mobile' | 'snore' | 'ink' | 'dizzy';
export const SILLY: Partial<Record<GalleryId, { id: SillyId; say: Two }[]>> = {
  earth: [{ id: 'cap', say: { young: 'Whoosh! Oh no, my cap!', older: 'Whoosh! It is always windy in here. Has anyone seen my cap?' } }],
  space: [{ id: 'mobile', say: { young: 'Bonk! Hello, Saturn!', older: 'Bonk! I have just been bumped by Saturn. What a big planet!' } }],
  past: [{ id: 'dizzy', say: { young: 'Whee! I am a spinning top! Ooh, dizzy.', older: 'Whee! Look, I am a spinning top! Ooh, I feel rather dizzy.' } }],
  animals: [
    { id: 'snore', say: { young: 'Shh! Who is snoring?', older: 'Shh! Listen. Somebody is snoring in the daytime. It must be the hamster!' } },
    { id: 'ink', say: { young: 'Squirt! Ha ha, it is confetti!', older: 'Squirt! Octopuses squirt ink to hide, but this toy one squirts confetti!' } },
  ],
};
/** Now and then, one that hasn't happened yet on this visit. */
export function pickSilly(room: GalleryId, seen: Set<SillyId>, r: () => number) {
  const left = (SILLY[room] ?? []).filter((x) => !seen.has(x.id));
  if (!left.length || r() > 0.4) return null;
  const s = left[Math.floor(r() * left.length) % left.length];
  seen.add(s.id);
  return s;
}
