import {useEffect, useMemo, useRef, useState} from 'preact/hooks';
import {voltageRgb} from '../../lib/biohybrid/colors.js';
import {fmt} from './Instrumentation.jsx';
import {relayPath, pathCSV} from './pathway.js';

const clamp = (x, max) => Math.min(max, Math.max(0, x));
const fraction = [0, .25, .5, .75, 1];
// Use the same voltage palette as both anatomical views. A lookup table
// limits the color error to one eighth mV on the rendered surface only.
const palette = Array.from({length: 521}, (_, i) => voltageRgb(i / 4 - 90).map(v => Math.round(255 * v)));

function CableMap({result, rows, frame, selected, onPick, label, labels}) {
  const canvas = useRef(null);
  const width = result.timeMs.length;
  const height = rows.length;
  const row = rows.indexOf(selected);
  useEffect(() => {
    const ctx = canvas.current.getContext('2d');
    const pixels = ctx.createImageData(width, height);
    const stride = result.geometry.nodes.length;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const mv = result.voltageMv[x * stride + rows[y]];
        const color = palette[clamp(Math.round((mv + 90) * 4), 520)];
        const p = (y * width + x) * 4;
        pixels.data[p] = color[0];
        pixels.data[p + 1] = color[1];
        pixels.data[p + 2] = color[2];
        pixels.data[p + 3] = 255;
      }
    }
    ctx.putImageData(pixels, 0, 0);
  }, [result, rows]);
  const inspect = e => {
    const r = e.currentTarget.getBoundingClientRect();
    const column = clamp(Math.floor((e.clientX - r.left) / r.width * width), width - 1);
    const i = clamp(Math.floor((e.clientY - r.top) / r.height * height), height - 1);
    onPick(rows[i], result.timeMs[column]);
  };
  const step = e => {
    const dx = e.shiftKey ? 10 : 1;
    const keys = {ArrowLeft: [-dx, 0], ArrowRight: [dx, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], Home: [-width, 0], End: [width, 0]};
    if (!Object.hasOwn(keys, e.key)) return;
    e.preventDefault();
    const [x, y] = keys[e.key];
    onPick(rows[row<0 ? 0 : clamp(row + y, height - 1)], result.timeMs[clamp(frame + x, width - 1)]);
  };
  return <div class="bw-map-row">
    <div class="bw-map-labels">{labels.map(s => <span key={s}>{s}</span>)}</div>
    <div class="bw-map-image">
      <canvas width={width} height={height} ref={canvas} tabIndex="0" role="img"
        aria-label={label + '. Time runs from left to right. Select a point or use the arrow keys to inspect time and compartment.'}
        onPointerDown={e => {e.currentTarget.setPointerCapture(e.pointerId); inspect(e);}}
        onPointerMove={e => {if (e.currentTarget.hasPointerCapture(e.pointerId) && e.buttons) inspect(e);}}
        onKeyDown={step} />
      <i class="bw-map-cursor" style={{left: ((frame + .5) / width * 100) + '%'}} />
      {row >= 0 && <i class="bw-map-marker" style={{top: ((row + .5) / height * 100) + '%'}} />}
    </div>
  </div>;
}

export default function Pathway({result, frame, selected, onPick, download}) {
  const [junction, setJunction] = useState('');
  const path = useMemo(() => relayPath(result, junction), [result, junction]);
  const {contact, graft, host, pre, post, landmarks} = path;
  const time = result.timeMs[frame];
  const value = selected == null ? null : result.voltageMv[frame * result.geometry.nodes.length + selected];
  const byRole = role => result.geometry.neurons.filter(n => n.role === role);
  const choose = (from, to) => {
    const next = result.geometry.synapses.find(s => s.preNeuronId === from && s.postNeuronId === to);
    setJunction(next.id);
    onPick(next.postIndex, time);
  };
  return <section class="bw-path" id="bridge-pathway" aria-labelledby="bw-path-title">
    <header>
      <h3 id="bw-path-title">Follow one connection</h3>
      <div class="bw-select-pair">
        <select aria-label="Graft in voltage map" value={graft.id} onChange={e => choose(e.currentTarget.value, host.id)}>
          {byRole('graft').map(n => <option key={n.id} value={n.id}>{n.label}</option>)}
        </select>
        <span aria-hidden="true">→</span>
        <select aria-label="Host in voltage map" value={host.id} onChange={e => choose(graft.id, e.currentTarget.value)}>
          {byRole('host').map(n => <option key={n.id} value={n.id}>{n.label}</option>)}
        </select>
      </div>
    </header>
    <div class="bw-landmarks" role="group" aria-label="First events in the selected pathway">
      {landmarks.map(({name, type, times, index}) => {
        const first = times[0];
        return <button key={name} disabled={!times.length} onClick={() => onPick(index, first)}
            class={time + result.settings.sampleDtMs / 2 >= first ? 'bw-reached' : ''}
            title={times.length ? type + ' · ' + times.map(t => fmt(t, 4) + ' ms').join(', ') : 'No event in this run'}>
          <span>{name}</span>
          <strong>{times.length ? fmt(first, 3) : '—'}{times.length > 0 && <small> ms</small>}</strong>
        </button>;
      })}
    </div>
    <div class="bw-map-grid">
      <CableMap {...{result, frame, selected, onPick}} rows={pre}
        label="Graft voltage from soma to presynaptic branch" labels={['Graft soma','Branch end']} />
      <CableMap {...{result, frame, selected, onPick}} rows={post}
        label="Host voltage from postsynaptic dendrite to soma" labels={['Dendrite','Host soma']} />
      <div class="bw-map-axis"><span>Time / ms</span><div>{fraction.map(f => <span key={f}>{fmt(f * result.settings.durationMs, 2)}</span>)}</div></div>
    </div>
    <div class="bw-map-summary">
      <span>{contact.weightUs > 0 ? fmt(contact.weightUs, 5) + ' µS junction' : 'Junction off'} · {landmarks[3].times.length} applied events</span>
      <span>{fmt(time, 3)} ms{(pre.includes(selected) || post.includes(selected)) && ' · #' + selected + ' · ' + fmt(value, 2) + ' mV'}</span>
      <button onClick={() => download(pathCSV(result, path), 'text/csv', 'biohybrid-' + contact.id + '-voltages.csv')}>Path CSV</button>
    </div>
    <p>Select an event above to see its first occurrence at the nearest saved frame. Drag through the map to inspect a compartment. Each row is one membrane compartment, colored by voltage on the anatomy scale.</p>
    <details>
      <summary>Read the timing and inspect all events</summary>
      <p>Spike times interpolate upward 0 mV crossings. The tract tip lies before the final branch. A junction time marks conductance applied to this host from the selected graft. Other grafts and the stimulus field can also drive this host. Test dependence with the <a href="#controlled-experiments">matched controls</a>.</p>
      <p>The two strips show {pre.length} graft and {post.length} host compartments in cable order. Their heights do not encode distance. Exported values retain the saved replay precision. Recording samples are {fmt(result.settings.sampleDtMs, 5)} ms apart.</p>
      <dl>{landmarks.map(l => <div key={l.name}><dt>{l.name}</dt><dd>{l.times.length ? l.times.map((t, i) => <button key={i} onClick={() => onPick(l.index, t)}>{fmt(t, 4)} ms</button>) : 'No event'}</dd></div>)}</dl>
    </details>
  </section>;
}
