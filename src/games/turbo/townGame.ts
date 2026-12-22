/**
 * Turbo Town as a Brick Town game: the drivable town, and the races you start
 * from it, switch inside the game. Brick Town's runner looks after play time,
 * the daily limit, the train ticket and the pause card; the home server keeps
 * the Turbo wallet (economy/bank.ts).
 */
import { setGamePaused } from '../../core/engine';
import type { GameContext, GameModule } from '../../core/game';
import { addCoins } from '../../core/rewards';
import type { Profile } from '../../core/types';
import { hubLink, type HubLink } from './hubLink';
import { openTown, type RaceParams } from './town/freeRoam';
import { openRace } from './race/testDrive';
import { stopMusic } from './audio/player';
import { setMusic } from '../../core/music';

let close: (() => void) | null = null;
let visit: { ctx: GameContext; profile: Profile; hub: HubLink } | null = null;

/** Pays for the stars won this visit on the way out. False when there is nothing to pay. */
function leaving(): boolean {
  const trip = visit?.hub.trip();
  if (!trip) return false;
  setGamePaused(true);
  visit!.ctx.finish(trip, { againLabel: 'Keep driving' });
  return true;
}

const game: GameModule = {
  start(container, profile, ctx) {
    const hub = hubLink(profile, ctx.assist);
    // Looking round someone else's town changes nothing of theirs
    visit = ctx.viewOnly ? null : { ctx, profile, hub };
    const leave = () => { if (!leaving()) ctx.exit(); };
    const pause = (extras: Parameters<typeof ctx.setMenuExtras>[0]) => { ctx.setMenuExtras(extras); ctx.menu(); };
    const show = (fn: () => () => void) => { close?.(); close = null; ctx.setMenuExtras(null); close = fn(); };
    const town = (at: string | null) => show(() => openTown(container, { at, hub: visit ? hub : undefined, onRace: race, onExit: leave, pause }));
    const race = (p: RaceParams) => show(() => {
      const q = new URLSearchParams({ track: p.track, layout: p.layout, car: p.car, mode: p.mode });
      if (p.cup) q.set('cup', p.cup);
      if (p.ct) q.set('ct', p.ct);
      if (p.weather) q.set('weather', p.weather);
      if (p.room) { q.set('room', p.room); if (p.host) q.set('host', '1'); }
      return openRace(container, q, { fromTown: true, hub: visit ? hub : undefined, onTown: (at) => town(at), onNext: race, onExit: leave, pause });
    });
    // Turbo Town plays its own songs (audio/songs.ts) instead of the shared tune
    setMusic(null);
    town(null);
  },
  leaving,
  stop() {
    // Time ran out, or the train called: the coins are still theirs
    const trip = visit?.hub.trip();
    if (trip) addCoins(trip.coins, visit!.profile);
    visit = null;
    close?.(); close = null; stopMusic();
  },
};

export default game;
