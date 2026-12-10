/**
 * Every Discovery pack, in the order they sit on the table. To add one:
 * write it with a grown-up, save it as a new file here, and list it below.
 * `npm test` checks it against the rules before it can ship.
 */
import type { DiscoveryPack } from '../types';
import { sunflowers } from './sunflowers';
import { tigers } from './tigers';
import { monkeys } from './monkeys';
import { hamsters } from './hamsters';
import { octopuses } from './octopuses';
import { moon } from './moon';
import { planets } from './planets';
import { light } from './light';
import { magnets } from './magnets';
import { rocks } from './rocks';
import { weather } from './weather';
import { plants } from './plants';
import { skeleton } from './skeleton';
import { senses } from './senses';
import { materials } from './materials';

export const DISCOVERY_PACKS: DiscoveryPack[] = [sunflowers, tigers, monkeys, hamsters, octopuses, moon, planets, light, magnets, rocks, weather, plants, skeleton, senses, materials];
