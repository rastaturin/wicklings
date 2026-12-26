import { $ } from '../util/dom.js';
import { closeAll, dropTool, pick } from './navigate.js';
import { ui } from './ui-state.js';

export const keys = {};

addEventListener('keydown', (e) => {
  keys[e.key] = 1;
  if (e.key === 'Escape') {
    dropTool();
    closeAll();
    pick(null);
  }
  if (e.key === 'q') ui.spinTo -= Math.PI / 2;
  if (e.key === 'e') ui.spinTo += Math.PI / 2;
  if (e.key === ' ' && document.activeElement.tagName !== 'BUTTON') $('#pause').click();
  const n = +e.key;
  if (n >= 1 && n <= 8) {
    const b = $('#tools').querySelectorAll('button')[n - 1];
    b && b.click();
  }
});

addEventListener('keyup', (e) => {
  delete keys[e.key];
});

addEventListener('blur', () => {
  for (const k in keys) delete keys[k];
});
