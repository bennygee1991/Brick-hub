import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { parseList } from '../src/core/sprites';
import { machineEl } from '../src/homework/workshop/machineArt';
import { MACHINES } from '../src/homework/workshop/machines';

const pub = (p: string) => resolve(__dirname, '../public/assets/sprites/homework', p);
const list = (g: string) => parseList(JSON.parse(readFileSync(pub(`${g}.json`), 'utf8')));

describe('the workshop machines from Blender', () => {
  it('has every machine awake, asleep and at work, at both sizes', () => {
    const rest = list('workshop_machines'), work = list('workshop_machines_work');
    for (const m of MACHINES) {
      expect(rest.frames[`${m.id}_open`], m.id).toBeTruthy();
      expect(rest.frames[`${m.id}_locked`], m.id).toBeTruthy();
      expect(work.anims[`${m.id}_work`], m.id).toMatchObject({ loop: true });
      expect(work.anims[`${m.id}_work`].frames, m.id).toHaveLength(4);
    }
    for (const g of ['workshop_machines', 'workshop_machines_work']) for (const s of ['1x', '2x']) expect(existsSync(pub(`${g}@${s}.webp`))).toBe(true);
  });

  it('has every movement of Tilly and Cog', () => {
    const loops = (g: string) => Object.fromEntries(Object.entries(list(g).anims).map(([n, a]) => [n, a.loop]));
    expect(loops('workshop_tilly')).toEqual({ tilly_idle: true, tilly_talk: true, tilly_point: false });
    expect(loops('workshop_tilly_more')).toEqual({ tilly_cheer: false, tilly_wave: false, tilly_think: false, tilly_oops: false });
    expect(loops('workshop_cog')).toEqual({ cog_idle: true, cog_talk: true, cog_count_point: false, cog_hop: false });
    expect(loops('workshop_cog_more')).toEqual({ cog_cheer: false, cog_hammer_tap: false, cog_dizzy: false, cog_spanner_drop: false, cog_oil_hiccup: false });
    for (const g of ['workshop_tilly', 'workshop_tilly_more', 'workshop_cog', 'workshop_cog_more']) for (const s of ['1x', '2x']) expect(existsSync(pub(`${g}@${s}.webp`))).toBe(true);
  });

  it('shows the drawing if the pictures do not load', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')));
    const quiet = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const awake = machineEl(MACHINES[0], false, true), asleep = machineEl(MACHINES[1], true);
    await vi.waitFor(() => expect(asleep.querySelector('svg.tw-machine')).toBeTruthy());
    expect(awake.querySelector('svg')!.getAttribute('aria-label')).toBe('The Group Packer');
    expect(asleep.querySelector('.nr-lock')).toBeTruthy();
    quiet.mockRestore();
    vi.unstubAllGlobals();
  });
});
