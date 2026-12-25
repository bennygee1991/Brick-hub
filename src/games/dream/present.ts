/** Opening a present for the house: a wrapped box that wobbles, three taps, and out it pops. */
import { sfx, tune } from '../../core/audio';
import { speak } from '../../core/speak';
import { confetti, h, htmlEl } from '../../ui/dom';
import { layered, dress } from '../../homework/spell/sprites';
import { petBody, portraits } from './friends';
import { PETS, type PetKind, type Present } from './progress';

/** One dot of the pictures, in the drawing's own size. */
const K = 0.44;
const BOX = `<svg viewBox="0 0 200 200" class="box" aria-hidden="true"><g class="base">${layered('dream/bits', 'gift_base', 100, 152, K, `<rect x="26" y="84" width="148" height="104" rx="14" fill="#F2729B" stroke="#23324A" stroke-width="5"/><rect x="86" y="84" width="28" height="104" fill="#9EE6C9"/>`)}</g>
<g class="lid">${layered('dream/bits', 'gift_lid', 100, 152, K, `<rect x="14" y="54" width="172" height="40" rx="12" fill="#FFC2A1" stroke="#23324A" stroke-width="5"/><rect x="86" y="54" width="28" height="40" fill="#9EE6C9"/><path d="M100 54C70 8 38 26 52 44c8 10 30 12 48 10 18 2 40 0 48-10 14-18-18-36-48 10z" fill="#9EE6C9" stroke="#23324A" stroke-width="5" stroke-linejoin="round"/>`)}</g></svg>`;

const WORDS: Record<Present, string> = {
  pet: 'A pet! Who would you like to live with you?', 'room:attic': 'A new room! The Attic!', 'set:cottage': 'The Cosy Cottage furniture!', exterior: 'Paint for the outside of your house!',
  'room:treehouse': 'A new room! The Treehouse!', 'set:space': 'The Starry Space furniture!', 'garden:pond_swing': 'A pond and a swing for the garden!', 'set:robot': 'The Robot Lab furniture!',
};

/** Shows the box. `done` is told which pet was chosen, if it was a pet. */
export function openPresent(root: HTMLElement, what: Present, done: (pet?: PetKind) => void): () => void {
  const stage = h('div', { class: 'dream-present', role: 'dialog', 'aria-label': 'A present for your house' }), title = h('h2', {}, 'A present for your house!');
  const box = h('button', { class: 'gift', type: 'button', 'aria-label': 'Open the present' }, htmlEl(BOX));
  let taps = 0, over = false;
  const close = () => { if (over) return; over = true; stage.remove(); };
  const reveal = () => {
    confetti(root, 60);
    sfx('cheer');
    tune([0, 4, 7, 12, 16], { step: 0.1, volume: 0.08 });
    title.textContent = WORDS[what];
    void speak(WORDS[what]);
    if (what !== 'pet') {
      const ok = h('button', { class: 'btn green big', type: 'button' }, 'Hooray!');
      ok.addEventListener('click', () => { close(); done(); });
      box.replaceWith(ok);
      ok.focus();
      return;
    }
    const pets = PETS.map((p) => ({ ...p, o: petBody(p.kind).group })), pics = portraits(pets.map((p) => ({ o: p.o })));
    const row = h('div', { class: 'pets' }, ...pets.map((p, i) => {
      const b = h('button', { type: 'button', 'aria-label': `${p.name} the ${p.kind}` }, pics[i] ? h('img', { src: pics[i], alt: '' }) : null, h('b', {}, p.name));
      b.addEventListener('click', () => { sfx('sparkle'); void speak(`Hello, ${p.name}! Welcome home!`); close(); done(p.kind); });
      return b;
    }));
    box.replaceWith(row);
    (row.firstElementChild as HTMLElement).focus();
  };
  box.addEventListener('click', () => {
    if (taps >= 3) return;
    taps++;
    box.classList.remove('wobble'); void box.offsetWidth; box.classList.add('wobble');
    sfx(taps < 3 ? 'boing' : 'pop');
    if (taps === 3) { box.classList.add('open'); setTimeout(() => { if (!over) reveal(); }, 450); }
  });
  stage.append(title, box);
  root.append(stage);
  dress(box);
  box.focus();
  void speak('A present for your house! Tap it three times!');
  return close;
}
