/**
 * The Train Yard: pull cars off the sidings and couple them to the train, swap
 * engines, and spend Coppers in the shop along the bottom. Everything is a
 * picture and is said out loud. A car can be dragged, tapped, or chosen with
 * the keyboard, and nothing bought is ever lost: cars sell back at full price.
 */
import { sfx } from '../../../core/audio';
import { PAL } from '../../../core/palette';
import { hush } from '../../../homework/speech';
import { MOST_CARS, STATION, YARD_CARS, YARD_TRAINS, canPull, checkConsist, chooseEngine, dressOf, drivenSpec, puffs, setConsist, spareCars, weightOf } from '../core/yard';
import { carSpec, trainSpec } from '../data/schema';
import { applyOp, canSell, type Op, type StationId } from '../economy/rules';
import { thumb } from '../scenes/thumbs';
import { loadTrainArt } from '../scenes/trainArt';
import { mountYard, type Spot } from '../scenes/yard3d';
import { COIN, framesSvg } from './jobs';
import { PIC, btn, countOut, el, page, svg, type Place, type PlaceOptions } from './kit';

/** Station decorations drawn as small pictures. */
const STATION_PIC: Record<StationId, string> = {
  flowers: svg('0 0 60 44', `<rect x="6" y="26" width="48" height="12" rx="3" fill="${PAL.wood}"/>` + [12, 22, 32, 42, 50].map((x, i) => `<path d="M${x} 26v-8" stroke="${PAL.leaf}" stroke-width="2"/><circle cx="${x}" cy="15" r="5" fill="${[PAL.red, PAL.yellow, PAL.pink, PAL.white, PAL.purple][i]}"/>`).join('')),
  benches: svg('0 0 60 44', `<rect x="8" y="14" width="44" height="7" rx="2" fill="${PAL.wood}"/><rect x="8" y="24" width="44" height="6" rx="2" fill="${PAL.wood}"/><path d="M12 30v10M48 30v10" stroke="${PAL.navy}" stroke-width="4"/>`),
  clock: svg('0 0 60 44', `<path d="M30 22v22" stroke="${PAL.navy}" stroke-width="4"/><circle cx="30" cy="14" r="12" fill="${PAL.white}" stroke="${PAL.navy}" stroke-width="3"/><path d="M30 14V7M30 14h6" stroke="${PAL.ink}" stroke-width="2.500" stroke-linecap="round"/>`),
  canopy: svg('0 0 60 44', `<rect x="4" y="8" width="52" height="7" rx="2" fill="${PAL.red}"/><path d="M4 15h52" stroke="${PAL.cream}" stroke-width="3" stroke-dasharray="4 3"/><path d="M12 15v24M30 15v24M48 15v24" stroke="${PAL.navy}" stroke-width="3.500"/><rect x="2" y="38" width="56" height="5" fill="${PAL.stone}"/>`),
  cafe: svg('0 0 60 44', `<rect x="10" y="18" width="30" height="22" rx="2" fill="${PAL.cream}"/><path d="M6 18h38l-4-8H10z" fill="${PAL.leaf}"/><path d="M10 10h6l-2 8M22 10h6M34 10h6" stroke="${PAL.white}" stroke-width="3"/><rect x="16" y="24" width="18" height="8" fill="${PAL.glass}"/><rect x="46" y="28" width="10" height="3" fill="${PAL.white}"/><path d="M51 31v9" stroke="${PAL.wood}" stroke-width="2"/>`),
};

const CSS = `
.cjy .pull{display:flex;align-items:center;gap:4px;background:${PAL.cream};border-radius:24px;box-shadow:0 5px 0 ${PAL.silver};padding:6px 14px;min-height:52px}
.cjy .pull svg{width:36px;height:28px}.cjy .pull .w{display:flex;align-items:center;gap:6px;font-size:24px;font-weight:700;margin-left:8px}.cjy .pull .w svg{width:26px;height:26px}
.cjy .pull.heavy{background:${PAL.orange}}
.cjy .car{position:absolute;background:none;padding:0;border-radius:18px;touch-action:none!important;z-index:2}
.cjy .car:active{transform:none!important}
.cjy .car .more{position:absolute;right:-6px;top:-6px;background:${PAL.white};border-radius:14px;padding:0 9px;font-size:20px;font-weight:700;line-height:28px;box-shadow:0 2px 0 ${PAL.silver}}
.cjy .shelf{position:absolute;left:var(--edge);right:var(--edger);bottom:var(--bot);display:flex;gap:16px;align-items:stretch;z-index:3}
.cjy .strip{flex:1;min-width:0;display:flex;gap:12px;overflow-x:auto;background:${PAL.cream}fa;border-radius:28px;padding:12px;box-shadow:0 6px 0 ${PAL.silver};scrollbar-width:none;touch-action:pan-x!important}
.cjy .strip::-webkit-scrollbar{display:none}
.cjy .card{flex:0 0 142px;background:${PAL.white};border-radius:20px;border:4px solid ${PAL.silver}!important;padding:4px 4px 6px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:2px;touch-action:pan-x!important}
.cjy .card img,.cjy .card>svg{width:112px;height:62px;object-fit:cover;border-radius:12px;pointer-events:none}
.cjy .card>svg{object-fit:contain}
.cjy .card .n{font-size:18px;line-height:1.05;white-space:nowrap}
.cjy .card .c{display:flex;align-items:center;gap:4px;font-size:22px;font-weight:700}
.cjy .card.on{border-color:${PAL.orange}!important}
.cjy .card.dear img,.cjy .card.dear>svg{opacity:.55}
.cjy .off{flex:none;width:184px;flex-direction:column;gap:2px;font-size:27px!important}
.cjy .off svg{width:48px;height:48px}
.cjy .pick{position:absolute;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:16px;background:${PAL.white};border:5px solid ${PAL.orange};border-radius:30px;padding:10px 16px;z-index:6;box-shadow:0 8px 0 ${PAL.ink}33;max-width:94vw}
.cjy .pick img,.cjy .pick>svg{width:148px;height:92px;object-fit:cover;border-radius:16px;flex:none}
.cjy .pick .t{display:flex;flex-direction:column;gap:4px;font-size:26px;font-weight:700;min-width:0}
.cjy .pick .t .h{display:flex;align-items:center;gap:6px;font-size:20px}
.cjy .pick .t .h svg{height:26px;width:auto}
.cjy .pick .x{width:64px;height:64px;border-radius:50%;background:${PAL.slate};padding:12px;flex:none}
@media (max-height:520px){
 .cjy .shelf{gap:10px}.cjy .strip{padding:6px;gap:8px;border-radius:20px}.cjy .card{flex-basis:104px;border-width:3px!important;border-radius:16px;padding:2px 2px 3px}.cjy .card img,.cjy .card>svg{width:78px;height:38px}.cjy .card .n{font-size:14px}.cjy .card .c{font-size:17px}
 .cjy .off{width:124px;font-size:20px!important}.cjy .off svg{width:34px;height:34px}
 .cjy .topr{flex-direction:row-reverse;align-items:center}.cjy .pull{min-height:44px;padding:4px 10px}.cjy .pull svg{width:28px;height:22px}
 .cjy .pick{padding:6px 10px;gap:10px}.cjy .pick img,.cjy .pick>svg{width:104px;height:64px}.cjy .pick .t{font-size:20px}.cjy .pick .t .h{font-size:16px}
}
`;

type Good = { kind: 'car' | 'train' | 'station'; id: string };

export function openYard(parent: HTMLElement, o: PlaceOptions & { /** The train is ready: go and drive it. */ onGo(): void }): Place {
  const p = o.progress, junior = o.child === 'ezra';
  const pg = page(parent, 'cjy', CSS, { onPause: o.onPause, onBack: () => { close(); o.onBack(); } });
  const pull = el('div', 'pull'); pull.setAttribute('role', 'img'); pg.topr.append(pull);
  const cars = el('div'), bar = el('div', 'shelf'), strip = el('div', 'strip');
  const go = btn('big off', `${PIC.go}<span>Off we go</span>`, 'Off we go', () => setOff());
  bar.append(strip, go);
  pg.root.append(cars, bar);
  let pick: Good | null = null, card: HTMLElement | null = null, busy = false, dragging: { key: string; id: number; x: number; y: number; far: boolean } | null = null, stopped = false;

  const buttons = new Map<string, HTMLButtonElement>();
  const yard = mountYard(pg.view, {
    reduced: o.reduced,
    onArrive: () => sfx('block'),
    onLayout: (spots) => place(spots),
  });

  // ---------------------------------------------------------------- the yard itself
  const spares = () => {
    const n: Record<string, number> = {};
    for (const c of spareCars(p)) n[c] = (n[c] ?? 0) + 1;
    return (YARD_CARS as readonly string[]).filter((c) => n[c]).map((id) => ({ id, n: n[id] }));
  };
  const show = (moved?: string) => {
    yard.show({ spec: drivenSpec(p), dress: dressOf(p), cars: p.consist, spares: spares(), engines: p.owned.filter((e) => e !== p.engine).map((id) => ({ id, spec: drivenSpec(p, id), dress: dressOf(p, id) })) }, moved);
    const n = puffs(p.engine, p.consist), heavy = n > 5;
    yard.setHeavy(heavy);
    pull.classList.toggle('heavy', heavy);
    pull.innerHTML = Array.from({ length: 5 }, (_, i) => PIC.puff(heavy ? PAL.white : i < n ? PAL.steel : PAL.silver + '66')).join('') + (junior ? '' : `<span class="w">${PIC.weight}${weightOf(p.consist)} / ${canPull(p.engine)}</span>`);
    pull.setAttribute('aria-label', heavy ? 'Too heavy for this engine' : `The engine is working ${n} out of 5 hard`);
    const err = checkConsist(p, p.engine, p.consist);
    go.classList.toggle('off', !!err); go.setAttribute('aria-disabled', String(!!err));
  };

  const label = (s: Spot) => {
    if (s.kind === 'mine') return `${trainSpec(s.id).name}, the engine you drive`;
    if (s.kind === 'engine') return `Drive the ${trainSpec(s.id).name}`;
    return s.kind === 'car' ? `${carSpec(s.id).name}, in your train. Take it off` : `${carSpec(s.id).name}. Couple it to your train`;
  };
  /** Keep a real button over everything on the rails. */
  const place = (spots: Spot[]) => {
    const seen = new Set<string>();
    for (const s of spots) {
      seen.add(s.key);
      let b = buttons.get(s.key);
      if (!b) {
        b = btn('car', '', '', () => {});
        const key = s.key;
        b.onpointerdown = (e) => { if (busy || dragging) return; const el2 = b!; el2.setPointerCapture?.(e.pointerId); dragging = { key, id: e.pointerId, x: e.clientX, y: e.clientY, far: false }; };
        b.onpointermove = (e) => drag(e);
        b.onpointerup = (e) => drop(e, false);
        b.onpointercancel = (e) => drop(e, true);
        b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(key); } };
        buttons.set(s.key, b); cars.append(b);
      }
      if (b.dataset.of !== `${s.id}${s.n}`) { b.dataset.of = `${s.id}${s.n}`; b.setAttribute('aria-label', label(s)); b.innerHTML = s.kind === 'spare' && s.n ? `<span class="more">+${s.n}</span>` : ''; }
      const w = Math.max(56, s.w), h = Math.max(56, s.h);
      b.style.cssText = `left:${s.x - w / 2}px;top:${s.y - h / 2}px;width:${w}px;height:${h}px`;
    }
    for (const [k, b] of buttons) if (!seen.has(k)) { if (document.activeElement === b) go.focus(); b.remove(); buttons.delete(k); }
  };

  const drag = (e: PointerEvent) => {
    if (!dragging || e.pointerId !== dragging.id) return;
    if (!dragging.far && Math.hypot(e.clientX - dragging.x, e.clientY - dragging.y) > 12 && !/^(mine|engine)/.test(dragging.key)) { dragging.far = true; closePick(); }
    if (dragging.far) yard.hold(dragging.key, e.clientX, e.clientY);
  };
  const drop = (e: PointerEvent, cancelled: boolean) => {
    if (!dragging || e.pointerId !== dragging.id) return;
    const { key, far } = dragging;
    dragging = null;
    if (cancelled) { yard.hold(null); show(); return; }
    if (!far) { tap(key); return; }
    const w = yard.where(e.clientX, e.clientY);
    yard.hold(null);
    const [kind, a] = key.split('-');
    if (kind === 'spare') { if (w.train) couple(key); else show(); return; }
    const i = Number(a);
    if (!w.train) { uncouple(i); return; }
    // Put back in the train somewhere else
    const next = p.consist.filter((_, k) => k !== i);
    next.splice(Math.min(w.place, next.length), 0, p.consist[i]);
    setConsist(p, next); o.save(); sfx('pop'); show(key);
  };

  const tap = (key: string) => {
    if (busy) return;
    closePick();
    const kind = key.split('-')[0];
    if (kind === 'mine') { pg.say(`The ${trainSpec(p.engine).name}. ${p.owned.length > 1 ? 'Tap another engine to change over.' : 'Your engine!'}`); return; }
    if (kind === 'car') { uncouple(Number(key.split('-')[1])); return; }
    if (kind === 'spare') { couple(key); return; }
    const id = key.slice('engine-'.length);
    chooseEngine(p, id); o.save(); sfx('whoosh'); show(key);
    if (checkConsist(p, id, p.consist) === 'too-heavy') heavyLine(); else pg.say(`The ${trainSpec(id).name}!`);
  };
  const couple = (key: string) => {
    const id = key.replace(/^spare-/, '').replace(/-\d+$/, '');
    if (p.consist.length >= MOST_CARS) { sfx('oops'); show(); pg.say('That is a full train! Take a car off first.'); return; }
    const err = setConsist(p, [...p.consist, id]);
    o.save(); sfx('pop'); show(key);
    if (err === 'too-heavy') heavyLine();
    else if (err === 'no-coach') pg.say('Now it needs a coach, for the passengers.');
    else { yard.mabel('thumbs_up', 1.7); pg.say(`${carSpec(id).name} on! ${SHIP[Math.floor(p.consist.length % SHIP.length)]}`); }
  };
  const uncouple = (i: number) => {
    const id = p.consist[i];
    if (!id) { show(); return; }
    setConsist(p, p.consist.filter((_, k) => k !== i));
    o.save(); sfx('pop'); show(`car-${i}`);
    pg.say(p.consist.some((c) => carSpec(c).load === 'people') ? `${carSpec(id).name} off.` : 'Every train needs a coach, for the passengers.');
  };
  const heavyLine = () => { sfx('oops'); yard.mabel('talk', 3); pg.say('Too heavy for this engine! Try a stronger one, or take a car off.'); };

  const setOff = () => {
    if (busy) return;
    closePick();
    const err = checkConsist(p, p.engine, p.consist);
    if (err === 'too-heavy') { heavyLine(); return; }
    if (err) { sfx('oops'); yard.mabel('talk', 2.5); pg.say('Every train needs a coach, for the passengers.'); return; }
    busy = true;
    sfx('go'); yard.mabel('wave', 2); pg.say('Off we go!');
    yard.leave();
    o.timers.after(o.reduced ? 0.4 : 1.3, () => { close(); o.onGo(); });
  };

  // ---------------------------------------------------------------- the shop
  /** Ezra sees what he owns and the three cheapest he does not, so there is never too much to choose from. */
  const shelf = (): Good[] => {
    const few = (kind: Good['kind'], ids: readonly string[], price: (id: string) => number, mine: (id: string) => boolean, keep: boolean) => {
      const rest = ids.filter((i) => !mine(i)).sort((a, b) => price(a) - price(b)).slice(0, junior ? 3 : 99);
      return ids.filter((i) => rest.includes(i) || (keep && mine(i))).sort((a, b) => price(a) - price(b)).map((id) => ({ kind, id }));
    };
    return [
      ...few('car', YARD_CARS, (i) => carSpec(i).price, (i) => !!p.fleet[i], true),
      ...few('train', YARD_TRAINS, (i) => trainSpec(i).price, (i) => p.owned.includes(i), false),
      ...few('station', STATION.map((s) => s.id), (i) => STATION.find((s) => s.id === i)!.price, (i) => p.station.includes(i), false),
    ];
  };
  const facts = (g: Good) => {
    if (g.kind === 'car') { const c = carSpec(g.id); return { name: c.name, price: c.price, pic: `<img alt="" src="${thumb(yard.stage.renderer, { car: g.id })}">`, holds: c.holds ? framesSvg(c.holds, c.load === 'people' ? 10 : 5, c.load === 'people' ? 'people' : 'crates', { cell: 13 }) : '', says: c.holds ? (c.load === 'people' ? `It has ${c.holds} seats.` : `It holds ${c.holds} loads.`) : 'The guard rides at the back.' }; }
    if (g.kind === 'train') { const t = trainSpec(g.id); return { name: t.name, price: t.price, pic: `<img alt="" src="${thumb(yard.stage.renderer, { spec: t })}">`, holds: Array.from({ length: Math.min(8, t.pull) }, () => PIC.puff(PAL.steel)).join(''), says: t.pull > trainSpec(p.engine).pull ? 'It is stronger than your engine!' : 'It is a good strong engine.' }; }
    const s = STATION.find((x) => x.id === g.id)!;
    return { name: s.name, price: s.price, pic: STATION_PIC[s.id], holds: '', says: s.does };
  };
  const drawShop = () => {
    const at = strip.scrollLeft;
    strip.replaceChildren();
    for (const g of shelf()) {
      const f = facts(g);
      const b = btn(`card${pick?.id === g.id ? ' on' : ''}${p.coppers < f.price ? ' dear' : ''}`, `${f.pic}<span class="n">${f.name}</span><span class="c">${COIN(24)}${f.price}</span>`, `${f.name}, ${f.price} Coppers`, () => choose(g));
      b.dataset.good = `${g.kind}-${g.id}`;
      strip.append(b);
    }
    strip.scrollLeft = at;
  };
  const closePick = () => { card?.remove(); card = null; if (pick) { pick = null; drawShop(); } };
  const choose = (g: Good) => {
    if (busy) return;
    sfx('pop');
    card?.remove();
    pick = g;
    drawShop();
    const f = facts(g), can = p.coppers >= f.price;
    card = el('div', 'pick', f.pic);
    const t = el('div', 't', `<span>${f.name}</span>${f.holds ? `<span class="h">${f.holds}</span>` : ''}`);
    const op: Op = g.kind === 'car' ? { op: 'buy-car', id: g.id } : g.kind === 'train' ? { op: 'buy-train', id: g.id } : { op: 'buy-station', id: g.id };
    const buy = btn(`big${can ? '' : ' off'}`, `${COIN(34)}<span>${f.price}</span>`, can ? `Buy for ${f.price} Coppers` : `${f.price - p.coppers} more Coppers to go`, () => {
      if (busy) return;
      const r = applyOp(p, op);
      if (!r.ok) { sfx('oops'); pg.say(r.need ? `You have ${p.coppers} Coppers. ${r.need} more to go!` : 'You have that already.'); return; }
      busy = true;
      const before = p.coppers;
      o.bank.act(op);
      countOut(pg, before, f.price, buy, o.timers, o.reduced, () => {
        if (stopped) return;
        busy = false;
        sfx('cheer'); yard.mabel('cheer', 1.7);
        closePick(); draw();
        pg.say(g.kind === 'car' ? `A new ${f.name}! It is on the siding.` : g.kind === 'train' ? `The ${f.name} is yours!` : `The ${f.name.toLowerCase()} will be at the station when you drive!`);
        const fresh = g.kind === 'train' ? buttons.get(`engine-${g.id}`) : null;
        fresh?.focus();
      });
    });
    card.append(t, buy);
    if (g.kind === 'car' && canSell(p, g.id)) card.append(btn('big sell', `<span>Sell</span>${COIN(28)}`, `Sell one ${f.name} back for ${f.price} Coppers`, () => {
      if (busy) return;
      // A spare one if there is one; if not, the last one on the train
      if (!spareCars(p).includes(g.id)) { const i = p.consist.lastIndexOf(g.id); if (i >= 0) setConsist(p, p.consist.filter((_, k) => k !== i)); }
      o.bank.act({ op: 'sell-car', id: g.id });
      o.save(); sfx('coin'); closePick(); draw();
      pg.say(`${f.price} Coppers back in your tin.`);
    }));
    card.append(btn('x', PIC.close, 'Close', () => { sfx('tap'); closePick(); }));
    card.style.bottom = `calc(var(--bot) + ${bar.offsetHeight + 18}px)`;
    pg.root.append(card); pg.bubble.classList.remove('on');
    buy.focus({ preventScroll: true });
    pg.say(`${f.name}. ${f.price} Coppers. ${f.says}${can ? '' : ` ${f.price - p.coppers} more to go!`}`, false);
  };

  const draw = () => { pg.showTin(p.coppers); show(); drawShop(); };
  const fit = () => {
    const small = pg.root.clientHeight < 520;
    yard.setRoom({ top: small ? 62 : 96, bottom: bar.offsetHeight + (small ? 14 : 30), left: 14, right: 14 });
    // Words sit under the sidings on a tablet, so they never cover Mabel or a train
    pg.bubble.style.top = small ? '10px' : 'auto'; pg.bubble.style.bottom = small ? 'auto' : `${bar.offsetHeight + 34}px`;
  };
  const watch = new ResizeObserver(() => { fit(); show(); });
  draw(); fit(); watch.observe(pg.root);
  o.bank.attach(p, o.save, () => { if (!busy && !dragging) draw(); });
  void o.bank.sync();
  void loadTrainArt().then(() => { if (!stopped && !busy) drawShop(); });

  // Pinch to look closer
  const fingers = new Map<number, [number, number]>();
  let wide = 0, was = 1;
  const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  pg.view.addEventListener('pointerdown', (e) => { fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) { wide = gap(); was = yard.zoomed; } });
  pg.view.addEventListener('pointermove', (e) => { if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2 && wide) yard.zoom(was * gap() / wide); });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) pg.view.addEventListener(n, (e) => fingers.delete((e as PointerEvent).pointerId));

  yard.mabel('talk', 3.5);
  pg.say(junior ? 'The Train Yard! Pull a car up to your train.' : 'The Train Yard! Build your train, then press Off we go.');

  function close() { if (stopped) return; stopped = true; hush(); watch.disconnect(); yard.dispose(); document.querySelectorAll('.cjk-coin,.cjk-count').forEach((x) => x.remove()); pg.close(); }
  return { close };
}
const SHIP = ['Shipshape!', 'Tidy work!', 'That looks grand!'];
