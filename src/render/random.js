import { lerp } from '../util/math.js';

export const visualRandom = {
  seed: 7,
};

export const rand = (a = 1, b) => {
  visualRandom.seed = (visualRandom.seed * 16807) % 2147483647;
  const v = visualRandom.seed / 2147483647;
  return b === undefined ? v * a : lerp(a, b, v);
};
