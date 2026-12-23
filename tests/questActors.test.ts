// @vitest-environment jsdom
/** Rowan, Fidget and the friends as moving pictures, and their drawings when the pictures do not come. */
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { calmFrom } from '../src/core/calm';
import { FIDGET_ACTS, friendActor, questActor } from '../src/homework/quest/actors';
import { FRIENDS, type FriendId } from '../src/homework/quest/friends';
import { makeActor } from '../src/homework/worlds/actors';

type Sheet = { frames: Record<string, object>; anims: Record<string, { frames: string[]; loop: boolean }> };
const sheet = (g: string) => JSON.parse(readFileSync(`public/assets/sprites/homework/${g}.json`, 'utf8')) as Sheet;
const offline = () => { vi.stubGlobal('fetch', () => Promise.reject(new Error('offline'))); vi.spyOn(console, 'warn').mockImplementation(() => {}); calmFrom(() => false); };
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('the people of Maths Quest', () => {
  it('have a picture for everything they are asked to do', () => {
    const all = ['quest_rowan', 'quest_rowan_more', 'quest_fidget', 'quest_fidget_more', 'quest_bustle', 'quest_tock'].map(sheet);
    const anims = Object.assign({}, ...all.map((s) => s.anims)) as Sheet['anims'], frames = Object.assign({}, ...all.map((s) => s.frames)) as Sheet['frames'];
    const wants = { rowan: ['idle', 'talk', 'point', 'cheer', 'wave', 'think', 'oops', 'unroll_map'], fidget: ['idle', 'talk', 'hop', 'cheer', ...FIDGET_ACTS], bustle: ['idle', 'talk', 'wave', 'react'], tock: ['idle', 'talk', 'wave', 'react'] };
    for (const [who, acts] of Object.entries(wants)) for (const a of acts) {
      const an = anims[`${who}_${a}`];
      expect(an, `${who}_${a}`).toBeTruthy();
      expect(an.frames.every((f) => frames[f])).toBe(true);
      expect(an.loop).toBe(a === 'idle' || a === 'talk');
    }
    // Waiting and talking are on the first sheet, so they are there soonest
    for (const g of ['rowan', 'fidget']) expect(Object.keys(sheet(`quest_${g}`).anims)).toEqual(expect.arrayContaining([`${g}_idle`, `${g}_talk`]));
  });
  it('are their drawings if the pictures do not load, and can still be asked to do things', async () => {
    offline();
    const r = questActor('rowan', { voice: true }), f = questActor('fidget'), b = friendActor('bustle');
    r.act('unroll_map');
    await vi.waitFor(() => { expect(r.el.querySelector('svg.mq-rowan')).toBeTruthy(); expect(f.el.querySelector('svg.mq-fidget')).toBeTruthy(); expect(b.el.querySelector('svg.mq-friend')).toBeTruthy(); });
    r.act('cheer'); f.act('count_point'); b.act('react');
  });
  it('every friend can be put on a page and be happy', () => {
    offline();
    for (const id of Object.keys(FRIENDS) as FriendId[]) {
      const f = friendActor(id);
      expect(f.el.classList.contains('mq-friend'), id).toBe(true);
      f.act('react');
    }
  });
  it('asks for a second sheet only from those who have one', async () => {
    const asked: string[] = [];
    vi.stubGlobal('fetch', (u: string) => { asked.push(String(u)); return Promise.reject(new Error('offline')); });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    makeActor('x', { group: 'test_only', cls: '', w: 1, h: 1, x: 0, y: 0, svg: '<svg></svg>' });
    await vi.waitFor(() => expect(asked.length).toBeGreaterThan(0));
    expect(asked.some((u) => u.includes('_more'))).toBe(false);
  });
});
