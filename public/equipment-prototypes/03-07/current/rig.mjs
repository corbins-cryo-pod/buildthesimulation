// Only the validated, untextured original GLB is accepted. No downloaded geometry.
import * as T from 'three';
import {STROKE_MM} from './state.mjs';
export const DONOR=Object.freeze({htmlBytes:2097272,htmlSHA:'9a5576058b26d8096b153843381577dbff07d8c3379640f7717f1c8d87e48b81',glbBytes:871724,glbSHA:'44bee0ef060e121eb98402d2222955e07893552ebdd9c16e5ad70523de68f966',nodes:121,materials:20,triangles:16536});
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
export async function loadOriginal(){
 const response=await fetch('../index.html',{cache:'no-cache'});
 if(!response.ok)throw Error('Historical source unavailable');
 const html=new Uint8Array(await response.arrayBuffer());
 if(html.byteLength!==DONOR.htmlBytes||await digest(html)!==DONOR.htmlSHA)throw Error('Historical HTML source hash mismatch');
 const b64=new TextDecoder().decode(html).match(/__OXFORD_GLB__="([A-Za-z0-9+/=]+)"/)?.[1];
 if(!b64)throw Error('Original embedded geometry absent');
 const data=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
 if(data.byteLength!==DONOR.glbBytes||await digest(data)!==DONOR.glbSHA)throw Error('Original GLB hash mismatch');
 return data;
}
export function decodeOriginal(bytes){
 if(bytes.byteLength!==DONOR.glbBytes)throw Error('Unexpected original length');
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==bytes.byteLength||d.getUint32(16,true)!==0x4e4f534a)throw Error('Invalid GLB framing');
 const jslen=d.getUint32(12,true),offset=20+jslen;
 const j=JSON.parse(new TextDecoder().decode(bytes.subarray(20,offset))),binLength=d.getUint32(offset,true);
 if(d.getUint32(offset+4,true)!==0x004e4942||offset+8+binLength!==bytes.byteLength||j.nodes.length!==DONOR.nodes||j.materials.length!==DONOR.materials||j.images?.length||j.textures?.length||j.animations?.length)throw Error('Unexpected donor structure');
 const bin=bytes.subarray(offset+8),attrs=[];
 function attr(i){
  if(attrs[i])return attrs[i];const a=j.accessors[i],v=j.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3}[a.type];
  const C={5126:Float32Array,5123:Uint16Array}[a.componentType];if(!C||!n||a.normalized||a.sparse||v.buffer!==0||v.byteStride)throw Error('Unexpected donor accessor');
  const start=(v.byteOffset??0)+(a.byteOffset??0),size=a.count*n*C.BYTES_PER_ELEMENT;
  if(start+size>bin.length||size+(a.byteOffset??0)>v.byteLength)throw Error('Invalid accessor bounds');
  const values=new C(bin.slice(start,start+size).buffer);
  return attrs[i]=new T.BufferAttribute(values,n)
 }
 const mats=j.materials.map(m=>{
  const p=m.pbrMetallicRoughness,c=p.baseColorFactor;
  if(m.alphaMode||m.extensions||c[3]!==1)throw Error('Unexpected material');
  const mat=new T.MeshStandardMaterial({color:new T.Color(c[0],c[1],c[2]),metalness:p.metallicFactor,roughness:p.roughnessFactor,side:m.doubleSided?T.DoubleSide:T.FrontSide});mat.name=m.name;return mat
 });
 let triangleCount=0;
 const meshes=j.meshes.map(m=>m.primitives.map(p=>{
  if((p.mode??4)!==4||p.indices===undefined||Object.keys(p.attributes).sort().join(',')!=='NORMAL,POSITION,TEXCOORD_0')throw Error('Unexpected primitive');
  const g=new T.BufferGeometry();g.setAttribute('position',attr(p.attributes.POSITION));g.setAttribute('normal',attr(p.attributes.NORMAL));g.setAttribute('uv',attr(p.attributes.TEXCOORD_0));g.setIndex(attr(p.indices));g.computeBoundingBox();triangleCount+=g.index.count/3;
  return [g,mats[p.material]]
 }));
 if(triangleCount!==DONOR.triangles)throw Error('Triangle count changed');
 const nodes=j.nodes.map(n=>{
  if(n.matrix||n.skin||n.camera)throw Error('Unexpected source transform');
  const o=new T.Group();o.name=n.name;
  if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);
  o.userData.sourceExtras=n.extras??{};
  if(n.mesh!==undefined)for(const [g,m]of meshes[n.mesh])o.add(new T.Mesh(g,m));
  return o
 });
 j.nodes.forEach((n,i)=>(n.children??[]).forEach(k=>nodes[i].add(nodes[k])));
 const root=new T.Group();root.name='Oxford_original_2026_11_27';for(const i of j.scenes[j.scene??0].nodes)root.add(nodes[i]);
 root.updateMatrixWorld(true);
 const named=new Map(nodes.map(n=>[n.name,n]));if(named.size!==DONOR.nodes)throw Error('Duplicate source node names');
 return {root,named}
}
export const VIEWS=Object.freeze({
 whole:{eye:[1.49,1.57,2.17],aim:[-.15,.84,.06]},
 hoist:{eye:[0.0,1.43,1.01],aim:[0,1.10,.408]},
 platen:{eye:[-.44,1.60,.71],aim:[-.024,1.19,.096]},
 bench:{eye:[-.69,1.20,.64],aim:[-.70,.947,.23]},
 probe:{eye:[-.48,1.04,.36],aim:[-.62,.938,.19]}
});
const hitNames={
 HoistLeft:'left',HoistRight:'right',HoistUpDown:'direction',SelectorRelief:'direction',InertStop:'stop',
 PlatenSeat:'place',WitnessCouponA:'coupon-A',WitnessCouponB:'coupon-B',
 IntakeNestA:'rack-A',IntakeNestB:'rack-B',InspectionNest:'nest',BenchDisk100mm:'nest',BlackInset:'nest',
 ProbeHandle:'read',MeasureKey:'read',MeasureKeyLegend:'read',ReturnKey:'recoverCoupon',ReturnKeyLegend:'recoverCoupon'
};
export function createRig(decoded){
 const {root,named}=decoded,n=name=>{const o=named.get(name);if(!o)throw Error('Missing named source part: '+name);return o};
 const originals=new Map([...named].map(([key,o])=>[key,{p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()}]));
 const p=name=>originals.get(name).p.clone();
 const shell=n('Inspection_cutaway_shell'),probe=n('ProbeCarriage');
 for(const key of Object.keys(hitNames))n(key);
 const screen=n('Reference_screen'),display=document.createElement('canvas');display.width=768;display.height=532;
 const ctx=display.getContext('2d'),tex=new T.CanvasTexture(display);tex.colorSpace=T.SRGBColorSpace;
 const face=new T.Mesh(new T.PlaneGeometry(.294,.206),new T.MeshBasicMaterial({map:tex,side:T.FrontSide}));face.position.set(0,0,.00315);screen.add(face);
 function screenDraw(s){
  ctx.fillStyle='#192024';ctx.fillRect(0,0,768,532);ctx.strokeStyle='#8b999a';ctx.lineWidth=5;ctx.strokeRect(22,22,724,488);
  ctx.fillStyle='#dbd9c7';ctx.font='bold 45px Arial';ctx.fillText('OXFORD 80 PLUS',45,83);
  ctx.font='32px Arial';ctx.fillText('COLD REHEARSAL  /  03-07',45,136);ctx.fillStyle='#ecd3a0';ctx.font='bold 64px Arial';ctx.fillText(s.hold?'HELD':s.hoodMm===STROKE_MM?'OPEN':s.hoodMm===0?'CLOSED':'TRAVEL',45,230);
  ctx.fillStyle='#dbd9c7';ctx.font='36px Arial';ctx.fillText('HOOD   '+s.hoodMm+' / 270 mm*',45,303);ctx.fillText('SELECTOR   '+s.direction.toUpperCase(),45,365);
  ctx.fillStyle='#b1bbbd';ctx.font='25px Arial';ctx.fillText('NO RF  /  NO GAS  /  NO DEPOSITION',45,458);tex.needsUpdate=true
 }
 const platen=new T.Vector3(-.024,1.189,.096),nest=new T.Vector3(-.62,.928,.19);
 function update(s,holds={left:false,right:false}){
  const f=s.hoodMm/STROKE_MM;
  shell.position.copy(p(shell.name)).add(new T.Vector3(.245*f,.270*f,0)); // Original schematic cutaway path.
  const normal=new T.Vector3(0,1,0);
  for(const [key,side]of [['HoistLeft','left'],['HoistRight','right']]){const o=n(key),b=originals.get(key);o.position.copy(b.p).addScaledVector(normal.clone().applyQuaternion(b.q),holds[side]?-.002:0)}
  const sel=n('SelectorRelief');sel.quaternion.copy(originals.get(sel.name).q).multiply(new T.Quaternion().setFromAxisAngle(normal,s.direction==='down'?Math.PI/3:0));
  const active=['A','B'].find(k=>s.coupons[k].phase==='inspected');
  // Contact tip lower elevation equals actual authored electrode plane; stroke limited in reducer.
  const desired=active?nest.y+s.pair.coupons[active].bodyMm.height/1000+.000001:p(probe.name).y;
  probe.position.copy(p(probe.name));if(active)probe.position.y=desired;
  for(const k of ['A','B']){
   const q=s.coupons[k],c=s.pair.coupons[k],o=n('WitnessCoupon'+k),home=p(o.name);
   let position=home;
   if(['held','retrieved'].includes(q.phase))position=new T.Vector3(-.41,1.27,k==='A'?.39:.34);
   else if(q.phase==='platen')position=platen.clone().add(new T.Vector3(q.xUm/1e6,0,q.zUm/1e6));
   else if(['loaded','seated','inspected'].includes(q.phase))position=nest.clone().add(new T.Vector3(0,q.phase==='loaded'?.025:0,0));
   o.position.copy(position);
   const body=n('CouponBody'+k),electrode=n('Electrode'+k),bi=originals.get(body.name),ei=originals.get(electrode.name);
   body.scale.copy(bi.s).multiply(new T.Vector3(c.bodyMm.width/20,c.bodyMm.height,c.bodyMm.length/20));
   body.position.copy(bi.p);body.position.y=c.bodyMm.height/2000;
   electrode.scale.copy(ei.s).multiply(new T.Vector3(c.plateMm.width/2,1,c.plateMm.length/2));electrode.position.copy(ei.p);electrode.position.y=c.bodyMm.height/1000+.000001;
   for(const f of ['-1','1']){const fid=n('Fiducial'+k+f),b=originals.get(fid.name);fid.position.copy(b.p);fid.position.x*=c.bodyMm.width/20;fid.position.z*=c.bodyMm.length/20;fid.position.y=c.bodyMm.height/1000+.000005;fid.scale.copy(b.s).multiply(new T.Vector3(c.bodyMm.width/20,1,c.bodyMm.length/20))}
  }
  screenDraw(s);root.updateMatrixWorld(true);
 }
 function hit(ray){
  for(const x of ray.intersectObject(root,true)){
   let o=x.object;
   while(o&&o!==root){if(hitNames[o.name])return {action:hitNames[o.name],part:o.name};o=o.parent}
   // Opaque, unhandled geometry occludes controls.
   if(!x.object.material?.transparent)return null
  }
  return null
 }
 function inspection(){
  const coords=Object.fromEntries(['Inspection_cutaway_shell','WitnessCouponA','WitnessCouponB','ProbeCarriage','HoistLeft','HoistRight'].map(k=>[k,n(k).getWorldPosition(new T.Vector3()).toArray()]));return Object.freeze({sourceNodes:named.size,sourceTriangles:DONOR.triangles,coords})
 }
 return Object.freeze({root,update,hit,inspection})
}
