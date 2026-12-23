import { makeKernel, ONGOING_DEFAULTS } from './ongoing.js';

const DISPLAY_WINDOW_MS = 1000 * ONGOING_DEFAULTS.traceWindowS;
const negativeKernelPeak = -Math.min(...makeKernel(ONGOING_DEFAULTS.sampleRateHz, 56));

function spikeBandFilter(input, sampleRateHz) {
  // Zero-phase-ish display filter: forward + backward pass to reduce lag.
  const hpA = Math.exp(-2 * Math.PI * 300 / sampleRateHz);
  const lpA = Math.exp(-2 * Math.PI * 3000 / sampleRateHz);

  const pass = (src) => {
    const out = new Float32Array(src.length);
    let hpY = 0;
    let hpXPrev = src[0] || 0;
    let lpY = 0;
    for (let i = 0; i < src.length; i++) {
      const x = src[i];
      hpY = hpA * (hpY + x - hpXPrev);
      hpXPrev = x;
      lpY = lpY + (1 - lpA) * (hpY - lpY);
      out[i] = lpY;
    }
    return out;
  };

  const fwd = pass(input);
  const revIn = new Float32Array(fwd.length);
  for (let i = 0; i < fwd.length; i++) revIn[i] = fwd[fwd.length - 1 - i];
  const revOut = pass(revIn);
  const out = new Float32Array(revOut.length);
  for (let i = 0; i < revOut.length; i++) out[i] = revOut[revOut.length - 1 - i];
  return out;
}

function drawRaster({ raster, engine, electrodes, selected, playheadNorm }) {
  const rasterCtx = raster.getContext("2d"), config = engine.cfg;
  const w = raster.width, h = raster.height;
  rasterCtx.clearRect(0, 0, w, h);
  rasterCtx.fillStyle = "#0f0f14"; rasterCtx.fillRect(0, 0, w, h);
  const t0 = engine.state.tMs - DISPLAY_WINDOW_MS;
  const visible = engine.state.detectedSpikes.filter((s) => s.electrodeIndex === selected && (s.tMs + (s.alignMs ?? 0)) >= t0);

  rasterCtx.strokeStyle = "rgba(255,255,255,0.08)";
  rasterCtx.beginPath();
  for (let i = 0; i <= 4; i++) { const y = (h * i) / 4; rasterCtx.moveTo(0, y); rasterCtx.lineTo(w, y); }
  rasterCtx.stroke();

  rasterCtx.strokeStyle = "rgba(255,255,255,0.10)";
  rasterCtx.setLineDash([4, 4]);
  rasterCtx.beginPath();
  for (let i = 0; i <= 4; i++) {
    const x = (i / 4) * w;
    rasterCtx.moveTo(x, 0);
    rasterCtx.lineTo(x, h);
  }
  rasterCtx.stroke();
  rasterCtx.setLineDash([]);

  // Stable rows: all neurons in-range for selected electrode, strongest expected signal at top.
  const e = electrodes[selected];
  const allNeurons = engine.state.neurons;
  const ampScale = engine.state.neuronAmpScale;
  const withGain = [];
  for (let i = 0; i < allNeurons.length; i++) {
    const n = allNeurons[i];
    const r = Math.hypot(n.pos[0] - e.x, n.pos[1] - e.y, n.pos[2] - e.z);
    const gain = (config.baseUv * ampScale[i]) / (r + config.r0Um);
    const peak = gain * (1 + Math.max(0,Math.min(1,(gain-.35)/.95))*config.closeDipBoost);
    if (peak * negativeKernelPeak >= config.rasterPeakUv) withGain.push({ id: i, gain });
  }
  withGain.sort((a, b) => b.gain - a.gain);
  const ids = withGain.map((x) => x.id);
  const rowIndex = new Map(ids.map((id, i) => [id, i]));
  const nRows = Math.max(1, ids.length);

  rasterCtx.fillStyle = "#a9bcff";
  for (const s of visible) {
    const row = rowIndex.get(s.idx);
    if (row == null) continue;
    const x = (((s.tMs + (s.alignMs ?? 0)) - t0) / DISPLAY_WINDOW_MS) * w;
    const y = ((row + 0.5) / nRows) * h;
    rasterCtx.fillRect(x, y, 2, 2);
  }

  rasterCtx.fillStyle = "rgba(255,255,255,0.78)";
  rasterCtx.font = "14px ui-monospace, monospace";
  rasterCtx.fillText(`E${selected + 1} · ${ids.length} visible units`, 10, 14);

  if (playheadNorm != null) {
    const px = playheadNorm * w;
    rasterCtx.strokeStyle = "rgba(255,226,130,0.95)";
    rasterCtx.lineWidth = 1;
    rasterCtx.beginPath();
    rasterCtx.moveTo(px, 0);
    rasterCtx.lineTo(px, h);
    rasterCtx.stroke();

    const dtMs = (playheadNorm - 1) * DISPLAY_WINDOW_MS;
    rasterCtx.fillStyle = "rgba(255,226,130,0.95)";
    rasterCtx.fillText(`${dtMs.toFixed(0)} ms`, Math.min(w - 56, px + 6), h - 8);
  }
}

function drawTracePanels({ traces, engine, selected, playheadNorm, settings }) {
  const traceCtx = traces.getContext("2d"), config = engine.cfg;
  const w = traces.width, h = traces.height;
  traceCtx.clearRect(0, 0, w, h);
  traceCtx.fillStyle = "#0f0f14";
  traceCtx.fillRect(0, 0, w, h);

  const tracesByEl = engine.state.tracesByElectrode;
  const n = Math.max(1, Math.min(tracesByEl.length, 6));
  const rowH = h / n;
  const { thrUv, gainScale, useSpikeBand } = settings;

  for (let i = 0; i < n; i++) {
    const y0 = i * rowH;
    const yc = y0 + rowH * 0.5;

    traceCtx.strokeStyle = "rgba(255,255,255,0.08)";
    traceCtx.beginPath();
    traceCtx.moveTo(0, yc);
    traceCtx.lineTo(w, yc);
    traceCtx.stroke();

    traceCtx.strokeStyle = "rgba(255,255,255,0.10)";
    traceCtx.setLineDash([4, 4]);
    traceCtx.beginPath();
    for (let gx = 0; gx <= 4; gx++) {
      const x = (gx / 4) * w;
      traceCtx.moveTo(x, y0);
      traceCtx.lineTo(x, y0 + rowH);
    }
    traceCtx.stroke();
    traceCtx.setLineDash([]);

    traceCtx.fillStyle = i === selected ? "#ffd6d6" : "rgba(255,255,255,0.72)";
    traceCtx.font = "14px ui-monospace, monospace";
    traceCtx.fillText(`E${i + 1}`, 8, y0 + 14);

    const raw = tracesByEl[i];
    if (!raw) continue;
    const t = useSpikeBand ? spikeBandFilter(raw, config.sampleRateHz) : raw;
    const scale = 0.33 * gainScale;
    const yThr = yc - thrUv * scale;

    traceCtx.setLineDash([5, 5]);
    traceCtx.strokeStyle = "rgba(255,120,120,0.60)";
    traceCtx.beginPath();
    traceCtx.moveTo(0, yThr);
    traceCtx.lineTo(w, yThr);
    traceCtx.stroke();
    traceCtx.setLineDash([]);

    traceCtx.strokeStyle = i === selected ? "#ff7f7f" : "#8fb3ff";
    traceCtx.lineWidth = 1.2;
    traceCtx.beginPath();
    let prev = t[0];
    for (let j = 0; j < t.length; j++) {
      const x = (j / (t.length - 1)) * w;
      const y = yc - t[j] * scale;
      if (j === 0) traceCtx.moveTo(x, y);
      else traceCtx.lineTo(x, y);

      if (j > 0 && prev > thrUv && t[j] <= thrUv) {
        traceCtx.fillStyle = "rgba(255,170,120,0.95)";
        traceCtx.fillRect(x - 1, y0 + 2, 2, 6);
      }
      prev = t[j];
    }
    traceCtx.stroke();

    if (i < n - 1) {
      traceCtx.strokeStyle = "rgba(255,255,255,0.06)";
      traceCtx.beginPath();
      traceCtx.moveTo(0, y0 + rowH);
      traceCtx.lineTo(w, y0 + rowH);
      traceCtx.stroke();
    }
  }

  if (playheadNorm != null) {
    const px = playheadNorm * w;
    traceCtx.strokeStyle = "rgba(255,226,130,0.95)";
    traceCtx.lineWidth = 1;
    traceCtx.beginPath();
    traceCtx.moveTo(px, 0);
    traceCtx.lineTo(px, h);
    traceCtx.stroke();
  }
}

export function drawOngoing(options) {
  drawRaster(options);
  drawTracePanels(options);
  const { engine: { state }, selected } = options;
  const buffer = state.tracesByElectrode[selected] ?? [];
  let sum = 0;
  for (const v of buffer) sum += v * v;
  return {
    time: (state.tMs / 1000).toFixed(1) + ' s',
    rms: (buffer.length ? Math.sqrt(sum / buffer.length) : 0).toFixed(2) + ' µV',
    units: new Set(state.detectedSpikes.filter(s => s.electrodeIndex === selected).map(s => s.idx)).size
  };
}
