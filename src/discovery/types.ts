/**
 * Discovery Table packs. Each pack is written with a grown-up in a chat and
 * added to the app as a file, so nothing is ever fetched: the facts, the
 * pictures (drawn here, never copied) and the quiz all ship with the hub.
 * `checkPack` (and the tests) make sure every pack follows the rules.
 */

/** The trusted sites a fact may come from. */
export const TRUSTED_SITES = [
  'bbc.co.uk', 'natgeokids.com', 'nhm.ac.uk', 'sciencemuseum.org.uk', 'rmg.co.uk', 'nasa.gov',
  'metoffice.gov.uk', 'rspb.org.uk', 'britishmuseum.org', 'kids.britannica.com', 'rhs.org.uk',
];

export interface DiscoverySource { site: string; title: string; url: string }

/** One card, told two ways: very short for Ezra, Year 3 reading level for Ebony-Rose. */
export interface CardText {
  title: string;
  /** Sentences. For the older level, **word** marks a key word with a meaning in `words`. */
  text: string[];
  wow: string;
}

export interface DiscoveryCard {
  pic: string;
  /** Which sources (by index) the facts on this card come from. */
  src: number[];
  young: CardText;
  older: CardText;
  /** Tap-to-see meanings for the **key words** in the older text. */
  words?: Record<string, string>;
}

/** Ezra's quiz: a spoken question and picture answers. */
export interface YoungQ { q: string; options: { label: string; pic: string }[]; answer: number; card: number; evidence: string }

/** Ebony-Rose's quiz: tap the answer, true or false, or put in order. */
export type OlderQ =
  | { kind: 'pick'; q: string; options: string[]; answer: number; card: number; evidence: string }
  | { kind: 'tf'; q: string; answer: boolean; card: number; evidence: string }
  | { kind: 'order'; q: string; steps: string[]; cards: number[]; /** One more step, for the Extend level: where it goes and the card it is on. */ extra?: { at: number; step: string; card: number } };

export interface DiscoveryPack {
  id: string;
  title: string;
  /** When it was added (YYYY-MM-DD), for the "new" sparkle. */
  added: string;
  colour: string;
  icon: string;
  cards: DiscoveryCard[];
  tryAtHome: { young: string; older: string; grownUp?: string; pic: string };
  youngQuiz: YoungQ[];
  olderQuiz: OlderQ[];
  sources: DiscoverySource[];
}

const plain = (s: string) => s.replace(/\*\*/g, '').toLowerCase().replace(/[’']/g, "'");
const cardText = (t: CardText) => plain([t.title, ...t.text, t.wow].join(' '));
const LINKISH = /https?:|www\.|\.com\b|\.org\b|\.uk\b|\.gov\b|<a\b/i;
const UNSAFE_SVG = /<script|<image|<foreignObject|href=|\bon\w+=|url\(/i;

/** Everything wrong with a pack (empty when it's fine to show the children). */
export function checkPack(p: DiscoveryPack): string[] {
  const bad: string[] = [];
  const say = (m: string) => bad.push(`${p.id}: ${m}`);
  if (!/^[a-z0-9-]+$/.test(p.id)) say('id must be lower-case words with dashes');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.added)) say('added must be YYYY-MM-DD');
  if (p.cards.length < 4 || p.cards.length > 6) say('needs 4 to 6 cards');
  if (!p.sources.length) say('needs sources');
  p.sources.forEach((s, i) => {
    let host = '';
    try { host = new URL(s.url).hostname; } catch { say(`source ${i} has a bad link`); }
    if (!TRUSTED_SITES.some((d) => host === d || host.endsWith('.' + d))) say(`source ${i} (${host}) is not on the trusted list`);
  });
  const svgs = [p.icon, p.tryAtHome.pic, ...p.cards.map((c) => c.pic), ...p.youngQuiz.flatMap((q) => q.options.map((o) => o.pic))];
  svgs.forEach((s, i) => { if (!s.startsWith('<svg') || UNSAFE_SVG.test(s)) say(`picture ${i} is not a safe drawing`); });
  const childText: string[] = [p.title, p.tryAtHome.young, p.tryAtHome.older];
  p.cards.forEach((c, i) => {
    if (!c.src.length || c.src.some((k) => !p.sources[k])) say(`card ${i} needs a source`);
    for (const [lvl, t, min, max] of [['young', c.young, 1, 4], ['older', c.older, 2, 4]] as const) {
      if (t.text.length < min || t.text.length > max) say(`card ${i} ${lvl} needs ${min} to ${max} sentences`);
      if (!t.wow) say(`card ${i} ${lvl} needs a Wow! fact`);
      childText.push(t.title, ...t.text, t.wow);
    }
    if (c.young.text.some((s) => s.split(/\s+/).length > 12)) say(`card ${i}: Ezra's sentences must be short (12 words at most)`);
    for (const m of c.older.text.join(' ').matchAll(/\*\*(.+?)\*\*/g)) if (!c.words?.[m[1]]) say(`card ${i}: key word "${m[1]}" needs a meaning`);
  });
  if (p.youngQuiz.length < 3 || p.youngQuiz.length > 4) say("Ezra's quiz needs 3 or 4 questions");
  p.youngQuiz.forEach((q, i) => {
    if (q.options.length < 2 || q.options.length > 4 || !q.options[q.answer]) say(`young question ${i} has bad options`);
    if (new Set(q.options.map((o) => o.label)).size !== q.options.length) say(`young question ${i} repeats an option`);
    const card = p.cards[q.card];
    if (!card || !cardText(card.young).includes(plain(q.evidence))) say(`young question ${i}: the answer isn't on card ${q.card}`);
    childText.push(q.q, ...q.options.map((o) => o.label));
  });
  if (p.olderQuiz.length !== 5) say("Ebony-Rose's quiz needs 5 questions");
  const kinds = new Set(p.olderQuiz.map((q) => q.kind));
  if (kinds.size < 2) say("Ebony-Rose's quiz should mix question kinds");
  p.olderQuiz.forEach((q, i) => {
    childText.push(q.q);
    if (q.kind === 'order') {
      if (q.steps.length < 3 || q.steps.length > 5 || q.cards.length !== q.steps.length) say(`older question ${i} needs 3 to 5 steps, each from a card`);
      q.cards.forEach((k) => { if (!p.cards[k]) say(`older question ${i} points at a missing card`); });
      childText.push(...q.steps);
      if (q.extra) {
        if (!p.cards[q.extra.card] || q.extra.at < 0 || q.extra.at > q.steps.length) say(`older question ${i} has a bad extra step`);
        childText.push(q.extra.step);
      }
      return;
    }
    if (q.kind === 'pick') {
      if (q.options.length < 3 || q.options.length > 4 || !q.options[q.answer] || new Set(q.options).size !== q.options.length) say(`older question ${i} has bad options`);
      childText.push(...q.options);
    }
    const card = p.cards[q.card];
    if (!card || !cardText(card.older).includes(plain(q.evidence))) say(`older question ${i}: the answer isn't on card ${q.card}`);
  });
  childText.forEach((t) => { if (LINKISH.test(t)) say(`no links in what the children see: "${t}"`); });
  return bad;
}
