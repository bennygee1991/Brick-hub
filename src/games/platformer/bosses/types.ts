import type * as THREE from 'three';
import type { SpeakOpts } from '../../../core/speak';

export interface BossDeps {
  scene: THREE.Scene;
  assist: boolean;
  /** Speed from difficulty (1 = Normal). */
  pace?: number;
  say(text: string, ms?: number, priority?: SpeakOpts['priority']): void;
  puff(at: THREE.Vector3, colour: string, n: number, spread: number, up: number, life?: number, size?: number): void;
  shake(s: number): void;
  spawnGloopy(at: THREE.Vector3): void;
  dropBolt(at: THREE.Vector3): void;
  /** Something Bolt can't walk through: middle of its foot, how wide, and half its height. */
  solid(x: number, y: number, z: number, r: number, half: number): unknown;
  onBeaten(): void;
  /** A splat of honey that slows Bolt, for a while. */
  honey?(x: number, y: number, z: number, r: number, secs: number): void;
  /** Carries Bolt along at this spot, until it's null. */
  seat?(at: THREE.Vector3 | null): void;
  effects: ((dt: number) => boolean)[];
}

export interface PlayerLink {
  pounding: boolean;
  grounded: boolean;
  /** Bumped, away from the boss or from the spot given. */
  hurt(from?: THREE.Vector3): void;
  bounce(v: number): void;
}

export interface Boss {
  update(dt: number, t: number, feet: THREE.Vector3, vel: THREE.Vector3, p: PlayerLink): void;
  onPound(feet: THREE.Vector3): void;
  /** Where to Bonk. */
  position(): THREE.Vector3;
  /** Now is the time to Bonk. */
  dizzy(): boolean;
  /** For checks only: straight to a round, blowing or with its button ready (3 is all done). */
  skip?(round: number, ready?: boolean): void;
}
