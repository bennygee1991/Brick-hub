/**
 * Turbo Town as a Brick Town game: the drivable town, and the races you start
 * from it, switch inside the game. Brick Town's runner looks after play time,
 * the daily limit, the train ticket and the pause card; the home server keeps
 * the Turbo wallet (economy/bank.ts).
 */
import type { GameModule } from '../../core/game';
import { openTown, type RaceParams } from './town/freeRoam';
import { openRace } from './race/testDrive';
import { stopMusic } from './audio/player';
import { setMusic } from '../../core/music';

let close: (() => void) | null = null;

const game: GameModule = {
  start(container, _profile, ctx) {
    const pause = (extras: Parameters<typeof ctx.setMenuExtras>[0]) => { ctx.setMenuExtras(extras); ctx.menu(); };
    const show = (fn: () => () => void) => { close?.(); close = null; ctx.setMenuExtras(null); close = fn(); };
    const town = (at: string | null) => show(() => openTown(container, { at, onRace: race, onExit: () => ctx.exit(), pause }));
    const race = (p: RaceParams) => show(() => {
      const q = new URLSearchParams({ track: p.track, layout: p.layout, car: p.car, mode: p.mode });
      if (p.cup) q.set('cup', p.cup);
      if (p.ct) q.set('ct', p.ct);
      if (p.weather) q.set('weather', p.weather);
      if (p.room) { q.set('room', p.room); if (p.host) q.set('host', '1'); }
      return openRace(container, q, { fromTown: true, onTown: (at) => town(at), onNext: race, onExit: () => ctx.exit(), pause });
    });
    // Turbo Town plays its own songs (audio/songs.ts) instead of the shared tune
    setMusic(null);
    town(null);
  },
  stop() { close?.(); close = null; stopMusic(); },
};

export default game;
