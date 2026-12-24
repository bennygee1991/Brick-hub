/**
 * The Prize Counter: three stepped shelves with every prize and its price on show. A tap brings a prize
 * forward, Penny says what it is and what it costs, and only "Yes please!" pays for it.
 */
import { sfx } from '../../core/audio';
import { isCalm } from '../../core/calm';
import type { Child } from '../../family/family';
import { button, h } from '../../ui/dom';
import { confettiBurst } from '../celebrate';
import { dress as put } from '../../core/spriteImage';
import { award } from '../stickers';
import * as A from './art';
import type { Cabinet, CabinetId } from './cabinets';
import { pennyIn } from './prizeArt';
import { buyPrize, cabinetColour, owned, prizeSticker, prizesFor, wearHat, wrapCabinet, type Prize } from './prizes';
import { arcadeOf, tokensOf } from './state';

export interface CounterOpts {
  child: Child;
  young: boolean;
  cabinets: Cabinet[];
  say(line: string): void;
  back(): void;
  /** The tokens in the jar have changed. */
  paid(): void;
  after(seconds: number, fn: () => void): void;
}

const coins = (n: number) => `${n} ${n === 1 ? 'token' : 'tokens'}`;
const MINE = A.TICK;
const WHERE: Record<Prize['kind'], string> = {
  sticker: "It's in your Sticker Book!", shelf: "It's on your classroom shelf!", garden: "It's in your Brick Town!",
  'penny-hat': 'Shall I wear it?', wrap: 'Which cabinet shall we dress up?',
};

export function buildCounter(o: CounterOpts): { el: HTMLElement; focus(): void } {
  const { child: c, young } = o, prizes = prizesFor(young);
  const el = h('div', { class: 'la-counter' });
  let open: HTMLElement | null = null, paying = false, last: string | null = null;

  const tile = (p: Prize): HTMLElement => {
    const mine = owned(c, p.id), short = p.price - tokensOf(c);
    const b = h('button', { class: `la-prize${mine ? ' mine' : ''}`, type: 'button', 'data-prize': p.id, 'aria-label': `${p.name}. ${mine ? 'Yours!' : coins(p.price)}` },
      h('span', { class: 'la-prize-pic', html: p.art }),
      mine ? h('span', { class: 'la-prize-price' }, h('i', { html: MINE }), 'Yours!') : h('span', { class: 'la-prize-price' }, h('i', { html: A.TOKEN }), String(p.price)),
      !mine && short > 0 ? h('small', { class: 'la-prize-more' }, h('i', { html: A.JAR }), `${short} more`) : null);
    b.addEventListener('click', () => { sfx('tap'); forward(p); });
    return b;
  };

  function draw(): void {
    const n = Math.ceil(prizes.length / (young ? 2 : 3)), rows: Prize[][] = [];
    for (let i = 0; i < prizes.length; i += n) rows.push(prizes.slice(i, i + n));
    const backB = button({ icon: 'back', label: 'Arcade', colour: 'blue', onClick: () => o.back() });
    backB.setAttribute('data-act', 'home');
    el.replaceChildren(
      h('div', { class: 'la-shelves', style: `--cols:${n}` }, ...rows.map((r) => h('div', { class: 'la-shelf' }, ...r.map(tile)))),
      h('div', { class: 'la-counter-foot' }, backB, h('span', { class: 'la-counter-penny', html: pennyIn(arcadeOf(c).hat) }), h('b', {}, 'Prize Counter')));
    open = null;
    void put(el);
  }

  const shut = () => { open?.remove(); open = null; el.querySelector<HTMLElement>(`[data-prize="${last}"]`)?.focus({ preventScroll: true }); };

  /** A prize comes forward, with what there is to do about it. */
  function forward(p: Prize, line?: string): void {
    if (paying) return;
    open?.remove();
    last = p.id;
    const mine = owned(c, p.id), short = p.price - tokensOf(c);
    const no = (label: string) => { const b = button({ label, icon: 'back', colour: 'white', big: true, onClick: shut }); b.setAttribute('data-act', 'no'); return b; };
    const acts: HTMLElement[] = [];
    if (!mine && short <= 0) {
      const yes = button({ label: 'Yes please!', icon: 'tick', colour: 'green', big: true, onClick: () => pay(p) });
      yes.setAttribute('data-act', 'yes'); yes.classList.add('la-big');
      acts.push(no('Not now'), yes);
    } else if (mine && p.kind === 'penny-hat') {
      const on = arcadeOf(c).hat === p.id;
      const wear = button({ label: on ? 'Take it off' : 'Wear it', icon: 'tick', colour: 'green', big: true, onClick: () => { wearHat(c, on ? null : p.id); sfx('sparkle'); draw(); forward(p, on ? 'My own cap again!' : 'How do I look? Ding-ding!'); } });
      wear.setAttribute('data-act', 'wear');
      acts.push(no('Back'), wear);
    } else acts.push(no('Back'));
    const dress = mine && p.kind === 'wrap' ? h('div', { class: 'la-dress' }, ...o.cabinets.map((cab) => {
      const on = arcadeOf(c).wraps?.[cab.id] === p.id;
      const b = h('button', { class: `la-dress-cab${on ? ' on' : ''}`, type: 'button', 'data-wrap': cab.id, 'aria-pressed': String(on), 'aria-label': cab.name }, h('span', { html: A.cabinet(cabinetColour(c, cab), cab.screen) }));
      b.addEventListener('click', () => { sfx('sparkle'); wrapCabinet(c, p.id, on ? null : (cab.id as CabinetId)); forward(p, on ? 'Back to its own colour!' : `${cab.name} looks splendid!`); });
      return b;
    })) : null;
    // A short row of coins to count, for a child who can't read the number
    const row = !mine && young && p.price <= 10 ? h('div', { class: 'la-coinrow', 'aria-hidden': 'true' }, ...Array.from({ length: p.price }, () => h('i', { html: A.TOKEN }))) : null;
    const cost = mine ? h('p', { class: 'la-forward-cost' }, h('i', { html: MINE }), 'Yours!') : h('p', { class: 'la-forward-cost' }, h('i', { html: A.TOKEN }), String(p.price), short > 0 ? h('small', {}, `${coins(short)} more`) : null);
    const words = line ?? (mine ? `Your ${p.name}! ${WHERE[p.kind]}` : short > 0 ? `${p.say} It costs ${coins(p.price)}. ${coins(short)} more and it's yours!` : `${p.say} It costs ${coins(p.price)}. Would you like it?`);
    open = h('div', { class: 'la-forward', role: 'dialog', 'aria-label': p.name },
      h('div', { class: 'la-forward-card' },
        h('div', { class: 'la-forward-pic', html: p.kind === 'penny-hat' ? pennyIn(p.id) : p.art }),
        h('div', { class: 'la-forward-words' }, h('h2', {}, p.name), cost, row, dress, h('div', { class: 'row' }, ...acts))));
    open.addEventListener('click', (e) => { if (e.target === open && !paying) shut(); });
    open.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } });
    el.append(open);
    void put(open);
    (acts[acts.length - 1] as HTMLElement).focus({ preventScroll: true });
    o.say(words);
  }

  /** Pays once, however often it is tapped, then wraps it in a paper bag and hands it over. */
  function pay(p: Prize): void {
    if (paying || !buyPrize(c, p.id)) return;
    paying = true;
    o.paid();
    sfx('coin');
    if (p.kind === 'sticker') award(c, prizeSticker(p.id), { art: p.art, kind: 'special' });
    if (p.kind === 'penny-hat') wearHat(c, p.id);
    const card = open;
    card?.classList.add('paid');
    card?.querySelectorAll('button').forEach((b) => b.setAttribute('disabled', ''));
    const hand = () => { if (!el.isConnected) return; paying = false; sfx('sparkle'); draw(); confettiBurst(el, { amount: 30 }); forward(p, `Here you are! ${p.kind === 'penny-hat' ? 'I love it! Ding-ding!' : WHERE[p.kind]}`); };
    if (isCalm()) { hand(); return; }
    o.after(0.9, hand);
  }

  draw();
  return { el, focus: () => el.querySelector<HTMLElement>('.la-prize')?.focus({ preventScroll: true }) };
}
