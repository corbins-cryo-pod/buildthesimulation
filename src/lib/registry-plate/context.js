// Optional 3D *relationship diagrams*. All backdrop dimensions are illustrative;
// they never enter the scale-aware source geometry or electrical computations.
import {records as seriesA,makeTissue as tissueA} from './implant-a.js';
import * as T from 'three';
const cortexFilm=new Set(['BTSD-ACAD-0008','BTSD-ACAD-0090','BTSD-ACAD-0099','BTSD-ACAD-0048','BTSD-ACAD-0047','BTSD-ACAD-0042','BTSD-ACAD-0050','BTSD-ACAD-0051','BTSD-ACAD-0044','BTSD-ACAD-0003']);
export function makeContext(record,box,parts){
 if(seriesA[record.id])return tissueA(T,record,box,parts);
 const type=record.kind;
 const isCuff=['nerve-cuff','flat-cuff','inspire','altius'].includes(type),isFilm=cortexFilm.has(record.id)||['neurocam','orion','mnis'].includes(type),retina=['prima','argus'].includes(type),vessel=type==='stentrode';
 const penetrate=type==='utah'||type==='planar-probe'||type==='npx-assembly'||type==='ultra';
 if(!isCuff&&!isFilm&&!retina&&!vessel&&!penetrate&&type!=='dot')return null;
 const g=new T.Group(), geometries=[],materials=[], c=box.getCenter(new T.Vector3()),s=box.getSize(new T.Vector3());
 const add=(geo,b,p,x,y,z)=>{const mat=new T.MeshBasicMaterial({color:b,transparent:true,opacity:p,depthWrite:false,side:T.DoubleSide});
  const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.renderOrder=1;g.add(mesh);geometries.push(geo);materials.push(mat);return mesh;};
 const slab=(x,y,z,w,h,d,color,alpha)=>add(new T.BoxGeometry(w,h,d),color,alpha,x,y,z);
 let note='',point;
 if(isCuff||vessel){
  let z=c.z,len=s.z*1.24;let rx=s.x*.36,ry=s.y*.36;
  if(type==='stentrode'){const b=parts.find(p=>p.id==='scaffold').bounds;
   const center=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3());z=center.z;len=size.z*1.25;rx=size.x*.56;ry=size.y*.56;}
  // A partial wall leaves the bore and electrical surface visible.
  const geo=new T.CylinderGeometry(1,1,len,72,1,true,0,Math.PI*1.38);
  const tissue=add(geo,0xc89d78,.22,c.x,c.y,z);tissue.rotation.x=Math.PI/2;tissue.scale.set(rx,1,ry);
  if(isCuff){
   const [a,b]=[rx*.27,ry*.24];for(const [ox,oy] of [[-.31,-.22],[.28,-.05],[-.07,.35]]){const f=add(new T.CylinderGeometry(1,1,len,18,1,true),0xe6bf93,.16,c.x+rx*ox,c.y+ry*oy,z);f.rotation.x=Math.PI/2;f.scale.set(a,1,b);}
  }
  point=new T.Vector3(c.x+rx,c.y,z+len/2);
  note=vessel?'*Partial vessel wall outside the stent; illustrated diameter and apposition are not patient measurements.*':'*Schematic nerve and fascicles inside the cuff. Lumen fit, fascicle count, diameter and deformation are illustrative.*';
 } else if(retina||isFilm||type==='dot'){
  const span=Math.max(s.x,s.y),x=c.x+span*.38,w=span*.60,y=c.y, h=span*1.12, d=span*.045;
  const dir=type==='dot'?-1:1; const start=dir===1?box.max.z:box.min.z;
  for(let i=0;i<3;i++)slab(x,y,start+dir*d*(i+.55),w,h,d*.93,[0xc79977,0xe2bd98,0xa57f69][i],[.17,.15,.12][i]);
  point=new T.Vector3(x+w/2,y,start+dir*2*d);
  note=retina?(type==='prima'?'*Subretinal relationship: the active face points toward the remaining inner retina. Layers are a cutaway orientation diagram; thickness, spacing and cell positions are not measured.*':'*Epiretinal relationship: contacts face the inner retinal surface from the vitreous side. These strata illustrate that tissue-facing side only; this is not OCT registration or a model of the retinal gap.*'):(type==='dot'?'*Schematic epidural relationship: dura and underlying cortex are beneath the tissue-facing cap. Thickness and placement are illustrative.*':'*Surface-interface relationship: the tissue-facing side meets a cutaway sheet of cortex. Layer spacing, curvature and array-to-tissue gap are not measured.*');
 } else{
  const part=parts.find(p=>p.id==='shank')||parts.find(p=>p.id==='shanks')||parts.find(p=>p.id==='body');
  const b=part?.bounds||box,sp=b.getSize(new T.Vector3()),cc=b.getCenter(new T.Vector3());
  const ax=type==='npx-assembly'?'y':'z',depth=sp[ax],width=Math.max(sp.x*1.5,depth*.22);
  if(type==='ultra'){for(let j=0;j<3;j++)slab(cc.x+width*.46,cc.y,b.min.z+depth*(.12+j*.13),width,width*.56,depth*.12,[0xceaa87,0xe8c8a0,0xb19276][j],.18);}
  else if(ax==='y'){for(let j=0;j<3;j++)slab(cc.x+width*.46,b.min.y+depth*(.12+j*.13),cc.z,width,depth*.12,width*.42,[0xceaa87,0xe8c8a0,0xb19276][j],.18);}
  else {for(let j=0;j<3;j++)slab(cc.x+width*.46,cc.y,cc.z+depth*(.12+j*.13),width,width*.56,depth*.12,[0xceaa87,0xe8c8a0,0xb19276][j],.18);}
  point=cc.clone();point.x+=width*.70;
  note=record.id==='BTSD-0005'?'*Illustrative neural tissue section crossed by the slanted shanks. Not a mapped fascicle arrangement, layer count or implantation depth.*':'*Illustrative neural tissue section crossed by the distal shanks. Bands locate the tissue interface, not histological layers, an insertion trajectory or a measured depth.*';
 }
 return {object:g,point,note,dispose(){geometries.forEach(x=>x.dispose());materials.forEach(x=>x.dispose());}};
}
