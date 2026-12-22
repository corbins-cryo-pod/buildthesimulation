import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { drawContact, fitView } from '../../lib/designer/canvas.js';
import { layoutBounds } from '../../lib/designer/model.js';
import { replicate } from '../../lib/designer/replicate.js';
import { Dialog, NumberField, Toggle, fmt } from './Fields.jsx';

function preview(canvas, contacts, selection, copies, settings) {
  const ctx = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height;
  const box = layoutBounds(contacts.concat(copies));
  const v = fitView(canvas, box, 0.84);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#142327';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#233538';
  ctx.beginPath();
  for (let x = 0; x < w; x += 36) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = 0; y < h; y += 36) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();
  ctx.translate(w / 2 + v.x, h / 2 + v.y);
  ctx.scale(v.scale, v.scale);
  if (settings.kind === 'radial') {
    const { cx, cy } = settings,
      span = 13 / v.scale;
    ctx.beginPath();
    ctx.moveTo(cx - span, cy);
    ctx.lineTo(cx + span, cy);
    ctx.moveTo(cx, cy - span);
    ctx.lineTo(cx, cy + span);
    ctx.lineWidth = 2 / v.scale;
    ctx.strokeStyle = '#fff3cd';
    ctx.stroke();
  }
  for (const c of contacts) {
    ctx.fillStyle = selection.has(c.id) ? '#eec17a' : '#749096';
    drawContact(ctx, c);
  }
  ctx.fillStyle = '#61d7d1';
  for (const c of copies) drawContact(ctx, c);
}

export function Replicate({ doc, selection, close, apply }) {
  const ref = useRef(null);
  const [s, set] = useState(() => {
    const b = layoutBounds(doc.contacts.filter((c) => selection.has(c.id)));
    return {
      kind: 'grid',
      rows: 1,
      cols: 2,
      dx: Math.ceil(b.maxX - b.minX + 50),
      dy: Math.ceil(b.maxY - b.minY + 50),
      cx: 0,
      cy: 0,
      turns: 6,
      angle: 60,
      orient: true,
      full: true,
    };
  });
  const radial = s.kind === 'radial';
  const patch = (p) => set((prev) => ({ ...prev, ...p }));
  const trial = useMemo(
    () => replicate(doc.contacts, selection, { ...s, angle: s.full ? 360 / s.turns : s.angle }),
    [doc.contacts, selection, s]
  );
  useEffect(() => preview(ref.current, doc.contacts, selection, trial.copies, s), [trial]);
  const field = (key, label, min = -1e6, max = 1e6, unit = 'µm') => (
    <NumberField
      key={key}
      label={label}
      unit={unit}
      integer={!unit}
      min={min}
      max={max}
      step={unit === '°' ? 0.5 : 1}
      value={s[key]}
      onChange={(v) => patch({ [key]: v })}
    />
  );
  return (
    <Dialog title="Repeat selection" eyebrow="Array of sites  /  single die" close={close}>
      <div class="nd-dialog-body">
        <div class="nd-pair">
          <button aria-pressed={!radial} onClick={() => patch({ kind: 'grid' })}>
            Rectangular
          </button>
          <button aria-pressed={radial} onClick={() => patch({ kind: 'radial' })}>
            Polar
          </button>
        </div>
        <div class="nd-repeat-preview">
          <canvas ref={ref} width="1024" height="392" aria-label="Preview of repeated contacts" />
          <div>
            <span>{fmt(selection.size)} original</span>
            <span>{fmt(trial.copies.length)} new</span>
            <span>{fmt(trial.total)} total</span>
          </div>
        </div>
        <div class="nd-fields">
          {radial ? (
            <>
              {field('cx', 'Pivot X')}
              {field('cy', 'Pivot Y')}
              {field('turns', 'Instances', 2, 4096, '')}
              {!s.full && field('angle', 'Step angle', -360, 360, '°')}
            </>
          ) : (
            <>
              {field('cols', 'Columns', 1, 4096, '')}
              {field('rows', 'Rows', 1, 4096, '')}
              {field('dx', 'X step')}
              {field('dy', 'Y step')}
            </>
          )}
        </div>
        {radial && (
          <div class="nd-toggle-list">
            <Toggle label="Full circle" value={s.full} onChange={(full) => patch({ full })} />
            <Toggle label="Rotate sites" value={s.orient} onChange={(orient) => patch({ orient })} />
          </div>
        )}
        {trial.error ? (
          <p class="nd-danger" role="alert">
            {trial.error}
          </p>
        ) : (
          <p>
            Counts include the original. Copies keep site shapes and routing locks. Check carrier fit, spacing
            and extra layers after placement.
          </p>
        )}
        <div class="nd-pair">
          <button onClick={close}>Cancel</button>
          <button class="nd-primary" disabled={!!trial.error} onClick={() => apply(trial.copies)}>
            Add {fmt(trial.copies.length)} sites
          </button>
        </div>
      </div>
    </Dialog>
  );
}
