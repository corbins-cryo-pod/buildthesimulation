import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Matrix4, PerspectiveCamera, Raycaster, Texture, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createEquipmentTargets} from '../src/lib/crystal-palace/equipment-targets.js';
import {planAtriumGallery} from '../src/lib/crystal-palace/atrium-gallery.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';
import {createApprovedPalaceLayout} from '../src/lib/crystal-palace/table-layout.js';
import {createRoutes,drawRouteMap,pickMapStop,routePlan} from '../src/lib/crystal-palace/culture/routes.js';
import navigation from '../public/models/crystal-palace-vr/navigation.json' with {type:'json'};
import footprints from '../public/models/crystal-palace-vr/equipment-footprints.json' with {type:'json'};
import saved from '../src/lib/crystal-palace/approved-furniture-layout.json' with {type:'json'};
import controls from '../src/lib/crystal-palace/control-viewpoints.json' with {type:'json'};
import biology from '../src/data/equipment/zones/07.json' with {type:'json'};

const plan=createApprovedPalaceLayout(footprints,navigation,controls,saved);
const layout={...navigation,atriumGallery:planAtriumGallery(navigation)};
const rows=plan.revisedFootprints.stations;
const nav=navigationFromData(layout,plan.sourceFootprints,plan,rows);
const routes=createRoutes(plan,nav);

test('the live register covers the whole biology zone and both fabrication methods',()=>{
  const itinerary=id=>routes.find(r=>r.id===id).stops.map(p=>p.station);
  assert.deepEqual(itinerary('culture'),['07-13','07-01','07-06','07-01','07-02','07-03']);
  assert.deepEqual(itinerary('biology').sort(),biology.map(r=>r.id).sort());
  assert.deepEqual(itinerary('review'),['01-01','05-02']);
  assert.ok(itinerary('contact').includes('02-01'));
  assert.ok(itinerary('maskless').includes('02-03'));
  const stops=routes.flatMap(r=>r.stops);
  assert.equal(new Set(stops.map(p=>p.id)).size,stops.length);
  for(const p of stops){
    assert.equal(nav.floorAt(p.x,p.z,p.y),0,p.label);
    assert.ok([p.x,p.z,p.aimHeight,p.aimRange,p.yaw,p.pitch].every(Number.isFinite),p.label);
    assert.ok(p.aimRange>0&&p.aimRange<=2.2,p.label);
  }
});

function subject(p){
  return new Vector3(p.x-Math.sin(p.yaw)*p.aimRange,p.aimHeight,p.z-Math.cos(p.yaw)*p.aimRange);
}
function world(station,u,h,v){
  const [x,z,,,a,,y]=rows[station];
  return new Vector3(x+u*Math.cos(a)+v*Math.sin(a),y+h,z-u*Math.sin(a)+v*Math.cos(a));
}

test('standing and seated approaches actually see each registered equipment mesh',async()=>{
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'route-geometry',loadTexture:async()=>new Texture()}));
  const data=await readFile(new URL('../public/models/crystal-palace-vr/machines-grab.glb',import.meta.url));
  const {scene}=await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  scene.updateMatrixWorld(true);
  const registry=createEquipmentTargets({occluded:(...args)=>nav.blocksGrab(...args)});
  registry.setDefaultPoses(plan.defaultPoses);
  registry.register(scene);
  for(const {stops} of routes)for(const p of stops)for(const height of [1.64,1.16]){
    const eye=new Vector3(p.x,height,p.z);
    // The dewar shares its field of view with the checkout monitor. Its lid
    // is left of the center, in the gap-free portion of the original GLB.
    const target=p.station==='07-13'?world(p.station,-.46,.95,.01):subject(p);
    const ray=new Raycaster(eye,target.sub(eye).normalize(),0,4);
    const hit=registry.pick(ray,{wholeStation:true,stationOffer:true});
    assert.equal(hit?.stationId,p.station,p.id+' at '+height);
  }
});

test('culture cameras include the actual work surfaces and the forward panel controls',()=>{
  const visible={
    '07-13':[[-.40,1.04,0],[.79,.96,.067]],
    '07-01':[[-.50,.184,.19],[.493,.125,.19],[.30,1.20,.265]],
    '07-06':[[-.215,.158,0],[.074,.21,.324],[.39,.55,-.135]],
    '07-02':[[0,.33,.19],[.19,1.17,.222]],
    '07-03':[[0,.16,.378],[.245,.79,.10]]
  };
  const camera=new PerspectiveCamera(66,4/3,.045,420);
  for(const p of routes[0].stops)for(const height of [1.64,1.16]){
    camera.position.set(p.x,height,p.z);
    camera.lookAt(subject(p));
    camera.updateMatrixWorld();
    for(const q of visible[p.station]){
      const projected=world(p.station,...q).project(camera);
      assert.ok(Math.max(...projected.toArray().map(Math.abs))<1,p.station+' at '+height+' '+projected.toArray());
    }
  }
});

test('map picks both visits to one bench and all survey stops without a redraw at rest',()=>{
  const printed=[];
  const context=new Proxy({fillText:(str,x,y)=>printed.push({str,x,y})},{get:(obj,k)=>obj[k]??(()=>{})});
  const canvas={getContext:()=>context};
  const pick=({x,y})=>pickMapStop(canvas,{x:x/canvas.width,y:1-y/canvas.height});
  for(const route of routes){
    printed.length=0;
    const view={plan,route,layout,index:0,feet:route.stops[0]};
    assert.equal(drawRouteMap(canvas,view),true);
    assert.equal(drawRouteMap(canvas,view),false);
    route.stops.forEach((stop,i)=>{
      const marker=printed.find(t=>t.str===String(i+1)&&t.x<580);
      const row=printed.filter(t=>t.str===stop.station);
      const visit=route.stops.slice(0,i).filter(t=>t.station===stop.station).length;
      assert.equal(pick(marker),i,stop.label);
      assert.equal(pick(row[visit]),i,stop.label);
    });
    assert.equal(pick({x:2,y:2}),-1);
    assert.equal(drawRouteMap(canvas,{...view,index:1,feet:route.stops[1]}),true);
  }
});

test('equipment movement updates both work surfaces and registered joints without altering the installed register',()=>{
  const moved=new Map(Object.entries(plan.defaultPoses).map(([id,[x,y,z,a]])=>
    [id,new Matrix4().makeRotationY(a+Math.PI*2).setPosition(x+1e-8,y,z)]));
  assert.equal(routePlan(plan,moved),plan);
  const localNav=navigationFromData(layout,plan.sourceFootprints,plan,rows);
  const delta=new Matrix4().makeRotationY(.012).setPosition(-.065,.03,.035);
  for(const station of ['07-01','02-01']){
    const matrix=moved.get(station).premultiply(delta);
    localNav.setStationPose(station,null,matrix,'restore');
  }
  const changed=routePlan(plan,moved);
  assert.notEqual(changed,plan);
  assert.equal(changed.revisedFootprints.stations['07-03'],rows['07-03']);
  const adjusted=createRoutes(changed,localNav);
  for(const station of ['07-01','02-01']){
    const before=routes.flatMap(r=>r.stops).filter(p=>p.station===station);
    const after=adjusted.flatMap(r=>r.stops).filter(p=>p.station===station);
    assert.deepEqual(before.map(p=>p.id),after.map(p=>p.id));
    for(const [i,p] of after.entries()){
      assert.ok(subject(before[i]).applyMatrix4(delta).distanceTo(subject(p))<1e-6,p.id);
      assert.equal(localNav.floorAt(p.x,p.z,0),0);
    }
  }
  assert.equal(plan.revisedFootprints.stations['07-01'][6],.9);
  assert.equal(routePlan(plan,new Map()),plan);
});

test('unreachable equipment retains its stop number with no unsafe landing point',()=>{
  const blocked=createRoutes(plan,{...nav,floorAt:()=>null});
  assert.deepEqual(blocked.flatMap(r=>r.stops.map(p=>p.id)),routes.flatMap(r=>r.stops.map(p=>p.id)));
  assert.ok(blocked.every(r=>r.stops.every(p=>p.blocked&&p.x===undefined)));
});
