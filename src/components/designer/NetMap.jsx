import { useMemo, useState, useRef, useLayoutEffect } from 'preact/hooks';
import { Dialog, fmt } from './Fields.jsx';

const pageSize = 40;
const sorts = [
  ['channel', 'Channel'],
  ['bank', 'Bank position'],
  ['resistance', 'Highest resistance'],
  ['length', 'Longest first'],
  ['short', 'Shortest first'],
];
const states = [
  ['all', 'All nets'],
  ['pending', 'Incomplete'],
  ['conflict', 'Conflicts'],
  ['unrouted', 'Unrouted'],
  ['routed', 'Routed'],
];

function compare(a, b, field) {
  if (field === 'channel') return a.channel - b.channel;
  if (field === 'bank') return a.side.localeCompare(b.side) || a.position - b.position;
  if (a.status !== 'routed' || b.status !== 'routed')
    return Number(b.status === 'routed') - Number(a.status === 'routed') || a.channel - b.channel;
  if (field === 'short') return a.length - b.length;
  if (field === 'length') return b.length - a.length;
  return b.resistance - a.resistance;
}

export function NetMap({ result, close, follow, save, busy }) {
  const [query, setQuery] = useState(''),
    [order, setOrder] = useState('channel');
  const [layer, setLayer] = useState('all'),
    [status, setStatus] = useState('all'),
    [page, setPage] = useState(0);
  const scroll = useRef(null);
  const items = useMemo(() => {
    const pads = new Map(result.pads.map((p) => [p.contactId, p]));
    return result.routes.map((t) => ({ ...t, position: pads.get(t.contactId)?.bankPosition }));
  }, [result]);
  const planes = useMemo(() => [...new Set(items.map((t) => t.layer))].sort(), [items]);
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return items
      .filter((t) => {
        if (layer !== 'all' && t.layer !== Number(layer)) return false;
        if (status === 'pending' ? t.status === 'routed' : status !== 'all' && status !== t.status)
          return false;
        if (/^#?\d+$/.test(term)) return t.channel === Number(term.replace('#', '')) || t.contactId === term;
        return [t.contactId, t.padId, t.side + ' ' + t.position].some((v) => v.toLowerCase().includes(term));
      })
      .sort((a, b) => compare(a, b, order));
  }, [items, layer, order, query, status]);
  const change = (set) => (e) => {
    set(e.currentTarget.value);
    setPage(0);
  };
  useLayoutEffect(() => {
    scroll.current.scrollTop = 0;
  }, [page, filtered]);
  const start = page * pageSize;
  const end = Math.min(filtered.length, start + pageSize);
  return (
    <Dialog title="Net map" close={close} wide eyebrow="Connection register  /  single die">
      <div class="nd-net-filters">
        <input
          data-focus
          type="search"
          aria-label="Find a net"
          placeholder="Site, pad, bank or channel #"
          value={query}
          onInput={change(setQuery)}
        />
        <select aria-label="Net status" value={status} onChange={change(setStatus)}>
          {states.map(([key, label]) => (
            <option value={key}>{label}</option>
          ))}
        </select>
        <select aria-label="Net plane" value={layer} onChange={change(setLayer)}>
          <option value="all">All planes</option>
          {planes.map((n) => (
            <option value={String(n)}>M{n}</option>
          ))}
        </select>
        <select aria-label="Sort nets" value={order} onChange={change(setOrder)}>
          {sorts.map(([key, label]) => (
            <option value={key}>{label}</option>
          ))}
        </select>
      </div>
      <div class="nd-net-list" ref={scroll}>
        <div class="nd-net-header" aria-hidden="true">
          <span>Site / Channel</span>
          <span>Pad</span>
          <span>Bank / Pin</span>
          <span>Plane</span>
          <span>Length (µm)</span>
          <span>Trace (Ω)</span>
          <span>Status</span>
        </div>
        {filtered.slice(start, end).map((t) => (
          <button
            key={t.contactId}
            class="nd-net-row"
            data-status={t.status}
            title={t.reason || 'Show ' + t.contactId + ' to ' + t.padId}
            onClick={() => follow([t.contactId], true)}
          >
            <span>
              <b>{t.contactId}</b> #{t.channel}
            </span>
            <span>{t.padId}</span>
            <span>
              {t.side} {t.position}
            </span>
            <span>M{t.layer}</span>
            <span>{t.status === 'routed' ? fmt(t.length, 2) + ' µm' : '—'}</span>
            <span>{t.status === 'routed' ? fmt(t.resistance, 2) + ' Ω' : '—'}</span>
            <strong>{t.status} →</strong>
          </button>
        ))}
        {!filtered.length && <p class="nd-nothing">No nets match these filters.</p>}
      </div>
      <div class="nd-dialog-foot nd-net-foot">
        <div class="nd-route-actions">
          <button disabled={!page} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <button disabled={end === filtered.length} onClick={() => setPage(page + 1)}>
            Next
          </button>
        </div>
        <output>
          {filtered.length ? fmt(start + 1) + '–' + fmt(end) : '0'} of {fmt(filtered.length)}
        </output>
        <span>Choose a row to inspect the whole path. Resistance is a sheet estimate.</span>
        <button disabled={busy} onClick={() => save('nets')}>
          All nets CSV
        </button>
      </div>
    </Dialog>
  );
}
