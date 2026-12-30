# Working on Wicklings

A calm settlement game that runs in the browser: plain JavaScript modules and Three.js, no build step. This file is for every AI agent and every person who works on the code.

**A push to the default branch goes live** at https://rastaturin.github.io/wicklings/ within a few minutes, if `npm run check` passes on GitHub (`.github/workflows/site.yml`). If it fails, the site stays as it was: fix it before you push anything else. Players have games in progress there.

## Commands

```sh
npm install          # once: tools for checking, not needed to run the game
npm start            # the game at http://localhost:8000
npm test             # the rules, without a browser, a few seconds
npm run types        # tsc, checks only
npm run format       # Prettier
npm run check        # formatting, types and tests together
```

Run `npm run check` before every push. It has to pass.

To run part of the tests: `node --test test/economy.test.js`, or `node --test --test-name-pattern="barge" test/economy.test.js`.

## What the game should feel like

- Calm. Nobody dies, nothing counts down, and nobody has to be rescued.
- It is always a fine day, and nobody needs sleep. A home is room for people to live, not beds.
- There is always a way on. Whatever the player has used up, they can recover.
- The world and the people look natural, not like a cartoon. Feet stay planted on the ground with each step.
- The economy makes real-world sense. Every good comes from somewhere and is used for something, and the game tells the player what.
- It should always be clear who does what, what is being made and what is missing.

## What it should look like

A living miniature of an old European village: warm, a little crooked, and easy to read from above.

- **Light** is honey, and shadows are soft and lean to violet, never black. `src/render/lens.js` adds the shade where things meet, the glow and the slight blur at the top and bottom of the view.
- **Colours** are those of lime wash, clay, straw and meadow. Nothing in the land is brighter than the people and the goods, which have to stand out.
- **Nothing is ruled.** Roofs sag, walls stand a little askew, and cottages and houses differ in shape, wash and roof. A building's look comes from its place (`variantOf()`), so it stays the same in a saved game.
- **Each trade can be told from far away.** Players look from high up, so every kind of building has an outline and a roof colour of its own, and one big thing that says what is done there: a pretzel, a saw blade, a glowing chimney. Check new buildings zoomed all the way out, next to the others.
- **Buildings belong to the ground.** The earth round them is trodden bare (`src/render/footings.js`), and stones and weeds lie where walls meet it.
- **Places fill up as they are used.** Flowers, firewood and climbers gather where the way to the door is worn (`src/render/yards.js`). They keep to the building's own plot, so nobody walks through them.
- **What the player needs to see comes first.** Trees in front of people lose their leaves, and blur stays at the edge.

## Where things are

| Part          | What it holds                                                                     |
| ------------- | --------------------------------------------------------------------------------- |
| `src/util/`   | Small maths, and `$` for elements of the page                                     |
| `src/data/`   | Goods, prices, recipes, buildings, soils, skills. **Balance changes belong here** |
| `src/world/`  | The land: heights, soils, finding the way, planning trails                        |
| `src/sim/`    | The rules: what people do, crafting, jobs, trade, needs, saving                   |
| `src/render/` | Drawing with Three.js. Every model and texture is made in code                    |
| `src/ui/`     | Panels, toolbar, pointer, keyboard, sound                                         |
| `src/main.js` | Start and the frame loop                                                          |
| `test/`       | Tests of the rules. `test/helpers.js` sets up a village in a few lines            |
| `vendor/`     | Three.js, written by `npm run vendor`. Do not edit                                |

Each part may import only from parts above it in this table. `sim` never touches the page or Three.js. It reports what happened with `emit()` from `src/sim/events.js`, and `ui` listens with `on()`. `test/architecture.test.js` checks both.

**Only `sim` changes the village.** Whatever the player does goes through a function in `src/sim/commands.js`; otherwise `ui` and `render` only read. What drawing needs to remember about a person, a building or a tree stays in `render`, such as in `src/render/bodies.js`. The same test looks for changes made elsewhere.

Files never import one another in a circle, which the same test checks.

### Where to look

Start with `src/types.d.ts` for the shape of everything. Then read only the files the task needs:

| To change                                   | Read                                                                                  |
| ------------------------------------------- | ------------------------------------------------------------------------------------- |
| What somebody does next                     | `src/sim/behaviour.js`, `chooseTask()`                                                |
| The work at a workplace                     | `src/sim/work/`, one file for each kind                                               |
| Building, digging trails, opening the chest | `src/sim/labour.js` to begin it, `src/sim/steps/` while it goes on                    |
| Who carries what, and where                 | `src/sim/hauling.js`                                                                  |
| What is made, and in which order            | `src/sim/crafting.js`, `src/sim/missing-parts.js`                                     |
| Add-ons (lathe, bellows, pump and others)   | `ADDONS` in `src/data/buildings.js`, `src/sim/addons.js`, `src/render/addons.js`      |
| The valley, new in every game               | `src/world/shape.js`, `src/sim/good-valley.js`                                        |
| The fog and the signs in it                 | `src/world/fog.js`, `src/sim/scouting.js`, `src/sim/signs-in-fog.js`                  |
| Roads and places beyond the mountains       | `src/data/world.js`, `src/sim/world.js`, `src/ui/world-page.js`                       |
| Several valleys, and what each lacks        | `src/data/valleys.js`, `src/sim/realm.js`; `src/sim/wants.js` for what people want    |
| Guests, and what any choice does            | `src/data/guests.js`, `src/sim/guests.js`, `src/sim/deals.js`                         |
| Finds and their two choices                 | `src/data/finds.js`, `src/sim/finds.js`, `src/render/find-plans.js`                   |
| What is missing right now for something     | `src/sim/requirements.js`, shown by `src/ui/requires.js`                              |
| Eating, resting, where people live          | `src/sim/needs.js`                                                                    |
| Who works where                             | `src/sim/hiring.js` for free helpers, `src/sim/jobs.js` for the player                |
| What happens as time passes                 | `src/sim/update.js`                                                                   |
| What the player can do                      | `src/sim/commands.js` lists it all                                                    |
| The saved game                              | `src/sim/save.js`, and `src/ui/storage.js` for keeping it in the browser              |
| A panel on screen                           | `src/ui/`, one file for each; `src/ui/navigate.js` opens and closes them              |
| How buildings look                          | `src/render/workshop-plans.js`, `home-plans.js`, and `building-plans.js` for the rest |
| What buildings are put together from        | `src/render/walls.js`, `openings.js`, `roofs.js`, `ornaments.js`, `yards.js`          |
| Light, soft shadows and focus               | `src/render/daylight.js`, `lens.js`                                                   |
| How people move and hold themselves         | `src/render/people/`: `walk.js`, `posture.js`, `hands.js`, then `pose.js`             |

## Rules for the code

- **Random numbers.** In `world` and `sim`, use `random()` from `src/sim/random.js`, never `Math.random()` or the clock. The same seed and the same orders must give the same game. Dust and other looks use `effectRandom()`.
- **Saves.** Games live in the player's browser under `wicklings-4`, with a copy of the last one that opened well under `wicklings-4-backup`, see `src/ui/storage.js`. They must keep loading. The names in a save are fixed, even where the code uses longer ones. When you add a field to the save in `src/sim/save.js`, add it to `SavedGame` in `src/types.d.ts` too, and give it a default for saves that lack it. Never edit `test/fixtures/save-v4.json`.
- **Tasks.** A person's work is a list of steps (see `Task` in `src/types.d.ts`). `reserve()`, `release()` and `useUp()` in `src/sim/stock.js` promise goods to a task, give them back and use them. A task that reserves goods must give them back in `undo()`, because it can be dropped at any moment.
- **One way to do each thing.** The player plans buildings, add-ons and trails; nobody orders goods. `planMissingParts()` in `src/sim/missing-parts.js` works out what those plans need, and the stations make it. Whatever cannot be begun says only what is missing next, see `src/sim/requirements.js`.
- **Ways.** After any change to the ground, bridges, ladders or what blocks the way, call `groundChanged()`. To ask whether somebody can get somewhere use `canReach()`, which is much cheaper than `distancesFrom()`.
- **Types.** Write JSDoc on functions. Shapes that are shared go in `src/types.d.ts`, which needs no import. `data`, `util`, `world` and `sim` are checked strictly.
- **Names.** Write whole words: `person`, `building`, `trail`, `good`. In the rules, `spec` is an entry of `BUILDINGS`, and `building` is one that stands in the village. Short names are for coordinates and for a line or two of arithmetic.
- **Functions** do one thing and fit on a screen. When one grows several parts, give each part a name. Prefer an early `return` to deep nesting. A file has one subject, and its name says which.
- **Plain functions and data, no classes.** The state of the village is plain data, so it can be saved and compared. Where kinds differ, such as kinds of work, each kind is a module with the same functions, and a table picks one.
- **Coordinates.** `c` and `r` are the column (east) and row (south) of a cell. `x`, `y`, `z` are metres, with `y` up. One cell is one metre.
- **Panels** never call one another. `src/ui/navigate.js` changes what is open, and each panel draws itself when it hears of it through `onChange()`.
- **Text for players** is plain, short English.
- **No build step.** GitHub Pages serves the repository as it is, so what is in `src/` has to run in the browser. New packages may only be tools for development.

## Adding a good, a recipe or a building

1. Add it in `src/data/`. `test/data.test.js` tells you what is missing or cannot be reached.
2. Draw it: a good needs an icon in `src/render/good-icons.js` and a shape in `src/render/good-shapes.js`; a building needs a plan and a height in `src/render/building-plans.js`.
3. A workshop that turns goods into goods needs no code: `in`, `out`, `makes` and `sec` in `src/data/buildings.js` say it all. Any other kind of work is a new file in `src/sim/work/` with `startWork()` and `hasPlenty()` (see `Work` in `src/types.d.ts`), a line in the table of `src/sim/work/index.js`, and a test.

## Tests

- Write a test from what the player was promised, not from what the code happens to do.
- A bug fix starts with a test that fails because of the bug.
- If a test gets in the way, find out which of the two is wrong. Do not weaken, skip or delete it to get a pass.
- Tests do not see the screen. After a change to `render` or `ui`, run the game and look: start a new valley, place a building, draw a trail, open every panel, and check the browser console for errors.

## Working together

- One task at a time, in small commits that say what changes for the player. Pull before you start and again before you push.
- Keep to one part of the code where you can, such as the economy, people, land and drawing, or panels. Changes to `src/types.d.ts`, `src/sim/state.js` and the save touch everybody, so make them small and push them early.
- Do not mix a change in behaviour with moving or renaming code.
- Leave unrelated code alone.
