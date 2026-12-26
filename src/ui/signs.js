// The shapes that are drawn flat over the valley. overlay.js decides which, and where.
import { sees, toScreen } from '../render/camera.js';
import { ellipse, poly, roundRect } from '../render/canvas.js';
import { drawGood } from '../render/good-icons.js';
import { pen } from '../render/screen.js';
import { TAU } from '../util/math.js';

const DARK = 'rgba(30,27,24,.9)';
const FONT = '"Alegreya Sans",sans-serif';

/** An outline on the ground, through points on the screen */
export function outline(points, colour) {
  pen.strokeStyle = colour;
  pen.lineWidth = 2;
  pen.beginPath();
  points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
  pen.closePath();
  pen.stroke();
}

/**
 * A small sign that points at (x, y)
 * @param {number} x
 * @param {number} y
 * @param {string | ((x: number, y: number) => void)} content a good, or what draws something else
 * @param {{ part?: number, alarm?: boolean }} [more] a ring that fills up, and a red mark
 */
export function drawSign(x, y, content, { part, alarm } = {}) {
  roundRect(pen, x - 17, y - 40, 34, 34, 7, DARK);
  poly(
    pen,
    [
      [x - 5, y - 7],
      [x + 5, y - 7],
      [x, y],
    ],
    DARK,
  );
  if (part !== undefined) {
    ring(x, y - 23, 1, '#4b4338');
    pen.lineCap = 'round';
    ring(x, y - 23, Math.max(0.001, part), '#d9a14a');
  }
  if (typeof content === 'string') drawGood(pen, content, x, y - 23, part !== undefined ? 0.82 : 1);
  else content(x, y - 23);
  if (alarm) {
    ellipse(pen, x + 14, y - 37, 6, 6, '#c4513a');
    text('!', x + 14, y - 33.5, '#fff', `800 10px ${FONT}`);
  }
}

function ring(x, y, part, colour) {
  pen.lineWidth = 3;
  pen.strokeStyle = colour;
  pen.beginPath();
  pen.arc(x, y, 14, -Math.PI / 2, -Math.PI / 2 + TAU * part);
  pen.stroke();
}

function text(words, x, y, colour, font) {
  pen.fillStyle = colour;
  pen.font = font;
  pen.textAlign = 'center';
  pen.fillText(words, x, y);
}

/** Words to put on a sign instead of a good */
export const words = (content, colour, size) => (x, y) =>
  text(content, x, y + size * 0.34, colour, `800 ${size}px ${FONT}`);

/** @param {string} [job] a second line */
export function drawNameTag(x, y, name, job) {
  const nameFont = `700 14px ${FONT}`,
    jobFont = `500 13px ${FONT}`,
    width = Math.max(widthOf(name, nameFont), job ? widthOf(job, jobFont) : 0) + 14;
  roundRect(pen, x - width / 2, y, width, job ? 36 : 21, 5, 'rgba(30,27,24,.8)');
  text(name, x, y + 15, '#f3e9d6', nameFont);
  if (job) text(job, x, y + 30, '#d8c79f', jobFont);
}

function widthOf(words, font) {
  pen.font = font;
  return pen.measureText(words).width;
}

/** An arrow over the person that is picked */
export function drawArrow(x, y) {
  arrowHead(x, y, 8, 11, 'rgba(20,16,12,.7)');
  arrowHead(x, y - 2, 6, 8, '#f3d28a');
}

const arrowHead = (x, y, half, high, colour) =>
  poly(
    pen,
    [
      [x - half, y - high],
      [x + half, y - high],
      [x, y],
    ],
    colour,
  );

/* ---------- a trail that is planned ---------- */

const CELL_COLOUR = { plank: '#e2b878', rung: '#f6e7bd', dig: '#e9a45c' };

/**
 * @param {TrailCell[]} cells
 * @param {boolean} fits whether it can be built
 */
export function drawTrail(cells, fits) {
  for (const [c, r, y, kind] of cells) {
    if (!sees(c, y, r, 2)) continue;
    const corners = [
      [0.08, 0.08],
      [0.92, 0.08],
      [0.92, 0.92],
      [0.08, 0.92],
    ].map(([dc, dr]) => toScreen(c + dc, y + 0.05, r + dr));
    pen.globalAlpha = 0.82;
    poly(pen, corners, fits ? CELL_COLOUR[kind] || '#efe0b4' : '#e0644a');
    pen.globalAlpha = 1;
    if (kind === 'rung' && fits) drawRungs(...toScreen(c + 0.5, y, r + 0.5));
  }
}

function drawRungs(x, y) {
  pen.strokeStyle = '#5a4532';
  pen.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    pen.beginPath();
    pen.moveTo(x - 5, y - 4 + i * 4);
    pen.lineTo(x + 5, y - 4 + i * 4);
    pen.stroke();
  }
}
