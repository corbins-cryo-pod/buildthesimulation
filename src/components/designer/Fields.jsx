import { useEffect, useRef } from 'preact/hooks';
import { clamp } from '../../lib/designer/model.js';

export const fmt = (v, digits = 1) => Number(v).toLocaleString('en-US', { maximumFractionDigits: digits });
export const GUIDE = '/simulations/interface-designer/guide/';
export const arrangements = [
  ['split-lr', 'Split left / right'],
  ['split-tb', 'Split top / bottom'],
  ['four-sides', 'Nearest of four sides'],
  ['left', 'All left'],
  ['right', 'All right'],
  ['top', 'All top'],
  ['bottom', 'All bottom'],
  ['interleave-lr', 'Interleave left / right'],
  ['rows-lr', 'Alternate rows left / right'],
  ['cols-tb', 'Alternate columns top / bottom'],
];
export const orders = [
  ['geometric', 'Position along bank'],
  ['id', 'Creation order'],
  ['reverse', 'Reverse position'],
  ['column', 'Column then row'],
  ['snake', 'Serpentine rows'],
];
export const labelFor = (options, value) => options.find(([key]) => key === value)?.[1] || value;

const symbols = {
  select: 'M5 3l14 10-7 1-3 7Z M13 14l5 6',
  pan: 'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
  add: 'M12 2v6M12 16v6M2 12h6M16 12h6M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M10 12h4M12 10v4',
  measure: 'M2 16 16 2l6 6L8 22zM6 12l3 3M9 9l2 2M12 6l3 3M15 3l2 2',
  undo: 'M9 4 3 10l6 6M4 10h10q7 0 7 8v1',
  redo: 'M15 4l6 6-6 6M20 10H10q-7 0-7 8v1',
  fit: 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M8 8h8v8H8z',
  minus: 'M4 12h16',
  plus: 'M4 12h16M12 4v16',
  close: 'M5 5l14 14M5 19 19 5',
  focus: 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M3 3l6 6m6 6 6 6M3 21l6-6m6-6 6-6',
  exit: 'M3 9h6V3M15 3v6h6M21 15h-6v6M9 21v-6H3M3 3l6 6m6 6 6 6M3 21l6-6m6-6 6-6',
  import: 'M3 14v6h18v-6M12 3v12m-5-5 5 5 5-5',
  export: 'M3 14v6h18v-6M12 15V3M7 8l5-5 5 5',
  catalog: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  back: 'M15 4l-8 8 8 8',
  next: 'M9 4l8 8-8 8',
  grid: 'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',
  layers: 'M2 8 12 3l10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',
  check: 'M3 12l6 6L21 5',
  duplicate: 'M3 15V3h12v4M8 8h13v13H8zM11 14h7M14.5 10.5v7',
  trash: 'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7M14 10v7',
  route: 'M2 5h7l6 6h7M2 11h4l7 7h9M2 17h2l4 4M14 3l3 3h5',
  star: 'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',
  save: 'M4 3h13l4 4v14H3V3zM7 3v6h10V3M7 21v-8h10v8',
  settings: 'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h4m4 0h10M8 4h4v4H8zM14 10h4v4h-4zM7 16h4v4H7z',
};
export function Icon({ name, size = 17, fill = 'none' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      stroke="currentColor"
      stroke-width="1.65"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={symbols[name]} />
    </svg>
  );
}
export function IconButton({ name, title, children, ...props }) {
  return (
    <button type="button" title={title} aria-label={title} class="nd-icon" {...props}>
      <Icon name={name} />
      {children}
    </button>
  );
}
export function FamilyGlyph({ family }) {
  return (
    <svg
      class="nd-glyph"
      aria-hidden="true"
      width="44"
      height="30"
      viewBox="0 0 46 30"
      fill="none"
      stroke="currentColor"
      stroke-width="1.2"
      stroke-linejoin="round"
    >
      {family === 'surface' ? (
        <>
          <path d="M2 18 16 4h28L30 18ZM2 18v3h28l14-14V4M30 18v3M2 25h28l14-14" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <ellipse
                cx={18 + 8 * c - 4 * r}
                cy={7 + 4 * r}
                rx="1.9"
                ry="1.3"
                fill="currentColor"
                stroke="none"
              />
            ))
          )}
        </>
      ) : (
        <>
          <path d="M3 7 11 2h32l-8 5ZM3 7v4h32l8-5V2M35 7v4" />
          {[0, 1, 2, 3].map((i) => (
            <g transform={`translate(${6 + i * 8} 11)`}>
              <path d="M0 0v12l1.5 4L3 12V0M0 5h3M0 9h3" />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  min = 0,
  max = 100000,
  step = 1,
  unit = 'µm',
  integer = false,
  title,
}) {
  // Worker progress and autosave can rerender this form mid-keystroke.
  // Keep the user's partial entry until the browser commits the field.
  const editing = useRef(null);
  return (
    <label class="nd-field" title={title}>
      <span>
        {label}
        {unit && <small>{unit}</small>}
      </span>
      <input
        type="number"
        value={editing.current?.value ?? value}
        onFocus={(e) => {
          editing.current = e.currentTarget;
        }}
        onBlur={() => {
          editing.current = null;
        }}
        min={min}
        max={max}
        step={step}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
        }}
        onChange={(e) => {
          const el = e.currentTarget,
            n = el.valueAsNumber;
          const next = Number.isFinite(n) ? clamp(integer ? Math.round(n) : n, min, max) : value;
          el.value = String(next);
          if (next !== value) onChange(next);
        }}
      />
    </label>
  );
}
export function Choice({ label, value, options, onChange, disabled = false, title }) {
  return (
    <label class="nd-field" title={title}>
      <span>{label}</span>
      <select value={value} disabled={disabled} onChange={(e) => onChange(e.currentTarget.value)}>
        {options.map((o) => (
          <option value={Array.isArray(o) ? o[0] : o}>{Array.isArray(o) ? o[1] : o}</option>
        ))}
      </select>
    </label>
  );
}
export function Toggle({ label, value, onChange, disabled = false, title }) {
  return (
    <label class="nd-toggle" title={title}>
      <input
        type="checkbox"
        checked={value}
        disabled={disabled}
        onChange={(e) => onChange(e.currentTarget.checked)}
      />
      {label}
    </label>
  );
}
export function Dialog({ title, eyebrow, close, children, wide = false }) {
  const ref = useRef();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    dialog.querySelector('[data-focus]')?.focus();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      class={'nd-dialog' + (wide ? ' nd-wide' : '')}
      aria-labelledby="nd-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div class="nd-dialog-head">
          <div>
            <span class="nd-cap">{eyebrow}</span>
            <h2 id="nd-dialog-title">{title}</h2>
          </div>
          <IconButton name="close" title="Close dialog" onClick={close} />
        </div>
        {children}
      </div>
    </dialog>
  );
}
