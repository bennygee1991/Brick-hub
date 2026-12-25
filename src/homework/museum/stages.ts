/**
 * The Museum's hands-on stages: Investigate (find the parts, then predict),
 * Experiment (a lab), and Create (put in order, sort, or design). Each draws
 * into the shell's main area and calls `done` when the child has finished.
 * Everything is big buttons, so it works by touch and by keyboard.
 */
import type { CurioVoice } from './curioLines';
import { right as yay, wrong as boop } from './juice';
import { sfx } from '../../core/audio';
import { DESIGNS } from '../../discovery/designs';
import { orderSteps, sceneFor, sortItems, type Create, type Exhibit } from '../../discovery/exhibits';
import { H, SPOT_R, W } from '../../discovery/scenes';
import { button, h, iconEl } from '../../ui/dom';
import { confettiBurst } from '../celebrate';
import { shuffled, type Shell } from '../practice';
import { CURIO } from './curio';
import { LAB_MAX, LAB_NEED, LABS } from './labs';
import { findIds, type MuseumPlan } from './levels';
import { CHART_ROWS, chartFor, chartSvg, pageEl, rowFor, rowsFor, stickerRow } from './notebook';

export interface StageCtx {
  s: Shell;
  /** Short spoken words (Ezra always; Ebony-Rose when she has the most help). */
  young: boolean;
  /** What this child's learning level changes. */
  plan: MuseumPlan;
  r: () => number;
  /** One of Curio's lines for this moment. */
  curio: CurioVoice;
  /** False once the stage has been left: nothing may draw or speak after that. */
  alive(): boolean;
  /** A timer that goes when the stage is left. */
  later(fn: () => void, ms: number): void;
  say(t: string): void;
  /** One answer: right first time or not, and how long it took (for goals and tickets). */
  answered(first: boolean, secs: number): void;
  /** Something new was tried: it goes in the saved Experiment Notebook. */
  note(key: string): void;
  /** The stage is finished; `made` is what the child made, for My Museum. */
  done(made?: number[]): void;
}

const curioSays = (text: string) => h('div', { class: 'mu-curio-says' }, h('span', { class: 'mu-curio-mini', html: CURIO }), h('p', {}, text));

// ---------------------------------------------------------------- Investigate: find the parts
export function investigate(x: StageCtx, e: Exhibit): void {
  const sc = sceneFor(e.pack)!;
  const ids = findIds(e, x.plan);
  let i = 0, tries = 0, shownAt = performance.now();
  const ask = h('div', { class: 'hw-asked mu-ask', 'aria-live': 'polite' });
  const note = h('div', { class: 'mu-lab-note', role: 'status' });
  const btns = sc.spots.map((sp) => {
    const b = h('button', { class: 'mu-spot', type: 'button', 'aria-label': sp.name, style: `left:${(sp.x / W) * 100}%;top:${(sp.y / H) * 100}%;width:${((SPOT_R * 2) / W) * 100}%` });
    b.addEventListener('click', () => tap(sp.id, b));
    return b;
  });
  const scene = h('div', { class: 'mu-scene' }, h('div', { html: sc.svg }), ...btns);
  // Curio is looking too, and what a big eye he has
  const peer = h('div', { class: 'mu-peer curio-peers', 'aria-hidden': 'true', html: CURIO });
  x.s.main.replaceChildren(h('div', { class: 'mu-stage mu-investigate' }, ask, scene, note, peer));
  const nameOf = (id: string) => sc.spots.find((s) => s.id === id)!.name;
  const show = () => {
    tries = 0; shownAt = performance.now();
    const t = x.young ? `Can you find ${nameOf(ids[i])}?` : `Look closely. Find ${nameOf(ids[i])}.`;
    ask.textContent = t; x.say(t);
    x.s.setAgain(() => x.say(t));
  };
  function tap(id: string, b: HTMLElement) {
    if (i >= ids.length) return;
    if (id === ids[i]) {
      yay(b, tries === 0);
      btns.forEach((q) => q.classList.remove('glow'));
      b.classList.add('found');
      b.append(h('span', { class: 'mu-spot-label' }, nameOf(id).replace(/^(the|a|an|some) /, '')));
      x.answered(tries === 0, (performance.now() - shownAt) / 1000);
      i++;
      const t = x.curio.line('rightAnswer');
      note.textContent = t;
      if (i < ids.length) { x.say(t); x.later(show, 900); }
      else { x.say(x.curio.line('allFound')); x.later(() => predict(x, e), 1100); }
      return;
    }
    tries++;
    boop(b);
    const t = `That's ${nameOf(id)}. Find ${nameOf(ids[i])}.`;
    note.textContent = t; x.say(t);
    if (tries === x.plan.hintAfter) x.say(`${t} ${x.curio.line('hint')}`);
    if (tries >= x.plan.hintAfter) btns[sc.spots.findIndex((s) => s.id === ids[i])].classList.add('glow');
  }
  show();
  btns[0]?.focus();
}

// ---------------------------------------------------------------- Investigate: predict
function predict(x: StageCtx, e: Exhibit): void {
  const pr = e.predict;
  const q = x.young ? pr.q.young : pr.q.older;
  const shownAt = performance.now();
  const opts = pr.options.map((o, k) => {
    const b = h('button', { class: 'fr-choice pic mu-predict-opt', type: 'button', 'aria-label': o.label, 'data-right': String(k === pr.answer) }, h('span', {}, h('span', { html: o.pic }), h('small', {}, o.label)));
    b.addEventListener('click', () => pick(k));
    return b;
  });
  x.s.main.replaceChildren(h('div', { class: 'mu-stage mu-predict' },
    h('div', { class: 'mu-badge' }, iconEl('star'), x.young ? 'What do you think?' : 'Make a prediction'),
    h('div', { class: 'hw-asked mu-ask' }, q),
    h('div', { class: 'fr-choices' }, ...shuffled(opts, x.r))));
  x.s.setAgain(() => x.say(q));
  x.say(q);
  opts[0].focus();
  let picked = false;
  function pick(k: number) {
    if (picked) return; picked = true;
    const ok = k === pr.answer;
    if (ok) yay(opts[k]); else sfx('tap');
    // A prediction is a guess: having a go is what counts, so it is never a wrong answer
    x.answered(true, (performance.now() - shownAt) / 1000);
    opts.forEach((b, n) => { b.setAttribute('disabled', ''); if (n === pr.answer) b.classList.add('good'); });
    const head = x.curio.line(ok ? 'predictionRight' : 'prediction');
    const res = x.young ? pr.result.young : pr.result.older;
    const next = button({ icon: 'play', label: 'Next', colour: 'green', big: true, onClick: () => x.done() });
    x.s.main.querySelector('.mu-predict')!.append(h('div', { class: 'mu-result' }, curioSays(`${head} ${res}`), h('div', { class: 'row' }, next)));
    x.say(`${head} ${res}`);
    next.focus();
  }
}

// ---------------------------------------------------------------- Experiment
export function experiment(x: StageCtx, e: Exhibit): void {
  const ex = e.experiment;
  const seen = new Set<string>();
  const need = Math.min(LAB_NEED[ex.lab] + (x.plan.stretch ? 1 : 0), LAB_MAX[ex.lab]);
  const how = x.young ? ex.how.young : ex.how.older;
  const found = button({ icon: 'star', label: 'What did we find out?', colour: 'green', big: true, onClick: () => finding() });
  found.hidden = true;
  const count = h('div', { class: 'mu-tries', 'aria-live': 'polite' });
  // The notebook beside the lab: a row for every new thing tried
  const page = h('div', { class: 'mu-nb-page' });
  const chartBtn = button({ icon: 'star', label: 'Make my chart!', colour: 'orange', big: true, onClick: () => drawChart() });
  const stick = button({ icon: 'plus', label: 'Stick it in!', colour: 'orange', big: true, onClick: () => stickIn() });
  const foot = h('div', { class: 'row' }, x.young ? stick : chartBtn);
  const book = h('div', { class: `mu-nb ${x.young ? 'young' : ''}` }, h('b', { class: 'mu-nb-title' }, x.young ? 'My notebook' : 'Experiment Notebook'), page, foot);
  let stuck = 0, charted = false;
  const canChart = () => !x.young && !!chartFor(ex.lab, [...seen]);
  // At Extend the chart comes first, whenever these results can make one
  const chartFirst = () => x.plan.stretch && !charted && canChart();
  const update = () => {
    count.textContent = seen.size < need ? `Tried ${seen.size} of ${need}` : chartFirst() ? 'Now make your chart!' : 'Ready!';
    if (seen.size >= need && !chartFirst() && found.hidden) { found.hidden = false; sfx('coin'); }
    if (chartFirst()) found.hidden = true;
    chartBtn.hidden = charted || !canChart();
    stick.hidden = stuck >= seen.size;
  };
  const drawPage = () => {
    if (!x.young) {
      const rows = rowsFor(ex.lab, [...seen]).length;
      page.replaceChildren(pageEl(ex.lab, [...seen], false), ...(!charted && !chartFor(ex.lab, [...seen]) && x.plan.level >= 3 && ex.lab in { grow: 1, shadow: 1, planets: 1, magnet: 1 } && rows < CHART_ROWS ? [h('small', {}, `${CHART_ROWS} tries make a bar chart.`)] : []));
      return;
    }
    page.replaceChildren(h('div', { class: 'mu-nb-stickers' }, ...rowsFor(ex.lab, [...seen]).map((r, k) => { const el = stickerRow(r); if (k >= stuck) el.classList.add('loose'); return el; })));
  };
  function stickIn() {
    stuck = seen.size; sfx('block'); x.later(() => sfx('pop'), 90);
    page.querySelectorAll('.loose').forEach((el) => { el.classList.remove('loose'); el.classList.add('thunk'); });
    x.say('Stuck in your notebook!');
    update();
    (found.hidden ? lab.querySelector<HTMLElement>('button') : found)?.focus();
  }
  function drawChart() {
    const c = chartFor(ex.lab, [...seen]);
    if (!c) return;
    charted = true; sfx('sparkle');
    const asked = performance.now();
    let missed = false, done = false;
    const note = h('div', { class: 'mu-lab-note', role: 'status' });
    const opts = shuffled(c.options, x.r).map((o) => {
      const b = h('button', { class: 'mu-opt mu-chart-opt', type: 'button', 'data-right': String(o.right) }, h('b', {}, o.label));
      b.addEventListener('click', () => {
        if (done) return;
        if (!o.right) { missed = true; boop(b); b.setAttribute('disabled', ''); note.textContent = 'Look along the tops of the bars again.'; x.say('Look along the tops of the bars again.'); return; }
        done = true; yay(b, !missed); b.classList.add('good');
        x.answered(!missed, (performance.now() - asked) / 1000);
        note.textContent = 'Yes! You read your own chart.'; x.say('Yes! You read your own chart.');
        if (!missed) confettiBurst(x.s.box, { amount: 24 });
        update(); if (!found.hidden) found.focus();
      });
      return b;
    });
    book.classList.add('charted');
    page.replaceChildren(h('div', { class: 'mu-chart', html: chartSvg(c) }), h('div', { class: 'mu-chart-q' }, h('b', {}, c.q), h('div', { class: 'mu-opts' }, ...opts), note));
    x.say(c.q);
    update();
    book.scrollIntoView?.({ block: 'nearest' });
    opts[0].focus();
  }
  const lab = LABS[ex.lab]({ young: x.young, say: x.say, seen: (k) => {
    const fresh = !seen.has(k) && !!rowFor(ex.lab, k);
    seen.add(k);
    if (fresh) { x.note(k); if (!charted) drawPage(); }
    update();
  } });
  x.s.main.replaceChildren(h('div', { class: 'mu-stage mu-experiment' },
    h('div', { class: 'mu-badge' }, iconEl('star'), x.curio.line('experimentStart')),
    h('div', { class: 'hw-asked mu-ask' }, how), h('div', { class: 'mu-exp-row' }, h('div', { class: 'mu-exp-lab' }, lab, h('div', { class: 'row mu-exp-foot' }, count, found)), book)));
  drawPage(); update();
  x.s.setAgain(() => x.say(how));
  x.say(how);
  lab.querySelector<HTMLElement>('button')?.focus();
  function finding() {
    const t = x.young ? ex.found.young : ex.found.older;
    const done = button({ icon: 'tick', label: 'Done', colour: 'green', big: true, onClick: () => x.done() });
    x.s.main.replaceChildren(h('div', { class: 'mu-stage mu-found' },
      h('div', { class: 'mu-badge' }, iconEl('star'), 'What we found out'),
      curioSays(t), h('div', { class: 'row' }, done)));
    x.s.setAgain(() => x.say(t));
    x.say(`${x.curio.line('foundOut')} ${t}`);
    done.focus();
  }
}

// ---------------------------------------------------------------- Create
export function create(x: StageCtx, e: Exhibit): void {
  const cr = e.create;
  const ask = x.young ? cr.ask.young : cr.ask.older;
  x.s.setAgain(() => x.say(ask));
  x.say(ask);
  if (cr.kind === 'order') orderTask(x, cr, ask);
  else if (cr.kind === 'sort') sortTask(x, cr, ask);
  else designTask(x, cr, ask);
}

function wrapCreate(title: string, ask: string, ...kids: HTMLElement[]) {
  return h('div', { class: 'mu-stage mu-create' }, h('div', { class: 'mu-badge' }, iconEl('star'), title), h('div', { class: 'hw-asked mu-ask' }, ask), ...kids);
}

function finished(x: StageCtx, title: string, show: HTMLElement, made: number[]) {
  sfx('cheer');
  const keep = button({ icon: 'tick', label: x.young ? 'Put it in my museum!' : 'Add it to My Museum', colour: 'green', big: true, onClick: () => x.done(made) });
  x.s.main.replaceChildren(h('div', { class: 'mu-stage mu-made' }, h('div', { class: 'mu-badge' }, iconEl('star'), title), show, curioSays(x.young ? 'You made it! It can go in your museum.' : 'Wonderful work! It will be on show in My Museum.'), h('div', { class: 'row' }, keep)));
  x.say(x.young ? 'You made it!' : 'Wonderful work!');
  keep.focus();
}

/** Strip of pictures in order (also used in My Museum). */
export const orderStrip = (steps: { label: string; pic: string }[]) => h('ol', { class: 'mu-strip' }, ...steps.map((st) => h('li', {}, h('span', { html: st.pic }), h('small', {}, st.label))));

function orderTask(x: StageCtx, cr: Extract<Create, { kind: 'order' }>, ask: string) {
  const steps = orderSteps(cr, x.young);
  let at = 0, tries = 0;
  const slots = h('ol', { class: 'mu-slots' }, ...steps.map((_, k) => h('li', {}, h('b', {}, String(k + 1)))));
  const tiles = shuffled(steps.map((st, k) => ({ st, k })), x.r).map(({ st, k }) => {
    const b = h('button', { class: 'mu-tile', type: 'button', 'aria-label': st.label, 'data-step': String(k) }, h('span', { html: st.pic }), h('small', {}, st.label));
    b.addEventListener('click', () => {
      if (k === at) {
        sfx('tap');
        const slot = slots.children[at];
        slot.replaceChildren(h('span', { html: st.pic }), h('small', {}, st.label));
        slot.classList.add('on');
        b.setAttribute('disabled', ''); b.classList.add('placed');
        at++; tries = 0;
        tilesEl.querySelectorAll('.glow').forEach((g) => g.classList.remove('glow'));
        if (at === steps.length) x.later(() => finished(x, cr.title, orderStrip(steps), []), 500);
        else x.say(x.young ? 'Yes! What comes next?' : 'Yes. What comes next?');
        return;
      }
      tries++;
      boop(b);
      if (tries >= x.plan.hintAfter) tilesEl.querySelector(`[data-step="${at}"]`)?.classList.add('glow');
      x.say(at === 0 ? 'Not that one yet. What comes first?' : 'Not that one yet. What comes next?');
    });
    return b;
  });
  const tilesEl = h('div', { class: 'mu-tiles' }, ...tiles);
  x.s.main.replaceChildren(wrapCreate(cr.title, ask, slots, tilesEl));
  tiles[0].focus();
}

function sortTask(x: StageCtx, cr: Extract<Create, { kind: 'sort' }>, ask: string) {
  const items = shuffled(sortItems(cr, x.young), x.r);
  let i = 0, tries = 0;
  const card = h('div', { class: 'mu-sort-card', 'aria-live': 'polite' });
  const bins = cr.bins.map((label, k) => {
    const list = h('div', { class: 'mu-bin-items' });
    const b = h('button', { class: `mu-bin b${k}`, type: 'button' }, h('b', {}, label), list);
    b.addEventListener('click', () => drop(k, list));
    return b;
  });
  const show = () => {
    const it = items[i];
    card.replaceChildren(h('span', { html: it.pic }), h('b', {}, it.label));
    x.say(x.young ? `${it.label}. Where does it go?` : it.label);
  };
  function drop(k: number, list: HTMLElement) {
    if (i >= items.length) return;
    const it = items[i];
    if (it.bin === k) {
      yay(bins[k], tries === 0);
      list.append(h('span', { class: 'mu-bin-item', html: it.pic, title: it.label }));
      i++; tries = 0;
      if (i === items.length) {
        const show = h('div', { class: 'mu-sorted' }, ...cr.bins.map((label, n) => h('div', {}, h('b', {}, label), h('div', { class: 'mu-bin-items' }, ...items.filter((t) => t.bin === n).map((t) => h('span', { class: 'mu-bin-item', html: t.pic, title: t.label }))))));
        x.later(() => finished(x, cr.title, show, []), 600);
      } else show();
      return;
    }
    tries++;
    boop(bins[k]);
    x.say(cr.hint ? (x.young ? cr.hint.young : cr.hint.older) : 'Look again. Which box fits?');
    if (tries < x.plan.hintAfter) return;
    bins[it.bin].classList.add('glow');
    x.later(() => bins.forEach((b) => b.classList.remove('glow')), 2500);
  }
  x.s.main.replaceChildren(wrapCreate(cr.title, ask, card, h('div', { class: 'mu-bins' }, ...bins)));
  show();
  bins[0].focus();
}

function designTask(x: StageCtx, cr: Extract<Create, { kind: 'design' }>, ask: string) {
  const d = DESIGNS[cr.design];
  const picks = d.parts.map(() => 0);
  const preview = h('div', { class: 'mu-design-preview' });
  const draw = () => { preview.innerHTML = d.draw(picks); };
  const rows = d.parts.map((part, pi) => {
    const btns = part.options.map((o, oi) => {
      const b = h('button', { class: 'mu-swatch', type: 'button', 'aria-label': `${part.name}: ${o.label}`, 'aria-pressed': String(oi === 0) }, h('span', { html: o.swatch }), h('small', {}, o.label));
      b.addEventListener('click', () => { sfx('tap'); picks[pi] = oi; btns.forEach((x2, k) => x2.setAttribute('aria-pressed', String(k === oi))); draw(); });
      return b;
    });
    return h('div', { class: 'mu-design-row', role: 'group', 'aria-label': part.name }, h('b', {}, part.name), h('div', { class: 'mu-swatches' }, ...btns));
  });
  const done = button({ icon: 'tick', label: 'Finished!', colour: 'green', big: true, onClick: () => { const art = h('div', { class: 'mu-design-preview big', html: d.draw(picks) }); finished(x, cr.title, art, [...picks]); } });
  x.s.main.replaceChildren(wrapCreate(cr.title, ask, h('div', { class: 'mu-design' }, preview, h('div', { class: 'mu-design-parts' }, ...rows, h('div', { class: 'row' }, done)))));
  draw();
  rows[0].querySelector('button')?.focus();
}
