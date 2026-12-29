import {HTML_SHA,SOURCE_SHA,SOURCE_POSE} from './state.mjs';
export async function sha(buffer){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),x=>x.toString(16).padStart(2,'0')).join('')}
export async function decodeSource(buffer){
 if(await sha(buffer)!==HTML_SHA)throw Error('Original authored HTML integrity mismatch.');
 const s=new TextDecoder().decode(buffer),m=/\bOx="(Z2xURg[A-Za-z0-9+/=]+)"/.exec(s);
 if(!m)throw Error('No exact embedded donor found.');const bytes=Uint8Array.from(atob(m[1]),x=>x.charCodeAt(0));if(await sha(bytes)!==SOURCE_SHA)throw Error('Embedded model integrity mismatch.');return bytes.buffer;
}
// This mesh-only pinned source has no general external import capability.
export async function loadRig(T,buffer){
 const v=new DataView(buffer);if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==buffer.byteLength||await sha(buffer)!==SOURCE_SHA)throw Error('Invalid pinned GLB.');
 const n=v.getUint32(12,true),start=20+n+8,j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));if(j.nodes.length!==178||j.meshes.length!==169||j.materials.length!==32||j.extensionsUsed?.length)throw Error('Unexpected source structure.');
 const attr=id=>{const a=j.accessors[id],b=j.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null,N={VEC3:3,VEC2:2,SCALAR:1}[a.type];if(!C||!N||b.byteStride||a.sparse||a.normalized)throw Error('Unsupported source accessor.');return new T.BufferAttribute(new C(buffer,start+(b.byteOffset||0)+(a.byteOffset||0),a.count*N),N)};
 const mats=j.materials.map(m=>{const p=m.pbrMetallicRoughness,c=p.baseColorFactor;return new T.MeshStandardMaterial({name:m.name,color:new T.Color(c[0],c[1],c[2]),metalness:p.metallicFactor,roughness:p.roughnessFactor,transparent:m.alphaMode==='BLEND',opacity:c[3],depthWrite:m.alphaMode!=='BLEND',side:m.doubleSided?T.DoubleSide:T.FrontSide})});
 const names={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv'};let triangles=0;
 const nodes=j.nodes.map(d=>{const g=new T.Group();g.name=d.name;if(d.translation)g.position.fromArray(d.translation);if(d.rotation)g.quaternion.fromArray(d.rotation);if(d.scale)g.scale.fromArray(d.scale);
 if(d.mesh!==undefined)for(const p of j.meshes[d.mesh].primitives){if(p.mode!==undefined&&p.mode!==4)throw Error('Unsupported primitive.');const geo=new T.BufferGeometry();for(const [k,id]of Object.entries(p.attributes)){if(!names[k])throw Error('Unsupported attribute.');geo.setAttribute(names[k],attr(id))}if(p.indices!==undefined)geo.setIndex(attr(p.indices));triangles+=(geo.index?.count??geo.attributes.position.count)/3;geo.computeBoundingBox();geo.computeBoundingSphere();const mesh=new T.Mesh(geo,mats[p.material]);mesh.name=d.name+'-primitive';g.add(mesh)}return g});
 for(const [i,d]of j.nodes.entries())for(const c of d.children??[])nodes[i].add(nodes[c]);const root=new T.Group();root.name='BTS-R4-original';for(const i of j.scenes[j.scene].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);
 if(triangles!==36655)throw Error('Source triangle mismatch.');const node=name=>{const q=root.getObjectByName(name);if(!q)throw Error('Missing '+name);return q};
 const cabinet=node('R4_Documentary'),fixture=node('BTS_Registration_Fixture'),slide=node('Coupon_Slide'),flip=node('Coupon_Flip'),home=node('Coupon_HomeDatum'),seat=node('Coupon_SeatDatum'),body=node('Coupon_Aperture_Plate'),screen=node('Fixture_Screen'),keys={seat:node('Seat_Key'),flip:node('Flip_Key'),inspect:node('Inspect_Key')};
 for(const [a,b]of [[home,SOURCE_POSE.home],[seat,SOURCE_POSE.seat]])if(a.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(...b))>1e-6)throw Error('Source datum mismatch.');
 if(flip.parent!==slide||body.parent!==flip)throw Error('Source body nesting differs.');
 return {root,nodes,hash:SOURCE_SHA,triangles,cabinet,fixture,slide,flip,home,seat,body,screen,keys,keyY:Object.fromEntries(Object.entries(keys).map(([k,v])=>[k,v.position.y])),node};
}
export const poseOf=s=>({slide:s.owner==='index'?1:0,flip:s.face==='reverse'?1:0});
export function applyPose(T,r,p,key=null,press=0){
 r.slide.position.copy(r.home.position).lerp(r.seat.position,p.slide);r.flip.rotation.x=Math.PI*p.flip;
 for(const [name,o]of Object.entries(r.keys))o.position.y=r.keyY[name]-(key===name?SOURCE_POSE.keyStrokeM*press:0);
 r.root.updateMatrixWorld(true);
}
export function nodeAction(o,root){let name=null;for(let q=o;q;q=q.parent){if(!q.visible)return null;if(q===root)return name;name??={Seat_Key:'seat',Flip_Key:'flip',Inspect_Key:'inspect'}[q.name]??null;}return null}
export const CAMERA_VIEWS=Object.freeze({overview:{p:[-1.8,1.69,2.40],t:[-.45,.82,.0]},cabinet:{p:[1.10,1.65,2.54],t:[0,.83,0]},fixture:{p:[-.86,1.73,.93],t:[-.86,.91,.10]},coupon:{p:[-.86,1.75,.16],t:[-.86,.88,.13]},monitor:{p:[-.86,1.32,.57],t:[-.86,1.16,-.18]}});
