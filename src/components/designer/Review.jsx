import { useState } from 'preact/hooks';
import { LAYER_COLORS } from '../../lib/designer/model.js';
import { reticle } from '../../lib/designer/masks.js';
import { Dialog, Icon, IconButton, Toggle, fmt, labelFor, orders, arrangements, GUIDE } from './Fields.jsx';

export function Ledger({
  doc,
  result,
  g,
  options,
  patchOptions,
  show,
  progress,
  compare,
  run,
  stop,
  auto,
  setAuto,
  mode,
  goToLayer,
  layers,
  maskKey,
}) {
  const c = result?.checks,
    r = doc.routing;
  const activities = c ? c.errors + c.warnings : 0;
  const toggles = [
    ['showContacts', 'Contacts'],
    ['showTraces', 'Tracks & pads'],
    ['showSubstrate', 'Carrier'],
    ...(g.lights.length ? [['showLights', 'Optics']] : []),
    ...(g.channels.length ? [['showChannels', 'Channels']] : []),
    ...(g.gel.length ? [['showGel', 'Hydrogel']] : []),
    ['labels', 'Site IDs'],
    ...(mode === 'plan'
      ? [
          ['showAirwires', 'Airwires'],
          ['rulers', 'Rulers'],
        ]
      : []),
    ['showGrid', 'Grid'],
  ];
  const count = doc.contacts.length;
  const progressPct = progress?.total ? Math.round((100 * progress.done) / progress.total) : 0;
  return (
    <aside class="nd-ledger">
      <section class="nd-routing">
        <div class="nd-title">
          <h2>Routing</h2>
          <Toggle label="Auto" value={auto} onChange={setAuto} />
        </div>
        <div class="nd-meter" aria-live="polite">
          {progress ? (
            <strong>{progress.trial ? `Trial ${progress.trial} / ${progress.trials}` : 'Routing…'}</strong>
          ) : (
            <>
              <strong>{c ? fmt(c.routed) : '—'}</strong> / {fmt(count)} <span>connected</span>
            </>
          )}
          <div class="nd-meter-track">
            <span
              style={{ width: (progress ? progressPct : c && count ? (100 * c.routed) / count : 0) + '%' }}
            />
          </div>
        </div>
        <dl class="nd-readings">
          <div>
            <dt>Trace length</dt>
            <dd>{c ? fmt(c.totalLength / 1000, 2) + ' mm' : '—'}</dd>
          </div>
          <div>
            <dt>Max. trace R</dt>
            <dd>{c?.routed ? fmt(c.maxResistance, 2) + ' Ω' : '—'}</dd>
          </div>
          <div>
            <dt>Open area</dt>
            <dd>{c ? fmt(c.openArea / 1e6, 5) + ' mm²' : '—'}</dd>
          </div>
        </dl>
        <div class="nd-route-actions">
          <button class={activities ? 'nd-alert' : 'nd-checks'} disabled={!c} onClick={() => show('checks')}>
            {c && !activities && <Icon name="check" size={15} />}
            {c
              ? activities
                ? `${c.errors} errors · ${c.warnings} warnings`
                : 'Review checks'
              : 'Checks pending'}
          </button>
          <button disabled={!result || !count} onClick={() => show('nets')}>
            Net map
          </button>
        </div>
        <div class="nd-route-actions">
          {progress ? <button onClick={stop}>Stop</button> : <button onClick={run}>Route all</button>}
          <button class="nd-primary" onClick={compare} disabled={!!progress || !count}>
            <Icon name="route" size={15} /> Optimize
          </button>
        </div>
      </section>
      <section>
        <div class="nd-title">
          <h2>{mode === 'mask' ? 'Mask layers' : 'Layers'}</h2>
          <Icon name="layers" size={20} />
        </div>
        {mode === 'mask' ? (
          <div class="nd-mask-list">
            {layers.map((l) => (
              <button key={l.key} aria-pressed={maskKey === l.key} onClick={() => goToLayer(l.key)}>
                <i style={{ background: l.color }} />
                <span>{l.name}</span>
                <small>L{l.number}</small>
              </button>
            ))}
          </div>
        ) : (
          <>
            <div class="nd-metals">
              <button aria-pressed={!options.layer} onClick={() => patchOptions({ layer: 0 })}>
                All
              </button>
              {Array.from({ length: r.layers }, (_, i) => (
                <button
                  key={i}
                  aria-pressed={options.layer === i + 1}
                  onClick={() => patchOptions({ layer: options.layer === i + 1 ? 0 : i + 1 })}
                >
                  <i style={{ background: LAYER_COLORS[i] }} /> M{i + 1}
                </button>
              ))}
            </div>
            <div class="nd-toggle-list">
              {toggles.map(([key, label]) => (
                <Toggle
                  key={key}
                  label={label}
                  value={options[key]}
                  onChange={(v) => patchOptions({ [key]: v })}
                />
              ))}
            </div>
          </>
        )}
      </section>
      <div class="nd-stack-label">
        <span class="nd-cap">Stack</span>
        <span>
          {r.dielectric} · {fmt(r.substrateThickness, 2)} µm
        </span>
        <span>
          {r.material} leads · {doc.device.finish} sites
        </span>
      </div>
    </aside>
  );
}

export function Checks({ result, doc, close, jump }) {
  const c = result.checks;
  return (
    <Dialog title="Geometry review" eyebrow="Drawing checks" close={close}>
      <div class="nd-dialog-body">
        <div class="nd-summary">
          {c.routed} connected · {c.conflicts} conflicting · {c.unconnected} unresolved
        </div>
        <p>
          Checking {fmt(doc.contacts.length)} site envelopes and routed paths against your{' '}
          {doc.routing.minWidth} µm linewidth and {doc.routing.minGap} µm gap. Select a finding to inspect its
          sites.
        </p>
        <div class="nd-issues">
          {!c.errors && !c.warnings && (
            <div class="nd-good">No errors or warnings under the current geometry checks.</div>
          )}
          {c.issues.map((issue) => {
            const Element = issue.ids?.length ? 'button' : 'div';
            return (
              <Element
                data-severity={issue.severity}
                onClick={issue.ids?.length ? () => jump(issue.ids) : undefined}
              >
                <strong>{issue.severity}</strong>
                <span>
                  {issue.message}
                  {issue.ids?.length > 0 && (
                    <small>
                      Show {issue.ids.slice(0, 4).join(', ')}
                      {issue.ids.length > 4 ? '…' : ''} →
                    </small>
                  )}
                </span>
              </Element>
            );
          })}
        </div>
        {c.issues.length < c.issueCount && (
          <p>
            Showing {c.issues.length} examples from {c.issueCount} findings.
          </p>
        )}
        <p>
          This review checks selected geometry rules. Process validation, layer access, biological performance
          and safety require separate evaluation.
        </p>
        <a href={GUIDE + '#limits'}>Scope and limitations →</a>
      </div>
    </Dialog>
  );
}

function sameTrial(a, b) {
  return a.arrangement === b.arrangement && a.order === b.order && a.bankDistance === b.bankDistance;
}
export function Comparison({ doc, comparison, close, apply }) {
  const { best, baseline, trials, improved } = comparison.proposal;
  const [index, setIndex] = useState(trials.findIndex((t) => sameTrial(t, best)));
  const selected = trials[index];
  return (
    <Dialog title="Compare routing" eyebrow="Connector study" close={close} wide>
      <div class="nd-dialog-body">
        <div class="nd-summary">
          {improved
            ? `Recommended · ${best.routed} of ${doc.contacts.length} connected · ${fmt(best.totalLength / 1000, 2)} mm`
            : 'Your current arrangement ranks first in this comparison.'}
        </div>
        <p>
          The ranking favors completed routes, fewer conflicts and errors, then shorter tracks and lower
          maximum trace resistance. Each trial holds trace rules, metal planes and locked sites fixed.
        </p>
        <div class="nd-table">
          <table>
            <thead>
              <tr>
                <th>Trial</th>
                <th>Lead exits</th>
                <th>Pad order</th>
                <th>Stand-off</th>
                <th>Routed</th>
                <th>Conflicts</th>
                <th>Routing errors</th>
                <th>Length</th>
                <th>Max. R</th>
              </tr>
            </thead>
            <tbody>
              {trials.map((t, i) => (
                <tr class={i === index ? 'chosen' : ''} onClick={() => setIndex(i)}>
                  <td>
                    <label>
                      <input type="radio" name="trial" checked={i === index} onChange={() => setIndex(i)} />
                      {i === 0 ? 'Current' : sameTrial(t, best) ? 'Best' : 'Trial ' + (i + 1)}
                    </label>
                  </td>
                  <td>{labelFor(arrangements, t.arrangement)}</td>
                  <td>{labelFor(orders, t.order)}</td>
                  <td>{fmt(t.bankDistance)} µm</td>
                  <td>{t.routed}</td>
                  <td>{t.conflicts}</td>
                  <td>{t.errors}</td>
                  <td>{fmt(t.totalLength / 1000, 2)} mm</td>
                  <td>{t.routed ? fmt(t.maxResistance) + ' Ω' : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          {selected.bankDistance !== baseline.bankDistance && (
            <b>
              Stand-off changes from {fmt(baseline.bankDistance)} to {fmt(selected.bankDistance)} µm.{' '}
            </b>
          )}
          Changing the banks or order can move connector pads. Review the new footprint and pin map after
          applying.
        </p>
        <div class="nd-pair">
          <button onClick={close}>Keep current</button>
          <button class="nd-primary" disabled={index === 0} onClick={() => apply(selected)}>
            Apply selected trial
          </button>
        </div>
      </div>
    </Dialog>
  );
}

export function Files({ doc, result, close, save, exporting, layers, g, openVolume, showMask, message }) {
  const [layer, setLayer] = useState(layers.find((l) => l.key === 'metal-1')?.key || 'substrate');
  const c = result?.checks;
  const { box, offsets } = reticle(g.bounds, doc.repeat);
  const action = (kind, label, explain, requiresRoute = true) => (
    <button class="nd-file" disabled={!!exporting || (requiresRoute && !result)} onClick={() => save(kind)}>
      <span>
        <b>{label}</b>
        <small>{explain}</small>
      </span>
      <Icon name="import" size={18} />
    </button>
  );
  return (
    <Dialog title="Export drawings" eyebrow={doc.name} close={close}>
      <div class="nd-dialog-body">
        {result ? (
          <div class="nd-summary">
            {c.routed}/{doc.contacts.length} connected · {offsets.length}× ·{' '}
            {fmt((box.maxX - box.minX) / 1000, 3)} × {fmt((box.maxY - box.minY) / 1000, 3)} mm
          </div>
        ) : (
          <p>Run Route all to enable netlists and masks for this revision.</p>
        )}
        {c && (c.errors > 0 || c.warnings > 0) && (
          <p class="nd-danger">
            {c.errors} errors · {c.warnings} warnings. Unrouted and conflicting traces are omitted from masks.
            Sites and pads remain.
          </p>
        )}
        <div class="nd-files">
          {action(
            'zip',
            'Complete mask set · ZIP',
            'GDSII, all SVG layers, manifest, contact list, netlist and editable project'
          )}
          {action(
            'json',
            'Editable project · JSON',
            'Reopen here with dimensions, layers and site overrides',
            false
          )}
          {action(
            'sites',
            'Contact table · CSV',
            'Editable site positions and geometry in micrometres',
            false
          )}
          {action(
            'nets',
            'Netlist · CSV',
            'Channels, bank positions, pad coordinates, status, length and resistance'
          )}
          {action(
            'gds',
            'Layered layout · GDSII',
            '1 nm grid · right-handed coordinates · repeats as cell references'
          )}
          {action(
            'dxf',
            'CAD contours · DXF',
            'Layered polylines in millimetres · Y up · repeated die blocks'
          )}
          {action('review', 'Review drawing · SVG', 'Physical-scale composite of the mask layers')}
        </div>
        <div class="nd-one-layer">
          <ChoiceForLayer value={layer} onChange={setLayer} layers={layers} />
          <button onClick={() => save(layer)} disabled={!result || !!exporting}>
            Save layer SVG
          </button>
        </div>
        <div class="nd-pair">
          <button onClick={showMask}>View mask sheet</button>
          <button onClick={openVolume}>3D · PNG / GLB</button>
        </div>
        <p>
          Positive concept geometry. Check process polarity, alignment, bias, isolation and access to each
          plane. <a href={GUIDE + '#exports'}>Layer map & units</a>
        </p>
      </div>
      {(exporting || message) && (
        <div class="nd-dialog-foot" role="status">
          {exporting ? 'Preparing ' + exporting + '…' : message}
        </div>
      )}
    </Dialog>
  );
}

function ChoiceForLayer({ layers, value, onChange }) {
  return (
    <select aria-label="SVG layer" value={value} onChange={(e) => onChange(e.currentTarget.value)}>
      {layers.map((l) => (
        <option value={l.key}>
          L{l.number} · {l.name}
        </option>
      ))}
    </select>
  );
}

export function Import({ close, choose, save }) {
  return (
    <Dialog title="Import a design" eyebrow="Project files" close={close}>
      <div class="nd-dialog-body">
        <p>
          <strong>ZIP</strong> reopens project.json from a mask set. <strong>JSON</strong> restores an
          editable project from either designer version. The router recomputes the paths.
        </p>
        <p>
          <strong>CSV</strong> replaces the contacts and keeps the current stack, accessories and routing
          rules. Use micrometres. Only x_um and y_um are required.
        </p>
        <pre>
          contact_id,x_um,y_um,shape,width_um{'\n'}E1,0,0,circle,40{'\n'}E2,150,0,square,36
        </pre>
        <div class="nd-pair">
          <button onClick={() => save('sites')}>Example CSV</button>
          <button class="nd-primary" onClick={choose}>
            Choose file
          </button>
        </div>
        <p>
          Files stay in this browser. Use Undo to recover the previous drawing.{' '}
          <a href={GUIDE + '#exports'}>Column reference</a>
        </p>
      </div>
    </Dialog>
  );
}
