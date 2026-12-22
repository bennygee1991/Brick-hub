/** The end of a round: the machine shakes and dings, the new toys drop into the tray, then the stars. */
import { sfx } from '../../core/audio';
import { button, h } from '../../ui/dom';
import { fanfare } from '../celebrate';
import { speak } from '../speech';
import * as A from './art';
import { ending, starChimes } from './cheer';
import { pipkin, quill } from './cosmetics';
import { ruleCard } from './rulebook';
import { noteRule, ruleById, tierOf, TIERS } from './rules';
import { fillJar } from './save';
import type { Shop, View } from './shop';
import { STATIONS, type StationId } from './stations';
import { makeToy, toyLook, toyWords } from './toys';

/** Stars for a round: 3 for nearly all right first time, 2 for most, 1 for finishing. */
export const starsFor = (right: number, total: number) => (total && right / total >= 0.85 ? 3 : total && right / total >= 0.6 ? 2 : 1);

/** Words got right first time: into the jar, and their toys made. */
export function keepWords(shop: Shop, words: string[]): { fresh: string[]; made: { word: string; how: 'new' | 'solid' }[] } {
  const w = shop.w(), have = toyWords(shop.kit.c), made: { word: string; how: 'new' | 'solid' }[] = [];
  for (const word of new Set(words.map((x) => x.toLowerCase()))) if (have.has(word)) { const how = makeToy(w, word); if (how) made.push({ word, how }); }
  return { fresh: fillJar(w, words), made };
}

/** What to say about the toys. */
export function toyLine(made: { word: string; how: 'new' | 'solid' }[], young: boolean): string {
  const solid = made.filter((x) => x.how === 'solid'), fresh = made.filter((x) => x.how === 'new'), thing = young ? 'toy' : 'word block', out: string[] = [];
  if (fresh.length) out.push(fresh.length === 1 ? `New ${thing}!` : `${fresh.length} new ${thing}s!`);
  if (solid.length === 1) out.push(`Now ${young ? `the ${solid[0].word}` : `"${solid[0].word}"`} is solid!`);
  else if (solid.length) out.push(`${solid.length} are solid now!`);
  return out.join(' ');
}

export function endRound(shop: Shop, view: View, o: { right: number; total: number; words: string[]; rules?: { rule: string; ok: boolean }[]; again: () => void }): void {
  const { kit } = shop, w = shop.w(), { s, young } = kit, st = STATIONS.find((x) => x.id === view);
  const stars = starsFor(o.right, o.total), old = st ? w.stars[st.id] ?? 0 : 3;
  if (st) w.stars[st.id as StationId] = Math.max(old, stars);
  w.rounds++;
  const { fresh, made } = keepWords(shop, o.words);
  // Rule Cards that went up
  const before = new Map((o.rules ?? []).map((x) => [x.rule, tierOf(w.rules[x.rule])]));
  for (const x of o.rules ?? []) noteRule(w, x.rule, x.ok);
  const ups = [...before].map(([id, was]) => ({ rule: ruleById(id)!, was, now: tierOf(w.rules[id]) })).filter((x) => x.now > x.was).sort((a, b) => b.now - a.now);
  shop.save();
  const line = stars === 3 ? (young ? 'Wow! Three stars!' : 'Three stars! Superb spelling.') : stars === 2 ? 'Two stars! Great work.' : 'Well done for finishing! Try again for more stars.';
  const top = ups[0], toys = [top && (top.now === 1 ? (ups.length === 1 ? 'A new Rule Card!' : `${ups.length} new Rule Cards!`) : `${top.rule.title} is ${TIERS[top.now]} now!`), toyLine(made, young)].filter(Boolean).join(' '), hint = made.some((x) => x.how === 'new') ? (young ? 'Make them again on another day, and they turn solid.' : 'Spell them again on another day to make them solid.') : '';
  const back = button({ icon: 'back', label: 'The workshop', colour: 'blue', big: true, onClick: () => shop.home() });
  const again = button({ icon: 'play', label: 'Again', colour: 'green', big: true, onClick: o.again });
  const cards = ups.slice(0, Math.max(1, 4 - made.length)).map((x, i) => h('span', { class: `ww-rule t${x.now} flip`, 'data-rule': x.rule.id, 'data-tier': String(x.now), style: `--i:${i}` }, ...ruleCard(x.rule, x.now)));
  const tray = made.length || cards.length ? h('div', { class: 'ww-tray' }, ...cards, ...made.slice(0, cards.length ? 3 : 6).map((x, i) => { const look = toyLook(x.word, w.toys[x.word]); return h('span', { class: `${look.cls} drop ${x.how}`, 'data-word': x.word, 'data-how': x.how, style: `--i:${i}`, html: look.html }); })) : null;
  s.main.replaceChildren(h('div', { class: 'ww-end ww-panel' },
    h('div', { class: 'ww-end-stars' }, ...[1, 2, 3].map((k) => h('span', { class: k <= stars ? 'on' : '', html: A.STAR }))),
    h('div', { class: 'ww-end-mid' }, h('span', { class: 'ww-end-machine', html: st?.icon ?? A.STUDIO }), tray ?? h('div', { class: 'ww-end-pair' }, h('span', { class: 'ww-guide-pic', html: quill(w.cosmetics) }), h('span', { class: 'ww-guide-pic small', html: pipkin(w.cosmetics) }))),
    h('p', { class: 'dt-reveal-line' }, toys || line),
    h('p', { class: 'dt-small' }, `${o.right} of ${o.total} right first time.${fresh.length ? ` ${fresh.length} new word${fresh.length === 1 ? '' : 's'} in the jar.` : ''}${stars > old && stars > 1 ? ' A new best!' : ''}`),
    h('div', { class: 'row' }, back, again)));
  sfx('ding');
  kit.later(() => { fanfare('part'); ending(shop, stars >= 2); }, 600);
  starChimes(stars);
  const say = () => void kit.talk(() => speak(line), () => toys && speak(toys), () => hint && speak(hint));
  s.setAgain(say); say();
  back.focus();
}
