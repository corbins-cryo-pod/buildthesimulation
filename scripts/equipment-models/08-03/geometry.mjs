import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
import * as S from '../../../src/lib/equipment/08-03/loop-ledger.mjs';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:32,height:32,close(){}});globalThis.ProgressEvent=class ProgressEvent extends Event{constructor(t,v){super(t);Object.assign(this,v)}};
const need=(p,m)=>{if(!p)throw Error(m)},sha=b=>createHash('sha256').update(b).digest('hex');
const original=readFileSync('public/equipment/08-03/bondtec-5630i.glb'),gz=readFileSync('public/simulations/crystal-palace/working-models/08-03.glb.gz'),historical=gunzipSync(gz);
need(original.length===828544&&sha(original)==='d524630c2c673d894964df67ec5d07e54d77be4998fe8580eee4cade5b4e45fe'&&gz.length===142517&&sha(gz)==='886bc7d2c8aa39e6a546ca31a051396ad3c65c8c7bcb2509adb9e30c2822e7ee'&&historical.length===1629684&&sha(historical)==='2ec2b1b613e727c3131361ee91d96a7a574e7bdcd62d9630e23d22ebdf4c162d','exact original source donors');
const jsonLength=historical.readUInt32LE(12),j=JSON.parse(historical.subarray(20,20+jsonLength)),bin=20+jsonLength+8;
need(j.images.length===1&&j.images[0].bufferView===744&&j.images[0].mimeType==='image/png','exact single source image buffer view');
const bv=j.bufferViews[744],image=historical.subarray(bin+(bv.byteOffset??0),bin+(bv.byteOffset??0)+bv.byteLength);
need(image.length===23140&&sha(image)==='6d6e7f9ba8d836434cc50fdb30952aae536f32b11f39d50076296b63cbf1d7f0','original embedded image bytes');
const parse=async b=>new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');const a=await parse(original),h=await parse(historical);
const nodeLabels={direct:[67,72,70,75,77,80,111,90,63,113,60,56,94],history:[1,84,67,73,77,69,4,48,94,159,182,123]},labelAnchors={},ownerMaps={};
for(const [kind,gltf]of [['direct',a],['history',h]]){
 gltf.scene.updateMatrixWorld(true);labelAnchors[kind]={};ownerMaps[kind]=new Map();
 for(const i of nodeLabels[kind]){
  const nodes=[];gltf.scene.traverse(o=>{if(gltf.parser.associations.get(o)?.nodes===i)nodes.push(o)});need(nodes.length===1,'exact node index '+i);
  const box=new T.Box3().setFromObject(nodes[0]);need(!box.isEmpty(),'nonempty source node');labelAnchors[kind][String(i)]=box.getCenter(new T.Vector3()).toArray();
  nodes[0].traverse(o=>{if(o.isMesh){need(!ownerMaps[kind].has(o),'unique source labels');ownerMaps[kind].set(o,String(i))}})
 }
}
const pairs=['W1','W2'],rises=[120,240,250,500],alignments=['registered','shift-right','quarter-turn'];
const pads=[['D1',-3500,-2200,0],['P1',3500,-2200,0],['D2',-3500,2200,0],['P2',3500,2200,0]];
const desk=new T.Scene(),owners=new Map(),texts={},wireMeshes=new Map(),markers=new Map(),keys=new Map();
const mat=(hex,side=0)=>new T.MeshBasicMaterial({color:hex,side});
const P={base:mat('#373631'),panel:mat('#ded0b5'),grid:mat('#968b77'),key:mat('#9c8060'),active:mat('#d6ad6a'),A:mat('#a97a39'),B:mat('#647c83'),Both:mat('#a05d39'),white:mat('#ffffff',T.DoubleSide)};
function add(n,g,p,m,owner=null,rot=false){const x=new T.Mesh(g,m);x.name=n;x.position.set(...p);if(rot)x.rotation.x=-Math.PI/2;desk.add(x);if(owner)owners.set(x,owner);return x}
const box=(n,w,hh,d,x,y,z,m,o=null)=>add(n,new T.BoxGeometry(w,hh,d),[x,y,z],m,o);
function plane(n,text,x,y,z,w,d,o=null){texts[n]={text,size:[Math.round(w*2048),Math.round(d*2048)],face:[w,d]};return add(n,new T.PlaneGeometry(w,d),[x,y,z],P.white,o,true)}
box('Fictional loop review base',1.24,.035,1.06,0,.018,0,P.base);
plane('Board identity','FICTIONAL LOOP REVIEW / Z ×4',0,.039,-.5,1.10,.054);
box('Detached coupon surface',.96,.012,.74,0,.039,-.10,P.panel);
const pos=([x,y,z])=>[x*.000075,.045+z*.0003,-y*.000075-.10];
const [fx,fy,fz]=pos([-600,1600,0]),[gx,gy,gz2]=pos([650,2800,220]);
box('FRAME_TAB nominal fixture',gx-fx,gy-fy,fz-gz2,(fx+gx)/2,(fy+gy)/2,(fz+gz2)/2,P.grid);
plane('Fixture label','FRAME TAB',.42,.05,-.285,.18,.044);
for(const id of pairs){
 const list=[];for(let i=0;i<64;i++)list.push(add(id+' plan segment '+i,new T.CylinderGeometry(.0033,.0033,1,8),[0,0,0],P.A,['wire',id]));wireMeshes.set(id,list)
}
for(const [i,[id]]of pads.entries()){
 const owner=['wire',pairs[Math.floor(i/2)]],m=box('Coupon pad '+id,.035,.012,.035,0,.051,0,P.key,owner),p=plane('Coupon pad label '+id,id,0,.057,0,.051,.034,owner);markers.set(id,{m,p})
}
function key(n,text,x,z,w=.19,d=.060,owner){const m=box(n,w,.026,d,x,.050,z,P.key,owner);plane('Control '+n,text,x,.064,z,w-.008,d-.006,owner);keys.set(n,m)}
pairs.forEach((id,i)=>key('Wire_'+id,id,-.48+i*.18,.277,.16,.06,['wire',id]));
rises.forEach((v,i)=>key('Rise_'+v,String(v),-.45+i*.3,.463,.24,.06,['rise',v]));
alignments.forEach((v,i)=>key('Align_'+v,['ORIGIN','SHIFT','QUARTER'][i],-.34+i*.34,.377,.29,.06,['alignment',v]));
key('Seat_coupon','SEAT / REMOVE',-.03,.277,.28,.070,['seat']);key('Confirm_alignment','CONFIRM',.33,.277,.26,.070,['align']);
const transform=(p,k)=>k==='registered'?p:k==='shift-right'?[p[0]+400,p[1],p[2]]:[-p[1],p[0],p[2]];
const up=new T.Vector3(0,1,0);
function setFixture(rise,alignment){
 const ps=pads.map(([id,...p])=>({id,position:transform(p,alignment)}));
 for(const p of ps){const [x,y,z]=pos(p.position),m=markers.get(p.id);m.m.position.set(x,y+.006,z);m.p.position.set(x,y+.013,z)}
 for(const [i,id]of pairs.entries()){
  const A=ps[2*i].position,B=ps[2*i+1].position,point=t=>pos(A.map((x,j)=>(1-t)*x+t*B[j]+(j===2?4*rise*t*(1-t):0))),list=wireMeshes.get(id);
  for(let k=0;k<64;k++){const a=new T.Vector3(...point(k/64)),b=new T.Vector3(...point((k+1)/64)),d=b.clone().sub(a),m=list[k];m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(up,d.clone().normalize());m.scale.y=d.length()}
 }
 desk.updateMatrixWorld(true);
}
function meshRows(scene,owners){scene.updateMatrixWorld(true);let out=[];scene.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;out.push({name:o.name,originalName:o.userData?.name??null,matrix:o.matrixWorld.elements.slice(),inverse:o.matrixWorld.clone().invert().elements.slice(),uv:o.geometry.attributes.uv?Array.from({length:o.geometry.attributes.uv.count},(_,i)=>[o.geometry.attributes.uv.getX(i),o.geometry.attributes.uv.getY(i)]).flat():null,position:Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)]).flat(),itemSize:p.itemSize,index:o.geometry.index?Array.from(o.geometry.index.array):null,side:Array.isArray(o.material)?o.material.map(m=>m.side):o.material.side,material:Array.isArray(o.material)?o.material.map(m=>m.color?.getHexString()??null):o.material.color?.getHexString()??null,visible:o.visible,owner:owners.get(o)??null})});return out}
setFixture(120,'registered');const expected={direct:meshRows(a.scene,ownerMaps.direct),history:meshRows(h.scene,ownerMaps.history),desk:meshRows(desk,owners)};
need(expected.desk.length===163&&expected.desk.filter(x=>x.owner).length===158&&expected.direct.length===111&&expected.direct.filter(x=>x.owner).length===13&&expected.history.length===239&&expected.history.filter(x=>x.owner).length===12&&Object.keys(texts).length===17,'exact independent source mesh/action/texture roster');
const layouts={};for(const rise of rises)for(const alignment of alignments){setFixture(rise,alignment);layouts[rise+':'+alignment]=Object.fromEntries([...wireMeshes.values()].flat().concat([...markers.values()].flatMap(v=>[v.m,v.p])).map(m=>[m.name,{matrix:m.matrixWorld.elements.slice(),inverse:m.matrixWorld.clone().invert().elements.slice()}]))}
const fixtures=[];for(const rise of rises)for(const alignment of alignments)for(const selected of pairs)for(const [seated,applied]of [[true,true],[true,false],[false,false]]){
 const v={...S.initial(),rise,alignment,selected,seated,applied};const reportJSON=JSON.stringify(S.report(v));fixtures.push({raw:S.encode(v),reportDigest:sha(reportJSON),reportJSON})
}
need(fixtures.length===72,'all fictional record configurations');const matte=Object.fromEntries([['light','#e8dfce'],['dark','#302f2d']].map(([k,v])=>{const rgb=new T.Color(v).getRGB(new T.Color(),T.SRGBColorSpace);return[k,[Math.fround(rgb.r),Math.fround(rgb.g),Math.fround(rgb.b),1]]}));
const bounds={direct:new T.Box3().setFromObject(a.scene),history:new T.Box3().setFromObject(h.scene)};
console.log(JSON.stringify({geometry:expected,labelAnchors,fixtures,layouts,texts,matte,bounds:Object.fromEntries(Object.entries(bounds).map(([k,v])=>[k,[v.min.toArray(),v.max.toArray()]])),source:{three:T.REVISION,modelBytes:original.length,modelSha:sha(original),historyBytes:gz.length,historySha:sha(gz),historyRawSha:sha(historical),embedded:{bytes:image.length,sha256:sha(image),mime:'image/png',base64:image.toString('base64')}}}));
