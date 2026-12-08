import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {Raycaster,Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {indexExteriorSurfaces} from '../src/lib/crystal-palace/exterior-terrain.js';
import {createExteriorWalk} from '../src/lib/crystal-palace/exterior-walk.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';

const base=new URL('../public/models/crystal-palace-vr/',import.meta.url);
async function fromRelease(detailed){
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'walk-route-geometry-only',loadTexture:async()=>new Texture()}));
  const part=i=>readFile(new URL('../payloads/crystal-palace-forest/forest-detail-part-0'+i+'.bin',import.meta.url));
  const b=detailed?Buffer.concat(await Promise.all([1,2,3,4,5,6,7].map(part))):await readFile(new URL('forest.glb',base));
  const forest=(await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
  return {...indexExteriorSurfaces(forest),forest};
}
const layout=JSON.parse(await readFile(new URL('navigation.json',base),'utf8'));
const fixtures=JSON.parse(await readFile(new URL('equipment-footprints.json',base),'utf8'));

function follow(nav,nodes,initial){
  let prev=initial??{x:nodes[0][0],y:nodes[0][1],z:nodes[0][2]};
  for(const [x,y,z] of nodes){
    const next=nav.move(prev,x-prev.x,z-prev.z);
    assert.ok(Math.hypot(next.x-x,next.z-z)<.012 && Math.abs(next.y-y)<.080,
      JSON.stringify({expected:[x,y,z],actual:next,prev}));
    prev=next;
  }
  return prev;
}

for(const detailed of [false,true])test((detailed?'Detailed':'Lightweight')+' released forest: connected deck, dry thresholds and descents',async()=>{
  const {sampleGround,sampleWater,forest}=await fromRelease(detailed);
  const walk=createExteriorWalk({sampleGround,sampleWater});
  const {group,locations}=walk;
  assert.equal(group.children.length,1);
  assert.equal(group.children[0].castShadow,false);
  assert.ok(group.userData.walkStats.triangles<7200);
  assert.equal(locations.length,5);
  const bank=locations.find(p=>p.id==="fern-bank");
  assert.ok(bank && walk.floorAt(bank.x,bank.z,bank.y)===bank.y);
  const cascade=locations.find(p=>p.id==='cascade-terrace');
  const ravine=locations.find(p=>p.id==='ravine-garden');
  assert.ok(cascade.y>.75 && Math.abs(cascade.pitch-.329)<.001);
  assert.ok(ravine.y<-3.5 && Math.abs(ravine.pitch+.3185)<.001);
  const nav=navigationFromData(layout,fixtures);
  const {routes,length}=group.userData.walkStats;
  assert.ok(length>155 && length<180);
  assert.equal(nav.floorAt(0,19.15,0),null,'original doorway not enabled until matching deck mounts');
  nav.setExteriorWalk(walk);
  for(const view of [cascade,ravine]){
    assert.ok(Math.abs(nav.floorAt(view.x,view.z,view.y)-view.y)<1e-7,
      'the scenic stop uses an actual navigable deck pose');
    const route=routes.find(r=>r.deadEnd&&r.id===view.label);
    const [endX,,endZ]=route.nodes.at(-1);
    assert.ok(Math.hypot(view.x-endX,view.z-endZ)>1.5,
      'look from the on-trail opening, not the foliage at the far end');
  }
  const solidTrunks=[];
  forest.traverse(o=>{
    if(o.isMesh&&/fig bark and woody growth|weathered banyan cortex and fluted bark/i.test(o.material?.name??''))solidTrunks.push(o);
  });
  assert.ok(solidTrunks.length>0);
  const trunkRay=new Raycaster(),down=new Vector3(0,-1,0);
  trunkRay.far=1.81;
  for(const route of routes){
    const nodes=route.nodes;
    for(let i=0;i<nodes.length;i++){
      const [x,y,z]=nodes[i],g=sampleGround(x,z),w=sampleWater(x,z);
      assert.ok(y>=g-.023 && (w==null||y>w),'no walking under source terrain or water');
      trunkRay.set(new Vector3(x,y+1.9,z),down);
      assert.equal(trunkRay.intersectObjects(solidTrunks,false).length,0,'route avoids large modeled trunks');
      if(i>0||route.closed){
        const [ax,ay,az]=nodes[(i-1+nodes.length)%nodes.length],d=Math.hypot(x-ax,z-az);
        assert.ok(Math.abs(ay-y)<=.161*d+.034);
      }
    }
    const walkNodes=route.deadEnd?nodes.slice(0,-1):nodes;
    follow(nav,route.closed?[...walkNodes,walkNodes[0]]:walkNodes);
    if(!route.closed)follow(nav,[...walkNodes].reverse());
  }
  for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const start={x:x*14.6,z:z*14.6,y:0};
    const out=nav.move(start,x*4.6,z*4.6);
    assert.ok(Math.hypot(out.x,out.z)>19);
    assert.ok(nav.floorAt(out.x,out.z,out.y)!==null);
    const back=nav.move(out,-x*4.6,-z*4.6);
    assert.ok(Math.hypot(back.x,back.z)<14.7 && Math.abs(back.y)<.01);
  }
});

test('off-trail banks/water and glazing cannot become walking or XR landing surfaces',async()=>{
  const {sampleGround,sampleWater}=await fromRelease(false);
  const walk=createExteriorWalk({sampleGround,sampleWater});
  const nav=navigationFromData(layout,fixtures);
  nav.setExteriorWalk(walk);
  const rav=walk.locations.find(p=>p.id==='ravine-garden');
  const stopped=nav.move(rav,4,4);
  assert.ok(Math.hypot(stopped.x-rav.x,stopped.z-rav.z)<3);
  assert.equal(nav.floorAt(39,41,-11),null,'terrain and pools are not unrestricted navigation');
  assert.equal(nav.teleport(rav,21,31,-5),null,'no landing on an off-trail slope');
  assert.equal(nav.raycastLanding({x:39,y:8,z:41},{x:0,y:-1,z:0}),null);
  const aim={x:rav.x,y:rav.y+1.65,z:rav.z}, down={x:0,y:-1,z:0};
  const hit=nav.raycastLanding(aim,down);
  assert.ok(hit && Math.abs(hit.y-rav.y)<.001);
  const close=walk.group.userData.walkStats.routes.at(-1).nodes.at(-5);
  const hop=nav.teleport(rav,close[0],close[2],close[1]);
  assert.ok(hop && Math.abs(hop.y-close[1])<.025,'ray and release agree on the sloped trail');
  // Approach the glazing between cardinal doorways, not a door.
  const sealed={x:10.15,y:0,z:10.15},tx=13.7,tz=13.7;
  const floor=nav.floorAt(tx,tz,0);
  assert.ok(floor!==null,'target itself is a valid garden boardwalk point');
  assert.equal(nav.teleport(sealed,tx,tz,floor),null,'XR cannot jump through greenhouse glazing');
  const walked=nav.move(sealed,5,5);
  assert.ok(Math.hypot(walked.x,walked.z)<15.4);
  nav.setExteriorWalk(null);
  assert.equal(nav.floorAt(rav.x,rav.z,rav.y),null,'safe removal restores indoor-only navigation');
});

test('bad forest data fails closed without inventing an outdoor floor',()=>{
  for(const sampled of [undefined,()=>null,()=>Infinity,()=>50]){
    const walk=createExteriorWalk({sampleGround:sampled});
    assert.equal(walk.group.children.length,0);
    assert.equal(walk.locations.length,0);
    assert.equal(walk.floorAt(30,30,0),null);
  }
});
