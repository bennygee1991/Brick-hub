/**
 * Market Stall: helping Mrs Bustle. Ezra pays each customer's price from the
 * till; readers work out the total and give the right change. Coins are dragged
 * into the dish, or tapped. There is no clock: it ends with the last customer.
 * Too much slides back, too little stays put, and every customer goes home happy.
 */
import { sfx, tune } from '../../../core/audio';
import { PAL } from '../../../core/palette';
import { sceneTimers } from '../../../core/timers';
import { h, htmlEl } from '../../../ui/dom';
import type { PlayGame } from '../../play/play';
import type { Question } from '../../questions';
import { basketPic, stallPics } from '../blender';
import { coinOf, moneySvg, moneyWidth } from '../coins';
import { friendActor } from '../actors';
import { money } from '../questKit';
import { CUSTOMERS_A_DAY, fewest, makeOrders, slideBack, tillFor, type Order } from './customers';

const K = PAL.ink;
export const STALL_ICON = `<svg viewBox="0 0 100 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M18 40v48M82 40v48" stroke="${PAL.wood}" stroke-width="7"/><rect x="10" y="62" width="80" height="26" rx="5" fill="${PAL.oak}" stroke="${K}" stroke-width="4"/><path d="M8 40l10-26h64l10 26z" fill="${PAL.pink}" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><path d="M36 14l-6 26M64 14l6 26M50 14v26" stroke="${PAL.cream}" stroke-width="7"/><g transform="translate(50 62)">${moneySvg(200, 0, 0, 17)}</g></svg>`;
const basketSvg = (n: number) => `<svg viewBox="0 0 90 60" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${basketPic(n, `<path d="M16 24c4-26 54-26 58 0" fill="none" stroke="${PAL.wood}" stroke-width="6"/><path d="M6 24h78l-10 32H16z" fill="${PAL.oak}" stroke="${K}" stroke-width="3.5" stroke-linejoin="round"/><path d="M11 36h68M15 47h60M32 24l3 32M58 24l-3 32" stroke="${PAL.wood}" stroke-width="3"/>`)}</svg>`;

const mark = (d: string, c: string) => `<svg viewBox="0 0 32 32" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="${d}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const BACK = mark('M9 13h11a6 6 0 0 1 0 12h-7M13 6l-7 7 7 7', PAL.brick), TICK = mark('M6 17l7 7L26 8', PAL.white);

/** A coin or note by itself. `R` is the £2 coin's radius. */
function coin(p: number, R: number, dots: boolean): string {
  const w = moneyWidth(p, R), t = coinOf(p).note ? R * 1.8 : w;
  return `<svg class="ms-money" viewBox="0 0 ${w} ${t}" width="${w}" height="${t}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${moneySvg(p, w / 2, t / 2, R, dots)}</svg>`;
}
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const a = (n: string) => `${/^[aeiou]/.test(n) ? 'an' : 'a'} ${n}`;
const pence = (p: number) => `${p} ${p === 1 ? 'penny' : 'pence'}`;
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

export const marketStall: PlayGame = {
  id: 'stall', name: 'Market Stall', icon: STALL_ICON, colour: PAL.pink, unlockAfter: { R: 'market', '3': 'harbour' },
  skills: (ctx) => [ctx.young ? 'mqr-pay' : 'mq3-money'],
  // The score is how many were served right first time
  stars: (score, young) => { const miss = (young ? CUSTOMERS_A_DAY.young : CUSTOMERS_A_DAY.reader) - score; return miss <= 0 ? 3 : miss <= 2 ? 2 : 1; },
  show: (score) => `${score} served first time`,
  start(el, api, { young, calm }) {
    const orders = makeOrders(Math.random, young), till = tillFor(young), timers = sceneTimers();
    let at = -1, dish: number[] = [], tries = 0, right = 0, busy = true, stopped = false, since = 0, counting = 0;
    let held: { p: number; id: number; x: number; y: number; ghost: HTMLElement | null } | null = null, dragged = false;

    const queue = h('div', { class: 'sc-pips ms-pips', 'aria-hidden': 'true' }, ...orders.map(() => h('i')));
    const who = h('div', { class: 'ms-who', 'aria-hidden': 'true' }), order = h('div', { class: 'ms-order' }), help = h('div', { class: 'ms-help', 'aria-live': 'polite' });
    const plate = h('div', { class: 'ms-dish' }), tray = h('div', { class: 'ms-till' });
    const btn = (cls: string, icon: string, label: string, aria: string, go: () => void) => { const b = h('button', { class: `ms-btn ${cls}`, type: 'button', 'aria-label': aria }, icon === 'count' ? h('b', { 'aria-hidden': 'true' }, '1 2 3') : htmlEl(icon), h('span', {}, label)); b.addEventListener('click', go); return b; };
    const back = btn('back', BACK, 'Take back', 'Take the last coin back', () => { if (busy || !dish.length) return; counting++; dish.pop(); sfx('whoosh'); draw(); });
    const count = btn('count', 'count', 'Count it', 'Count the money in the dish', () => void countDish());
    const give = btn('give', TICK, 'Give it', 'Give the money', () => check());
    const keeper = friendActor('bustle', { voice: true, still: true });
    const stall = h('div', { class: `ms-stall${young ? ' young' : ''}${calm ? ' calm' : ''}` },
      h('div', { class: 'ms-awning', 'aria-hidden': 'true' }), queue,
      h('div', { class: 'ms-top' }, who, order, h('div', { class: 'ms-keeper', 'aria-hidden': 'true' }, keeper.el)),
      h('div', { class: 'ms-counter' }, plate, h('div', { class: 'ms-btns' }, back, count, give)), help, tray);
    el.append(stall);
    stallPics(stall);

    const now = (): Order => orders[at];
    const say = () => { const o = now(), b = o.buys; return young
      ? `${o.who.name} would like ${a(b[0].item.name)}. It costs ${pence(b[0].p)}. Put ${pence(b[0].p)} in the dish.`
      : `${o.who.name} buys ${list(b.map((x) => `${a(x.item.name)} for ${money(x.p)}`))}, and pays with ${o.pays === 500 ? 'a £5 note' : `a ${money(o.pays!).replace('.00', '')} coin`}. How much change?`; };
    const ask = (o: Order): Question => ({ skill: young ? 'mqr-pay' : 'mq3-money', text: '', say: say(), answer: String(o.due), input: 'pad' });

    function sizes() {
      const W = el.clientWidth || 800, H = el.clientHeight || 420, room = W - 24 - till.length * 16;
      // Ezra's smallest coin is never under 72 px, and a reader's never under 56
      const min = (young ? 72 : 56) / 0.63 / 2 + 0.5;
      return { R: Math.max(min, Math.min(room / (till.reduce((s, p) => s + coinOf(p).size, 0) * 2), H * 0.13, 74)), W, H };
    }
    function drawTill() {
      const { R } = sizes();
      tray.replaceChildren(...till.map((p) => {
        const b = h('button', { class: 'ms-coin', type: 'button', 'data-p': String(p), 'aria-label': `${money(p).replace('.00', '')} coin`, html: coin(p, R, young) });
        b.addEventListener('pointerdown', (e) => { if (!busy && !held) { dragged = false; held = { p, id: e.pointerId, x: e.clientX, y: e.clientY, ghost: null }; } });
        b.addEventListener('click', () => { if (dragged) { dragged = false; return; } add(p); });
        return b;
      }));
    }
    function draw() {
      // As big as will fit: a second row starts when the coins would be too small to know
      const w = (plate.clientWidth || 320) - 24, H = (plate.clientHeight || 110) - 12, R0 = sizes().R;
      let R = Math.min(R0, H / 2), rows = 1;
      const need = () => sum(dish.map((p) => moneyWidth(p, R) + 6));
      while (need() > w * rows && R > 12) { R *= 0.94; rows = Math.max(1, Math.floor(H / (R * 2 + 4))); }
      plate.style.setProperty('--ms-lit', `${R * 0.3}px`);
      plate.replaceChildren(...dish.map((p) => h('span', { class: 'ms-in', html: coin(p, R, young) })));
      plate.setAttribute('aria-label', `${dish.length} ${dish.length === 1 ? 'coin' : 'coins'} in the dish`);
      back.disabled = !dish.length; count.disabled = !dish.length; give.disabled = !dish.length;
    }
    const hint = (t: string) => { help.textContent = t; };
    /** After two tries, the next coin glows. */
    function guide() {
      const left = now().due - sum(dish), next = tries >= 2 && left > 0 ? fewest(left, till)[0] : 0;
      for (const b of tray.children) b.classList.toggle('next', +(b as HTMLElement).dataset.p! === next);
      give.classList.toggle('next', tries >= 2 && left === 0);
    }

    function add(p: number) {
      if (busy || dish.length >= 16) return;
      counting++;
      dish.push(p); sfx('coin'); draw(); guide();
      if (!calm) plate.lastElementChild?.animate?.([{ transform: 'translateY(-26px)' }, { transform: 'none', offset: 0.6 }, { transform: 'translateY(-6px)' }, { transform: 'none' }], 320);
    }
    /** Counts the dish aloud, lighting each coin. A tap on anything else stops it. */
    async function countDish() {
      if (busy || !dish.length) return;
      const me = ++counting, order = [...dish.keys()].sort((x, y) => dish[y] - dish[x]);
      let n = 0;
      for (const i of order) {
        if (me !== counting || stopped) return;
        n += dish[i];
        for (const s of plate.children) s.classList.toggle('lit', s === plate.children[i]);
        api.say(young ? `${n}` : money(n));
        sfx('ding');
        await new Promise<void>((ok) => timers.after(young ? 0.9 : 1.2, ok));
      }
      if (me !== counting || stopped) return;
      for (const s of plate.children) s.classList.remove('lit');
      api.say(young ? `${pence(n)} in the dish.` : `${money(n)} in the dish.`);
    }

    function arrive() {
      at++;
      if (at >= orders.length) { api.end(right); return; }
      const o = now();
      dish = []; tries = 0; busy = false; since = performance.now();
      queue.children[at].classList.add('now');
      who.replaceChildren(htmlEl(o.who.art), h('div', { class: 'ms-basket', html: basketSvg(0) }));
      who.classList.remove('wave'); who.classList.toggle('come', !calm); timers.after(0.55, () => who.classList.remove('come'));
      order.replaceChildren(
        ...o.buys.map((b) => h('div', { class: 'ms-item' }, htmlEl(b.item.art), h('b', {}, money(b.p)), young ? h('span', { class: 'ms-dots' }, ...Array.from({ length: b.p }, () => h('i'))) : null)),
        ...(o.pays ? [h('div', { class: 'ms-pays' }, h('small', {}, 'pays with'), htmlEl(coin(o.pays, 44, false)))] : []));
      order.style.setProperty('--n', String(o.buys.length + (o.pays ? 1.4 : 0)));
      hint(young ? '' : 'How much change?');
      draw(); guide();
      api.say(say());
      who.animate?.(calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translateX(-130%)' }, { transform: 'translateX(4%)', offset: 0.8 }, { transform: 'none' }], { duration: 500, easing: 'ease-out' });
    }

    function check() {
      if (busy || !dish.length) return;
      counting++;
      const o = now(), got = sum(dish), ok = got === o.due;
      // Each customer is written down once, for the first try
      if (tries === 0) { api.answer(ask(o), String(got), ok, (performance.now() - since) / 1000); if (ok) right++; }
      if (!ok) {
        tries++;
        sfx('boing');
        if (got > o.due) dish = slideBack(dish, o.due);
        draw(); guide();
        const much = got > o.due ? 'That was too much, so some came back.' : 'Not quite enough yet.';
        const clue = young ? 'Count the dots on the price.' : tries === 1 ? 'Add up the prices first, then count on to what they paid.' : `It costs ${money(o.total)} altogether. Count on to ${money(o.pays!)}.`;
        hint(young ? '' : `${much} ${clue}`);
        api.say(tries >= 2 ? `${much} ${young ? '' : clue} Look for the coin that glows.` : `${much} ${clue}`);
        return;
      }
      busy = true;
      queue.children[at].classList.replace('now', 'got');
      hint('');
      for (const b of tray.children) b.classList.remove('next');
      give.classList.remove('next');
      sfx('land'); tune([7, 12, 16], { step: 0.09, volume: 0.12 });
      keeper.act('react');
      api.say(young ? 'Thank you!' : `Thank you! ${money(o.due)} change.`);
      // The shopping goes in the basket, and off they go with a wave
      const basket = who.querySelector('.ms-basket')!.getBoundingClientRect();
      order.querySelectorAll<HTMLElement>('.ms-item').forEach((x) => {
        const r = x.getBoundingClientRect();
        x.animate?.([{ transform: 'none', opacity: 1 }, { transform: `translate(${basket.left + basket.width / 2 - r.left - r.width / 2}px, ${basket.top - r.top - r.height / 2}px) scale(.35)`, opacity: 1, offset: 0.9 }, { transform: `translate(${basket.left + basket.width / 2 - r.left - r.width / 2}px, ${basket.top - r.top}px) scale(.25)`, opacity: 0 }], { duration: 600, easing: 'ease-in', fill: 'forwards' });
      });
      timers.after(0.55, () => { const b = who.querySelector('.ms-basket'); if (b && !stopped) b.innerHTML = basketSvg(o.buys.length); });
      who.classList.remove('come'); who.classList.add('wave');
      who.querySelector('svg')!.animate?.(calm ? [{ transform: 'none' }, { transform: 'translateY(-4px)' }, { transform: 'none' }] : [0, -8, 8, -8, 8, 0].map((d) => ({ transform: `rotate(${d}deg)` })), { duration: 900, delay: 500 });
      timers.after(1.9, () => { if (!stopped) arrive(); });
    }

    // ---------------------------------------------------------------- dragging
    const over = (e: PointerEvent) => { const t = tray.getBoundingClientRect(); return e.clientY < t.top + 8; };
    const move = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      if (!held.ghost) {
        if (Math.hypot(e.clientX - held.x, e.clientY - held.y) < 10) return;
        held.ghost = h('div', { class: 'ms-ghost', 'aria-hidden': 'true', html: coin(held.p, sizes().R, young) });
        stall.append(held.ghost);
      }
      const box = stall.getBoundingClientRect();
      held.ghost.style.transform = `translate(${e.clientX - box.left}px, ${e.clientY - box.top}px) translate(-50%, -50%)`;
      plate.classList.toggle('over', over(e));
    };
    /** Anywhere above the till counts as the dish. */
    const drop = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      const { p, ghost } = held;
      held = null; plate.classList.remove('over');
      if (!ghost) return;
      ghost.remove();
      // The click that follows a drag isn't a tap
      dragged = true; timers.after(0.05, () => { dragged = false; });
      if (e.type !== 'pointercancel' && over(e)) add(p);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Backspace') { back.click(); e.preventDefault(); } };
    const resize = () => { drawTill(); draw(); if (at < orders.length) guide(); };
    addEventListener('pointermove', move); addEventListener('pointerup', drop); addEventListener('pointercancel', drop); addEventListener('resize', resize); addEventListener('keydown', onKey);
    drawTill(); arrive();
    if (location.search.includes('test')) (window as unknown as Record<string, unknown>).__stall = { state: () => ({ at, order: orders[at], dish: [...dish], tries, right, busy, till }), fewest: () => fewest(orders[at].due, till) };
    return () => {
      stopped = true; held?.ghost?.remove(); held = null; timers.close();
      removeEventListener('pointermove', move); removeEventListener('pointerup', drop); removeEventListener('pointercancel', drop); removeEventListener('resize', resize); removeEventListener('keydown', onKey);
    };
  },
};
