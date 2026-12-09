/**
 * Every tuning number for Clickety Junction lives in a data file with a
 * version, checked here with zod when it loads. New regions, trains and
 * profiles arrive as data, not code.
 */
import { z } from 'zod';
import layoutJson from './regions/meadowmere/layout.json';
import stopsJson from './regions/meadowmere/stops.json';
import sceneryJson from './regions/meadowmere/scenery.json';
import trainsJson from './trains.json';
import carsJson from './cars.json';
import physicsJson from './physics.json';
import ezraJson from './profiles/ezra.json';
import ebonyJson from './profiles/ebony-rose.json';
import captainJson from './profiles/captain.json';

const version = z.literal(1);
const colour = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

export const PlacementSchema = z.object({
  piece: z.enum(['straight', 'curve_l', 'curve_r', 'bend_l', 'bend_r', 'points_l', 'points_r', 'buffer', 'slope_up', 'slope_down']),
  at: z.tuple([z.number(), z.number()]),
  turn: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]),
  height: z.number().optional(),
  feature: z.enum(['tunnel', 'viaduct', 'level_crossing', 'bridge']).optional(),
}).strict();

export const LayoutSchema = z.object({
  version,
  name: z.string().min(1),
  pieces: z.array(PlacementSchema).min(4),
  signals: z.array(z.tuple([z.number(), z.number()])),
  limits: z.array(z.object({ limit: z.number().int().min(1).max(6), pieces: z.array(z.number().int().min(0)) })),
}).strict();

export const StopsSchema = z.object({
  version,
  home: z.string(),
  stops: z.array(z.object({
    id: z.string().regex(/^[a-z]+$/),
    name: z.string().min(1),
    shape: z.enum(['circle', 'square', 'triangle', 'droplet', 'hexagon', 'star', 'house']),
    colour,
    pic: z.string().min(1),
    platforms: z.array(z.object({ number: z.number().int().min(1), piece: z.number().int().min(0) })).min(1),
  }).strict()).min(2),
}).strict();

export const TrainSpecSchema = z.object({
  id: z.string(),
  name: z.string(),
  price: z.number().int().min(0),
  pull: z.number().int().min(1),
  speed: z.number().int().min(1).max(6),
  grip: z.number().int().min(1).max(5),
  kind: z.enum(['tank', 'tender', 'diesel', 'electric', 'tube']),
  colour,
  length: z.number().positive(),
  special: z.enum(['snowplough', 'rack', 'electric', 'underwater']).optional(),
}).strict();

export const CarSpecSchema = z.object({
  id: z.string(),
  name: z.string(),
  price: z.number().int().min(0),
  holds: z.number().int().min(0),
  load: z.enum(['people', 'goods', 'stone', 'milk', 'logs', 'mail', 'none']),
  weight: z.number().int().min(1),
  length: z.number().positive(),
}).strict();

export const PhysicsSchema = z.object({
  version,
  tickHz: z.number().int().min(10).max(60),
  cellsPerSecondPerNumber: z.number().positive(),
  accel: z.number().positive(),
  coast: z.number().positive(),
  brake: z.number().positive(),
  autoStop: z.number().positive(),
  signalMargin: z.number().min(0),
  carGap: z.number().min(0),
  lookahead: z.number().positive(),
}).strict();

export const ProfileSchema = z.object({
  version,
  id: z.enum(['junior', 'driver', 'chief']),
  mode: z.string(),
  units: z.enum(['numbers', 'mph']),
  controlStage: z.number().int().min(1).max(3),
  toot: z.enum(['points', 'on-request', 'off']),
  signals: z.enum(['auto-stop', 'auto-stop-lose-star', 'stop-yourself']),
  /** Half the length of the stopping zone, in cells, either side of the star. */
  stopZone: z.number().positive(),
  /** How close to the star counts as a star stop. */
  starZone: z.number().positive(),
  timers: z.boolean(),
  shuntWagons: z.tuple([z.number().int(), z.number().int()]),
}).strict();

const xy = z.tuple([z.number(), z.number()]);
export const ScenerySchema = z.object({
  version,
  seed: z.number().int(),
  trees: z.number().int().min(0).max(1000),
  sheep: z.number().int().min(0).max(100),
  river: z.object({ width: z.number().positive(), points: z.array(xy).min(2) }).optional(),
  ponds: z.array(z.object({ at: xy, r: z.number().positive() })),
  fields: z.array(z.object({ at: xy, r: z.number().positive(), kind: z.enum(['sheep']) })),
  props: z.array(z.object({
    kind: z.enum(['station', 'signal_box', 'footbridge', 'shed', 'turntable', 'barn', 'cows', 'orchard', 'milk_stand', 'cottage', 'market', 'windmill', 'mill', 'rocks', 'crane', 'woods', 'bench', 'lamp', 'brick_station', 'tractor', 'stall', 'stone_bridge', 'waiting_room']),
    at: xy,
    turn: z.number(),
    size: z.number().positive().optional(),
    /** Only appears once this village goal is built. */
    goal: z.string().optional(),
  }).strict()),
}).strict();

export type LayoutData = z.infer<typeof LayoutSchema>;
export type StopsData = z.infer<typeof StopsSchema>;
export type SceneryData = z.infer<typeof ScenerySchema>;
export type TrainSpec = z.infer<typeof TrainSpecSchema>;
export type CarSpec = z.infer<typeof CarSpecSchema>;
export type Physics = z.infer<typeof PhysicsSchema>;
export type Profile = z.infer<typeof ProfileSchema>;

export interface Region { layout: LayoutData; stops: StopsData; scenery?: SceneryData }

export function loadRegion(layout: unknown, stops: unknown, scenery?: unknown): Region {
  return { layout: LayoutSchema.parse(layout), stops: StopsSchema.parse(stops), scenery: scenery === undefined ? undefined : ScenerySchema.parse(scenery) };
}

export const MEADOWMERE: Region = loadRegion(layoutJson, stopsJson, sceneryJson);
export const TRAINS: TrainSpec[] = z.object({ version, trains: z.array(TrainSpecSchema) }).parse(trainsJson).trains;
export const CARS: CarSpec[] = z.object({ version, cars: z.array(CarSpecSchema) }).parse(carsJson).cars;
export const PHYSICS: Physics = PhysicsSchema.parse(physicsJson);
export const PROFILES: Record<'junior' | 'driver' | 'chief', Profile> = {
  junior: ProfileSchema.parse(ezraJson),
  driver: ProfileSchema.parse(ebonyJson),
  chief: ProfileSchema.parse(captainJson),
};

export const trainSpec = (id: string) => TRAINS.find((t) => t.id === id)!;
export const carSpec = (id: string) => CARS.find((c) => c.id === id)!;
