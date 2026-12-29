import { events } from './stream.js';

// Consume a Vision Laboratory trial in its original ID space. Convert the
// existing spike times in ms to the shared µs clock. NaN remains "unmodeled"
// in graded planes. No voltage threshold is used to invent spike sources.
export function visionBlock(trial, startUs = 0) {
  const { n, spikes, frames, duration } = trial;
  const span = Math.round(duration * 1000);
  if (
    !Number.isSafeInteger(startUs) ||
    startUs < 0 ||
    !Number.isSafeInteger(span) ||
    span <= 0 ||
    !Number.isSafeInteger(n) ||
    n < 1 ||
    !spikes ||
    spikes.length !== n
  )
    throw RangeError('Invalid vision trial');
  const ordered = [];
  for (let i = 0; i < n; i++)
    for (const ms of spikes[i] || []) {
      const t = Math.round(ms * 1000);
      if (!Number.isFinite(t) || t < 0 || t > span) throw RangeError('Invalid retinal spike');
      // A trial stores both endpoints. The next window owns the right edge.
      if (t < span) ordered.push([t, i]);
    }
  ordered.sort((a, b) => a[0] - b[0]);
  const block = events(ordered.length);
  for (const [t, i] of ordered) block.emit(i, t + startUs);
  const signals = {};
  const strideUs = span / (frames - 1);
  for (const [key, plane] of Object.entries({
    voltage: trial.voltages,
    release: trial.release,
    light: trial.light,
    activity: trial.values,
  })) {
    if (!plane) continue;
    if (plane.length !== n * frames || !Number.isSafeInteger(strideUs) || strideUs < 1)
      throw RangeError('Unknown retinal sample grid');
    signals[key] = { channels: n, strideUs, values: plane.slice(0, -n) };
  }
  return block.finish(startUs, startUs + span, signals);
}

// For replay in the browser, send partial windows rather than retaining
// an entire trial in the display. A boundary event appears exactly once.
export function* visionBlocks(trial, startUs = 0, samplesPerBlock = 4) {
  if (!Number.isSafeInteger(samplesPerBlock) || samplesPerBlock < 1) throw RangeError('Invalid sample count');
  const b = visionBlock(trial, startUs);
  const width = (samplesPerBlock * (b.end - b.start)) / (trial.frames - 1);
  if (!Number.isSafeInteger(width) || width <= 0) throw RangeError('Unknown retinal sample grid');
  let j = 0;
  for (let start = b.start; start < b.end; start += width) {
    const end = Math.min(start + width, b.end);
    const k = j;
    while (j < b.times.length && b.times[j] < end) j++;
    const signals = {};
    for (const [key, { values, channels, strideUs }] of Object.entries(b.signals)) {
      const offset = ((start - b.start) / strideUs) * channels;
      signals[key] = {
        strideUs,
        channels,
        values: values.slice(offset, offset + ((end - start) / strideUs) * channels),
      };
    }
    yield {
      start,
      end,
      signals,
      ids: b.ids.slice(k, j),
      times: b.times.slice(k, j),
      tags: b.tags.slice(k, j),
    };
  }
}
