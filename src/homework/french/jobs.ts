/**
 * The jobs in French Town: a little real-life scene for each place (buy a
 * croissant, fill the basket, follow directions...), and the one-step errands
 * from Lucie's list, which use the same scenes.
 */
import { sfx } from '../../core/audio';
import { button, h } from '../../ui/dom';
import { shuffled } from '../practice';
import * as A from './art';
import type { Errand } from './errands';
import { OLDER_ROUTES, YOUNG_ROUTES, type Turn } from './route';
import { satnav } from './satnav';
import { en, fr, thenEn, thenFr } from './say';
import { FRENCH_TOPICS } from './topics';
import { ANIMALS, FAMILY, FOOD, FRUIT, FRUIT_PLURAL, LIKES, NUMBERS, THEIRS, bareFamily, colouredAnimals, type FrenchItem, type Place } from './words';

export interface ChooseOpts {
  top: HTMLElement;
  options: { el: HTMLElement; right: boolean; then?: () => Promise<unknown> }[];
  ask: () => void;
  then?: () => Promise<unknown>;
  wrong?: (x: { el: HTMLElement }) => Promise<unknown>;
  done: (firstTry: boolean) => void;
  cls?: string;
  noGiveaway?: boolean;
  /** Every answer is a good one (how you feel, your age): it isn't counted. */
  free?: boolean;
  /** The words this step is about, for the word memory. */
  words?: string[];
  /** Lucie's hand points once only the right one is left. */
  point?: boolean;
}
export interface JobCtx {
  young: boolean; name: string; r: () => number; main: HTMLElement; place: Place;
  /** The harder job, for silver. For a reader: nothing written, just listening. */
  hard: boolean;
  ages: number[];
  /** Every word of the place. */
  pool: FrenchItem[];
  know(firstTry: boolean, ...words: string[]): void;
  /** How many answers this level shows, given the usual number. */
  choices(usual: number): number;
  after(p: Promise<unknown>, ms: number, fn: () => void): void;
  lucie(text: string): HTMLElement;
  setAgain(fn: (() => void) | null): void;
  answer(right: boolean, secs: number): void;
  keys(fn: (e: KeyboardEvent) => void): void;
  choose(o: ChooseOpts): void;
}
/** Which of a place's words are in a sentence ("Je voudrais trois pommes" has "une pomme"). */
export function wordsIn(sentence: string, pool: FrenchItem[]): string[] {
  const bare = (t: string) => t.toLowerCase().replace(/^(un|une|des|le|la|les) |^l'/, '').replace(/ ?[?!.]$/, '').trim();
  const s = ` ${sentence.toLowerCase().replace(/[,.?!]/g, ' ').replace(/\s+/g, ' ')} `;
  return pool.filter((i) => { const b = bare(i.fr); return b.length > 1 && (s.includes(` ${b} `) || s.includes(` ${b}s `) || s.includes(`'${b} `)); }).map((i) => i.fr);
}
export type Step = (next: (ok: boolean) => void) => void;
export const hearBtn = (onClick: () => void) => { const b = button({ icon: 'soundOn', aria: 'Hear it again', colour: 'blue', big: true, onClick }); b.classList.add('ft-hear'); return b; };
const card = (pic: string, text: string, cls = '') => h('button', { class: `ft-opt ${cls}`, type: 'button', lang: 'fr' }, h('span', { html: pic }), text ? h('b', {}, text) : null);
const pic = (p: string, label: string) => h('button', { class: 'ft-opt pic', type: 'button', 'aria-label': label }, h('span', { html: p }));
const scene = (cls: string, ...kids: (HTMLElement | string | null)[]) => h('div', { class: `ft-scene ${cls}` }, ...kids);
const greet = FRENCH_TOPICS.find((t) => t.id === 'greetings')!.items('');
const moods = FRENCH_TOPICS.find((t) => t.id === 'howareyou')!.items('');

/** What the bubble says when nothing is to be read. */
const ECOUTE = 'Écoute !';

export const JOBS: Record<Place['id'], (x: JobCtx) => Step[]> = {
  // Say hello to Lucie / introduce yourself
  ecole: (x) => {
    const lucieSays = (f: string, e: string) => scene('talk', x.lucie(x.hard && !x.young ? ECOUTE : x.young ? e : `${f}  (${e})`));
    const bonjour = greet[0], revoir = greet[2], merci = greet[5];
    if (x.young) return [
      (next) => x.choose({ top: lucieSays('Bonjour !', 'Lucie says: Bonjour! What does it mean?'), ask: () => void fr('Bonjour !'), words: ['Bonjour'],
        options: shuffled([bonjour, revoir, merci], x.r).map((it) => ({ el: pic(it.pic, it.en), right: it === bonjour })), then: () => fr('Bonjour Lucie !'), done: next }),
      (next) => x.choose({ top: lucieSays('Comment ça va ?', 'Lucie asks: Comment ça va? How are you? Tap a face.'), ask: () => void fr('Comment ça va ?'),
        free: true, options: moods.slice(1, 4).map((it) => ({ el: pic(it.pic, it.en), right: true, then: () => fr(it.fr) })), done: next }),
      (next) => x.choose({ top: lucieSays('Au revoir !', 'Now Lucie says: Au revoir! What does it mean?'), ask: () => void fr('Au revoir !'), words: ['Au revoir'],
        options: shuffled([bonjour, revoir, merci], x.r).map((it) => ({ el: pic(it.pic, it.en), right: it === revoir })), then: () => fr('Au revoir Lucie !'), done: next }),
    ];
    let age = 7, like = LIKES[0];
    const myName = `Je m'appelle ${x.name}`;
    return [
      (next) => x.choose({ top: lucieSays("Bonjour ! Comment tu t'appelles ?", "Hello! What's your name?"), ask: () => void fr("Bonjour ! Comment tu t'appelles ?"), words: ["Comment tu t'appelles ?"],
        options: shuffled([myName, "J'ai sept ans", 'Ça va bien, merci'], x.r).map((t) => ({ el: card('', t, 'text'), right: t === myName, then: () => fr(t) })), done: next }),
      (next) => x.choose({ top: lucieSays('Comment ça va ?', 'How are you? Pick how you feel.'), ask: () => void fr('Comment ça va ?'),
        free: true, options: [...moods.slice(1, 4).map((it) => ({ el: card(it.pic, it.fr), right: true, then: () => fr(it.fr) })), { el: card(greet[2].pic, 'Au revoir'), right: false }], done: next }),
      (next) => x.choose({ top: lucieSays('Tu as quel âge ?', 'How old are you?'), ask: () => void fr('Tu as quel âge ?'),
        free: true, options: x.ages.map((n) => ({ el: card('', `J'ai ${NUMBERS[n]} ans`, 'text'), right: true, then: () => { age = n; return fr(`J'ai ${NUMBERS[n]} ans`); } })), done: next }),
      (next) => x.choose({ top: lucieSays("Qu'est-ce que tu aimes ?", 'What do you like?'), ask: () => void fr("Qu'est-ce que tu aimes ?"),
        free: true, options: LIKES.slice(0, 6).map((it) => ({ el: card(it.pic, it.fr.replace("J'aime ", '')), right: true, then: () => { like = it; return fr(it.fr); } })), done: next }),
      (next) => {
        // My card: what was said, written down in French
        const lines = [myName, `J'ai ${NUMBERS[age]} ans`, like.fr];
        const read = () => fr(`${lines.join('. ')}.`);
        x.main.replaceChildren(h('div', { class: 'ft-idcard' }, h('h2', { lang: 'fr' }, 'Ma carte'),
          h('div', { class: 'ft-idcard-in' }, h('span', { html: like.pic }), h('div', { lang: 'fr' }, ...lines.map((l) => h('p', {}, `${l}.`)))),
          h('div', { class: 'row' }, button({ icon: 'soundOn', label: 'Hear it', colour: 'blue', onClick: () => void read() }), button({ icon: 'tick', label: 'Done', colour: 'green', big: true, onClick: () => next(true) }))));
        x.setAgain(() => void read());
        void read();
        (x.main.querySelector('.btn.green') as HTMLElement).focus();
      },
    ];
  },

  // Buy what is wanted at the bakery
  boulangerie: (x) => {
    const shelf = FOOD.slice(0, x.young ? 4 : 6);
    const wants = shuffled(shelf, x.r).slice(0, 3);
    return wants.map((it): Step => (next) => {
      if (x.young) {
        const say = () => fr(`${it.fr} !`);
        x.choose({ top: scene('shop', x.lucie('Lucie would like…'), hearBtn(() => void say())), cls: 'shelf',
          words: [it.fr], ask: () => { void en('Lucie would like'); void thenFr(`${it.fr} !`); },
          options: shelf.map((f) => ({ el: pic(f.pic, f.en), right: f === it })), then: () => fr('Voilà ! Merci !'), done: next });
        return;
      }
      if (x.hard) {
        // Just by listening: a customer asks, and the child finds it on the shelf
        const say = () => fr(`Je voudrais ${it.fr}, s'il vous plaît.`);
        x.choose({ top: scene('shop', x.lucie(ECOUTE), hearBtn(() => void say())), cls: 'shelf', words: [it.fr], ask: () => void say(),
          options: shelf.map((f) => ({ el: pic(f.pic, f.en), right: f === it })), then: () => fr('Voilà ! Merci, au revoir !'), done: next });
        return;
      }
      const ask = (f: typeof it) => `Je voudrais ${f.fr}, s'il vous plaît.`;
      const choices = shuffled([it, ...shuffled(shelf.filter((f) => f !== it), x.r).slice(0, x.choices(3) - 1)], x.r);
      x.choose({ words: [it.fr], top: scene('shop', h('div', { class: 'ft-want' }, h('span', { html: it.pic }), h('b', {}, 'You want this. Ask for it!')), x.lucie('Bonjour ! Vous désirez ?')),
        ask: () => void fr('Bonjour ! Vous désirez ?'),
        options: choices.map((f) => ({ el: card('', ask(f), 'text'), right: f === it })),
        then: () => { void fr(ask(it)); return thenFr('Voilà ! Merci, au revoir !'); }, done: next });
    });
  },

  // Fill the basket with the right number of fruit
  marche: (x) => {
    const fruit = FRUIT.slice(0, x.young ? 4 : 6);
    const rounds = shuffled(fruit, x.r).slice(0, 3).map((f, k) => ({ f, n: x.young ? [3, 2, 5][k] : [4, 7, 6][k] }));
    return rounds.map(({ f, n }): Step => {
      const want = `${NUMBERS[n]} ${FRUIT_PLURAL[f.fr]}`;
      return basketStep(x, fruit, f, n, x.young ? `${want} !` : `Je voudrais ${want}, s'il vous plaît.`, `Read and listen: ${want}`, `${want}. Merci !`);
    });
  },

  // Find the animal in the park (Year 3: the animal of the right colour)
  parc: (x) => {
    const all = parkAnimals(x.young);
    return shuffled(all, x.r).slice(0, x.young ? 3 : x.hard ? 5 : 4).map((t) => parkStep(x, all, t.label));
  },

  // Follow the directions to the station, on a map that turns so you always face up
  gare: (x) => {
    return stationSteps(x, shuffled(x.young ? YOUNG_ROUTES : OLDER_ROUTES, x.r)[0]);
  },

  // Who is who in the family?
  maison: (x) => {
    const fam = FAMILY.slice(0, x.young ? 3 : 7);
    const picks = shuffled(fam, x.r).slice(0, x.young ? 3 : 4);
    return picks.map((p, k): Step => (next) => {
      if (x.young || x.hard || k % 2 === 0) {
        wallStep(x, fam, p)(next);
        return;
      }
      // Year 3: the person glows; pick what to say
      const options = shuffled([p, ...shuffled(fam.filter((f) => f !== p), x.r).slice(0, 2)], x.r);
      x.choose({ top: scene('home-top', h('div', { class: 'ft-want' }, h('span', { html: p.pic }), h('b', {}, 'Who is this?')), x.lucie('Qui est-ce ? (Who is it?)')),
        words: [p.fr], ask: () => void fr('Qui est-ce ?'),
        options: options.map((f) => ({ el: card('', THEIRS[f.fr] ?? `C'est ${bareFamily(f.fr)}`, 'text'), right: f === p })),
        then: () => fr(THEIRS[p.fr]), done: next });
    });
  },
};

/** Put the right number of one thing in the basket. */
function basketStep(x: JobCtx, items: FrenchItem[], f: FrenchItem, n: number, line: string, read: string, thanks: string): Step {
  return (next) => {
    const say = () => fr(line);
    let got = 0, slips = 0;
    const t0 = performance.now();
    const basket = h('div', { class: 'ft-basket', 'aria-live': 'polite', 'aria-label': 'The basket', 'data-n': String(n) });
    const count = h('b', { class: 'ft-count' }, '0');
    const stall = items.map((g) => {
      const b = pic(g.pic, g.en);
      b.setAttribute('data-right', String(g === f));
      b.addEventListener('click', () => {
        if (g !== f) { slips++; sfx('wobble'); void fr(`Non, ${g.fr}.`); void thenEn(x.young ? 'Listen again!' : 'Not that one.'); void thenFr(line); return; }
        if (got >= 10) return;
        got++; sfx('pop'); void fr(NUMBERS[got]);
        basket.append(h('span', { class: 'ft-in', html: g.pic }));
        count.textContent = String(got);
      });
      return b;
    });
    const undo = button({ icon: 'back', label: 'Take one out', colour: 'white', onClick: () => { if (!got) return; got--; basket.lastElementChild?.remove(); count.textContent = String(got); } });
    const done = button({ icon: 'tick', label: 'Voilà !', colour: 'green', big: true, onClick: () => {
      if (got === n) {
        x.answer(slips === 0, (performance.now() - t0) / 1000); x.know(slips === 0, f.fr); sfx('coin');
        x.after(fr(thanks), 400, () => next(slips === 0));
      } else {
        slips++; sfx('wobble');
        void en(got < n ? (x.young ? 'More please!' : 'Not enough yet. Count them again.') : (x.young ? 'Too many!' : 'Too many. Take some out.')); void thenFr(line);
      }
    } });
    x.main.replaceChildren(h('div', { class: 'ft-job market' },
      scene('shop', x.lucie(x.young ? 'Listen! How many?' : x.hard ? ECOUTE : read), hearBtn(() => void say())),
      h('div', { class: 'ft-stall' }, ...stall),
      h('div', { class: 'ft-basket-row' }, basket, count),
      h('div', { class: 'row' }, undo, done)));
    x.setAgain(() => void say());
    void say();
    x.keys((e) => { if (/^[1-6]$/.test(e.key)) stall[Number(e.key) - 1]?.click(); if (e.key === 'Backspace') undo.click(); });
    stall[0].focus();
  };
}

/** One errand from Lucie's list: a single step of the place's job, about the errand's own words. */
export function errandStep(x: JobCtx, e: Errand): Step {
  const say = () => fr(e.say.fr);
  const some = (pool: FrenchItem[], it: FrenchItem, usual: number) => shuffled([it, ...shuffled(pool.filter((p) => p !== it && p.pic !== it.pic), x.r).slice(0, x.choices(usual) - 1)], x.r);
  const top = () => { const b = x.lucie(x.young ? 'Listen!' : e.say.fr); return scene('shop', b, hearBtn(() => void say())); };
  switch (e.kind) {
    case 'buy': {
      const shelf = FOOD.slice(0, x.young ? 4 : 6), it = FOOD.find((f) => f.fr === e.what)!;
      if (!x.young) return basketStep(x, shelf, it, e.n ?? 2, e.say.fr, e.say.fr, 'Voilà ! Merci !');
      return (next) => x.choose({ top: top(), cls: 'shelf', words: e.words, ask: () => void say(), options: shelf.map((f) => ({ el: pic(f.pic, f.en), right: f === it })), then: () => fr('Voilà ! Merci !'), done: next });
    }
    case 'basket': {
      const it = FRUIT.find((f) => f.fr === e.what)!;
      return basketStep(x, FRUIT.slice(0, x.young ? 4 : 6), it, e.n ?? 3, e.say.fr, e.say.fr, `${NUMBERS[e.n ?? 3]} ${FRUIT_PLURAL[it.fr]}. Merci !`);
    }
    case 'find': {
      // A plain "le chat" is any cat, so then there is only one of each animal
      const col = colouredAnimals().some((a) => a.label === e.what);
      return parkStep(x, col ? parkAnimals(false) : parkAnimals(true), e.what);
    }
    case 'route': {
      const d: Turn = e.what === 'à gauche' ? 'gauche' : e.what === 'à droite' ? 'droite' : 'droit';
      return stationSteps(x, [d])[0];
    }
    case 'who': {
      const fam = FAMILY.slice(0, x.young ? 3 : 7), it = FAMILY.find((f) => f.fr === e.what)!;
      return wallStep(x, fam, it);
    }
    case 'listen': {
      const all = x.pool.filter((i) => i.pic), it = all.find((i) => i.fr === e.what)!;
      return (next) => x.choose({ top: top(), words: e.words, ask: () => void say(), options: some(all, it, 4).map((i) => ({ el: pic(i.pic, i.en), right: i === it })), then: () => fr('Très bien !'), done: next });
    }
  }
}

const SPOTS = [[8, 58], [30, 66], [54, 60], [76, 64], [18, 26], [44, 30], [70, 24], [86, 40], [62, 44], [36, 46], [6, 40], [90, 70]];
type ParkAnimal = { k: string; col: string; label: string; en: string; art: string };
/** One of each animal, or two colours of each. */
const parkAnimals = (plain: boolean): ParkAnimal[] => (plain
  ? (['chien', 'chat', 'canard', 'oiseau', 'lapin', 'poisson'] as const).map((k, i) => ({ k, col: '', label: ANIMALS[i].fr, en: ANIMALS[i].en, art: ANIMALS[i].pic }))
  : colouredAnimals());
const placedIn = new WeakMap<ParkAnimal[], (ParkAnimal & { at: number[] })[]>();
function parkStep(x: JobCtx, all: ParkAnimal[], label: string): Step {
  // Everyone stays where they are for the whole job
  if (!placedIn.has(all)) placedIn.set(all, shuffled(all, x.r).map((a, i) => ({ ...a, at: SPOTS[i % SPOTS.length] })));
  const placed = placedIn.get(all)!, t = all.find((a) => a.label === label)!;
  const say = () => fr(`Trouve ${t.label} !`);
  return (next) => x.choose({ top: scene('park-top', x.lucie(x.young ? 'Find it in the park!' : x.hard ? ECOUTE : t.col ? 'Trouve… (Find…) Listen for the colour!' : 'Trouve… (Find…)'), hearBtn(() => void say())),
    cls: 'park', words: [ANIMALS.find((a) => t.label.startsWith(a.fr))!.fr, ...(t.col ? [t.col] : [])], ask: () => void say(), noGiveaway: false,
    options: placed.map((a) => ({ el: h('button', { class: 'ft-animal', type: 'button', 'aria-label': a.en, style: `left:${a.at[0]}%;top:${a.at[1]}%` }, h('span', { html: a.art })), right: a.label === label })),
    wrong: () => fr(x.young ? 'Non !' : 'Non, écoute !'),
    then: () => fr(`Bravo ! C'est ${t.label}.`), done: next });
}

function stationSteps(x: JobCtx, route: Turn[]): Step[] {
  const say = { gauche: 'Tournez à gauche !', droite: 'Tournez à droite !', droit: 'Allez tout droit !' };
  const map = satnav(route, { straight: !x.young, step: () => sfx('land') });
  const arrows = [
    { d: 'gauche', it: A.LEFT, label: x.young || x.hard ? '' : 'à gauche', en: 'left' },
    { d: 'droit', it: A.STRAIGHT, label: x.young || x.hard ? '' : 'tout droit', en: 'straight on' },
    { d: 'droite', it: A.RIGHT, label: x.young || x.hard ? '' : 'à droite', en: 'right' },
  ].filter((a) => !x.young || a.d !== 'droit');
  return route.map((d, k): Step => (next) => {
    const tell = () => fr(say[d]);
    x.choose({ top: h('div', { class: 'ft-map-wrap' }, map.el, x.lucie(x.young ? 'Listen: left or right?' : x.hard ? ECOUTE : 'Listen, then go that way to the station.')),
      cls: 'station', ask: () => void tell(), point: true, words: [{ gauche: 'à gauche', droite: 'à droite', droit: 'tout droit' }[d]],
      options: arrows.map((a) => { const el = card(a.it, a.label, `arrow ${a.d}`); el.setAttribute('aria-label', a.en); return { el, right: a.d === d }; }),
      then: () => { const walked = map.go(); return fr(k === route.length - 1 ? 'Voilà la gare !' : 'Oui !').then(() => walked); }, done: next });
  });
}

/** "Où est maman ?" Find someone in the photos on the wall. */
function wallStep(x: JobCtx, fam: FrenchItem[], p: FrenchItem): Step {
  const say = () => fr(`Où est ${p.fr} ?`);
  return (next) => x.choose({ top: scene('home-top', x.lucie(x.young ? 'Where is…? Tap them!' : x.hard ? ECOUTE : 'Où est… ? (Where is…?)'), hearBtn(() => void say())),
    cls: 'family', words: [p.fr], ask: () => void say(),
    options: fam.map((f) => ({ el: h('button', { class: 'ft-frame', type: 'button', 'aria-label': f.en }, h('span', { html: f.pic })), right: f === p })), then: () => fr(THEIRS[p.fr]), done: next });
}
