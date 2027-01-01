import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
import * as S from '../../../src/lib/equipment/08-06/tension-ledger.mjs';
import {chartGeometry} from '../../../src/lib/equipment/08-06/tension-charts.mjs';
const need=(p,m)=>{if(!p)throw Error(m)},sha=b=>createHash('sha256').update(b).digest('hex');
const original=readFileSync('public/equipment/08-06/dage-4000.glb'),gz=readFileSync('public/simulations/crystal-palace/working-models/08-06.glb.gz'),historical=gunzipSync(gz);
need(original.length===41868&&sha(original)==='7882fdb4adf044d6726c329ce631fc5a75a9409e23ab4820938303f7304dd88e'&&gz.length===124026&&sha(gz)==='093f72bda4c708dd6a6bca867cdab7728cc6ce1137c3b21a64033869f257288a'&&historical.length===1404432&&sha(historical)==='ea1fab5c4f78e0b0d981a0c2713b0cc7e75f6758b5b8f005294d26b26291230b','exact immutable source donors');
function glb(b){return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))}
const jd=glb(original),jh=glb(historical);
need(!jd.images?.length&&!jh.images?.length,'no embedded source images');
const parse=async b=>new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const a=await parse(original),h=await parse(historical);
const nodeLabels={direct:[1,17,39,40,42,14,50,51,56,58,59,70,81,92,94,96,98,35,36,37],history:[166,179,0,160,155,5,11,8,9,46,13,14,43,30,24,26,28,67,69,125,133,132]};
const records={},ownerMaps={};
for(const [kind,gltf,raw,expected]of [['direct',a,jd,[105,15,98,19232]],['history',h,jh,[185,185,185,20661]]]){
 gltf.scene.updateMatrixWorld(true);const nodes=new Map();
 gltf.scene.traverse(o=>{const n=gltf.parser.associations.get(o)?.nodes;if(n!==undefined){need(!nodes.has(n),'unique original node association');nodes.set(n,o)}});
 const inst=raw.nodes.filter(n=>n.mesh!==undefined).flatMap(n=>raw.meshes[n.mesh].primitives),triangles=inst.reduce((c,p)=>c+raw.accessors[p.indices??p.attributes.POSITION].count/3,0);
 need(nodes.size===expected[0]&&raw.nodes.length===expected[0]&&raw.meshes.length===expected[1]&&inst.length===expected[2]&&triangles===expected[3]&&Array.from({length:nodes.size},(_,i)=>nodes.has(i)).every(Boolean),'exact original node/mesh-instance/triangle roster');
 ownerMaps[kind]=new Map();records[kind]=nodes;
 for(const i of nodeLabels[kind]){const n=nodes.get(i);need(n&&!new T.Box3().setFromObject(n).isEmpty(),'nonempty named source node '+i);n.traverse(o=>{if(o.isMesh){need(!ownerMaps[kind].has(o),'unique source owner');ownerMaps[kind].set(o,String(i))}})}
 need(new Set(ownerMaps[kind].values()).size===nodeLabels[kind].length,'complete source owner roster');
}
function meshRows(scene,owners,prefix=[]){
 scene.updateMatrixWorld(true);const out=[];
 function walk(o,path,parentVisible){const effective=parentVisible&&o.visible;if(o.isMesh){const p=o.geometry.attributes.position;out.push({path,name:o.name,originalName:o.userData?.name??null,matrix:o.matrixWorld.elements.slice(),inverse:o.matrixWorld.clone().invert().elements.slice(),uv:o.geometry.attributes.uv?Array.from({length:o.geometry.attributes.uv.count},(_,i)=>[o.geometry.attributes.uv.getX(i),o.geometry.attributes.uv.getY(i)]).flat():null,position:Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)]).flat(),positionFloat32LE:p.array instanceof Float32Array?Buffer.from(p.array.buffer,p.array.byteOffset,p.array.byteLength).toString('base64'):null,itemSize:p.itemSize,index:o.geometry.index?Array.from(o.geometry.index.array):null,side:Array.isArray(o.material)?o.material.map(m=>m.side):o.material.side,material:Array.isArray(o.material)?o.material.map(m=>m.color?.getHexString()??null):o.material.color?.getHexString()??null,visible:o.visible,ancestorVisible:parentVisible,owner:owners.get(o)??null})}o.children.forEach((c,i)=>walk(c,path.concat(i),effective))}
 walk(scene,prefix,true);return out
}
function anchors(kind){const result={};for(const id of nodeLabels[kind])result[String(id)]=new T.Box3().setFromObject(records[kind].get(id)).getCenter(new T.Vector3()).toArray();return result}
function pose(stage,hook,seated){const n=records.direct;need(n.get(55).name==='Stage_X'&&n.get(93).name==='Hook_pose'&&n.get(57).name==='Specimen','exact source preview node identity');n.get(55).position.x={B1:.015,B2:0,B3:-.015}[stage];n.get(93).position.y=hook?-.024:0;n.get(57).visible=seated;for(const i of [62,73,84])n.get(i).visible=true;for(const i of [68,69,79,80,90,91])n.get(i).visible=false;a.scene.updateMatrixWorld(true)}
const directVariants={},directPreviewAnchors={};
for(const stage of ['B1','B2','B3'])for(const [hook,seated]of [[false,false],[false,true],[true,true]]){const k=[stage,Number(hook),Number(seated)].join(':');pose(stage,hook,seated);directVariants[k]=meshRows(a.scene,ownerMaps.direct,[0,0]);directPreviewAnchors[k]=anchors('direct')}
pose('B2',false,true);
const historyRows=meshRows(h.scene,ownerMaps.history,[0,0]),labelAnchors={direct:directPreviewAnchors['B2:0:1'],history:anchors('history')};
const desk=new T.Scene(),owners=new Map(),texts={},keys=new Map();
const mat=(hex,side=0)=>new T.MeshBasicMaterial({color:hex,side});
const P={base:mat('#373631'),panel:mat('#ded0b5'),grid:mat('#968b77'),key:mat('#9c8060'),active:mat('#d6ad6a'),anchor:mat('#9c8060'),node:mat('#647c83'),taut:mat('#a97a39'),slack:mat('#92938d'),reference:mat('#647c83'),axis:mat('#4c473e'),white:mat('#ffffff',T.DoubleSide)};
function add(n,g,p,m,owner=null,rot=false){const x=new T.Mesh(g,m);x.name=n;x.position.set(...p);if(rot)x.rotation.x=-Math.PI/2;desk.add(x);if(owner)owners.set(x,owner);return x}
const box=(n,w,h,d,x,y,z,m,o=null)=>add(n,new T.BoxGeometry(w,h,d),[x,y,z],m,o);
function plane(n,text,x,y,z,w,d,o=null){texts[n]={text,size:[Math.round(w*2048),Math.round(d*2048)],face:[w,d]};return add(n,new T.PlaneGeometry(w,d),[x,y,z],P.white,o,true)}
const point=p=>[p[0]*.065,.078,.06-p[1]*.065];
const disc=(n,r,height,p,m)=>add(n,new T.CylinderGeometry(r,r,height,32),p,m);
const ring=(n,r,t,m)=>add(n,new T.TorusGeometry(r,t,12,40),[0,0,0],m,null,true);
const cylinder=(n,r,m)=>add(n,new T.CylinderGeometry(r,r,1,12),[0,0,0],m);
box('Fictional two-leg tension base',1.24,.035,1.10,0,.018,-.03,P.base);
plane('Board identity','FICTIONAL TWO-LEG NETWORK',0,.037,-.535,1.10,.068);
box('Detached dimensionless coupon plane',.90,.014,.63,0,.051,-.135,P.panel);
plane('Reference legend','REFERENCE RING',-.25,.060,-.400,.29,.054);
plane('Leg legend','ACTIVE / SLACK LEGS',.25,.060,-.400,.29,.054);
plane('Pull axis legend','PULL',-.535,.044,-.16,.15,.054);
plane('Lateral axis legend','LATERAL',.535,.044,-.16,.15,.054);
const anchorsXY=[[-4,0],[4,0]],labels=['A','B'];
anchorsXY.forEach((p,i)=>{const [x,y,z]=point(p);disc('Fixed anchor '+labels[i],.026,.018,[x,y-.003,z],P.anchor);plane('Anchor plaque '+labels[i],'ANCHOR '+labels[i],x,.070,z+.079,.19,.052)});
const node=disc('Moving fictional node',.023,.021,[0,.078,0],P.node),nodeRing=ring('Current moving node ring',.028,.003,P.node),nodeText=plane('Current node plaque','NODE',0,.093,0,.14,.055),referenceRing=ring('Reference node ring',.041,.003,P.reference);
const legs=labels.map(id=>cylinder('Current leg '+id,.005,P.taut)),ghost=labels.map(id=>Array.from({length:6},(_,i)=>cylinder('Reference dashed leg '+id+' '+i,.0025,P.reference)));
box('Lateral coordinate guide',.70,.003,.006,0,.061,.171,P.axis);
box('Pull coordinate guide',.006,.003,.42,-.405,.061,-.08,P.axis);
const rows=[['Mode pull','PULL',['mode','pull']],['Mode lateral','LATERAL',['mode','lateral']],['Key step-minus','STEP -',['step-minus']],['Key step-plus','STEP +',['step-plus']],['Offset -2','LEFT',['offset',-2]],['Offset 0','CENTER',['offset',0]],['Offset 2','RIGHT',['offset',2]],['Key reset','RESET',['reset']]];
for(let i=0;i<rows.length;i++){const [name,label,o]=rows[i],x=-.42+(i%4)*.28,z=i<4?.43:.30;keys.set(name,box(name,.238,.022,.081,x,.047,z,P.key,o));plane('Control '+name,label,x,.060,z,.228,.071,o)}
const modes=['pull','lateral'],offsets=[-2,0,2],steps=[0,1,2,3,4];
function independent(mode,offset,step){const displacement=step/2,reference=[offset,3],node=[offset+(mode==='lateral'?displacement:0),3+(mode==='pull'?displacement:0)],axis=mode==='pull'?[0,1]:[1,0];const legs=anchorsXY.map((anchor,i)=>{const dx=node[0]-anchor[0],dy=node[1]-anchor[1],rest=Math.sqrt((reference[0]-anchor[0])**2+(reference[1]-anchor[1])**2),length=Math.sqrt(dx*dx+dy*dy),extension=Math.max(0,length-rest);return {id:labels[i],anchor,rest,length,extension,slack:length<rest,energy:extension*extension/2,reaction:[-extension*dx/length,-extension*dy/length]}});const reaction=[legs[0].reaction[0]+legs[1].reaction[0],legs[0].reaction[1]+legs[1].reaction[1]];return {reference,node,axis,displacement,legs,reaction,axisResistance:-(reaction[0]*axis[0]+reaction[1]*axis[1]),energy:legs[0].energy+legs[1].energy}}
function numeric(a,b){if(typeof a==='number')return typeof b==='number'&&Math.abs(a-b)<1e-12;if(Array.isArray(a))return Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>numeric(x,b[i]));if(a&&typeof a==='object')return b&&Object.keys(a).every(k=>numeric(a[k],b[k]));return a===b}
const up=new T.Vector3(0,1,0);
function segment(m,A,B,height=0){const a=new T.Vector3(...A),b=new T.Vector3(...B);a.y+=height;b.y+=height;const d=b.clone().sub(a);m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(up,d.clone().normalize());m.scale.y=d.length()}
function setFixture(s){const r=independent(s.mode,s.offset,s.step),p=point(r.node),ref=point(r.reference);node.position.set(...p);nodeRing.position.set(p[0],p[1]+.013,p[2]);nodeText.position.set(p[0]+(s.mode==='lateral'||p[0]>=0?.118:-.118),.093,p[2]-.015);referenceRing.position.set(ref[0],ref[1]-.013,ref[2]);for(const [i,leg]of r.legs.entries()){const a=point(leg.anchor);segment(legs[i],a,p);legs[i].material=leg.extension===0?P.slack:P.taut;for(let k=0;k<6;k++){const lerp=t=>a.map((v,j)=>v+(ref[j]-v)*t);segment(ghost[i][k],lerp(k/6),lerp((k+.56)/6),-.012)}}for(const [name,m]of keys){const limited=name==='Key step-minus'&&s.step===0||name==='Key step-plus'&&s.step===4,selected=name==='Mode '+s.mode||name==='Offset '+s.offset;m.material=selected?P.active:limited?P.grid:P.key}desk.updateMatrixWorld(true);return r}
const initial=S.initial();setFixture(initial);
const expected={direct:directVariants['B2:0:1'],history:historyRows,desk:meshRows(desk,owners)};
need(expected.direct.length===98&&expected.history.length===185&&expected.desk.length===47&&expected.desk.filter(x=>x.owner).length===16&&Object.keys(texts).length===16&&keys.size===8,'exact independent source geometry/action/texture roster');
const dynamic=[node,nodeRing,nodeText,referenceRing,...legs,...ghost.flat(),...keys.values()],layouts={},fixtures=[];
for(const mode of modes)for(const offset of offsets)for(const step of steps){const v={...initial,mode,offset,step},r=setFixture(v),res=S.solve(v),reportJSON=JSON.stringify(S.report(v));need(numeric(r,res),'independent fictional spring state');for(const [i,c]of steps.entries()){const q=independent(mode,offset,c);need(numeric({step:c,displacement:q.displacement,energy:q.energy,axisResistance:q.axisResistance},res.curve[i]),'independent curve sample')}layouts[[mode,offset,step].join(':')]=Object.fromEntries(dynamic.map(m=>[m.name,{matrix:m.matrixWorld.elements.slice(),inverse:m.matrixWorld.clone().invert().elements.slice(),material:m.material.color.getHexString()}]));fixtures.push({raw:S.encode(v),reportDigest:sha(reportJSON),reportJSON,chart:chartGeometry(v,res)})}
need(fixtures.length===30&&Object.keys(layouts).length===30&&Object.keys(directVariants).length===9,'exact finite fixture roster');
const matte=Object.fromEntries([['light','#e8dfce'],['dark','#302f2d']].map(([k,v])=>{const rgb=new T.Color(v).getRGB(new T.Color(),T.SRGBColorSpace);return[k,[Math.fround(rgb.r),Math.fround(rgb.g),Math.fround(rgb.b),1]]}));
const bounds={direct:new T.Box3().setFromObject(a.scene),history:new T.Box3().setFromObject(h.scene)};
console.log(JSON.stringify({geometry:expected,directVariants,directPreviewAnchors,labelAnchors,fixtures,layouts,texts,matte,bounds:Object.fromEntries(Object.entries(bounds).map(([k,v])=>[k,[v.min.toArray(),v.max.toArray()]])),source:{three:T.REVISION,modelBytes:original.length,modelSha:sha(original),historyBytes:gz.length,historySha:sha(gz),historyRawSha:sha(historical),embedded:[]}}));
