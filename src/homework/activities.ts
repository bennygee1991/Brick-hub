/** The tables in each classroom, and what each one practises. */
import { settingsFor, type Child } from '../family/family';

export type ActivityId = 'rocket' | 'tables' | 'maths3' | 'spell' | 'speed';

export interface ActivityDef {
  id: ActivityId;
  name: string;
  colour: string;
  /** Picture for the table sign and the round's header. */
  icon: string;
  /** Spoken when the child walks up, so no reading is needed. */
  say: string;
}

const svg = (b: string) => `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;

export const ACTIVITY_ICONS: Record<ActivityId, string> = {
  rocket: svg(`<path d="M32 4c10 8 14 20 12 34H20C18 24 22 12 32 4z" fill="#F2F5FA" stroke="#2F3B52" stroke-width="3"/><circle cx="32" cy="22" r="6" fill="#3BA7E8" stroke="#2F3B52" stroke-width="3"/><path d="M20 30l-9 12h10zM44 30l9 12H43z" fill="#E5484D" stroke="#2F3B52" stroke-width="3" stroke-linejoin="round"/><path d="M25 40c0 8 3 14 7 18 4-4 7-10 7-18z" fill="#F5A524"/><path d="M29 40c0 5 1 9 3 12 2-3 3-7 3-12z" fill="#FFD84D"/>`),
  tables: svg(`<rect x="6" y="8" width="52" height="48" rx="10" fill="#7BC74D"/><path d="M18 22l12 12M30 22L18 34" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M38 24h14M38 34h14" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="20" cy="46" r="3.5" fill="#fff"/><circle cx="30" cy="46" r="3.5" fill="#fff"/><circle cx="40" cy="46" r="3.5" fill="#fff"/>`),
  maths3: svg(`<rect x="6" y="10" width="52" height="44" rx="10" fill="#8B5CF6"/><path d="M14 24h10M19 19v10" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M36 24h12" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M14 42h10M15 38l8 8M23 38l-8 8" stroke="#fff" stroke-width="0" /><path d="M15 38l8 8M23 38l-8 8" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M36 38h12M36 46h12" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`),
  spell: svg(`<rect x="8" y="12" width="40" height="44" rx="6" fill="#FFF7C8" stroke="#C98A12" stroke-width="3"/><path d="M16 26h24M16 34h24M16 42h16" stroke="#C98A12" stroke-width="3" stroke-linecap="round"/><path d="M44 48L58 14c1-3 5-2 4 1L50 50l-6 4z" fill="#F2729B" stroke="#2F3B52" stroke-width="3" stroke-linejoin="round"/>`),
  speed: svg(`<circle cx="32" cy="36" r="22" fill="#fff" stroke="#E5484D" stroke-width="6"/><rect x="26" y="4" width="12" height="8" rx="3" fill="#E5484D"/><path d="M32 36l10-12" stroke="#2F3B52" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="36" r="4" fill="#2F3B52"/><path d="M4 30h8M2 40h10" stroke="#F5A524" stroke-width="4" stroke-linecap="round"/>`),
};

export const ACTIVITIES: Record<ActivityId, ActivityDef> = {
  rocket: { id: 'rocket', name: 'Number Rocket', colour: '#3BA7E8', icon: ACTIVITY_ICONS.rocket, say: 'Number Rocket! Let\'s count and blast off.' },
  tables: { id: 'tables', name: 'Times Tables', colour: '#7BC74D', icon: ACTIVITY_ICONS.tables, say: 'Times tables!' },
  maths3: { id: 'maths3', name: 'Maths Quest', colour: '#8B5CF6', icon: ACTIVITY_ICONS.maths3, say: 'Maths Quest!' },
  spell: { id: 'spell', name: 'Spellings', colour: '#F2729B', icon: ACTIVITY_ICONS.spell, say: 'This week\'s spellings!' },
  speed: { id: 'speed', name: 'Speed Run', colour: '#E5484D', icon: ACTIVITY_ICONS.speed, say: 'Speed Run! How many can you get in one minute?' },
};

/** Tables in a child's classroom, left to right. */
export function tablesFor(c: Child): ActivityId[] {
  const s = settingsFor(c.key);
  if (c.track === 'rocket') return s.spellings.length ? ['rocket', 'tables', 'speed', 'spell'] : ['rocket', 'tables', 'speed'];
  return ['tables', 'maths3', 'spell', 'speed'];
}
