/**
 * Difficulty profiles for Bobbin: how many hearts, how fast the baddies are,
 * whether helper ledges show, and how strong the clues are. One file per
 * difficulty in `profiles/`, and `profiles/children.json` can make a level
 * kinder for one child (by their Homework Hub key) without changing it for
 * anyone else. Night Shift may tune these files.
 */
import { z } from 'zod';
import children from './profiles/children.json';
import easy from './profiles/easy.json';
import expert from './profiles/expert.json';
import hard from './profiles/hard.json';
import normal from './profiles/normal.json';

export const ProfileSchema = z.object({
  version: z.number().int(),
  /** Hearts before Bobbin tumbles back to the last spool. */
  hearts: z.number().int().min(1).max(9),
  /** Multiplies every baddie's speed. */
  baddieSpeed: z.number().min(0.3).max(2),
  /** Show the extra helper ledges drawn in each level's helpers layer. */
  helpers: z.boolean(),
  /** How brightly Wisp glows and wiggles near a secret. */
  clues: z.enum(['gentle', 'strong']),
  /** Wisp draws a dotted trail to the nearest Dragon Coin. */
  wispTrail: z.boolean(),
});
export type BobbinProfile = z.infer<typeof ProfileSchema>;

const BY_TUNE: Record<string, unknown> = { easy, normal, hard, expert };
const Overrides = z.record(z.string(), ProfileSchema.partial());

export function profileFor(tuneId: string, childKey?: string, files: { byTune?: Record<string, unknown>; children?: unknown } = {}): BobbinProfile {
  const base = ProfileSchema.parse((files.byTune ?? BY_TUNE)[tuneId] ?? normal);
  const extra = childKey ? Overrides.parse(files.children ?? children)[childKey] : undefined;
  return { ...base, ...(extra ?? {}) };
}
