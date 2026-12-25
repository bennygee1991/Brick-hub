/**
 * A Mystery Crate: a finished exhibit come back to be remembered. Three quick
 * questions and one thing to find, and every one tears a strip of tape off.
 * It always opens in the end. If it was hard, it just comes back sooner.
 */
import { sfx } from '../../../core/audio';
import { exhibitFor, GALLERIES, sceneFor } from '../../../discovery/exhibits';
import { H, SPOT_R, W } from '../../../discovery/scenes';
import type { DiscoveryPack, OlderQ, YoungQ } from '../../../discovery/types';
import { touchProgress } from '../../../family/family';
import { button, h, iconEl } from '../../../ui/dom';
import { confettiBurst, fanfare } from '../../celebrate';
import { countRound, shuffled } from '../../practice';
import type { MuseumApp } from '../app';
import { findIds, quizFor } from '../levels';
import { cratesToday, schedule } from '../records';

type Quick = { q: string; card: number; options: { label: string; pic?: string }[]; answer: number };
export const galleryColour = (id: string): string => GALLERIES.find((g) => g.id === exhibitFor(id)?.gallery)?.colour ?? '#C9A7FF';
export const CRATE_QUESTIONS = 3;

/** Quick questions only: putting steps in order waits for the exhibit's own quiz. */
export function crateQuestions(qs: (YoungQ | OlderQ)[]): Quick[] {
  return qs.flatMap((q): Quick[] => {
    if (!('kind' in q)) return [{ q: q.q, card: q.card, options: q.options, answer: q.answer }];
    if (q.kind === 'pick') return [{ q: q.q, card: q.card, options: q.options.map((label) => ({ label })), answer: q.answer }];
    if (q.kind === 'tf') return [{ q: q.q, card: q.card, options: [{ label: 'True' }, { label: 'False' }], answer: q.answer ? 0 : 1 }];
    return [];
  }).slice(0, CRATE_QUESTIONS);
}

const INK = '#23324A';
const crateArt = (strips: number) => `<svg viewBox="0 0 160 140" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><g class="lid"><path d="M10 40h140v18H10z" fill="#D9A066" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g><path d="M18 58h124v74H18z" fill="var(--g)" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M18 82h124M18 107h124" stroke="${INK}" stroke-width="2" opacity=".25"/><circle cx="80" cy="95" r="23" fill="#FFF8EC" stroke="${INK}" stroke-width="3"/><text x="80" y="107" font-size="34" font-weight="800" text-anchor="middle" fill="${INK}">?</text>${Array.from({ length: strips }, (_, k) => `<path class="tape" data-k="${k}" d="M${28 + k * 31} 34h13v42l-6.500-5-6.500 5z" fill="#FFF1A8" stroke="#D9A066" stroke-width="2"/>`).join('')}</svg>`;

export function show(app: MuseumApp, p: DiscoveryPack): void {
  const { s, rng: r, young } = app;
  app.up = () => app.go('hall');
  const plan = app.plan(), e = exhibitFor(p.id), sc = e && sceneFor(p.id);
  const qs = crateQuestions(quizFor(p, e, plan, r));
  const spotId = e && sc ? shuffled(findIds(e, plan), r)[0] : null;
  const total = qs.length + (spotId ? 1 : 0);
  let i = 0, right = 0, tries = 0, shownAt = 0, locked = false;
  const crate = h('div', { class: 'mu-crate', style: `--g:${galleryColour(p.id)}`, html: crateArt(total) });
  const ask = h('div', { class: 'hw-asked mu-ask', 'aria-live': 'polite' });
  const area = h('div', { class: 'mu-crate-area' });
  const peek = h('div', { class: 'mu-crate-peek' });
  s.main.replaceChildren(h('div', { class: 'mu-crate-play' }, h('div', { class: 'mu-crate-left' }, crate, peek), h('div', { class: 'mu-crate-right' }, ask, area)));
  app.onDigit = (n) => area.querySelectorAll<HTMLButtonElement>('button')[n - 1]?.click();

  function put(text: string, hello?: string) {
    tries = 0; locked = false; shownAt = performance.now(); peek.replaceChildren();
    ask.textContent = text;
    app.tell(text, hello ? `${hello} ${text}` : undefined);
  }
  /** The card that knows: its picture, to look at again. */
  function peekAt(card: number) {
    const cd = p.cards[card];
    peek.replaceChildren(h('span', { html: cd.pic }), h('b', {}, (young ? cd.young : cd.older).title));
  }
  function wrong(card: number | null, glow: HTMLElement | null) {
    tries++; sfx('oops');
    if (tries >= plan.hintAfter) { glow?.classList.add('glow'); if (card !== null) peekAt(card); }
    void app.say(tries >= plan.hintAfter ? 'Here it is. Tap the glowing one.' : 'Not quite. Try again!');
  }
  function gotIt(quiz: boolean) {
    if (locked) return;
    locked = true;
    if (quiz && tries === 0) right++;
    app.answered(tries === 0, (performance.now() - shownAt) / 1000);
    crate.querySelector(`.tape[data-k="${i}"]`)?.classList.add('torn');
    sfx('rustle'); sfx('coin');
    i++;
    if (i < total) void app.say(['Yes!', 'Rip! Well done!', 'You remembered!'][i % 3]).then(() => app.later(next, 350));
    else app.later(open, 700);
  }
  function next() {
    const hello = i === 0 ? (young ? "Let's open the crate!" : "What's inside? Answer to tear off the tape.") : undefined;
    if (i < qs.length) {
      const q = qs[i];
      put(q.q, hello);
      const pics = q.options.some((o) => o.pic);
      const btns = q.options.map((o, k) => {
        const b = h('button', { class: `fr-choice ${pics ? 'pic' : ''}`, type: 'button', 'data-right': String(k === q.answer), 'aria-label': o.label }, h('span', {}, o.pic ? h('span', { html: o.pic }) : null, pics ? h('small', {}, o.label) : o.label));
        b.addEventListener('click', () => {
          if (locked) return;
          if (k === q.answer) { b.classList.add('good'); gotIt(true); return; }
          b.classList.add('bad'); b.setAttribute('disabled', '');
          wrong(q.card, area.querySelector('[data-right="true"]'));
        });
        return b;
      });
      area.replaceChildren(h('div', { class: 'fr-choices' }, ...(q.options[0].label === 'True' ? btns : shuffled(btns, r))));
      return;
    }
    const target = sc!.spots.find((x) => x.id === spotId)!;
    put(young ? `Can you find ${target.name}?` : `Look closely. Find ${target.name}.`, hello);
    const spots = sc!.spots.map((x) => {
      const b = h('button', { class: 'mu-spot', type: 'button', 'aria-label': x.name, 'data-right': String(x.id === spotId), style: `left:${(x.x / W) * 100}%;top:${(x.y / H) * 100}%;width:${((SPOT_R * 2) / W) * 100}%` });
      b.addEventListener('click', () => {
        if (locked) return;
        if (x.id === spotId) { b.classList.remove('glow'); b.classList.add('found'); gotIt(false); return; }
        wrong(null, area.querySelector('[data-right="true"]'));
      });
      return b;
    });
    area.replaceChildren(h('div', { class: 'mu-scene' }, h('div', { html: sc!.svg }), ...spots));
  }

  function open() {
    app.onDigit = null;
    const d = app.rec(p), well = right >= Math.min(2, qs.length);
    schedule(d, well ? 'well' : 'again');
    touchProgress(app.child.key);
    app.gotTicket(countRound(app.child));
    const more = cratesToday(app.child)[0];
    const words = well ? (young ? `It's ${p.title}! You remembered!` : `${p.title}! You remembered it well. It's back in its case, all shiny.`)
      : (young ? `It's ${p.title}! Let's peek at it again soon!` : `${p.title}! Let's peek at it again soon.`);
    const buttons = [
      button({ icon: 'home', label: 'Museum', colour: 'blue', big: true, onClick: () => app.go('hall') }),
      more ? button({ icon: 'play', label: young ? 'Next crate!' : 'Open the next crate', colour: 'green', big: true, onClick: () => app.go('crate', more) })
        : button({ icon: 'play', label: 'Visit it', colour: 'green', big: true, onClick: () => app.go('exhibit', p) }),
    ];
    crate.classList.add('open');
    s.main.replaceChildren(h('div', { class: 'mu-crate-end', style: `--c:${p.colour}` }, h('div', { class: 'mu-crate-show' }, crate, h('span', { class: 'mu-crate-prize', html: p.icon })), h('h2', {}, p.title), h('div', { class: 'hw-stars' }, ...Array.from({ length: Math.max(1, right) }, () => iconEl('star'))), app.bubble(words), h('div', { class: 'row' }, ...buttons)));
    fanfare('part'); sfx('sparkle'); confettiBurst(s.box, { amount: 40 });
    app.tell(words);
    buttons[0].focus();
  }
  next();
}
