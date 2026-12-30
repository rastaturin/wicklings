// The way to anything in the game: every step the player still has to take, in order, and which can be taken now.
import { BUILDINGS } from '../data/buildings.js';
import { RECIPES } from '../data/recipes.js';
import { isSeen } from '../world/fog.js';
import { nearestStandable } from '../world/paths.js';
import { SITES, river } from '../world/shape.js';
import { addonOf, hostOf, whyNotFit } from './addons.js';
import { isHome } from './geometry.js';
import { hasSeen } from './scouting.js';
import { state } from './state.js';
import { totalOf } from './stock.js';
import { veinGood, veinsLeft } from './veins.js';

/** Where to dig for each good: the nearest place that somebody has seen, or else one that is still to be found
 * @type {(good: string) => Spot} */
const diggingFor = (good) => SITES[good].find(({ x, z }) => isSeen(x, z)) || SITES[good][0];

const ORDERED = ['lens', 'pick2', 'pick3']; // nobody makes these unasked

/**
 * @param {string} target a kind of building or add-on, or 'g:' and a good
 * @returns {Way}
 */
export function wayTo(target) {
  /** @type {Map<string, WayStep>} */
  const steps = new Map();
  /** @type {Goods} what is in the village and not yet spoken for by an earlier step */
  const left = {};
  const claimed = new Set(); // hosts that an add-on on this way will take
  const making = new Set(); // goods being worked out, against going round in a circle

  /** @type {(step: Omit<WayStep, 'state' | 'gives'> & { state?: WayStep['state'] }) => string[]} */
  const put = (step) => {
    const state_ = step.state || (step.after.length ? 'later' : 'now');
    steps.set(step.key, { ...step, gives: [], state: state_ });
    return state_ === 'done' ? [] : [step.key];
  };
  /** @type {(...lists: string[][]) => string[]} */
  const join = (...lists) => [...new Set(lists.flat())];
  const known = (/** @type {string} */ key) => (steps.get(key)?.state === 'done' ? [] : [key]);
  const gives = (/** @type {string} */ key, /** @type {string} */ good) => {
    const step = steps.get(key);
    if (step && !step.gives.includes(good)) step.gives.push(good);
  };
  /** @type {(goods: Goods, times?: number) => string[]} */
  const goodsFor = (goods, times = 1) =>
    join(...Object.keys(goods).map((good) => needGood(good, goods[good] * times)));

  /** @type {(good: string, n: number) => string[]} */
  function needGood(good, n) {
    left[good] ??= totalOf(good) + (good.startsWith('pick') && held(good) ? 1 : 0);
    const short = n - left[good];
    left[good] = Math.max(0, left[good] - n);
    if (short <= 0 || making.has(good)) return [];
    making.add(good);
    const blockers = getGood(good, short);
    making.delete(good);
    return blockers;
  }

  /** @type {(good: string, short: number) => string[]} */
  function getGood(good, short) {
    const recipe = RECIPES.find((other) => other.id === good);
    if (recipe) {
      const place = recipe.with || recipe.at,
        rounds = Math.ceil(short / recipe.makes),
        after = join(place === 'hearth' ? [] : needType(place), goodsFor(recipe.in, rounds));
      gives(place, good);
      return ORDERED.includes(good) ? order(good, after) : after;
    }
    if (good === 'copperore') {
      const after = needType('pump');
      gives('pump', good);
      return after;
    }
    if (SITES[good]) return dig(good);
    const maker = Object.keys(BUILDINGS).find((type) => BUILDINGS[type].out === good);
    if (!maker) return [];
    const spec = BUILDINGS[maker],
      after = join(needType(maker), spec.in ? goodsFor(spec.in, Math.ceil(short / (spec.makes || 1))) : []);
    gives(maker, good);
    return after;
  }

  /** @type {(good: string, after: string[]) => string[]} */
  function order(good, after) {
    const key = 'order:' + good,
      going = state.buildings.some((building) => building.making === good || building.queue.includes(good));
    return put({ key, kind: 'order', id: good, after, cost: {}, state: going ? 'going' : undefined });
  }

  /** @type {(good: string) => string[]} */
  function dig(good) {
    const key = 'mine:' + good;
    if (steps.has(key)) return known(key);
    const at = diggingFor(good),
      has = (/** @type {Building} */ mine) => veinsLeft(mine).some((vein) => veinGood(vein) === good),
      quarries = state.buildings.filter((building) => building.type === 'mine' && has(building)),
      quarry = quarries.find((building) => building.done) || quarries[0],
      pick = good === 'clay' || good === 'sand' || held('pick1') || totalOf('pick1') ? [] : needType('bench');
    if (quarry?.done) {
      put({ key, kind: 'mine', id: good, after: [], cost: {}, state: 'done' });
      gives(key, good);
      return pick;
    }
    // limestone lies under the clay too, so one quarry can do for both
    if (good === 'stone' && !quarry && hasSeen('clay')) {
      const after = join(pick, dig('clay'));
      gives('mine:clay', good);
      return after;
    }
    const { cost = {} } = BUILDINGS.mine,
      after = join(
        pick,
        quarry ? [] : seek(good),
        quarry ? [] : trailTo(good, at),
        quarry ? [] : goodsFor(cost),
      );
    const blockers = put({
      key,
      kind: 'mine',
      id: good,
      at,
      after,
      cost,
      state: quarry ? 'going' : undefined,
    });
    gives(key, good);
    return blockers;
  }

  /** Somebody has to find the place first
   * @type {(what: string) => string[]} */
  function seek(what) {
    const key = 'scout:' + what;
    if (hasSeen(what)) return [];
    if (steps.has(key)) return known(key);
    const going = state.folk.some((person) => person.task?.scouts);
    return put({ key, kind: 'scout', id: what, after: [], cost: {}, state: going ? 'going' : undefined });
  }

  /** @type {(good: string, at: Spot) => string[]} */
  function trailTo(good, at) {
    if (nearestStandable(at.x, at.z, 5, (c, r) => isHome({ c, r }))) return [];
    const west = at.x < river(at.z),
      across = west || good === 'ore' ? [] : trailTo('ore', diggingFor('ore')),
      found = SITES[good] || good === 'lantern' ? seek(good) : [],
      after = good === 'glow' ? join(across, found, needGood('pick3', 1)) : join(across, found),
      key = 'trail:' + good;
    if (steps.has(key)) return known(key);
    return put({ key, kind: 'trail', id: good, at, after, cost: {}, state: state.trails.length && !after.length ? 'going' : undefined }); // prettier-ignore
  }

  /** @type {(type: string) => string[]} */
  function needType(type) {
    if (steps.has(type)) return known(type);
    const { cost = {}, fits } = BUILDINGS[type],
      kind = fits ? 'fit' : 'build',
      all = state.buildings.filter((building) => building.type === type),
      going = all.find((building) => !building.done);
    if (all.some((building) => building.done))
      return put({ key: type, kind, id: type, after: [], cost, state: 'done' });
    if (going) {
      /** @type {Goods} */
      const lacks = {};
      for (const good in cost) lacks[good] = Math.max(0, cost[good] - (going.stock[good] || 0));
      const host = fits ? hostOf(going) : undefined;
      return put({
        key: type,
        kind,
        id: type,
        after: join(isHome(going) ? [] : trailTo(type, going), goodsFor(lacks)),
        cost,
        state: 'going',
        host: host?.id,
      });
    }
    const [host, before] = fits ? hostFor(type, fits) : [undefined, []];
    return put({ key: type, kind, id: type, after: join(before, goodsFor(cost)), cost, host: host?.id });
  }

  /**
   * A building with room for this add-on, or the step that puts one up
   * @param {string} type
   * @param {string} fits
   * @returns {[Building | undefined, string[]]}
   */
  function hostFor(type, fits) {
    const { river } = BUILDINGS[type],
      free = state.buildings.filter(
        (building) =>
          building.type === fits &&
          !claimed.has(building.id) &&
          !addonOf(building) &&
          (!river || !whyNotFit({ ...building, done: true }, type)),
      ),
      host = free.find((building) => building.done) || free[0];
    if (host) {
      claimed.add(host.id);
      if (host.done) return [host, []];
    }
    const anyStands = state.buildings.some((building) => building.type === fits && building !== host);
    if (!anyStands && !claimed.has(fits)) {
      // the first of its kind, which this way may need anyway
      claimed.add(fits);
      const before = fits === 'mine' ? dig('stone') : needType(fits),
        step = steps.get(fits);
      if (step && river) step.river = true;
      return [host, before];
    }
    const key = 'host:' + type,
      { cost = {} } = BUILDINGS[fits];
    return [host, put({ key, kind: 'host', id: fits, river, after: host ? [] : goodsFor(cost), cost, state: host ? 'going' : undefined })]; // prettier-ignore
  }

  if (target.startsWith('g:')) {
    const good = target.slice(2),
      recipe = RECIPES.find((other) => other.id === good);
    left[good] = 0;
    needGood(good, 1);
    if (recipe && !steps.has('order:' + good)) {
      const place = recipe.with || recipe.at;
      order(good, join(place === 'hearth' ? [] : known(place), goodsFor(recipe.in)));
    }
  } else needType(target);
  const list = [...steps.values()];
  nameOnlyTheLast(steps);
  return {
    steps: list,
    left: list.filter((step) => step.state !== 'done').length,
    now: list.filter((step) => step.state === 'now'),
  };
}

/**
 * Leaves out of `after` whatever comes before something else in it
 * @param {Map<string, WayStep>} steps
 */
function nameOnlyTheLast(steps) {
  /** @type {Map<string, Set<string>>} */
  const earlier = new Map();
  for (const [key, { after }] of steps) {
    const all = new Set(after);
    for (const before of after) for (const first of earlier.get(before) || []) all.add(first);
    earlier.set(key, all);
  }
  for (const step of steps.values())
    step.after = step.after.filter((key) => !step.after.some((other) => earlier.get(other)?.has(key)));
}

/** Whether somebody has a pick at least this good in hand
 * @type {(pick: string) => boolean} */
const held = (pick) => state.folk.some((person) => person.pick && person.pick.t >= +pick[4]);
