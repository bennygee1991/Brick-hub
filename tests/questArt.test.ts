// @vitest-environment jsdom
/** Maths Quest's Blender pictures: each one the code asks for is in the packed list, and without them the drawings are still there. */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { boxLid, findSvg, prizeSvg, regionSvg, treasureMapSvg } from '../src/homework/quest/art';
import { HUNT_ICON } from '../src/homework/quest/hunt';
import { FIDGET_PAWN, PIPPA_PAWN } from '../src/homework/quest/pawns';
import { chestPic } from '../src/homework/quest/blender';
import { COINS } from '../src/homework/quest/coins';
import { CUSTOMERS, ITEMS } from '../src/homework/quest/play/customers';
import { THING_ART } from '../src/homework/rocket/pictures';
import type { Visual } from '../src/homework/questions';
import { visualSvg } from '../src/homework/visuals';
import { REGIONS } from '../src/homework/quest/regions';
import { board } from '../src/homework/skins/board';
import { questSpecials, regionStickers } from '../src/homework/quest/stickers';
import { trophyModel } from '../src/homework/trophies';

const list = (sheet: string) => JSON.parse(readFileSync(`public/assets/sprites/homework/${sheet}.json`, 'utf8')).frames as Record<string, { w: number; h: number }>;
const asked = (svg: string) => [...svg.matchAll(/data-ww="([^|"]+)\|([^|"]+)\|/g)].map((m) => ({ sheet: m[1], names: m[2].split(' ').map((l) => l.split(':')[0]) }));

describe('Maths Quest pictures', () => {
  it('has a picture for every place, open or locked, and for the pawns and the chest', () => {
    const map = document.createElement('div');
    boxLid(map, [[10, 70], [30, 30]], [true, false]);
    const all = [...REGIONS.flatMap((r) => [regionSvg(r), regionSvg(r, true)]), FIDGET_PAWN, PIPPA_PAWN, HUNT_ICON, chestPic(0, 50, '<g/>'), map.innerHTML];
    for (const svg of all) {
      const want = asked(svg);
      expect(want.length).toBeGreaterThan(0);
      for (const { sheet, names } of want) for (const n of names) expect(list(sheet)[n], `${sheet}/${n}`).toBeTruthy();
    }
    expect(list('quest_sea').sea_sea.w).toBeGreaterThan(1800);
    for (const n of ['lid_rim', 'lid_bridge']) expect(list('quest_lid')[n]).toBeTruthy();
    // Small enough for a tablet to fetch quickly
    for (const s of ['islands', 'lid', 'sea', 'pawns', 'chest']) expect(readFileSync(`public/assets/sprites/homework/quest_${s}@2x.webp`).length).toBeLessThan(260_000);
  });
  it('keeps every drawing until its picture is in', () => {
    for (const r of REGIONS) for (const locked of [false, true]) {
      const box = document.createElement('div');
      box.innerHTML = regionSvg(r, locked);
      expect(box.querySelectorAll('[data-ww] path, [data-ww] rect, [data-ww] ellipse').length).toBeGreaterThan(2);
      expect(!!box.querySelector('.nr-lock')).toBe(locked);
    }
  });
  it('has the chest for the classroom shelf, and a simple one in case it never loads', () => {
    expect(existsSync('public/models/homework/quest_chest.glb')).toBe(true);
    for (const done of [false, true]) {
      const lid = trophyModel('quest', { parts: new Set(['acorn']), total: 6, done, hunt: done }, ['acorn', 'key']).getObjectByName('lid')!;
      expect(lid.rotation.x < -0.5).toBe(done);
    }
  });
  it('has a fold-out board with twelve spaces and a strip for every place, and what a path is made of', () => {
    for (const r of REGIONS) {
      const sheet = `quest_board_${r.id}`, f = (list(sheet) as Record<string, { w: number; at?: Record<string, number[]> }>)[`board_${r.id}`];
      expect(f.w, sheet).toBeGreaterThan(1200);
      const at = Array.from({ length: 12 }, (_, i) => f.at![`s${i}`]);
      // From the bottom left to the top right
      expect(at[0][0]).toBeLessThan(at[11][0]); expect(at[0][1]).toBeGreaterThan(at[11][1]);
      expect(readFileSync(`public/assets/sprites/homework/${sheet}@2x.webp`).length).toBeLessThan(200_000);
      const strip = document.createElement('div');
      board().mount(strip, { young: false, total: 6, calm: false, place: r.id });
      for (const { sheet: s, names } of asked(strip.innerHTML)) for (const n of names) expect(list(s)[n], `${s}/${n}`).toBeTruthy();
      expect(strip.innerHTML).toContain(`strip_${r.id}`);
    }
  });
  it('rolls no die and raises no dust in calm mode', () => {
    const drawn = (calm: boolean) => { const strip = document.createElement('div'); board().mount(strip, { young: true, total: 5, calm, place: 'meadow' }); return strip.innerHTML; };
    expect(drawn(true)).not.toMatch(/die_roll|dust_puff/); expect(drawn(false)).toMatch(/die_roll[\s\S]*dust_puff/);
  });
  it('has a table of its own in the classroom, light enough for a tablet', () => {
    expect((JSON.parse(readFileSync('public/models/homework/models.json', 'utf8')) as Record<string, { tris: { lod0: number } }>).quest_table_set.tris.lod0).toBeLessThanOrEqual(3000);
  });
  it('has every discovery, one that turns when it has just been found, and the drawing under each', () => {
    for (const track of ['R', '3'] as const) {
      const st = REGIONS.filter((r) => r[track]), all = new Set(st.map((r) => r.part.id));
      for (const r of st) {
        const svg = prizeSvg(r.part.id, track) + treasureMapSvg(all, r.part.id, st);
        expect(svg).toContain(`quest_turn_${track === 'R' ? 'r' : '3'}|${r.part.id}_turn_00:rest`);
        for (const { sheet, names } of [...asked(svg), ...asked(findSvg(r.part.id))]) for (const n of names) expect(list(sheet)[n], `${sheet}/${n}`).toBeTruthy();
        const box = document.createElement('div');
        box.innerHTML = findSvg(r.part.id);
        expect(box.querySelector('[data-ww]')!.children.length, r.part.id).toBeGreaterThan(0);
      }
      expect(treasureMapSvg(all, undefined, st)).not.toContain('quest_turn');
    }
  });
  it('makes every sticker from a wooden token and pictures that are there', () => {
    const ids = new Set<string>();
    for (const track of ['R', '3'] as const) for (const x of [...REGIONS.filter((r) => r[track]).flatMap((r) => regionStickers(r, track)), ...questSpecials(track)]) {
      ids.add(x.id);
      const want = asked(x.art);
      expect(want.some((w) => w.sheet === 'quest_tokens'), x.id).toBe(true);
      for (const { sheet, names } of want) for (const n of names) expect(list(sheet)[n], `${x.id} ${sheet}/${n}`).toBeTruthy();
    }
    expect(ids.size).toBe(14 * 4 + 3);
  });
  it('has the Quest cards, in light files', () => {
    for (const n of ['story', 'wait', 'now', 'done', 'tick']) expect(list('quest_cards')[`card_${n}`]).toBeTruthy();
    for (const f of ['cards', 'finds', 'tokens', 'turn_r', 'turn_3']) expect(readFileSync(`public/assets/sprites/homework/quest_${f}@2x.webp`).length, f).toBeLessThan(420_000);
  });
  it('has every picture in the questions, and keeps the drawing under each', () => {
    const look = (svg: string, at: string, n: number) => {
      const want = asked(svg);
      expect(want.length, at).toBeGreaterThanOrEqual(n);
      for (const { sheet, names } of want) for (const k of names) expect(list(sheet)[k], `${at} ${sheet}/${k}`).toBeTruthy();
      const box = document.createElement('div');
      box.innerHTML = svg;
      box.querySelectorAll('[data-ww]').forEach((g) => expect(g.children.length, at).toBeGreaterThan(0));
    };
    for (const kind of ['ball', 'leaf', 'button', 'flower'] as const) for (const colour of ['red', 'blue', 'yellow', 'green', 'purple']) look(visualSvg({ kind: 'bits', items: [{ kind, colour, big: true }] }), `${colour} ${kind}`, 1);
    for (const t of ['acorn', 'fish', 'apple', 'duck', 'car', 'biscuit'] as const) { look(visualSvg({ kind: 'rows', top: [t, 4], bottom: [t, 2] }), t, 6); look(visualSvg({ kind: 'price', item: t, p: 4 }), t, 1); for (let i = 0; i < 6; i++) look(THING_ART[t](0, 0, 20, i), t, 1); }
    for (const where of ['on', 'under', 'next to', 'in', 'behind', 'in front of'] as const) look(visualSvg({ kind: 'position', where }), where, 1);
    for (const part of ['morning', 'afternoon', 'night'] as const) look(visualSvg({ kind: 'sky', part }), part, 1);
    for (const s of ['wake', 'breakfast', 'school', 'home', 'bed', 'stars', 'seed', 'shoot', 'bloom', 'egg', 'crack', 'chick', 'brick', 'wall', 'house']) look(visualSvg({ kind: 'cards', scenes: [s] } as Visual), s, 1);
    for (const icon of ['fish', 'shell', 'star'] as const) look(visualSvg({ kind: 'pictogram', each: 2, icon, rows: [{ label: 'A', count: 3 }] }), icon, 3);
    // What has gone is still a dashed outline, never a picture
    expect(asked(THING_ART.apple(0, 0, 20, 0, true))).toHaveLength(0);
  });
  it('has every customer in three poses, everything they buy, and the stall', () => {
    for (const c of CUSTOMERS) { const [w] = asked(c.art); expect(w.names.map((n) => !!list(w.sheet)[n]), c.name).toEqual([true, true, true]); }
    for (const it of ITEMS) for (const { sheet, names } of asked(it.art)) expect(list(sheet)[names[0]], it.name).toBeTruthy();
    for (const n of ['market_awning', 'market_counter', 'market_till', 'market_dish', 'market_cup', 'basket_0', 'basket_1', 'basket_2', 'basket_3']) expect(list('quest_market')[n], n).toBeTruthy();
    for (const f of ['things', 'shop', 'stump', 'scenes', 'teddy', 'market', 'customers']) expect(readFileSync(`public/assets/sprites/homework/quest_${f}@2x.webp`).length, f).toBeLessThan(300_000);
  });
  it('keeps the toy coins the sizes of real ones beside each other', () => {
    const mm: Record<number, number> = { 1: 20.3, 2: 25.9, 5: 18, 10: 24.5, 20: 21.4, 50: 27.3, 100: 23.4, 200: 28.4 };
    for (const c of COINS) if (!c.note) expect(Math.abs(c.size - mm[c.p] / 28.4), c.name).toBeLessThan(0.01);
  });
});
