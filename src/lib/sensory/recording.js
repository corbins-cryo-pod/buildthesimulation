// Geometry in millimeters. Teaching approximation for an extracellular contact:
// a compact, signed unit waveform times a distance weight with a finite core.
// No stimulus artifact, polarization or amplifier noise is synthesized.
export const periodUs = 50;
export const kernel = Float32Array.from({ length: 49 }, (_, j) => {
  const t = j * 0.05;
  return -Math.exp(-(((t - 0.34) / 0.155) ** 2)) + 0.36 * Math.exp(-(((t - 0.87) / 0.38) ** 2));
});

export function leadAt(xyz, point, { radius = 0.115, core = 0.024, peakUv = 42 } = {}) {
  if (
    point.length !== 3 ||
    !point.every(Number.isFinite) ||
    !(core > 0 && radius > 0 && peakUv > 0) ||
    xyz.length % 3
  )
    throw RangeError('Invalid recording geometry');
  const ids = [],
    weights = [];
  for (let j = 0; j < xyz.length; j += 3) {
    const d2 = (point[0] - xyz[j]) ** 2 + (point[1] - xyz[j + 1]) ** 2 + (point[2] - xyz[j + 2]) ** 2;
    if (d2 >= radius * radius) continue;
    ids.push(j / 3);
    weights.push(((peakUv * core * core) / (core * core + d2)) * (1 - d2 / (radius * radius)) ** 2);
  }
  return { ids, weights, point, core, radius, peakUv };
}

export function crossings(samples, threshold = -20, hold = 20) {
  const marks = [];
  for (let j = 1, next = 0; j < samples.length; j++) {
    if (j >= next && samples[j - 1] > threshold && samples[j] <= threshold) {
      marks.push(j);
      next = j + hold;
    }
  }
  return marks;
}
export function record(history, lead, durationUs, threshold) {
  const end = Math.floor(history.cursor / periodUs) * periodUs;
  const n = Math.floor(durationUs / periodUs),
    start = end - n * periodUs;
  const samples = new Float32Array(n);
  for (let i = 0; i < lead.ids.length; i++) {
    const weight = lead.weights[i];
    history.visit(lead.ids[i], start - kernel.length * periodUs, end, (t) => {
      // Fractional sample alignment preserves sub-bin pulse timing.
      const x = (t - start) / periodUs,
        k = Math.floor(x),
        frac = x - k;
      for (let j = Math.max(0, -k - 1); j < kernel.length && j + k < n; j++) {
        const v = weight * kernel[j];
        if (k + j >= 0) samples[k + j] += v * (1 - frac);
        if (k + j + 1 < n) samples[k + j + 1] += v * frac;
      }
    });
  }
  return { samples, start, end, marks: crossings(samples, threshold) };
}

export function recordingCSV(rows, validStart = 0, names = rows.map((_, i) => 'E' + (i + 1))) {
  const { start, samples } = rows[0];
  const data = ['time_us,' + rows.map((r, i) => names[i] + '_uV,' + names[i] + '_crossing').join(',')];
  const hits = rows.map((r) => new Set(r.marks));
  for (let j = 0; j < samples.length; j++) {
    const t = start + j * periodUs;
    if (t >= validStart)
      data.push([t, ...rows.flatMap((r, i) => [r.samples[j].toFixed(5), +hits[i].has(j)])].join(','));
  }
  return data.join('\n') + '\n';
}
