import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as ledger from '../../../src/lib/equipment/07-09/ledger.mjs';
import * as drawing from '../../../public/equipment/07-09/solver.mjs';
import {parts,poses,sourceNodeNames,resolveSourceNodes,fitFov} from '../../../src/lib/equipment/07-09/documentary.mjs';
import {deskViews,deskFov} from '../../../src/lib/equipment/07-09/ledger-rig.mjs';
const need=(p,m)=>{if(!p)throw Error(m)},sha=b=>createHash('sha256').update(b).digest('hex');
const b=readFileSync('public/equipment/07-09/lonza-core-x.glb');need(b.length===204544&&sha(b)==='f899607de22fe86eb9b73c21ec4e3f457c25a2f1c87061541d68e99b41a078c5','exact original direct model');
const a=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');const m=a.scene,get=resolveSourceNodes(a);
const panel=get('detached_outline_panel'),picture=new T.Mesh(new T.PlaneGeometry(.191,.1273),new T.MeshBasicMaterial({toneMapped:false}));picture.position.z=.008;panel.add(picture);
function meshRows(scene){scene.updateMatrixWorld(true);const out=[];scene.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position;out.push({name:o.name,originalName:o.userData?.name??null,matrix:o.matrixWorld.elements.slice(),inverse:o.matrixWorld.clone().invert().elements.slice(),position:Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)]).flat(),itemSize:p.itemSize,index:g.index?Array.from(g.index.array):null,side:Array.isArray(o.material)?o.material.map(m=>m.side):o.material.side,material:Array.isArray(o.material)?o.material.map(m=>m.color?.getHexString()??null):o.material.color?.getHexString()??null})});return out}
const desk=new T.Scene(),box=(n,w,h,d,x,y,z)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial());m.name=n;m.position.set(x,y,z);desk.add(m)},plaque=(n,x,y,z,w,d)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({side:T.DoubleSide}));m.name=n;m.position.set(x,y,z);m.rotation.x=-Math.PI/2;desk.add(m)};
box('Fictional record tray slab',.98,.035,.70,0,.018,0);
for(const x of [-.43,.43])for(const z of [-.29,.29])box('Inert tray support',.06,.035,.06,x,.0175,z);
plaque('Tray identity',0,.038,-.30,.76,.046);
for(let i=0;i<6;i++){const id='C0'+(i+1),x=(i%3-1)*.277,z=i<3?-.12:.115;box('Record_'+id,.238,.022,.174,x,.049,z);plaque('ID '+id,x,.061,z-.051,.217,.036);plaque('Observation '+id,x,.061,z-.008,.217,.037);box('Nominal record marker '+id,.085,.017,.038,x,.07,z+.036);box('Left selector '+id,.041,.019,.038,x-.081,.07,z+.036);box('Right selector '+id,.041,.019,.038,x+.081,.07,z+.036)}
for(const [i,id]of ['Focus_left','Focus_right','Swap_pair','View_labels','View_provenance'].entries()){const x=(i-2)*.174;box(id,.16,.024,.074,x,.049,.276);plaque('Control '+id,x,.062,.276,.150,.057)}
const expected={documentary:meshRows(m),desk:meshRows(desk)};
function owner(kind,q){const n=q.name;if(kind==='documentary')return q.originalName==='detached_outline_panel'||n===''&&q.originalName===null?'next':null;const key=n.replace(/^Control /,'');if(Object.hasOwn(ledger.targets,key))return ledger.targets[key];const a=/^(?:ID |Observation |Nominal record marker |Left selector |Right selector )(C0[1-6])$/.exec(n);return a?['condition',a[1]]:null}
for(const kind of Object.keys(expected))for(const q of expected[kind])q.owner=owner(kind,q);
need(expected.desk.length===52&&expected.desk.filter(x=>x.owner).length===46&&expected.documentary.length===18&&expected.documentary.filter(x=>x.owner).length===2,'exact independent geometry and owned meshes');
const fixtures=[];for(const left of ledger.conditions)for(const right of ledger.conditions)if(left!==right)for(const focus of ['left','right'])for(const view of ['labels','provenance']){const s={...ledger.initial(),revision:11,left,right,focus,view},raw=ledger.encode(s);need(JSON.stringify(ledger.decode(raw))===raw,'exact canonical fixture');fixtures.push({raw,report:ledger.report(s)})}
const f=drawing.validate(JSON.parse(readFileSync('public/equipment/07-09/drawing-archive.json','utf8')));const drawings=[drawing.info(f,{view:0}),drawing.info(f,{view:1})];
const bound=(n)=>new T.Box3().setFromObject(get(n)),bounds={bts_bench_anchor:bound('bts_bench_anchor'),stack:bound('lonza_core_closed_module').union(bound('lonza_x_closed_module')),detached_outline_exhibit:bound('detached_outline_exhibit')};
const matte=Object.fromEntries([['light','#e8dfce'],['dark','#302f2d']].map(([k,v])=>{const rgb=new T.Color(v).getRGB(new T.Color(),T.SRGBColorSpace);return [k,[Math.fround(rgb.r),Math.fround(rgb.g),Math.fround(rgb.b),1]]}));
const frames=[];for(const width of [225,242,242.4,242.8,312,327,600])for(const height of [300,320,400]){for(const [id,pose]of Object.entries(poses))frames.push({kind:'documentary',id,width,height,fov:fitFov(pose,bounds[pose[2]],width/height)});for(const id of Object.keys(deskViews))frames.push({kind:'desk',id,width,height,fov:deskFov(id,width/height)})}
console.log(JSON.stringify({geometry:expected,fixtures,drawings,parts,poses,deskViews,frames,bounds:Object.fromEntries(Object.entries(bounds).map(([k,v])=>[k,[v.min.toArray(),v.max.toArray()]])),matte,source:{modelBytes:b.length,modelSha:sha(b),sourceNodeNames,three:T.REVISION}},null,0));
