/** All the shared art on one page, for grown-ups to check: /bricktown/?test&art */
import * as THREE from 'three';
import { coin, preloadShared, star } from '../core/shared3d';
import { spriteEl } from '../core/sprites';
import { h, htmlEl } from '../ui/dom';
import { icons } from '../ui/icons';
import { toyButton } from '../ui/toyButton';
import { toyIcons, type ToyIconName } from '../ui/toyIcons';

export function artPage(root: HTMLElement): () => void {
  const part = (title: string, ...kids: (Node | string)[]) => h('section', { class: 'artpage-part' }, h('h2', {}, title), h('div', { class: 'artpage-row' }, ...kids));
  const sp = (group: string, name: string, size: number, fallback?: string) => spriteEl('shared', group, name, { size, fallback });
  const names = Object.keys(toyIcons) as ToyIconName[];
  const canvas = h('canvas', { width: 640, height: 300, style: 'width:320px;height:150px;border-radius:16px' });
  const page = h('div', { class: 'artpage' },
    part('Coin', sp('coin', 'coin_spin', 128, icons.coin), sp('coin', 'coin_still', 64, icons.coin), sp('coin', 'coin_still', 32, icons.coin)),
    part('Stars', sp('stars', 'star_full', 96, icons.star), sp('stars', 'star_full', 64, icons.star), sp('stars', 'star_empty', 96), sp('stars', 'star_full', 32, icons.star)),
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
    renderer.setSize(640, 300, false);
    renderer.toneMapping = THREE.NeutralToneMapping;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#7DD3FC');
    scene.add(new THREE.HemisphereLight('#D6EEFF', '#F2D7B0', 3));
    const sun = new THREE.DirectionalLight('#FFF1D6', 2.4);
    sun.position.set(-2, 4, 3);
    scene.add(sun);
    const things = [coin(), star(), star(false)];
    things.forEach((o, i) => { o.position.x = (i - 1) * 0.8; scene.add(o); });
    const cam = new THREE.PerspectiveCamera(30, 640 / 300, 0.1, 20);
    cam.position.set(0, 0.5, 2.6);
    cam.lookAt(0, 0, 0);
    const draw = (t: number) => { things.forEach((o, i) => { o.rotation.y = Math.sin(t / 900 + i) * 0.9; }); renderer!.render(scene, cam); raf = requestAnimationFrame(draw); };
    draw(0);
  });
  return () => { cancelAnimationFrame(raf); renderer?.dispose(); page.remove(); };
}
