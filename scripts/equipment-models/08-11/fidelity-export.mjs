// Matched-scale proof exports the exact source Three meshes, not a separate cosmetic copy.
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createEnhancedModel,enhancedParts} from '../../../src/lib/equipment/08-11/enhanced-model.mjs';
const artwork=JSON.parse(readFileSync(new URL('../../../public/equipment/08-11/example-artwork.json',import.meta.url)));
const model=createEnhancedModel(artwork);
const visible=m=>{for(let p=m;p;p=p.parent)if(!p.visible)return false;return true};
const capture=()=>[...model.owners].map(([m,owner])=>{const p=m.geometry.attributes.position,n=m.geometry.attributes.normal;return {name:m.name,owner,visible:visible(m),positions:Array.from(p.array),normal:n?Array.from(n.array):null,indices:m.geometry.index?Array.from(m.geometry.index.array):null,material:m.material.name,color:m.material.color.toArray(),metalness:m.material.metalness,roughness:m.material.roughness,opacity:m.material.opacity,world:m.matrixWorld.elements.slice()}});
const closed=capture(),extent=new T.Box3().setFromObject(model.scene);
model.apply({hood:true,head:false,coupon:false});const opened=capture();
model.apply({hood:true,head:true,coupon:true});const inspected=capture();
const views={
 whole:{position:[1.14,.90,1.31],target:[0,.27,0],fov:36,pose:'closed'},
 front:{position:[.0,.64,1.48],target:[0,.26,0],fov:37,pose:'closed'},
 side:{position:[1.47,.65,.11],target:[0,.27,0],fov:37,pose:'closed'},
 rear:{position:[.94,.71,-1.15],target:[0,.25,-.03],fov:38,pose:'closed'},
 open:{position:[.90,.89,1.05],target:[0,.43,-.08],fov:42,pose:'opened'},
 bed:{position:[.36,.66,.65],target:[0,.285,.035],fov:39,pose:'opened'},
 head:{position:[.29,.53,.48],target:[0,.39,-.055],fov:31,pose:'opened'},
 coupon:{position:[.16,.48,.36],target:[0,.274,.082],fov:29,pose:'inspected'}
};
const counts=Object.fromEntries(enhancedParts.map(p=>[p.id,closed.filter(m=>m.owner===p.id).length]));
console.log(JSON.stringify({schema:'bts.lpkf.s104.fidelity-render.v1',nominalUnits:'metres (nominal OEM envelope, individually inferred parts)',source:closed,opened,inspected,views,extent:[extent.min.toArray(),extent.max.toArray()],ownerParts:enhancedParts,ownerMeshCounts:counts,triangles:closed.reduce((n,m)=>n+(m.indices?m.indices.length:m.positions.length/3)/3,0)}));
