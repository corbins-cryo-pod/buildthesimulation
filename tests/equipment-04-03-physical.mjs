import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {PINS,DIMENSIONS,REST,VIEWS,PARTS,buildPhysical,validPose,transition,pickVisible,viewPlan,availableView,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/04-03/physical-detail.mjs';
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
 assert.ok(overlap>=-1e-4&&overlap<=max+1e-4,a.name+' / '+b.name+' actual section '+overlap+'mm');return overlap;
}
function gap(a,b,axis,p){
 const A=interval(a,axis,p),B=interval(b,axis,p);
 return Math.max(A[0]-B[1],B[0]-A[1])
}
test('immutable original glTF and equivalent original GLB, exact historical gzip and raw source',()=>{
 const d=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.binary.url),g=readFileSync('public'+PINS.history.url),r=gunzipSync(g);
 for(const [p,x]of [[PINS.direct,d],[PINS.binary,b],[PINS.history,g]]){assert.equal(x.length,p.bytes);assert.equal(sha(x),p.sha)}
 assert.equal(r.length,PINS.history.rawBytes);assert.equal(sha(r),PINS.history.rawSha);
 const a=JSON.parse(d),q=JSON.parse(b.subarray(20,20+b.readUInt32LE(12))),h=JSON.parse(r.subarray(20,20+r.readUInt32LE(12)));
 for(const z of [a,q]){assert.equal(z.nodes.length,320);assert.equal(z.meshes.length,24);assert.equal(z.images?.length??0,0)}
 assert.equal(h.nodes.length,147);assert.equal(h.meshes.length,18);assert.equal(h.images.length,1);
 const buf=Buffer.from(a.buffers[0].uri.split(',')[1],'base64'),start=20+b.readUInt32LE(12)+8;
 assert.equal(buf.length,13320);assert.deepEqual(buf,b.subarray(start,start+buf.length));assert.deepEqual(a.nodes,q.nodes);assert.deepEqual(a.meshes,q.meshes);
});
test('actual complete physical source hierarchy and two independent floor-seated structures',()=>{
 const m=buildPhysical(),q=descendants(m.root),b=bounds(m.root),main=bounds(m.parts.base),rack=bounds(m.parts.rack);
 assert.equal(q.length,m.meshCount);assert.ok(q.length>450);assert.equal(new Set(q.map(o=>o.name)).size,q.length);assert.ok(q.every(o=>PARTS[o.userData.owner]&&o.geometry.attributes.position.count>=3));
 near(b.min.y,0,1e-7);near(main.max.y,1.738,1e-7);near(rack.min.y,0,1e-7);
 near(bounds(by(m,'Upper structural deck')).getSize(new T.Vector3()).x,DIMENSIONS.width,1e-7);
 near(bounds(by(m,'Rack upper support deck')).getSize(new T.Vector3()).x,DIMENSIONS.rackWidth,1e-7);
 near(bounds(by(m,'Rack upper support deck')).getSize(new T.Vector3()).z,DIMENSIONS.rackDepth,1e-7);
 near(bounds(by(m,'Rack upper support deck')).max.y,DIMENSIONS.rackHeight,1e-7);
 assert.deepEqual(Object.keys(m.parts),['base','load','lid','carrier','elev','platen','wafer','vessel','lift','clamp','coil','shield','rack']);
 assert.equal(m.parts.lid.parent,m.parts.base);assert.equal(m.parts.elev.parent,m.parts.carrier);assert.equal(m.parts.wafer.parent,m.parts.elev);assert.equal(m.parts.platen.parent,m.parts.elev);assert.equal(m.parts.lift.parent,m.parts.vessel);assert.equal(m.parts.clamp.parent,m.parts.vessel);
 assert.equal(m.labels.length,10);assert.ok(m.labels.every(r=>r.mesh.userData.decal&&r.lines.length&&r.width>=96&&r.height>=48));
 for(const o of q)assert.equal(o.material.emissive?.getHex?.()??0,0);
 const a=q.filter(o=>!o.userData.decal).map(o=>[o,bounds(o)]),seen=new Set(),groups=[];
 for(let i=0;i<a.length;i++)if(!seen.has(i)){let todo=[i],g=[];seen.add(i);while(todo.length){const k=todo.pop();g.push(a[k][0]);for(let j=0;j<a.length;j++)if(!seen.has(j)&&['x','y','z'].every(d=>a[k][1].max[d]>=a[j][1].min[d]-1e-7&&a[j][1].max[d]>=a[k][1].min[d]-1e-7)){seen.add(j);todo.push(j)}}groups.push(g)}
 assert.equal(groups.length,2,groups.map(g=>g.length+':'+g.slice(0,8).map(o=>o.name)).join('|'));assert.ok(groups.some(g=>g.every(o=>insideTree(o,m.parts.base))));assert.ok(groups.some(g=>g.every(o=>insideTree(o,m.parts.rack))));
});
test('actual indexed feet, independent rack caster hub and support, keyboard and blank mounted monitor',()=>{
 const m=buildPhysical();
 for(const x of [-350,350])for(const z of [-821,340]){
  const f=by(m,'Floor leveling rubber pad '+x+':'+z),s=by(m,'Seated leveling threaded stem '+x+':'+z),p=by(m,'Continuous process structural base pan');
  near(interval(f,'y',[x,0,z])[0],0,1e-4);seat(f,s,'y',[x,0,z]);seat(s,p,'y',[x,0,z])
 }
 for(const x of [-256,256])for(const z of [-270,270]){
  const wheel=by(m,'Rack floor-contact caster tire '+x+':'+z),hub=by(m,'Rack caster visible hub '+x+':'+z),s=by(m,'Caster swivel mounting saddle '+x+':'+z),p=by(m,'Rack lower monolithic support tray');
  near(interval(wheel,'y',[1000+x,0,330+z])[0],0,1e-4);
  for(const dx of [-14,14]){const cheek=by(m,'Caster side support cheek '+x+':'+z+':'+dx);seat(hub,cheek,'x',[0,36,330+z],2);seat(cheek,s,'y',[1000+x+dx,0,330+z],1)}
  seat(s,p,'y',[1000+x,0,330+z],1);
 }
 const pad=by(m,'Black keyboard base seated on rack deck'),keys=descendants(by(m,'Independent black physical keyboard caps'));
 seat(pad,by(m,'Rack upper support deck'),'y',[1000,0,443],1);
 for(const o of keys){const c=bounds(o).getCenter(new T.Vector3());seat(pad,o,'y',[c.x*1000,0,c.z*1000],1)}
 for(let i=0;i<keys.length;i++)for(let j=0;j<i;j++){const A=bounds(keys[i]),B=bounds(keys[j]);assert.ok(['x','z'].some(k=>A.max[k]<=B.min[k]+1e-7||B.max[k]<=A.min[k]+1e-7),'key geometry overlap')}
 seat(by(m,'Rack monitor mounting foot'),by(m,'Rack upper support deck'),'y',[1000,0,186],1);seat(by(m,'Rack monitor mounting foot'),by(m,'Rack monitor upright stem'),'y',[1000,0,186],1);seat(by(m,'Rack monitor upright stem'),by(m,'Monitor seated lower rear mount'),'y',[1000,0,186],1);
});
test('actual true native source perforation apertures and surrounding web with seated backing',()=>{
 const m=buildPhysical();let holes=0;
 for(const x of [-389,389]){
  const o=by(m,'Rear side true lower ventilation grid '+x),back=by(m,'Rear dark vent baffle '+x);
  for(let j=0;j<8;j++)for(let i=0;i<26;i++){const z=-586-(i-12.5)*19,y=232+(j-3.5)*19;assert.deepEqual(section(o,'x',[0,y,z]),[]);assert.equal(section(o,'x',[0,y,z+7]).length,2);holes++}
  for(const z of [-836,-336]){const q=by(m,'Baffle seated end return '+x+':'+z);seat(q,o,'x',[0,232,z],1);seat(q,back,'x',[0,232,z],1)}
 }
 const rear=by(m,'Rear cabinet true ventilation field');
 for(let j=0;j<7;j++)for(let i=0;i<33;i++){const x=(i-16)*20,y=230+(j-3)*20;assert.deepEqual(section(rear,'z',[x,y,0]),[]);assert.equal(section(rear,'z',[x+7,y,0]).length,2);holes++}
 for(const x of [-366,366]){const q=by(m,'Rear baffle end standoff '+x);seat(q,rear,'z',[x,230,0],1);seat(q,by(m,'Rear internal vent baffle'),'z',[x,230,0],1)}
 const f=by(m,'Upper source front real perforated vent field');
 for(let j=0;j<7;j++)for(let i=0;i<36;i++){const x=(i-17.5)*15,y=1654+(j-3)*15;assert.deepEqual(section(f,'z',[x,y,0]),[]);assert.equal(section(f,'z',[x+6,y,0]).length,2);holes++}
 for(const x of [-321,321]){const q=by(m,'Upper source side true vent field '+x);for(let j=0;j<7;j++)for(let i=0;i<29;i++){const z=20-(i-14)*15,y=1654+(j-3)*15;assert.deepEqual(section(q,'x',[0,y,z]),[]);assert.equal(section(q,'x',[0,y,z+6]).length,2);holes++}}
 const rack=by(m,'Rack top true ventilated fascia');
 for(let i=0;i<28;i++){const x=1000+(i-13.5)*18,y=1065;assert.deepEqual(section(rack,'z',[x,y,0]),[]);assert.equal(section(rack,'z',[x+6,y,0]).length,2);holes++}
 assert.equal(holes,1333);
});
test('true pane aperture/sleeve/glass axial seats and actual closed lid gasket, grip and hinge bore',()=>{
 const m=buildPhysical(),plate=by(m,'Stainless hinged loadlock lid with real round viewport opening'),glass=by(m,'Passive clear circular loadlock pane'),collar=by(m,'Viewport true cylindrical retention sleeve');
 const low=by(m,'Stepped underside viewport retaining lip'),high=by(m,'Stepped upper viewport retaining lip'),outer=by(m,'External visible top viewport flange'),under=by(m,'External underside viewport flange');
 for(let i=0;i<32;i++){const a=(i+.5)*Math.PI*2/32,c=Math.cos(a),s=Math.sin(a);
  assert.deepEqual(section(plate,'y',[66.8*c,0,610+66.8*s]),[]);assert.deepEqual(section(collar,'y',[64.25*c,0,610+64.25*s]),[]);
  seat(glass,low,'y',[60*c,0,610+60*s],.001);seat(glass,high,'y',[60*c,0,610+60*s],.001);
  seat(outer,plate,'y',[73*c,0,610+73*s],.001);seat(under,plate,'y',[73*c,0,610+73*s],.001);
 }
 for(const x of [-314,314]){const g=by(m,'Moving lid peripheral side gasket '+x);seat(g,by(m,'Loadlock seated side rim '+x),'y',[x,0,598],.001);seat(g,plate,'y',[x,0,598],.001)}
 for(const [z,n]of [[24,'Loadlock rear seated rim'],[524,'Loadlock front seated rim']]){const g=by(m,'Moving lid peripheral end gasket '+z);seat(g,by(m,n),'y',[0,0,331+z],.001);seat(g,plate,'y',[0,0,331+z],.001)}
 for(const xc of [-220,220]){
  const pin=by(m,'Shared fixed hinge pin '+xc),mov=by(m,'Moving center hinge sleeve '+xc);
  for(let i=0;i<32;i++){const a=(i+.5)*Math.PI*2/32,y=1159+5.8*Math.cos(a),z=318+5.8*Math.sin(a);assert.deepEqual(section(mov,'x',[0,y,z]),[]);for(const dx of [-24,24])assert.deepEqual(section(by(m,'Fixed hinge sleeve '+xc+':'+dx),'x',[0,y,z]),[])}
  for(const dx of [-24,24]){const f=by(m,'Fixed hinge sleeve '+xc+':'+dx),leaf=by(m,'Fixed hinge sleeve lower leaf '+xc+':'+dx),base=by(m,'Fixed leaf process support seat '+xc+':'+dx);
   const fs=section(f,'y',[xc+dx,0,318]);assert.equal(fs.length,4);near(fs[0],interval(leaf,'y',[xc+dx,0,318])[1],1e-4);seat(leaf,base,'y',[xc+dx,0,318],.001);assert.ok(gap(f,mov,'x',[0,1169,318])>.999);
  }
  assert.equal(section(pin,'x',[0,1159.5,319]).length,2);
 }
 for(const x of [-100,100]){seat(by(m,'Lid grip seated mounting foot '+x),by(m,'Lid grip raised stem '+x),'y',[x,0,810],.001);seat(by(m,'Lid grip raised stem '+x),by(m,'Long passive lid hand grip'),'y',[x,0,810],.001)}
});
test('continuous actual dry carrier and clamp pose graph, one persistent source mesh and exact indexed support contacts',()=>{
 const m=buildPhysical(),wafer=m.parts.wafer,platen=m.parts.platen,ids=descendants(m.root).map(o=>o.uuid),chuck=by(m,'Lower illustrative chuck with real central lift opening'),clamp=by(m,'Documentary annular quartz clamp actual opening');
 const r=[REST,{...REST,lid:1},REST,{...REST,transfer:1},{...REST,transfer:1,seat:1},{...REST,transfer:1,seat:1,clamp:1}];
 for(const p of r){m.displayPose(p);assert.deepEqual(descendants(m.root).map(o=>o.uuid),ids);assert.equal(m.parts.wafer,wafer)}
 for(const x of [-70,70]){const tine=by(m,'Dry fork tines beneath wafer '+x);seat(tine,platen,'y',[x,0,20],.001)}
 seat(platen,chuck,'y',[40,0,20],.001);seat(wafer,platen,'y',[0,0,20],.001);
 seat(platen,by(m,'Central tri-lobed dry wafer lift head'),'y',[1,0,20.5],.001);
 for(let i=0;i<24;i++){const a=2*Math.PI*i/24;seat(wafer,clamp,'y',[72*Math.cos(a),0,20+72*Math.sin(a)],.001)}
 m.displayPose({...REST,transfer:1});near(gap(platen,chuck,'y',[40,0,20]),5,1e-4);
 assert.equal(transition({...REST,lid:1},'transfer'),null);assert.equal(transition(REST,'seat'),null);assert.equal(transition(REST,'clamp'),null);
 assert.equal(transition({...REST,transfer:1,seat:1,clamp:1},'seat'),null);assert.equal(transition({...REST,transfer:1,seat:1},'transfer'),null);
 for(const p of [{...REST,lid:1,transfer:1},{...REST,seat:1},{...REST,clamp:1},{...REST,transfer:NaN},{...REST,cut:.2},{...REST,extra:1}])assert.throws(()=>validPose(p,false));
 const moves=['lid','lid','transfer','seat','clamp','clamp','seat','transfer'];let p={...REST};for(let j=0;j<3;j++){for(const act of moves){p=transition(p,act);assert.ok(p);m.displayPose(p)}assert.deepEqual(p,REST)}
});
test('actual moving guide and clamp bushings clear pinned stems, seats and connected fork shoulders through all nine dry endpoints',()=>{
 const m=buildPhysical();
 for(let i=0;i<=10;i++){
  const seatp=i/10,p={...REST,transfer:1,seat:seatp};m.displayPose(p);
  for(const x of [-130,130]){
   const runner=by(m,'Carriage guide contact runner '+x),track=by(m,'Dry transfer guide bed continuing through slit '+x),b=by(m,'Carriage fixed dry slide bushing '+x),stem=by(m,'Persistent moving dry lift stem '+x);
   seat(runner,track,'y',[x,0,40],.001);seat(runner,b,'y',[x+8,0,20],.001);assert.deepEqual(section(b,'y',[x+5.8,0,20]),[]);assert.equal(section(stem,'y',[x,0,20]).length,2);
   const supports=by(m,'Dry process guide true floor support '+x);seat(track,supports,'y',[x,0,90],.001);seat(supports,by(m,'Continuous circular lower chamber floor'),'y',[x,0,90],.001)
  }
 }
 for(let i=0;i<=10;i++){
  m.displayPose({...REST,transfer:1,seat:1,clamp:i/10});
  for(const a of [0,Math.PI]){const x=104*Math.cos(a),z=20+104*Math.sin(a),b=by(m,'Fixed concentric dry clamp guide bushing '+a),stem=by(m,'Passive clamp vertical guide stem '+a);assert.deepEqual(section(b,'y',[x+4,0,z]),[]);assert.equal(section(stem,'y',[x,0,z]).length,2);const sb=interval(stem,'y',[x,0,z]);assert.ok(sb[0]>1022&&sb[0]<1062);}
 }
 const pose={...REST,lid:0};m.displayPose(pose);
 for(const x of [-340,340]){const body=by(m,'Telescoping passive strut body '+x),stem=by(m,'Telescoping passive strut stem '+x);for(let i=0;i<=32;i++){m.displayPose({...REST,lid:i/32});assert.ok(body.position.distanceTo(stem.position)>0&&body.scale.y>1&&stem.scale.y>1);assert.ok(Math.abs(body.position.x-x/1000)<1e-8&&Math.abs(stem.position.x-x/1000)<1e-8);
   const old=body.material.side;body.material.side=T.DoubleSide;try{for(const [rad,expected]of [[3,0],[5,2]]){const from=body.localToWorld(new T.Vector3(rad/1000,-.002,0)),dir=new T.Vector3(0,1,0).transformDirection(body.matrixWorld),hits=new T.Raycaster(from,dir).intersectObject(body,false).map(h=>h.distance).sort((a,b)=>a-b).filter((v,j,a)=>!j||v-a[j-1]>1e-7);assert.equal(hits.length,expected)}}finally{body.material.side=old}}}
});
function solidInside(o,p){
 const mats=Array.isArray(o.material)?o.material:[o.material],old=mats.map(m=>m.side);for(const m of mats)m.side=T.DoubleSide;
 try{const ray=new T.Raycaster(p,new T.Vector3(.833,.293,.464).normalize(),2e-7,10);const h=ray.intersectObject(o,false).map(x=>x.distance).sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>1e-7);return h.length%2===1}finally{mats.forEach((m,i)=>m.side=old[i])}
}
test('actual indexed source vertex sweeps through true loadlock slit, circular chamber and hinge satisfy dry geometric clearance',()=>{
 const m=buildPhysical(),fixed=descendants(m.parts.base).filter(o=>!o.userData.decal);
 const obst=fixed.filter(o=>/Loadlock fixed side wall|Loadlock front fixed wall|Loadlock rear slit|Loadlock seated side rim|Loadlock front seated rim|Loadlock rear seated rim|Process slit tunnel side boundary|Process slit tunnel upper bridge|Lower vessel true side opening|Upper circular chamber flange|Upper source front real perforated vent field|Lower pale front source fascia|Wide Oxford blue front band|Lower fixed source enclosure mounting shelf|Lower process collar|Lower collar passive exterior viewport flange|Lower collar actual recessed viewport sleeve|Lower collar opaque unpowered inspection window|Lower collar inner passive retaining lip|Lower illustrative chuck with real central lift opening/.test(o.name));
 function check(moving,poses,obstacles){
  let count=0;const a=obstacles.map(o=>[o,bounds(o)]);
  for(const p of poses){m.displayPose(p);for(const o of moving){const pos=o.geometry.attributes.position,box=bounds(o),relevant=a.filter(([z,b])=>!insideTree(z,o)&&['x','y','z'].every(k=>box.max[k]>b.min[k]+2e-6&&box.min[k]<b.max[k]-2e-6));if(!relevant.length)continue;
    const seen=new Set();for(let i=0;i<pos.count;i++){const q=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld),key=q.toArray().map(v=>Math.round(v*1e7)).join(',');if(seen.has(key))continue;seen.add(key);
     for(const [z,b]of relevant)if(['x','y','z'].every(k=>q[k]>b.min[k]+2e-6&&q[k]<b.max[k]-2e-6)){count++;assert.ok(!solidInside(z,q),o.name+' intersects '+z.name+' at '+JSON.stringify(p)+' '+q.toArray())}
    }
   }
  }return count;
 }
 const moving=descendants(m.parts.carrier);check(moving,Array.from({length:33},(_,i)=>({...REST,transfer:i/32})),obst);
 check(moving,Array.from({length:11},(_,i)=>({...REST,transfer:1,seat:i/10})),obst);
 check(descendants(m.parts.lid),Array.from({length:33},(_,i)=>({...REST,lid:i/32})),obst.filter(o=>!insideTree(o,m.parts.lid)));
 // Actual lid surface is above the fixed hinge bore and upper source face throughout the swing.
 for(let i=0;i<=32;i++){m.displayPose({...REST,lid:i/32});const plate=bounds(by(m,'Stainless hinged loadlock lid with real round viewport opening'));assert.ok(plate.min.z>.305&&plate.min.y>=1.15799);}
});
test('section visibility alone preserves every source geometry identity and exact common camera across all four source modes',()=>{
 const m=buildPhysical(),q=descendants(m.root),ids=q.map(o=>o.uuid),world=q.map(o=>o.matrixWorld.toArray());
 m.displayPose({...REST,cut:1});assert.ok(m.cutMeshes.length>40&&m.cutMeshes.every(o=>!o.visible));assert.deepEqual(q.map(o=>o.uuid),ids);assert.deepEqual(q.map(o=>o.matrixWorld.toArray()),world);
 for(const n of ['Central tri-lobed dry wafer lift head','Persistent inert circular wafer support platen','Illustrated hollow dielectric source body','Passive continuous copper-colored source surround','Lower illustrative chuck with real central lift opening','Persistent inert nominal 150 mm specimen','Documentary annular quartz clamp actual opening'])assert.ok(visible(by(m,n)));
 for(const a of ['direct','binary','history']){assert.equal(availableView('coil',a),false);assert.equal(availableView('overview',a),true)}
 assert.throws(()=>viewPlan('coil',0,458));assert.throws(()=>viewPlan('fake',255,458));
 for(const [w,h]of [[255,458],[325,458],[703,458],[1358,688]])for(const name of ['overview','front','side','rear']){
  const p=viewPlan(name,w,h,'physical');for(const a of ['direct','binary','history'])assert.deepEqual(p,viewPlan(name,w,h,a));const c=new T.OrthographicCamera(p.left,p.right,p.top,p.bottom,p.near,p.far);c.position.fromArray(p.eye);c.lookAt(...p.target);c.updateMatrixWorld(true);m.displayPose(REST);
  for(const o of q){const pos=o.geometry.attributes.position;for(let i=0;i<pos.count;i+=Math.max(1,Math.floor(pos.count/128))){const v=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).project(c);assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1&&Math.abs(v.z)<1,name+' '+o.name)}}
 }
});
test('source actual current document and control owner guard rejects detached, duplicate and foreign objects',()=>{
 const q=(id,tag)=>({id,tagName:tag,isConnected:true,parentElement:null,getRootNode(){return doc},contains(o){for(let p=o;p;p=p.parentElement)if(p===this)return true;return false}});
 const rows=new Map(),doc={getElementById(id){return rows.get(id)}},add=(id,t,p)=>{const a=q(id,t);a.ownerDocument=doc;a.parentElement=p;rows.set(id,a);return a};
 const host=add('host','MAIN',null),root=add('cobra-doc-root','ARTICLE',host),section=add('cobra-doc-section','SECTION',root),frame=add('cobra-doc-frame','DIV',section),cv=add('cobra-doc-canvas','CANVAS',frame),label=add('cobra-doc-label','DIV',frame);
 const tags={asset:'SELECT',labels:'INPUT',lid:'BUTTON',transfer:'BUTTON',seat:'BUTTON',clamp:'BUTTON',cut:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};
 const records=Object.fromEntries(Object.entries(tags).map(([k,v])=>[k,add('cobra-doc-'+k,v,section)]));const rr=Object.keys(VIEWS).map(k=>{const b=add('cobra-doc-view-'+k,'BUTTON',records.views);b.dataset={view:k};return b});records.views.children=rr;
 assert.ok(currentPhysicalOwner(doc,root,host,section,frame,cv,label));assert.ok(currentStationControls(doc,root,section,records,rr));assert.ok(currentPhysicalControl(doc,root,records.lid));
 rows.set(cv.id,q(cv.id,'CANVAS'));assert.equal(currentPhysicalOwner(doc,root,host,section,frame,cv,label),false);rows.set(cv.id,cv);
 records.clamp.isConnected=false;assert.equal(currentStationControls(doc,root,section,records,rr),false);records.clamp.isConnected=true;
 const old=rr[0].dataset.view;rr[0].dataset.view='foreign';assert.equal(currentStationControls(doc,root,section,records,rr),false);rr[0].dataset.view=old
});
test('all ten documentary source labels have exact frontmost physical panel support',()=>{
 const m=buildPhysical();let n=0;
 for(const l of m.labels){const o=l.mesh,geo=o.geometry.attributes.position,axis=new T.Vector3(0,0,1).transformDirection(o.matrixWorld),center=o.getWorldPosition(new T.Vector3());let panel;
  for(const x of [-.40,0,.40])for(const y of [-.40,0,.40]){
   const v=new T.Vector3(l.w*x/1000,l.h*y/1000,0).applyMatrix4(o.matrixWorld),h=pickVisible(new T.Raycaster(v.clone().addScaledVector(axis,.035),axis.clone().negate()),m.root);
   assert.ok(h&&h.distance>=.035-1e-7&&h.distance<=.037,l.name+' foreground '+h?.object.name+' '+h?.distance);if(!panel)panel=h.object;assert.equal(h.object,panel);n++;
  }
 }assert.equal(n,90);
});
test('actual frontmost source owner ray targets remain reachable at all named widths',()=>{
 const m=buildPhysical(),targets=[
  ['Long passive lid hand grip','load',REST,'lid'],
  ['Rack inactive red switch cap','controls',REST,null],
  ['Passive continuous copper-colored source surround','coil',{...REST,cut:1},null],
  ['Persistent inert nominal 150 mm specimen','load',{...REST,lid:1},null],
  ['Persistent inert nominal 150 mm specimen','clamp',{...REST,transfer:1,seat:1,cut:1},null],
  ['Dry fork side support shoulder -130','carrier',{...REST,cut:1},'transfer'],
  ['Dry fork side support shoulder 130','chamber',{...REST,transfer:1,cut:1},'seat'],
  ['Documentary annular quartz clamp actual opening','clamp',{...REST,transfer:1,seat:1,cut:1},'clamp']
 ];
 let hits=0;
 for(const [w,h]of [[255,458],[325,458],[703,458],[1358,688]])for(const [name,view,pose,action]of targets){
  m.displayPose(pose);const v=viewPlan(view,w,h),c=new T.OrthographicCamera(v.left,v.right,v.top,v.bottom,v.near,v.far);c.position.fromArray(v.eye);c.lookAt(...v.target);c.updateMatrixWorld(true);
  const o=by(m,name),a=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:a.count,pts=[],step=Math.max(3,3*Math.floor(n/230));
  for(let i=0;i+2<n;i+=step){const at=j=>new T.Vector3().fromBufferAttribute(a,ix?ix.getX(j):j);pts.push(at(i).add(at(i+1)).add(at(i+2)).divideScalar(3).applyMatrix4(o.matrixWorld).project(c))}
  pts.sort((a,b)=>a.x*a.x+a.y*a.y-b.x*b.x-b.y*b.y);const ray=new T.Raycaster();
  const check=(x,y)=>{ray.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),c);const z=pickVisible(ray,m.root);return z?.object===o&&z.object.userData.action===action};
  const found=pts.some(p=>{if(Math.abs(p.x)>.98||Math.abs(p.y)>.98||Math.abs(p.z)>1)return false;const x=Math.round((p.x+1)*w/2),y=Math.round((1-p.y)*h/2);return [-1,0,1].every(dx=>[-1,0,1].every(dy=>check(x+dx,y+dy)))});
  assert.ok(found,name+' exact visible source target at '+w+'×'+h);hits++;
 }assert.equal(hits,32)
});

test('actual source cabinet-to-cover deck posts and true apertured mounting shelf, cowl stepped butt support, connected dry fork lateral seats',()=>{
 const m=buildPhysical(),shelf=by(m,'Lower fixed source enclosure mounting shelf with true central clearance'),deck=by(m,'Upper structural deck'),cowl=by(m,'Loadlock projecting faceted lower support cowl');
 for(const x of [-310,310])for(const z of [-230,250]){const o=by(m,'Fixed lower source enclosure seated support post '+x+':'+z);seat(o,deck,'y',[x,0,z],.001);seat(o,shelf,'y',[x,0,z],.001)}
 for(let i=0;i<32;i++){const a=(i+.5)*Math.PI*2/32;assert.deepEqual(section(shelf,'y',[252*Math.cos(a),0,20+252*Math.sin(a)]),[]);}
 seat(cowl,deck,'y',[0,0,350],.001);seat(cowl,by(m,'Loadlock cowl upper mounting flange'),'y',[0,0,600],.001);
 for(const x of [-70,70]){
  const b=by(m,'Fork tine seated lateral bracket '+x),t=by(m,'Dry fork tines beneath wafer '+x),sh=by(m,'Dry fork side support shoulder '+Math.sign(x)*130);
  seat(b,t,'x',[0,1093,640],.001);seat(b,sh,'x',[0,1093,640],.001)
 }
 const p=by(m,'Process chamber support plinth'),f=by(m,'Continuous circular lower chamber floor'),collar=by(m,'Lower seated source transition collar'),tube=by(m,'Illustrated hollow dielectric source body'),upper=by(m,'Upper source stationary retaining collar');
 seat(deck,p,'y',[0,0,20],.001);seat(p,f,'y',[0,0,20],.001);
 for(let i=0;i<16;i++){const a=2*Math.PI*i/16,x=140*Math.cos(a),z=20+140*Math.sin(a);seat(collar,tube,'y',[x,0,z],.001);seat(tube,upper,'y',[x,0,z],.001);}
});

test('OEM-inspired central tri-lobed dry lift and separate circular platen: true indexed clear aperture, stem bore and continuous exact contact',()=>{
 const m=buildPhysical(),chuck=by(m,'Lower illustrative chuck with real central lift opening'),ped=by(m,'Lower support pedestal with actual central stem clearance'),guide=by(m,'Seated concentric central guide bushing'),lift=by(m,'Central tri-lobed dry wafer lift head'),stem=by(m,'Central dry wafer lift sliding stem'),platen=m.parts.platen,wafer=m.parts.wafer;
 const ids=[lift.uuid,stem.uuid,platen.uuid,wafer.uuid];
 for(let i=0;i<36;i++){const a=(i+.5)*2*Math.PI/36,c=Math.cos(a),s=Math.sin(a);
  assert.deepEqual(section(chuck,'y',[12*c,0,20+12*s]),[]);assert.deepEqual(section(ped,'y',[4*c,0,20+4*s]),[]);assert.deepEqual(section(guide,'y',[4*c,0,20+4*s]),[]);
  assert.equal(section(chuck,'y',[30*c,0,20+30*s]).length,2)
 }
 for(let i=0;i<=32;i++){
  const q={...REST,transfer:1,seat:i/32};m.displayPose(q);assert.deepEqual([lift.uuid,stem.uuid,platen.uuid,wafer.uuid],ids);
  seat(lift,platen,'y',[1,0,20.5],.001);seat(platen,wafer,'y',[1,0,20.5],.001);seat(stem,lift,'y',[1,0,20.5],.001);
  near(gap(platen,chuck,'y',[40,0,20]),5*(1-i/32),1e-4);
  const H=bounds(lift),C=bounds(chuck);assert.ok(H.max.x<.016&&H.min.x>-.016&&H.max.z<.036&&H.min.z>.004);assert.ok(H.max.y>=C.max.y-1e-7);
 }
 m.displayPose({...REST,transfer:1,seat:1,clamp:1});seat(platen,chuck,'y',[40,0,20],.001);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;seat(wafer,by(m,'Documentary annular quartz clamp actual opening'),'y',[72*Math.cos(a),0,20+72*Math.sin(a)],.001)}
 m.displayPose(REST);seat(by(m,'Photo-informed passive front-corner mounted latch plate'),by(m,'Loadlock front fixed wall'),'z',[285,1112,0],.001);seat(by(m,'Photo-informed passive red front-corner block'),by(m,'Photo-informed passive front-corner mounted latch plate'),'z',[285,1112,0],.001);
});

test('UCSD lower metallic chamber collar true side aperture and seated passive viewport, source supports and sectional visibility',()=>{
 const m=buildPhysical(),left=by(m,'Lower process collar left sheet with genuine side viewport opening'),right=by(m,'Lower process collar right sheet'),rear=by(m,'Lower process collar rear sheet'),deck=by(m,'Upper structural deck'),shelf=by(m,'Lower fixed source enclosure mounting shelf with true central clearance');
 const outer=by(m,'Lower collar passive exterior viewport flange'),sleeve=by(m,'Lower collar actual recessed viewport sleeve'),pane=by(m,'Lower collar opaque unpowered inspection window'),lip=by(m,'Lower collar inner passive retaining lip');
 for(let i=0;i<32;i++){const a=(i+.5)*2*Math.PI/32,c=Math.cos(a),s=Math.sin(a);
  assert.deepEqual(section(left,'x',[0,1108+23*c,180+23*s]),[]);assert.deepEqual(section(sleeve,'x',[0,1108+21.5*c,180+21.5*s]),[]);
  seat(left,outer,'x',[0,1108+27*c,180+27*s],.001);
  seat(pane,outer,'x',[0,1108+20.5*c,180+20.5*s],.001);seat(pane,lip,'x',[0,1108+20.5*c,180+20.5*s],.001)
 }
 for(const [sign,o]of [[-1,left],[1,right]]){seat(deck,o,'y',[sign*320.5,0,0],.001);seat(shelf,o,'y',[sign*320.5,0,0],.001);for(const z of [-230,250])seat(o,by(m,'Fixed lower source enclosure seated support post '+sign*310+':'+z),'x',[0,1060,z],.001)}
 seat(deck,rear,'y',[0,0,-261],.001);seat(shelf,rear,'y',[0,0,-261],.001);
 for(const x of [-244.5,244.5]){const o=by(m,'Lower process collar seated front return '+x);seat(deck,o,'y',[x,0,301],.001);seat(shelf,o,'y',[x,0,301],.001);seat(o,by(m,'Process slit tunnel side boundary '+Math.sign(x)*161),'x',[0,1095,301],.001)}
 const q=[left,right,rear,outer,sleeve,pane,lip];assert.ok(q.every(visible));const ids=q.map(o=>o.uuid);m.displayPose({...REST,cut:1});assert.ok(q.every(o=>!visible(o)));assert.deepEqual(q.map(o=>o.uuid),ids);
 assert.ok(visible(by(m,'Central tri-lobed dry wafer lift head'))&&visible(by(m,'Documentary annular quartz clamp actual opening')));
});

test('closed complementary chamber annulus sections, genuine rear support chain retained in sectional inspection and clear dry opening',()=>{
 const m=buildPhysical(),wallNames=['Lower vessel true side opening front right section','Lower vessel true side opening retained rear section','Lower vessel true side opening front left section'],walls=wallNames.map(n=>by(m,n));
 const flange=by(m,'Upper circular chamber flange retained rear half'),front=by(m,'Upper circular chamber flange front sectional half'),collar=by(m,'Lower seated source transition collar'),floor=by(m,'Continuous circular lower chamber floor');
 const a=-Math.PI/2+.70,b=3*Math.PI/2-.70;
 for(let i=0;i<72;i++){const theta=-Math.PI/2+(i+.5)*2*Math.PI/72,c=Math.cos(theta),s=Math.sin(theta);
  const sections=walls.map(o=>section(o,'y',[244*c,0,20-244*s])).filter(h=>h.length);
  assert.equal(sections.length,theta>a&&theta<b?1:0);assert.ok(sections.every(h=>h.length===2));
  for(const r of [205,244]){const q=[flange,front].map(o=>section(o,'y',[r*c,0,20-r*s])).filter(h=>h.length);assert.equal(q.length,1);assert.equal(q[0].length,2)}
  for(const o of [flange,front])assert.deepEqual(section(o,'y',[180*c,0,20-180*s]),[]);
 }
 seat(floor,walls[1],'y',[0,0,-224],.001);seat(walls[1],flange,'y',[0,0,-224],.001);seat(flange,collar,'y',[0,0,-185],.001);
 const all=[...walls,flange,front,collar],ids=all.map(o=>o.uuid),world=all.map(o=>o.matrixWorld.toArray());
 m.displayPose({...REST,cut:1});assert.ok(visible(walls[1])&&visible(flange)&&visible(collar));assert.ok([walls[0],walls[2],front].every(o=>!visible(o)));assert.deepEqual(all.map(o=>o.uuid),ids);assert.deepEqual(all.map(o=>o.matrixWorld.toArray()),world);
 // All dry carrier/clamp geometry sits far below the retained flange, no false current obstruction.
 for(const p of [REST,{...REST,lid:1},{...REST,transfer:1},{...REST,transfer:1,seat:1},{...REST,transfer:1,seat:1,clamp:1}]){
  m.displayPose(p);assert.ok(bounds(m.parts.carrier).max.y<bounds(flange).min.y-.05);assert.ok(bounds(m.parts.clamp).max.y<bounds(flange).min.y-.05)
 }
});

test('four inferred inert ceramic surround spacers have finite actual indexed contact to both source solids',()=>{
 const m=buildPhysical(),coil=by(m,'Passive continuous copper-colored source surround'),die=by(m,'Illustrated hollow dielectric source body');
 const overlap=(A,B)=>Math.min(A[1],B[1])-Math.max(A[0],B[0]);
 function witness(pad,axis,sign,y,dt=0){
  const point=axis==='x'?[0,y,20+dt]:[dt,y,0],A=section(pad,axis,point),B=section(die,axis,point),C=section(coil,axis,point);
  assert.equal(A.length,2);assert.equal(B.length,4);assert.equal(C.length,2);
  const wall=sign>0?B.slice(-2):B.slice(0,2);
  const a=overlap(A,wall),b=overlap(A,C);
  assert.ok(a>=.70&&a<=.85,pad.name+' actual dielectric fit '+a+'mm');
  assert.ok(b>=.85&&b<=1.25,pad.name+' actual surround fit '+b+'mm');
 }
 let n=0;
 for(const [i,axis,sign]of [[9,'z',1],[54,'x',-1],[99,'z',-1],[108,'x',1]]){
  const pad=by(m,'Illustrative inert ceramic surround spacer '+i),y=1252+222*i/144;
  for(const dy of [-1,0,1])for(const dt of [-1,0,1]){witness(pad,axis,sign,y+dy,dt);n++;}
  // A detached radial or axial pad cannot satisfy the same true solid contact proof.
  const old=pad.position.clone();pad.position[axis]+=sign*.002;m.root.updateMatrixWorld(true);assert.throws(()=>witness(pad,axis,sign,y));
  pad.position.copy(old);pad.position.y+=.020;m.root.updateMatrixWorld(true);assert.throws(()=>witness(pad,axis,sign,y+20));
  pad.position.copy(old);m.root.updateMatrixWorld(true);
 }
 assert.equal(n,36);
});
