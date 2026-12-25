import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PART_ORDER, partSvg, planetSvg, rocketSvg } from '../src/homework/rocket/art';
import { canvasPic, isMade, skyPic, wholePic, type SkyThing } from '../src/homework/rocket/blender';
import { friendSvg } from '../src/homework/rocket/friends';
import { PLANETS } from '../src/homework/rocket/planets';
import { rocketSpecials } from '../src/homework/rocket/stickers';

const DIR = 'public/assets/sprites/';
const frames = (sheet: string): Record<string, unknown> => JSON.parse(readFileSync(`${DIR}${sheet}.json`, 'utf8')).frames;
/** Every picture a drawing asks for, as "sheet name". */
const asks = (svg: string): string[] => [...svg.matchAll(/data-ww="([^"|]+)\|([^"|]+)\|/g)].flatMap(([, sheet, layers]) => layers.split(' ').map((l) => `${sheet} ${l.split(':')[0]}`));
const made = (svg: string) => asks(svg).forEach((a) => { const [sheet, name] = a.split(' '); expect(frames(sheet)[name], a).toBeTruthy(); });

describe('Number Rocket’s Blender pictures', () => {
  it('has a picture for every planet, awake and asleep, and for every friend', () => {
    for (const p of PLANETS) {
      for (const locked of [false, true]) { expect(asks(planetSvg(p, locked))).toEqual([`rocket/planets p_${p.id}`]); made(planetSvg(p, locked)); }
      expect(asks(friendSvg(p.id))).toHaveLength(1);
      made(friendSvg(p.id));
    }
  });
  it('keeps the lock, the shut eyes and the drawing on top of or under a sleeping planet', () => {
    const svg = planetSvg(PLANETS[1], true);
    expect(svg.indexOf('nr-lock')).toBeGreaterThan(svg.indexOf('data-ww'));
    expect(svg).toContain(':asleep');
    expect(planetSvg(PLANETS[1])).toContain('<circle'); // what shows if the picture never comes
  });
  it('shows a paper template for a part until it is mended, with its question mark still on', () => {
    for (const id of PART_ORDER) {
      expect(asks(rocketSvg(new Set()))).toContain(`rocket/ship paper_${id}`);
      expect(asks(rocketSvg(new Set([id])))).toContain(`rocket/ship part_${id}`);
      expect(asks(rocketSvg(new Set([id])))).not.toContain(`rocket/ship paper_${id}`);
      made(partSvg(id));
    }
    made(rocketSvg(new Set())); made(rocketSvg(new Set(PART_ORDER))); made(wholePic(0, 0, 1, ''));
    expect((rocketSvg(new Set()).match(/nr-ask/g) ?? [])).toHaveLength(PART_ORDER.length);
    // The flame only burns once there is an engine
    expect(asks(rocketSvg(new Set()))).not.toContain('rocket/ship part_flame');
    expect(asks(rocketSvg(new Set(['engine'])))).toContain('rocket/ship part_flame');
  });
  it('has everything in the sky', () => {
    const all: SkyThing[] = ['star', 'small', 'moon', 'cloud_1', 'cloud_2', 'bar', 'pad', 'can', 'gauge', 'ring', 'shine', 'went', 'land', 'streamer_1', 'streamer_2', 'streamer_3', 'streamer_4'];
    all.forEach((n) => made(skyPic(n, 0, 0, 10, '')));
    rocketSpecials('R').forEach((s) => made(s.art));
    for (const n of ['planets', 'friends', 'ship', 'sky']) for (const x of ['1x', '2x']) expect(existsSync(`${DIR}rocket/${n}@${x}.webp`)).toBe(true);
  });
  it('gives a canvas the plain drawing at once, and does not call it made', () => {
    const im = canvasPic(rocketSvg(new Set()), 160, 262);
    expect(im.src).toMatch(/^data:image\/svg\+xml/);
    expect(isMade(im)).toBe(false);
  });
});
