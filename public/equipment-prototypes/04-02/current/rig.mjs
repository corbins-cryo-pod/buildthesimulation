import {ORIGINAL,EMBEDDED,fetchExact,verifyBytes,freeze} from './identity.mjs';
const req=(a,m)=>{if(!a)throw Error(m)};
export const REST=freeze([-.525,1.012,.305]),LOCK=freeze([-.525,1.206,-.015]),CHUCK=freeze([.032,1.229,-.015]);
export const MAT=freeze({center:[-.525,1.0095,.305],size:[.130,.004,.130]});
export const CUT_NAMES=freeze(['Process chamber shell','ICP source cover','Grounded process vessel','Dielectric source tube','Viewport rim','Viewport glass','Caution plate','Transfer gate housing','Cover handle']);
export const SOURCE_NAMES=freeze(['Stainless deck','Load lid pivot','Load lid handle','Load lid','Load lid inspection window','Load lid seal','Load station tray','Transfer gate housing','Transfer fork','Wafer carriage','Wafer 100mm','Process chamber shell','ICP source cover','Grounded process vessel','Dielectric source tube','Viewport rim','Viewport glass','Caution plate','Cover handle','RF biased chuck','Chuck seat','Automatic matching unit','Water-cooled RF coil 3','Plasma schematic','Console screen','Control panel','Emergency stop','Brand plate','Rear services panel']);
export async function decodeOriginal(T,bytes){
 await verifyBytes(bytes,ORIGINAL.geometry);const j=JSON.parse(new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes));
 req(j.asset.version==='2.0'&&j.nodes.length===393&&j.meshes.length===45&&j.materials.length===15&&j.buffers.length===1&&j.scenes.length===1&&j.scenes[0].nodes.length===388&&!j.images?.length&&!j.animations?.length&&!j.extensionsUsed?.length,'Unexpected source topology.');
 const uri=j.buffers[0].uri,tag='data:application/octet-stream;base64,';req(uri.startsWith(tag)&&j.buffers[0].byteLength===EMBEDDED.bytes,'Unexpected embedded buffer.');
 const buffer=Uint8Array.from(atob(uri.slice(tag.length)),c=>c.charCodeAt(0)).buffer;await verifyBytes(buffer,EMBEDDED);
 const mats=j.materials.map(m=>{const p=m.pbrMetallicRoughness;return new T.MeshStandardMaterial({name:m.name,color:new T.Color(...p.baseColorFactor.slice(0,3)),opacity:p.baseColorFactor[3],transparent:m.alphaMode==='BLEND',metalness:p.metallicFactor,roughness:p.roughnessFactor,side:m.doubleSided?T.DoubleSide:T.FrontSide})});
 const attr=i=>{const a=j.accessors[i],b=j.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null,N={VEC3:3,SCALAR:1}[a.type];req(C&&N&&b.buffer===0&&!b.byteStride&&!a.sparse&&!a.normalized,'Unexpected exact source accessor.');return new T.BufferAttribute(new C(buffer,(b.byteOffset||0)+(a.byteOffset||0),a.count*N),N)};
 const geometry=j.meshes.map(m=>{req(m.primitives.length===1,'Unexpected primitive count.');const p=m.primitives[0];req((p.mode??4)===4&&Object.keys(p.attributes).join(',')==='POSITION,NORMAL','Unexpected source primitive.');const g=new T.BufferGeometry();g.setAttribute('position',attr(p.attributes.POSITION));g.setAttribute('normal',attr(p.attributes.NORMAL));g.setIndex(attr(p.indices));g.computeBoundingBox();g.computeBoundingSphere();return {g,m:mats[p.material]}});
 let draws=0,tris=0;const nodes=j.nodes.map(d=>{req(!d.matrix,'Unexpected source matrix.');let o;if(d.mesh===undefined)o=new T.Group();else{const q=geometry[d.mesh];o=new T.Mesh(q.g,q.m);o.userData.original=true;draws++;tris+=q.g.index.count/3}
 o.name=d.name;o.position.fromArray(d.translation??[0,0,0]);o.quaternion.fromArray(d.rotation??[0,0,0,1]);o.scale.fromArray(d.scale??[1,1,1]);return o});
 for(const [i,d] of j.nodes.entries())for(const k of d.children??[])nodes[i].add(nodes[k]);req(draws===391&&tris===17692,'Unexpected source draw count.');
 const root=new T.Group();root.name='Original Oxford PlasmaLab System 100 ICP180 04-02';for(const i of j.scenes[0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);return root
}
export async function loadOriginal(T,fetcher=fetch){return decodeOriginal(T,await fetchExact(ORIGINAL.geometry,fetcher))}
const pos=s=>s.custody==='rest'?REST:s.custody==='lock'?LOCK:CHUCK;
export function poseAt(from,to,progress){
 if(!Number.isFinite(progress))throw Error('Finite pose progress required.');
 const k=Math.max(0,Math.min(1,progress)),a=pos(from),b=pos(to);
 const mix=(x,y,u)=>x+(y-x)*u,linear=(p,q,u)=>p.map((v,i)=>mix(v,q[i],u));
 let location=linear(a,b,k);if(from.custody!==to.custody&&(from.custody==='rest'||to.custody==='rest')){
  const topA=[a[0],1.32,a[2]],topB=[b[0],1.32,b[2]];
  location=k<=1/3?linear(a,topA,k*3):k<=2/3?linear(topA,topB,k*3-1):linear(topB,b,k*3-2)
 }
 if(k===0)location=[...a];if(k===1)location=[...b];
 return {location,angle:mix(from.lidOpen?-100:0,to.lidOpen?-100:0,k)*Math.PI/180}
}
export function createRig(T,root,monitor){
 const nodes=Object.fromEntries(SOURCE_NAMES.map(k=>[k,root.getObjectByName(k)]));req(Object.values(nodes).every(Boolean),'Missing original source named nodes.');
 const sourceMeshes=[];root.traverse(o=>{if(o.isMesh&&o.userData.original)sourceMeshes.push(o)});req(sourceMeshes.length===391,'Original source mesh draws required.');
 const carrier=nodes['Wafer carriage'],wafer=nodes['Wafer 100mm'],lid=nodes['Load lid pivot'];req(wafer.parent===carrier&&carrier.position.toArray().every((v,i)=>v===LOCK[i])&&lid.position.toArray().every((v,i)=>v===[-.525,1.190,-.225][i]),'Original same-body source hierarchy mismatch.');
 const lidQ=lid.quaternion.clone(),axis=new T.Vector3(1,0,0);
 const mat=new T.Mesh(new T.BoxGeometry(...MAT.size),new T.MeshStandardMaterial({color:0x887b60,roughness:.92}));mat.name='Authored inert rest mat';mat.position.fromArray(MAT.center);mat.userData.authoredRest=true;root.add(mat);
 const texture=new T.CanvasTexture(monitor);texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
 const plane=new T.Mesh(new T.PlaneGeometry(.324,.212),new T.MeshBasicMaterial({map:texture,toneMapped:false}));plane.name='Authored teaching display';plane.userData.authoredLiveTexture=true;plane.position.set(.57,1.32,-.0045);root.add(plane);
 let cut=false,posed=null;
 function setCut(v){cut=!!v;for(const k of CUT_NAMES)nodes[k].visible=!cut;nodes['Plasma schematic'].visible=cut;root.updateMatrixWorld(true)}
 function transition(from,to,k){const p=poseAt(from,to,k);carrier.position.fromArray(p.location);lid.quaternion.setFromAxisAngle(axis,p.angle).multiply(lidQ);posed={custody:k===1?to.custody:from.custody,lidOpen:k===1?to.lidOpen:from.lidOpen,progress:k};root.updateMatrixWorld(true)}
 const pose=s=>transition(s,s,1);
 const aliases={'Load lid handle':'Load lid handle','Wafer 100mm':'Wafer 100mm','Transfer fork':'Transfer fork','Transfer gate housing':'Transfer gate housing','Console screen':'Authored teaching display','Authored teaching display':'Authored teaching display'};
 const tags=['Load lid handle','Wafer 100mm','Transfer fork','Transfer gate housing','RF biased chuck','Water-cooled RF coil 3','ICP source cover','Authored teaching display','Control panel','Brand plate','Rear services panel','Authored inert rest mat'];
 function hit(ray){if(!root.visible)return null;root.updateMatrixWorld(true);const q=ray.intersectObject(root,true).find(v=>{for(let o=v.object;o;o=o.parent)if(!o.visible)return false;return true});if(!q)return null;const n=q.object.name;return {name:n,sourceName:aliases[n]??n,original:!!q.object.userData.original,authoredTexture:!!q.object.userData.authoredLiveTexture,authoredRest:!!q.object.userData.authoredRest,point:q.point.toArray(),distance:q.distance,uv:q.uv?.toArray()??null}}
 function command(h,s){switch(h?.sourceName){
 case 'Load lid handle':return {type:s.lidOpen?'close':'open'};
 case 'Wafer 100mm':return s.lidOpen&&s.custody!=='chuck'?{type:s.custody==='rest'?'load':'unload'}:null;
 case 'Transfer fork':case 'Transfer gate housing':return !s.lidOpen&&s.custody!=='rest'?{type:s.custody==='lock'?'chuck':'return'}:null;
 case 'Authored teaching display':return {type:'run'};default:return null
 }}
 const anchors={...nodes,'Authored teaching display':plane,'Authored inert rest mat':mat};
 function anchorCandidates(){const out={};for(const k of tags){const o=anchors[k];let visible=true;for(let q=o;q;q=q.parent)if(!q.visible)visible=false;if(!visible)continue;const box=new T.Box3().setFromObject(o),c=box.getCenter(new T.Vector3()),s=box.getSize(new T.Vector3()),points=[];for(const [x,y,z] of [[0,.5,0],[0,0,.5],[0,0,0],[.25,0,.5],[-.25,0,.5],[0,.3,.5],[0,-.3,.5],[.3,.5,0],[-.3,.5,0],[.5,0,0],[-.5,0,0],[0,0,-.5]])points.push(c.clone().add(new T.Vector3(x*s.x,y*s.y,z*s.z)));out[k]=points}return out}
 function inspect(){root.updateMatrixWorld(true);const box=o=>new T.Box3().setFromObject(o),waferBox=box(wafer),matBox=box(mat),forkBox=box(nodes['Transfer fork']),seatBox=box(nodes['Chuck seat']);
 return {sourceUUID:root.uuid,sourceVisible:root.visible,sourceDraws:sourceMeshes.length,sourceTriangles:sourceMeshes.reduce((n,m)=>n+m.geometry.index.count/3,0),waferUUID:wafer.uuid,carrierUUID:carrier.uuid,waferPosition:wafer.getWorldPosition(new T.Vector3()).toArray(),waferDimensions:waferBox.getSize(new T.Vector3()).toArray(),waferLowest:waferBox.min.y,matTop:matBox.max.y,forkTop:forkBox.max.y,seatTop:seatBox.max.y,matUUID:mat.uuid,originalLidUUID:lid.uuid,lidQuaternion:lid.quaternion.toArray(),posed,cut,hiddenOriginal:CUT_NAMES.filter(k=>!nodes[k].visible),monitorUUID:plane.uuid,monitorBound:plane.material.map.image===monitor,sourceAnchors:Object.fromEntries(tags.map(k=>[k,anchors[k].getWorldPosition(new T.Vector3()).toArray()])),sourceTransforms:sourceMeshes.map(m=>({uuid:m.uuid,name:m.name,visible:m.visible,matrix:m.matrixWorld.toArray()}))}}
 setCut(false);
 return Object.freeze({root,nodes:anchors,plane,texture,sourceMeshes,hit,command,anchorCandidates,pose,transition,setCut,inspect,update:()=>{texture.needsUpdate=true}})
}
