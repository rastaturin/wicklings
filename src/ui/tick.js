import { on } from '../sim/events.js';
import './almanac.js';
import { drawBook } from './craft-book.js';
import { showGoal } from './goals.js';
import { drawGoods } from './goods-bar.js';
import { makeList } from './making.js';
import { drawPanel } from './panel.js';
import { drawPeople } from './people.js';
import { storeGame } from './storage.js';
import { drawCosts } from './toolbar.js';

const SAVE_EVERY = 10; // ticks

let ticks = 0;

// Twice a second: what is on screen follows the village
on('tick', () => {
  drawGoods();
  showGoal();
  drawPanel();
  makeList();
  drawPeople();
  drawCosts();
  drawBook();
  if (++ticks % SAVE_EVERY === 0) storeGame();
});
