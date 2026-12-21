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
import {foundryIds,foundryLayout,isFoundry} from '../src/lib/crystal-palace/foundry/layout.js';

const plan=createApprovedPalaceLayout(footprints,navigation,controls,saved);
const layout={...navigation,atriumGallery:planAtriumGallery(navigation)};
const rows=plan.revisedFootprints.stations;
const nav=navigationFromData(layout,plan.sourceFootprints,plan,rows);
const pilot=pilotLayout(plan);
const foundry=foundryLayout(plan);
const mounts=foundry.revisedFootprints.stations;
const routes=createRoutes(pilot,nav,foundry);
const paths=routes.filter(isFoundry);
const stops=new Map(paths.flatMap(r=>r.stops.map(p=>[p.station,p])));

function world(id,u,y,v){
  const [x,z,,,yaw]=mounts[id];
  return new Vector3(x+u*Math.cos(yaw)+v*Math.sin(yaw),y,z-u*Math.sin(yaw)+v*Math.cos(yaw));
}

test('Phase II preserves the existing routes and returns to the issuing desk on both paths',()=>{
  assert.deepEqual(routes.slice(0,-2),createRoutes(pilot,nav));
  assert.equal(foundryLayout(foundry),foundry);
  assert.deepEqual(paths.map(r=>r.id),['lift','etch']);
  assert.deepEqual(paths.map(r=>r.stops.map(p=>p.station)),[
    ['01-01','02-08','02-01','02-10','03-01','04-06','05-02','05-07','01-01','16-13','09-06','09-05'],
    ['01-01','03-03','02-08','02-03','02-10','04-01','04-05','05-02','05-07','01-01','16-13','09-06','09-05']
  ]);
  assert.deepEqual([...stops.keys()],foundryIds);
  const visits=paths.flatMap(r=>r.stops);
  assert.equal(new Set(visits.map(p=>p.id)).size,visits.length);
  for(const p of visits){
    assert.ok(!p.blocked&&p.x===stops.get(p.station).x&&p.z===stops.get(p.station).z);
    assert.equal(nav.floorAt(p.x,p.z,p.y,.3),0,p.id);
  }
});

test('each bench mount has physical support and an independently recoverable obstruction',()=>{
  assert.equal(foundry.pilotBlocked.size,0);
  for(const id of ['02-08','05-02','05-07']){
    const [x,z,w,d,,,h]=mounts[id];
    const corners=[[-w,d],[w,d],[w,-d],[-w,-d]].map(([u,v])=>{
      const p=world(id,u,h,v);
      return [p.x,p.z];
    });
    assert.ok(plan.supportsOutline(corners),id);
    assert.equal(h,.9);
    const [mx,mz]=plan.sourceFootprints.stations['16-08'];
    const blocked=routePlan(plan,new Map([['16-08',new Matrix4().makeTranslation(x-mx,0,z-mz)]]));
    const changed=foundryLayout(blocked);
    assert.deepEqual([...changed.pilotBlocked],[id]);
    assert.equal(changed.revisedFootprints.stations[id],rows[id]);
    for(const r of createRoutes(pilot,nav,changed).filter(isFoundry)){
      for(const p of r.stops){
        assert.equal(!!p.blocked,p.station===id);
        if(p.blocked)assert.equal(p.x,undefined);
      }
    }
    assert.equal(foundryLayout(plan).pilotBlocked.size,0);
  }
});

// Sweep the physical working envelope of each station. Coordinates include
// off-axis grips, the upper edge of the display and the front of the tray.
function envelope(id,[,,,d]){
  switch(id){
    case '16-13':
    case '09-05':
    case '09-06':return [.135,.99,1.36,.085,.239];
    case '01-01':return [.45,.94,1.47,-.02,.28];
    case '02-08':return [.30,.96,1.38,.04,.24];
    case '02-01':
    case '02-03':return [.33,.97,1.41,d-.14,d+.08];
    case '05-02':
    case '05-07':return [.46,.94,1.51,.06,.24];
    default:return [.32,.94,1.42,d-.14,d+.11];
  }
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
  scene.traverse(o=>{if(foundryIds.includes(o.userData.equipmentId))o.visible=false;});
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

test('numbered targets, duplicate return stops and operator marker stay legible at every landing',()=>{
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
      const view={plan:foundry,layout,route,index,feet};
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
