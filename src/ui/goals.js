import { GOODS } from '../data/goods.js';
import { BUILDINGS } from '../data/buildings.js';
import { goLook } from '../render/camera.js';
import { GOALS, hasBuilding } from '../sim/goals.js';
import { wayTo } from '../sim/way.js';
import { openPage } from './navigate.js';
import { onChange, ui } from './ui-state.js';
import { stepTitle, targetName } from './way.js';
import { hearth, state } from '../sim/state.js';
import { $, setText } from '../util/dom.js';

let goal = 0;

try {
  const kept = localStorage.getItem('wicklings-target');
  if (kept && (BUILDINGS[kept] || GOODS[kept.slice(2)])) ui.target = kept;
} catch {
  // no storage, no goal from last time
}

const reached = (target) =>
  target.startsWith('g:') ? (hearth().stock[target.slice(2)] || 0) > 0 : hasBuilding(target);

/** What the player has set out for, and the next step on the way there */
function showTarget() {
  const { steps, now, left } = wayTo(ui.target);
  $('#goal').hidden = false;
  setText($('#goal b'), 'My goal: ' + targetName(ui.target));
  setText(
    $('#goal small'),
    now[0]
      ? `Next: ${stepTitle(now[0])}. ${left} ${left > 1 ? 'steps' : 'step'} to go, tap to see them.`
      : 'The next step is under way. Tap to see all.',
  );
  const h = steps.map((step) => `<i class="${step.state === 'done' ? 'on' : ''}"></i>`).join('');
  if ($('#dots').innerHTML !== h) $('#dots').innerHTML = h;
}

onChange(showGoal);

export function showGoal() {
  if (ui.target && reached(ui.target)) ui.target = null;
  if (ui.target) return showTarget();
  const g = GOALS.find((g) => !g.ok());
  $('#goal').hidden = !g;
  if (!g) return;
  goal = GOALS.indexOf(g);
  let d = g.d;
  if (!d) {
    const building = state.buildings.find((other) => other.type === 'lantern');
    d =
      'Bring ' +
      Object.keys(building.need)
        .map((good) => `${building.stock[good] || 0}/${building.need[good]} ${GOODS[good].toLowerCase()}`)
        .join(', ') +
      '.' +
      (state.made.lens ? '' : ' Tap to see every step.');
  }
  setText($('#goal b'), g.t);
  setText($('#goal small'), d);
  const h = GOALS.map((g) => `<i class="${g.ok() ? 'on' : ''}"></i>`).join('');
  if ($('#dots').innerHTML !== h) $('#dots').innerHTML = h;
}

$('#goal').onclick = () => {
  if (ui.target) return openPage('plan', ui.target);
  if (!GOALS[goal].d) return openPage('plan', 'lantern');
  const [x, y] = GOALS[goal].at();
  goLook(x, y, 24);
};
