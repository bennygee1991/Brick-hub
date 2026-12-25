/** What one go at Block Builder keeps track of. */
import type * as THREE from 'three';
import type { Avatar } from '../../core/avatar3d';
import type { Stage } from '../../core/engine';
import type { GameContext } from '../../core/game';
import type { Profile } from '../../core/types';
import type { Blueprint } from './blueprints';
import type { Digby } from './digby';
import type { History } from './history';
import type { BlocksHud, Tool } from './hud';
import type { Body } from './player';
import type { BlocksSave } from './save';
import type { Sky } from './sky';
import type { View } from './view';
import type { World } from './world';

/** `chain`: set off by other TNT, so it is part of the same boom. */
export interface Lit { x: number; y: number; t: number; chain?: boolean }

export interface Session {
  root: HTMLElement; profile: Profile; ctx: GameContext; stage: Stage; sky: Sky; view: View; hud: BlocksHud; digby: Digby;
  save: BlocksSave; world: World; av: Avatar; history: History;
  p: Body;
  tool: Tool; block: number; lit: Lit[]; dirty: boolean;
  cam: THREE.Vector2; shake: number; paused: boolean; t: number; saveT: number; flowT: number; flashT: number;
  /** Seconds of night left, for a player who always has day. */
  nightFor: number; night: boolean; /** How light it is now, easing towards what the clock says. */ light: number; lampAtNight: boolean;
  pointer: { id: number; last: number; x: number; y: number } | null;
  hover: number;
  /** The next change starts a new step for Undo. */
  fresh: boolean;
  /** Walking to a block that was too far away to touch. */
  walk: { x: number; y: number; /** Just go there, with nothing to do. */ only: boolean; r: number; still: number; best: number } | null;
  /** The reach ring stays a moment after a tap that couldn't be done. */
  ringFor: number;
  /** Pushing at a wall that is too tall to hop. */
  wallFor: number; ladder: { x: number; y: number }[] | null;
  /** The blueprint being built. `spot`: still choosing where. */
  job: { b: Blueprint; ghost: boolean; helped: boolean; spot: boolean; x: number; y: number; left: number; check: boolean; over: boolean } | null;
  matchT: number;
  /** Since the last snap: blocks built, and which kinds. */
  built: number; kinds: Set<number>; snapAt: number;
  gate: { close(): void } | null;
  /** Opens the Quarry gate, on the worlds or on Digby's board. */
  openGate(at?: 'worlds' | 'board'): void;
  offs: (() => void)[];
}
