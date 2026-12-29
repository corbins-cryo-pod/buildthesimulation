import {SOURCE_SHA,SOURCE_POSE} from './state.mjs';
// Narrow loader of the pinned authored mesh-only GLB; never general uploaded GLB.
export async function loadRig(T,buffer){
 const v=new DataView(buffer);if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==buffer.byteLength||!globalThis.crypto?.subtle)throw Error('Invalid GLB or integrity unavailable.');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),x=>x.toString(16).padStart(2,'0')).join('');if(hash!==SOURCE_SHA)throw Error('Authored donor integrity mismatch.');
 const n=v.getUint32(12,true),start=20+n+8,j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));if(j.nodes.length!==166||j.meshes.length!==151||j.materials.length!==21||j.extensionsUsed?.length)throw Error('Unexpected source structure.');
 const attr=id=>{const a=j.accessors[id],b=j.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null,N={VEC3:3,VEC2:2,SCALAR:1}[a.type];if(!C||!N||b.byteStride||a.sparse||a.normalized)throw Error('Unsupported source accessor.');return new T.BufferAttribute(new C(buffer,start+(b.byteOffset||0)+(a.byteOffset||0),a.count*N),N)};
 const mats=j.materials.map(m=>{const p=m.pbrMetallicRoughness,c=p.baseColorFactor;return new T.MeshStandardMaterial({name:m.name,color:new T.Color(c[0],c[1],c[2]),metalness:p.metallicFactor,roughness:p.roughnessFactor,transparent:m.alphaMode==='BLEND',opacity:c[3],depthWrite:m.alphaMode!=='BLEND',side:m.doubleSided?T.DoubleSide:T.FrontSide})});
 const names={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv'};let triangles=0;
 const nodes=j.nodes.map(d=>{const g=new T.Group();g.name=d.name;if(d.translation)g.position.fromArray(d.translation);if(d.rotation)g.quaternion.fromArray(d.rotation);if(d.scale)g.scale.fromArray(d.scale);
 if(d.mesh!==undefined)for(const p of j.meshes[d.mesh].primitives){if(p.mode!==undefined&&p.mode!==4)throw Error('Unsupported primitive.');const geo=new T.BufferGeometry();for(const [k,id]of Object.entries(p.attributes)){if(!names[k])throw Error('Unsupported attribute.');geo.setAttribute(names[k],attr(id))}if(p.indices!==undefined)geo.setIndex(attr(p.indices));triangles+=(geo.index?.count??geo.attributes.position.count)/3;geo.computeBoundingBox();geo.computeBoundingSphere();const mesh=new T.Mesh(geo,mats[p.material]);mesh.name=d.name+'-primitive';g.add(mesh)}return g});
 for(const [i,d]of j.nodes.entries())for(const c of d.children??[])nodes[i].add(nodes[c]);const root=new T.Group();root.name='BTS-RTP600xp-source';for(const i of j.scenes[j.scene].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);
 if(triangles!==37319)throw Error('Source triangles mismatch.');
 const node=name=>{const q=root.getObjectByName(name);if(!q)throw Error('Missing '+name);return q};
 const drawer=node('DrawerSlide'),anchor=node('WitnessAnchor'),body=node('InertWitness'),monitor=node('MonitorScreen'),unlock=node('DoorUnlock'),grip=node('DrawerGrip'),plug=node('TCPlug'),tcParts=[plug,node('TCTerminalScrew-1'),node('TCTerminalScrew1')],plugBase=tcParts.map(p=>p.position.clone());
 const expected=new T.Vector3(...SOURCE_POSE.anchor);if(anchor.getWorldPosition(new T.Vector3()).distanceTo(expected)>1e-6)throw Error('Source anchor mismatch.');
 // Reparent exactly the authored removable disk group once; never create a replacement disk.
 root.attach(body);const bench=new T.Vector3(...SOURCE_POSE.staging);const pad=new T.Mesh(new T.BoxGeometry(.064,.004,.064),new T.MeshStandardMaterial({color:'#8c8070',roughness:.7}));pad.name='Authored virtual staging pad';pad.position.copy(bench);pad.position.y-=.002;root.add(pad);
 return {root,nodes,hash,triangles,drawer,anchor,body,monitor,unlock,grip,plug,tcParts,plugBase,pad,bench,drawerZ:drawer.position.z,unlockZ:unlock.position.z,bodyScale:body.scale.clone(),node};
}
export function poseOf(T,r,s){const open=s.door==='open'?1:0;const body=s.custody==='tray'?new T.Vector3(...SOURCE_POSE.anchor).add(new T.Vector3(0,0,open*SOURCE_POSE.strokeM)):r.bench.clone();return {axis:[open,s.channel?1:0,s.unlocked?1:0],body,diameter:s.sample.diameterMm}}
export function applyPose(T,r,p){const [open,linked,unlocked]=p.axis;r.drawer.position.z=r.drawerZ+SOURCE_POSE.strokeM*open;r.unlock.position.z=r.unlockZ-.002*unlocked;
 for(let i=0;i<r.tcParts.length;i++)r.tcParts[i].position.copy(r.plugBase[i]).add(new T.Vector3(0,.030*(1-linked),-.025*(1-linked)));
 r.body.position.copy(p.body);r.body.scale.copy(r.bodyScale);r.body.scale.x*=p.diameter/25;r.body.scale.z*=p.diameter/25;r.root.updateMatrixWorld(true);
}
export function mixPose(T,a,b,u,command){
 const t=Math.min(1,Math.max(0,u)),e=t*t*(3-2*t);let body=a.body.clone().lerp(b.body,e);
 if(['LOAD','RETRIEVE'].includes(command)){
  // Authored illustration: raised forward hand-transfer path, not a collision or operator qualification.
  const p=a.body,q=b.body,y=.254,z=.397;const way=[p,new T.Vector3(p.x,y,p.z),new T.Vector3(p.x,y,z),new T.Vector3(q.x,y,z),new T.Vector3(q.x,y,q.z),q];
  const f=Math.min(4.999999,t*5),i=Math.floor(f);body=way[i].clone().lerp(way[i+1],f-i);if(t===1)body=q.clone();
 }
 return {axis:a.axis.map((v,i)=>v+(b.axis[i]-v)*e),body,diameter:b.diameter};
}
const nodeMap={DoorUnlock:'latch',DrawerGrip:'drawer',GripArm1:'drawer','GripArm-1':'drawer',DrawerFace:'drawer',InertWitness:'sample',RemovableDisk25mm:'sample',TCPlug:'channel',DoorTCReceptacle:'channel',MonitorScreen:'screen'};
export function nodeAction(o,root){let result=null;for(let x=o;x;x=x.parent){if(!x.visible)return null;if(x===root)return result;if(!result&&nodeMap[x.name])result=nodeMap[x.name]}return null}
export const CAMERA_VIEWS=Object.freeze({
 system:{p:[.88,1.23,1.75],t:[.14,-.10,.09]},
 drawer:{p:[.32,.66,1.01],t:[.02,.125,.36]},
 tc:{p:[.095,.57,.45],t:[.095,.15,.502]},
 panel:{p:[-.15,.32,.89],t:[-.126,.175,.28]},
 monitor:{p:[.56,.32,.55],t:[.51,.25,-.035]},
 rear:{p:[.92,.65,-1.35],t:[.10,.08,0]}
});
