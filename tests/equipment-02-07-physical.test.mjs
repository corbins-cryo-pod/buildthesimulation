import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {assets,resolveNodes,documentaryOwners,directParts,installedParts,enhancedParts,frontmost,visibleAnchor,viewPlan} from '../src/lib/equipment/02-07/documentary.mjs';
import {NOMINAL,DRY,KEYS,createEnhancedModel,transferPath} from '../src/lib/equipment/02-07/enhanced-model.mjs';
import {continuousTransfer,sampledPath,actualOldTransferCollision} from '../src/lib/equipment/02-07/clearance.mjs';
globalThis.self=globalThis;globalThis.ProgressEvent=class ProgressEvent extends Event{constructor(t,v){super(t);Object.assign(this,v)}};
const directRaw=readFileSync('public/equipment/02-07/laurell.glb'),historyGz=readFileSync('public/simulations/crystal-palace/working-models/02-07.glb.gz'),historyRaw=gunzipSync(historyGz);
const parse=b=>new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const sha=b=>createHash('sha256').update(b).digest('hex'),near=(a,b,e=1e-6)=>Math.abs(a-b)<=e;
let direct=await parse(directRaw),history=await parse(historyRaw),dn=resolveNodes(direct,'direct'),hn=resolveNodes(history,'history'),wafer=dn.get(42),originalParent=wafer.parent,oldTRS=[wafer.position.toArray(),wafer.quaternion.toArray(),wafer.scale.toArray()],oldVisibility=[];wafer.traverse(o=>oldVisibility.push([o,o.visible]));
const directOwn=documentaryOwners(dn,'direct'),historyOwn=documentaryOwners(hn,'history'),model=createEnhancedModel(wafer);model.attachWafer();
const named=n=>{const o=model.scene.getObjectByName(n);assert(o,n);return o};
const box=o=>{model.scene.updateMatrixWorld(true);return new T.Box3().setFromObject(o)};
test('Exact original source byte/model/ownership custody',()=>{
 assert.equal(directRaw.length,assets.direct.bytes);assert.equal(sha(directRaw),assets.direct.sha256);assert.equal(historyGz.length,assets.history.bytes);assert.equal(sha(historyGz),assets.history.sha256);assert.equal(historyRaw.length,assets.history.rawBytes);assert.equal(sha(historyRaw),assets.history.rawSHA);
 assert.equal(dn.size,81);assert.equal(hn.size,97);assert.equal(directOwn.owners.size,73);assert.equal(historyOwn.owners.size,97);assert.equal(directOwn.glazing.size,2);assert.equal(historyOwn.glazing.size,2);
 assert.deepEqual(new Set(directParts.map(p=>p.id)),directOwn.ids);assert.deepEqual(new Set(installedParts.map(p=>p.id)),historyOwn.ids);assert.equal(directParts.some(p=>p.id==='key-rev'),false);assert.equal(installedParts.some(p=>p.id==='wafer'),false);
 assert.equal(wafer.parent,model.scene);assert.equal(model.wafer,wafer);assert.equal(wafer.getObjectByName('resist_film_visual').visible,false);assert.equal(originalParent.children.includes(wafer),false);
 model.restoreWafer();assert.equal(wafer.parent,originalParent);assert.deepEqual([wafer.position.toArray(),wafer.quaternion.toArray(),wafer.scale.toArray()],oldTRS);for(const[o,v]of oldVisibility)assert.equal(o.visible,v);model.attachWafer();
});
test('All authored meshes have current ordinary source owner; exactly one original wafer',()=>{
 const rows=[];model.scene.traverse(o=>{if(o.isMesh)rows.push(o)});assert.equal(rows.length,model.owners.size);assert(rows.every(o=>model.owners.has(o)));assert.deepEqual(new Set(model.owners.values()),new Set(enhancedParts.map(p=>p.id)));
 assert.equal(rows.filter(o=>o.name==='silicon_150mm').length,1);assert(model.glazing.has(named('Clear ECTFE-style cover with actual 19mm central bore')));assert(model.glazing.has(named('Hollow transparent collector vessel')));
 assert.equal(model.keyGroups.size,18);assert.equal(KEYS.length,18);assert.equal(model.keyGroups.get('key-rev').name,'Physical key Reverse');
 for(const k of KEYS){const g=model.keyGroups.get('key-'+k[0]);assert(g);const m=g.getObjectByName('Key legend '+k[0]);assert.equal(m.material.userData.documentaryLabel.font,'normal 700 Twentieth Century');assert.deepEqual(m.material.userData.documentaryLabel.lines,k.slice(6));assert(near(m.geometry.parameters.width/m.geometry.parameters.height,m.material.userData.documentaryLabel.width_mm/m.material.userData.documentaryLabel.height_mm))}
});
test('Both curved front text surfaces own the entire visible source plane with the latch closed and released',()=>{
 for(const latchOpen of [0,1]){model.apply({latchOpen});for(const [name,theta,width,y,height]of [['Model text',0,120,282,10],['Front nominal warning',.43,26,219,18]]){
  const owner=named(name);assert.equal(model.owners.get(owner),'identification');const meta=owner.material.userData.documentaryLabel;assert.equal(meta.width_mm,width);assert.equal(meta.height_mm,height);
  for(const u of [-.42,-.21,0,.21,.42])for(const v of [-.35,0,.35]){const a=theta+u*width/127.08,d=new T.Vector3(Math.sin(a),0,Math.cos(a)),o=d.clone().multiplyScalar(.20);o.y=(y+v*height)/1000;const ray=new T.Raycaster(o,d.clone().negate()),h=frontmost(ray.intersectObject(model.scene,true),model,'identification');assert.equal(h?.object,owner,JSON.stringify({name,latchOpen,u,v,actual:h?.object.name}));assert(Math.abs(Math.hypot(h.point.x,h.point.z)-.12708)<.0001)}
 }}
});
test('Exact physical key relief has only the current owner and returns without model replacement',()=>{
 model.apply();const before=new Map([...model.keyGroups].map(([id,g])=>[id,g.position.clone()]));
 for(const id of model.keyGroups.keys()){model.apply({pressed:id});for(const[k,g]of model.keyGroups){assert.equal(g.position.x,before.get(k).x);assert.equal(g.position.y,before.get(k).y);assert(near(g.position.z,before.get(k).z-(id===k?.8:0)))}assert.equal(model.wafer,wafer)}
 model.apply();for(const[id,g]of model.keyGroups)assert.deepEqual(g.position.toArray(),before.get(id).toArray());assert.throws(()=>model.apply({pressed:'unknown'}));assert.throws(()=>model.apply({lidOpen:1,latchOpen:0}));
});
test('Nominal closed body geometry, open height, actual aperture and annular bore',()=>{
 model.apply();const body=box(named('Continuous molded polymer base'));assert(near(body.max.x-body.min.x,NOMINAL.diameter_mm/1000));const lid=box(model.lid);assert(Math.abs(lid.max.y-NOMINAL.closedHeight_mm/1000)<.002);
 const w=named('Clear ECTFE-style cover with actual 19mm central bore'),p=w.geometry.attributes.position;let min=Infinity,max=0;for(let i=0;i<p.count;i++){const d=Math.hypot(p.getX(i),p.getZ(i));min=Math.min(min,d);max=Math.max(max,d)}
 assert(near(min,9.5,1e-4));assert(max>116&&max<117);const ray=new T.Raycaster(new T.Vector3(0,.6,0),new T.Vector3(0,-1,0));assert.equal(ray.intersectObject(w).length,0);
 model.apply({lidOpen:1,latchOpen:1});const open=box(model.lid);assert(Math.abs(open.max.y-NOMINAL.referenceOpenHeight_mm/1000)<.006);
 // The actual bore in every moving/fixed sleeve is larger than the pin
 // radius; source geometry is annular, not a solid coincident cylinder.
 for(const [name,r]of [['Moving annular hinge sleeve 0',5],['Fixed annular bearing cheek -60',5],['Moving annular lever sleeve -19',3.3],['Fixed annular latch bearing -24',3.3]]){const q=named(name).geometry.attributes.position;let mn=Infinity;for(let i=0;i<q.count;i++)mn=Math.min(mn,Math.hypot(q.getX(i),q.getZ(i)));assert(mn>r&&mn-r<.1,name)}
 const el=named('Hollow 38 mm OD curved rear elbow'),ep=el.geometry.attributes.position;assert(ep.count>5000);assert.equal(el.geometry.index.count%3,0);assert(near(box(el).max.y, .211, .003));
});
test('Photo-informed low controller wedge has actual bench support, joined fascia and all eighteen true source key views',()=>{
 model.apply();const hull=named('Molded supported low-profile controller wedge'),b=box(hull),panel=named('Independent tilted 650-style controller');
 assert(Math.abs(b.min.y)<.00001);assert(b.max.y>.145&&b.max.y<.16);assert(Math.abs(b.max.x-b.min.x-NOMINAL.controllerWidth_mm/1000)<.00001);assert(b.max.z-b.min.z>.15);assert(b.min.x>.127);
 const normal=new T.Vector3(0,0,1).transformDirection(panel.matrixWorld);assert(normal.y>.77&&normal.y<.80);assert(normal.z>.61&&normal.z<.64);
 // Three separate actual local face-contact rays into the filled source
 // wedge along the outward panel normal, at low/middle/high fascia.
 for(const y of [-90,0,90]){const origin=panel.localToWorld(new T.Vector3(0,y,12));const r=new T.Raycaster(origin,normal.clone().negate());const h=r.intersectObject(hull)[0];assert(h,'Missing filled wedge face at '+y);const local=panel.worldToLocal(h.point.clone());assert(local.z>2.8&&local.z<3.2,JSON.stringify({y,local:local.toArray()}))}
 const aspect=1.5,p=viewPlan('enhanced','controller',aspect),c=new T.PerspectiveCamera(p.fov,aspect,.003,8);c.position.fromArray(p.position);c.lookAt(...p.target);c.updateMatrixWorld(true);
 for(const k of KEYS){const id='key-'+k[0],a=visibleAnchor(model,id,c);assert(a,id);const ndc=a.clone().project(c),r=new T.Raycaster();r.setFromCamera(ndc,c);assert.equal(model.owners.get(frontmost(r.intersectObject(model.scene,true),model,id).object),id)}
});
test('One exact original wafer, actual continuous swept triangle source path, both supports',()=>{
 for(const [offset,d]of [[[0,0],150],[[2,2],150],[[2,-2],150],[[-2,2],150],[[-2,-2],150],[[0,0],50]]){const q=continuousTransfer(model,offset,d);assert(q.clear,JSON.stringify(q));assert(q.segments.every(s=>s.clearance===null||s.clearance>0),JSON.stringify(q));assert(Math.abs(q.support.stageGap)<2e-5&&Math.abs(q.support.seatGap)<2e-5);assert(q.support.ringCovered>0)}
 const q=actualOldTransferCollision(model);assert(q.clearance<0,JSON.stringify(q));
 for(let k=0;k<=100;k++){const t=k/100,a=transferPath(DRY.stage,DRY.seat,t),b=transferPath(DRY.seat,DRY.stage,1-t);assert(a.every((v,i)=>near(v,b[i],1e-8)));if(t>=1/3&&t<=2/3)assert.equal(a[1],DRY.liftY)}
 assert.deepEqual(transferPath(DRY.stage,DRY.seat,0),DRY.stage);assert.deepEqual(transferPath(DRY.stage,DRY.seat,1),DRY.seat);assert.equal(model.wafer,wafer);
});
const EPS=2e-5,vs=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function triangleRows(o){
 const g=o.geometry,p=g.attributes.position,index=g.index,n=index?index.count:p.count,rows=[],m=o.matrixWorld;
 const v=(i)=>new T.Vector3().fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(m).multiplyScalar(1000).toArray();
 for(let i=0;i+2<n;i+=3){const tri=[v(i),v(i+1),v(i+2)],bounds=[0,1,2].map(k=>[Math.min(...tri.map(x=>x[k])),Math.max(...tri.map(x=>x[k]))]);rows.push({tri,bounds,name:o.name})}return rows
}
function intersect(a,b){
 const A=a.tri,B=b.tri,ea=[vs(A[1],A[0]),vs(A[2],A[1]),vs(A[0],A[2])],eb=[vs(B[1],B[0]),vs(B[2],B[1]),vs(B[0],B[2])],na=cross(ea[0],ea[1]),nb=cross(eb[0],eb[1]);
 if(Math.hypot(...na)<EPS||Math.hypot(...nb)<EPS)return false;
 const axes=[na,nb,...ea.flatMap(x=>eb.map(y=>cross(x,y))),...ea.map(e=>cross(na,e)),...eb.map(e=>cross(nb,e))];
 for(const axis of axes){const l=Math.hypot(...axis);if(l<EPS)continue;const p=A.map(v=>dot(v,axis)),q=B.map(v=>dot(v,axis));if(Math.min(...q)-Math.max(...p)>EPS*l||Math.min(...p)-Math.max(...q)>EPS*l)return false}
 return true
}
function grid(rows){
 const G=new Map(),cell=8;function keys(b){const out=[];for(let a=Math.floor((b[0][0]-EPS)/cell);a<=Math.floor((b[0][1]+EPS)/cell);a++)for(let c=Math.floor((b[1][0]-EPS)/cell);c<=Math.floor((b[1][1]+EPS)/cell);c++)for(let d=Math.floor((b[2][0]-EPS)/cell);d<=Math.floor((b[2][1]+EPS)/cell);d++)out.push(a+','+c+','+d);return out}
 for(const row of rows)for(const k of keys(row.bounds)){if(!G.has(k))G.set(k,[]);G.get(k).push(row)}
 return b=>new Set(keys(b).flatMap(k=>G.get(k)||[]))
}
const descendants=g=>{const a=[];g.traverse(o=>{if(o.isMesh)a.push(o)});return a};
const meshes=()=>[...model.owners.keys()].filter(o=>model.scene.getObjectById(o.id)&&model.owners.get(o)!=='wafer');
function sweep(kind){
 const isLid=kind==='lid',moving=descendants(isLid?model.lid:model.latch).filter(o=>!o.name.includes('annular')&&!o.name.includes('attachment bridge'));
 model.apply({lidOpen:0,latchOpen:isLid?1:0});const movingSet=new Set(descendants(isLid?model.lid:model.latch));
 const fixed=meshes().filter(o=>!movingSet.has(o)&&['cabinet','bowl','lid','gutter','latch','hinge'].includes(model.owners.get(o))&&!o.name.includes('hinge pin')&&!o.name.includes('annular')&&!o.name.includes('Lever hinge pin'));
 model.scene.updateMatrixWorld(true);const lookup=grid(fixed.flatMap(triangleRows));let compared=0,touch=0;const violations=[];
 const count=isLid?75:30;
 for(let i=0;i<=count;i++){
  const t=i/count;model.apply({lidOpen:isLid?t:0,latchOpen:isLid?1:t});
  for(const a of moving.flatMap(triangleRows))for(const b of lookup(a.bounds)){
   if(a.bounds.some((x,k)=>x[1]<b.bounds[k][0]-EPS||x[0]>b.bounds[k][1]+EPS))continue;compared++;if(!intersect(a,b))continue;
   if(!isLid&&i===0&&a.name==='Inner molded lever catch'&&b.name==='Lid retaining tab'&&near(Math.max(a.bounds[1][0],b.bounds[1][0]),245,EPS)&&near(Math.min(a.bounds[1][1],b.bounds[1][1]),245,EPS)){touch++;continue}
   const key=[a.name,b.name,i];if(!violations.some(q=>JSON.stringify(q)===JSON.stringify(key)))violations.push(key);
  }
 }
 return {compared,touch,steps:count+1,violations}
}
test('Actual fixed shell and moving lid/latch triangle samples (not a measured continuous hinge qualification)',()=>{
 const lid=sweep('lid'),latch=sweep('latch');console.log('DRY_MECHANICS',JSON.stringify({lid,latch}));assert.deepEqual(lid.violations,[]);assert.deepEqual(latch.violations,[]);assert(latch.touch>0);assert(lid.compared>0&&latch.compared>0)
});
test('Correctly anchored current native-style source view plans and passive original modes',()=>{
 model.apply({lidOpen:1,latchOpen:1});
 const sources={enhanced:model,direct:{scene:direct.scene,...directOwn},history:{scene:history.scene,...historyOwn}};
 for(const [a,part,v]of [['enhanced','cabinet','front'],['enhanced','chuck','chuck'],['enhanced','key-rev','controller'],['history','cabinet','front']])for(const aspect of [.75,1.5,2.0]){
  const p=viewPlan(a,v,aspect),c=new T.PerspectiveCamera(p.fov,aspect,.003,8);c.position.fromArray(p.position);c.lookAt(...p.target);c.updateMatrixWorld(true);const q=visibleAnchor(sources[a],part,c);assert(q,JSON.stringify({a,part,v,aspect}));const ndc=q.clone().project(c),ray=new T.Raycaster();ray.setFromCamera(ndc,c);const h=frontmost(ray.intersectObject(sources[a].scene,true),sources[a],part);assert.equal(sources[a].owners.get(h.object),part)
 }
 assert.equal(viewPlan('history','rack',1),null);assert.equal(viewPlan('enhanced','whole',0),null)
});
test('Original numeric solver and source data unchanged, dry client never writes or executes process',()=>{
 const solver=readFileSync('public/equipment/02-07/solver.mjs');assert.equal(sha(solver),'920eed84f7de48e9525553df971e85369d13b17d2611738ce0f6bb5fa6bb36b7');const s=readFileSync('src/lib/equipment/02-07/review-client.mjs','utf8'),page=readFileSync('src/pages/simulations/equipment/02-07/review.astro','utf8');
 assert(!/localStorage|sessionStorage|solver\.mjs|setItem\(|\.simulate\(/.test(s));assert(s.includes('!r||r.getContext().isContextLost()'));assert(s.includes('e.isTrusted')&&s.includes('cancelAnimationFrame'));assert(s.includes('enhanced.restoreWafer()'));assert(s.includes('bytes=await exact')&&s.includes('spec.rawSHA,spec.rawBytes'));assert(page.includes('data-bts-preserve-backdrop="true"')&&page.includes('Original numerical laboratory'))
});

test('Exact terminal dry transfer custody admits repeated round trips after the true stage endpoint',()=>{
 const raw=readFileSync('src/lib/equipment/02-07/review-client.mjs','utf8'),i=raw.indexOf('const samePoint='),j=raw.indexOf('function hideLabel()',i),samePoint=new Function(raw.slice(i,j)+'return samePoint')();
 let pos=DRY.stage.slice();const id=wafer.uuid;model.attachWafer();
 for(let repeat=0;repeat<12;repeat++)for(const [from,to]of [[DRY.stage,DRY.seat],[DRY.seat,DRY.stage]]){
  assert(samePoint(pos,from),'terminal prior source body admits the next native dry transfer');
  assert.deepEqual(transferPath(from,to,0),from);assert.notEqual(transferPath(from,to,0),from);assert.notEqual(transferPath(from,to,1),to);
  for(let t=0;t<=100;t++){pos=transferPath(from,to,t/100);model.apply({lidOpen:1,latchOpen:1,waferPosition:pos});assert.equal(model.wafer.uuid,id);assert.equal(model.wafer.parent,model.scene)}
  assert.deepEqual(pos,to);assert.deepEqual(model.wafer.position.toArray(),to);assert(samePoint(pos,to));
 }
 assert.throws(()=>transferPath(DRY.stage,DRY.seat,-.01));assert.throws(()=>transferPath(DRY.stage,DRY.seat,1.01));assert.throws(()=>transferPath([NaN,0,0],DRY.seat,0));assert.throws(()=>transferPath(DRY.stage,[NaN,0,0],1));model.apply();
});
test('Actual asset commit lexical source publishes the target owner before any synchronous OrbitControls draw',async()=>{
 // Run the actual source transition/population functions with real source
 // model objects, real viewPlan, and a native-shaped synchronous change hook.
 const s=readFileSync('src/lib/equipment/02-07/review-client.mjs','utf8'),slice=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
 const code=slice(' const partsFor=',' const viewsFor=')+slice(' function partLabel(',' function previewControls(')+slice(' async function setAsset(',' try{\n  const faces=');
 const world=new T.Group();model.attachWafer();world.add(model.scene);
 const records={enhanced:model,direct:{scene:direct.scene,...directOwn},history:{scene:history.scene,...historyOwn}};
 const dom=new Map();const $=id=>{if(!dom.has(id))dom.set(id,{value:'',textContent:'',options:[],replaceChildren(...a){this.options=a}});return dom.get(id)};
 const doc={hidden:false,createElement:()=>({value:'',textContent:''})};
 const can={getBoundingClientRect:()=>({width:640,height:460})},camera=new T.PerspectiveCamera(35,640/460,.003,8);
 const status=$('asset');const rows=[];
 const fn=new Function('document','$','world','enhanced','records','enhancedParts','directParts','installedParts','viewPlan','DRY','can','camera','status','rows','T',code+`
 let departed=false,disposed=false,loading=false,flight=null,transfer=null,generation=0,serial=0,revision=0,framedView=null,asset='enhanced',view='whole',chosen='key-rev',active=enhanced.scene,record=enhanced,pose={lidOpen:0,latchOpen:0,waferPosition:DRY.stage.slice(),pressed:null},custody='stage';
 const label={textContent:'Reverse physical key (inert relief)'},cameraInput={retire(){}},nativeLost=()=>false,currentFrame=()=>true,clearFrame=()=>{},previewControls=()=>{},sourceStatus=()=>asset,ensure=async name=>records[name],goView=()=>{};
 function render(){rows.push({asset,chosen,selected:$('part').value,options:$('part').options.map(o=>o.value),current:record.scene===active&&world.children.length===1&&world.children[0]===active,label:label.textContent,partInfo:$('part-info').textContent});return true}
 const controls={target:new T.Vector3(),update(){render()}};
 $('part').replaceChildren(...enhancedParts.map(p=>({value:p.id,textContent:p.label})));$('part').value=chosen;
 return {setAsset,state:()=>({asset,chosen})}
 `)(doc,$,world,model,records,enhancedParts,directParts,installedParts,viewPlan,DRY,can,camera,status,rows,T);
 try{for(const target of ['direct','history','enhanced']){const n=rows.length;await fn.setAsset(target);const expected=({enhanced:enhancedParts,direct:directParts,history:installedParts})[target];assert(rows.length>n,'actual first source render exists');for(const r of rows.slice(n)){assert.equal(r.asset,target);assert(r.current);assert.equal(r.chosen,expected[0].id);assert.equal(r.selected,r.chosen);assert.deepEqual(r.options,expected.map(p=>p.id));assert.equal(r.label,expected[0].label);assert(r.partInfo.startsWith(r.label+' · '))}assert.deepEqual(fn.state(),{asset:target,chosen:expected[0].id});if(target==='enhanced')assert.equal(wafer.parent,model.scene);else assert.equal(wafer.parent,originalParent)}}finally{world.remove(model.scene,direct.scene,history.scene);model.attachWafer();model.apply()}
});
