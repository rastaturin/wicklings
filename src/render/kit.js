import * as THREE from 'three';
import { cards } from './leaves.js';
import { GRAIN, matOf } from './materials.js';
import { rand } from './random.js';
import { M4, V3, color } from './three-helpers.js';

export class Kit {
  constructor() {
    /** @type {Record<string, any[]>} */
    this.parts = {};
    this.at = new M4();
    /** @type {THREE.Matrix4[]} */
    this.stack = [];
    // Where a building smokes and burns, and where its lamp and sails go. The plan sets these.
    /** @type {number[] | undefined} */
    this.smokeAt = undefined;
    /** @type {any[] | undefined} */
    this.fireAt = undefined;
    /** @type {number[] | undefined} */
    this.lampAt = undefined;
    /** @type {number[] | undefined} */
    this.sailAt = undefined;
    /** @type {any[]} parts that move, see addons.js */
    this.movings = [];
  }
  push(x, y, z, ry = 0, rx = 0, rz = 0) {
    this.stack.push(this.at.clone());
    this.at.multiply(new M4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z));
    return this;
  }
  /** Draws what follows larger or smaller, until the next pop() */
  scale(s) {
    this.at.multiply(new M4().makeScale(s, s, s));
    return this;
  }
  pop() {
    this.at = this.stack.pop();
    return this;
  }
  add(k, geo, tint, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    // the texture is laid on from the side each face looks to, unless the shape says how in userData.laid
    const g = geo.index ? geo.toNonIndexed() : geo,
      P = g.attributes.position,
      O = g.attributes.normal,
      own = geo.userData.laid ? g.attributes : {},
      n = P.count,
      uv = new Float32Array(n * 2),
      s = GRAIN[k] || 0.5,
      off = rand(9),
      C = new Float32Array(n * 3),
      t = tint instanceof THREE.Color ? tint : color(tint),
      j = 1 + (rand() - 0.5) * 0.16;
    for (let i = 0; i < n; i++) {
      const ax = Math.abs(O.getX(i)),
        ay = Math.abs(O.getY(i)),
        az = Math.abs(O.getZ(i)),
        X = P.getX(i),
        Y = P.getY(i),
        Z = P.getZ(i);
      let u, v;
      if (ay > ax && ay > az) {
        u = X;
        v = Z;
      } else if (ax > az) {
        u = Z;
        v = Y;
      } else {
        u = X;
        v = Y;
      }
      if (own.uv) {
        u = own.uv.getX(i);
        v = own.uv.getY(i);
      }
      uv[i * 2] = u * s + off;
      uv[i * 2 + 1] = v * s + off;
      C[i * 3] = t.r * j * (own.color ? own.color.getX(i) : 1);
      C[i * 3 + 1] = t.g * j * (own.color ? own.color.getY(i) : 1);
      C[i * 3 + 2] = t.b * j * (own.color ? own.color.getZ(i) : 1);
    }
    const m = this.at
        .clone()
        .multiply(new M4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z)),
      q = g.clone();
    q.applyMatrix4(m);
    (this.parts[k] = this.parts[k] || []).push([
      q.attributes.position.array,
      q.attributes.normal.array,
      uv,
      C,
    ]);
    return this;
  }
  /** Sprays of leaves, see cards() in leaves.js */
  leaves(list) {
    const g = cards(list).applyMatrix4(this.at),
      { position, normal, uv, color: tint } = g.attributes;
    (this.parts.leaf = this.parts.leaf || []).push([position.array, normal.array, uv.array, tint.array]);
    return this;
  }
  box(k, tint, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) {
    return this.add(k, new THREE.BoxGeometry(w, h, d), tint, x, y, z, ry, rx, rz);
  } // by its middle
  // A beam or trunk from one point to another
  rod(k, tint, a, b, r0, r1 = r0, seg = 7) {
    const A = new V3(...a),
      B = new V3(...b),
      d = B.clone().sub(A),
      g = new THREE.CylinderGeometry(r1, r0, d.length(), seg);
    const e = new THREE.Euler().setFromQuaternion(
        new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()),
        'YXZ',
      ),
      c = A.add(B).multiplyScalar(0.5);
    return this.add(k, g, tint, c.x, c.y, c.z, e.y, e.x, e.z);
  }
  beam(tint, a, b, w = 0.14, material = 'wood') {
    const A = new V3(...a),
      B = new V3(...b),
      d = B.clone().sub(A),
      g = new THREE.BoxGeometry(w, d.length(), w);
    const e = new THREE.Euler().setFromQuaternion(
        new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()),
        'YXZ',
      ),
      c = A.add(B).multiplyScalar(0.5);
    return this.add(material, g, tint, c.x, c.y, c.z, e.y, e.x, e.z);
  }
  /** Lets the whole building lean and twist a little, more the higher it is, as old timber does */
  settle(east, south, twist) {
    for (const [P] of Object.values(this.parts).flat())
      for (let i = 0; i < P.length; i += 3) {
        const y = Math.max(0, P[i + 1]),
          x = P[i],
          z = P[i + 2];
        P[i] = x + y * (east + twist * z);
        P[i + 2] = z + y * (south - twist * x);
      }
  }
  geo() {
    const o = {};
    for (const k in this.parts) {
      const p = this.parts[k],
        n = p.reduce((s, q) => s + q[0].length, 0),
        g = new THREE.BufferGeometry();
      /** @type {[string, number, number][]} */ ([
        ['position', 0, 3],
        ['normal', 1, 3],
        ['uv', 2, 2],
        ['color', 3, 3],
      ]).forEach(([name, i, size]) => {
        const a = new Float32Array((n / 3) * size);
        let t = 0;
        for (const q of p) {
          a.set(q[i], t);
          t += q[i].length;
        }
        g.setAttribute(name, new THREE.BufferAttribute(a, size));
      });
      o[k] = g;
    }
    return o;
  }
  group() {
    const G = new THREE.Group(),
      o = this.geo();
    for (const k in o) {
      const m = new THREE.Mesh(o[k], matOf(k));
      m.castShadow = k !== 'lit';
      m.receiveShadow = true;
      G.add(m);
    }
    return G;
  }
  one() {
    const o = this.geo(),
      a = Object.values(o);
    if (a.length === 1) return a[0];
    const g = new THREE.BufferGeometry();
    for (const [n, s] of /** @type {[string, number][]} */ ([
      ['position', 3],
      ['normal', 3],
      ['uv', 2],
      ['color', 3],
    ])) {
      const all = a.map((q) => q.attributes[n].array),
        out = new Float32Array(all.reduce((t, q) => t + q.length, 0));
      let t = 0;
      for (const q of all) {
        out.set(q, t);
        t += q.length;
      }
      g.setAttribute(n, new THREE.BufferAttribute(out, s));
    }
    return g;
  }
}
