import { IRONC, OAK, PALE } from './building-parts.js';

export const toolOn = (k, id, x, y, z, ry, rx, rz, s = 1) => {
  k.push(x, y, z, ry, rx, rz);
  toolShape(k, id, s);
  k.pop();
};

export function toolShape(k, id, s = 1) {
  // the handle stands up along y, the working end faces z
  const L = { hammer: 0.62, scythe: 1.35 }[id] || 0.95;
  k.rod('wood', PALE, [0, 0, 0], [0, L * s, 0], 0.026, 0.022, 6);
  const m = {
      pick1: ['wall', '#8d8a86'],
      pick2: ['metal', '#5a5d64'],
      pick3: ['metal', '#9fa9b5'],
      axe: ['wall', '#99958f'],
      hammer: ['metal', '#5a5d64'],
      scythe: ['metal', '#8f979f'],
    }[id] || ['metal', IRONC],
    Y = (L - 0.06) * s;
  if (id === 'axe') {
    k.box(m[0], m[1], 0, Y, 0.11, 0.05, 0.17, 0.2);
    k.box(m[0], '#c9c4ba', 0, Y, 0.21, 0.03, 0.25, 0.06);
  } else if (id === 'hammer') k.box(m[0], m[1], 0, Y, 0, 0.1, 0.11, 0.26);
  else if (id === 'scythe') {
    for (let i = 0; i < 5; i++)
      k.box(
        m[0],
        m[1],
        -0.02,
        Y - i * i * 0.016,
        0.1 + i * 0.15,
        0.02,
        0.06 - i * 0.008,
        0.17,
        0,
        0.06 + i * 0.08,
      );
    k.rod('wood', OAK, [0, 0.6, 0], [0, 0.62, 0.17], 0.02);
  } else
    for (const q of [1, -1]) {
      k.rod(m[0], m[1], [0, Y, 0], [0, Y - 0.04, q * 0.19], 0.045, 0.036, 6);
      k.rod(m[0], m[1], [0, Y - 0.04, q * 0.19], [0, Y - 0.15, q * 0.36], 0.036, 0.01, 6);
    }
}
