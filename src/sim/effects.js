import { state } from './state.js';

// For looks only: dust, chips, which way somebody faces. Nothing here may change how the game plays out,
// so it stays outside the seeded sequence in random.js.
export const effectRandom = () => Math.random();

// Dust and chips flying from a point
/**
 * @param {number} x
 * @param {number} y
 * @param {number} z
 * @param {number} n
 * @param {string} col
 * @param {number} [w]
 */
export function puff(x, y, z, n, col, w = 1) {
  for (let i = 0; i < n && state.particles.length < 260; i++)
    state.particles.push({
      x: x + (effectRandom() - 0.5) * w,
      y: y + effectRandom() * 0.4,
      z: z + (effectRandom() - 0.5) * w,
      vx: (effectRandom() - 0.5) * 1.6,
      vy: effectRandom() * 1.8 + 0.3,
      vz: (effectRandom() - 0.5) * 1.6,
      t: 1,
      s: 0.05 + effectRandom() * 0.1,
      col,
    });
}

/**
 * @param {number} dt
 */
export function moveParticles(dt) {
  for (const speck of state.particles) {
    speck.t -= dt * 1.1;
    speck.x += speck.vx * dt;
    speck.y += speck.vy * dt;
    speck.z += speck.vz * dt;
    speck.vy -= 4 * dt;
  }
  state.particles = state.particles.filter((speck) => speck.t > 0);
}
