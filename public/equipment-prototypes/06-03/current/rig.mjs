import {GRID,evaluate} from './session.mjs';
export const ASSETS=Object.freeze(['direct','history']);
export const VIEWS=Object.freeze(['whole','front','rear','side','top','case','desk','mask','stack']);
export const HISTORY_OFFSET=Object.freeze([-.132,-.760,-.015]);
export const EXPECTED=Object.freeze({direct:Object.freeze({nodes:9,materials:16,meshes:9,draws:24,triangles:580,vertices:1104}),history:Object.freeze({nodes:40,materials:17,meshes:27,draws:40,triangles:9532,vertices:7150})});
const need=(q,m)=>{if(!q)throw Error(m)},vec=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(Number.isFinite);
const deepFreeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(deepFreeze);Object.freeze(x)}return x};
const originalActions=Object.freeze({'diagram_display':'read','point_P-01':'point:P-01','point_P-02':'point:P-02','point_P-03':'point:P-03'});
export function parseGLB(bytes){
 const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes),d=new DataView(b.buffer,b.byteOffset,b.byteLength);
 need(b.length>=28&&d.getUint32(0,true)===0x46546c67&&d.getUint32(4,true)===2&&d.getUint32(8,true)===b.length&&d.getUint32(16,true)===0x4e4f534a,'Invalid original GLB header');
 const n=d.getUint32(12,true);need(n+28<=b.length&&d.getUint32(24+n,true)===0x004e4942&&n+28+d.getUint32(20+n,true)===b.length,'Original GLB chunk changed');
 const j=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b.subarray(20,20+n))),bin=b.subarray(28+n);
 need(j.asset.version==='2.0'&&j.buffers.length===1&&j.buffers[0].byteLength<=bin.length&&!j.buffers[0].uri,'Unexpected external model buffer');return {j,bin};
}
export function sourceAccessor(doc,i){
 const {j,bin}=doc,a=j.accessors[i],v=j.bufferViews[a.bufferView],count={SCALAR:1,VEC2:2,VEC3:3}[a.type],size={5123:2,5126:4}[a.componentType];
 need(v&&v.buffer===0&&!a.sparse&&!a.normalized&&count&&size&&Number.isSafeInteger(a.count)&&a.count>0,'Unsupported original source accessor');
 const stride=v.byteStride??count*size,offset=(v.byteOffset??0)+(a.byteOffset??0);
 need(stride>=count*size&&offset>=0&&offset+(a.count-1)*stride+count*size<=bin.length&&offset+(a.count-1)*stride+count*size<=(v.byteOffset??0)+v.byteLength,'Original accessor outside source buffer');
 const data=new Uint8Array(a.count*count*size);for(let k=0;k<a.count;k++)data.set(bin.subarray(offset+k*stride,offset+k*stride+count*size),k*count*size);
 const arr=size===2?new Uint16Array(data.buffer):new Float32Array(data.buffer);need(size===2||arr.every(Number.isFinite),'Nonfinite original source geometry');return {arr,itemSize:count};
}
export function sourceStats(bytes){
 const {j}=parseGLB(bytes);let draws=0,triangles=0,vertices=0;for(const n of j.nodes)if(n.mesh!==undefined)for(const p of j.meshes[n.mesh].primitives){draws++;triangles+=j.accessors[p.indices].count/3;vertices+=j.accessors[p.attributes.POSITION].count}
 return {nodes:j.nodes.length,materials:j.materials.length,meshes:j.meshes.length,draws,triangles,vertices};
}
export function embeddedImages(bytes){
 const {j,bin}=parseGLB(bytes);return (j.images??[]).map(x=>{const v=j.bufferViews[x.bufferView];need(x.mimeType==='image/png'&&!x.uri&&v.buffer===0&&Number.isInteger(v.byteLength),'Unexpected original texture');const offset=v.byteOffset??0;need(offset>=0&&offset+v.byteLength<=bin.length,'Texture outside source buffer');return bin.slice(offset,offset+v.byteLength)});
}
async function decode(T,bytes,asset,imageFactory){
 const source=parseGLB(bytes),{j}=source,history=asset==='history',expected=EXPECTED[asset],stats=sourceStats(bytes);
 need(Object.keys(expected).every(k=>expected[k]===stats[k])&&!j.skins?.length&&!j.animations?.length&&j.scenes.length===1&&(j.scene??0)===0,'Original source inventory changed');
 need(JSON.stringify(j.extensionsUsed??[])===JSON.stringify(history?['KHR_materials_unlit']:[])&&!j.extensionsRequired?.length,'Unknown original source extension');
 const images=embeddedImages(bytes);need(images.length===(history?2:0),'Original texture count changed');
 const textures=[];for(const [i,b]of images.entries()){
  const img=await imageFactory(b);need(img&&img.width>0&&img.height>0,'Original embedded texture unavailable');
  const t=new T.Texture(img);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.needsUpdate=true;textures.push(t);
 }
 const root=new T.Group();root.name=history?'Exact distinct historical closed LUMEN X geometry':'Exact original dormant LUMEN X and independent abstract desk';
 const nodes=[],meshes=[],tags=new Map(),materials=new Map(),geometries=new Map();
 function getMaterial(i,flat){const key=i+':'+flat;if(materials.has(key))return materials.get(key);const m=j.materials[i],p=m.pbrMetallicRoughness,c=p.baseColorFactor??[1,1,1,1];
  need(vec(c,4)&&c.every(x=>x>=0&&x<=1)&&[p.roughnessFactor,p.metallicFactor].every(x=>Number.isFinite(x)&&x>=0&&x<=1),'Bad original material');
  const params={color:new T.Color(...c.slice(0,3)),opacity:c[3],side:m.doubleSided?T.DoubleSide:T.FrontSide,transparent:m.alphaMode==='BLEND',depthWrite:m.alphaMode!=='BLEND'};
  let v;if(m.extensions?.KHR_materials_unlit){const t=p.baseColorTexture?.index;need(history&&Number.isInteger(t)&&textures[t]&&!(p.baseColorTexture.texCoord??0),'Invalid embedded unlit historical label');v=new T.MeshBasicMaterial({...params,map:textures[t]})}else{need(!p.baseColorTexture,'Unexpected texture');v=new T.MeshStandardMaterial({...params,metalness:p.metallicFactor,roughness:p.roughnessFactor,flatShading:flat})}
  v.name=m.name??'Original embedded historical label';materials.set(key,v);return v;
 }
 function geometry(i,k,p){const key=i+':'+k;if(geometries.has(key))return geometries.get(key);
  need((p.mode??4)===4&&Number.isInteger(p.indices)&&Number.isInteger(p.material)&&p.attributes.POSITION!==undefined&&Object.keys(p.attributes).every(x=>['POSITION','NORMAL','TEXCOORD_0'].includes(x)),'Unexpected original mesh attributes');
  const g=new T.BufferGeometry();for(const [src,dst]of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']])if(p.attributes[src]!==undefined){const a=sourceAccessor(source,p.attributes[src]);need(a.arr instanceof Float32Array&&a.itemSize===(src==='TEXCOORD_0'?2:3)&&(!g.attributes.position||a.arr.length/a.itemSize===g.attributes.position.count),'Bad original vertex accessor');g.setAttribute(dst,new T.BufferAttribute(a.arr,a.itemSize))}
  const ix=sourceAccessor(source,p.indices);need(ix.arr instanceof Uint16Array&&ix.itemSize===1&&ix.arr.length%3===0&&ix.arr.every(x=>x<g.attributes.position.count),'Bad original topology');g.setIndex(new T.BufferAttribute(ix.arr,1));g.computeBoundingBox();g.computeBoundingSphere();geometries.set(key,g);return g;
 }
 for(const [i,n]of j.nodes.entries()){
  const obj=new T.Group(),name=n.name??'Historical unnamed embedded label '+i;need(typeof name==='string'&&name.length>0&&!n.skin&&!n.weights&&!n.camera,'Unexpected original node');obj.name=name;nodes.push(obj);
  if(history){need(vec(n.matrix,16)&&!n.translation&&!n.rotation&&!n.scale&&!n.children,'Original installed matrix changed');obj.matrix.fromArray(n.matrix);obj.matrixAutoUpdate=false}
  else{need(!n.matrix&&vec(n.translation,3)&&!n.children,'Original direct transform changed');obj.position.fromArray(n.translation)}
  need(Number.isInteger(n.mesh)&&j.meshes[n.mesh]?.primitives?.length,'Original source mesh missing');for(const [k,p]of j.meshes[n.mesh].primitives.entries()){
   const g=geometry(n.mesh,k,p),mesh=new T.Mesh(g,getMaterial(p.material,!g.attributes.normal));mesh.name=name+' · original primitive '+k;obj.add(mesh);meshes.push(mesh);
   const action=history?null:originalActions[name]??null;tags.set(mesh,deepFreeze({asset,nodeIndex:i,primitive:k,originalName:name,source:true,authored:false,action,label:history?'Historical passive '+name:n.extras?.label??name.replaceAll('_',' ')}));
  }
 }
 need(j.scenes[0].nodes.length===nodes.length&&j.scenes[0].nodes.every((x,i)=>x===i),'Original root roster changed');for(const n of nodes)root.add(n);
 if(!history)need(nodes.map(n=>n.name).join('|')==='base|feet|inactive_fascia|fixed_amber|desk|diagram_display|point_P-01|point_P-02|point_P-03','Original direct node roster changed');
 return {root,nodes,meshes,tags,counts:deepFreeze(stats),textures};
}
// The teaching table is physically separate, explicitly authored, and has
// no implied connection or scale relation to the original sealed cabinet.
const centerX=.731,centerZ=-.014,cell=.012;
export const TEACHING=deepFreeze({centerX,centerZ,cell,table:[.394,.04,.34],maskY:.086,stackX:centerX,stackY:.115,stackZ:centerZ+0.0});
const materials=T=>({steel:new T.MeshStandardMaterial({color:0x81817c,metalness:.72,roughness:.43}),charcoal:new T.MeshStandardMaterial({color:0x282622,roughness:.8}),tan:new T.MeshStandardMaterial({color:0xc39a66,roughness:.7}),light:new T.MeshStandardMaterial({color:0xe6d1a5,roughness:.65}),dark:new T.MeshStandardMaterial({color:0x46382a,roughness:.8}),rail:new T.MeshStandardMaterial({color:0x9c988d,metalness:.5,roughness:.5})});
function makeDemo(T){
 const root=new T.Group(),tags=new Map(),m=materials(T);root.name='AUTHORED · detached dimensionless mask and carrier demonstration';
 const box=(name,mat,x,y,z,w,h,d,action=null)=>{const obj=new T.Mesh(new T.BoxGeometry(w,h,d),mat);obj.position.set(x,y,z);obj.name=name;root.add(obj);tags.set(obj,deepFreeze({asset:'teaching',source:false,authored:true,originalName:name,label:name,action}));return obj};
 box('Detached table · not an instrument accessory',m.steel,centerX,.034,centerZ,.394,.04,.34);
 for(const x of [centerX-.159,centerX+.159])for(const z of [centerZ-.118,centerZ+.118])box('Detached support',m.charcoal,x,.01,z,.037,.02,.037);
 box('Teaching mask plate',m.charcoal,centerX,.061,centerZ,.30,.012,.19);
 // Cell edges are authored sample spacing; nominal hardware pitch is not used.
 const lattice=[];for(let y=0;y<GRID.height;y++)for(let x=0;x<GRID.width;x++){
  const obj=box('Authored mask cell '+x+','+y,m.dark,centerX+(x-(GRID.width-1)/2)*cell,.071,centerZ+((GRID.height-1)/2-y)*cell,cell*.91,.008,cell*.91);
  lattice.push(obj);
 }
 // A transparent visual outline for each of four digital layer positions.
 const outlines=[];for(let z=0;z<4;z++){const g=new T.EdgesGeometry(new T.BoxGeometry(GRID.width*cell,.002,GRID.height*cell)),line=new T.LineSegments(g,new T.LineBasicMaterial({color:0xb6a07a,transparent:true,opacity:.62}));line.name='Authored outline, layer '+(z+1);root.add(line);outlines.push(line)}
 const layers=[];for(let z=0;z<4;z++){
  const group=new T.Group();group.name='Authored detached occupied mask layer '+(z+1);root.add(group);let a=[];
  for(let y=0;y<GRID.height;y++)for(let x=0;x<GRID.width;x++){
   const obj=new T.Mesh(new T.BoxGeometry(cell*.94,.010,cell*.94),[m.tan,m.light,m.steel,m.dark][z]);obj.name='Authored synthetic teaching cell';obj.position.set(centerX+(x-(GRID.width-1)/2)*cell,0,centerZ+((GRID.height-1)/2-y)*cell);group.add(obj);tags.set(obj,deepFreeze({asset:'teaching',source:false,authored:true,action:null,originalName:obj.name,label:'Detached predicted occupancy, not printed material'}));a.push(obj);
  }layers.push({group,a})
 }
 const carrier=new T.Group();carrier.name='Authored movable open sample-index carrier';root.add(carrier);
 // Open frame keeps the independently computed layer surfaces inspectable.
 for(const x of [centerX-.153,centerX+.153])carrier.add(box('Authored carrier side rail',m.steel,x,0,centerZ,.012,.009,.200));
 for(const z of [centerZ-.094,centerZ+.094])carrier.add(box('Authored carrier cross rail',m.steel,centerX,0,z,.294,.009,.012));
 for(const x of [centerX-.16,centerX+.16])box('Authored conceptual vertical guide',m.rail,x,.148,centerZ-.087,.009,.18,.009);
 // Physical proxy keys only on the independent model, not on the real device.
 const actions=[['Place','place'],['Begin','begin'],['Next','next'],['Pause','pause'],['Resume','resume'],['Release','release'],['Recover','recover'],['Clear','clear']];
 const buttons=[];for(const [i,[name,action]]of actions.entries()){
  const x=centerX-.154+(i%4)*.103,z=centerZ+.106+Math.floor(i/4)*.043;
  box('Detached control base '+name,m.charcoal,x,.060,z,.084,.014,.033);
  const key=box('Detached virtual '+name+' key',m.tan,x,.073,z,.068,.012,.025,action);buttons.push({key,name,action});
 }
 function update(s){const r=evaluate(s,s.layer),shown=Math.min(3,s.layer);for(let i=0;i<lattice.length;i++)lattice[i].material=r.layers[shown].input[i]?m.light:m.dark;
  const dy=.012*s.spacing;for(let z=0;z<4;z++){outlines[z].position.set(centerX,.096+z*dy,centerZ);outlines[z].visible=s.phase!=='empty'&&z<=s.layer;
   const layer=layers[z];layer.group.position.y=.096+z*dy;layer.group.visible=z<s.layer&&s.phase!=='empty';for(let i=0;i<layer.a.length;i++)layer.a[i].visible=r.layers[z].solid[i]===1;
  }
  carrier.position.y=.107+Math.min(s.layer,4)*dy;carrier.visible=s.phase!=='empty';
  const enabled={place:s.phase==='empty',begin:s.phase==='placed',next:s.phase==='reviewing',pause:s.phase==='reviewing',resume:s.phase==='paused',release:s.phase==='complete',recover:!['empty','released'].includes(s.phase),clear:s.phase==='released'};
  for(const b of buttons)b.key.material=enabled[b.action]?m.tan:m.charcoal;
  root.updateMatrixWorld(true);
 }
 return {root,tags,buttons,layers,carrier,lattice,update};
}
export async function buildRig(T,directBytes,historyBytes,manifest,imageFactory){
 need(manifest?.unit==='m'&&manifest?.triangles===580&&manifest?.draws===24&&manifest?.nodes===9&&manifest?.bytes===47892&&manifest?.headsetTested===false,'Original interaction manifest changed');
 need(Object.keys(manifest.anchors).length===5&&Object.entries(originalActions).every(([name,action])=>manifest.anchors[name]?.action===(action==='read'?'view':action.replace('point:','select:'))),'Original source action manifest differs');
 const direct=await decode(T,directBytes,'direct',imageFactory),history=await decode(T,historyBytes,'history',imageFactory),demo=makeDemo(T),root=new T.Group(),datum=new T.Group();root.name='Source LUMEN X and detached mask teaching exhibit';datum.name='Rigid installed source bench-height/base-center registration';datum.position.fromArray(HISTORY_OFFSET);datum.add(history.root);root.add(direct.root,datum,demo.root);
 let asset='direct';function selectAsset(a){need(ASSETS.includes(a),'Unknown source');asset=a;direct.root.visible=demo.root.visible=a==='direct';datum.visible=a==='history';root.updateMatrixWorld(true)}
 function nearest(ray){if(!root.visible)return null;root.updateMatrixWorld(true);const obj=asset==='direct'?[direct.root,demo.root]:[datum];for(const h of ray.intersectObjects(obj,true)){
   let visible=true;for(let o=h.object;o;o=o.parent)visible=visible&&o.visible;if(!visible)continue;
   const t=(asset==='direct'?direct.tags.get(h.object)??demo.tags.get(h.object):history.tags.get(h.object));
   // Authored outlines are visual only and never act as control owners.
   if(!t){if(h.object.isLine)continue;throw Error('Unowned geometry ray')}
   return {...t,uuid:h.object.uuid,faceIndex:h.faceIndex,distance:h.distance,world:h.point.toArray()}
  }return null
 }
 const update=s=>demo.update(s);selectAsset('direct');return {root,direct,history,datum,demo,selectAsset,nearest,update,get asset(){return asset}};
}
const poses={
 whole:{eye:[1.01,.76,1.33],target:[.25,.20,0],width:1.40,height:.72},
 front:{eye:[.25,.20,1.5],target:[.25,.20,0],width:1.29,height:.65},
 rear:{eye:[.25,.20,-1.5],target:[.25,.20,0],width:1.29,height:.65},
 side:{eye:[1.7,.20,0],target:[.25,.20,0],width:1.20,height:.68},
 top:{eye:[.25,1.7,.000002],target:[.25,.20,0],width:1.40,height:.69},
 case:{eye:[-.57,.56,.74],target:[-.132,.225,-.015],width:.63,height:.62},
 desk:{eye:[.48,.35,.55],target:[.276,.095,.044],width:.40,height:.31},
 mask:{eye:[.94,.55,.69],target:[centerX,.10,centerZ],width:.49,height:.42},
 stack:{eye:[.98,.38,.42],target:[centerX,.14,centerZ],width:.44,height:.41}
};
export function fixedView(asset,view,aspect){need(ASSETS.includes(asset)&&VIEWS.includes(view)&&Number.isFinite(aspect)&&aspect>0,'Invalid view');
 let p=poses[view];if(asset==='history'){need(!['desk','mask','stack'].includes(view),'Historical geometry has no desk or teaching controls');const q={whole:poses.case,front:{eye:[-.132,.225,1.0],target:[-.132,.225,-.015],width:.55,height:.55},rear:{eye:[-.132,.225,-1],target:[-.132,.225,-.015],width:.55,height:.55},side:{eye:[.9,.225,-.015],target:[-.132,.225,-.015],width:.55,height:.55},top:{eye:[-.132,1.25,-.014999],target:[-.132,.225,-.015],width:.55,height:.55},case:poses.case};p=q[view]}
 const width=Math.max(p.width,p.height*aspect);return {eye:[...p.eye],target:[...p.target],width,height:width/aspect};
}
