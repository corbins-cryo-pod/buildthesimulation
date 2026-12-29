// Optional study: directly print the laboratory inventory tag on the
// two original planar front-right base-lip triangles. No protrusion,
// duplicate face, altered source normals/indices or fake OEM badge.
import {faceLabel} from './label-texture.mjs';
const SOURCE_NAME='Enclosure • Muted porcelain enamel',START=208,INDEX=Object.freeze([439,449,742,439,742,734]);
const ACTIVE=new WeakSet();
const close=(v,t)=>Math.abs(v-t)<1e-6;
export const TAG_RECT=Object.freeze({face:[.144,.027,.267,.066,.35],print:[.149,.031,.261,.061]});
const wanted=[.144,.027,.267,.066];
const originalCorners=[[.144,.027,.35],[.267,.027,.35],[.267,.066,.35],[.144,.027,.35],[.267,.066,.35],[.144,.066,.35]];
function ratioRGB(T,desired,base){
 const c=new T.Color().setRGB(desired[0]/255,desired[1]/255,desired[2]/255,T.SRGBColorSpace);
 const r=new T.Color(Math.min(1,c.r/base.r),Math.min(1,c.g/base.g),Math.min(1,c.b/base.b)).convertLinearToSRGB();
 return [...r.toArray().map(x=>Math.max(0,Math.min(255,Math.round(x*255)))),255];
}
function texture(T,base){
 const W=1024,H=324,rgba=new Uint8Array(W*H*4).fill(255);
 const [x0,y0,x1,y1]=TAG_RECT.print,[a,b,c,d]=TAG_RECT.face;
 const left=Math.round(W*(x0-a)/(c-a)),right=Math.round(W*(x1-a)/(c-a)),bottom=Math.round(H*(y0-b)/(d-b)),top=Math.round(H*(y1-b)/(d-b)),w=right-left,h=top-bottom;
 const tan=ratioRGB(T,[211,194,162],base),ink=ratioRGB(T,[31,30,27],base);
 const lower=Math.round(h*.45),upper=h-lower;
 const l=faceLabel(T,['K&S 4523D'],{width:w,height:lower,base:tan,ink,maxTextWidth:.90,maxTextHeight:.72});
 const u=faceLabel(T,['08-02'],{width:w,height:upper,base:tan,ink,maxTextWidth:.86,maxTextHeight:.80});
 for(const [label,y,rows] of [[l,bottom,lower],[u,bottom+lower,upper]]){
  for(let j=0;j<rows;j++)rgba.set(label.texture.image.data.subarray(j*w*4,(j+1)*w*4),((y+j)*W+left)*4);
  label.dispose();
 }
 // Thin inventory print border, integrated into the same material.
 for(let y=bottom;y<top;y++)for(let x=left;x<right;x++)
  if(x<left+5||x>=right-5||y<bottom+5||y>=top-5)rgba.set(ink,(y*W+x)*4);
 const t=new T.DataTexture(rgba,W,H,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;return t;
}
export function instrumentIdentity(T,enclosure){
 if(ACTIVE.has(enclosure))throw Error('This enclosure already has an inventory tag print.');
 const matches=[];enclosure.traverse(o=>{if(o.userData?.name===SOURCE_NAME||o.name===SOURCE_NAME)matches.push(o);});
 if(matches.length!==1)throw Error('Missing unique original porcelain enclosure mesh.');
 const mesh=matches[0],oldGeometry=mesh.geometry,oldMaterial=mesh.material;
 if(!mesh.isMesh||mesh.parent!==enclosure||!oldGeometry.index||oldGeometry.index.count!==7344||oldGeometry.groups.length!==0||
  Array.isArray(oldMaterial)||oldMaterial.map||!oldMaterial.color)throw Error('Unexpected source enclosure face ownership.');
 if(INDEX.some((v,i)=>oldGeometry.index.array[START*3+i]!==v))throw Error('Original front-lip triangle signature differs.');
 mesh.updateMatrix();
 const p=oldGeometry.attributes.position;
 for(const [j,k] of INDEX.entries()){
  const q=new T.Vector3().fromBufferAttribute(p,k).applyMatrix4(mesh.matrix);
  if(!q.toArray().every((v,i)=>close(v,originalCorners[j][i])))throw Error('Original metric tag mounting face differs.');
 }
 let geometry=null,material=null,map=null,dead=false;
 function dispose(){if(dead)return;dead=true;mesh.geometry=oldGeometry;mesh.material=oldMaterial;geometry?.dispose();material?.dispose();map?.dispose();ACTIVE.delete(enclosure);}
 try{
  geometry=oldGeometry.clone();const uv=new Float32Array(p.count*2);
  // Only the verified planar source triangles use the printed material.
  // Other source triangles keep their exact original material (no map).
  for(const k of INDEX){const q=new T.Vector3().fromBufferAttribute(p,k).applyMatrix4(mesh.matrix);uv[k*2]=(q.x-wanted[0])/(wanted[2]-wanted[0]);uv[k*2+1]=(q.y-wanted[1])/(wanted[3]-wanted[1]);}
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2));geometry.clearGroups();
  geometry.addGroup(0,START*3,0);geometry.addGroup(START*3,6,1);geometry.addGroup((START+2)*3,geometry.index.count-(START+2)*3,0);
  map=texture(T,oldMaterial.color);material=oldMaterial.clone();material.map=map;mesh.geometry=geometry;mesh.material=[oldMaterial,material];ACTIVE.add(enclosure);
 }catch(e){dispose();throw e;}
 return {mesh,enclosure,texture:map,rect:TAG_RECT,geometry,material,oldGeometry,oldMaterial,dispose};
}
