/**
 * Quill's Rulebook: the spelling rules behind Ebony-Rose's questions. The words come from the tips in
 * year3.ts. `of` says which questions practise each rule: s: Sound Studio, j: a join and f: a family in the
 * Word Machine, h: homophones, a: apostrophes, each by its answer (a family by its root).
 */
import { dayKey, type WordWorkshopSave } from '../../family/family';
import { shuffled } from '../practice';

export type RuleTab = 'sounds' | 'joins' | 'homophones' | 'apostrophes' | 'tricky';
export const RULE_TABS: { id: RuleTab; name: string; colour: string }[] = [
  { id: 'sounds', name: 'Sounds', colour: '#3BA7E8' }, { id: 'joins', name: 'Prefixes and suffixes', colour: '#2EC4B6' }, { id: 'homophones', name: 'Homophones', colour: '#F2729B' },
  { id: 'apostrophes', name: 'Apostrophes', colour: '#F5A524' }, { id: 'tricky', name: 'Tricky bits', colour: '#7BC74D' },
];
export interface Rule { id: string; tab: RuleTab; title: string; say: string; examples: string[]; of: string[] }

const R = (tab: RuleTab, id: string, title: string, say: string, examples: string, of: string): Rule => ({ id, tab, title, say, examples: examples.split(', '), of: of.split(' ') });
export const RULES: Rule[] = [
  R('sounds', 'ay-place', 'ay at the end, ai inside', 'At the end of a word, "ay" is usually spelt a y. In the middle, it is often a i.', 'play, rain', 's:play s:rain'),
  R('sounds', 'ay-odd', 'eigh, ey and ei', 'Some words spell the "ay" sound with e i g h, e y or e i.', 'eight, they, vein', 's:eight s:they s:vein'),
  R('sounds', 'ee-inside', 'ee, ea or ie', 'In the middle of a word, the "ee" sound can be e e, e a or i e.', 'beach, field, chief', 's:beach s:field'),
  R('sounds', 'ee-end', 'y or ey at the end', 'At the end of a longer word, the "ee" sound is usually y. A few words end with e y.', 'happy, key, monkey', 's:happy s:key'),
  R('sounds', 'igh', 'igh, y or a split e', 'i g h comes in the middle, y at the end, and a split e makes the i say its name.', 'night, fly, kite', 's:night s:fly s:kite'),
  R('sounds', 'oa', 'oa, ow or a split e', 'o a comes in the middle, o w at the end, and a split e makes the o say its name.', 'boat, snow, bone', 's:snow s:boat s:bone'),
  R('sounds', 'oo-end', 'ue or ew at the end', 'At the end of a word, the "oo" sound can be u e or e w.', 'blue, new, flew', 's:blue s:new'),
  R('sounds', 'or', 'aw at the end, au inside', 'a w comes at the end of a word. a u comes at the start or in the middle.', 'saw, autumn, author', 's:saw s:autumn'),
  R('sounds', 'ur-air', 'ir, er and ear', 'The "ur" sound can be i r or e r. The letters e a r can say "air".', 'bird, her, bear', 's:bird s:her s:bear'),
  R('sounds', 'y-i', 'y can say i', 'In some words, a y in the middle says "i".', 'gym, myth, pyramid', 's:gym s:myth'),
  R('sounds', 'ou-u', 'ou can say u', 'In some words, o u says a short "u".', 'young, touch, double', 's:young s:touch'),
  R('sounds', 'ch-k', 'ch can say k', 'In words that came from Greek, c h says "k".', 'school, chorus, echo', 's:school s:chorus'),
  R('sounds', 'ch-sh', 'ch can say sh', 'In words that came from French, c h says "sh".', 'chef, machine, brochure', 's:chef s:machine'),
  R('sounds', 'soft-c-g', 'Soft c and soft g', 'Before e, i or y, c says "s" and g says "j". s c can say "s" too.', 'city, giant, science', 's:science s:city s:giant'),
  R('sounds', 'gue-que', 'gue and que at the end', 'At the end of a word, g u e says "g" and q u e says "k".', 'league, unique, tongue', 's:league s:unique'),
  R('sounds', 'sure-ture', 'sure and ture at the end', 'Words like treasure end in s u r e. Words like picture end in t u r e.', 'treasure, picture, measure', 's:treasure s:picture'),
  R('sounds', 'ph-wh', 'ph says f, wh says w', 'p h says "f", and w h says "w".', 'phone, whale, dolphin', 's:phone s:whale'),

  R('joins', 'double', 'Double the last letter', 'If the last part is said strongly, with a short vowel and one consonant, double that consonant. Travel doubles its l too.', 'hopping, beginning, travelling', 'j:hopping j:beginning j:forgetting j:preferred j:travelling'),
  R('joins', 'no-double', "Don't double a quiet ending", 'If the last part of the word is said quietly, keep one consonant.', 'gardening, limited', 'j:gardening j:limited'),
  R('joins', 'drop-e', 'Drop the e', 'Drop the last e before a suffix that starts with a vowel.', 'hoping, famous, adoration', 'j:hoping j:famous'),
  R('joins', 'y-to-i', 'Change the y to i', 'When a word ends in a consonant and y, change the y to i before the suffix.', 'happily, various', 'j:happily j:various'),
  R('joins', 'not', 'un, dis and mis', 'Un and dis mean not, and mis means wrongly. Just join them on and keep every letter.', 'unhappy, disappear, misspell', 'j:unhappy j:disappear j:misspell'),
  R('joins', 'in-family', 'in, im, il and ir', 'They all mean not. In changes to im before m or p, il before l, and ir before r.', 'inactive, impossible, illegal, irregular', 'j:inactive j:impossible j:illegal j:irregular'),
  R('joins', 'where-when', 're, sub, super and inter', 'Re means again, sub means under, super means above, and inter means between.', 'reappear, submarine, supermarket', 'j:reappear j:submarine j:supermarket j:international'),
  R('joins', 'anti-auto', 'anti and auto', 'Anti means against. Auto means self.', 'anticlockwise, autograph', 'j:anticlockwise j:autograph'),
  R('joins', 'ation', 'Add ation', 'Ation turns a doing word into a noun. Drop a last e first.', 'information, adoration', 'j:information j:adoration'),
  R('joins', 'ly', 'Add ly', 'Most words just add l y. Words ending in l e change to l y, and words ending in i c add a l l y.', 'sadly, gently, basically', 'j:sadly j:basically j:gently'),
  R('joins', 'ous', 'Add ous', 'Often you just add o u s. Keep the e after a soft g.', 'poisonous, courageous', 'j:poisonous j:courageous'),
  R('joins', 'shun', 'tion, ssion and sion', 'Words ending in t take t i o n, in double s take s s i o n, and in d take s i o n.', 'invention, expression, extension', 'j:invention j:expression j:extension'),
  R('joins', 'cian', 'cian for jobs', 'Jobs from words ending in c take c i a n.', 'musician, magician', 'j:musician j:magician'),

  R('homophones', 'there', "there, their, they're", "There is a place. Their means it belongs to them. They're is short for they are.", 'over there, their flags', "h:there h:their h:they're"),
  R('homophones', 'hear', 'here and hear, heard and herd', 'You hear with your ear. Here is a place. A herd is a group of cows.', 'come here, hear the birds', 'h:here h:hear h:heard h:herd'),
  R('homophones', 'to', 'to, too and two', 'Two is the number. Too means as well, or too much. To is for everything else.', 'two hands, me too', 'h:to h:too h:two'),
  R('homophones', 'where', 'where, wear and were', 'Where asks about a place. You wear clothes. We were is in the past.', 'where is it, wear a hat', 'h:where h:wear h:were'),
  R('homophones', 'new', 'new and knew, blue and blew', 'Knew is from know. Blew is from blow. New means not old, and blue is a colour.', 'new shoes, the wind blew', 'h:knew h:new h:blue h:blew'),
  R('homophones', 'weather', 'weather and whether', 'Weather is sun and rain. Whether means if.', 'sunny weather, whether to go', 'h:weather h:whether'),
  R('homophones', 'meet', 'meet and meat, see and sea', 'You eat meat. The sea is water. Meet and see are things you do.', 'meet a friend, the deep sea', 'h:meet h:meat h:sea h:see'),
  R('homophones', 'piece', 'piece and peace', 'A piece is a part, like a piece of pie. Peace is quiet.', 'a piece of pie, peace and quiet', 'h:peace h:piece'),
  R('homophones', 'plane', 'plane and plain, brake and break', 'A plane flies. A brake stops a bike. Plain means simple, and break means snap.', 'a fast plane, a bike brake', 'h:plain h:plane h:break h:brake'),
  R('homophones', 'son', 'sun and son, ate and eight', 'The sun shines, and a son is a boy. You ate your lunch, and eight is a number.', 'the hot sun, eight legs', 'h:sun h:son h:eight h:ate'),
  R('homophones', 'whole', 'whole and hole, write and right', 'Whole means all of it. You write words. A hole is a gap, and right means correct.', 'the whole apple, write a story', 'h:whole h:hole h:write h:right'),

  R('apostrophes', 'one-owner', "One owner: 's", 'When one person or thing owns it, add an apostrophe and s.', "the dog's tail, the king's crown", "a:dog's a:sister's a:king's a:class's a:cat's"),
  R('apostrophes', 'many-owners', "Lots of owners: s'", 'When lots of them own it and the word ends in s, put the apostrophe after the s.', "the dogs' tails, the birds' nests", "a:dogs' a:birds'"),
  R('apostrophes', 'odd-plurals', "Children's and men's", "When a word for lots doesn't end in s, add an apostrophe and s.", "the children's coats, the men's boots", "a:children's a:men's"),
  R('apostrophes', 'no-owner', 'No owner, no apostrophe', "More than one thing just adds s. In they're, the apostrophe is for the missing letter.", "three horses, they're here", "a:horses h:they're"),

  R('tricky', 'roots', 'Words grow from roots', 'Longer words keep the spelling of the small word they grew from.', 'sign and signature, act and actor', 'f:sign f:act f:help f:child'),
  R('tricky', 'changing-roots', 'Families share a spelling', 'Words in a family share letters, even when they sound different.', 'medic and medicine, solve and solution', 'f:solve f:medic f:press'),
  R('tricky', 'old-roots', 'port, graph and bio', 'Port means carry, graph means writing, and bio means life.', 'transport, autograph, biology', 'f:port f:graph f:bio'),
];
export const ruleById = (id: string): Rule | undefined => RULES.find((x) => x.id === id);
const OF = new Map<string, string>();
for (const r of RULES) for (const k of r.of) if (!OF.has(k)) OF.set(k, r.id);
/** The rule a question practises, by its kind and answer. */
export const ruleOf = (key: string): string | undefined => OF.get(key);

export type Tier = 0 | 1 | 2 | 3;
export const TIERS = ['not met yet', 'bronze', 'silver', 'gold'];
/** Bronze once it has come up; silver right first time on two days; gold on four days, and six times in all. */
export function tierOf(r?: WordWorkshopSave['rules'][string]): Tier { return !r ? 0 : r.days.length >= 4 && r.right >= 6 ? 3 : r.days.length >= 2 ? 2 : 1; }

/** Counts a question about a rule. */
export function noteRule(w: WordWorkshopSave, id: string, ok: boolean, day = dayKey()): void {
  const r = (w.rules[id] ??= { right: 0, days: [] });
  if (!ok) return;
  r.right++;
  if (!r.days.includes(day)) r.days = [...r.days, day].slice(-8);
}

/** Mixes questions up, with rules at bronze or silver twice as likely to come early. */
export function byRule<T>(xs: T[], key: (x: T) => string, rules: WordWorkshopSave['rules'], r: () => number): T[] {
  return [...new Set(shuffled(xs.flatMap((x) => { const t = tierOf(rules[ruleOf(key(x)) ?? '']); return t === 1 || t === 2 ? [x, x, x] : [x]; }), r))];
}
