import * as kit from '../public/simulations/foundry/probe-bench.js';
import {probeRoute} from '../src/lib/crystal-palace/culture/routes.js';
import {foundryLayout} from '../src/lib/crystal-palace/foundry/layout.js';
import {createApprovedPalaceLayout} from '../src/lib/crystal-palace/table-layout.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';
import layout from '../public/models/crystal-palace-vr/navigation.json' with {type:'json'};
import footprints from '../public/models/crystal-palace-vr/equipment-footprints.json' with {type:'json'};
import saved from '../src/lib/crystal-palace/approved-furniture-layout.json' with {type:'json'};
import controls from '../src/lib/crystal-palace/control-viewpoints.json' with {type:'json'};
const p=createApprovedPalaceLayout(footprints,layout,controls,saved),nav=navigationFromData(layout,p.sourceFootprints,p,p.revisedFootprints.stations);
const plan=foundryLayout(p);
const result=new Map();
for(const l of kit.lines)for(const s of probeRoute(plan,nav,l).stops)result.set(s.station,s)
import {Raycaster,Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createEquipmentTargets} from '../src/lib/crystal-palace/equipment-targets.js';
import {hideLegacyBenchMeshes} from '../src/lib/crystal-palace/legacy-bench-removal.js';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(()=>({name:'route-geometry',loadTexture:async()=>new Texture()}));
const data=await readFile(new URL('../public/models/crystal-palace-vr/machines-grab.glb',import.meta.url));
const {scene}=await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
const targets=createEquipmentTargets();
targets.setDefaultPoses(plan.defaultPoses);
hideLegacyBenchMeshes(scene);
targets.register(scene);
scene.updateMatrixWorld(true);
const blocked=[];
for(const [id,landing] of result){
 const [x,z,w,d,a]=plan.revisedFootprints.stations[id];
 const solids=[];targets.coverInstrument(id,true);scene.traverseVisible(o=>{if(o.isMesh&&(o.layers.mask&1))solids.push(o);});targets.coverInstrument(id,false);
 for (const h of [1.16,1.62]){
 const eye=new Vector3(landing.x,h,landing.z);
 const samples=[[-.236,.03,.019],[0,.03,.019],[.25,.08,.04],[.25,.10,-.03]];
 for(let j=0;j<4;j++)samples.push([-.229+(j-1.5)*.063,.109,-.047]);
 for(let j=-3;j<=3;j++)samples.push([j*.10,.03,.21],[j*.10,.21,-.14],[j*.10,.61,-.14]);
 for(let j=0;j<10;j++)samples.push([(j-4.5)*.070,.196,-.093]);
 for(const [u,y,b] of samples){
 const v=d-.154+b;
 const target=new Vector3(x+Math.cos(a)*u+Math.sin(a)*v,.916+y,z-Math.sin(a)*u+Math.cos(a)*v);
 const dir=target.sub(eye),distance=dir.length();
 const hit=new Raycaster(eye,dir.normalize(),.01,distance-.004).intersectObjects(solids,false)[0];
 if(hit)blocked.push(id+' / '+h+' / '+u+' / '+y+' / '+hit.object.userData.equipmentId+' / '+hit.object.name);
 }
 }
}
console.log('Approach check',result.size,blocked.length,[...new Set(blocked.map(b=>b.split(' ')[0]+' '+b.split(' ').at(-1)))],blocked.slice(0,5));
assert.equal(blocked.length,0);
