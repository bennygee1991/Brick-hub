import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { DESIGNS } from '../src/discovery/designs';
import { checkExhibit, EXHIBITS, exhibitFor, orderSteps, sortItems, STAGES } from '../src/discovery/exhibits';
import { DISCOVERY_PACKS } from '../src/discovery/packs';
import { PHOTO_LIST, photosFor } from '../src/discovery/photos';
import { LAB_NEED, LABS } from '../src/homework/museum/labs';

const words = (t: string) => t.trim().split(/\s+/).length;

describe('Discovery Museum exhibits', () => {
  it('every pack has an exhibit, and each exhibit has a pack', () => {
    expect(DISCOVERY_PACKS.every((p) => exhibitFor(p.id))).toBe(true);
    expect(EXHIBITS.every((e) => DISCOVERY_PACKS.some((p) => p.id === e.pack))).toBe(true);
  });
  for (const e of EXHIBITS) {
    it(`${e.pack}: passes the exhibit checker (parts on the picture, evidence on the cards, short sentences for Ezra)`, () => {
      expect(checkExhibit(e, DISCOVERY_PACKS)).toEqual([]);
    });
  }
  it('has six stages in the right order', () => {
    expect(STAGES).toEqual(['meet', 'explore', 'investigate', 'experiment', 'create', 'discover']);
  });
  it('order tasks give every step a picture and a label for both children', () => {
    for (const e of EXHIBITS) if (e.create.kind === 'order') for (const y of [true, false]) {
      const st = orderSteps(e.create, y);
      expect(st.length).toBeGreaterThanOrEqual(3);
      expect(st.every((s) => s.label && s.pic.startsWith('<svg'))).toBe(true);
    }
  });
  it('sort tasks put things in both bins', () => {
    for (const e of EXHIBITS) if (e.create.kind === 'sort') {
      for (const y of [true, false]) { const items = sortItems(e.create, y);
      expect(new Set(items.map((i) => i.bin)).size).toBe(2); }
    }
  });
});

describe('Designs', () => {
  for (const [id, d] of Object.entries(DESIGNS)) {
    it(`${id}: draws a safe picture for every choice`, () => {
      for (let p = 0; p < d.parts.length; p++) for (let o = 0; o < d.parts[p].options.length; o++) {
        const picks = d.parts.map((_, k) => (k === p ? o : 0));
        const svg = d.draw(picks);
        expect(svg.startsWith('<svg')).toBe(true);
        expect(svg).not.toMatch(/<script|on\w+=|href|<image|url\(/i);
        expect(d.label(picks).length).toBeGreaterThan(0);
      }
    });
  }
});

describe('Labs', () => {
  for (const [id, lab] of Object.entries(LABS)) {
    it(`${id}: renders, and trying the choices counts enough different tries`, () => {
      const seen = new Set<string>();
      const el = lab({ young: false, say: () => {}, seen: (k) => seen.add(k) });
      document.body.replaceChildren(el);
      const btns = [...el.querySelectorAll('button')];
      expect(btns.length).toBeGreaterThan(1);
      // Try each choice, then press the action buttons (Wait a week, Let go...) a few times
      const actions = () => [...el.querySelectorAll<HTMLButtonElement>('button:not(.mu-opt)')];
      for (const pass of [0, 1]) for (const b of [...el.querySelectorAll<HTMLButtonElement>('button.mu-opt')]) {
        if (pass) [...el.querySelectorAll<HTMLButtonElement>('button.mu-opt')][0].click();
        b.click();
        for (const a of actions()) for (let k = 0; k < 3; k++) a.click();
      }
      expect(seen.size).toBeGreaterThanOrEqual(LAB_NEED[id as keyof typeof LAB_NEED]);
      expect(el.innerHTML).not.toMatch(/<script|href=|<image/i);
    });
  }
});

describe('Real photos', () => {
  it('every photo is public domain or CC0, with a credit and short captions', () => {
    for (const [pack, list] of Object.entries(PHOTO_LIST)) {
      expect(DISCOVERY_PACKS.some((p) => p.id === pack)).toBe(true);
      for (const ph of list) {
        expect(['Public domain', 'CC0 public domain dedication']).toContain(ph.licence);
        expect(ph.credit.length).toBeGreaterThan(2);
        expect(ph.alt.length).toBeGreaterThan(5);
        expect(words(ph.young)).toBeLessThanOrEqual(12);
        expect(`${ph.caption} ${ph.credit} ${ph.young}`).not.toMatch(/https?:|www\.|\.com|\.org/);
      }
    }
  });
  it('photo files are small, local and listed', () => {
    const dir = 'src/discovery/photos/';
    for (const list of Object.values(PHOTO_LIST)) for (const ph of list) {
      if (!existsSync(dir + ph.file)) continue;
      const buf = readFileSync(dir + ph.file);
      expect(buf.length).toBeLessThan(200_000);
      expect(buf[0] === 0xff && buf[1] === 0xd8).toBe(true); // a real JPEG
    }
  });
  it('at least the first photos are in the app', () => {
    expect(photosFor('tigers').length).toBeGreaterThan(0);
    expect(photosFor('planets').length).toBeGreaterThan(0);
    expect(photosFor('nope')).toEqual([]);
  });
});

import * as G from '../src/homework/museum/growGarden';

describe('My Garden (seeds that grow in real time)', () => {
  const T = 1_800_000_000_000;
  const sec = (n: number) => T + n * 1000;
  it('a seed does nothing until it is watered', () => {
    const s = G.plant('daisy', T);
    expect(G.isDry(s, sec(60))).toBe(true);
    expect(G.stage(s, sec(600))).toBe(0);
  });
  it('grows through every stage in about four and a half minutes with two waterings', () => {
    const s = G.plant('sunflower', T);
    G.water(s, T);
    expect(G.stage(s, sec(29))).toBe(0);
    expect(G.stage(s, sec(31))).toBe(1);
    expect(G.stage(s, sec(76))).toBe(2);
    expect(G.stage(s, sec(149))).toBe(3);
    // dries out at 150 s and waits
    expect(G.isDry(s, sec(151))).toBe(true);
    expect(G.stage(s, sec(1000))).toBe(3);
    expect(G.msToNext(s, sec(1000))).toBeNull();
    G.water(s, sec(1000));
    expect(G.stage(s, sec(1000 + 51))).toBe(4);
    expect(G.done(s, sec(1000 + 119))).toBe(false);
    expect(G.done(s, sec(1000 + 120))).toBe(true);
    expect(G.isDry(s, sec(99999))).toBe(false); // fully grown plants never get thirsty
  });
  it('tells you how long until the next stage', () => {
    const s = G.plant('poppy', T); G.water(s, T);
    expect(G.msToNext(s, sec(10))).toBe(20_000);
    expect(G.aboutTime(20_000)).toBe('about 20 seconds');
    expect(G.aboutTime(95_000)).toBe('about 2 minutes');
  });
  it('unlocks trees after three flowers, and the bigger garden once all six bloom', () => {
    const g = G.emptyGarden();
    expect(G.treesOpen(g)).toBe(false);
    g.spots = g.spots.map((_, i) => { const s = G.plant(i < 3 ? 'daisy' : 'poppy', T); G.water(s, T); G.water(s, sec(150)); return s; });
    expect(G.tallyBlooms(g, sec(100))).toEqual([]);
    expect(G.tallyBlooms(g, sec(300))).toHaveLength(6);
    expect(G.tallyBlooms(g, sec(400))).toHaveLength(0);
    expect(g.bloomed).toBe(6);
    expect(G.treesOpen(g)).toBe(true);
    expect(G.canGrowGarden(g, sec(300))).toBe(true);
    G.growGarden(g);
    expect(g.spots).toHaveLength(12);
    expect(G.canGrowGarden(g, sec(300))).toBe(false);
  });
  it('builds every seed at every stage, wet or thirsty, as a 3D plant', async () => {
    const { buildPlant, disposePlant } = await import('../src/homework/museum/plants3d');
    for (const sd of G.SEEDS) {
      let lastH = -1;
      for (let k = 0; k <= G.LAST; k++) for (const dry of [false, true]) {
        const s = G.plant(sd.id, T);
        s.grownMs = G.STAGE_AT[k]; s.wetUntil = dry ? T : T + 1e6;
        const m = buildPlant(s, 0, T);
        let bad = 0, meshes = 0;
        m.group.traverse((o) => {
          const me = o as import('three').Mesh;
          if (!me.isMesh) return;
          meshes++;
          const p = me.geometry.attributes.position.array as Float32Array;
          for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i])) bad++;
          if (!Number.isFinite(o.position.x + o.position.y + o.position.z)) bad++;
        });
        expect(bad).toBe(0);
        expect(meshes).toBeGreaterThan(0);
        if (!dry) { expect(m.height).toBeGreaterThanOrEqual(lastH); lastH = m.height; }
        expect(G.stageFact(s, k, true).length).toBeGreaterThan(5);
        disposePlant(m);
      }
    }
  });
  it('draws a safe seed packet for every seed', async () => {
    const { seedPacket } = await import('../src/homework/museum/gardenRoomArt');
    for (const sd of G.SEEDS) {
      const svg = seedPacket(sd.id, sd.name);
      expect(svg).not.toMatch(/NaN|undefined|<script|href|<image|<text/);
      expect(new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror')).toBeNull();
    }
  });
  it('lays the planters out apart, with room to walk between them', async () => {
    const { bedPos } = await import('../src/homework/museum/garden3d');
    const ps = Array.from({ length: 12 }, (_, i) => bedPos(i));
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
      const gapX = Math.abs(ps[i].x - ps[j].x) - 2.0, gapZ = Math.abs(ps[i].z - ps[j].z) - 1.1;
      expect(Math.max(gapX, gapZ)).toBeGreaterThan(1.5);
    }
  });
});
