import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {buildMicrometerRig,POSES,LIFT,TRAY_X,TRAY_Y} from '../src/lib/equipment/07-03/micrometer-rig.mjs';
const b=readFileSync(new URL('../public/equipment/07-03/microscope.glb',import.meta.url));
const model=(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
const rig=buildMicrometerRig(model),s={location:'holder',objective:10,focusHalfUm:0,xUm:0,yUm:0};
const close=(a,z,eps=1e-12)=>assert.ok(Math.abs(a-z)<=eps,actual(a,z,eps));
const actual=(a,z,eps)=>JSON.stringify({a,z,eps});
const box=n=>new T.Box3().setFromObject(n,true);
const within=(o,p)=>{for(let n=o;n;n=n.parent)if(n===p)return true;return false};
const visible=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return false;return true};
test('exact original 155-node stand and one source micrometer, same-body seat and nominal metric source joints',()=>{
 const g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));assert.equal(b.length,1712920);assert.equal(g.nodes.length,155);assert.equal(g.meshes.length,130);assert.equal(g.meshes.reduce((n,m)=>n+m.primitives.length,0),130);
 const meshes=[];model.traverse(o=>{if(o.isMesh)meshes.push(o)});assert.equal(meshes.length,130);
 const uuid=rig.ruler.uuid;rig.place(s);
 assert.deepEqual(rig.sourcePose().ruler,rig.sourcePose().sourceRulerWorld);
 assert.equal(rig.alternate.visible,false);assert.equal(rig.ruler.visible,true);
 const slide=box(rig.ruler),size=slide.getSize(new T.Vector3());close(size.x,.075,1e-8);close(size.z,.025,1e-8);assert.equal(size.y,.0013000118779018521); // exact authored float32 labels included, not physical tolerance
 const start=rig.sourcePose();rig.place({...s,objective:20,focusHalfUm:24,xUm:150,yUm:-150});
 const end=rig.sourcePose();close(end.carrier[12]-start.carrier[12],-150e-6);close(end.carrier[14]-start.carrier[14],-150e-6);close(end.focus[13]-start.focus[13],12e-6);
 assert.notDeepEqual(end.knobs,start.knobs);assert.notDeepEqual(end.turret,start.turret);assert.equal(rig.ruler.uuid,uuid);
 for(const mag of [10,20]){rig.place({...s,objective:mag});const end=model.getObjectByName('Objective_front_glass_'+(mag===10?0:1));const c=box(end).getCenter(new T.Vector3());close(Math.hypot(c.x,c.z),0,1e-4);close(box(model.getObjectByName('Micrometer_substrate')).min.y-box(end).max.y,mag===10?.0062:.0031,.00015)}
 rig.place({...s,location:'tray'});assert.equal(rig.ruler.uuid,uuid);close(rig.ruler.position.x,TRAY_X);close(rig.ruler.position.y,TRAY_Y);
 rig.place(s);assert.deepEqual(rig.sourcePose().ruler,start.ruler);
});
test('metric same-body dry transfer path, bounded interpolation and all actual triangle sweep cases',()=>{
 const tri=new T.Triangle(),v=[tri.a,tri.b,tri.c],uuid=rig.ruler.uuid;
 function collision(sweep){
  const hits=[];rig.root.traverse(o=>{
   if(!o.isMesh||!visible(o)||within(o,rig.ruler)||!sweep.intersectsBox(box(o)))return;
   const pos=o.geometry.attributes.position,ind=o.geometry.index,N=ind?ind.count:pos.count;
   for(let i=0;i<N;i+=3){for(let j=0;j<3;j++)v[j].fromBufferAttribute(pos,ind?ind.getX(i+j):i+j).applyMatrix4(o.matrixWorld);if(sweep.intersectsTriangle(tri)){hits.push(o.name);break}}
  });return hits;
 }
 for(const objective of [10,20])for(const focusHalfUm of [-24,24])for(const [xUm,yUm] of [[0,0],[-150,-150],[150,150],[-150,150],[150,-150]]){
  const from={...s,location:'tray',objective,focusHalfUm,xUm,yUm},to={...from,location:'holder'};rig.place(from);const points=rig.motion(from,to);
  assert.equal(points.length,4);close(points[0].x,TRAY_X);close(points[0].y,TRAY_Y);close(points[3].x,-xUm*1e-6);close(points[3].z,yUm*1e-6);
  close(points[1].y,Math.max(points[0].y,points[3].y)+LIFT);
  for(let i=0;i<3;i++){
   // The supported surface at the starting/ending endpoint is intentionally
   // excluded by <=0.35µm. Else this is the entire swept axis-aligned slide
   // box against every actual visible source/tray triangle, not point samples.
   const boxes=[];for(const t of [i===0?1e-5:0,i===2?1-1e-5:1]){rig.poseAt(points,(i+t)/3);boxes.push(box(rig.ruler))}
   assert.deepEqual(collision(boxes[0].union(boxes[1])),[],JSON.stringify({objective,focusHalfUm,xUm,yUm,i}));
  }
  assert.deepEqual(rig.sample(points,-.1).toArray(),points[0].toArray());assert.deepEqual(rig.sample(points,1.5).toArray(),points[3].toArray());assert.throws(()=>rig.sample(points,NaN));
  rig.poseAt(points,1);assert.equal(rig.ruler.uuid,uuid);const end=rig.sourcePose().ruler;rig.place(to);assert.deepEqual(rig.sourcePose().ruler,end);
  const reverse=rig.motion(to,from);assert.deepEqual(reverse.map(v=>v.toArray()),[...points].reverse().map(v=>v.toArray()));
 }
});
test('actual full-root nearest original source controls accessible from fixed poses; static body blocks',()=>{
 const expected={holder:'transfer',turret:'index',focus:'focus',stage:'stage',tray:'transfer'};
 for(const objective of [10,20])for(const aspect of [1.4,.95]){
  rig.place({...s,objective,location:'tray'});
  for(const [name,want] of Object.entries(expected)){
   const p=POSES[name],c=new T.PerspectiveCamera(35,aspect,.003,5);c.position.fromArray(p.from);c.lookAt(...p.target);c.updateMatrixWorld(true);
   let count=0;for(let y=0;y<=30;y++)for(let x=0;x<=40;x++){const ray=new T.Raycaster();ray.setFromCamera({x:x/20-1,y:1-y/15},c);const h=rig.firstHit(ray);if(h?.action===want){count++;assert.equal(h.object.isMesh,true);assert.ok(visible(h.object));assert.equal(ray.intersectObject(rig.root,true).find(v=>visible(v.object)).object,h.object)}}
   assert.ok(count>=1,JSON.stringify({objective,aspect,name,want,count}));
  }
  const c=new T.PerspectiveCamera(35,aspect,.003,5),p=POSES.camera;c.position.fromArray(p.from);c.lookAt(...p.target);c.updateMatrixWorld(true);const ray=new T.Raycaster();ray.setFromCamera({x:0,y:0},c);const h=rig.firstHit(ray);assert.ok(h);assert.equal(h.action,null);assert.ok(!within(h.object,rig.alternate));
 }
});

test('fixed common whole source camera contains actual visible model and tray vertices at desktop and narrow aspect',()=>{
 for(const location of ['tray','holder'])for(const objective of [10,20])for(const aspect of [.95,1.4]){
  rig.place({...s,location,objective});const c=new T.PerspectiveCamera(35,aspect,.003,5),p=POSES.whole;
  c.position.fromArray(p.from);c.lookAt(...p.target);c.updateMatrixWorld(true);let vertices=0,max=0;
  const v=new T.Vector3();rig.root.traverse(o=>{if(!o.isMesh||!visible(o))return;const pos=o.geometry.attributes.position;
   for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).project(c);assert.ok(v.z>-1&&v.z<1);max=Math.max(max,Math.abs(v.x),Math.abs(v.y));vertices++}
  });assert.ok(vertices>10000);assert.ok(max<.99,actual(max,.99,0));
 }
});
