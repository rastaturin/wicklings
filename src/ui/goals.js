import { GOODS } from '../data/goods.js';
import { goLook } from '../render/camera.js';
import { GOALS } from '../sim/goals.js';
import { state } from '../sim/state.js';
import { $, setText } from '../util/dom.js';

let goal = 0;

export function showGoal() {
  const g = GOALS.find((g) => !g.ok());
  $('#goal').hidden = !g;
  if (!g) return;
  goal = GOALS.indexOf(g);
  let d = g.d;
  if (!d) {
    const building = state.buildings.find((building) => building.type === 'lantern');
    d =
      'Bring ' +
      Object.keys(building.need)
        .map((good) => `${building.stock[good] || 0}/${building.need[good]} ${GOODS[good].toLowerCase()}`)
        .join(', ') +
      '.' +
      (state.made.lens ? '' : ' The lens needs glass, melted from beach sand.');
  }
  setText($('#goal b'), g.t);
  setText($('#goal small'), d);
  const h = GOALS.map((g) => `<i class="${g.ok() ? 'on' : ''}"></i>`).join('');
  if ($('#dots').innerHTML !== h) $('#dots').innerHTML = h;
}

$('#goal').onclick = () => {
  const [x, y] = GOALS[goal].at;
  goLook(x, y, 24);
};
