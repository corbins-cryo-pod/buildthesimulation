import {make as makeAtlas, records as atlas} from './atlas-2026.js';
import {make as makeA,records as seriesA} from './implant-a.js';
import {make as makeE,records as seriesE} from './implant-e.js';
import {make as makeB,records as seriesB} from './implant-b.js';
import {make as makeC, records as seriesC} from './implant-c.js';
import {make as makeSensory, records as sensory} from './sensory.js';
import {makeSymbolIndex} from './symbol-meshes.js';
import {makeSpecial} from './special-meshes.js';
import {special} from './special.js';
import {make as makeBisc} from './bisc.js';
import * as T from 'three';
import {createPrimaGeometry} from '../prima/geometry.mjs';

import {buildStudy} from './studies.js';

// Scaled geometry uses millimetres. Deliberately separate visual estimates
// (registered in records.js) from the source dimensions and field solver.
export function makeExtra(record) {
 if(record.study)return buildStudy(record.study);
 if(record.conceptual)return makeSymbolIndex(T,record);
 if(atlas[record.id])return makeAtlas(T,record);
 if(seriesA[record.id])return makeA(T,record);
 if(seriesE[record.id])return makeE(T,record);
 if(seriesB[record.id])return makeB(T,record);
 if(seriesC[record.id])return makeC(T,record);
 if(sensory[record.id])return makeSensory(T,record);
 if(special[record.id])return makeSpecial(T,record);
 if(record.kind==='bisc')return makeBisc(T);
 const root=new T.Group();
 const colors={substrate:0x796756,gold:0xd5a766,pale:0xe3d3bd,metal:0xc3bbaf,dark:0x535051,glass:0xc0ac96};
 const mats={};
 const mat=(key)=>mats[key]??=new T.MeshStandardMaterial({color:colors[key],roughness:key==='metal'?.38:.62,metalness:['metal','gold'].includes(key)?.38:.12,side:T.DoubleSide,transparent:key==='glass',opacity:key==='glass'?.30:1,depthWrite:key!=='glass'});
 function add(key,geo,material,x=0,y=0,z=0,quat=null) {const mesh=new T.Mesh(geo,mat(material));mesh.name=key;mesh.userData.registryPart=key;mesh.position.set(x,y,z);if(quat)mesh.quaternion.copy(quat);root.add(mesh);return mesh;}
 function box(k,x,y,z,w,h,d,m){return add(k,new T.BoxGeometry(w,h,d),m,x,y,z);}
 function disk(k,x,y,z,r,m){return add(k,new T.CircleGeometry(r,32),m,x,y,z);}
 function roundRect(w,h,r){const s=new T.Shape(), x=-w/2,y=-h/2; s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y); return s;}
 function slab(k,w,h,r,d,z,m,hole=null){const shape=roundRect(w,h,r);if(hole)shape.holes.push(new T.Path(hole.getPoints().reverse()));return add(k,new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:8}),m,0,0,z);}
 if(record.kind==='dust'){
   box('board',0,0,0,.8,3,.05,'substrate');box('piezo',0,-.52,.4,.75,.75,.75,'pale');box('fet',0,.55,.1,.45,.5,.15,'dark');
   for(const y of [-.9,.9])add('pads',new T.PlaneGeometry(.2,.2),'gold',0,y,-.02501).rotation.x=Math.PI;
 }else if(record.kind==='argus'){
   const p=.525;box('carrier',0,0,-.025,10*p,6*p,.05,'substrate');
   for(let i=0;i<60;i++)disk('contacts',(i%10-4.5)*p,(Math.floor(i/10)-2.5)*p,.00001,.1,'pale');
 }else if(record.kind==='prima'){
   const g=createPrimaGeometry();box('die',0,0,-.015,2,2,.03,'dark');
   for(const p of g.pixels)disk('pixels',p.xUm/1000,p.yUm/1000,.000015,g.activeRadiusUm/1000,'gold');
   // Width is from the explicitly illustrated local-return setting. Shared edges occur exactly once.
   const vertices=[];for(const e of g.meshEdges){const x=e.x1Um/1000,y=e.y1Um/1000,u=e.x2Um/1000,v=e.y2Um/1000,dx=u-x,dy=v-y,n=Math.hypot(dx,dy),a=-dy/n*g.returnWidthUm/2000,b=dx/n*g.returnWidthUm/2000,z=.00001;
     vertices.push(x+a,y+b,z,x-a,y-b,z,u-a,v-b,z,x+a,y+b,z,u-a,v-b,z,u+a,v+b,z);}
   const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geom.computeVertexNormals();add('returns',geom,'pale');
 }else if(record.kind==='microchannel'){
   box('base',0,0,-.02,.38,3,.04,'substrate');for(let i=0;i<4;i++)box('walls',(i-1.5)*.12,0,.05,.02,3,.1,'pale');
 }else if(record.kind==='dot'){
   slab('shell',9,9,1,10,-5,'glass',roundRect(8,8,.65));
   for(const z of [-5.5,5])slab('caps',9,9,1,.5,z,'pale');for(const z of [-5.5001,5.5001])disk('contacts',0,0,z,.75,'gold');
   for(const y of [-1.75,1.75])box('film',0,y,0,7.5,.26,3,'metal');box('magnet',0,0,1,3.5,1,2,'dark');
 }
 return root;
}
