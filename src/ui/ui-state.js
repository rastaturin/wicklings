/** What the player has open, picked and set. The village itself is in sim/state.js. */
export const ui = {
  /** what a tap places: a building, 'trail' or nothing */
  tool: null,
  /** where the building would stand now, a Placement */
  ghost: null,
  /** the trail being drawn, a TrailPlan */
  plan: null,
  /** the person or building in the panel: { kind: 'folk' or 'build', o } */
  picked: null,
  speed: 1,
  paused: false,
  muted: false,
  /** seconds until the message goes */
  toastT: 0,
  undo: null,
  /** the angle the view is turning to */
  spinTo: 0,
  /** the page of the almanac, and those to go back to */
  page: null,
  trail: [],
  /** the id of the person whose jobs are listed */
  open: null,
  /** what the player has set out for: a building, an add-on, or 'g:' and a good */
  target: null,
  /** whether Craft also lists what the village makes by itself */
  routine: false,
  /** when starting over was last asked for, in seconds of view.time */
  sure: -Infinity,
  /** the tab of the toolbar */
  group: 'Materials',
};

const panels = [];

/** Draws a panel again whenever the player opens, closes or picks something */
export const onChange = (draw) => panels.push(draw);

export function changed() {
  for (const draw of panels) draw();
}
