// Exact original two dry fixture groups and distinct rigid historical archive.
// No physical mounting, optical path, device setup, motion trajectory or calibration.
import {center,validCell,GRID} from "./state.mjs";
const must=(x,m)=>{if(!x)throw Error(m)};
const componentNames={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},componentCounts={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
export function decodeGLB(input){
 const b=input instanceof ArrayBuffer?input:input.buffer.slice(input.byteOffset,input.byteOffset+input.byteLength),v=new DataView(b);
 must(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===b.byteLength,"Invalid pinned GLB header");
 const n=v.getUint32(12,true),off=20+n;must(v.getUint32(16,true)===0x4e4f534a&&v.getUint32(off+4,true)===0x004e4942&&off+8+v.getUint32(off,true)===b.byteLength,"Invalid pinned GLB chunks");
 return {j:JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n))),b,bin:off+8};
}
export function makeGLB(T,bytes,origin){
 const {j,b,bin}=decodeGLB(bytes),data=new DataView(b);
 must(!j.images?.length&&!j.textures?.length&&(!j.extensionsRequired?.length||j.extensionsRequired.every(k=>["KHR_mesh_quantization","EXT_mesh_gpu_instancing"].includes(k))),"Unexpected pinned geometry features");
 const read=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],C=componentNames[a.componentType],c=componentCounts[a.type];must(C&&c&&v.buffer===0&&!a.sparse,"Unsupported original accessor");const start=bin+(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??c*C.BYTES_PER_ELEMENT,out=new C(a.count*c);must(start>=bin&&start+(a.count-1)*stride+c*C.BYTES_PER_ELEMENT<=b.byteLength,"Invalid original accessor range");
  for(let k=0;k<a.count;k++)for(let l=0;l<c;l++){const o=start+k*stride+l*C.BYTES_PER_ELEMENT;out[k*c+l]=C===Float32Array?data.getFloat32(o,true):C===Uint16Array?data.getUint16(o,true):C===Uint32Array?data.getUint32(o,true):C===Int16Array?data.getInt16(o,true):C===Int8Array?data.getInt8(o):data.getUint8(o)}
  return new T.BufferAttribute(out,c,a.normalized===true)};
 const mats=j.materials.map((m,i)=>{const q=m.pbrMetallicRoughness??{},rgba=q.baseColorFactor??[1,1,1,1],ext=m.extensions??{},unlit=Object.hasOwn(ext,"KHR_materials_unlit");must(!q.baseColorTexture&&Object.keys(ext).every(k=>k==="KHR_materials_unlit"),"Unexpected pinned material feature");const common={name:m.name??"documentary material "+i,color:new T.Color().setRGB(...rgba.slice(0,3)),opacity:rgba[3],transparent:m.alphaMode==="BLEND",depthWrite:m.alphaMode!=="BLEND",side:m.doubleSided?T.DoubleSide:T.FrontSide};return unlit?new T.MeshBasicMaterial(common):new T.MeshStandardMaterial({...common,metalness:q.metallicFactor??1,roughness:q.roughnessFactor??1,emissive:new T.Color().setRGB(...(m.emissiveFactor??[0,0,0]))})});
 // glTF missing normals use flat shading on a distinct material clone, never
 // invented vertex normals. Signed normalized quantized source attributes retain exact bytes.
 const geos=j.meshes.map(m=>m.primitives.map(p=>{const g=new T.BufferGeometry();must((p.mode??4)===4,"Unexpected primitive mode");for(const [key,name] of [["POSITION","position"],["NORMAL","normal"],["TEXCOORD_0","uv"]])if(p.attributes[key]!==undefined)g.setAttribute(name,read(p.attributes[key]));if(p.indices!==undefined)g.setIndex(read(p.indices));g.computeBoundingBox();g.computeBoundingSphere();let mat=mats[p.material];if(p.attributes.NORMAL===undefined&&mat.isMeshStandardMaterial){mat=mat.clone();mat.flatShading=true}return {g,mat}}));
 const nodes=j.nodes.map((n,i)=>{const o=new T.Group();o.name=n.name??"historical.node."+i;if(n.matrix){o.matrix.fromArray(n.matrix);o.matrixAutoUpdate=false}else{o.position.fromArray(n.translation??[0,0,0]);o.quaternion.fromArray(n.rotation??[0,0,0,1]);o.scale.fromArray(n.scale??[1,1,1])}o.userData={origin,sourceNode:o.name,nodeIndex:i,metadata:n.extras??null,passive:true};
  const ext=n.extensions??{},inst=ext.EXT_mesh_gpu_instancing;must(Object.keys(ext).every(k=>k==="EXT_mesh_gpu_instancing"),"Unexpected source node extension");
  if(n.mesh!==undefined)for(const [k,x] of geos[n.mesh].entries()){let m;if(inst){const a=inst.attributes;must(Object.keys(a).length===3&&["TRANSLATION","ROTATION","SCALE"].every(k=>Number.isInteger(a[k])),"Unsupported original instance transforms");const tr=read(a.TRANSLATION),ro=read(a.ROTATION),sc=read(a.SCALE);must(tr.itemSize===3&&ro.itemSize===4&&sc.itemSize===3&&tr.count===ro.count&&tr.count===sc.count&&tr.count>0,"Malformed source instance arrays");m=new T.InstancedMesh(x.g,x.mat,tr.count);const matrix=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3();for(let k=0;k<tr.count;k++){p.fromArray(tr.array,k*3);q.fromArray(ro.array,k*4);scale.fromArray(sc.array,k*3);must([...p.toArray(),...q.toArray(),...scale.toArray()].every(Number.isFinite),"Nonfinite original instance transform");matrix.compose(p,q,scale);m.setMatrixAt(k,matrix)}m.instanceMatrix.needsUpdate=true;m.computeBoundingBox();m.computeBoundingSphere();m.userData.sourceInstanceCount=tr.count}
   else m=new T.Mesh(x.g,x.mat);m.name=o.name+"/primitive-"+k;m.userData={...m.userData,origin,sourceNode:o.name,nodeIndex:i,primitive:k,passive:true};o.add(m)}return o});
 j.nodes.forEach((n,i)=>{for(const k of n.children??[])nodes[i].add(nodes[k])});const root=new T.Group();for(const i of j.scenes[j.scene??0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);if(origin==="original-documentary-source")must(new Set(nodes.map(n=>n.name)).size===nodes.length,"Duplicate original source identity");
 const by=Object.fromEntries(nodes.map((n,i)=>[origin==="historical-documentary-source"?"historical.node."+i:n.name,n]));return {root,nodes,by,j};
}
export const HISTORY_TRANSLATION=Object.freeze([0,0,1.22]);
export const SURFACE=.782;
export const VIEWS=Object.freeze({
 whole:{p:[1.65,1.55,2.15],t:[0,.42,0],w:1.95},
 front:{p:[0,.42,2.40],t:[0,.42,0],w:1.45},
 rear:{p:[0,.42,-2.40],t:[0,.42,0],w:1.45},
 side:{p:[2.40,.42,0],t:[0,.42,0],w:1.45},
 top:{p:[0,2.8,.000001],t:[0,.782,0],w:1.50},
 anchors:{p:[.48,1.38,.70],t:[-.0875,.803,-.0125],w:.44},
 recess:{p:[.79,1.40,.75],t:[.395,.782,.320],w:.23},
 panel:{p:[.58,.94,.85],t:[.348,.718,.472],w:.28},
 casters:{p:[.84,.38,.83],t:[.49,.060,.405],w:.34}
});
export const PART_LABELS=Object.freeze({frame:"Original fixed rail enclosure",legs:"Original fixed documentary legs",casters:"Original fixed caster/foot silhouettes",supports:"Original passive support silhouettes",inactive_panel:"Original inactive faceplate (passive)",breadboard:"Original modeled board recesses · inert lattice*",mount_A:"Original authored brass-colored dry envelope A*",mount_B:"Original authored teal dry envelope B*"});
export const SOURCE_ACTIONS=Object.freeze({mount_A:"select",mount_B:"select",breadboard:"place"});
const visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};
export function buildRig(T,original,installed,snapPoint){
 must(typeof snapPoint==="function","Exact verified source lattice required");const root=new T.Group(),source=makeGLB(T,original,"original-documentary-source"),prior=makeGLB(T,installed,"historical-documentary-source");
 const meshes=x=>x.nodes.flatMap(o=>o.children.filter(c=>c.isMesh)),count=x=>meshes(x).reduce((n,o)=>n+(o.isInstancedMesh?o.count:1),0),tri=x=>meshes(x).reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0);
 must(source.nodes.length===8&&count(source)===25&&tri(source)===22280&&prior.nodes.length===29&&count(prior)===29&&tri(prior)===72880,"Pinned original source topology changed");
 must(Object.keys(PART_LABELS).every(k=>source.by[k])&&source.nodes.every(n=>n.matrixAutoUpdate===true),"Missing exact original named components");
 const a=source.by.mount_A,b=source.by.mount_B,deck=source.by.breadboard;
 const eq=(v,p)=>v.toArray().every((x,i)=>x===p[i]);
 must(eq(a.position,[-.1375,SURFACE,-.0125])&&eq(b.position,[-.0375,SURFACE,-.0125])&&eq(deck.position,[0,SURFACE,0]),"Pinned original teaching fixture anchors changed");
 source.root.name="Exact original documentary desk";prior.root.name="Separate exact historical documentary desk";prior.root.position.fromArray(HISTORY_TRANSLATION);root.add(source.root,prior.root);root.updateMatrixWorld(true);
 const stationary=source.nodes.map(o=>o.matrixWorld.toArray()),historic=prior.nodes.map(o=>o.matrixWorld.toArray()),rawHistorical=prior.nodes.map(o=>o.matrix.toArray()),restA=a.position.clone(),restB=b.position.clone();
 must(prior.j.nodes.every((n,i)=>!n.matrix||n.matrix.every((x,k)=>Object.is(x,rawHistorical[i][k]))),"Exact original historical raw matrices changed");
 let mode="refined",known=false,current=null;
 function update(){root.visible=known;source.root.visible=known&&mode!=="prior";prior.root.visible=known&&mode==="prior";a.position.copy(restA);b.position.copy(restB);
  if(known&&mode==="refined"){for(const [id,o] of [["A",a],["B",b]]){const p=center(current.pos[id]);o.position.set(p.x/1000,SURFACE,p.z/1000)}}root.updateMatrixWorld(true)
 }
 function apply(s){known=!!s;current=s??null;update()}
 function setMode(n){must(["source","prior","refined"].includes(n),"Unknown documentary mode");mode=n;update()}
 const box=o=>new T.Box3().setFromObject(o,true),bounds=o=>{const b=box(o);return{min:b.min.toArray(),max:b.max.toArray(),size:b.getSize(new T.Vector3()).toArray()}};
 function firstHit(ray){if(!known)return null;root.updateMatrixWorld(true);for(const h of ray.intersectObject(root,true)){const o=h.object;if(!o.isMesh||!visible(o))continue;const d=o.userData,src=d.origin==="original-documentary-source";let action=null,value=null;
   // Exact nearest original mesh only. The board side/bottom, inactive
   // panel, frame and every historical surface are passive; never through
   // either original fixture. Recess floor and top rings are distinct
   // original primitives, not an invisible placement plane.
   if(src&&mode==="refined"){
    if(d.sourceNode==="mount_A"||d.sourceNode==="mount_B"){action="select";value=d.sourceNode.at(-1)}
    else if(d.sourceNode==="breadboard"&&h.face?.normal.y>.99){const p=source.root.worldToLocal(h.point.clone());if(p.y>=SURFACE-.004&&Math.abs(p.x)<=GRID.width/2000&&Math.abs(p.z)<=GRID.depth/2000){try{value=snapPoint(p.x*1000,p.z*1000);action="place"}catch{value=null}}}
   }
   return {name:src?PART_LABELS[d.sourceNode]:d.sourceNode,sourceNode:d.sourceNode,nodeIndex:d.nodeIndex,primitive:d.primitive,origin:d.origin,source:src,authored:false,passive:action===null,action,value,instance:h.instanceId??null,point:h.point.toArray(),distance:h.distance,normal:h.face?.normal.toArray()??null}
  }return null}
 function target(n){if(!known)return null;const d=mode==="prior"?prior.by[n]:source.by[n];if(!d||!visible(d))return null;return box(d).getCenter(new T.Vector3())}
 function targetCell(col,row){if(!known||mode==="prior"||!validCell({col,row}))return null;const p=center({col,row});return source.root.localToWorld(new T.Vector3(p.x/1000,SURFACE,p.z/1000))}
 function metrics(){if(!known)return null;return{sourceBodyUUID:source.root.uuid,historyBodyUUID:prior.root.uuid,mountAUUID:a.uuid,mountBUUID:b.uuid,sourceBodyVisible:visible(source.root),historyBodyVisible:visible(prior.root),sourceBox:bounds(source.root),historyBox:bounds(prior.root),sourceNodes:Object.fromEntries(Object.keys(PART_LABELS).map(k=>[k,source.by[k].uuid])),mode,physicalAction:false,sourceStationaryExceptAuthoredGroups:source.nodes.every((o,i)=>o===a||o===b||o.matrixWorld.toArray().every((x,j)=>Object.is(x,stationary[i][j]))),historyTransformStable:prior.nodes.every((o,i)=>o.matrixWorld.toArray().every((x,j)=>Object.is(x,historic[i][j]))&&o.matrix.toArray().every((x,j)=>Object.is(x,rawHistorical[i][j]))),sourceStationaryComparisonMode:mode!=="refined",sourceAtRest:a.position.equals(restA)&&b.position.equals(restB),mountALocal:a.position.toArray(),mountBLocal:b.position.toArray(),mountAWorld:a.getWorldPosition(new T.Vector3()).toArray(),mountBWorld:b.getWorldPosition(new T.Vector3()).toArray(),deckLocal:deck.position.toArray(),historicalDraws:count(prior),sourceDraws:count(source),modeledHoleCount:GRID.columns*GRID.rows}}
 update();return Object.freeze({root,source,prior,labels:[],apply,setMode,firstHit,target,targetCell,metrics})
}
