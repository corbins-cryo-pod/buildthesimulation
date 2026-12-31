import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../public/vendor/three/three.module.js';
import {OrbitControls} from '../public/vendor/three/OrbitControls.js';
import * as solver from '../public/equipment/12-06/stack.mjs';
import {KEY,FLAGS,FIXTURE,SOURCES,HISTORY_DECODED,LIMIT,createCodec,canonicalUTF8,encodeUnits,decodeUnits,dimensionlessTheory,createCustody} from '../public/equipment-prototypes/12-06/current/session.mjs';
import {ASSETS,VIEWS,EXPECTED,HISTORY_OFFSET,buildRig,fixedView} from '../public/equipment-prototypes/12-06/current/rig.mjs';
const root=new URL('../',import.meta.url),get=p=>read(new URL(p,root)),j=p=>JSON.parse(get('public/equipment/12-06/'+p)),sha=b=>createHash('sha256').update(b).digest('hex');
const c=createCodec(solver,...['reference-plan.json','example-section.json','verification.json','vr-station.json','references.json'].map(j));
const ev=(action,value=null)=>({action,value}),state=raw=>c.parseRaw(raw).state;
const append=(raw,action,value=null)=>c.appendRaw(raw,ev(action,value));
const direct=get('public'+SOURCES.model.path),history=gunzipSync(get('public'+SOURCES.history.path));
const rig=()=>buildRig(T,direct,history,j('vr-station.json'));
test('immutable original source bytes and decoded historical identity',()=>{
 for(const x of Object.values(SOURCES)){const b=get('public'+x.path);assert.equal(b.length,x.bytes);assert.equal(sha(b),x.sha256)}
 assert.equal(history.length,HISTORY_DECODED.bytes);assert.equal(sha(history),HISTORY_DECODED.sha256);
 const mf=JSON.parse(get('public/equipment-prototypes/12-06/current/model-manifest.json'));assert.equal(mf.equipment,'12-06');for(const [key,v]of Object.entries(SOURCES)){const a=mf.assets[key==='model'?'direct':key];assert.equal(a.path,'public'+v.path);assert.equal(a.bytes,v.bytes);assert.equal(a.sha256,v.sha256)}assert.deepEqual(mf.assets.history.translationM,HISTORY_OFFSET);assert.deepEqual(mf.sourceActions,solver.targets);assert.equal(mf.scope.physicalOperation,false);
 assert.equal(FIXTURE,solver.fixture.id);assert.equal(FLAGS.physicalOperation,false);assert.equal(FLAGS.realOptics,false);assert.equal(FLAGS.authoritativeMeasurement,false);
});
test('all original XY and XZ planes preserve exact analytic bright occupied mask',()=>{
 for(const [mode,last,low,high,height,count]of [['XY',20,5,10,16,96],['XZ',47,17,24,30,72]])for(let i=0;i<=last;i++){
  const m=solver.section(mode,i),actual=solver.measure(m),inside=i>=low&&i<=high;
  assert.equal(actual.voxelCount,inside?count:0);assert.deepEqual(actual.extentUm,inside?[24,height]:null);
  assert.deepEqual(m.spacingUm,mode==='XY'?[2,2]:[2,5]);
 }
});
test('null journal and exact original archived source report, no physical data',()=>{
 assert.equal(c.parseRaw(null).raw,null);assert.equal(c.parseRaw(null).state.measured,false);
 let raw=append(null,'measure');raw=append(raw,'window','high');const report=c.report(state(raw));
 assert.deepEqual(report.original,j('example-section.json'));assert.equal(report.authoritative,false);assert.equal(report.theory.authoritative,false);
 assert.equal(report.theory.independentOfRaster,true);assert.equal(c.archived().viewRevision,1);
});
test('dimensionless teaching response is exactly quadratic, independent of all raw stack state and contrast',()=>{
 for(let i=0;i<3;i++){const a=dimensionlessTheory(1,i).normalizedResponse,b=dimensionlessTheory(2,i).normalizedResponse,z=dimensionlessTheory(0,i).normalizedResponse;assert.equal(b.numerator,4*a.numerator);assert.equal(b.denominator,a.denominator);assert.equal(z.numerator,0)}
 const raw=append(null,'measure'),s=state(raw),raster=c.raster(s);let t=append(raw,'theoryExcitation',2);t=append(t,'theoryTransmission',2);
 const a=state(t);assert.deepEqual(c.report(a).original,c.report(s).original);assert.deepEqual(c.raster(a),raster);assert.deepEqual(c.report(a).theory.normalizedResponse,{numerator:4,denominator:16});
});
test('original section actions clear measurement appropriately; contrast retains mask; reset remains distinct from theory',()=>{
 let raw=append(null,'measure');raw=append(raw,'cyclePlane');assert.equal(state(raw).measured,false);raw=append(raw,'measure');const x=state(raw),a=c.report(x).original;assert.deepEqual(a.measurement.extentUm,[24,30]);assert.deepEqual(a.measurement.edgeBoundsUm,[43,22.5,67,52.5]);assert.equal(a.measurement.voxelCount,72);assert.equal(c.raster(x).height,21);assert.deepEqual(c.raster(x).spacingUm,[2,5]);assert.equal(x.measurementRevision,2);
 raw=append(raw,'window','high');const b=state(raw);assert.deepEqual(c.report(b).original.measurement,a.measurement);assert.deepEqual(c.raster(b).raw,c.raster(x).raw);assert.notDeepEqual(c.raster(b).rgba,c.raster(x).rgba);
 raw=append(raw,'index',0);assert.equal(state(raw).measured,false);raw=append(raw,'measure');assert.equal(c.report(state(raw)).original.measurement.present,false);
 raw=append(raw,'theoryExcitation',2);raw=append(raw,'reset');assert.equal(state(raw).mode,'XY');assert.equal(state(raw).measurementRevision,0);assert.equal(state(raw).excitation,2);assert.equal(state(raw).measured,false);
});
test('canonical journal rejects noncanonical raw, invalid typed values, unsupported hardware control, wrong checkpoint, cap',()=>{
 let raw=append(null,'measure');for(const e of [ev('index',21),ev('index',-0),ev('plane',false),ev('window','laser'),ev('theoryExcitation','2'),ev('theoryTransmission',true),ev('theoryTransmission',3),ev('measure',false),ev('laserPower',2),{action:'measure',value:null,extra:1}])assert.throws(()=>c.appendRaw(raw,e));
 for(const bad of [raw+' ',raw.replace('"sequence":1','"sequence":2'),raw.replace(FIXTURE,'foreign'),raw.replace('"physicalOperation":false','"physicalOperation":true')])assert.throws(()=>c.parseRaw(bad));
 let full=null;for(let i=0;i<LIMIT-1;i++)full=append(full,'center');assert.throws(()=>append(full,'measure'));full=append(full,'seal');assert.equal(state(full).sequence,LIMIT);assert(state(full).sealed);assert.throws(()=>append(full,'reset'));
});
test('native-file UTF-8 exactness and arbitrary forensic code units',()=>{
 const b=new TextEncoder().encode(c.blankRaw());assert.equal(canonicalUTF8(b),c.blankRaw());
 for(const bad of [new Uint8Array(),Uint8Array.from([239,187,191,...b]),Uint8Array.from([0xc3,0x28]),Uint8Array.from([0xed,0xa0,0x80])])assert.throws(()=>canonicalUTF8(bad));
 const malformed=String.fromCharCode(65,0,55296,66,56320,13,10);assert.equal(decodeUnits(encodeUnits(malformed)),malformed);
});
test('original GLB counts, missing-normal flat materials, distinct historical detailed hierarchy and rigid table center',()=>{
 const r=rig();assert.deepEqual(r.direct.counts,EXPECTED.direct);assert.deepEqual(r.historical.counts,EXPECTED.history);assert.equal(r.direct.meshes.filter(m=>m.material.flatShading).length,162);assert.equal(r.historical.meshes.filter(m=>m.material.flatShading).length,0);assert(r.historical.meshes.every(m=>r.historical.tags.get(m).action===null));
 const directNames=r.direct.meshes.map(m=>r.direct.tags.get(m).originalName),historicalNames=r.historical.meshes.map(m=>r.historical.tags.get(m).originalName.replace(/^12-06_·_/,'')),common=directNames.filter(x=>historicalNames.includes(x));assert.equal(common.length,151);assert.equal(directNames.length-common.length,11);assert.equal(historicalNames.length-common.length,47);
 assert.deepEqual(r.historicDatum.position.toArray(),HISTORY_OFFSET);assert.deepEqual(r.historicDatum.scale.toArray(),[1,1,1]);assert(r.historical.nodes[60].getWorldPosition(new T.Vector3()).distanceTo(r.direct.nodes[1].getWorldPosition(new T.Vector3()))<1e-12);
 const b=r.sourceBounds;assert.deepEqual(b.direct.size,[2.544,1.6038930503117719,1.5]);assert(Math.abs(b.history.size[0]-b.direct.size[0])<1e-6);
 assert.equal(r.direct.meshes.filter(m=>r.direct.tags.get(m).action).length,3);
});
function camera(asset,view,aspect){const f=fixedView(asset,view),w=Math.max(f.width,f.height*aspect),c=new T.OrthographicCamera(-w/2,w/2,w/aspect/2,-w/aspect/2,f.near,f.far),o=new OrbitControls(c);c.position.fromArray(f.eye);o.target.fromArray(f.target);o.update();c.updateProjectionMatrix();c.updateMatrixWorld(true);return c}
test('all whole-body fixed world cameras frame exact vertices without auto-fit across four aspects',()=>{
 const r=rig();for(const asset of ASSETS){r.selectAsset(asset);for(const view of VIEWS.slice(0,5))for(const aspect of [.65,1,1.78,2.1]){const cam=camera(asset,view,aspect),parts=asset==='direct'?r.direct.meshes:r.historical.meshes,p=new T.Vector3();let max=0;for(const m of parts){const a=m.geometry.attributes.position;for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld).project(cam);max=Math.max(max,Math.abs(p.x),Math.abs(p.y));}}assert(max<1,JSON.stringify({asset,view,aspect,max}));}}
});
test('three direct original controls have actual CPU model nearest center rays; historical keys passive',()=>{
 const r=rig();r.selectAsset('direct');for(const [view,name,action]of [['stage','Inert_stack_window','center'],['desk','Workstation_monitor_screen','cyclePlane'],['controls','Workstation_stack_button','measure']]){const cam=camera('direct',view,1.2),m=r.direct.meshes.find(m=>r.direct.tags.get(m).originalName===name),p=new T.Box3().setFromObject(m,true).getCenter(new T.Vector3()).project(cam),ray=new T.Raycaster();ray.setFromCamera({x:p.x,y:p.y},cam);const hit=r.nearest(ray);assert.equal(hit.originalName,name);assert.equal(hit.action,action);assert.equal(hit.source,true);assert.equal(hit.authored,false)}
 r.selectAsset('history');assert(r.historical.meshes.filter(m=>r.historical.tags.get(m).originalName.startsWith('NLOKey_')).length===6);assert(r.historical.meshes.every(m=>r.historical.tags.get(m).action===null));
});
function harness(initial=null){let raw=initial,writes=0,held=true,problem=null;const storage={getItem:()=>raw,setItem:(k,v)=>{assert.equal(k,KEY);raw=v;writes++}},a=createCustody({storage,holds:()=>held,onWithdraw:m=>problem=m});const t=a.begin();a.bind(c,t);return{a,storage,get raw(){return raw},set raw(v){raw=v},get writes(){return writes},set held(v){held=v},get problem(){return problem}}}
test('exclusive current custody, identical import refusal, no stale write or readback drift',()=>{
 const h=harness();const a=h.a.current();assert(h.a.apply(ev('measure'),a).ok);assert.equal(h.writes,1);assert(!h.a.apply(ev('center'),a).ok);assert(!h.a.replace(h.raw,h.a.current()).ok);assert.equal(h.writes,1);
 h.held=false;assert(!h.a.apply(ev('center'),h.a.current()).ok);assert.equal(h.writes,1);h.held=true;const t=h.a.current();h.raw='foreign';assert(!h.a.apply(ev('center'),t).ok);assert(!h.a.current().known);assert.equal(h.writes,1);
});
test('trusted peer drift retires even ABA, synthetic or session storage inert, exact corrupt repair current bytes only',()=>{
 const h=harness();const a=h.a.current();h.a.relevant({trusted:false,area:'local',key:KEY,newValue:'foreign'});h.a.relevant({trusted:true,area:'session',key:KEY,newValue:'foreign'});assert(h.a.same(a,true));
 h.a.relevant({trusted:true,area:'local',key:KEY,newValue:'foreign'});assert(!h.a.current().known);assert.equal(h.writes,0);
 const sameRaw=harness();sameRaw.a.relevant({trusted:true,area:'local',key:KEY,newValue:null});assert(!sameRaw.a.current().known);assert.equal(sameRaw.writes,0);
 const raw=String.fromCharCode(65,0,55296,66),f=harness(raw);const t=f.a.current();assert(!t.valid);assert(!f.a.replace(c.blankRaw(),t,{repair:true,forensic:'different'}).ok);assert(f.a.replace(c.blankRaw(),t,{repair:true,forensic:raw}).ok);assert.equal(f.writes,1);
});
test('storage access denial and write readback mutation withdraw, no false success',()=>{
 const denied=createCustody({storage:{getItem(){throw Error('denied')}},holds:()=>true});assert(!denied.begin().known);
 let raw=null;const a=createCustody({storage:{getItem:()=>raw,setItem(){raw='foreign'}},holds:()=>true});const t=a.begin();a.bind(c,t);assert(!a.apply(ev('measure'),a.current()).ok);assert(!a.current().known);
});
test('second post-write exact readback drift, denial, and lease withdrawal cannot report success',()=>{
 for(const fault of ['foreign','denied','lease','none']){
  let raw=null,held=true,writes=0,afterReads=0,withdrawals=0;
  const a=createCustody({storage:{getItem(){if(writes&&++afterReads===2){if(fault==='foreign')raw='foreign';if(fault==='denied')throw Error('second read denied');if(fault==='lease')held=false}return raw},setItem(k,v){writes++;raw=v}},holds:()=>held,onWithdraw(){withdrawals++}});
  a.bind(c,a.begin());const before=a.current(),out=a.apply(ev('measure'),before);
  assert.equal(writes,1);assert.equal(afterReads,2);assert.equal(out.ok,fault==='none');
  if(fault==='none'){assert(out.view.known&&out.view.valid&&out.view.authority);assert.equal(out.view.raw,raw);assert.equal(withdrawals,0)}
  else{assert(!out.view.known&&!out.view.valid&&!out.view.authority);assert.equal(out.view.raw,null);assert.equal(withdrawals,1);assert(!a.current().known);assert.equal(afterReads,2);assert.equal(writes,1)}
 }
});
test('exact file listeners bind each deferred native chooser selection; newest only, cancellation and hide retire stale completion',async()=>{
 const app=get('public/equipment-prototypes/12-06/current/app.mjs').toString(),start=app.indexOf(" file.addEventListener('click'"),stop=app.indexOf(" $('report').addEventListener('click'",start);
 assert(start>0&&stop>start);assert(app.includes("pending=choice=arm=null;fileEpoch++;file.value=''"));
 const listeners=app.slice(start,stop);
 function make(){
  const h=new Map(),status=[],consents=[];let clears=0,currentFiles=[];
  const file={addEventListener:(name,fn)=>h.set(name,fn),get files(){return currentFiles},set value(v){assert.equal(v,'');currentFiles=[];clears++}};
  const token={raw:null},trustedAt=(e,target)=>e.isTrusted===true&&e.currentTarget===target,gate=a=>a===token?token:null;
  const factory=new Function('file','trustedAt','trusted','gate','canonicalUTF8','codec','refresh','say','showConsent','MAX_BYTES',`let choice=null,arm=null,fileEpoch=0,pending=null,terminal=false;${listeners};return ()=>{terminal=true;pending=choice=arm=null;fileEpoch++;file.value=''}`);
  const hide=factory(file,trustedAt,()=>token,gate,b=>new TextDecoder().decode(b),{parseRaw:raw=>({state:raw}),report:()=>{},blankRaw:()=>''},()=>{},s=>status.push(s),(...x)=>consents.push(x),1000);
  const fire=(name,isTrusted=true)=>h.get(name)({target:file,currentTarget:file,isTrusted});
  function selection(name){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});const f={size:name.length,arrayBuffer:()=>promise};fire('click');currentFiles=[f];fire('input');const settled=fire('change');return {settled,resolve:()=>resolve(new TextEncoder().encode(name).buffer),reject:()=>reject(Error(name)),f}}
  return {selection,fire,hide,status,consents,get files(){return currentFiles},get clears(){return clears}}
 }
 for(const olderRejects of [false,true]){
  const h=make(),a=h.selection('A'),b=h.selection('B');olderRejects?a.reject():a.resolve();await a.settled;assert.equal(h.consents.length,0);assert.equal(h.status.length,0);assert.equal(h.clears,0);assert.deepEqual(h.files,[b.f]);
  b.resolve();await b.settled;assert.deepEqual(h.consents.map(x=>x[1]),['B']);assert.equal(h.clears,1);
 }
 {const h=make(),a=h.selection('A'),b=h.selection('B');b.resolve();await b.settled;a.resolve();await a.settled;assert.deepEqual(h.consents.map(x=>x[1]),['B']);assert.equal(h.clears,1)}
 for(const retire of ['cancel','hide']){
  const h=make(),a=h.selection('A');retire==='cancel'?h.fire('cancel'):h.hide();a.resolve();await a.settled;assert.equal(h.consents.length,0);assert.equal(h.status.length,0);assert.equal(h.clears,1);
 }
 {const h=make(),a=h.selection('A');h.fire('cancel',false);a.resolve();await a.settled;assert.deepEqual(h.consents.map(x=>x[1]),['A']);assert.equal(h.clears,1)}
});
test('standalone source markup, control ids, no optical actuator, early native custody and exact viewer theme hooks',()=>{
 const b='public/equipment-prototypes/12-06/current/',html=get(b+'index.html').toString(),app=get(b+'app.mjs').toString(),css=get(b+'station.css').toString();
 for(const m of app.matchAll(/\\$\\('([^']+)'\\)/g))assert(html.includes('id="nlo-'+m[1]+'"'),m[1]);
 for(const v of VIEWS)assert(html.includes('data-nlo-view="'+v+'"'));
 assert(app.indexOf("window.addEventListener('storage'")<app.indexOf('await verifiedBytes'));assert(app.indexOf("window.addEventListener('pagehide'")<app.indexOf('await verifiedBytes'));
 assert(app.includes('await import(url)')&&app.includes('installOuterRender')&&app.includes('window.BTSViewer.attach')&&!app.includes('rig.setPose'));
 assert(app.includes('context.isContextLost()||!bootCurrent()')&&app.includes('!checkContext()||!bootCurrent()')&&app.includes('renderer?.dispose()')&&app.includes("window.addEventListener('pageshow'")&&app.includes('e.persisted===true'));
 assert(app.indexOf('!sourceOK||!checkContext()')<app.indexOf('const a=auth.current();'));
 const old=get('src/pages/simulations/equipment/12-06/simulator.astro').toString(),link='<a href="/equipment-prototypes/12-06/current/">Current documentary source</a>';assert.equal(old.split(link).length,2);assert.equal(sha(Buffer.from(old.replace(link,''))),'8ceaf137cd41b8c97eaacf0fc8021843227067f6786ee9a92fe55f75e90b2df2');
 assert(css.includes('--viewer-bg')&&css.includes('BTS Century')&&css.includes('BTS Condensed')&&css.includes('BTS Gothic'));
});
