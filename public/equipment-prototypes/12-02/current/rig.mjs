// Original hierarchy, source primitive data and distinct historical installation.
// No mesh is grafted, no geometry scaled to fit, no real optical operation.
export const ASSETS=Object.freeze(['direct','history']);
export const VIEWS=Object.freeze(['whole','front','rear','side','top','oculars','controls','reticle','nosepiece']);
export const HISTORY_OFFSET=Object.freeze([.17135005503892897,-.8830000007599592,.9885273072123529]);
export const EXPECTED=Object.freeze({direct:Object.freeze({nodes:96,sourceMeshes:15,materials:21,draws:94,triangles:12832,vertices:6528}),history:Object.freeze({nodes:148,sourceMeshes:99,materials:16,draws:148,triangles:22228,vertices:33107})});
const need=(q,m)=>{if(!q)throw Error(m)},freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x};
const ACTIONS=Object.freeze({Controller_magnification_dial:'toggle',Controller_capture_key:'measure',Sealed_reticle:'measure'});
const NAMES=Object.freeze({Controller_magnification_dial:'Original virtual objective selector',Controller_capture_key:'Original virtual measurement key',Sealed_reticle:'Original sealed reticle · synthetic measurement',Documentary_focus_knob:'Passive documentary focus knob',Nosepiece_switch:'Original modeled objective turret',Stage_457p6:'Documentary 457.6 mm stage',Base_240x495p3:'Documentary 240 × 495.3 mm base'});
const vector=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(Number.isFinite);
export function parseGLB(bytes){
 const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes),d=new DataView(b.buffer,b.byteOffset,b.byteLength);
 need(b.length>=28&&d.getUint32(0,true)===0x46546c67&&d.getUint32(4,true)===2&&d.getUint32(8,true)===b.length&&d.getUint32(16,true)===0x4e4f534a,'Original GLB header changed');
 const n=d.getUint32(12,true);need(n+28<=b.length&&d.getUint32(24+n,true)===0x004e4942&&n+28+d.getUint32(20+n,true)===b.length,'Original GLB chunk changed');
 const j=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b.subarray(20,20+n))),bin=b.subarray(28+n);
 need(j.asset.version==='2.0'&&j.buffers.length===1&&j.buffers[0].byteLength<=bin.length&&!j.buffers[0].uri&&!(j.images?.length)&&!(j.textures?.length),'Unexpected original source asset dependency');
 return {j,bin};
}
export function sourceAccessor(doc,i){
 const {j,bin}=doc,a=j.accessors[i],v=j.bufferViews[a.bufferView],count={SCALAR:1,VEC2:2,VEC3:3}[a.type],size={5123:2,5126:4}[a.componentType];
 need(v&&v.buffer===0&&!a.sparse&&!a.normalized&&count&&size&&Number.isSafeInteger(a.count)&&a.count>0,'Unsupported original source accessor');
 const stride=v.byteStride??count*size,offset=(v.byteOffset??0)+(a.byteOffset??0);
 need(stride>=count*size&&offset>=0&&offset+(a.count-1)*stride+count*size<=bin.length&&offset+(a.count-1)*stride+count*size<=(v.byteOffset??0)+v.byteLength,'Original accessor outside source buffer');
 const data=new Uint8Array(a.count*count*size);
 for(let k=0;k<a.count;k++)data.set(bin.subarray(offset+k*stride,offset+k*stride+count*size),k*count*size);
 const arr=size===2?new Uint16Array(data.buffer):new Float32Array(data.buffer);
 need(size===2||arr.every(Number.isFinite),'Nonfinite original source geometry');
 return {arr,count,itemSize:count};
}
function decode(T,bytes,key){
 const source=parseGLB(bytes),{j}=source,expected=EXPECTED[key],history=key==='history';
 need(!j.extensionsUsed?.length&&!j.extensionsRequired?.length&&!j.skins?.length&&!j.animations?.length&&j.nodes.length===expected.nodes&&j.meshes.length===expected.sourceMeshes&&j.materials.length===expected.materials&&j.scenes.length===1&&(j.scene??0)===0,'Original node, material or dependency inventory changed');
 const root=new T.Group();root.name=history?'Exact original historical Ti2-E installation':'Exact original Nikon Ti2-E reticle source';
 const tags=new Map(),nodes=[],meshes=[],materialCache=new Map(),geometryCache=new Map();
 const getMaterial=(i,flat)=>{
  const key=i+':'+flat;if(materialCache.has(key))return materialCache.get(key);
  const m=j.materials[i],p=m?.pbrMetallicRoughness,c=p?.baseColorFactor;
  need(vector(c,4)&&c.every(x=>x>=0&&x<=1)&&[p.roughnessFactor,p.metallicFactor].every(x=>Number.isFinite(x)&&x>=0&&x<=1)&&(!m.alphaMode||m.alphaMode==='BLEND')&&Object.keys(m).every(k=>['name','pbrMetallicRoughness','alphaMode','doubleSided'].includes(k))&&Object.keys(p).every(k=>['baseColorFactor','metallicFactor','roughnessFactor'].includes(k)),'Unexpected original material');
  const out=new T.MeshStandardMaterial({color:new T.Color(c[0],c[1],c[2]),opacity:c[3],metalness:p.metallicFactor,roughness:p.roughnessFactor,side:m.doubleSided?T.DoubleSide:T.FrontSide,transparent:m.alphaMode==='BLEND',depthWrite:m.alphaMode!=='BLEND',flatShading:flat});
  out.name=m.name;materialCache.set(key,out);return out;
 };
 function geometry(i,k,p){
  const key=i+':'+k;if(geometryCache.has(key))return geometryCache.get(key);
  const g=new T.BufferGeometry();
  need((p.mode??4)===4&&Number.isInteger(p.indices)&&Number.isInteger(p.material)&&p.attributes.POSITION!==undefined&&(!history||p.attributes.NORMAL!==undefined)&&Object.keys(p.attributes).every(x=>['POSITION','NORMAL','TEXCOORD_0'].includes(x)),'Original primitive attributes changed');
  for(const [src,dst]of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']])if(p.attributes[src]!==undefined){
   const a=sourceAccessor(source,p.attributes[src]);need(a.arr instanceof Float32Array&&a.itemSize===(src==='TEXCOORD_0'?2:3)&&(!g.attributes.position||a.arr.length/a.itemSize===g.attributes.position.count),'Original vertex accessor changed');g.setAttribute(dst,new T.BufferAttribute(a.arr,a.itemSize));
  }
  const ix=sourceAccessor(source,p.indices);need(ix.arr instanceof Uint16Array&&ix.itemSize===1&&ix.arr.length%3===0&&ix.arr.every(x=>x<g.attributes.position.count),'Original indexed topology changed');
  g.setIndex(new T.BufferAttribute(ix.arr,1));g.computeBoundingBox();g.computeBoundingSphere();geometryCache.set(key,g);return g;
 }
 let vertices=0,triangles=0;
 for(let i=0;i<j.nodes.length;i++){
  const n=j.nodes[i],group=new T.Group();need(typeof n.name==='string'&&n.name.length>0&&!n.skin&&!n.weights&&!n.camera,'Unexpected original node');group.name=n.name;nodes.push(group);
  if(history){need(vector(n.matrix,16)&&!n.translation&&!n.rotation&&!n.scale&&!n.children,'Original raw historical matrix missing');group.matrix.fromArray(n.matrix);group.matrixAutoUpdate=false}
  else{need(!n.matrix&&vector(n.translation,3)&&(!n.rotation||vector(n.rotation,4))&&(!n.scale||vector(n.scale,3)),'Original direct TRS changed');group.position.fromArray(n.translation);if(n.rotation)group.quaternion.fromArray(n.rotation);if(n.scale)group.scale.fromArray(n.scale)}
  if(n.mesh===undefined)continue;
  need(Number.isInteger(n.mesh)&&j.meshes[n.mesh]?.primitives?.length,'Original mesh identity changed');
  for(const [k,p]of j.meshes[n.mesh].primitives.entries()){
   const g=geometry(n.mesh,k,p),mesh=new T.Mesh(g,getMaterial(p.material,!g.attributes.normal));mesh.name=n.name+' · original primitive '+k;
   group.add(mesh);meshes.push(mesh);
   const label=history?'Historical '+n.name:(NAMES[n.name]??n.name.replaceAll('_',' '));
   tags.set(mesh,freeze({asset:key,nodeIndex:i,index:i,primitive:k,originalName:n.name,label,source:true,authored:false,action:history?null:(ACTIONS[n.name]??null),value:null}));
   vertices+=g.attributes.position.count;triangles+=g.index.count/3;
  }
 }
 const parents=new Set();
 for(const [i,n]of j.nodes.entries())for(const c of n.children??[]){need(Number.isSafeInteger(c)&&c>i&&c<nodes.length&&!parents.has(c),'Original hierarchy changed');parents.add(c);nodes[i].add(nodes[c])}
 const roots=j.scenes[0].nodes;need(Array.isArray(roots)&&roots.length+parents.size===nodes.length&&new Set(roots).size===roots.length&&roots.every(i=>Number.isInteger(i)&&i>=0&&i<nodes.length&&!parents.has(i)),'Original root roster changed');
 for(const i of roots)root.add(nodes[i]);
 if(!history)need(roots.length===1&&roots[0]===0&&j.nodes[0].name==='Assembly'&&j.nodes[63].name==='Nosepiece_switch'&&JSON.stringify(j.nodes[63].children)===JSON.stringify([64,65,66,67,68,69,70,71,72,73])&&nodes[63].position.equals(new T.Vector3(0,.252,-.002))&&j.nodes[55].name==='Sealed_reticle'&&j.nodes[94].name==='Controller_magnification_dial'&&j.nodes[95].name==='Controller_capture_key','Original action/pose identity changed');
 need(meshes.length===expected.draws&&vertices===expected.vertices&&triangles===expected.triangles,'Original geometry inventory changed');
 return {root,nodes,meshes,tags,source,counts:freeze({nodes:nodes.length,sourceMeshes:j.meshes.length,materials:j.materials.length,draws:meshes.length,vertices,triangles})};
}
export function buildRig(T,directBytes,historyBytes,interaction){
 need(interaction?.triangles===12832&&interaction.nodes===96&&interaction.bytes===40280&&interaction.units==='m'&&interaction.axes==='+Y up +Z front'&&interaction.hitTargets?.length===3&&interaction.hitTargets.every(t=>ACTIONS[t.node]===t.action)&&new Set(interaction.hitTargets.map(t=>t.node)).size===3,'Original source action manifest changed');
 const direct=decode(T,directBytes,'direct'),historical=decode(T,historyBytes,'history'),root=new T.Group(),historicDatum=new T.Group();
 root.name='Original Ti2-E source and distinct historical geometry';historicDatum.name='Rigid historical source base-center registration';historicDatum.position.fromArray(HISTORY_OFFSET);historicDatum.add(historical.root);root.add(direct.root,historicDatum);
 let asset='direct';
 function selectAsset(k){need(ASSETS.includes(k),'Unknown original source');asset=k;direct.root.visible=k==='direct';historicDatum.visible=k==='history';root.updateMatrixWorld(true)}
 function nearest(ray){
  const d=asset==='direct'?direct:historical,source=asset==='direct'?direct.root:historicDatum;
  if(!root.visible||!source.visible)return null;
  const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true};
  for(const h of ray.intersectObject(source,true)){if(!visible(h.object))continue;const tag=d.tags.get(h.object);need(tag&&tag.asset===asset,'Unexpected source ray');return {...tag,sourceUUID:h.object.uuid,faceIndex:h.faceIndex,distance:h.distance,world:h.point.toArray()}}
  return null;
 }
 function setPose(p){
  need(p&&[0,-2*Math.PI/3].includes(p.nosepieceRotationRad)&&Number.isFinite(p.nosepieceY)&&p.nosepieceY>=.252-10e-6&&p.nosepieceY<=.252+10e-6,'Invalid original pose');
  const n=direct.nodes[63];need(n.position.x===0&&n.position.z===-.002,'Original pose datum changed');n.position.y=p.nosepieceY;n.rotation.y=p.nosepieceRotationRad;root.updateMatrixWorld(true);
 }
 const bounds=o=>{o.updateWorldMatrix(true,true);const a=new T.Box3().setFromObject(o,true);return {min:a.min.toArray(),max:a.max.toArray(),size:a.getSize(new T.Vector3()).toArray()}};
 selectAsset('direct');const sourceBounds=freeze({direct:bounds(direct.root),history:bounds(historicDatum)});
 const base=historical.nodes[0].getWorldPosition(new T.Vector3()),sourceBase=direct.nodes[1].getWorldPosition(new T.Vector3());
 need(historical.nodes[0].name==='12-02_·_Base_240x495p3'&&base.distanceTo(sourceBase)<1e-12,'Original historical rigid datum changed');
 return {root,direct,historical,historicDatum,selectAsset,nearest,setPose,sourceBounds,get asset(){return asset}};
}
// Common whole-body cameras are fixed world metric fields. Macros are fixed
// to original reticle/turret/control landmarks; historical controller macro
// is documentary and no historic surface has an action.
export function fixedView(asset,name){
 need(ASSETS.includes(asset)&&VIEWS.includes(name),'Unknown source inspection view');
 const common={
 whole:{eye:[.78,.81,1.10],target:[.04,.335,.002],width:.94,height:.94},
 front:{eye:[.04,.335,1.20],target:[.04,.335,.002],width:.84,height:.74},
 rear:{eye:[.04,.335,-1.20],target:[.04,.335,.002],width:.84,height:.74},
 side:{eye:[1.20,.335,.002],target:[.04,.335,.002],width:.84,height:.74},
 top:{eye:[.04,1.45,.002001],target:[.04,.335,.002],width:.88,height:.66}
 };
 const macros={oculars:{target:[0,.405,.25],delta:[.09,.14,.34],width:.23},controls:{target:asset==='direct'?[.296,.048,.127]:[.343,.076,.156],delta:[.12,.25,.30],width:.20},reticle:{target:[0,.345,.041],delta:[.22,.19,.32],width:.16},nosepiece:{target:[0,.294,.018],delta:[-.20,.01,.30],width:.25}};
 let v=common[name];if(!v){const t=macros[name];v={target:t.target,width:t.width,height:t.width*.74,eye:t.target.map((a,i)=>a+t.delta[i])}}
 return freeze({...v,near:.00004,far:6});
}
