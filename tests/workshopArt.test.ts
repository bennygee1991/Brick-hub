import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { parseList } from '../src/core/sprites';
import { machineEl } from '../src/homework/workshop/machineArt';
import { ROBOT_NAMES } from '../src/homework/names';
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

  it('has every part of the robot built and as a template, in one frame, with hats and faces', () => {
    const kit = list('workshop_robot'), parts = MACHINES.map((m) => m.part.id);
    expect(Object.keys(kit.frames).filter((f) => !f.includes('_template_') && !f.includes('_hat_')).sort()).toEqual(parts.map((x) => `robot_${x}`).sort());
    for (const x of parts) expect(kit.frames[`robot_template_${x}`], x).toBeTruthy();
    expect(Object.keys(kit.frames).filter((f) => f.includes('_hat_'))).toHaveLength(8);
    const faces = list('workshop_robot_faces').frames;
    for (const f of ['happy', 'very_happy', 'surprised', 'sleepy', 'love', 'dizzy', ...ROBOT_NAMES.map((_, i) => `own_${i}`)]) expect(faces[`face_${f}`], f).toBeTruthy();
    for (const f of ['blue_body', 'green_body', 'pink_body', 'purple_body', 'teal_body', 'orange_arms', 'green_arms', 'pink_arms', 'purple_arms', 'teal_arms']) expect(list('workshop_robot_paints').frames[`robot_${f}`], f).toBeTruthy();
  });

  it('says where the face and the hat go in every picture of the robot moving', () => {
    const want = { workshop_robot_everyday: ['idle', 'wave', 'happy_shake', 'spin'], workshop_robot_work: ['roll', 'carry_crate', 'climb'], workshop_robot_dance_a: ['dance_1', 'dance_2', 'dance_3'], workshop_robot_dance_b: ['dance_4', 'dance_5', 'dance_6'] };
    for (const [g, acts] of Object.entries(want)) {
      const l = list(g);
      expect(Object.keys(l.anims).sort()).toEqual(acts.map((a) => `robot_${a}`).sort());
      for (const [n, f] of Object.entries(l.frames)) for (const at of ['face', 'hat', 'crate']) {
        expect(f.at?.[at], `${n} ${at}`).toHaveLength(7);
        expect(f.at![at].every(Number.isFinite)).toBe(true);
      }
    }
    const spin = list('workshop_robot_everyday'), facing = spin.anims.robot_spin.frames.map((f) => spin.frames[f].at!.face[6]);
    expect(Math.max(...facing)).toBeGreaterThan(0.9);
    expect(Math.min(...facing)).toBeLessThan(-0.7);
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
