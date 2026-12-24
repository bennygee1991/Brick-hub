/**
 * Paint and Fix: the child's engine on the turntable, with Gus Gearwhistle.
 * Wash it, paint it, give it a new whistle, lamp or chimney top, and put its
 * name on a brass plate. Everything is a picture and is said out loud.
 */
import { sfx } from '../../../core/audio';
import { PAL } from '../../../core/palette';
import { hush } from '../../../homework/speech';
import { NAME_MOST, PLATE_NAMES, plateName } from '../core/names';
import { PAINTS, PARTS, dressOf, drivenSpec, dustLevel, hasChimney, hasPart, looksOf, setLook, type Look, type Part } from '../core/yard';
import { trainSpec } from '../data/schema';
import { paintPrice } from '../economy/rules';
import { mountShed } from '../scenes/shed3d';
import { playHorn } from './horns';
import { COIN } from './jobs';
import { PIC, btn, countOut, el, page, svg, type Place, type PlaceOptions } from './kit';

type Tool = 'wash' | 'paint' | 'parts' | 'name';
const T = '0 0 60 60';
const TOOLS: { id: Tool; name: string; colour: string; base: string; pic: string; say: string }[] = [
  { id: 'wash', name: 'Wash', colour: PAL.sky, base: PAL.blue, say: 'Wash! Rub the engine to scrub it clean.', pic: svg(T, `<rect x="8" y="26" width="44" height="26" rx="9" fill="${PAL.yellow}"/><rect x="8" y="40" width="44" height="12" rx="6" fill="${PAL.leaf}"/><circle cx="18" cy="16" r="8" fill="${PAL.white}"/><circle cx="33" cy="12" r="6" fill="${PAL.white}"/><circle cx="44" cy="19" r="5" fill="${PAL.white}"/><circle cx="20" cy="33" r="2.500" fill="${PAL.orange}"/><circle cx="34" cy="31" r="2.500" fill="${PAL.orange}"/>`) },
  { id: 'paint', name: 'Paint', colour: PAL.pink, base: PAL.red, say: 'Paint! Pick a colour, then tap your engine.', pic: svg(T, `<path d="M12 30h26v20a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5z" fill="${PAL.white}"/><ellipse cx="25" cy="30" rx="13" ry="5" fill="${PAL.blue}"/><path d="M14 31v10a3 3 0 0 0 6 0v-6" fill="${PAL.blue}"/><path d="M29 28L47 8" stroke="${PAL.oak}" stroke-width="6" stroke-linecap="round"/><path d="M26 34l-3-8 7-3 4 6z" fill="${PAL.yellow}"/>`) },
  { id: 'parts', name: 'Parts', colour: PAL.slate, base: PAL.navy, say: 'Parts! A new whistle, lamp or chimney top.', pic: svg(T, `<path d="M44 8a12 12 0 0 0-15 15L9 43a6 6 0 0 0 9 9l20-20A12 12 0 0 0 53 17l-8 7-7-2-2-7z" fill="${PAL.silver}"/><circle cx="14" cy="47" r="3" fill="${PAL.slate}"/>`) },
  { id: 'name', name: 'Name plate', colour: PAL.oak, base: PAL.wood, say: 'Name plate! What is your engine called?', pic: svg(T, `<rect x="5" y="16" width="50" height="28" rx="8" fill="${PAL.yellow}" stroke="${PAL.orange}" stroke-width="3"/><circle cx="12" cy="30" r="2.500" fill="${PAL.orange}"/><circle cx="48" cy="30" r="2.500" fill="${PAL.orange}"/><path d="M19 30h22" stroke="${PAL.ink}" stroke-width="6" stroke-linecap="round" stroke-dasharray="7 8"/>`) },
];
const c = (x: number, y: number, r: number, f: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const PART_PIC: Record<string, string> = {
  'horn-whistle': svg(T, `<rect x="23" y="20" width="14" height="32" rx="4" fill="${PAL.yellow}"/><rect x="20" y="12" width="20" height="10" rx="5" fill="${PAL.orange}"/><path d="M12 12c-5 4-5 10 0 14M48 12c5 4 5 10 0 14" stroke="${PAL.blue}" stroke-width="4" fill="none" stroke-linecap="round"/>`),
  'horn-two-tone': svg(T, `<path d="M10 18l24 6v-4l16-8v24l-16-8v-2l-24 4z" fill="${PAL.yellow}"/><path d="M10 40l20 4v-3l12-5v18l-12-5v-2l-20 3z" fill="${PAL.orange}"/>`),
  'horn-owl': svg(T, `<path d="M12 14l9 6h18l9-6v24a18 18 0 0 1-36 0z" fill="${PAL.wood}"/>${c(22, 30, 9, PAL.white)}${c(38, 30, 9, PAL.white)}${c(22, 30, 4, PAL.ink)}${c(38, 30, 4, PAL.ink)}<path d="M27 37h6l-3 6z" fill="${PAL.orange}"/>`),
  'lamp-round': svg(T, `<rect x="22" y="44" width="16" height="8" rx="2" fill="${PAL.navy}"/>${c(30, 28, 19, PAL.navy)}${c(30, 28, 14, PAL.butter)}`),
  'lamp-square': svg(T, `<rect x="22" y="44" width="16" height="8" rx="2" fill="${PAL.navy}"/><rect x="11" y="10" width="38" height="36" rx="6" fill="${PAL.navy}"/><rect x="17" y="16" width="26" height="24" rx="4" fill="${PAL.butter}"/>`),
  'lamp-star': svg(T, `<rect x="22" y="46" width="16" height="8" rx="2" fill="${PAL.navy}"/><path d="M30 4l8 16 17 2-12 12 3 17-16-8-16 8 3-17L5 22l17-2z" fill="${PAL.butter}" stroke="${PAL.navy}" stroke-width="4" stroke-linejoin="round"/>`),
  'cap-plain': svg(T, `<rect x="20" y="20" width="20" height="34" fill="${PAL.slate}"/><rect x="15" y="14" width="30" height="9" rx="4" fill="${PAL.navy}"/>`),
  'cap-tall': svg(T, `<rect x="23" y="16" width="14" height="38" fill="${PAL.slate}"/><path d="M16 6h28l-6 13H22z" fill="${PAL.navy}"/>`),
  'cap-crown': svg(T, `<rect x="20" y="28" width="20" height="26" fill="${PAL.slate}"/><path d="M13 30V10l9 8 8-12 8 12 9-8v20z" fill="${PAL.yellow}" stroke="${PAL.orange}" stroke-width="2.500" stroke-linejoin="round"/>`),
};
const leaf4 = [[30, 18], [42, 29], [30, 40], [18, 29]].map(([x, y]) => c(x, y, 9, PAL.leaf)).join('');
const PLATE_PIC: Record<string, string> = {
  Puffin: svg(T, `<ellipse cx="28" cy="34" rx="17" ry="20" fill="${PAL.ink}"/><ellipse cx="32" cy="38" rx="11" ry="14" fill="${PAL.white}"/>${c(33, 21, 9, PAL.white)}${c(33, 20, 2.500, PAL.ink)}<path d="M40 16l14 7-13 6z" fill="${PAL.orange}"/>`),
  Bramble: svg(T, [[22, 26], [32, 24], [40, 30], [20, 36], [30, 35], [38, 40], [26, 45], [33, 48]].map(([x, y]) => c(x, y, 7, PAL.purple)).join('') + `<path d="M30 20l-10-8M30 20l10-9M30 20V8" stroke="${PAL.leaf}" stroke-width="5" stroke-linecap="round"/>`),
  Sunny: svg(T, `<path d="M30 3v54M3 30h54M11 11l38 38M49 11L11 49" stroke="${PAL.orange}" stroke-width="5" stroke-linecap="round"/>${c(30, 30, 16, PAL.yellow)}`),
  Pebble: svg(T, `<ellipse cx="25" cy="36" rx="19" ry="14" fill="${PAL.steel}"/><ellipse cx="42" cy="42" rx="13" ry="9" fill="${PAL.stone}"/><path d="M14 32c5-5 12-6 18-4" stroke="${PAL.white}" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  Comet: svg(T, `<path d="M6 10l28 18M4 26l26 10M20 4l18 22" stroke="${PAL.sky}" stroke-width="5" stroke-linecap="round"/><path d="M41 24l4 9 10 1-8 6 3 10-9-5-9 5 3-10-8-6 10-1z" fill="${PAL.yellow}"/>`),
  Clover: svg(T, `<path d="M31 32c2 10 6 16 11 21" stroke="${PAL.leaf}" stroke-width="4" fill="none" stroke-linecap="round"/>${leaf4}${c(30, 29, 3, PAL.butter)}`),
  Acorn: svg(T, `<path d="M16 26h28c0 14-6 24-14 30-8-6-14-16-14-30z" fill="${PAL.oak}"/><path d="M11 26a19 15 0 0 1 38 0z" fill="${PAL.wood}"/><path d="M30 12V5" stroke="${PAL.wood}" stroke-width="4" stroke-linecap="round"/>`),
  Bluebell: svg(T, `<path d="M14 56C14 26 24 10 44 10" stroke="${PAL.leaf}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M38 12h14l3 18-5-4-5 5-5-5-5 4z" fill="${PAL.french_blue}"/><path d="M20 24h12l3 15-4-3-5 4-4-4-5 3z" fill="${PAL.blue}"/>`),
  Biscuit: svg(T, `${c(30, 30, 22, PAL.oak)}${c(22, 23, 3.500, PAL.wood)}${c(37, 20, 3.500, PAL.wood)}${c(40, 34, 3.500, PAL.wood)}${c(27, 40, 3.500, PAL.wood)}${c(29, 30, 3, PAL.wood)}`),
  Button: svg(T, `${c(30, 30, 22, PAL.red)}${c(30, 30, 15, PAL.pink)}${[[25, 25], [35, 25], [25, 35], [35, 35]].map(([x, y]) => c(x, y, 2.800, PAL.brick_dark)).join('')}`),
  Skipper: svg(T, `<path d="M28 6v32H10zM33 12v26h16z" fill="${PAL.white}" stroke="${PAL.silver}" stroke-width="2"/><path d="M6 42h48l-8 12H14z" fill="${PAL.red}"/>`),
  Conker: svg(T, `<path d="M30 8c14 0 22 10 22 22S42 52 30 52 8 42 8 30 16 8 30 8z" fill="${PAL.brick_dark}"/><ellipse cx="30" cy="16" rx="13" ry="7" fill="${PAL.sand}"/><path d="M42 28c1 6-2 11-6 14" stroke="${PAL.peach}" stroke-width="4" fill="none" stroke-linecap="round"/>`),
};
const OWN_PIC = svg(T, `${c(30, 21, 12, PAL.peach)}<path d="M8 54a22 20 0 0 1 44 0z" fill="${PAL.blue}"/>${c(25, 20, 2, PAL.ink)}${c(35, 20, 2, PAL.ink)}<path d="M25 26q5 4 10 0" stroke="${PAL.ink}" stroke-width="2.500" fill="none" stroke-linecap="round"/>`);
const KEYS_PIC = svg(T, `<rect x="4" y="16" width="52" height="30" rx="6" fill="${PAL.silver}"/>${[12, 22, 32, 42].map((x) => `<rect x="${x}" y="21" width="7" height="7" rx="2" fill="${PAL.white}"/>`).join('')}<rect x="16" y="33" width="28" height="7" rx="2" fill="${PAL.white}"/>`);

const CSS = `
.cjs .tools{position:absolute;left:var(--edge);top:calc(var(--topp) + 100px);display:flex;flex-direction:column;gap:16px;z-index:3}
.cjs .tool{width:96px;height:96px;border-radius:28px;background:var(--c);box-shadow:0 6px 0 var(--b);padding:14px}.cjs .tool svg{width:100%;height:100%;display:block}
.cjs .tool.on{outline:7px solid ${PAL.yellow};outline-offset:2px}
.cjs .panel2{position:absolute;right:var(--edger);top:calc(var(--topp) + 84px);width:296px;max-height:calc(100% - 200px);overflow-y:auto;scrollbar-width:none;background:${PAL.cream}fa;border-radius:28px;box-shadow:0 6px 0 ${PAL.silver};padding:14px;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;z-index:3;touch-action:pan-y!important}
.cjs .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;justify-items:center}
.cjs .sw{width:76px;height:76px;border-radius:50%;background:var(--c);box-shadow:inset 0 -6px 0 ${PAL.ink}22}
.cjs .sw.on{outline:6px solid ${PAL.ink};outline-offset:2px}
.cjs .where{display:flex;gap:12px}.cjs .where button{flex:1;height:72px;border-radius:20px;background:${PAL.white};border:5px solid ${PAL.silver}!important;padding:4px}.cjs .where button svg{height:100%;width:100%}.cjs .where button.on{border-color:${PAL.orange}!important;background:${PAL.butter}}
.cjs .part{width:80px;min-height:92px;border-radius:20px;background:${PAL.white};border:5px solid ${PAL.silver}!important;padding:3px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;font-size:18px!important}
.cjs .part .pp{width:52px;height:52px;display:block}.cjs .part .pp svg{width:100%;height:100%}
.cjs .part .pr{display:flex;gap:3px;align-items:center;font-size:20px;font-weight:700}
.cjs .part.on{border-color:${PAL.leaf}!important;background:${PAL.mint}55}.cjs .part.try{border-color:${PAL.orange}!important;background:${PAL.butter}}
.cjs .part.plate{min-height:86px}.cjs .part.plate span:last-child{font-size:16px;font-weight:600;line-height:1}
.cjs .turn{position:absolute;bottom:var(--bot);left:50%;transform:translateX(-50%);display:flex;gap:120px;z-index:3}
.cjs .kb{position:absolute;inset:0;background:${PAL.ink}99;display:flex;align-items:center;justify-content:center;z-index:12}
.cjs .kb>div{background:${PAL.cream};border-radius:30px;padding:18px;display:flex;flex-direction:column;align-items:center;gap:10px;max-width:96vw}
.cjs .kb .plate2{min-width:min(420px,70vw);min-height:60px;border-radius:16px;background:${PAL.yellow};border:6px solid ${PAL.orange};display:grid;place-items:center;font-size:36px;font-weight:700;letter-spacing:2px;box-sizing:border-box}
.cjs .kb .row2{display:flex;gap:7px;justify-content:center}
.cjs .kb .k{min-width:62px;height:62px;border-radius:14px;background:${PAL.white};box-shadow:0 4px 0 ${PAL.silver};font-size:28px!important;font-weight:700!important;padding:0 6px}
@media (max-height:520px){
 .cjs .tools{top:calc(var(--topp) + 78px);display:grid;grid-template-columns:1fr 1fr;gap:12px}.cjs .tool{width:72px;height:72px;border-radius:20px;padding:10px}
 .cjs .panel2{top:calc(var(--topp) + 68px);width:300px;max-height:calc(100% - 80px);padding:10px;gap:8px}
 .cjs .swatches{grid-template-columns:repeat(4,1fr);gap:8px}.cjs .sw{width:64px;height:64px}
 .cjs .where button{height:64px}.cjs .where .spray{display:flex;align-items:center;justify-content:center;gap:4px;font-size:22px!important;font-weight:700!important}.cjs .where .spray.ready{background:${PAL.leaf};border-color:#4E9A2E!important;color:${PAL.white}}.cjs .where .spray:not(.ready){background:${PAL.silver}}
 .cjs .part{width:80px;min-height:78px}.cjs .part .pp{width:42px;height:42px}
 .cjs .turn{gap:60px}
 .cjs .kb>div{padding:8px 10px;gap:6px}.cjs .kb .plate2{min-height:44px;font-size:26px}.cjs .kb .k{min-width:56px;height:56px;font-size:24px!important}.cjs .kb .row2{gap:5px}.cjs .kb .big{min-height:56px}
}
`;
const ENGINE_BIT = (trim: boolean) => (body: string, line: string) => svg('0 0 80 44', `<rect x="6" y="16" width="42" height="18" rx="6" fill="${trim ? PAL.silver : body}"/><rect x="42" y="4" width="26" height="30" rx="4" fill="${trim ? PAL.silver : body}"/><rect x="48" y="9" width="14" height="11" rx="2" fill="${PAL.white}"/><rect x="6" y="22" width="62" height="5" fill="${trim ? line : PAL.white + '88'}"/>${[16, 34, 56].map((x) => c(x, 36, 6, PAL.navy)).join('')}`);

export function openShed(parent: HTMLElement, o: PlaceOptions): Place {
  const p = o.progress, id = p.engine, junior = o.child === 'ezra';
  const pg = page(parent, 'cjs', CSS, { onPause: o.onPause, onBack: () => { close(); o.onBack(); } });
  const tools = el('div', 'tools'), panel = el('div', 'panel2'), turn = el('div', 'turn');
  tools.setAttribute('role', 'group'); tools.setAttribute('aria-label', 'Tools');
  const shed = mountShed(pg.view, { view: 'workshop', reduced: o.reduced });
  const gus = shed.add('gus', [2.35, 0, -0.75], -0.3, 1.4);
  let tool: Tool = 'wash', stopped = false, busy = false;
  let area: 'colour' | 'stripe' = 'colour', tin: string | null = null, tryPart: Part | null = null;
  let grime = dustLevel(looksOf(p, id)) / 3, rubs = 0;

  const look = () => looksOf(p, id);
  const dress = () => { const d = dressOf(p, id); return tryPart ? { ...d, [tryPart.slot]: tryPart.value } : d; };
  const draw = () => { shed.setEngine(drivenSpec(p, id), dress()); shed.dust(grime); pg.showTin(p.coppers); };
  const keepLook = (l: Partial<Look>) => { setLook(p, id, l); o.save(); draw(); };

  // ---------------------------------------------------------------- wash
  const scrub = (at?: { x: number; y: number }) => {
    const hit = at ? shed.over(at.x, at.y) : shed.over(innerWidth / 2, innerHeight / 2);
    if (at && !hit) return;
    if (hit) shed.bubbles(hit);
    if (++rubs % 6 === 1) { sfx('gloop'); gus.act('scrub', 1.2); }
    if (grime <= 0) return;
    grime = Math.max(0, grime - 1 / 45);
    shed.dust(grime);
    if (grime === 0) {
      keepLook({ dust: 0 });
      shed.sparkle(); sfx('sparkle'); gus.act('cheer', 2);
      pg.say('Sparkling clean!');
    }
  };

  // ---------------------------------------------------------------- paint
  const spray = () => {
    if (busy) return;
    if (!tin) { pg.say('Pick a colour first.'); return; }
    if ((look()[area] ?? '').toUpperCase() === tin.toUpperCase()) { pg.say('It is that colour already!'); return; }
    const price = paintPrice(p, id), colour = tin;
    if (p.coppers < price) { sfx('oops'); pg.say(`Paint is ${price} Coppers. ${price - p.coppers} more to go!`); return; }
    const before = p.coppers;
    if (!o.bank.act({ op: 'paint', train: id }).ok) return;
    busy = true;
    const go = () => {
      if (stopped) return;
      busy = false;
      sfx('whoosh'); shed.spray(colour); gus.act('spray', 1.6);
      keepLook({ [area]: colour });
      o.timers.after(0.6, () => { shed.sparkle(); sfx('sparkle'); });
      pg.say(`${PAINTS.find((x) => x.colour === colour)!.name}! Smashing!`);
      paintPanel();
    };
    if (price) countOut(pg, before, price, panel, o.timers, o.reduced, go); else go();
  };
  const paintPanel = () => {
    const l = look();
    const where = el('div', 'where');
    for (const [a, name] of [['colour', 'Body'], ['stripe', 'Trim']] as const) {
      const b = btn(area === a ? 'on' : '', ENGINE_BIT(a === 'stripe')(l.colour, l.stripe ?? PAL.yellow), `Paint the ${name.toLowerCase()}`, () => { area = a; sfx('tap'); paintPanel(); pg.say(a === 'colour' ? 'Paint the engine.' : 'Paint the stripe.', false); });
      b.setAttribute('aria-pressed', String(area === a));
      where.append(b);
    }
    const g = el('div', 'grid swatches');
    for (const t of PAINTS) {
      const b = btn(`sw${tin === t.colour ? ' on' : ''}`, '', t.name, () => { tin = t.colour; sfx('pop'); paintPanel(); pg.say(`${t.name}! Now tap your engine.`); });
      b.style.setProperty('--c', t.colour);
      b.setAttribute('aria-pressed', String(tin === t.colour));
      g.append(b);
    }
    const price = paintPrice(p, id);
    const b = btn(`big${tin && p.coppers >= price ? '' : ' off'}`, `<span>Spray</span>${price ? `${COIN(30)}<span>${price}</span>` : ''}`, price ? `Spray it, ${price} Coppers` : 'Spray it, free', spray);
    // On a phone it sits beside the pictures, so nothing needs scrolling
    if (pg.root.clientHeight < 520) { b.innerHTML = price ? `${COIN(22)}${price}` : PIC.tick; b.className = `spray${tin && p.coppers >= price ? ' ready' : ''}`; where.append(b); fill(where, g); } else fill(where, g, b);
  };

  // ---------------------------------------------------------------- parts
  const partsPanel = () => {
    const l = look(), slots = (['horn', 'lamp', 'cap'] as const).filter((s) => s !== 'cap' || hasChimney(id));
    const g = el('div', 'grid');
    for (const s of slots) for (const part of PARTS.filter((x) => x.slot === s)) {
      const mine = hasPart(p, id, part), on = l[s] === part.value;
      const b = btn(`part${on ? ' on' : ''}${tryPart?.id === part.id ? ' try' : ''}`, `<span class="pp">${PART_PIC[part.id]}</span>${mine ? '' : `<span class="pr">${COIN(20)}${part.price}</span>`}`, `${part.name}${on ? ', on your engine' : mine ? ', yours' : `, ${part.price} Coppers`}`, () => {
        if (busy) return;
        sfx('pop');
        if (mine) { tryPart = null; keepLook({ [s]: part.value }); partsPanel(); pg.say(`${part.name}!`); }
        else { tryPart = part; draw(); partsPanel(); pg.say(`${part.name}. ${part.price} Coppers.${p.coppers < part.price ? ` ${part.price - p.coppers} more to go!` : ''}`); }
        if (s === 'horn') { hush(); playHorn(part.value as Look['horn']); }
      });
      b.dataset.part = part.id;
      g.append(b);
    }
    const kids: HTMLElement[] = [g];
    if (tryPart) {
      const part = tryPart, can = p.coppers >= part.price;
      const buy = btn(`big${can ? '' : ' off'}`, `${COIN(32)}<span>${part.price}</span>`, can ? `Buy the ${part.name.toLowerCase()} for ${part.price} Coppers` : `${part.price - p.coppers} more Coppers to go`, () => {
        if (busy) return;
        const before = p.coppers;
        const r = o.bank.act({ op: 'buy-part', train: id, id: part.id });
        if (!r.ok) { sfx('oops'); pg.say(`You have ${p.coppers} Coppers. ${part.price - p.coppers} more to go!`); return; }
        busy = true;
        countOut(pg, before, part.price, buy, o.timers, o.reduced, () => {
          if (stopped) return;
          busy = false; tryPart = null;
          keepLook({ [part.slot]: part.value });
          shed.sparkle(); sfx('cheer'); gus.act('thumbs_up', 2);
          pg.say(`${part.name} fitted! Grand!`); partsPanel();
        });
      });
      kids.push(buy);
    }
    fill(...kids);
    if (tryPart) panel.scrollTop = panel.scrollHeight;
  };

  // ---------------------------------------------------------------- the brass plate
  const setName = (name: string | null) => {
    keepLook({ name }); shed.sparkle(); sfx('sparkle'); gus.act('thumbs_up', 1.8);
    namePanel(); pg.say(name ? `This engine is called ${name}!` : `Number ${look().number}!`);
  };
  const namePanel = () => {
    const l = look(), g = el('div', 'grid');
    const add = (pic: string, name: string, on: boolean, tap: () => void, aria = name) => {
      const b = btn(`part plate${on ? ' on' : ''}`, `<span class="pp">${pic}</span><span></span>`, aria, tap);
      b.lastElementChild!.textContent = name;
      g.append(b);
    };
    const own = plateName(o.name);
    if (!junior) add(KEYS_PIC, 'Type it', false, () => { sfx('pop'); keyboard(); }, 'Type a name');
    if (own) add(OWN_PIC, own, l.name === own, () => setName(own));
    for (const n of PLATE_NAMES) add(PLATE_PIC[n], n, l.name === n, () => setName(n));
    add(svg(T, `<rect x="6" y="14" width="48" height="32" rx="8" fill="${PAL.yellow}" stroke="${PAL.orange}" stroke-width="3"/><text x="30" y="39" font-family="Fredoka,sans-serif" font-size="24" font-weight="700" text-anchor="middle" fill="${PAL.ink}">${l.number}</text>`), 'Number', !l.name, () => setName(null), `Just the number ${l.number}`);
    fill(g);
  };
  /** Ebony-Rose's big letters. Checked here on the tablet; nothing goes anywhere but her own save. */
  const keyboard = () => {
    let typed = look().name ?? '';
    const wrap = el('div', 'kb'), box = el('div'), plate = el('div', 'plate2');
    wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-label', 'Type a name');
    plate.setAttribute('role', 'status');
    const show = () => { plate.textContent = typed || ' '; };
    const put = (ch: string) => { if (typed.length >= NAME_MOST) { sfx('oops'); return; } sfx('tap'); typed += typed && !typed.endsWith(' ') ? ch.toLowerCase() : ch.toUpperCase(); show(); };
    const rub = () => { sfx('tap'); typed = typed.slice(0, -1); show(); };
    const shut = () => { wrap.remove(); panel.querySelector('button')?.focus(); };
    const ok = () => {
      const n = plateName(typed);
      if (!n) { sfx('oops'); typed = ''; show(); pg.say("Let's try another name!"); return; }
      shut(); setName(n);
    };
    box.append(plate);
    for (const r of ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']) {
      const line = el('div', 'row2');
      for (const ch of r) line.append(btn('k', ch, ch, () => put(ch)));
      if (r.startsWith('Z')) line.append(btn('k', PIC.back.replace(new RegExp(PAL.white, 'g'), PAL.ink).replace('<svg', '<svg width="34" height="34"'), 'Rub out', rub));
      box.append(line);
    }
    const last = el('div', 'row2');
    last.append(btn('big sell', '<span>Close</span>', 'Close', () => { sfx('tap'); shut(); }));
    const space = btn('k', '', 'Space', () => { if (typed && !typed.endsWith(' ')) put(' '); }); space.style.minWidth = '180px';
    last.append(space, btn('big', `${PIC.tick}<span>Done</span>`, 'Done', ok));
    box.append(last); wrap.append(box); pg.root.append(wrap);
    wrap.onkeydown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[a-z]$/i.test(e.key)) { e.preventDefault(); e.stopPropagation(); put(e.key); }
      else if (e.key === 'Backspace') { e.preventDefault(); rub(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(); }
    };
    show(); (box.querySelector('.k') as HTMLElement).focus();
  };

  const fill = (...kids: HTMLElement[]) => {
    const was = panel.contains(document.activeElement) ? [...panel.querySelectorAll('button')].indexOf(document.activeElement as HTMLButtonElement) : -1, at = panel.scrollTop;
    panel.replaceChildren(...kids); panel.style.display = kids.length ? '' : 'none'; panel.scrollTop = at;
    if (was >= 0) (panel.querySelectorAll('button')[was] ?? panel.querySelector('button'))?.focus({ preventScroll: true });
    fit();
  };
  const washPanel = () => fill(btn('big', `<span style="width:52px;height:52px;display:block">${TOOLS[0].pic.replace('<svg', '<svg style="width:100%;height:100%"')}</span><span>Scrub</span>`, 'Scrub the engine', () => { for (let i = 0; i < 6; i++) scrub(); }));
  const use = (t: Tool, say = true) => {
    if (busy) return;
    tool = t;
    if (tryPart) { tryPart = null; draw(); }
    for (const b of tools.children) { const on = (b as HTMLElement).dataset.tool === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
    ({ wash: washPanel, paint: paintPanel, parts: partsPanel, name: namePanel })[t]();
    panel.scrollTop = 0;
    if (say) { gus.act('talk', 3); pg.say(TOOLS.find((x) => x.id === t)!.say); }
  };
  for (const t of TOOLS) {
    const b = btn('tool', t.pic, t.name, () => { sfx('pop'); use(t.id); });
    b.dataset.tool = t.id; b.style.setProperty('--c', t.colour); b.style.setProperty('--b', t.base);
    tools.append(b);
  }
  turn.append(btn('round', PIC.turnL, 'Turn it round to the left', () => { sfx('whoosh'); shed.turn(-1); }), btn('round', PIC.turnR, 'Turn it round to the right', () => { sfx('whoosh'); shed.turn(1); }));

  // On the engine itself: rub to wash, tap to spray, tap twice to spin it round with a whistle
  let down: { id: number; x: number; y: number; far: number } | null = null, lastTap = 0;
  pg.view.style.touchAction = 'none';
  pg.view.onpointerdown = (e) => { down = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; pg.view.setPointerCapture?.(e.pointerId); if (tool === 'wash') scrub({ x: e.clientX, y: e.clientY }); };
  pg.view.onpointermove = (e) => {
    if (!down || down.id !== e.pointerId) return;
    const d = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    if (d < 14) return;
    down.far += d; down.x = e.clientX; down.y = e.clientY;
    if (tool === 'wash') scrub({ x: e.clientX, y: e.clientY });
  };
  pg.view.onpointerup = (e) => {
    if (!down || down.id !== e.pointerId) return;
    const { far } = down; down = null;
    if (far > 20 || !shed.over(e.clientX, e.clientY)) return;
    const now = performance.now();
    if (now - lastTap < 350) { lastTap = 0; shed.spin(); hush(); playHorn(look().horn); return; }
    lastTap = now;
    if (tool === 'paint' && tin) spray();
  };
  pg.view.onpointercancel = () => { down = null; };

  const fit = () => {
    const small = pg.root.clientHeight < 520, left = (small ? 170 : 110), right = panel.offsetWidth;
    pg.bubble.style.top = small ? '10px' : '22px';
    shed.shift((right - left) / 2);
    turn.style.left = `calc(50% - ${(right - left) / 2}px)`;
  };
  pg.root.append(tools, panel, turn);
  const watch = new ResizeObserver(fit); watch.observe(pg.root);
  draw(); use('wash', false);
  o.bank.attach(p, o.save, () => { if (!busy) draw(); });
  void o.bank.sync();
  gus.act('wave', 2);
  pg.say(`Hello! I'm Gus. ${grime > 0 ? 'Your engine is dusty! Give it a rub.' : `What shall we do to your ${trainSpec(id).name}?`}`);
  (tools.firstElementChild as HTMLElement).focus({ preventScroll: true });

  function close() { if (stopped) return; stopped = true; hush(); watch.disconnect(); shed.dispose(); document.querySelectorAll('.cjk-coin,.cjk-count').forEach((x) => x.remove()); pg.close(); }
  return { close };
}
