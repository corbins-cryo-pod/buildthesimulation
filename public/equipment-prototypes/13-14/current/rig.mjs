import {HTML_SHA,SOURCE_SHA,kinematics} from './state.mjs';
export async function sha(buffer){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),x=>x.toString(16).padStart(2,'0')).join('')}
export async function decodeSource(buffer){if(await sha(buffer)!==HTML_SHA)throw Error('Original authored HTML integrity mismatch.');const s=new TextDecoder().decode(buffer),m=/<script type="application\/octet-stream" id="embedded-glb">([A-Za-z0-9+/=]+)<\/script>/.exec(s);if(!m)throw Error('Embedded exact source missing.');const b=Uint8Array.from(atob(m[1]),x=>x.charCodeAt(0));if(await sha(b)!==SOURCE_SHA)throw Error('Source GLB integrity mismatch.');return b.buffer}
export async function loadRig(T,buffer){
 const v=new DataView(buffer);if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==buffer.byteLength||await sha(buffer)!==SOURCE_SHA)throw Error('Invalid pinned GLB.');
 const n=v.getUint32(12,true),start=20+n+8,j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));
 if(j.nodes.length!==70||j.meshes.length!==65||j.materials.length!==12||j.extensionsUsed?.length||j.images?.length)throw Error('Unexpected source structure.');
 const attr=id=>{const a=j.accessors[id],b=j.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null,N={VEC3:3,VEC2:2,SCALAR:1}[a.type];if(!C||!N||b.byteStride||a.sparse||a.normalized)throw Error('Unsupported source accessor.');return new T.BufferAttribute(new C(buffer,start+(b.byteOffset||0)+(a.byteOffset||0),a.count*N),N)};
 const mats=j.materials.map(m=>{const p=m.pbrMetallicRoughness,c=p.baseColorFactor;return new T.MeshStandardMaterial({name:m.name,color:new T.Color(c[0],c[1],c[2]),metalness:p.metallicFactor,roughness:p.roughnessFactor,transparent:m.alphaMode==='BLEND',opacity:c[3],depthWrite:m.alphaMode!=='BLEND',side:m.doubleSided?T.DoubleSide:T.FrontSide})});
 let triangles=0,meshNodes=0;
 const meshes=j.meshes.map(m=>m.primitives.map(p=>{if(p.mode!==undefined&&p.mode!==4)throw Error('Unexpected topology.');const geo=new T.BufferGeometry();for(const[k,id]of Object.entries(p.attributes)){const name={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv'}[k];if(!name)throw Error('Unsupported source attribute. '+k);geo.setAttribute(name,attr(id))}if(p.indices!==undefined)geo.setIndex(attr(p.indices));geo.computeBoundingBox();geo.computeBoundingSphere();return {geo,material:mats[p.material],tris:(geo.index?.count??geo.attributes.position.count)/3}}));
 const nodes=j.nodes.map(d=>{const g=new T.Group();g.name=d.name;if(d.matrix)g.applyMatrix4(new T.Matrix4().fromArray(d.matrix));if(d.translation)g.position.fromArray(d.translation);if(d.rotation)g.quaternion.fromArray(d.rotation);if(d.scale)g.scale.fromArray(d.scale);if(d.mesh!==undefined){meshNodes++;for(const p of meshes[d.mesh]){const m=new T.Mesh(p.geo,p.material);m.name=d.name+'-primitive';g.add(m);triangles+=p.tris}}return g});
 for(const[i,d]of j.nodes.entries())for(const c of d.children??[])nodes[i].add(nodes[c]);const root=new T.Group();root.name='HM325-exact-original';for(const i of j.scenes[j.scene].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);
 if(triangles!==18134||meshNodes!==65)throw Error('Source topology mismatch.');
 const node=name=>{const q=root.getObjectByName(name);if(!q)throw Error('Missing '+name);return q};

 const wheel=node('WheelRoot'),carriage=node('CarriageRoot'),lever=node('LockLever'),coupon=node('CouponRoot'),fixture=node('FixtureMount'),pitch=node('PitchKey'),turn=node('CompleteTurnKey');
 const jaw=node('ClampJawMoving'),instrument=node('InstrumentRoot');
 if(coupon.parent!==fixture||fixture.parent!==carriage||wheel.parent!==instrument||lever.parent!==instrument)throw Error('Source articulated hierarchy mismatch.');
 const mount=coupon.getWorldPosition(new T.Vector3()),orientation=coupon.getWorldQuaternion(new T.Quaternion());
 const originalBounds=new T.Box3().setFromObject(instrument);
 root.attach(coupon);root.updateMatrixWorld(true);
 const rack=new T.Vector3(-.233,.020,.177);
 const staging=new T.Mesh(new T.BoxGeometry(.078,.006,.067),new T.MeshStandardMaterial({color:0x8b8273,metalness:.35,roughness:.65}));staging.name='Authored cold staging pad';staging.position.set(rack.x,.006,rack.z);root.add(staging);
 return {root,nodes,triangles,meshNodes,hash:SOURCE_SHA,node,instrument,wheel,carriage,lever,coupon,fixture,pitch,turn,jaw,mount,orientation,rack,staging,originalBounds,base:{wheel:wheel.rotation.x,carriage:carriage.position.y,lever:lever.rotation.x,pitch:pitch.rotation.z,jaw:jaw.position.y,turn:turn.position.y}};
}
export function poseOf(T,r,s){const ang=s.turns*360+s.phaseDeg,drop=kinematics(s.phaseDeg).carriageDropMm*.001,mounted=s.custody==='mounted';return {angle:ang,y:r.base.carriage-drop,lever:r.base.lever+(s.locked?0:-.38),pitch:r.base.pitch+(s.pitchNm/1000-10)*2*Math.PI/180,jaw:r.base.jaw+(mounted?0:.006),body:mounted?r.mount.clone().add(new T.Vector3(0,-drop,0)):r.rack.clone(),mounted}}
export function applyPose(r,p){r.wheel.rotation.x=r.base.wheel+(p.angle%360)*Math.PI/180;r.carriage.position.y=p.y;r.lever.rotation.x=p.lever;r.pitch.rotation.z=p.pitch;r.jaw.position.y=p.jaw;r.coupon.position.copy(p.body);r.coupon.quaternion.copy(r.orientation);r.root.updateMatrixWorld(true)}
export function mixPose(T,r,a,b,t){const k=t*t*(3-2*t);const angle=a.angle+(b.angle-a.angle)*k,drop=32*(1-Math.cos((angle%360)*Math.PI/180))*.001;
 const body=a.body.clone().lerp(b.body,k);if(a.mounted&&b.mounted)body.copy(r.mount).y-=drop;else if(a.mounted!==b.mounted)body.y+=.048*Math.sin(Math.PI*t);
 applyPose(r,{angle,y:r.base.carriage-drop,lever:a.lever+(b.lever-a.lever)*k,pitch:a.pitch+(b.pitch-a.pitch)*k,jaw:a.jaw+(b.jaw-a.jaw)*k,body,mounted:b.mounted});
}
const mapping={'WheelHandle':'wheel','Handwheel':'wheel','WheelRoot':'wheel','LockLever':'lock','FixtureMount':'fixture','CouponRoot':'coupon','PitchKey':'pitch','Pitch mark':'pitch','CompleteTurnKey':'turn','Turn legend':'turn'};
export function nodeAction(o,root){let a=null;for(let x=o;x;x=x.parent){if(!x.visible)return null;if(x===root)return a;if(!a&&mapping[x.name])a=mapping[x.name]}return null}
export function visible(o,root){for(let x=o;x;x=x.parent){if(!x.visible)return false;if(x===root)return true}return false}
const target=[0,.14,0],d=.94;
export const VIEWS=Object.freeze({overview:{p:[.64,.55,.78],t:[-.035,.10,.025]},front:{p:[0,.14,d],t:target},rear:{p:[0,.14,-d],t:target},side:{p:[d,.14,0],t:target},quarter:{p:[d*.6,.14,d*.8],t:target},fixture:{p:[.046,.28,.42],t:[-.052,.146,.146]},wheel:{p:[.52,.16,.13],t:[.15,.14,-.045]},tray:{p:[.13,.34,.31],t:[.055,.048,.17]},rack:{p:[-.36,.26,.43],t:[-.20,.045,.17]},pitch:{p:[-.13,.225,.20],t:[-.096,.178,.042]},turnkey:{p:[.11,.18,.27],t:[.08,.025,.168]}});
