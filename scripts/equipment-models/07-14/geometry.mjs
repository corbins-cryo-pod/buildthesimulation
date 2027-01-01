import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
import * as S from '../../../src/lib/equipment/07-14/archive-ledger.mjs';
const need=(p,m)=>{if(!p)throw Error(m)},sha=b=>createHash('sha256').update(b).digest('hex');
const original=readFileSync('public/equipment/07-14/tsx60086a-documentary.glb'),gz=readFileSync('public/simulations/crystal-palace/working-models/07-14.glb.gz'),historical=gunzipSync(gz);
need(original.length===48140&&sha(original)==='3a754049e2626c0988dd5311d7b12b099435def36e059f70d1c38ed3881876f3'&&gz.length===109503&&sha(gz)==='f805cf5f8cb4e57a634219c911a4471a1917e1f5fcb8943c225c5a20df46a93b'&&historical.length===834408,'exact original and installed historical GLB');
const parse=async b=>new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const a=await parse(original),h=await parse(historical);
const direct=a.scene;
const nodeLabels={direct:[2,4,6,16,24,29,34,36,37,42,44,45],history:[13,16,35,38,30,42,77,79]};
const labelAnchors={};
function node(gltf,index){const nodes=[];gltf.scene.traverse(o=>{if(gltf.parser.associations.get(o)?.nodes===index)nodes.push(o)});need(nodes.length===1,'exact independent raw source node '+index);return nodes[0]}
for(const [kind,gltf]of [['direct',a],['history',h]]){gltf.scene.updateMatrixWorld(true);labelAnchors[kind]={};for(const i of nodeLabels[kind]){const box=new T.Box3().setFromObject(node(gltf,i));need(!box.isEmpty(),'nonempty static source label');labelAnchors[kind][String(i)]=box.getCenter(new T.Vector3()).toArray()}}
const screen=new T.Mesh(new T.PlaneGeometry(.507,.338),new T.MeshBasicMaterial({toneMapped:false}));screen.name='Original detached abstract drawing overlay';node(a,43).add(screen);
const directOwners=new Map();for(const [i,action]of [[44,'cycle'],[45,'rotate']])node(a,i).traverse(o=>{if(o.isMesh)directOwners.set(o,action)});
const slots=Array.from({length:12},(_,i)=>'S'+String(i+1).padStart(2,'0')),items=Array.from({length:8},(_,i)=>'CARD-'+String(i+1).padStart(2,'0'));
const pos=i=>[(i%4-1.5)*.246,(Math.floor(i/4)-1)*.238-.075];
const desk=new T.Scene(),owners=new Map();
function add(n,g,p,material,owner,rot=false){const m=new T.Mesh(g,material);m.name=n;m.position.set(...p);if(rot)m.rotation.x=-Math.PI/2;desk.add(m);if(owner)owners.set(m,owner);return m}
const mat=(hex,side=0)=>new T.MeshBasicMaterial({color:hex,side});
const palette={base:mat('#373631'),panel:mat('#ded0b5'),grid:mat('#968b77'),key:mat('#9c8060'),active:mat('#d6ad6a'),selected:mat('#f4e6be'),white:mat('#ffffff',T.DoubleSide)};
const box=(n,w,hh,d,x,y,z,m,owner=null)=>add(n,new T.BoxGeometry(w,hh,d),[x,y,z],m,owner);
const plane=(n,x,y,z,w,d,owner=null)=>add(n,new T.PlaneGeometry(w,d),[x,y,z],palette.white,owner,true);
box('Fictional dry archive base',1.06,.035,.96,0,.018,0,palette.base);
plane('Tray identity',0,.039,-.449,.92,.056);
for(const [i,id]of slots.entries()){
 const [x,z]=pos(i),owner=['slot',id];
 box('Slot_'+id,.224,.018,.209,x,.046,z,palette.panel,owner);
 for(const [n,w,d,u,v]of [['Front rail',.224,.012,x,z+.098],['Back rail',.224,.012,x,z-.098],['Left rail',.012,.185,x-.106,z],['Right rail',.012,.185,x+.106,z]])box(n+' '+id,w,.025,d,u,.062,v,palette.grid,owner);
 plane('Slot identifier '+id,x,.058,z+.069,.105,.034,owner);
}
for(const id of items){box('Item_'+id,.172,.028,.104,0,.075,0,palette.key,['item',id]);plane('Card identifier '+id,0,.090,0,.162,.091,['item',id])}
box('Move_card',.47,.030,.085,0,.053,.392,palette.key,['move']);plane('Move key',0,.069,.392,.45,.070,['move']);
function meshRows(scene,owners){scene.updateMatrixWorld(true);let out=[];scene.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;out.push({name:o.name,originalName:o.userData?.name??null,matrix:o.matrixWorld.elements.slice(),inverse:o.matrixWorld.clone().invert().elements.slice(),position:Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)]).flat(),itemSize:p.itemSize,index:o.geometry.index?Array.from(o.geometry.index.array):null,side:Array.isArray(o.material)?o.material.map(m=>m.side):o.material.side,material:Array.isArray(o.material)?o.material.map(m=>m.color?.getHexString()??null):o.material.color?.getHexString()??null,visible:o.visible,owner:owners.get(o)??null})});return out}
const expected={direct:meshRows(direct,directOwners),history:meshRows(h.scene,new Map()),desk:meshRows(desk,owners)};
need(expected.desk.length===92&&expected.desk.filter(x=>x.owner).length===90&&expected.direct.length===42&&expected.direct.filter(x=>x.owner).length===2&&expected.history.length===80&&expected.history.every(x=>x.owner===null),'exact independently reconstructed mesh/action roster');
const fixtures=[];for(const item of items)for(const slot of slots){const v={...S.initial(),selected:item,destination:slot};const report=S.report(v),raw=S.encode(v);let moved=null;try{moved=S.encode(S.transition(v,'move'))}catch{}fixtures.push({raw,reportDigest:sha(JSON.stringify(report)),moved})}
need(fixtures.length===96,'all initial state choices');const matte=Object.fromEntries([['light','#e8dfce'],['dark','#302f2d']].map(([k,v])=>{const rgb=new T.Color(v).getRGB(new T.Color(),T.SRGBColorSpace);return[k,[Math.fround(rgb.r),Math.fround(rgb.g),Math.fround(rgb.b),1]]}));
const bounds={direct:new T.Box3().setFromObject(direct),history:new T.Box3().setFromObject(h.scene)};
console.log(JSON.stringify({geometry:expected,labelAnchors,fixtures,slots,items,matte,bounds:Object.fromEntries(Object.entries(bounds).map(([k,v])=>[k,[v.min.toArray(),v.max.toArray()]])),source:{three:T.REVISION,modelBytes:original.length,modelSha:sha(original),historyBytes:gz.length,historySha:sha(gz),historyRawSha:sha(historical)}}));
