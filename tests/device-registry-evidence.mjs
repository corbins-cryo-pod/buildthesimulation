import test from 'node:test';
import assert from 'node:assert/strict';
import { metricClaim, metrics, plotValue, valueLabel, aggregateEvidence } from '../src/lib/device-evidence.mjs';
import { registryEvidenceData } from '../src/lib/registry-evidence-data.mjs';
import { referenceValue } from '../src/lib/registry-reference-field.mjs';
import fs from 'node:fs';
const known = {field:'contactDiameterUm',value:35,unit:'µm',status:'reported',sources:[{title:'Primary report',url:'https://example.com/'}]};
test('comparison never plots missing, unit mismatch, ranges or inference without derivation', () => {
  assert.equal(plotValue(known, 'contactDiameterUm'),35);
  for (const value of [null, 0, {...known,status:'not-reported'},{...known,unit:'mm'},{...known,value:'20–40'},{...known,status:'inferred'},{...known,sources:[]},{...known,value:-30}]) assert.equal(plotValue(value,'contactDiameterUm'),null);
  assert.equal(valueLabel(null),'Not yet verified');
  assert.equal(valueLabel({...known,status:'inferred'}),'*35 µm*');
  assert.equal(metricClaim({claims:[{...known,status:'inferred'},known]},known.field),known);
  assert.throws(() => aggregateEvidence({ first:{ ex:{} },second:{ex:{}} }), /Duplicate/);
});
test('evidence batches only use real device slugs and cite each numerical or textual claim', () => {
  for(const [slug, device] of Object.entries(registryEvidenceData)){
    assert.ok(fs.existsSync(new URL('../src/content/designs/'+slug+'.md',import.meta.url)),slug);
    assert.ok(device.configuration && device.claims?.length,slug);
    for(const claim of device.claims){
      assert.ok(['reported','inferred','not-applicable','not-reported'].includes(claim.status),slug + ' ' + claim.field);
      if (claim.status==='inferred') assert.ok(claim.note, 'Missing inference explanation '+slug+' '+claim.field);
      if (['inferred','reported'].includes(claim.status)) {
        assert.ok(claim.sources?.length, 'Missing citation '+slug+' '+claim.field);
        for (const source of claim.sources) {
          assert.ok(source.title && /^https?:\/\//.test(source.url),slug + ' ' + claim.field);
        }
      }
    }
  }
});
test('normalized recording potential is signed and antisymmetric, while gradient magnitude is nonnegative and symmetric', () => {
  const record = (x,y,r) => referenceValue(x,y,'recording',r);
  const stim = (x,y,r) => referenceValue(x,y,'stimulation',r);
  assert.equal(record(0,.3,true),0);
  assert.ok(record(-.5,0,true)>0);
  assert.ok(record(.5,0,true)<0);
  assert.ok(Math.abs(record(-.23,.7,true)+record(.23,.7,true))<1e-12);
  assert.ok(stim(0,.3,true)>0);
  assert.ok(Math.abs(stim(-.23,.7,true)-stim(.23,.7,true))<1e-12);
  assert.ok(stim(2,1,true)>stim(6,3,true));
  assert.ok(record(.5,0,false)>0);
  assert.equal(stim(-.5,0,false),0);
});

test('settled source fields resolve existing table gaps without overwriting unrelated cells', async () => {
  const {reviseDeviceTables} = await import('../src/lib/remark-device-sheets.mjs');
  const row = (a,b) => ({type:'tableRow',children:[a,b].map(value=>({type:'tableCell',children:value ? [{type:'text',value}] : []}))});
  const fields = {type:'root',children:[{type:'heading',depth:2,children:[{type:'text',value:'Geometry'}]}, {type:'table',children:[row('Field','Value and source scope'),row('Pitch',''),row('Gyro',''),row('Notes','original'),row('Supply',''),row('Protocol',''),row('Prior','incorrect')]}, {type:'table',children:[row('Variant','Unit'),row('test','')]}]};
  reviseDeviceTables(fields,{claims:[{field:'sitePitchUm',value:29,unit:'µm',status:'inferred',note:'From drawing.',sources:[{title:'Drawing',url:'https://example.com/'}]},{field:'Supply',status:'not-reported'},{field:'Protocol',status:'reported',value:'uncited'},{field:'Prior',status:'reported',value:'corrected',replaces:'incorrect',sources:[{title:'Primary report',url:'https://example.com/'}]}]});
  const get = (table,no) => fields.children[table].children[no].children[1].children;
  assert.equal(get(1,1)[0].value,'*29 µm*');
  assert.ok(get(1,1).some(node => node.type === 'link'));
  assert.deepEqual(get(1,2),[]);
  assert.equal(get(1,3)[0].value,'original');
  assert.deepEqual(get(1,4),[]);
  assert.deepEqual(get(1,5),[]);
  assert.equal(get(1,6)[0].value,'corrected');
  assert.deepEqual(get(2,1),[]);
});
test('BISC mesh preserves the full physical contact grid and measured die envelope', async () => {
  const T = await import('three');
  const {make,record} = await import('../src/lib/registry-plate/bisc.js');
  const world = make(T);
  const die = world.getObjectByName('die');
  assert.equal(die.geometry.parameters.width,12);
  assert.equal(die.geometry.parameters.height,12);
  const geo = world.getObjectByName('contacts').geometry;
  assert.equal(geo.attributes.position.count,65536*4);
  assert.equal(geo.index.count,65536*6);
  const p=geo.attributes.position;
  const close = (actual, expected) => assert.ok(Math.abs(actual-expected)<1e-6);
  close(p.getX(1)-p.getX(0),.014);
  close(p.getX(4)-p.getX(0),.0265);
  close(p.getY(256*4)-p.getY(0),.029);
  world.traverse(object=>{ if(object.isMesh) {assert.ok(record.parts.some(part=>part[0]===object.userData.registryPart));object.geometry.dispose();object.material.dispose();} });
});

test('field opt-ins distinguish electrical hardware from optical, drug-release, living and ultrasound branches', async () => {
  const {electricalModes}=await import('../src/lib/registry-reference-field.mjs');
  assert.deepEqual(electricalModes({order:107},['bidirectional']),['recording']);
  assert.deepEqual(electricalModes({order:77},['bidirectional']),['recording']);
  assert.deepEqual(electricalModes({order:215},['stimulation']),[]);
  assert.deepEqual(electricalModes({order:30},['stimulation']),['recording','stimulation']);
  assert.deepEqual(electricalModes({order:212,modality:'Noninvasive'},['recording']),[]);
  assert.deepEqual(electricalModes({order:219,modality:'Noninvasive'},['stimulation'],true),['stimulation']);
});
