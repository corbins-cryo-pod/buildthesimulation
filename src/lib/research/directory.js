import { checkedFile, csvIndex, formatSize, volumeZip } from './files.mjs';

const root = document.getElementById('research');
const get = selector => root.querySelector(selector);
const revision = root.dataset.revision;
const repo = 'https://github.com/corbins-cryo-pod/buildthesimulation/blob/' + revision + '/';
const raw = 'https://raw.githubusercontent.com/corbins-cryo-pod/buildthesimulation/' + revision + '/';
const methods = 'public/simulations/neuron-selectivity/methods/';
const {reviews, archive, currentTrees} = JSON.parse(get('#review-index').textContent);
const reviewRows = [...get('[data-reviews]').children];
const collections = {
  sets: reviews.map((r, index) => ({...r, index, url:new URL(r.href, location.origin).href})),
  archive: archive.map(r => {
    const path = currentTrees.includes(r.name) ? '/research-downloads/'
      : r.paths[0].endsWith('.html.txt') ? '/simulations/neuron-selectivity/methods/files/' : null;
    const localRoot = path && new URL(path, location.origin).href;
    return {...r, localRoot, section:r.name.split('.').pop().toUpperCase(),
      url:localRoot ? localRoot + r.name + '.txt' : repo + methods + 'manifest.json'};
  }),
};
const input = get('input'), filter = get('select'), files = get('[data-files]');
const more = get('[data-more]'), count = get('[data-count]'), exporter = get('[data-export]');
const status = get('.progress span'), cancel = get('[data-cancel]');
let mode, filtered = [], limit, request, sourceLoad;

function save(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

async function download(item, volume) {
  if (request) return;
  request = new AbortController();
  const {signal} = request;
  const isArchive = Boolean(volume || item.sha256);
  const base = isArchive ? raw + methods : raw;
  const name = volume ? 'Single-Neuron-' + volume + '-archive.zip' : item.name;
  const entries = volume && collections.archive.filter(r => r.volume === volume);
  get('.progress').hidden = false;
  cancel.hidden = false;
  status.textContent = 'Preparing ' + name;
  get('.progress').scrollIntoView({block:'nearest'});
  try {
    const blob = volume ? await volumeZip(entries, base, signal, (i, file) => {
      status.textContent = 'Checking ' + (i + 1) + ' of ' + entries.length + ' · ' + file;
    }) : await checkedFile(item, base, signal);
    signal.throwIfAborted();
    save(blob, name);
    status.textContent = (isArchive ? 'Verified · ' : 'Download started · ') + name;
  } catch (e) {
    status.textContent = signal.aborted ? 'Download canceled.' :
      'Could not download ' + name + ' (' + e.message + '). Try again or use the site source ZIP.';
  } finally {
    request = null;
    cancel.hidden = true;
  }
}

function fileRow(item) {
  const li = document.createElement('li');
  const body = document.createElement('div');
  if (mode === 'source') {
    const link = document.createElement('a');
    link.href = item.url;
    link.textContent = item.name;
    body.append(link);
  } else {
    const title = document.createElement('h3');
    title.textContent = item.name;
    const details = document.createElement('details');
    const label = document.createElement('summary');
    label.textContent = item.volume + ' · SHA-256';
    const code = document.createElement('code');
    code.textContent = item.sha256;
    details.append(label, code);
    body.append(title, details);
  }
  const button = document.createElement('button');
  button.textContent = 'Save · ' + formatSize(item.size);
  button.setAttribute('aria-label', 'Download ' + item.name);
  button.onclick = () => download(item);
  li.append(body, button);
  return li;
}

function render() {
  const rows = collections[mode];
  if (!rows) return;
  const q = input.value.trim().toLowerCase();
  filtered = rows.filter(r => (!filter.value || r.section === filter.value) &&
    (!q || [r.name, r.title, r.desc, r.volume, r.section, ...(r.paths || [])].join(' ').toLowerCase().includes(q)));
  const total = filtered.reduce((n, r) => n + r.size, 0);
  const shown = Math.min(limit, filtered.length);
  const shownLabel = shown < filtered.length ? ' · Showing ' + shown : '';
  count.textContent = filtered.length ? filtered.length.toLocaleString('en-US') + ' of ' +
    rows.length.toLocaleString('en-US') + ' · ' + formatSize(total) + shownLabel : 'No matching files. Clear the filters or try a different term.';
  exporter.disabled = !filtered.length;
  more.hidden = shown === filtered.length;
  if (mode === 'sets') {
    const matched = new Set(filtered.map(r => r.index));
    reviewRows.forEach((li, i) => {li.hidden = !matched.has(i);});
  } else {
    files.replaceChildren(...filtered.slice(0, shown).map(fileRow));
  }
}

async function show() {
  const selected = ['#archive', '#source'].includes(location.hash) ? location.hash.slice(1) : 'sets';
  mode = selected;
  limit = 50;
  root.querySelectorAll('[data-view]').forEach(el => {el.hidden = el.id !== mode;});
  root.querySelectorAll('aside nav a').forEach(a => {
    if (a.hash === '#' + mode) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
  if (!request) get('.progress').hidden = true;
  get('[data-reviews]').hidden = mode !== 'sets';
  files.hidden = mode === 'sets';
  files.replaceChildren();
  more.hidden = true;
  filter.replaceChildren();
  exporter.disabled = true;
  input.value = '';
  input.placeholder = {sets:'Search labs, topics or files', archive:'Find a study or file', source:'Search by path or filename'}[mode];
  if (mode === 'source' && !collections.source) {
    count.textContent = 'Loading the file index…';
    try {
      sourceLoad ??= fetch('/research-downloads/source-index.json').then(r => {
        if (!r.ok) throw new Error('Index unavailable');
        return r.json();
      });
      const index = await sourceLoad;
      collections.source = Object.entries(index).map(([name,size]) => ({
        name, size, url:repo + name.split('/').map(encodeURIComponent).join('/'),
        section: name.includes('/') ? name.split('/')[0] : 'Root',
      }));
    } catch {
      sourceLoad = null;
      if (mode === 'source') count.textContent = 'File index unavailable. Use Clear to try again or download the site source ZIP.';
      return;
    }
    if (mode !== selected) return;
  }
  filter.replaceChildren(new Option({sets:'All topics',archive:'All formats',source:'All folders'}[mode], ''));
  const sections = [...new Set(collections[mode].map(item => item.section))].sort();
  for (const name of sections) filter.add(new Option(name, name));
  render();
}

cancel.onclick = () => request?.abort();
for (const button of root.querySelectorAll('[data-volume]')) {
  button.onclick = () => download(null, button.dataset.volume);
}
input.oninput = filter.onchange = () => {limit = 50; render();};
more.onclick = () => {
  const start = limit;
  limit += 50;
  render();
  files.children[start]?.querySelector('a, summary')?.focus({preventScroll:true});
};
get('[data-clear]').onclick = () => {show(); input.focus();};
exporter.onclick = () => save(new Blob([csvIndex(filtered, revision)], {type:'text/csv;charset=utf-8'}), 'research-' + mode + '.csv');
get('.filters').hidden = false;
window.addEventListener('hashchange', show);
show();
