import { BUILDINGS, openAir } from '../data/buildings.js';
import { canStand } from '../world/grid.js';
import { isSupplied } from './buildings.js';
import { puff } from './effects.js';
import { emit } from './events.js';
import { canReach } from './geometry.js';
import { hearth, state } from './state.js';
import { add, available } from './stock.js';
import { fetchPick, takeGear, tierOf } from './tools.js';
import { tierNeed, trailLacks, trailTip } from './trails.js';

/**
 * @param {Folk} person
 * @returns {boolean}
 */
export function findLabour(person) {
  for (const building of state.buildings)
    if (building.type === 'chest' && !building.done && !building.crew && canReach(person, building)) {
      building.crew = 1;
      person.task = {
        refs: [building],
        says: 'Opening a buried chest!',
        undo() {
          building.crew = 0;
        },
        steps: [
          { go: building },
          { work: 2.5, act: 'hammer' },
          {
            do() {
              const store = hearth().stock;
              add(store, 'iron', 2);
              add(store, 'glass', 2);
              add(store, 'bread', 6);
              state.coins += 20;
              puff(building.x, building.y + 0.6, building.z, 24, '#d9b45a');
              emit('say', 'The buried chest held 2 iron, 2 glass, 6 loaves and 20 coins');
              emit('sound', 'win');
              state.buildings = state.buildings.filter((other) => other !== building);
            },
          },
        ],
      };
      return true;
    }
  for (const trail of state.trails)
    if (trail.crew < 2 && !trailLacks(trail, person) && canReach(person, trailTip(trail))) {
      if (tierNeed(trail) > tierOf(person)) {
        trail.crew++;
        if (
          fetchPick(person, tierNeed(trail), () => {
            trail.crew--;
          })
        )
          return true;
        trail.crew--;
        continue;
      }
      trail.crew++;
      person.task = {
        refs: [trail],
        says: 'Making a trail',
        undo() {
          trail.crew--;
        },
        steps: [{ trail: trail }],
      };
      return true;
    }
  for (const building of state.buildings)
    if (
      !building.done &&
      building.type !== 'chest' &&
      building.crew < 2 &&
      isSupplied(building) &&
      canReach(person, building)
    ) {
      if (person.hammer <= 0 && available(hearth(), 'hammer') > 0 && takeGear(person, 'hammer', 8))
        return true;
      building.crew++;
      person.task = {
        refs: [building],
        says: 'Building the ' + BUILDINGS[building.type].name.toLowerCase(),
        undo() {
          building.crew--;
        },
        steps: [{ go: siteOf(building, person) }, { site: building }],
      };
      return true;
    }
  return false;
}

/**
 * @param {Building} building
 * @param {Folk} person
 * @returns {Cell}
 */
function siteOf(building, person) {
  const w = (building.w >> 1) + 1,
    o = [
      { c: building.c - w, r: building.r - 1 },
      { c: building.c + w, r: building.r - 2 },
      { c: building.c + 1, r: building.r },
      { c: building.c - 1, r: building.r },
    ].filter((q) => canStand(q.c, q.r) && canReach(person, q));
  return !openAir[building.type] && o.length ? o[(building.crew + building.id) % o.length] : building;
}
