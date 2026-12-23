# Wicklings

A calm settlement game between Lemmings and The Settlers. You look down on a valley at an angle, draw trails, place workshops, give people jobs, and work towards relighting an old lantern on the mountain. There is no timer and nobody dies.

## Play

Open `index.html` in a current browser with WebGL. There is nothing to install or build. If your browser blocks local files, serve the folder instead:

    python3 -m http.server 8000

Then open http://localhost:8000. The game saves to the browser's local storage. The fonts come from Google Fonts, and everything else is in this folder.

## Code

These are plain scripts that share one global scope. `index.html` loads them in this order:

| File | What it holds |
| --- | --- |
| `three.min.js` | Three.js, bundled as a global (MIT license) |
| `world.js` | The height map and the ground |
| `sim.js` | Buildings, goods, crafting, and what people decide to do |
| `icons.js` | Pictures of goods |
| `land.js` | Textures, ground mesh, water, trees, grass and rocks |
| `build.js` | Models of buildings, bridges, ladders and goods |
| `people.js` | People and how they walk |
| `view.js` | Camera, light and drawing |
| `ui.js` | Input, panels, sound and the main loop |
