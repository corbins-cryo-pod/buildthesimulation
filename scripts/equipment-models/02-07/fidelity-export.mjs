// Offline matched-metric source geometry export; actual browser paint/operation
// remains a separate later proof. Each source pose uses identical mesh identity.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolveNodes,documentaryOwners,viewPlan} from '../../../src/lib/equipment/02-07/documentary.mjs';
import {createEnhancedModel,DRY,parts} from '../../../src/lib/equipment/02-07/enhanced-model.mjs';
globalThis.self=globalThis;globalThis.ProgressEvent=class ProgressEvent extends Event{constructor(t,v){super(t);Object.assign(this,v)}};
const load=async b=>new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const historyRaw=gunzipSync(readFileSync('public/simulations/crystal-palace/working-models/02-07.glb.gz'));
const d=await load(readFileSync('public/equipment/02-07/laurell.glb')),h=await load(historyRaw),dn=resolveNodes(d,'direct'),hn=resolveNodes(h,'history'),D=documentaryOwners(dn,'direct'),H=documentaryOwners(hn,'history'),wafer=dn.get(42),m=createEnhancedModel(wafer);
const shown=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true};
const xyz=(a,n)=>{if(!a)return null;const out=[];for(let i=0;i<a.count;i++)for(let k=0;k<n;k++)out.push(a.getComponent(i,k));return out};
const row=(o,owner)=>{const g=o.geometry,ma=o.material;return {name:o.name,owner,positions:xyz(g.attributes.position,3),normal:xyz(g.attributes.normal,3),uv:xyz(g.attributes.uv,2),indices:g.index?Array.from(g.index.array):null,material:ma.name||o.name+' material',color:ma.color.toArray(),metalness:ma.metalness??0,roughness:ma.roughness??.65,opacity:ma.opacity,transparent:ma.transparent,label:ma.userData?.documentaryLabel??null,visible:shown(o),world:o.matrixWorld.elements.slice()}};
const capture=(root,owners)=>{root.updateMatrixWorld(true);return [...owners].map(([o,id])=>row(o,id))};
const poseRows=(root,owners)=>{root.updateMatrixWorld(true);return [...owners].map(([o,id])=>({name:o.name,owner:id,visible:shown(o),world:o.matrixWorld.elements.slice()}))};
const before=capture(d.scene,D.owners),pivot=dn.get(19),pivotRest=pivot.quaternion.clone();pivot.rotation.x=-75*Math.PI/180;const beforeOpen=poseRows(d.scene,D.owners);pivot.quaternion.copy(pivotRest);
const historical=capture(h.scene,H.owners);
// Headless GLTFLoader does not decode embedded image textures. Retain the
// exact immutable historical PNG bufferViews independently, by source node.
const n=historyRaw.readUInt32LE(12),j=JSON.parse(historyRaw.subarray(20,20+n)),bin=28+n,historyImages=j.images.map((im,i)=>{const b=j.bufferViews[im.bufferView];if(im.mimeType!=='image/png'||b.buffer!==0)throw Error('Unexpected retained historical image');return {i,bytes:historyRaw.subarray(bin+(b.byteOffset||0),bin+(b.byteOffset||0)+b.byteLength).toString('base64')}});
if(historyImages.length!==9)throw Error('Historical native artwork roster');
const hi=new Map([...hn].map(([i,o])=>[o,i]));let ri=0;
for(const [o]of H.owners){const node=j.nodes[hi.get(o)],prim=j.meshes[node.mesh].primitives[0],m=j.materials[prim.material],image=m.pbrMetallicRoughness?.baseColorTexture;if(image!==undefined)historical[ri].historyTexture=j.textures[image.index].source;ri++;}
m.attachWafer();m.apply();const enhanced=capture(m.scene,m.owners),extent=new T.Box3().setFromObject(m.scene);
m.apply({lidOpen:1,latchOpen:1,waferPosition:DRY.stage});const opened=poseRows(m.scene,m.owners);
m.apply({lidOpen:1,latchOpen:1,waferPosition:DRY.seat});const seated=poseRows(m.scene,m.owners);
m.apply({pressed:'key-rev'});const pressed=poseRows(m.scene,m.owners);
m.apply({latchOpen:1});const released=poseRows(m.scene,m.owners);
const v=(view,pose,over={})=>({...viewPlan('enhanced',view,1200/840),pose,...over});
const views={
 whole:v('whole','closed'),
 front:v('front','closed'),
 rear:v('rear','closed'),
 open:v('lid','opened',{position:[.37,.50,.51],target:[0,.31,-.04],fov:41}),
 bowl:v('bowl','seated',{position:[-.15,.53,.40],target:[0,.235,0],fov:36}),
 chuck:v('chuck','opened',{position:[.06,.36,.14],target:[0,.224,0],fov:31}),
 controller:v('controller','pressed'),
 latch:v('front','released',{position:[.11,.28,.38],target:[0,.212,.141],fov:31}),
 collector:v('rear','closed',{position:[.16,.23,-.47],target:[0,.139,-.19],fov:35}),
 staging:v('rack','closed')
};
const counts=Object.fromEntries(parts.map(p=>[p.id,enhanced.filter(o=>o.owner===p.id).length]));
console.log(JSON.stringify({schema:'bts.laurell.02-07.fidelity-render.v1',units:'metres, authored nominal source geometry',before,beforeOpen,historical,historyImages,historyComparisonOffset:[.09,-.886,.7],source:enhanced,opened,seated,pressed,released,views,extent:[extent.min.toArray(),extent.max.toArray()],ownerMeshCounts:counts,triangles:enhanced.reduce((n,o)=>n+(o.indices?o.indices.length:o.positions.length/3)/3,0)}));
