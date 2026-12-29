import test from 'node:test';import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';import {readFileSync} from 'node:fs';import * as T from '../public/vendor/three/three.module.js';import {detailedModel,requiredSourceNode} from '../public/equipment-prototypes/08-02/current/model-asset.mjs';import {createNativeRig} from '../public/equipment-prototypes/08-02/current/native-rig.mjs';import {fitPerspective} from '../public/equipment-prototypes/08-02/current/metric-camera.mjs';import {state} from '../public/equipment-prototypes/08-02/current/device.mjs';import {instrumentIdentity,TAG_RECT} from '../public/equipment-prototypes/08-02/current/identity-plate.mjs';
registerHooks({resolve(x,c,n){return n(x==='/vendor/three/three.module.js'?new URL('../public/vendor/three/three.module.js',import.meta.url).href:x,c);}});
const loader=async()=>{const {GLTFLoader}=await import('../public/simulations/foundry/cleanroom-gltf.js');return detailedModel(new GLTFLoader(),{fetchAsset:async()=>({ok:true,text:async()=>readFileSync(new URL('../public/equipment-prototypes/08-02/index.html',import.meta.url),'utf8')})});};
const visible=o=>{for(;o;o=o.parent)if(o.visible===false)return false;return true;};
const opaque=o=>(Array.isArray(o.material)?o.material:[o.material]).some(m=>m?.visible!==false&&(m?.opacity??1)>.1);
test('front-right source porcelain inventory print keeps source topology, envelope, ordinary material and disposal exact',async()=>{
 const root=await loader(),host=new T.Group();host.position.set(3.8,1.1,-2.7);host.rotation.y=.83;root.rotation.y=-.43;host.add(root);host.updateMatrixWorld(true);
 const e=requiredSourceNode(root,'Enclosure'),mesh=requiredSourceNode(root,'Enclosure • Muted porcelain enamel'),before=new T.Box3().setFromObject(root,true),old={g:mesh.geometry,m:mesh.material},counts=old.g.index.count;
 let disposed=0;old.g.addEventListener('dispose',()=>disposed++);old.m.addEventListener('dispose',()=>disposed++);
 const tag=instrumentIdentity(T,e);assert.throws(()=>instrumentIdentity(T,e),/inventory tag/);
 assert.equal(tag.mesh,mesh);assert.equal(tag.oldGeometry,old.g);assert.equal(tag.oldMaterial,old.m);
 assert.equal(mesh.material[0],old.m);assert.equal(mesh.material[1].roughness,old.m.roughness);assert.equal(mesh.material[1].metalness,old.m.metalness);
 assert.deepEqual(mesh.material[1].color.toArray(),old.m.color.toArray());
 assert.deepEqual(mesh.geometry.attributes.position.array,old.g.attributes.position.array);assert.deepEqual(mesh.geometry.attributes.normal.array,old.g.attributes.normal.array);assert.deepEqual(mesh.geometry.index.array,old.g.index.array);
 assert.deepEqual(mesh.geometry.groups,[{start:0,count:624,materialIndex:0},{start:624,count:6,materialIndex:1},{start:630,count:counts-630,materialIndex:0}]);
 host.updateMatrixWorld(true);assert.deepEqual(new T.Box3().setFromObject(root,true),before);
 const {data,width,height}=tag.texture.image;assert.equal(width,1024);assert.equal(height,324);assert.deepEqual([...data.slice(0,4)],[255,255,255,255]);
 let dark=0,tan=0,white=0;for(let i=0;i<data.length;i+=4){assert.equal(data[i+3],255);if(data[i]<100)dark++;else if(data[i]===255&&data[i+1]===255&&data[i+2]===255)white++;else tan++;}
 assert.ok(dark>1000&&tan>10000&&white>10000,{dark,tan,white});
 assert.ok(Math.abs(TAG_RECT.print[2]-TAG_RECT.print[0]-.112)<1e-12);assert.ok(Math.abs(TAG_RECT.print[3]-TAG_RECT.print[1]-.030)<1e-12);
 tag.dispose();tag.dispose();assert.equal(mesh.geometry,old.g);assert.equal(mesh.material,old.m);assert.equal(disposed,0);
 const next=instrumentIdentity(T,e);next.dispose();
});
test('all 91 actual label-area rays are exposed front and both three-quarter views with complete native rig, no invented floating tag',async()=>{
 const root=await loader(),host=new T.Group();host.position.set(3.8,1.1,-2.7);host.rotation.y=.83;root.rotation.y=-.43;host.add(root);const rig=createNativeRig(T,root);rig.advance(state(),0);host.updateMatrixWorld(true);const tag=rig.identity;
 const bbox=new T.Box3().setFromObject(root,true),views=[[0,0,1],[.87,.42,1.03],[-.87,.42,1.03]],hits=[];
 for(const d of views){
  const cam=new T.PerspectiveCamera(42,1.22,.00016,24);fitPerspective(T,cam,bbox,new T.Vector3(...d).applyQuaternion(root.getWorldQuaternion(new T.Quaternion())),{margin:.86});
  let n=0;for(let j=0;j<7;j++)for(let i=0;i<13;i++){
   const p=tag.enclosure.localToWorld(new T.Vector3(.149+.112*i/12,.031+.030*j/6,.35)),ray=new T.Raycaster(cam.position,p.clone().sub(cam.position).normalize());
   const hit=ray.intersectObject(root,true).find(h=>visible(h.object)&&opaque(h.object));if(hit?.object===tag.mesh&&hit.face.materialIndex===1)n++;
  }hits.push(n);
 }
 assert.deepEqual(hits,[91,91,91]);console.log('actual source surface visible label rays',hits);rig.dispose();
});
