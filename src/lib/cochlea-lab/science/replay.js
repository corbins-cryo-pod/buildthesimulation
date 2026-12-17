import { lesionWeight } from './hearing.js';
import { FIBERS, bandOf, spikeMs, usesSound, usesCurrent, intact, synapses } from './trial.js';
import { CochleaPlace as P } from './place.js';

const allAlive = new Uint8Array(FIBERS).fill(1);
const clamp = (x, max) => Math.max(0, Math.min(max, x));
const bandAt = (a, p) => clamp(Math.floor(a.bands * p), a.bands - 1);
const soft = (x, r) => x / (Math.abs(x) + r);

export function trialProbe(r, index, condition) {
  if (!intact(condition) && !r.alive[index]) throw Error('The selected nerve fiber is absent in this ear.');
  return {
    index,
    contacts: r.contacts,
    durationMs: r.durationMs,
    cfg: r.cfg,
    pulses: usesCurrent(condition) ? r.pulses : [],
    synapticMs: synapses(r, index, condition),
  };
}

// Only projections of a finished trial live here. Seeking does not restart a
// model or sample new random numbers. Geometry changes do require a new trial.
export class Replay {
  constructor(result, condition) {
    this.result = result;
    this.condition = condition;
    this.acoustic = intact(condition) ? result.reference : result.acoustic;
    this.response = result.responses[condition];
    this.alive = intact(condition) ? allAlive : result.alive;
    this.muted = new Set(intact(condition) ? [] : result.cfg.muted);
    this.contactLevel = new Float32Array(16);
    this.lastTimes = new Float64Array(FIBERS).fill(-Infinity);
    this.positions = this.response.offsets.slice(0, -1);
    this.envelope = new Float32Array(this.acoustic.bands);
    this.timeMs = -1;
  }
  health(p, kind) {
    if (intact(this.condition)) return 1;
    if (kind === 'ihc' && this.muted.has(Math.floor(p * 3500))) return 0;
    const { cfg } = this.result;
    return 1 - (1 - cfg[kind]) * lesionWeight(P.freq(p), cfg);
  }
  lastSpike(i) {
    return this.timeMs - this.lastTimes[i];
  }
  move(timeMs, index) {
    const r = this.result,
      a = this.acoustic;
    const frame = (this.frame = clamp(Math.floor(timeMs * 4), a.frames - 1));
    const sound = usesSound(this.condition);
    const current = usesCurrent(this.condition);
    const j = (this.row = frame * a.bands);
    const b = (this.band = bandOf(index, a));
    const k = j + b;
    if (timeMs !== this.timeMs) {
      const { offsets, spikes } = this.response;
      const limit = Math.round(timeMs * 1000);
      for (let i = 0; i < FIBERS; i++) {
        let pos = this.positions[i];
        const start = offsets[i],
          end = offsets[i + 1];
        while (pos > start && spikes[pos - 1] >>> 1 > limit) pos--;
        while (pos < end && spikes[pos] >>> 1 <= limit) pos++;
        this.positions[i] = pos;
        this.lastTimes[i] = pos > start ? spikeMs(spikes[pos - 1]) : -Infinity;
      }
      this.contactLevel.fill(0);
      if (current)
        for (const pulse of r.pulses) {
          const age = timeMs - pulse.timeMs;
          if (age < 0) break;
          if (age < 3) this.contactLevel[pulse.contact] = (1 - age / 3) * Math.min(1, pulse.amp / 170);
        }
      this.envelope.fill(0);
      if (sound) {
        for (let l = 0; l < a.bands; l++) {
          let peak = 0;
          for (let t = frame; t >= Math.max(0, frame - 11); t--)
            peak = Math.max(peak, Math.abs(a.bm[t * a.bands + l]));
          this.envelope[l] = soft(peak, 10);
        }
      }
      this.timeMs = timeMs;
    }
    this.index = index;
    this.sound = sound;
    const connected = sound && !this.muted.has(Math.floor(index / 9));
    let sum = 0;
    if (connected) for (let n = b; n <= k; n += a.bands) sum += a.release[n] / 4000;
    this.releasePhase = sum % 1;
    this.releaseRate = connected ? a.release[k] : 0;
    this.release = Math.min(1, this.releaseRate / 180);
    this.calcium = connected ? a.calcium[k] : 0;
    this.open = connected ? a.bundle[k] : 0;
    this.receptor = connected ? a.receptor[k] : 0;
    const p = (Math.floor(index / 9) + 0.5) / 3500;
    this.ihc = this.health(p, 'ihc');
    this.ohc = this.health(p, 'ohc');
    this.bm = this.motion(p);
    this.shearVelocity = sound ? a.shearVelocity[k] : 0;
    this.bundle = soft(this.shearVelocity, 45);
    this.stapes = sound ? soft(a.stapesDisplacement[frame], 0.4) : 0;
    this.pressure = sound ? soft(Math.abs(r.samples[8 * frame + 3]), 0.014) : 0;
    return this;
  }
  releaseAt(p) {
    return this.sound && !this.muted.has(Math.floor(p * 3500))
      ? Math.min(1, this.acoustic.release[this.row + bandAt(this.acoustic, p)] / 180)
      : 0;
  }
  energy(p) {
    return this.envelope[bandAt(this.acoustic, p)];
  }
  motion(p) {
    return this.sound ? soft(this.acoustic.bm[this.row + bandAt(this.acoustic, p)], 15) : 0;
  }
}
