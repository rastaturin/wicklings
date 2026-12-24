import * as THREE from 'three';

// The land itself: painted textures, the ground mesh, water, trees, grass and rocks.
export const V3 = THREE.Vector3;
export const M4 = THREE.Matrix4;
export const color = (h) => new THREE.Color(h);
const _m = new M4();
export const _q = new THREE.Quaternion();
export const _s = new V3();
export const _p = new V3();
export const _e = new THREE.Euler();

export const put = (set, i, x, y, z, ry, s, sy = s, rx = 0, rz = 0) => {
  _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(s, sy, s));
  set.setMatrixAt(i, _m);
};

export const _c = new THREE.Color();

export function detach(o) {
  o.parent && o.parent.remove(o);
}
