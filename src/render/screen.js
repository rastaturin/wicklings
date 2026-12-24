import { $ } from '../util/dom.js';

export const canvas = $('#view');
export const overlayCanvas = $('#over');
export const pen = overlayCanvas.getContext('2d');
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const small = Math.min(innerWidth, innerHeight) < 600;
