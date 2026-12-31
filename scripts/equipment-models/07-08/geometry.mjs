import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as ledger from '../../../src/lib/equipment/07-08/ledger.mjs';
import * as shape from '../../../public/equipment/07-08/shapes.mjs';
import {parts} from '../../../src/lib/equipment/07-08/documentary.mjs';
const need=(q,m)=>{if(!q)throw Error(m)},sha=b=>createHash('sha256').update(b).digest('hex');
const b=readFileSync('public/equipment/07-08/octo-documentary.glb');
need(b.length===36728&&sha(b)==='f8b04b844dc333dd214b829d130eeb381f0961256ca1871ad06a5aa37cdd95ad','exact original direct model');
const m=(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
const picture=new T.Mesh(new T.PlaneGeometry(.196,.139),new T.MeshBasicMaterial({toneMapped:false}));m.getObjectByName('Shape_texture_datum').add(picture);
function meshRows(scene){scene.updateMatrixWorld(true);const out=[];scene.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position;out.push({name:o.name,matrix:o.matrixWorld.elements.slice(),inverse:o.matrixWorld.clone().invert().elements.slice(),position:Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)]).flat(),itemSize:p.itemSize,index:g.index?Array.from(g.index.array):null,side:Array.isArray(o.material)?o.material.map(m=>m.side):o.material.side,material:Array.isArray(o.material)?o.material.map(m=>m.color?.getHexString()??null):o.material.color?.getHexString()??null})});return out}
const desk=new T.Scene(),box=(name,w,h,d,x,y,z)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial());m.name=name;m.position.set(x,y,z);desk.add(m)},plaque=(name,x,y,z,w,d)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({side:T.DoubleSide}));m.name=name;m.position.set(x,y,z);m.rotation.x=-Math.PI/2;desk.add(m)};
box('Record desk slab',.98,.035,.70,0,.018,0);
for(const x of [-.43,.43])for(const z of [-.29,.29])box('Inert desk support',.06,.035,.06,x,.0175,z);
plaque('Record desk identity',0,.038,-.30,.76,.046);
for(let i=0;i<8;i++){const g='ABCDEFGH'[i],x=(i%4-1.5)*.222,z=i<4?-.09:.105;box('Ledger_group_'+g,.196,.022,.154,x,.049,z);plaque('Label '+g,x,.061,z-.053,.166,.038);for(let j=0;j<4;j++)box('Record '+g+'-'+(j+1),.034,.028,.045,x+(j-1.5)*.042,.075,z+.028)}
for(const [i,id]of ['complete','gaps','none'].entries()){const x=(i-1)*.30;box('Ledger_fixture_'+id,.27,.024,.074,x,.049,-.217);plaque('Fixture '+id,x,.062,-.217,.252,.057)}
for(const [i,id]of ['all','reported','bounds'].entries()){const x=(i-1)*.30,name=id==='all'?'Ledger_group_all':'Ledger_view_'+id;box(name,.27,.024,.072,x,.049,.266);plaque('View '+id,x,.062,.266,.251,.056)}
const expected={documentary:meshRows(m),desk:meshRows(desk)};
function owner(kind,name){if(kind==='documentary')return shape.targets[name]??null;if(ledger.targets[name])return ledger.targets[name];let a=/^(?:Label |Record )([A-H])(?:-[1-4])?$/.exec(name);if(a)return ['group',a[1]];a=/^Fixture (complete|gaps|none)$/.exec(name);if(a)return ['fixture',a[1]];a=/^View (all|reported|bounds)$/.exec(name);if(a)return a[1]==='all'?['group','all']:['view',a[1]];return null}
for(const kind of Object.keys(expected))for(const q of expected[kind])q.owner=owner(kind,q.name);
need(expected.desk.length===66&&expected.desk.filter(x=>x.owner).length===60,'independent desk mesh roster');
const fixtures=[];for(const f of ['complete','gaps','none'])for(const group of ['all',...'ABCDEFGH'])for(const view of ['reported','bounds']){const s={...ledger.initial(),revision:11,fixture:f,group,view},raw=ledger.encode(s);need(JSON.stringify(ledger.decode(raw))===raw,'exact canonical fixture');fixtures.push({raw,report:ledger.report(s)})}
const shapeRows=['octagon','square','disk'].flatMap(sh=>[true,false].map(overlay=>shape.exportComparison({...shape.compare(sh),overlay})));
const matte=Object.fromEntries([['light','#e8dfce'],['dark','#302f2d']].map(([k,v])=>{const rgb=new T.Color(v).getRGB(new T.Color(),T.SRGBColorSpace);return [k,[Math.fround(rgb.r),Math.fround(rgb.g),Math.fround(rgb.b),1]]}));
console.log(JSON.stringify({geometry:expected,fixtures,shapes:shapeRows,parts,matte,source:{modelBytes:b.length,modelSha:sha(b),three:T.REVISION}},null,0));
