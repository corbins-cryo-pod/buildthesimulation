// All offsets are relative to the original ZIP. The index is built from its
// local headers by scripts/merkel/package-research.py, without recompression.
export const archiveRoot = '/innervation/merkel/';
const cache = new Map();
const sha256 = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
  b => b.toString(16).padStart(2, '0')).join('');

async function read(path, signal) {
  const response = await fetch(archiveRoot + path, {signal});
  if (!response.ok) throw Error('Could not retrieve ' + path + ' (' + response.status + ').');
  return response;
}

export async function catalogue(signal) {
  const [manifest, rows] = await Promise.all(['archive.json', 'members.json'].map(async file =>
    (await read(file, signal)).json()));
  if (rows.length !== manifest.count || manifest.parts.reduce((n,p) => n+p.bytes,0) !== manifest.bytes)
    throw Error('The archive index is incomplete. Reload to get the latest version.');
  return {manifest, entries: rows.map(([file, offset, length, size, sha]) => ({
    file, offset, length, size, sha, folder: file.includes('/') ? file.split('/')[0] : 'Overview',
    extension: file.endsWith('.csv.gz') ? 'csv.gz' : file.split('.').pop().toLowerCase()
  }))};
}

async function chunk(info, signal) {
  if (!crypto.subtle) throw Error('Open this page over HTTPS to verify the download.');
  if (cache.has(info.sha256)) return cache.get(info.sha256);
  const data = new Uint8Array(await (await read(info.filename, signal)).arrayBuffer());
  if (data.length !== info.bytes || await sha256(data) !== info.sha256)
    throw Error('Integrity check failed for ' + info.filename + '. Please reload and try again.');
  // Bound memory when a reader moves between distant parts of the study.
  if (cache.size >= 3) cache.delete(cache.keys().next().value);
  cache.set(info.sha256, data);
  return data;
}

export async function complete(manifest, signal, progress) {
  const pieces = [];
  let total = 0;
  for (const part of manifest.parts) {
    signal.throwIfAborted();
    pieces.push(await chunk(part, signal));
    total += part.bytes;
    progress(total);
  }
  // The parts partition the immutable original. Each part is hash-checked
  // above. The full SHA is published for independent verification offline.
  return new Blob(pieces, {type:'application/zip'});
}

export async function member(manifest, entry, signal) {
  const {offset, length} = entry;
  const pieces = [];
  for (let i = Math.floor(offset / manifest.chunkSize); i * manifest.chunkSize < offset + length; i++) {
    const bytes = await chunk(manifest.parts[i], signal);
    const local = offset - i * manifest.chunkSize;
    pieces.push(bytes.subarray(Math.max(0,local),local+length));
  }
  const stream = new Blob(pieces).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const raw = await new Response(stream).arrayBuffer();
  if (raw.byteLength !== entry.size || await sha256(raw) !== entry.sha)
    throw Error('File verification failed. Try the full ZIP instead.');
  return new Blob([raw], {type:'application/octet-stream'});
}

export function save(data, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

// Quoted commas, newlines, UTF-8 BOMs and escaped quotes occur in the register.
export function csvRows(text, limit=Infinity) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = text.charCodeAt(0) === 0xfeff ? 1 : 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i+1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && c === ',') {
      row.push(field); field = '';
    } else if (!quoted && (c === '\n' || c === '\r')) {
      if (c === '\r' && text[i+1] === '\n') i++;
      if (row.length || field) rows.push([...row,field]);
      if (rows.length >= limit) return rows;
      row = []; field = '';
    } else field += c;
  }
  if (field || row.length) rows.push([...row,field]);
  return rows;
}

export async function preview(blob, extension) {
  if (!['csv','csv.gz','md','txt','py','json','cpp','sh','js','cjs','css'].includes(extension)) return null;
  let stream = blob.stream();
  if (extension === 'csv.gz') stream = stream.pipeThrough(new DecompressionStream('gzip'));
  const reader = stream.pipeThrough(new TextDecoderStream()).getReader();
  let text = '';
  try {
    while (text.length < 100000) {
      const {done, value} = await reader.read();
      if (done) break;
      text += value;
    }
  } finally { await reader.cancel(); }
  if (extension.startsWith('csv')) return {rows:csvRows(text, 13)};
  if (extension === 'json') {
    try { text = JSON.stringify(JSON.parse(text), null, 2); } catch { /* excerpt */ }
  }
  return {text:text.slice(0,7000) + (text.length>7000 ? '\n…' : '')};
}

export function sizeLabel(n) {
  if (n < 1000) return n + ' B';
  if (n < 1e6) return (n/1e3).toFixed(1) + ' kB';
  return (n/1e6).toFixed(1) + ' MB';
}
