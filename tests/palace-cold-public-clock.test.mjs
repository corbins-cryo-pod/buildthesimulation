import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hoursAt,coldPublicClockEntryAllowed,createColdPublicClockAlignment} from '../src/lib/crystal-palace/world-clock.js';
import {createWorldSession} from '../src/lib/crystal-palace/world-session.js';

const publicCase={publicNull:true,clock:true,beforeReady:true};
const anchor=Date.UTC(2026,0,1,19,30),environment={hour:14.5,clock:true,anchor,time:'day',weather:'clear',lamps:'auto'};
const timeNow=anchor+(360*24+5.7633-14.5)*3600000;
const target=hoursAt(environment,timeNow);
assert.ok(Math.abs(target-5.7633)<1e-9);

test('one initial authoritative public live-clock display, consumes once and owns no clock state',()=>{
 const p=createColdPublicClockAlignment();p.authoritative(publicCase);
 const before=JSON.stringify(environment);
 assert.equal(p.advance(14.5,target,true,'visitor'),target);
 assert.equal(p.advance(target,22,true,'visitor'),target);
 p.authoritative(publicCase);assert.equal(p.advance(target,18,true,'visitor'),target);
 assert.equal(JSON.stringify(environment),before);
});
test('exact public null, real clock, prior ready, and actual role are mandatory; finite wrap boundary only',()=>{
 for(const arm of [{...publicCase,publicNull:false},{...publicCase,clock:false},{...publicCase,beforeReady:false},{...publicCase,publicNull:1}]){
  const p=createColdPublicClockAlignment();p.authoritative(arm);assert.equal(p.advance(14.5,target,true,'visitor'),14.5);
 }
 for(const [role,clock] of [['owner',true],['unknown',true],['visitor',false],['guest',1]]){
  const p=createColdPublicClockAlignment();p.authoritative(publicCase);assert.equal(p.advance(14.5,target,clock,role),14.5);
 }
 for(const n of [NaN,Infinity,-1,24,undefined,'5.76']){
  const p=createColdPublicClockAlignment();p.authoritative(publicCase);assert.equal(p.advance(14.5,n,true,'guest'),14.5);
 }
 for(const n of [0,23.999,target]){
  const p=createColdPublicClockAlignment();p.authoritative(publicCase);assert.equal(p.advance(14.5,n,true,'guest'),n);
 }
});
test('manual before or after authority, second authoritative replacement, consumed before authority, retries and saved draft cannot re-arm',()=>{
 const cases=[
  p=>{p.manualEdit();p.authoritative(publicCase);},
  p=>{p.authoritative(publicCase);p.manualEdit();},
  p=>{p.authoritative(publicCase);p.authoritative({...publicCase,publicNull:false});},
  p=>{p.authoritative(publicCase);p.authoritative(publicCase);},
  p=>{p.authoritative({...publicCase,publicNull:false});p.authoritative(publicCase);},
  p=>{p.advance(14.5,target,true,'visitor');p.authoritative(publicCase);},
 ];
 for(const arrange of cases){const p=createColdPublicClockAlignment();arrange(p);assert.equal(p.advance(14.5,target,true,'visitor'),14.5);}
});

const source=readFileSync(new URL('../src/lib/crystal-palace/palace-vr.js',import.meta.url),'utf8');
const start=source.indexOf('  function advanceEnvironment(dt) {'),end=source.indexOf('\n  const unlockSound',start);
assert.ok(start>0&&end>start);
const actualAdvance=source.slice(start,end);
// Execute the actual source function with stock scalar/environment stubs.
// This verifies ordering and actual displayed hour delivered to daylight;
// never claims real browser rendering or model behavior.
function sourceFixture({armed=true,role='visitor',clock=true,entry=''}={}){
 const p=createColdPublicClockAlignment();if(armed)p.authoritative({...publicCase,publicNull:coldPublicClockEntryAllowed(new URLSearchParams(entry))});
 const env={...environment,clock},events=[];
 const create=new Function('hoursAt','coldPublicClock','worldEnvironment','accountRole','initialNow','events',`
  let now=initialNow,targetHour=14.5,hour=14.5,clouds=0,targetClouds=0,lampLevel=0,lastClockMinute=-1;
  const worldNow=()=>now,environmentControls={displayHour:x=>events.push(['display',x])},commandMenu=null;
  const THREE={MathUtils:{lerp:(a,b,t)=>a+(b-a)*t}},solarDaylight=()=>0.5,requestedLampLevel=d=>d;
  const noop=()=>{},lamps={setLevel:noop,setDaylight:noop,setLocalReflections:noop,setBenchLevel:noop,setBenchSources:noop,update:noop};
  const settings={lamps:'auto'},furniture=null,construction=null,floorShadows=null,renderer={xr:{isPresenting:false}},performanceMode='balanced';
  const weatherForward={copy:noop},headForward={},camera={getWorldDirection:noop},storm={update:()=>0},eyePosition={};
  const daylight={update:(...x)=>events.push(['daylight',...x])},ambience={update:noop};
  ${actualAdvance}
  return {advanceEnvironment,setNow:x=>now=x,getHour:()=>hour,getTarget:()=>targetHour,getClouds:()=>clouds,getLamp:()=>lampLevel};
 `);
 return {env,events,p,...create(hoursAt,p,env,role,timeNow,events)};
}
test('actual advanceEnvironment source initializes precise public target once; old stale preset interpolates, future edits retain old easing',()=>{
 const cold=sourceFixture(),old=sourceFixture({armed:false});
 cold.advanceEnvironment(.0166);old.advanceEnvironment(.0166);
 assert.equal(cold.getHour(),target);assert.equal(cold.events.at(-1)[1],target);
 assert.ok(old.getHour()>14&&old.getHour()<14.5);
 assert.equal(cold.getTarget(),old.getTarget());assert.equal(cold.getClouds(),old.getClouds());assert.equal(cold.getLamp(),old.getLamp());
 // A later live-clock offset is eased, not snapped again.
 const nextNow=timeNow+3600000;cold.setNow(nextNow);cold.advanceEnvironment(.1);
 const next=hoursAt(cold.env,nextNow),expected=(target+(((next-target+36)%24)-12)*(-Math.expm1(-2.7*.1))+24)%24;
 assert.ok(Math.abs(cold.getHour()-expected)<1e-12);assert.notEqual(cold.getHour(),next);
 const owner=sourceFixture({role:'owner'});owner.advanceEnvironment(.0166);assert.equal(owner.getHour(),old.getHour());
 const manual=sourceFixture();manual.p.manualEdit();manual.advanceEnvironment(.0166);assert.equal(manual.getHour(),old.getHour());
 const stopped=sourceFixture({clock:false});stopped.advanceEnvironment(.0166);assert.equal(stopped.getHour(),14.5);
});
test('source wiring retains exact public anchor, manual gesture only, authority before restoration and real ready pre-render order',()=>{
 assert.match(source,/if\(userGesture&&\['time','hour','clock'\]\.includes\(key\)\)coldPublicClock\.manualEdit\(\);/);
 assert.match(source,/const firstParams=new URL\(location.href\).searchParams;\s*const coldPublicEntry=coldPublicClockEntryAllowed\(firstParams\);/);
 assert.match(source,/const implicitTime=!timeParams\.has\('hour'\)&&!timeParams\.has\('time'\);/);
 assert.match(source,/if \(!world && implicitTime\) \{[\s\S]*?worldEnvironment\.anchor=Date\.UTC\(2026,0,1,19,30\);\s*\}/);
 assert.match(source,/coldPublicClock\.authoritative\(\{publicNull:coldPublicEntry&&world===null&&implicitTime,clock:worldEnvironment\.clock,beforeReady:!ready\}\);/);
 assert.ok(source.indexOf('coldPublicClock.authoritative')<source.indexOf('environmentControls.restore({...effects,hour:hoursAt'));
 assert.ok(source.indexOf('targetHour = hoursAt(worldEnvironment,worldNow());')<source.indexOf('hour = coldPublicClock.advance('));
 assert.ok(source.indexOf('hour = coldPublicClock.advance(')<source.indexOf('const blend = -Math.expm1(-2.7 * dt);'));
 assert.match(source,/await openingWorld;[\s\S]*?ready = startup\.ready\(loaded\);/);
 assert.match(source,/if \(ready && feet\) \{[\s\S]*?advanceEnvironment\(elapsed\);/);
 assert.match(source,/if\(!renderer\.xr\.isPresenting && \(validation\?\.visible \|\| research\?\.visible \|\| !ready\)\)return;/);
 assert.match(source,/const openingWorld = study \? Promise\.resolve\(\) : worldSession\.start\(\);/);
});

function storage(initial={}){const m=new Map(Object.entries(initial));return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),get length(){return m.size;}};}
test('real world session public GET vs owner/saved/conflict: alignment does not edit or send world',async()=>{
 for(const [role,world,want] of [['visitor',null,true],['guest',null,true],['owner',null,false],
  ['visitor',{version:1,environment:{...environment}},false],['owner',{version:1,environment:{...environment}},false]]){
  const p=createColdPublicClockAlignment(),requests=[];let actualRole;
  const session=createWorldSession({capture:()=>{throw Error('No cold clock capture');},
   apply:w=>p.authoritative({publicNull:w===null,clock:true,beforeReady:true}),show:s=>actualRole=s.role,
   request:async(path,opts)=>{requests.push([path,opts.method??'GET']);return {ok:true,json:async()=>({role,revision:0,savedAt:null,world,serverTime:timeNow})};},
   local:storage(),session:storage(),schedule:()=>0,unschedule:()=>{},uuid:()=> 'fixed-test-tab'});
  await session.start();
  assert.equal(actualRole,role);assert.equal(p.advance(14.5,target,true,actualRole),want?target:14.5);
  assert.deepEqual(requests,[['/api/palace/world','GET']]);session.dispose();
 }
});

test('actual owner draft/recovery authority replacement and conflict read cannot align or write clock',async()=>{
 for(const conflict of [false,true]){
  const p=createColdPublicClockAlignment(),requests=[],applies=[];let shown;
  const saved={version:1,environment:{...environment,hour:11}},draft={version:1,environment:{...environment,hour:20,clock:false}};
  const local=storage({'palace.owner-draft.v1.fixed-test-tab':JSON.stringify({revision:conflict?1:0,world:draft,operation:'old',edited:1})});
  const session=createWorldSession({capture:()=>{throw Error('No cold clock capture');},
   apply:w=>{applies.push(w);p.authoritative({publicNull:w===null,clock:w?.environment?.clock,beforeReady:true});},show:s=>shown=s,
   request:async(path,opts)=>{requests.push([path,opts.method??'GET']);return {ok:true,json:async()=>({role:'owner',revision:0,savedAt:null,world:saved,serverTime:timeNow})};},
   local,session:storage(),schedule:()=>0,unschedule:()=>{},uuid:()=> 'fixed-test-tab'});
  await session.start();
  assert.equal(shown.conflict,conflict);
  assert.deepEqual(applies,conflict?[saved]:[saved,draft]);
  if(conflict){await session.resolve(false);assert.deepEqual(applies,[saved,saved]);assert.equal(shown.conflict,false);}
  assert.equal(p.advance(14.5,target,true,'owner'),14.5);
  assert.deepEqual(requests,conflict?[['/api/palace/world','GET'],['/api/palace/world','GET']]:[['/api/palace/world','GET']]);
  session.dispose();
 }
});

test('exact original lobby query and sole read-only QA flag only; all explicit route/graphics/deep links retain original displayed easing',()=>{
 for(const q of ['', 'balancedRenderQA=1']){
  assert.equal(coldPublicClockEntryAllowed(new URLSearchParams(q)),true);
  const s=sourceFixture({entry:q});s.advanceEnvironment(.0166);assert.equal(s.getHour(),target);
 }
 const queries=['route=bond&stop=4','route=bond&stop=4&graphics=fast','route=probes&probe=03','graphics=fast',
  'location=fern-bank','experiment=nerve','review=1','construction=resume','benchmark=gallery','hour=12','time=day',
  'balancedRenderQA=1&route=bond','balancedRenderQA=1&balancedRenderQA=1','balancedRenderQA=0','wedgeQA=1','foo='];
 const old=sourceFixture({armed:false});old.advanceEnvironment(.0166);
 for(const q of queries){
  assert.equal(coldPublicClockEntryAllowed(new URLSearchParams(q)),false,q);
  const s=sourceFixture({entry:q});s.advanceEnvironment(.0166);assert.equal(s.getHour(),old.getHour(),q);
 }
 const originalParams=new URLSearchParams('route=bond'),entry=coldPublicClockEntryAllowed(originalParams);
 originalParams.delete('route');assert.equal(entry,false); // original entry admission is a value, not future URL state
});
