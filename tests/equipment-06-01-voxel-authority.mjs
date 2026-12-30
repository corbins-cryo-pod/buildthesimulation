import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {append,blankRaw,createAuthority,parseRaw,rods,KEY,encodeRawUTF16LE,decodeRawUTF16LE} from '../public/equipment/06-01/voxel.mjs';
import {trustedAt,trustedStorage,nativeLossEvidence,installRendererBoundary,createRenderAdmission,createGuardedFrameLoop,storageEventDisposition,observeStorageEvent} from '../src/lib/equipment/06-01/voxel-boundary.mjs';
function fixture(initial=null,initialDeny=false){
 let value=initial,deny=initialDeny,quota=false,owned=true,reads=0,writes=0,withdrawals=0,visible=true,labels='A',rawPublished=initial;
 const storage={getItem(k){assert.equal(k,KEY);reads++;if(deny)throw Error('denied');return value;},setItem(k,v){assert.equal(k,KEY);if(quota)throw Error('quota');value=v;writes++;}};
 const a=createAuthority({storage,owns:()=>owned,onWithdraw:()=>{withdrawals++;visible=false;labels='—';rawPublished=undefined;owned=false;}});
 a.load();a.graphics(true);
 return {a,storage,get value(){return value},set value(v){value=v},get writes(){return writes},get reads(){return reads},get withdrawals(){return withdrawals},get visible(){return visible},get labels(){return labels},get rawPublished(){return rawPublished},get owned(){return owned},deny(v=true){deny=v},quota(){quota=true},release(){owned=false}};
}
test('stale B before any notification/getter withdraws synchronously, unknown has no old raw or geometry',()=>{
 const A=append(null,'design',rods(3)),B=append(null,'design',rods(4)),f=fixture(A),token=f.a.token();
 assert.equal(f.a.current().state.design.id,'parallel-3');f.value=B;
 const s=f.a.current();assert.equal(s.status,'unknown');assert.equal(s.rawKnown,false);assert.equal(s.raw,undefined);assert.equal(s.state,null);assert.equal(s.authority,false);
 assert.equal(f.withdrawals,1);assert.equal(f.owned,false);assert.equal(f.visible,false);assert.equal(f.labels,'—');assert.equal(f.rawPublished,undefined);
 assert.equal(f.a.same(token),false);f.a.acceptImport(token,blankRaw());f.a.act('mount');f.a.load();f.a.graphics(true);assert.equal(f.value,B);assert.equal(f.writes,0);assert.equal(f.a.current().rawKnown,false);assert.equal(f.withdrawals,1);
});
test('initial denied and later recovered access remain sticky unknown, never virgin empty or readable corrupt',()=>{
 const f=fixture(null,true);assert.equal(f.a.current().status,'unknown');assert.equal(f.a.current().raw,undefined);assert.equal(f.a.current().state,null);assert.equal(f.a.current().repairable,false);assert.equal(f.withdrawals,1);
 f.deny(false);f.value=blankRaw();f.a.load();f.a.graphics(true);assert.equal(f.a.current().status,'unknown');assert.throws(()=>f.a.token());assert.throws(()=>f.a.token(true));assert.equal(f.writes,0);
 const g=fixture('literal\u0000\ud800\r\n');assert.equal(g.a.current().status,'corrupt');assert.equal(g.a.current().raw,'literal\u0000\ud800\r\n');assert.equal(g.a.current().state,null);assert.equal(g.a.current().repairable,true);
 g.deny();assert.equal(g.a.current().status,'unknown');assert.equal(g.a.current().raw,undefined);assert.equal(g.withdrawals,1);assert.equal(g.owned,false);
});
test('actual extracted renderer admission calls the original method when healthy and stops shared/direct callback before stale draw',()=>{
 const A=append(null,'design',rods(3)),B=append(null,'design',rods(4)),f=fixture(A);let draws=0,errors=0,hidden=0;const scene={},camera={};
 const renderer={render(s,c){assert.equal(this,renderer);assert.equal(s,scene);assert.equal(c,camera);draws++;}};
 const shared=installRendererBoundary(renderer,createRenderAdmission({current:f.a.current,checkContext:()=>true,scene,camera,hideCorrupt:()=>hidden++}),()=>errors++);
 assert.equal(shared.call(renderer,scene,camera),true);assert.equal(renderer.render(scene,camera),true);assert.equal(draws,2);
 f.value=B; // before native storage notification; deliberate direct bypass of ordinary frame function.
 assert.equal(shared.call(renderer,scene,camera),false);assert.equal(draws,2);assert.equal(renderer.render(scene,camera),false);
 assert.equal(f.withdrawals,1);assert.equal(f.visible,false);assert.equal(f.rawPublished,undefined);assert.equal(f.owned,false);assert.equal(f.writes,0);assert.equal(f.a.current().state,null);assert.equal(hidden,0);assert.equal(errors,0);
});
test('outer renderer rechecks raw after attachment examination, corrupt neutral paint only',()=>{
 const f=fixture(blankRaw()),scene={},camera={};let draws=0;
 const renderer={render(){draws++;}},a=createRenderAdmission({current:f.a.current,checkContext:()=>{f.value=append(null,'design',rods(5));return true;},scene,camera,hideCorrupt:()=>{throw Error('should not paint')}});
 installRendererBoundary(renderer,a,()=>{throw Error('unexpected failure')});assert.equal(renderer.render(scene,camera),false);assert.equal(draws,0);assert.equal(f.withdrawals,1);
 const g=fixture('corrupt'),r={render(){draws++;}},counts={hidden:0};installRendererBoundary(r,createRenderAdmission({current:g.a.current,checkContext:()=>true,scene,camera,hideCorrupt:()=>counts.hidden++}),()=>{throw Error('unexpected failure')});
 assert.equal(r.render(scene,camera),true);assert.equal(counts.hidden,1);assert.equal(draws,1);assert.equal(g.a.current().state,null);assert.equal(g.a.current().authority,false);
 assert.equal(r.render({},camera),false);assert.equal(draws,1);
});
test('exact UTF16LE forensic bytes preserve NUL, CRLF, paired and lone surrogates with no BOM or UTF8 replacement',()=>{
 const raw='A\u0000\r\n\ud800\ud83d\ude00\udc00Z';
 const bytes=encodeRawUTF16LE(raw);assert.deepEqual([...bytes],[65,0,0,0,13,0,10,0,0,216,61,216,0,222,0,220,90,0]);
 assert.equal(decodeRawUTF16LE(bytes),raw);assert.equal(bytes.length,raw.length*2);assert.throws(()=>decodeRawUTF16LE(new Uint8Array([1])));assert.throws(()=>encodeRawUTF16LE(undefined));
 const canonical=append(null,'design',rods(5));assert.equal(decodeRawUTF16LE(encodeRawUTF16LE(canonical)),canonical);
});
test('trusted native storage filter rejects synthetic, foreign key, foreign area or target, accepts actual exact/null key evidence model',()=>{
 const w={},s={},event={isTrusted:true,currentTarget:w,target:w,storageArea:s,key:KEY};
 assert.equal(trustedAt(event,w),true);assert.equal(trustedStorage(event,w,s,KEY),true);assert.equal(trustedStorage({...event,key:null},w,s,KEY),true);assert.equal(storageEventDisposition({...event,storageArea:null},w,s,KEY),'unknown');assert.equal(storageEventDisposition({...event,storageArea:{}},w,s,KEY),'foreign');const denied={...event,get storageArea(){throw Error('denied')}};assert.equal(storageEventDisposition(denied,w,s,KEY),'unknown');
 for(const wrong of [{isTrusted:false},{key:'other'},{storageArea:{}},{target:{}},{currentTarget:{}}])assert.equal(trustedStorage({...event,...wrong},w,s,KEY),false);
});
test('pre-event genuine GL quarantine cannot write a hold; synthetic/foreign/false native evidence inert; one trusted native loss then no resurrection',()=>{
 const f=fixture();f.a.act('mount');f.a.act('begin');const A=f.value,w=f.writes,c={},other={},ctx={isContextLost:()=>true};
 const e={isTrusted:true,currentTarget:c,target:c};
 f.a.quarantine();assert.equal(f.value,A);assert.equal(f.writes,w);assert.equal(f.a.current().authority,false);
 for(const evidence of [nativeLossEvidence({...e,isTrusted:false},c,ctx),nativeLossEvidence({...e,target:other},c,ctx),nativeLossEvidence(e,c,{isContextLost:()=>false})]){
  f.a.lost(evidence);assert.equal(f.value,A);assert.equal(f.writes,w);
 }
 f.a.graphics(true);assert.equal(f.a.current().authority,false);
 const evidence=nativeLossEvidence(e,c,ctx);f.a.lost(evidence);assert.equal(f.writes,w+1);assert.equal(parseRaw(f.value).state.phase,'held');
 f.a.lost(evidence);assert.equal(f.writes,w+1);f.a.graphics(true);assert.equal(f.a.current().authority,false);
 const g=fixture(A);g.a.act('step');assert.equal(g.value,A);g.a.act('recover');assert.equal(parseRaw(g.value).state.phase,'empty');
 const h=fixture(A);h.a.quarantine();h.release();h.a.lost(evidence);assert.equal(h.value,A);assert.equal(h.writes,0);
 const freshInterrupted=fixture(A);freshInterrupted.a.quarantine();freshInterrupted.a.lost(evidence);assert.equal(freshInterrupted.value,A);assert.equal(freshInterrupted.writes,0);
});
test('combined true loss and quota/read failure or external drift retains exact preceding/current raw without fake hold',()=>{
 const A=append(append(null,'mount'),'begin'),B=append(null,'design',rods(2)),e={trusted:true,sameCanvas:true,actualLost:true};
 for(const kind of ['quota','deny','drift']){
  const f=fixture();f.a.act('mount');f.a.act('begin');assert.equal(f.value,A);const priorWrites=f.writes;f.a.quarantine();if(kind==='quota')f.quota();if(kind==='deny')f.deny();if(kind==='drift')f.value=B;
  f.a.lost(e);assert.equal(f.value,kind==='drift'?B:A);assert.equal(f.writes,priorWrites);assert.equal(f.a.current().status,'unknown');assert.equal(f.withdrawals,1);
 }
});

test('actual extracted scheduled callback, generation replacement and pre-notification stale raw cannot advance or draw',()=>{
 const f=fixture(blankRaw()),scene={},camera={};let draws=0,animations=0,settlements=0,id=0;const queued=new Map(),canceled=[];
 const renderer={render(){draws++;}};
 installRendererBoundary(renderer,createRenderAdmission({current:f.a.current,checkContext:()=>true,scene,camera,hideCorrupt:()=>{}}),()=>{throw Error('unexpected')});
 const gate=()=>{const s=f.a.current();return s.rawKnown&&s.valid?s:null;};
 const loop=createGuardedFrameLoop({current:gate,same:f.a.same,schedule:cb=>{queued.set(++id,cb);return id},cancel:i=>canceled.push(i),animate:dt=>{assert.ok(dt>=0&&dt<=.05);animations++;return true;},movingNow:()=>true,draw:()=>renderer.render(scene,camera),onSettled:()=>settlements++});
 loop.request();queued.get(1)(100);assert.equal(animations,1);assert.equal(draws,1);assert.ok(queued.has(2));
 // Retrograde callback only schedules a replacement, never animates/draws.
 queued.get(2)(99);assert.equal(animations,1);assert.equal(draws,1);assert.ok(queued.has(3));
 // Ordinary approved own write legitimately replaces the scheduled generation.
 f.a.act('design',rods(4));loop.request();assert.ok(canceled.includes(3));queued.get(3)(101);assert.equal(animations,1);assert.equal(draws,1);
 queued.get(4)(102);assert.equal(animations,2);assert.equal(draws,2);
 f.value=append(null,'design',rods(5));queued.get(5)(103);assert.equal(animations,2);assert.equal(draws,2);assert.equal(f.withdrawals,1);assert.equal(f.owned,false);assert.equal(settlements,0);
 assert.equal(renderer.render(scene,camera),false);assert.equal(draws,2);
});

test('captured trusted own-key B→A and clear→A withdraw before getter even though current raw restored',()=>{
 const A=append(null,'design',rods(3)),B=append(null,'design',rods(4)),w={};
 for(const kind of ['B-to-A','clear-to-A']){
  const f=fixture(A),token=f.a.token(),preReads=f.reads;
  f.value=kind==='clear-to-A'?null:B;f.value=A;
  const e={isTrusted:true,currentTarget:w,target:w,storageArea:f.storage,key:kind==='clear-to-A'?null:KEY,oldValue:A,newValue:kind==='clear-to-A'?null:B};
  assert.equal(observeStorageEvent(e,w,f.storage,KEY,f.a),'relevant');
  // No live getter was required, no draw or write; captured transition alone
  // synchronously retired the actual callback's bound writer and UI projection.
  assert.equal(f.reads,preReads);assert.equal(f.withdrawals,1);assert.equal(f.owned,false);assert.equal(f.visible,false);assert.equal(f.labels,'—');assert.equal(f.rawPublished,undefined);assert.equal(f.writes,0);
  assert.equal(f.a.current().status,'unknown');assert.equal(f.a.current().raw,undefined);assert.equal(f.a.current().state,null);
  f.a.acceptImport(token,blankRaw());f.a.load();f.a.graphics(true);assert.equal(f.value,A);assert.equal(f.writes,0);assert.equal(f.withdrawals,1);
 }
});
test('actual captured storage path: foreign/session/synthetic irrelevant, same-value relevant rereads live and unreadable payload fails closed',()=>{
 const A=blankRaw(),B=append(null,'design',rods(5)),w={};
 const f=fixture(A),base={isTrusted:true,currentTarget:w,target:w,storageArea:f.storage,key:KEY,newValue:B},n=f.reads;
 for(const e of [{...base,isTrusted:false},{...base,storageArea:{}},{...base,key:'other'},{...base,target:{}},{...base,currentTarget:{}}]){
  assert.ok(['ignore','foreign'].includes(observeStorageEvent(e,w,f.storage,KEY,f.a)));assert.equal(f.reads,n);assert.equal(f.withdrawals,0);
 }
 assert.equal(observeStorageEvent({...base,newValue:A},w,f.storage,KEY,f.a),'relevant');assert.ok(f.reads>n);assert.equal(f.a.current().authority,true);assert.equal(f.writes,0);
 f.deny();observeStorageEvent({...base,newValue:A},w,f.storage,KEY,f.a);assert.equal(f.withdrawals,1);assert.equal(f.a.current().status,'unknown');assert.equal(f.writes,0);
 const g=fixture(A),bad={...base,storageArea:g.storage,get newValue(){throw Error('denied payload')}};
 assert.equal(observeStorageEvent(bad,w,g.storage,KEY,g.a),'unknown');assert.equal(g.withdrawals,1);assert.equal(g.a.current().rawKnown,false);assert.equal(g.writes,0);
 const h=fixture(A);observeStorageEvent({...base,storageArea:null},w,h.storage,KEY,h.a);assert.equal(h.withdrawals,1);assert.equal(h.a.current().rawKnown,false);assert.equal(h.writes,0);
});
test('author hidden rule overrides regular canvas display and initial markup is hidden/aria-hidden',()=>{
 const source=readFileSync(new URL('../src/pages/simulations/equipment/06-01/simulator.astro',import.meta.url),'utf8');
 const regular=source.indexOf('.voxel-camera canvas{width:100%;height:100%;display:block;touch-action:none}');
 const hidden=source.indexOf('.voxel-camera canvas[hidden]{display:none}');
 assert.ok(regular>=0&&hidden>regular,'explicit more-specific author display:none after ordinary canvas rule');
 assert.match(source,/<canvas id="gt2-voxel-canvas" hidden aria-hidden="true" aria-label=/);
 const client=readFileSync(new URL('../src/lib/equipment/06-01/voxel-client.mjs',import.meta.url),'utf8');
 assert.match(client,/canvas\.hidden=true;canvas\.setAttribute\('aria-hidden','true'\)/);
 assert.match(client,/canvas\.hidden=false;canvas\.removeAttribute\('aria-hidden'\)/);
 assert.match(client,/observeStorageEvent\(e,window,storage,KEY,auth\)/);
});
