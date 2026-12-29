import assert from "node:assert/strict";import {readFileSync,writeFileSync} from "node:fs";import {gunzipSync} from "node:zlib";import * as T from "../../../public/vendor/three/three.module.js";
import {buildRig,VIEWS,INSTALLED_ALIGNMENT} from "../../../public/equipment-prototypes/09-02/current/rig.mjs";
const source=readFileSync(new URL("../../../public/equipment/09-02/b1500a.glb",import.meta.url)),prior=gunzipSync(readFileSync(new URL("../../../public/simulations/crystal-palace/working-models/09-02.glb.gz",import.meta.url))),rig=buildRig(T,source,prior);
const groups={broad:["whole","front","rear","side","left"],control:["console","panel"],ports:["rearModule","ports"],fixture:["fixture","pads"],dark:["whole"]};const rows=[];
assert.deepEqual(rig.prior.root.position.toArray(),INSTALLED_ALIGNMENT);assert.deepEqual(rig.prior.root.scale.toArray(),[1,1,1]);
const rect=a=>({minX:Math.min(...a.map(p=>p.x)),maxX:Math.max(...a.map(p=>p.x)),minY:Math.min(...a.map(p=>p.y)),maxY:Math.max(...a.map(p=>p.y))});
const overlap=(a,b)=>a.minX<b.maxX&&a.maxX>b.minX&&a.minY<b.maxY&&a.maxY>b.minY;
function rearLabelProjection(camera,view){
 const source=rig.source.by["Static Graphite engraved legends"];source.updateWorldMatrix(true,false);const at=source.geometry.attributes.position,ix=source.geometry.index,printed=[];
 for(let i=0;i<(ix?ix.count:at.count);i+=3){const p=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(at,ix?ix.getX(i+k):i+k).applyMatrix4(source.matrixWorld));if(p.every(x=>Math.abs(x.z+.289)<.00001))printed.push(rect(p.map(x=>x.project(camera))))}
 assert.ok(printed.length>100);
 const named=rig.labels.filter(n=>n.name.includes("port label")||n.name.includes("sense passive note")||n.name.includes("named bay")||n.name.includes("source configuration note"));
 const labels=named.map(n=>{n.updateWorldMatrix(true,false);const a=n.geometry.attributes.position,p=[];for(let i=0;i<a.count;i++)p.push(new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(n.matrixWorld).project(camera));const b=rect(p),ndc=n.getWorldPosition(new T.Vector3()).project(camera).toArray(),glyphOverlap=printed.filter(q=>overlap(b,q)).length;assert.equal(glyphOverlap,0,view+" "+n.name);return {legend:n.userData.legend,centerNDC:ndc,rectNDC:b,heightM:n.userData.labelHeight,originalGlyphTriangleIntersections:glyphOverlap,fullyInside:b.minX>=-1&&b.maxX<=1&&b.minY>=-1&&b.maxY<=1}});
 for(let i=0;i<labels.length;i++)for(let j=0;j<i;j++)assert.ok(!overlap(labels[i].rectNDC,labels[j].rectNDC),"authored rear label intersection");
 const common=labels.find(x=>x.legend==="COMMON");assert.equal(common.fullyInside,view==="ports");for(const label of labels.filter(x=>["FORCE","LCUR","LPOT","HPOT","HCUR"].includes(x.legend)))assert.ok(label.fullyInside,view+" "+label.legend);
 return {printedSourceTriangles:printed.length,authoredOverlapCount:0,labels};
}

for(const [group,views] of Object.entries(groups))for(const name of views){
 const v=VIEWS[name],camera=new T.OrthographicCamera(-v.w/2,v.w/2,v.w*3/8,-v.w*3/8,.01,30);camera.position.fromArray(v.p);camera.lookAt(...v.t);camera.updateMatrixWorld(true);
 for(const [mode,root] of [["source",rig.source.root],["prior",rig.prior.root],["refined",rig.live.root]]){
  root.updateWorldMatrix(true,true);const bounds=new T.Box3().setFromObject(root,true),ndc=[];
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])ndc.push(new T.Vector3(x,y,z).project(camera).toArray());
  const min=[0,1,2].map(i=>Math.min(...ndc.map(a=>a[i]))),max=[0,1,2].map(i=>Math.max(...ndc.map(a=>a[i])));
  if(group==="broad"||group==="dark")assert.ok(min[0]>=-1&&max[0]<=1&&min[1]>=-1&&max[1]<=1,[group,name,mode,min,max]);
  rows.push({group,view:name,mode,spanM:v.w,verticalSpanM:v.w*.75,position:v.p,target:v.t,projection:camera.projectionMatrix.toArray(),worldInverse:camera.matrixWorldInverse.toArray(),boundsM:[bounds.min.toArray(),bounds.max.toArray()],ndc:[min,max],scope:group==="broad"||group==="dark"?"whole-body fit":"explicit fixed detail macro, full body not required",rearLabels:mode==="refined"&&["ports","rearModule"].includes(name)?rearLabelProjection(camera,name):null});
 }
}
assert.equal(rows.length,36);writeFileSync(process.argv[2],JSON.stringify({pass:true,scope:"pure planned common metric projection not actual pixels",rows},null,2)+"\n");console.log("36 common-scale planned views; no actual browser or visual claim");
