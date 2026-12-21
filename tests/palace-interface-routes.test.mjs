import {isJack as rackPort} from '../src/lib/crystal-palace/assembly/state.js';
import {isJack as labPort} from '../src/lib/crystal-palace/interface/state.js';
import {fixture} from './helpers/palace-workbench.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PerspectiveCamera,Raycaster,Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createEquipmentTargets} from '../src/lib/crystal-palace/equipment-targets.js';
import {hideLegacyBenchMeshes} from '../src/lib/crystal-palace/legacy-bench-removal.js';
import {createApprovedPalaceLayout} from '../src/lib/crystal-palace/table-layout.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';
import {planAtriumGallery} from '../src/lib/crystal-palace/atrium-gallery.js';
import {createRoutes,drawRouteMap,pickMapStop} from '../src/lib/crystal-palace/culture/routes.js';
import {pilotLayout} from '../src/lib/crystal-palace/pilot/layout.js';
import {foundryLayout,supported,overlaps} from '../src/lib/crystal-palace/foundry/layout.js';
import {assemblyLayout} from '../src/lib/crystal-palace/assembly/layout.js';
import {interfaceLayout,interfaceView,isInterface,interfaceIds} from '../src/lib/crystal-palace/interface/layout.js';
import navigation from '../public/models/crystal-palace-vr/navigation.json' with {type:'json'};
import footprints from '../public/models/crystal-palace-vr/equipment-footprints.json' with {type:'json'};
import saved from '../src/lib/crystal-palace/approved-furniture-layout.json' with {type:'json'};
import controls from '../src/lib/crystal-palace/control-viewpoints.json' with {type:'json'};

const plan=createApprovedPalaceLayout(footprints,navigation,controls,saved);
const layout={...navigation,atriumGallery:planAtriumGallery(navigation)};
const rows=plan.revisedFootprints.stations;
const nav=navigationFromData(layout,plan.sourceFootprints,plan,rows);
const prior=[pilotLayout(plan),nav,foundryLayout(plan),assemblyLayout(plan,nav)];
const zone=id=>interfaceLayout(plan,nav,id);
const routes=createRoutes(...prior,zone);
const paths=routes.filter(isInterface);
const kits=Object.fromEntries(paths.map(p=>[p.id,zone(p.id)]));
const {record,stage,print,flow,service,gallery}=kits;
const key=p=>p.station;
const stops=new Map(paths.flatMap(r=>r.stops.map(p=>[key(p),p])));
const seat=id=>kits[paths.find(r=>r.stops.some(p=>key(p)===id)).id].revisedFootprints.stations[id];
function point(id,u,y,v){
  const [x,z,,,a]=seat(id);
  return new Vector3(x+u*Math.cos(a)+v*Math.sin(a),y,z-u*Math.sin(a)+v*Math.cos(a));
}

test('six work routes add 47 instruments, the returning plate and the existing source meter',()=>{
  assert.deepEqual(routes.slice(0,-6),createRoutes(...prior));
  assert.deepEqual(paths.map(p=>p.id),['record','stage','print','flow','service','gallery']);
  assert.deepEqual(paths.map(p=>p.stops.length),[9,11,9,4,8,8]);
  assert.deepEqual([...stops.keys()],interfaceIds);
  assert.equal(stops.size,48);
  assert.equal(new Set(paths.flatMap(r=>r.stops.map(p=>p.id))).size,49);
  assert.deepEqual(print.revisedFootprints,flow.revisedFootprints);
  assert.equal(paths[0].stops.at(-1).station,'09-03');
  assert.equal(paths[0].stops[0].station,'10-11');
  for(const r of paths){
    const kit=kits[r.id],mounted=kit.revisedFootprints.stations;
    assert.equal(kit.pilotBlocked.size,0,r.id);
    assert.equal(interfaceLayout(kit,nav,r.id),kit);
    for(const p of r.stops){
      const id=p.station,row=mounted[id];
      assert.equal(p.blocked,undefined,id);
      assert.equal(nav.floorAt(p.x,p.z,p.y,.30),0,id);
      assert.equal(row[6],.9);
      assert.ok(supported(plan,row),id);
      assert.ok(Math.abs(Math.hypot(p.x-row[0],p.z-row[1])-interfaceView(id)[1])<.001,id);
      for(const [k,other] of Object.entries(mounted))if(id!==k)assert.ok(!overlaps(row,other),id+' overlaps '+k);
    }
  }
  for(const kit of [record,stage,print,service,gallery]){
    assert.equal(kit.revisedFootprints.stations['07-01'],rows['07-01']);
  }
});

test('a moved exhibit can block a station without renumbering any routes or corrupting the room',()=>{
  for(const {id,stops} of paths){
    const target=stops[0].station;
    const revisedFootprints={...plan.revisedFootprints,stations:{...rows,'07-01':seat(target)}};
    const moved={...plan,revisedFootprints};
    const next=createRoutes(...prior,k=>interfaceLayout(moved,nav,k)).find(r=>r.id===id);
    assert.deepEqual(next.stops.map(s=>s.id),stops.map(s=>s.id));
    assert.ok(next.stops[0].blocked,target);
    assert.equal(next.stops[0].x,undefined);
    assert.equal(next.stops.at(1).station,stops.at(1).station);
    assert.equal(zone(id).pilotBlocked.size,0);
  }
});

test('the jig stays out of a neighbouring tool’s hand space, even if the two housings would clear',()=>{
  const id='10-11',p=point(id,0,1.05,.39);
  const housing=[p.x,p.z,.045,.04,seat(id)[4],1.38,.90];
  assert.ok(!overlaps(housing,seat(id)));
  const revisedFootprints={...plan.revisedFootprints,stations:{...rows,'10-05':housing}};
  const moved=interfaceLayout({...plan,revisedFootprints},nav,'record');
  assert.ok(moved.pilotBlocked.has(id));
  assert.equal(moved.revisedFootprints.stations[id],rows[id]);
  assert.ok(!moved.pilotBlocked.has('09-03'));
});

test('walk the contiguous bench runs in both directions, including the board transfer from the SMU',()=>{
  const ids=paths.map(r=>r.stops.map(key));
  const aisles=[
    ['09-03',...ids[0].slice(0,4)],ids[0].slice(4,6),ids[0].slice(6,8),
    ids[1].slice(0,8),ids[1].slice(8),ids[2].slice(0,8),ids[3],ids[4],ids[5].slice(0,5),ids[5].slice(5)
  ];
  for(const aisle of aisles)for(const order of [aisle,aisle.toReversed()]){
    let at=stops.get(order[0]);
    for(const next of order.slice(1)){
      const p=stops.get(next);
      at=nav.move(at,p.x-at.x,p.z-at.z);
      assert.ok(Math.hypot(p.x-at.x,p.z-at.z)<.01,next);
    }
  }
});

test('standing and seated arms reach every work surface and both eye heights clear the original equipment',async()=>{
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'route-geometry',loadTexture:async()=>new Texture()}));
  const data=await readFile(new URL('../public/models/crystal-palace-vr/machines-grab.glb',import.meta.url));
  const {scene}=await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  const targets=createEquipmentTargets();
  targets.setDefaultPoses(plan.defaultPoses);
  hideLegacyBenchMeshes(scene);targets.register(scene);scene.updateMatrixWorld(true);
  const camera=new PerspectiveCamera(66,4/3,.035,200);
  const meshes=[];
  scene.traverseVisible(o=>{
    if(!o.isMesh)return;
    let id;
    for(let p=o;p;p=p.parent)if(p.userData.equipmentId)id=p.userData.equipmentId;
    meshes.push({o,id});
  });
  for(const {id:route,stops} of paths){
    const mounted=kits[route].revisedFootprints.stations;
    const around=meshes.filter(({id})=>mounted[id]===rows[id]).map(({o})=>o);
    for(const p of stops){
      const id=p.station;
      const [w,lo,hi,back,front]=id==='09-03'?[.36,.945,1.51,.03,.25]:[.30,.94,1.54,-.22,.22];
      for(const h of [1.16,1.64]){
        camera.position.set(p.x,h,p.z);
        camera.lookAt(p.x-Math.sin(p.yaw)*p.aimRange,p.aimHeight,p.z-Math.cos(p.yaw)*p.aimRange);
        camera.updateMatrixWorld();
        for(const u of [-w,-w/2,0,w/2,w]){
          const part=point(id,u,lo,front),close=nav.move(p,part.x-p.x,part.z-p.z);
          assert.ok(Math.hypot(close.x-part.x,close.z-part.z)<.50,id+' reach');
          for(const v of [back,(back+front)/2,front])for(const y of [lo,hi]){
            const end=point(id,u,y,v),dir=end.clone().sub(camera.position),dist=dir.length(),uv=end.project(camera);
            assert.ok(Math.max(Math.abs(uv.x),Math.abs(uv.y))<.94,id+' view');
            assert.ok(dist<2.2,id+' ray range');
            assert.ok(!nav.blocksGrab(camera.position,dir.normalize(),dist),id+' wall');
            const hits=new Raycaster(camera.position,dir,.01,dist-.002).intersectObjects(around,false);
            assert.equal(hits.length,0,id+' blocked by '+hits[0]?.object.name);
          }
        }
      }
    }
  }
});

test('map selection reaches every stop from the marker and the legend, including both visits to the inspection platen',()=>{
  const labels=[],here=[];
  const ctx=new Proxy({
    fillText:(s,x,y)=>labels.push({s,x,y}),
    arc:(x,y,r)=>{if(r===9)here.push({x,y});}
  },{get:(o,k)=>o[k]??(()=>{})});
  const canvas={getContext:()=>ctx};
  const hit=p=>pickMapStop(canvas,{x:p.x/canvas.width,y:1-p.y/canvas.height});
  for(const route of paths)for(const [index,feet] of route.stops.entries()){
    labels.length=here.length=0;
    const view={plan:kits[route.id],layout,route,index,feet};
    assert.ok(drawRouteMap(canvas,view));
    assert.ok(!drawRouteMap(canvas,view));
    for(const [i,p] of route.stops.entries()){
      const marker=labels.find(l=>l.s===String(i+1)&&l.x<580);
      assert.equal(hit(marker),i);
      assert.equal(hit(labels.find(l=>l.s===p.label)),i);
      assert.ok(Math.hypot(marker.x-here[0].x,marker.y-here[0].y)>=28,p.id+' marker');
    }
  }
});

// Buttons and grips compete on press. Releasing a lead and releasing a part
// use separate sets of receivers. Test both eye offsets against actual meshes.
function channel(m){
  if(!m.name.startsWith('Socket · '))return 'press';
  const id=m.name.slice('Socket · '.length);
  return rackPort(id)||labPort(id)?'port':'nest';
}
for(const height of [1.16,1.62,1.64])test('full XR collider selection with both eyes at '+height+' m',t=>{
  const {room,step,scene}=fixture(t,true,height,paths[0].id);
  const camera=new PerspectiveCamera(66,4/3,.035,200);
  const visited=new Set();
  for(const route of paths)for(const [i,p] of route.stops.entries()){
    const id=p.station;
    if(visited.has(id))continue;
    visited.add(id);
    room.start(route.id,i);step(3);
    const targets=[],base=point(id,0,seat(id)[6],0);
    let station;
    scene.traverseVisible(m=>{
      if(m.isGroup&&m.name.endsWith(' · '+id)&&m.position.distanceTo(base)<.001)station=m;
      if(m.isMesh&&(/^(Control|Grip|Socket) · /.test(m.name)||m.material.map?.image?.refresh))targets.push(m);
    });
    assert.ok(station,id+' missing');
    const local=targets.filter(m=>station.getObjectById(m.id));
    assert.ok(local.length,id+' has no active controls');
    for(const side of [-.033,0,.033]){
      camera.position.set(p.x+side*Math.cos(p.yaw),height,p.z-side*Math.sin(p.yaw));
      camera.rotation.set(Math.atan2(p.aimHeight-height,p.aimRange),p.yaw,0,'YXZ');
      camera.updateMatrixWorld();
      for(const target of local){
        // Avoid a numerically ambiguous hit on the diagonal shared by the
        // two triangles of an instrument display. Use exact grip centres.
        const pos=target.localToWorld(new Vector3(target.geometry.type==='PlaneGeometry'?.001:0,0,0));
        const v=pos.clone().project(camera);
        const label=id+' · '+target.name;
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
