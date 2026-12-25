/**
 * The museum's mini games. Each one belongs to a pack and may only say, as a
 * fact, what is written on that pack's own cards: `checkMiniGame` makes sure.
 * How a game plays lives in src/homework/museum/minigames/, by the same id.
 */
import type { Two } from './exhibits';
import { BRUSH_PIC, ROCKET_PIC } from './pics4';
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
  {
    id: 'fossil-dig', pack: 'rocks', icon: BRUSH_PIC,
    title: { young: 'Fossil Dig', older: 'Fossil Dig' },
    lines: {
      start: { young: 'Brush the sand away! What is hiding?', older: 'Three fossils are buried in this tray. Brush the sand away gently to find them.' },
      found: { young: 'You found {a} {fossil} fossil! It is very, very old.', older: 'You found {a} {fossil} fossil!' },
      next: { young: 'Keep brushing! There is another one!', older: 'Well dug! There is more in the sand.' },
      mary: { young: 'Mary Anning hunted fossils too! Find another one!', older: 'Mary Anning was a girl when she dug out a five-metre-long skeleton. See what else you can dig out!' },
      end: { young: 'You found them all! They are in your museum!', older: 'All three found! They are on the fossil shelf in My Museum.' },
      all: { young: 'Every fossil! You are a Fossil Hunter!', older: 'You have found every kind of fossil. You are a Fossil Hunter, and there is a stamp for it in your Passport!' },
    },
    facts: [
      { card: 3, evidence: 'an animal dies and is quickly buried by mud or sand' },
      { card: 3, evidence: 'more and more layers build up on top and squash the layers below into rock' },
      { card: 3, evidence: 'water seeps into the bones and leaves minerals behind' },
      { card: 3, evidence: 'this can take thousands or even millions of years' },
      { card: 4, evidence: 'when mary was 12, her brother found a strange fossil skull, and about a year later she dug out its five-metre-long skeleton' },
    ],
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
