/** Beep fuels the child's own rocket, one notch for every question, and at the end it launches. */
import { tune } from '../../core/audio';
import { bits } from '../../core/calm';
import { PAL } from '../../core/palette';
import { trackOf } from '../rocket/planets';
import type { Actor } from '../worlds/world';
import { crew, crewPicture } from '../rocket/actors';
import { BEEP, PART_ORDER, rocketSvg } from '../rocket/art';
import { flamePic, skyPic } from '../rocket/blender';
import { partsMended } from '../rocket/mended';
import { speak } from '../speech';
import { htmlEl } from '../../ui/dom';
import { dress } from '../spell/sprites';
import { play, type RoundSkin } from './skin';

const NS = 'http://www.w3.org/2000/svg';
const GAUGE = { x: 440, y: 104, w: 320, h: 52 };
/** Where the rocket stands, and the moon it flies to (the middle of each). */
const PAD = { x: 230, y: 96 }, MOON = { x: 420, y: 92 };
/** Where Beep's moving self stands, over his drawing: the corner of his picture and how wide it is. */
const BEEP_AT = { x: 60, y: 83, w: 96 };
const NOTES = [0, 2, 4, 5, 7, 9, 11, 12];
const STAR = 'M0 -8l2.5 5 5.5.8-4 3.9 1 5.5L0 4.6l-5 2.6 1-5.5-4-3.9 5.5-.8z';

const place = (svg: string, x: number, y: number, w: number, h: number) => svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);
const cloud = (x: number, y: number, k: number) => `<g class="cloud" opacity="0">${skyPic('cloud_1', x, y - 4, 26 * k, `<path transform="translate(${x} ${y}) scale(${k})" d="M-34 12a12 12 0 0 1 4-23 18 18 0 0 1 33-5 14 14 0 0 1 24 7 11 11 0 0 1 1 21z" fill="${PAL.white}" opacity=".9"/>`)}</g>`;

export function launch(): RoundSkin {
  let root: SVGSVGElement, rocket: SVGGElement, beep: SVGGElement, pompom: Element | null, can: SVGGElement, notches: SVGGElement, sky: SVGGElement, total = 1, calm = false;
  let live: Actor | null = null, gone = false, sizes: ResizeObserver | null = null;
  const g = (cls: string, html = '') => { const e = document.createElementNS(NS, 'g'); e.setAttribute('class', cls); e.innerHTML = html; return e; };
  const cell = () => GAUGE.w / total;
  /** Animations turn and grow a thing about its own middle (or its feet). */
  const pivot = (e: SVGElement | null, at = '50% 50%') => { if (e) { e.style.transformBox = 'fill-box'; e.style.transformOrigin = at; } };

  return {
    mount(strip, o) {
      total = Math.max(1, o.total); calm = o.calm;
      const parts = o.child ? partsMended(o.child, trackOf(o.child.yearGroup)) : new Set(PART_ORDER);
      const step = cell(), lines = Array.from({ length: total - 1 }, (_, i) => `M${GAUGE.x + step * (i + 1)} ${GAUGE.y}v${GAUGE.h}`).join('');
      strip.append(htmlEl(`<svg viewBox="0 0 800 200" class="skin-launch" aria-hidden="true" xmlns="${NS}">
        <defs><linearGradient id="launch-sky" x2="0" y2="1"><stop stop-color="${PAL.night}"/><stop offset="1" stop-color="${PAL.plum}"/></linearGradient><clipPath id="launch-tank"><rect x="${GAUGE.x}" y="${GAUGE.y}" width="${GAUGE.w}" height="${GAUGE.h}" rx="18"/></clipPath></defs>
        <rect width="800" height="200" rx="24" fill="url(#launch-sky)"/>
        <g fill="${PAL.butter}" opacity=".8">${[[30, 30], [96, 62], [150, 24], [330, 34], [392, 150], [560, 30], [650, 58], [770, 34], [780, 170]].map(([x, y], i) => `<path transform="translate(${x} ${y}) scale(${i % 3 ? 0.6 : 1})" d="${STAR}"/>`).join('')}</g>
        <g class="sky"></g>
        ${skyPic('pad', PAD.x, 184, 44, `<path d="M170 184h120l-12-14h-96z" fill="${PAL.steel}" stroke="${PAL.ink}" stroke-width="4" stroke-linejoin="round"/>`)}
        <g class="rocket"><g class="fire" opacity="0">${flamePic(PAD.x, 99, 94 / 160, `<path d="M-13 72c2 14 7 24 13 32 6-8 11-18 13-32z" transform="translate(${PAD.x} ${PAD.y})" fill="${PAL.orange}"/>`)}</g>${place(rocketSvg(parts), PAD.x - 47, 22, 94, 153)}</g>
        <g class="beep">${place(BEEP, 74, 112, 68, 75)}</g>
        <g class="gauge"><rect x="${GAUGE.x}" y="${GAUGE.y}" width="${GAUGE.w}" height="${GAUGE.h}" rx="18" fill="${PAL.white}"/><g class="notches" clip-path="url(#launch-tank)"></g><path d="${lines}" stroke="${PAL.ink}" stroke-width="2.5" opacity=".35"/>${skyPic('gauge', GAUGE.x + GAUGE.w / 2, GAUGE.y + GAUGE.h / 2, 100, `<rect x="${GAUGE.x}" y="${GAUGE.y}" width="${GAUGE.w}" height="${GAUGE.h}" rx="18" fill="none" stroke="${PAL.ink}" stroke-width="5"/>`)}<g class="can" opacity="0">${skyPic('can', 0, 0, 42, `<rect x="-19" y="-22" width="38" height="44" rx="8" fill="${PAL.red}" stroke="${PAL.ink}" stroke-width="4"/><path d="M-19 -14l-15-9" stroke="${PAL.ink}" stroke-width="8" stroke-linecap="round"/><path d="${STAR}" fill="${PAL.yellow}" transform="scale(1.3)"/>`)}</g></g>
      </svg>`));
      root = strip.querySelector('svg')!;
      dress(strip);
      rocket = root.querySelector('.rocket')!; beep = root.querySelector('.beep')!; can = root.querySelector('.can')!; notches = root.querySelector('.notches')!; sky = root.querySelector('.sky')!;
      pompom = beep.querySelector('.nr-beep-light');
      pivot(rocket, '50% 100%'); pivot(beep, '50% 100%');
      void crewPicture('beep', 'beep_idle_00').then((pic) => {
        if (!pic || gone || !strip.isConnected) return;
        live = crew('beep', { still: true });
        const el = live.el as HTMLElement;
        el.classList.add('ln-beep');
        beep.setAttribute('opacity', '0');
        strip.append(el);
        const fit = () => { const m = root.getScreenCTM(), box = strip.getBoundingClientRect(); if (m) el.style.cssText = `left:${m.e + m.a * BEEP_AT.x - box.left}px;top:${m.f + m.d * BEEP_AT.y - box.top}px;width:${m.a * BEEP_AT.w}px`; };
        fit();
        if (typeof ResizeObserver === 'function') { sizes = new ResizeObserver(fit); sizes.observe(strip); }
      });
    },
    question() {
      if (pompom) play(pompom, [{ transform: 'translateY(0)' }, { transform: 'translateY(-7px)' }, { transform: 'translateY(0)' }, { transform: 'translateY(-3px)' }, { transform: 'translateY(0)' }], 520);
    },
    right(index, firstTry, streak) {
      const step = cell(), x = GAUGE.x + step * Math.min(index, total - 1), mid = x + step / 2;
      if (!calm) {
        play(can, [{ transform: `translate(${mid + 34}px, 40px)`, opacity: 0 }, { transform: `translate(${mid + 34}px, 48px) rotate(-38deg)`, opacity: 1, offset: 0.25 }, { transform: `translate(${mid + 34}px, 48px) rotate(-38deg)`, opacity: 1, offset: 0.8 }, { transform: `translate(${mid + 34}px, 40px)`, opacity: 0 }], 640);
        const stream = g('stream');
        root.append(stream);
        const n = bits(8);
        for (let i = 0; i < n; i++) {
          const s = g('drop', `<path d="${STAR}" fill="${PAL.butter}"/>`);
          s.setAttribute('opacity', '0');
          stream.append(s);
          const a = play(s, [{ transform: `translate(${mid}px, 58px) scale(.6)`, opacity: 1 }, { transform: `translate(${mid + (i % 3 - 1) * 5}px, ${GAUGE.y + 30}px)`, opacity: 1 }], 220, { delay: 130 + i * 38 });
          if (i === n - 1) { if (a) a.finished.then(() => stream.remove(), () => stream.remove()); else stream.remove(); }
        }
      }
      // A second try still counts as fuel: half a notch, in peach
      const fill = g(`notch${firstTry ? '' : ' half'}`, `<rect x="${x}" y="${firstTry ? GAUGE.y : GAUGE.y + GAUGE.h / 2}" width="${step}" height="${firstTry ? GAUGE.h : GAUGE.h / 2}" fill="${firstTry ? PAL.orange : PAL.peach}"/>`);
      notches.append(fill);
      play(fill, [{ transform: `translateY(${calm ? 0 : GAUGE.h}px)`, opacity: calm ? 0 : 1 }, { transform: 'translateY(0)', opacity: 1 }], 300, { delay: calm ? 0 : 300 });
      if (!calm) play(rocket, [0, 1, -1, 1, -1, 0].map((d) => ({ transform: `translateX(${d}px)` })), 360, { delay: 320 });
      tune([12 + NOTES[Math.min(Math.max(streak, 1), NOTES.length) - 1]], { step: 0.16, type: 'sine', volume: 0.1 });
      if (live) live.act(streak === 5 ? 'pom_propeller' : streak === 3 ? 'cheer' : 'count_point');
      else if (streak === 3 || streak === 5) play(beep, calm ? [{ transform: 'translateY(0)' }, { transform: 'translateY(-6px)' }, { transform: 'translateY(0)' }] : [{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-26px) rotate(180deg)' }, { transform: 'translateY(0) rotate(360deg)' }], 620);
    },
    miss() {
      play(rocket, [{ transform: 'rotate(0)' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(3deg)' }, { transform: 'rotate(0)' }], 420);
      if (live) live.act('oops');
      else play(beep, [{ transform: 'rotate(0)' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(0)' }], 600);
    },
    end(stars) {
      void speak('3, 2, 1! Blast off!');
      const gauge = root.querySelector<SVGGElement>('.gauge')!, fire = root.querySelector<SVGGElement>('.fire')!, count = calm ? 220 : 380, off = count * 3;
      play(gauge, [{ opacity: 1 }, { opacity: 0 }], 300, { fill: 'forwards' });
      [3, 2, 1].forEach((n, i) => {
        const t = g('count', `<text x="590" y="146" font-size="128" font-weight="700" text-anchor="middle" fill="${PAL.butter}" stroke="${PAL.ink}" stroke-width="6" paint-order="stroke" font-family="Fredoka, ui-rounded, sans-serif">${n}</text>`);
        t.setAttribute('opacity', '0'); pivot(t);
        root.append(t);
        play(t, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.3 }, { transform: 'scale(1)', opacity: 1, offset: 0.85 }, { transform: 'scale(1.1)', opacity: 0 }], count, { delay: (calm ? 1.5 : 1) * count * i });
      });
      const delay = calm ? off * 1.5 : off, ms = calm ? 900 : 1250;
      if (live) window.setTimeout(() => { if (!gone) live?.act('cheer'); }, delay);
      sky.innerHTML = `${cloud(300, 40, 1)}${cloud(140, 20, 0.7)}${stars >= 2 ? `<g class="moon" opacity="0">${skyPic('moon', MOON.x, MOON.y, 34, `<circle cx="${MOON.x}" cy="${MOON.y}" r="30" fill="${PAL.butter}" stroke="${PAL.yellow}" stroke-width="4"/><path d="M${MOON.x - 16} ${MOON.y + 6}l18-18M${MOON.x - 12} ${MOON.y + 16}l28-28" stroke="${PAL.yellow}" stroke-width="4" stroke-linecap="round"/>`)}</g>` : ''}`;
      dress(sky);
      sky.querySelectorAll('.cloud').forEach((c, i) => play(c, [{ transform: 'translateY(-60px)', opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: 'translateY(170px)', opacity: 0 }], ms, { delay: delay + i * 120 }));
      const moon = sky.querySelector('.moon');
      if (moon) play(moon, [{ opacity: 0 }, { opacity: 1 }], 300, { delay: delay - 200, fill: 'both' });
      play(fire, [{ opacity: 0 }, { opacity: 1 }], 150, { delay: delay - 150, fill: 'both' });
      // Puffs roll out from the pad and stay behind
      for (let i = 0, n = bits(10); i < n; i++) {
        const side = i % 2 ? 1 : -1, p = g('puff', `<circle cx="${PAD.x}" cy="172" r="${10 + (i % 3) * 5}" fill="${PAL.ivory}"/>`);
        p.setAttribute('opacity', '0'); root.append(p);
        play(p, [{ transform: 'translate(0, 0)', opacity: 0.95 }, { transform: `translate(${side * (24 + i * 9)}px, ${-(i % 4) * 7}px)`, opacity: 0 }], 800, { delay: delay - 60 + i * 30, fill: 'none' });
      }
      // Up and away: through the clouds, past the moon, or right round it
      pivot(rocket);
      let path: Keyframe[];
      const at = (x: number, y: number, turn: number, size: number): Keyframe => ({ transform: `translate(${x - PAD.x}px, ${y - PAD.y}px) rotate(${turn}deg) scale(${size})` });
      if (calm) path = [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-50px)', opacity: 0 }];
      else if (stars <= 1) path = [at(PAD.x, PAD.y, 0, 1), at(PAD.x, PAD.y - 6, 0, 1), at(PAD.x, -120, 0, 0.9)];
      else if (stars === 2) path = [at(PAD.x, PAD.y, 0, 1), at(PAD.x + 30, 40, 24, 0.7), at(MOON.x - 40, 24, 66, 0.5), at(MOON.x + 130, -60, 50, 0.45)];
      else {
        path = [at(PAD.x, PAD.y, 0, 1), at(PAD.x + 40, 46, 30, 0.7)];
        for (let i = 0; i <= 8; i++) { const a = -Math.PI * 0.75 + (i / 8) * Math.PI * 2; path.push(at(MOON.x + Math.cos(a) * 88, MOON.y + Math.sin(a) * 58, ((a + Math.PI) * 180) / Math.PI, 0.42)); }
        path.push(at(MOON.x + 190, -80, 330 + 90, 0.42));
        for (let i = 0, n = bits(18); i < n; i++) {
          const x = 300 + ((i * 0.618) % 1) * 460, s = g('streamer', skyPic(`streamer_${((i % 4) + 1) as 1 | 2 | 3 | 4}`, x, 0, 30, `<path d="M${x} -20q8 8 0 16t0 16" fill="none" stroke="${[PAL.pink, PAL.yellow, PAL.sky, PAL.mint, PAL.orange][i % 5]}" stroke-width="6" stroke-linecap="round"/>`));
          root.append(s); dress(s);
          play(s, [{ transform: 'translateY(-30px)' }, { transform: `translate(${(i % 3 - 1) * 14}px, 240px)` }], 1000, { delay: delay + 250 + (i % 6) * 70, fill: 'both' });
        }
      }
      const fly = play(rocket, path, ms, { delay, easing: stars >= 3 && !calm ? 'linear' : 'ease-in', fill: 'forwards' });
      return fly ? fly.finished.then(() => {}, () => {}) : Promise.resolve();
    },
    dispose() { gone = true; sizes?.disconnect(); live?.el.remove(); root?.remove(); },
  };
}
