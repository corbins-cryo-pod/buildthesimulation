import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import test from 'node:test';
import {BNC_EXTENDED_AUDIT as audit} from '../src/lib/crystal-palace/bnc-extended-audit.js';

test('extended audit contains narrow OEM connector findings, not new cable targets',async()=>{
  const root=new URL('../src/data/equipment/zones/',import.meta.url);
  const register=(await Promise.all((await readdir(root)).filter(p=>p.endsWith('.json')).map(async p=>
    JSON.parse(await readFile(new URL(p,root),'utf8'))))).flat();
  const ids=new Set(register.map(r=>r.id));
  assert.ok(Object.isFrozen(audit));
  for(const [id,row] of Object.entries(audit)){
    assert.ok(ids.has(id));
    assert.ok(Object.isFrozen(row));
    assert.deepEqual(Object.keys(row),['status','source','note']);
    assert.ok(['verified-bnc','verified-other'].includes(row.status));
    assert.equal(new URL(row.source).protocol,'https:');
    assert.ok(row.note.length>60, 'state the context and scope, not just a connector label');
  }
  const positives=Object.entries(audit).filter(([,r])=>r.status==='verified-bnc').map(([id])=>id);
  assert.deepEqual(positives,['05-03','05-07','14-05','15-07','15-08']);
});

test('variant and safety exclusions survive the audit',()=>{
  assert.match(audit['05-03'].note,/NanoScope V.*NanoScope 6/);
  assert.match(audit['05-07'].note,/interlock.*never a notebook patch jack/i);
  assert.match(audit['05-08'].note,/CF04 uses USB 3\.0/);
  assert.match(audit['14-03'].note,/4-pin event cable/);
  assert.match(audit['14-05'].note,/front Output.*rear Input/);
  assert.match(audit['15-07'].note,/omits this rear panel/);
  assert.equal(audit['12-09'],undefined,'the optional Zeiss breakout does not prove deployment on this modeled variant');
  assert.equal(audit['15-05'],undefined,'the Bruker ICON adapter does not prove an exposed BioSpec jack');
});
