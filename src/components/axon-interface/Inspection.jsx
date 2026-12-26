import { useMemo, useState, useEffect, useRef } from 'preact/hooks';
import { isBipolar, siteLabel } from './presentation.mjs';
import { voltageColor } from './Anatomy.jsx';

const number = (v, d = 3) => (Number.isFinite(v) ? v.toLocaleString('en-US', { maximumFractionDigits: d }) : '—');

export function resultSummary(run) {
  const { settings: s, metrics: m, auditValid: valid } = run;
  const bipolar = isBipolar(s);
  return {
    id: 'axon',
    settings: s,
    title: bipolar ? 'Bipolar replacement' : 'Motor-fiber benchmark',
    metrics: [
      { label: 'Resolved cells', value: String(s.axonCount) },
      { label: 'Isolated pairs', value: String(s.channelCount) },
      { label: 'Exclusive outputs', value: valid ? String(m.engineeredExclusiveCount) : 'Withheld' },
      { label: 'With local evidence', value: valid ? String(m.engineeredCausalExclusiveCount) : 'Withheld' },
    ],
    note: [
      'Seed ' + s.seed + ' · ' + number(s.amplitudeUa, 6) + ' µA · ' + number(s.phaseWidthMs, 6) + ' ms per phase.',
      valid ? 'Matched controls passed.' : 'Control failure. Only raw diagnostics are available.',
      bipolar
        ? 'Complete resection leaves zero continuous original identities. New projections are assumed.'
        : 'Straight cables only. Original host continuity is outside this model.',
    ].join(' '),
  };
}

// One row per exact retained sample. Silenced conditions intentionally have
// fewer retained sites than the assigned trajectory. No site is interpolated.
export function pairVoltagesCSV(run, pair) {
  const { geometry: g, settings: s, morphology: m } = run;
  const times = pair.assigned.timeMs;
  const columns = [];
  for (const key of ['assigned', 'localSilenced', 'somaSilenced', 'wholeSilenced']) {
    const trace = pair[key];
    if (!trace) continue;
    if (trace.timeMs.length !== times.length || trace.timeMs.some((t, i) => times[i] !== t))
      throw Error('The interventions have different sample grids. Use the complete JSON to inspect their stored times.');
    trace.indices.forEach((site, i) => {
      const values = trace.voltageMv[i];
      if (values.length !== times.length || values.some((v) => !Number.isFinite(v)))
        throw Error('Incomplete voltage series. Inspect the complete JSON.');
      columns.push({ name: key + '_site' + site + '_z' + m.compartments[site].zUm + 'um_mV', values });
    });
  }
  const ids = [run.modelVersion, s.seed, g.channels[pair.channel].id, g.cells[pair.cell].id, String(run.auditValid)];
  const lines = [
    ['model_version', 'seed', 'channel', 'output', 'audit_valid', 'time_ms', ...columns.map((c) => c.name)].join(','),
  ];
  times.forEach((t, i) => lines.push([...ids, t, ...columns.map((c) => c.values[i])].join(',')));
  return lines.join('\r\n') + '\r\n';
}

// The inset is the prescribed waveform. Recorded drive uses solver-step averages.
export function DrivePreview({ settings: s, plan }) {
  if (!s) return null;
  const width = s.phaseWidthMs,
    gap = s.phaseGapMs,
    duration = width * 2 + gap;
  const x = (v) => 47 + (180 * v) / duration,
    a = x(0),
    b = x(width),
    c = x(width + gap),
    d = x(duration);
  const y = s.amplitudeUa > 0 ? 23 : 0;
  return (
    <div class="ax-pulse">
      <div>
        <span>Phase current</span>
        <b>{s.amplitudeUa === 0 ? '0' : '±' + number(s.amplitudeUa, 6)} µA</b>
      </div>
      <svg
        viewBox="0 0 274 93"
        role="img"
        aria-label={
          'Biphasic current, cathodic first. Start ' +
          s.stimulusStartMs +
          ' ms, ' +
          width +
          ' ms per phase, ' +
          gap +
          ' ms gap.'
        }
      >
        {[15, 38, 61].map((v) => (
          <line key={v} x1="7" x2="267" y1={v} y2={v} class="ax-gridline" />
        ))}
        {[a, b, c, d].map((v) => (
          <line x1={v} x2={v} y1="6" y2="71" class="ax-zero" />
        ))}
        <rect x={a} y="38" width={b - a} height={y} fill="var(--ax-cool)" opacity=".25" />
        <rect x={c} y={38 - y} width={d - c} height={y} fill="var(--ax-warm)" opacity=".25" />
        <path
          d={'M7 38 H' + a + ' V' + (38 + y) + ' H' + b + ' V38 H' + c + ' V' + (38 - y) + ' H' + d + ' V38 H267'}
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
        />
        <text x={a} y="85" text-anchor="middle">
          {number(s.stimulusStartMs, 5)} ms
        </text>
        <text x={d} y="85" text-anchor="middle">
          {number(s.stimulusStartMs + duration, 5)} ms
        </text>
        <text x="8" y="12">
          +
        </text>
        <text x="8" y="73">
          −
        </text>
      </svg>
      <div>
        <span>Charge per phase</span>
        <b>{number(s.amplitudeUa * width, 6)} nC</b>
      </div>
      {plan && (
        <details class="ax-workload">
          <summary>{number(plan.cableSolves)} cable solves</summary>
          <dl>
            <dt>Compartment steps</dt>
            <dd>{number(plan.compartmentSteps)}</dd>
            <dt>Samples per trace</dt>
            <dd>{number(plan.samplesPerTrace)}</dd>
            <dt>Peak values budgeted</dt>
            <dd>{number(plan.savedValues)}</dd>
          </dl>
          <p class="ax-fine">
            A single matched experiment, including the shared reference traces. Field assembly adds work. Each study repeats
            these checks for its own settings.
          </p>
        </details>
      )}
    </div>
  );
}

// For B3 the reference is the axis of the driven well, not the sidewall patch.
// For the straight benchmark it is the projected source center.
export function PairLocator({ geometry, channel, selected, onSelect, onChannel, result }) {
  const ch = geometry.channels[channel],
    cell = geometry.cells[selected];
  const target = geometry.cells.find((c) => c.id === ch.targetCellId);
  const x = target?.xUm ?? ch.source[0],
    y = target?.yUm ?? ch.source[1];
  const distances = useMemo(
    () =>
      geometry.cells
        .map((c) => ({
          index: c.index,
          id: c.id,
          distance: Math.hypot(c.xUm - cell.xUm, c.yUm - cell.yUm),
        }))
        .sort((a, b) => a.distance - b.distance || a.index - b.index),
    [geometry, cell]
  );
  const nearest = distances.find((c) => c.index !== selected);
  const row = result?.metrics.channels[channel];
  const coupling = result?.field.couplingMvPerUa[channel];
  const other =
    target && coupling
      ? geometry.cells
          .filter((c) => c.index !== target.index)
          .reduce((best, c) => (coupling[c.index] > coupling[best.index] ? c : best))
      : null;
  const alternatives = row?.members.filter((i) => i !== selected);
  const choose = (n) => onSelect((selected + n + geometry.cells.length) % geometry.cells.length);
  return (
    <div class="ax-pair-locator">
      <div class="ax-pair-controls">
        <label>
          Drive
          <select aria-label="Inspect channel" value={channel} onChange={(e) => onChannel(+e.currentTarget.value)}>
            {geometry.channels.map((c) => (
              <option key={c.id} value={c.index}>
                {c.id}
                {c.wellId ? ' · ' + c.wellId : ''}
              </option>
            ))}
          </select>
        </label>
        <div class="ax-pair-step">
          <button onClick={() => choose(-1)} aria-label="Previous fiber">
            ‹
          </button>
          <select aria-label="Inspect fiber" value={selected} onChange={(e) => onSelect(+e.currentTarget.value)}>
            {geometry.cells.map((c) => (
              <option key={c.id} value={c.index}>
                {c.id}
              </option>
            ))}
          </select>
          <button onClick={() => choose(1)} aria-label="Next fiber">
            ›
          </button>
        </div>
        {target && (
          <button disabled={target.index === selected} onClick={() => onSelect(target.index)}>
            Driven well
          </button>
        )}
        <button
          onClick={() => onSelect(nearest.index)}
          title={'Inspect ' + nearest.id + ' · ' + number(nearest.distance) + ' µm'}
        >
          Nearest neighbor
        </button>
        {other && (
          <button
            disabled={other.index === selected}
            onClick={() => onSelect(other.index)}
            title="Maximum potential range over the non-target cables for this isolated channel"
          >
            Largest off-target range
          </button>
        )}
        {alternatives?.length > 0 && (
          <button onClick={() => onSelect(alternatives.find((i) => i > selected) ?? alternatives[0])}>Next recruited</button>
        )}
      </div>
      <div class="ax-pair-facts">
        <span>
          {target ? (target === cell ? 'Driven well' : 'Off-target well') : 'Projected source'} ·{' '}
          {number(Math.hypot(cell.xUm - x, cell.yUm - y), 2)} µm {target ? 'from driven axis' : 'to cell axis'}
        </span>
        <span>
          x {number(cell.xUm, 2)} · y {number(cell.yUm, 2)} µm
        </span>
        {coupling && <span>Potential range · {number(coupling[selected], 6)} mV/µA</span>}
        {result && (
          <span>
            {result.auditValid ? '' : 'Raw · '}
            {result.metrics.classes[channel][selected]}
          </span>
        )}
      </div>
    </div>
  );
}

// Rows retain active-site identity and order. Each column is one saved sample.
// The display uses exactly the same transfer colors as the animated geometry.
function VoltageRaster({ trace, frame, site, onSite, onSeek }) {
  const canvas = useRef(null),
    n = trace.timeMs.length,
    rows = trace.indices.length;
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    trace.voltageMv.forEach((values, j) =>
      values.forEach((value, i) => {
        ctx.fillStyle = voltageColor(value);
        ctx.fillRect(i, j, 1, 1);
      })
    );
  }, [trace]);
  const locate = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const at = (f, total) => Math.max(0, Math.min(total - 1, Math.floor(f * total)));
    onSite(at((e.clientY - box.top) / box.height, rows));
    onSeek(at((e.clientX - box.left) / box.width, n));
  };
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round((n - 1) * f));
  return (
    <div class="ax-raster-panel">
      <div class="ax-raster-labels" aria-hidden="true">
        <span>{siteLabel(trace, 0)}</span>
        <span>{siteLabel(trace, rows - 1)}</span>
      </div>
      <div
        class="ax-raster"
        style={{ height: Math.max(128, rows * 8) + 'px' }}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse' && e.button === 0) e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse' && e.buttons === 1) locate(e);
        }}
        onClick={locate}
      >
        <canvas
          ref={canvas}
          width={n}
          height={rows}
          role="img"
          aria-label={
            rows + ' active sites across ' + n + ' stored samples. Select the site and time with the controls above.'
          }
        />
        <i class="ax-raster-site" style={{ top: (site / rows) * 100 + '%', height: 100 / rows + '%' }} />
        <i class="ax-raster-frame" style={{ left: ((frame + 0.5) / n) * 100 + '%' }} />
      </div>
      <div class="ax-raster-axis">
        {ticks.map((i) => (
          <span key={i}>{number(trace.timeMs[i], 4)}</span>
        ))}
        <span>ms</span>
      </div>
    </div>
  );
}

export function EventInspector({ pair, result, frame, onSeek }) {
  const trace = pair.assigned;
  const mid = trace.indices.indexOf(
    result.morphology.somaIndex ?? result.morphology.nodeIndices[Math.floor(result.morphology.nodeIndices.length / 2)]
  );
  const [picked, setPicked] = useState(null);
  const site = picked != null && picked >= 0 && picked < trace.indices.length ? picked : Math.max(0, mid);
  const index = trace.indices[site];
  const label = (i) => siteLabel(trace, i) + ' · ' + number(result.morphology.compartments[trace.indices[i]].zUm, 3) + ' µm';
  const events = trace.events.filter((e) => e.compartmentIndex === index);
  const nearest = (t) => trace.timeMs.reduce((best, v, i, a) => (Math.abs(t - v) < Math.abs(t - a[best]) ? i : best), 0);
  const peak = trace.voltageMv[site].reduce((best, v, i, a) => (v > a[best] ? i : best), 0);
  const first = trace.events.reduce(
    (earliest, event) => (!earliest || event.timeMs < earliest.timeMs ? event : earliest),
    null
  );
  return (
    <article class="ax-event-inspector">
      <div class="ax-plot-header">
        <h3>Voltage along the fiber</h3>
        <span>
          {result.geometry.channels[pair.channel].id} · {result.geometry.cells[pair.cell].id} · assigned drive
        </span>
      </div>
      <div class="ax-response-tools">
        <select aria-label="Replay site" value={site} onChange={(e) => setPicked(+e.currentTarget.value)}>
          {trace.indices.map((id, i) => (
            <option key={id} value={i}>
              {label(i)}
            </option>
          ))}
        </select>
        <output>{number(trace.voltageMv[site][frame], 5)} mV</output>
        <button onClick={() => onSeek(peak)}>Site peak</button>
        <button
          disabled={!first}
          onClick={() => {
            setPicked(trace.indices.indexOf(first.compartmentIndex));
            onSeek(nearest(first.timeMs));
          }}
        >
          First crossing
        </button>
      </div>
      <VoltageRaster {...{ trace, frame, site, onSeek }} onSite={setPicked} />
      <p class="ax-fine">
        Select a point to synchronize the anatomy and voltage traces. Rows follow active sites in axial order, equally spaced
        for inspection. Columns follow saved samples. A crossing moves the cursor to the nearest saved sample.
      </p>
      <div class="ax-response-tools">
        <span>Upward crossings at this site</span>
        {events.length ? (
          events.map((e) => (
            <button key={e.timeMs} onClick={() => onSeek(nearest(e.timeMs))}>
              {number(e.timeMs, 6)} ms
            </button>
          ))
        ) : (
          <span>None recorded</span>
        )}
      </div>
    </article>
  );
}

export function InterventionTable({ pair, controls, names, traceMode, onTrace }) {
  const b3 = !!pair.assigned.armPropagation;
  const output = (q) =>
    q.recruited ? (
      <>
        <b>Ordered</b>
        <small>{q.times.map((t) => number(t, 5)).join(' · ')} ms</small>
        <small>{q.segmentVelocityMps.map((v) => number(v, 3)).join(' · ')} m/s</small>
      </>
    ) : (
      <span>No qualifying triplet</span>
    );
  return (
    <div class="ax-intervention-table">
      <h3>What changed under silencing?</h3>
      <p class="ax-fine">
        Choose a row to inspect its propagation trace. Each ordered triplet lists the three threshold times and both segment
        velocities. {b3 ? 'Only the central arm enters the recruitment matrix.' : ''}
      </p>
      <div class="ax-table-scroll">
        <table>
          <thead>
            <tr>
              <th>Matched trial</th>
              <th>Crossings at all sites</th>
              {b3 && <th>Peripheral arm</th>}
              <th>{b3 ? 'Central arm' : 'Output'}</th>
            </tr>
          </thead>
          <tbody>
            {controls.map((key) => {
              const tr = pair[key];
              return (
                <tr key={key} data-current={traceMode === key ? 'yes' : 'no'}>
                  <td>
                    <button aria-pressed={traceMode === key} onClick={() => onTrace(key)}>
                      {names[key]}
                    </button>
                  </td>
                  <td>{tr.events.length}</td>
                  {b3 && <td>{output(tr.armPropagation.peripheral)}</td>}
                  <td>{output(tr.propagation)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ChannelOverlap({ result, channel, onChannel, onSelect }) {
  const { metrics: m, geometry: g } = result;
  if (!result.auditValid || !m.jaccard) return null;
  return (
    <div class="ax-overlap">
      <h3>How distinct are the channel responses?</h3>
      <p class="ax-fine">
        Each pair is driven alone. The overlap between two responses is the fraction of their combined outputs shared by
        both. An empty union has no ratio.
      </p>
      <div class="ax-table-scroll">
        <table>
          <thead>
            <tr>
              <th>Channel</th>
              <th>Recruited</th>
              <th>Shared with {g.channels[channel].id}</th>
              <th>Overlap</th>
              <th>Inspect</th>
            </tr>
          </thead>
          <tbody>
            {m.channels.map((row, k) => {
              const shared = row.members.filter((i) => result.matrices.assigned[channel][i]);
              const j = m.jaccard[channel][k],
                first = shared[0] ?? row.members[0];
              return (
                <tr key={k}>
                  <td>
                    <button aria-pressed={channel === k} onClick={() => onChannel(k)}>
                      {g.channels[k].id}
                    </button>
                  </td>
                  <td>{row.count}</td>
                  <td>{shared.length}</td>
                  <td>{j == null ? 'Undefined' : number(100 * j, 1) + '%'}</td>
                  <td>
                    {first == null ? (
                      '—'
                    ) : (
                      <button
                        onClick={() => {
                          onChannel(k);
                          onSelect(first);
                        }}
                      >
                        {g.cells[first].id}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p class="ax-fine">
        {m.matrixRank} independent matrix {m.matrixRank === 1 ? 'row' : 'rows'} by linear rank ·{' '}
        {number(m.uniformSingleChannelInformationBits, 4)} bits of pattern entropy for uniformly sampled, isolated inputs.
        Both describe this deterministic matrix. Simultaneous commands and noise remain outside the model.
      </p>
    </div>
  );
}

export function RunDifferences({ pinned, current }) {
  const keys = [...new Set([...Object.keys(pinned.settings), ...Object.keys(current.settings)])].filter(
    (k) => pinned.settings[k] !== current.settings[k]
  );
  const same =
    pinned.modelVersion === current.modelVersion &&
    pinned.geometry.cells.length === current.geometry.cells.length &&
    pinned.settings.seed === current.settings.seed &&
    current.geometry.cells.every(
      (c, i) =>
        c.id === pinned.geometry.cells[i].id &&
        c.xUm === pinned.geometry.cells[i].xUm &&
        c.yUm === pinned.geometry.cells[i].yUm
    );
  return (
    <div class="ax-differences">
      <p class="ax-callout-small">
        {same
          ? 'Same model, seed and cell positions. Check the parameter differences before attributing a change to one variable.'
          : 'These runs differ in model, seed or cell positions. Matching labels identify row numbers only. Treat the plots as separate cases.'}
      </p>
      {keys.length > 0 ? (
        <details class="ax-inspection">
          <summary>
            {keys.length} changed {keys.length === 1 ? 'setting' : 'settings'}
          </summary>
          <div class="ax-table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Parameter key</th>
                  <th>Pinned</th>
                  <th>Current</th>
                </tr>
              </thead>
              <tbody>
                {keys.map((k) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <td>{String(pinned.settings[k] ?? '—')}</td>
                    <td>{String(current.settings[k] ?? '—')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ) : (
        <p class="ax-fine">Every normalized setting matches.</p>
      )}
    </div>
  );
}
