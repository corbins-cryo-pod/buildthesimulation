import {Matrix4,PerspectiveCamera,Raycaster,Texture,Vector3} from 'three';
import {pilotLayout} from '../src/lib/crystal-palace/pilot/layout.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {planAtriumGallery} from '../src/lib/crystal-palace/atrium-gallery.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';
import {createApprovedPalaceLayout} from '../src/lib/crystal-palace/table-layout.js';
import {createRoutes,drawRouteMap,pickMapStop,routePlan} from '../src/lib/crystal-palace/culture/routes.js';
import navigation from '../public/models/crystal-palace-vr/navigation.json' with {type:'json'};
import footprints from '../public/models/crystal-palace-vr/equipment-footprints.json' with {type:'json'};
import saved from '../src/lib/crystal-palace/approved-furniture-layout.json' with {type:'json'};
import controls from '../src/lib/crystal-palace/control-viewpoints.json' with {type:'json'};
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createEquipmentTargets} from '../src/lib/crystal-palace/equipment-targets.js';
import {hideLegacyBenchMeshes} from '../src/lib/crystal-palace/legacy-bench-removal.js';
import {foundryLayout,overlaps} from '../src/lib/crystal-palace/foundry/layout.js';
import {fixture} from './helpers/palace-workbench.mjs';
import {isJack} from '../src/lib/crystal-palace/assembly/state.js';
import {assemblyLayout,assemblyIds,isAssembly} from '../src/lib/crystal-palace/assembly/layout.js';

const plan=createApprovedPalaceLayout(footprints,navigation,controls,saved);
const layout={...navigation,atriumGallery:planAtriumGallery(navigation)};
const rows=plan.revisedFootprints.stations;
const nav=navigationFromData(layout,plan.sourceFootprints,plan,rows);
const pilot=pilotLayout(plan);
const foundry=foundryLayout(plan);
const assembly=assemblyLayout(plan,nav);
const mounts=assembly.revisedFootprints.stations;
const routes=createRoutes(pilot,nav,foundry,assembly);
const paths=routes.filter(isAssembly);
const stops=new Map(paths.flatMap(r=>r.stops.map(p=>[p.station,p])));

function world(id,u,y,v){
  const [x,z,,,yaw]=mounts[id];
  return new Vector3(x+u*Math.cos(yaw)+v*Math.sin(yaw),y,z-u*Math.sin(yaw)+v*Math.cos(yaw));
}

test('three assembly paths share the same stops without changing any earlier path',()=>{
  assert.deepEqual(routes.slice(0,-3),createRoutes(pilot,nav,foundry));
  assert.equal(assemblyLayout(assembly),assembly);
  assert.deepEqual(paths.map(r=>r.id),['package','bond','bench']);
  assert.deepEqual(paths.map(r=>r.stops.map(p=>p.station)),[
    ['04-07','08-04','08-01','08-06','08-08','08-09','08-11','08-12','09-03','01-01'],
    ['04-07','08-04','08-05','08-02','08-03','08-06','08-07','08-08','08-09','08-10','08-11','08-12'],
    ['08-12','09-03','09-02','09-04','09-07','09-08','09-09','09-10','09-11','09-12','09-01']
  ]);
  assert.deepEqual([...stops.keys()],assemblyIds);
  assert.deepEqual(mounts['01-01'],foundry.revisedFootprints.stations['01-01']);
  const visits=paths.flatMap(r=>r.stops);
  assert.equal(new Set(visits.map(p=>p.id)).size,visits.length);
  for(const p of visits){
    assert.ok(!p.blocked&&p.x===stops.get(p.station).x&&p.z===stops.get(p.station).z,p.station);
    assert.equal(nav.floorAt(p.x,p.z,p.y,.3),0,p.id);
  }
});

test('inserts have support and recover from obstructions without writing to the room',()=>{
  assert.equal(assembly.pilotBlocked.size,0);
  for(const id of assemblyIds){
    const [x,z,w,d,,,h]=mounts[id];
    if(h===0){
      assert.ok(!plan.extensions.some(box=>overlaps(mounts[id],box)),id);
    }else{
      assert.equal(h,.9);
      const corners=[[-w,d],[w,d],[w,-d],[-w,-d]].map(([u,v])=>{
        const p=world(id,u,h,v);
        return [p.x,p.z];
      });
      assert.ok(plan.supportsOutline(corners),id);
    }
    const [mx,mz]=plan.sourceFootprints.stations['16-08'];
    const moved=routePlan(plan,new Map([['16-08',new Matrix4().makeTranslation(x-mx,0,z-mz)]]));
    const changed=assemblyLayout(moved,nav);
    assert.ok(changed.pilotBlocked.has(id),id);
    assert.equal(changed.revisedFootprints.stations[id],rows[id]);
    for(const r of createRoutes(pilot,nav,foundry,changed).filter(isAssembly)){
      for(const p of r.stops){
        assert.equal(!!p.blocked,changed.pilotBlocked.has(p.station),p.id);
        if(p.blocked)assert.equal(p.x,undefined);
      }
    }
    assert.equal(assemblyLayout(plan,nav).pilotBlocked.size,0);
  }
});

test('moved floor tools cannot cross a partition or stand on a benchtop',()=>{
  const id='04-07';
  const [mx,mz]=plan.sourceFootprints.stations[id];
  const move=(x,z,y=0)=>routePlan(plan,new Map([[id,new Matrix4().makeTranslation(x-mx,y,z-mz)]]));
  for(const changed of [move(0,-4.2),move(8.5,1.56),move(0,0,.9)]){
    const result=assemblyLayout(changed,nav);
    assert.ok(result.pilotBlocked.has(id));
    assert.equal(result.revisedFootprints.stations[id],changed.revisedFootprints.stations[id]);
  }
  const clean=assemblyLayout(move(0,0),nav);
  assert.ok(!clean.pilotBlocked.has(id));
  assert.notDeepEqual(clean.revisedFootprints.stations[id],mounts[id]);
});

test('each operator aisle can be walked in both directions without teleporting',()=>{
  const aisles=[
    ['08-04','08-01','08-02','08-03','08-06'],
    ['08-09','08-10','08-11','08-12'],
    ['09-03','09-02','09-04'],
    ['09-07','09-08','09-09','09-10','09-11','09-12','09-01']
  ];
  for(const aisle of aisles)for(const path of [aisle,aisle.toReversed()]){
    let feet=stops.get(path[0]);
    for(const id of path.slice(1)){
      const next=stops.get(id);
      feet=nav.move(feet,next.x-feet.x,next.z-feet.z);
      assert.ok(Math.hypot(next.x-feet.x,next.z-feet.z)<.01,id);
    }
  }
});

// Sweep the work envelope of each station in metres, including the front
// corners of each fixture and off-axis controls at the top of the display.
function envelope(id,[,,w,d,,,base]){
  if(id==='01-01')return [.45,.94,1.47,-.02,.28];
  if(!base)return [.36,.96,1.45,d-.15,d+.08];
  if(id==='08-04')return [.39,.945,1.52,.03,.25];
  if(id.startsWith('08'))return [w-.02,.945,1.52,.03,.25];
  if(id==='09-03')return [.36,.945,1.51,.03,.25];
  return [w-.01,.945,1.46,.02,.24];
}

test('both seated and standing see the work envelope past surrounding Palace geometry',async()=>{
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'route-geometry',loadTexture:async()=>new Texture()}));
  const data=await readFile(new URL('../public/models/crystal-palace-vr/machines-grab.glb',import.meta.url));
  const {scene}=await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  const targets=createEquipmentTargets();
  targets.setDefaultPoses(plan.defaultPoses);
  hideLegacyBenchMeshes(scene);
  targets.register(scene);
  scene.traverse(o=>{if(assemblyIds.includes(o.userData.equipmentId))o.visible=false;});
  scene.updateMatrixWorld(true);
  const around=[];
  scene.traverseVisible(o=>{if(o.isMesh)around.push(o);});
  const camera=new PerspectiveCamera(66,4/3,.035,200);
  for(const [id,p] of stops){
    const [w,lo,hi,back,front]=envelope(id,mounts[id]);
    for(const h of [1.16,1.64]){
      camera.position.set(p.x,h,p.z);
      camera.lookAt(p.x-Math.sin(p.yaw)*p.aimRange,p.aimHeight,p.z-Math.cos(p.yaw)*p.aimRange);
      camera.updateMatrixWorld();
      for(const u of [-w,-w/2,0,w/2,w]){
        const seat=world(id,u,lo,front),close=nav.move(p,seat.x-p.x,seat.z-p.z);
        assert.ok(Math.hypot(close.x-seat.x,close.z-seat.z)<.50,id+' approach');
        for(const v of [back,(back+front)/2,front])for(const y of [lo,hi]){
          const target=world(id,u,y,v),dir=target.clone().sub(camera.position);
          const distance=dir.length(),screen=target.project(camera);
          assert.ok(Math.max(Math.abs(screen.x),Math.abs(screen.y))<.94,id+' view');
          assert.ok(distance<2.2,id+' ray range');
          assert.equal(nav.blocksGrab(camera.position,dir.normalize(),distance),false,id+' architecture');
          const hits=new Raycaster(camera.position,dir,.01,distance-.002).intersectObjects(around,false);
          assert.equal(hits.length,0,id+' blocked by '+hits[0]?.object.name);
        }
      }
    }
  }
});

// Exercise the real collider meshes, including the XR route card. Dropping
// a probe competes with other jacks, a sample with other seats, and a press
// with controls, panel magnifiers and visible grips.
function channel(mesh){
  const socket='Socket · ';
  if(!mesh.name.startsWith(socket))return 'press';
  return isJack(mesh.name.slice(socket.length))?'jack':'seat';
}
for(const height of [1.16,1.64])test('both eye rays reach all loaded controls and sockets at '+height+' m',t=>{
  const {room,step,scene}=fixture(t,true,height,'package');
  const camera=new PerspectiveCamera(66,4/3,.035,200);
  const visited=new Set();
  for(const route of paths)for(const [i,p] of route.stops.entries()){
    if(visited.has(p.station))continue;
    visited.add(p.station);
    room.start(route.id,i);step(2);
    const targets=[],base=world(p.station,0,mounts[p.station][6],0);
    let station;
    scene.traverseVisible(m=>{
      if(m.isGroup&&m.name.endsWith(' · '+p.station)&&m.position.distanceTo(base)<.001)station=m;
      if(m.isMesh&&(/^(Control|Grip|Socket) · /.test(m.name)||m.material.map?.image?.refresh))targets.push(m);
    });
    assert.ok(station,p.station+' missing');
    const local=targets.filter(m=>station.getObjectById(m.id));
    assert.ok(local.length,p.station+' has no active controls');
    for(const side of [-.033,.033]){
      camera.position.set(p.x+side*Math.cos(p.yaw),height,p.z-side*Math.sin(p.yaw));
      camera.rotation.set(Math.atan2(p.aimHeight-height,p.aimRange),p.yaw,0,'YXZ');
      camera.updateMatrixWorld();
      for(const target of local){
        const pos=target.getWorldPosition(new Vector3()),v=pos.clone().project(camera);
        const label=p.station+' · '+target.name;
        assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y))<.94,label+' outside view');
        const direction=pos.sub(camera.position).normalize();
        const ray=new Raycaster(camera.position,direction,.01,2.3);
        const hits=ray.intersectObjects(targets.filter(m=>channel(m)===channel(target)),false);
        assert.equal(hits[0]?.object.id,target.id,label+' blocked by '+hits[0]?.object.name);
        assert.ok(!nav.blocksGrab(camera.position,direction,hits[0].distance),label+' through wall');
      }
    }
  }
});

test('numbered targets, legend and operator marker stay legible at every landing',()=>{
  const labels=[],here=[];
  const ctx=new Proxy({
    fillText:(s,x,y)=>labels.push({s,x,y}),
    arc:(x,y,r)=>{if(r===9)here.push({x,y});}
  },{get:(o,k)=>o[k]??(()=>{})});
  const canvas={getContext:()=>ctx};
  const hit=p=>pickMapStop(canvas,{x:p.x/canvas.width,y:1-p.y/canvas.height});
  for(const route of paths){
    for(const [index,feet] of route.stops.entries()){
      labels.length=here.length=0;
      const view={plan:assembly,layout,route,index,feet};
      assert.ok(drawRouteMap(canvas,view));
      assert.ok(!drawRouteMap(canvas,view));
      for(const [i,p] of route.stops.entries()){
        const marker=labels.find(l=>l.s===String(i+1)&&l.x<580);
        assert.equal(hit(marker),i);
        assert.equal(hit(labels.find(l=>l.s===p.label)),i);
        assert.ok(Math.hypot(marker.x-here[0].x,marker.y-here[0].y)>=28,p.id+' marker');
      }
    }
  }
});
