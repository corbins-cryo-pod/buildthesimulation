import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const hash=b=>createHash('sha256').update(b).digest('hex');
const dig=a=>a?{count:a.count,itemSize:a.itemSize,type:a.array.constructor.name,sha256:hash(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))}:null;
const specs=[];
const box=(name,size,at,action=null)=>specs.push({name,g:new THREE.BoxGeometry(...size),at,action,rot:0});
const tube=(name,points,r)=>specs.push({name,g:new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),36,r,12,false),at:[0,0,0],action:null,rot:0});
const plaque=(name,w,h,at,action=null)=>specs.push({name,g:new THREE.PlaneGeometry(w,h),at,action,rot:-Math.PI/2});
box('Conceptual board',[3.2,.10,1.8],[0,-.05,0]);box('Virtual pressure boundary',[.42,.32,.48],[-1.18,.17,-.37]);box('Synthetic resistance R1',[.36,.23,.34],[-.54,.13,-.37]);box('Intermediate node',[.14,.14,.14],[0,.1,-.37]);box('Synthetic resistance R2',[.36,.23,.34],[.52,.13,-.37]);box('Virtual zero pressure boundary',[.42,.32,.48],[1.18,.17,-.37]);
tube('Series network',[[-1.18,.21,-.37],[-.54,.21,-.37],[0,.21,-.37],[.52,.21,-.37],[1.18,.21,-.37]],.036);box('Virtual flow observation',[.25,.25,.25],[0,.16,.05]);tube('Observation branch',[[0,.12,-.37],[0,.12,.05]],.02);
plaque('Pressure label',.62,.19,[-1.18,.012,-.72]);plaque('R1 label',.48,.17,[-.54,.012,-.72]);plaque('Node label',.48,.17,[0,.012,-.72]);plaque('R2 label',.48,.17,[.52,.012,-.72]);plaque('Outlet label',.64,.19,[1.18,.012,-.72]);plaque('Observation label',.72,.18,[0,.012,.28]);
for(const [i,label,action] of [[0,'Reachable',['profile','reachable']],[1,'Limited',['profile','limited']],[2,'Alternate',['profile','alternate']],[3,'P zero',['zero',null]]]){const x=-1.11+i*.74;box('Synthetic '+label+' key',[.59,.10,.30],[x,.06,.65],action);plaque(label+' key label',.56,.22,[x,.114,.65],action)}
const originalFile=readFileSync('public/equipment/06-08/fluigent-flow-ez.glb');
globalThis.ProgressEvent??=class ProgressEvent{constructor(type,opts){this.type=type;Object.assign(this,opts)}};
const originalScene=(await new GLTFLoader().parseAsync(originalFile.buffer.slice(originalFile.byteOffset,originalFile.byteOffset+originalFile.byteLength),'')).scene;
originalScene.updateMatrixWorld(true);const old=[];originalScene.traverse(o=>{if(o.isMesh)old.push({name:o.name,g:o.geometry,matrix:o.matrixWorld.elements.slice(),action:o.userData.action??o.parent.userData.action??null,color:o.material.color?.toArray()??null,map:o.material.map?.image?{width:o.material.map.image.width,height:o.material.map.image.height}:null})});
const plane=new THREE.Mesh(new THREE.PlaneGeometry(.119,.065),new THREE.MeshBasicMaterial());plane.position.set(.108,.088,.026);plane.updateMatrixWorld(true);old.push({name:'',g:plane.geometry,matrix:plane.matrixWorld.elements.slice(),action:'view',color:[1,1,1],map:{width:430,height:268}});
const close=(a,b,e=1e-10)=>{assert.equal(a.length,b.length);a.forEach((x,i)=>assert.ok(Math.abs(x-b[i])<=e,[i,x,b[i]]))};
let scenes=0,rays=0,samples=0;
function geometry(s,snapshot=null,defaultPose=true){
 assert.ok(s?.roster?.length);const original=s.id==='fez-model';const list=original?old:specs;assert.equal(s.roster.length,list.length);const group=new THREE.Group(),map=new Map();
 for(let i=0;i<list.length;i++){
  const d=list[i],r=s.roster[i];assert.equal(r.name,d.name);if(snapshot){assert.equal(r.visible,original?true:r.name==='Virtual flow observation'?snapshot.sensor:true);if(original){assert.deepEqual(r.color,d.color);assert.deepEqual(r.map,d.map)}else{const palette={tan:0xcbb794,ink:0x322f2a,steel:0x8f8d83,copper:0xaa714c,flow:0x567f87,alert:0xaa5a42};let color=0xffffff;const name=r.name,base={'Conceptual board':'steel','Virtual pressure boundary':'copper','Synthetic resistance R1':'ink','Intermediate node':'tan','Synthetic resistance R2':'ink','Virtual zero pressure boundary':'steel','Virtual flow observation':'flow','Observation branch':'steel'};if(base[name])color=palette[base[name]];else if(name==='Series network'){const last=snapshot.trace.at(-1);color=palette[last[5]==='Yes'?'alert':Number(last[2])>0?'flow':'steel']}else if(name.startsWith('Synthetic ')&&name.endsWith(' key')){color=palette[d.action?.[0]==='profile'&&d.action[1]===snapshot.profile?'copper':'tan']}close(r.color,new THREE.Color(color).toArray(),1e-10);assert.deepEqual(r.map,name.toLowerCase().includes('label')?{width:640,height:180}:null)}}assert.deepEqual(r.position,dig(d.g.attributes.position));assert.deepEqual(r.index,dig(d.g.index));assert.deepEqual(r.action,d.action);assert.equal(typeof r.uuid,'string');assert.ok(!map.has(r.uuid));d.g.computeBoundingBox();close(r.box[0],d.g.boundingBox.min.toArray());close(r.box[1],d.g.boundingBox.max.toArray());
  const m=new THREE.Mesh(d.g,new THREE.MeshBasicMaterial());m.name=d.name;group.add(m);m.visible=r.visible;
  if(original)m.matrix.fromArray(d.matrix);else{m.position.set(...d.at);m.rotation.x=d.rot;m.updateMatrix();}
  m.matrixAutoUpdate=false;close(r.matrix,m.matrix.elements,1e-8);m.updateMatrixWorld(true);map.set(r.uuid,m);m.userData.native=r;
 }
 const camera=new THREE.PerspectiveCamera();camera.matrixWorld.fromArray(s.camera);camera.matrixWorldInverse.copy(camera.matrixWorld).invert();camera.projectionMatrix.fromArray(s.projection);camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
 const reference=new THREE.PerspectiveCamera(original?36:40,1,original?.001:.01,original?4:20);reference.position.set(...(original?[.225,.247,.528]:[0,2.8,3.6]));reference.lookAt(new THREE.Vector3(...(original?[.052,.058,.022]:[0,.22,0])));reference.updateMatrixWorld(true);if(defaultPose)close(s.camera,reference.matrixWorld.elements,1e-8);
 let fov=original?36:40;if(!original){group.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(group);let fitX=0,fitY=0;for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){const q=new THREE.Vector3(x,y,z).project(reference);fitX=Math.max(fitX,Math.abs(q.x));fitY=Math.max(fitY,Math.abs(q.y))}fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(20))*Math.max(1,fitX/(s.aspect*.95),fitY/.95)))}
 assert.ok(Math.abs(s.fov-fov)<1e-9,'exact source default fit FOV');const expected=new THREE.PerspectiveCamera(fov,s.aspect,original?.001:.01,original?4:20);close(s.projection,expected.projectionMatrix.elements,1e-9);
 if(!original){assert.ok(Math.abs(s.aspect-s.box.width/s.box.height)<1e-7);if(snapshot){assert.deepEqual(s.backing,s.framebuffer);assert.deepEqual(s.backing,[Math.floor(s.box.width*snapshot.viewport[2]),Math.floor(s.box.height*snapshot.viewport[2])]);}assert.ok(Math.abs(s.framebuffer[0]-s.backing[0])===0&&Math.abs(s.framebuffer[1]-s.backing[1])===0);assert.ok(s.fov>=40&&s.fov<180);assert.deepEqual(s.viewport,[0,0,...s.framebuffer]);}
 scenes++;return {group,camera,map}
}
function hit(s,model,x,y,h){
 const r=new THREE.Raycaster();r.setFromCamera(new THREE.Vector2(2*(x-s.box.x)/s.box.width-1,1-2*(y-s.box.y)/s.box.height),model.camera);
 const first=r.intersectObject(model.group,true).find(v=>v.object.visible);if(!h){assert.ok(!first,'native ray omitted geometry');return}
 assert.ok(first,'native claimed a missed ray');const q=first.object.userData.native;assert.equal(h.uuid,q.uuid);assert.equal(h.name,q.name);assert.equal(h.faceIndex,first.faceIndex);assert.deepEqual(h.action,q.action);close(h.point,first.point.toArray(),2e-7);assert.ok(Math.abs(h.distance-first.distance)<2e-7);
}
if(process.argv[2]==='--selftest'){
 const camera=new THREE.PerspectiveCamera(40,1.5,.01,20);camera.position.set(0,2.8,3.6);camera.lookAt(0,.22,0);camera.updateMatrixWorld(true);
 const s={id:'fez-h-model',camera:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),fov:40,aspect:1.5,box:{x:0,y:0,width:600,height:400},backing:[600,400],framebuffer:[600,400],viewport:[0,0,600,400],roster:specs.map((d,i)=>{const m=new THREE.Mesh(d.g);m.position.set(...d.at);m.rotation.x=d.rot;m.updateMatrix();d.g.computeBoundingBox();return {name:d.name,uuid:'modeled-'+i,position:dig(d.g.attributes.position),index:dig(d.g.index),action:d.action,box:[d.g.boundingBox.min.toArray(),d.g.boundingBox.max.toArray()],matrix:m.matrix.elements.slice(),visible:true}})};
 const model=geometry(s),p=new THREE.Vector3(-1.11,.114,.65).project(camera),x=(p.x+1)*300,y=(1-p.y)*200,ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(p.x,p.y),camera);const q=ray.intersectObject(model.group,true)[0],h={name:q.object.name,uuid:q.object.userData.native.uuid,action:q.object.userData.native.action,faceIndex:q.faceIndex,point:q.point.toArray(),distance:q.distance};hit(s,model,x,y,h);assert.deepEqual(h.action,['profile','reachable']);
 let negatives=0;for(const fn of [()=>hit(s,model,x,y,null),()=>hit(s,model,x,y,{...h,action:['zero',null]}),()=>hit(s,model,x,y,{...h,point:[0,0,0]}),()=>geometry({...s,roster:s.roster.map((r,i)=>i===0?{...r,position:{...r.position,sha256:'0'.repeat(64)}}:r)}),()=>geometry({...s,fov:75}),()=>geometry({...s,camera:s.camera.map((x,i)=>i===12?2:x)}),()=>geometry({...s,roster:s.roster.map((r,i)=>i===0?{...r,visible:false}:r)},{sensor:true})]){assert.throws(fn);negatives++}
 console.log(JSON.stringify({modeledPositive:2,modeledNegative:negatives}));process.exit(0)
}
for(const file of process.argv.slice(2)){
 const r=JSON.parse(readFileSync(file));
 for(const p of r.photos){const m=geometry(p.scene,p.before);for(const s of p.samples){assert.equal(s.owner,p.id);hit(p.scene,m,s.x,s.y,s.hit);samples++}}
 for(const p of r.rays){const m=geometry(p.scene,p.before);hit(p.scene,m,p.x,p.y,p.hit);assert.ok(p.hit.action);const z=geometry(p.afterScene,p.after);for(const n of p.nativePoints){hit(p.afterScene,z,n.x,n.y,n.hit);assert.deepEqual(n.hit.action,p.hit.action)}rays++}
 for(const p of r.roles){geometry(p.scene,p.before);geometry(p.afterScene,p.after)}
 for(const p of r.pointerStages??[]){geometry(p.scene,p.before,p.name==='drag');geometry(p.afterScene,p.after,false);if(p.name==='drag')assert.notDeepEqual(p.scene.camera,p.afterScene.camera);else assert.deepEqual(p.scene.camera,p.afterScene.camera)}
}
console.log(JSON.stringify({scenes,rays,samples,source:'independent pinned Three geometry and CPU ray'}));
