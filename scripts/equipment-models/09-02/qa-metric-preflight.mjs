import assert from "node:assert/strict";import {readFileSync,writeFileSync} from "node:fs";import {gunzipSync} from "node:zlib";import * as T from "../../../public/vendor/three/three.module.js";
import {buildRig,VIEWS,INSTALLED_ALIGNMENT} from "../../../public/equipment-prototypes/09-02/current/rig.mjs";
const source=readFileSync(new URL("../../../public/equipment/09-02/b1500a.glb",import.meta.url)),prior=gunzipSync(readFileSync(new URL("../../../public/simulations/crystal-palace/working-models/09-02.glb.gz",import.meta.url))),rig=buildRig(T,source,prior);
const groups={broad:["whole","front","rear","side","left"],control:["console","panel"],ports:["rearModule","ports"],fixture:["fixture","pads"],dark:["whole"]};const rows=[];
assert.deepEqual(rig.prior.root.position.toArray(),INSTALLED_ALIGNMENT);assert.deepEqual(rig.prior.root.scale.toArray(),[1,1,1]);
for(const [group,views] of Object.entries(groups))for(const name of views){
 const v=VIEWS[name],camera=new T.OrthographicCamera(-v.w/2,v.w/2,v.w*3/8,-v.w*3/8,.01,30);camera.position.fromArray(v.p);camera.lookAt(...v.t);camera.updateMatrixWorld(true);
 for(const [mode,root] of [["source",rig.source.root],["prior",rig.prior.root],["refined",rig.live.root]]){
  root.updateWorldMatrix(true,true);const bounds=new T.Box3().setFromObject(root,true),ndc=[];
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])ndc.push(new T.Vector3(x,y,z).project(camera).toArray());
  const min=[0,1,2].map(i=>Math.min(...ndc.map(a=>a[i]))),max=[0,1,2].map(i=>Math.max(...ndc.map(a=>a[i])));
  if(group==="broad"||group==="dark")assert.ok(min[0]>=-1&&max[0]<=1&&min[1]>=-1&&max[1]<=1,[group,name,mode,min,max]);
  rows.push({group,view:name,mode,spanM:v.w,verticalSpanM:v.w*.75,position:v.p,target:v.t,projection:camera.projectionMatrix.toArray(),worldInverse:camera.matrixWorldInverse.toArray(),boundsM:[bounds.min.toArray(),bounds.max.toArray()],ndc:[min,max],scope:group==="broad"||group==="dark"?"whole-body fit":"explicit fixed detail macro, full body not required"});
 }
}
assert.equal(rows.length,36);writeFileSync(process.argv[2],JSON.stringify({pass:true,scope:"pure planned common metric projection not actual pixels",rows},null,2)+"\n");console.log("36 common-scale planned views; no actual browser or visual claim");
