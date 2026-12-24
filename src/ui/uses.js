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
  if (r === 'firewood')
    o.push([
      toolPic.home,
      'Warm homes',
      'About one a night for every three sleepers, less in brick houses',
      'home',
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
  for (const q of RECIPES)
    if (q.in[r])
      o.push([
        goodPic[q.id],
        GOODS[q.id],
        `${q.in[r]} for ${q.n}, at the ${lower(BUILDINGS[q.at].name)}`,
        'g:' + q.id,
      ]);
  for (const k in BUILDINGS) {
    const T = BUILDINGS[k];
    if (T.in && T.in[r]) o.push([toolPic[k], T.name, `${T.in[r]} for ${T.n} ${lower(GOODS[T.out])}`, k]);
  }
  for (const k in BUILDINGS) {
    const T = BUILDINGS[k];
    if (T.cost && T.cost[r])
      o.push([
        k === 'lantern' ? goodPic.lens : toolPic[k],
        T.name,
        `${T.cost[r]} to build it`,
        k === 'lantern' ? '' : k,
      ]);
  }
  return o;
}

export function sourcesOf(r) {
  const o = [];
  for (const q of RECIPES)
    if (q.id === r)
      o.push([
        q.at === 'hearth' ? hatPic.any : toolPic[q.at],
        BUILDINGS[q.at].name,
        `${listWords(Object.entries(q.in).map(([k, n]) => `${n} ${lower(GOODS[k])}`))} for ${q.n}`,
        q.at,
      ]);
  for (const k in BUILDINGS) {
    const T = BUILDINGS[k];
    if (T.out === r)
      o.push([
        toolPic[k],
        T.name,
        k === 'wood'
          ? 'Two from each tree'
          : k === 'field'
            ? `${T.n} from each harvest`
            : T.in
              ? `${listWords(Object.entries(T.in).map(([i, n]) => `${n} ${lower(GOODS[i])}`))} for ${T.n}`
              : `${T.n} each round`,
        k,
      ]);
  }
  const m = MATERIALS.filter((m) => m.gives === r);
  if (m.length || r === 'glow')
    o.push([
      toolPic.mine,
      'Quarry',
      {
        sand: 'On the beach in the south',
        clay: 'Red ground',
        stone: 'Grey ground, and a little under every meadow',
        coal: 'Black ground',
        ore: 'Rusty ground across the river',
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
          ? lower(x[1]).replace(/y$/, 'ie') + 's'
          : lower(x[1]),
  );
  return u.length
    ? 'For ' + listWords(u.length > 4 ? [...u.slice(0, 3), `${u.length - 3} more`] : u) + '.'
    : '';
}
