// Namespace supplied by consumer; no second Three instance. Imported source exact archived GLB, uncompressed POSITION/NORMAL only.
export const SOURCE_SHA='00b801d84207ece72c56747549504d29ce8f20670f3bd8ffeea8363445ddfd08';
export async function loadArchivedRig(T,buffer){
 const view=new DataView(buffer);if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==buffer.byteLength)throw Error('Invalid archived GLB.');
 if(!globalThis.crypto?.subtle)throw Error('Secure archive integrity verification unavailable.');{const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),x=>x.toString(16).padStart(2,'0')).join('');if(sha!==SOURCE_SHA)throw Error('Archive hash differs.')}
 const jsonSize=view.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,jsonSize))),start=20+jsonSize+8;
 if(j.nodes.length!==205||j.meshes.length!==198||j.extensionsUsed?.length)throw Error('Unexpected archive geometry schema.');
 const attr=id=>{const a=j.accessors[id],b=j.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null;if(!C||b.byteStride)throw Error('Unsupported archive accessor');const n=a.type==='VEC3'?3:1;return new T.BufferAttribute(new C(buffer,start+(b.byteOffset||0)+(a.byteOffset||0),a.count*n),n)};
 const materials=j.materials.map(m=>{const p=m.pbrMetallicRoughness,c=p.baseColorFactor;return new T.MeshStandardMaterial({name:m.name,color:new T.Color(c[0],c[1],c[2]),metalness:p.metallicFactor,roughness:p.roughnessFactor,side:m.doubleSided?T.DoubleSide:T.FrontSide,opacity:c[3],transparent:c[3]<1})});
 const nodes=j.nodes.map(n=>{
 let o=new T.Group();if(n.mesh!==undefined){const ps=j.meshes[n.mesh].primitives;if(ps.length!==1)throw Error('Unexpected primitives');const p=ps[0],g=new T.BufferGeometry();g.setAttribute('position',attr(p.attributes.POSITION));g.setAttribute('normal',attr(p.attributes.NORMAL));if(p.indices!==undefined)g.setIndex(attr(p.indices));o=new T.Mesh(g,materials[p.material])}
 o.name=n.name;if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);return o});
 j.nodes.forEach((n,i)=>n.children?.forEach(c=>nodes[i].add(nodes[c])));
 const root=new T.Group();root.name='13-02';j.scenes[j.scene].nodes.forEach(n=>root.add(nodes[n]));
 const named=Object.fromEntries(nodes.map(n=>[n.name,n]));for(const n of ['DrawerRoot','TiltRoot','YawRoot','CouponRoot','LoadingSocket','DoorHandle','BaselineKey','CaptureKey','PoseKey','CropKey','ZeroKey','ViewKey','EnclosureRoot','CutawayChamberRoot'])if(!named[n])throw Error('Missing assembly '+n);
 return {root,named,home:{z:named.DrawerRoot.position.z,x:named.TiltRoot.rotation.x,y:named.YawRoot.rotation.y}};
}
export function updateRig(rig,s,alpha=1){
 const {named:n,home:h}=rig;let moving=false;const mix=(v,target)=>{if(v===target)return target;moving=true;return Math.abs(v-target)<1e-6?target:v+(target-v)*alpha};
 n.DrawerRoot.position.z=mix(n.DrawerRoot.position.z,h.z+(s.drawer==='open'?.34:0));
 n.TiltRoot.rotation.x=mix(n.TiltRoot.rotation.x,h.x+s.pose.tilt*Math.PI/180);
 n.YawRoot.rotation.y=mix(n.YawRoot.rotation.y,h.y+s.pose.yaw*Math.PI/180);
 const visible=s.custody==='mounted';if(n.CouponRoot.visible!==visible)moving=true;n.CouponRoot.visible=visible;return moving;
}
export function setCutaway(rig,on){
 const n=rig.named;n.EnclosureRoot.visible=true;
 for(const child of n.EnclosureRoot.children)child.visible=!on||child.name==='CutawayChamberRoot';
 for(const name of ['DrawerDoorBody','DrawerSeal','DrawerInnerSealPlate','DrawerLegend','DoorRecess','DoorHandleFoot74','DoorHandleFoot156','DoorHandle'])if(n[name])n[name].visible=!on;
}
export function nodeAction(node,s){
 const names={DoorHandle:s.drawer==='open'?'close':'open',DoorHandleFoot74:s.drawer==='open'?'close':'open',DoorHandleFoot156:s.drawer==='open'?'close':'open',DrawerDoorBody:s.drawer==='open'?'close':'open',LoadingSocket:s.custody==='mounted'?'recover':'load',CouponRoot:s.custody==='mounted'?'recover':'load',BaselineKey:'home',ZeroKey:'home',CaptureKey:'capture',PoseKey:'pose',CropKey:'crop',ViewKey:'view'};
 for(let n=node;n;n=n.parent){const type=names[n.name];if(type)return type==='pose'?{type,yaw:90,tilt:60}:type==='crop'?{type,halfHeight:s.crop===1.5?5:1.5,halfWidth:s.cropWidth}:{type}}
 return null;
}
