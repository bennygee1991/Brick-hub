/** What the Workshop's screens (the cabinet, the jar, the cupboard, the end of a round) share. */
import type { Ticket } from '../../family/family';
import type { Item, Kit } from './games/kit';
import type { WorkshopState } from './save';
import type { StationId } from './stations';

export type View = 'home' | 'jar' | 'dress' | 'cupboard' | 'meet' | 'rules' | 'show' | StationId;
export interface Shop {
  kit: Kit;
  w(): WorkshopState;
  save(): void;
  /** Starts a new screen. Gives back "is it still on?". Back goes to the front page, or wherever `up` says. */
  go(v: View, up?: () => void): () => boolean;
  /** Something to stop when this screen goes. */
  leaving(fn: () => void): void;
  ticket(t: Ticket): void;
  /** The front page. With words to say, the guide says them. */
  home(say?: string): void;
  station(id: StationId): void;
  /** Her spelling lists. */
  lists(): void;
  /** A short round that isn't a station's: no best to beat. */
  extra(view: View, items: Item[]): void;
  games(id: StationId): number;
}
