// All times in ms, measured relative to observed movement onset.
// Constant extra release for a short firing bout, linear uptake. The asymptote
// during sustained input is the unit of concentration. No fitted human dose.
export const defaults = Object.freeze({command:200, duration:400, halfLife:150, input:0, mode:'timed'});
export function transient({command, duration, halfLife, input, mode}) {
  const k = Math.LN2 / halfLife;
  const on = command + 25; // 5 ms to firing, then 20 ms to extracellular rise
  const end = on + duration;
  const a = input + 300, b = input + 2000;
  const enabled = mode !== 'passive';
  const peak = enabled ? -Math.expm1(-k*duration) : 0;
  function level(t) {
    if (!enabled || t < on) return 0;
    return t <= end ? -Math.expm1(-k*(t-on)) : peak * Math.exp(-k*(t-end));
  }
  // Integrating dC/dt = k (u - C) gives area from onset through t.
  function integral(t) {
    if (!enabled) return 0;
    return Math.max(0, Math.min(duration, t-on)) - level(t)/k;
  }
  return {on, end, a, b, peak, level, integral, enabled,
    overlap:enabled ? Math.max(0,Math.min(1,(integral(b)-integral(a))/duration)) : null};
}
// Intersection divided by the volume of one equal-radius sphere.
export const commonVolume = (r,d) => d >= 2*r ? 0 : (4*r+d)*(2*r-d)**2/(16*r**3);
