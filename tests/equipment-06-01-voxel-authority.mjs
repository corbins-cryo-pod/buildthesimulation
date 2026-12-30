import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {append,blankRaw,createAuthority,parseRaw,rods,KEY,encodeRawUTF16LE,decodeRawUTF16LE} from '../public/equipment/06-01/voxel.mjs';
import {trustedAt,trustedStorage,nativeLossEvidence,installRendererBoundary,createRenderAdmission,createGuardedFrameLoop,storageEventDisposition,observeStorageEvent} from '../src/lib/equipment/06-01/voxel-boundary.mjs';
function fixture(initial=null,initialDeny=false,onRetire=()=>{}){
 let value=initial,deny=initialDeny,quota=false,owned=true,reads=0,writes=0,withdrawals=0,visible=true,labels='A',rawPublished=initial;
 const storage={getItem(k){assert.equal(k,KEY);reads++;if(deny)throw Error('denied');return value;},setItem(k,v){assert.equal(k,KEY);if(quota)throw Error('quota');value=v;writes++;}};
 const a=createAuthority({storage,owns:()=>owned,onWithdraw:()=>{onRetire();withdrawals++;visible=false;labels='—';rawPublished=undefined;owned=false;}});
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

test('historical synchronous observer counterexample: modeled capture order can mask two own reads; not proof of native order',()=>{
 const client=readFileSync(new URL('../src/lib/equipment/06-01/voxel-client.mjs',import.meta.url),'utf8');
 const themeSource=readFileSync(new URL('../public/scripts/theme.js',import.meta.url),'utf8');
 const registration=client.match(/^window\.addEventListener\('storage',e=>\{if\(observeStorageEvent\(e,window,storage,KEY,auth\)==='relevant'\)refresh\(\);\},true\);$/m)?.[0];
 const theme=client.match(/^ function theme\(\)\{[^\n]+\}$/m)?.[0];assert.ok(registration&&theme);
 assert.match(client,/function refresh\(\)\{\s*const a=state\(\);if\(!a.rawKnown\)\{neutral\(a.message\);return;\}/);
 // Historical CPU event-order counterexample using immediate theme() only,
 // not the current deferred observer and not native scheduling proof. Old
 // capture-priority model could hide the same-target native ordering failure.
 // The actual second red exposed the opposite callback/microtask ordering.
 for(const capture of [false,true]){
  const A=blankRaw(),f=fixture(A),listeners=[],timeline=[];let denyFresh=false,mutation=false,themeValue='light',freshDenials=0,clears=0,queued=0,draws=0;
  const w={matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(type,cb,options=false){listeners.push({type,cb,capture:options===true||options?.capture===true});},dispatchEvent(e){assert.notEqual(e.type,'bts:themechange','same light value has no themechange')}};
  const doc={documentElement:{dataset:{get theme(){return themeValue},set theme(v){themeValue=v;mutation=true}}},querySelectorAll:()=>[],addEventListener(){}};
  const fresh={getItem(k){assert.equal(k,'bts_theme');if(denyFresh){freshDenials++;throw Error('fresh accessor denied')}return 'light'}};
  new Function('window','document','localStorage','Event',themeSource)(w,doc,fresh,Event);
  mutation=false;
  const loop=createGuardedFrameLoop({current:()=>{const a=f.a.current();return a.rawKnown&&a.valid?a:null},same:f.a.same,schedule(){queued++;return queued},cancel(){},animate:()=>false,draw(){draws++;return true},onSettled(){}});
  const observe=new Function('state','sourceOK','checkContext','getComputedStyle','document','renderer','paint',theme+';return theme;')(f.a.current,true,()=>true,()=>({getPropertyValue:()=> '#252421'}),doc,{setClearColor(){clears++}},loop.request);
  const reg=capture?registration:registration.replace(',true);',');');assert.notEqual(registration,registration.replace(',true);',');'));
  new Function('window','observeStorageEvent','storage','KEY','auth','refresh',reg)(w,observeStorageEvent,f.storage,KEY,f.a,()=>{assert.equal(f.a.current().rawKnown,false)});
  const pre=f.reads;f.value=null;f.value=A;denyFresh=true;
  const e={type:'storage',isTrusted:true,currentTarget:w,target:w,storageArea:f.storage,key:null,oldValue:null,newValue:null};
  for(const row of listeners.filter(x=>x.type==='storage').sort((a,b)=>Number(b.capture)-Number(a.capture))){
   const before=f.reads;row.cb(e);timeline.push({capture:row.capture,reads:f.reads-before,withdrawn:f.withdrawals});
   if(mutation){mutation=false;const baseline=f.reads;observe();timeline.push({observerReads:f.reads-baseline,withdrawn:f.withdrawals});}
  }
  assert.equal(freshDenials,1);assert.equal(f.value,A);assert.equal(f.writes,0);assert.equal(f.withdrawals,1);assert.equal(f.owned,false);assert.equal(f.visible,false);assert.equal(draws,0);
  if(capture){assert.equal(f.reads-pre,0);assert.equal(clears,0);assert.equal(queued,0);assert.deepEqual(timeline,[{capture:true,reads:0,withdrawn:1},{capture:false,reads:0,withdrawn:1},{observerReads:0,withdrawn:1}]);}
  else{assert.equal(f.reads-pre,2);assert.equal(clears,1);assert.equal(queued,1);assert.deepEqual(timeline,[{capture:false,reads:0,withdrawn:0},{observerReads:2,withdrawn:0},{capture:false,reads:0,withdrawn:1}]);}
 }
});

function extractedDeferredFixture(){
 const source=readFileSync(new URL('../src/lib/equipment/06-01/voxel-client.mjs',import.meta.url),'utf8');
 const queueSource=source.match(/^function createDeferredTheme\(\{schedule,cancel,apply\}\)\{[\s\S]*?^\}/m)?.[0];
 const retireSource=source.match(/^function retireTheme\(\)\{[^\n]+\}$/m)?.[0];
 const themeSource=source.match(/^ function theme\(\)\{[^\n]+\}$/m)?.[0];
 assert.ok(queueSource&&retireSource&&themeSource);
 assert.match(source,/const themeQueue=createDeferredTheme\(\{schedule:cb=>setTimeout\(cb,0\),cancel:id=>clearTimeout\(id\),apply:theme\}\);/);
 assert.match(source,/const observer=new MutationObserver\(themeQueue.request\);/);
 assert.match(source,/stopTheme=\(\)=>\{themeQueue.retire\(\);observer.disconnect\(\);\};/);
 assert.match(source,/if\(themeRetired\)stopTheme\(\);else\{observer.observe\(document.documentElement,\{attributes:true,attributeFilter:\['class','data-theme','style'\]\}\);theme\(\);\}/);
 assert.match(source,/function withdraw\(message\)\{\s*retireTheme\(\);stopPlay\(\);retireFrame\(\)/);
 const create=new Function(queueSource+';return createDeferredTheme;')();
 let retire=()=>{},hookCalls=0,clears=[],draws=0,palette='#252421',timerID=0,frameID=0;
 const f=fixture(blankRaw(),false,()=>{retire();hookCalls++}),timers=new Map(),timerCancels=[],frames=new Map();
 const loop=createGuardedFrameLoop({current:()=>{const v=f.a.current();return v.rawKnown&&v.valid?v:null},same:f.a.same,schedule(cb){frames.set(++frameID,cb);return frameID},cancel(){},animate:()=>false,draw(){draws++;return true},onSettled(){}});
 const theme=new Function('state','sourceOK','checkContext','getComputedStyle','document','renderer','paint',themeSource+';return theme;')(f.a.current,true,()=>true,()=>({getPropertyValue:()=>palette}),{documentElement:{}},{setClearColor(c){clears.push(c)}},loop.request);
 const queue=create({schedule(cb){timers.set(++timerID,cb);return timerID},cancel(id){timerCancels.push(id)},apply:theme});
 let disconnects=0;
 const binding=new Function('stopTheme','let themeRetired=false;'+retireSource+';return {retireTheme,get retired(){return themeRetired}};')(()=>{queue.retire();disconnects++;});
 retire=binding.retireTheme;
 return {source,f,queue,binding,theme,timers,timerCancels,frames,clears, get draws(){return draws},get hookCalls(){return hookCalls},get disconnects(){return disconnects},get timerID(){return timerID},set palette(v){palette=v}};
}
test('exact deferred theme callback: earlier native Window theme listener mutation microtask cannot read or draw before later station storage invalidation',()=>{
 const q=extractedDeferredFixture(),{f}=q,raw=f.value;
 const globalTheme=readFileSync(new URL('../public/scripts/theme.js',import.meta.url),'utf8');
 const registration=q.source.match(/^window\.addEventListener\('storage',e=>\{if\(observeStorageEvent\(e,window,storage,KEY,auth\)==='relevant'\)refresh\(\);\},true\);$/m)?.[0];assert.ok(registration);
 const listeners=[];let mutation=false,value='light',freshDenied=false,denials=0;
 const w={matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(type,cb,options=false){if(type==='storage')listeners.push({cb,options})},dispatchEvent(e){assert.notEqual(e.type,'bts:themechange')}};
 const d={documentElement:{dataset:{get theme(){return value},set theme(x){value=x;mutation=true}}},querySelectorAll:()=>[],addEventListener(){}};
 const fresh={getItem(k){assert.equal(k,'bts_theme');if(freshDenied){denials++;throw Error('fresh access denied')}return 'light'}};
 new Function('window','document','localStorage','Event',globalTheme)(w,d,fresh,Event);mutation=false;
 new Function('window','observeStorageEvent','storage','KEY','auth','refresh',registration)(w,observeStorageEvent,f.storage,KEY,f.a,()=>{assert.equal(f.a.current().rawKnown,false)});
 assert.equal(listeners.length,2);assert.equal(listeners[0].options,false);assert.equal(listeners[1].options,true);
 const reads=f.reads;f.value=null;f.value=raw;freshDenied=true;
 const event={type:'storage',isTrusted:true,currentTarget:w,target:w,storageArea:f.storage,key:null,oldValue:null,newValue:null};
 // Model the exact order demonstrated by the actual second red: earlier
 // global listener, intervening observer microtask, then station capture.
 listeners[0].cb(event);assert.equal(denials,1);assert.equal(mutation,true);
 q.queue.request();assert.equal(q.timerID,1);assert.equal(f.reads,reads);assert.equal(q.clears.length,0);assert.equal(q.frames.size,0);assert.equal(f.writes,0);
 listeners[1].cb(event);assert.equal(f.withdrawals,1);assert.equal(q.binding.retired,true);assert.deepEqual(q.timerCancels,[1]);assert.equal(q.disconnects,1);
 assert.equal(f.reads,reads);assert.equal(f.value,raw);assert.equal(f.writes,0);assert.equal(f.visible,false);assert.equal(f.owned,false);
 q.timers.get(1)();q.queue.request();assert.equal(q.timerID,1);assert.equal(f.reads,reads);assert.equal(q.draws,0);assert.equal(q.frames.size,0);assert.equal(q.clears.length,0);
});
test('deferred theme coalesces native tasks, uses latest valid writable/read-only theme, cancels on actual source stale/loss/pagehide; fresh station remains independent',()=>{
 for(const readableOnly of [false,true]){
  const q=extractedDeferredFixture(),{f}=q;if(readableOnly)f.release();
  // Startup still calls the unchanged original theme synchronously.
  q.theme();assert.deepEqual(q.clears,['#252421']);const firstFrame=q.frames.get(1);assert.ok(firstFrame);firstFrame(100);assert.equal(q.draws,1);
  const reads=f.reads;q.palette='#aabbcc';q.queue.request();q.palette='#112233';q.queue.request();q.palette='#ddccbb';q.queue.request();
  assert.equal(q.timerID,1);assert.equal(f.reads,reads);assert.equal(q.clears.length,1);assert.equal(q.draws,1);
  q.timers.get(1)();assert.deepEqual(q.clears,['#252421','#ddccbb']);assert.equal(f.reads,reads+2);assert.equal(f.writes,0);
  q.frames.get(2)(101);assert.equal(q.draws,2);assert.equal(f.a.current().authority,!readableOnly);
 }
 const stale=extractedDeferredFixture();stale.queue.request();const B=append(null,'design',rods(4));stale.f.value=B;stale.timers.get(1)();
 assert.equal(stale.f.value,B);assert.equal(stale.f.writes,0);assert.equal(stale.f.withdrawals,1);assert.equal(stale.binding.retired,true);assert.equal(stale.clears.length,0);assert.equal(stale.frames.size,0);assert.equal(stale.draws,0);
 stale.queue.request();assert.equal(stale.timerID,1);
 const loss=extractedDeferredFixture();loss.queue.request();
 const quarantine=loss.source.match(/^function quarantineGraphics\(\)\{[\s\S]*?^\}/m)?.[0];assert.ok(quarantine);
 const lose=new Function('retireTheme','auth','stopPlay','retireFrame','neutral','cancelConsent','let lostQuarantine=false,graphics=true,chooserToken=null;'+quarantine+';return quarantineGraphics;')(loss.binding.retireTheme,loss.f.a,()=>{},()=>{},()=>{},null);
 lose();assert.equal(loss.binding.retired,true);assert.deepEqual(loss.timerCancels,[1]);const lossReads=loss.f.reads;
 loss.timers.get(1)();loss.queue.request();assert.equal(loss.f.reads,lossReads);assert.equal(loss.clears.length,0);assert.equal(loss.draws,0);assert.equal(loss.f.writes,0);assert.equal(loss.timerID,1);
 const page=extractedDeferredFixture();page.queue.request();const pageRegistration=page.source.match(/^window\.addEventListener\('pagehide',e=>\{[\s\S]*?^\}\);$/m)?.[0];assert.ok(pageRegistration);
 let dispatch;const window={addEventListener(type,cb){assert.equal(type,'pagehide');dispatch=cb;}};
 new Function('window','trustedAt','retireTheme','stopPlay','retireFrame','auth','releaseWriter','neutral','cancelConsent','let terminal=false,chooserToken=null;'+pageRegistration)(window,trustedAt,page.binding.retireTheme,()=>{},()=>{},page.f.a,page.f.release,()=>{},null);
 dispatch({isTrusted:false,currentTarget:window});assert.equal(page.binding.retired,false);assert.equal(page.timerCancels.length,0);
 dispatch({isTrusted:true,currentTarget:window});assert.equal(page.binding.retired,true);assert.deepEqual(page.timerCancels,[1]);const pageReads=page.f.reads;
 page.timers.get(1)();page.queue.request();assert.equal(page.f.reads,pageReads);assert.equal(page.clears.length,0);assert.equal(page.draws,0);assert.equal(page.f.writes,0);assert.equal(page.timerID,1);
 const fresh=extractedDeferredFixture();fresh.palette='#f5f1e6';fresh.queue.request();fresh.timers.get(1)();assert.deepEqual(fresh.clears,['#f5f1e6']);assert.equal(fresh.binding.retired,false);assert.equal(fresh.f.writes,0);
 const startup=fresh.source.match(/^ if\(themeRetired\)stopTheme\(\);else\{observer.observe\(document.documentElement,\{attributes:true,attributeFilter:\['class','data-theme','style'\]\}\);theme\(\);\}$/m)?.[0];assert.ok(startup);
 let stopped=0,observed=0,immediate=0;const document={documentElement:{}};
 const observer={observe(target,options){assert.equal(target,document.documentElement);assert.deepEqual(options,{attributes:true,attributeFilter:['class','data-theme','style']});observed++}};
 const init=new Function('themeRetired','stopTheme','observer','document','theme',startup);
 init(true,()=>stopped++,observer,document,()=>immediate++);assert.deepEqual([stopped,observed,immediate],[1,0,0]);
 init(false,()=>stopped++,observer,document,()=>immediate++);assert.deepEqual([stopped,observed,immediate],[1,1,1]);
});
