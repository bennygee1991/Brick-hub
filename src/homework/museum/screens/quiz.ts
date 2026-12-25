/** Discover: the pack's quiz. Passing it fills the object with gold and earns its sticker. */
import { right as yay, wrong as boop } from '../juice';
import { sfx } from '../../../core/audio';
import { exhibitFor } from '../../../discovery/exhibits';
import type { DiscoveryPack, OlderQ } from '../../../discovery/types';
import { countRound, endCard, shuffled } from '../../practice';
import { touchProgress } from '../../../family/family';
import { button, h, iconEl } from '../../../ui/dom';
import type { MuseumApp } from '../app';
import { onlyTwo, passMark, quizFor } from '../levels';
import { dayKey } from '../packs';
import { schedule } from '../records';
import { starRow } from './passport';

export function show(app: MuseumApp, p: DiscoveryPack, hello?: string): void {
  const { s, rng: r, alive, later } = app;
  app.up = () => app.go('exhibit', p);
  const plan = app.plan();
  const qs = quizFor(p, exhibitFor(p.id), plan, r);
  let i = 0, right = 0, tries = 0, locked = false, shownAt = 0, ticketNow = false;
  const say = (t: string) => (alive() ? app.say(t) : Promise.resolve());
  const pips = h('div', { class: 'hw-pips', 'aria-hidden': 'true' });
  qs.forEach(() => pips.append(h('i')));
  s.head.insertBefore(pips, s.head.lastElementChild);
  const askEl = h('div', { class: 'hw-asked' });
  const prompt = h('div', { class: 'fr-prompt' });
  const choices = h('div', { class: 'fr-choices' });
  s.main.replaceChildren(h('div', { class: 'fr-quiz disc-quiz', style: `--c:${p.colour}` }, askEl, prompt, choices));
  app.onDigit = (n) => choices.querySelector<HTMLButtonElement>(`[data-key="${n}"]:not([disabled])`)?.click();
  const secs = () => (performance.now() - shownAt) / 1000;

  const choice = (label: HTMLElement | string, ok: boolean, k: number, cls = '') => {
    const b = h('button', { class: `fr-choice ${cls}`, type: 'button', 'data-key': String(k + 1), 'data-right': String(ok) }, label);
    b.addEventListener('click', () => answer(b, ok));
    return b;
  };

  function ask() {
    locked = false; tries = 0; shownAt = performance.now();
    prompt.className = 'fr-prompt';
    [...pips.children].forEach((x, k) => x.classList.toggle('now', k === i));
    const q = qs[i];
    askEl.textContent = q.q;
    app.tell(q.q, i === 0 && hello ? `${hello} ${q.q}` : undefined);
    if (!('kind' in q)) {
      prompt.replaceChildren(button({ icon: 'soundOn', aria: 'Say it again', colour: 'blue', big: true, onClick: () => void say(q.q) }));
      const order = shuffled(q.options.map((_, k) => k), r);
      choices.replaceChildren(...order.map((k, n) => { const opt = q.options[k]; const b = choice(h('span', {}, h('span', { html: opt.pic }), h('small', {}, opt.label)), k === q.answer, n, 'pic'); b.setAttribute('aria-label', opt.label); return b; }));
      return;
    }
    prompt.replaceChildren();
    if (q.kind === 'pick') {
      const order = shuffled(q.options.map((_, k) => k), r);
      choices.replaceChildren(...order.map((k, n) => choice(q.options[k], k === q.answer, n)));
    } else if (q.kind === 'tf') {
      choices.replaceChildren(
        choice(h('span', { class: 'disc-tf' }, iconEl('tick'), 'True'), q.answer === true, 0, 'tf true'),
        choice(h('span', { class: 'disc-tf' }, iconEl('cross'), 'False'), q.answer === false, 1, 'tf false'));
    } else orderQ(q);
  }

  // Tap the steps in the right order
  function orderQ(q: Extract<OlderQ, { kind: 'order' }>) {
    let at = 0;
    const placed = h('ol', { class: 'disc-order' }, ...q.steps.map(() => h('li', {}, '')));
    prompt.replaceChildren(placed);
    prompt.classList.add('wide');
    const tiles = shuffled(q.steps.map((st, k) => ({ st, k })), r).map(({ st, k }, n) => {
      const b = h('button', { class: 'fr-choice disc-step', type: 'button', 'data-key': String(n + 1), 'data-step': String(k), 'data-right': String(k === 0) }, st);
      b.addEventListener('click', () => {
        if (locked) return;
        if (k === at) {
          sfx('tap');
          placed.children[at].textContent = st;
          placed.children[at].classList.add('on');
          b.setAttribute('disabled', ''); b.classList.add('good');
          at++;
          choices.querySelectorAll<HTMLElement>('.disc-step').forEach((x) => { x.classList.remove('glow'); x.setAttribute('data-right', String(Number(x.dataset.step) === at)); });
          if (at === q.steps.length) finishQ(tries === 0, 'Brilliant, all in order!');
          return;
        }
        tries++;
        boop(b);
        if (tries >= plan.hintAfter) choices.querySelector<HTMLElement>(`[data-step="${at}"]`)?.classList.add('glow');
        void say('Not that one yet. What comes next?');
      });
      return b;
    });
    choices.replaceChildren(...tiles);
  }

  function answer(b: HTMLElement, ok: boolean) {
    if (locked) return;
    if (ok) { b.classList.add('good'); finishQ(tries === 0); return; }
    tries++;
    boop(b);
    b.classList.add('bad'); b.setAttribute('disabled', '');
    if (tries >= plan.hintAfter || choices.querySelectorAll('button:not([disabled])').length <= 1) {
      locked = true;
      ticketNow = app.answered(false, secs()) || ticketNow;
      choices.querySelector('[data-right="true"]')?.classList.add('glow');
      pips.children[i]?.classList.add('done');
      void say("Here's the answer.").then(() => later(nextQ, 1400));
    } else void say('Not quite. Try again!');
  }

  function finishQ(first: boolean, cheer?: string) {
    locked = true;
    yay(choices.querySelector<HTMLElement>('.good') ?? choices, first);
    if (first) right++;
    ticketNow = app.answered(first, secs()) || ticketNow;
    pips.children[i]?.classList.add(first ? 'star' : 'done');
    void say(cheer ?? ['Yes!', 'Well done!', 'Brilliant!', 'You got it!'][Math.floor(r() * 4)]).then(() => later(nextQ, 300));
  }

  function nextQ() {
    i++;
    if (i < qs.length) { ask(); return; }
    app.onDigit = null;
    pips.remove();
    const d = app.rec(p);
    d.best = Math.max(d.best, right);
    const need = passMark(qs.length, onlyTwo(qs));
    const passed = right >= need;
    if (passed && !d.passed) schedule(d, 'passed');
    if (passed) { d.passed = dayKey(); app.markStage(p, 'discover'); }
    touchProgress(app.child.key);
    ticketNow = app.gotTicket(countRound(app.child)) || ticketNow;
    const sticker = passed
      ? h('div', { class: 'disc-sticker', style: `--c:${p.colour}` }, h('span', { html: p.icon }), h('b', {}, `${p.title} sticker!`), starRow(app, p))
      : h('p', { class: 'fr-note' }, app.young ? 'Have another go to fill it with gold!' : `Get ${need} right to fill it with gold.`);
    endCard(s, { right, total: qs.length, ticket: app.ticket, ticketJustNow: ticketNow, extra: sticker, headline: passed ? (right === qs.length ? 'Every one right!' : 'You found out!') : undefined, onBack: () => app.go('exhibit', p, 'discover'), onAgain: () => app.go('quiz', p) });
    if (passed) later(() => void app.say(`You earned the ${p.title} sticker!`, { queue: true }), 200);
  }
  ask();
}
