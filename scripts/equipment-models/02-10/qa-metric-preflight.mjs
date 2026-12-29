// QA-only deterministic projection reference, not a screenshot or driver claim.
import * as T from "../../../public/vendor/three/three.module.js";
import * as solver from "../../../public/equipment/02-10/solver.mjs";
import {makeStation} from "../../../public/equipment-prototypes/02-10/current/state.mjs";
import {buildRig,VIEWS} from "../../../public/equipment-prototypes/02-10/current/rig.mjs";
import {readFileSync,writeFileSync} from "node:fs";
const file=p=>readFileSync(new URL("../../../"+p,import.meta.url));
const need=(x,m)=>{if(!x)throw Error(m)};
const state=makeStation(solver,JSON.parse(file("public/equipment/02-01/example-result.json")));let e=state.make();
for(const name of ["power","door","dockInput","dockOutput","door"])e=state.append(e,name);
const r=buildRig(T,file("public/equipment/02-10/delta12aq.glb"),file("public/equipment-prototypes/02-10/current/historical-dry.glb"));
r.apply(e.state);
const sets={broad:["whole","front","left","side","rear"],"closed-macro":["panel","console","fascia","rearService","service"],"cutaway-macro":["bay","chuck","input","output","service"],dark:["whole"]};
const out={scope:"pure projection only; not actual render",pass:false,details:r.details.length,planned:[],errors:[]};
try{
 for(const [set,views] of Object.entries(sets)){
  r.setCut(set==="cutaway-macro");
  for(const mode of ["source","prior","refined"]){r.setMode(mode);r.apply(e.state);
   for(const v of views){const q=VIEWS[v],w=q.w,c=new T.OrthographicCamera(-w/2,w/2,w*3/8,-w*3/8,.01,20);
    c.position.fromArray(q.p);c.lookAt(...q.t);c.updateMatrixWorld(true);r.root.updateMatrixWorld(true);
    let count=0;const bounds=[Infinity,-Infinity,Infinity,-Infinity];
    r.root.traverseVisible(o=>{if(!o.isMesh)return;count++;const b=o.geometry.boundingBox??(o.geometry.computeBoundingBox(),o.geometry.boundingBox);
     for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const p=o.localToWorld(new T.Vector3(x,y,z)).project(c);bounds[0]=Math.min(bounds[0],p.x);bounds[1]=Math.max(bounds[1],p.x);bounds[2]=Math.min(bounds[2],p.y);bounds[3]=Math.max(bounds[3],p.y)}
    });
    need(count>100&&bounds.every(Number.isFinite),mode+" "+v+" missing geometry");
    if(set==="broad")need(bounds.every(x=>Math.abs(x)<=1),mode+" "+v+" clipped whole envelope");
    out.planned.push({file:mode+"-"+set+"-"+v+".png",set,mode,view:v,cut:set==="cutaway-macro",width:w,visibleMeshCount:count,ndcBounds:bounds,camera:{position:c.position.toArray(),target:q.t,zoom:c.zoom,left:c.left,right:c.right,top:c.top,bottom:c.bottom,projection:c.projectionMatrix.toArray(),worldInverse:c.matrixWorldInverse.toArray()}});
   }
  }
 }
 need(out.planned.length===48&&new Set(out.planned.map(x=>x.file)).size===48,"Incorrect planned capture inventory");
 out.pass=true;
}catch(e){out.errors.push(String(e));throw e}finally{if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(out,null,2)+"\n");console.log(JSON.stringify({pass:out.pass,planned:out.planned.length,errors:out.errors}))}
