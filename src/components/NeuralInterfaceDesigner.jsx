import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { PRESETS } from '../lib/designer/catalog.js';
import { MAX_CONTACTS, normalizedContact } from '../lib/designer/model.js';
import { generateArray, normalizePattern, patternSize, starterPattern } from '../lib/designer/patterns.js';
import { geometry } from '../lib/designer/device.js';
import { maskLayers } from '../lib/designer/masks.js';
import { freeId, fromPreset, matchComb } from '../lib/designer/project.js';
import { useProject, useRouting, useDownloads } from './designer/session.js';
import { FamilyGlyph, Icon, IconButton, GUIDE, fmt } from './designer/Fields.jsx';
import { Library } from './designer/Library.jsx';
import { NetMap } from './designer/NetMap.jsx';
import { Replicate } from './designer/Replicate.jsx';
import { Ledger, Checks, Files, Import, Comparison } from './designer/Review.jsx';
import Controls from './designer/Controls.jsx';
import Drawing from './designer/Drawing.jsx';
import '../styles/interface-designer.css';

const defaults = {
  grid: 10,
  snap: true,
  showGrid: true,
  rulers: true,
  showContacts: true,
  showTraces: true,
  showSubstrate: true,
  showAirwires: true,
  showLights: true,
  showChannels: true,
  showGel: true,
  labels: false,
  layer: 0,
  marks: true,
};
const modes = [
  ['plan', '2D plan'],
  ['volume', '3D view'],
  ['mask', 'Masks'],
];
const families = [
  ['surface', 'Surface'],
  ['penetrating', 'Penetrating'],
];

export default function NeuralInterfaceDesigner() {
  const [dialog, setDialog] = useState(''),
    [message, notify] = useState('');
  const [mode, setMode] = useState('plan'),
    [tab, setTab] = useState('array');
  const [options, setOptions] = useState(defaults),
    [tool, setTool] = useState('select');
  const [expanded, expand] = useState(false),
    [focus, setFocus] = useState(null);
  const [maskKey, setMaskKey] = useState('review'),
    [Volume, setVolume] = useState(null);
  const session = useProject(notify);
  const {
    doc,
    change,
    replace,
    ready,
    selection,
    setSelection,
    draft,
    setDraft,
    live,
    setLive,
    undo,
    redo,
    fit,
  } = session;
  const routing = useRouting(doc, ready, notify);
  const { current: result, progress, comparison } = routing;
  const { save, exporting } = useDownloads(doc, result, notify);
  const importing = useRef(null);
  const nameField = useRef(null);
  useEffect(() => () => importing.current?.terminate(), []);
  const saveCurrent = useRef(save);
  saveCurrent.current = save;
  const g = useMemo(() => geometry(doc, result), [doc.contacts, doc.routing, doc.device, result]);
  const layers = useMemo(() => maskLayers(doc, result, g), [g]);
  const selectedMask = layers.some((l) => l.key === maskKey) ? maskKey : 'review';
  const space = useRef(false),
    files = useRef(null),
    root = useRef(null),
    last = useRef({});
  const active = PRESETS.find((p) => p.id === doc.presetId);
  const family = doc.device.family;
  const close = () => setDialog('');
  const show = (key) => {
    notify('');
    setDialog(key);
  };
  const patchOptions = (patch) => setOptions((prev) => ({ ...prev, ...patch }));

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => notify(''), 6000);
    return () => clearTimeout(timer);
  }, [message]);
  useEffect(() => {
    if (options.layer > doc.routing.layers) patchOptions({ layer: 0 });
  }, [doc.routing.layers]);
  useEffect(() => {
    if (mode === 'volume' && !Volume) {
      import('./DesignerVolume.jsx')
        .then((m) => setVolume(() => m.default))
        .catch(() => {
          setMode('plan');
          notify('Could not load the 3D viewer. Reload to retry.');
        });
    }
  }, [mode]);
  useEffect(() => {
    if (!expanded) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = old;
    };
  }, [expanded]);
  useEffect(() => {
    const release = () => {
      space.current = false;
    };
    window.addEventListener('blur', release);
    return () => window.removeEventListener('blur', release);
  }, []);

  function load(next) {
    last.current[family] = doc;
    replace(next);
    close();
    setTool('select');
    setTab('array');
    setOptions((prev) => ({ ...defaults, grid: prev.grid, snap: prev.snap, showGrid: prev.showGrid }));
    setFocus(null);
    setMaskKey('review');
    if (expanded) root.current.scrollTop = 0;
  }
  function loadPreset(p) {
    load(fromPreset(p));
  }
  function chooseFamily(key) {
    if (key === family) return;
    load(
      last.current[key] || fromPreset(PRESETS.find((p) => p.id === (key === 'surface' ? 'iris' : 'quill')))
    );
  }
  function nextPreset(delta) {
    const list = PRESETS.filter((p) => p.device.family === family);
    const i = list.indexOf(active);
    loadPreset(list[(i + delta + list.length) % list.length]);
  }

  function generate(add, p = draft) {
    const total = patternSize(p) + (add ? doc.contacts.length : 0);
    if (!total || total > MAX_CONTACTS) {
      notify('Choose a pattern with 1–4,096 sites in total.');
      return;
    }
    const extra = generateArray(p, add ? freeId(doc.contacts) : 1);
    change((prev) => ({
      ...prev,
      pattern: p,
      manual: add,
      contacts: add ? prev.contacts.concat(extra) : extra,
      device: add ? prev.device : matchComb(prev.device, p, prev.pattern),
    }));
    setLive(!add);
    setDraft(p);
    setSelection(new Set(add ? extra.map((c) => c.id) : []));
    setTool('select');
    setFocus(null);
    fit();
    if (add) notify(`Added ${extra.length} sites. Drag the selected pattern or use Edit to move it.`);
  }
  function patternEdit(key, value) {
    const p = key === 'layout' ? starterPattern(value, draft) : normalizePattern({ ...draft, [key]: value });
    p.inner = Math.min(p.w - 0.5, p.inner);
    setDraft(p);
    if (live) {
      if (patternSize(p) > MAX_CONTACTS) {
        setLive(false);
        notify('This pattern exceeds the site limit. The drawing is unchanged.');
      } else generate(false, p);
    }
  }
  function editContacts(contacts) {
    if (contacts.length > MAX_CONTACTS) {
      notify('This edit exceeds 4,096 sites.');
      return;
    }
    change((prev) => ({ ...prev, contacts, manual: true }));
    setLive(false);
  }
  function edit(fn) {
    if (!selection.size) return;
    editContacts(doc.contacts.map((c) => (selection.has(c.id) ? normalizedContact(fn(c)) : c)));
  }
  function place(p) {
    if (doc.contacts.length >= MAX_CONTACTS) {
      notify('The 4,096-site limit has been reached.');
      return;
    }
    const c = normalizedContact({
      ...draft,
      ...p,
      id: 'E' + freeId(doc.contacts),
      rotation: draft.contactRotation,
    });
    editContacts(doc.contacts.concat(c));
    setSelection(new Set([c.id]));
  }
  function duplicate() {
    if (!selection.size) return;
    if (doc.contacts.length + selection.size > MAX_CONTACTS) {
      notify('The copies would exceed 4,096 sites.');
      return;
    }
    const sites = doc.contacts.filter((c) => selection.has(c.id));
    const start = freeId(doc.contacts),
      shift = Math.max(options.grid, ...sites.map((c) => c.w + doc.routing.minGap));
    const copies = sites.map((c, i) =>
      normalizedContact({ ...c, x: c.x + shift, y: c.y + shift, id: 'E' + (start + i) })
    );
    editContacts(doc.contacts.concat(copies));
    setSelection(new Set(copies.map((c) => c.id)));
  }
  function remove() {
    if (!selection.size) return;
    editContacts(doc.contacts.filter((c) => !selection.has(c.id)));
    setSelection(new Set());
  }
  function focusSites(ids, net = false) {
    setMode('plan');
    setTool('select');
    setFocus({ ids, net });
    patchOptions({ layer: 0, showContacts: true, ...(net ? { showTraces: true, showAirwires: true } : {}) });
  }
  function inspect(ids, net = false) {
    close();
    focusSites(ids, net);
    setSelection(new Set(ids));
    setTab('edit');
    root.current?.querySelector('.nd-stage')?.scrollIntoView({ block: 'nearest' });
  }
  function openFile(file) {
    if (!file) return;
    close();
    importing.current?.terminate();
    const finish = () => {
      importing.current?.terminate();
      importing.current = null;
    };
    const fail = (message) => {
      finish();
      notify('Import stopped. ' + message);
    };
    try {
      const worker = new Worker(new URL('../lib/designer/import-worker.js', import.meta.url), {
        type: 'module',
      });
      importing.current = worker;
      notify('Reading ' + file.name + '…');
      worker.onmessage = ({ data }) => {
        if (importing.current !== worker) return;
        if (data.error) {
          fail(data.error);
          return;
        }
        finish();
        const next = { ...doc, ...data.design };
        load(next);
        notify('Imported ' + next.contacts.length + ' sites. Undo to restore the previous drawing.');
      };
      worker.onerror = () => {
        if (importing.current === worker) fail('Could not read the design file.');
      };
      worker.postMessage(file);
    } catch (e) {
      fail(e.message);
    }
  }
  function keyDown(e) {
    if (dialog || comparison || e.target.closest('dialog') || e.altKey) return;
    const mod = e.metaKey || e.ctrlKey,
      k = e.key.toLowerCase();
    if (mod && k === 's') {
      e.preventDefault();
      if (e.target.tagName === 'INPUT') e.target.blur();
      requestAnimationFrame(() => saveCurrent.current('json'));
      return;
    }
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (mod) {
      if (k === 'z') {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
      }
      if (k === 'y') {
        e.preventDefault();
        redo();
      }
      if (k === 'a') {
        e.preventDefault();
        setSelection(new Set(doc.contacts.map((c) => c.id)));
      }
      if (k === 'd') {
        e.preventDefault();
        duplicate();
      }
      return;
    }
    if (k === 'escape') {
      if (expanded) expand(false);
      else {
        setSelection(new Set());
        setTool('select');
      }
      return;
    }
    if (e.target.closest('.nd-volume')) return;
    if (k === 'delete' || k === 'backspace') {
      e.preventDefault();
      remove();
    }
    if (k === ' ' && e.target.tagName === 'CANVAS') {
      e.preventDefault();
      space.current = true;
    }
    if (k === 'f') fit();
    const pick = { v: 'select', p: 'add', h: 'pan', r: 'measure' }[k];
    if (pick) {
      setMode('plan');
      setTool(pick);
    }
    if (selection.size && ['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) {
      e.preventDefault();
      const step = (options.snap ? options.grid : 1) * (e.shiftKey ? 10 : 1);
      edit((c) => ({
        ...c,
        x: c.x + (k === 'arrowleft' ? -step : k === 'arrowright' ? step : 0),
        y: c.y + (k === 'arrowup' ? -step : k === 'arrowdown' ? step : 0),
      }));
    }
  }
  const common = {
    ...session,
    doc,
    result,
    checks: result?.checks,
    g,
    layers,
    options,
    patchOptions,
    mode,
    setMode,
    tab,
    setTab,
    tool,
    setTool,
    focus,
    focusSites,
    patternEdit,
    generate,
    edit,
    duplicate,
    remove,
    place,
    grid: options.grid,
    space,
    replicate: () => show('replicate'),
    maskKey: selectedMask,
    setMaskKey,
    save,
    exporting,
    busy: !!progress,
    optimize: routing.compare,
  };
  return (
    <div
      class={'nd' + (expanded ? ' nd-focus' : '')}
      ref={root}
      onKeyDown={keyDown}
      onKeyUp={(e) => {
        if (e.key === ' ') space.current = false;
      }}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) e.preventDefault();
      }}
      onDrop={(e) => {
        e.preventDefault();
        openFile(e.dataTransfer.files[0]);
      }}
    >
      <div class="nd-docbar">
        <div class="nd-families" role="group" aria-label="Interface type">
          {families.map(([id, label]) => (
            <button key={id} aria-pressed={family === id} onClick={() => chooseFamily(id)}>
              <FamilyGlyph family={id} />
              {label}
            </button>
          ))}
        </div>
        <button class="nd-catalog" onClick={() => show('library')}>
          <Icon name="catalog" />
          Catalog <small>{PRESETS.length}</small>
        </button>
        <div class="nd-name">
          <IconButton name="back" title="Previous preset" onClick={() => nextPreset(-1)} />
          <input
            aria-label="Design name"
            key={doc.name}
            maxLength={100}
            value={nameField.current?.value ?? doc.name}
            onFocus={(e) => {
              nameField.current = e.currentTarget;
            }}
            onBlur={() => {
              nameField.current = null;
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
            onChange={(e) => {
              const name = e.currentTarget.value.trim() || 'Untitled interface';
              change((prev) => ({ ...prev, name }));
            }}
          />
          <IconButton name="next" title="Next preset" onClick={() => nextPreset(1)} />
        </div>
        <div class="nd-doc-actions">
          <button onClick={() => show('import')}>
            <Icon name="import" />
            Import
          </button>
          <button
            onClick={() => save('json')}
            disabled={!!exporting}
            title="Save editable JSON (Ctrl / Cmd + S)"
          >
            <Icon name="save" />
            Save
          </button>
          <button class="nd-primary" onClick={() => show('files')}>
            <Icon name="export" />
            Export
          </button>
        </div>
        <input
          hidden
          type="file"
          accept=".json,.csv,.zip,application/json,text/csv,application/zip"
          ref={files}
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = '';
            openFile(file);
          }}
        />
      </div>
      <div class="nd-workspace">
        <Controls {...common} />
        <section class="nd-stage">
          <div class="nd-stagebar">
            <div class="nd-modes" role="group" aria-label="Drawing view">
              {modes.map(([key, label]) => (
                <button key={key} onClick={() => setMode(key)} aria-pressed={mode === key}>
                  {label}
                </button>
              ))}
            </div>
            <div class="nd-command">
              <IconButton name="undo" title="Undo" disabled={!session.canUndo} onClick={undo} />
              <IconButton name="redo" title="Redo" disabled={!session.canRedo} onClick={redo} />
              <IconButton
                name="duplicate"
                title="Duplicate selection"
                disabled={!selection.size}
                onClick={duplicate}
              />
              <IconButton name="trash" title="Delete selection" disabled={!selection.size} onClick={remove} />
              <IconButton
                name={expanded ? 'exit' : 'focus'}
                title={expanded ? 'Exit focus view' : 'Focus view'}
                onClick={() => expand(!expanded)}
              />
            </div>
          </div>
          <div class="nd-field-of-view">
            {mode === 'volume' ? (
              Volume ? (
                <Volume
                  doc={doc}
                  result={result}
                  options={options}
                  selection={selection}
                  onSelect={setSelection}
                  onPlan={() => setMode('plan')}
                />
              ) : (
                <span class="nd-empty">Preparing 3D view…</span>
              )
            ) : (
              <Drawing {...common} editTab={() => setTab('edit')} onInspect={() => setTab('edit')} />
            )}
            {message && !dialog && (
              <button class="nd-message" role="status" onClick={() => notify('')}>
                {message}
                <Icon name="close" size={14} />
              </button>
            )}
          </div>
          <div class="nd-captionbar">
            <span class="nd-cap">{fmt(doc.contacts.length)} sites</span>
            <span>
              Frame {fmt(g.bounds.maxX - g.bounds.minX)} × {fmt(g.bounds.maxY - g.bounds.minY)} µm
            </span>
            <span>{exporting ? 'Preparing file…' : session.saved}</span>
          </div>
        </section>
        <Ledger {...common} {...routing} result={result} show={show} goToLayer={setMaskKey} />
      </div>
      <div class="nd-foot">
        <span>Concept geometry · Review drawings require independent process checks.</span>
        <a href={GUIDE}>Designer’s guide →</a>
      </div>
      {dialog === 'library' && <Library active={active?.id} close={close} load={loadPreset} />}
      {dialog === 'replicate' && (
        <Replicate
          doc={doc}
          selection={selection}
          close={close}
          apply={(copies) => {
            editContacts(doc.contacts.concat(copies));
            close();
            setSelection(new Set(copies.map((c) => c.id)));
            setMode('plan');
            setTool('select');
            setFocus(null);
            fit();
          }}
        />
      )}
      {dialog === 'nets' && result && (
        <NetMap result={result} close={close} follow={inspect} save={save} busy={!!exporting} />
      )}
      {dialog === 'checks' && result && <Checks doc={doc} result={result} close={close} jump={inspect} />}
      {dialog === 'import' && <Import close={close} choose={() => files.current.click()} save={save} />}
      {dialog === 'files' && (
        <Files
          {...common}
          close={close}
          message={message}
          openVolume={() => {
            close();
            setMode('volume');
          }}
          showMask={() => {
            close();
            setMode('mask');
          }}
        />
      )}
      {comparison && (
        <Comparison
          doc={doc}
          comparison={comparison}
          close={routing.dismiss}
          apply={(trial) => {
            routing.useTrial(trial, change);
            fit();
            notify('Routing settings applied. Undo to restore the previous bank map.');
          }}
        />
      )}
    </div>
  );
}
