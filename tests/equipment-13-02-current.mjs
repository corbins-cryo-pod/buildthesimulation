import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {initial,reduce,receipt,restore,importFixture,importSessionWithAuthority,nextSerialAction,inventory,projection,section,fit,FIXTURE,voxel} from '../public/equipment-prototypes/13-02/current/state.mjs';
import {surface} from '../public/equipment-prototypes/13-02/current/geometry.mjs';
import {layoutStageCallouts,screenPlaneSize,intersects} from '../public/equipment-prototypes/13-02/current/callouts.mjs';
const go=(s,...actions)=>actions.reduce((x,type)=>{const r=reduce(x,typeof type==='string'?{type}:type);assert.equal(r.ok,true,r.reason);return r.state},s);
const loaded=()=>go(initial(),'open','load','close');
const cut={type:'cut',x0:10,x1:50,y0:0,y1:10,z0:10,z1:30};
test('original authored asset exact embedded source and topology',()=>{
 const root='public/equipment-prototypes/13-02/';const archive=fs.readFileSync(root+'index.html','utf8'),asset=fs.readFileSync(root+'current/instrument.glb');
 assert.deepEqual(asset,Buffer.from(archive.match(/__CB_GLB__="([^"]+)"/)[1],'base64'));assert.equal(crypto.createHash('sha256').update(asset).digest('hex'),'00b801d84207ece72c56747549504d29ce8f20670f3bd8ffeea8363445ddfd08');
 const j=JSON.parse(asset.subarray(20,20+asset.readUInt32LE(12)));assert.equal(j.nodes.length,205);assert.equal(j.meshes.length,198);
});
test('legacy orthographic numerical independent landmarks and crop',()=>{
 let s=go(loaded(),'capture',{type:'pose',yaw:90,tilt:60},'capture');
 const m=s.captures[1].markers;assert.ok(Math.abs(m[1].uMm)<1e-10);assert.ok(Math.abs(m[1].vMm-2)<1e-10);assert.equal(m[1].clipped,true);assert.ok(Math.abs(m[2].vMm+Math.sqrt(3)/2)<1e-10);
 s=go(s,{type:'crop',halfHeight:5,halfWidth:5},'capture');assert.equal(s.captures[2].markers[1].clipped,false);
});
test('access, pose and virtual chamber refuse invalid actions without mutating',()=>{
 for(const a of [{type:'load'},{type:'pump'},cut,{type:'pose',yaw:1,tilt:80}]){const s=initial(),r=reduce(s,a);assert.equal(r.ok,false);assert.equal(r.state,s)}
 let s=go(loaded(),{type:'pose',yaw:90,tilt:60});assert.equal(reduce(s,{type:'open'}).ok,false);assert.equal(reduce(s,cut).ok,false);
 s=go(s,'pump','home');assert.equal(reduce(s,{type:'open'}).ok,false);
});
test('exact rectangular material subtraction conserves volume and preserves physical specimen identity',()=>{
 const s=go(loaded(),'pump');const first=go(s,cut);
 assert.equal(first.fixture.id,s.fixture.id);assert.equal(first.revision,s.revision+1);
 assert.equal(inventory(first.cuts)[0]-inventory(s.cuts)[0],8000);assert.equal(receipt(first).counts.reduce((a,b)=>a+b),72000);
 assert.equal(reduce(first,cut).ok,false);assert.equal(reduce(first,cut).state,first);assert.equal(s.cuts.length,0);
 const second=go(first,{...cut,y0:10,y1:12});assert.equal(second.revision,2);assert.equal(inventory(second.cuts)[0]-inventory(first.cuts)[0],1600);
 assert.equal(voxel(12,0,20,first.cuts),0);assert.notEqual(voxel(12,10,20,first.cuts),0);
 assert.equal(section(first.cuts,9).flat().filter(x=>x===0).length-section([],9).flat().filter(x=>x===0).length,800);
});
test('surface changes, faces have consistently oriented normals',()=>{
 const a=surface([]),b=surface([cut]);assert.notDeepEqual(a,b);for(const groups of [a,b])for(const g of groups){assert.equal(g.vertices.length,g.normals.length);assert.equal(g.vertices.length%18,0);for(let i=0;i<g.vertices.length;i+=9){const v=g.vertices.slice(i,i+9),n=g.normals.slice(i,i+3);const u=v.slice(3,6).map((x,j)=>x-v[j]),w=v.slice(6,9).map((x,j)=>x-v[j]),cross=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];assert.ok(cross.reduce((t,x,j)=>t+x*n[j],0)>0)}}
});
test('replay restores modified specimen; tampering, nonfinite, out-of-range and oversize rejected',()=>{
 const s=go(loaded(),'pump',cut,'home','vent','open','recover','close');const r=receipt(s);
 assert.deepEqual(restore(JSON.parse(JSON.stringify(r))),s);assert.equal(r.operationsQualified,false);assert.equal(r.physicalCalibration,false);
 for(const patch of [{revision:5},{counts:[1,2,3]},{custody:'rack'},{materialModified:false}])assert.throws(()=>restore({...r,...patch}));
 assert.throws(()=>restore({...r,events:[...r.events,{type:'cut',x0:0,x1:1,y0:0,y1:1,z0:0,z1:1}]}));
 assert.equal(reduce(loaded(),{type:'pose',yaw:NaN,tilt:0}).ok,false);assert.equal(reduce(loaded(),{type:'pose',yaw:0,tilt:71}).ok,false);
 let over=initial({...FIXTURE,widthMm:10,lengthMm:10});assert.ok(fit(over.fixture)<0);over=go(over,'open');assert.equal(reduce(over,{type:'load'}).ok,false);
});
test('exact source instantiated in repository Three namespace: named transforms, cutaway, hit routing',async()=>{
 const T=await import('../public/vendor/three/three.module.js');
 const {loadArchivedRig,updateRig,setCutaway,nodeAction}=await import('../public/equipment-prototypes/13-02/current/rig.mjs');
 const b=fs.readFileSync('public/equipment-prototypes/13-02/current/instrument.glb');const rig=await loadArchivedRig(T,b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
 assert.equal(Object.keys(rig.named).length,205);assert.equal(rig.root.children.length,3);
 assert.equal(nodeAction(rig.named.DoorHandle,initial()).type,'open');
 const opened=go(initial(),'open','load');updateRig(rig,opened);assert.ok(Math.abs(rig.named.DrawerRoot.position.z-.34)<1e-12);assert.equal(rig.named.CouponRoot.visible,true);assert.equal(nodeAction(rig.named.LoadingSocket,opened).type,'recover');
 const posed=go(opened,'close',{type:'pose',yaw:90,tilt:60});updateRig(rig,posed);assert.equal(rig.named.DrawerRoot.position.z,0);assert.ok(Math.abs(rig.named.TiltRoot.rotation.x-Math.PI/3)<1e-12);assert.ok(Math.abs(rig.named.YawRoot.rotation.y-Math.PI/2)<1e-12);
 setCutaway(rig,true);assert.equal(rig.named.DrawerDoorBody.visible,false);assert.equal(rig.named.CutawayChamberRoot.visible,true);setCutaway(rig,false);assert.equal(rig.named.DrawerDoorBody.visible,true);
 const altered=Buffer.from(b);altered[altered.length-4]^=1;await assert.rejects(loadArchivedRig(T,altered.buffer.slice(altered.byteOffset,altered.byteOffset+altered.byteLength)),/hash/);
});

test('strict receipts reject extra fields, false qualification, modified units, malformed fixture and noncanonical actions',()=>{
 const s=go(loaded(),'pump',cut),r=receipt(s);
 for(const patch of [{physicalCalibration:true},{operationsQualified:true},{classification:'measured'},{unexpected:'approval'},{units:{...r.units,voxelPitchUm:1}}])assert.throws(()=>restore({...r,...patch}));
 assert.throws(()=>restore({...r,events:r.events.map((a,i)=>i===0?{...a,extra:true}:a)}));
 assert.throws(()=>initial({...FIXTURE,unexpected:'x'}));
 assert.equal(reduce(s,{type:'vent',voltage:100}).ok,false);
 const legacy=importFixture({schema:'bts.crossbeam-fiducial.v1',fixtureId:'legacy',sample:FIXTURE,crop:{halfWidthMm:3,halfHeightMm:4}});
 assert.equal(legacy.cropWidth,3);assert.equal(legacy.crop,4);assert.deepEqual(restore(receipt(legacy)),legacy);
 const tiny=go(initial({...FIXTURE,widthMm:.1,lengthMm:.1,markers:[{id:'center',xMm:0,yMm:0,hMm:0}]}),'open','load','close','pump');
 assert.equal(reduce(tiny,cut).ok,false);
});

test('one serial successor follows committed cut across reload and imported mounted session, never unsaved form',async()=>{
 const baseline=go(loaded(),'pump');
 assert.throws(()=>nextSerialAction(baseline),/first material subtraction/);
 let s=go(baseline,cut);s=go(s,nextSerialAction(s));assert.equal(s.revision,2);
 assert.deepEqual(s.cuts.at(-1),{x0:10,x1:50,y0:10,y1:12,z0:10,z1:30});
 const raw=JSON.stringify(receipt(s));s=restore(JSON.parse(raw));let next=nextSerialAction(s);
 assert.deepEqual(next,{type:'cut',x0:10,x1:50,y0:12,y1:14,z0:10,z1:30});
 const before=inventory(s.cuts)[0];s=go(s,next);assert.equal(s.revision,3);assert.equal(inventory(s.cuts)[0]-before,1600);
 let current=initial(),storage=null,lease=Symbol(),commits=0;
 const authority=()=>({state:current,writer:true,lease,contextAvailable:true,contextEpoch:0,raw:storage});
 assert.equal(await importSessionWithAuthority({read:async()=>raw,getAuthority:authority,confirm:()=>true,commit:n=>{current=n;storage=JSON.stringify(receipt(n));commits++;return true}}),true);
 assert.equal(commits,1);assert.deepEqual(nextSerialAction(current),next);
 const imported=go(current,nextSerialAction(current));assert.deepEqual(imported,s);
 const edge=go(baseline,{...cut,y0:37,y1:39});assert.equal(nextSerialAction(edge).y1,40);
 assert.throws(()=>nextSerialAction(go(edge,nextSerialAction(edge))),/No later/);
});
test('asynchronous import refuses stale lease, lost/restored context, mounted custody, raw bytes or same-revision state without mutation',async()=>{
 const original=initial(),raw=JSON.stringify(receipt(original)),incoming=JSON.stringify(receipt(go(loaded(),'pump',cut)));
 const changes=[
 a=>({...a,writer:false}),
 a=>({...a,lease:Symbol('reacquired')}),
 a=>({...a,contextAvailable:false}),
 a=>({...a,contextEpoch:2}),
 a=>({...a,state:loaded()}),
 a=>({...a,raw:raw+' '}),
 a=>({...a,state:go(a.state,{type:'crop',halfWidth:6,halfHeight:1.5})})
 ];
 for(const mutate of changes){
  let auth={state:original,writer:true,lease:Symbol('original'),contextAvailable:true,contextEpoch:0,raw},resolve,commits=0,confirmations=0;
  const pending=importSessionWithAuthority({read:()=>new Promise(r=>resolve=r),getAuthority:()=>auth,confirm:()=>{confirmations++;return true},commit:()=>{commits++;return true}});
  auth=mutate(auth);const externalState=auth.state,externalRaw=auth.raw;resolve(incoming);
  await assert.rejects(pending);assert.equal(commits,0);assert.equal(confirmations,0);assert.equal(auth.state,externalState);assert.equal(auth.raw,externalRaw);
 }
 let auth={state:original,writer:true,lease:Symbol(),contextAvailable:true,contextEpoch:0,raw},commits=0;
 await assert.rejects(importSessionWithAuthority({read:async()=>incoming,getAuthority:()=>auth,confirm:()=>{auth={...auth,raw:raw+' '};return true},commit:()=>{commits++;return true}}),/Station changed/);
 assert.equal(commits,0);
 assert.equal(await importSessionWithAuthority({read:async()=>incoming,getAuthority:()=>auth,confirm:()=>false,commit:()=>{commits++;return true}}),false);assert.equal(commits,0);
});

test('actual stage-node projections place bounded compact callouts outside coupon at desktop and narrow widths',async()=>{
 const T=await import('../public/vendor/three/three.module.js');
 const {loadArchivedRig,updateRig,setCutaway}=await import('../public/equipment-prototypes/13-02/current/rig.mjs');
 const b=fs.readFileSync('public/equipment-prototypes/13-02/current/instrument.glb');const rig=await loadArchivedRig(T,b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
 updateRig(rig,go(loaded(),'pump'));setCutaway(rig,true);rig.root.updateMatrixWorld(true);
 for(const [width,height] of [[740,610],[366,390]]){
  const camera=new T.PerspectiveCamera(36,width/height,.0001,30);camera.position.set(.085,1.20,.31);camera.lookAt(0,1.07,.23);camera.updateMatrixWorld(true);
  const project=world=>{const p=world.clone().project(camera);return {x:(p.x+1)*width/2,y:(1-p.y)*height/2,inFrame:Math.abs(p.x)<=1&&Math.abs(p.y)<=1&&Math.abs(p.z)<=1}};
  const anchors=[['stage','YawRoot',[.035,0,0]],['sem','SemLandmarkNose',[0,0,0]],['fib','FibLandmarkNose',[0,0,0]]].map(([id,n,offset])=>({id,...project(rig.named[n].localToWorld(new T.Vector3(...offset)))}));
  const cube=new T.Box3().setFromObject(rig.named.CouponRoot),points=[];
  for(const x of [cube.min.x,cube.max.x])for(const y of [cube.min.y,cube.max.y])for(const z of [cube.min.z,cube.max.z])points.push(project(new T.Vector3(x,y,z)));
  const protectedBounds={left:Math.min(...points.map(p=>p.x))-14,right:Math.max(...points.map(p=>p.x))+14,top:Math.min(...points.map(p=>p.y))-14,bottom:Math.max(...points.map(p=>p.y))+14};
  const placements=layoutStageCallouts({width,height,anchors,protectedBounds});assert.equal(placements.length,3);
  for(const {box,leaderEnd,id} of placements){
   assert.ok(box.right-box.left<=172&&box.bottom-box.top<=32);
   assert.ok(box.left>=10&&box.top>=10&&box.right<=width-10&&box.bottom<=height-10);
   assert.equal(intersects(box,protectedBounds,6),false);
   assert.ok(leaderEnd.x>=box.left&&leaderEnd.x<=box.right&&leaderEnd.y>=box.top&&leaderEnd.y<=box.bottom);
   assert.ok(anchors.find(a=>a.id===id).inFrame);
   for(const other of placements.filter(q=>q.id!==id))assert.equal(intersects(box,other.box,6),false);
  }
 }
});
test('callout world size projects consistently over camera distance and refuses unsafe/no-room anchors',()=>{
 for(const [width,height] of [[740,610],[366,390]])for(const depth of [.01,.025,.1,.4]){
  const aspect=width/height,fovDeg=36,pixelWidth=160,pixelHeight=32;
  const plane=screenPlaneSize({width,height,aspect,fovDeg,depth,pixelWidth,pixelHeight});
  const projectedWidth=plane.worldWidth/(2*depth*Math.tan(fovDeg*Math.PI/360)*aspect)*width;
  const projectedHeight=plane.worldHeight/(2*depth*Math.tan(fovDeg*Math.PI/360))*height;
  assert.ok(Math.abs(projectedWidth-pixelWidth)<1e-9);assert.ok(Math.abs(projectedHeight-pixelHeight)<1e-9);
 }
 const anchors=[{id:'a',x:200,y:250,inFrame:true},{id:'offscreen',x:-20,y:5,inFrame:false}];
 assert.deepEqual(layoutStageCallouts({width:90,height:390,anchors,protectedBounds:null}),[]);
 assert.deepEqual(layoutStageCallouts({width:390,height:390,anchors,protectedBounds:{left:0,right:390,top:0,bottom:390}}),[]);
 const one=layoutStageCallouts({width:390,height:390,anchors,protectedBounds:{left:150,right:250,top:150,bottom:250}});
 assert.deepEqual(one.map(a=>a.id),['a']);
 assert.throws(()=>screenPlaneSize({width:0,height:390,aspect:1,fovDeg:36,depth:.02,pixelWidth:160,pixelHeight:32}));
});
