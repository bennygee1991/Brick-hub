// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseList } from '../src/core/sprites';
import { conveyor } from '../src/homework/skins/conveyor';
import { skinArt } from '../src/homework/skins/conveyorArt';
import { table3d, waveTable } from '../src/homework/workshop/table3d';

const pub = (p: string) => readFileSync(resolve(__dirname, '../public', p), 'utf8');
const list = (g: string) => parseList(JSON.parse(pub(`assets/sprites/homework/${g}.json`)));
const wait = () => new Promise((r) => setTimeout(r, 20));
afterEach(() => { vi.doUnmock('../src/core/sprites'); vi.resetModules(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('the conveyor pictures', () => {
  it('keeps the drawings when they do not load', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')));
    expect(await skinArt('packer')).toBeNull();
    const strip = document.createElement('div'), s = conveyor();
    document.body.append(strip);
    s.mount(strip, { young: false, total: 3, calm: false });
    await wait(); s.question(0); s.right(0, true, 1);
    expect(strip.querySelectorAll('.skin-conveyor image')).toHaveLength(0);
    expect(strip.querySelectorAll('.widget .it')).toHaveLength(1);
    s.dispose();
  });
  it('has every piece the scene asks for', () => {
    const kit = list('workshop_skin');
    for (const n of ['board', 'belt', 'ridge', 'crate', 'lid', 'slot', 'slot_on', 'puff', 'cog_0', 'cog_1', 'cog_2', 'cog_blank', 'bolt', 'bolt_blank', 'wheel', 'wheel_blank']) expect(kit.frames[`skin_${n}`], n).toBeTruthy();
    expect(kit.anims.stamper_work.frames).toHaveLength(4);
  });
  it('takes the drawings\' places mid-round, and keeps what is in the crate', async () => {
    vi.resetModules();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:,x');
    let arrive = () => {};
    const there = new Promise<void>((r) => { arrive = r; });
    vi.doMock('../src/core/sprites', async (real) => ({ ...(await real<object>()), loadAtlas: async (_: string, g: string) => { await there; return /skin|machines/.test(g) ? { ...list(g), image: {}, scale: 1 } : null; } }));
    const { conveyor: fresh } = await import('../src/homework/skins/conveyor');
    const strip = document.createElement('div'), s = fresh(), n = (q: string) => strip.querySelectorAll(q).length;
    document.body.append(strip);
    s.mount(strip, { young: false, total: 5, calm: false, place: 'packer' });
    s.question(0); s.right(0, true, 1); s.question(1);
    expect(n('image')).toBe(0);
    arrive(); await wait();
    expect([n('.pose'), n('.slot'), n('.slot image'), n('.widget'), n('.blank image')]).toEqual([5, 5, 5, 1, 1]);
    s.right(1, false, 0);
    expect([n('.widget'), n('.widget.wonky image')]).toEqual([2, 2]);
    s.dispose();
    expect(strip.children).toHaveLength(0);
  });
});

describe('the classroom workbench', () => {
  it('is left as a plain table until the model is in, and is inside its budget', () => {
    expect(table3d('tables')).toBeNull();
    expect((JSON.parse(pub('models/homework/models.json')) as Record<string, { tris: { lod0: number } }>).workshop_table_set.tris.lod0).toBeLessThanOrEqual(3000);
  });
  it('has a robot that waves and stops', () => {
    const g = new THREE.Group(), arm = new THREE.Object3D(); arm.name = 'mini_arm'; g.add(arm);
    waveTable(g, true, 0.2); expect(arm.rotation.z).toBeGreaterThan(1.5);
    waveTable(g, false, 0.2); expect(arm.rotation.z).toBe(0);
  });
});
