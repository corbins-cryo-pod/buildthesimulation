import {readFileSync as read} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from '../../../public/vendor/three/three.module.js';
import {OrbitControls} from '../../../public/vendor/three/OrbitControls.js';
import * as R from '../../../public/equipment-prototypes/06-03/current/rig.mjs';
import * as S from '../../../public/equipment-prototypes/06-03/current/session.mjs';
const folder=process.argv[2],selftest=folder==='--selftest',images=selftest?[]:JSON.parse(read(folder+'/images.json')),actions=selftest?[]:JSON.parse(read(folder+'/rays.json')),need=(q,m)=>{if(!q)throw Error(m)},close=(a,b,t=1e-8)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>Number.isFinite(v)&&Number.isFinite(b[i])&&Math.abs(v-b[i])<=t);
const rig=await R.buildRig(T,read('public'+S.SOURCES.direct.path),gunzipSync(read('public'+S.SOURCES.history.path)),JSON.parse(read('public'+S.SOURCES.manifest.path)),async b=>{need(Buffer.from(b).subarray(0,8).toString('hex')==='89504e470d0a1a0a','original PNG');return {width:1,height:1,close(){}}});
// Explicit approved source authored key forefaces and diagram overlay; native UUIDs are not fabricated.
for(const b of rig.demo.buttons){const m=new T.Mesh(new T.PlaneGeometry(.064,.023),new T.MeshBasicMaterial({side:T.FrontSide}));m.rotation.x=-Math.PI/2;m.position.copy(b.key.position);m.position.y+=.0061;m.name='Authored detached key label '+b.name;rig.demo.root.add(m);rig.demo.tags.set(m,{asset:'teaching',source:false,authored:true,action:b.action,originalName:m.name,label:m.name})}
const m=new T.Mesh(new T.PlaneGeometry(.191,.101),new T.MeshBasicMaterial());m.position.set(.276,.139,.025);m.name='Authored original diagram legibility overlay';rig.direct.root.add(m);rig.direct.tags.set(m,{asset:'direct',source:false,authored:true,action:'read',originalName:m.name,label:'Detached original diagram legibility overlay'});
function setup(s,g){
 need(s&&R.ASSETS.includes(s.asset)&&R.VIEWS.includes(s.view)&&g.host.width>0&&g.host.height>0&&g.canvas.width>0&&g.canvas.height>0,'scene identity');
 const f=R.fixedView(s.asset,s.view,g.host.width/g.host.height),c=new T.OrthographicCamera(-f.width/2,f.width/2,f.height/2,-f.height/2,.0001,10),o=new OrbitControls(c,null);
 c.position.fromArray(f.eye);o.target.fromArray(f.target);o.minZoom=.5;o.maxZoom=10;c.zoom=1;c.updateProjectionMatrix();o.update();c.updateMatrixWorld(true);need(close(c.matrixWorld.elements,s.camera)&&close(c.projectionMatrix.elements,s.projection),'fixed metric native camera');
 rig.selectAsset(s.asset);rig.update(S.parseRaw(s.raw).state);const native=s.source,expected=rig[s.asset].meshes.map(x=>x.name);
 need(JSON.stringify(s.counts)===JSON.stringify({direct:rig.direct.counts,history:rig.history.counts})&&native.length===expected.length&&native.every((q,i)=>q.name===expected[i]&&typeof q.uuid==='string')&&new Set(native.map(q=>q.uuid)).size===expected.length,'source roster');
 need(s.teaching.length===4&&rig.demo.layers.every((l,i)=>s.teaching[i].visible===l.group.visible&&close(s.teaching[i].position,l.group.position.toArray())&&s.teaching[i].count===l.a.filter(x=>x.visible).length),'actual authored layer geometry');
 c.matrixWorld.fromArray(s.camera);c.projectionMatrix.fromArray(s.projection);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();return {s,g,c};
}
function reciprocal(w,x,y,h){
 const b=w.g.canvas;need(Number.isFinite(x)&&Number.isFinite(y)&&x>=b.x&&x<=b.x+b.width&&y>=b.y&&y<=b.y+b.height,'actual ray inside canvas');
 const r=new T.Raycaster();r.setFromCamera(new T.Vector2((x-b.x)/b.width*2-1,1-(y-b.y)/b.height*2),w.c);const q=rig.nearest(r);need(!!q===!!h,'actual nearest presence');
 if(!q)return null;
 for(const k of ['asset','source','authored','action','originalName','nodeIndex','primitive','faceIndex'])need(q[k]===h[k],'actual reciprocal '+k);
 need(close(q.world,h.world,1e-7)&&Math.abs(q.distance-h.distance)<=1e-7,'actual metric reciprocal');
 if(q.source){const a=rig[q.asset].meshes.find(x=>x.uuid===q.uuid),v=w.s.source.find(x=>x.uuid===h.uuid);need(a&&v&&a.name===v.name,'native original owner UUID')}else need(typeof h.uuid==='string'&&h.uuid.length===36,'actual authored owner UUID');
 return {asset:q.asset,source:q.source,authored:q.authored,action:q.action,originalName:q.originalName,faceIndex:q.faceIndex};
}
if(selftest){
 const g={host:{width:700,height:500},canvas:{x:0,y:0,width:698,height:498}},f=R.fixedView('direct','top',g.host.width/g.host.height),c=new T.OrthographicCamera(-f.width/2,f.width/2,f.height/2,-f.height/2,.0001,10),o=new OrbitControls(c,null);
 c.position.fromArray(f.eye);o.target.fromArray(f.target);o.minZoom=.5;o.maxZoom=10;c.zoom=1;c.updateProjectionMatrix();o.update();c.updateMatrixWorld(true);rig.selectAsset('direct');rig.update(S.initial());
 const s={asset:'direct',view:'top',raw:null,camera:c.matrixWorld.elements.slice(),projection:c.projectionMatrix.elements.slice(),counts:{direct:rig.direct.counts,history:rig.history.counts},source:rig.direct.meshes.map(x=>({name:x.name,uuid:x.uuid})),teaching:rig.demo.layers.map(l=>({visible:l.group.visible,position:l.group.position.toArray(),count:l.a.filter(x=>x.visible).length}))};
 const w=setup(s,g),v=new T.Vector3(.209,.0845,.117).project(c),x=(v.x+1)*g.canvas.width/2,y=(1-v.y)*g.canvas.height/2,r=new T.Raycaster();r.setFromCamera(new T.Vector2(x/g.canvas.width*2-1,1-y/g.canvas.height*2),w.c);const h=rig.nearest(r);need(h?.action==='point:P-01'&&reciprocal(w,x,y,h)?.source===true,'modeled original source positive');
 let negative=0;for(const f of [()=>setup({...s,camera:s.camera.map((v,i)=>i===12?v+.1:v)},g),()=>setup({...s,source:s.source.slice(1)},g),()=>reciprocal(w,x,y,{...h,world:h.world.map(v=>v+.01)}),()=>reciprocal(w,x,y,{...h,faceIndex:h.faceIndex+1}),()=>reciprocal(w,x,y,{...h,uuid:'00000000-0000-4000-8000-000000000000'}),()=>reciprocal(w,x,y,null)]){
  try{f()}catch{negative++;continue}throw Error('modeled invalid native geometry accepted')
 }
 console.log(JSON.stringify({scope:'modeled CPU source geometry only',positive:1,negative}));process.exit(0)
}
const out={images:[],rays:[]};
for(const i of images.filter(x=>x.kind==='model')){const w=setup(i.scene,i.geometry);need(i.scene.raw===i.snapshot.raw&&i.geometry.samples.length===81,'native scene current raw and sample roster');out.images.push({name:i.name,asset:i.scene.asset,view:i.scene.view,raw:i.scene.raw,sourceCount:i.scene.source.length,samples:i.geometry.samples.map(q=>{need(q.owner==='lx-model','native pixel owner');return reciprocal(w,q.cx,q.cy,q.hit)})})}
for(const i of actions){const w=setup(i.scene,i.geometry);need(i.scene.raw===i.before.raw,'actual pre-action state');const h=reciprocal(w,i.x,i.y,i.hit);need(h&&i.afterHit?.uuid===i.hit.uuid,'same owner post-action');reciprocal(w,i.x,i.y,i.afterHit);out.rays.push({name:i.name,hit:h})}
console.log(JSON.stringify(out));
