/** The tables in each classroom, and what each one practises. */
import { settingsFor, type Child } from '../family/family';

export type ActivityId = 'rocket' | 'tables' | 'maths3' | 'spell' | 'speed' | 'tricky' | 'french' | 'discover' | 'arcade';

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
  rocket: svg(`<path d="M32 4c10 8 14 20 12 34H20C18 24 22 12 32 4z" fill="#FFFFFF" stroke="#23324A" stroke-width="3"/><circle cx="32" cy="22" r="6" fill="#3BA7E8" stroke="#23324A" stroke-width="3"/><path d="M20 30l-9 12h10zM44 30l9 12H43z" fill="#E5484D" stroke="#23324A" stroke-width="3" stroke-linejoin="round"/><path d="M25 40c0 8 3 14 7 18 4-4 7-10 7-18z" fill="#F5A524"/><path d="M29 40c0 5 1 9 3 12 2-3 3-7 3-12z" fill="#FFD84D"/>`),
  tables: svg(`<rect x="6" y="8" width="52" height="48" rx="10" fill="#7BC74D"/><path d="M18 22l12 12M30 22L18 34" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M38 24h14M38 34h14" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="20" cy="46" r="3.5" fill="#fff"/><circle cx="30" cy="46" r="3.5" fill="#fff"/><circle cx="40" cy="46" r="3.5" fill="#fff"/>`),
  maths3: svg(`<rect x="6" y="10" width="52" height="44" rx="10" fill="#8B5CF6"/><path d="M14 24h10M19 19v10" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M36 24h12" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M14 42h10M15 38l8 8M23 38l-8 8" stroke="#fff" stroke-width="0" /><path d="M15 38l8 8M23 38l-8 8" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M36 38h12M36 46h12" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`),
  spell: svg(`<rect x="8" y="12" width="40" height="44" rx="6" fill="#FFF1A8" stroke="#F5A524" stroke-width="3"/><path d="M16 26h24M16 34h24M16 42h16" stroke="#F5A524" stroke-width="3" stroke-linecap="round"/><path d="M44 48L58 14c1-3 5-2 4 1L50 50l-6 4z" fill="#F2729B" stroke="#23324A" stroke-width="3" stroke-linejoin="round"/>`),
  tricky: svg(`<rect x="4" y="16" width="34" height="40" rx="6" fill="#FFF" stroke="#F5A524" stroke-width="4" transform="rotate(-8 21 36)"/><rect x="26" y="10" width="34" height="40" rx="6" fill="#FFF1A8" stroke="#F5A524" stroke-width="4" transform="rotate(8 43 30)"/><path d="M36 24h14M36 32h10" stroke="#F5A524" stroke-width="4" stroke-linecap="round" transform="rotate(8 43 30)"/><path d="M12 30a6 6 0 0 1 12 0c0 4-6 5-6 9M18 45v1" stroke="#F5A524" stroke-width="4" fill="none" stroke-linecap="round" transform="rotate(-8 21 36)"/>`),
  french: svg(`<rect x="6" y="12" width="52" height="36" rx="5" fill="#fff" stroke="#23324A" stroke-width="3"/><rect x="7.5" y="13.5" width="16" height="33" fill="#3B5BDB"/><rect x="40.5" y="13.5" width="16" height="33" fill="#E5484D"/><path d="M30 48l-4 10 10-10" fill="#fff" stroke="#23324A" stroke-width="3" stroke-linejoin="round"/>`),
  discover: svg(`<circle cx="24" cy="26" r="18" fill="#3BA7E8" stroke="#23324A" stroke-width="3"/><path d="M12 20c6-6 12-2 10 4s-8 4-6 12M30 12c4 2 8 6 6 10" fill="none" stroke="#7BC74D" stroke-width="5" stroke-linecap="round"/><circle cx="42" cy="42" r="11" fill="#BFE6FF" fill-opacity="0.85" stroke="#23324A" stroke-width="4"/><path d="M50 50l9 9" stroke="#23324A" stroke-width="6" stroke-linecap="round"/>`),
  speed: svg(`<circle cx="32" cy="36" r="22" fill="#fff" stroke="#E5484D" stroke-width="6"/><rect x="26" y="4" width="12" height="8" rx="3" fill="#E5484D"/><path d="M32 36l10-12" stroke="#23324A" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="36" r="4" fill="#23324A"/><path d="M4 30h8M2 40h10" stroke="#F5A524" stroke-width="4" stroke-linecap="round"/>`),
  arcade: svg(`<rect x="12" y="4" width="40" height="56" rx="6" fill="#5B3FA8"/><rect x="12" y="4" width="40" height="9" rx="4.5" fill="#fff" opacity=".35"/><rect x="17" y="16" width="30" height="22" rx="4" fill="#23324A"/><circle cx="32" cy="27" r="7" fill="#FFD84D"/><circle cx="32" cy="27" r="4" fill="none" stroke="#F5A524" stroke-width="1.6"/><rect x="15" y="42" width="34" height="9" rx="3" fill="#23324A"/><circle cx="24" cy="46.5" r="2.8" fill="#E5484D"/><circle cx="32" cy="46.5" r="2.8" fill="#7BC74D"/><circle cx="40" cy="46.5" r="2.8" fill="#3BA7E8"/>`),
};

export const ACTIVITIES: Record<ActivityId, ActivityDef> = {
  rocket: { id: 'rocket', name: 'Number Rocket', colour: '#3BA7E8', icon: ACTIVITY_ICONS.rocket, say: 'Number Rocket! Let\'s count and blast off.' },
  tables: { id: 'tables', name: 'Times Tables', colour: '#7BC74D', icon: ACTIVITY_ICONS.tables, say: 'Times tables!' },
  maths3: { id: 'maths3', name: 'Maths Quest', colour: '#8B5CF6', icon: ACTIVITY_ICONS.maths3, say: 'Maths Quest!' },
  spell: { id: 'spell', name: 'Word Workshop', colour: '#F2729B', icon: ACTIVITY_ICONS.spell, say: 'The Word Workshop! Let\'s play with sounds and words.' },
  tricky: { id: 'tricky', name: 'Word Detectives', colour: '#F5A524', icon: ACTIVITY_ICONS.tricky, say: 'The Word Detective Agency! Every word is a mystery.' },
  french: { id: 'french', name: 'French Town', colour: '#3B5BDB', icon: ACTIVITY_ICONS.french, say: 'Bonjour! Let\'s visit French Town.' },
  discover: { id: 'discover', name: 'Discovery Museum', colour: '#2EC4B6', icon: ACTIVITY_ICONS.discover, say: "The Discovery Museum! Let's find out about something amazing." },
  arcade: { id: 'arcade', name: 'Learning Arcade', colour: '#5B3FA8', icon: ACTIVITY_ICONS.arcade, say: "The Learning Arcade! Pick a game and beat your own best." },
  speed: { id: 'speed', name: 'Speed Run', colour: '#E5484D', icon: ACTIVITY_ICONS.speed, say: 'Speed Run! How many can you get in one minute?' },
};

/**
 * Tables in a child's classroom, left to right. Speed Run now lives inside
 * the Times Tables area. Both children have the Word Detectives (tricky words),
 * the Word Workshop (spellings and phonics), the Learning Arcade and French Town.
 */
export function tablesFor(c: Child): ActivityId[] {
  if (c.track === 'rocket') return ['rocket', 'tables', 'maths3', 'spell', 'tricky', 'arcade', 'french'];
  return ['rocket', 'tables', 'maths3', 'spell', 'french', 'tricky', 'arcade'];
}

/** Every table the classroom can have, the Discovery Table included. */
export const allTables = (c: Child): ActivityId[] => [...tablesFor(c), 'discover'];

/** The tables this child sees: all of them, unless a grown-up has unticked one. */
export function shownTables(c: Child): ActivityId[] {
  const all = allTables(c), pick = settingsFor(c.key).roomTables;
  const some = pick ? all.filter((id) => pick.includes(id)) : all;
  return some.length ? some : all;
}
