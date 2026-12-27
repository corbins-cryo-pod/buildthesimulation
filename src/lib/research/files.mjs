export function formatSize(n) {
  if (n < 1000) return n + ' B';
  if (n < 1e6) return Math.ceil(n / 1000) + ' KB';
  if (n < 1e9) return (n / 1e6).toFixed(1) + ' MB';
  return (n / 1e9).toFixed(2) + ' GB';
}

export function csvIndex(rows, revision) {
  const cols = ['collection', 'filename', 'bytes', 'sha256_if_available', 'source', 'revision'];
  const fields = rows.map(r => [r.section, r.name, r.size, r.hash || r.sha256 || '', r.url, r.localRoot ? 'current' : revision]);
  return [cols, ...fields].map(row => row.map(v => '"' + String(v).replaceAll('"', '""') + '"').join(',')).join('\r\n');
}

export async function checkedFile(item, rawRoot, signal) {
  const parts = [];
  for (const path of item.paths || [item.name]) {
    const suffix = path.endsWith('/') ? 'index.html' : '';
    const url = item.localRoot ? new URL(item.name + '.txt', item.localRoot)
      : new URL(path.split('/').map(encodeURIComponent).join('/') + suffix, rawRoot);
    const response = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    parts.push(await response.arrayBuffer());
  }
  const blob = new Blob(parts);
  if (blob.size !== item.size) throw new Error('File size differs');
  if (item.sha256) {
    const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
    const hex = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
    if (hex !== item.sha256) throw new Error('Checksum differs');
  }
  return blob;
}

// Store the already-compressed data without buffering a second full archive.
export async function volumeZip(items, rawRoot, signal, progress) {
  const { Zip, ZipPassThrough } = await import('three/addons/libs/fflate.module.js');
  const chunks = [];
  const zip = new Zip((error, bytes) => {
    if (error) throw error;
    chunks.push(new Blob([bytes]));
  });
  function append(name, bytes) {
    const entry = new ZipPassThrough(name);
    zip.add(entry);
    entry.push(bytes, true);
  }
  for (const [index, item] of items.entries()) {
    signal.throwIfAborted();
    progress(index, item.name);
    const data = await checkedFile(item, rawRoot, signal);
    append(item.name, new Uint8Array(await data.arrayBuffer()));
  }
  const sums = items.map(item => item.sha256 + '  ' + item.name + '\n').join('');
  append('SHA256SUMS.txt', new TextEncoder().encode(sums));
  zip.end();
  return new Blob(chunks, {type:'application/zip'});
}
