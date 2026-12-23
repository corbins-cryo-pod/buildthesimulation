import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { drawOngoing } from '../lib/stimulation/ongoing-scope.js';
import { ongoingCsv } from '../lib/stimulation/ongoing.js';
import { contactKey } from '../lib/stimulation/contacts.js';
import { evokedCsv, evokedTrace } from '../lib/stimulation/recording.js';

export const DISPLAY_DEFAULTS = {
  paused: false, speed: 1, useSpikeBand: false, thrUv: -9, gainScale: 2,
  noiseUv: 1.2, burstSeedProb: .08, recruitRadiusUm: 180, modStrength: 1.3
};

export function RecordingControls({ settings, change }) {
  const slider = (key, label, min, max, step, unit = '') =>
    <label class="cs-field"><span>{label}<output>{settings[key]}{unit}</output></span>
      <input type="range" min={min} max={max} step={step} value={settings[key]}
        onInput={e => change(key, e.currentTarget.valueAsNumber)} /></label>;
  return <>
    <h3>Signal</h3>
    {slider('speed', 'Speed', .25, 2, .05, '×')}
    {slider('noiseUv', 'Noise drive', 0, 6, .1, ' µV')}
    <label class="cs-toggle"><input type="checkbox" checked={settings.useSpikeBand}
      onChange={e => change('useSpikeBand', e.currentTarget.checked)} />Spike-band filter</label>
    <label class="cs-field"><span>Trace reference line <small>µV</small></span>
      <input type="number" value={settings.thrUv} min="-120" max="-2"
        onChange={e => change('thrUv', Math.max(-120, Math.min(-2, Number(e.currentTarget.value))))} /></label>
    {slider('gainScale', 'Gain scale', .5, 8, .1, '×')}
    <h3>Network dynamics</h3>
    {slider('burstSeedProb', 'Burstiness', 0, .35, .01)}
    {slider('recruitRadiusUm', 'Recruitment radius', 80, 360, 10, ' µm')}
    {slider('modStrength', 'Global modulation', 0, 3, .05)}
    <p class="cs-note">The source events follow a separate seeded network. Recording contacts observe that activity without driving it.</p>
  </>;
}

export function OngoingSignals({ engine, electrodes, selected, viewer, settings, change, restart, download }) {
  const raster = useRef(), traces = useRef(), cursor = useRef(null);
  const [metrics, setMetrics] = useState({ time: '0.0 s', rms: '0 µV', units: 0 });
  const latest = useRef();
  latest.current = { settings, selected, electrodes };
  const point = event => {
    const rect = event.currentTarget.getBoundingClientRect();
    cursor.current = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
  };
  const pointer = { onPointerMove: point, onPointerDown: point, onPointerLeave: () => { cursor.current = null; } };
  useEffect(() => {
    let last = performance.now(), lastDraw = -Infinity, frame, accumulated = 0, paintedTime;
    function tick(now) {
      const { settings, selected, electrodes } = latest.current;
      const geometry = contactKey(electrodes);
      if (engine.geometry !== geometry) {
        engine.clearRecording();
        engine.geometry = geometry;
        lastDraw = -Infinity;
      }
      const { noiseUv, burstSeedProb, recruitRadiusUm, modStrength } = settings;
      Object.assign(engine.cfg, { noiseUv, burstSeedProb, recruitRadiusUm, modStrength });
      if (!settings.paused) {
        accumulated += Math.max(0, Math.min(50, now - last)) * settings.speed;
        while (accumulated >= 4) {
          engine.step(4, electrodes, selected);
          accumulated -= 4;
        }
      }
      last = now;
      if (now - lastDraw >= 65) {
        if (viewer.current && paintedTime !== engine.state.tMs) {
          viewer.current.setActivity(engine.state.neuronActivity);
          paintedTime = engine.state.tMs;
        }
        setMetrics(drawOngoing({ raster: raster.current, traces: traces.current, engine,
          electrodes, selected, settings, playheadNorm: cursor.current }));
        lastDraw = now;
      }
      frame = requestAnimationFrame(tick);
    }
    tick(last);
    return () => cancelAnimationFrame(frame);
  }, [engine]);
  const save = () => {
    if (engine.geometry !== contactKey(electrodes)) return;
    const csv = ongoingCsv(engine, electrodes);
    if (csv) download(csv, 'cortex-raw-traces.csv', 'text/csv');
  };
  return <section class="cs-ongoing" aria-label="Ongoing recordings">
    <div class="cs-record-toolbar">
      <button onClick={() => change('paused', !settings.paused)}>{settings.paused ? 'Resume' : 'Pause'}</button>
      <button onClick={restart}>Restart recording</button>
      <button onClick={save} disabled={!engine.state.recorded || engine.geometry !== contactKey(electrodes)}>Export raw CSV</button>
      <output>{metrics.time} · {electrodes[selected].id} · {metrics.rms} RMS · {metrics.units} units seen</output>
    </div>
    <div class="cs-plot-title"><h3>Spike raster</h3><span>Selected contact · expected peak ≥ 6 µV</span></div>
    <canvas {...pointer} ref={raster} width="980" height="150" aria-label="Visible synthetic source events by unit over two seconds" />
    <div class="cs-plot-title"><h3>Electrode traces</h3><span>2 s window · 8 kHz · {settings.useSpikeBand ? 'spike band' : 'raw'}</span></div>
    <canvas {...pointer} ref={traces} width="980" height={Math.max(220, electrodes.length * 120)} aria-label="Simulated voltage at each contact" />
    <details><summary>How to read the recordings</summary>
      <p>Teal flashes show synthetic source events. The raster marks events with a large enough isolated waveform at the selected contact. It cannot identify units in a noisy signal. The dashed line and crossing marks are visual guides.</p>
      <p>Each channel sums distance-weighted spike templates and correlated noise. Moving, adding or removing contacts clears the traces. The RMS includes the empty part of a new two-second window. Export saves only acquired samples, before display filtering and gain.</p>
      <p>The 1,600 point neurons omit membrane biophysics and electrode impedance. Their synthetic µV scale is illustrative. <a href="/simulations/cortex-slab/guide/">Recording guide</a></p>
    </details>
  </section>;
}

const precise = n => n === 0 ? '0' : Number(n.toPrecision(4)).toString();
export function EvokedSignals({ result, channel, select, time, seek, download, LinePlot }) {
  const [ref, setRef] = useState(-1), [after, setAfter] = useState(false);
  const { config, traces, summary } = result;
  const contacts = config.electrodes;
  const reference = ref === channel || ref >= contacts.length ? -1 : ref;
  const name = contacts[channel].id + (reference < 0 ? ' vs infinity' : ' − ' + contacts[reference].id);
  const signal = useMemo(() => {
    if (!traces.neuralUv) return null;
    const end = 1 + (config.pulses - 1) * 1000 / config.frequency +
      (config.phaseWidth * (1 + config.recoveryRatio) + config.gap) / 1000;
    // The first sample strictly after the pulse can still contain a partial drive step.
    const start = after ? traces.time.findIndex(t => t >= end + config.dt) : 0;
    const values = evokedTrace(traces, channel, reference).subarray(start);
    const clock = traces.time.subarray(start);
    let peak = 0, squares = 0;
    values.forEach((v, i) => {
      if (Math.abs(v) > Math.abs(values[peak])) peak = i;
      squares += v * v;
    });
    return { clock, values, peak, rms: Math.sqrt(squares / values.length) };
  }, [traces, channel, reference, after]);
  if (!signal) return <p class="cs-alert" role="status">No cell stayed within the voltage domain. No evoked trace is available for this run.</p>;
  const { clock, values, peak, rms } = signal;
  const index = time === null ? peak : Math.max(0, Math.min(clock.length - 1, Math.round((time - clock[0]) / (clock[1] - clock[0]))));
  return <section class="cs-evoked cs-plot" aria-label="Evoked neural recording">
    <div class="cs-plot-title"><h3>Evoked neural voltage</h3>
      <button onClick={() => download(evokedCsv(result, channel, reference), 'cortical-evoked.csv', 'text/csv')}>Export evoked CSV</button>
    </div>
    <div class="cs-record-toolbar">
      <label>Contact <select value={channel} onChange={e => { setRef(-1); select(+e.currentTarget.value); }}>
        {contacts.map((e, i) => <option value={i}>{e.id}</option>)}
      </select></label>
      <label>Reference <select value={reference} onChange={e => setRef(+e.currentTarget.value)}>
        <option value={-1}>Infinity</option>
        {contacts.map((e, i) => i !== channel && <option value={i}>{e.id}</option>)}
      </select></label>
      <label class="cs-toggle"><input type="checkbox" checked={after}
        onChange={e => { setAfter(e.currentTarget.checked); seek(null); }} />After last pulse</label>
      <button onClick={() => seek(clock[peak])}>Find peak</button>
    </div>
    <LinePlot time={clock} series={[{ label: name, color: '#348e9a', values }]} yLabel="Neural voltage · µV" marker={clock[index]} />
    <div class="cs-evoked-cursor">
      <input type="range" min="0" max={clock.length - 1} value={index} aria-label="Evoked recording sample"
        onInput={e => seek(clock[e.currentTarget.valueAsNumber])} />
      <output>{clock[index].toFixed(3)} ms · {precise(values[index])} µV</output>
    </div>
    <p class="cs-caption">Peak magnitude {precise(Math.abs(values[peak]))} µV · RMS {precise(rms)} µV · {summary.valid} contributing cells · {summary.invalid} excluded. CSV includes all contacts for the entire run{reference >= 0 ? ' and the selected difference' : ''}.</p>
    <p class="cs-caption">The same finite contacts project currents from the solved neurons. This includes neural responses during the pulse. Direct stimulus artifact, electrode polarization and amplifier noise are omitted. <a href="/simulations/cortex-slab/guide/">Recording methods</a></p>
  </section>;
}
