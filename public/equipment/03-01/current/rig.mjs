import {MODEL_SHA} from './state.mjs';
import {sha} from './session.mjs';
export async function loadRig(T,buffer){
 const v=new DataView(buffer);
 if(await sha(buffer)!==MODEL_SHA||v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==buffer.byteLength)throw Error('Original model integrity mismatch.');
 const n=v.getUint32(12,true),start=n+28,j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));
 if(j.nodes.length!==14||j.meshes.length!==14||j.materials.length!==14||j.extensionsUsed?.length||j.images?.length)throw Error('Unexpected original structure.');
 function attr(id,index=false){
  const a=j.accessors[id],b=j.bufferViews[a.bufferView],N=index?1:3;
  if(a.type!==(index?'SCALAR':'VEC3')||a.componentType!==(index?5123:5126)||b.byteStride||a.sparse||a.normalized)throw Error('Unsupported original accessor.');
  const C=index?Uint16Array:Float32Array;return new T.BufferAttribute(new C(buffer,start+(b.byteOffset||0)+(a.byteOffset||0),a.count*N),N);
 }
 const mats=j.materials.map(m=>{const p=m.pbrMetallicRoughness,c=p.baseColorFactor;return new T.MeshStandardMaterial({name:m.name,color:new T.Color(c[0],c[1],c[2]),metalness:p.metallicFactor,roughness:p.roughnessFactor,transparent:m.alphaMode==='BLEND',opacity:c[3],depthWrite:m.alphaMode!=='BLEND',side:m.doubleSided?T.DoubleSide:T.FrontSide})});
 let triangles=0;const root=new T.Group();root.name='Exact original BJD1800 witness';
 const nodes=j.nodes.map(d=>{const g=new T.Group();g.name=d.name;g.position.fromArray(d.translation??[0,0,0]);
   for(const p of j.meshes[d.mesh].primitives){if(p.mode!==undefined&&p.mode!==4)throw Error('Unsupported topology.');
    const geo=new T.BufferGeometry();geo.setAttribute('position',attr(p.attributes.POSITION));geo.setAttribute('normal',attr(p.attributes.NORMAL));geo.setIndex(attr(p.indices,true));geo.computeBoundingBox();geo.computeBoundingSphere();
    triangles+=geo.index.count/3;const node=new T.Mesh(geo,mats[p.material]);node.name=d.name+' primitive';g.add(node)}
   root.add(g);return g});
 if(triangles!==7484)throw Error('Source triangle count mismatch.');root.updateMatrixWorld(true);
 function node(name){const m=root.getObjectByName(name);if(!m)throw Error('Missing original node '+name);return m}
 const cover=node('display_cover'),witness=node('witness'),carrier=node('carrier'),card=node('optical_card'),pockets=Array.from({length:6},(_,i)=>node('recess_'+(i+1))),bounds=new T.Box3().setFromObject(root);
 const coverBase=cover.position.clone(),seatY=witness.position.y,park=new T.Vector3(.06,.9195,.25);
 if(pockets[0].position.distanceTo(new T.Vector3(.34,.973,.048))>1e-9||Math.abs(seatY-.979)>1e-9)throw Error('Original mounting datum mismatch.');
 // New authored non-OEM cradle, with no inferred factory control or mechanism.
 const cradle=new T.Mesh(new T.CylinderGeometry(.068,.068,.009,64),new T.MeshStandardMaterial({color:0x84735e,metalness:.34,roughness:.65}));cradle.name='Authored passive witness parking cradle';cradle.position.set(park.x,.913,park.z);root.add(cradle);
 const ring=new T.Mesh(new T.TorusGeometry(.054,.0019,10,64),new T.MeshBasicMaterial({color:0xb58a46}));ring.rotation.x=-Math.PI/2;ring.name='Selected pocket annotation';ring.raycast=()=>{};root.add(ring);
 return {root,nodes,triangles,hash:MODEL_SHA,node,cover,witness,carrier,card,pockets,bounds,coverBase,seatY,park,cradle,ring};
}
export function pose(r,s){const p=r.pockets[s.configuration.pocket-1].position.clone();p.y=r.seatY;return {body:s.custody==='seated'?p:r.park.clone(),seated:s.custody==='seated',cover:s.cover==='open'?.30:0,diameter:s.configuration.diameterMm,pocket:s.configuration.pocket}}
export function applyPose(r,p){r.cover.position.copy(r.coverBase);r.cover.position.y+=p.cover;r.witness.position.copy(p.body);r.witness.scale.set(p.diameter/100,1,p.diameter/100);r.ring.position.copy(r.pockets[p.pocket-1].position);r.ring.position.y+=.006;r.ring.visible=p.cover>.22;r.root.updateMatrixWorld(true)}
export function applyTransition(r,a,b,t){const k=t*t*(3-2*t),p={...b,body:a.body.clone().lerp(b.body,k),cover:a.cover+(b.cover-a.cover)*k,diameter:a.diameter+(b.diameter-a.diameter)*k};if(a.seated!==b.seated)p.body.y+=.105*Math.sin(Math.PI*t);applyPose(r,p)}
export function nodeAction(o,root){let hit=null;for(let x=o;x;x=x.parent){if(!x.visible)return null;if(x===root)return hit;if(x.name==='display_cover')hit='cover';else if(x.name==='witness'||x.name==='Authored passive witness parking cradle')hit='transfer';else if(x.name==='optical_card')hit='observe';else if(/^recess_[1-6]$/.test(x.name))hit='pocket:'+x.name.slice(-1)}return null}
export const VIEWS=Object.freeze({
 overview:{p:[1.8,1.95,2.5],t:[.05,.79,-.015],span:1.90},
 front:{p:[.07,.83,3],t:[.07,.83,-.015],span:1.90},
 rear:{p:[.07,.83,-3],t:[.07,.83,-.015],span:1.90},
 side:{p:[3,.83,-.015],t:[.07,.83,-.015],span:1.90},
 quarter:{p:[1.87,.83,2.385],t:[.07,.83,-.015],span:1.90},
 carrier:{p:[1.06,1.30,1.25],t:[.34,1.03,-.04],span:.90},
 top:{p:[.34,2.60,.01],t:[.34,.96,-.07],span:.90},
 cradle:{p:[.60,1.66,.96],t:[.19,.95,.17],span:.78},
 optical:{p:[1.12,1.65,1.04],t:[.58,.95,.14],span:.60},
});
