/** Ebony-Rose's Rulebook: a ring binder of Rule Cards, which turn bronze, silver and gold as she uses them. */
import { sfx } from '../../core/audio';
import { h, iconEl } from '../../ui/dom';
import { speak } from '../speech';
import { STAR } from './art';
import { RULE_TABS, RULES, tierOf, TIERS, type Rule, type RuleTab, type Tier } from './rules';
import type { Shop } from './shop';

const PAGE = 12;
/** One card: its title, and up to three stars. */
export const ruleCard = (r: Rule, t: Tier): (HTMLElement | string)[] => [h('b', {}, r.title), h('span', { class: 'ww-rule-stars', 'aria-label': TIERS[t] }, ...[1, 2, 3].map((k) => h('span', { class: k <= t ? 'on' : '', html: STAR })))];

export function openRulebook(shop: Shop, tab: RuleTab = 'sounds', page = 0, first = true): void {
  const { kit } = shop, w = shop.w(), { s } = kit;
  shop.go('rules');
  const mine = RULES.filter((r) => r.tab === tab), pages = Math.ceil(mine.length / PAGE), T = RULE_TABS.find((x) => x.id === tab)!;
  const tabs = h('div', { class: 'ww-tabs', role: 'tablist' }, ...RULE_TABS.map((x) => {
    const b = h('button', { class: 'ww-tab', type: 'button', role: 'tab', 'aria-selected': String(x.id === tab), 'data-tab': x.id, style: `--c:${x.colour}` }, x.name);
    b.addEventListener('click', () => { sfx('whoosh'); openRulebook(shop, x.id, 0, false); });
    return b;
  }));
  const cards = mine.slice(page * PAGE, page * PAGE + PAGE).map((r) => {
    const t = tierOf(w.rules[r.id]), b = h('button', { class: `ww-rule t${t}`, type: 'button', 'data-rule': r.id }, ...ruleCard(r, t));
    b.addEventListener('click', () => { sfx('tap'); show(r); });
    return b;
  });
  const turn = (d: number, icon: 'back' | 'play', label: string) => { const b = h('button', { class: 'ww-turn', type: 'button', 'aria-label': label }, iconEl(icon)); b.addEventListener('click', () => { sfx('whoosh'); openRulebook(shop, tab, page + d, false); }); return b; };
  const sheet = h('div', { class: 'ww-binder', style: `--c:${T.colour}` }, h('div', { class: 'ww-rings', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), h('div', { class: 'ww-rules' }, ...cards),
    pages > 1 ? h('div', { class: 'ww-pages' }, page ? turn(-1, 'back', 'The page before') : null, page < pages - 1 ? turn(1, 'play', 'The next page') : null) : null);
  const box = h('div', { class: 'ww-panel ww-rulebook' }, tabs, sheet);
  s.main.replaceChildren(box);

  function show(r: Rule) {
    const t = tierOf(w.rules[r.id]), rec = w.rules[r.id];
    const next = t === 0 ? 'Play the machines to meet this rule.' : t === 1 ? 'Right first time on two different days makes it silver.' : t === 2 ? `Right first time on four different days makes it gold. ${rec.days.length} so far!` : 'Gold! You know this one.';
    const close = h('button', { class: 'ww-turn', type: 'button', 'aria-label': 'Close the card' }, iconEl('cross'));
    const big = h('div', { class: 'ww-rule-show', role: 'dialog', 'aria-label': r.title }, h('div', { class: `ww-rule-big t${t}` }, close, ...ruleCard(r, t), h('p', {}, r.say), h('p', { class: 'eg' }, ...r.examples.map((x) => h('span', {}, x))), h('small', {}, next)));
    const from = document.activeElement as HTMLElement | null;
    const shut = () => { big.remove(); s.setAgain(intro); from?.focus(); };
    close.addEventListener('click', shut); big.addEventListener('click', (e) => { if (e.target === big) shut(); });
    box.append(big);
    const say = () => void kit.talk(() => speak(r.say), () => speak(r.examples.slice(0, 2).join('. ')));
    s.setAgain(say); say(); close.focus();
  }
  const intro = () => void kit.talk(() => speak("This is my Rulebook. Every time you use a rule, its card gets better. Tap one and I'll read it."));
  s.setAgain(intro); if (first) intro();
  (first ? cards[0] : tabs.querySelector<HTMLElement>('[aria-selected="true"]'))?.focus();
}
