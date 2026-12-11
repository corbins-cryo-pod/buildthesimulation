import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3, Raycaster, Texture, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {planAtriumGallery, galleryBay, galleryY} from '../src/lib/crystal-palace/atrium-gallery.js';
import {readPalaceEnvironment} from '../src/lib/crystal-palace/palace-environment-controls.js';
import {createIronworkFinish} from '../src/lib/crystal-palace/palace-ironwork.js';
import {installAtriumGallery,palaceColumnSection} from '../src/lib/crystal-palace/atrium-gallery-model.js';
import {createApprovedPalaceLayout} from '../src/lib/crystal-palace/table-layout.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';

const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url)));
const base='../public/models/crystal-palace-vr/';
const layout=read(base+'navigation.json'),fixtures=read(base+'equipment-footprints.json');
const gallery=planAtriumGallery(layout);
const furnished=createApprovedPalaceLayout(fixtures,layout,read('../src/lib/crystal-palace/control-viewpoints.json'),
  read('../src/lib/crystal-palace/approved-furniture-layout.json'));
const nav=navigationFromData({...layout,atriumGallery:gallery,landmarks:[...layout.landmarks,...gallery.locations]},
  furnished.sourceFootprints,furnished,furnished.revisedFootprints.stations);

test('Downes Plate VIII sections preserve four flats, curved corners and octagonal connecting flanges',()=>{
  const radius=.105, pts=palaceColumnSection(radius);
  const flat=radius*Math.cos(Math.PI/8);
  assert.equal(pts.length,32);
  for(const [x,z] of pts){
    assert.ok(Math.abs(x)<=flat+1e-9 && Math.abs(z)<=flat+1e-9);
    assert.ok(Math.hypot(x,z)<=radius+1e-9);
  }
  for(let i=0;i<32;i+=8){
    const axis=i%16===0?0:1;
    for(const j of [-1,0,1])assert.ok(Math.abs(Math.abs(pts[(i+j+32)%32][axis])-flat)<1e-9);
    assert.ok(Math.abs(Math.hypot(...pts[(i+4)%32])-radius)<1e-9);
  }
  const flange=palaceColumnSection(radius*1.58,'octagon');
  assert.ok(Math.max(...flange.map(p=>Math.hypot(...p)))<=radius*1.72);
  assert.ok(Math.max(...flange.map(p=>Math.hypot(...p)))>radius);
});

test('lower platform and recalculated stair flights preserve the outer gallery height',()=>{
  assert.equal(galleryY,6.75);
  const decks=gallery.slabs.filter(s=>s.kind==='deck');
  assert.ok(decks.length>0 && decks.every(s=>s.y===galleryY));
  const spiral=gallery.slabs.filter(s=>s.kind==='spiral');
  const flight=gallery.slabs.filter(s=>s.kind==='flight');
  assert.equal(spiral.length,38);
  assert.equal(flight.length,15);
  assert.ok(galleryY/spiral.length<=.18);
  assert.ok((layout.balconyY-galleryY)/flight.length<=.18);
  assert.ok(flight.every(({corners:[a,b]})=>Math.hypot(a[0]-b[0],a[2]-b[2])>=.23));
  assert.equal(gallery.walks.at(-1).y,layout.balconyY);
  assert.ok(gallery.posts.slice(0,-1).every(p=>p.h===galleryY-.24));
  assert.equal(gallery.locations.find(p=>p.id==='hologram-gallery').y,galleryY);
});

test('both rows of pillars clear the approved furniture and block walking at floor level',()=>{
  const room=navigationFromData(layout,furnished.sourceFootprints,furnished,furnished.revisedFootprints.stations);
  assert.equal(gallery.width,1.5);
  assert.equal(gallery.frames.length,5);
  assert.equal(gallery.posts.length,11);
  for(const pair of gallery.frames){
    assert.equal(pair.length,2);
    assert.ok(Math.hypot(pair[1][0],pair[1][2])-Math.hypot(pair[0][0],pair[0][2])>1.30);
    for(const [x,,z] of pair){
      // The plinth flares to 1.72 times the cast shaft radius.
      assert.equal(room.floorAt(x,z,0,.105*1.72),0,'plinth must fit beside installed equipment and glazing');
      assert.equal(nav.floorAt(x,z,0),null,'installed pillar must block the visitor');
    }
  }
  assert.ok(nav.landmarks.some(p=>p.id===room.spawn.id));
});

test('the restored stair-end frame anchors both arches and regular bays are evenly spaced',()=>{
  const angle=p=>Math.atan2(p[2],p[0])*180/Math.PI;
  assert.ok(angle(gallery.frames[0][0])<gallery.start*180/Math.PI);
  assert.ok(angle(gallery.frames[1][0])>gallery.start*180/Math.PI);
  for(let side=0;side<2;side++){
    const spans=gallery.spans.filter(s=>s.arched && s.at(0).every((v,i)=>Math.abs(v-gallery.frames[0][side][i])<1e-7));
    assert.equal(spans.length,1);
    assert.ok(spans[0].at(1).every((v,i)=>Math.abs(v-gallery.frames[1][side][i])<1e-7));
    for(let i=2;i<gallery.frames.length;i++){
      const delta=angle(gallery.frames[i][side])-angle(gallery.frames[i-1][side]);
      assert.ok(delta>=24 && delta<=34,'regular pillar bays should be approximately even');
    }
    for(let i=0;i<gallery.frames.length-1;i++){
      assert.ok(gallery.spans.some(s=>s.arched && s.at(0).every((v,k)=>Math.abs(v-gallery.frames[i][side][k])<1e-7) &&
        s.at(1).every((v,k)=>Math.abs(v-gallery.frames[i+1][side][k])<1e-7)));
    }
  }
  assert.equal(gallery.spans.filter(s=>s.arched).length,8);
});

test('the retained gallery provides a continuous path from the cleanroom return to the stair landing',()=>{
  const stops=gallery.slabs.filter(s=>s.kind==='deck').map(({corners:[a,b,c,d]})=>{
    // Walk in the outer half of each panel to pass behind the stairwell.
    const x=(a[0]+d[0]+2*b[0]+2*c[0])/6, z=(a[2]+d[2]+2*b[2]+2*c[2])/6;
    return {x,z,y:galleryY,angle:Math.atan2(z,x)};
  }).sort((a,b)=>a.angle-b.angle).filter(p=>p.angle>gallery.landingStart+.08 && p.angle<gallery.end-.08);
  let current=stops[0];
  for(const p of [...stops,...stops.toReversed()]){
    current=nav.move(current,p.x-current.x,p.z-current.z);
    assert.ok(Math.hypot(p.x-current.x,p.z-current.z)<.002);
    assert.equal(current.y,galleryY);
  }
});

test('walk both flights in both directions with the approved lab installed',()=>{
  let current=gallery.walks[0];
  for(const target of [...gallery.walks,...gallery.walks.toReversed()]){
    current=nav.move(current,target.x-current.x,target.z-current.z);
    assert.ok(Math.hypot(target.x-current.x,target.z-current.z)<.002);
    assert.ok(Math.abs(current.y-target.y)<.002);
  }
  assert.ok(gallery.locations.every(stop=>nav.landmarks.some(p=>p.id===stop.id)));
});

test('the cleanroom sector is open, the gallery protects its edge, and rays meet the uppermost floor',()=>{
  assert.ok(Math.abs((gallery.end-gallery.start)-2*Math.PI/3)<1e-8);
  // The only extension is the existing full-width stair landing.
  assert.ok(gallery.start-gallery.landingStart<Math.PI/9);
  for(const degrees of [-70,-50,-30,0,20]){
    const a=degrees*Math.PI/180;
    assert.equal(nav.floorAt(4.95*Math.cos(a),4.95*Math.sin(a),galleryY),null);
  }
  assert.equal(nav.floorAt(-3.82,-3.82,galleryY),null);
  const stop=gallery.locations[1], radius=Math.hypot(stop.x,stop.z);
  const end=nav.move(stop,-3*stop.x/radius,-3*stop.z/radius);
  assert.equal(end.y,galleryY);
  assert.ok(Math.hypot(end.x,end.z)>gallery.inner+.18);
  assert.equal(nav.floorAt(stop.x,stop.z,0),0);
  const origin={x:stop.x,y:galleryY+1.55,z:stop.z};
  const hit=nav.raycastLanding(origin,{x:0,y:-1,z:0});
  assert.equal(hit?.y,galleryY);
  assert.ok(nav.blocksGrab(origin,{x:0,y:-1,z:0},3));
  for(const i of [3,15,30,48]){
    const p=gallery.walks[i],o={...p,y:p.y+1.5};
    assert.equal(nav.raycastLanding(o,{x:0,y:-1,z:0})?.y,p.y);
  }
});

test('native balcony opening and new ironwork clear standing headroom from first tread to last',async t=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'self');
  Object.defineProperty(globalThis,'self',{value:globalThis,configurable:true});
  t.after(()=>old?Object.defineProperty(globalThis,'self',old):delete globalThis.self);
  const bitmap=Object.getOwnPropertyDescriptor(globalThis,'createImageBitmap');
  Object.defineProperty(globalThis,'createImageBitmap',{value:async()=>({width:1,height:1,close(){}}),configurable:true});
  t.after(()=>bitmap?Object.defineProperty(globalThis,'createImageBitmap',bitmap):delete globalThis.createImageBitmap);
  const file=readFileSync(new URL(base+'palace-detail.glb',import.meta.url));
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
  const parquet=new Texture();
  const model=installAtriumGallery(scene,gallery,galleryBay,layout.balconyY,parquet);
  await t.test('finish comparison covers the shell and both galleries and restores their authored colours',()=>{
    const originals=new Map();
    scene.traverse(o=>{if(o.isMesh)originals.set(o,o.material.color.clone());});
    const finish=createIronworkFinish(scene);
    finish(readPalaceEnvironment(new URLSearchParams()).finish);
    for(const [mesh,colour] of originals){
      const painted=/ \/ (Joinery|Soffit)$/.test(mesh.material.name) || mesh.material.name.includes('graphite-green baked enamel') ||
        /^Atrium gallery · (enamel|edge|tread)$/.test(mesh.name);
      assert.equal(mesh.material.color.equals(colour),!painted,mesh.material.name || mesh.name);
    }
    finish('white');
    for(const [mesh,colour] of originals)assert.ok(mesh.material.color.equals(colour));
  });
  await t.test('all ten historical columns have visible socket bands within their old plinth envelope',()=>{
    const mesh=model.getObjectByName('Atrium gallery · enamel');
    model.updateMatrixWorld(true);
    for(const [x,,z] of gallery.frames.flat()){
      const radial=new Vector3(x,0,z).normalize();
      const rayAt=y=>new Raycaster(new Vector3(x,y,z).addScaledVector(radial,.25),
        radial.clone().negate(),0,.25).intersectObject(mesh,false)[0];
      const shaft=rayAt(1.65),socket=rayAt(1.40);
      assert.ok(shaft && socket);
      assert.ok(socket.distance<shaft.distance-.008,'socket projects from the shaft');
      assert.ok(.25-socket.distance<=.105*1.72);
    }
  });
  assert.equal(model.children.length,5);
  assert.equal(model.getObjectByName('Atrium gallery · parquet').material.map,parquet);
  assert.notEqual(model.getObjectByName('Atrium gallery · tread').material.map,parquet);
  assert.ok(!new Box3().setFromObject(model).isEmpty());
  const candidates=[...model.children];
  scene.traverse(mesh=>{
    if(mesh.isMesh && mesh.material.name.includes('Gallery'))candidates.push(mesh);
  });
  scene.updateMatrixWorld(true);model.updateMatrixWorld(true);
  await t.test('both balcony tiers have white undersides and retain wooden walking faces',()=>{
    const enamel=model.getObjectByName('Atrium gallery · enamel').material;
    for(const tier of ['Near','Far']){
      const layers=candidates.filter(mesh=>mesh.material.name.startsWith(tier+' / Gallery / '));
      for(const bay of [0,galleryBay,18]){
        const angle=bay*Math.PI/18;
        const origin=new Vector3(12*Math.sin(angle),layout.balconyY-.20,12*Math.cos(angle));
        const under=new Raycaster(origin,new Vector3(0,1,0),0,.20).intersectObjects(layers,false)[0];
        assert.equal(under?.object.material.name,tier+' / Gallery / Soffit');
        assert.ok(under.object.material.color.equals(enamel.color));
        assert.equal(under.object.material.map,null);
        // At the stair opening the retained floor is a single near-detail mesh.
        if(tier==='Far' && bay===galleryBay)continue;
        origin.y=layout.balconyY+.20;
        const top=new Raycaster(origin,new Vector3(0,-1,0),0,.21).intersectObjects(layers,false)[0];
        assert.equal(top?.object.material.name,tier+' / Gallery / Wood');
      }
    }
  });
  await t.test('the spiral and upper flight have wood grips over white tread undersides',()=>{
    for(const kind of ['spiral','flight']){
      const rails=gallery.rails.filter(rail=>rail.kind===kind);
      const {a,b}=rails[Math.floor(rails.length/2)];
      const grip=new Vector3(...a).lerp(new Vector3(...b),.5);
      grip.y+=1.13;
      const hit=new Raycaster(grip,new Vector3(0,-1,0),0,.13).intersectObjects(model.children,false)[0];
      assert.equal(hit?.object.name,'Atrium gallery · wood');
      assert.ok(hit.object.material.map);
    }
    for(const kind of ['deck','landing','flight','spiral']){
      const slab=gallery.slabs.find(s=>s.kind===kind);
      const origin=new Vector3();
      for(const corner of slab.corners)origin.add(new Vector3(...corner));
      origin.multiplyScalar(.25);origin.y-=slab.depth+.007;
      const hit=new Raycaster(origin,new Vector3(0,1,0),0,.015).intersectObjects(model.children,false)[0];
      assert.equal(hit?.object.name,'Atrium gallery · enamel',kind);
    }
  });
  const ray=new Raycaster(),up=new Vector3(0,1,0);
  for(const [i,p] of gallery.walks.entries()){
    ray.set(new Vector3(p.x,p.y+.20,p.z),up);ray.far=1.56;
    assert.equal(ray.intersectObjects(candidates,false).length,0,'headroom at route sample '+i);
  }
  const top=gallery.walks.at(-1),dir=new Vector3(top.x,0,top.z).normalize();
  ray.set(new Vector3(top.x,top.y+.90,top.z).addScaledVector(dir,-1.3),dir);ray.far=1.65;
  assert.equal(ray.intersectObjects(candidates,false).length,0,'the wall balcony handrail has a physical opening');
});
