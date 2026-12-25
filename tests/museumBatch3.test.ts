import { describe, expect, it } from 'vitest';
import { checkExhibit, exhibitFor, EXHIBITS, GALLERIES } from '../src/discovery/exhibits';
import { DISCOVERY_PACKS } from '../src/discovery/packs';
import * as S from '../src/discovery/pics5';
import { DOOR_PICS } from '../src/homework/museum/doorPics';
import { LABS, type LabHost } from '../src/homework/museum/labs';
import { LEG_ANIMALS, OLD_NEW, PLATE_FOODS, PLATE_JOBS, SOIL_LAYERS, YEAR } from '../src/homework/museum/labs4';
import { chartFor, rowFor } from '../src/homework/museum/notebook';
import { rankOf } from '../src/homework/museum/records';
import { fam, progressFor, useFamilyStorage } from '../src/family/family';

const NEW = ['bee-and-flower', 'minibeasts', 'food-and-teeth', 'seasons', 'soil-sandwich', 'toys-long-ago'];
const open = (id: keyof typeof LABS, young = false) => {
  const said: string[] = [], seen: string[] = [];
  const host: LabHost = { young, say: (t) => { said.push(t); }, seen: (k) => { seen.push(k); } };
  const el = LABS[id](host);
  const tap = (label: string) => [...el.querySelectorAll<HTMLButtonElement>('.mu-opt')].find((b) => b.textContent === label)!.click();
  return { el, said, seen, tap, last: () => said[said.length - 1] };
};
const words = (s: string) => s.split(/(?<=[.!?])\s+/).map((x) => x.split(/\s+/).length);

describe('The six new exhibits', () => {
  it('are all in a gallery, with everything an exhibit needs', () => {
    for (const id of NEW) expect(checkExhibit(exhibitFor(id)!, DISCOVERY_PACKS)).toEqual([]);
    expect(GALLERIES.find((g) => g.id === 'past')).toMatchObject({ young: 'Toys Long Ago', older: 'Toys Through Time', colour: '#D9A066' });
    for (const g of GALLERIES) { expect(EXHIBITS.some((e) => e.gallery === g.id)).toBe(true); expect(DOOR_PICS[g.id]).toBeTruthy(); }
  });
  it('talk about food kindly: everyday and sometimes, never good and bad', () => {
    const text = JSON.stringify([DISCOVERY_PACKS.find((p) => p.id === 'food-and-teeth'), exhibitFor('food-and-teeth')]).replace(/<svg.*?<\/svg>/g, '');
    expect(text).not.toMatch(/\b(diet|dieting|fat|fattening|calorie|weight|naughty|junk|treat|unhealthy)\b|bad food|good food/i);
    expect(text).toMatch(/everyday food/i);
    expect(text).toMatch(/sometimes food/i);
  });
  it('an old Curator keeps the rank when they open', () => {
    const d: Record<string, string> = {};
    useFamilyStorage({ getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } });
    progressFor('ebony').museum = { rank: 4 };
    expect(rankOf(fam().family.children.find((c) => c.key === 'ebony')!)).toBe(4);
  });
});

describe('Their experiments', () => {
  it("everything said to Ezra is short", () => {
    for (const id of ['bee', 'legs', 'plate', 'season', 'soil', 'oldnew'] as const) {
      const l = open(id, true);
      const all = [...l.el.querySelectorAll<HTMLButtonElement>('.mu-opt')];
      for (const a of all) for (const b of all) { a.click(); b.click(); }
      for (const t of l.said) for (const n of words(t)) expect(n, `${id}: ${t}`).toBeLessThanOrEqual(12);
    }
  });
  it('the bee only moves pollen when it goes to a different flower', () => {
    const l = open('bee');
    l.tap('Pink flower'); expect(l.seen).toEqual([]);
    l.tap('Pink flower'); expect(l.seen).toEqual([]);
    l.tap('Blue flower'); expect(l.seen).toEqual(['0-2']);
    expect(l.last()).toMatch(/pollination/);
  });
  it('every minibeast is drawn with the legs it is said to have', () => {
    const drawn: Record<string, number> = { Ladybird: 6, Spider: 8, Snail: 0, Worm: 0, Woodlouse: 14 };
    for (const a of LEG_ANIMALS) expect(a.legs).toBe(drawn[a.label]);
    expect(S.spiderBody.match(/<g fill="none".*?<\/g>/)![0].match(/<path/g)).toHaveLength(8);
    expect(S.woodlouseBody.match(/<g .*?<\/g>/)![0].match(/<path/g)).toHaveLength(7); // one side of seven pairs
    expect(S.ladybirdBody.match(/<g .*?<\/g>/)![0].match(/M/g)).toHaveLength(6);
  });
  it('a plate is balanced when all four parts are filled, whichever foods they pick', () => {
    const l = open('plate');
    for (let j = 0; j < 4; j++) { expect(l.last() ?? '').not.toMatch(/balanced/); l.tap(PLATE_FOODS.find((f) => f.job === j)!.label); }
    expect(l.last()).toMatch(/balanced plate/);
    expect(PLATE_JOBS.every((_, j) => PLATE_FOODS.filter((f) => f.job === j).length >= 2)).toBe(true);
  });
  it('summer has the most daylight and winter the least', () => {
    const by = [...YEAR].sort((a, b) => a.light - b.light);
    expect(by[0].label).toBe('Winter'); expect(by[3].label).toBe('Summer');
    const c = chartFor('season', YEAR.map((y) => y.label))!;
    expect(c.options.find((o) => o.right)!.label).toBe('Summer');
  });
  it('the soil goes in its own place, in any order', () => {
    const l = open('soil');
    for (const k of [3, 0, 2, 1]) l.tap(SOIL_LAYERS[k].label);
    expect(l.last()).toMatch(/whole soil sandwich/);
    expect(l.el.querySelectorAll('rect[stroke-dasharray]')).toHaveLength(0);
  });
  it('old or new is only counted once it has been worked out', () => {
    const l = open('oldnew');
    l.tap('Now'); expect(l.last()).toMatch(/Choose a toy first/);
    l.tap('Plastic car'); l.tap('Long ago'); expect(l.seen).toEqual([]); expect(l.last()).toMatch(/clue/);
    l.tap('Now'); expect(l.seen).toEqual(['Plastic car']);
    for (const t of OLD_NEW) expect(rowFor('oldnew', t.label)!.happened).toBe(t.old ? 'Long ago' : 'Now');
  });
});
