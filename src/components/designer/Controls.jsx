import { useMemo, useRef, useEffect, useState } from 'preact/hooks';
import {
  MAX_CONTACTS,
  METALS,
  SUBSTRATES,
  SIDES,
  contactArea,
  snap,
  normalizeRouting,
  layoutBounds,
} from '../../lib/designer/model.js';
import {
  DEVICE_CHOICES,
  DEVICE_LIMITS,
  isComb,
  isVertical,
  normalizeDevice,
} from '../../lib/designer/device.js';
import { LAYOUTS, patternFields, patternSize } from '../../lib/designer/patterns.js';
import { repeatSettings, reticle } from '../../lib/designer/masks.js';
import { NumberField, Choice, Toggle, Icon, GUIDE, fmt, orders, arrangements } from './Fields.jsx';

const styles = [
  ['straight', 'Direct segments'],
  ['manhattan', 'Right angles'],
  ['rounded', 'Rounded bends'],
  ['serpentine', 'Serpentine relief'],
];
const shapes = [
  ['circle', 'Disc'],
  ['ring', 'Annulus'],
  ['square', 'Square'],
  ['rectangle', 'Rectangle'],
  ['ellipse', 'Ellipse'],
];
const optical = [
  ['none', 'None'],
  ['led', 'MicroLED array'],
  ['window', 'Light windows'],
  ['waveguide', 'Waveguides + outlets'],
];
const fluid = [
  ['none', 'None'],
  ['parallel', 'Parallel channels'],
  ['comb', 'Comb manifold'],
  ['serpentine', 'Serpentine channel'],
];
const gels = [
  ['none', 'None'],
  ['PEG', 'PEG'],
  ['GelMA', 'GelMA'],
  ['Alginate', 'Alginate'],
  ['Conductive', 'Conductive gel'],
];
const notes = {
  Polyimide: 'Check the complete film stack and the transition from the flexible lead to the connector.',
  'Parylene-C': 'Review edge sealing and adhesion at each opening and cut edge.',
  PDMS: 'Review strain transfer from the soft carrier into rigid pads and traces.',
  Silicone: 'Check stretch allowance along the leads and at cable exits.',
  TPU: 'Compare a solid backing with ribbon relief around the conductors.',
  SEBS: 'Inspect rigid islands and the interconnects between them.',
  LCP: 'Allow space for the laminated bond and openings at the connector.',
  Glass: 'Check optical access, chip edges and backing thickness in section.',
  Silicon: 'Inspect the transition from each shank to the common base.',
  Hydrogel: 'Allow for changes in dimensions on hydration. The preview uses the entered thickness.',
};
const tip = (hash, title) => (
  <a class="nd-text-link" href={GUIDE + '#' + hash}>
    {title} →
  </a>
);
function Fields({ children }) {
  return <div class="nd-fields">{children}</div>;
}
function Caption({ children }) {
  return <p class="nd-note">{children}</p>;
}
function Section({ title, children }) {
  return (
    <div class="nd-section">
      <h3>{title}</h3>
      {children}
    </div>
  );
}

function ShapeEditor({ value: v, update, contact = false }) {
  const rot = contact ? 'rotation' : 'contactRotation';
  return (
    <>
      <Choice
        label={contact ? 'Selected shape' : 'Contact shape'}
        options={shapes}
        value={v.shape}
        onChange={(s) => update('shape', s)}
      />
      <Fields>
        <NumberField
          label={['circle', 'ring'].includes(v.shape) ? 'Diameter' : 'Width'}
          min={1}
          max={10000}
          value={v.w}
          onChange={(n) => update('w', n)}
        />
        {['rectangle', 'ellipse'].includes(v.shape) && (
          <NumberField label="Height" min={1} max={10000} value={v.h} onChange={(n) => update('h', n)} />
        )}
        {v.shape === 'ring' && (
          <NumberField
            label="Inner Ø"
            min={0}
            max={v.w - 0.5}
            step={0.5}
            value={v.inner}
            onChange={(n) => update('inner', n)}
          />
        )}
        {['square', 'rectangle', 'ellipse'].includes(v.shape) && (
          <NumberField
            label="Site angle"
            min={-360}
            max={360}
            unit="°"
            value={v[rot]}
            onChange={(n) => update(rot, n)}
          />
        )}
      </Fields>
    </>
  );
}

function deviceField(d, patch) {
  return (k, label) => {
    const [min, max, integer] = DEVICE_LIMITS[k];
    const unit = k === 'wavelength' ? 'nm' : integer ? '' : 'µm';
    return (
      <NumberField
        key={k}
        label={label}
        min={min}
        max={max}
        step={min < 1 && min > 0 ? (min === 0.01 ? 0.05 : 0.5) : 1}
        value={d[k]}
        unit={unit}
        integer={!!integer}
        onChange={(v) => patch({ [k]: v })}
      />
    );
  };
}
function ArrayPanel({ doc, draft: p, live, setLive, patternEdit, generate, setTool, setMode, patchDevice }) {
  const count = useMemo(() => patternSize(p), [p]);
  const d = doc.device,
    df = deviceField(d, patchDevice);
  const field = (key, label, min = -1e6, max = 1e6, unit = 'µm') => (
    <NumberField
      label={label}
      min={min}
      max={max}
      unit={unit}
      value={p[key]}
      onChange={(v) => patternEdit(key, v)}
    />
  );
  return (
    <>
      <div class="nd-title">
        <h2>Array</h2>
        <Toggle
          label="Live update"
          value={live}
          onChange={(checked) => (checked ? generate(false) : setLive(false))}
          disabled={count > MAX_CONTACTS}
          title="Replace all sites as pattern fields change"
        />
      </div>
      {d.family === 'penetrating' && (
        <Choice
          label="Architecture"
          value={d.architecture}
          onChange={(v) => patchDevice({ architecture: v })}
          options={[
            ['comb', 'Flat shanks'],
            ['needles', 'Vertical needles'],
          ]}
        />
      )}
      <Choice
        label="Array pattern"
        options={LAYOUTS}
        value={p.layout}
        onChange={(v) => patternEdit('layout', v)}
      />
      <Fields>
        {patternFields(p.layout).map(({ key, ...spec }) => (
          <NumberField
            key={key}
            {...spec}
            integer={!spec.unit}
            value={p[key]}
            onChange={(v) => patternEdit(key, v)}
          />
        ))}
      </Fields>
      <ShapeEditor value={p} update={patternEdit} />
      <details class="nd-more">
        <summary>Origin & rotation</summary>
        <Fields>
          {field('x', 'Center X')}
          {field('y', 'Center Y')}
          {field('rotation', 'Array angle', -360, 360, '°')}
        </Fields>
      </details>
      {d.family === 'penetrating' && (
        <Section title={isComb(d) ? 'Shank profile' : 'Needle profile'}>
          <Fields>
            {df('length', 'Length')}
            {df('tipLength', 'Taper length')}
            {df('shankWidth', isComb(d) ? 'Blade width' : 'Base Ø')}
            {isComb(d) && df('baseY', 'Base Y')}
          </Fields>
          {isComb(d) && (
            <details class="nd-more">
              <summary>Carrier placement</summary>
              <Fields>
                {df('shankCount', 'Shank count')}
                {df('shankPitch', 'Blade pitch')}
                {df('shankX', 'Carrier X')}
              </Fields>
              <Caption>Regenerating unrotated shank columns also fits this carrier to the pattern.</Caption>
            </details>
          )}
        </Section>
      )}
      <div class="nd-generate">
        <div class="nd-count">
          <span>{fmt(count, 0)} sites</span> / {fmt(MAX_CONTACTS, 0)} max
        </div>
        <div class="nd-pair">
          <button
            class="nd-primary"
            onClick={() => generate(false)}
            disabled={count > MAX_CONTACTS || !count}
          >
            Replace array
          </button>
          <button
            onClick={() => generate(true)}
            disabled={count + doc.contacts.length > MAX_CONTACTS || !count}
          >
            Add pattern
          </button>
        </div>
        {!live && (
          <Caption>
            Manual editing keeps your sites in place. Replace starts a new live array. Add combines patterns.
          </Caption>
        )}
        {count > MAX_CONTACTS && <Caption>Reduce the pattern size to generate it.</Caption>}
      </div>
      <button
        class="nd-plain"
        onClick={() => {
          setTool('add');
          setMode('plan');
        }}
      >
        <Icon name="add" /> Place one site
      </button>
      {tip('contacts', 'Array guide')}
    </>
  );
}

function LeadPanel({ doc, patchRoute, optimize, busy }) {
  const r = doc.routing;
  const rf = (key, label, min = 0.5, max = 2000, step = 0.5, unit = 'µm') => (
    <NumberField
      label={label}
      value={r[key]}
      min={min}
      max={max}
      step={step}
      unit={unit}
      integer={!unit}
      onChange={(v) => patchRoute({ [key]: v })}
    />
  );
  const comb = isComb(doc.device);
  return (
    <>
      <h2>Lead routing</h2>
      <Choice
        label="Lead exits"
        value={comb ? 'top' : r.arrangement}
        options={arrangements}
        disabled={comb}
        onChange={(v) => patchRoute({ arrangement: v })}
      />
      {comb && <Caption>Flat shanks route toward the top bank.</Caption>}
      <Choice label="Pad order" options={orders} value={r.order} onChange={(v) => patchRoute({ order: v })} />
      <Choice
        label="Path style"
        options={styles}
        value={r.style}
        onChange={(v) => patchRoute({ style: v })}
      />
      <Fields>
        {rf('width', 'Trace width', 0.5, 500)}
        {rf('gap', 'Clearance', 0.5, 500)}
        {rf('layers', 'Metal planes', 1, 4, 1, '')}
        {['rounded', 'serpentine'].includes(r.style) && rf('radius', 'Setback', 0, 1000)}
        {r.style === 'serpentine' && (
          <>
            {rf('amplitude', 'Amplitude', 0, 500)}
            {rf('wavelength', 'Period', 20, 2000)}
          </>
        )}
      </Fields>
      <Section title="Connector banks">
        <Fields>
          {rf('bankDistance', 'Stand-off', 100, 20000)}
          {rf('padPitch', 'Pad pitch', 5)}
          {rf('padWidth', 'Pad width', 2, 1000)}
          {rf('padHeight', 'Pad length', 2, 1000)}
          {rf('padOffset', 'Offset', -20000, 20000)}
        </Fields>
      </Section>
      <button class="nd-primary nd-full" onClick={optimize} disabled={busy || !doc.contacts.length}>
        <Icon name="route" /> Compare routes
      </button>
      <Caption>
        Compare exits, pad order and bank distance while holding process rules and site overrides fixed.
      </Caption>
      {tip('routing', 'How routing works')}
    </>
  );
}

function StackPanel({ doc, patchRoute, patchDevice }) {
  const r = doc.routing,
    d = doc.device,
    df = deviceField(d, patchDevice);
  const rf = (k, label, min, max, step = 1, unit = 'µm') => (
    <NumberField
      label={label}
      value={r[k]}
      min={min}
      max={max}
      step={step}
      unit={unit}
      onChange={(v) => patchRoute({ [k]: v })}
    />
  );
  return (
    <>
      <h2>Material stack</h2>
      <Choice
        label="Substrate"
        options={SUBSTRATES}
        value={r.dielectric}
        onChange={(v) => patchRoute({ dielectric: v })}
      />
      {notes[r.dielectric] && <Caption>{notes[r.dielectric]}</Caption>}
      {!isComb(d) && (
        <Choice
          label="Outline"
          options={[
            ['envelope', 'Solid sheet'],
            ['ribbons', 'Conformal ribbons'],
          ]}
          value={r.substrateStyle}
          onChange={(v) => patchRoute({ substrateStyle: v })}
        />
      )}
      <Fields>
        {rf('substrateThickness', 'Thickness', 0.1, 1000, 0.5)}
        {rf('substrateMargin', 'Edge margin', 0, 2000)}
        {!isComb(d) &&
          (r.substrateStyle === 'ribbons'
            ? rf('insulationMargin', 'Ribbon margin', 0, 1000)
            : rf('substrateRadius', 'Corner radius', 0, 2000))}
        {df('cover', 'Dielectric')}
      </Fields>
      <Section title="Conductors">
        <Fields>
          <Choice
            label="Trace metal"
            options={METALS}
            value={r.material}
            onChange={(v) => patchRoute({ material: v })}
          />
          <Choice
            label="Site finish"
            options={DEVICE_CHOICES.finish}
            value={d.finish}
            onChange={(v) => patchDevice({ finish: v })}
          />
          {df('metalThickness', 'Metal film')}
          {rf('sheetResistance', 'Sheet R', 0, 1000, 0.01, 'Ω/□')}
        </Fields>
        <Caption>
          Enter the sheet resistance for your film. Changing material labels or thickness does not substitute
          a measured value.
        </Caption>
      </Section>
      <Section title="Drawing rules">
        <Fields>
          {rf('minWidth', 'Min. width', 0.5, 500, 0.5)}
          {rf('minGap', 'Min. gap', 0.5, 500, 0.5)}
          {df('apertureInset', 'Opening inset')}
        </Fields>
        <div class="nd-pair">
          <button onClick={() => patchRoute({ minWidth: 3, minGap: 3 })}>3 / 3 µm</button>
          <button onClick={() => patchRoute({ minWidth: 2, minGap: 2.5 })}>2 / 2.5 µm</button>
        </div>
      </Section>
      {tip('fabrication', 'Process assumptions')}
    </>
  );
}

function AccessoryPanel({ doc, patchDevice, checks }) {
  const d = doc.device,
    df = deviceField(d, patchDevice);
  return (
    <>
      <h2>Extra layers</h2>
      <Choice
        label="Optogenetics"
        options={optical}
        value={d.optical}
        onChange={(v) => {
          const c = doc.contacts[0];
          const fits = c?.shape === 'ring' && c.inner > Math.SQRT2 * d.lightSize + doc.routing.minGap * 2;
          const adjust = d.optical === 'none' && !fits && c && !(d.lightX || d.lightY);
          patchDevice({
            optical: v,
            ...(adjust ? { lightX: (c.w + d.lightSize) / 2 + doc.routing.minGap * 2 } : {}),
          });
        }}
      />
      {d.optical !== 'none' && (
        <>
          <Fields>
            {df('lightSize', d.optical === 'led' ? 'LED side' : 'Window Ø')}
            {df('lightPitch', 'Every Nth site')}
            {df('lightX', 'Offset X')}
            {df('lightY', 'Offset Y')}
            {df('wavelength', 'Wavelength')}
          </Fields>
          <Caption>
            The first site is always included. Traces avoid the footprints. Wavelength controls the drawing
            color.
          </Caption>
        </>
      )}
      <Choice
        label="Microchannels"
        options={fluid}
        value={d.fluid}
        onChange={(v) => patchDevice({ fluid: v })}
      />
      {d.fluid !== 'none' && (
        <>
          <Fields>
            {df('channelCount', 'Runs')}
            {df('channelPitch', 'Pitch')}
            {df('channelWidth', 'Width')}
            {df('channelDepth', 'Depth')}
            {df('channelLength', 'Run length')}
            {df('channelX', 'Center X')}
            {df('channelY', 'Center Y')}
          </Fields>
          {checks && (
            <Caption>
              {fmt(checks.channelLength / 1000, 2)} mm centerline · {fmt(checks.channelVolume, 3)} nL nominal
              volume before junction corrections.
            </Caption>
          )}
        </>
      )}
      <Choice label="Hydrogel" options={gels} value={d.gel} onChange={(v) => patchDevice({ gel: v })} />
      {d.gel !== 'none' && (
        <>
          <Choice
            label="Coverage"
            options={[
              ['islands', 'Individual islands'],
              ['sheet', 'Continuous sheet'],
            ]}
            value={d.gelPattern}
            onChange={(v) => patchDevice({ gelPattern: v })}
          />
          <Fields>
            {df('gelThickness', 'Gel thickness')}
            {df('gelMargin', 'Overlap')}
          </Fields>
        </>
      )}
      <Caption>
        Each feature has a separate mask. Channels and guides are drawn on independent layers. The editor does
        not model flow, light dose, swelling or emitter wiring.
      </Caption>
      {tip('hybrid', 'Multimodal layouts')}
    </>
  );
}

function EditPanel({
  doc,
  selection,
  setSelection,
  edit,
  remove,
  duplicate,
  replicate,
  focusSites,
  result,
  grid,
  patchOptions,
}) {
  const selected = doc.contacts.filter((c) => selection.has(c.id)),
    first = selected[0];
  const route = result?.routes.find((t) => t.contactId === first?.id);
  const [angle, setAngle] = useState(90);
  const update = (k, v) => edit((c) => ({ ...c, [k]: v }));
  const transform = (op) => {
    const b = layoutBounds(selected),
      cx = (b.minX + b.maxX) / 2,
      cy = (b.minY + b.maxY) / 2;
    const a = (angle * Math.PI) / 180;
    edit((c) => {
      if (op === 'snap') return { ...c, x: snap(c.x, grid), y: snap(c.y, grid) };
      if (op === 'x') return { ...c, x: 2 * cx - c.x, rotation: -c.rotation };
      if (op === 'y') return { ...c, y: 2 * cy - c.y, rotation: -c.rotation };
      return {
        ...c,
        x: cx + (c.x - cx) * Math.cos(a) - (c.y - cy) * Math.sin(a),
        y: cy + (c.x - cx) * Math.sin(a) + (c.y - cy) * Math.cos(a),
        rotation: c.rotation + angle,
      };
    });
  };
  const align = (key, distribute) => {
    const order = [...selected].sort((a, b) => a[key] - b[key]);
    const lo = order[0][key],
      hi = order.at(-1)[key];
    const positions = new Map(
      order.map((c, i) => [c.id, distribute ? lo + (i * (hi - lo)) / (order.length - 1) : (hi + lo) / 2])
    );
    edit((c) => ({ ...c, [key]: positions.get(c.id) }));
  };
  return (
    <>
      <h2>Selection · {selection.size}</h2>
      <div class="nd-pair">
        <button onClick={() => setSelection(new Set(doc.contacts.map((c) => c.id)))}>Select all</button>
        <button onClick={() => setSelection(new Set())}>Clear</button>
      </div>
      <Choice
        label="Find contact"
        options={[['', 'Choose a site…'], ...doc.contacts.map((c) => [c.id, c.id])]}
        value={selected.length === 1 ? first.id : ''}
        onChange={(v) => {
          setSelection(new Set(v ? [v] : []));
          if (v) focusSites([v]);
        }}
      />
      {first && (
        <button class="nd-full nd-primary" onClick={replicate}>
          Repeat selection
        </button>
      )}
      {!first ? (
        <Caption>
          Click a site or drag a box around several. Shift-click adds and removes sites. Arrow keys nudge the
          selection.
        </Caption>
      ) : (
        <>
          <div class="nd-chip">
            {first.id} · {fmt(contactArea(first), 2)} µm²
            {route && (
              <>
                <br />
                {route.padId} · M{route.layer} · {route.status}
                {route.status === 'routed' && (
                  <>
                    <br />
                    {fmt(route.length)} µm · {fmt(route.resistance, 2)} Ω
                  </>
                )}
                {route.reason && (
                  <>
                    <br />
                    {route.reason}
                  </>
                )}
              </>
            )}
          </div>
          {selected.length > 1 && (
            <Caption>Fields show the first site. Edits apply to every selected site.</Caption>
          )}
          <ShapeEditor value={first} contact update={update} />
          {selected.length === 1 && (
            <Fields>
              {['x', 'y'].map((k) => (
                <NumberField
                  key={k}
                  label={k.toUpperCase()}
                  min={-1e6}
                  max={1e6}
                  value={first[k]}
                  onChange={(v) => update(k, v)}
                />
              ))}
            </Fields>
          )}
          <Fields>
            <Choice
              label="Exit"
              options={['auto', ...SIDES]}
              value={first.exit}
              onChange={(v) => update('exit', v)}
            />
            <Choice
              label="Metal plane"
              options={[
                ['0', 'Auto'],
                ...Array.from({ length: 4 }, (_, i) => [String(i + 1), 'M' + (i + 1)]),
              ]}
              value={String(first.layer)}
              onChange={(v) => update('layer', +v)}
            />
          </Fields>
          <div class="nd-pair">
            <button onClick={duplicate}>Duplicate</button>
            <button class="nd-danger" onClick={remove}>
              Delete
            </button>
          </div>
          <div class="nd-pair">
            <button onClick={() => focusSites([...selection])}>Zoom to</button>
            <button onClick={() => transform('snap')}>Snap to grid</button>
          </div>
          <Section title="Transform">
            <div class="nd-pair nd-rotate">
              <NumberField label="Angle" min={-360} max={360} unit="°" value={angle} onChange={setAngle} />
              <button onClick={() => transform('rotate')}>Rotate</button>
            </div>
            <div class="nd-pair">
              <button onClick={() => transform('x')}>Mirror X</button>
              <button onClick={() => transform('y')}>Mirror Y</button>
            </div>
            {selected.length > 1 && (
              <div class="nd-pair">
                <button onClick={() => align('x', false)}>Align X</button>
                <button onClick={() => align('y', false)}>Align Y</button>
              </div>
            )}
            {selected.length > 2 && (
              <div class="nd-pair">
                <button onClick={() => align('x', true)}>Space X</button>
                <button onClick={() => align('y', true)}>Space Y</button>
              </div>
            )}
          </Section>
        </>
      )}
      <NumberField
        label="Custom snap interval"
        value={grid}
        min={0.01}
        max={10000}
        step={0.01}
        onChange={(v) => patchOptions({ grid: v })}
      />
    </>
  );
}

function MaskPanel({ doc, g, patchDevice, change, layers, maskKey, setMaskKey, save, result, exporting }) {
  const options = [
    ['review', 'Composite review'],
    ...layers.map((l) => [l.key, 'L' + l.number + ' · ' + l.name]),
  ];
  const { repeat, device: d } = doc;
  const changeRepeat = (values) =>
    change((prev) => ({ ...prev, repeat: repeatSettings({ ...prev.repeat, ...values }) }));
  const { box, offsets } = reticle(g.bounds, repeat);
  return (
    <>
      <h2>Mask sheet</h2>
      <Choice label="Drawing" options={options} value={maskKey} onChange={setMaskKey} />
      <div class="nd-pair">
        <button
          onClick={() =>
            setMaskKey(
              options[(options.findIndex((t) => t[0] === maskKey) + options.length - 1) % options.length][0]
            )
          }
        >
          Previous
        </button>
        <button
          onClick={() =>
            setMaskKey(options[(options.findIndex((t) => t[0] === maskKey) + 1) % options.length][0])
          }
        >
          Next layer
        </button>
      </div>
      <Section title="Step & repeat">
        <Fields>
          <NumberField
            label="Columns"
            min={1}
            max={20}
            unit=""
            integer
            value={repeat.columns}
            onChange={(columns) => changeRepeat({ columns })}
          />
          <NumberField
            label="Rows"
            min={1}
            max={20}
            unit=""
            integer
            value={repeat.rows}
            onChange={(rows) => changeRepeat({ rows })}
          />
          <NumberField
            label="Street"
            min={0}
            max={50000}
            value={repeat.street}
            onChange={(street) => changeRepeat({ street })}
          />
          {d.alignment && deviceField(d, patchDevice)('markSize', 'Mark span')}
        </Fields>
        <Toggle
          label="Registration crosses"
          value={d.alignment}
          onChange={(alignment) => patchDevice({ alignment })}
        />
        <div class="nd-chip">
          {offsets.length} copies · {fmt(offsets.length * doc.contacts.length, 0)} sites
          <br />
          {fmt((box.maxX - box.minX) / 1000, 3)} × {fmt((box.maxY - box.minY) / 1000, 3)} mm
        </div>
      </Section>
      <Caption>
        Black geometry is positive. The street separates the complete drawing frames, including marks. Omitted
        traces stay listed in the netlist.
      </Caption>
      <button class="nd-full nd-primary" disabled={!result || exporting} onClick={() => save(maskKey)}>
        Save this SVG
      </button>
      {tip('exports', 'Layer map & units')}
    </>
  );
}

const tabs = [
  ['array', 'Array'],
  ['leads', 'Leads'],
  ['stack', 'Stack'],
  ['extras', 'Extras'],
  ['edit', 'Edit'],
];
export default function Controls(props) {
  const { tab, setTab, doc, change, mode, setMode } = props;
  const ref = useRef(null);
  const patchDevice = (changes) =>
    change((prev) => ({ ...prev, device: normalizeDevice({ ...prev.device, ...changes }) }));
  const patchRoute = (changes) =>
    change((prev) => ({ ...prev, routing: normalizeRouting({ ...prev.routing, ...changes }) }));
  const options = { ...props, patchRoute, patchDevice };
  const active = mode === 'mask' ? 'sheet' : tab;
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = 0;
  }, [active, doc.presetId]);
  return (
    <aside class="nd-controls">
      <div class="nd-tabs" aria-label="Design controls" role="group">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            aria-pressed={active === id}
            onClick={() => {
              setTab(id);
              if (mode === 'mask') setMode('plan');
            }}
          >
            {label}
            {id === 'edit' && props.selection.size > 0 ? <sup>{props.selection.size}</sup> : null}
          </button>
        ))}
      </div>
      <div class="nd-panel" ref={ref} key={active}>
        {active === 'array' && <ArrayPanel {...options} />}
        {active === 'leads' && <LeadPanel {...options} />}
        {active === 'stack' && <StackPanel {...options} />}
        {active === 'extras' && <AccessoryPanel {...options} />}
        {active === 'edit' && <EditPanel {...options} />}
        {active === 'sheet' && <MaskPanel {...options} />}
      </div>
    </aside>
  );
}
