// Import the frozen, self-contained edition at build time. Never execute its script.
// The native directory and its offline copy share one set of ZIPs and checksums.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

export const guide = '/downloads/research/Research-Downloads.html';
const original = readFileSync('public' + guide, 'utf8');
const data = original.split('\nconst PACKS=')[1]?.split('\n')[0];
function between(start, end) {
  const a = start ? data?.indexOf(start) : 0;
  const b = data?.indexOf(end, a + start.length);
  if (!(a >= 0 && b > a)) throw new Error('Invalid research edition near ' + end);
  return data.slice(a + start.length, b);
}

export const revision = between(",SHA='", "',hub=");
export const repo = 'https://github.com/corbins-cryo-pod/buildthesimulation';
export const sourceZip = repo + '/archive/' + revision + '.zip';
export const sources = JSON.parse(between(',FILES=', ',CAT='));
export const archive = JSON.parse(between(',CAT=', ',REBUILD='));
const rebuild = JSON.parse(between(',REBUILD=', ',SHA='));
export const downloads = new Map();
function add(name, body, type) {
  if (!/^[\w.-]+$/.test(name) || downloads.has(name)) throw new Error('Invalid asset ' + name);
  downloads.set(name, {body, type});
}
export const reviews = JSON.parse(between('', ',FILES=')).map(({bytes, ...item}) => {
  const buf = Buffer.from(bytes, 'base64');
  if (item.size !== buf.length || createHash('sha256').update(buf).digest('hex') !== item.hash)
    throw new Error('Invalid review ZIP ' + item.name);
  add(item.name, buf, 'application/zip');
  return {...item, href: new URL(item.href).pathname};
});

add('rebuild_archive.py', rebuild, 'text/plain; charset=utf-8');
add('source-index.json', JSON.stringify(sources), 'application/json');
