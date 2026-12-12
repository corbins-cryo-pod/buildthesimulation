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
  assert.equal(locations.length,6);
  const roots=locations.find(p=>p.id==='root-garden');
  assert.ok(roots && roots.pitch<-.6 && walk.floorAt(roots.x,roots.z,roots.y)===roots.y);
  const bank=locations.find(p=>p.id==="fern-bank");
  assert.ok(bank && walk.floorAt(bank.x,bank.z,bank.y)===bank.y);
  const cascade=locations.find(p=>p.id==='cascade-terrace');
  const ravine=locations.find(p=>p.id==='ravine-garden');
  assert.ok(cascade.y>.75 && Math.abs(cascade.pitch-.329)<.001);
  assert.ok(ravine.y<-3.5 && Math.abs(ravine.pitch+.15)<.001);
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

// Offset/diagonal keyboard and analog trajectories through the *union*, in both
// directions. Unlike centerline-only tests this traverses the actual joins.
for(const detailed of [false,true])test((detailed?'Detailed':'Lightweight')+' junctions share one grade across both walking lanes and XR rays',async()=>{
  const {sampleGround,sampleWater}=await fromRelease(detailed);
  const walk=createExteriorWalk({sampleGround,sampleWater});
  const nav=navigationFromData(layout,fixtures);nav.setExteriorWalk(walk);
  const [ring,...branches]=walk.group.userData.walkStats.routes;
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
  for(const branch of branches){
    const n=branch.deadEnd?branch.nodes:[...branch.nodes].reverse(),joint=n[0];
    const j=ring.nodes.findIndex(p=>dist(p,joint)<1e-7);
    assert.ok(j>=0,branch.id);
    const reach=n.find(p=>dist(p,joint)>=1.05)??n.at(-1);
    for(const side of [-1,1])for(const lane of [-.27,.27])for(const reverse of [false,true]){
      const exit=ring.nodes[(j+side*2+ring.nodes.length)%ring.nodes.length];
      let prev=null;
      for(let k=0;k<=50;k++){
        const t=reverse?1-k/50:k/50,s=1-t;
        const dx=s*(joint[0]-reach[0])+t*(exit[0]-joint[0]);
        const dz=s*(joint[2]-reach[2])+t*(exit[2]-joint[2]),l=Math.hypot(dx,dz);
        const o=lane*(1-1.5*t); // change lanes gently while rounding the joint
        const x=s*s*reach[0]+2*s*t*joint[0]+t*t*exit[0]-o*dz/l;
        const z=s*s*reach[2]+2*s*t*joint[2]+t*t*exit[2]+o*dx/l;
        const y=nav.floorAt(x,z,joint[1]);
        assert.notEqual(y,null,`${branch.id}: missing offset floor at ${x} / ${z}`);
        const step=prev?nav.move(prev,x-prev.x,z-prev.z):{x,y,z};
        assert.ok(Math.hypot(x-step.x,z-step.z)<1e-5,`${branch.id}: blocked when changing lanes`);
        if(prev)assert.ok(Math.abs(y-prev.y)<=.008+.20*Math.hypot(x-prev.x,z-prev.z),'no step between strips');
        if(k%10===0){
          const hit=nav.raycastLanding({x,y:y+1.65,z},{x:0,y:-1,z:0});
          assert.ok(hit&&Math.abs(hit.y-y)<.002,`${branch.id}: XR and foot surface disagree`);
        }
        prev=step;
      }
    }
  }
});


// Probe the actual rendered top faces (not the centerline model). Texture UVs
// distinguish the milled slats from the sub-deck seen through hairline gaps.
test('finished plank tops do not double-cover the deck or fold through tight bends',async()=>{
  const walk=createExteriorWalk(await fromRelease(false));
  const mesh=walk.group.children[0],geom=mesh.geometry;
  const pos=geom.attributes.position,uv=geom.attributes.uv,ids=geom.index.array;
  const samples=new Set(),pitch=.093;
  for(let i=0;i<ids.length;i+=3){
    const verts=[ids[i],ids[i+1],ids[i+2]];
    if(!verts.some(j=>uv.getX(j)!==0||uv.getY(j)!==0))continue;
    const [a,b,c]=verts.map(j=>new Vector3().fromBufferAttribute(pos,j));
    const bx=b.x-a.x,bz=b.z-a.z,cx=c.x-a.x,cz=c.z-a.z,det=bx*cz-cx*bz;
    assert.ok(det<1e-7,'inside-turn plank has reversed winding');
    if(Math.abs(det)<1e-9)continue;
    for(let m=Math.floor(Math.min(a.x,b.x,c.x)/pitch);m<=Math.ceil(Math.max(a.x,b.x,c.x)/pitch);m++)
      for(let n=Math.floor(Math.min(a.z,b.z,c.z)/pitch);n<=Math.ceil(Math.max(a.z,b.z,c.z)/pitch);n++){
        const x=(m+.377)*pitch,z=(n+.289)*pitch,dx=x-a.x,dz=z-a.z;
        const u=(dx*cz-dz*cx)/det,v=(bx*dz-bz*dx)/det;
        if(u<1e-5||v<1e-5||u+v>.99999)continue; // exclude boundary-line sharing
        const key=m*1000+n;
        assert.ok(!samples.has(key),`two planks occupy ${x},${z}`);samples.add(key);
        const y=a.y+u*(b.y-a.y)+v*(c.y-a.y),floor=walk.floorAt(x,z,y,0);
        assert.ok(floor!==null && Math.abs(floor-y)<.018,'visible top must match supporting floor');
      }
  }
  assert.ok(samples.size>25000,'scan the entire circuit, approaches and trails');
});


test('tangential input glides along either slanted ravine edge; pure outward pressure does not drift',async()=>{
  const walk=createExteriorWalk(await fromRelease(false)),nav=navigationFromData(layout,fixtures);
  nav.setExteriorWalk(walk);
  const nodes=walk.group.userData.walkStats.routes.at(-1).nodes;
  const [ex,ey,ez]=nodes.at(-1),[px,,pz]=nodes.at(-2),len=Math.hypot(px-ex,pz-ez);
  const tx=(ex-px)/len,tz=(ez-pz)/len,nx=-tz,nz=tx;
  assert.ok(Math.abs(tx)>.2&&Math.abs(tz)>.2);
  for(const side of [-1,1])for(const direction of [-1,1]){
    const r=.23,offset=.95-r-.001;
    const x=ex-tx*1.35+nx*side*offset,z=ez-tz*1.35+nz*side*offset;
    const y=nav.floorAt(x,z,ey,r);assert.notEqual(y,null);
    const start={x,y,z};
    // Eighty near-edge 90-Hz-sized samples. Reject the outward component,
    // preserve both uphill/downhill components independent of world axes.
    let pose=start;
    for(let i=0;i<80;i++)pose=nav.move(pose,(tx*direction+nx*.8*side)*.008,(tz*direction+nz*.8*side)*.008,r);
    const ax=pose.x-x,az=pose.z-z;
    assert.ok((ax*tx+az*tz)*direction>.62,'keeps intended tangential speed');
    assert.ok(Math.abs(ax*nx+az*nz)<.004,'no rail penetration or sideways oscillation');
    const push=nav.move(start,nx*side*.5,nz*side*.5,r);
    assert.ok(Math.hypot(push.x-x,push.z-z)<.003,'no unintended motion from pushing directly into guard');
  }
});
