import test from 'node:test';
import assert from 'node:assert/strict';
import {maskDrawing} from '../src/lib/crystal-palace/research-mask.js';
import {geometryFor,MODEL_VERSION} from '../src/lib/crystal-palace/research-model.js';
import {inspectPlacement} from '../src/lib/crystal-palace/research-notebook.js';

const sample={id:'spec-4f48',name:'West bench',setup:{design:'cuff',angle:-30,offset:4.5},
  checks:[{station:'01-01',origin:'bench',at:'2026-12-11T17:58:10.000Z',setup:{design:'cuff',offset:0}}]};
const card={key:'CF-47193',maskCurrent:false,inspected:false};
function read(svg){
  const body=svg.match(/<metadata>(.*?)<\/metadata>/s)[1];
  return JSON.parse(body.replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>')
    .replaceAll('&apos;',"'").replaceAll('&amp;','&'));
}

test('embedded or exported review drawing preserves the full contact paths, fiber radii and scale',()=>{
  for(const setup of [sample.setup,{design:'cuff',angle:175,offset:-20},{design:'intrafascicular'},
    {design:'microchannel'},{design:'microchannel',opposing:true},{design:'sieve',offset:10}]){
    const svg=maskDrawing({...sample,setup},card);
    assert.match(svg,/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
    assert.match(svg,/data-scale-um="50" d="M-200 -118v5h50v-5"/);
    const geometry=geometryFor(setup);
    assert.equal((svg.match(/data-fiber=/g)||[]).length,21);
    for(const f of geometry.fibers)assert.ok(svg.includes(
      `data-fiber="${f.id}" transform="translate(${f.x} ${f.y})"><circle r="${f.r}"`));
    for(const c of geometry.contacts){
      if(c.remote){assert.match(svg,/Remote return/);assert.doesNotMatch(svg,/data-contact="R"/);continue;}
      assert.ok(svg.includes(`data-contact="${c.id}" d="M${c.path.map(p=>p.join(' ')).join('L')}"`));
      assert.ok(svg.match(new RegExp('data-contact="'+c.id+'"[^>]*stroke-width="([0-9.]+)"'))[1]===String(c.r*2));
    }
    const record=read(svg), inspection=inspectPlacement(setup);
    assert.equal(record.closestFiber,inspection.closestId);
    assert.equal(record.gapUm,inspection.clearanceUm);
    assert.deepEqual(record.overlaps,geometry.overlaps);
    assert.deepEqual(record.setup,geometry.setup);
  }
});

test('provenance keeps source and previous check separate from the current section',()=>{
  const svg=maskDrawing(sample,card), m=read(svg);
  assert.equal(m.specimenId,sample.id);
  assert.equal(m.placement,card.key);
  assert.equal(m.model,MODEL_VERSION);
  assert.equal(m.setup.offset,4.5);
  assert.equal(m.status,'Unchecked');
  assert.deepEqual(m.latestCheck,sample.checks[0]);
  assert.match(svg,/Synthetic section/);
  assert.match(svg,/No production mask or machine measurements/);
  const conflict=maskDrawing({...sample,setup:{design:'intrafascicular'}},{...card,inspected:true,conflict:false});
  assert.equal(read(conflict).status,'Overlap');
  assert.match(conflict,/Nearest  A13[\s\S]*µm overlap/);
});

test('names, ids and placement labels are inert even with SVG, HTML and XML delimiters',()=>{
  const payload='<script>alert("oops")</script>&\' <image href="x"/><!\u0000\ud800\u202e';
  const svg=maskDrawing({...sample,name:payload,id:payload},{...card,key:payload});
  assert.doesNotMatch(svg,/<script|<image|<!|\u0000|\ud800|\u202e|<foreignObject|<a |xlink:|<style/iu);
  assert.equal(read(svg).name,payload.slice(0,-3));
  assert.match(svg,/&lt;script&gt;/);
  assert.equal((svg.match(/<svg\b/g)||[]).length,1);
});
