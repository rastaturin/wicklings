import { $ } from '../util/dom.js';
import { closeAll } from './craft-book.js';
import { drawPanel } from './panel.js';
import { pickTool } from './toolbar.js';
import { ui } from './ui-state.js';

export const keys = {};

addEventListener('keydown', (e) => {
  keys[e.key] = 1;
  if (e.key === 'Escape') {
    if (ui.tool) pickTool(ui.tool);
    closeAll();
    ui.picked = null;
    drawPanel();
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
