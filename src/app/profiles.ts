/** "Who's playing?" and the make-a-player screen. */
import * as THREE from 'three';
import { ANIMALS, PAINTS, animal } from '../core/animals';
import { buildAvatar, type Avatar } from '../core/avatar3d';
import { loadAnimals, MADE } from '../core/avatarParts';
import { createStage, mesh, toyMaterial } from '../core/engine';
import { addPlayer, canAddPlayer, choosePlayer, listPlayers, updatePlayer } from '../core/profiles';
import type { AnimalId, Profile } from '../core/types';
import { avatarIcon } from '../ui/avatarIcon';
import { button, h, htmlEl, iconEl } from '../ui/dom';
import { sfx } from '../core/audio';

export function whoIsPlaying(root: HTMLElement, onChosen: () => void, onGrownups: () => void): () => void {
  const screen = h('div', { class: 'screen', style: 'justify-content:center;gap:28px;background:linear-gradient(#9ED8FF,#DDF1FF 60%,#CDEFB4 60%,#A8DC84)' });
  screen.append(h('h1', { class: 'title' }, "Who's playing?"));

  const grid = h('div', { class: 'players' });
  for (const p of listPlayers()) {
    grid.append(h('button', {
      class: 'player-tile', type: 'button', 'aria-label': p.name,
      onClick: () => { sfx('pop'); choosePlayer(p.id); onChosen(); },
    }, htmlEl(avatarIcon(p.animal, p.colour)), h('span', {}, p.name), h('span', { class: 'coins' }, iconEl('coin'), String(p.coins))));
  }
  if (canAddPlayer()) {
    grid.append(h('button', {
      class: 'player-tile add', type: 'button', 'aria-label': 'Add a new player',
      onClick: () => { sfx('pop'); dispose(); makePlayer(root, null, onChosen, () => whoIsPlaying(root, onChosen, onGrownups)); },
    }, h('span', { class: 'plus' }, iconEl('plus'))));
  }
  screen.append(grid);

  const grown = button({ icon: 'grownups', label: 'Grown-ups', colour: 'white', onClick: onGrownups });
  grown.style.position = 'absolute'; grown.style.right = '16px'; grown.style.bottom = '16px'; grown.style.fontSize = '18px';
  screen.append(grown);

  root.replaceChildren(screen);
  function dispose() { /* nothing live on this screen */ }
  return dispose;
}

/** Create a new player, or edit one when `existing` is given. */
export function makePlayer(root: HTMLElement, existing: Profile | null, onDone: () => void, onBack: () => void): () => void {
  let chosen: AnimalId = existing?.animal ?? ANIMALS[Math.floor(Math.random() * ANIMALS.length)].id;
  let colour = existing?.colour ?? animal(chosen).colour;

  const screen = h('div', { class: 'screen', style: 'justify-content:center;background:linear-gradient(#9ED8FF,#DDF1FF)' });
  const preview = h('div', { class: 'preview card', style: 'padding:0' });
  const right = h('div', { class: 'card' });
  const maker = h('div', { class: 'maker' }, preview, right);

  const back = button({ icon: 'back', aria: 'Back', colour: 'white', round: true, onClick: () => { dispose(); onBack(); } });
  back.style.position = 'absolute'; back.style.left = '16px'; back.style.top = '16px';

  // 3D preview turning on a plinth
  const stage = createStage(preview, { sky: '#E6F5FF' });
  stage.scene.fog = null;
  stage.camera.position.set(0, 1.6, 5.2);
  stage.camera.lookAt(0, 0.95, 0);
  const plinth = mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.32, 48), toyMaterial('#FFFFFF'));
  plinth.position.y = -0.16;
  stage.scene.add(plinth);
  const rim = mesh(new THREE.TorusGeometry(1.3, 0.06, 12, 64), toyMaterial('#FFD84D'));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0;
  stage.scene.add(rim);
  let avatar: Avatar | null = null;
  const holder = new THREE.Group();
  stage.scene.add(holder);
  const rebuild = () => {
    if (avatar) holder.remove(avatar.group);
    avatar = buildAvatar(chosen, colour);
    holder.add(avatar.group);
  };
  rebuild();
  void loadAnimals(MADE).then(() => { if (MADE.has(chosen) && root.contains(stage.renderer.domElement)) rebuild(); });
  let pop = 0;
  stage.onFrame((dt, t) => {
    holder.rotation.y = Math.sin(t * 0.6) * 0.6 + 0.3;
    pop = Math.max(0, pop - dt * 4);
    holder.scale.setScalar(1 + Math.sin(pop * Math.PI) * 0.12);
    avatar?.update(dt, t);
  });
  stage.start();

  // Choices
  const name = h('input', { class: 'name-input', maxlength: 16, placeholder: 'Name', 'aria-label': 'Name', value: existing?.name ?? '', autocomplete: 'off', enterkeyhint: 'done' }) as HTMLInputElement;

  const animals = h('div', { class: 'grid animals' });
  const animalBtns = new Map<AnimalId, HTMLElement>();
  const paints = h('div', { class: 'grid paints' });
  const paintBtns: HTMLElement[] = [];

  const refreshIcons = () => {
    for (const [id, b] of animalBtns) {
      b.innerHTML = avatarIcon(id, id === chosen ? colour : undefined);
      b.classList.toggle('on', id === chosen);
    }
    paintBtns.forEach((b) => b.classList.toggle('on', b.dataset.c === colour));
  };
  for (const a of ANIMALS) {
    const b = h('button', { class: 'choice', type: 'button', 'aria-label': a.name, onClick: () => {
      sfx('pop'); chosen = a.id; colour = a.colour; pop = 1; rebuild(); refreshIcons();
    } });
    animalBtns.set(a.id, b);
    animals.append(b);
  }
  for (const c of PAINTS) {
    const b = h('button', { class: 'swatch', type: 'button', 'aria-label': `Colour ${c}`, 'data-c': c, onClick: () => {
      sfx('tap'); colour = c; pop = 1; rebuild(); refreshIcons();
    } });
    b.style.background = c;
    paintBtns.push(b);
    paints.append(b);
  }
  refreshIcons();

  const done = button({ icon: 'tick', label: existing ? 'Done' : "Let's go!", colour: 'green', big: true, onClick: () => {
    const nm = name.value.trim() || animal(chosen).name;
    if (existing) updatePlayer(existing.id, { name: nm, animal: chosen, colour });
    else choosePlayer(addPlayer(nm, chosen, colour).id);
    sfx('cheer');
    dispose();
    onDone();
  } });
  done.style.width = '100%'; done.style.marginTop = '16px';

  right.append(
    name,
    h('div', { class: 'label' }, 'Pick an animal'), animals,
    h('div', { class: 'label' }, iconEl('paint'), 'Paint it'), paints,
    done,
  );
  screen.append(maker, back);
  root.replaceChildren(screen);

  function dispose() { stage.dispose(); }
  return dispose;
}
