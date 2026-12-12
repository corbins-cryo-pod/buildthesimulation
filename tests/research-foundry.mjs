import test from 'node:test';
import assert from 'node:assert/strict';
import {createNotebook} from '../src/lib/crystal-palace/research-notebook.js';
import {createResearchSession} from '../src/lib/crystal-palace/research-session.js';
import {
  drawingKey,exportSpecimen,runReviewLabel,specimenIn,stationTicket,ticketStation,
} from '../src/lib/crystal-palace/research-traveler.js';

function disk(){
  return {raw:null,getItem(){return this.raw;},setItem(k,raw){this.raw=raw;}};
}
function open(storage=disk(),currentBench){
  const s=createResearchSession({notebook:createNotebook({storage}),currentBench});
  return {...s,act(key,value){
    assert.equal(s.change(key,value),true,key+' · '+s.view().message);
    return s.view();
  }};
}

test('cached desk and foundry share the same placement and save a run with its original review',()=>{
  const store=disk(),desk=open(store);
  const {activeId}=desk.act('create','R-12');
  const original=desk.act('review-desk','01-01').traveler;
  const foundry=open(store);
  assert.equal(foundry.view().activeId,activeId);
  assert.equal(foundry.view().traveler.key,original.key);
  foundry.act('set',{target:'A10',drive:0});
  assert.equal(foundry.act('review-foundry','05-02').traveler.inspected,true);
  desk.resume();
  assert.equal(desk.view().result.setup.drive,0);
  assert.equal(desk.view().result.target.id,'A10');
  const run=desk.act('record','First placement').runs[0];
  assert.equal(run.specimenId,activeId);
  const label=runReviewLabel(specimenIn(desk.view()),run);
  assert.match(label,/Clearance checked · check 2 · Foundry page/);
  assert.ok(label.endsWith(original.key));
  foundry.resume();
  const next=foundry.act('set',{angle:-30});
  assert.equal(next.traveler.inspected,false);
  assert.notEqual(next.traveler.key,original.key);
  assert.equal(foundry.change('review-foundry','05-02'),false);
  foundry.act('review-foundry','01-01');
  foundry.act('review-foundry','05-02');
  desk.resume();
  const v=desk.act('record','Revised placement');
  assert.deepEqual(v.runs.map(r=>r.checkCount),[2,4]);
  assert.equal(v.runs[0].setup.angle,0);
  assert.equal(v.result.setup.angle,-30);
  assert.equal(runReviewLabel(specimenIn(v),run),label);
  assert.equal(v.warning,'');
  assert.equal(JSON.parse(store.raw).runs.length,2);
});

test('bench review requires the selected specimen, matching geometry and live instrument',()=>{
  let ticket,live='01-01';
  const desk=open(disk(),s=>ticketStation(ticket,s,id=>id===live));
  assert.equal(stationTicket('02-03',{}),null);
  const v=desk.act('create','First');
  assert.equal(desk.change('review-bench','01-01'),false);
  ticket=stationTicket(live,specimenIn(v));
  desk.act('set',{width:100,target:'A10'});
  assert.equal(desk.act('review-bench','01-01').traveler.count,1);
  assert.equal(desk.change('review-bench','05-02'),false);
  live='05-02';
  ticket=stationTicket(live,specimenIn(desk.view()));
  live=null;
  assert.equal(desk.change('review-bench','05-02'),false);
  live='05-02';
  desk.act('set',{offset:1});
  assert.equal(desk.view().benchStation,null);
  assert.equal(desk.change('review-bench','05-02'),false);
  desk.act('set',{offset:0});
  const ok=desk.act('review-bench','05-02');
  assert.deepEqual(specimenIn(ok).checks.map(c=>c.origin),['bench','bench']);
  desk.act('create','Second');
  desk.act('review-desk','01-01');
  assert.equal(desk.change('review-bench','05-02'),false);
  assert.equal(desk.view().traveler.count,1);
});

test('single specimen file imports its own runs and check log, excluding other notes and derived results',()=>{
  const desk=open();
  assert.throws(()=>exportSpecimen(desk.view()));
  for(const name of ['Private','Transfer']){
    desk.act('create',name);
    desk.act('review-desk','01-01');
    desk.act('review-desk','05-02');
    desk.act('record',name+' observation');
  }
  const raw=exportSpecimen(desk.view());
  assert.doesNotMatch(raw,/Private|benchStation|traveler|baseline|traces/);
  const copy=open().act('import',raw);
  assert.equal(copy.activeId,desk.view().activeId);
  assert.equal(copy.specimens.length,1);
  assert.equal(copy.runs.length,1);
  assert.equal(copy.runs[0].note,'Transfer observation');
  assert.equal(copy.runs[0].specimenId,copy.activeId);
  assert.deepEqual(specimenIn(copy),specimenIn(desk.view()));
  assert.deepEqual(copy.traveler,desk.view().traveler);
  const old=JSON.parse(raw);
  delete old.specimens[0].checks;
  delete old.runs[0].checkCount;
  const legacy=open().act('import',JSON.stringify(old));
  assert.equal(legacy.traveler.inspected,false);
  assert.match(runReviewLabel(specimenIn(legacy),legacy.runs[0]),/No foundry/);
});

test('resuming never replaces unsaved work or writes over a damaged notebook',()=>{
  const storage=disk(),a=open(storage);
  const id=a.act('create','One').activeId;
  storage.raw='{';
  a.resume();
  assert.match(a.view().warning,/in memory/);
  assert.equal(a.view().activeId,id);
  a.act('review-desk','01-01');
  assert.equal(storage.raw,'{');
  storage.raw=open().serialize();
  a.resume();
  assert.equal(a.view().traveler.count,1);
  assert.equal(JSON.parse(a.serialize()).activeId,id);
});

test('drawing references follow contact geometry, including equivalent half turns and return changes',()=>{
  const key=drawingKey({angle:180});
  assert.equal(key,drawingKey({angle:-180,target:'A01',width:50,drive:2}));
  assert.notEqual(key,drawingKey({angle:180,offset:1}));
  assert.notEqual(drawingKey({design:'microchannel'}),drawingKey({design:'microchannel',opposing:true}));
});

test('drawing keys survive export to engines with different trigonometric rounding', () => {
  // Golden keys for atlas-passive-v1. Derived from canonical placement fields,
  // independent of the JS engine's path samples or the numerical resolution.
  assert.equal(drawingKey({}), 'DFC25DE1');
  assert.equal(drawingKey({angle:-30}), '447A44B1');
  assert.equal(drawingKey({angle:'-30', offset:-0, target:'A18', conductivity:.52}), '447A44B1');
  assert.equal(drawingKey({angle:-180}), '381C92BC');
  assert.equal(drawingKey({angle:11.5}), '63CFE058');
  assert.notEqual(drawingKey({angle:11.501}), '63CFE058');
});
