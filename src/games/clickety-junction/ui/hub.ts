/**
 * The Engine Shed hub: four big doors along the back wall and the child's own
 * engine on the turntable, steaming gently. Pictures and voice first. When a
 * grown-up has moved the child up a stage, the Driver's Cap is given here.
 */
import { sfx } from '../../../core/audio';
import { PAL } from '../../../core/palette';
import type { SceneTimers } from '../../../core/timers';
import type { AnimalId } from '../../../core/types';
import { hush, speak } from '../../../homework/speech';
import { confettiBurst } from '../../../ui/celebrate';
import { dressOf, drivenSpec, looksOf } from '../core/yard';
import type { CjProgress } from '../core/progress';
import { mountShed } from '../scenes/shed3d';
import { capped } from './cap';
import { PIC, btn, el, page, svg, type Place } from './kit';

export type DoorId = 'drive' | 'yard' | 'shed' | 'lines';
/** Stars that open the New Lines. */
export const LINES_STARS = 30;

const rails = `<rect x="6" y="84" width="108" height="5" rx="2" fill="${PAL.stone}"/>`;
const wheels = (xs: number[], r = 9, y = 78) => xs.map((x) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${PAL.yellow}"/><circle cx="${x}" cy="${y}" r="${r * 0.4}" fill="${PAL.steel}"/>`).join('');
const PICS: Record<DoorId, (body: string) => string> = {
  drive: (c) => svg('0 0 120 94', `${rails}<rect x="18" y="42" width="60" height="32" rx="10" fill="${c}"/><rect x="66" y="22" width="34" height="52" rx="6" fill="${c}"/><rect x="73" y="29" width="20" height="17" rx="4" fill="${PAL.glass}"/><rect x="27" y="22" width="13" height="22" rx="3" fill="${PAL.steel}"/><rect x="23" y="17" width="21" height="8" rx="4" fill="${PAL.steel}"/><circle cx="54" cy="41" r="8" fill="${PAL.yellow}"/>${wheels([32, 58, 86])}<circle cx="20" cy="9" r="6" fill="${PAL.white}"/><circle cx="8" cy="5" r="4" fill="${PAL.white}"/>`),
  yard: () => svg('0 0 120 94', `${rails}<path d="M92 82V12H34" stroke="${PAL.orange}" stroke-width="9" fill="none" stroke-linejoin="round"/><path d="M46 16v18" stroke="${PAL.silver}" stroke-width="3"/><rect x="35" y="33" width="22" height="16" rx="3" fill="${PAL.oak}"/><path d="M35 33l22 16M57 33L35 49" stroke="${PAL.wood}" stroke-width="2.500"/><rect x="10" y="56" width="46" height="18" rx="4" fill="${PAL.leaf}"/><rect x="62" y="56" width="46" height="18" rx="4" fill="${PAL.blue}"/>${wheels([20, 46, 72, 98], 6, 78)}`),
  shed: () => svg('0 0 120 94', `<rect x="12" y="46" width="32" height="38" rx="5" fill="${PAL.red}"/><rect x="46" y="40" width="32" height="44" rx="5" fill="${PAL.yellow}"/><rect x="80" y="46" width="30" height="38" rx="5" fill="${PAL.teal}"/><ellipse cx="28" cy="46" rx="16" ry="6" fill="${PAL.white}"/><ellipse cx="62" cy="40" rx="16" ry="6" fill="${PAL.white}"/><ellipse cx="95" cy="46" rx="15" ry="6" fill="${PAL.white}"/><path d="M66 38L88 8" stroke="${PAL.oak}" stroke-width="7" stroke-linecap="round"/><path d="M82 4l14 9-6 9-14-9z" fill="${PAL.pink}"/>`),
  lines: () => svg('0 0 120 94', `<rect x="10" y="10" width="100" height="74" rx="10" fill="${PAL.grass}"/><path d="M10 62c22-10 36 6 56-4s28-14 44-6v22a10 10 0 0 1-10 10H20a10 10 0 0 1-10-10z" fill="${PAL.sky}"/><path d="M24 28c22 0 20 36 40 36s20-36 34-36" fill="none" stroke="${PAL.cream}" stroke-width="7"/><path d="M24 28c22 0 20 36 40 36s20-36 34-36" fill="none" stroke="${PAL.wood}" stroke-width="4" stroke-dasharray="3 6"/><circle cx="24" cy="28" r="7" fill="${PAL.red}"/><circle cx="64" cy="64" r="7" fill="${PAL.orange}"/><circle cx="98" cy="28" r="7" fill="${PAL.purple}"/>`),
};

const CSS = `
.cjh h1{position:absolute;left:0;right:0;top:calc(var(--topp) + 4px);margin:0;text-align:center;font-size:clamp(30px,5vw,54px);font-weight:700;color:${PAL.white};text-shadow:0 4px 0 ${PAL.ink}88;pointer-events:none}
.cjh .doors{position:absolute;left:0;right:0;top:15%;display:flex;justify-content:center;gap:clamp(12px,2vw,26px);padding:0 12px;z-index:3}
.cjh .door{width:clamp(160px,18.500vw,224px);height:clamp(206px,35vh,292px);border-radius:112px 112px 20px 20px;background:${PAL.navy};border:9px solid ${PAL.red}!important;color:${PAL.white}!important;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;padding:0 6px 12px;font-size:clamp(21px,2.300vw,28px)!important;font-weight:700!important;box-shadow:0 7px 0 ${PAL.ink}66;position:relative}
.cjh .door .p{width:74%;max-height:60%}.cjh .door .p svg{width:100%;height:100%;display:block}
.cjh .door.main{box-shadow:0 0 0 7px ${PAL.yellow},0 0 34px 8px ${PAL.yellow}99;animation:cjhglow 1.800s ease-in-out infinite}
.cjh .door.shut{background:${PAL.slate};border-color:${PAL.brick_dark}!important}.cjh .door.shut .p{opacity:.75}
.cjh .door .need{display:flex;align-items:center;gap:5px;font-size:24px;color:${PAL.butter}}.cjh .door .need svg{width:28px;height:28px}
.cjh .door .lock{position:absolute;left:50%;top:15%;width:58px;height:58px;margin-left:-29px}
.cjh .door .lock.no{animation:cjhno .5s}
.cjh .me{width:76px;height:76px;border-radius:50%;background:${PAL.white};box-shadow:0 5px 0 ${PAL.silver};padding:7px;box-sizing:border-box}.cjh .me svg{width:100%;height:100%;overflow:visible}
.cjh .capday{position:absolute;inset:0;background:${PAL.ink}99;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;z-index:20}
.cjh .capday .face{width:min(46vh,340px);height:min(46vh,340px);border-radius:50%;background:${PAL.butter};box-shadow:0 0 0 12px ${PAL.white};padding:34px;box-sizing:border-box}
.cjh .capday .face svg{width:100%;height:100%;overflow:visible}
.cjh .capday .words{background:${PAL.white};border-radius:26px;padding:12px 28px;font-size:clamp(24px,3.600vw,38px);font-weight:700;text-align:center;max-width:88vw}
.cjh .capday .cj-cap{animation:cjhcap 1.300s cubic-bezier(.3,.7,.4,1.200) both .5s}
@keyframes cjhglow{50%{box-shadow:0 0 0 7px ${PAL.yellow},0 0 54px 18px ${PAL.yellow}cc}}
@keyframes cjhno{20%,60%{transform:rotate(-16deg)}40%,80%{transform:rotate(16deg)}}
@keyframes cjhcap{0%{transform:translateY(-190px) rotate(-14deg)}70%{transform:translateY(5px)}100%{transform:none}}
@media (max-height:520px){.cjh .topl{flex-direction:column}.cjh h1{font-size:28px}.cjh .doors{top:50px;gap:12px}.cjh .door{width:132px;height:152px;border-width:6px!important;font-size:18px!important;padding-bottom:8px;border-radius:70px 70px 14px 14px}.cjh .door .need{font-size:18px}.cjh .door .need svg{width:20px;height:20px}.cjh .door .lock{width:42px;height:42px;margin-left:-21px;top:8%}.cjh .me{width:72px;height:72px}.cjh .capday{gap:10px}.cjh .capday .face{padding:20px;box-shadow:0 0 0 7px ${PAL.white};width:150px;height:150px}}
@media (prefers-reduced-motion:reduce){.cjh .door.main,.cjh .capday .cj-cap{animation:none}}
`;

export interface HubOptions {
  child: 'ezra' | 'ebony'; progress: CjProgress; animal: AnimalId; colour?: string; timers: SceneTimers; reduced: boolean;
  /** Say hello (once a visit), and which door to stand at. */
  hello: boolean; at?: DoorId;
  onDoor(id: Exclude<DoorId, 'lines'>): void; onPause(): void;
  /** The Driver's Cap has been given for this stage. */
  onCap(stage: number): void;
}

export const CAP_WORDS: Record<number, string> = { 2: "You've got your lever licence!", 3: "Full cab! You're a real driver!" };

export function openHub(parent: HTMLElement, o: HubOptions): Place {
  const p = o.progress;
  const pg = page(parent, 'cjh', CSS, { onPause: o.onPause });
  pg.showTin(p.coppers);
  const me = el('div', 'me'); me.setAttribute('role', 'img');
  const face = () => { me.style.display = p.capSeen >= 2 ? '' : 'none'; me.innerHTML = capped(o.animal, o.colour, p.capSeen); me.setAttribute('aria-label', "You, in your driver's cap"); };
  face(); pg.topl.append(me);
  const title = el('h1'); title.textContent = 'Clickety Junction';
  const doors = el('div', 'doors'); doors.setAttribute('role', 'group'); doors.setAttribute('aria-label', 'Where shall we go?');

  const shut = () => {
    sfx('oops');
    lock.classList.remove('no'); void lock.getBoundingClientRect(); lock.classList.add('no');
    toot.act('talk', 3.5);
    const more = LINES_STARS - p.stars;
    pg.say(more > 0 ? `New Lines need ${LINES_STARS} stars. You have ${p.stars}. Drive some more trains to win stars!` : 'You have won all the stars you need! The New Lines will open soon.');
  };
  const DOORS: [DoorId, string][] = [['drive', 'Drive'], ['yard', 'Train Yard'], ['shed', 'Paint and Fix'], ['lines', 'New Lines']];
  const lock = el('div', 'lock', PIC.padlock);
  const all = DOORS.map(([id, name]) => {
    const locked = id === 'lines';
    const b = btn(`door${id === 'drive' ? ' main' : ''}${locked ? ' shut' : ''}`, `<span class="p">${PICS[id](looksOf(p, p.engine).colour)}</span><span>${name}</span>${locked ? `<span class="need">${PIC.star}${LINES_STARS}</span>` : ''}`, locked ? `${name}, needs ${LINES_STARS} stars` : name, () => {
      if (locked) { shut(); return; }
      sfx('go'); void speak(name); o.onDoor(id as Exclude<DoorId, 'lines'>);
    });
    b.dataset.door = id;
    if (locked) b.append(lock);
    doors.append(b);
    return b;
  });
  doors.onkeydown = (e) => {
    const way = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (!way) return;
    e.preventDefault();
    const i = (all.indexOf(document.activeElement as HTMLButtonElement) + way + all.length) % all.length;
    all[i].focus(); sfx('tap'); void speak(DOORS[i][1]);
  };
  pg.root.append(title, doors);
  pg.bubble.style.bottom = '4%';

  const shed = mountShed(pg.view, { view: 'hub', reduced: o.reduced });
  shed.setEngine(drivenSpec(p), dressOf(p));
  const toot = shed.add('toot', [2.9, 0, 1.7], -0.35, 1.25);
  const barnaby = shed.add('barnaby', [-3, 0, 1.6], 0.35, 1.45);
  all[Math.max(0, DOORS.findIndex(([id]) => id === o.at))].focus({ preventScroll: true });
  o.timers.after(0.3, () => barnaby.act('wave', 2));

  const capDay = p.stage > p.capSeen;
  if (capDay) {
    const stage = p.stage, words = `${CAP_WORDS[stage]}`;
    p.capSeen = stage;
    o.onCap(stage);
    const card = el('div', 'capday');
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', "Driver's Cap");
    card.append(el('div', 'face', capped(o.animal, o.colour, stage)), el('div', 'words', words));
    const done = btn('big', `${PIC.tick}<span>Hooray!</span>`, 'Hooray!', () => { sfx('tap'); hush(); card.remove(); face(); all[0].focus(); pg.say('Where shall we go?', false); });
    card.append(done);
    pg.root.append(card);
    done.focus();
    barnaby.act('ring_bell', 3);
    o.timers.after(o.reduced ? 0.1 : 1.3, () => { if (!card.isConnected) return; sfx('cheer'); toot.act('cheer', 3); confettiBurst(card, { amount: 90, ms: 3500 }); void speak(words); });
  } else if (o.hello) { toot.act('talk', 3); pg.say('Clickety Junction! Where shall we go?', false); }

  return { close() { hush(); shed.dispose(); pg.close(); } };
}
