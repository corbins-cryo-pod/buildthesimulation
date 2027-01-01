import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
import * as S from '../../../src/lib/equipment/07-15/tracer.mjs';
const need=(p,m)=>{if(!p)throw Error(m)},sha=b=>createHash('sha256').update(b).digest('hex');
const original=readFileSync('public/equipment/07-15/synthecon-rccs4d.glb'),gz=readFileSync('public/simulations/crystal-palace/working-models/07-15.glb.gz'),historical=gunzipSync(gz);
need(original.length===49656&&sha(original)==='988dd1bf4eac0d08d4b35e8390b4ff1f08c5c5979458ba14a4c99c92cd0986ee'&&gz.length===45390&&sha(gz)==='36917455f58c8496f3093feaeac798530373778c912cdf605cacb5857fbd685e'&&historical.length===312072,'exact original and installed historical GLB');
const parse=async b=>new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const a=await parse(original),h=await parse(historical);
const direct=a.scene;
const nodeLabels={direct:[0,1,2,3,4,5,6,7,8],history:[9,10,2,0,5]};
const labelAnchors={};
function node(gltf,index){const nodes=[];gltf.scene.traverse(o=>{if(gltf.parser.associations.get(o)?.nodes===index)nodes.push(o)});need(nodes.length===1,'exact independent raw source node '+index);return nodes[0]}
for(const [kind,gltf]of [['direct',a],['history',h]]){gltf.scene.updateMatrixWorld(true);labelAnchors[kind]={};for(const i of nodeLabels[kind]){const box=new T.Box3().setFromObject(node(gltf,i));need(!box.isEmpty(),'nonempty static source label');labelAnchors[kind][String(i)]=box.getCenter(new T.Vector3()).toArray()}}
const screen=new T.Mesh(new T.PlaneGeometry(.320,.197),new T.MeshBasicMaterial({toneMapped:false}));screen.name='Original detached abstract outline overlay';screen.position.set(0,.001,0);node(a,5).add(screen);
const directOwners=new Map();for(const [i,action]of [[5,'view'],[6,'select:rectangle'],[7,'select:notched'],[8,'select:flat']])node(a,i).traverse(o=>{if(o.isMesh)directOwners.set(o,action)});
directOwners.set(screen,'view');
const sectors=Array.from({length:8},(_,i)=>'S'+(i+1)),rules=['carry','share'];
const desk=new T.Scene(),owners=new Map();
const mat=(c,side=0)=>new T.MeshBasicMaterial({color:c,side});
const palette={base:mat('#373631'),panel:mat('#ded0b5'),grid:mat('#968b77'),key:mat('#9c8060'),active:mat('#d6ad6a'),B:mat('#647c83'),selected:mat('#f4e6be'),white:mat('#ffffff',T.DoubleSide)};
function add(n,g,p,m,owner,rot=false){const v=new T.Mesh(g,m);v.name=n;v.position.set(...p);if(rot)v.rotation.x=-Math.PI/2;desk.add(v);if(owner)owners.set(v,owner);return v}
const box=(n,w,h,d,x,y,z,m,owner=null)=>add(n,new T.BoxGeometry(w,h,d),[x,y,z],m,owner);
const plane=(n,x,y,z,w,d,owner=null)=>add(n,new T.PlaneGeometry(w,d),[x,y,z],palette.white,owner,true);
box('Fictional closed ring base',1.06,.035,1.06,0,.018,0,palette.base);
plane('Tray identity',0,.039,-.493,.92,.056);
for(const [i,id]of sectors.entries()){
 const angle=i*Math.PI/4,x=.31*Math.sin(angle),z=.31*Math.cos(angle),owner=['seed',id];
 const c=box('Sector_'+id,.18,.024,.145,x,.048,z,palette.panel,owner);c.rotation.y=angle;
 const a=box('Active fraction '+id,.060,.012,.064,x-.049*Math.cos(angle),.067,z+.049*Math.sin(angle),palette.active,owner);
 const b=box('Comparison fraction '+id,.060,.012,.064,x+.049*Math.cos(angle),.067,z-.049*Math.sin(angle),palette.B,owner);a.rotation.y=b.rotation.y=angle;
 const p=plane('Sector identifier '+id,.44*Math.sin(angle),.041,.44*Math.cos(angle),.095,.040,owner);p.rotation.z=-angle;
}
add('Closed abstract adjacency ring',new T.TorusGeometry(.31,.012,10,72),[0,.046,0],palette.grid,null,true);
for(const [i,id]of rules.entries()){const x=(i-.5)*.22,owner=['rule',id];box('Rule_'+id,.204,.025,.077,x,.052,-.044,palette.key,owner);plane('Rule label '+id,x,.066,-.044,.19,.065,owner)}
box('Advance_step',.44,.025,.077,0,.052,.065,palette.key,['step']);
plane('Advance step key',0,.066,.065,.42,.065,['step']);plane('Active legend',0,.040,.493,.92,.056);
function meshRows(scene,owners){scene.updateMatrixWorld(true);let out=[];scene.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;out.push({name:o.name,originalName:o.userData?.name??null,matrix:o.matrixWorld.elements.slice(),inverse:o.matrixWorld.clone().invert().elements.slice(),position:Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)]).flat(),itemSize:p.itemSize,index:o.geometry.index?Array.from(o.geometry.index.array):null,side:Array.isArray(o.material)?o.material.map(m=>m.side):o.material.side,material:Array.isArray(o.material)?o.material.map(m=>m.color?.getHexString()??null):o.material.color?.getHexString()??null,visible:o.visible,owner:owners.get(o)??null})});return out}
const expected={direct:meshRows(direct,directOwners),history:meshRows(h.scene,new Map()),desk:meshRows(desk,owners)};
need(expected.desk.length===42&&expected.desk.filter(x=>x.owner).length===38&&expected.direct.length===25&&expected.direct.filter(x=>x.owner).length===9&&expected.history.length===12&&expected.history.every(x=>x.owner===null),'exact independent mesh/owner roster');
const fixtures=[];for(const seed of sectors)for(const rule of rules)for(let step=0;step<=12;step++){const v={...S.initial(),seed,rule,step},report=S.report(v);fixtures.push({raw:S.encode(v),report,reportText:JSON.stringify(report,null,2)+'\n'})}
need(fixtures.length===208,'all finite source states');const matte=Object.fromEntries([['light','#e8dfce'],['dark','#302f2d']].map(([k,v])=>{const rgb=new T.Color(v).getRGB(new T.Color(),T.SRGBColorSpace);return[k,[Math.fround(rgb.r),Math.fround(rgb.g),Math.fround(rgb.b),1]]}));
const bounds={direct:new T.Box3().setFromObject(direct),history:new T.Box3().setFromObject(h.scene)};
console.log(JSON.stringify({geometry:expected,labelAnchors,fixtures,sectors,rules,matte,bounds:Object.fromEntries(Object.entries(bounds).map(([k,v])=>[k,[v.min.toArray(),v.max.toArray()]])),source:{three:T.REVISION,modelBytes:original.length,modelSha:sha(original),historyBytes:gz.length,historySha:sha(gz),historyRawSha:sha(historical)}}));
