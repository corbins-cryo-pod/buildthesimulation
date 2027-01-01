// Exact authored Three mesh/material and same world-scale camera receipt; no cosmetic copy.
import * as T from 'three';
import {createEnhancedModel,enhancedParts} from '../../../src/lib/equipment/08-06/enhanced-model.mjs';
import {viewPlan,directViews} from '../../../src/lib/equipment/08-06/documentary.mjs';
const m=createEnhancedModel(),aspect=1200/840;
m.setPose('B2',false,true);
const source=[...m.owners].map(([o,owner])=>({name:o.name,owner,positions:Array.from(o.geometry.attributes.position.array),normal:Array.from(o.geometry.attributes.normal.array),indices:o.geometry.index?Array.from(o.geometry.index.array):null,material:o.material.name,color:o.material.color.toArray(),metalness:o.material.metalness,roughness:o.material.roughness,world:o.matrixWorld.elements.slice()}));
m.setPose('B1',true,true);const moved=[...m.owners].map(([o])=>o.matrixWorld.elements.slice());m.setPose('B2',false,true);
const views=Object.fromEntries(Object.keys(directViews).map(v=>[v,viewPlan('direct',v,aspect)]));views.coupon=viewPlan('enhanced','coupon',aspect);views.left=viewPlan('enhanced','left',aspect);
const bounds=new T.Box3().setFromObject(m.scene);
const ownerMeshCounts=Object.fromEntries(enhancedParts.map(p=>[p.id,source.filter(o=>o.owner===p.id).length]));
const triangles=source.reduce((a,o)=>a+(o.indices?.length??o.positions.length/3)/3,0);
console.log(JSON.stringify({schema:'bts.dage.fidelity-render.v1',nominalUnits:'metres (authored, not measured)',source,moved,views,extent:[bounds.min.toArray(),bounds.max.toArray()],ownerParts:enhancedParts,ownerMeshCounts,triangles}));
