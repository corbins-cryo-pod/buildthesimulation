// Design Atlas passive cable experiment. All positions are synthetic µm in the
// drawing's Cartesian frame (+y down), extruded along z. Compare geometries,
// never infer a firing threshold, recruitment probability or device performance.
// Methods and numerical checks: docs/crystal-palace-passive-model.md.
import { AXON_IDS, atlasFibers, atlasContact, contactDistance } from './neural-atlas-geometry.js';

export const MODEL_VERSION = 'atlas-passive-v1';
const designs = ['cuff', 'intrafascicular', 'microchannel', 'sieve'];
const tau = 0.5;      // ms, hypothetical membrane time constant
const lambda = 120;   // µm, same electrotonic length for every cable
const halfSpan = 1200; // µm, sealed ends at ±halfSpan

function bounded(raw, fallback, low, high) {
  if (typeof raw === 'string' && raw.trim()) raw = Number(raw);
  return Number.isFinite(raw) ? Math.min(high, Math.max(low, raw)) : fallback;
}

export function normalizeSetup(input = {}) {
  const design = designs.includes(input?.design) ? input.design : 'cuff';
  return {
    design, target: AXON_IDS.includes(input?.target) ? input.target : 'A09',
    opposing: design === 'microchannel' && input?.opposing === true,
    angle: design === 'cuff' ? bounded(input?.angle, 0, -180, 180) : 0, // clockwise degrees
    offset: bounded(input?.offset, 0, -20, 20),      // translation of C1 in x, µm
    drive: bounded(input?.drive, 1, 0, 100),         // magnitude of cathodic step, µA
    width: bounded(input?.width, 200, 50, 500),     // µs
    conductivity: bounded(input?.conductivity, 0.3, 0.1, 1), // isotropic, S/m
  };
}

/** Fractional trace index at a time in ms. Spacing changes at pulse release. */
export function sampleAt(times, ms) {
  if (!times?.length || !Number.isFinite(ms) || ms <= times[0]) return 0;
  let lo = 0, hi = times.length - 1;
  if (ms >= times[hi]) return hi;
  while (hi - lo > 1) {
    const mid = (lo + hi) >>> 1;
    if (times[mid] <= ms) lo = mid;
    else hi = mid;
  }
  return lo + (ms - times[lo]) / (times[hi] - times[lo]);
}

// Equal arc-length subdivisions. The same centerline drives the projected
// model and integration points. Exact distances use the analytic Atlas stroke.
function localContact(stroke, id, role, offset, refinement, rotation) {
  let point, length;
  if (stroke.arc) {
    const [cx, cy, radius, start, end] = stroke.arc;
    length = radius * (end - start);
    point = t => {
      const a = start + t * (end - start) + rotation;
      return [offset + cx + radius * Math.cos(a), cy + radius * Math.sin(a)];
    };
  } else {
    const [ax, ay, bx, by] = stroke.line;
    length = Math.hypot(bx - ax, by - ay);
    point = t => [offset + ax + t * (bx - ax), ay + t * (by - ay)];
  }
  const n = Math.ceil(length / 2) * refinement;
  const path = Array.from({length: n + 1}, (_, i) => point(i / n));
  const [x, y] = point(0.5);
  return {id, role, x, y, r: stroke.r, path, remote: false};
}

function section(setup, refinement) {
  const {design, opposing, offset, angle} = setup;
  // +y points down. Increasing polar angles rotate both cuff arcs clockwise
  // around the native origin. Give the two half-turns identical coordinates.
  const rotation = angle === -180 ? Math.PI : angle * Math.PI / 180;
  const cos = Math.cos(rotation), sin = Math.sin(rotation);
  const source = atlasContact(design);
  const contacts = [localContact(source, 'C1', 'source', offset, refinement, rotation)];
  // C2 on the Atlas tray is an unassigned contact. Only this experiment
  // interprets an opposing-wall layout as a bipolar pair.
  const returnId = design === 'cuff' ? 'R' : opposing ? 'C2' : null;
  contacts.push(returnId
    ? localContact(atlasContact(design, returnId), returnId, 'return', 0, refinement, rotation)
    : {id: 'R', role: 'return', remote: true, path: [], x: null, y: null, r: 0});
  // Undo horizontal C1 translation first, then undo cuff rotation. Keeping
  // the original Atlas arc fixed avoids angle-wrap errors across 0 and 2π.
  const fibers = atlasFibers(design).map(f => {
    const x = f.x - offset;
    const distance = contactDistance(source, cos * x + sin * f.y, cos * f.y - sin * x);
    return {...f, distance};
  });
  const overlaps = fibers.filter(f => f.distance < f.r).map(f => f.id);
  return {setup, fibers, contacts, overlaps};
}

export function geometryFor(input) {
  return section(normalizeSetup(input), 1);
}

// Quasi-static potential of a regularized line in an unbounded homogeneous
// volume conductor. C1 sinks current. A finite return injects the same total
// current. A remote return at infinity contributes zero potential here.
// (µA / µm) / (S/m) = V, so the factor of 1000 gives mV.
function field({setup, contacts}) {
  if (setup.drive === 0) return () => 0;
  const gain = 1000 * setup.drive / (4 * Math.PI * setup.conductivity);
  const samples = [];
  for (const {path, r, role, remote} of contacts) {
    if (remote) continue;
    const weight = (role === 'source' ? -1 : 1) / (path.length - 1);
    for (let i = 1; i < path.length; i++) {
      const [x0, y0] = path[i - 1], [x1, y1] = path[i];
      samples.push({x: 0.5 * (x0 + x1), y: 0.5 * (y0 + y1), r2: r * r, weight});
    }
  }
  return (x, y, z = 0) => {
    let potential = 0;
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i], dx = x - s.x, dy = y - s.y;
      potential += s.weight / Math.sqrt(dx * dx + dy * dy + z * z + s.r2);
    }
    return gain * potential;
  };
}

/** Signed extracellular potential in mV during the drive step, at (x,y,z) in µm. */
export function createField(input) {
  return field(geometryFor(input));
}

/** Shared z=0 sampling for both room and desk. Row-major cell centers cover
 * [-160,160] µm on each axis, +y down. peak is max absolute potential in mV.
 * With drive off, peak is exactly zero and the entire plane is neutral. */
export function fieldPlane(input) {
  const n = 128, pitch = 320 / n;
  const samples = new Float64Array(n * n);
  const potential = createField(input);
  let peak = 0;
  for (let row = 0; row < n; row++) {
    const y = (row + 0.5) * pitch - 160;
    for (let col = 0; col < n; col++) {
      const mV = potential((col + 0.5) * pitch - 160, y);
      samples[row * n + col] = mV;
      peak = Math.max(peak, Math.abs(mV));
    }
  }
  return {n, samples, peak};
}

// Finite difference passive cable, implicit Euler in time.
// τ v_t = -v + λ² ∂²(v + Ve)/∂z², v = membrane polarization from rest.
// Mirror nodes enforce zero intracellular axial current at the sealed end.
// The symmetry plane z=0 uses the same stencil. Only z ≥ 0 needs solving.
// Factorize the tridiagonal system once per phase, reuse for all 21 cables.
function phaseMatrix(n, dz, dt) {
  const a = (dt / tau) * (lambda / dz) ** 2;
  const diagonal = 1 + dt / tau + 2 * a;
  const inverse = new Float64Array(n), upper = new Float64Array(n);
  inverse[0] = 1 / diagonal;
  upper[0] = 2 * a * inverse[0];
  for (let j = 1; j < n; j++) {
    const lower = j === n - 1 ? 2 * a : a;
    inverse[j] = 1 / (diagonal - lower * upper[j - 1]);
    upper[j] = a * inverse[j];
  }
  return {a, inverse, upper};
}

function run(input, refinement) {
  const setup = normalizeSetup(input);
  const geometry = section(setup, refinement);
  const potential = field(geometry);
  const dz = 2 / refinement, n = halfSpan / dz + 1;
  const width = setup.width / 1000, steps = 40 * refinement;
  // The drive switches off exactly at width, including for fractional widths.
  const times = Array.from({length: 2 * steps + 1}, (_, i) =>
    i <= steps ? width * (i / steps) : width + (1 - width) * ((i - steps) / steps));
  const on = phaseMatrix(n, dz, width / steps);
  const off = phaseMatrix(n, dz, (1 - width) / steps);
  const history = new Float64Array(times.length * n);
  const ve = new Float64Array(n), forcing = new Float64Array(n);
  const fibers = geometry.fibers.map(f => {
    if (!setup.drive) return {...f, score: 0, peakZ: 0, peakTime: 0, trace: times.map(() => 0)};
    for (let j = 0; j < n; j++) ve[j] = potential(f.x, f.y, j * dz);
    for (let j = 0; j < n; j++) {
      const left = j === 0 ? 1 : j - 1, right = j === n - 1 ? n - 2 : j + 1;
      forcing[j] = on.a * (ve[left] - 2 * ve[j] + ve[right]);
    }
    let score = 0, node = 0, peakTime = 0;
    for (let i = 1; i < times.length; i++) {
      const {a, inverse, upper} = i <= steps ? on : off;
      if (i === steps + 1) forcing.fill(0);
      const row = i * n;
      // Forward elimination. The first row at t=0 remains zero across fibers.
      history[row] = (history[row - n] + forcing[0]) * inverse[0];
      for (let j = 1; j < n; j++) {
        const pos = row + j, lower = j === n - 1 ? 2 * a : a;
        history[pos] = (history[pos - n] + forcing[j] + lower * history[pos - 1]) * inverse[j];
      }
      for (let j = n - 1; j >= 0; j--) {
        const pos = row + j;
        if (j < n - 1) history[pos] += upper[j] * history[pos + 1];
        if (history[pos] > score) {
          score = history[pos];
          node = j;
          peakTime = times[i];
        }
      }
    }
    // Plot a single physical compartment throughout, never an envelope.
    const trace = times.map((_, i) => history[i * n + node]);
    return {...f, score, peakZ: node * dz, peakTime, trace};
  });
  const target = fibers.find(f => f.id === setup.target);
  const rival = fibers.filter(f => f !== target).reduce((a, b) => b.score > a.score ? b : a);
  return {...geometry, version: MODEL_VERSION, fibers, times, target, rival,
    grid: {dz, halfSpan, stepsPerPhase: steps, tau, lambda}};
}

/** Peak positive sampled ΔVm per cable in mV. No spike mechanism or threshold. */
export function simulate(input) {
  return run(input, 1);
}

/** Independent mesh check with half steps in z, time and contact quadrature. */
export function simulateRefined(input) {
  return run(input, 2);
}
