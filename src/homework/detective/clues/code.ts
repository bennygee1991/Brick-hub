/** Ebony-Rose's ending: crack the homophone code (two sentences, pick the right spelling). */
import { h } from '../../../ui/dom';
import { shuffled } from '../../practice';
import { speak } from '../../speech';
import { HOMOPHONES } from '../bank';
import { dot, step, upper, wordCard, type Kit } from './kit';

export function code(k: Kit, turn: number, done: () => void): void {
  const set = HOMOPHONES[turn % HOMOPHONES.length], two = shuffled(set, k.r).slice(0, 2);
  const one = (i: number) => {
    if (i >= two.length) { done(); return; }
    const [w, gap] = two[i], first = gap.startsWith('___');
    step(k, { top: [dot(i === 0 ? 'These words sound the same. Which spelling fits?' : 'One more to crack the code!'), h('div', { class: 'dt-clue gap code' }, h('small', {}, 'Coded message'), h('b', {}, gap.replace('___', '_____')))],
      options: shuffled(set.map(([x]) => x), k.r).map((x) => ({ el: wordCard(first ? upper(x) : x), right: x === w })),
      ask: () => void speak(gap.replace('___', w)).then(() => { if (k.live()) return speak('Which spelling fits?'); }),
      after: () => speak(gap.replace('___', w)), cls: 'code', done: () => one(i + 1) });
  };
  one(0);
}
