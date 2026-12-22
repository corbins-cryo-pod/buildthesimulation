import test from 'node:test';
import * as kit from '../public/simulations/foundry/probe-bench.js';
import {fixture} from './helpers/palace-workbench.mjs';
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
import {reliabilityIds,isReliability} from '../src/lib/crystal-palace/reliability/layout.js';
import {supported,overlaps} from '../src/lib/crystal-palace/foundry/layout.js';
import {interfaceLayout,interfaceView} from '../src/lib/crystal-palace/interface/layout.js';
import navigation from '../public/models/crystal-palace-vr/navigation.json' with {type:'json'};
import footprints from '../public/models/crystal-palace-vr/equipment-footprints.json' with {type:'json'};
import saved from '../src/lib/crystal-palace/approved-furniture-layout.json' with {type:'json'};
import controls from '../src/lib/crystal-palace/control-viewpoints.json' with {type:'json'};

const plan=createApprovedPalaceLayout(footprints,navigation,controls,saved);
const layout={...navigation,atriumGallery:planAtriumGallery(navigation)};
const rows=plan.revisedFootprints.stations;
const nav=navigationFromData(layout,plan.sourceFootprints,plan,rows);
const routes=p=>createRoutes(plan,nav,null,null,null,null,id=>interfaceLayout(p,nav,id)).filter(isReliability);
const paths=routes(plan);
const kits=Object.fromEntries(paths.map(r=>[r.id,interfaceLayout(plan,nav,r.id)]));
const row=(route,id)=>kits[route.id].revisedFootprints.stations[id];
function point([x,z,,,a],u,y,v){
  return new Vector3(x+u*Math.cos(a)+v*Math.sin(a),y,z-u*Math.sin(a)+v*Math.cos(a));
}

test('all 26 Zone 14 and 15 devices mount on unobstructed desks with an open aisle',()=>{
  assert.deepEqual(paths.map(r=>r.id),['durability','materials','register','sensory']);
  assert.deepEqual(paths.map(r=>r.stops.length),[3,9,9,5]);
  assert.deepEqual(paths.flatMap(r=>r.stops.map(p=>p.station)),reliabilityIds);
  assert.deepEqual(reliabilityIds.toSorted(),Object.keys(rows).filter(k=>/^(14|15)-/.test(k)).sort());
  for(const route of paths){
    const kit=kits[route.id],mounted=kit.revisedFootprints.stations;
    assert.equal(kit.pilotBlocked.size,0,route.id);
    assert.equal(interfaceLayout(kit,nav,route.id),kit);
    for(const [k,v] of Object.entries(rows))if(!route.stops.some(p=>p.station===k))assert.equal(mounted[k],v);
    for(const [i,p] of route.stops.entries()){
      const id=p.station,r=mounted[id];
      assert.equal(p.blocked,undefined,id);
      assert.equal(nav.floorAt(p.x,p.z,p.y,.30),0,id);
      assert.equal(r[6],.9);
      assert.ok(supported(plan,r),id);
      assert.ok(Math.abs(Math.hypot(p.x-r[0],p.z-r[1])-interfaceView(id)[1])<.001,id);
      for(const [k,other] of Object.entries(mounted))if(id!==k)assert.ok(!overlaps(r,other),id+' overlaps '+k);
      // The MRI station begins a second bench. Every other consecutive
      // pair permits continuous walking in both directions, including IR.
      if(!i||id==='15-05')continue;
      const q=route.stops[i-1];
      for(const [from,to] of [[p,q],[q,p]]){
        const at=nav.move(from,to.x-from.x,to.z-from.z);
        assert.ok(Math.hypot(to.x-at.x,to.z-at.z)<.01,from.station+' to '+to.station);
      }
    }
  }
});

test('furniture edits close the affected station without changing its address or its neighbors',()=>{
  for(const path of paths){
    const target=path.stops[0].station;
    const revisedFootprints={...plan.revisedFootprints,stations:{...rows,'07-01':row(path,target)}};
    const next=routes({...plan,revisedFootprints}).find(r=>r.id===path.id);
    assert.deepEqual(next.stops.map(s=>s.id),path.stops.map(s=>s.id));
    assert.deepEqual(next.stops.filter(s=>s.blocked).map(p=>p.station),[target]);
    assert.equal(kits[path.id].pilotBlocked.size,0);
  }
});

test('both eye heights clear the approved instrument housings and can approach every front panel',async()=>{
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'route-geometry',loadTexture:async()=>new Texture()}));
  const data=await readFile(new URL('../public/models/crystal-palace-vr/machines-grab.glb',import.meta.url));
  const {scene}=await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  const targets=createEquipmentTargets();
  targets.setDefaultPoses(plan.defaultPoses);
  hideLegacyBenchMeshes(scene);targets.register(scene);scene.updateMatrixWorld(true);
  const meshes=[];
  scene.traverseVisible(o=>{
    if(!o.isMesh)return;
    let id;
    for(let p=o;p;p=p.parent)if(p.userData.equipmentId)id=p.userData.equipmentId;
    meshes.push({o,id});
  });
  const camera=new PerspectiveCamera(66,4/3,.035,200);
  for(const route of paths){
    const around=meshes.filter(({id})=>row(route,id)===rows[id]).map(({o})=>o);
    for(const p of route.stops){
      const id=p.station,r=row(route,id);
      for(const u of [-.30,-.15,0,.15,.30]){
        const part=point(r,u,.94,.22),close=nav.move(p,part.x-p.x,part.z-p.z);
        assert.ok(Math.hypot(close.x-part.x,close.z-part.z)<.50,id+' reach');
        for(const h of [1.16,1.64]){
          camera.position.set(p.x,h,p.z);
          camera.rotation.set(Math.atan2(p.aimHeight-h,p.aimRange),p.yaw,0,'YXZ');
          camera.updateMatrixWorld();
          for(const v of [-.22,0,.22])for(const y of [.94,1.54]){
            const end=point(r,u,y,v),dir=end.clone().sub(camera.position),dist=dir.length(),uv=end.project(camera);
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

test('both the map and its legend reach every landing, including the transfer between registration benches',()=>{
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

// Grips, displays, dials and the route card compete for the initial press.
// During a release the pilot instead accepts the nearest socket. Check each
// channel with the real meshes, including a carrier parked on every stage.
function checkRays(scene,route,p,height){
  const targets=[],base=point(row(route,p.station),0,.9,0);
  let device;
  scene.traverseVisible(m=>{
    if(m.isGroup&&m.name.endsWith(' · '+p.station)&&m.position.distanceTo(base)<.001)device=m;
    if(m.isMesh&&(/^(Control|Grip|Socket) · /.test(m.name)||m.material.map?.image?.refresh))targets.push(m);
  });
  assert.ok(device,p.station+' missing');
  assert.ok(targets.some(m=>m.name==='Reliability route card'));
  const local=targets.filter(m=>device.getObjectById(m.id));
  const socket=m=>m.name.startsWith('Socket · ');
  assert.ok(local.some(m=>m.name==='Socket · img-'+p.station));
  assert.ok(local.some(m=>m.material.map?.image?.refresh),p.station+' screen');
  assert.ok(local.some(m=>m.name.startsWith('Control · ')),p.station+' controls');
  // A pickable display can still be hidden behind a shield. Probe the
  // edges of the actual raster against opaque geometry as well.
  const housing=[];
  device.traverseVisible(m=>{
    if(m.isMesh&&m.material.visible&&!m.material.transparent)housing.push(m);
  });
  const eye=new Vector3(p.x,height,p.z);
  for(const panel of local.filter(m=>m.material.map?.image?.refresh)){
    const {width:w,height:h}=panel.geometry.parameters;
    for(const u of [-.45,.45])for(const v of [-.45,.45]){
      const dir=panel.localToWorld(new Vector3(u*w,v*h,0)).sub(eye);
      const ray=new Raycaster(eye,dir.clone().normalize(),.01,dir.length()-.001);
      const [hit]=ray.intersectObjects(housing,false);
      assert.ok(!hit,p.station+' display behind '+hit?.object.parent.name+' at '+height+' m');
    }
  }
  const camera=new PerspectiveCamera(66,4/3,.035,200);
  for(const side of [-.11,-.033,0,.033,.11]){
    camera.position.set(p.x+side*Math.cos(p.yaw),height,p.z-side*Math.sin(p.yaw));
    camera.rotation.set(Math.atan2(p.aimHeight-height,p.aimRange),p.yaw,0,'YXZ');
    camera.updateMatrixWorld();
    const from=camera.position.clone();
    if(Math.abs(side)>.10)from.add(new Vector3(-.12*Math.sin(p.yaw),-.18,-.12*Math.cos(p.yaw)));
    for(const target of local){
      // Offset a millimetre from the shared triangle edge on a plane.
      const pos=target.localToWorld(new Vector3(target.geometry.type==='PlaneGeometry'?.001:0,0,0));
      const uv=pos.clone().project(camera),label=p.station+' · '+target.name+' at '+height+' / '+side;
      assert.ok(Math.max(Math.abs(uv.x),Math.abs(uv.y))<.94,label+' outside view');
      const direction=pos.sub(from).normalize(),ray=new Raycaster(from,direction,.01,2.3);
      const [hit]=ray.intersectObjects(targets.filter(m=>socket(m)===socket(target)),false);
      assert.equal(hit?.object.id,target.id,label+' blocked by '+hit?.object.name);
      assert.ok(!nav.blocksGrab(from,direction,hit.distance),label+' through wall');
    }
  }
}

const transfers={
  durability:[['dur-ref',[0,1,2]]],
  materials:[['mat-strip',[0,1,5]],['mat-disc',[2,3,4]],['mat-pan',[6,7,8]]],
  register:[['reg-phantom',[0,1,2,3,4,5,6,7,8]]],
  sensory:[['sense-ref',[0,1,2,3,4]]]
};
for(const height of [1.16,1.62,1.64])test('XR grips, locks, controls and displays at '+height+' m',async t=>{
  const {room,step,scene,hand,note}=fixture(t,true,height,'durability');
  const left=hand(),right=hand();
  for(const route of paths)await t.test(route.id,()=>{
    room.command(route.id);step();
    const visited=new Set();
    for(const [part,indices] of transfers[route.id]){
      const grip='Grip · '+part;
      room.command(indices[0]);step();
      checkRays(scene,route,route.stops[indices[0]],height);
      for(const i of indices){
        const p=route.stops[i],slot='img-'+p.station;
        visited.add(p.station);
        assert.ok(left.grip(grip));
        assert.ok(room.holding,p.station+' · '+note());
        room.command(i);step();
        assert.ok(room.holding,p.station+' lost '+part);
        left.drop('Socket · '+slot);
        assert.equal(scene.getObjectByName(grip).parent.parent.name,'Seat · '+slot,p.station+' · '+note());
        checkRays(scene,route,p,height);
        const lock='Control · '+route.id+':'+p.station+':lock';
        assert.ok(right.tap(lock));step();
        left.grip(grip);
        assert.equal(room.holding,false,p.station+' released a locked part');
        room.drop(left.k,true);
        assert.ok(right.tap(lock));step();
      }
    }
    assert.deepEqual(visited,new Set(route.stops.map(p=>p.station)));
  });
});

// The lower strip contains all four reliability routes and the Probes
// shortcut. Aim at the center of each painted label, including the last.
const routeButtons=['durability','materials','register','sensory','probes'];
function cardRay(strip,landing,height,column){
  const u=(column+.5)/routeButtons.length;
  const button=strip.localToWorld(new Vector3(strip.geometry.parameters.width*(u-.5),0,0));
  const {x,z,yaw}=landing,c=Math.cos(yaw),s=Math.sin(yaw);
  const origin=new Vector3(x+.11*c-.12*s,height-.18,z-.11*s-.12*c);
  return new Raycaster(origin,button.sub(origin).normalize());
}
for(const height of [1.16,1.64])test('second hand uses the route card while the first keeps the board at '+height+' m',t=>{
  const {room,step,scene,hand,covered}=fixture(t,true,height,'durability');
  const left=hand(),right=hand();
  let landing=paths[0].stops[0];
  assert.ok(left.grip('Grip · dur-ref'));
  for(const column of [1,2,3,0]){
    const strip=scene.getObjectByName('Reliability route card');
    assert.equal(paths[column].id,routeButtons[column]);
    assert.ok(room.select(right.k,cardRay(strip,landing,height,column)));
    step();
    const target=paths[column];
    assert.deepEqual(covered,new Set(target.stops.map(p=>p.station)));
    assert.ok(room.holding,'board lost on entry to '+target.id);
    landing=target.stops[0];
  }
  left.drop('Socket · img-14-10');
  assert.ok(!room.holding);
  assert.equal(scene.getObjectByName('Grip · dur-ref').parent.parent.name,'Seat · img-14-10');
});

for(const height of [1.16,1.64])test('the fifth route key returns to the same serialized probe at '+height+' m',t=>{
  const {room,step,scene,hand}=fixture(t,true,height,'durability');
  const right=hand();
  // Prime the same lazy module the site loads on first entry.
  room.openProbe(kit,'03');step();
  const serial=room.probeReport().serial;
  room.start('durability');step();
  assert.equal(room.probeReport(),null);
  let strip;
  scene.traverseVisible(o=>{if(o.name==='Reliability route card')strip=o;});
  assert.ok(strip);
  assert.ok(room.select(right.k,cardRay(strip,paths[0].stops[0],height,routeButtons.indexOf('probes'))));
  step();
  assert.equal(room.probeReport()?.serial,serial);
  assert.equal(room.probeReport()?.profile,'03');
  assert.ok(right.tap('Control · scope'));
});
