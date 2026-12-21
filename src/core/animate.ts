/**
 * Plays the named movements that come with a Blender model ('idle', 'walk', 'wave'...).
 *
 *   const cat = cloneModel('hub', 'cat')!;
 *   const moves = animate(cat, clipsOf('hub', 'cat'));
 *   moves.play('walk');            // loops, with a short blend from whatever was playing
 *   moves.play('jump', { loop: false });
 *   moves.update(dt);              // from the game's own frame, so it stops when the game is paused
 *
 * There is no clock of its own on purpose: no update, no movement. Asking for a movement the
 * model does not have does nothing, so a code-made fallback can be driven by the same lines.
 */
import * as THREE from 'three';

export interface PlayOptions {
  /** Repeat for ever. If it is left out, the model's own setting is used (or it repeats). */
  loop?: boolean;
  /** Seconds to blend from the last movement (0.2). */
  fade?: number;
  /** 1 is as made, 2 is twice as fast. */
  speed?: number;
}

export interface Moves {
  play(name: string, opts?: PlayOptions): void;
  stop(): void;
  update(dt: number): void;
  has(name: string): boolean;
}

/** The longest step taken in one go, so coming back from a pause never makes a jump. */
const MAX_STEP = 0.1;

export function animate(object: THREE.Object3D, clips: THREE.AnimationClip[]): Moves {
  object.userData.live = true;
  const byName = new Map(clips.map((c) => [c.name, c]));
  // A model with a far-away version has two of every part, with the same names: each gets its own player
  const roots = (object as THREE.LOD).isLOD ? (object as THREE.LOD).levels.map((l) => l.object) : [object];
  const players = clips.length ? roots.map((r) => new THREE.AnimationMixer(r)) : [];
  let now: string | null = null;

  return {
    has: (name) => byName.has(name),
    play(name, { loop, fade = 0.2, speed = 1 } = {}) {
      const clip = byName.get(name);
      if (!clip) return;
      const again = loop ?? (clip.userData?.loop as boolean | undefined) ?? true;
      for (const p of players) {
        const next = p.clipAction(clip);
        next.timeScale = speed;
        // Already looping: just carry on
        if (now === name && again && next.isRunning()) continue;
        next.reset();
        next.setLoop(again ? THREE.LoopRepeat : THREE.LoopOnce, again ? Infinity : 1);
        next.clampWhenFinished = !again;
        const before = now && now !== name ? p.existingAction(byName.get(now)!) : null;
        if (before && fade > 0) { before.fadeOut(fade); next.fadeIn(fade); } else if (before) before.stop();
        next.play();
      }
      now = name;
    },
    stop() {
      for (const p of players) p.stopAllAction();
      now = null;
    },
    update(dt) {
      if (!now || !(dt > 0)) return;
      for (const p of players) p.update(Math.min(dt, MAX_STEP));
    },
  };
}
