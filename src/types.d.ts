// The shapes that the modules pass to one another. Everything here is global: use the names in JSDoc without importing.
// Names of goods and buildings are plain strings; test/data.test.js checks that every one of them exists.

/** How many of each good: { log: 4, plank: 2 } */
type Goods = Record<string, number>;

/** A cell of the map. c runs east, r runs south. */
interface Cell {
  c: number;
  r: number;
}

/** A point in the world, in metres */
interface Spot {
  x: number;
  z: number;
}

/** A cell a person can stand in, and its height */
interface Standable extends Cell {
  y: number;
}

/* ---------- data ---------- */

interface Material {
  name: string;
  /** the pick it takes: 0 by hand, 1 stone, 2 iron, 3 steel */
  tier: number;
  gives?: string;
  /** cubic metres dug for one good */
  per?: number;
}

interface Recipe {
  /** the good it makes */
  id: string;
  /** the building it is made at */
  at: string;
  /** the add-on that building needs for it */
  with?: string;
  in: Goods;
  /** how many it makes */
  makes: number;
  sec: number;
  text: string;
}

/** One of two ways to settle a find */
interface FindChoice {
  name: string;
  text: string;
  cost?: Goods;
  gives?: Goods;
  coins?: number;
  pays?: number;
  /** goods that come with every delivery from now on */
  daily?: Goods;
  lore?: string;
  /** people who move in, and what they are experts at */
  folk?: number;
  trade?: string;
  teach?: boolean;
  boost?: boolean;
  half?: boolean;
  more?: boolean;
  later?: Goods;
  /** ground that the fog lifts from */
  shows?: string;
  /** leads to a valley that lacks these */
  found?: string[];
}

interface BuildingType {
  name: string;
  /** width and depth of the plot, in cells */
  w: number;
  d: number;
  text: string;
  cost?: Goods;
  homes?: number;
  /** what one round uses and makes */
  in?: Goods;
  out?: string;
  makes?: number;
  sec?: number;
  /** the job title, the skill it trains, and the movement */
  job?: string;
  trade?: string;
  act?: string;
  /** makes things from RECIPES */
  station?: boolean;
  /** an add-on: the building it is put on, and whether that must stand by the river */
  fits?: string;
  river?: boolean;
  /** how many times as fast a station works with this add-on */
  speed?: number;
}

/* ---------- the village ---------- */

/** Anything that goods are carried to: a building or a trail */
interface Site extends Cell {
  id: number;
  stock: Goods;
  /** promised to somebody, but still in stock */
  reserved: Goods;
  /** on its way here */
  incoming: Goods;
  need: Goods;
  /** how many people are building it */
  crew: number;
  gone?: boolean;
}

interface Building extends Site {
  type: string;
  /** the door */
  x: number;
  y: number;
  z: number;
  /** the middle of the plot */
  cx: number;
  cz: number;
  w: number;
  d: number;
  /** how far it is built, 0 to 1 */
  progress: number;
  done: boolean;
  /** workers wanted; 0 is closed */
  want: number;
  /** above 0 while somebody works here */
  busy: number;
  grow: number;
  /** a workshop with enough of everything */
  idle?: boolean;

  /* stations: see chooseRecipe() in sim/crafting.js */
  /** what is being made, or what materials are being brought for */
  making: string | null;
  crafting?: boolean;
  maker?: Folk | null;
  part?: number;

  /** the trading hoist: above 0 to buy, below 0 to sell */
  orders: Goods;
  /** the wheat field: 0 bare, 1 ripe */
  crop: number;
  cut?: number;
  /** who is sowing or cutting; there is work for one at a time */
  farmer?: Folk | null;

  /* quarries: a vein is a number from MATERIALS, or 'glow' */
  veins: Goods;
  left: Goods;
  full: number;
  deep?: number;
  /** a pump has opened the second layer */
  layer?: boolean;

  /* finds, see data/finds.js */
  /** somebody has seen it */
  found?: boolean;
  /** which of the two the player chose */
  choice?: number;
  /** road works: the place the road leads to */
  place?: string;
  /** no pick is good enough for what is left */
  lack?: boolean;
}

/** [c, r, height, kind, cost]. Kinds: path, dig, plank, rung (ladder), step, keep (a bridge that stands already) */
type TrailCell = [c: number, r: number, y: number, kind: string, cost: number];

interface TrailPlan {
  cells: TrailCell[];
  start: Cell;
  need: Goods;
  planks: number;
  rungs: number;
  /** the pick it takes */
  tier: number;
  dig: number;
  /** why it cannot be built, or '' */
  error: string;
}

interface Trail extends Site {
  cells: TrailCell[];
  /** the next cell to make */
  i: number;
  used: number;
  laid: number;
  usedL: number;
  from: Cell;
  t: number;
  /** what has been dug but does not yet make up a whole good */
  dust: Record<string, number>;
}

/** One step of a task: exactly one of these kinds, told apart by its first field */
type Step =
  | OnlyStep<{ go: Cell }>
  | OnlyStep<{ do: () => void }>
  | OnlyStep<WorkStep>
  | OnlyStep<{ site: Building }>
  | OnlyStep<{ trail: Trail }>;

type OnlyStep<Kind> = Kind & {
  [Other in Exclude<'go' | 'do' | 'work' | 'site' | 'trail', keyof Kind>]?: undefined;
};

interface WorkStep {
  /** seconds of work */
  work: number;
  act?: string;
  /** what to face */
  at?: Spot;
  trade?: string | null;
  /** called while working, with how far it is, 0 to 1 */
  tick?: (part: number) => void;
  /** time spent so far */
  t?: number;
}

interface Task {
  /** the task is dropped when one of these is removed */
  refs: (Building | Trail)[];
  /** what the person is doing, for the player */
  says: string;
  steps: Step[];
  /** gives back what the task had reserved, if it is dropped */
  undo?: () => void;
  idle?: boolean;
  /** picking up wood or stones; one person at a time does that */
  gathers?: boolean;
  craft?: Building;
}

/** One kind of work at a workplace: a module in src/sim/work/ */
interface Work {
  /** Gives the person their next round of work. False when there is nothing to do or they cannot get there. */
  startWork(person: Folk, building: Building): boolean;
  /** Whether the village has enough of what is made here. With a share of 0.7, whether it has 70% of enough. */
  hasPlenty(building: Building, share: number): boolean;
}

/** Something being made, for the lists on screen */
interface CraftEntry {
  building: Building;
  /** the good */
  id: string;
  /** how far it is, 0 to 1 */
  part: number;
  state: 'work' | 'wait';
  /** what is going on, for the player */
  text: string;
}

interface Folk extends Cell {
  id: number;
  name: string;
  look: number;
  seed: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  turn?: number;
  /** 'any', 'carrier' or 'builder' */
  role: string;
  job: Building | null;
  /** the player chose the job, so it stays */
  pin: boolean;
  /** a workplace this person was taken off, and does not go back to for a while */
  shy: Building | null;
  shyAt?: number;
  task: Task | null;
  act?: string | null;
  carry: string | null;
  carryCount: number;
  pick: { t: number; n: number } | null;
  /** uses left in each tool */
  axe: number;
  hammer: number;
  scythe: number;
  barrow: boolean;
  wait: number;
  love: number;
  moving: number;
  /** the step being taken, and how far it is */
  next: NextStep | null;
  stepProgress: number;
  way?: number;
  climb?: number;
  /** 0 is starving, 1 is full */
  food: number;
  skill: Record<string, number>;
  snack?: string | null;
  hat?: string | null;
}

interface NextStep extends Cell {
  w?: number;
  /** metres of ladder */
  up?: number;
  x0?: number;
  y0?: number;
  z0?: number;
}

interface Tree extends Cell {
  x: number;
  y: number;
  z: number;
  kind: number;
  size: number;
  /** 0 is a stump, 1 is full grown */
  grown: number;
  claim?: boolean;
  shake?: number;
  fell?: number;
  away?: number;
}

/** A speck of dust, for looks only */
interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  t: number;
  s: number;
  col: string;
}

/** What a village has going on beyond the mountains. It is saved as it is. */
interface WorldState {
  /** places with a road, and what was chosen there */
  places: Record<string, { choice: number | null }>;
  /** until what age people have what they want */
  supplied: Record<string, number>;
  /** only in saves from before there were several valleys */
  lore?: Record<string, number>;
  guest: { kind: string; n: number; here: boolean; leaving: boolean } | null;
  nextGuest: number;
  /** kinds of guests that have come already */
  met: string[];
  deliverAt: number;
  /** promises to be kept */
  later: { at: number; gives: Goods }[];
  /** the age at which the song is over */
  song: number;
  /** the next road takes half */
  half: boolean;
  /** how many times the usual deliveries */
  more: number;
}

/** All valleys of a game */
interface Realm {
  valleys: Valley[];
  /** the one that is played */
  at: number;
  /** what has been learned, see LORE. It counts in every valley. */
  lore: Record<string, number>;
}

interface Valley {
  name: string;
  /** keys of LACKS */
  lacks: string[];
  /** the good that it sends with each wagon */
  sends: string | null;
  /** how much of each good it could send */
  makes: Goods;
  /** the valley as it was left; null for the one that is played */
  save: SavedGame | null;
  lit: boolean;
  people: number;
}

interface WorldPlace {
  name: string;
  clue: string;
  fame: string;
  text: string;
  options: FindChoice[];
}

interface Place extends WorldPlace {
  id: string;
  ring: number;
  i: number;
  x: number;
  y: number;
  road: { name: string; need: Goods };
}

interface Guest {
  name: string;
  text: string;
  options: FindChoice[];
}

/** Something that shows through the fog */
interface FogSign {
  kind: string;
  icon: string;
  name: string;
  text: string;
  x: number;
  z: number;
}

interface State {
  realm: Realm;
  /** what this valley does without, keys of LACKS */
  lacks: string[];
  world: WorldState;
  guest: Folk | null;
  folk: Folk[];
  buildings: Building[];
  trails: Trail[];
  trees: Tree[];
  particles: Particle[];
  /** seconds played */
  age: number;
  /** the age at which the lantern was lit */
  won: number | false;
  /** the next id to give out */
  nextId: number;
  /** where the random sequence has got to, see sim/random.js */
  rng: number;
  /** seconds until the next slow round of updateWorld */
  slowTimer: number;
  /** goods that have ever been in the village */
  made: Record<string, number>;
  coins: number;
  /** the seed of the land, or null for the valley of version 4 */
  valley: number | null;
  /** kinds of ground that somebody has seen */
  known: Record<string, number>;
  /** finds settled */
  settled: number;
  /** price of each good against its usual price; 1 when absent */
  market: Record<string, number>;
  /** the barge: seconds until it comes, seconds it still stays, what it did last time */
  boat: { t: number; on: number; note: string; next?: number };
  /** what was made and used, in ten slices of a day */
  flow: Record<string, { up: number[]; down: number[] }>;
  sliced: number;
  /** parts to make because something that is planned needs them */
  wanted: Set<string>;
}

/** A place for a building, and why it does not fit, or '' */
interface Placement extends Cell {
  x: number;
  y: number;
  z: number;
  error: string;
  note?: string;
}

/* ---------- saved games ---------- */

/**
 * A game as makeSave() writes it. The names stay as they are, so that games in progress keep loading. What older
 * saves lack is optional here, and loadSave() gives it a default.
 */
interface SavedGame extends Pick<State, 'age' | 'won' | 'made' | 'coins' | 'market' | 'flow' | 'boat'> {
  v: number;
  /** always noon since 4.3, where it is always day */
  clock: number;
  /** since 4.1 */
  rng?: number;
  /** these since the valley differs from game to game */
  valley?: number | null;
  known?: Record<string, number>;
  world?: WorldState;
  realm?: Realm;
  settled?: number;
  /** runs of cells, see packSeen() */
  seen?: number[];
  /** what people had in their hands */
  carried: Goods;
  /** the land where it is not as it was: cell, value, cell, value */
  land: number[];
  decks: number[];
  rungs: number[];
  paved: number[];
  wear: number[];
  trees: [c: number, r: number, kind: number, size: number, grown: number][];
  builds: SavedBuilding[];
  trails: SavedTrail[];
  folk: SavedPerson[];
}

interface SavedBuilding
  extends
    Pick<Building, 'type' | 'c' | 'r' | 'y' | 'stock' | 'done' | 'want' | 'orders' | 'crop' | 'deep'>,
    // making since 4.2; the others only quarries have
    Partial<Pick<Building, 'making' | 'left' | 'veins' | 'full' | 'layer' | 'found' | 'choice' | 'place'>> {
  prog: number;
  /** what the player had ordered, in games from before version 5 */
  queue?: string[];
  auto?: Goods;
  ordered?: boolean;
}

type SavedTrail = Pick<
  Trail,
  'cells' | 'i' | 'used' | 'laid' | 'usedL' | 'need' | 'stock' | 'c' | 'r' | 'from' | 'dust'
>;

interface SavedPerson extends Pick<
  Folk,
  'name' | 'c' | 'r' | 'role' | 'pin' | 'pick' | 'axe' | 'barrow' | 'hammer' | 'scythe' | 'food' | 'skill'
> {
  /** saved before 4.3, when people slept */
  rest?: number;
  /** the place of the workplace in builds, or -1 */
  job: number;
}

/** What is still of use in a game from the side-on valley, versions 2 and 3 */
interface OldSave {
  coins?: number;
  carried?: Goods;
  builds: { type: string; done: boolean; stock: Goods }[];
  folk: OldPerson[];
}

type OldPerson = { name: string } & Partial<
  Pick<Folk, 'skill' | 'pick' | 'axe' | 'barrow' | 'hammer' | 'scythe'>
>;

/* ---------- the way to something, see sim/way.js ---------- */

/** Something that has to be there first, see sim/requirements.js */
interface Requirement {
  /** a building, an add-on, 'fog' when nobody has seen where to dig, or 'valley' when the land has none */
  type: string;
  /** what a quarry has to dig up */
  dig?: string;
  /** it is planned or being built already */
  going?: boolean;
  /** an add-on, and every building that takes it has another one */
  another?: boolean;
  /** what it is needed for */
  goods: string[];
}
