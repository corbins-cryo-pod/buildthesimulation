import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import * as T from '../public/vendor/three/three.module.js';
import {loadRig,applyPose,transition,sceneMetrics,nodeAction,visible,VIEWS,transferRoute,transferPoint} from '../public/equipment-prototypes/02-01/current/rig.mjs';
import {fresh,step,fixture,NOMINAL} from '../public/equipment-prototypes/02-01/current/state.mjs';
import {SPEC} from '../public/equipment-prototypes/02-01/current/physical-detail.mjs';
const A=a=>a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength),read=p=>A(readFileSync(p));
const src=()=>({original:read('public/equipment/02-01/ma6-gen4.glb'),native:A(gunzipSync(readFileSync('public/simulations/crystal-palace/working-models/02-01.glb.gz'))),solver:read('public/equipment/02-01/solver.mjs')});
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const near=(a,b,e=3e-8)=>assert.ok(Math.abs(a-b)<=e,a+' != '+b);
const v=(x,y,z)=>new T.Vector3(x,y,z);
const go=(q,...events)=>{for(const t of events){const r=step(q,typeof t==='string'?{type:t}:t);assert.ok(r.accepted,r.reason);q=r.session}return q};
const allVisible=r=>{const out=[];r.root.traverse(o=>{if(o.isMesh&&visible(o,r.root))out.push(o)});return out};
const find=(r,name)=>{const a=[];r.root.traverse(o=>{if(o.isMesh&&o.name===name)a.push(o)});assert.equal(a.length,1,name);return a[0]};
const old=(r,name)=>find(r,name+'-mesh');
const meshBox=m=>{m.updateWorldMatrix(true,false);return new T.Box3().setFromObject(m)};
const verts=m=>{m.updateWorldMatrix(true,false);const p=m.geometry.attributes.position,a=[];for(let i=0;i<p.count;i++)a.push(new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld));return a};
function triangles(m){
 const a=verts(m),idx=m.geometry.index?.array,rows=[];
 for(let i=0;i<(idx?.length??a.length);i+=3){
  const q=[a[idx?idx[i]:i],a[idx?idx[i+1]:i+1],a[idx?idx[i+2]:i+2]];
  if(new T.Triangle(...q).getArea()>1e-15)rows.push(q);
 }return rows;
}
function rayHits(tris,o,d){
 const ray=new T.Ray(o,d),hits=[];
 for(const q of tris){const hit=ray.intersectTriangle(...q,false,new T.Vector3());if(hit)hits.push(hit.clone().sub(o).dot(d))}
 hits.sort((a,b)=>a-b);return hits.filter((x,i)=>!i||Math.abs(x-hits[i-1])>1e-8);
}
function section(m,xyz,axis){
 const o=v(...xyz),d=v(0,0,0);o[axis]=-2;d[axis]=1;return rayHits(triangles(m),o,d).map(t=>t-2);
}
function interval(m,xyz,axis){const q=section(m,xyz,axis);assert.ok(q.length>=2,m.name+' exact world indexed triangle section');return [q[0],q.at(-1)]}
const overlap=(a,b)=>Math.min(a[1],b[1])-Math.max(a[0],b[0]);
function support(a,b,xyz,axis,minimum=-3e-8){const A=interval(a,xyz,axis),B=interval(b,xyz,axis),n=overlap(A,B);assert.ok(n>=minimum,a.name+' / '+b.name+': '+n+' actual indexed world m '+A+' / '+B);return n}
function boxGap(a,b){return Math.hypot(...['x','y','z'].map(k=>Math.max(a.min[k]-b.max[k],b.min[k]-a.max[k],0)))}
function firstIntersection(A,B){
 if(!meshBox(A).intersectsBox(meshBox(B)))return false;
 const a=triangles(A),b=triangles(B);
 const rows=q=>q.map(v=>({v,b:new T.Box3().setFromPoints(v)}));
 for(const x of rows(a))for(const y of rows(b)){
  if(!x.b.intersectsBox(y.b))continue;
  for(const [u,w]of [[x.v,y.v],[y.v,x.v]])for(let i=0;i<3;i++){
   const e=u[(i+1)%3].clone().sub(u[i]),l=e.length();if(l<1e-12)continue;
   const h=new T.Ray(u[i],e.divideScalar(l)).intersectTriangle(...w,false,new T.Vector3());if(h&&h.distanceTo(u[i])<=l+1e-9)return true;
  }
 }return false;
}
const cached=await loadRig(T,src());
test('immutable original direct, installed bytes, solver, exact 51 inherited detail owners; enhanced separate from previous cold model',async()=>{
 const d=cached,p=await loadRig(T,src(),{physical:false});assert.equal(p.physical,null);assert.ok(d.physical);
 assert.equal(sha('public/equipment/02-01/ma6-gen4.glb'),'aa53b6a70a9b95fa8f6312faa255bfcb125ca7a9918546193cec607f4a3fc2a5');
 assert.equal(sha('public/simulations/crystal-palace/working-models/02-01.glb.gz'),'f1f02226c7edd90d9431abfae63d7c8e7ace9234194f1790495b1aa86018e1c9');
 assert.equal(sha('public/equipment/02-01/solver.mjs'),'1f2796011ba83bc6d757c6e7b54ebce2940d5f063ed06207dca9856fcc2494b8');
 assert.deepEqual(d.base,p.base);assert.deepEqual(d.mappings,p.mappings);assert.equal(d.mappings.length,51);assert.equal(new Set(d.physical.addedMeshes).size,d.physical.addedMeshes.length);
 assert.ok(d.physical.addedMeshes.length>=300&&d.physical.triangles>=100000);assert.ok(d.physical.retiredMeshes.every(n=>find(d,n).visible===false));assert.ok(d.physical.retiredMeshes.every(n=>find(p,n).visible===true));
 for(const id of ['transport_fastener_0_0','holder_finger_grip_0','lens_nose_detail_0_0'])assert.equal(d.node(id).parent.name,p.node(id).parent.name);
 const dbox=new T.Box3();for(const q of allVisible(d))if(!q.name.includes('cold-staging')&&!q.name.includes('rack'))dbox.expandByObject(q);
 near(dbox.min.x,-.5865);near(dbox.max.x,.5865);near(dbox.min.y,0);near(dbox.max.y,1.86);near(dbox.min.z,-.5);near(dbox.max.z,.54);
 // All 65 exact old source keys follow the same rigid keyboard
 // translation; they are no longer buried in the right console.
 const K=meshBox(old(d,'keyboard')),KP=meshBox(old(p,'keyboard')),tray=meshBox(find(d,'refined-operator-tray')),C=meshBox(old(d,'right_console'));
 near(K.min.x-KP.min.x,-.029);near(K.min.z-KP.min.z,.097);near(K.min.y,tray.max.y);assert.ok(K.min.z>C.max.z&&K.max.z<=tray.max.z&&K.min.x>=tray.min.x&&K.max.x<=tray.max.x);
 for(let i=0;i<5;i++)for(let j=0;j<13;j++){const n='key_'+i+'_'+j,q=meshBox(old(d,n)),z=meshBox(old(p,n));near(q.min.x-z.min.x,-.029);near(q.min.z-z.min.z,.097)}
 assert.equal(firstIntersection(old(d,'keyboard'),old(d,'right_console')),false);
 assert.equal(firstIntersection(old(d,'keyboard'),find(d,'trackball-contoured-open-housing')),false);
 assert.ok(d.physical.recoloredMeshes.includes('sloped_lamp_cover-mesh')&&d.physical.recoloredMeshes.includes('leg_LB-mesh'));assert.notEqual(old(d,'leg_LB').material.color.getHex(),old(p,'leg_LB').material.color.getHex());
 console.log('Enhanced exact actual source census',d.physical.addedMeshes.length,d.physical.triangles,d.physical.retiredMeshes.length,d.physical.movedNodes.length,d.physical.recoloredMeshes.length);
});
test('both actual perforated shelves: all 2560 true through-hole indexed cells, metal web and hole-wall ray support',()=>{
 const r=cached,{columns:C,rows:R,holeDiameter:H,pitchX:X,pitchZ:Z}=SPEC.shelf;let tested=0;
 for(const y of [285,585]){
  const m=find(r,'perforated-steel-sheet-'+y),g=m.geometry,ps=verts(m),idx=g.index.array,by=Array.from({length:C*R},()=>[]);
  assert.equal(ps.length,C*R*32);
  for(let i=0;i<idx.length;i+=3){
   const c=Math.floor(idx[i]/32);assert.equal(Math.floor(idx[i+1]/32),c);assert.equal(Math.floor(idx[i+2]/32),c);
   by[c].push([ps[idx[i]],ps[idx[i+1]],ps[idx[i+2]]]);
  }
  for(let i=0;i<C;i++)for(let j=0;j<R;j++){
   const q=by[i*R+j],x=(-1020/2+(i+.5)*X)/1000,z=(-820/2+(j+.5)*Z)/1000,top=(y+10)/1000,bottom=top-.003;
   assert.ok(q.length>=48);
   assert.deepEqual(rayHits(q,v(x,top+.01,z),v(0,-1,0)),[],'hole passes actual complete sheet thickness');
   assert.deepEqual(rayHits(q,v(x,bottom-.01,z),v(0,1,0)),[],'opposite actual through-hole ray');
   const metal=rayHits(q,v(x+.009,top+.01,z),v(0,-1,0));assert.equal(metal.length,2);near(metal[0],.01);near(metal[1],.013);
   const wall=rayHits(q,v(x,(top+bottom)/2,z),v(1,0,0));assert.equal(wall.length,i===C-1?2:1);near(wall[0],H/2000);if(i===C-1)near(wall[1],X/2000);
   tested++;
  }
  for(const side of [-1,1]){
   const rim=find(r,'shelf-cross-rim-'+y+'-'+side);const p=meshBox(m),q=meshBox(rim);near(side===1?q.min.x-p.max.x:p.min.x-q.max.x,0);
   const cleat=find(r,'shelf-support-cleat-'+y+'-'+side+'-420');
   support(rim,cleat,[side*.524,0,.402],'y',.001);
   support(cleat,old(r,'leg_'+(side<0?'LF':'RF')),[side*.523,0,.43],'y',.001);
  }
 }
 assert.equal(tested,2560);console.log('Actual indexed shelf apertures/web/wall',tested*4);
});
test('true leveler and caster contact sections; separate wheel, support fork, axle and web',async()=>{
 const r=cached,prior=await loadRig(T,src(),{physical:false});
 const a=interval(old(prior,'leg_LB'),[0,.077,-.470],'x'),b=interval(old(prior,'caster_LB'),[0,.077,-.470],'x');
 assert.ok(overlap(a,b)>.02,'independent original intersecting wheel/leg authored defect reproduced');
 for(const id of ['LB','LF','RB','RF']){
  const sx=id[0]==='L'?-1:1,sz=id[1]==='B'?-1:1,lx=sx*.540,lz=sz*.445,x=sx*.518,z=sz*.365;
  const foot=old(r,'foot_'+id),stem=old(r,'leveler_'+id),collar=find(r,'leveler-seating-collar-'+id),leg=old(r,'leg_'+id),wheel=old(r,'caster_'+id);
  near(interval(foot,[lx,0,lz],'y')[0],0);
  support(foot,stem,[lx,0,lz],'y',.002);support(stem,collar,[lx,0,lz],'y',.002);support(collar,leg,[lx,0,lz],'y',.002);
  assert.ok(boxGap(meshBox(wheel),meshBox(leg))>=.01249);assert.equal(firstIntersection(wheel,leg),false);
  const W=interval(wheel,[0,.045,z],'x');near(W[1]-W[0],.029);
  for(const side of [-1,1]){
   const fork=find(r,'caster-fork-arm-'+id+'-'+side),F=interval(fork,[0,.045,z],'x');
   assert.ok(-overlap(W,F)>=.0018,'wheel and fork separated at actual axle section');
   support(fork,find(r,'caster-axle-'+id),[0,.045,z],'x',.002);
   support(fork,find(r,'caster-kingpin-plate-'+id),[x+side*.02,0,z],'y',0);
   support(find(r,'caster-hub-face-'+id+'-'+side),find(r,'caster-axle-'+id),[0,.045,z],'x',.001);
  }
  support(leg,find(r,'caster-leg-web-'+id),[x,.091,0],'z',.010);
  support(find(r,'caster-leg-web-'+id),find(r,'caster-kingpin-plate-'+id),[x,0,z+sz*.01],'y',.003);
  near(interval(wheel,[x,0,z],'y')[0],.010);
  for(const y of [812,178]){
   const rail=find(r,'stand-side-rail-'+sx+'-'+y);
   support(leg,rail,[lx,y/1000,0],'z',.002);
   assert.equal(firstIntersection(wheel,rail),false);
  }
 }
});
test('enhanced source actual recessed chuck indexed surfaces, exact wafer support and source plane gap at varied dry geometry',()=>{
 const r=cached,wafer=r.waferGeo.wafer.children[0],mask=r.maskGeo.plate.children[0],chuck=find(r,'physical-recessed-chuck-face');let measured=0;
 for(const D of SPEC.chuck.grooveDiameters)assert.equal(old(r,'chuck_groove_'+D).visible,false);
 for(const thick of [100,675,10000])for(const gap of [0,1,300]){
  const f=fixture({...NOMINAL,wafer:{...NOMINAL.wafer,id:'GEOMETRY-'+thick+'-'+gap,thicknessUm:thick}});
  let q=go(fresh(),{type:'LOAD',fixture:f},'WAFER_MOUNT','MASK_MOUNT','DRAWER_IN','HOLDER_CLAMP','GUARD_CLOSE');
  q=go(q,{type:'SETUP',settings:{...q.state.setup,xMm:gap===300?5:0,yMm:gap===300?-5:0,thetaDeg:gap===300?5:0,mode:gap?'proximity':'hard',gapUm:gap||20}},'ENGAGE');
  const id=[wafer.uuid,mask.uuid,r.waferGeo.body.uuid,r.maskGeo.body.uuid];applyPose(T,r,q.state);assert.deepEqual([wafer.uuid,mask.uuid,r.waferGeo.body.uuid,r.maskGeo.body.uuid],id);
  const p=r.waferGeo.body.getWorldPosition(new T.Vector3()),plane=r.stage.getWorldPosition(new T.Vector3()).y+.021;
  for(const radius of [10,35,55,70])for(const a of [0,Math.PI/4,Math.PI/2,Math.PI*.75]){
   const x=p.x+radius/1000*Math.cos(a),z=p.z+radius/1000*Math.sin(a);
   const W=interval(wafer,[x,0,z],'y'),M=interval(mask,[x,0,z],'y'),C=interval(chuck,[x,0,z],'y');
   near(W[0],plane);near(C[1],plane);near(W[1]-W[0],thick/1e6);near(M[0]-W[1],gap/1e6);
   measured++;
  }
  for(const D of SPEC.chuck.grooveDiameters)for(const a of [0,Math.PI/8,Math.PI/4,Math.PI/2]){
   const x=p.x+D/2000*Math.cos(a),z=p.z+D/2000*Math.sin(a),C=interval(chuck,[x,0,z],'y');
   near(C[1],plane-SPEC.chuck.grooveDepth/1000);measured++;
  }
  const m=sceneMetrics(T,r);near(m.maskBottom-m.waferTop,gap/1e6);
 }
 console.log('Actual chuck/support/mask gap indexed sections',measured);
});
test('same-object dry transport mounts and source owner surfaces retain actual supported geometry',()=>{
 const r=cached;let q=fresh();applyPose(T,r,q.state);
 for(const state of [q,go(q,'WAFER_MOUNT','MASK_MOUNT','DRAWER_IN','HOLDER_CLAMP')]){
  applyPose(T,r,state.state);
  for(const x of [-.065,.065]){
   const post=old(r,'handle_mount_'+Math.round(x*1000));support(post,old(r,'drawer_front'),[x,1.023,0],'z',.008);support(post,old(r,'drawer_handle'),[x,1.023,0],'z',.008);
  }
  assert.equal(nodeAction(find(r,'physical-recessed-chuck-face'),r.root),'wafer');
  assert.equal(nodeAction(find(r,'trackball-red-crowned-ball'),r.root),'theta');
  assert.equal(nodeAction(find(r,'joystick-rounded-cap'),r.root),'jog');
  assert.equal(nodeAction(find(r,'emergency-red-rounded-mushroom-cap'),r.root),'passive');
  assert.equal(nodeAction(find(r,'side-switch-inert-handle'),r.root),'passive');
  assert.equal(nodeAction(find(r,'guard-moving-lower-window-trim'),r.root),'guard');
  assert.equal(nodeAction(find(r,'holder-long-inferred-clamp-lever-1'),r.root),'holder');
  assert.equal(r.node('drawer_handle').parent,r.transport);assert.equal(r.node('handle_mount_-65').parent,r.transport);
 }
});
test('source wafer and mask transfers take same-object front corridor rather than diagonal through opaque cabinet',()=>{
 const r=cached;const W=r.waferGeo.wafer.children[0],M=r.maskGeo.plate.children[0];
 for(const kind of ['wafer','mask']){
  let q=fresh();const event=kind==='wafer'?'WAFER_MOUNT':'MASK_MOUNT',undo=kind==='wafer'?'WAFER_RECOVER':'MASK_RECOVER';
  if(kind==='mask')q=go(q,'WAFER_MOUNT');
  for(const focus of [-20,20]){
   let before=go(q,{type:'SETUP',settings:{...q.state.setup,focusMm:focus}}),after=go(before,event);
   for(const [a,b]of [[before,after],[after,go(after,undo)]]){
    const moving=kind==='wafer'?W:M,body=kind==='wafer'?r.waferGeo.body:r.maskGeo.body,other=kind==='wafer'?M:W,id=[body.uuid,moving.uuid];
    applyPose(T,r,a.state);const p0=body.position.clone();applyPose(T,r,b.state);const p1=body.position.clone();
    const route=transferRoute(T,kind,p0,p1,b.state[kind]==='mounted');near(transferPoint(T,route,0).distanceTo(p0),0);near(transferPoint(T,route,1).distanceTo(p1),0);
    for(let i=0;i<=80;i++){
     const f=i/80;transition(T,r,a.state,b.state,f);assert.deepEqual([body.uuid,moving.uuid],id);
     near(body.position.distanceTo(transferPoint(T,route,f)),0);
     for(const n of ['left_console','right_console','rear_cabinet','central_lower_case','central_bay_floor','front_optic_shroud','guard_window','camera_left','camera_right','barrel_left','barrel_right','lens_left','lens_right']){
      const obstacle=old(r,n);if(boxGap(meshBox(moving),meshBox(obstacle))>1e-8)continue;
      assert.equal(firstIntersection(moving,obstacle),false,kind+' actual source triangle intersection '+n+' @ '+f);
     }
     assert.equal(firstIntersection(moving,other),false,'same owned mask/wafer separation throughout transfer');
    }
   }
  }
 }
});
test('actual named source views give foreground native owner rays for physically detailed controls',()=>{
 const r=cached;let q=fresh();applyPose(T,r,q.state);
 const ownerCases=[['joystick-rounded-cap','jog','joystick'],['trackball-red-crowned-ball','theta','trackball'],['emergency-red-rounded-mushroom-cap','passive','frontpanel'],['side-switch-inert-handle','passive','controls'],['guard-moving-lower-window-trim','guard','guard'],['drawer_handle-mesh','drawer','drawer'],['holder-long-inferred-clamp-lever-1','holder','holder'],['physical-recessed-chuck-face','wafer','stage']];
 for(const [id,action,view]of ownerCases){
  const m=find(r,id),B=meshBox(m),center=B.getCenter(v(0,0,0));const candidate=[center];
  for(const x of [B.min.x,B.max.x])for(const y of [B.min.y,B.max.y])for(const z of [B.min.z,B.max.z])candidate.push(v(x,y,z).lerp(center,.24));
  let ok=false;const plan=VIEWS[view];
  for(const aspect of [1328/680,325/340,255/340]){
   const cam=new T.PerspectiveCamera(39,aspect,.008,30);cam.position.set(...plan.p);cam.lookAt(...plan.t);cam.updateMatrixWorld(true);
   for(const p of candidate){const u=p.clone().project(cam);if(Math.abs(u.x)>.98||Math.abs(u.y)>.98)continue;
    const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(u.x,u.y),cam);
    const hit=ray.intersectObjects(allVisible(r),false)[0];if(hit&&nodeAction(hit.object,r.root)===action){ok=true;break}
   }
  }
  assert.ok(ok,id+' genuine source foreground owner from '+view);
 }
});
test('actual cable exits and all 157 neutral glyph boxes are physically seated against source triangle surfaces',()=>{
 const r=cached;applyPose(T,r,fresh().state);
 const monitor=find(r,'monitor-cable-exit'),top=find(r,'tray-cable-exit'),lower=find(r,'tray-underbench-cable-exit'),cabinet=find(r,'cabinet-cable-exit'),tray=find(r,'refined-operator-tray');
 support(monitor,old(r,'display_bezel'),[.416,1.238,0],'z',.001);
 support(top,tray,[.575,0,.393],'y',.001);support(lower,tray,[.575,0,.393],'y',.001);
 support(cabinet,old(r,'stand_worktop'),[.553,0,.266],'y',.0004);
 for(const [prefix,back,count]of [['neutral-model-id-',old(r,'model_plate'),97],['neutral-suss-label-',find(r,'neutral-yellow-identity-panel'),60]]){
  const glyphs=allVisible(r).filter(m=>m.name.startsWith(prefix));assert.equal(glyphs.length,count);
  for(const m of glyphs){const p=meshBox(m).getCenter(v(0,0,0));support(m,back,[p.x,p.y,0],'z',.00005)}
 }
});
test('all true indexed exterior cable triangles clear conservative local opaque bounds and other cable surfaces; six ends intersect their named seated exits',()=>{
 const r=cached;applyPose(T,r,fresh().state);
 const roles=[['monitor-visible-cable-loop','monitor-cable-exit','tray-cable-exit'],['operator-underbench-cable-loop','tray-underbench-cable-exit','cabinet-cable-exit'],['operator-underbench-pale-loop','tray-underbench-cable-exit','cabinet-cable-exit']];
 const cables=roles.map(a=>find(r,a[0])),terminals=new Set(roles.flatMap(a=>a.slice(1))),skip=new Set([...cables.map(x=>x.name),...terminals]);let checked=0,endCount=0;
 for(const [i,m]of cables.entries()){
  const vb=meshBox(m),tri=triangles(m);assert.ok(vb.max.x<=.5865&&vb.max.z<=.54);
  for(const o of allVisible(r)){if(skip.has(o.name)||!vb.intersectsBox(meshBox(o)))continue;
   const inverse=o.matrixWorld.clone().invert(),local=new T.Box3().setFromBufferAttribute(o.geometry.attributes.position);
   for(const xyz of tri){const q=new T.Triangle(...xyz.map(p=>p.clone().applyMatrix4(inverse)));assert.equal(local.intersectsTriangle(q),false,m.name+' actual indexed triangle enters conservative opaque source box '+o.name);checked++}
  }
  const vertices=verts(m),ring=m.geometry.parameters.radialSegments+1;
  for(const [which,name]of [[0,roles[i][1]],[1,roles[i][2]]]){
   const end=find(r,name),ringPoints=which?vertices.slice(-ring):vertices.slice(0,ring),t=triangles(end),direction=v(.31,.47,.73).normalize();
   // The actual tube end ring lies inside the own blind support; the
   // cable exits its closed support surface at a true triangle contact.
   for(const p of ringPoints)assert.equal(rayHits(t,p,direction).filter(x=>x>1e-9).length%2,1,m.name+' end ring outside '+name);
   assert.ok(firstIntersection(m,end),m.name+' no actual end/terminal surface contact '+name);endCount++;
  }
  for(const name of terminals)if(!roles[i].slice(1).includes(name))assert.equal(firstIntersection(m,find(r,name)),false,m.name+' foreign terminal '+name);
 }
 for(let i=0;i<cables.length;i++)for(let j=i+1;j<cables.length;j++)assert.equal(firstIntersection(cables[i],cables[j]),false,'external loops intersect one another');
 assert.equal(endCount,6);assert.ok(checked>0);console.log('External source cable indexed triangle/opaque bounds checks',checked,'seated actual end rings',endCount);
});
