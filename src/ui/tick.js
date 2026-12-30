import { on } from '../sim/events.js';
import './almanac.js';
import { showGoal } from './goals.js';
import { drawGoods } from './goods-bar.js';
import { makeList } from './making.js';
import { say } from './messages.js';
import { drawPanel } from './panel.js';
import { drawPeople } from './people.js';
import { storeGame } from './storage.js';
import { drawCosts } from './toolbar.js';
import { drawWorld } from './world-page.js';
import { ui } from './ui-state.js';

const SAVE_EVERY = 10; // ticks

let ticks = 0;
let warned = false;

// Twice a second: what is on screen follows the village
on('tick', () => {
  drawGoods();
  showGoal();
  drawPanel();
  makeList();
  drawPeople();
  drawWorld();
  drawCosts();
  if (++ticks % SAVE_EVERY === 0) store();
});

function store() {
  if (storeGame() || warned || ui.tool) return;
  warned = true;
  say('This browser can’t save the game. It will be gone when you close the page');
}
