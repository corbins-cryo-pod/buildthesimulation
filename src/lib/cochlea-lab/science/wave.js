/* Fluid-coupled passive partition. SI units, exp(+i wt), downward wall motion
   positive. Uniform two-chamber approximation. See the wave reference chapter. */
const pi = Math.PI;
const rho = 1000,
  m = 0.28,
  L = 0.035,
  area = 0.84e-6,
  breadth = 0.325e-3,
  h = (pi * pi * area) / (8 * breadth);
const model = { rho, m, L, area, breadth, h, vIn: 1e-6, baseHz: 20000, decay: 0.007, Q: 2.5 };
function solve(hz, options = {}) {
  let N = options.N ?? 1024,
    Q = options.Q ?? model.Q,
    vs = options.vIn ?? model.vIn,
    uniform = !!options.uniform;
  if (
    !Number.isInteger(N) ||
    N < 16 ||
    N > 32768 ||
    !(hz >= 20 && hz <= 21000) ||
    !(Q >= 0.5 && Q <= 10) ||
    !Number.isFinite(vs)
  )
    throw Error('Invalid wave input');
  const dx = L / N,
    w = 2 * pi * hz;
  const arr = () => new Float64Array(N + 1);
  const pr = arr(),
    qi = arr(),
    vr = arr(),
    vi = arr(),
    mag = arr(),
    phase = arr(),
    fn = arr(),
    yr = arr(),
    yi = arr(),
    ar = arr(),
    ai = arr();
  const D = (2 * w * rho * dx ** 2) / h;
  // Tridiagonal matrix, with negative unit off-diagonals, a half-cell
  // at the driven end and zero pressure difference at the other end.
  for (let j = 0; j <= N; j++) {
    fn[j] = model.baseHz * Math.exp(uniform ? 0 : (-j * dx) / model.decay);
    const om = 2 * pi * fn[j],
      r = (m * om) / Q,
      b = m * (w - (om * om) / w),
      z2 = r * r + b * b;
    yr[j] = r / z2;
    yi[j] = -b / z2;
    if (j === N) break;
    const dr = j === 0 ? 1 - 0.5 * D * yi[j] : 2 - D * yi[j] - ar[j - 1];
    const di = j === 0 ? 0.5 * D * yr[j] : D * yr[j] - ai[j - 1];
    const norm = dr * dr + di * di;
    ar[j] = dr / norm;
    ai[j] = -di / norm;
    const rr = j === 0 ? 0 : pr[j - 1],
      ii = j === 0 ? 2 * w * rho * dx * vs : qi[j - 1];
    pr[j] = ar[j] * rr - ai[j] * ii;
    qi[j] = ar[j] * ii + ai[j] * rr;
  }
  let peak = 0,
    power = 0,
    pm = 0;
  for (let j = N - 1; j >= 0; j--) {
    pr[j] += ar[j] * pr[j + 1] - ai[j] * qi[j + 1];
    qi[j] += ar[j] * qi[j + 1] + ai[j] * pr[j + 1];
    vr[j] = pr[j] * yr[j] - qi[j] * yi[j];
    vi[j] = pr[j] * yi[j] + qi[j] * yr[j];
    mag[j] = Math.hypot(vr[j], vi[j]);
    if (mag[j] >= mag[peak]) peak = j;
    pm = Math.max(pm, Math.hypot(pr[j], qi[j]));
    power += (j > 0 ? 1 : 0.5) * (pr[j] * vr[j] + qi[j] * vi[j]);
    phase[j] = Math.atan2(vi[j], vr[j]);
  }
  for (let j = 1; j < N; j++) phase[j] += 2 * pi * Math.round((phase[j - 1] - phase[j]) / (2 * pi));
  phase[N] = phase[N - 1];
  const top = mag[peak],
    x = peak / N,
    basal = 0.5 * vs * pr[0],
    loss = (power * dx) / (2 * h);
  return { hz, vs, N, dx, Q, w, pr, qi, vr, vi, mag, top, pm, phase, fn, peak, x, basal, loss };
}
export const PassiveWave = Object.freeze({ model: Object.freeze(model), solve });
