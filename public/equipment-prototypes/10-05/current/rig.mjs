// Exact original source; distinct rigid historical archive with all native instances.
// Only original authored dummy focus/chart group motion in refined view.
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
export const HISTORY_TRANSLATION=Object.freeze([0,-.928,.65]);
// Fixed common metric views. Whole includes the wider exact historic floor
// marker field; the body views intentionally crop that field, never per-model fit.
export const VIEWS=Object.freeze({
 whole:{p:[.92,.82,1.22],t:[0,.30,0],w:1.40},
 body:{p:[.82,.74,1.05],t:[.025,.30,.04],w:1.05},
 front:{p:[.025,.30,1.30],t:[.025,.30,.04],w:1.02},
 rear:{p:[.025,.30,-1.30],t:[.025,.30,.04],w:1.02},
 side:{p:[1.30,.30,.04],t:[.025,.30,.04],w:1.02},
 top:{p:[0,1.45,.000001],t:[0,.27,0],w:1.30},
 console:{p:[.40,.24,.40],t:[.246,.045,.165],w:.235},
 chart:{p:[.22,.27,.40],t:[0,.192,.061],w:.235},
 objective:{p:[.22,.37,.39],t:[0,.283,.061],w:.215},
 camera:{p:[.24,.70,.43],t:[0,.535,.061],w:.215}
});
export const PART_LABELS=Object.freeze({Motorized_XY_base_157p2x300:"Original base enclosure (passive)",Main_steel_column:"Original upright column",SciCam_exterior:"Original camera-shaped housing (passive)",Condenser_front_window:"Original lower optical window (passive)",Objective_outer:"Original schematic objective shell",Objective_front_window:"Original upper optical window (passive)",Sample_stage_ring:"Original chart support",Inert_coupon_mount:"Original inert coupon carrier",Etched_reference_coupon:"Original dry etched coupon · select schematic marker",Focus_dial:"Original named dial · switch schematic plane",Focus_dial_token:"Original dial centre token (passive)",Stage_home_key:"Original named key · reset schematic lateral offset",Left_blunt_clearance_marker:"Original left blunt exterior marker (passive)",Right_blunt_clearance_marker:"Original right blunt exterior marker (passive)",Remote_focus_console:"Original remote-shaped enclosure (passive)",Inactive_stage_knob:"Original inactive exterior knob"});
export const SOURCE_ACTIONS=Object.freeze({Focus_dial:"cycle",Etched_reference_coupon:"pick",Stage_home_key:"home"});
const visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};
export function buildRig(T,original,installed){
 const root=new T.Group(),source=makeGLB(T,original,"original-documentary-source"),prior=makeGLB(T,installed,"historical-documentary-source");
 const meshes=x=>x.nodes.flatMap(o=>o.children.filter(c=>c.isMesh)),count=x=>meshes(x).reduce((n,o)=>n+(o.isInstancedMesh?o.count:1),0);
 must(source.nodes.length===83&&count(source)===80&&prior.nodes.length===63&&count(prior)===962,"Pinned original topology or historic native instance count changed");
 must(Object.keys(PART_LABELS).every(k=>source.by[k]),"Missing original named inspection component");
 const focus=source.by.Objective_focus_group,stage=source.by.Chart_stage_xy,coupon=source.by.Etched_reference_coupon;must(focus&&stage&&coupon?.parent===stage&&focus.position.y===.285&&stage.position.y===.174&&stage.position.z===.061,"Pinned authored dummy group anchors changed");
 source.root.name="Exact original schematic source";prior.root.name="Separate historical documentary source";prior.root.position.fromArray(HISTORY_TRANSLATION);root.add(source.root,prior.root);let mode="refined",known=false,current=null;root.updateMatrixWorld(true);
 const movable=new Set();for(const g of [focus,stage])g.traverse(o=>movable.add(o));const stationary=source.nodes.map(o=>o.matrixWorld.toArray()),historic=prior.nodes.map(o=>o.matrixWorld.toArray());
 const restFocus=focus.position.clone(),restStage=stage.position.clone();
 function update(){root.visible=known;source.root.visible=known&&mode!=="prior";prior.root.visible=known&&mode==="prior";focus.position.copy(restFocus);stage.position.copy(restStage);
  if(known&&mode==="refined"){focus.position.y=restFocus.y+current.focus*1e-6;stage.position.x=restStage.x-current.x*1e-6;stage.position.z=restStage.z-current.y*1e-6}root.updateMatrixWorld(true)}
 function apply(s){known=!!s;current=s??null;update()}
 function setMode(n){must(["source","prior","refined"].includes(n),"Unknown documentary view");mode=n;update()}
 const box=o=>new T.Box3().setFromObject(o,true),bounds=o=>{const b=box(o);return{min:b.min.toArray(),max:b.max.toArray(),size:b.getSize(new T.Vector3()).toArray()}};
 function firstHit(ray){if(!known)return null;root.updateMatrixWorld(true);const hits=ray.intersectObject(root,true);for(const h of hits){const o=h.object;if(!o.isMesh||!visible(o))continue;const d=o.userData,source=d.origin==="original-documentary-source",action=source&&mode==="refined"&&(SOURCE_ACTIONS[d.sourceNode]??null)||null;return{name:source?(PART_LABELS[d.sourceNode]??d.sourceNode.replaceAll("_"," ")):d.sourceNode,sourceNode:d.sourceNode,nodeIndex:d.nodeIndex,primitive:d.primitive,origin:d.origin,source,authored:false,passive:action===null,action,value:null,instance:h.instanceId??null,point:h.point.toArray(),distance:h.distance}}return null}
 function target(n){if(!known)return null;const d=mode==="prior"?prior.by[n]:source.by[n];if(!d||!visible(d))return null;return box(d).getCenter(new T.Vector3())}
 function metrics(){if(!known)return null;return{sourceBodyUUID:source.root.uuid,historyBodyUUID:prior.root.uuid,couponUUID:coupon.uuid,sourceBodyVisible:visible(source.root),historyBodyVisible:visible(prior.root),sourceBox:bounds(source.root),historyBox:bounds(prior.root),sourceNodes:Object.fromEntries(Object.keys(PART_LABELS).map(k=>[k,source.by[k].uuid])),mode,physicalAction:false,sourceStationaryExceptAuthoredGroups:source.nodes.every((o,i)=>movable.has(o)||o.matrixWorld.toArray().every((x,j)=>x===stationary[i][j])),historyTransformStable:prior.nodes.every((o,i)=>o.matrixWorld.toArray().every((x,j)=>x===historic[i][j])),sourceStationaryComparisonMode:mode!=="refined",sourceAtRest:focus.position.equals(restFocus)&&stage.position.equals(restStage),focusLocal:focus.position.toArray(),chartLocal:stage.position.toArray(),couponLocal:coupon.position.toArray(),couponWorld:coupon.getWorldPosition(new T.Vector3()).toArray(),historicalInstances:count(prior),historicMarkerInstances:meshes(prior).find(o=>o.isInstancedMesh)?.count??0}}
 update();return Object.freeze({root,source,prior,labels:[],apply,setMode,firstHit,target,metrics});
}
