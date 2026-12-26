import { BUILDINGS } from '../data/buildings.js';
import { GOODS, PRICE } from '../data/goods.js';
import { buyAt, marketRate, sellAt } from '../sim/barge.js';
import { hearth, state } from '../sim/state.js';
import { chips, figures } from './chips.js';
import { coinPic, goodPic } from './pictures.js';
import { ping } from './sound.js';
import { lower } from './text.js';

/* ---------- the page of the almanac where the player trades with the barge ---------- */

// Always on the list, also before the village has ever had them
const ALWAYS = ['iron', 'glass', 'grain', 'coal', 'sand', 'clay', 'stone', 'plank'];

const findDock = () => state.buildings.find((building) => building.type === 'dock' && building.done);

export function tradePage() {
  const dock = findDock();
  return { picture: coinPic, title: 'River trade', body: dock ? dealsHTML(dock) : noDockHTML() };
}

const noDockHTML = () =>
  `<p>Build a trading hoist on the river bank and a river barge will call every four minutes. Sell what you have too much of, and buy what your ground doesn’t give you.</p><button class="btn go" data-place="dock">Place a trading hoist</button><h3>What it needs</h3><div class="chips">${chips(BUILDINGS.dock.cost)}</div>`;

function dealsHTML(dock) {
  const { on, t, note } = state.boat,
    goods = Object.keys(PRICE).filter(
      (good) => state.made[good] || hearth().stock[good] || ALWAYS.includes(good),
    ),
    barge = on > 0 ? ['Here now', 'taking on goods'] : [secondsLeft(t), 'until the next barge'],
    hint =
      note ||
      'Set how many to sell or buy. Goods for sale are carried to the hoist first, and the barge trades when it lands.';
  return `${figures([state.coins, 'coins'], barge)}<p>${hint} Prices drop as you sell and rise as you buy.</p><div class="trade">${goods.map((good) => dealHTML(good, dock.orders[good] || 0)).join('')}</div>`;
}

const secondsLeft = (t) => `${Math.max(0, Math.ceil(t / 5) * 5)} s`;

/**
 * @param {string} good
 * @param {number} order above 0 to buy, below 0 to sell
 */
function dealHTML(good, order) {
  const name = lower(GOODS[good]),
    rate = marketRate(good),
    [mark, word] = rate > 1.08 ? ['up', 'high'] : rate < 0.92 ? ['down', 'low'] : ['', ''],
    ordered = order < 0 ? `sell ${-order}` : order > 0 ? `buy ${order}` : '0';
  return `<div class="deal"><button data-good="${good}" title="About ${name}"><img src="${goodPic[good]}" alt=""></button><span><b>${GOODS[good]}</b><small>${hearth().stock[good] || 0} in store. Sell ${sellAt(good)}, buy ${buyAt(good)} <em class="${mark}">${word}</em></small></span><button data-sell="${good}" aria-label="Sell one more ${name}">Sell</button><output>${ordered}</output><button data-buy="${good}" aria-label="Buy one more ${name}">Buy</button></div>`;
}

/** @param {number} by 1 to buy one more, -1 to sell one more */
export function orderTrade(good, by) {
  const dock = findDock();
  if (!dock) return;
  const n = (dock.orders[good] || 0) + by;
  if (n) dock.orders[good] = n;
  else delete dock.orders[good];
  ping(by < 0 ? 330 : 390, 0.1, 0.03);
}
