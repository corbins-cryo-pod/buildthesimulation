// Read-only canonical actual browser-mesh export for matched offline documentary figures.
// node scripts/equipment/04-06/physical-export.mjs > /tmp/wet-bench-mesh.json
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createEnhanced,VIEWS,modelBounds} from '../../../src/lib/equipment/04-06/enhanced-model.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const direct=readFileSync('public/equipment/04-06/wet-bench.glb'),history=readFileSync('public/simulations/crystal-palace/working-models/04-06.glb.gz');
const original=(await new GLTFLoader().parseAsync(direct.buffer.slice(direct.byteOffset,direct.byteOffset+direct.byteLength),'')).scene,q=createEnhanced();
function rows(scene){scene.updateMatrixWorld(true);const rr=[];scene.traverse(m=>{if(!m.isMesh)return;for(let n=m;n;n=n.parent)if(!n.visible)return;
 const g=m.geometry,p=g.attributes.position,i=g.index,index=i?Array.from(i.array):Array.from({length:p.count},(_,x)=>x),v=new T.Vector3(),positions=[];
 for(let j=0;j<p.count;j++){v.fromBufferAttribute(p,j).applyMatrix4(m.matrixWorld);positions.push(v.x,-v.z,v.y)}
 if(Array.isArray(m.material))throw Error('Geometry export requires one source material per mesh');const a=m.material;
 rr.push({name:m.name,positions,index,owner:m.userData.owner??null,material:{name:a.name,color:a.color.toArray(),metal:a.metalness??0,rough:a.roughness??.5,opacity:a.opacity??1}})
 });return rr}
const old=rows(original),closed=rows(q.scene),bounds=modelBounds(q);q.apply({shield:true,tray:true,wand:true});const open=rows(q.scene);
const views={
 'physical-overview':{p:VIEWS.whole.p,t:[0,.85,.02],span:2.45},
 'physical-front':{p:VIEWS.front.p,t:VIEWS.front.t,span:2.05},
 'physical-side':{p:VIEWS.side.p,t:VIEWS.side.t,span:2.05},
 'physical-rear':{p:VIEWS.rear.p,t:VIEWS.rear.t,span:2.05},
 'physical-interior':{p:[1.5,1.65,2.1],t:[0,.99,.1],span:1.17},
 'physical-controls':{p:VIEWS.controls.p,t:VIEWS.controls.t,span:.70},
 'physical-basin':{p:VIEWS.basin.p,t:VIEWS.basin.t,span:.94},
 'physical-hinge':{p:[.92,1.69,1.39],t:[.67,1.38,.27],span:.49},
 'physical-wand':{p:VIEWS.wand.p,t:VIEWS.wand.t,span:.69},
};
console.log(JSON.stringify({models:{original:old,closed,open},views,source:{directBytes:direct.length,directSha:sha(direct),historyBytes:history.length,historySha:sha(history),closedBounds:bounds,triangles:Object.fromEntries([['original',old],['closed',closed],['open',open]].map(([k,v])=>[k,v.reduce((n,m)=>n+m.index.length/3,0)])),sourceGeometry:'Canonical actual Three world coordinate positions and indices, converted x,-z,y for Blender, no independent decorative model; historical source archived but not loaded in this offline direct/enhanced comparison.'}}));
