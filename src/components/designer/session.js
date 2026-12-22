import { useEffect, useRef, useState } from 'preact/hooks';
import { PRESETS } from '../../lib/designer/catalog.js';
import { fromPreset, restoreProject, snapshot } from '../../lib/designer/project.js';
import { getShanks, getLights } from '../../lib/designer/device.js';
import { designReview } from '../../lib/designer/review.js';

const LOCAL = 'bts-interface-designer-v2',
  OLD = 'bts-interface-designer-v1';
const defaultPreset = PRESETS.find((p) => p.id === 'iris');

export function useProject(notify) {
  const [doc, setDoc] = useState(() => fromPreset(defaultPreset));
  const [selection, setSelection] = useState(new Set());
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState('');
  const [draft, setDraft] = useState(doc.pattern);
  const [live, setLive] = useState(true);
  const [fitKey, requestFit] = useState(0);
  const history = useRef({ past: [], future: [] }),
    ref = useRef(doc),
    dragStart = useRef(null);
  const oldDataFailed = useRef(false);
  const preview = useRef(null),
    lastWritten = useRef(null);
  const fit = () => requestFit((n) => n + 1);

  function put(next) {
    ref.current = next;
    setDoc(next);
  }
  function push(prev) {
    const h = history.current;
    h.past.push(prev);
    if (h.past.length > 40) h.past.shift();
    h.future = [];
  }
  function change(transform) {
    const prev = ref.current,
      next = transform(prev);
    if (prev === next) return;
    push(prev);
    put(next);
    oldDataFailed.current = false;
  }
  function dragTo(next, first) {
    if (first) {
      push(ref.current);
      dragStart.current = ref.current;
      oldDataFailed.current = false;
    }
    if (dragStart.current) put(next);
  }
  function resetTools(next) {
    setSelection(new Set());
    setDraft(next.pattern);
    setLive(!next.manual);
    fit();
  }
  function restore(direction) {
    const { past, future } = history.current;
    const source = direction === 'undo' ? past : future;
    if (!source.length) return;
    (source === past ? future : past).push(ref.current);
    const next = source.pop();
    put(next);
    resetTools(next);
  }
  function replace(next) {
    change(() => next);
    resetTools(next);
  }
  useEffect(() => {
    let restored;
    try {
      lastWritten.current = localStorage.getItem(LOCAL);
      const raw = lastWritten.current || localStorage.getItem(OLD);
      if (raw) {
        const data = JSON.parse(raw);
        restored = { ...restoreProject(data), manual: data.version === 1 || !!data.manual };
        put(restored);
        resetTools(restored);
        setSaved('Restored locally');
      }
    } catch {
      oldDataFailed.current = true;
      notify('Could not restore the local copy. Save a JSON file to keep your work.');
    }
    const url = new URL(window.location.href);
    const starter = PRESETS.find((p) => p.id === url.searchParams.get('preset'));
    if (starter) {
      if (restored) push(restored);
      const next = fromPreset(starter);
      put(next);
      resetTools(next);
      if (restored) preview.current = next;
      url.searchParams.delete('preset');
      window.history.replaceState(null, '', url.href);
      if (restored) notify('Example preview. Undo returns to your drawing. Editing replaces the local copy.');
    }
    setReady(true);
    fit();
  }, []);
  useEffect(() => {
    if (!ready || oldDataFailed.current) return;
    if (doc === preview.current) {
      setSaved('Preview');
      return;
    }
    let pending = true;
    const persist = () => {
      if (!pending) return;
      pending = false;
      try {
        const value = JSON.stringify(snapshot(doc));
        const local = localStorage.getItem(LOCAL);
        if (local !== lastWritten.current && value !== local) {
          oldDataFailed.current = true;
          setSaved('Save JSON');
          notify('Another tab changed your saved drawing. Save this version as JSON before reloading.');
          return;
        }
        if (local !== value) localStorage.setItem(LOCAL, value);
        lastWritten.current = value;
        preview.current = null;
        setSaved('Saved locally');
      } catch {
        setSaved('Save JSON to keep edits');
      }
    };
    setSaved('Saving…');
    const timer = setTimeout(persist, 450);
    window.addEventListener('pagehide', persist);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', persist);
    };
  }, [doc, ready]);
  return {
    doc,
    change,
    replace,
    ready,
    saved,
    selection,
    setSelection,
    draft,
    setDraft,
    live,
    setLive,
    fit,
    fitKey,
    dragTo,
    undo: () => restore('undo'),
    redo: () => restore('redo'),
    canUndo: !!history.current.past.length,
    canRedo: !!history.current.future.length,
  };
}

const sameDesign = (a, b) => a?.contacts === b.contacts && a?.routing === b.routing && a?.device === b.device;

export function useRouting(doc, ready, notify) {
  const [auto, setAuto] = useState(true),
    [progress, setProgress] = useState(null);
  const [candidate, setCandidate] = useState(null),
    [completed, setCompleted] = useState(null);
  const [request, setRequest] = useState(null),
    consumed = useRef(null);
  const token = useRef(0),
    active = useRef(null);
  const current = sameDesign(completed?.doc, doc) ? completed.result : null;
  const requestRun = (optimize = false) => setRequest({ optimize });
  function stop() {
    token.current++;
    active.current?.terminate();
    active.current = null;
    setProgress(null);
  }
  useEffect(() => {
    if (!ready) return;
    stop();
    const explicit = request && request !== consumed.current;
    const optimize = !!(explicit && request.optimize);
    if (!explicit && (!auto || current)) return;
    const job = token.current;
    const timer = setTimeout(
      () => {
        consumed.current = request;
        setProgress({ done: 0, total: doc.contacts.length, optimize });
        const report = (msg) => {
          stop();
          notify(msg);
        };
        try {
          const w = new Worker(new URL('../../lib/designer/worker.js', import.meta.url), { type: 'module' });
          active.current = w;
          w.onmessage = ({ data }) => {
            if (data.job !== token.current) return;
            if (data.progress) {
              setProgress({ ...data.progress, optimize });
              return;
            }
            if (data.error) {
              report('Routing stopped. ' + data.error);
              return;
            }
            const proposal = data.optimization;
            const design = proposal ? { ...doc, routing: proposal.routing } : doc;
            const result = { ...data.result, checks: data.checks };
            result.checks = designReview(design, result);
            if (proposal) setCandidate({ source: doc, proposal, result });
            else setCompleted({ doc, result });
            stop();
          };
          w.onerror = () => {
            if (token.current === job) report('The routing worker stopped. Try Route all again.');
          };
          w.postMessage({
            job,
            contacts: doc.contacts,
            routing: doc.routing,
            optimize,
            geometry: { shanks: getShanks(doc.device), lights: getLights(doc.device, doc.contacts) },
          });
        } catch (error) {
          report('Routing stopped. ' + error.message);
        }
      },
      explicit ? 0 : 175
    );
    return () => {
      clearTimeout(timer);
      token.current++;
      active.current?.terminate();
    };
  }, [doc.contacts, doc.routing, doc.device, ready, auto, request]);
  const comparison = sameDesign(candidate?.source, doc) ? candidate : null;
  return {
    auto,
    setAuto,
    progress,
    current,
    comparison,
    compare: () => requestRun(true),
    run: () => requestRun(),
    stop,
    dismiss: () => setCandidate(null),
    useTrial: (trial, change) => {
      const { proposal, result } = comparison;
      const winning = trial === proposal.best;
      const next = {
        ...doc,
        routing: winning
          ? proposal.routing
          : {
              ...doc.routing,
              bankDistance: trial.bankDistance,
              arrangement: trial.arrangement,
              order: trial.order,
            },
      };
      if (winning) setCompleted({ doc: next, result });
      change(() => next);
      setCandidate(null);
      if (!winning) requestRun();
    },
  };
}

export function useDownloads(doc, result, notify) {
  const [exporting, setExporting] = useState('');
  const ref = useRef(null);
  useEffect(() => () => ref.current?.terminate(), []);
  function save(kind) {
    if (ref.current) return;
    const finish = (message) => {
      ref.current?.terminate();
      ref.current = null;
      setExporting('');
      notify(message);
    };
    try {
      setExporting(kind);
      const w = new Worker(new URL('../../lib/designer/download-worker.js', import.meta.url), {
        type: 'module',
      });
      ref.current = w;
      w.onmessage = ({ data }) => {
        if (data.error) {
          finish(data.error);
          return;
        }
        const url = URL.createObjectURL(new Blob([data.body], { type: data.type }));
        const a = document.createElement('a');
        a.href = url;
        a.download = data.name;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        finish('Prepared ' + data.name);
      };
      w.onerror = () => finish('The export worker stopped. Try an individual layer.');
      w.postMessage({ doc, result, kind });
    } catch (e) {
      finish('Export failed. ' + e.message);
    }
  }
  return { save, exporting };
}
