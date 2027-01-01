import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {PINS,DIMENSIONS,REST,VIEWS,PARTS,buildPhysical,validPose,transition,pickVisible,viewPlan,availableView,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/04-02/physical-detail.mjs';
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,`${a} != ${b}`);
const mm=n=>n/1000;
const sha=b=>createHash('sha256').update(b).digest('hex');
const bounds=o=>new T.Box3().setFromObject(o);
const descendants=o=>{const q=[];o.traverse(x=>{if(x.isMesh)q.push(x)});return q};
function by(m,name){const o=m.root.getObjectByName(name);assert.ok(o,name);return o}
const array=(x)=>x.toArray();
function insideTree(q,p){for(let o=q;o;o=o.parent)if(o===p)return true;return false}
function visible(q){for(let o=q;o;o=o.parent)if(!o.visible)return false;return true}
function section(o,axis,point){
 const p=new T.Vector3(...point.map(mm));p[axis]=-3;const d=new T.Vector3();d[axis]=1;
 const old=Array.isArray(o.material)?o.material.map(m=>m.side):[o.material.side];
 const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats)m.side=T.DoubleSide;
 try{
 const ray=new T.Raycaster(p,d,0,10);const v=ray.intersectObject(o,false).map(h=>h.point[axis]*1000).sort((a,b)=>a-b);
 return v.filter((a,i)=>i===0||a-v[i-1]>1e-5);
 }finally{mats.forEach((m,i)=>m.side=old[i])}
}
function interval(o,axis,p){const hits=section(o,axis,p);assert.equal(hits.length,2,o.name+' '+hits);return hits}
function seat(a,b,axis,p,max=4){
 const A=interval(a,axis,p),B=interval(b,axis,p);const overlap=Math.min(A[1],B[1])-Math.max(A[0],B[0]);
 assert.ok(overlap>=-1e-4&&overlap<=max,a.name+' / '+b.name+' actual section '+overlap+'mm');return overlap;
}
function gap(a,b,axis,p){
 const A=interval(a,axis,p),B=interval(b,axis,p);
 return Math.max(A[0]-B[1],B[0]-A[1])
}
test('immutable exact direct glTF, its embedded data buffer, installed original GLB and separate existing solver inputs',()=>{
 const d=readFileSync('public'+PINS.direct.url),g=readFileSync('public'+PINS.history.url),r=gunzipSync(g);
 assert.equal(d.length,PINS.direct.bytes);assert.equal(sha(d),PINS.direct.sha);
 assert.equal(g.length,PINS.history.bytes);assert.equal(sha(g),PINS.history.sha);
 assert.equal(r.length,PINS.history.rawBytes);assert.equal(sha(r),PINS.history.rawSha);
 const a=JSON.parse(d),b=JSON.parse(r.subarray(20,20+r.readUInt32LE(12)));
 assert.equal(a.nodes.length,393);assert.equal(a.meshes.length,45);assert.equal(a.images?.length??0,0);
 assert.equal(a.buffers.length,1);assert.match(a.buffers[0].uri,/^data:application\/octet-stream;base64,/);assert.equal(Buffer.from(a.buffers[0].uri.split(',')[1],'base64').length,a.buffers[0].byteLength);
 assert.equal(b.nodes.length,168);assert.equal(b.meshes.length,19);assert.equal(b.images.length,2);
 const src=JSON.parse(readFileSync('public/equipment/04-02/model-source.json'));
 assert.deepEqual(src.dimensions,{width:1.63,depth:.747,height:1.592,waferDiameter:.1});
});
test('actual closed assembly nominal source envelope, exact component hierarchy, separate dry axes and no energized object',()=>{
 const m=buildPhysical(),q=descendants(m.root);
 assert.equal(q.length,m.meshCount);assert.ok(q.length>360);assert.ok(q.every(o=>PARTS[o.userData.owner]&&o.geometry.attributes.position.count>=3));
 assert.equal(new Set(q.map(o=>o.name)).size,q.length);
 const b=bounds(m.root),sz=b.getSize(new T.Vector3());
 near(sz.x,DIMENSIONS.width,1e-7);near(sz.y,DIMENSIONS.height,1e-7);near(sz.z,DIMENSIONS.depth,1e-7);near(b.min.y,0,1e-7);
 assert.deepEqual(Object.keys(m.parts),['base','load','lid','chamber','rails','carrier','seat','wafer','source','shield']);
 assert.equal(m.parts.lid.parent,m.parts.load);assert.equal(m.parts.seat.parent,m.parts.carrier);assert.equal(m.parts.wafer.parent,m.parts.seat);
 assert.equal(m.labels.length,6);assert.ok(m.labels.every(r=>r.mesh.userData.decal&&r.lines.length&&r.width>=96&&r.height>=48));
 for(const o of q)assert.equal(o.material.emissive?.getHex?.()??0,0);
});
test('all nonlabel components conservatively connected through exact source mesh bounds',()=>{
 const m=buildPhysical(),a=descendants(m.root).filter(o=>!o.userData.decal).map(o=>[o,bounds(o)]);const adj=a.map(()=>[]);
 for(let i=0;i<a.length;i++)for(let j=0;j<i;j++){const A=a[i][1],B=a[j][1];if(['x','y','z'].every(k=>A.max[k]>=B.min[k]-1e-7&&B.max[k]>=A.min[k]-1e-7)){adj[i].push(j);adj[j].push(i)}}
 const q=[0],seen=new Set(q);while(q.length)for(const j of adj[q.pop()])if(!seen.has(j)){seen.add(j);q.push(j)}
 assert.equal(seen.size,a.length,'conservative disconnected physical mesh '+a.filter((_,i)=>!seen.has(i)).map(v=>v[0].name).join(', '));
});
test('actual indexed section support of cabinet feet, vent web and hidden mounting standoffs, exterior fasteners and passive workstation',()=>{
 const m=buildPhysical();
 for(const x of [-745,745])for(const z of [-302,302]){
  const f=by(m,'Floor-seated leveling foot '+x+':'+z),s=by(m,'Foot steel saddle '+x+':'+z),p=by(m,'Dark structural lower base pan');
  near(interval(f,'y',[x,0,z])[0],0,1e-4);seat(f,s,'y',[x,0,z]);seat(s,p,'y',[x,0,z])
 }
 let holes=0;
 for(const x of [-529,0,529]){
  const v=by(m,'True lower frontal ventilation apertures '+x),back=by(m,'Dark internal passive vent backing '+x);
  for(let j=0;j<5;j++)for(let i=0;i<36;i++){
   const a=x+(i-17.5)*12,b=117+(j-2)*12;assert.deepEqual(section(v,'z',[a,b,0]),[]);assert.equal(section(v,'z',[a+4,b,0]).length,2);holes++;
  }
  for(const dx of [-232,232])for(const y of [95,139]){
   const t=by(m,'Vent backing seated peripheral standoff '+x+':'+dx+':'+y);
   seat(back,t,'z',[x+dx,y,0]);seat(t,v,'z',[x+dx,y,0])
  }
  for(const dx of [-232,232])for(const y of [75,170,920]){
   const s=by(m,'Visible panel captive screw '+x+':'+dx+':'+y);
   const p=by(m,y===75?'Lower folded vent mounting return '+x:'Upper bay service panel '+x);
   seat(s,p,'z',[x+dx,y===75?74.25:y,0],2)
  }
  for(const dx of [-230,230])for(const y of [90,924])seat(by(m,'Rear captive screw '+x+':'+dx+':'+y),by(m,'Rear passive cabinet panel '+x),'z',[x+dx,y,0],2);
 }
 assert.equal(holes,540);
 for(const x of [382,708])for(const z of [-150,112]){
  const f=by(m,'Computer foot '+x+':'+z);seat(f,by(m,'Continuous brushed steel metric deck'),'y',[x,0,z]);seat(f,by(m,'Horizontal computer chassis'),'y',[x,0,z])
 }
 const pad=by(m,'Keyboard support pad');
 for(const o of descendants(by(m,'Inert keyboard actual independent caps'))){
  const c=bounds(o).getCenter(new T.Vector3());seat(pad,o,'y',[c.x*1000,0,c.z*1000])
 }
 const keys=descendants(by(m,'Inert keyboard actual independent caps'));for(let i=0;i<keys.length;i++)for(let j=0;j<i;j++){
  const A=bounds(keys[i]),B=bounds(keys[j]);assert.ok(['x','z'].some(k=>A.max[k]<=B.min[k]+1e-7||B.max[k]<=A.min[k]+1e-7),'key geometry overlap')
 }
 seat(by(m,'Passive small chassis indicator'),by(m,'Computer passive front bezel'),'z',[707,1046,0],1);
});
test('actual side hinge true bore, independent pin and retaining head; closed cover real circular aperture, gasket and mounted pull grip',()=>{
 const m=buildPhysical(),lid=m.parts.lid,plate=by(m,'Lid solid metallic face with genuine circular viewport');
 const v=by(m,'Real passive translucent viewport glass');
 assert.deepEqual(section(plate,'y',[-525,0,-15]),[],'actual circular load lid hole');
 assert.equal(section(plate,'y',[-425,0,-15]).length,2);assert.equal(section(v,'y',[-525,0,-15]).length,2);
 for(let i=0;i<32;i++){const a=(i+.5)*2*Math.PI/32;
  // Actual polygon aperture clears the inner lip with positive radial margin through all angular sections.
  assert.deepEqual(section(plate,'y',[-525+86*Math.cos(a),0,-15+86*Math.sin(a)]),[]);
  assert.equal(section(plate,'y',[-525+89*Math.cos(a),0,-15+89*Math.sin(a)]).length,2)
 }
 for(const side of [-1,1]){
  const lip=by(m,'True inset viewport supporting lip '+side),flange=by(m,side===1?'Window fixed metal retaining ring outside':'Window inner retaining ring');
  seat(v,lip,'y',[-441,0,-15],1);seat(lip,flange,'y',[-441,0,-15],1);seat(plate,flange,'y',[-436,0,-15],1)
 }
 const fc=by(m,'Lower metal front enclosure with actual viewport opening'),glass=by(m,'Passive dark front inspection window'),trim=by(m,'Front viewport metallic trim');
 seat(glass,trim,'z',[23.75,1143,0],1);seat(fc,trim,'z',[28,1143,0],1);
 for(let i=0;i<16;i++){const a=(i+.5)*Math.PI/8;assert.deepEqual(section(fc,'z',[25*Math.cos(a),1143+25*Math.sin(a),0]),[])}

 for(const z of [-202,202])seat(by(m,'Loadlock lid passive gasket long '+z),plate,'y',[-525,0,z-15],2);
 for(const z of [-45,45])seat(by(m,'Lid pull-handle seated foot '+z),plate,'y',[-340,0,z-15],3);
 for(const z of [-145,145]){
  seat(by(m,'Fixed hinge lower seat '+z),by(m,'Loadlock left end wall'),'x',[0,1150,z-15],3);
  const mov=by(m,'Moving sleeve attached leaf '+z),mv=interval(mov,'x',[0,1179,z-15]),sl=section(by(m,'Moving true annular hinge sleeve '+z),'x',[0,1179,z-15]);assert.equal(sl.length,4);
  assert.ok(mv[0]>=sl[2]+3.5&&mv[0]<sl[3]&&sl[3]-mv[0]<.6,'actual moving hinge leaf seats on outer sleeve not bore');
  for(const k of [-1,1]){
   const fixed=by(m,'Stationary hinge separate rising leaf '+z+':'+k),f=interval(fixed,'y',[-749,0,z+k*17-15]),r=section(by(m,'Fixed true annular hinge sleeve '+z+':'+k),'y',[-749,0,z+k*17-15]);assert.equal(r.length,4);
   assert.ok(f[1]>r[0]&&f[1]<r[1]-2.9,'actual passive fixed leaf seats outer sleeve not bore');
   seat(fixed,by(m,'Fixed hinge lower seat '+z),'y',[-749,0,z+k*17-15],3)
  }
 }
 // Actual moving plate local radial boundary exceeds fixed sleeve outer radius at every hinge angle. No stationary hinge can intrude.
 const platePositions=plate.geometry.attributes.position;let minRad=Infinity;
 for(let i=0;i<platePositions.count;i++){const p=new T.Vector3().fromBufferAttribute(platePositions,i).applyMatrix4(plate.matrix);minRad=Math.min(minRad,Math.hypot(p.x,p.y)*1000)}
 assert.ok(minRad>=12.49,'actual source plate rim remains beyond fixed outer sleeve through full rotation');
 for(const p of [0,.25,.5,.75,1]){
  m.displayPose({...REST,lid:p});assert.equal(m.parts.lid,lid);
  for(const z of [-145,145]){
   const pin=by(m,'Independent hinge solid pin '+z);
   for(const [name,d]of [['Moving true annular hinge sleeve '+z,0],['Fixed true annular hinge sleeve '+z+':-1',-17],['Fixed true annular hinge sleeve '+z+':1',17]]){
    const o=by(m,name);for(const axis of ['x','y']){
     const point=[-749,1179,z+d-15],A=section(o,axis,point),B=interval(pin,axis,point);
     assert.equal(A.length,4,name+' actual annulus');assert.ok(B[0]-A[1]>=.19&&A[2]-B[1]>=.19,name+' actual radial physical clearance');
    }
   }
  }
 }
});
test('actual source tube and annular transition seats, matched source collar and passive enclosure support',()=>{
 const m=buildPhysical(),p=[158,0,-15];
 seat(by(m,'Chamber upper mating flange'),by(m,'Passive chamber upper seal ring'),'y',p);
 seat(by(m,'Passive chamber upper seal ring'),by(m,'Chamber to source stepped physical transition annulus'),'y',p);
 seat(by(m,'Chamber to source stepped physical transition annulus'),by(m,'Fixed lower source collar'),'y',[100,0,-15]);
 seat(by(m,'Fixed lower source collar'),by(m,'Passive lower source insulating seat'),'y',[100,0,-15]);
 seat(by(m,'Passive lower source insulating seat'),by(m,'Illustrated hollow dielectric source tube'),'y',[97,0,-15]);
 seat(by(m,'Illustrated hollow dielectric source tube'),by(m,'Passive upper source cooling collar'),'y',[97,0,-15]);
 seat(by(m,'Passive upper source cooling collar'),by(m,'Source upper ring with open bore'),'y',[100,0,-15],2);
 seat(by(m,'Source upper ring with open bore'),by(m,'Fixed source top blank cap'),'y',[107,0,-15],2);
 assert.deepEqual(section(by(m,'Illustrated hollow dielectric source tube'),'y',[0,0,-15]),[]);
 for(const z of [-65,65]){
  const f=by(m,'Matching unit chassis seat from transition annulus '+z);
  seat(f,by(m,'Chamber to source stepped physical transition annulus'),'y',[160,0,z-15]);
  seat(f,by(m,'Source support chassis underside'),'y',[160,0,z-15])
 }
 seat(by(m,'Source support chassis underside'),by(m,'Passive matching unit housing'),'y',[191,0,-15]);
 for(const x of [-242,242])seat(by(m,'Shield lower seated mounting rail '+x),by(m,'Continuous brushed steel metric deck'),'y',[x,0,-15]);
});
test('same physical indexed wafer and fork contact, current bearing rail support, exact source seat and no speculative state',()=>{
 const m=buildPhysical(),w=m.parts.wafer,car=m.parts.carrier,seatPart=m.parts.seat,ids=descendants(m.root).map(x=>x.uuid);
 const chk=by(m,'Inert chuck metal seat');
 for(const pos of [0,.25,.5,.75,1]){
  m.displayPose({...REST,transfer:pos});assert.equal(m.parts.wafer,w);assert.equal(m.parts.carrier,car);assert.equal(m.parts.seat,seatPart);
  const x=-525+525*pos;
  for(const z of [-44,44])seat(w,by(m,'True dry carrier supporting tine '+z),'y',[x,0,z-15],1);
  for(const z of [-67,67])seat(by(m,'Persistent guide bearing body '+z),by(m,'Continuous physically supported guide rail '+z),'y',[x-78,0,z-15],2)
 }
 m.displayPose({...REST,transfer:1});near(gap(w,chk,'y',[0,0,-15]),5,1e-4);
 m.displayPose({...REST,transfer:1,seat:1});near(gap(w,chk,'y',[0,0,-15]),0,1e-4);
 for(const z of [-44,44]){
  const o=by(m,'True dry carrier supporting tine '+z),b=bounds(o);assert.ok(z>0?b.min.z-(-.015)>.0389:-.015-b.max.z>.0389)
 }
 assert.deepEqual(descendants(m.root).map(x=>x.uuid),ids);
 const initial=m.state;for(const p of [{...REST,lid:1,transfer:1},{...REST,seat:1},{...REST,cut:.5},{...REST,lid:true},{...REST,extra:1},{...REST,transfer:NaN}])assert.throws(()=>m.displayPose(p));
 assert.deepEqual(m.state,initial);assert.equal(transition({...REST,lid:1},'transfer'),null);assert.equal(transition({...REST,transfer:1,seat:1},'transfer'),null);
 assert.equal(transition({...REST,transfer:1},'lid'),null);assert.equal(transition(REST,'seat'),null);
 let q={...REST};for(const k of ['lid','lid','transfer','seat','seat','transfer','cut','cut'])q=transition(q,k);assert.deepEqual(q,REST)
});
test('actual source dry guide passage and swept clearances of moving physical indexed vertices',()=>{
 const m=buildPhysical();
 const moving=descendants(m.parts.carrier),lid=descendants(m.parts.lid);
 const obstacles=descendants(m.root).filter(o=>!o.userData.decal&&!insideTree(o,m.parts.carrier)&&!insideTree(o,m.parts.lid)&&!o.name.includes('gasket'));
 // True triangle ray parity, on actual frozen source geometry. AABB is only a broad-phase; inside requires three non-boundary ray parity witnesses.
 function collision(o,p){
  const old=Array.isArray(o.material)?o.material.map(m=>m.side):[o.material.side],mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats)m.side=T.DoubleSide;
  try{
   for(const v of [[.71,.37,.59],[-.31,.83,.44],[.19,-.62,.77]]){
    const ray=new T.Raycaster(p,new T.Vector3(...v).normalize(),0,5);const d=ray.intersectObject(o,false).map(h=>h.distance).sort((a,b)=>a-b);
    if(d.some(x=>x<.000002))return false;
    const unique=d.filter((x,i)=>i===0||x-d[i-1]>1e-7);if(unique.length%2===0)return false
   }return true
  }finally{mats.forEach((m,i)=>m.side=old[i])}
 }
 function sweep(meshes,obs,states,exceptions){
  let comparisons=0;
  for(const pose of states){
   m.displayPose(pose);
   const use=obs.map(o=>[o,bounds(o)]);
   for(const o of meshes){
    if(o.userData.decal)continue;
    const a=o.geometry.attributes.position,seen=new Set();
    for(let i=0;i<a.count;i++){
     const p=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld),key=p.toArray().map(x=>Math.round(x*1e7)).join(',');
     if(seen.has(key))continue;seen.add(key);
     for(const [z,b]of use){
      if(exceptions(o,z,pose))continue;
      if(['x','y','z'].every(k=>p[k]>b.min[k]+2e-6&&p[k]<b.max[k]-2e-6)){
       comparisons++;assert.ok(!collision(z,p),o.name+' inside '+z.name+' at '+JSON.stringify(pose)+' '+p.toArray())
      }
     }
    }
   }
  }return comparisons;
 }
 const t=Array.from({length:33},(_,i)=>({...REST,transfer:i/32,cut:1}));
 const q=Array.from({length:11},(_,i)=>({...REST,transfer:1,seat:i/10,cut:1}));
 // Static guide cheek/physical bearing and deliberate mating seats are surface contacts, not collision exemptions.
 const body=moving.filter(o=>o.name.includes('tine')||o.name.includes('witness')||o.name.includes('specimen')||o.name.includes('fork')||o.name.includes('bearing')||o.name.includes('crossmember')||o.name.includes('guiding'));
 sweep(body,obstacles,[...t,...q],()=>false);
 // Same actual swinging cover vertices must not penetrate the loadlock shell or adjacent cabinet. Annular hinge mating independently checked.
 const fixed=obstacles.filter(o=>!o.name.includes('gasket'));
 sweep(lid,fixed,Array.from({length:33},(_,i)=>({...REST,lid:i/32})),()=>false)
});
test('actual section mask preserves all underlying geometry and exact matched metric camera, source destinations retain original identity',()=>{
 const m=buildPhysical(),q=descendants(m.root),ids=q.map(o=>o.uuid),world=q.map(o=>o.matrixWorld.toArray());
 m.displayPose({...REST,cut:1});assert.ok(m.cutMeshes.length>10&&m.cutMeshes.every(o=>!o.visible));assert.deepEqual(q.map(o=>o.uuid),ids);assert.deepEqual(q.map(o=>o.matrixWorld.toArray()),world);
 for(const name of ['Illustrated hollow dielectric source tube','Passive illustrative helical source coil exterior only','Inert chuck metal seat','Inert nominal 100 mm specimen disc'])assert.ok(visible(by(m,name)));
 assert.equal(availableView('coil','direct'),false);assert.equal(availableView('overview','history'),true);assert.throws(()=>viewPlan('coil',0,458));
 for(const [w,h]of [[253,458],[323,458],[701,458],[1358,688]]){
  const p=viewPlan('overview',w,h,'physical'),z=viewPlan('overview',w,h,'direct');assert.deepEqual(p,z);assert.deepEqual(p,viewPlan('overview',w,h,'history'));
  const c=new T.OrthographicCamera(p.left,p.right,p.top,p.bottom,p.near,p.far);c.position.fromArray(p.eye);c.lookAt(...p.target);c.updateMatrixWorld(true);
  m.displayPose(REST);let b=bounds(m.root);for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const a=new T.Vector3(x,y,z).project(c);assert.ok(Math.abs(a.x)<1&&Math.abs(a.y)<1&&Math.abs(a.z)<1,'whole metric source camera fit')}
 }
});
test('source actual current document and control owner guard rejects detached, duplicate and foreign objects',()=>{
 const q=(id,tag)=>({id,tagName:tag,isConnected:true,parentElement:null,getRootNode(){return doc},contains(o){for(let p=o;p;p=p.parentElement)if(p===this)return true;return false}});
 const rows=new Map(),doc={getElementById(id){return rows.get(id)}},add=(id,t,p)=>{const a=q(id,t);a.ownerDocument=doc;a.parentElement=p;rows.set(id,a);return a};
 const host=add('host','MAIN',null),root=add('icp-doc-root','ARTICLE',host),section=add('icp-doc-section','SECTION',root),frame=add('icp-doc-frame','DIV',section),cv=add('icp-doc-canvas','CANVAS',frame),label=add('icp-doc-label','DIV',frame);
 const tags={asset:'SELECT',labels:'INPUT',lid:'BUTTON',transfer:'BUTTON',seat:'BUTTON',cut:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};
 const records=Object.fromEntries(Object.entries(tags).map(([k,v])=>[k,add('icp-doc-'+k,v,section)]));const rr=Object.keys(VIEWS).map(k=>{const b=add('icp-doc-view-'+k,'BUTTON',records.views);b.dataset={view:k};return b});records.views.children=rr;
 assert.ok(currentPhysicalOwner(doc,root,host,section,frame,cv,label));assert.ok(currentStationControls(doc,root,section,records,rr));assert.ok(currentPhysicalControl(doc,root,records.lid));
 rows.set(cv.id,q(cv.id,'CANVAS'));assert.equal(currentPhysicalOwner(doc,root,host,section,frame,cv,label),false);rows.set(cv.id,cv);
 records.lid.isConnected=false;assert.equal(currentStationControls(doc,root,section,records,rr),false);records.lid.isConnected=true;
 const old=rr[0].dataset.view;rr[0].dataset.view='foreign';assert.equal(currentStationControls(doc,root,section,records,rr),false);rr[0].dataset.view=old
});

test('actual upper shield photo-supported vent apertures, access plate, family badge and black keyboard/monitor supports',()=>{
 const m=buildPhysical();const front=by(m,'Upper white outer front cover with paired true ventilation arrays'),top=by(m,'Upper white outer cover top sheet with true perforated strip');let holes=0;
 for(const cy of [-65,65])for(let j=0;j<7;j++)for(let i=0;i<7;i++){
  const x=160+(i-3)*8,y=1419+cy+(j-3)*8;assert.deepEqual(section(front,'z',[x,y,0]),[]);assert.equal(section(front,'z',[x+3,y,0]).length,2);holes++;
  for(const s of [-250,250]){const q=by(m,'Upper white outer side paired real vent arrays '+s),z=-15-(132+(i-3)*8);assert.deepEqual(section(q,'x',[0,y,z]),[]);assert.equal(section(q,'x',[0,y,z+3]).length,2);holes++}
 }
 for(let j=0;j<28;j++)for(let i=0;i<4;i++){const x=-167+(i-1.5)*8,z=-15-(j-13.5)*8;assert.deepEqual(section(top,'y',[x,0,z]),[]);assert.equal(section(top,'y',[x+3,0,z]).length,2);holes++}
 assert.equal(holes,406);
 const access=by(m,'Upper white cover seated passive access plate');seat(top,access,'y',[0,0,-15],1);
 for(const x of [-70,70])for(const z of [-48,48])seat(access,by(m,'Outer white cover captive fastener '+x+':'+z),'y',[x,0,z-15],2);
 seat(by(m,'Oxford family blue identity badge'),by(m,'Upper bay service panel 0'),'z',[-93,886,0],1);
 const keyboard=descendants(by(m,'Inert keyboard actual independent caps'));assert.ok(keyboard.every(o=>o.material.name==='black'));
 const stem=by(m,'Monitor vertical support stem'),back=by(m,'Monitor rear stem engagement'),body=by(m,'Pale monitor body');
 seat(stem,by(m,'Monitor foot mount'),'y',[545,0,-109]);seat(stem,back,'y',[545,0,-109]);seat(back,body,'y',[545,0,-109],2);
 assert.ok(bounds(body).max.y<1.592);
 m.displayPose({...REST,cut:1});for(const n of ['Shield upper peripheral seat rail -225','Shield upper peripheral seat rail 225','Loadlock fixed long side wall 205','Transfer passage side retaining wall 88'])assert.equal(by(m,n).visible,false);
 for(const n of ['Loadlock fixed long side wall -205','Transfer passage side retaining wall -88','Illustrated hollow dielectric source tube','Inert chuck metal seat'])assert.ok(visible(by(m,n)));
});

test('actual frontmost source owner ray targets remain reachable at four current representative source viewport extents',()=>{
 const m=buildPhysical(),targets=[
  ['Actual curved load-lock cover pull grip','load',REST,'lid'],
  ['Red passive stop mushroom solid passive cap','controls',REST,null],
  ['Passive illustrative helical source coil exterior only','coil',{...REST,cut:1},null],
  ['Inert nominal 100 mm specimen disc','load',{...REST,lid:1},null],
  ['Inert nominal 100 mm specimen disc','chamber',{...REST,transfer:1,seat:1,cut:1},null],
  ['Persistent guide bearing body 67','carrier',{...REST,cut:1},'transfer'],
  ['Persistent guide bearing body 67','chamber',{...REST,transfer:1,cut:1},'transfer'],
  ['Central rigid fork stem and guided seat','chamber',{...REST,transfer:1,cut:1},'seat'],
  ['Inert chuck metal seat','chamber',{...REST,cut:1},null]
 ];
 let hits=0;
 for(const [w,h]of [[253,458],[323,458],[701,458],[1358,688]])for(const [name,view,pose,action]of targets){
  m.displayPose(pose);const v=viewPlan(view,w,h),c=new T.OrthographicCamera(v.left,v.right,v.top,v.bottom,v.near,v.far);c.position.fromArray(v.eye);c.lookAt(...v.target);c.updateMatrixWorld(true);
  const o=by(m,name),a=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:a.count,pts=[],step=Math.max(3,3*Math.floor(n/220));
  for(let i=0;i+2<n;i+=step){const at=j=>new T.Vector3().fromBufferAttribute(a,ix?ix.getX(j):j);pts.push(at(i).add(at(i+1)).add(at(i+2)).divideScalar(3).applyMatrix4(o.matrixWorld).project(c))}
  pts.sort((a,b)=>a.x*a.x+a.y*a.y-b.x*b.x-b.y*b.y);
  const ray=new T.Raycaster();
  const check=(x,y)=>{ray.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),c);const z=pickVisible(ray,m.root);return z?.object===o&&z.object.userData.action===action};
  const found=pts.some(p=>{if(Math.abs(p.x)>.98||Math.abs(p.y)>.98||Math.abs(p.z)>1)return false;const x=Math.round((p.x+1)*w/2),y=Math.round((1-p.y)*h/2);return [-1,0,1].every(dx=>[-1,0,1].every(dy=>check(x+dx,y+dy)))});
  assert.ok(found,name+' exact visible source target at '+w+'×'+h);hits++;
 }assert.equal(hits,36)
});

test('passive control typography lies on actual current inset face, not occluded under the blue frame',()=>{
 const m=buildPhysical(),p=by(m,'Control front inset panel'),label=by(m,'Dry passive control label'),b=bounds(label),panel=bounds(p);
 assert.ok(b.min.x>panel.min.x&&b.max.x<panel.max.x&&b.min.y>panel.min.y&&b.max.y<panel.max.y);
 for(const x of [b.min.x+.001,b.max.x-.001,(b.min.x+b.max.x)/2])for(const y of [b.min.y+.001,b.max.y-.001,(b.min.y+b.max.y)/2]){
  const ray=new T.Raycaster(new T.Vector3(x,y,2),new T.Vector3(0,0,-1));const h=pickVisible(ray,m.root);assert.equal(h?.object,p);near(b.min.z-h.point.z,.0001,1e-7)
 }
});
