import { metrics, evidenceStatus } from './device-evidence.mjs';
import { downloadCatalogCsv } from './catalog-csv.js';

const root = document.querySelector('#registry-compare');
const $ = selector => root.querySelector(selector);
const form = $('form');
const controls = [...form.querySelectorAll('[name]')];
const filters = $('.filter-toggle');
filters.addEventListener('click',() => filters.setAttribute('aria-expanded', String(filters.getAttribute('aria-expanded') !== 'true')));
const list = $('[data-list]');
const body = list.querySelector('tbody');
const matrix = $('#compare-matrix');
const toggle = $('[data-compare]');
const message = $('[data-message]');
const selected = new Set();
const limit = 4;
const missing = { status: 'unverified', label: 'Not yet verified', numeric: null, sources: [] };
const normalize = text => text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/μ/g,'u').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const rows = [...body.rows].map(node => {
  const d = JSON.parse(node.dataset.row);
  const search = normalize([d.title,d.slug,d.deviceId,d.developer,d.interfaceClass,d.interfaceLabel,
    ...d.targets,...d.functions,...d.tags].join(' '));
  return { ...d, node, search, checkbox: node.querySelector('input') };
});
const bySlug = new Map(rows.map(d => [d.slug,d]));
const params = new URLSearchParams(location.search);
for (const control of controls) {
  const value = params.get(control.name);
  if (control.type === 'checkbox') control.checked = value === '1';
  else if (control.options) control.selectedIndex = Math.max(0,[...control.options].findIndex(opt => opt.value === value));
  else control.value = value ?? '';
}
for (const slug of params.getAll('device')) {
  if (bySlug.has(slug) && selected.size < limit) selected.add(slug);
}
let sideBySide = params.get('view') === 'compare' && selected.size > 0;
let visible = [];
let current = '';
const picked = () => [...selected].map(slug => bySlug.get(slug));
function syncLink() {
  const url = new URL(location.href);
  const state = url.searchParams;
  for (const c of controls) {
    const value = c.type === 'checkbox' ? (c.checked ? '1' : '') : c.value;
    if (value && !(c.options && !c.selectedIndex)) state.set(c.name,value);
    else state.delete(c.name);
  }
  state.delete('device');
  for (const slug of selected) state.append('device',slug);
  if (sideBySide) state.set('view','compare');
  else state.delete('view');
  if (url.href !== location.href) history.replaceState(null,'',url);
  message.textContent = '';
}
function el(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text ?? '';
  return node;
}
function link(title, href) {
  const a = el('a',title);
  a.href = href;
  return a;
}
function renderEvidence(cell, item, device, compact = false) {
  const hasValue = ['reported','inferred'].includes(item.status);
  const status = (evidenceStatus[item.status] ?? 'Awaiting review') +
    (hasValue && item.numeric == null ? ' · Unplotted' : '');
  cell.replaceChildren(el('span',status));
  const context = item.note || (!compact ? device.configuration : '');
  if (context && context !== device.title) cell.append(' · ',context);
  if (!item.sources.length) return;
  const refs = el('details');
  refs.append(el('summary', item.sources.length === 1 ? 'Source' : item.sources.length + ' sources'));
  if (!compact && item.note && device.configuration && device.configuration !== item.note) {
    refs.append(el('p',device.configuration));
  }
  for (const {url, title, locator} of item.sources) {
    const a = link(title + ' ↗',url);
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    const p = el('p');
    p.append(a);
    if (locator) p.append(' · ',locator);
    refs.append(p);
  }
  cell.append(refs);
}
function showList() {
  const f = Object.fromEntries(new FormData(form));
  const key = f.metric;
  const metric = metrics[key];
  const activeFilters = Object.keys(f).filter(k => k !== 'metric' && k !== 'q' && f[k]);
  filters.textContent = 'Filters and order' + (activeFilters.length ? ' (' + activeFilters.length + ')' : '');
  const tokens = normalize(f.q).split(' ');
  const amount = d => {
    const v = d.fields[key];
    return v && (v.status !== 'inferred' || f.estimates) ? v.numeric : null;
  };
  const allowed = d => {
    const status = d.fields[key]?.status;
    switch (f.evidence) {
      case 'plotted': return amount(d) != null;
      case 'unknown': return !status || status === 'not-reported';
      case 'na': return status === 'not-applicable';
      case '': return true;
      default: return status === f.evidence;
    }
  };
  const sorted = [...rows].sort((a,b) => {
    const pinned = Number(selected.has(b.slug)) - Number(selected.has(a.slug));
    if (pinned) return pinned;
    if (f.sort !== 'name') {
      const x = amount(a), y = amount(b);
      if (x == null && y != null) return 1;
      if (y == null && x != null) return -1;
      if (x !== y) return f.sort === 'asc' ? x - y : y - x;
    }
    return a.title.localeCompare(b.title);
  });
  visible = sorted.filter(d => (!f.interface || f.interface === d.interfaceClass)
    && (!f.target || d.targets.includes(f.target)) && (!f.stage || d.stage === f.stage)
    && (!f.function || d.functions.includes(f.function)) && tokens.every(t => d.search.includes(t)) && allowed(d));
  const shown = new Set(visible);
  const values = visible.map(amount).filter(v => v != null);
  const max = Math.max(0,...values);
  const scale = f.log ? v => Math.log10(1 + v) : v => v;
  $('[data-caption]').textContent = $('[data-column]').textContent = metric.label;
  $('[data-definition]').textContent = metric.definition;
  $('[data-count]').textContent = visible.length + ' of ' + rows.length + ' devices · ' + values.length +
    ' plotted' + (max ? ' · Max ' + max.toLocaleString('en-US',{maximumSignificantDigits:9}) + ' ' + metric.unit : '') +
    (f.log ? ' · log₁₀(1 + value)' : '');
  $('[data-empty]').hidden = !!visible.length;
  $('[data-export]').disabled = !visible.length;
  const batch = document.createDocumentFragment();
  for (const d of sorted) {
    const {node} = d;
    node.hidden = !shown.has(d);
    const item = d.fields[key] ?? missing;
    if (key !== current) {
      node.cells[2].textContent = item.label;
      node.cells[2].classList.toggle('unavailable',!['reported','inferred'].includes(item.status));
      renderEvidence(node.cells[4],item,d);
    }
    const bars = node.cells[3];
    if (!node.hidden) {
      const n = amount(d);
      bars.replaceChildren();
      if (n != null && max > 0) {
        const bar = el('span');
        bar.className = item.status === 'inferred' ? 'bar inferred' : 'bar';
        bar.style.width = (100 * scale(n) / scale(max)) + '%';
        bar.setAttribute('aria-hidden','true');
        bars.append(bar);
      } else bars.textContent = '—';
    }
    batch.append(node);
  }
  current = key;
  body.append(batch);
}
function showMatrix() {
  const devices = picked();
  const table = matrix.querySelector('table');
  table.replaceChildren();
  table.style.setProperty('--columns', devices.length);
  const head = table.createTHead().insertRow();
  head.append(el('th','Specification'));
  for (const d of devices) {
    const th = el('th');
    th.scope = 'col';
    th.append(link(d.title,d.url));
    head.append(th);
  }
  const grid = table.createTBody();
  function addRow(label, content) {
    const row = grid.insertRow();
    const th = el('th',label);
    th.scope = 'row';
    row.append(th);
    for (const d of devices) content(row.insertCell(),d);
  }
  for (const [label,field] of [['Developer','developer'],['Interface','interfaceLabel'],['Target','targets'],
    ['Function','functions'],['Stage','stage'],['Configuration','configuration']]) {
    addRow(label,(cell,d) => {
      const value = d[field];
      cell.textContent = (Array.isArray(value) ? value.join(' / ') : value) || '—';
    });
  }
  for (const [key, metric] of Object.entries(metrics)) {
    if (!devices.some(d => d.fields[key])) continue;
    addRow(metric.label,(cell,d) => {
      const item = d.fields[key];
      if (!item) { cell.textContent = missing.label; cell.className = 'unavailable'; return; }
      const details = el('details');
      const note = el('div');
      renderEvidence(note,item,d,true);
      const sources = note.querySelector('details');
      if (sources) sources.open = true;
      details.append(el('summary',item.label),note);
      cell.append(details);
    });
  }
}
function updateSelection() {
  if (!selected.size) sideBySide = false;
  form.hidden = sideBySide;
  matrix.hidden = !sideBySide;
  list.hidden = sideBySide;
  $('.compare-picks').hidden = !selected.size;
  toggle.textContent = sideBySide ? 'Back to list' : 'Compare selected (' + selected.size + '/' + limit + ')';
  toggle.setAttribute('aria-expanded', String(sideBySide));
  const picks = $('[data-picks]');
  picks.replaceChildren();
  for (const d of picked()) {
    const button = el('button',d.title + ' ×');
    button.setAttribute('aria-label','Remove ' + d.title);
    button.title = 'Remove ' + d.title;
    button.addEventListener('click',() => {
      selected.delete(d.slug);
      updateSelection();
      (selected.size ? toggle : $('[data-query]')).focus();
    });
    picks.append(button);
  }
  for (const d of rows) {
    d.checkbox.checked = selected.has(d.slug);
    d.checkbox.disabled = selected.size >= limit && !d.checkbox.checked;
    d.node.classList.toggle('selected',d.checkbox.checked);
  }
  $('[data-export]').disabled = false;
  if (sideBySide) showMatrix();
  else {
    matrix.querySelector('table').replaceChildren();
    showList();
  }
  syncLink();
}
body.addEventListener('change',event => {
  const slug = event.target.closest('tr').dataset.slug;
  if (event.target.checked && selected.size < limit) selected.add(slug);
  else selected.delete(slug);
  updateSelection();
  event.target.focus({preventScroll:true});
});
toggle.addEventListener('click',() => {
  sideBySide = !sideBySide;
  updateSelection();
  $('.compare-head').scrollIntoView({block:'start'});
});
$('[data-clear]').addEventListener('click', () => { selected.clear(); updateSelection(); $('[data-query]').focus(); });
form.addEventListener('submit',event => event.preventDefault());
form.addEventListener('input',() => { showList(); syncLink(); });
// A click on a native reset button dispatches reset before the controls
// return to their defaults. Render only after the default action completes.
form.addEventListener('reset',() => setTimeout(() => { showList(); syncLink(); },0));
$('[data-reset]').addEventListener('click', () => form.reset());
$('[data-share]').addEventListener('click',async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    message.textContent = 'Link copied';
  } catch {
    message.textContent = 'Copy the address from your browser.';
  }
});
$('[data-export]').addEventListener('click',() => {
  const keys = sideBySide ? Object.keys(metrics) : [form.elements.metric.value];
  const devices = sideBySide ? picked() : visible;
  downloadCatalogCsv('device-comparison.csv',
    ['Device','Developer','Interface','Target','Function','Stage','Configuration','Specification','Value',
      'Evidence','Note','Comparable value','Comparison unit','Sources','Device URL'],
    devices.flatMap(d => keys.map(key => {
      const c = d.fields[key] ?? missing;
      return [d.title,d.developer,d.interfaceLabel,d.targets.join(' / '),d.functions.join(' / '),d.stage,d.configuration,
        metrics[key].label,c.label,evidenceStatus[c.status] ?? 'Awaiting review',c.note,c.numeric,metrics[key].unit,
        c.sources.map(s => s.url).join(' '),new URL(d.url,location.origin).href];
    })));
});
updateSelection();
