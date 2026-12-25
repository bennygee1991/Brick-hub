/**
 * The museum's mini games. Each one belongs to a pack and may only say, as a
 * fact, what is written on that pack's own cards: `checkMiniGame` makes sure.
 * How a game plays lives in src/homework/museum/minigames/, by the same id.
 */
import type { Two } from './exhibits';
import { ROCKET_PIC } from './pics4';
import type { DiscoveryPack } from './types';

export interface MiniGame {
  id: string;
  pack: string;
  title: Two;
  icon: string;
  /** Everything it says, for both children. */
  lines: Record<string, Two>;
  /** Where its facts come from: the card, and the words on it. */
  facts: { card: number; evidence: string }[];
}

export const MINI_GAMES: MiniGame[] = [
  {
    id: 'planet-hop', pack: 'planets', icon: ROCKET_PIC,
    title: { young: 'Planet Hop', older: 'Planet Hop' },
    lines: {
      start: { young: 'Fly to the planets! Start with the one nearest the Sun.', older: 'Hop from planet to planet, starting with the one nearest the Sun.' },
      next: { young: 'Which one comes next?', older: 'Which planet comes next?' },
      oops: { young: 'Not that one yet. Look for the next ring.', older: 'Not that one yet. Follow the rings out from the Sun.' },
      end: { young: 'Hooray! You flew past them all!', older: 'You did it! Eight planets travel around the Sun, and you hopped to them all.' },
    },
    facts: [{ card: 0, evidence: 'there are eight planets: mercury, venus, earth, mars, jupiter, saturn, uranus and neptune' }],
  },
];

export const miniGame = (id: string): MiniGame | undefined => MINI_GAMES.find((g) => g.id === id);

const plain = (s: string) => s.replace(/\*\*/g, '').toLowerCase().replace(/[’']/g, "'");
const LINKISH = /https?:|www\.|\.com\b|\.org\b|\.uk\b|\.gov\b|<a\b/i;

/** Everything wrong with a mini game (empty when it's fine to show the children). */
export function checkMiniGame(g: MiniGame, p: DiscoveryPack | undefined): string[] {
  const bad: string[] = [];
  const say = (m: string) => bad.push(`${g.id}: ${m}`);
  if (!p || p.id !== g.pack) return [`${g.id}: no pack called ${g.pack}`];
  if (!g.facts.length) say('needs the cards its facts come from');
  for (const f of g.facts) {
    const c = p.cards[f.card];
    if (!c || !plain([c.older.title, ...c.older.text, c.older.wow].join(' ')).includes(plain(f.evidence))) say(`"${f.evidence}" isn't on card ${f.card}`);
  }
  if (!g.icon.startsWith('<svg') || /<script|<image|<foreignObject|href=|\bon\w+=|url\(/i.test(g.icon)) say('the icon is not a safe drawing');
  for (const t of [g.title, ...Object.values(g.lines)]) {
    if (!t.young || !t.older) say('every line needs words for both children');
    if (LINKISH.test(`${t.young} ${t.older}`)) say(`no links in what the children see: "${t.older}"`);
    for (const sn of t.young.split(/(?<=[.!?])\s+/)) if (sn.split(/\s+/).length > 12) say(`Ezra's sentence is too long: "${sn}"`);
  }
  return bad;
}
