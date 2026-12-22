/** Every right answer runs the machine: a plain widget comes out shiny and drops into the crate, and the child's robot carries it away. */
import { sfx, tune } from '../../core/audio';
import { bits } from '../../core/calm';
import { PAL } from '../../core/palette';
import { htmlEl } from '../../ui/dom';
import type { Question } from '../questions';
import { sleepy } from '../worlds/locked';
import { trackOf, type Actor } from '../worlds/world';
import { actor, actorPicture } from '../workshop/actors';
import { robotPicture } from '../workshop/robotArt';
import { sillyCounter } from '../workshop/silly';
import { COG, machineSvg, robotSvg } from '../workshop/art';
import { MACHINES } from '../workshop/machines';
import { itemSvg, type Item } from '../workshop/pictures';
import { robotFace, robotName, robotParts } from '../workshop/robot';
import { skinArt, type SkinArt } from './conveyorArt';
import { play, type RoundSkin } from './skin';

const NS = 'http://www.w3.org/2000/svg';
/** The top of the belt, where the machine works, and the crate. */
const BELT = 158, WORK = 118, CRATE = { x: 556, y: 62, w: 214, h: 104 }, MOST = 12, RIDGE = 24;
/** Where Cog's picture goes in the scene, once his moving pictures have come. His feet are on the belt. */
const COG_AT = { x: 438, y: 52, w: 90 };
/** How big a place in the crate, and a part, are as made. */
const SLOT = 20, THING = 20;
/** The middle of the machine. */
const MACHINE_X = 126;
const KINDS: Item[] = ['cog', 'bolt', 'wheel'];
const place = (svg: string, x: number, y: number, w: number, h: number) => svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);
/** Fact practice has a machine of its own: a green stamping press. */
const FACTORY = () => machineSvg({ ...MACHINES.find((m) => m.id === 'press')!, look: [PAL.green, PAL.oak] });

export function conveyor(): RoundSkin {
  let root: SVGSVGElement, machine: SVGGElement, cog: SVGGElement, crate: SVGGElement, inside: SVGGElement, belt: SVGGElement, ridges: SVGGElement, blank: SVGGElement | null = null;
  let live: Actor | null = null, beSilly = () => false, cogPic = '', robotPic = '', gone = false, sizes: ResizeObserver | null = null;
  let art: SkinArt | null = null, poses: SVGGElement[] = [], timers: number[] = [];
  let total = 0, calm = false, item: Item = 'cog', made = 0, load = 0, robot = '';
  const g = (cls: string, html = '') => { const e = document.createElementNS(NS, 'g'); e.setAttribute('class', cls); e.innerHTML = html; return e; };
  const pivot = (e: SVGElement, at = '50% 100%') => { e.style.transformBox = 'fill-box'; e.style.transformOrigin = at; };
  const slots = () => (total ? Math.min(total, MOST) : MOST);
  const across = () => (slots() <= 6 ? 3 : Math.ceil(slots() / 2));
  const slotAt = (k: number): [number, number] => { const w = CRATE.w - 24, n = across(); return [CRATE.x + 12 + (w / n) * ((k % n) + 0.5), CRATE.y + 25 + Math.floor(k / n) * 41]; };
  const size = () => Math.min(17, (CRATE.w - 24) / across() / 2 - 2);
  const turnBelt = (by: number, ms: number) => { if (!calm) play(ridges, [{ transform: 'translateX(0)' }, { transform: `translateX(${by * RIDGE}px)` }], ms, { easing: 'linear' }); };
  const holes = () => Array.from({ length: slots() }, (_, k) => { const [x, y] = slotAt(k); return art ? `<g class="slot">${art.put('slot', x, y, (size() + 1) / SLOT)}</g>` : `<circle class="slot" cx="${x}" cy="${y}" r="${size() + 1}" fill="${PAL.wood}" opacity=".45"/>`; }).join('');
  /** A cog, bolt or wheel: plain and pale before the machine has had it, shiny after. */
  const thing = (kind: Item, x: number, y: number, r: number, i: number, plain: boolean) => (art
    ? art.put(plain ? `${kind}_blank` : kind === 'cog' ? `cog_${i % 3}` : kind, x, y, r / THING)
    : plain ? sleepy(itemSvg(kind, x, y, r, i)) : itemSvg(kind, x, y, r, i));
  /** The machine's own moving part goes once round its pictures, and rests. */
  const work = () => {
    if (poses.length < 2 || calm) return;
    timers.forEach(clearTimeout);
    const showPose = (k: number) => poses.forEach((p, i) => p.setAttribute('opacity', i === k ? '1' : '0'));
    timers = poses.map((_, i) => window.setTimeout(() => showPose((i + 1) % poses.length), i * 80));
  };
  /** The Blender pictures take the drawings' places, wherever the round has got to. */
  const dress = (a: SkinArt) => {
    art = a;
    const set = (q: string, html: string) => { root.querySelector(q)!.innerHTML = html; };
    set('.back', a.put('board', 400, 100));
    set('.machine', a.machine(MACHINE_X, BELT + 2).map((p, i) => `<g class="pose" opacity="${i ? 0 : 1}">${p}</g>`).join(''));
    poses = [...machine.querySelectorAll<SVGGElement>('.pose')];
    set('.belt', `${a.put('belt', 400, BELT + 13)}<g clip-path="url(#belt-clip)"><g class="ridges">${Array.from({ length: 40 }, (_, i) => a.put('ridge', i * RIDGE - 80, BELT + 13)).join('')}</g></g>`);
    ridges = root.querySelector('.ridges')!;
    set('.crate-box', a.put('crate', CRATE.x + CRATE.w / 2, CRATE.y + CRATE.h / 2));
    set('.lid', a.put('lid', CRATE.x + CRATE.w / 2, CRATE.y - 4));
    // Parts already in the crate stay as they are, on top of the new places for them
    inside.querySelectorAll('.slot').forEach((e) => e.remove());
    inside.insertAdjacentHTML('afterbegin', holes());
    if (blank) blank.innerHTML = thing(item, WORK, BELT - 21, 19, 0, true);
  };

  return {
    mount(strip, o) {
      total = o.total; calm = o.calm;
      if (o.child) {
        const parts = robotParts(o.child, trackOf(o.child.yearGroup));
        // Until there's a body to carry with, Cog does it
        const face = robotFace(robotName(o.child));
        if (parts.has('body')) {
          robot = robotSvg(parts, undefined, face);
          void robotPicture(parts, face).then((pic) => { if (pic) robotPic = `<svg viewBox="0 0 ${pic.w} ${pic.h}" class="tw-robot pic"><image href="${pic.href}" width="${pic.w}" height="${pic.h}"/></svg>`; });
        }
      }
      strip.append(htmlEl(`<svg viewBox="0 0 800 200" class="skin-conveyor" aria-hidden="true" xmlns="${NS}">
        <defs><clipPath id="belt-clip"><rect x="14" y="${BELT}" width="772" height="24" rx="12"/></clipPath></defs>
        <clipPath id="board-clip"><rect width="800" height="200" rx="24"/></clipPath>
        <g class="back" clip-path="url(#board-clip)"><rect width="800" height="200" rx="24" fill="${PAL.oak}"/>
        <g fill="${PAL.wood}" opacity=".35">${Array.from({ length: 60 }, (_, i) => `<circle cx="${26 + (i % 20) * 39.4}" cy="${24 + Math.floor(i / 20) * 46}" r="4"/>`).join('')}</g></g>
        <g class="cog-man">${place(COG, 452, 92, 62, 68)}</g>
        <g class="machine">${place(o.art ?? FACTORY(), 52, 10, 148, 148)}</g>
        <g class="belt"><rect x="14" y="${BELT}" width="772" height="24" rx="12" fill="${PAL.slate}"/><g clip-path="url(#belt-clip)"><g class="ridges"><path d="${Array.from({ length: 40 }, (_, i) => `M${i * RIDGE - 80} ${BELT}v24`).join('')}" stroke="${PAL.navy}" stroke-width="5"/></g></g><rect x="14" y="${BELT}" width="772" height="24" rx="12" fill="none" stroke="${PAL.ink}" stroke-width="4"/></g>
        <g class="crate"><g class="crate-box"><rect x="${CRATE.x}" y="${CRATE.y}" width="${CRATE.w}" height="${CRATE.h - 8}" rx="10" fill="${PAL.sand}" stroke="${PAL.wood}" stroke-width="5"/><path d="M${CRATE.x} ${CRATE.y + CRATE.h - 22}h${CRATE.w}" stroke="${PAL.wood}" stroke-width="4" opacity=".4"/></g><g class="inside">${holes()}</g><g class="lid" opacity="0"><rect x="${CRATE.x - 6}" y="${CRATE.y - 14}" width="${CRATE.w + 12}" height="20" rx="7" fill="${PAL.oak}" stroke="${PAL.wood}" stroke-width="5"/></g></g>
      </svg>`));
      root = strip.querySelector('svg')!;
      machine = root.querySelector('.machine')!; cog = root.querySelector('.cog-man')!; crate = root.querySelector('.crate')!; inside = root.querySelector('.inside')!; belt = root.querySelector('.belt')!; ridges = root.querySelector('.ridges')!;
      pivot(machine); pivot(cog);
      void skinArt(o.place).then((a) => { if (a && !gone && root.isConnected) dress(a); });
      // His moving self stands over the drawing, in the same place however big the strip is
      void actorPicture('cog', 'cog_idle_00').then((pic) => {
        if (!pic || gone || !strip.isConnected) return;
        cogPic = `<svg viewBox="0 0 ${pic.w} ${pic.h}" class="tw-cog"><image href="${pic.href}" width="${pic.w}" height="${pic.h}"/></svg>`;
        live = actor('cog', { still: true });
        beSilly = sillyCounter(live);
        const el = live.el as HTMLElement;
        el.classList.add('cv-cog');
        cog.setAttribute('opacity', '0');
        strip.append(el);
        const fit = () => { const m = root.getScreenCTM(), box = strip.getBoundingClientRect(); if (m) el.style.cssText = `left:${m.e + m.a * COG_AT.x - box.left}px;top:${m.f + m.d * COG_AT.y - box.top}px;width:${m.a * COG_AT.w}px`; };
        fit();
        if (typeof ResizeObserver === 'function') { sizes = new ResizeObserver(fit); sizes.observe(strip); }
      });
    },
    question(index, q?: Question) {
      item = q?.visual?.kind === 'boxes' ? q.visual.item : KINDS[index % KINDS.length];
      blank?.remove();
      blank = g('blank', thing(item, WORK, BELT - 21, 19, 0, true));
      root.append(blank);
      play(blank, calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: `translateX(${-WORK - 30}px)` }, { transform: 'translateX(0)' }], 420);
      turnBelt(4, 420);
    },
    right(index, firstTry, streak) {
      // A long round fills one crate after another
      const at = total ? index : made, slot = at % MOST, full = Math.floor(at / MOST);
      made++;
      if (full !== load) {
        load = full;
        inside.innerHTML = holes();
        play(crate, calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translateX(260px)' }, { transform: 'translateX(0)' }], 350);
      }
      blank?.remove(); blank = null;
      const [x, y] = slotAt(slot), wonky = firstTry ? '' : ` transform="rotate(16 ${x} ${y}) translate(0 3)"`;
      const part = g(`widget${firstTry ? '' : ' wonky'}`, `${art ? art.put('slot_on', x, y, (size() + 1) / SLOT) : `<circle cx="${x}" cy="${y}" r="${size() + 1}" fill="${PAL.butter}"/>`}<g${wonky}>${thing(item, x, y, size() - 1, at, false)}</g>`);
      inside.append(part);
      if (calm) play(part, [{ opacity: 0 }, { opacity: 1 }], 300);
      else {
        work();
        play(machine, [{ transform: 'scale(1, 1)' }, { transform: 'scale(1.1, .82)' }, { transform: 'scale(.97, 1.04)' }, { transform: 'scale(1, 1)' }], 260);
        // Out of the machine, along the belt, and up into its place
        const from = `translate(${WORK - x}px, ${BELT - 21 - y}px)`, edge = `translate(${CRATE.x - 34 - x}px, ${BELT - 21 - y}px)`;
        play(part, [{ transform: from }, { transform: edge, offset: 0.65 }, { transform: 'translate(0, -46px)', offset: 0.85 }, { transform: 'translate(0, 0)' }], 600, { delay: 120, easing: 'linear' });
        turnBelt(7, 500);
        if (streak === 5) for (let i = 0, n = bits(12); i < n; i++) {
          const c = g('confetti', `<rect x="124" y="14" width="9" height="13" rx="2" fill="${[PAL.pink, PAL.yellow, PAL.sky, PAL.mint, PAL.red][i % 5]}"/>`);
          c.setAttribute('opacity', '0'); root.append(c);
          const a = play(c, [{ transform: 'translate(0, 10px)', opacity: 1 }, { transform: `translate(${(i - n / 2) * 11}px, ${-12 + (i % 3) * 5}px)`, opacity: 1, offset: 0.4 }, { transform: `translate(${(i - n / 2) * 15}px, 90px)`, opacity: 0 }], 900, { fill: 'none' });
          if (a) a.finished.then(() => c.remove(), () => c.remove()); else c.remove();
        }
      }
      sfx('land');
      tune([7 + Math.min(streak, 7)], { type: 'sine', volume: 0.08 });
      if (live) { if (streak === 3) live.act('hop'); else beSilly(); } else if (streak === 3) play(cog, [{ transform: 'translateY(0)' }, { transform: 'translateY(-22px)' }, { transform: 'translateY(0)' }], 420);
    },
    miss() {
      play(machine, [0, -2, 2, -1, 0].map((d) => ({ transform: `rotate(${d}deg)` })), 380);
      // Cog gives it a gentle tap
      if (live) live.act('hammer_tap');
      else play(cog, [{ transform: 'rotate(0)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(-20deg)' }, { transform: 'rotate(0)' }], 400);
      if (calm) return;
      const puff = g('puff', art ? art.put('puff', 132, 14, 0.8) : `<circle cx="126" cy="16" r="9" fill="${PAL.ivory}"/><circle cx="138" cy="12" r="7" fill="${PAL.ivory}"/>`);
      root.append(puff);
      const a = play(puff, [{ transform: 'translate(0, 12px)', opacity: 1 }, { transform: 'translate(14px, -10px)', opacity: 0 }], 500, { fill: 'both' });
      if (a) a.finished.then(() => puff.remove(), () => puff.remove()); else puff.remove();
    },
    end(stars) {
      blank?.remove(); blank = null;
      const lid = root.querySelector<SVGGElement>('.lid')!;
      lid.setAttribute('opacity', '1');
      play(lid, [{ transform: 'translateY(-44px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 260);
      const who = g('carrier', robotPic ? place(robotPic, CRATE.x + CRATE.w / 2 - 95, 0, 190, 198) : robot ? place(robot, CRATE.x + CRATE.w / 2 - 53, 18, 106, 152) : cogPic ? place(cogPic, CRATE.x + CRATE.w / 2 - 62, 16, 124, 155) : place(COG, CRATE.x + CRATE.w / 2 - 45, 60, 90, 99));
      // Behind the crate, so it's hugged from the back
      root.insertBefore(who, crate);
      // Cog steps aside
      play(live?.el ?? cog, [{ opacity: 1 }, { opacity: 0 }], 200, { fill: 'forwards' });
      pivot(who, '50% 60%');
      if (calm) {
        play(who, [{ opacity: 0 }, { opacity: 1 }], 400, { delay: 200 });
        const a = play(crate, [{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], 900, { delay: 300, fill: 'both' });
        play(who, [{ opacity: 1 }, { opacity: 0 }], 350, { delay: 1300, fill: 'forwards' });
        return a ? a.finished.then(() => {}, () => {}) : Promise.resolve();
      }
      tune([0, 4, 7, 12], { step: 0.1, volume: 0.08 });
      const spin = stars >= 3 ? 520 : 0;
      play(who, [{ transform: 'translateX(-420px)' }, { transform: 'translateX(-150px)' }], 550, { delay: 200 });
      if (spin) play(who, [{ transform: 'translateX(-150px) rotate(0)' }, { transform: 'translate(-150px, -10px) rotate(360deg)' }], spin, { delay: 750, fill: 'none', easing: 'ease-in-out' });
      const lift = 750 + spin;
      play(who, [{ transform: 'translateX(-150px)' }, { transform: 'translateX(0)' }], 300, { delay: lift, fill: 'none' });
      play(belt, [{ transform: 'translateY(0)' }, { transform: 'translateY(2px)' }, { transform: 'translateY(0)' }], 200, { delay: lift + 280 });
      const away: Keyframe[] = [{ transform: 'translate(0, 0)' }, { transform: 'translate(0, -16px)', offset: 0.25 }, { transform: 'translate(320px, -16px)' }];
      play(who, [{ transform: 'translate(0, 0)' }, { transform: 'translate(0, 0)', offset: 0.25 }, { transform: 'translate(320px, 0)' }], 950, { delay: lift + 300, easing: 'ease-in', fill: 'forwards' });
      const off = play(crate, away, 950, { delay: lift + 300, easing: 'ease-in', fill: 'forwards' });
      return off ? off.finished.then(() => {}, () => {}) : Promise.resolve();
    },
    dispose() { gone = true; timers.forEach(clearTimeout); sizes?.disconnect(); live?.el.remove(); root?.remove(); },
  };
}
