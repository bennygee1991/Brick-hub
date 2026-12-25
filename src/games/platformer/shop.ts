/** The Paint and Hat Shop: Bolt on a turntable. Trying on is free; buying is with town coins. */
import { sfx } from '../../core/audio';
import { fanfare } from '../../ui/celebrate';
import { createStage, mesh } from '../../core/engine';
import { PAL } from '../../core/palette';
import { hush, speak } from '../../core/speak';
import type { Profile } from '../../core/types';
import { button, h, iconEl } from '../../ui/dom';
import { drum, paint } from './hubModels';
import { hatIcon } from './looksIcons';
import { boltModel, buyLook, HATS, ownsLook, PAINTS, secretHat, wearLook, type Look, type LookKind } from './looks';
import { progress } from './progress';
import { openSheet } from './sheet';

export function openShop(parent: HTMLElement, p: Profile, onClose: () => void): () => void {
  const mine = progress(p).looks;
  const now: Look = { paint: mine.paint, hat: mine.hat };
  /** What is being tried on and isn't theirs yet. */
  let trying: { kind: LookKind; id: string } | null = null;
  const s = openSheet(parent, { cls: 'bt-shop', title: 'Paint and Hats', onClose: () => { stage.dispose(); onClose(); } });
  const coins = h('span', {}, String(p.coins));
  s.corner.append(h('div', { class: 'pill', 'aria-label': 'your coins' }, iconEl('coin'), coins));

  // ---- the turntable
  const turn = h('div', { class: 'bt-turn' });
  const goods = h('div', { class: 'bt-goods card' });
  s.body.append(turn, goods);
  const stage = createStage(turn, { sky: PAL.sky, horizon: PAL.butter, fov: 30, rest: () => false, hidden: () => false, bake: false });
  const plate = mesh(drum(1.05, 0.16, 40), paint(PAL.cream)); plate.position.y = -0.08;
  const rim = mesh(drum(1.18, 0.12, 40), paint(PAL.orange)); rim.position.y = -0.16;
  stage.scene.add(plate, rim);
  let bot = boltModel(now, 1);
  stage.scene.add(bot.group);
  stage.camera.position.set(0, 1.5, 6.2); stage.camera.lookAt(0, 0.86, 0);
  let spin = 0, hop = 0;
  stage.onFrame((dt, t) => {
    spin += dt * 0.7; hop = Math.max(0, hop - dt * 2.4);
    bot.group.rotation.y = Math.sin(spin) * 0.9 + (hop > 0 ? hop * Math.PI * 2 : 0);
    bot.group.position.y = Math.sin(hop * Math.PI) * 0.35;
    bot.arms[1].rotation.z = hop > 0 ? 2.4 : 0.15 + Math.sin(t * 2) * 0.05; bot.arms[0].rotation.z = hop > 0 ? -2.4 : -0.15 - Math.sin(t * 2) * 0.05;
  });
  stage.start();
  const dress = () => { bot.group.removeFromParent(); bot = boltModel(now, 1); stage.scene.add(bot.group); hop = 1; };

  // ---- what there is
  const say = (t: string) => { hush(); void speak(t); };
  const choose = (kind: LookKind, id: string | null) => {
    if (kind === 'hat' && id && secretHat(p, id)) { sfx('land'); say('A secret hat! A friend behind a Gear Door has it!'); return; }
    if (kind === 'paint') now.paint = id!; else now.hat = id;
    dress();
    if (id === null || ownsLook(p, kind, id)) { trying = null; wearLook(p, kind, id); back(kind === 'paint' ? 'hat' : 'paint'); sfx('chirp'); say(id === null ? 'No hat!' : (kind === 'paint' ? PAINTS : HATS).find((x) => x.id === id)!.name); }
    else { trying = { kind, id }; back(kind === 'paint' ? 'hat' : 'paint'); const it = (kind === 'paint' ? PAINTS : HATS).find((x) => x.id === id)!; sfx('pop'); say(`${it.name}! ${it.price} coins.`); }
    draw();
  };
  /** Only one thing is tried at a time: the other goes back to what is theirs. */
  function back(kind: LookKind) {
    const own = kind === 'paint' ? mine.paint : mine.hat;
    if ((kind === 'paint' ? now.paint : now.hat) === own) return;
    if (kind === 'paint') now.paint = own!; else now.hat = own;
    dress();
  }
  const tile = (kind: LookKind, id: string | null, name: string, price: number, look: Node) => {
    const own = id === null || ownsLook(p, kind, id), on = (kind === 'paint' ? now.paint : now.hat) === id;
    const b = h('button', { type: 'button', class: `bt-tile ${kind}${on ? ' on' : ''}${own ? ' own' : ''}`, 'aria-pressed': String(on), 'aria-label': `${name}${own || !price ? '' : `, ${price} coins`}` }, look,
      own || !price ? null : h('small', {}, iconEl('coin'), String(price)));
    b.addEventListener('click', () => choose(kind, id));
    return b;
  };
  const buyRow = h('div', { class: 'bt-buy' });
  turn.append(buyRow);
  function draw() {
    coins.textContent = String(p.coins);
    const y = goods.scrollTop;
    goods.replaceChildren(
      h('div', { class: 'bt-tiles' }, ...PAINTS.map((x) => tile('paint', x.id, x.name, x.price, h('i', { class: `bt-swatch ${x.with ?? ''}`, style: `background-color:${x.colour}` })))),
      h('div', { class: 'bt-tiles hats' }, ...HATS.map((x) => tile('hat', x.id, secretHat(p, x.id) ? 'A secret hat' : x.name, x.price, h('i', { class: 'bt-hat', html: hatIcon(secretHat(p, x.id) ? 'secret' : x.id) }))), tile('hat', null, 'No hat', 0, h('i', { class: 'bt-hat', html: hatIcon('none') }))));
    goods.scrollTop = y;
    buyRow.replaceChildren();
    if (!trying) { buyRow.classList.remove('show'); return; }
    buyRow.classList.add('show');
    const { kind, id } = trying, it = (kind === 'paint' ? PAINTS : HATS).find((x) => x.id === id)!, short = it.price - p.coins;
    const buy = button({ icon: 'coin', label: short > 0 ? `${short} more to go` : `Buy ${it.price}`, colour: short > 0 ? 'white' : 'green', onClick: () => {
      if (short > 0) { sfx('land'); say(`${short} more coin${short === 1 ? '' : 's'} to go!`); return; }
      if (buyLook(p, kind, id) !== 'bought') return;
      trying = null; fanfare('part'); hop = 1; say(`${it.name}! It's yours!`); draw();
    } });
    buyRow.append(buy, button({ icon: 'cross', aria: 'Put it back', colour: 'blue', round: true, onClick: () => { sfx('pop'); trying = null; back(kind); draw(); } }));
  }
  draw();
  say('Try anything on!');
  return s.close;
}
