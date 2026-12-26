import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { cellColor, voltageColor } from './Anatomy.jsx';
import { siteLabel } from './presentation.mjs';
export function TracePlot({ times = [], series = [], unit = 'mV', label = 'Membrane voltage', frame, onSeek }) {
  const w = 680,
    h = 222,
    l = 79,
    r = 28,
    t = 20,
    b = 36;
  const first = times[0] ?? 0,
    last = times.at(-1) ?? 1;
  const x = (v) => l + ((w - l - r) * (v - first)) / (last - first || 1);
  const { min, max, paths } = useMemo(() => {
    let lo = Infinity,
      hi = -Infinity;
    for (const s of series)
      for (const v of s.values)
        if (Number.isFinite(v)) {
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
    if (!Number.isFinite(lo)) {
      lo = 0;
      hi = 1;
    }
    const pad = Math.max((hi - lo) * 0.12, 0.1),
      min = lo - pad,
      max = hi + pad;
    const paths = series.map((s) =>
      Array.from(
        s.values,
        (v, i) => (i ? 'L' : 'M') + x(times[i]).toFixed(2) + ',' + (t + ((h - t - b) * (max - v)) / (max - min)).toFixed(2)
      ).join(' ')
    );
    return { min, max, paths };
  }, [times, ...series.map((s) => s.values), series.length]);
  const y = (v) => t + ((h - t - b) * (max - v)) / (max - min);
  const interactive = onSeek && Number.isInteger(frame) && times.length > 0;
  const at = (e) => {
    if (!interactive) return;
    const svg = e.currentTarget,
      pt = svg.createSVGPoint(),
      matrix = svg.getScreenCTM();
    if (!matrix) return;
    pt.x = e.clientX;
    pt.y = e.clientY;
    const time = first + ((pt.matrixTransform(matrix.inverse()).x - l) / (w - l - r)) * (last - first);
    onSeek(times.reduce((best, ms, i) => (Math.abs(ms - time) < Math.abs(times[best] - time) ? i : best), 0));
  };
  const display = (v) =>
    !Number.isFinite(v)
      ? '—'
      : Math.abs(v) >= 10000 || (Math.abs(v) > 0 && Math.abs(v) < 0.001)
        ? v.toExponential(2)
        : v.toFixed(Math.abs(v) < 1 ? 4 : 2);
  return (
    <div class="ax-trace">
      <svg
        viewBox={'0 0 ' + w + ' ' + h}
        role="img"
        aria-label={label}
        onClick={at}
        data-interactive={interactive ? 'yes' : 'no'}
      >
        <title>{label}</title>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const v = min + (max - min) * f;
          return (
            <g key={f}>
              <line x1={l} x2={w - r} y1={y(v)} y2={y(v)} class="ax-gridline" />
              <text x={l - 9} y={y(v) + 4} text-anchor="end">
                {display(v)}
              </text>
            </g>
          );
        })}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const v = first + f * (last - first);
          return (
            <g key={f}>
              <line x1={x(v)} x2={x(v)} y1={t} y2={h - b} class="ax-gridline" />
              <text x={x(v)} y={h - 14} text-anchor="middle">
                {v.toFixed(1)}
              </text>
            </g>
          );
        })}
        <text x="8" y="13">
          {unit}
        </text>
        <text x={w - 6} y="13" text-anchor="end">
          ms
        </text>
        {min < 0 && max > 0 && <line x1={l} x2={w - r} y1={y(0)} y2={y(0)} class="ax-zero" />}
        {series.map((s, i) => (
          <path
            key={s.label}
            d={paths[i]}
            fill="none"
            stroke={s.color}
            stroke-width="2.1"
            stroke-dasharray={s.dashed ? '5 4' : null}
          />
        ))}
        {interactive && (
          <g>
            <line x1={x(times[frame])} x2={x(times[frame])} y1={t - 5} y2={h - b} stroke="currentColor" opacity=".7" />
            {series.map((s) => (
              <circle
                key={s.label}
                cx={x(times[frame])}
                cy={y(s.values[frame])}
                r="4"
                stroke="var(--paper)"
                fill={s.color}
              />
            ))}
          </g>
        )}
      </svg>
      <div class="ax-trace-legend">
        {series.map((s) => (
          <span key={s.label}>
            <i style={{ background: s.color }} />
            {s.label}
            {interactive && (
              <b>
                {display(s.values[frame])} {unit}
              </b>
            )}
          </span>
        ))}
      </div>
      {interactive && (
        <div class="ax-chart-time">
          <input
            type="range"
            aria-label={label + ' sample'}
            min="0"
            max={times.length - 1}
            step="1"
            value={frame}
            onInput={(e) => onSeek(+e.currentTarget.value)}
          />
          <output>{Number(times[frame].toFixed(6))} ms</output>
        </div>
      )}
    </div>
  );
}
export function NodalReplay({ result, pair, frame = 0 }) {
  const trace = pair?.assigned,
    extent = useMemo(() => {
      let lo = -90,
        hi = -70;
      for (const row of trace?.voltageMv ?? [])
        for (const v of row) {
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
      return { min: lo - 5, max: hi + 5 };
    }, [trace]);
  if (!trace) return null;
  const positions = trace.indices.map((i) => result.morphology.compartments[i].zUm / 1000),
    values = trace.voltageMv.map((row) => row[frame]),
    w = 800,
    h = 185,
    l = 50,
    r = 22,
    t = 20,
    b = 39;
  const x = (z) => l + ((w - l - r) * (z - positions[0])) / (positions.at(-1) - positions[0]),
    y = (v) => t + ((h - t - b) * (extent.max - v)) / (extent.max - extent.min),
    bipolar = result.morphology.somaIndex != null;
  return (
    <div class="ax-nodal-replay">
      <div class="ax-plot-header">
        <h3>
          {result.geometry.cells[pair.cell].id} · {bipolar ? 'saved soma, stem & nodal voltages' : 'saved nodal voltages'}
        </h3>
        <span>
          {trace.timeMs[frame].toFixed(3)} ms · assigned channel {result.geometry.channels[pair.channel].id}
        </span>
      </div>
      <svg
        viewBox={'0 0 ' + w + ' ' + h}
        role="img"
        aria-label={
          'Membrane voltage at every saved active site of ' +
          result.geometry.cells[pair.cell].id +
          ' at ' +
          trace.timeMs[frame].toFixed(3) +
          ' milliseconds'
        }
      >
        <text x="6" y="12">
          mV
        </text>
        {[0, 0.5, 1].map((f) => {
          const v = extent.min + (extent.max - extent.min) * f;
          return (
            <g>
              <line x1={l} x2={w - r} y1={y(v)} y2={y(v)} class="ax-gridline" />
              <text x={l - 9} y={y(v) + 4} text-anchor="end">
                {v.toFixed(0)}
              </text>
            </g>
          );
        })}
        <path
          d={values.map((v, i) => (i ? 'L' : 'M') + x(positions[i]) + ',' + y(v)).join(' ')}
          fill="none"
          stroke="#84918e"
          stroke-width="1"
        />
        {values.map((v, i) => (
          <circle cx={x(positions[i])} cy={y(v)} r="4" fill={voltageColor(v)} stroke="#415b62" stroke-width=".7">
            <title>
              {siteLabel(trace, i)}: {v.toFixed(6)} mV at z={positions[i].toFixed(6)} mm
            </title>
          </circle>
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const z = positions[0] + f * (positions.at(-1) - positions[0]);
          return (
            <text x={x(z)} y={h - 20} text-anchor="middle">
              {z.toFixed(2)}
            </text>
          );
        })}
        <text x={w - r} y={h - 3} text-anchor="end">
          z / mm · full modeled cable
        </text>
      </svg>
      <p class="ax-fine">
        Every plotted point is a stored membrane voltage at its named compartment; connecting lines are a visual guide.
        Replay advances through saved samples only. Waveforms and solver time steps are unchanged.
      </p>
      <details class="ax-inspection">
        <summary>Exact voltages at the displayed sample</summary>
        <div class="ax-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Site</th>
                <th>Compartment</th>
                <th>z / µm</th>
                <th>Time / ms</th>
                <th>Voltage / mV</th>
              </tr>
            </thead>
            <tbody>
              {values.map((v, i) => (
                <tr>
                  <td>{siteLabel(trace, i)}</td>
                  <td>{trace.indices[i]}</td>
                  <td>{(positions[i] * 1000).toPrecision(12)}</td>
                  <td>{trace.timeMs[frame]}</td>
                  <td>{v.toPrecision(12)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
export function Matrix({ result, channel, selected, onSelect, onChannel }) {
  const ref = useRef(null),
    [sort, setSort] = useState('identity'),
    [zoom, setZoom] = useState(1);
  const order = useMemo(
    () =>
      result.geometry.cells
        .map((_, i) => i)
        .sort((a, b) =>
          sort === 'recruitment'
            ? result.matrices.assigned.reduce((n, row) => n + (row[b] ? 1 : 0) - (row[a] ? 1 : 0), 0) || a - b
            : sort === 'position'
              ? result.geometry.cells[a].xUm - result.geometry.cells[b].xUm
              : a - b
        ),
    [result, sort]
  );
  const [available, setAvailable] = useState(720);
  useEffect(() => {
    const host = ref.current?.parentElement;
    if (!host) return;
    const fit = () => {
      if (host.clientWidth > 0) setAvailable(host.clientWidth);
    };
    const observer = new ResizeObserver(fit);
    observer.observe(host);
    fit();
    return () => observer.disconnect();
  }, []);
  const width = Math.max(available, result.settings.axonCount * 7 * zoom + 75),
    rowHeight = 37,
    height = 58 + result.settings.channelCount * rowHeight;
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    const c = canvas.getContext('2d');
    c.scale(ratio, ratio);
    c.fillStyle = '#202a2d';
    c.fillRect(0, 0, width, height);
    const left = 60,
      cw = (width - left - 15) / order.length;
    c.font = '11px sans-serif';
    c.textBaseline = 'middle';
    result.geometry.channels.forEach((ch, k) => {
      c.fillStyle = '#ddcfb2';
      c.fillText(ch.id, 14, 37 + k * rowHeight);
      order.forEach((i, col) => {
        c.fillStyle = cellColor(result, k, i);
        c.fillRect(left + col * cw, 22 + k * rowHeight, Math.max(1, cw - 1), 28);
        if (i === selected && k === channel) {
          c.strokeStyle = '#fff7e4';
          c.lineWidth = 2;
          c.strokeRect(left + col * cw, 22 + k * rowHeight, Math.max(1, cw - 1), 28);
        }
      });
    });
    c.fillStyle = '#c2d4d0';
    c.textAlign = 'center';
    if (cw >= 48) {
      order.forEach((i, col) => c.fillText(result.geometry.cells[i].id, left + (col + 0.5) * cw, 12));
    } else {
      const chosen = order.indexOf(selected);
      c.fillText(result.geometry.cells[selected].id, Math.min(width - 26, left + (chosen + 0.5) * cw), 12);
    }
    c.textAlign = 'left';
    c.fillText(result.geometry.channels[channel].id + ' / ' + result.geometry.cells[selected].id, left, height - 12);
    c.textAlign = 'right';
    c.fillText(order.length + ' outputs', width - 16, height - 12);
    const parent = canvas.parentElement,
      cellLeft = left + order.indexOf(selected) * cw;
    if (cellLeft < parent.scrollLeft || cellLeft + cw > parent.scrollLeft + parent.clientWidth)
      parent.scrollLeft = Math.max(0, cellLeft - (parent.clientWidth - cw) / 2);
  }, [result, order, width, height, channel, selected]);
  return (
    <>
      <div class="ax-matrix-tools">
        <label>
          Order
          <select aria-label="Matrix order" value={sort} onChange={(e) => setSort(e.currentTarget.value)}>
            <option value="identity">Cell identity</option>
            <option value="recruitment">Recruitment</option>
            <option value="position">Lateral position</option>
          </select>
        </label>
        <label>
          Zoom
          <select aria-label="Matrix zoom" value={zoom} onChange={(e) => setZoom(+e.currentTarget.value)}>
            <option value="1">1×</option>
            <option value="2">2×</option>
            <option value="4">4×</option>
          </select>
        </label>
        <span>Click a pair to inspect its matched traces.</span>
      </div>
      <div class="ax-matrix-scroll">
        <canvas
          ref={ref}
          role="img"
          aria-label="Channel-by-cell recruitment matrix, all cells displayed without downsampling"
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect(),
              x = e.clientX - box.left,
              y = e.clientY - box.top,
              k = Math.floor((y - 22) / rowHeight),
              col = Math.floor((x - 60) / ((width - 75) / order.length));
            if (k >= 0 && k < result.settings.channelCount && col >= 0 && col < order.length) {
              onChannel(k);
              onSelect(order[col]);
            }
          }}
        />
      </div>
      <div class="ax-matrix-legend">
        {[
          ['#6c8792', 'Silent in both'],
          ['#8bbda5', 'Lost with local block'],
          ['#d8a65d', 'Persists with local block'],
          ['#c881a7', 'Appears with local block'],
        ].map(([color, label]) => (
          <span key={label}>
            <i style={{ background: color }} />
            {label}
          </span>
        ))}
      </div>
      <p class="ax-fine">
        All {result.settings.axonCount} columns are calculated and rendered. No screening or population downsampling. This
        cohort has one fiber class and one fascicle. “Local block” removes active conductances in the designated initiation
        region; it is not a junction-block experiment.
      </p>
    </>
  );
}
export function Cascade({ rows }) {
  return (
    <div class="ax-cascade">
      {rows.map((row, i) => (
        <div class="ax-cascade-row" key={row.label}>
          <span class="ax-cascade-number">{String(i + 1).padStart(2, '0')}</span>
          <div>
            <strong>{row.label}</strong>
            <div class="ax-cascade-track">
              {row.count != null && row.denominator > 0 && (
                <i style={{ width: Math.min(100, (100 * row.count) / row.denominator) + '%' }} />
              )}
            </div>
            <small>{row.status}</small>
          </div>
          <b>
            {row.count == null ? '—' : row.count}
            <small>
              {row.count == null ? (/withheld/i.test(row.status) ? 'withheld' : 'not calculated') : ' / ' + row.denominator}
            </small>
          </b>
        </div>
      ))}
    </div>
  );
}
