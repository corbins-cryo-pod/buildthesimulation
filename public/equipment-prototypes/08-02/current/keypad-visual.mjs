// Current-source keypad legibility pass. Exact named cap triangles stay
// in their original authored rectangular shape and position, only material
// appearance/printed ink is corrected. OEM Fig4-33 is generic series;
// exact KTH 4523D photo DSCN0782 shows THREE circular lower columns with
// no STEP. Rounded/diamond shape refinement is a separate D geometry revision.
import {faceLabel} from './label-texture.mjs';
const ACTIVE=new WeakSet();
const specifications={
 ADD:['ADD'],ADDVALUE:['+'],DOWN:['↓'],ENTER:['ENTER'],ESC:['ESC','DEL'],LEFT:['←'],LOAD:['LOAD'],
 LOOP_MINUS:['-'],LOOP_PLUS:['+'],MANUAL:['MANUAL'],RIGHT:['→'],SAVE:['SAVE'],SEARCH_MINUS:['-'],SEARCH_PLUS:['+'],SUBVALUE:['-'],
 TAIL_MINUS:['-'],TAIL_PLUS:['+'],UP:['↑']
};
const raw=o=>o.userData?.name??o.name;
function get(root,name){const matches=[];root.traverse(o=>{if(raw(o)===name)matches.push(o);});if(matches.length!==1)throw Error('Missing or ambiguous original keypad part: '+name);return matches[0];}
function uvGeometry(T,mesh){
 const g=mesh.geometry.clone(),p=g.attributes.position,b=new T.Box3().setFromBufferAttribute(p),uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){uv[i*2]=(p.getX(i)-b.min.x)/(b.max.x-b.min.x);uv[i*2+1]=(b.max.z-p.getZ(i))/(b.max.z-b.min.z);}
 g.setAttribute('uv',new T.BufferAttribute(uv,2));return g;
}
export function keypadVisual(T,parent){
 if(ACTIVE.has(parent))throw Error('This original keypad already has a live visual binding.');
 const groupInk=get(parent,'Keypad • Warm white buttons'),groupMaterial=groupInk.material,items=[];let ownInk=null,dead=false;
 function dispose(){if(dead)return;dead=true;for(const a of items){a.cap.geometry=a.oldGeometry;a.cap.material=a.oldMaterial;a.ink.visible=a.oldVisible;a.geometry.dispose();a.material.dispose();a.label.dispose();}groupInk.material=groupMaterial;ownInk?.dispose();ACTIVE.delete(parent);}
 try{
  for(const [name,text] of Object.entries(specifications)){
   const group=get(parent,'Key_'+name),cap=get(group,name+' keycap'),ink=get(group,name+' ink');
   const oldGeometry=cap.geometry,oldMaterial=cap.material,oldVisible=ink.visible;
   // KTH hardware photograph gives light cyan/cream tactile controls;
   // preserve shape and use a contrast-corrected authored plastic finish.
   const direction=['LEFT','RIGHT','UP','DOWN','ADDVALUE','SUBVALUE'].includes(name),lower=name.includes('_PLUS')||name.includes('_MINUS');
   const base=lower?[168,208,213,255]:direction?[198,218,211,255]:[219,220,204,255];
   const label=faceLabel(T,text,{width:160,height:104,base,ink:[22,29,27,255],maxTextWidth:.83,maxTextHeight:text.length>1?.70:.65});
   const geometry=uvGeometry(T,cap),material=new T.MeshStandardMaterial({map:label.texture,color:0xffffff,metalness:0,roughness:.82});
   items.push({group,cap,ink,oldGeometry,oldMaterial,oldVisible,geometry,material,label});cap.geometry=geometry;cap.material=material;ink.visible=false;
  }
  // Keep original printed SEARCH/LOOP/TAIL source triangle geometry,
  // simply use readable non-specular cream ink rather than washed-out white.
  ownInk=new T.MeshBasicMaterial({color:0xeae7d6,toneMapped:false});groupInk.material=ownInk;ACTIVE.add(parent);
 }catch(e){dispose();throw e;}
 return {items,dispose};
}
