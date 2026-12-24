<div align="center">

# Wicklings

**A calm settlement game between Lemmings and The Settlers.**<br>
Five people, one campfire, and a lantern that has been dark for a hundred years.

### [▶ Play it now in your browser](https://rastaturin.github.io/wicklings/)

Free, with nothing to install and no account.

<a href="https://rastaturin.github.io/wicklings/"><img src="docs/valley.jpg" alt="A settlement of thatched and brick houses on a river bank, with a windmill, a beach and a wooden bridge into pine woods"></a>

</div>

Your folk wait by the fire until you need them. Place a woodcutter by the trees, and somebody picks up the job. Draw a line across the river, and they carry planks over and build the bridge. Every log, brick and loaf is made by someone and carried by hand, and you can watch it happen.

There is no countdown and nobody dies. The valley waits for you.

## What you do

### Look after real little people

Everyone has a name, a face, a job and skills that grow from novice to master. They get hungry, go to bed, and sit by the fire when the work is done. Their feet stay planted on the ground with each step they take. Build homes and keep food in store, and newcomers move in.

![People sitting on logs around a campfire next to the hearth, while a baker works at the oven](docs/people.jpg)

### Shape the land

Drag a trail and your folk work out the rest. It bridges water, climbs cliffs with ladders and cuts through rock. Quarries sink into the ground as they are dug, and grass wears down into paths where people walk.

![A wooden bridge over the river, with a sailing barge moored below the trading hoist](docs/river.jpg)

### Build an economy that makes sense

There are 30 goods, 20 recipes and 14 things to build. Clay is fired into brick. Ore is smelted into raw iron, hammered clean at the smithy, then baked in charcoal until it is steel. Wheat is ground into flour and baked into bread. Better tools open up harder rock.

Order a steel pick, and the kiln and smithy start on the missing parts by themselves. Sell what you have too much of to the river barge.

![The crafting panel, with orders in progress and what each recipe needs](docs/crafting.jpg)

### Choose who does what

Tap a person to change their job, or let helpers fill the gaps. The built-in almanac shows where every good comes from and what it is for.

![The people panel, with every job one person could take](docs/jobs.jpg)

### Stay for the night

Days turn to dusk, windows light up, and people work slower in the dark. Lamp posts help.

![The settlement at night, lit by lamps, the kiln and the campfire](docs/night.jpg)

### Find what the valley hides

Crystals that never go dark grow behind a granite wall that only a steel pick can break. Up on the cliff stands the Old Lantern. Bring it everything it needs, and it will shine again.

| The crystal hollow                                                  | The Old Lantern, lit                                                |
| ------------------------------------------------------------------- | ------------------------------------------------------------------- |
| ![Glowing green crystals inside a ring of granite](docs/hollow.jpg) | ![The lit lantern tower on the clifftop at night](docs/lantern.jpg) |

## Controls

|                             | Mouse and keyboard              | Touch                 |
| --------------------------- | ------------------------------- | --------------------- |
| Move the view               | Drag, or arrow keys             | Drag                  |
| Zoom                        | Wheel                           | Pinch                 |
| Turn the view               | `Q` and `E`, or the turn button | Turn button           |
| Choose a person or building | Click                           | Tap                   |
| Draw a trail                | Pick Trail, then drag           | Pick Trail, then drag |
| Pick from the bottom bar    | `1` to `8`                      | Tap                   |
| Pause                       | `Space`                         | Pause button          |
| Close or cancel             | `Esc`                           | Close button          |

The game also runs at 2× and 4× speed. It saves by itself in your browser.

## Run it yourself

Download the repository and open `index.html` in a current browser with WebGL. There is no build step. If your browser blocks local files, serve the folder instead:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

<details>
<summary><b>How the code is laid out</b></summary>

The game is plain JavaScript and [Three.js](https://threejs.org). The land, buildings, people and textures are all made in code, with no image or model files. The scripts share one global scope, and `index.html` loads them in this order:

| File           | What it holds                                            |
| -------------- | -------------------------------------------------------- |
| `three.min.js` | Three.js, bundled as a global (MIT license)              |
| `world.js`     | The height map and the ground                            |
| `sim.js`       | Buildings, goods, crafting, and what people decide to do |
| `icons.js`     | Pictures of goods                                        |
| `land.js`      | Textures, ground mesh, water, trees, grass and rocks     |
| `build.js`     | Models of buildings, bridges, ladders and goods          |
| `people.js`    | People and how they walk                                 |
| `view.js`      | Camera, light and drawing                                |
| `ui.js`        | Input, panels, sound and the main loop                   |

The screenshots are from the game itself, in a settlement set up for the pictures. They are in `docs/`.

</details>

<div align="center">

### [▶ Start your valley](https://rastaturin.github.io/wicklings/)

</div>
