// Reproduce exact source model geometry/material/camera data for an offline matched
// inspection render. The renderer does not independently rebuild a cosmetic copy.
import * as T from 'three';
import {createEnhancedModel,previewEnhanced,enhancedParts,visibleEnhancedAnchor,enhancedViewPlan} from '../../../src/lib/equipment/08-05/enhanced-model.mjs';
import {viewPlan} from '../../../src/lib/equipment/08-05/documentary.mjs';
const model=createEnhancedModel(),aspect=1200/840;
const mesh=[...model.owners].map(([m,owner])=>{
 const p=m.geometry.attributes.position,n=m.geometry.attributes.normal;
 return {name:m.name,owner,positions:Array.from(p.array),normal:n?Array.from(n.array):null,indices:m.geometry.index?Array.from(m.geometry.index.array):null,material:m.material.name,color:m.material.color.toArray(),metalness:m.material.metalness,roughness:m.material.roughness,world:m.matrixWorld.elements.slice()}
});
previewEnhanced(model,true,true);
const moved=[...model.owners].map(([m])=>m.matrixWorld.elements.slice());
previewEnhanced(model,false,false);
const views={};
for(const v of ['whole','front','stage','head','console','rear']){
 const open=['stage','head'].includes(v);views[v]={...viewPlan('direct',v,aspect,open),legacyGuardOpen:open};
}
views.side={position:[2.75,1.55,-1.65],target:[.22,.90,0],fov:40,legacyGuardOpen:false};
views.coupon={...enhancedViewPlan('coupon',aspect),legacyGuardOpen:true};
const extent=new T.Box3().setFromObject(model.scene),owners=Object.fromEntries(enhancedParts.map(p=>[p.id,mesh.filter(m=>m.owner===p.id).length]));
const count=mesh.reduce((s,m)=>s+(m.indices?m.indices.length:m.positions.length/3)/3,0);
console.log(JSON.stringify({schema:'bts.fl300.fidelity-render.v1',nominalUnits:'metres (authored, not measured)',source:mesh,moved,views,extent:[extent.min.toArray(),extent.max.toArray()],ownerParts:enhancedParts,ownerMeshCounts:owners,triangles:count}));
