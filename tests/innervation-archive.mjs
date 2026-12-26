import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {inflateRawSync} from 'node:zlib';
import {csvRows, preview} from '../src/lib/innervation/archive.js';

const root = new URL('../public/innervation/merkel/', import.meta.url);
const read = file => readFile(new URL(file, root));
const json = async file => JSON.parse(await read(file));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

test('The original ZIP can be restored and every file matches the research manifest', async () => {
  const manifest = await json('archive.json');
  const members = await json('members.json');
  const parts = [];
  for (const part of manifest.parts) {
    const data = await read(part.filename);
    assert.equal(data.byteLength,part.bytes);
    assert.equal(sha(data),part.sha256);
    parts.push(data);
  }
  const zip = Buffer.concat(parts);
  assert.equal(zip.byteLength,69631124);
  assert.equal(sha(zip),'d42e9bd46514d6d6e12c5baf73ba33bf3162aac9e53542f9d9d8493d2daca9b5');
  assert.equal(sha(zip),manifest.sha256);
  const checks = new Map(csvRows((await read('Manifest.csv')).toString()).slice(1).map(([p,,hash])=>[p,hash]));
  assert.equal(members.length,3665);
  assert.equal(checks.size,members.length-1);
  for (const [path,offset,length,size,hash] of members) {
    const bytes = inflateRawSync(zip.subarray(offset,offset+length));
    assert.equal(bytes.length,size,path);
    assert.equal(sha(bytes),hash,path);
    if (path !== 'Manifest.csv') {
      assert.equal(checks.get(path), hash, path);
      checks.delete(path);
    }
    if (['Evidence.csv','Investigations.csv','Manifest.csv','Merkel-Well-Atlas.html'].includes(path))
      assert.deepEqual(bytes, await read(path));
  }
  assert.equal(checks.size,0);
});
test('Question links always point to real study files and source rows remain distinct', async () => {
  const files = new Set((await json('members.json')).map(row=>row[0]));
  const questions = csvRows((await read('Investigations.csv')).toString()).slice(1);
  const evidence = csvRows((await read('Evidence.csv')).toString()).slice(1);
  assert.equal(new Set(questions.map(row=>row[0])).size,273);
  assert.equal(new Set(questions.map(row=>row[2])).size,53);
  assert.equal(new Set(evidence.map(row=>row[0])).size,61);
  for (const row of questions) assert.ok(files.has(row[7]), row[7]);
  for (const row of evidence) assert.match(row[7],/^https:\/\//);
});
test('Reader handles CSV quoting, record boundaries, and safely limits previews', async ()=>{
  assert.deepEqual(csvRows('\ufeffA,B\r\n"one,two","x""y\nz"\r\n'),[['A','B'],['one,two','x"y\nz']]);
  const example = new Blob([await read('Investigations.csv')]);
  assert.equal((await preview(example,'csv')).rows.length,13);
  assert.equal(await preview(example,'html'),null);
});
