import { memo } from 'preact/compat';
import { CORTEX_IMPLANTS, getCortexContacts, getCortexImplantModel } from '../lib/cortex/implants.js';
import CortexCellLibrary from './CortexCellLibrary.jsx';
import '../styles/cortex-registry.css';

const devices = CORTEX_IMPLANTS.map(device => ({
  ...device, model: getCortexImplantModel(device.deviceId),
}));

// Compact catalog plates. The simulation itself uses full physical geometry.
const ImplantPlate = memo(function ImplantPlate({ model }) {
  const contacts = getCortexContacts(model);
  let drawing;
  if (model.kind === 'utah') {
    // Oblique view of the actual 10 × 10 contact centers, rear shanks first.
    const points = contacts.map(({ positionMm: [x, y, z] }) => [
      48 + 14.5 * x - 7.5 * y, 24 + 3.6 * x + 5 * y, 20 * z,
    ]).sort((a, b) => a[1] - b[1]);
    drawing = <>
      <path d="M4 19.2L34 -.8L92 13.6V18L62 38L4 23.6Z" fill="currentColor" fillOpacity=".15" />
      <path d="M4 23.6L34 3.6L92 18M34 3.6V-.8" />
      {points.map(([x, y, length], i) => <path key={i}
        d={`M${x - .8} ${y}v${length - 3}l.8 3 .8 -3V${y}Z`}
        fill="var(--panel)" strokeWidth=".7" />)}
    </>;
  } else if (model.kind === 'cortex-n1-thread') {
    // Widen the illustrative thread and contact markers for this diagram.
    drawing = <g transform="rotate(42 48 38)">
      <path d="M39 -7H57L50.5 83H45.5Z" fill="currentColor" fillOpacity=".1" />
      {contacts.map(({ id, positionMm }) => <rect key={id} x="46.8"
        y={83 + positionMm[2] * 90 / model.segmentLength - 1.5}
        width="2.4" height="3" fill="currentColor" stroke="none" />)}
    </g>;
  } else {
    // Magnified distal section. Show the stagger and chisel at the real ratio.
    const scale = 220, half = model.siteSize / 2;
    drawing = <g transform="rotate(42 48 38) translate(48 81) scale(220)">
      <path d={`M${-model.width / 2} -.4V${-model.tipLength}L0 0L${model.width / 2} ${-model.tipLength}V-.4`}
        strokeWidth={1.2 / scale} fill="currentColor" fillOpacity=".1" />
      <path d="M-.035 -.4l.023 -.01 .023 .02 .024 -.01" strokeWidth={1 / scale} />
      {contacts.slice(0, 18).map(({ id, positionMm: [x, , z] }) => <rect key={id}
        x={x - half} y={z - half} width={model.siteSize} height={model.siteSize}
        fill="currentColor" stroke="none" />)}
    </g>;
  }
  return <svg aria-hidden="true" viewBox="0 -3 96 79" fill="none" stroke="currentColor"
    strokeWidth="1.15" strokeLinejoin="round" strokeLinecap="round">{drawing}</svg>;
});

function deviceSpec(model) {
  if (model.kind === 'utah') return `${model.physicalSites} shanks · ${model.maxLength} mm`;
  if (model.kind === 'cortex-n1-thread') return `1 thread · ${model.physicalSites} sites`;
  return `${model.length} mm shank · ${model.physicalSites} sites`;
}

export default function CortexRegistry({ tab, config, onImplant, onSelect, onPatch, disabled, population }) {
  return <div class="cx-registry">
    <section hidden={tab !== 'devices'} aria-label="Device registry">
      <header class="cx-reg-title">
        <h2>Device registry</h2>
        <a href="/devices/" target="_blank" rel="noopener">Catalog →</a>
      </header>
      <p class="cx-reg-note">{population
        ? 'The shared pulse requires the Utah Array. Switch to one cell for recording-only devices.'
        : 'Place one device at a time. Switching resets its position and contact pairs.'}</p>
      {devices.map(device => {
        const { deviceId, model, extracellular } = device;
        const name = device.label.split(' · ')[0];
        const placed = config.implant.deviceId === deviceId;
        const incompatible = population && !extracellular;
        return <article key={deviceId} class="cx-reg-device" data-placed={placed}>
          <div class="cx-reg-illustration">
            <ImplantPlate model={model} />
            <div>
              <h3>{name}</h3>
              <span>{deviceSpec(model)}</span>
              <em>{extracellular ? 'Stimulate & record' : 'Record only'}</em>
            </div>
          </div>
          <div class="cx-reg-actions">
            {placed ? <span class="cx-reg-current" role="status" aria-label={`${name} in scene`}>✓ In scene</span> :
              <button type="button" disabled={disabled || incompatible} onClick={() => onImplant(deviceId)}
                aria-label={`Place ${name}`}>{incompatible ? 'Single cell only' : 'Place device'}</button>}
            <a href={`/devices/${model.slug}/#model-3d`} target="_blank" rel="noopener"
              aria-label={`${name} catalog geometry and sources`}>Device brief →</a>
          </div>
        </article>;
      })}
      <p class="cx-reg-note">Diagrams show the array, one thread and a magnified shank tip. The scene uses physical dimensions.</p>
      {!population && config.protocol.mode === 'extracellular-stimulation' &&
        <p class="cx-reg-note">A recording-only device switches the stimulus to somatic current clamp.</p>}
    </section>
    <div hidden={tab !== 'neurons'}>
      <CortexCellLibrary active={tab === 'neurons'} selectedId={config.neuron.modelId}
        onSelect={onSelect} onPatch={onPatch} disabled={disabled} population={population} />
    </div>
  </div>;
}
