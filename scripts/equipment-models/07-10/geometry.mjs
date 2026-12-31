import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
import * as S from '../../../src/lib/equipment/07-10/point-ledger.mjs';
const need=(p,m)=>{if(!p)throw Error(m)},sha=b=>createHash('sha256').update(b).digest('hex');
const original=readFileSync('public/equipment/07-10/bd-facsaria-ii.glb'),gz=readFileSync('public/simulations/crystal-palace/working-models/07-10.glb.gz'),historical=gunzipSync(gz);
need(original.length===103416&&sha(original)==='602625c0aca389c5b3c2885f23b9b727ddca5123647f8e0b37341758511fc61c'&&gz.length===93626&&sha(gz)==='03baf425e1620ce381f630a43f1380dd64b3fc5d75e0cad4ba5cdb00c183965b'&&historical.length===902760&&sha(historical)==='7d61ad11cf23d879aedccfa8a370fc3493d03bba0a10e943e70ebb83d51107bc','exact original and historical GLB');
const parse=async b=>new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const a=await parse(original),h=await parse(historical);
const direct=a.scene;
// Independently resolve each exact raw source node association for the
// floating label's Box3 center, without reading runtime label positions.
const nodeLabels={direct:['stand','left_shell','right_shell','opaque_front','desk','drawing_display','select_AB','select_BC','select_CA'],history:['history-0','history-1','history-2','history-3','history-4','history-5',null,null,null,null,null,'history-11']};
const labelAnchors={};
for(const [kind,gltf]of [['direct',a],['history',h]]){gltf.scene.updateMatrixWorld(true);labelAnchors[kind]={};for(const [index,id]of nodeLabels[kind].entries()){if(!id)continue;const nodes=[];gltf.scene.traverse(o=>{if(gltf.parser.associations.get(o)?.nodes===index)nodes.push(o)});need(nodes.length===1,'exact independent original label raw node '+id);const box=new T.Box3().setFromObject(nodes[0]);need(!box.isEmpty(),'exact nonempty source floating-label node');labelAnchors[kind][id]=box.getCenter(new T.Vector3()).toArray()}}

const screen=new T.Mesh(new T.PlaneGeometry(.359,.200),new T.MeshBasicMaterial({toneMapped:false}));screen.name='Original detached abstract drawing overlay';screen.position.set(.615,1.109,.024);direct.add(screen);
const directOwners=new Map([[screen,'view']]);
for(const [index,action]of [[5,'view'],[6,'select:AB'],[7,'select:BC'],[8,'select:CA']]){let found=[];a.scene.traverse(o=>{if(a.parser.associations.get(o)?.nodes===index)found.push(o)});need(found.length===1,'exact direct independent raw node association');found[0].traverse(o=>{if(o.isMesh)directOwners.set(o,action)})}
const coords=[[0,0],[0,6],[1,2],[2,4],[2,8],[3,3],[3,8],[4,5],[4,8],[5,2],[5,5],[5,8],[6,3],[6,6],[6,6],[7,4],[7,9],[8,2],[8,5],[8,8],[9,6],[10,3],[10,10],[12,12]];
const regions={W:[0,6,2,8],E:[6,12,2,8],C:[3,9,3,9],N:[2,10,6,12],S:[2,10,0,6]};
const X=x=>-.30+x*.05,Z=y=>.20-y*.05,ids=coords.map((_,i)=>'P'+String(i+1).padStart(2,'0'));
const desk=new T.Scene(),owners=new Map();
function add(n,g,p,material,owner,rot=false){const m=new T.Mesh(g,material);m.name=n;m.position.set(...p);if(rot)m.rotation.x=-Math.PI/2;desk.add(m);if(owner)owners.set(m,owner);return m}
const mat=(hex,side=0)=>new T.MeshBasicMaterial({color:hex,side});
const palette={base:mat('#373631'),panel:mat('#ded0b5'),grid:mat('#968b77'),key:mat('#9c8060'),active:mat('#d6ad6a'),A:mat('#a97a39'),B:mat('#647c83'),Both:mat('#785b80'),Neither:mat('#9e9a91'),selected:mat('#f4e6be'),white:mat('#ffffff',T.DoubleSide)};
const box=(n,w,hh,d,x,y,z,m,owner=null)=>add(n,new T.BoxGeometry(w,hh,d),[x,y,z],m,owner);
const plane=(n,x,y,z,w,d,owner=null)=>add(n,new T.PlaneGeometry(w,d),[x,y,z],palette.white,owner,true);
box('Fictional point tray base',1.06,.035,.96,0,.018,0,palette.base);box('Unitless drawing field',.66,.012,.66,0,.042,-.1,palette.panel);
for(let i=0;i<=12;i++){box('Grid X '+i,.0015,.001,.60,X(i),.049,-.1,palette.grid);box('Grid Y '+i,.60,.001,.0015,0,.049,Z(i),palette.grid)}
plane('Tray identity',0,.039,-.455,.81,.038);plane('X axis',0,.051,.242,.36,.035);plane('Y axis',-.405,.039,-.10,.15,.04);plane('Current abstract record plaque',.427,.039,-.08,.18,.24);
const seen=new Map();
for(const [i,p]of coords.entries()){const k=p.join(','),layer=seen.get(k)||0;seen.set(k,layer+1);const id=ids[i];add('Point_'+id,new T.SphereGeometry(.012,16,10),[X(p[0]),.076+layer*.026,Z(p[1])],palette.Neither,['point',id]);let m=add('Selection ring '+id,new T.TorusGeometry(.017,.0025,8,32),[X(p[0]),.076+layer*.026,Z(p[1])],palette.selected,null,true);m.visible=false}
for(const [slot,y,color]of [['A',.056,palette.A],['B',.064,palette.B]])for(let i=0;i<4;i++)box('Gate '+slot+' edge '+i,.01,.007,.007,0,y,0,color);
for(const [i,key]of Object.keys(regions).entries()){const id='Gate_'+key,x=(i-2)*.166;box(id,.152,.022,.052,x,.053,.298,palette.key,['condition',key]);plane('Control '+id,x,.065,.298,.142,.044,['condition',key])}
for(const [i,id,owner]of [[0,'Focus_left',['focus','left']],[1,'Focus_right',['focus','right']],[2,'Swap_pair',['swap']],[3,'View_union',['view','union']],[4,'View_intersection',['view','intersection']],[5,'View_A-only',['view','A-only']],[6,'View_B-only',['view','B-only']]]){const x=(i-3)*.142;box(id,.13,.022,.062,x,.053,.391,palette.key,owner);plane('Control '+id,x,.065,.391,.120,.052,owner)}
function meshRows(scene,owners){scene.updateMatrixWorld(true);let out=[];scene.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;out.push({name:o.name,originalName:o.userData?.name??null,matrix:o.matrixWorld.elements.slice(),inverse:o.matrixWorld.clone().invert().elements.slice(),position:Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)]).flat(),itemSize:p.itemSize,index:o.geometry.index?Array.from(o.geometry.index.array):null,side:Array.isArray(o.material)?o.material.map(m=>m.side):o.material.side,material:Array.isArray(o.material)?o.material.map(m=>m.color?.getHexString()??null):o.material.color?.getHexString()??null,visible:o.visible,owner:owners.get(o)??null})});return out}
const expected={direct:meshRows(direct,directOwners),history:meshRows(h.scene,new Map()),desk:meshRows(desk,owners)};
need(expected.desk.length===112&&expected.desk.filter(x=>x.owner).length===48&&expected.direct.filter(x=>x.owner).length===9&&expected.history.every(x=>x.owner===null),'exact independent source mesh/action roster');
const fixtures=[];for(const left of S.gates)for(const right of S.gates)for(const focus of ['left','right'])for(const view of S.modes)for(const p of S.points){const v={...S.initial(),left:left.id,right:right.id,focus,view,selected:p.id};fixtures.push({raw:S.encode(v),sha256:sha(JSON.stringify(S.report(v)))})}
need(fixtures.length===4800,'all source matrix');
const matte=Object.fromEntries([['light','#e8dfce'],['dark','#302f2d']].map(([k,v])=>{const rgb=new T.Color(v).getRGB(new T.Color(),T.SRGBColorSpace);return[k,[Math.fround(rgb.r),Math.fround(rgb.g),Math.fround(rgb.b),1]]}));
const bounds={direct:new T.Box3().setFromObject(direct),history:new T.Box3().setFromObject(h.scene)};
console.log(JSON.stringify({geometry:expected,labelAnchors,fixtures,coords,regions,matte,bounds:Object.fromEntries(Object.entries(bounds).map(([k,v])=>[k,[v.min.toArray(),v.max.toArray()]])),source:{three:T.REVISION,modelBytes:original.length,modelSha:sha(original),historyBytes:gz.length,historySha:sha(gz),historyRawSha:sha(historical)}}));

