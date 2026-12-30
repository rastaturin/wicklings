import { GOODS } from '../data/goods.js';
import { goLook } from '../render/camera.js';
import { goals } from '../sim/goals.js';
import { pick } from './navigate.js';
import { onChange } from './ui-state.js';
import { state } from '../sim/state.js';
import { $, setText } from '../util/dom.js';

let goal = 0;

onChange(showGoal);

export function showGoal() {
  const g = goals().find((g) => !g.ok());
  $('#goal').hidden = !g;
  if (!g) return;
  goal = goals().indexOf(g);
  let d = g.d;
  if (!d) {
    const building = state.buildings.find((other) => other.type === 'lantern');
    d =
      'Bring ' +
      Object.keys(building.need)
        .map((good) => `${building.stock[good] || 0}/${building.need[good]} ${GOODS[good].toLowerCase()}`)
        .join(', ') +
      '.';
  }
  setText($('#goal b'), g.t);
  setText($('#goal small'), d);
  const h = goals()
    .map((g) => `<i class="${g.ok() ? 'on' : ''}"></i>`)
    .join('');
  if ($('#dots').innerHTML !== h) $('#dots').innerHTML = h;
}

$('#goal').onclick = () => {
  showGoal();
  const [x, y] = goals()[goal].at();
  goLook(x, y, 24);
  if (!goals()[goal].d) pick({ kind: 'build', o: state.buildings.find((other) => other.type === 'lantern') });
};
