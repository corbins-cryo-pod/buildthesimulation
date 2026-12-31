import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../public/vendor/three/three.module.js';
import * as S from '../public/equipment-prototypes/06-03/current/session.mjs';
import * as R from '../public/equipment-prototypes/06-03/current/rig.mjs';
import * as P from '../public/equipment-prototypes/06-03/current/pointer.mjs';
const read=p=>readFileSync(new URL('../public'+p,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const direct=read(S.SOURCES.direct.path),history=gunzipSync(read(S.SOURCES.history.path)),manifest=JSON.parse(read(S.SOURCES.manifest.path));
const rig=()=>R.buildRig(T,direct,history,manifest,async bytes=>{assert.equal(Buffer.from(bytes).subarray(0,8).toString('hex'),'89504e470d0a1a0a');return {width:1,height:1,close(){}}});
const plan={design:'staircase',filter:'ideal',threshold:50,spacing:1};
const walk=(steps,raw=null)=>steps.reduce((r,e)=>S.append(r,...(Array.isArray(e)?e:[e])),raw);
const completed=['place','begin','next','next','next','next','release'];
function memory(start=null){let raw=start,n=0;return {get raw(){return raw},get writes(){return n},getItem(k){assert.equal(k,S.KEY);return raw},setItem(k,v){assert.equal(k,S.KEY);raw=v;n++},foreign(v){raw=v}}}
test('exact immutable originals and history',()=>{for(const q of Object.values(S.SOURCES)){const b=read(q.path);assert.equal(b.length,q.bytes);assert.equal(sha(b),q.sha)}assert.equal(history.length,S.HISTORY_DECODED.bytes);assert.equal(sha(history),S.HISTORY_DECODED.sha);assert.deepEqual(R.sourceStats(direct),R.EXPECTED.direct);assert.deepEqual(R.sourceStats(history),R.EXPECTED.history);assert.equal(R.embeddedImages(history).length,2)});
test('CPU scene preserves source geometry, independent historical and teaching groups',async()=>{const r=await rig();assert.equal(r.direct.meshes.length,24);assert.equal(r.history.meshes.length,40);assert.deepEqual(r.datum.position.toArray(),R.HISTORY_OFFSET);assert.equal(r.direct.root.visible,true);r.update(S.initial());r.selectAsset('history');assert.equal(r.direct.root.visible,false);assert.equal(r.demo.root.visible,false);assert.equal(r.datum.visible,true);r.selectAsset('direct');assert.equal(r.demo.root.visible,true);assert.equal(r.datum.visible,false);assert.throws(()=>R.fixedView('history','mask',1));for(const v of R.VIEWS){const p=R.fixedView('direct',v,0.5);assert.ok(p.width>0&&p.height>0)}});
test('independent declared ideal staircase and dark-control counts',()=>{const r=S.evaluate(plan);assert.deepEqual(r.layers.map(l=>l.occupied),[56,78,100,0]);assert.equal(r.occupiedCommitted,234);assert.equal(r.darkEmpty,true);assert.equal(r.idealMatch,true);assert.deepEqual(r.layers.slice(0,3).map(l=>l.linePair.emptyGapCells),[1,2,3]);assert.ok(r.layers.slice(0,3).every(l=>l.linePair.separated));assert.deepEqual(r.layers.map(l=>l.components.length),[3,3,3,0])});
test('aperture and neighbor arithmetic not material outcome',()=>{const a=S.evaluate({...plan,design:'aperture'});assert.deepEqual(a.layers.map(l=>l.occupied),[130,118,106,0]);for(const threshold of S.THRESHOLDS){const r=S.evaluate({...plan,filter:'neighbor',threshold});assert.equal(r.darkEmpty,true);assert.ok(r.layers.every(l=>l.score.every(v=>Number.isInteger(v)&&v>=0&&v<=100)));assert.equal(r.flags.physicalOperation,false)}});
test('staircase stages and exact carrier custody',()=>{let raw=walk([['carrier','TRAY-B'],...completed]);const s=S.parseRaw(raw).state;assert.equal(s.phase,'released');assert.equal(s.output.carrier,'TRAY-B');assert.equal(s.output.completed,4);assert.equal(s.layer,4);assert.equal(S.report(raw).geometry.occupiedCommitted,234);assert.equal(S.parseRaw(S.append(raw,'clear')).state.output,null);assert.throws(()=>S.append(raw,'release'));assert.throws(()=>S.append(walk(['place']),'next'));assert.throws(()=>S.append(walk(['place','begin','pause']),'next'))});
test('no uncommitted output; pause/resume/recover, immutable point',()=>{const a=walk(['place','begin','next','pause']);assert.equal(S.parseRaw(a).state.output,null);assert.equal(S.report(a).geometry.occupiedCommitted,56);assert.equal(S.parseRaw(walk(['resume','recover'],a)).state.phase,'empty');assert.equal(S.parseRaw(S.append(a,'point','P-03')).state.point,'P-03');assert.throws(()=>S.append(a,'threshold',75));assert.throws(()=>S.append(a,'point','P-04'))});
test('canonical portable bytes, exact UTF-16 forensic',()=>{const r=walk(completed),b=new TextEncoder().encode(r);assert.equal(S.decodePortable(b),r);assert.throws(()=>S.decodePortable(Uint8Array.of(0xef,0xbb,0xbf,...b)));assert.throws(()=>S.decodePortable(Uint8Array.of(0xc0,0x80)));assert.throws(()=>S.parseRaw(r+' '));assert.throws(()=>S.parseRaw(r.replace('"seq":1','"seq":2')));assert.equal(Buffer.from(S.encodeUnits('\ud800a')).toString('hex'),'00d86100')});
test('journal terminal reserve',()=>{let r=null;for(let i=0;i<S.CAP-2;i++)r=S.append(r,'point','P-01');r=S.append(r,'place');assert.throws(()=>S.append(r,'begin'));r=S.append(r,'recover');assert.equal(S.parseRaw(r).state.revision,S.CAP);assert.throws(()=>S.append(r,'point','P-01'))});
test('authority and reload',()=>{const m=memory(),a=S.createAuthority({storage:m,owns:()=>true});assert.equal(a.load().authority,false);a.graphics(true);a.act('place');a.act('begin');a.act('next');assert.equal(m.writes,3);const b=S.createAuthority({storage:m,owns:()=>true});b.load();b.graphics(true);assert.equal(b.current().recoveryOnly,true);b.act('next');assert.equal(m.writes,3);b.act('recover');assert.equal(m.writes,4);assert.equal(b.current().state.phase,'empty');assert.equal(a.current().valid,false)});
test('storage denial and sticky trusted external ABA, not synthetic',()=>{const bad=S.createAuthority({storage:{getItem(){throw Error('denied')}},owns:()=>true});assert.equal(bad.load().known,false);const m=memory(),a=S.createAuthority({storage:m,owns:()=>true});a.load();a.graphics(true);const x=walk([['point','P-02']]);a.observedStorage({trusted:false,area:'local',key:S.KEY,newValue:x});assert.equal(a.current().authority,true);a.observedStorage({trusted:true,area:'local',key:S.KEY,newValue:x});assert.equal(a.current().valid,false);assert.equal(m.writes,0)});
test('one-use import token and graphics withdrawal',()=>{const m=memory(),a=S.createAuthority({storage:m,owns:()=>true});a.load();a.graphics(true);let t=a.token();a.graphics(false);a.graphics(true);a.accept(t,walk(completed));assert.equal(m.writes,0);t=a.token();a.accept(t,walk(completed));assert.equal(m.writes,1);assert.equal(a.current().state.phase,'released');a.accept(t,S.blankRaw());assert.equal(m.writes,1);assert.throws(()=>S.createAuthority({storage:m,owns:()=>false}).token())});
test('corrupt raw repair explicit token and readback drift fail closed',()=>{const m=memory('bad\ud800'),a=S.createAuthority({storage:m,owns:()=>true});a.load();a.graphics(true);assert.equal(a.current().repairable,true);assert.equal(a.current().raw,'bad\ud800');let t=a.token(true);a.accept(t,S.blankRaw());assert.equal(m.writes,1);assert.equal(a.current().valid,true);const b=S.createAuthority({storage:{getItem:()=>null,setItem(){}},owns:()=>true});b.load();b.graphics(true);assert.equal(b.act('place').known,false)});
test('trusted event and actual context predicates',()=>{const target={};assert.equal(P.trustedAt({isTrusted:true,currentTarget:target},target),true);assert.equal(P.trustedAt({isTrusted:false,currentTarget:target},target),false);assert.equal(P.trustedAt({isTrusted:true,currentTarget:{}},target),false)});
test('bounded standalone source and no physical release claim',()=>{const html=read('/equipment-prototypes/06-03/current/index.html').toString(),app=read('/equipment-prototypes/06-03/current/app.mjs').toString();assert.match(html,/all.dark/i);assert.match(html,/nominal build volume/i);assert.match(html,/not .*(?:print|exposure|material)/i);assert.match(app,/navigator\.locks/);assert.match(app,/webglcontextlost/);assert.doesNotMatch(app,/navigator\.(serial|usb|bluetooth)/)});
test('every original direct and historical primitive keeps exact source index, vertex attributes and node transform',async()=>{
 const r=await rig();for(const [asset,bytes] of [['direct',direct],['history',history]]){
  const doc=R.parseGLB(bytes),{j}=doc,m=r[asset];let n=0;
  for(const [i,node] of j.nodes.entries()){
   const group=m.nodes[i];if(asset==='history')assert.deepEqual(group.matrix.elements,node.matrix);else assert.deepEqual(group.position.toArray(),node.translation);
   for(const [k,p] of j.meshes[node.mesh].primitives.entries()){
    const mesh=m.meshes[n++],g=mesh.geometry,tag=m.tags.get(mesh);
    assert.equal(tag.source,true);assert.equal(tag.authored,false);assert.equal(tag.nodeIndex,i);assert.equal(tag.primitive,k);
    assert.deepEqual(g.index.array,R.sourceAccessor(doc,p.indices).arr);
    for(const [src,dst]of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']]){
     if(p.attributes[src]!==undefined)assert.deepEqual(g.attributes[dst].array,R.sourceAccessor(doc,p.attributes[src]).arr);else assert.equal(g.attributes[dst],undefined)
    }
    if(asset==='history')assert.equal(tag.action,null)
   }
  }
  assert.equal(n,m.meshes.length)
 }
});
test('exact original nearest surface owns each point, and nearest detached key never belongs to original cabinet',async()=>{
 const r=await rig();r.update(S.initial());const ray=(x,y,z)=>new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(0,-1,0));
 for(const k of ['P-01','P-02','P-03']){const [x,,z]=manifest.anchors['point_'+k].at,h=r.nearest(ray(x,.4,z));assert.equal(h.source,true);assert.equal(h.action,'point:'+k)}
 for(const b of r.demo.buttons){const [x,,z]=b.key.position.toArray(),h=r.nearest(ray(x,.4,z));assert.equal(h.asset,'teaching');assert.equal(h.source,false);assert.equal(h.action,b.action)}
 const original=new T.Box3().setFromObject(r.direct.root),teaching=new T.Box3().setFromObject(r.demo.root);assert.ok(teaching.min.x-original.max.x>.09);
 r.selectAsset('history');assert.equal(r.nearest(ray(.731,.4,-.014)),null);
});
test('carrier open frame and exact committed occupancy physically appear across declared virtual sample separation',async()=>{
 const r=await rig();const p=S.parseRaw(walk([['spacing',3],...completed])).state;r.update(p);
 assert.deepEqual(r.demo.layers.map(l=>l.a.filter(o=>o.visible).length),[56,78,100,0]);
 assert.deepEqual(r.demo.layers.map(l=>l.group.visible),[true,true,true,true]);
 assert.ok(Math.abs(r.demo.layers[1].group.position.y-r.demo.layers[0].group.position.y-.036)<1e-12);
 assert.equal(r.demo.carrier.children.length,4);assert.equal(r.demo.carrier.visible,true);
 const q=r.nearest(new T.Raycaster(new T.Vector3(.731,.7,-.014),new T.Vector3(0,-1,0)));
 assert.ok(q&&q.label!=='Authored carrier side rail'&&q.label!=='Authored carrier cross rail');
 r.update(S.initial());assert.equal(r.demo.carrier.visible,false);assert.ok(r.demo.layers.every(l=>!l.group.visible))
});
test('source graphics helpers refuse synthetic context/storage and inadmissible frame',()=>{
 const canvas={},context={canvas,isContextLost:()=>true};
 assert.equal(P.nativeLoss(canvas,context,{isTrusted:false,target:canvas,currentTarget:canvas}),false);
 assert.equal(P.nativeLoss(canvas,context,{isTrusted:true,target:canvas,currentTarget:canvas}),true);
 assert.equal(P.nativeLoss(canvas,{canvas,isContextLost:()=>false},{isTrusted:true,target:canvas,currentTarget:canvas}),false);
 const storage={},session={};assert.equal(P.sourceStorageEvent({isTrusted:true,storageArea:storage,key:S.KEY,newValue:null},storage,session).area,'local');
 assert.equal(P.sourceStorageEvent({isTrusted:true,storageArea:session,key:S.KEY,newValue:null},storage,session).area,'session');
 let count=0,deny=0,allow=false;const renderer={render(){count++}};P.installOuterRender(renderer,()=>allow,()=>deny++);
 renderer.render();assert.equal(count,0);allow=true;renderer.render();assert.equal(count,1);assert.equal(deny,0)
});
test('exact chooser handlers: newest native file and consent survive old async completion, error, cancel, hide and lease retirement',async()=>{
 const app=read('/equipment-prototypes/06-03/current/app.mjs').toString(),start=app.indexOf(' function importAuthority('),stop=app.indexOf(' const sameGesture=',start);
 assert.ok(start>0&&stop>start);assert.match(app,/pending=choice=arm=null;fileEpoch\+\+;file.value='';/);
 const handlers=app.slice(start,stop),A=walk([['point','P-02']]),B=walk([['point','P-03']]);
 function make({raw=null,decodeHook=()=>{}}={}){
  const m=memory(raw),nodes=new Map(),status=[],modals=[];let held=true,clears=0,files=[],refreshes=0,hideNow;
  const auth=S.createAuthority({storage:m,owns:()=>held,onWithdraw:()=>hideNow?.()});auth.load();auth.graphics(true);
  const fake=()=>({handlers:new Map(),disabled:false,textContent:'',addEventListener(k,v){this.handlers.set(k,v)},focus(){}});
  for(const k of ['import','repair','consent-text','affirm','cancel'])nodes.set(k,fake());
  const file=Object.assign(fake(),{click(){}});Object.defineProperties(file,{files:{get:()=>files},value:{set(v){assert.equal(v,'');files=[];clears++}}});
  const dialog=Object.assign(fake(),{open:false,showModal(){assert.equal(this.open,false);this.open=true;modals.push(nodes.get('consent-text').textContent)},close(){this.open=false}});
  const factory=new Function('auth','file','dialog','$','trustedAt','decodePortable','parseRaw','MAX_BYTES','refresh','say','retireGesture','setCamera','repairRaw',`
   let pending=null,choice=null,arm=null,fileEpoch=0,forensic=repairRaw,asset='direct',cameraReady=true,terminal=false;
   function gate(token=null,write=false,valid=true){if(terminal)return null;const a=auth.current();if(!a.known||valid&&!a.valid||write&&!a.authority||token&&!auth.same(token))return null;return a}
   function trusted(e,target,write=false,valid=true){return trustedAt(e,target)&&e.target===target&&!pending?gate(null,write,valid):null}
   ${handlers}
   return {hide(){terminal=true;if(dialog.open)dialog.close();pending=choice=arm=null;fileEpoch++;file.value=''},choice(){return choice},pending(){return pending}};
  `);
  const local=factory(auth,file,dialog,k=>nodes.get(k),P.trustedAt,b=>{decodeHook();return S.decodePortable(b)},S.parseRaw,S.MAX_BYTES,()=>refreshes++,s=>status.push(s),()=>{},()=>{},raw);
  hideNow=local.hide;
  const fire=(node,type,isTrusted=true)=>node.handlers.get(type)?.({target:node,currentTarget:node,isTrusted,preventDefault(){}});
  function activate(which='import',native=true){fire(nodes.get(which),'click',native)}
  function selection(value,which='import',native=true){
   let resolve,reject;const p=new Promise((a,b)=>{resolve=a;reject=b}),b=new TextEncoder().encode(value);
   const f={size:b.length,arrayBuffer:()=>p};activate(which,native);files=[f];fire(file,'input',native);const settled=fire(file,'change',native);
   return {f,settled,resolve:()=>resolve(b.buffer),reject:()=>reject(Error('old read failed'))}
  }
  return {m,auth,status,modals,selection,activate,local,dialog,dropLease:()=>{held=false},cancelFile:native=>fire(file,'cancel',native),confirm:()=>fire(nodes.get('affirm'),'click'),cancelConsent:()=>fire(nodes.get('cancel'),'click'),files:()=>files,replaceFile:f=>{files=[f]},clears:()=>clears,refreshes:()=>refreshes}
 }
 for(const oldFirst of [true,false])for(const oldRejects of [true,false]){
  const x=make(),a=x.selection(A),b=x.selection(B),base=x.clears();
  if(oldFirst){oldRejects?a.reject():a.resolve();await a.settled;assert.equal(x.dialog.open,false);assert.deepEqual(x.files(),[b.f]);assert.equal(x.clears(),base);assert.equal(x.status.length,0);b.resolve();await b.settled}
  else{b.resolve();await b.settled;assert.equal(x.dialog.open,true);oldRejects?a.reject():a.resolve();await a.settled}
  assert.equal(x.dialog.open,true);assert.equal(x.modals.length,1);assert.equal(x.local.choice().raw,B);assert.equal(x.m.writes,0);assert.equal(x.status.length,0);x.confirm();assert.equal(x.m.raw,B);assert.equal(x.m.writes,1)
 }
 for(const retire of ['cancel','hide','lease','new-intent','raw-drift']){
  const x=make(),a=x.selection(A),n=x.clears();
  if(retire==='cancel')x.cancelFile(true);else if(retire==='hide')x.local.hide();else if(retire==='lease')x.dropLease();else if(retire==='new-intent')x.activate();else x.m.foreign(B);
  a.resolve();await a.settled;assert.equal(x.dialog.open,false,retire);assert.equal(x.modals.length,0,retire);assert.equal(x.m.writes,0,retire);assert.equal(x.status.length,0,retire);assert.ok(x.clears()>=n)
 }
 {const x=make(),a=x.selection(A);x.cancelFile(false);a.resolve();await a.settled;assert.equal(x.dialog.open,true);x.confirm();assert.equal(x.m.raw,A)}
 {const x=make(),a=x.selection(A);a.resolve();await a.settled;assert.equal(x.dialog.open,true);x.cancelFile(true);assert.equal(x.dialog.open,false);x.confirm();assert.equal(x.m.writes,0)}
 {const x=make(),a=x.selection(A);a.resolve();await a.settled;x.dropLease();x.confirm();assert.equal(x.m.writes,0)}
 {const x=make(),a=x.selection(A);a.resolve();await a.settled;x.m.foreign(B);x.confirm();assert.equal(x.m.writes,0);assert.equal(x.m.raw,B)}
 {let x;x=make({decodeHook:()=>x.dropLease()});const a=x.selection(A);a.resolve();await a.settled;assert.equal(x.dialog.open,false);assert.equal(x.m.writes,0)}
 {const x=make({raw:'damaged\ud800'}),a=x.selection(A,'repair');a.resolve();await a.settled;assert.match(x.modals[0],/damaged/);x.confirm();assert.equal(x.m.raw,A);assert.equal(x.m.writes,1)}
 {const x=make({raw:'damaged\ud800'}),a=x.selection(A,'repair');x.dropLease();a.resolve();await a.settled;assert.equal(x.dialog.open,false);assert.equal(x.m.writes,0)}
 {const x=make(),a=x.selection(A);a.resolve();await a.settled;x.cancelConsent();assert.equal(x.dialog.open,false);assert.equal(x.m.writes,0)}
 {const x=make(),a=x.selection(A);const intruder={};x.replaceFile(intruder);const n=x.clears();a.resolve();await a.settled;assert.equal(x.dialog.open,false);assert.deepEqual(x.files(),[intruder]);assert.equal(x.clears(),n);assert.equal(x.m.writes,0)}
 {const x=make(),a=x.selection(A);a.reject();await a.settled;assert.equal(x.dialog.open,false);assert.deepEqual(x.status,['Import refused: old read failed']);assert.equal(x.m.writes,0)}
 {const x=make(),a=x.selection(A,'import',false);await a.settled;assert.equal(x.dialog.open,false);assert.equal(x.m.writes,0)}
 {const x=make({raw:'damaged\ud800'}),a=x.selection(A,'repair');x.m.foreign(B);a.resolve();await a.settled;assert.equal(x.dialog.open,false);assert.equal(x.m.writes,0);assert.equal(x.m.raw,B)}
});

test('trusted exact local-key returning-to-A notification withdraws irreversibly regardless current raw; unrelated areas inert',()=>{
 const A=walk([['point','P-02']]),B=walk([['point','P-03']]);const m=memory(A),a=S.createAuthority({storage:m,owns:()=>true});a.load();a.graphics(true);
 for(const e of [{trusted:false,area:'local',key:S.KEY,newValue:A},{trusted:true,area:'session',key:S.KEY,newValue:A},{trusted:true,area:'foreign',key:S.KEY,newValue:A},{trusted:true,area:'local',key:'unrelated',newValue:A}]){a.observedStorage(e);assert.equal(a.current().authority,true)}
 m.foreign(B);m.foreign(A);a.observedStorage({trusted:true,area:'local',key:S.KEY,oldValue:B,newValue:A});assert.equal(a.current().authority,false);assert.equal(a.current().known,false);a.act('place');assert.equal(m.writes,0);assert.equal(m.raw,A);
 for(const key of [S.KEY,null]){const m=memory(A),b=S.createAuthority({storage:m,owns:()=>true});b.observedStorage({trusted:true,area:'local',key,oldValue:B,newValue:A});b.load();b.graphics(true);assert.equal(b.current().authority,false);assert.equal(b.current().known,false);assert.equal(m.writes,0)}
});
