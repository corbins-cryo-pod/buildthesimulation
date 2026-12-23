import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {after,test} from 'node:test';
import {gunzipSync} from 'node:zlib';
import {Box3,Group,Matrix4,PerspectiveCamera,Raycaster,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import footprints from '../public/models/crystal-palace-vr/equipment-footprints.json' with {type:'json'};
import {instrumentDefinition,stationIds} from '../src/lib/crystal-palace/instrument-definitions.js';
import {extractChassis,installChassis,support} from '../src/lib/crystal-palace/instrument-chassis.js';
import {phaseView} from '../src/lib/crystal-palace/register/phase-view.js';
import {foundryView} from '../src/lib/crystal-palace/foundry/layout.js';

// Build the real phase assemblies and load the real compressed GLBs. Only
// canvas painting, image decoding and HTTP delivery are replaced in Node.
function canvas(){
  const context=new Proxy({
    measureText:s=>({width:String(s).length*9}),
    createLinearGradient:()=>({addColorStop(){}}),
    createRadialGradient:()=>({addColorStop(){}})
  },{get:(obj,k)=>obj[k]??(()=>{})});
  return context.canvas={getContext:()=>context,width:768,height:432};
}
for(const [name,value] of Object.entries({
  document:{createElement:canvas},self:globalThis,createImageBitmap:async()=>({close(){}})
})){
  const old=Object.getOwnPropertyDescriptor(globalThis,name);
  Object.defineProperty(globalThis,name,{value,configurable:true});
  after(()=>old?Object.defineProperty(globalThis,name,old):delete globalThis[name]);
}
const ids=['02-01','02-03','02-10','03-01','03-03','04-01','04-06'];
const file=id=>readFileSync(new URL('../public'+instrumentDefinition(id).model,import.meta.url));
const originalFetch=globalThis.fetch;
function serve(t,id,response){
  let count=0;
  t.mock.method(globalThis,'fetch',(url,options)=>{
    if(String(url).startsWith('blob:'))return originalFetch(url,options);
    assert.equal(url,instrumentDefinition(id).model);
    count++;
    return response(options);
  });
  return ()=>count;
}

test('only registered hybrid stations receive replacement supports',()=>{
  assert.deepEqual(stationIds.filter(id=>instrumentDefinition(id).chassis),ids);
  assert.deepEqual(stationIds.filter(id=>instrumentDefinition(id).assembly==='hybrid'),ids);
  const parent=new Group();
  assert.equal(support({},'02-08',parent,0,0),parent);
  assert.equal(parent.children.length,0);
});

for(const id of ids)test(id+' retains the original chassis geometry, materials, scale and footprint',async()=>{
  const {chassis}=instrumentDefinition(id);
  const bytes=gunzipSync(file(id));
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  const [x,y,z,a,,c]=scene.userData.equipmentBounds;
  const toFloor=new Matrix4().makeTranslation(-(x+a)/2,-y,-(z+c)/2);
  const frame=extractChassis(id,scene);
  assert.ok(frame);
  assert.ok(frame.userData.parts>=chassis.required.length);
  const [,,halfWidth,halfDepth]=footprints.stations[id];
  const box=new Box3().setFromObject(frame);
  assert.ok(Math.abs(box.min.y)<.0001,id+' rests on the floor');
  assert.ok(box.min.x>=-halfWidth-.0001&&box.max.x<=halfWidth+.0001);
  assert.ok(box.min.z>=-halfDepth-.0001&&box.max.z<=halfDepth+.0001);
  const names=new Set();
  for(const copy of frame.children){
    if(copy.name==='Workflow mounting bracket')continue;
    const source=scene.getObjectByName(copy.name);
    assert.ok(source?.isMesh&&chassis.select.test(copy.name),copy.name);
    assert.equal(copy.geometry,source.geometry);
    assert.equal(copy.material,source.material);
    assert.ok(copy.matrix.equals(toFloor.clone().multiply(source.matrixWorld)),copy.name);
    assert.ok(new Box3().setFromObject(copy).max.y<=chassis.limit+.0001);
    names.add(copy.name);
  }
  assert.equal(names.size,frame.userData.parts);
  for(const key of chassis.required)assert.ok(names.has(key),key);
  scene.getObjectByName(chassis.required[0]).visible=false;
  assert.equal(extractChassis(id,scene),null);
});

// Check that a new base does not obstruct or relocate any registered target.
// The Phase I film route has a different approach and a shorter enclosure.
function checkSightlines(id,part,frame,entries,poses,film){
  part.updateMatrixWorld(true);
  const [ex,ez,tx,ty,tz]=film?[0,1.59,0,1.27,.49]:foundryView(id,footprints.stations[id]);
  for(const height of [1.16,1.62]){
    const camera=new PerspectiveCamera(66,1.5,.02,20);
    camera.position.set(ex,height,ez);
    camera.lookAt(tx,ty,tz);
    camera.updateMatrixWorld(true);
    for(const {mesh,label} of entries){
      assert.ok(part.getObjectById(mesh.id)===mesh&&mesh.matrixWorld.equals(poses.get(mesh)),label);
      const p=mesh.getWorldPosition(new Vector3());
      const q=p.clone().project(camera);
      assert.ok(q.z>0&&q.z<1&&Math.max(Math.abs(q.x),Math.abs(q.y))<1,label+' outside view');
      const r=new Raycaster(camera.position,p.clone().sub(camera.position).normalize(),.001,p.distanceTo(camera.position)-.00001);
      assert.equal(r.intersectObject(frame,true).length,0,label+' occluded at '+height+' m');
    }
  }
}
for(const id of ids)for(const visit of instrumentDefinition(id).routes){
  test(id+' · '+visit.key+' replaces its support once and leaves controls visible at both eye heights',async t=>{
    const {part,entries}=phaseView(id,visit);
    const mount=part.getObjectByName('Support · '+id);
    assert.ok(mount&&entries.length);
    const film=visit.group==='Phase I';
    assert.equal(mount.userData.variant,film?'film':'device');
    const fallback=mount.children[0],disposed=new Set();
    fallback.traverse(n=>n.geometry?.addEventListener('dispose',()=>disposed.add(n.geometry)));
    part.updateMatrixWorld(true);
    const poses=new Map(entries.map(e=>[e.mesh,e.mesh.matrixWorld.clone()]));
    const calls=serve(t,id,()=>new Response(file(id)));
    assert.equal(await installChassis(part,id,()=>false),true);
    assert.equal(await installChassis(part,id,()=>false),false);
    assert.equal(calls(),1);
    assert.equal(fallback.parent,null);
    assert.ok(disposed.size);
    part.traverse(n=>assert.ok(!disposed.has(n.geometry),'retained mesh lost its geometry'));
    assert.equal(mount.children.length,1);
    const frame=mount.children[0];
    assert.equal(frame.name,'Installed chassis · '+id);
    assert.equal(part.getObjectsByProperty('name',frame.name).length,1);
    const box=new Box3().setFromObject(frame);
    assert.ok(Math.abs(box.min.y)<.0001);
    if(id==='03-03')assert.ok(Math.abs(box.max.y-(film?.698:.9))<.0001);
    checkSightlines(id,part,frame,entries,poses,film);
  });
}

test('failed, cancelled and concurrent chassis requests preserve one valid support',async t=>{
  const id='02-01',part=new Group();
  const fallback=support({inspection:true},id,part,.9,.5);
  const mount=fallback.parent;
  let response=()=>new Response(null,{status:404});
  serve(t,id,()=>response());
  const install=(cancelled=()=>false)=>installChassis(part,id,cancelled);
  const intact=()=>{
    assert.equal(mount.children.length,1);
    assert.equal(mount.children[0],fallback);
    assert.ok(!mount.userData.installed);
  };
  await assert.rejects(install(),/No chassis/);
  intact();
  response=()=>new Response(file('02-10'));
  assert.equal(await install(),false,'unrelated GLB must not replace the base');
  intact();
  response=()=>new Response(file(id));
  assert.equal(await install(()=>true),false);
  intact();
  let checks=0;
  assert.equal(await install(()=>++checks===2),false,'cancel after parsing');
  intact();
  // A cache or server may already have decompressed the response body.
  response=()=>new Response(gunzipSync(file(id)));
  assert.deepEqual((await Promise.all([install(),install()])).sort(),[false,true]);
  assert.equal(mount.children.length,1);
  assert.equal(mount.children[0].name,'Installed chassis · '+id);
});
