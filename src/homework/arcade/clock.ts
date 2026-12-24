/**
 * The arcade's 60-second clock. It counts play, not time: it waits while the app is hidden or
 * behind something else, while the game is paused, and while a word is being said.
 */
import { gamePause, onGamePause } from '../../core/pause';

export interface PlayClock {
  /** Stops the clock until the promise is done (3 seconds at the most). */
  during(p: Promise<unknown>): void;
  left(): number;
  stop(): void;
}

const MOST = 3000;

export function playClock(ms: number, o: { tick(left: number, waiting: boolean): void; end(): void }): PlayClock {
  let used = 0, last = performance.now(), blurred = false, holds = 0, over = false;
  const waiting = () => document.hidden || gamePause.on || blurred || holds > 0;
  let was = waiting();
  /** Takes note of the time since last asked, unless the clock was waiting. */
  const settle = () => {
    const now = performance.now();
    if (!was) used += now - last;
    last = now;
    was = waiting();
  };
  const tick = () => {
    if (over) return;
    settle();
    const left = Math.max(0, ms - used);
    o.tick(left, was);
    if (left <= 0) { stop(); o.end(); }
  };
  const blur = () => { settle(); blurred = true; tick(); };
  const focus = () => { settle(); blurred = false; tick(); };
  const offPause = onGamePause(tick);
  document.addEventListener('visibilitychange', tick);
  window.addEventListener('blur', blur);
  window.addEventListener('focus', focus);
  const timer = setInterval(tick, 200);
  function stop() {
    if (over) return;
    over = true;
    clearInterval(timer); offPause();
    document.removeEventListener('visibilitychange', tick);
    window.removeEventListener('blur', blur); window.removeEventListener('focus', focus);
  }
  tick();
  return {
    during(p) {
      settle(); holds++; tick();
      let done = false;
      const go = () => { if (done) return; done = true; clearTimeout(most); settle(); holds--; tick(); };
      const most = setTimeout(go, MOST);
      p.then(go, go);
    },
    left: () => Math.max(0, ms - used),
    stop,
  };
}
