import { V3, _s } from '../three-helpers.js';

export const _a = new V3();
const _b = new V3();
const _d = new V3();
export const _x = new V3();
export const _y = new V3();
export const _z = new V3();
const _k = new V3();

export function bone(mesh, a, b, fwd, s = 1) {
  _y.copy(a).sub(b).normalize();
  _x.crossVectors(_y, fwd).normalize();
  _z.crossVectors(_x, _y);
  mesh.matrix.makeBasis(_x, _y, _z).setPosition(a);
  if (s !== 1) mesh.matrix.scale(_s.set(s, s, s));
  mesh.matrixWorldNeedsUpdate = true;
}

export function knee(a, b, l1, l2, pole, out) {
  _d.copy(b).sub(a);
  let d = _d.length();
  const most = (l1 + l2) * 0.999;
  if (d > most) {
    b.copy(a).addScaledVector(_d, most / d);
    d = most;
  }
  d = Math.max(d, Math.abs(l1 - l2) + 0.02);
  _d.copy(b).sub(a).normalize();
  const q = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
    h = Math.sqrt(Math.max(0, l1 * l1 - q * q));
  _k.copy(pole).addScaledVector(_d, -pole.dot(_d)).normalize();
  return out.copy(a).addScaledVector(_d, q).addScaledVector(_k, h);
}
