// Exact stationary original and independent historical documentary geometry.
// No source motion, material change, simulated device commands or hidden hit proxies.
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
 must(!j.images?.length&&!j.textures?.length&&(!j.extensionsRequired?.length||j.extensionsRequired.every(k=>k==="KHR_mesh_quantization")),"Unexpected pinned geometry features");
 const read=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],C=componentNames[a.componentType],c=componentCounts[a.type];must(C&&c&&v.buffer===0&&!a.sparse,"Unsupported original accessor");const start=bin+(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??c*C.BYTES_PER_ELEMENT,out=new C(a.count*c);must(start>=bin&&start+(a.count-1)*stride+c*C.BYTES_PER_ELEMENT<=b.byteLength,"Invalid original accessor range");
  for(let k=0;k<a.count;k++)for(let l=0;l<c;l++){const o=start+k*stride+l*C.BYTES_PER_ELEMENT;out[k*c+l]=C===Float32Array?data.getFloat32(o,true):C===Uint16Array?data.getUint16(o,true):C===Uint32Array?data.getUint32(o,true):C===Int16Array?data.getInt16(o,true):C===Int8Array?data.getInt8(o):data.getUint8(o)}
  return new T.BufferAttribute(out,c,a.normalized===true)};
 const mats=j.materials.map((m,i)=>{const q=m.pbrMetallicRoughness??{},rgba=q.baseColorFactor??[1,1,1,1];must(!q.baseColorTexture&&!m.extensions,"Unexpected pinned material feature");return new T.MeshStandardMaterial({name:m.name??"documentary material "+i,color:new T.Color().setRGB(...rgba.slice(0,3)),opacity:rgba[3],transparent:m.alphaMode==="BLEND",depthWrite:m.alphaMode!=="BLEND",side:m.doubleSided?T.DoubleSide:T.FrontSide,metalness:q.metallicFactor??1,roughness:q.roughnessFactor??1,emissive:new T.Color().setRGB(...(m.emissiveFactor??[0,0,0]))})});
 // glTF missing normals use flat shading on a distinct material clone, never
 // invented vertex normals. Signed normalized quantized source attributes retain exact bytes.
 const geos=j.meshes.map(m=>m.primitives.map(p=>{const g=new T.BufferGeometry();must((p.mode??4)===4,"Unexpected primitive mode");for(const [key,name] of [["POSITION","position"],["NORMAL","normal"],["TEXCOORD_0","uv"]])if(p.attributes[key]!==undefined)g.setAttribute(name,read(p.attributes[key]));if(p.indices!==undefined)g.setIndex(read(p.indices));g.computeBoundingBox();g.computeBoundingSphere();let mat=mats[p.material];if(p.attributes.NORMAL===undefined){mat=mat.clone();mat.flatShading=true}return {g,mat}}));
 const nodes=j.nodes.map((n,i)=>{const o=new T.Group();o.name=n.name??"historical.node."+i;if(n.matrix){o.matrix.fromArray(n.matrix);o.matrixAutoUpdate=false}else{o.position.fromArray(n.translation??[0,0,0]);o.quaternion.fromArray(n.rotation??[0,0,0,1]);o.scale.fromArray(n.scale??[1,1,1])}o.userData={origin,sourceNode:o.name,nodeIndex:i,metadata:n.extras??null,passive:true};
  if(n.mesh!==undefined)for(const [k,x] of geos[n.mesh].entries()){const m=new T.Mesh(x.g,x.mat);m.name=o.name+"/primitive-"+k;m.userData={origin,sourceNode:o.name,nodeIndex:i,primitive:k,passive:true};o.add(m)}return o});
 j.nodes.forEach((n,i)=>{for(const k of n.children??[])nodes[i].add(nodes[k])});const root=new T.Group();for(const i of j.scenes[j.scene??0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);must(new Set(nodes.map(n=>n.name)).size===nodes.length,"Duplicate source identity");
 return {root,nodes,by:Object.fromEntries(nodes.map(n=>[n.name,n])),j};
}
export const HISTORY_TRANSLATION=Object.freeze([.060,-1.114,.645]);
// All views are predetermined common metric projections. Macros show selected
// original documentary regions rather than adaptively fitting a model.
export const VIEWS=Object.freeze({
 whole:{p:[.24,.19,.32],t:[0,.052,0],w:.255},front:{p:[0,.052,.30],t:[0,.052,0],w:.215},rear:{p:[0,.052,-.30],t:[0,.052,0],w:.215},side:{p:[.30,.052,0],t:[0,.052,0],w:.215},top:{p:[0,.32,.000001],t:[0,.052,0],w:.215},
 exterior:{p:[.16,.135,.22],t:[0,.050,0],w:.20},vessel:{p:[.12,.098,.218],t:[0,.047,0],w:.115},handle:{p:[.08,.22,.11],t:[0,.091,.016],w:.105},base:{p:[0,.051,.25],t:[0,.015,0],w:.165}
});
export const PART_LABELS=Object.freeze({Bench_base:"Base",Vessel_seat:"Circular support",Glass_vessel_shell:"Original transparent shell",Glass_vessel_floor:"Original transparent lower surface",Glass_lip_0:"Lower rim",Glass_lip_1:"Upper rim",Handle_lift:"Original top handle (static)",Lift_cartridge:"Original upper assembly (static)",Socket_WE:"Original named surface 1 (passive)",Socket_RE:"Original named surface 2 (passive)",Socket_CE:"Original named surface 3 (passive)",Clip_WE:"Original named clip 1 (passive)",Clip_RE:"Original named clip 2 (passive)",Clip_CE:"Original named clip 3 (passive)"});
const visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};
export function buildRig(T,original,installed){
 const root=new T.Group(),source=makeGLB(T,original,"original-documentary-source"),prior=makeGLB(T,installed,"historical-documentary-source");
 const stats=x=>x.nodes.reduce((n,o)=>n+o.children.filter(c=>c.isMesh).length,0);
 must(source.nodes.length===100&&stats(source)===89&&prior.nodes.length===103&&stats(prior)===103,"Pinned documentary topology changed");
 must(Object.keys(PART_LABELS).every(k=>source.by[k]),"Missing original named inspection component");
 source.root.name="Exact stationary original documentary source";prior.root.name="Separate historical documentary source";prior.root.position.fromArray(HISTORY_TRANSLATION);root.add(source.root,prior.root);let mode="refined",known=false;root.updateMatrixWorld(true);const stationary=source.nodes.map(o=>o.matrixWorld.toArray());
 function update(){root.visible=known;source.root.visible=known&&mode!=="prior";prior.root.visible=known&&mode==="prior";root.updateMatrixWorld(true)}
 function apply(s){known=!!s;update()}
 function setMode(n){must(["source","prior","refined"].includes(n),"Unknown documentary view");mode=n;update()}
 const box=o=>new T.Box3().setFromObject(o,true),bounds=o=>{const b=box(o);return{min:b.min.toArray(),max:b.max.toArray(),size:b.getSize(new T.Vector3()).toArray()}};
 function firstHit(ray){if(!known)return null;root.updateMatrixWorld(true);const hits=ray.intersectObject(root,true);for(const h of hits){const o=h.object;if(!o.isMesh||!visible(o))continue;const d=o.userData,source=d.origin==="original-documentary-source";return{name:source?(PART_LABELS[d.sourceNode]??d.sourceNode.replaceAll("_"," ")):d.sourceNode,sourceNode:d.sourceNode,nodeIndex:d.nodeIndex,primitive:d.primitive,origin:d.origin,source,authored:false,passive:true,action:null,value:null,point:h.point.toArray(),distance:h.distance}}return null}
 function target(n){if(!known)return null;const d=mode==="prior"?prior.by[n]:source.by[n];if(!d||!visible(d))return null;return box(d).getCenter(new T.Vector3())}
 function metrics(){if(!known)return null;return{sourceBodyUUID:source.root.uuid,historyBodyUUID:prior.root.uuid,sourceBodyVisible:visible(source.root),historyBodyVisible:visible(prior.root),sourceBox:bounds(source.root),historyBox:bounds(prior.root),sourceNodes:Object.fromEntries(Object.keys(PART_LABELS).map(k=>[k,source.by[k].uuid])),mode,physicalAction:false,sourceTransformStable:source.nodes.every((o,i)=>o.matrixWorld.toArray().every((x,j)=>x===stationary[i][j]))}}
 update();return Object.freeze({root,source,prior,labels:[],apply,setMode,firstHit,target,metrics});
}
