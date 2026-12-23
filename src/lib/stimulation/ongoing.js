export function createRng(seed = 1337) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeKernel(sampleRateHz, len = 48) {
  const k = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / sampleRateHz;
    // Extracellular-like AP: negative deflection then positive rebound.
    const neg = -Math.exp(-Math.pow((t - 0.00055) / 0.00023, 2));
    const pos = 0.62 * Math.exp(-Math.pow((t - 0.0011) / 0.00034, 2));
    k[i] = neg + pos;
  }
  return k;
}

// Instrument noise never advances the random stream that generates neurons
// and their source events. Stable contact identities also keep noise and
// waveform tails attached to the same channel when contacts are reordered.
function contactKey(contact) {
  if (typeof contact.id === 'string' || typeof contact.id === 'number')
    return `id:${typeof contact.id}:${contact.id}`;
  return `position:${JSON.stringify([contact.x, contact.y, contact.z])}`;
}

function noiseSeed(seed, key) {
  let hash = 2166136261;
  for (const char of `cortex-noise/1:${seed >>> 0}:${key}`) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function buildNeighborhood(neurons, radiusUm = 180, maxNeighbors = 20) {
  const cell = Math.max(40, radiusUm);
  const bins = new Map();
  const key = (ix, iy, iz) => `${ix}|${iy}|${iz}`;

  for (let i = 0; i < neurons.length; i++) {
    const p = neurons[i].pos;
    const ix = Math.floor(p[0] / cell), iy = Math.floor(p[1] / cell), iz = Math.floor(p[2] / cell);
    const k = key(ix, iy, iz);
    if (!bins.has(k)) bins.set(k, []);
    bins.get(k).push(i);
  }

  const r2 = radiusUm * radiusUm;
  const neigh = Array.from({ length: neurons.length }, () => []);

  for (let i = 0; i < neurons.length; i++) {
    const p = neurons[i].pos;
    const ix = Math.floor(p[0] / cell), iy = Math.floor(p[1] / cell), iz = Math.floor(p[2] / cell);
    const cands = [];

    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          const list = bins.get(key(ix + dx, iy + dy, iz + dz));
          if (!list) continue;
          for (const j of list) {
            if (j === i) continue;
            const q = neurons[j].pos;
            const ddx = p[0] - q[0], ddy = p[1] - q[1], ddz = p[2] - q[2];
            const d2 = ddx * ddx + ddy * ddy + ddz * ddz;
            if (d2 <= r2) cands.push({ j, d: Math.sqrt(d2) });
          }
        }
      }
    }

    cands.sort((a, b) => a.d - b.d);
    neigh[i] = cands.slice(0, maxNeighbors);
  }

  return neigh;
}

export function createEngine(cfg) {
  const rand = createRng(cfg.seed ?? 1337);
  const neurons = Array.from({ length: cfg.nNeurons }, (_, i) => {
    const x = cfg.bounds.min[0] + rand() * (cfg.bounds.max[0] - cfg.bounds.min[0]);
    const y = cfg.bounds.min[1] + rand() * (cfg.bounds.max[1] - cfg.bounds.min[1]);
    const zt = rand();
    const z = cfg.bounds.min[2] + zt * zt * (cfg.bounds.max[2] - cfg.bounds.min[2]);
    return { id: i, pos: [x, y, z], hz: 0.6 + rand() * 7.5 };
  });

  const traceN = Math.floor(cfg.traceWindowS * cfg.sampleRateHz);
  const kernel = makeKernel(cfg.sampleRateHz, 56);

  const negativeKernelPeak = -Math.min(...kernel);
  const neuronAmpScale = Float32Array.from({ length: neurons.length }, () => 0.75 + rand() * 0.6);
  const burstBoost = new Float32Array(neurons.length);
  let lastRecruitRadius = cfg.recruitRadiusUm ?? 180;
  let neighbors = buildNeighborhood(neurons, lastRecruitRadius, cfg.recruitMaxNeighbors ?? 20);

  const lastSpikeMs = new Float64Array(neurons.length).fill(-Infinity);
  let channels = new Map(), channelOrder = [];
  const state = {
    tMs: 0, recorded: 0,
    recentSpikes: [],
    detectedSpikes: [], // detected by selected electrode for raster display
    neuronActivity: new Float32Array(neurons.length),
    tracesByElectrode: [new Float32Array(traceN)],
    noiseByElectrode: [0],
    neurons,
    neuronAmpScale,
    networkMod: 0,
  };

  function recordingChannels(electrodes) {
    const occurrences = new Map(), next = new Map();
    const ordered = electrodes.map(electrode => {
      const identity = contactKey(electrode), occurrence = occurrences.get(identity) ?? 0;
      occurrences.set(identity, occurrence + 1);
      // Coincident anonymous contacts have no distinguishable identity. Give
      // repeated entries deterministic occurrence suffixes instead of sharing
      // one mutable noise generator. Explicit unique IDs are preferred.
      const key = JSON.stringify([identity, occurrence]);
      const channel = channels.get(key) ?? { key, noise: 0, pending: null,
        trace: new Float32Array(traceN), rand: createRng(noiseSeed(cfg.seed ?? 1337, key)) };
      next.set(key, channel);
      return channel;
    });
    channels = next; // Retain only current contacts; geometry edits cannot grow a cache forever.
    state.tracesByElectrode = ordered.map(channel => channel.trace);
    state.noiseByElectrode = ordered.map(channel => channel.noise);
    if (ordered.length !== channelOrder.length || ordered.some((channel, index) => channel.key !== channelOrder[index])) {
      const indexByKey = new Map(ordered.map((channel, index) => [channel.key, index]));
      state.detectedSpikes = state.detectedSpikes.filter(event => indexByKey.has(event.contactKey))
        .map(event => ({ ...event, electrodeIndex: indexByKey.get(event.contactKey) }));
      channelOrder = ordered.map(channel => channel.key);
    }
    return ordered;
  }

  function step(stepMs, electrodes, selectedIndex = 0) {
    if (!Number.isFinite(stepMs) || stepMs <= 0) return;
    const recording = recordingChannels(electrodes);

    const rr = cfg.recruitRadiusUm ?? 180;
    if (Math.abs(rr - lastRecruitRadius) > 1) {
      neighbors = buildNeighborhood(neurons, rr, cfg.recruitMaxNeighbors ?? 20);
      lastRecruitRadius = rr;
    }

    const dtS = stepMs / 1000;
    const newSpikes = [];
    const decay = Math.exp(-stepMs / 125);
    for (let i = 0; i < state.neuronActivity.length; i++) state.neuronActivity[i] *= decay;

    // Slow global up/down modulation (OU-like) for more natural nonstationary firing.
    const modTauS = cfg.modTauS ?? 1.7;
    const modSigma = cfg.modSigma ?? 0.26;
    state.networkMod += (-state.networkMod / modTauS) * dtS + (rand() - 0.5) * 2 * modSigma * Math.sqrt(dtS);

    // Local burst/recruitment state decays over tens of milliseconds.
    const burstTauMs = cfg.burstTauMs ?? 70;
    const burstDecay = Math.exp(-stepMs / burstTauMs);
    for (let i = 0; i < burstBoost.length; i++) burstBoost[i] *= burstDecay;

    const modStrength = cfg.modStrength ?? 0.9;

    for (let i = 0; i < neurons.length; i++) {
      const base = neurons[i].hz;
      const expo = modStrength * state.networkMod + burstBoost[i];
      const modFactor = Number.isFinite(expo) ? Math.exp(Math.min(4, expo)) : 1;
      const modRate = Math.max(0, base * modFactor);

      let p = 1 - Math.exp(-modRate * dtS);
      if (!Number.isFinite(p)) {
        // Desktop/browser safety fallback: retain baseline firing if modulation goes invalid.
        p = Math.min(0.25, Math.max(0, base * dtS));
      }

      if (state.tMs - lastSpikeMs[i] >= 2 && rand() < p) {
        const tMs = state.tMs + rand() * stepMs;
        lastSpikeMs[i] = tMs;
        newSpikes.push({ tMs, idx: i });

        // Sparse local burst seeding recruits nearby neurons briefly.
        if (rand() < Math.min(0.5, (cfg.burstSeedProb ?? 0.04))) {
          const baseBurst = cfg.burstSeedProb ?? 0.04;
          const amp = cfg.recruitAmp ?? (0.55 + 3.2 * baseBurst);
          const radius = cfg.recruitRadiusUm ?? 180;
          for (const nb of neighbors[i]) {
            const w = Math.exp(-nb.d / radius);
            burstBoost[nb.j] += amp * w;
          }
        }
      }
    }

    state.recentSpikes = state.recentSpikes.concat(newSpikes).filter((s) => s.tMs > state.tMs - 2000);

    const addSamp = Math.max(1, Math.floor((stepMs / 1000) * cfg.sampleRateHz));
    const tailN = kernel.length + 64;
    const blocks = recording.map(channel => {
      const block = new Float32Array(addSamp + tailN);
      if (channel.pending) block.set(channel.pending.subarray(0, block.length));
      return block;
    });
    const detected = [];

    for (const s of newSpikes) {
      state.neuronActivity[s.idx] = 1;
      const n = neurons[s.idx];
      const i0 = Math.floor(((s.tMs - state.tMs) / 1000) * cfg.sampleRateHz);

      for (let ei = 0; ei < electrodes.length; ei++) {
        const e = electrodes[ei];
        const r = Math.hypot(n.pos[0] - e.x, n.pos[1] - e.y, n.pos[2] - e.z);
        const gain = (cfg.baseUv * state.neuronAmpScale[s.idx]) / (r + cfg.r0Um);

        // The template's trough occurs 0.55 ms after its source event. Distance
        // changes amplitude only; there is no sensor transit delay in this
        // quasi-static recording illustration.
        const alignMs = 0.55;

        const peakGain = gain * (1 + Math.max(0, Math.min(1, (gain - 0.35) / 0.95)) * (cfg.closeDipBoost ?? 1.35));
        if (peakGain * negativeKernelPeak >= (cfg.rasterPeakUv ?? 6)) detected.push({ ...s, alignMs, electrodeIndex: ei, contactKey: recording[ei].key });

        const block = blocks[ei];
        const nearFrac = Math.max(0, Math.min(1, (gain - 0.35) / 0.95));
        const closeDipBoost = 1 + nearFrac * (cfg.closeDipBoost ?? 1.35);
        for (let k = 0; k < kernel.length; k++) {
          const j = i0 + k;
          if (j < 0 || j >= block.length) continue;

          // Slightly amplify negative trough for close/high-amplitude units.
          const kv = kernel[k] < 0 ? kernel[k] * closeDipBoost : kernel[k];
          block[j] += gain * kv;
        }
      }
    }

    state.detectedSpikes = state.detectedSpikes.concat(detected).filter((s) => s.tMs > state.tMs - 2000);

    for (let ei = 0; ei < electrodes.length; ei++) {
      const merged = new Float32Array(traceN);
      const channel = recording[ei], prev = channel.trace;
      channel.pending = blocks[ei].slice(addSamp);
      const block = blocks[ei].subarray(0, addSamp);

      // Add colored-ish background noise (AR(1)-like) so traces look electrode-like.
      let nz = channel.noise;
      const noiseUv = cfg.noiseUv ?? 3.8;
      for (let j = 0; j < block.length; j++) {
        nz = 0.94 * nz + (channel.rand() - 0.5) * noiseUv;
        block[j] += nz;
      }
      channel.noise = nz; state.noiseByElectrode[ei] = nz;

      const keep = traceN - block.length;
      if (keep > 0) merged.set(prev.subarray(prev.length - keep), 0);
      merged.set(block.subarray(Math.max(0, block.length - traceN)), Math.max(0, keep));
      channel.trace = merged; state.tracesByElectrode[ei] = merged;
    }

    state.recorded = Math.min(traceN, state.recorded + addSamp);
    state.tMs += stepMs;
  }

  function clearRecording() {
    channels.clear(); channelOrder = []; state.recorded = 0;
    state.tracesByElectrode = [];
    state.noiseByElectrode = [];
    state.detectedSpikes = [];
  }
  return { cfg, state, step, clearRecording };
}

export const ONGOING_DEFAULTS = {
  seed: 1337, bounds: { min: [-1000, -1000, 0], max: [1000, 1000, 1500] },
  nNeurons: 1600, sampleRateHz: 8000, traceWindowS: 2, baseUv: 1800,
  r0Um: 45, noiseUv: 1.2, rasterPeakUv: 6, burstSeedProb: .08,
  recruitRadiusUm: 180, modStrength: 1.3, closeDipBoost: 1.45
};

export function ongoingCsv(engine, electrodes) {
  const { state, cfg } = engine;
  const buffers = state.tracesByElectrode;
  if (!state.recorded || buffers.length !== electrodes.length) return '';
  const rows = ['time_s,' + electrodes.map(e => e.id + '_uV').join(',')];
  for (let i = buffers[0].length - state.recorded; i < buffers[0].length; i++) {
    const t = state.tMs / 1000 - (buffers[0].length - i) / cfg.sampleRateHz;
    rows.push([Math.max(0, t).toFixed(6), ...buffers.map(b => b[i].toFixed(6))].join(','));
  }
  return rows.join('\n') + '\n';
}
