import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../public/vendor/three/three.module.js';
import * as solver from '../public/equipment/06-04/solver.mjs';
import {KEY,SCHEMA,LIMIT,FLAGS,createCodec,createCustody,sourceStorageEvent,exactUTF8,encodeUnits,decodeUnits} from '../public/equipment-prototypes/06-04/current/session.mjs';
import {ASSETS,TEXTURE,SOLVER,verifyBytes,decodeAsset,parseGLB} from '../public/equipment-prototypes/06-04/current/original-model.mjs';
import {ENVELOPE,FIXTURE,ORIENTATIONS,SPACINGS,PLACEMENTS,ELEVATIONS,SUPPORTS,defaultSlice,geometry,sliceAt,sliceAction,sliceResult,dimensions,sliceCSV,inspect} from '../public/equipment-prototypes/06-04/current/slicing.mjs';
import {createRig,viewFor} from '../public/equipment-prototypes/06-04/current/rig.mjs';
const c=createCodec(solver),e=(type,payload=null)=>({type,payload}),raw=(...events)=>events.reduce((x,y)=>c.appendRaw(x,y),null);
const sha=b=>createHash('sha256').update(b).digest('hex'),path=p=>new URL('../public'+p,import.meta.url),bytes=p=>new Uint8Array(read(path(p)));
const enc=new TextEncoder(),dec=new TextDecoder(),close=(a,b,eps=1e-10)=>assert(Math.abs(a-b)<=eps,String(a)+' != '+String(b));
const appSource=()=>read(new URL('../public/equipment-prototypes/06-04/current/app.mjs',import.meta.url),'utf8');
function sourceBlock(s,start,end){const p=s.indexOf(start),q=s.indexOf(end,p+start.length);assert(p>=0&&q>p);return s.slice(p,q)}
test('blank canonical journal keeps independent original and synthetic records, flags and fixture',()=>{
 const p=c.parseRaw(null);assert.equal(p.raw,null);assert.equal(p.sequence,0);assert.deepEqual(p.state,{clearance:solver.blank(),slice:defaultSlice()});assert.equal(p.record.schema,SCHEMA);assert.deepEqual(p.record.flags,FLAGS);
 assert.equal(c.parseRaw(c.blankRaw()).raw,c.blankRaw());assert.equal(dec.decode(c.exportBytes(null)),c.blankRaw());assert.equal(c.inspection(null).report,null);assert.equal(c.parseRaw(c.portable(c.exportBytes(null)).raw).sequence,0);
});
test('every original detached reducer delegates exact original solver with independent synthetic snapshot',()=>{
 const events=[e('clearance-cycle'),e('clearance-select','offset'),e('clearance-inspect'),e('clearance-reset'),e('clearance-inspect')];let a=null,s=solver.blank();
 for(const x of events){a=c.appendRaw(a,x);s=solver.action(s,{type:x.type.slice(10),payload:x.payload});assert.deepEqual(c.parseRaw(a).state.clearance,s);assert.deepEqual(c.parseRaw(a).state.slice,defaultSlice())}
 assert.equal(c.parseRaw(a).sequence,events.length);assert.equal(c.inspection(a).report.clearance.revision,1);assert.equal(c.inspection(a).report.slice,null);
 const b=c.appendRaw(a,e('slice-inspect'));assert.deepEqual(c.inspection(b).report.clearance,c.inspection(a).report.clearance);assert.equal(c.inspection(b).report.slice.revision,1);
});
test('nominal dimensions and independent dry fixture are integer micron geometry, not actual printer frame',()=>{
 assert.deepEqual(ENVELOPE,{min:[-100000,-62500,0],max:[100000,62500,210000]});assert.deepEqual(FIXTURE.dimensionsUm,[10000,8000,1000]);
 assert.deepEqual(dimensions('flat'),[10000,8000,1000]);assert.deepEqual(dimensions('edge-x'),[1000,8000,10000]);assert.deepEqual(dimensions('edge-y'),[10000,1000,8000]);
 for(const m of Object.values(ORIENTATIONS)){const d=m[0]*(m[4]*m[8]-m[5]*m[7])-m[1]*(m[3]*m[8]-m[5]*m[6])+m[2]*(m[3]*m[7]-m[4]*m[6]);assert.equal(d,1)}
 const q=sliceResult(defaultSlice());assert.equal(q.geometry.sliceCount,10);assert.deepEqual(q.summary,{partOccupied:10,postOccupied:0,totalSampled:10,emptySampled:0,nominalEnvelopeLayerCount:2100,partVolumeUm3:80000000000});assert.equal(q.current.partAreaUm2,80000000);assert.equal(q.current.midpointUm2,100);assert.equal(q.envelope.status,'touching');assert.equal(q.envelope.minimumUm,0);
});
test('exhaustive 180 admissible configurations: independent orientation extents, occupancy, envelope, contact and each sampled layer',()=>{
 let count=0;
 for(const orientation of Object.keys(ORIENTATIONS))for(const spacingUm of SPACINGS)for(const placement of PLACEMENTS)for(const elevation of ELEVATIONS)for(const support of SUPPORTS){
  if(elevation==='base'&&support!=='none')continue;count++;
  const s={...defaultSlice(),orientation,spacingUm,placement,elevation,support};const q=sliceResult(s),g=q.geometry,d=dimensions(orientation),z=elevation==='base'?0:1000;
  assert.deepEqual(g.part.max.map((v,i)=>v-g.part.min[i]),d);assert.equal(g.part.min[2],z);assert.equal(g.sliceCount,(d[2]+z)/spacingUm);
  assert.equal(g.triangles.length,12);assert.equal(new Set(g.verticesUm.map(x=>x.join(','))).size,8);
  for(let ax=0;ax<3;ax++){assert.equal(Math.min(...g.verticesUm.map(v=>v[ax])),g.part.min[ax]);assert.equal(Math.max(...g.verticesUm.map(v=>v[ax])),g.part.max[ax])}
  const right=100000-g.part.max[0];assert.equal(right,placement==='right-touch'?0:placement==='right-outside'?-1000:100000-d[0]/2);
  const rs=q.envelope;assert.equal(rs.faces[0].plusUm,right);assert.equal(rs.status,placement==='right-outside'?'outside':placement==='right-touch'||elevation==='base'||support!=='none'?'touching':'inside');
  assert.equal(q.summary.partOccupied,d[2]/spacingUm);assert.equal(q.summary.partVolumeUm3,8e10);assert.equal(q.summary.nominalEnvelopeLayerCount,210000/spacingUm);
  let ps=0,ss=0,empty=0,top=support==='none'?0:support==='touch'?z:support==='overlap'?z+100:z-200;
  const w=support==='none'?0:Math.min(400,Math.floor(Math.min(d[0],d[1])/8)*2),pa=w*w;
  for(let i=0;i<g.sliceCount;i++){
   const r=sliceAt(g,spacingUm,i),mid=i*spacingUm+spacingUm/2,part=mid>=z&&mid<z+d[2],post=mid>=0&&mid<top;
   assert.equal(r.midpointUm2,mid*2);assert.equal(r.lowerUm,i*spacingUm);assert.equal(r.upperUm,(i+1)*spacingUm);
   assert.equal(!!r.part,part);assert.equal(r.partAreaUm2,part?d[0]*d[1]:0);assert.equal(r.posts.length,post?4:0);assert.equal(r.postAreaUm2,post?4*pa:0);
   if(part)ps++;if(post)ss++;if(!part&&!post)empty++;
  }
  assert.equal(ps,q.summary.partOccupied);assert.equal(ss,q.summary.postOccupied);assert.equal(empty,q.summary.emptySampled);
  assert.equal(q.contacts.length,support==='none'?0:4);
  for(const row of q.contacts){
   assert.equal(row.projectedAreaUm2,pa);assert.equal(row.signedGapUm,z-top);
   assert.equal(row.state,support==='touch'?'face-touch':support==='overlap'?'overlap':'gap');assert.equal(row.contactAreaUm2,support==='touch'?pa:0);assert.equal(row.overlapVolumeUm3,support==='overlap'?pa*100:0)
  }
 }
 assert.equal(count,180)
});
test('orthogonal rotation is proper signed permutation, mesh winding is outward',()=>{
 for(const orientation of Object.keys(ORIENTATIONS)){const g=geometry({...defaultSlice(),orientation}),cv=g.part.min.map((v,i)=>(v+g.part.max[i])/2);
  for(const ids of g.triangles){const [a,b,d]=ids.map(i=>new T.Vector3(...g.verticesUm[i])),normal=b.clone().sub(a).cross(d.clone().sub(a)),cent=a.clone().add(b).add(d).multiplyScalar(1/3);assert(normal.dot(cent.sub(new T.Vector3(...cv)))>0)}
 }
});
test('half-open midpoint sampling, outside and raised support distinction remain geometric',()=>{
 let s=defaultSlice();
 for(const a of [e('slice-placement','right-outside'),e('slice-elevation','raised'),e('slice-support','gap'),e('slice-index',9)])s=sliceAction(s,a);
 let q=sliceResult(s);assert.equal(q.envelope.status,'outside');assert.equal(q.envelope.minimumUm,-1000);assert.equal(q.current.part,null);assert.equal(q.current.posts.length,0);assert.equal(q.contacts[0].signedGapUm,200);
 s=sliceAction(s,e('slice-support','overlap'));s=sliceAction(s,e('slice-index',10));q=sliceResult(s);assert(q.current.part);assert.equal(q.current.posts.length,4);
 s=sliceAction(s,e('slice-elevation','base'));assert.equal(s.support,'none');assert.equal(s.index,0);assert.equal(s.report,null);
});
test('synthetic report/CSV preserves full layer roster, selected layer, stable revisions, and no source material claim',()=>{
 const events=[e('slice-elevation','raised'),e('slice-support','touch'),e('slice-spacing',200),e('slice-index',5),e('slice-inspect')],a=raw(...events);const state=c.parseRaw(a).state.slice,p=c.inspection(a),r=p.report.slice;
 assert.deepEqual(r,inspect({...state,revision:state.revision-1,report:null}));assert.equal(r.deviceId,'06-04');assert.equal(r.revision,1);assert.equal(r.layers.length,r.geometry.sliceCount);assert.deepEqual(r.layers[5],r.selected);assert.equal(r.selected.index,5);
 const csv=c.reportCSV(a),rows=csv.trimEnd().split('\n');assert.equal(rows.length,r.layers.length+1);assert.deepEqual(rows.slice(1).map(row=>row.split(',').map(Number)),r.layers.map(x=>[x.index,x.lowerUm,x.upperUm,x.midpointUm2,x.partAreaUm2,x.postAreaUm2,+!!x.part,x.posts.length]));
 assert.equal(csv,sliceCSV(r));assert.throws(()=>c.reportCSV(c.appendRaw(a,e('slice-next'))));assert.equal(c.inspection(c.appendRaw(a,e('clearance-cycle'))).report.slice.revision,1);
});
test('typed invalid operations, impossible states and unknown process commands fail',()=>{
 for(const x of [e('print'),e('resin','x'),e('clearance-select','machine'),e('slice-orientation','unbounded'),e('slice-spacing',26),e('slice-spacing','100'),e('slice-placement',null),e('slice-elevation','far'),e('slice-support','touch'),e('slice-index',10),e('slice-index',1.5),e('slice-index',true),e('slice-reset',0),e('slice-inspect',{}),{type:'slice-next'},{type:'slice-next',payload:null,extra:1}])assert.throws(()=>c.appendRaw(null,x));
 assert.throws(()=>sliceAt(geometry(defaultSlice()),100,-1));assert.throws(()=>sliceAt(geometry(defaultSlice()),100,10));
});
test('canonical parse rejects reordered keys, altered flags/checkpoint/fixture and prefix whitespace',()=>{
 const r=raw(e('slice-inspect')),o=JSON.parse(r);
 for(const f of [x=>{x.flags.physical=true},x=>{x.checkpoint.slice.reported=false},x=>{x.checkpoint.slice.revision=2},x=>{x.fixture='wrong'},x=>{x.extra=true},x=>{x.events[0].payload=0}]){let y=structuredClone(o);f(y);assert.throws(()=>c.parseRaw(JSON.stringify(y)))}
 assert.throws(()=>c.parseRaw(' '+r));assert.throws(()=>c.parseRaw(JSON.stringify({fixture:o.fixture,schema:o.schema,flags:o.flags,events:o.events,checkpoint:o.checkpoint})));
});
test('portable exact bytes refuse BOM, malformed UTF8, oversize and altered canonical bytes',()=>{
 let b=c.exportBytes(raw(e('slice-inspect')));assert.equal(c.portable(b).sequence,1);
 for(const x of [new Uint8Array([0xef,0xbb,0xbf,...b]),new Uint8Array([0xc0,0xaf]),new Uint8Array(131073),enc.encode(' '+dec.decode(b)),new Uint8Array([0xef,0xbf,0xbd])])assert.throws(()=>c.portable(x));assert.throws(()=>exactUTF8(new Uint8Array([0xff])));
});
test('forensic UTF16LE exact odd surrogate bytes and bounded journal',()=>{
 const s='a\u0000\ud800x\udfff';assert.equal(decodeUnits(encodeUnits(s)),s);assert.throws(()=>decodeUnits(new Uint8Array(3)));
 const j=JSON.parse(c.blankRaw());j.events=Array.from({length:LIMIT},()=>e('slice-reset'));const a=JSON.stringify(j);assert.equal(c.parseRaw(a).sequence,LIMIT);assert.throws(()=>c.appendRaw(a,e('slice-inspect')));j.events.push(e('slice-reset'));assert.throws(()=>c.parseRaw(JSON.stringify(j)));
});
async function models(){return Promise.all(['direct','history'].map(name=>decodeAsset(name,bytes(ASSETS[name].path),async q=>sha(q),async q=>new Uint8Array(gunzipSync(q)))))}
test('exact direct/historical bytes, decoded source, embedded original label and solver',async()=>{
 const [d,h]=await models();
 assert.deepEqual([d.nodes.length,d.draws,d.triangles],[46,45,796]);assert.deepEqual([h.nodes.length,h.draws,h.triangles],[62,62,12178]);
 assert.deepEqual(d.rigidOffset,[0,0,0]);assert.deepEqual(h.rigidOffset,[0,-.76,0]);assert.equal(d.image,null);assert.equal(h.image.length,TEXTURE.bytes);assert.equal(sha(h.image),TEXTURE.sha256);
 assert.equal(sha(bytes(SOLVER.path)),SOLVER.sha256);assert.equal(bytes(SOLVER.path).length,SOLVER.bytes);
 const bad=bytes(ASSETS.direct.path);bad[0]^=1;await assert.rejects(()=>verifyBytes(bad,ASSETS.direct,async q=>sha(q)));assert.throws(()=>parseGLB('direct',bad));
 const gz=bytes(ASSETS.history.path);gz[gz.length-1]^=1;await assert.rejects(()=>decodeAsset('history',gz,async q=>sha(q),async q=>new Uint8Array(gunzipSync(q))));
});
test('exact source Three geometry, one active direct switch, passive historical geometry, rigid metric envelope',async()=>{
 const [d,h]=await models(),texture=new T.Texture(),rig=createRig(T,d,h,texture);
 try{
  for(const [asset,model,group,count,tri]of [['direct',d,rig.direct,45,796],['history',h,rig.history,62,12178]]){
   let triangles=0;assert.equal(group.tags.size,count);
   for(const [mesh,tag] of group.tags){assert(tag.source&&!tag.authored);assert.equal(tag.asset,asset);const node=model.nodes[tag.node],p=model.meshes[node.mesh][tag.primitive];
    assert.equal(tag.name,node.name);assert.deepEqual(mesh.geometry.attributes.position.array,p.pos);assert.deepEqual(mesh.geometry.index.array,p.indices);if(p.norm)assert.deepEqual(mesh.geometry.attributes.normal.array,p.norm);if(p.uv)assert.deepEqual(mesh.geometry.attributes.uv.array,p.uv);triangles+=p.indices.length/3;
   }
   assert.equal(triangles,tri)
  }
  assert.deepEqual([...rig.direct.tags.values()].filter(x=>x.action).map(x=>[x.node,x.name,x.action]),[[45,'detached_position_switch','clearance-cycle']]);assert([...rig.history.tags.values()].every(x=>x.action===null));
  const box=new T.Box3().setFromObject(rig.direct.groups[30]),dext=box.getSize(new T.Vector3());[.398,.554,.367].forEach((x,i)=>close(dext.getComponent(i),x,2e-6));
  assert.deepEqual(rig.history.root.position.toArray(),[0,-.76,0]);const tree=new T.Box3().setFromObject(rig.history.root),extent=tree.getSize(new T.Vector3());[.398,.554,.3683].forEach((x,i)=>close(extent.getComponent(i),x,2e-8));[-.199,0,-.1835].forEach((x,i)=>close(tree.min.getComponent(i),x,2e-8));[.199,.554,.1848].forEach((x,i)=>close(tree.max.getComponent(i),x,2e-8));
  const c0=new T.Box3().setFromObject(rig.direct.groups[45]).getCenter(new T.Vector3()),hits=[];
  for(const v of [[0,1,0],[0,0,1],[1,0,0],[0,0,-1],[-1,0,0],[0,-1,0]]){const n=new T.Vector3(...v),hit=rig.nearest(new T.Raycaster(c0.clone().addScaledVector(n,2),n.negate()));assert(hit);hits.push([hit.node,hit.name,hit.action])}
  assert.deepEqual(hits,[[45,'detached_position_switch','clearance-cycle'],[45,'detached_position_switch','clearance-cycle'],[45,'detached_position_switch','clearance-cycle'],[45,'detached_position_switch','clearance-cycle'],[17,'lower_grey_outer_shell',null],[31,'standalone_demo_base',null]]);
  rig.choose('history');assert.equal(rig.direct.root.visible,false);assert.equal(rig.history.root.visible,true);const hit=rig.nearest(new T.Raycaster(new T.Vector3(0,.3,2),new T.Vector3(0,0,-1)));assert(hit?.source&&hit.asset==='history'&&hit.action===null);
  for(const name of ['whole','cabinet','front','rear','detached','build','coupon']){const v=viewFor(name);assert(v.width>0&&v.height>0&&v.near>0&&v.far>v.near);assert(v.eye.every(Number.isFinite)&&v.target.every(Number.isFinite))}
  assert.throws(()=>viewFor('unverified'));assert.throws(()=>rig.choose('unverified'));
 }finally{rig.dispose()}
});
test('analytic true-scale/magnified plane and support geometry exactly derived, original source survives refresh',async()=>{
 const [d,h]=await models(),rig=createRig(T,d,h,new T.Texture());
 try{
 const saved=[...rig.direct.tags.keys()].map(x=>x.uuid),orig=rig.direct.groups[44].position.x;
 const q=c.inspection(raw(e('clearance-select','offset'),e('slice-elevation','raised'),e('slice-support','overlap'),e('slice-index',10)));rig.refresh(q,'dark');
 close(rig.direct.groups[44].position.x,orig+.014);assert.deepEqual([...rig.direct.tags.keys()].map(x=>x.uuid),saved);
 for(const [asset,group,scale] of [['build',rig.build,1e-6],['coupon',rig.coupon,1e-5]]){
  rig.choose(asset);assert.equal(rig.direct.root.visible,false);assert.equal(rig.history.root.visible,false);const ts=[...group.tags];assert.equal(ts.length,6);assert(ts.every(([,x])=>x.authored&&!x.source&&x.action===null&&x.asset===asset));
  const part=ts.find(([,x])=>x.name==='Authored geometric coupon')[0],box=new T.Box3().setFromObject(part).getSize(new T.Vector3());[10000,1000,8000].forEach((x,i)=>close(box.getComponent(i),x*scale,1e-8));
  const plane=ts.find(([,x])=>x.name==='Logical slice midpoint')[0];for(let i=1;i<plane.geometry.attributes.position.array.length;i+=3)close(plane.geometry.attributes.position.array[i],q.slice.current.midpointUm2/2*scale,1e-8);
  const hit=rig.nearest(new T.Raycaster(new T.Vector3(0,2,0),new T.Vector3(0,-1,0)));assert(hit?.authored&&!hit.source&&hit.action===null)
 }
 const old=[...rig.coupon.tags.keys()];let disposals=0;for(const o of old)o.geometry.addEventListener('dispose',()=>disposals++);rig.refresh(c.inspection(null),'light');assert.equal(disposals,old.length);assert.deepEqual([...rig.direct.tags.keys()].map(x=>x.uuid),saved);
 }finally{rig.dispose()}
});
function mock(initial=null){
 let stored=initial,reads=0,writes=0,releases=0,denyRead=false,denyWrite=false,mismatch=false,events=[];
 const io={read(){reads++;if(denyRead)throw Error('denied');return stored},write(v){if(denyWrite)throw Error('denied');writes++;stored=mismatch?'foreign':v}};
 const x=createCustody(c,io,w=>events.push(w));
 return {x,get stored(){return stored},get reads(){return reads},get writes(){return writes},get releases(){return releases},get events(){return events},grant:()=>x.grantWriter(()=>releases++),external:v=>stored=v,denyRead:()=>denyRead=true,denyWrite:()=>denyWrite=true,mismatch:()=>mismatch=true};
}
test('writer and reader exclusive state: reader preview, no writes; writer one durable transition',()=>{
 const m=mock();assert(m.x.init());assert(m.x.snapshot());assert.equal(m.x.status().writer,false);assert.equal(m.x.dispatch(e('clearance-inspect')),false);assert.equal(m.writes,0);
 assert(m.grant());assert(m.x.dispatch(e('clearance-inspect')));assert.equal(m.writes,1);assert.equal(m.x.snapshot().sequence,1);assert.deepEqual(m.x.exportReport().clearance,solver.action(solver.blank(),e('inspect')).report);
});
test('active getter catches drift before returning data, retires and releases once',()=>{
 const m=mock();m.x.init();m.grant();m.x.dispatch(e('clearance-inspect'));m.external(raw(e('clearance-cycle')));assert.equal(m.x.snapshot(),null);assert.equal(m.x.status().phase,'held');assert.equal(m.releases,1);assert.equal(m.x.exportJournal(),null);
});
test('native storage event exact captured area and ABA invalidation',()=>{
 let m=mock(),area={};m.x.init();m.grant();let prior=m.stored;const native={isTrusted:true,storageArea:area,key:KEY};
 assert.equal(sourceStorageEvent({isTrusted:false,storageArea:area,key:KEY},area),false);assert.equal(sourceStorageEvent({...native,storageArea:{}},area),false);assert.equal(sourceStorageEvent({...native,key:'other'},area),false);
 m.external(raw(e('clearance-inspect')));m.external(prior);assert.equal(m.x.notifyStorage(native,area),false);assert.equal(m.x.status().phase,'held');assert.equal(m.x.snapshot(),null);assert.equal(m.releases,1);
});
test('storage denial cannot be interpreted as a valid blank',()=>{
 const m=mock();m.denyRead();assert.equal(m.x.init(),false);assert.equal(m.x.snapshot(),null);assert.equal(m.grant(),false);assert.equal(m.releases,1);assert.equal(m.writes,0);
});
test('writer write failure or readback mismatch retires without claiming success',()=>{
 for(const k of ['denyWrite','mismatch']){const m=mock();m.x.init();m.grant();m[k]();assert.equal(m.x.dispatch(e('clearance-inspect')),false);assert.equal(m.x.status().phase,'held');assert.equal(m.releases,1)}
});
test('replacement consent exact proposal capability, cancellation, identical no-write',()=>{
 const m=mock();m.x.init();m.grant();let b=c.exportBytes(raw(e('clearance-cycle'),e('clearance-inspect'))),p=m.x.prepareReplacement(b);
 assert.equal(m.x.confirmReplacement({...p}),false);assert(m.x.cancelReplacement(p));assert.equal(m.x.confirmReplacement(p),false);assert.equal(m.writes,0);
 p=m.x.prepareReplacement(b);assert(m.x.confirmReplacement(p));assert.equal(m.writes,1);assert.equal(m.x.snapshot().sequence,2);
 p=m.x.prepareReplacement(b);assert(m.x.confirmReplacement(p));assert.equal(m.writes,1);
});
test('replacement refuses stale baseline and preserves raw peer record',()=>{
 const m=mock();m.x.init();m.grant();let p=m.x.prepareReplacement(c.exportBytes(raw(e('clearance-cycle')))),foreign=raw(e('clearance-inspect'));m.external(foreign);
 assert.equal(m.x.confirmReplacement(p),false);assert.equal(m.stored,foreign);assert.equal(m.writes,0);assert.equal(m.releases,1);
});
test('corrupt original exact forensic custody and explicit replacement only',()=>{
 const original='broken\u0000\ud800';const m=mock(original);assert(m.x.init());assert(m.grant());assert.equal(m.x.status().phase,'corrupt');assert.equal(m.x.snapshot(),null);assert.equal(decodeUnits(m.x.forensic()),original);assert.equal(m.x.dispatch(e('clearance-inspect')),false);
 let p=m.x.prepareReplacement(c.exportBytes(null));assert(m.x.confirmReplacement(p));assert.equal(m.x.status().phase,'ready');assert.equal(m.writes,1);assert.equal(m.x.snapshot().sequence,0);
});
test('known-held renderer loss suppresses source reads/writes until same raw restore',()=>{
 const m=mock();m.x.init();m.grant();assert(m.x.lost());let n=m.reads;
 assert.equal(m.x.snapshot(),null);assert.equal(m.x.dispatch(e('clearance-inspect')),false);assert.equal(m.x.exportJournal(),null);m.x.status();assert.equal(m.reads,n);assert.equal(m.writes,0);assert(m.x.restored());assert(m.x.dispatch(e('clearance-inspect')));
});
test('renderer restore after foreign raw drift retires, late lease after departure refused',()=>{
 const m=mock();m.x.init();m.grant();m.x.lost();m.external(raw(e('clearance-inspect')));assert.equal(m.x.restored(),false);assert.equal(m.x.status().phase,'held');assert.equal(m.releases,1);
 const n=mock();n.x.depart();assert.equal(n.x.init(),false);assert.equal(n.grant(),false);assert.equal(n.releases,1);assert.equal(n.x.snapshot(),null);
});
import {OrbitControls as RealOrbitControls} from '../public/vendor/three/OrbitControls.js';
import {bindStationPointers,guardNativeGL} from '../public/equipment-prototypes/06-04/current/pointer.mjs';
// Deterministic DOM listener harness with actual immutable r182 camera/OrbitControls.
// Events are modeled shapes, not native browser input. Browser qualification is separate.
class F4Target{
 constructor(){this.handlers=new Map()}
 addEventListener(t,fn,opt){const cap=typeof opt==='boolean'?opt:!!opt?.capture;let a=this.handlers.get(t)||[];if(!a.some(x=>x.fn===fn&&x.cap===cap))a.push({fn,cap});this.handlers.set(t,a)}
 removeEventListener(t,fn,opt){const cap=typeof opt==='boolean'?opt:!!opt?.capture;this.handlers.set(t,(this.handlers.get(t)||[]).filter(x=>x.fn!==fn||x.cap!==cap))}
 count(t){return (this.handlers.get(t)||[]).length}
 fire(ev,cap){for(const x of [...(this.handlers.get(ev.type)||[])]){if(ev.stopped)return;if(x.cap===cap&&(this.handlers.get(ev.type)||[]).includes(x)){ev.currentTarget=this;x.fn.call(this,ev)}}}
}
function formHarness(){
 const win=new F4Target(),doc=new F4Target(),can=new F4Target(),other=new F4Target(),captured=new Set();
 doc.defaultView=win;can.ownerDocument=doc;other.ownerDocument=doc;can.isConnected=true;can.style={};can.clientWidth=800;can.clientHeight=600;can.getRootNode=()=>doc;can.getBoundingClientRect=()=>({x:0,y:0,left:0,top:0,right:800,bottom:600,width:800,height:600});
 doc.elementFromPoint=(x,y)=>x>=0&&x<800&&y>=0&&y<600?can:null;
 can.setPointerCapture=id=>captured.add(id);can.releasePointerCapture=id=>captured.delete(id);can.hasPointerCapture=id=>captured.has(id);
 function emit(type,target=can,props={}){
  let ev={type,target,isTrusted:true,pointerId:1,pointerType:'mouse',isPrimary:true,button:0,buttons:1,clientX:400,clientY:300,pageX:400,pageY:300,ctrlKey:false,shiftKey:false,altKey:false,metaKey:false,deltaMode:0,deltaY:-100,stopped:false,prevented:false,stopImmediatePropagation(){this.stopped=true},preventDefault(){this.prevented=true},...props};
  if('clientX'in props&&!('pageX'in props))ev.pageX=ev.clientX;if('clientY'in props&&!('pageY'in props))ev.pageY=ev.clientY;
  const path=target===win?[win]:target===doc?[win,doc]:[win,doc,target];
  for(const x of path)x.fire(ev,true);
  for(const x of path.slice().reverse())x.fire(ev,false);
  return ev;
 }
 const camera=new T.OrthographicCamera(-1,1,1,-1,.00004,15);camera.position.set(3.05,2.60,4.15);const orbit=new RealOrbitControls(camera,can);orbit.enableDamping=false;orbit.target.set(.15,.75,0);orbit.update();camera.updateMatrixWorld(true);orbit.addEventListener('change',()=>camera.updateMatrixWorld(true));
 let selected=[],record=null,live=true;
 const frame=()=>[...camera.matrixWorld.elements,...camera.projectionMatrix.elements];
 const hit={uuid:'original-direct-switch',asset:'direct',node:45,primitive:0,name:'detached_position_switch',source:true,authored:false,action:'clearance-cycle'};
 const binding=bindStationPointers(orbit,can,{live:()=>live,frame,pick:()=>({...hit}),select(x){selected.push(x);record=c.appendRaw(record,e('clearance-cycle'))}});
 const mouseDown=(p={})=>emit('pointerdown',can,p),up=(p={},target=can)=>emit('pointerup',target,{buttons:0,...p}),move=(p={},target=can)=>emit('pointermove',target,p);
 return {win,doc,can,other,captured,camera,orbit,binding,emit,mouseDown,move,up,frame,stop:()=>live=false,get selected(){return selected.length},get record(){return record}};
}
test('actual pinned r182 ordinary mouse, pen and single-touch source tap remains one journal cycle',()=>{
 for(const kind of ['mouse','pen','touch']){const h=formHarness();h.mouseDown({pointerType:kind});h.up({pointerType:kind});assert.equal(h.selected,1);assert.equal(c.parseRaw(h.record).state.clearance.mode,'tangent');assert.equal(h.orbit._pointers.length,0);h.binding.dispose()}
});
test('actual pinned r182 same owner chord 1→3→1 permanently retires source tap',()=>{
 const h=formHarness();h.mouseDown();h.move({buttons:3});h.move({buttons:1});h.up();assert.equal(h.selected,0);assert.equal(h.record,null);assert.equal(h.orbit._pointers.length,0);h.binding.dispose()
});
test('actual pinned r182 mixed modality down and foreign up/cancel/move cannot enter vendor or disturb owner',()=>{
 const h=formHarness();h.mouseDown();const f=h.frame();
 h.mouseDown({pointerId:2,pointerType:'touch',isPrimary:false});assert.deepEqual(h.orbit._pointers,[1]);
 h.up({pointerId:99,isTrusted:false},h.other);h.up({pointerId:99},h.other);h.up({pointerId:1,pointerType:'touch'},h.other);
 h.move({pointerId:99,isTrusted:false,clientX:420},h.other);h.move({pointerId:99,clientX:430},h.other);h.emit('pointercancel',h.other,{pointerId:99,buttons:0});
 assert.deepEqual(h.frame(),f);assert.deepEqual(h.orbit._pointers,[1]);assert.equal(h.selected,0);
 h.up();assert.equal(h.selected,1);h.binding.dispose();
});
test('actual pinned r182 compatible native-shaped touch pinch remains useful, but not source action',()=>{
 const h=formHarness();h.mouseDown({pointerId:1,pointerType:'touch',clientX:350});h.mouseDown({pointerId:2,pointerType:'touch',isPrimary:false,clientX:450});
 assert.deepEqual(h.orbit._pointers,[1,2]);let f=h.frame();h.move({pointerId:2,pointerType:'touch',isPrimary:false,clientX:470});assert.notDeepEqual(h.frame(),f);
 h.up({pointerId:2,pointerType:'touch',isPrimary:false,clientX:470});h.up({pointerId:1,pointerType:'touch',clientX:350});assert.equal(h.selected,0);assert.equal(h.orbit._pointers.length,0);h.binding.dispose()
});
test('actual pinned r182 unheld same owner cleanup cannot rotate or later commit',()=>{
 for(const modality of ['mouse','pen']){const h=formHarness();h.mouseDown({pointerType:modality});const f=h.frame();h.move({pointerType:modality,buttons:0,clientX:450});
  assert.deepEqual(h.frame(),f);assert.deepEqual(h.orbit._pointers,[]);assert.equal(h.captured.size,0);h.up({pointerType:modality});assert.equal(h.selected,0);h.binding.dispose()}
});
test('actual pinned r182 held drags, right pan, capture loss, same-frame ABA never act',()=>{
 const h=formHarness();h.mouseDown();const f=h.frame();h.move({clientX:440});assert.notDeepEqual(h.frame(),f);h.up({clientX:440});assert.equal(h.selected,0);
 h.mouseDown({button:2,buttons:2});const g=h.frame();h.move({button:-1,buttons:2,clientX:430});assert.notDeepEqual(h.frame(),g);h.up({button:2,clientX:430});assert.equal(h.selected,0);
 h.mouseDown();h.emit('lostpointercapture',h.can);h.up();assert.equal(h.selected,0);
 h.mouseDown();const eye=h.camera.position.clone();h.camera.position.x+=.01;h.camera.updateMatrixWorld(true);h.orbit.dispatchEvent({type:'change'});h.camera.position.copy(eye);h.camera.updateMatrixWorld(true);h.orbit.dispatchEvent({type:'change'});h.up();assert.equal(h.selected,0);h.binding.dispose()
});
test('actual pinned r182 synthetic Control cannot poison native-shaped wheel, cleanup own keyup',()=>{
 const a=formHarness(),b=formHarness(),d=formHarness();
 a.emit('wheel',a.can,{ctrlKey:true});b.emit('keydown',b.doc,{key:'Control',isTrusted:false});assert.equal(b.orbit._controlActive,false);assert.equal(b.doc.count('keyup'),0);b.emit('wheel',b.can,{ctrlKey:true});
 assert.equal(a.camera.zoom,b.camera.zoom);assert(a.camera.zoom>1.6);
 d.emit('keydown',d.doc,{key:'Control'});assert.equal(d.orbit._controlActive,true);assert.equal(d.doc.count('keyup'),1);d.emit('wheel',d.can,{ctrlKey:true});assert(d.camera.zoom>1&&d.camera.zoom<1.1);
 const old=d.camera.zoom;d.emit('wheel',d.can,{isTrusted:false,ctrlKey:true});assert.equal(d.camera.zoom,old);
 d.binding.dispose();assert.equal(d.doc.count('keyup'),0);assert.equal(d.doc.count('keydown'),0);assert.equal(d.orbit._controlActive,false);a.binding.dispose();b.binding.dispose()
});
test('native GL gate installed before vendor-shaped loss/restore listener, synthetic and contradictory events inert',()=>{
 const h=formHarness();let lost=false,c={canvas:h.can,isContextLost:()=>lost},calls=[];const undo=guardNativeGL(h.can,()=>c);
 // Native renderer callback registered after the guard, as actual source boot.
 for(const t of ['webglcontextlost','webglcontextrestored'])h.can.addEventListener(t,x=>calls.push(x.type));
 h.emit('webglcontextlost',h.can,{isTrusted:false});h.emit('webglcontextlost',h.can);assert.deepEqual(calls,[]);
 lost=true;h.emit('webglcontextlost',h.can);h.emit('webglcontextrestored',h.can);h.emit('webglcontextrestored',h.can,{isTrusted:false});assert.deepEqual(calls,['webglcontextlost']);
 lost=false;h.emit('webglcontextrestored',h.can);assert.deepEqual(calls,['webglcontextlost','webglcontextrestored']);undo();h.binding.dispose();
 const src=appSource(),a=src.indexOf('dropGL=guardNativeGL(canvas,()=>gl)'),b=src.indexOf('new T.WebGLRenderer'),z=src.indexOf("canvas.addEventListener('webglcontextlost',onNativeLoss)");assert(a>=0&&a<b&&b<z)
});
test('late writer grants during native-shaped held graphics make no storage read/write and release exactly once',()=>{
 for(const scenario of ['same','foreign','denied']){
  const m=mock();m.x.init();m.x.lost();if(scenario==='foreign')m.external(raw(e('clearance-inspect')));if(scenario==='denied')m.denyRead();const n=m.reads;
  assert.equal(m.grant(),false);assert.equal(m.reads,n);assert.equal(m.writes,0);assert.equal(m.releases,1);assert.equal(m.x.status().graphics,false);assert.equal(m.reads,n);
  if(scenario==='same'){assert(m.x.restored());assert(m.grant());assert(m.x.dispatch(e('clearance-cycle')))}else{assert.equal(m.x.restored(),false);assert.equal(m.x.status().phase,'held')}
 }
});
test('PNG capture capability binds exact raw and epoch even equal count/report or same-record replacement',()=>{
 let a=raw(e('clearance-cycle'),e('clearance-reset'),e('clearance-inspect')),b=raw(e('clearance-select','tangent'),e('clearance-reset'),e('clearance-inspect'));assert.notEqual(a,b);assert.deepEqual(c.inspection(a).report,c.inspection(b).report);
 const m=mock(a);m.x.init();m.grant();
 let t=m.x.captureGuard();assert.equal(m.x.matchesGuard({...t}),false);assert(m.x.matchesGuard(t));assert.equal(m.x.matchesGuard(t),false);
 t=m.x.captureGuard();let ticket=m.x.prepareReplacement(c.exportBytes(b));assert(m.x.confirmReplacement(ticket));assert.equal(m.x.matchesGuard(t),false);
 t=m.x.captureGuard();ticket=m.x.prepareReplacement(c.exportBytes(b));assert(m.x.confirmReplacement(ticket));assert.equal(m.x.matchesGuard(t),false);
 t=m.x.captureGuard();assert(m.x.lost());const n=m.reads;assert.equal(m.x.matchesGuard(t),false);assert.equal(m.reads,n);assert(m.x.restored());
 t=m.x.captureGuard();m.x.depart();assert.equal(m.x.matchesGuard(t),false)
});
test('exact source storage handler rejects unrelated synthetic/captured wrong area before synchronization; startup event sticky',()=>{
 const s=appSource(),body=sourceBlock(s,'function onStorage(e){',"window.addEventListener('pagehide'");let area={},foreign={},calls=[];
 const f=new Function('area','sourceStorageEvent','custody','syncAuthority','departed','fail','bootCaptured','let startupInvalidated=false;'+body+'\nreturn {onStorage,invalidated:()=>startupInvalidated}')(area,sourceStorageEvent,{notifyStorage:(e,a)=>calls.push(['notify',e,a])},()=>calls.push(['sync']),false,()=>calls.push(['fail']),true);
 for(const v of [{isTrusted:false,storageArea:area,key:KEY},{isTrusted:true,storageArea:foreign,key:KEY},{isTrusted:true,storageArea:area,key:'foreign'},{isTrusted:false,storageArea:area,key:null}])f.onStorage(v);
 assert.equal(calls.length,0);f.onStorage({isTrusted:true,storageArea:area,key:KEY});assert.deepEqual(calls.map(x=>x[0]),['notify','sync']);
 const early=new Function('area','sourceStorageEvent','custody','syncAuthority','departed','fail','bootCaptured','let startupInvalidated=false;'+body+'\nreturn {onStorage,invalidated:()=>startupInvalidated}')(area,sourceStorageEvent,null,()=>calls.push(['sync']),false,()=>calls.push(['fail']),true);
 early.onStorage({isTrusted:true,storageArea:area,key:null});assert(early.invalidated());assert.equal(calls.at(-1)[0],'fail');
});
test('exact source trusted pagehide before and after initialization makes visible surface inert and retires lease/graphics once',()=>{
 const s=appSource(),body=sourceBlock(s,'function cleanupSurface(){','function onStorage(e)')+sourceBlock(s,'function disableAll(){','function fail(why)');const win=new F4Target(),nodes=new Map(),events=[];
 const sa=['clearance-select','clearance-cycle','clearance-inspect','clearance-reset','slice-orientation','slice-spacing','slice-placement','slice-elevation','slice-support','slice-index','slice-next','slice-inspect','slice-reset'],ea=['download','clearance-report','slice-report','csv','png'];
 const el=id=>{if(!nodes.has(id))nodes.set(id,{id,hidden:false,disabled:false,open:false,dataset:{},textContent:'',close(){this.open=false;events.push('dialog-close')}});return nodes.get(id)};
 const canvas=el('f4-model');canvas.removeEventListener=()=>{};el('consent').open=true;
 const doc={querySelectorAll:()=>[el('asset-button'),el('view-button')]},P={cancel:()=>events.push('pointer-cancel'),dispose:()=>events.push('pointer-dispose')},O={enabled:true,removeEventListener:()=>events.push('orbit-listener-remove'),dispose:()=>events.push('unexpected-double-orbit-dispose')};
 const initial={custody:{depart:()=>events.push('lease-depart'),discardReplacementRead:()=>{}},pointerBinding:P,orbit:O,renderer:{dispose:()=>events.push('renderer-dispose')},rig:{dispose:()=>events.push('rig-dispose')},bitmap:{close:()=>events.push('bitmap-close')},texture:{dispose:()=>events.push('unexpected-double-texture-dispose')},ro:{disconnect:()=>events.push('resize-disconnect')},dropGL:()=>events.push('gl-gate-remove')};
 const f=new Function('window','document','canvas','$','txt','sourceActions','exportActions','initial','let {custody,pointerBinding,orbit,renderer,rig,bitmap,texture,ro,dropGL}=initial;let departed=false,startupInvalidated=false,live=true,surfaceReady=true,lastHit={},proposal={},pendingRead=null,importGeneration=0;const onStorage=()=>{},onTheme=()=>{},onNativeLoss=()=>{},onNativeRestore=()=>{},draw=()=>{};'+body+'\nreturn {leave,state:()=>({departed,startupInvalidated,live,surfaceReady,pointerBinding,orbit,renderer,rig,bitmap,texture,proposal})}')(win,doc,canvas,el,(id,v)=>el(id).textContent=v,sa,ea,initial);
 f.leave({isTrusted:false,currentTarget:win,persisted:true});assert.equal(events.length,0);assert.equal(f.state().departed,false);
 f.leave({isTrusted:true,currentTarget:win,persisted:true});assert(f.state().departed&&f.state().startupInvalidated);assert.equal(f.state().live,false);assert.equal(f.state().surfaceReady,false);assert.equal(f.state().proposal,null);
 for(const id of ['f4-model','data','plaque'])assert.equal(el(id).hidden,true);assert.equal(el('hold').hidden,false);for(const id of [...sa,...ea,'import','new','forensic','asset-button','view-button'])assert.equal(el(id).disabled,true);assert.equal(el('custody').dataset.phase,'departed');assert.equal(el('consent').open,false);
 for(const k of ['lease-depart','pointer-dispose','renderer-dispose','rig-dispose','bitmap-close','gl-gate-remove'])assert.equal(events.filter(x=>x===k).length,1);assert(!events.includes('unexpected-double-orbit-dispose')&&!events.includes('unexpected-double-texture-dispose'));
 const n=events.length;f.leave({isTrusted:true,currentTarget:win,persisted:true});assert.equal(events.length,n);
});
test('exact startup capture denies foreign or inaccessible raw before solver import/graphics initialization',()=>{
 const src=appSource(),body=sourceBlock(src,'function startupCurrent(){','const dig=');let current='A',reads=0,fails=[];
 const f=new Function('nativeGet','area','bootRaw','fail','KEY','let departed=false,startupInvalidated=false,bootCaptured=true,custody=null;'+body+'\nreturn {startupCurrent,invalidated:()=>startupInvalidated}')(function(){reads++;if(current===null)throw Error('denied');return current},{},'A',v=>fails.push(v),KEY);
 assert(f.startupCurrent());assert.equal(reads,1);current='B';assert.equal(f.startupCurrent(),false);assert(f.invalidated());current='A';assert.equal(f.startupCurrent(),false);assert.equal(reads,2);assert.equal(fails.length,1);
 assert(src.indexOf("window.addEventListener('pagehide',leave")<src.indexOf('async function boot()'));
 assert(src.indexOf('bootRaw=nativeGet.call(area,KEY)')<src.indexOf('Promise.all([verifiedSolver()'));
 assert(src.indexOf('if(!startupCurrent())')<src.indexOf("URL.createObjectURL(new Blob([b]"));
});
test('replacement read capability is authentic newest-only, one-shot and bound before bytes arrive',()=>{
 const m=mock();m.x.init();m.grant();
 const a=m.x.beginReplacementRead(),b=m.x.beginReplacementRead(),bytes=c.exportBytes(raw(e('clearance-cycle')));
 let n=m.reads;assert.equal(m.x.prepareReplacementFromRead(a,bytes),null);assert.equal(m.x.prepareReplacementFromRead({},bytes),null);assert.equal(m.reads,n);
 const ticket=m.x.prepareReplacementFromRead(b,bytes);assert(ticket);n=m.reads;assert.equal(m.x.prepareReplacementFromRead(b,bytes),null);assert.equal(m.reads,n);assert(m.x.confirmReplacement(ticket));assert.equal(m.writes,1);
 const old=m.x.beginReplacementRead();assert(m.x.discardReplacementRead(old));n=m.reads;assert.equal(m.x.prepareReplacementFromRead(old,bytes),null);assert.equal(m.reads,n);
});
test('replacement read refuses old raw/epoch/context and uncooperative current drift without implicit rebase',()=>{
 const bytes=c.exportBytes(raw(e('clearance-inspect')));
 for(const scenario of ['own-change','same-replacement','graphics-held','same-raw-restore','departed']){
  const m=mock();m.x.init();m.grant();const a=m.x.beginReplacementRead();
  if(scenario==='own-change')assert(m.x.dispatch(e('clearance-cycle')));
  else if(scenario==='same-replacement'){let t=m.x.prepareReplacement(c.exportBytes(null));assert(m.x.confirmReplacement(t))}
  else if(scenario==='graphics-held')m.x.lost();else if(scenario==='same-raw-restore'){m.x.lost();assert(m.x.restored())}else m.x.depart();
  const n=m.reads,w=m.writes;assert.equal(m.x.prepareReplacementFromRead(a,bytes),null,scenario);assert.equal(m.reads,n);assert.equal(m.writes,w)
 }
 const m=mock();m.x.init();m.grant();const a=m.x.beginReplacementRead(),other=raw(e('clearance-select','tangent'));m.external(other);
 assert.equal(m.x.prepareReplacementFromRead(a,bytes),null);assert.equal(m.stored,other);assert.equal(m.writes,0);assert.equal(m.x.status().phase,'held');assert.equal(m.releases,1);
});
test('replacement read allows explicit corrupt repair and rejects invalid current bytes one-shot',()=>{
 const initial='bad\u0000\ud800';const m=mock(initial);m.x.init();m.grant();assert.equal(m.x.status().phase,'corrupt');
 const invalid=m.x.beginReplacementRead();assert.throws(()=>m.x.prepareReplacementFromRead(invalid,new Uint8Array([0xff])));const n=m.reads;assert.equal(m.x.prepareReplacementFromRead(invalid,c.exportBytes(null)),null);assert.equal(m.reads,n);assert.equal(m.stored,initial);assert.equal(m.writes,0);
 const a=m.x.beginReplacementRead(),t=m.x.prepareReplacementFromRead(a,c.exportBytes(null));assert(t);assert.equal(decodeUnits(m.x.forensic()),initial);assert(m.x.confirmReplacement(t));assert.equal(m.writes,1);assert.equal(m.x.snapshot().sequence,0);
});
function importAppHarness(m){
 const s=appSource(),body=sourceBlock(s,'function invalidateImport(){','function hold(why)')+sourceBlock(s,'function offerProposal(t){','function onTheme(){');
 const nodes=new Map(),status=[],calls=[];
 const el=id=>{if(!nodes.has(id))nodes.set(id,{id,files:[],value:'',open:false,handlers:{},addEventListener(type,fn){this.handlers[type]=fn},showModal(){assert(!this.open,'Old modal must never be silently replaced');this.open=true;calls.push('modal-open')},close(){this.open=false;calls.push('modal-close')},focus(){}});return nodes.get(id)};
 const txt=(id,value)=>{el(id).textContent=String(value);status.push([id,String(value)])},syncAuthority=()=>calls.push('sync'),renderState=()=>calls.push('render');
 const f=new Function('$','txt','custody','codec','syncAuthority','renderState','let departed=false,proposal=null,pendingRead=null,importGeneration=0;'+body+'\nreturn {state:()=>({departed,proposal,pendingRead,importGeneration}),invalidateImport,leave(){departed=true;custody.depart();closeConsent()}}')(el,txt,m.x,c,syncAuthority,renderState);
 const event=(id,type,extra={})=>{const target=el(id);return target.handlers[type]({isTrusted:true,currentTarget:target,target,...extra})};
 const select=file=>{el('import').files=[file];return event('import','change')};
 const defer=bytes=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {file:{size:bytes.length,arrayBuffer:()=>promise},resolve:()=>resolve(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)),reject:()=>reject(Error('stale native file read'))}};
 return {f,el,status,calls,event,select,defer};
}
test('exact extracted async file handler, older A after newer equal-count B cannot replace visible consent',async()=>{
 const m=mock();m.x.init();m.grant();const h=importAppHarness(m),a=h.defer(c.exportBytes(raw(e('clearance-cycle')))),b=h.defer(c.exportBytes(raw(e('clearance-inspect')))),pa=h.select(a.file),pb=h.select(b.file);
 b.resolve();await pb;assert.equal(h.calls.filter(x=>x==='modal-open').length,1);assert.equal(h.f.state().proposal.next,raw(e('clearance-inspect')));const text=h.el('consent-text').textContent,n=m.reads;
 a.resolve();await pa;assert.equal(m.reads,n);assert.equal(h.el('consent-text').textContent,text);assert.equal(h.calls.filter(x=>x==='modal-open').length,1);
 h.event('affirm','click');assert.equal(m.stored,raw(e('clearance-inspect')));assert.equal(m.writes,1);
});
test('exact extracted async import: new blank, invalid newest, stale error and native chooser cancel supersede older read',async()=>{
 const m=mock();m.x.init();m.grant();const h=importAppHarness(m),a=h.defer(c.exportBytes(raw(e('clearance-cycle'))));let pa=h.select(a.file);
 h.event('new','click');assert(h.el('consent').open);assert.equal(h.f.state().proposal.next,c.blankRaw());let n=m.reads;a.resolve();await pa;assert.equal(m.reads,n);assert.equal(h.f.state().proposal.next,c.blankRaw());h.event('cancel','click');
 const old=h.defer(c.exportBytes(raw(e('clearance-cycle')))),invalid=h.defer(new Uint8Array([0xff]));pa=h.select(old.file);const pb=h.select(invalid.file);invalid.resolve();await pb;assert.equal(h.f.state().proposal,null);assert.equal(h.el('consent').open,false);const msg=h.el('replace-status').textContent;assert(msg);n=m.reads;old.reject();await pa;assert.equal(m.reads,n);assert.equal(h.el('replace-status').textContent,msg);
 const q=h.defer(c.exportBytes(raw(e('clearance-inspect')))),pq=h.select(q.file);h.event('import','cancel');n=m.reads;q.resolve();await pq;assert.equal(m.reads,n);assert.equal(h.el('consent').open,false);assert.equal(m.writes,0)
});
test('exact extracted async file handler refuses own raw change, held/restored graphics and departure before consent',async()=>{
 for(const scenario of ['own','held','restore','depart','cancel']){
  const m=mock();m.x.init();m.grant();const h=importAppHarness(m),a=h.defer(c.exportBytes(raw(e('clearance-inspect')))),p=h.select(a.file);
  if(scenario==='own')assert(m.x.dispatch(e('clearance-cycle')));else if(scenario==='held')m.x.lost();else if(scenario==='restore'){m.x.lost();assert(m.x.restored())}else if(scenario==='depart')h.f.leave();else h.f.invalidateImport();
  const n=m.reads,w=m.writes;a.resolve();await p;assert.equal(m.reads,n,scenario);assert.equal(m.writes,w,scenario);assert.equal(h.el('consent').open,false,scenario);assert.equal(h.f.state().proposal,null,scenario)
 }
});
test('exact extracted current corrupt file read requires explicit consent and preserves exact previous raw',async()=>{
 const bad='broken\u0000\ud800';const m=mock(bad);m.x.init();m.grant();const h=importAppHarness(m),a=h.defer(c.exportBytes(null)),p=h.select(a.file);a.resolve();await p;
 assert.equal(m.stored,bad);assert.equal(m.writes,0);assert.equal(decodeUnits(m.x.forensic()),bad);assert(h.el('consent').open);h.event('affirm','click');assert.equal(m.writes,1);assert.equal(m.x.snapshot().sequence,0);
});

test('exact extracted trusted chooser activation supersedes earlier pending read before a later cancel, without IO',async()=>{
 const m=mock();m.x.init();m.grant();const h=importAppHarness(m),a=h.defer(c.exportBytes(raw(e('clearance-cycle')))),pa=h.select(a.file);
 const prior=h.f.state(),n=m.reads,w=m.writes;
 h.event('import','click',{isTrusted:false});h.event('import','click',{target:h.el('new')});h.event('import','click',{currentTarget:h.el('new')});
 assert.equal(h.f.state().pendingRead,prior.pendingRead);assert.equal(h.f.state().importGeneration,prior.importGeneration);
 h.event('import','click',{detail:0});assert.equal(h.f.state().pendingRead,null);assert(h.f.state().importGeneration>prior.importGeneration);
 a.resolve();await pa;assert.equal(m.reads,n);assert.equal(m.writes,w);assert.equal(h.el('consent').open,false);assert.equal(h.f.state().proposal,null);
 h.event('import','cancel');h.event('affirm','click');assert.equal(m.reads,n);assert.equal(m.writes,w);assert.equal(h.el('consent').open,false);assert.equal(h.f.state().proposal,null);
 const b=h.defer(c.exportBytes(raw(e('clearance-inspect'))));h.event('import','click');const pb=h.select(b.file);b.resolve();await pb;assert(h.el('consent').open);assert.equal(h.f.state().proposal.next,raw(e('clearance-inspect')));h.event('affirm','click');assert.equal(m.stored,raw(e('clearance-inspect')));assert.equal(m.writes,w+1);
});
test('exact trusted chooser cancel retires an obsolete proposal; rejected native identity does not alter it',async()=>{
 const m=mock();m.x.init();m.grant();const h=importAppHarness(m),a=h.defer(c.exportBytes(raw(e('clearance-cycle')))),pa=h.select(a.file);a.resolve();await pa;
 assert(h.el('consent').open);const p=h.f.state().proposal,g=h.f.state().importGeneration,n=m.reads,w=m.writes;
 h.event('import','cancel',{isTrusted:false});h.event('import','cancel',{target:h.el('new')});h.event('import','cancel',{currentTarget:h.el('new')});
 assert.equal(h.f.state().proposal,p);assert.equal(h.f.state().importGeneration,g);assert(h.el('consent').open);
 h.event('import','cancel');assert.equal(h.f.state().proposal,null);assert.equal(h.el('consent').open,false);h.event('affirm','click');assert.equal(m.reads,n);assert.equal(m.writes,w);assert.equal(m.x.confirmReplacement(p),false);assert.equal(m.writes,w);
});
test('current model manifest binds exact original pins, documentary mode and authored synthetic scope',()=>{
 const manifest=JSON.parse(read(new URL('../public/equipment-prototypes/06-04/current/model-manifest.json',import.meta.url),'utf8'));
 assert.equal(manifest.schema,'bts.06-04.current-source.v1');assert.equal(manifest.equipment,'06-04');
 for(const p of manifest.originalPins){if(p.path==='src/pages/simulations/equipment/06-04/simulator.astro')continue;const b=read(new URL('../'+p.path,import.meta.url));assert.equal(b.length,p.bytes);assert.equal(sha(b),p.sha256);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),p.git)}
 for(const key of ['direct','history'])for(const n of ['bytes','sha256','nodes','meshes','draws','triangles'])assert.equal(manifest.assets[key][n],ASSETS[key][n]);assert.deepEqual(manifest.assets.history.actions,[]);assert.deepEqual(manifest.assets.history.embeddedOriginalPNG,TEXTURE);assert.deepEqual(manifest.synthetic.dimensionsUm,FIXTURE.dimensionsUm);assert.deepEqual(manifest.synthetic.nominalMaximumEnvelopeUm,ENVELOPE);assert.equal(manifest.scope.sourceOnly,true);
 for(const k of ['physicalOperation','manufacturing','printability','materialBehavior','opticalExposure','calibration','implantSafety','biocompatible','headsetTest','formalEngineeringAcceptance'])assert.equal(manifest.scope[k],false);
});
test('standalone entry contains unique controls and links, retained route stays independent',()=>{
 const html=read(new URL('../public/equipment-prototypes/06-04/current/index.html',import.meta.url),'utf8'),s=appSource(),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length);
 for(const x of s.matchAll(/(?:\$|txt)\('([^']+)'/g))assert(ids.includes(x[1]),'missing '+x[1]);
 for(const n of ['clearance-select','clearance-cycle','clearance-inspect','clearance-reset','slice-orientation','slice-spacing','slice-placement','slice-elevation','slice-support','slice-index','slice-next','slice-inspect','slice-reset','download','clearance-report','slice-report','csv','png','import','new','forensic','consent','cancel','affirm'])assert(ids.includes(n));
 for(const k of ['direct','history','build','coupon'])assert(html.includes('data-asset="'+k+'"'));
 for(const n of ['/scripts/theme.js','/styles/theme.css','/styles/technical-publication.css','/styles/viewer-theme.css','/scripts/viewer-theme.js','./station.css','./app.mjs'])assert(html.includes(n));
 assert(!/<script[^>]+src="https?:/.test(html));
 const route=read(new URL('../src/pages/simulations/equipment/06-04/simulator.astro',import.meta.url),'utf8');assert(route.includes('/equipment-prototypes/06-04/current/'));assert(route.includes('../../../../lib/equipment/06-04/browser.mjs'));assert(route.includes('First-pass display')||route.includes('retained first-pass display'));
});

// A captured descendant blur is not a Window focus loss; the focused fixed-view
// button can blur between a valid source pointerdown and pointerup.
test('actual pinned r182 modeled descendant blur preserves source tap and armed Control; only trusted Window blur retires',()=>{
 for(const [target,trusted,selected] of [['other',true,1],['win',true,0],['other',false,1],['win',false,1],['none',true,1]]){
  const h=formHarness();h.emit('keydown',h.doc,{key:'Control'});assert.equal(h.orbit._controlActive,true);assert.equal(h.doc.count('keyup'),1);
  h.mouseDown();const before=h.frame();if(target!=='none')h.emit('blur',h[target],{isTrusted:trusted});
  const trueWindow=target==='win'&&trusted;assert.equal(h.orbit._controlActive,!trueWindow);assert.equal(h.doc.count('keyup'),trueWindow?0:1);assert.deepEqual(h.frame(),before);
  h.up();assert.equal(h.selected,selected);assert.equal(h.orbit._pointers.length,0);assert.equal(h.captured.size,0);assert.equal(h.record===null,selected===0);if(selected)assert.equal(c.parseRaw(h.record).state.clearance.mode,'tangent');
  h.binding.dispose();assert.equal(h.doc.count('keyup'),0);
 }
});

test('exact source retired custody publishes held authority synchronously during native-shaped second graphics loss',()=>{
 const src=appSource(),body=sourceBlock(src,'function retireSurface(why){','function viewButtons()')+sourceBlock(src,'function syncAuthority(){','function labelProjection()');
 const nodes=new Map(),el=id=>{if(!nodes.has(id))nodes.set(id,{dataset:{},textContent:''});return nodes.get(id)};
 let stored=raw(e('clearance-select','tangent')),reads=0,writes=0,releases=0,loss=false,holds=[],queued=[],phase=()=>el('custody').dataset.phase,authority=()=>el('authority').textContent;
 el('custody').dataset.phase='ready';el('authority').textContent='Exclusive virtual writer lease';
 const area={},txt=(id,v)=>el(id).textContent=v;
 let controller;
 const f=new Function('$','txt','hold','queueMicrotask','gl','getCustody','let custody=null;const attach=()=>custody=getCustody();'+body+'\nreturn{retireSurface,syncAuthority,attach}') (el,txt,why=>holds.push(why),fn=>queued.push(fn),{isContextLost:()=>loss},()=>controller);
 controller=createCustody(c,{read:()=>{reads++;return stored},write:v=>{writes++;stored=v}},f.retireSurface);f.attach();assert(controller.init());assert(controller.grantWriter(()=>releases++));
 // First lost interval/restoration then second loss and foreign raw.
 loss=true;assert(controller.lost());loss=false;assert(controller.restored());loss=true;assert(controller.lost());const n=reads,prior=stored;
 assert.equal(phase(),'ready');assert.equal(authority(),'Exclusive virtual writer lease');assert.equal(releases,0);
 stored=raw(e('clearance-select','offset'));assert.notEqual(stored,prior);
 controller.notifyStorage({isTrusted:true,storageArea:area,key:KEY},area);
 assert.equal(phase(),'held');assert.equal(authority(),'held');assert.equal(releases,1);assert.equal(holds.length,1);assert.equal(queued.length,1);assert.equal(reads,n);assert.equal(writes,0);
 f.syncAuthority();queued.shift()();assert.equal(phase(),'held');assert.equal(authority(),'held');assert.equal(reads,n);assert.equal(writes,0);assert.equal(releases,1);
 loss=false;assert.equal(controller.restored(),false);assert.equal(controller.status().phase,'held');assert.equal(controller.status().writer,false);assert.equal(reads,n);
 assert(src.includes('},retireSurface);'));
});
