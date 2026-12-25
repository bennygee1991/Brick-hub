/**
 * Bobbin's colours: the shared palette, and a few that belong only to this storybook (fur, a rosy nose, hay).
 * A test reads every file in this folder and refuses any other hex.
 */
import { PAL } from '../../core/palette';

/** Only Bobbin's cast and the hay fields wear these. */
export const OWN = { fur: '#B08968', belly: '#FFF1DC', ear: '#F7A8B8', nose: '#E86A8A', granFur: '#C8B6A6', hay: '#F2C75C', line: '#7A5233' } as const;
export const BOBBIN_COLOURS: string[] = [...Object.values(PAL), ...Object.values(OWN)];
