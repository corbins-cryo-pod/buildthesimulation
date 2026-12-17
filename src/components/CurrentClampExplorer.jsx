import { useEffect, useRef, useState } from 'preact/hooks';
import {
  SOMA_AREA_UM2,
  SPIKE_THRESHOLD_MV,
  SWEEP_PROTOCOL,
} from '../lib/cortex/current-clamp.js';

const fmt = (x, d = 2) => (Number.isFinite(x) ? Number(x).toFixed(d) : '');
const pA = (na) => Number((na * 1000).toFixed(6));

function Plot({ series, minX, maxX, minY, maxY, xLabel, yLabel, marks = [] }) {
  const W = 600, H = 230, L = 62, R = 18, T = 22, B = 42;
  const X = (x) => L + ((x - minX) / (maxX - minX)) * (W - L - R);
  const Y = (y) => H - B - ((y - minY) / (maxY - minY)) * (H - T - B);
  const ticks = [0, 0.5, 1].map((t) => [minX + t * (maxX - minX), minY + t * (maxY - minY)]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${yLabel} versus ${xLabel}`} style="width:100%;display:block">
      {marks.map((m, i) => (
        <rect key={i} x={X(m.from)} y={T} width={X(m.to) - X(m.from)} height={H - T - B} fill="currentColor" opacity=".06" />
      ))}
      {ticks.map(([tx, ty], t) => (
        <g key={t}>
          <path d={`M${L},${Y(ty)}H${W - R}`} stroke="currentColor" opacity=".14" />
          <text x={L - 8} y={Y(ty) + 4} text-anchor="end">{fmt(ty, maxY - minY > 100 ? 0 : 1)}</text>
          <text x={X(tx)} y={H - B + 20} text-anchor="middle">{fmt(tx, maxX - minX > 100 ? 0 : 2)}</text>
        </g>
      ))}
      <text x={L} y="13">{yLabel}</text>
      <text x={(W + L - R) / 2} y={H - 3} text-anchor="middle">{xLabel}</text>
      {series.map((s, j) => (
        <g key={j}>
          <path
            d={s.points.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(2)},${Y(y).toFixed(2)}`).join(' ')}
            style={{stroke:s.color || 'var(--bio-accent)'}} stroke-width="2.2" fill="none"
          />
          {s.dots && s.points.map(([x, y], i) => <circle key={i} cx={X(x)} cy={Y(y)} r="3" style={{fill:s.color || 'var(--bio-accent)'}} />)}
        </g>
      ))}
    </svg>
  );
}

export default function CurrentClampExplorer({ fit, areaUm2 = SOMA_AREA_UM2, specimenId = 571654895, kv2TauGuard = true, protocol }) {
  const [manualAmplitude, setAmplitude] = useState(100); // pA
  const [start, setStart] = useState(200);
  const [manualDuration, setDuration] = useState(600);
  const [linked, setLinked] = useState(false);
  const hasStep = protocol?.mode === 'intracellular-current'
    && Number.isFinite(protocol.injectionNa) && protocol.injectionNa >= -1 && protocol.injectionNa <= 2
    && protocol.durationMs >= 0.1 && protocol.durationMs <= 1000;
  const follow = hasStep && linked;
  const amplitude = follow ? protocol.injectionNa * 1000 : manualAmplitude;
  const duration = follow ? protocol.durationMs : manualDuration;
  const [trace, setTrace] = useState(null);
  const [sweep, setSweep] = useState(null);
  const [error, setError] = useState('');
  const [workerError, setWorkerError] = useState('');
  const worker = useRef(null);
  const request = useRef(0);

  useEffect(() => {
    const fail = () => setWorkerError('The clamp worker could not run. Reload to retry.');
    setSweep(null);
    setWorkerError('');
    try {
      const w = new Worker(new URL('../lib/cortex/current-clamp-worker.js', import.meta.url), { type: 'module' });
      worker.current = w;
      w.onerror = fail;
      w.onmessage = ({ data }) => {
        if (data.type === 'sweep') setSweep(data);
        else if (data.id === request.current) {
          setTrace(data.trace || null);
          setError(data.error || '');
        }
      };
      w.postMessage({ type: 'sweep', fit, areaUm2, kv2TauGuard });
      return () => { w.terminate(); worker.current = null; };
    } catch { fail(); }
  }, [fit, areaUm2, kv2TauGuard]);

  useEffect(() => {
    const id = ++request.current;
    setTrace(null);
    setError('');
    const timer = setTimeout(() => worker.current?.postMessage({
      type: 'trace', id, fit, areaUm2, kv2TauGuard,
      step: { injectionNa: amplitude / 1000, startMs: start, durationMs: duration, tailMs: 150 },
    }), 100);
    return () => clearTimeout(timer);
  }, [fit, areaUm2, kv2TauGuard, amplitude, start, duration]);

  const { iv = [], fi = [], skipped = [] } = sweep || {};
  const sweepDone = !!sweep;
  const totalMs = start + duration + 150;
  const ivSub = iv.filter((p) => !p.spiked).sort((a, b) => a.injectionNa - b.injectionNa);
  const fiSorted = [...fi].sort((a, b) => a.injectionNa - b.injectionNa);
  const ivVoltages = ivSub.map(p => p.steadyMv);
  const ivMin = ivSub.length ? Math.floor(Math.min(...ivVoltages) / 10) * 10 - 5 : -240;
  const ivMax = ivSub.length ? Math.ceil(Math.max(...ivVoltages) / 10) * 10 + 5 : -80;
  // Least-squares slope of the subthreshold IV points in mV/nA gives MΩ.
  const n = ivSub.length;
  const sx = ivSub.reduce((a, p) => a + p.injectionNa, 0);
  const sy = ivSub.reduce((a, p) => a + p.steadyMv, 0);
  const sxx = ivSub.reduce((a, p) => a + p.injectionNa ** 2, 0);
  const sxy = ivSub.reduce((a, p) => a + p.injectionNa * p.steadyMv, 0);
  const rinGohm = n > 1 ? (n * sxy - sx * sy) / (n * sxx - sx * sx) / 1000 : NaN;
  const vMin = trace ? Math.min(...trace.voltageMv) : -100;
  const vMax = trace ? Math.max(...trace.voltageMv) : 40;
  const pad = Math.max(5, (vMax - vMin) * 0.08);
  const maxRate = Math.max(10, ...fiSorted.map((p) => p.rateHz));

  const control = (label, value, set, min, max, step, unit) => (
    <label>{label}<output>{value} {unit}</output>
      <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onInput={(e) => set(Number(e.currentTarget.value))} />
    </label>
  );

  return (
    <div class="current-clamp">
      <style>{`.current-clamp{--bio-accent:#247b84;--bio-warm:#af6636;font-variant-numeric:tabular-nums}html[data-theme=dark] .current-clamp{--bio-accent:#8dcdd2;--bio-warm:#efb67e}.current-clamp .controls,.current-clamp .plots{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.current-clamp .controls{grid-template-columns:repeat(auto-fit,minmax(170px,1fr));padding:20px;border:1px solid var(--border);border-radius:0;background:var(--panel)}.current-clamp label{display:grid;gap:10px;font-size:.9rem}.current-clamp output{opacity:.7}.current-clamp input,.current-clamp select{width:100%;accent-color:var(--bio-accent)}.current-clamp select{background:var(--bg);color:var(--text);padding:8px;border:1px solid var(--border);border-radius:0}.current-clamp .plot{border:1px solid var(--border);border-radius:0;padding:16px;margin-top:16px;background:var(--panel);min-width:0}.current-clamp h2{font-family:var(--font-heading);font-size:28px;font-weight:400;margin:0 0 12px}.current-clamp svg text{font:13px var(--font-body);fill:var(--text);opacity:.7}.current-clamp .legend{display:flex;gap:18px;font-size:.9rem}.current-clamp table{width:100%;border-collapse:collapse;font-size:14px}.current-clamp td,.current-clamp th{padding:9px 12px;text-align:left;border-bottom:1px solid var(--border)}.current-clamp th{font-weight:400;font-style:italic;background:var(--panelStrong)}.current-clamp code{display:block;padding:12px;overflow:auto}.current-clamp .metrics{overflow:auto}.current-clamp .note{opacity:.7;font-size:.85rem;margin-top:8px}@media(max-width:700px){.current-clamp .plots{grid-template-columns:1fr}}`}</style>
      {hasStep && <div class="cx-phys-link">
        <button type="button" aria-pressed={follow} onClick={() => setLinked(!follow)}>
          {follow ? 'Use manual step' : 'Match Cortex pulse'}
        </button>
        <span>{pA(protocol.injectionNa)} pA for {protocol.durationMs} ms · {follow ? 'Following Cortex amplitude and duration' : 'The clamp keeps its own baseline'}</span>
      </div>}
      <div class="controls">
        {follow ? <label>Step amplitude<output>{pA(protocol.injectionNa)} pA</output></label>
          : control('Step amplitude', amplitude, setAmplitude, -100, 300, 5, 'pA')}
        {control('Step start', start, setStart, 50, 400, 10, 'ms')}
        {follow ? <label>Step duration<output>{duration} ms</output></label>
          : control('Step duration', duration, setDuration, 100, 1000, 20, 'ms')}
        <label>Model<output>{specimenId} soma · {areaUm2.toFixed(1)} µm² · 34 °C · dt {0.025} ms</output></label>
      </div>
      {(workerError || error) && <p role="alert">{workerError || error}</p>}
      {!!skipped.length && <p role="status">Sweep points outside the supported voltage range were omitted ({skipped.join(', ')} pA).</p>}
      <div class="plots">
        <section class="plot">
          <h2>Somatic voltage</h2>
          {!trace && !error && !workerError && <p role="status">Calculating the voltage trace…</p>}
          {trace && (
            <Plot
              series={[{ points: Array.from(trace.timeMs, (t, i) => [t, trace.voltageMv[i]]) }]}
              minX={0} maxX={totalMs} minY={vMin - pad} maxY={vMax + pad}
              xLabel="Time (ms)" yLabel="Voltage (mV)"
              marks={[{ from: start, to: start + duration }]}
            />
          )}
          <div class="note">The shaded band marks the step. A spike crosses {SPIKE_THRESHOLD_MV} mV upward, with a 2 ms refractory period.</div>
        </section>
        <section class="plot">
          <h2>Step response</h2>
          <table>
            <tbody>
              <tr><th>Resting potential</th><td>{trace ? fmt(trace.restMv, 2) + ' mV' : '—'}</td></tr>
              {duration >= 50 && <tr><th>Step-end mean (last 50 ms)</th><td>{trace ? fmt(trace.stepEndMeanMv, 2) + ' mV' : '—'}</td></tr>}
              <tr><th>Spikes during step</th><td>{trace ? trace.spikeCount : '—'}</td></tr>
              <tr><th>Rate during step</th><td>{trace ? fmt(trace.countRateHz, 1) + ' Hz' : '—'}</td></tr>
              <tr><th>First-spike latency</th><td>{trace?.latencyMs != null ? `${fmt(trace.latencyMs, 1)} ms` : '—'}</td></tr>
              <tr><th>Input resistance (IV slope)</th><td>{sweepDone ? fmt(rinGohm, 2) || '—' : '…'} GΩ</td></tr>
            </tbody>
          </table>
          <code>{'C dV/dt = Iinj − gleak(V − Eleak) − Σ gion(V − Eion)'}</code>
        </section>
        <section class="plot">
          <h2>Steady-state IV</h2>
          <Plot
            series={[{ points: ivSub.map((p) => [pA(p.injectionNa), p.steadyMv]), dots: true }]}
            minX={-100} maxX={10} minY={ivMin} maxY={ivMax}
            xLabel="Injected current (pA)" yLabel="Voltage (mV)"
          />
          <div class="note">Mean of last 50 ms of a {SWEEP_PROTOCOL.durationMs} ms step · depolarizing points that spike omitted</div>
        </section>
        <section class="plot">
          <h2>f-I curve</h2>
          <Plot
            series={[{ points: fiSorted.map((p) => [pA(p.injectionNa), p.rateHz]), dots: true, color: 'var(--bio-warm)' }]}
            minX={0} maxX={300} minY={0} maxY={maxRate}
            xLabel="Injected current (pA)" yLabel="Rate (Hz)"
          />
          <div class="note">Spike count in a {SWEEP_PROTOCOL.durationMs} ms window{specimenId === 571654895 && ' · rate falls above ~160 pA during depolarization block'}{sweepDone || workerError ? '' : ' · sweep computing'}</div>
        </section>
      </div>
    </div>
  );
}
