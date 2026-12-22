import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { fitView, renderCanvas, renderMask } from '../../lib/designer/canvas.js';
import { clamp, hitContact, normalizedContact, snap, layoutBounds } from '../../lib/designer/model.js';
import { reticle } from '../../lib/designer/masks.js';
import { extend } from '../../lib/designer/device.js';
import { IconButton, fmt, Toggle } from './Fields.jsx';

const cursor = { select: 'default', pan: 'grab', add: 'crosshair', measure: 'crosshair' };
const empty = { x: 0, y: 0, scale: 0.1 };
const tools = [
  ['select', 'Select or move (V)'],
  ['pan', 'Pan (H)'],
  ['add', 'Place contact (P)'],
  ['measure', 'Measure distance (R)'],
];
const hints = {
  select: 'Drag to select · Space to pan',
  pan: 'Drag to pan · Wheel to zoom',
  measure: 'Drag between two points',
  add: 'Click to place a site',
};
function scaled(v, factor, cx = 0, cy = 0) {
  const scale = clamp(v.scale * factor, 0.000001, 120);
  return { scale, x: cx - ((cx - v.x) * scale) / v.scale, y: cy - ((cy - v.y) * scale) / v.scale };
}

export default function Drawing({
  doc,
  result,
  selection,
  setSelection,
  fitKey,
  focus,
  tool,
  setTool,
  dragTo,
  setLive,
  g,
  layers,
  mode,
  maskKey,
  options,
  patchOptions,
  draft,
  place,
  space,
  editTab,
  onInspect,
}) {
  const canvas = useRef(null),
    drag = useRef(null),
    status = useRef(null),
    pointers = useRef(new Map());
  const [view, setView] = useState(empty),
    [hover, setHover] = useState(''),
    [box, setBox] = useState(null);
  const [measure, setMeasure] = useState(null),
    [ghost, setGhost] = useState(null);
  const mask = mode === 'mask';
  const map = useMemo(() => new Map((result?.routes ?? []).map((t) => [t.contactId, t])), [result]);
  const visible = (c) =>
    options.showContacts && (!options.layer || (map.get(c.id)?.layer || c.layer || 1) === options.layer);
  const interactions = useRef(null);
  const autoFit = useRef(true);
  const bounds = mask ? reticle(g.bounds, doc.repeat).box : g.bounds;

  function fit(b = bounds, part = false) {
    if (!canvas.current) return;
    autoFit.current = !part;
    setView(fitView(canvas.current.getBoundingClientRect(), b, part ? 0.64 : mask ? 0.9 : 0.86));
  }
  function zoom(factor) {
    autoFit.current = false;
    setView((v) => scaled(v, factor));
  }
  useLayoutEffect(() => {
    fit();
    setMeasure(null);
  }, [fitKey, mode, doc.repeat]);
  useLayoutEffect(() => {
    if (!focus || mask) return;
    const ids = new Set(focus.ids);
    const contacts = doc.contacts.filter((c) => ids.has(c.id));
    if (!contacts.length) return;
    const pads = focus.net ? g.pads.filter((p) => ids.has(p.contactId)) : [];
    const box = layoutBounds(contacts, pads, Math.max(8, contacts[0].w));
    if (focus.net) {
      for (const id of ids) for (const p of map.get(id)?.points ?? []) extend(box, p.x, p.y);
    }
    fit(box, true);
  }, [focus]);
  useEffect(() => {
    if (tool !== 'measure') setMeasure(null);
    setGhost(null);
    setHover('');
  }, [tool, mode]);
  useEffect(() => {
    const el = canvas.current;
    const observer = new ResizeObserver(() => {
      if (autoFit.current) interactions.current.fit();
      else interactions.current.draw();
    });
    observer.observe(el);
    const wheel = (e) => {
      e.preventDefault();
      autoFit.current = false;
      const rect = el.getBoundingClientRect(),
        x = e.clientX - rect.left - rect.width / 2,
        y = e.clientY - rect.top - rect.height / 2;
      const factor = Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1) * 0.0016, -1, 1));
      setView((v) => scaled(v, factor, x, y));
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      observer.disconnect();
      el.removeEventListener('wheel', wheel);
    };
  }, []);
  function draw() {
    if (!canvas.current) return;
    if (mask) renderMask(canvas.current, doc, g, layers, maskKey, view);
    else
      renderCanvas(canvas.current, {
        doc,
        result,
        g,
        layers,
        selection,
        view,
        options,
        box,
        measure,
        hover,
        ghost,
      });
  }
  interactions.current = { draw, fit };
  useLayoutEffect(() => {
    if (autoFit.current && !drag.current) fit();
  }, [bounds.minX, bounds.maxX, bounds.minY, bounds.maxY]);
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [doc, result, selection, view, options, box, measure, hover, ghost, mode, maskKey]);

  function point(e) {
    const rect = canvas.current.getBoundingClientRect();
    return {
      x: (e.clientX - rect.x - rect.width / 2 - view.x) / view.scale,
      y: (e.clientY - rect.y - rect.height / 2 - view.y) / view.scale,
    };
  }
  function snapTo(p) {
    return options.snap ? { x: snap(p.x, options.grid), y: snap(p.y, options.grid) } : p;
  }
  function hit(p) {
    return doc.contacts.findLast((c) => visible(c) && hitContact(c, p.x, p.y));
  }
  function target(p) {
    const c = hit(p);
    return c ? { x: c.x, y: c.y } : snapTo(p);
  }
  function pinch() {
    const [a, b] = [...pointers.current.values()];
    const rect = canvas.current.getBoundingClientRect();
    return {
      x: (a.x + b.x - rect.width) / 2 - rect.x,
      y: (a.y + b.y - rect.height) / 2 - rect.y,
      span: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    };
  }
  function down(e) {
    if (e.button > 2) return;
    const el = canvas.current;
    e.preventDefault();
    el.focus({ preventScroll: true });
    el.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size >= 2) {
      setBox(null);
      drag.current = { kind: 'pinch', origin: pinch(), view };
      return;
    }
    const p = point(e);
    if (mask || tool === 'pan' || space.current || e.button) {
      drag.current = { kind: 'pan', x: e.clientX, y: e.clientY, view };
      return;
    }
    if (tool === 'measure') {
      const a = target(p);
      setMeasure([a, a]);
      drag.current = { kind: 'measure', origin: a };
      return;
    }
    if (tool === 'add') {
      if (e.pointerType === 'touch') drag.current = { kind: 'place' };
      else place(snapTo(p));
      return;
    }
    const c = hit(p);
    if (!c) {
      drag.current = { kind: 'box', origin: p, previous: e.shiftKey ? selection : new Set() };
      if (!e.shiftKey) setSelection(new Set());
      return;
    }
    const ids = new Set(selection);
    if (e.shiftKey) ids.has(c.id) ? ids.delete(c.id) : ids.add(c.id);
    else if (!ids.has(c.id)) {
      ids.clear();
      ids.add(c.id);
    }
    setSelection(ids);
    if (ids.has(c.id)) drag.current = { kind: 'move', origin: p, ids, doc, changed: false };
  }
  function move(e) {
    const p = point(e),
      state = drag.current;
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (status.current) status.current.textContent = fmt(p.x) + ', ' + fmt(p.y) + ' µm';
    if (!state) {
      if (mask) return;
      const c = hit(p);
      let id = c?.id;
      if (!id && options.showTraces && result) {
        id = result.pads.find(
          (a) =>
            (!options.layer || a.layer === options.layer) &&
            Math.abs(p.x - a.x) <= a.w / 2 &&
            Math.abs(p.y - a.y) <= a.h / 2
        )?.contactId;
      }
      setHover(id || '');
      if (tool === 'add')
        setGhost(normalizedContact({ ...draft, ...snapTo(p), rotation: draft.contactRotation }));
      return;
    }
    if (state.kind === 'pinch' && pointers.current.size >= 2) {
      autoFit.current = false;
      const a = state.origin,
        b = pinch(),
        next = scaled(state.view, b.span / a.span, a.x, a.y);
      setView({ ...next, x: next.x + b.x - a.x, y: next.y + b.y - a.y });
    }
    if (state.kind === 'pan') {
      autoFit.current = false;
      setView({
        ...state.view,
        x: state.view.x + e.clientX - state.x,
        y: state.view.y + e.clientY - state.y,
      });
    }
    if (state.kind === 'measure') setMeasure([state.origin, target(p)]);
    if (state.kind === 'move') {
      const delta = snapTo({ x: p.x - state.origin.x, y: p.y - state.origin.y });
      if (!delta.x && !delta.y && !state.changed) return;
      if (!state.changed && Math.hypot(delta.x, delta.y) * view.scale < 2) return;
      autoFit.current = false;
      const contacts = state.doc.contacts.map((c) =>
        state.ids.has(c.id) ? normalizedContact({ ...c, x: c.x + delta.x, y: c.y + delta.y }) : c
      );
      dragTo({ ...state.doc, manual: true, contacts }, !state.changed);
      state.changed = true;
      setLive(false);
    }
    if (state.kind === 'box') {
      const a = state.origin;
      state.box = {
        x: Math.min(p.x, a.x),
        y: Math.min(p.y, a.y),
        w: Math.abs(p.x - a.x),
        h: Math.abs(p.y - a.y),
      };
      setBox(state.box);
    }
  }
  function up(e) {
    pointers.current.delete(e.pointerId);
    const state = drag.current;
    if (state?.kind === 'place' && e.type === 'pointerup') place(snapTo(point(e)));
    if (state?.kind === 'box' && state.box) {
      const b = state.box,
        ids = new Set(state.previous);
      for (const c of doc.contacts)
        if (visible(c) && c.x >= b.x && c.x <= b.x + b.w && c.y >= b.y && c.y <= b.y + b.h) ids.add(c.id);
      setSelection(ids);
    }
    drag.current = null;
    setBox(null);
  }
  const route = map.get(hover);
  return (
    <>
      <canvas
        ref={canvas}
        tabIndex={0}
        class="nd-plan"
        style={{ cursor: mask ? 'grab' : hover && tool === 'select' ? 'move' : cursor[tool] }}
        aria-label={
          mask
            ? 'Mask preview. Drag to pan, scroll to zoom.'
            : 'Interface plan. Drag sites or select a region. Use Edit for numeric placement.'
        }
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onContextMenu={(e) => e.preventDefault()}
        onPointerLeave={() => {
          setHover('');
          setGhost(null);
          if (status.current) status.current.textContent = '';
        }}
        onDblClick={(e) => {
          const c = !mask && hit(point(e));
          if (c && tool === 'select') {
            setSelection(new Set([c.id]));
            editTab();
          } else fit();
        }}
      />
      <div class="nd-tools">
        {!mask && (
          <div>
            {tools.map(([id, title]) => (
              <IconButton
                key={id}
                name={id}
                title={title}
                onClick={() => setTool(id)}
                aria-pressed={tool === id}
              />
            ))}
          </div>
        )}
        <div>
          <IconButton name="minus" title="Zoom out" onClick={() => zoom(1 / 1.35)} />
          <IconButton name="fit" title="Fit drawing (F)" onClick={() => fit()} />
          <IconButton name="plus" title="Zoom in" onClick={() => zoom(1.35)} />
        </div>
      </div>
      {!mask && hover && (
        <span class="nd-id">
          {hover}
          {route &&
            ` · M${route.layer} · ${route.status === 'routed' ? fmt(route.length) + ' µm / ' + fmt(route.resistance) + ' Ω' : route.status}`}
        </span>
      )}
      {!doc.contacts.length && !mask && <span class="nd-empty">Generate an array or place a contact.</span>}
      <div class="nd-scale">
        {!mask && <Toggle label="Snap" value={options.snap} onChange={(snap) => patchOptions({ snap })} />}
        {!mask && (
          <select
            aria-label="Snap interval"
            value={String(options.grid)}
            onChange={(e) => patchOptions({ grid: +e.currentTarget.value })}
          >
            {[...new Set([0.1, 0.5, 1, 2, 5, 10, 20, 25, 50, 100, 250, 500, options.grid])]
              .sort((a, b) => a - b)
              .map((n) => (
                <option value={n}>{n} µm</option>
              ))}
          </select>
        )}
        <span class="nd-coord" ref={status} />
        {!!selection.size && !mask && <button onClick={onInspect}>Edit {selection.size} selected</button>}
        {!selection.size && !mask && <span class="nd-hint">{hints[tool]}</span>}
        {mask && (
          <span>
            {maskKey === 'review' ? 'Composite' : maskKey} · {doc.repeat.rows * doc.repeat.columns}×
          </span>
        )}
      </div>
    </>
  );
}
