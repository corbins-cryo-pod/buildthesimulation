import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../public/equipment-prototypes/08-02/current/program.mjs';
const same=(a,b)=>assert.deepEqual(a,b),cfg=()=>P.createProgram(),cursor=()=>P.firstCursor();
const move=(p,c,...dirs)=>dirs.reduce((v,d)=>P.moveCursor(p,v,d),c);
test('4523D Standard raw settings stay unknown and uncalibrated until explicitly entered',()=>{
 const p=cfg(),pos=cursor();
 same(p.wires[0].channels.map(c=>[c.powerHundredth,c.timeTenth,c.forceTenth]),[[null,null,null],[null,null,null]]);
 assert.equal(p.timeMode,null);assert.equal(p.tailMode,null);assert.equal(p.mode,'standard');
 const changed=P.editSelected(p,pos,1);
 assert.equal(changed.wires[0].channels[0].powerHundredth,1);
 assert.equal(p.wires[0].channels[0].powerHundredth,null);
 const source=P.setRaw(changed,pos,176);assert.equal(source.wires[0].channels[0].powerHundredth,176);
 assert.equal(P.editSelected(source,pos,-1).wires[0].channels[0].powerHundredth,175);
 for(const bad of [NaN,Infinity,'176',-1,1000,.5])assert.throws(()=>P.setRaw(p,pos,bad),/Invalid raw/);
 assert.throws(()=>P.programConfig({...p,mode:'table-tear'}),/Standard/);
 assert.throws(()=>P.programConfig({...p,powerW:1.3}),/Invalid/);
 assert.equal(P.contactProgramWitness(source,0).calibrated,false);
 assert.equal(P.contactProgramWitness(source,0).timeTenth,null);
 assert.equal(P.contactProgramWitness(source,1).powerHundredth,null);
});
test('OEM common cursor fields skip Search/Loop/Tail and differentiate first/second channel, modes, Tear',()=>{
 let p=cfg(),c=cursor();
 same(move(p,c,'left'),c);same(move(p,c,'right'),c);
 c=move(p,c,'down');assert.equal(c.field,'timeTenth');c=move(p,c,'down');assert.equal(c.field,'forceTenth');
 same(move(p,c,'right'),c);
 c=move(p,c,'down');same(c,{screen:'channel',wire:0,channel:1,field:'powerHundredth'});
 p=P.dedicatedDelta(p,c,'search',1);assert.equal(p.wires[0].channels[1].searchUm,95);assert.equal(p.wires[0].channels[0].searchUm,90);
 p=P.dedicatedDelta(p,c,'loop',1);assert.equal(p.wires[0].loopUm,170);
 p=P.dedicatedDelta(p,c,'tail',1);assert.equal(p.wires[0].tailTenth,1);
 assert.throws(()=>P.dedicatedDelta(p,cursor(),'loop',1),/final channel/);
 c=move(p,c,'down','down','right');assert.equal(c.field,'tearTenth');
 p=P.setRaw(p,c,70);assert.equal(p.wires[0].tearTenth,70);
 c=move(p,c,'left','down');same(c,{screen:'modes',field:'timeMode'});
 p=P.editSelected(p,c,1);assert.equal(p.timeMode,'long');c=move(p,c,'down');p=P.editSelected(p,c,-1);assert.equal(p.tailMode,'short');
 assert.throws(()=>P.dedicatedDelta(p,c,'search',1),/bond-channel/);
 c=move(p,c,'up','up');same(c,{screen:'channel',wire:0,channel:1,field:'forceTenth'});
 c=move(p,c,'up','up','up');same(c,{screen:'channel',wire:0,channel:0,field:'forceTenth'});
});
test('program only: confirmed stitch copies previous channel, ADD copies two more bond channels, six total maximum',()=>{
 let p=cfg(),c=move(p,cursor(),'down','down','down');
 p=P.setRaw(p,c,185);p=P.dedicatedDelta(p,c,'search',-1);
 assert.throws(()=>P.addStitch(p,cursor()),/final programmed/);
 let r=P.addStitch(p,c);p=r.config;c=r.cursor;assert.equal(P.channelCount(p),3);same(p.wires[0].channels[2],p.wires[0].channels[1]);assert.notEqual(p.wires[0].channels[2],p.wires[0].channels[1]);
 assert.equal(P.simpleTwoContact(p),false);assert.throws(()=>P.contactProgramWitness(p,0),/two-contact/);
 r=P.addWire(p,c);p=r.config;c=r.cursor;assert.equal(P.channelCount(p),5);same(p.wires[1].channels,[p.wires[0].channels[2],p.wires[0].channels[2]]);
 assert.throws(()=>P.addWire(p,c),/final programmed/);
 c=move(p,c,'down','down','down');assert.equal(c.channel,1);
 r=P.addStitch(p,c);p=r.config;c=r.cursor;assert.equal(P.channelCount(p),6);
 assert.throws(()=>P.addStitch(p,c),/six-channel/);assert.throws(()=>P.addWire(p,c),/two free/);
 r=P.deleteSchedulePart(p,c);p=r.config;c=r.cursor;assert.equal(P.channelCount(p),5);
 r=P.deleteSchedulePart(p,c);p=r.config;c=r.cursor;assert.equal(P.channelCount(p),3);
 assert.throws(()=>P.deleteSchedulePart(p,c),/last programmed stitch/);
 c=move(p,c,'down','down','down','down','down','down');
 r=P.deleteSchedulePart(p,c);p=r.config;c=r.cursor;assert.equal(P.channelCount(p),2);assert.equal(P.simpleTwoContact(p),true);
 assert.throws(()=>P.deleteSchedulePart(p,c),/at least one/);
});
test('legacy geometric controls sync first wire with copied unknown fields, never modify other wire values',()=>{
 let p=cfg(),c=move(p,cursor(),'down','down','down');
 p=P.setRaw(p,c,190);p=P.addWire(p,c).config;
 const extra=p.wires[1];
 const a=P.syncFirstWire(p,[75,100,95],120);same(a.wires[1],extra);same(a.wires[0].channels.map(v=>[v.searchUm,v.powerHundredth]),[[75,null],[100,190],[95,190]]);
 const b=P.syncFirstWire(a,[90,90],160);same(b.wires[1],extra);assert.equal(b.wires[0].loopUm,160);
 assert.throws(()=>P.syncFirstWire(p,[75,80,85,90,95],160),/six program/);
});
test('instrument bank validates typed slots, replayed values and overwrite/stale revision, portable witness snapshots remain immutable',()=>{
 let p=cfg(),a=P.setRaw(p,cursor(),120),b=P.setRaw(p,cursor(),200),bank=P.emptyBank();
 assert.throws(()=>P.loadSlot(bank,1),/empty/);
 assert.throws(()=>P.saveSlot(bank,0,a,0,0),/slot/);assert.throws(()=>P.saveSlot(bank,201,a,0,0),/slot/);
 bank=P.saveSlot(bank,6,a,0,0);const first=P.loadSlot(bank,6);
 const used=P.contactProgramWitness(first.program,0,{slot:first.slot,revision:first.revision});
 bank=P.saveSlot(bank,200,b,1,0);
 assert.throws(()=>P.saveSlot(bank,6,b,1,1),/Stale/);
 assert.throws(()=>P.saveSlot(bank,6,b,2,0),/changed/);
 bank=P.saveSlot(bank,6,b,2,1);same(P.loadSlot(bank,6).program,b);assert.equal(used.powerHundredth,120);same(used.sourceSlot,{slot:6,revision:1});
 const saved=JSON.parse(JSON.stringify(bank));same(P.restoreBank(saved),bank);
 const forged=structuredClone(saved);forged.slots[0].program.wires[0].channels[0].forceTenth=55;
 assert.throws(()=>P.restoreBank(forged),/differs/);
 const lineage=structuredClone(saved);lineage.events[2].priorRevision=0;assert.throws(()=>P.restoreBank(lineage),/prior revision/);
 const altered=structuredClone(saved);altered.events[1].program.wires[0].channels[0].powerHundredth=NaN;assert.throws(()=>P.restoreBank(altered),/Invalid raw/);
 assert.equal(P.emptyBank().slots.length,0);
});
test('all 200 virtual slots supported without silent trimming; full bank log refuses and retains exact input',()=>{
 const p=cfg(),events=[],slots=new Map();
 // Reconstruct a full valid journal independently rather than rely on
 // repeated repeated O(n²) saves just to establish the capacity boundary.
 for(let i=1;i<=P.MAX_BANK_EVENTS;i++){
  const slot=(i-1)%P.MAX_PROGRAMS+1,priorRevision=slots.get(slot)?.revision??0;
  events.push({index:i,slot,priorRevision,program:p});slots.set(slot,{slot,revision:i,program:p});
 }
 const bank={schema:P.PROGRAM_BANK_SCHEMA,revision:events.length,slots:[...slots.values()].sort((a,b)=>a.slot-b.slot),events};
 const rest=P.restoreBank(bank);assert.equal(rest.slots.length,200);assert.equal(rest.events.length,512);
 const before=JSON.stringify(rest);assert.throws(()=>P.saveSlot(rest,1,p,rest.revision,rest.slots[0].revision),/history is full/);assert.equal(JSON.stringify(rest),before);
});
