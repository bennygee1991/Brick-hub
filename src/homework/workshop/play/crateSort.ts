/**
 * Crate Sort: crates roll along a belt, and each goes in the bin with its
 * total. Drag it there, or tap the crate and then the bin. The belt waits
 * while a crate is held. A wrong bin bounces it back; nothing is ever lost.
 */
import { sfx, tune } from '../../../core/audio';
import { PAL } from '../../../core/palette';
import { backing, picture } from '../../../core/spriteImage';
import { sceneTimers } from '../../../core/timers';
import { progressFor, settingsFor } from '../../../family/family';
import { h, htmlEl } from '../../../ui/dom';
import type { PlayGame } from '../../play/play';
import { visualSvg } from '../../visuals';
import { trackOf } from '../../worlds/world';
import { actor } from '../actors';
import { dueFacts, upToOf } from '../facts';
import { MACHINES } from '../machines';
import { itemSvg } from '../pictures';
import { robotParts } from '../robot';
import { sillyCounter } from '../silly';
import { makeLoads, type Crate, type Load } from './crates';

export const CRATE_ICON = `<svg viewBox="0 0 100 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${picture('homework/workshop_wall/sticker_crates', 50, 50, 98, `<rect x="14" y="8" width="54" height="42" rx="6" fill="${PAL.oak}" stroke="${PAL.ink}" stroke-width="4"/>${itemSvg('cog', 41, 29, 13, 0)}<path d="M78 22v26M69 40l9 11 9-11" fill="none" stroke="${PAL.green}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 58h60l-7 34H27z" fill="${PAL.sky}" stroke="${PAL.ink}" stroke-width="4" stroke-linejoin="round"/>`)}</svg>`;
/** Cogs in trays, one tray for each group: side by side if there are a lot of them. */
function traysSvg({ n, each }: { n: number; each: number }): string {
  const tall = n > 3, long = each * 44 + 8, W = tall ? n * 56 : long + 4, H = tall ? long + 4 : n * 56;
  const trays = Array.from({ length: n }, (_, k) => {
    const x = tall ? k * 56 + 3 : 2, y = tall ? 2 : k * 56 + 3;
    return `<rect x="${x}" y="${y}" width="${tall ? 50 : long}" height="${tall ? long : 50}" rx="12" fill="${PAL.cream}" stroke="${PAL.wood}" stroke-width="3"/>${Array.from({ length: each }, (_, i) => itemSvg('cog', tall ? x + 25 : x + 26 + i * 44, tall ? y + 26 + i * 44 : y + 25, 17, k)).join('')}`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${n} boxes of ${each}" xmlns="http://www.w3.org/2000/svg">${trays.join('')}</svg>`;
}
const face = (c: Crate): string => (c.trays ? traysSvg(c.trays) : c.visual ? visualSvg(c.visual) : `<b>${c.text}</b>`);
const dots = (n: number) => `<span class="cs-dots" aria-hidden="true">${'<i></i>'.repeat(n)}</span>`;

/** A score is kept as "out of 100, less a point for each bounce", so that the best is always the highest. */
export const bounces = (score: number): number => 100 - score;

interface Box { crate: Crate; el: HTMLButtonElement; x: number; tried: boolean; gone: boolean }

export const crateSort: PlayGame = {
  id: 'crates', name: 'Crate Sort', icon: CRATE_ICON, colour: PAL.orange, unlockAfter: 'packer',
  skills: (ctx) => ctx.openSkills(),
  stars: (score) => (bounces(score) <= 1 ? 3 : bounces(score) <= 3 ? 2 : 1),
  show: (score) => (bounces(score) <= 0 ? 'No bounces at all!' : `${bounces(score)} ${bounces(score) === 1 ? 'bounce' : 'bounces'}`),
  start(el, api, { young, calm, child }) {
    const p = progressFor(child.key), set = settingsFor(child.key), track = trackOf(child.yearGroup), parts = robotParts(child, track);
    const built = MACHINES.filter((m) => parts.has(m.part.id)), has = (id: string) => built.some((m) => m.id === id);
    // The tables of the machines built so far, and the ones being learnt at school
    const tables = [...new Set([...built.flatMap((m) => m[track].skills).filter((s) => s.startsWith('tt-')).map((s) => +s.slice(3)), ...set.schoolTables])];
    const loads: Load[] = makeLoads(Math.random, { young, tables, upTo: upToOf(child), due: dueFacts(p), doubles: has('doubler'), divides: has('splitter') });
    const total = loads.reduce((n, l) => n + l.crates.length, 0), timers = sceneTimers();
    const cog = actor('cog'), beSilly = sillyCounter(cog);
    const belt = h('div', { class: 'cs-belt', 'aria-hidden': 'true' }), binsEl = h('div', { class: 'cs-bins' }), score = h('div', { class: 'sc-pips cs-pips', 'aria-hidden': 'true' }, ...Array.from({ length: total }, () => h('i')));
    const floor = h('div', { class: `cs-floor${young ? ' young' : ''}${calm ? ' calm' : ''}` }, score, h('div', { class: 'cs-cog', 'aria-hidden': 'true' }, cog.el), belt, binsEl);
    el.append(floor);

    let W = 800, H = 320, cw = 120, ch = 100, load = -1, boxes: Box[] = [], chosen: Box | null = null, held: { b: Box; id: number; dx: number; dy: number; x: number; y: number; moved: boolean } | null = null;
    let done = 0, bounced = 0, since = 0, roll = 0, frame = 0, last = 0, stopped = false, busy = false, told: Box | null = null, dragged = false;
    const top = () => H * 0.54 - ch;
    const measure = () => {
      W = el.clientWidth || 800; H = el.clientHeight || 320;
      ch = Math.max(72, Math.min(H * 0.4, 190)); cw = Math.min(ch * (young ? 1.35 : 1.25), W * 0.2);
      floor.style.setProperty('--cw', `${cw}px`); floor.style.setProperty('--ch', `${ch}px`);
    };
    const left = () => boxes.filter((b) => !b.gone);
    /** The one furthest along the belt. */
    const lead = () => left().sort((a, b) => b.x - a.x)[0];
    const tell = (b: Box | undefined, again = false) => { if (!b || (b === told && !again)) return; told = b; api.say(b.crate.q.say); };

    function choose(b: Box | null) {
      chosen = b;
      for (const x of boxes) { x.el.classList.toggle('on', x === b); x.el.setAttribute('aria-pressed', String(x === b)); }
      binsEl.classList.toggle('ready', !!b);
      tell(b ?? undefined);
    }
    function nextLoad() {
      load++;
      if (load >= loads.length) { api.end(100 - bounced); return; }
      const l = loads[load], gap = cw * 1.25;
      boxes.forEach((b) => b.el.remove());
      busy = false; chosen = null; told = null; since = performance.now();
      boxes = l.crates.map((crate, i) => {
        const e = h('button', { class: 'cs-crate', type: 'button', 'aria-pressed': 'false', 'aria-label': crate.q.say }, h('span', { class: 'cs-face', html: face(crate) }));
        const b: Box = { crate, el: e, x: cw * 0.3 - i * gap, tried: false, gone: false };
        e.addEventListener('pointerdown', (ev) => grab(b, ev));
        e.addEventListener('click', (ev) => { if (dragged) { dragged = false; return; } sfx('tap'); choose(chosen === b ? null : b); if (ev.detail === 0) (binsEl.firstChild as HTMLElement).focus(); });
        floor.append(e);
        void backing(e, 'homework', 'workshop_crates', 'sort_crate');
        return b;
      });
      binsEl.classList.remove('ready');
      binsEl.replaceChildren(...l.bins.map((n) => {
        const b = h('button', { class: 'cs-bin', type: 'button', 'data-n': String(n), 'aria-label': `The bin for ${n}` }, h('b', {}, String(n)), young ? htmlEl(dots(n)) : null);
        b.addEventListener('click', () => { if (chosen) put(chosen, n); else api.say(`${n}`); });
        void backing(b, 'homework', 'workshop_crates', 'sort_bin');
        return b;
      }));
      if (young) tell(lead()); else if (load === 0) api.say('Put each crate in the bin with its answer. Drag it, or tap the crate and then the bin.');
      draw();
    }

    function put(b: Box, n: number) {
      if (b.gone || busy || stopped) return;
      const ok = n === b.crate.answer, bin = binsEl.querySelector<HTMLElement>(`[data-n="${n}"]`)!;
      // Each crate is written down once, for its first bin
      if (!b.tried) { b.tried = true; api.answer(b.crate.q, String(n), ok, (performance.now() - since) / 1000); }
      choose(null);
      if (!ok) {
        bounced++; told = null;
        cog.act('hammer_tap');
        sfx('boing');
        b.el.querySelector('.cs-face')!.animate?.(calm ? [{ transform: 'translateY(0)' }, { transform: 'translateY(-6px)' }, { transform: 'translateY(0)' }] : [{ transform: 'translateY(40px) scale(1.06, .9)' }, { transform: 'translateY(-34px) rotate(-5deg)' }, { transform: 'translateY(0) scale(1.05, .94)' }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
        // For readers it goes to the back, and comes round again
        if (!young) b.x = Math.min(-cw, ...left().filter((x) => x !== b).map((x) => x.x - cw * 1.25));
        else timers.after(0.6, () => { if (!stopped && !b.gone) tell(b, true); });
        draw();
        return;
      }
      b.gone = true; done++; since = performance.now();
      score.children[done - 1].classList.add('got');
      const at = bin.getBoundingClientRect(), box = floor.getBoundingClientRect();
      b.el.classList.add('in');
      b.el.style.transform = `translate(${at.left - box.left + at.width / 2 - cw / 2}px, ${at.top - box.top - ch * 0.2}px) scale(.3)`;
      bin.classList.remove('got'); void bin.offsetWidth; bin.classList.add('got');
      sfx('land'); tune([7, 12], { step: 0.08, volume: 0.1 });
      if (!left().length) cog.act('cheer'); else beSilly();
      timers.after(0.5, () => b.el.remove());
      if (!left().length) { busy = true; timers.after(0.9, () => { if (!stopped) nextLoad(); }); return; }
      if (document.activeElement === bin) lead().el.focus({ preventScroll: true });
      if (young) timers.after(0.6, () => { if (!stopped && !chosen && !held) tell(lead()); });
    }

    // ---------------------------------------------------------------- dragging
    function grab(b: Box, e: PointerEvent) {
      if (held || b.gone || busy) return;
      dragged = false;
      held = { b, id: e.pointerId, dx: e.clientX - b.x, dy: e.clientY - top(), x: e.clientX, y: e.clientY, moved: false };
    }
    const move = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      if (!held.moved && Math.hypot(e.clientX - held.x, e.clientY - held.y) < 10) return;
      if (!held.moved) { held.moved = true; choose(held.b); held.b.el.classList.add('held'); }
      held.b.el.style.transform = `translate(${e.clientX - held.dx}px, ${e.clientY - held.dy}px)`;
      const n = binAt(e.clientX, e.clientY);
      for (const k of binsEl.children) k.classList.toggle('over', (k as HTMLElement).dataset.n === String(n));
    };
    /** Anywhere below the belt counts, for the nearest bin. */
    function binAt(x: number, y: number): number | null {
      const box = floor.getBoundingClientRect();
      if (y - box.top < H * 0.6) return null;
      const near = [...binsEl.children].map((k) => { const r = k.getBoundingClientRect(); return { n: +(k as HTMLElement).dataset.n!, d: Math.abs(r.left + r.width / 2 - x) }; }).sort((a, b) => a.d - b.d)[0];
      return near.n;
    }
    const drop = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      const { b, moved } = held;
      held = null;
      if (!moved) return;
      // The click that follows a drag isn't a tap
      dragged = true; timers.after(0.05, () => { dragged = false; });
      b.el.classList.remove('held');
      for (const k of binsEl.children) k.classList.remove('over');
      const n = e.type === 'pointercancel' ? null : binAt(e.clientX, e.clientY);
      if (n === null) { choose(null); draw(); } else put(b, n);
    };

    // ---------------------------------------------------------------- the belt
    function step(dt: number) {
      if (held || chosen || busy) return;
      const on = left(), end = W - cw * 1.15, by = (W / (young ? 16 : 13)) * dt, first = lead();
      if (!first) return;
      // It stops at the end for the youngest, and goes round again for readers
      const go = young ? Math.max(0, Math.min(by, end - first.x)) : by;
      for (const b of on) b.x += go;
      if (!young) for (const b of on) if (b.x > W) b.x = Math.min(-cw, ...on.filter((x) => x !== b).map((x) => x.x - cw * 1.25));
      roll = (roll + go) % 28;
    }
    function draw() {
      const y = top();
      for (const b of left()) if (held?.b !== b || !held.moved) b.el.style.transform = `translate(${b.x}px, ${y}px)`;
      if (!calm) belt.style.setProperty('--roll', `${roll}px`);
    }
    function loop(t: number) {
      frame = requestAnimationFrame(loop);
      const dt = document.hidden ? 0 : Math.min(0.05, (t - last) / 1000 || 0); last = t;
      if (!stopped && dt) { step(dt); draw(); }
    }
    addEventListener('pointermove', move); addEventListener('pointerup', drop); addEventListener('pointercancel', drop); addEventListener('resize', measure);
    measure(); nextLoad(); frame = requestAnimationFrame(loop);
    if (location.search.includes('test')) (window as unknown as Record<string, unknown>).__crates = { step: (dt: number) => { step(dt); draw(); }, state: () => ({ load, bins: loads[load]?.bins ?? [], boxes: left(), done, total, bounced, W, end: W - cw * 1.15 }) };
    return () => {
      stopped = true; cancelAnimationFrame(frame); timers.close();
      removeEventListener('pointermove', move); removeEventListener('pointerup', drop); removeEventListener('pointercancel', drop); removeEventListener('resize', measure);
    };
  },
};
