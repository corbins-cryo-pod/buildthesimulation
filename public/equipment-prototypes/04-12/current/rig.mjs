import {HTML_SHA,SOURCE_SHA,SOURCE_POSE} from './state.mjs';
export async function sha(buffer){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),x=>x.toString(16).padStart(2,'0')).join('')}
export async function decodeSource(buffer){
 if(await sha(buffer)!==HTML_SHA)throw Error('Original authored HTML integrity mismatch.');
 const s=new TextDecoder().decode(buffer),m=/globalThis\.BTS_MODEL="data:model\/gltf-binary;base64,(Z2xURg[A-Za-z0-9+/=]+)"/.exec(s);
 if(!m)throw Error('No exact embedded donor found.');const b=Uint8Array.from(atob(m[1]),x=>x.charCodeAt(0));if(await sha(b)!==SOURCE_SHA)throw Error('Embedded model integrity mismatch.');return b.buffer;
}
export async function loadRig(T,buffer){
 const v=new DataView(buffer);if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==buffer.byteLength||await sha(buffer)!==SOURCE_SHA)throw Error('Invalid pinned GLB.');
 const n=v.getUint32(12,true),start=20+n+8,j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));
 if(j.nodes.length!==387||j.meshes.length!==83||j.materials.length!==22||j.extensionsUsed?.length||j.images?.length)throw Error('Unexpected source structure.');
 const attr=id=>{const a=j.accessors[id],b=j.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null,N={VEC3:3,SCALAR:1}[a.type];if(!C||!N||b.byteStride||a.sparse||a.normalized)throw Error('Unsupported source accessor.');return new T.BufferAttribute(new C(buffer,start+(b.byteOffset||0)+(a.byteOffset||0),a.count*N),N)};
 const mats=j.materials.map(m=>{const p=m.pbrMetallicRoughness,c=p.baseColorFactor;return new T.MeshStandardMaterial({name:m.name,color:new T.Color(c[0],c[1],c[2]),metalness:p.metallicFactor,roughness:p.roughnessFactor,transparent:m.alphaMode==='BLEND',opacity:c[3],depthWrite:m.alphaMode!=='BLEND',side:m.doubleSided?T.DoubleSide:T.FrontSide})});
 let uniqueTriangles=0,triangles=0,meshNodes=0;
 const meshes=j.meshes.map(m=>m.primitives.map(p=>{if(p.mode!==undefined&&p.mode!==4)throw Error('Unsupported primitive.');const geo=new T.BufferGeometry();for(const[k,id]of Object.entries(p.attributes)){const name={POSITION:'position',NORMAL:'normal'}[k];if(!name)throw Error('Unsupported source attribute.');geo.setAttribute(name,attr(id))}if(p.indices!==undefined)geo.setIndex(attr(p.indices));geo.computeBoundingBox();geo.computeBoundingSphere();const tris=(geo.index?.count??geo.attributes.position.count)/3;uniqueTriangles+=tris;return {geo,material:mats[p.material],tris}}));
 const nodes=j.nodes.map(d=>{const g=new T.Group();g.name=d.name;if(d.matrix)g.applyMatrix4(new T.Matrix4().fromArray(d.matrix));if(d.translation)g.position.fromArray(d.translation);if(d.rotation)g.quaternion.fromArray(d.rotation);if(d.scale)g.scale.fromArray(d.scale);if(d.mesh!==undefined){meshNodes++;for(const p of meshes[d.mesh]){const m=new T.Mesh(p.geo,p.material);m.name=d.name+'-primitive';g.add(m);triangles+=p.tris}}return g});
 for(const[i,d]of j.nodes.entries())for(const c of d.children??[])nodes[i].add(nodes[c]);const root=new T.Group();root.name='EVG501-exact-original';for(const i of j.scenes[j.scene].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);
 if(uniqueTriangles!==25536||triangles!==56016||meshNodes!==366)throw Error('Source topology mismatch.');
 const node=name=>{const q=root.getObjectByName(name);if(!q)throw Error('Missing '+name);return q};
 const exterior=node('ExteriorPinned'),fixture=node('InspectionFixture'),lower=node('LowerWafer'),upper=node('UpperWafer'),datum=node('SeatDatum'),carrier=node('Carrier'),glass=node('GlassPlate');
 for(const [object,where]of [[datum,SOURCE_POSE.seatLower],[lower,SOURCE_POSE.seatLower],[upper,SOURCE_POSE.seatUpper]])if(object.position.distanceTo(new T.Vector3(...where))>1e-7||object.parent!==fixture)throw Error('Source datum or parent changed.');
 // Upper bottom face is exactly coplanar with the lower top at the source seat.
 // Bias only the cloned transparent material's render depth; do not move vertices,
 // change opacity, or alter picking or the authored GLB.
 upper.traverse(q=>{if(q.isMesh&&q.material.transparent){q.material=q.material.clone();q.material.polygonOffset=true;q.material.polygonOffsetFactor=-1;q.material.polygonOffsetUnits=-4;}});
 return {root,nodes,hash:SOURCE_SHA,triangles,uniqueTriangles,meshNodes,exterior,fixture,lower,upper,datum,carrier,glass,node,lowerQ:lower.quaternion.clone(),upperQ:upper.quaternion.clone()};
}
export function poseOf(s){
 const low=s.lower==='seat',up=s.upper==='seat',l=[...(low?SOURCE_POSE.seatLower:SOURCE_POSE.homeLower)],u=[...(up?SOURCE_POSE.seatUpper:SOURCE_POSE.homeUpper)];
 if(up){u[0]+=s.pose.xUm*1e-6;u[2]-=s.pose.yUm*1e-6}
 return {lower:l,upper:u,yaw:up?s.pose.quarterTurns*Math.PI/2:0};
}
export function interpolated(from,to,phase,custody){
 const lerp=(a,b,q)=>a+(b-a)*q,part=(key)=>{const a=from[key],b=to[key];if(!custody||custody!==key)return a.map((v,i)=>lerp(v,b[i],phase));
 // Display only: lift at each endpoint before crossing; not a collision-checked path.
 if(phase<.25)return [a[0],lerp(a[1],a[1]+SOURCE_POSE.liftM,phase*4),a[2]];
 if(phase>.75)return [b[0],lerp(b[1]+SOURCE_POSE.liftM,b[1],(phase-.75)*4),b[2]];
 const f=(phase-.25)*2;return [lerp(a[0],b[0],f),lerp(a[1],b[1],f)+SOURCE_POSE.liftM,lerp(a[2],b[2],f)]
 };return {lower:part('lower'),upper:part('upper'),yaw:lerp(from.yaw,to.yaw,phase)}
}
export function applyPose(T,r,p){r.lower.position.fromArray(p.lower);r.upper.position.fromArray(p.upper);r.lower.quaternion.copy(r.lowerQ);r.upper.quaternion.copy(r.upperQ);r.upper.rotateY(p.yaw);r.root.updateMatrixWorld(true)}
export function nodeAction(o,root){let name=null;for(let q=o;q;q=q.parent){if(!q.visible)return null;if(q===root)return name;name??={LowerWafer:'lower',UpperWafer:'upper'}[q.name]??null;}return null}
const exteriorRadius=Math.sqrt(1.2**2+2.45**2),exteriorTarget=Object.freeze([1.2,.8,0]);
export const CAMERA_VIEWS=Object.freeze({exterior:{p:[2.4,1.75,2.45],t:exteriorTarget},'ext-front':{p:[1.2,1.75,exteriorRadius],t:exteriorTarget},'ext-rear':{p:[1.2,1.75,-exteriorRadius],t:exteriorTarget},'ext-side':{p:[1.2+exteriorRadius,1.75,0],t:exteriorTarget},fixture:{p:[.0,1.48,.52],t:[0,.93,0]},top:{p:[0,1.69,.005],t:[0,.925,0]},side:{p:[.40,1.145,.40],t:[0,.925,0]},window:{p:[0,1.008,.001],t:[0,.932,0]}});
