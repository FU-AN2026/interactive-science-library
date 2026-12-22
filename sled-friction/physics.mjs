// Level-ground, constant kinetic-friction teaching model. Units: kg, m, s, N.
export const MASS = 2, INITIAL_SPEED = 2, G = 9.8, TRACK_LENGTH = 12;
export const SURFACES = Object.freeze({
  ice: Object.freeze({ name: '冰面', mu: .02 }),
  steel: Object.freeze({ name: '乾燥鋼板', mu: .30 }),
});
export function atTime(surfaceKey, time) {
  const surface = SURFACES[surfaceKey];
  if (!surface) throw new RangeError('Unknown contact surface');
  if (!Number.isFinite(time) || time < 0) throw new RangeError('Time must be finite and nonnegative');
  const deceleration = surface.mu * G;
  const stopTime = INITIAL_SPEED / deceleration;
  const t = Math.min(time, stopTime);
  const stopped = time >= stopTime;
  return {
    x: INITIAL_SPEED * t - .5 * deceleration * t * t,
    v: stopped ? 0 : INITIAL_SPEED - deceleration * t,
    friction: stopped ? 0 : surface.mu * MASS * G,
    stopped, stopTime, stopDistance: INITIAL_SPEED ** 2 / (2 * deceleration),
  };
}
