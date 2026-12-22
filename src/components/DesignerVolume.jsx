import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon } from './designer/Fields.jsx';
import { mountVolume } from '../lib/designer/volume-view.js';
import '../styles/designer-volume.css';

const controls = [
  ['iso', 'Iso', 'Axonometric view (1)'],
  ['top', 'Top', 'Look down on the mask (2)'],
  ['side', 'Edge', 'Look along the board (3)'],
  ['fit', 'Fit', 'Fit assembly at the current angle (F)'],
  ['out', '−', 'Zoom out (−)'],
  ['in', '+', 'Zoom in (+)'],
];

const anglePrecision = (cap) => (cap < 0.1 ? 1000 : cap < 10 ? 100 : 1);

export default function DesignerVolume({ doc, result, selection, options, onSelect, onPlan }) {
  const surface = useRef(null),
    overlay = useRef(null),
    viewer = useRef(null);
  const [error, fail] = useState(''),
    [notice, tell] = useState(''),
    [busy, setBusy] = useState('');
  const [planes, setPlanes] = useState(false),
    [dimensions, setDimensions] = useState(false);
  const [spread, setSpread] = useState(0),
    [axis, setAxis] = useState('');
  const [axisOfBend, bend] = useState(''),
    [angle, setAngle] = useState(180),
    [limit, setLimit] = useState(300);
  const flexibleView = doc.device.family === 'surface';
  const wrap = flexibleView ? axisOfBend : '';
  const [cut, setCut] = useState(50),
    [reverse, setReverse] = useState(false);
  useEffect(() => {
    try {
      viewer.current = mountVolume(surface.current, overlay.current, fail);
    } catch (e) {
      fail(e.message);
    }
    return () => {
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, []);
  useEffect(() => {
    if (!error) {
      try {
        viewer.current?.update({
          doc,
          result,
          selection,
          options,
          spread: wrap ? 0 : spread,
          axis: wrap ? '' : axis,
          cut,
          reverse,
          planes,
          dimensions,
          wrap,
          angle,
          onSelect,
        });
        if (wrap && viewer.current) {
          // Match the signed range's step so zero stays selectable when the
          // drawing is too thick to accommodate a full turn.
          const raw = viewer.current.angleLimit(),
            precision = anglePrecision(raw);
          const cap = Math.max(1, Math.floor(raw * precision)) / precision;
          const value = Math.sign(angle) * Math.min(cap, Math.round(Math.abs(angle) * precision) / precision);
          setLimit(cap);
          if (angle !== value) setAngle(value);
        }
      } catch (e) {
        fail(e.message);
      }
    } else {
      viewer.current?.dispose();
      viewer.current = null;
    }
  }, [
    doc,
    result,
    selection,
    options,
    spread,
    axis,
    cut,
    reverse,
    planes,
    dimensions,
    onSelect,
    error,
    wrap,
    angle,
  ]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => tell(''), 5000);
    return () => clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    tell('');
  }, [doc.presetId, axis, wrap, angle, spread, cut]);
  async function download(kind) {
    if (!viewer.current || busy) return;
    try {
      setBusy(kind);
      const blob = await viewer.current[kind]();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = (doc.name.replace(/[^a-z0-9_-]+/gi, '-').slice(0, 72) || 'interface') + '.' + kind;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 2000);
      if (kind === 'glb')
        tell('GLB contains the flat assembly in metres. Conflicts and unresolved lines are omitted.');
    } catch (e) {
      tell('Export failed. ' + e.message);
    } finally {
      setBusy('');
    }
  }
  return (
    <div class="nd-volume">
      {error ? (
        <div class="nd-v-fallback" role="alert">
          <strong>3D view unavailable</strong>
          <span>{error}</span>
          <button type="button" onClick={onPlan}>
            Return to plan
          </button>
        </div>
      ) : (
        <>
          <div class="nd-v-strip">
            <div class="nd-v-tools" role="group" aria-label="Camera">
              {controls.map(([id, text, hint]) => (
                <button
                  type="button"
                  key={id}
                  title={hint}
                  aria-label={text === '+' || text === '−' ? hint : text}
                  onClick={() => viewer.current?.action(id)}
                >
                  {text}
                </button>
              ))}
              <button
                type="button"
                disabled={selection.size !== 1}
                title="Select one site to center and enlarge it"
                onClick={() => {
                  if (viewer.current?.action('focus') === false)
                    tell('Show the selected site and its metal plane to focus it.');
                }}
              >
                Focus
              </button>
            </div>
            <div class="nd-v-tools" role="group" aria-label="3D annotations">
              <button
                type="button"
                aria-pressed={planes}
                title="Color by metal plane"
                onClick={() => setPlanes(!planes)}
              >
                <Icon name="layers" size={14} />
                Planes
              </button>
              <button
                type="button"
                aria-pressed={dimensions}
                title="Measure the envelope. Pick two sites for flat XY spacing."
                onClick={() => setDimensions(!dimensions)}
              >
                <Icon name="measure" size={14} />
                Size
              </button>
            </div>
            <div class="nd-v-tools" role="group" aria-label="3D downloads">
              <button
                type="button"
                disabled={!!busy}
                title="Capture this view as a PNG"
                onClick={() => download('png')}
              >
                PNG
              </button>
              <button
                type="button"
                disabled={!!busy || !result}
                title={
                  result
                    ? 'Download the flat assembly in metres (GLB). Conflicts and unresolved tracks are omitted.'
                    : 'Route the current design to export GLB'
                }
                onClick={() => download('glb')}
              >
                {busy === 'glb' ? '…' : 'GLB'}
              </button>
            </div>
          </div>
          <div class="nd-v-port">
            <canvas
              ref={surface}
              data-bts-preserve-backdrop=""
              tabIndex={0}
              aria-label="3D interface. Drag to orbit, right drag to pan, scroll to zoom. Click sites to select. Shift-click a second site to measure XY spacing."
            />
            <canvas ref={overlay} data-bts-preserve-backdrop="" aria-hidden="true" />
            {notice && (
              <div class="nd-v-notice" role="status">
                {notice}
              </div>
            )}
            {(!axis || wrap) && !selection.size && (
              <span class="nd-v-hint">
                {wrap
                  ? 'Geometry only · Masks and GLB stay flat'
                  : 'Drag to orbit · Right-drag to pan · Shift-click two sites to measure'}
              </span>
            )}
          </div>
          <div class="nd-v-strip nd-v-section">
            {wrap ? (
              <>
                <select
                  aria-label="Bend direction"
                  value={wrap}
                  onChange={(e) => bend(e.currentTarget.value)}
                >
                  <option value="X">Bend X</option>
                  <option value="Y">Bend Y</option>
                </select>
                <label
                  class="nd-v-arc"
                  title="Signed bend around the carrier mid-plane. The inner radius stays positive."
                >
                  <input
                    type="range"
                    aria-label="Bend angle in degrees"
                    min={-limit}
                    max={limit}
                    step={1 / anglePrecision(limit)}
                    value={angle}
                    onInput={(e) => setAngle(+e.currentTarget.value)}
                  />
                  <output>{angle}°</output>
                </label>
                <button type="button" title="Return to flat inspection" onClick={() => bend('')}>
                  Flatten
                </button>
              </>
            ) : (
              <>
                <label title="Separate stack layers for inspection. Physical dimensions and exports are unchanged.">
                  Explode
                  <input
                    type="range"
                    aria-label="Explode planes"
                    min="0"
                    max="100"
                    step="1"
                    value={spread}
                    onInput={(e) => setSpread(+e.currentTarget.value)}
                  />
                  <output>{spread}%</output>
                </label>
                <div class="nd-v-tools">
                  {flexibleView && (
                    <button
                      type="button"
                      title="Preview a cylindrical wrap. No strain calculation. The masks and GLB stay flat."
                      onClick={() => bend('X')}
                    >
                      Bend
                    </button>
                  )}
                  <select
                    aria-label="Section plane"
                    value={axis}
                    onChange={(e) => {
                      setAxis(e.currentTarget.value);
                      setCut(50);
                      setReverse(false);
                    }}
                  >
                    <option value="">No cut</option>
                    {['X', 'Y', 'Z'].map((k) => (
                      <option value={k}>Cut {k}</option>
                    ))}
                  </select>
                  {axis && (
                    <>
                      <input
                        type="range"
                        aria-label="Section position"
                        value={cut}
                        min="0"
                        max="100"
                        step=".1"
                        onInput={(e) => setCut(+e.currentTarget.value)}
                      />
                      <button
                        type="button"
                        aria-pressed={reverse}
                        title="Reverse the visible half"
                        onClick={() => setReverse(!reverse)}
                      >
                        Flip
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
