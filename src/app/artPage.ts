/** All the shared art on one page, for grown-ups to check: /bricktown/?test&art */
import * as THREE from 'three';
import { checkpointFlag, chest, coin, gem, goalArch, heart, key, openChest, padlock3d, preloadShared, present, raiseFlag, signpost, star, trophy } from '../core/shared3d';
import { PAL } from '../core/palette';
import { spriteEl } from '../core/sprites';
import { h, htmlEl } from '../ui/dom';
import { icons } from '../ui/icons';
import { toyButton } from '../ui/toyButton';
import { toyIcons, type ToyIconName } from '../ui/toyIcons';

export function artPage(root: HTMLElement): () => void {
  const part = (title: string, ...kids: (Node | string)[]) => h('section', { class: 'artpage-part' }, h('h2', {}, title), h('div', { class: 'artpage-row' }, ...kids));
  const sp = (group: string, name: string, size: number, fallback?: string) => spriteEl('shared', group, name, { size, fallback });
  const names = Object.keys(toyIcons) as ToyIconName[];
  const canvas = h('canvas', { width: 1600, height: 760, style: 'width:800px;max-width:100%;border-radius:16px' });
  const page = h('div', { class: 'artpage' },
    part('Coin', sp('coin', 'coin_spin', 128, icons.coin), sp('coin', 'coin_still', 64, icons.coin), sp('coin', 'coin_still', 32, icons.coin)),
    part('Stars', sp('stars', 'star_full', 96, icons.star), sp('stars', 'star_full', 64, icons.star), sp('stars', 'star_empty', 96), sp('stars', 'star_full', 32, icons.star)),
    part('Hearts, gems and keys', sp('heart', 'heart_beat', 72), sp('heart', 'heart_full', 72), sp('heart', 'heart_empty', 72), ...['pink', 'teal', 'lilac', 'green', 'blue'].map((c) => sp('gem', `gem_${c}`, 64)), sp('key', 'key_spin', 72), sp('key', 'key_still', 64)),
    part('Effects', ...['pink', 'yellow', 'blue', 'green', 'lilac', 'orange'].map((c) => sp('fx', `confetti_${c}`, 36)), sp('fx', 'sparkle_twinkle_02', 64), sp('fx', 'puff_pop_02', 80), sp('fx', 'ring_grow_02', 80), ...['one', 'two', 'three'].map((n) => sp('fx', `note_${n}`, 48)), sp('hand', 'hand_tap', 120)),
    part('End of a round', ...['card', 'ribbon', 'plinth', 'window'].map((n) => sp('results', `results_${n}`, 160))),
    part('In 3D', canvas),
    part('Loading', h('div', { class: 'toybox-loading here' }, sp('toybox', 'toybox_loop', 260))),
    part('Big buttons', ...['play', 'map', 'book', 'basket', 'medal', 'hat'].map((n) => toyButton({ picture: sp('buttons', `button_${n}`, 72), kind: 'quiet', size: 96, aria: n }))),
    part('Icons', ...names.map((n, i) => toyButton({ icon: n, kind: (['main', 'second', 'quiet'] as const)[i % 3], size: 72, aria: n }))),
    part('Sizes', toyButton({ icon: 'play', size: 96, aria: 'play' }), toyButton({ icon: 'map', kind: 'second', size: 72, aria: 'map' }), toyButton({ icon: 'close', kind: 'quiet', size: 56, aria: 'close' }), toyButton({ icon: 'again', label: 'Again', kind: 'main' }), ...(['tick', 'undo', 'camera'] as const).map((n) => htmlEl(toyIcons[n]))),
  );
  root.append(page);

  let raf = 0, renderer: THREE.WebGLRenderer | null = null;
  void preloadShared().then(() => {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(1600, 760, false);
    renderer.toneMapping = THREE.NeutralToneMapping;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#7DD3FC');
    scene.add(new THREE.HemisphereLight('#D6EEFF', '#F2D7B0', 3));
    const sun = new THREE.DirectionalLight('#FFF1D6', 2.4);
    sun.position.set(-2, 4, 3);
    scene.add(sun);
    // Small things in front, tall things behind, and the arch over the lot
    const lid = chest(), flag = checkpointFlag();
    const things = [coin(), star(), star(false), heart(), gem(), key(), padlock3d()], tall = [lid, present(), trophy('bronze'), trophy('silver'), trophy('gold'), flag, signpost()];
    things.forEach((o, i) => { o.position.set((i - 3) * 0.72, 0.35, 1.6); scene.add(o); });
    tall.forEach((o, i) => { o.position.set((i - 3) * 1.02, 0, 0); scene.add(o); });
    const arch = goalArch();
    arch.position.z = -1.6; arch.scale.setScalar(1.5);
    scene.add(arch);
    const cam = new THREE.PerspectiveCamera(30, 1600 / 760, 0.1, 40);
    cam.position.set(0, 3.2, 13);
    cam.lookAt(0, 2.5, 0);
    const draw = (t: number) => {
      const k = (Math.sin(t / 900) + 1) / 2;
      openChest(lid, k); raiseFlag(flag, k, k > 0.3 ? PAL.green : PAL.silver);
      things.forEach((o, i) => { o.rotation.y = Math.sin(t / 900 + i) * 0.9; }); renderer!.render(scene, cam); raf = requestAnimationFrame(draw); };
    draw(0);
  });
  return () => { cancelAnimationFrame(raf); renderer?.dispose(); page.remove(); };
}
