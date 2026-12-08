import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {admitsExteriorVolume as allowed} from '../src/lib/crystal-palace/exterior-sightlines.js';
import {createExteriorPalms} from '../src/lib/crystal-palace/exterior-palms.js';
import {createExteriorTerrain} from '../src/lib/crystal-palace/exterior-terrain.js';
import {createExteriorHabitats} from '../src/lib/crystal-palace/exterior-habitats.js';

const layout=JSON.parse(await readFile(new URL('../public/models/crystal-palace-vr/navigation.json',import.meta.url)));
const vec=a=>new Vector3(...a);
function segments(eye,target,tValues) {
  for(const t of tValues) {
    const p=vec(eye).lerp(vec(target),t);
    assert.equal(allowed(p.x,p.y,p.z,.03,.05),false,
      'a tiny opaque clump must not interrupt this ray: '+p.toArray().map(v=>v.toFixed(1)));
  }
}
test('all four door pads and lead-outs protected without infinite bald strips',()=>{
  for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]) {
    assert.equal(allowed(dx*layout.padOuter,0,dz*layout.padOuter,.3,1),false);
    assert.equal(allowed(dx*19.6,1,dz*19.6,.5,1),false,'clump edge, not just pivot');
    assert.equal(allowed(dx*30,-.2,dz*30,1,1),true,'beyond the finite path');
  }
  assert.equal(allowed(1.1,4,-18,.35,.75),true,'elevated branches may span the extended approach');
  assert.equal(allowed(15.5,5,0,.2,1),false,'glass envelope');
  for(const p of [[NaN,0,40,1,2],[28,0,3,-1,1],[28,3,4,1,-1]])assert.equal(allowed(...p),false);
});
test('allow low cover, high branches and deeper stands in the same direction; protect a real sliver into the ravine',()=>{
  const p=vec([8.1634,11.02,9.0664]).lerp(vec([42,-6.5,47]),.65);
  assert.equal(allowed(p.x,p.y,p.z,.3,2),false);
  assert.equal(allowed(p.x,-17,p.z,.3,1),true);
  assert.equal(allowed(p.x,12,p.z,.3,1),true);
  assert.equal(allowed(71,-18,78,2,12),true);
  assert.equal(allowed(-29,0,-44,1,10),true,'forest behind the falls remains plantable');
});
for (const detailed of [false,true]){
  test('protect real fall samples, all seven crowns and epiphyte forks in '+(detailed?'detailed':'lightweight')+' forest',async()=>{
    const file=path=>readFile(new URL('../'+path,import.meta.url));
    const bytes=detailed?Buffer.concat(await Promise.all([1,2,3,4,5,6,7].map(i=>file('payloads/crystal-palace-forest/forest-detail-part-0'+i+'.bin')))):await file('public/models/crystal-palace-vr/forest.glb');
    const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    loader.register(()=>({name:'geometry-only-sightline-test',loadTexture:async()=>new Texture()}));
    const forest=(await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;
    const terrain=createExteriorTerrain(forest,{detailed});
    const dry=(x,z)=>{const h=terrain.sampleGround(x,z),w=terrain.sampleWater(x,z);return Number.isFinite(w)&&w>=h-.04?null:h;};
    const palms=createExteriorPalms({sampleGround:dry,detailed});
    const south=[.65,1.62,16.75], east=[16.75,1.62,.18], view=layout.landmarks.find(l=>l.id==='waterfall');
    const balcony=[view.x,view.y+1.62,view.z];
    assert.equal(palms.userData.specimens.length,7);
    for(const palm of palms.userData.specimens)segments(south,palm.crown,[.45,.72,.90,1]);
    const habitat=createExteriorHabitats({forest,sampleHeight:dry,sampleGround:(x,z)=>{
      const y=dry(x,z),r=terrain.sampleRock(x,z);return Number.isFinite(r)&&r>y+.09?null:y;},sampleWater:terrain.sampleWater,detail:detailed?'detailed':'lightweight',heroAnchor:{x:-16.5,z:-23}});
    assert.ok(habitat.userData.epiphyteAnchors.length>=2);
    for(const fork of habitat.userData.epiphyteAnchors)segments(east,fork,[.50,.80,1]);
    let upper=0,lower=0,west=0,eastSide=0;
    const a=new Vector3(),b=new Vector3(),c=new Vector3(),normal=new Vector3(),mid=new Vector3();
    forest.traverse(o=>{
      if(!o.isMesh||!/forest water|cascade film/i.test(o.material?.name))return;
      const p=o.geometry.attributes.position,idx=o.geometry.index;
      const get=(out,i)=>out.fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(o.matrixWorld);
      for(let i=0;i<(idx?.count??p.count)-2;i+=detailed?117:33){
        get(a,i);get(b,i+1);get(c,i+2);mid.copy(a).add(b).add(c).multiplyScalar(1/3);
        if(mid.x<=-16||mid.x>=-7||mid.z<=-26||mid.z>=-16||mid.y<=1)continue;
        normal.crossVectors(b.sub(a),c.sub(a)).normalize();if(Math.abs(normal.y)>=.6)continue;
        segments(balcony,mid.toArray(),[.72,.93,.99]);
        if(mid.y>8)upper++;else if(mid.y<4)lower++;
        if(mid.x<-12.5)west++;else eastSide++;
      }
    });
    assert.ok(upper>3&&lower>3&&west>3&&eastSide>3,'sample both sides and elevations of the split waterfall');
  });
}
