import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createMeterController,METER_KEY} from '../public/equipment-prototypes/optical-pair-lab/meter-controller.mjs';
import {createLedController,LED_KEY} from '../public/equipment-prototypes/optical-pair-lab/led-controller.mjs';
import {createReceiptHandoff,preflightReceipt,fingerprint} from '../public/equipment-prototypes/optical-pair-lab/handoff.mjs';
import {newSession,step,restore,serialized,SAMPLE,canonical} from '../public/equipment-prototypes/11-05/current/state.mjs';
import {parse,serialize} from '../public/equipment-prototypes/11-07/current/state.mjs';
import {writeExact} from '../public/equipment-prototypes/optical-pair-lab/authority.mjs';
function fixtures(){
 const data=new Map(),held=new Set(),writes=[],requested=[];
 let deny=null,readback=false;
 const storage={getItem:k=>data.get(k)??null,setItem(k,v){if(k===deny)throw Error('quota');data.set(k,v);writes.push([k,v]);if(readback)data.delete(k)}};
 const locks={async request(k,opts,fn){requested.push([k,opts]);if(held.has(k))return fn(null);held.add(k);try{return await fn({name:k})}finally{held.delete(k)}}};
 const make=()=>{const m=createMeterController({storage,locks}),l=createLedController({storage,locks});m.start();l.start();m.setHealthy();l.setHealthy();return {m,l}};
 return {data,storage,locks,writes,requested,make,deny:k=>deny=k,lie:()=>readback=true};
}
const sourceReady=l=>{for(const name of ['dc','electrical','source','receiver'])assert(l.dispatch('connect',{name,seated:true}));assert(l.dispatch('limit',1000));assert(l.dispatch('knob',100));assert(l.dispatch('measure'))};
const receiverReady=m=>{for(const type of ['power','db9','fiber'])assert(m.act(type))};
const pair=()=>{const f=fixtures(),{m,l}=f.make();sourceReady(l);receiverReady(m);return {...f,m,l,h:createReceiptHandoff({source:l,meter:m})}};
test('one exact lock each, blank starts no writes; source and receiver peers inspect same raw',async()=>{
 const f=fixtures(),a=f.make();
 assert.equal(f.writes.length,0);assert.deepEqual(f.requested.map(v=>v[0]),[METER_KEY,LED_KEY]);
 assert(f.requested.every(([,v])=>v.ifAvailable&&v.mode==='exclusive'));
 sourceReady(a.l);receiverReady(a.m);const before=f.writes.length,b=f.make();assert.equal(b.m.view().writer,false);assert.equal(b.l.view().lease,false);
 assert.equal(b.m.act('power'),false);assert.equal(b.l.dispatch('knob',0),false);
 b.l.loss();b.m.loss();assert.equal(f.writes.length,before);
 assert.equal(b.l.raw(),a.l.raw());assert.equal(b.m.raw(),a.m.raw());
 a.l.close();a.m.close();await Promise.all([a.l.settled(),a.m.settled()]);
 const c=f.make();assert(c.l.guard()&&c.m.guard());assert.equal(c.l.raw(),a.l.raw());assert.equal(c.m.raw(),a.m.raw());c.l.close();c.m.close();b.l.close();b.m.close()
});
test('actual source reducer receipt chosen then confirmed, no extra write, exact source raw and replay',async()=>{
 const {m,l,h,writes}=pair(),sourceRaw=l.raw(),receiverRaw=m.raw(),n=writes.length,s=await h.select();
 assert.equal(writes.length,n);assert.equal(m.raw(),receiverRaw);assert.equal(s.sha256,await fingerprint(l.view().engine.snapshot.last));assert.equal(s.measured,false);
 const receipt=h.confirm();assert.equal(receipt.sha256,s.sha256);assert.equal(writes.length,n+1);assert.equal(writes.at(-1)[0],METER_KEY);assert.equal(l.raw(),sourceRaw);
 assert.deepEqual(m.view().session.state.input,l.view().engine.snapshot.last);assert.equal(serialized(restore(m.raw())),m.raw());assert.equal(serialize(parse(l.raw()).events),sourceRaw);
 await assert.rejects(h.select(),/Duplicate/);assert.equal(writes.length,n+1);m.close();l.close()
});
test('cancel and stale source/receiver selections do not write receiver',async()=>{
 const {m,l,h,writes}=pair();let raw=m.raw();await h.select();h.cancel();assert.throws(h.confirm,/Choose/);assert.equal(raw,m.raw());
 await h.select();assert(l.dispatch('tau',50));assert.throws(h.confirm,/stale|lost/i);assert.equal(raw,m.raw());
 assert(l.dispatch('measure'));await h.select();assert(m.act('lambda'));raw=m.raw();const count=writes.length;
 assert.throws(h.confirm,/stale|lost/i);assert.equal(raw,m.raw());assert.equal(writes.length,count);m.close();l.close()
});
test('async selection digest cannot survive cancellation or interruption',async()=>{
 const {m,l}=pair();let unblock,entered;const gate=new Promise(r=>entered=r);
 const h=createReceiptHandoff({source:l,meter:m,digest:async r=>{entered();return new Promise(resolve=>{unblock=()=>resolve('0'.repeat(64))})}});
 const p=h.select();await gate;const before=m.raw();h.cancel();unblock();await assert.rejects(p,/cancelled/i);assert.equal(m.raw(),before);
 const q=h.select();await Promise.resolve();l.loss();unblock();await assert.rejects(q,/stale|lost/i);assert.equal(m.raw(),before);m.close();l.close()
});
test('source history collision, duplicate and older same-sample preflight are no-write',()=>{
 const {l}=pair(),current=l.view().engine.snapshot.last,session=step(newSession(),{type:'input',receipt:current}).session;
 assert.throws(()=>preflightReceipt(session,current),/Duplicate/);
 const changed=JSON.parse(JSON.stringify(current));changed.tau=.5;changed.spectrum.density_mW_per_nm=changed.inputSpectrum.density_mW_per_nm.map(v=>v*.5);changed.outputPower_mW=.5;changed.outputPower_W=.0005;
 assert.throws(()=>preflightReceipt(session,changed),/collision/);
 const older=JSON.parse(JSON.stringify(current));older.revision=current.revision-1;
 assert.throws(()=>preflightReceipt(session,older),/Older/);assert.equal(canonical(session.state.input),canonical(current));l.close()
});
test('blocked receiver path and external raw mutation fail closed',async()=>{
 const {m,l,h,data}=pair();assert(m.act('fiber'));await assert.rejects(h.select(),/Seat meter/);assert(m.act('fiber'));
 await h.select();const before=m.raw();data.set(LED_KEY,'external-corruption');assert.throws(h.confirm,/stale|lost/i);assert.equal(m.raw(),before);m.close();l.close()
});
test('writer GL hold only source, meter retained, quota failure preserves last raw',()=>{
 const f=pair(),mraw=f.m.raw(),lraw=f.l.raw();f.l.loss();f.m.loss();assert.equal(f.m.raw(),mraw);assert.notEqual(f.l.raw(),lraw);assert.equal(parse(f.l.raw()).snapshot.hold,true);
 assert(!f.m.act('power'));assert(!f.l.dispatch('knob',0));f.l.restoreGraphics();assert(f.l.dispatch('recover'));f.m.setHealthy();assert(f.m.act('backlight'));
 const before=f.l.raw();f.deny(LED_KEY);f.l.loss();assert.equal(f.l.raw(),before);assert.equal(f.l.view().engine.readOnly,true);assert.equal(f.storage.getItem(LED_KEY),before);f.l.restoreGraphics();assert.equal(f.l.guard(),null);f.m.close();f.l.close()
});
test('unverified post-write readback fails closed; no new session published',()=>{
 const f=pair(),s=f.m.view().session;f.lie();assert.equal(f.m.act('power'),false);assert.equal(f.m.view().session,s);assert.equal(f.m.guard(),null);f.l.close();f.m.close()
});
test('unsupported locks and stale async import read are read-only',async()=>{
 const f=fixtures();const m=createMeterController({storage:f.storage,locks:null});m.start();m.setHealthy();assert.equal(m.guard(),null);assert.equal(m.act('power'),false);assert.equal(f.writes.length,0);
 const a=f.make();receiverReady(a.m);const before=a.m.raw();let resolver;const pending=a.m.importJournal({size:before.length,text:()=>new Promise(r=>resolver=r)},()=>true);assert(a.m.act('backlight'));const changed=a.m.raw();resolver(before);await assert.rejects(pending,/changed/i);assert.equal(a.m.raw(),changed);a.m.close();a.l.close()
});
