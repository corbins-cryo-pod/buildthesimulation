import {HTML_SHA,SOURCE_SHA,SOURCE_POSE} from './state.mjs';
export async function sha(buffer){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),x=>x.toString(16).padStart(2,'0')).join('')}
export async function decodeSource(buffer){
 if(await sha(buffer)!==HTML_SHA)throw Error('Original authored HTML integrity mismatch.');
 const s=new TextDecoder().decode(buffer),m=/Ix="(Z2xURg[A-Za-z0-9+/=]+)"/.exec(s);
 if(!m)throw Error('No exact embedded donor found.');const b=Uint8Array.from(atob(m[1]),x=>x.charCodeAt(0));if(await sha(b)!==SOURCE_SHA)throw Error('Embedded model integrity mismatch.');return b.buffer;
}
export async function loadRig(T,buffer){
 const v=new DataView(buffer);if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==buffer.byteLength||await sha(buffer)!==SOURCE_SHA)throw Error('Invalid pinned GLB.');
 const n=v.getUint32(12,true),start=20+n+8,j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));
 if(j.nodes.length!==218||j.meshes.length!==208||j.materials.length!==21||j.extensionsUsed?.length||j.images?.length)throw Error('Unexpected source structure.');
 const attr=id=>{const a=j.accessors[id],b=j.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null,N={VEC3:3,VEC2:2,SCALAR:1}[a.type];if(!C||!N||b.byteStride||a.sparse||a.normalized)throw Error('Unsupported source accessor.');return new T.BufferAttribute(new C(buffer,start+(b.byteOffset||0)+(a.byteOffset||0),a.count*N),N)};
 const mats=j.materials.map(m=>{const p=m.pbrMetallicRoughness,c=p.baseColorFactor;return new T.MeshStandardMaterial({name:m.name,color:new T.Color(c[0],c[1],c[2]),metalness:p.metallicFactor,roughness:p.roughnessFactor,transparent:m.alphaMode==='BLEND',opacity:c[3],depthWrite:m.alphaMode!=='BLEND',side:m.doubleSided?T.DoubleSide:T.FrontSide})});
 let uniqueTriangles=0,triangles=0,meshNodes=0;
 const meshes=j.meshes.map(m=>m.primitives.map(p=>{if(p.mode!==undefined&&p.mode!==4)throw Error('Unsupported primitive.');const geo=new T.BufferGeometry();for(const[k,id]of Object.entries(p.attributes)){const name={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv'}[k];if(!name)throw Error('Unsupported source attribute.');geo.setAttribute(name,attr(id))}if(p.indices!==undefined)geo.setIndex(attr(p.indices));geo.computeBoundingBox();geo.computeBoundingSphere();const tris=(geo.index?.count??geo.attributes.position.count)/3;uniqueTriangles+=tris;return {geo,material:mats[p.material],tris}}));
 const nodes=j.nodes.map(d=>{const g=new T.Group();g.name=d.name;if(d.matrix)g.applyMatrix4(new T.Matrix4().fromArray(d.matrix));if(d.translation)g.position.fromArray(d.translation);if(d.rotation)g.quaternion.fromArray(d.rotation);if(d.scale)g.scale.fromArray(d.scale);if(d.mesh!==undefined){meshNodes++;for(const p of meshes[d.mesh]){const m=new T.Mesh(p.geo,p.material);m.name=d.name+'-primitive';g.add(m);triangles+=p.tris}}return g});
 for(const[i,d]of j.nodes.entries())for(const c of d.children??[])nodes[i].add(nodes[c]);const root=new T.Group();root.name='VolumeScope2-exact-original';for(const i of j.scenes[j.scene].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);
 if(uniqueTriangles!==26662||triangles!==26662||meshNodes!==208)throw Error('Source topology mismatch.');
 const node=name=>{const q=root.getObjectByName(name);if(!q)throw Error('Missing '+name);return q};
 const exterior=node('VOLUMESCOPE2_DOCUMENTARY_ASSEMBLY'),cassette=node('Cassette'),datum=node('SeatDatum'),screen=node('Replay_Screen'),keys={register:node('Register_Key'),prev:node('Prev_Key'),next:node('Next_Key')};
 for(const [q,v] of [[cassette,SOURCE_POSE.home],[datum,SOURCE_POSE.seat]])if(q.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(...v))>1e-6)throw Error('Source cassette coordinate mismatch.');
 const rest=Object.fromEntries(Object.entries(keys).map(([k,v])=>[k,v.position.y]));
 return {root,nodes,hash:SOURCE_SHA,triangles,uniqueTriangles,meshNodes,exterior,cassette,datum,screen,keys,rest,node};
}
export const poseOf=s=>[...(s.owner==='reader'?SOURCE_POSE.seat:SOURCE_POSE.home)];
export function applyPose(T,r,p){r.cassette.position.fromArray(p);r.root.updateMatrixWorld(true)}
export function nodeAction(o,root){let action=null;for(let q=o;q;q=q.parent){if(!q.visible)return null;if(q===root)return action;action??=({Cassette:'seat',Register_Key:'register',Prev_Key:'prev',Next_Key:'next'})[q.name]??null}return null}
const t=Object.freeze([0,1.02,0]),radius=3.25;
export const CAMERA_VIEWS=Object.freeze({whole:{p:[-2.22,1.95,2.85],t:[-.5,.99,0]},exterior:{p:[1.7,1.68,Math.sqrt(radius*radius-1.7*1.7)],t},'ext-front':{p:[0,1.68,radius],t},'ext-rear':{p:[0,1.68,-radius],t},'ext-side':{p:[radius,1.68,0],t},reader:{p:[-.93,1.67,.91],t:[-.93,1.02,.01]},keys:{p:[-.93,1.34,.61],t:[-.93,.88,.08]},screen:{p:[-.93,1.19,.62],t:[-.93,1.178,-.185]},cassette:{p:[-.93,1.08,.42],t:[-.93,.88,.115]}});
