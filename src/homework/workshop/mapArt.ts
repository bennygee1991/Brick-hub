/**
 * The workshop behind the map: the pegboard wall and bench, the slow gears, and the shelf each machine stands
 * on (art/blender/homework/sprites/workshop_map.py). Until the pictures load, or if they
 * never do, the plain wall and drawn gears stay.
 */
import { loadAtlas } from '../../core/sprites';
import { h, htmlEl } from '../../ui/dom';

const WALL = 'workshop_map', BITS = 'workshop_map_bits';
/** The gears on the wall: where the middle is (% of the screen) and how wide (px). */
const GEARS: [number, number, number][] = [[88, 4, 120], [98, 50, 150], [69, 2, 96], [45, 4, 110]];

/** One frame as a canvas of its own size. `trim`: this many pixels off every side. */
async function still(group: string, name: string, cls: string, trim = 0): Promise<HTMLCanvasElement | null> {
  const atlas = await loadAtlas('homework', group), f = atlas?.frames[name];
  if (!atlas || !f) return null;
  const s = atlas.scale, c = document.createElement('canvas');
  c.className = cls;
  c.width = Math.round((f.w - trim * 2) * s);
  c.height = Math.round((f.h - trim * 2) * s);
  c.getContext('2d')?.drawImage(atlas.image, (f.x + trim) * s, (f.y + trim) * s, c.width, c.height, 0, 0, c.width, c.height);
  return c;
}

const drawnGear = () => htmlEl(`<svg viewBox="0 0 100 100"><g fill="currentColor">${Array.from({ length: 10 }, (_, k) => `<rect x="44" y="2" width="12" height="16" rx="2" transform="rotate(${k * 36} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="38"/></g><circle cx="50" cy="50" r="14" fill="#23324A"/></svg>`);

/** Behind everything on the map, for looks only. */
export function wallEl(): HTMLElement {
  const wall = h('div', { class: 'tw-room', 'aria-hidden': 'true' }), gears = h('div', { class: 'tw-gears' });
  wall.append(gears);
  GEARS.forEach(([x, y, size], i) => {
    const g = h('i', { style: `left:${x}%;top:${y}%;width:${size}px;height:${size}px` }, drawnGear());
    gears.append(g);
    void still(BITS, `map_gear_${i}`, '').then((c) => { if (c) { g.replaceChildren(c); g.className = 'made'; } });
  });
  // The very edge of a packed picture can pick up a hairline
  void still(WALL, 'map_wall', 'tw-room-pic', 4).then((c) => { if (c) wall.prepend(c); });
  return wall;
}

/** The shelf under a machine on the map. Nothing is there until its picture is. */
export function shelfEl(): HTMLElement {
  const box = h('i', { class: 'tw-shelf', 'aria-hidden': 'true' });
  void still(BITS, 'map_shelf', '').then((c) => { if (c) box.append(c); });
  return box;
}
