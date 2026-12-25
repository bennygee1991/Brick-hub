/**
 * Star Catcher: the child's own rocket slides along the bottom while stars
 * drift down. One of them is right. Nothing runs out: a missed star comes round
 * again, and a wrong one just bounces off. There is no clock.
 */
import { sfx, tune } from '../../../core/audio';
import { bits } from '../../../core/calm';
import { PAL } from '../../../core/palette';
import { sceneTimers } from '../../../core/timers';
import { h, htmlEl } from '../../../ui/dom';
import type { PlayGame } from '../../play/play';
import type { Stars } from '../../stars';
import { trackOf } from '../../worlds/world';
import { visualSvg } from '../../visuals';
import { rocketSvg } from '../art';
import { skyPic } from '../blender';
import { partsMended } from '../mended';
import { CATCH_3, CATCH_R, makeTarget, type Target } from './targets';

const STAR = `<svg viewBox="0 0 100 100" aria-hidden="true">${skyPic('star', 50, 52, 50, `<path d="M50 4l13.5 28.5 31.5 4-23 21.5 6 31L50 74 22 89l6-31L5 36.5l31.5-4z" fill="${PAL.yellow}" stroke="${PAL.orange}" stroke-width="6" stroke-linejoin="round"/>`)}</svg>`;
const ICON = `<svg viewBox="0 0 100 100" aria-hidden="true"><path transform="translate(18 0) scale(.64)" d="M50 4l13 28 31 4-23 22 6 31L50 74 22 89l6-31L5 36l31-4z" fill="${PAL.yellow}" stroke="${PAL.orange}" stroke-width="8" stroke-linejoin="round"/><path d="M50 60c9 7 13 17 11 28H39c-2-11 2-21 11-28z" fill="${PAL.blue}" stroke="${PAL.ink}" stroke-width="4"/><path d="M40 80l-9 14h12zM60 80l9 14H57z" fill="${PAL.orange}" stroke="${PAL.ink}" stroke-width="3" stroke-linejoin="round"/></svg>`;

/** A score is kept as "out of 100, less a point for each bump", so that the best is always the highest. */
export const bumps = (score: number): number => 100 - score;
export const catcherStars = (score: number): Stars => (bumps(score) <= 1 ? 3 : bumps(score) <= 4 ? 2 : 1);

interface Falling { el: HTMLElement; lane: number; y: number; right: boolean; text: string; gone: boolean }

export const starCatcher: PlayGame = {
  id: 'catcher', name: 'Star Catcher', icon: ICON, colour: PAL.blue, unlockAfter: 'number',
  skills: (ctx) => { const open = ctx.openSkills(), can = ctx.young ? CATCH_R : CATCH_3; return can.filter((id) => open.includes(id)); },
  stars: catcherStars,
  show: (score) => (bumps(score) <= 0 ? 'No bumps at all!' : `${bumps(score)} ${bumps(score) === 1 ? 'bump' : 'bumps'}`),
  start(el, api, { young, calm, child }) {
    const lanes = young ? 3 : 4, total = young ? 8 : 12, timers = sceneTimers();
    const rocket = h('div', { class: 'sc-rocket', html: rocketSvg(partsMended(child, trackOf(child.yearGroup))) });
    const bubble = h('div', { class: 'sc-bubble', 'aria-live': 'polite' }), score = h('div', { class: 'sc-pips', 'aria-hidden': 'true' }, ...Array.from({ length: total }, () => h('i')));
    const sky = h('div', { class: `sc-sky lanes${lanes}` }, bubble, score, rocket);
    el.append(sky);

    let target!: Target, falling: Falling[] = [], lane = Math.floor(lanes / 2), x = lane, inLane = 0, chose = false, caught = 0, bumped = 0, shownAt = 0, wait = 0, last = 0, frame = 0, stopped = false, firstTry = true, held = false;
    let W = 1, H = 1, size = 1;
    const measure = () => {
      W = el.clientWidth || 800; H = el.clientHeight || 300;
      size = Math.min((W / lanes) * 0.86, H * 0.4, 170);
      sky.style.setProperty('--star', `${size}px`);
      sky.style.setProperty('--lane', `${W / lanes}px`);
    };
    const laneX = (l: number) => (l + 0.5) * (W / lanes);
    /** Where the rocket's nose is. */
    const noseY = () => H - Math.min(150, H * 0.36) * 0.86;

    function next() {
      falling.forEach((f) => f.el.remove());
      if (caught >= total) { api.end(100 - bumped); return; }
      firstTry = true; chose = false; wait = 0;
      // Not the same number twice running
      const before = target?.q.answer;
      for (let i = 0; i < 6 && (!i || target!.q.answer === before); i++) target = makeTarget(Math.random, api.question().skill, lanes);
      // The right one starts away from the rocket, so it always has to be fetched
      const k = target.stars.findIndex((s) => s.right);
      if (k === lane) { const other = (k + 1 + Math.floor(Math.random() * (lanes - 1))) % lanes; [target.stars[k], target.stars[other]] = [target.stars[other], target.stars[k]]; }
      const order = [...target.stars.keys()].sort(() => Math.random() - 0.5);
      falling = target.stars.map((s, i) => {
        const e = h('div', { class: `sc-star${s.visual ? ' pic' : ''}` }, htmlEl(STAR), s.visual ? h('span', { class: `sc-face ${s.visual.kind}`, html: visualSvg(s.visual) }) : h('b', { class: s.text.length > 2 ? 'long' : '' }, s.text));
        sky.insertBefore(e, bubble);
        // Spread out, so that there is always time to slide out of one's way
        return { el: e, lane: i, y: -size - order.indexOf(i) * size * 0.75, right: s.right, text: s.text, gone: false };
      });
      bubble.replaceChildren(h('b', {}, target.show), target.dots ? h('span', { class: 'sc-dots', style: `--n:${Math.min(5, target.dots)}` }, ...Array.from({ length: target.dots }, () => h('i'))) : '');
      shownAt = performance.now();
      api.say(target.q.say);
      draw();
    }

    function hit(f: Falling) {
      const secs = (performance.now() - shownAt) / 1000;
      // Each target is written down once, the first time a star is caught for it
      if (firstTry) api.answer(target.q, f.text, f.right, secs);
      if (f.right) {
        caught++; wait = 0.55;
        falling.forEach((o) => { o.gone = true; if (o !== f) o.el.classList.add('fade'); });
        f.el.classList.add('caught');
        score.children[caught - 1].classList.add('got');
        sfx('coin'); tune([7, 12], { step: 0.08, volume: 0.12 });
        rocket.classList.remove('puff'); void rocket.offsetWidth; rocket.classList.add('puff');
        for (let i = 0, n = bits(8); i < n && !calm; i++) {
          const s = h('i', { class: 'sc-spark', style: `left:${laneX(f.lane)}px;top:${f.y + size / 2}px;--dx:${Math.cos((i / n) * 6.28) * 70}px;--dy:${Math.sin((i / n) * 6.28) * 60 - 20}px` });
          sky.append(s); timers.after(0.6, () => s.remove());
        }
        return;
      }
      // A soft boing, and it floats away. The same star is still wanted
      bumped++; firstTry = false; f.gone = true; chose = false;
      sfx('wobble');
      f.el.classList.add('bounce', f.lane < lanes / 2 ? 'left' : 'right');
      timers.after(0.9, () => { if (!stopped) api.say(target.q.say); });
    }

    const speed = () => {
      // Six seconds from top to rocket for the youngest, always; four for a reader, a little quicker after every five
      const secs = young ? 6 : Math.max(2.8, 4 - Math.floor(caught / 5) * 0.4);
      return (noseY() + size) / secs;
    };

    function step(dt: number) {
      const before = x;
      x += Math.max(-dt * 9, Math.min(dt * 9, lane - x));
      inLane = Math.abs(lane - x) < 0.2 ? inLane + dt : 0;
      rocket.classList.toggle('lean-l', x < before - 0.01); rocket.classList.toggle('lean-r', x > before + 0.01);
      if (wait > 0) { wait -= dt; if (wait <= 0) next(); return; }
      const v = speed() * dt, nose = noseY();
      for (const f of falling) {
        if (f.gone) continue;
        f.y += v;
        const at = f.y + size * 0.8;
        // Only a lane the child chose can bump: sitting still never does
        if (f.lane === lane && inLane > 0.12 && at >= nose && f.y < nose + size * 0.35 && (f.right || chose)) { hit(f); if (f.right) return; }
      }
      // Everything has gone by: round they come again
      if (falling.every((f) => f.gone || f.y > H + 10)) falling.filter((f) => !f.gone).forEach((f, i) => { f.y = -size - i * size * 0.75; });
    }
    function draw() {
      for (const f of falling) if (!f.gone) f.el.style.transform = `translate(${laneX(f.lane) - size / 2}px, ${f.y}px)`;
      rocket.style.transform = `translateX(${laneX(x)}px)`;
    }
    function loop(t: number) {
      frame = requestAnimationFrame(loop);
      if (document.hidden) { last = t; return; }
      const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
      if (!stopped) { step(dt); if (!stopped) draw(); }
    }
    const go = (l: number) => { const to = Math.max(0, Math.min(lanes - 1, l)); if (to !== lane) { lane = to; inLane = 0; chose = true; } };
    // Drag anywhere, or tap a lane
    const point = (e: PointerEvent) => go(Math.floor(((e.clientX - sky.getBoundingClientRect().left) / W) * lanes));
    const down = (e: PointerEvent) => { held = true; point(e); }, move = (e: PointerEvent) => { if (held) point(e); }, up = () => { held = false; };
    sky.addEventListener('pointerdown', down); sky.addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft') go(lane - 1); else if (e.key === 'ArrowRight') go(lane + 1); else return; e.preventDefault(); };
    addEventListener('keydown', key); addEventListener('resize', measure);
    measure(); next(); frame = requestAnimationFrame(loop);
    if (location.search.includes('test')) (window as unknown as Record<string, unknown>).__catcher = { step, go, state: () => ({ lane, caught, bumped, target, falling, waiting: wait > 0, nose: noseY(), size, W, H }) };
    return () => {
      stopped = true; cancelAnimationFrame(frame); timers.close();
      removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', key); removeEventListener('resize', measure);
    };
  },
};
