/**
 * Everything the game says out loud. Toot is the little helper robot;
 * Barnaby Brock (a badger) is the conductor on the radio. Every stop name
 * is spoken whenever it is shown.
 */
import type { Cue } from './cab';

export const TOOT: Record<Cue, string> = {
  press_go: 'Press the green Go button!',
  wait_green: 'Wait for green!',
  off_we_go: 'Off we go!',
  press_stop: 'Look, the star sign! Press Stop!',
  nearly_there: 'Nearly there. Press Stop again when you see the star.',
  brake_now: 'Brake now, to stop at the star!',
  slow_down: 'Slow down!',
  overshot: 'Oops! We went past. Back up a little.',
  little_further: 'A little further. Off you go!',
  in_zone: 'Good stop!',
  star_stop: 'Star stop! Right on the star!',
  press_doors: 'Open the doors!',
  doors_open: 'Doors open!',
  toot_horn: 'Toot the horn!',
  points_ahead: 'Change the points, so we go the right way!',
  red_signal: 'Red light. Wait for green!',
  wrong_way: "Oops, wrong way! Let's back up.",
  other_way: "Let's go the other way. Press Back!",
  call_signaller: "Let's ask Nettie the signaller!",
  route_set: 'Nettie has set the way for you. Push the lever up to go!',
};

export const TOOT_FADES = "You're a real driver now! Call me if you need me.";
export const TOOT_RETURNS = "I'm back to help! Let's drive together.";

/** Said once each time the child goes into the game, as the view changes. */
export const VIEW_NAMES = { chase: 'Behind the train!', cab: 'Cab view!', window: 'Window seat!', bird: "Bird's eye!" } as const;

/** Barnaby on the radio: who wants to go where. */
export const radioRun = (stopName: string) => `Ding-ding! Please take the train to ${stopName}!`;
export const announce = (platform: number, stopName: string) => `The train at platform ${platform} is going to ${stopName}.`;
export const arrived = (stopName: string) => `${stopName}! Everybody off, please!`;
