/**
 * Tricky Words (Ezra): the app says a word and shows four word cards; tap the
 * one it said. Rounds of 8, with a big replay button. The words come from the
 * lists a grown-up pasted or uploaded. Wrong choices are his other tricky
 * words first, then real words that look similar (same first letter or same
 * length): never made-up words.
 */
import { sfx } from '../core/audio';
import type { Child, Ticket } from '../family/family';
import { playRecording } from '../family/recordings';
import { activeWords, practiseOrder, recordWord, listsFor } from '../family/wordLists';
import { button, h } from '../ui/dom';
import { ACTIVITY_ICONS } from './activities';
import { countAnswer, countRound, endCard, shell, shuffled } from './practice';
import { speak } from './speech';

/** Real, common early-reading words (Reception to Year 2), for wrong choices. */
export const COMMON_WORDS = (
  'the to I no go into he she we me be was you they all are my her said have like so do some come were there little one when out what oh their people ' +
  'looked called asked could water where who again thought through work mouse many laughed because different any eye friends once please ' +
  'it in on up at and can get big mum dad had see look too day play went that this then them with from will for not but his him our your ' +
  'made came make here saw very put house about down back just now by has of is as an if off us old way new man time two three four five ' +
  'red blue cat dog sun run sit hop top pot pen pin bed hen hat bag van fox box zip yes'
).split(' ');

/** Three wrong choices for `word`: other tricky words first, then similar real words. */
export function distractors(word: string, own: string[], r: () => number = Math.random): string[] {
  const w = word.toLowerCase();
  const out: string[] = [];
  const add = (x: string) => { if (out.length < 3 && x.toLowerCase() !== w && !out.some((y) => y.toLowerCase() === x.toLowerCase())) out.push(x); };
  shuffled(own, r).forEach(add);
  const similar = COMMON_WORDS.filter((x) => x[0] === w[0] || x.length === w.length);
  shuffled(similar, r).forEach(add);
  shuffled(COMMON_WORDS, r).forEach(add);
  return out;
}

/** Says the word: the grown-up's recording if there is one, otherwise the tablet's voice. */
async function sayWord(c: Child, word: string): Promise<void> {
  if (!(await playRecording(c.key, word))) await speak(word, { rate: 0.8 });
}

const ROUND = 8;

export function openTricky(parent: HTMLElement, o: { child: Child; rng?: () => number; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  const c = o.child;
  const r = o.rng ?? Math.random;
  let ticket: Ticket | null = null;
  let closed = false;
  const s = shell(parent, { title: 'Tricky Words', icon: ACTIVITY_ICONS.tricky, colour: '#F5A524', cls: 'tricky', young: true, onClose: () => leave() });
  const leave = () => { if (closed) return; closed = true; window.removeEventListener('keydown', onKey); s.close(); o.onClose({ ticket }); };

  const all = activeWords(c.key, 'tricky');
  // Every tricky word from every list (active ones first) can be a wrong choice
  const own = [...new Set([...all, ...listsFor(c.key, 'tricky').flatMap((l) => l.words)])];
  if (!all.length) {
    s.main.replaceChildren(h('div', { class: 'hw-end' }, h('div', { class: 'hw-big', html: ACTIVITY_ICONS.tricky }), h('p', {}, 'No tricky words yet. A grown-up can add Ezra\'s list in the grown-ups area.')));
    void speak('No tricky words yet. Ask a grown-up to add your list.');
    s.setAgain(() => void speak('No tricky words yet. Ask a grown-up to add your list.'));
    return leave;
  }
  const order = practiseOrder(c.key, all);
  const plan: string[] = [];
  while (plan.length < ROUND) plan.push(...order.slice(0, ROUND - plan.length));

  let i = 0, right = 0, wrong = 0, tries = 0, shownAt = 0, locked = false;
  const pips = h('div', { class: 'hw-pips', 'aria-hidden': 'true' });
  for (let k = 0; k < ROUND; k++) pips.append(h('i'));
  s.head.insertBefore(pips, s.head.lastElementChild);
  const big = button({ icon: 'soundOn', aria: 'Say the word again', colour: 'orange', big: true, onClick: () => void sayWord(c, plan[i]) });
  big.classList.add('tricky-replay');
  const cards = h('div', { class: 'tricky-cards' });
  s.main.replaceChildren(h('div', { class: 'tricky-stage' }, big, cards));
  s.setAgain(() => void sayWord(c, plan[i]));

  async function show() {
    locked = false; tries = 0;
    const word = plan[i];
    [...pips.children].forEach((p, k) => p.classList.toggle('now', k === i));
    const choices = shuffled([word, ...distractors(word, own.filter((x) => x.toLowerCase() !== word.toLowerCase()), r)], r);
    cards.replaceChildren(...choices.map((w, k) => {
      const b = h('button', { class: 'tricky-card', type: 'button', 'data-key': String(k + 1), 'data-word': w }, w);
      b.addEventListener('click', () => pickCard(b, w));
      return b;
    }));
    if (i === 0) await speak('Listen, and find the word.');
    if (closed) return;
    shownAt = performance.now();
    await sayWord(c, word);
  }

  function pickCard(b: HTMLElement, w: string) {
    if (locked || closed) return;
    const word = plan[i];
    const secs = (performance.now() - shownAt) / 1000;
    if (w.toLowerCase() === word.toLowerCase()) {
      locked = true;
      b.classList.add('good');
      sfx('coin');
      if (tries === 0) right++; else wrong++;
      recordWord(c.key, word, tries === 0);
      const t = countAnswer(c, tries === 0, secs);
      if (t) { ticket = t; s.toast('You earned a train ticket!'); sfx('cheer'); }
      pips.children[i]?.classList.add(tries === 0 ? 'star' : 'done');
      void speak(['Yes!', 'Well done!', 'Brilliant!', 'You got it!'][Math.floor(r() * 4)]).then(() => setTimeout(next, 300));
      return;
    }
    // Wrong: say it again and make the right card glow
    tries++;
    sfx('oops');
    b.classList.add('bad'); b.setAttribute('disabled', '');
    cards.querySelector<HTMLElement>(`[data-word="${CSS.escape(word)}"]`)?.classList.add('glow');
    void sayWord(c, word);
  }

  function next() {
    if (closed) return;
    i++;
    if (i < ROUND) { void show(); return; }
    const t = countRound(c);
    if (t) ticket = t;
    endCard(s, { right, total: ROUND, ticket, onBack: leave, onAgain: () => { leave(); openTricky(parent, o); } });
  }

  const onKey = (e: KeyboardEvent) => {
    if (closed) return;
    if (e.key === 'Escape') { e.preventDefault(); leave(); return; }
    if (/^[1-4]$/.test(e.key)) cards.querySelector<HTMLButtonElement>(`[data-key="${e.key}"]`)?.click();
    if (e.key === ' ' && document.activeElement === document.body) { e.preventDefault(); void sayWord(c, plan[i]); }
  };
  window.addEventListener('keydown', onKey);
  if (location.search.includes('test')) (window as any).__tricky = { word: () => plan[i], index: () => i, right: () => right };
  void show();
  return leave;
}
