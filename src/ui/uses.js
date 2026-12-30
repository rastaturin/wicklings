import { BUILDINGS } from '../data/buildings.js';
import { GOODS, MEAL, PRICE } from '../data/goods.js';
import { MATERIALS } from '../data/materials.js';
import { RECIPES } from '../data/recipes.js';
import { buyAt } from '../sim/barge.js';
import { coinPic, goodPic, hatPic, toolPic } from './pictures.js';
import { listWords, lower } from './text.js';

export function usesOf(r) {
  // every use, straight from the rules: [picture, name, detail, link]
  const o = [];
  if (MEAL[r])
    o.push([
      hatPic.any,
      'Food',
      r === 'bread' ? 'One loaf feeds one person for a day' : 'Two feed one person for a day',
      'food',
    ]);
  for (const [g, k, t] of [
    ['axe', 'wood', 'Trees fall in half the time'],
    ['scythe', 'field', 'The harvest takes half the time'],
  ])
    if (r === g) o.push([toolPic[k], BUILDINGS[k].name, t, k]);
  if (r === 'hammer') o.push([hatPic.builder, 'Builders', 'Building goes half again as fast', 'folk']);
  if (r === 'barrow') o.push([hatPic.carrier, 'Carriers', 'Anyone with the Carrier job takes it', 'folk']);
  if (r === 'ladder') o.push([toolPic.trail, 'Steep trails', 'One for every step up of a metre and a half']);
  if (r === 'plank') o.push([toolPic.trail, 'Bridges', 'Two for every three metres']);
  if (r.startsWith('pick')) {
    const t = +r[4];
    o.push([
      toolPic.mine,
      'Quarries and cuttings',
      ['', 'Breaks limestone, coal and iron ore', 'Also breaks glowstone', 'Also breaks granite'][t],
      'mine',
    ]);
  }
  for (const recipe of RECIPES)
    if (recipe.in[r])
      o.push([
        goodPic[recipe.id],
        GOODS[recipe.id],
        `${recipe.in[r]} for ${recipe.makes}, at the ${lower(BUILDINGS[recipe.at].name)}${recipe.with ? ' with ' + lower(BUILDINGS[recipe.with].name) : ''}`,
        'g:' + recipe.id,
      ]);
  for (const k in BUILDINGS) {
    const spec = BUILDINGS[k];
    if (spec.in && spec.in[r])
      o.push([toolPic[k], spec.name, `${spec.in[r]} for ${spec.makes} ${lower(GOODS[spec.out])}`, k]);
  }
  for (const k in BUILDINGS) {
    const spec = BUILDINGS[k];
    if (spec.cost && spec.cost[r])
      o.push([
        k === 'lantern' ? goodPic.lens : toolPic[k],
        spec.name,
        `${spec.cost[r]} to build it`,
        k === 'lantern' ? '' : k,
      ]);
  }
  return o;
}

export function sourcesOf(r) {
  const o = [];
  for (const recipe of RECIPES)
    if (recipe.id === r)
      o.push([
        recipe.at === 'hearth' ? hatPic.any : toolPic[recipe.at],
        BUILDINGS[recipe.at].name,
        `${listWords(Object.entries(recipe.in).map(([k, n]) => `${n} ${lower(GOODS[k])}`))} for ${recipe.makes}${recipe.with ? '. Needs ' + lower(BUILDINGS[recipe.with].name) : ''}`,
        recipe.with || recipe.at,
      ]);
  for (const k in BUILDINGS) {
    const spec = BUILDINGS[k];
    if (spec.out === r)
      o.push([
        toolPic[k],
        spec.name,
        k === 'wood'
          ? 'Two from each tree'
          : k === 'field'
            ? `${spec.makes} from each harvest`
            : spec.in
              ? `${listWords(Object.entries(spec.in).map(([i, n]) => `${n} ${lower(GOODS[i])}`))} for ${spec.makes}`
              : `${spec.makes} each round`,
        k,
      ]);
  }
  const m = MATERIALS.filter((m) => m.gives === r);
  if (m.length || r === 'glow' || r === 'copperore')
    o.push([
      toolPic.mine,
      'Quarry',
      {
        sand: 'On the beach in the south',
        clay: 'Red ground',
        stone: 'Grey ground, and a little under every meadow',
        coal: 'Black ground',
        ore: 'Rusty ground, most of it across the river',
        copperore: 'Under the water of a quarry with a pump',
        glow: 'Only in the hollow behind the granite wall',
      }[r],
      'mine',
    ]);
  if (m.length) o.push([toolPic.trail, 'Digging trails', 'Whatever you cut through is kept']);
  if (PRICE[r]) o.push([coinPic, 'River barge', `Buy at ${buyAt(r)} coins`, 'trade']);
  return o;
}

export function purpose(r) {
  const u = usesOf(r).map((x) =>
    x[1] === BUILDINGS.lantern.name
      ? 'the ' + x[1]
      : x[3] === 'g:lens'
        ? 'the great lens'
        : BUILDINGS[x[3]] && BUILDINGS[x[3]].name === x[1]
          ? lower(x[1]).replace(/y$/, 'ie').replace(/s$/, '') + 's'
          : lower(x[1]),
  );
  return u.length
    ? 'For ' + listWords(u.length > 4 ? [...u.slice(0, 3), `${u.length - 3} more`] : u) + '.'
    : '';
}
