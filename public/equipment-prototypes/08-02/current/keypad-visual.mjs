// Exact original cap ownership remains available for historical material-only
// inspection. The maintained D keypad optionally applies source-informed
// traced rounded/sector shapes and true three-column SEARCH/LOOP/TAIL layout;
// KTH 4523D DSCN0782, not the generic AD-series STEP illustration. Geometry
// dimensions are explicit virtual inference and donor restoration stays exact.
import {faceLabel} from './label-texture.mjs';
import {KEYPAD_SHAPE} from './keypad-shape-data.mjs';
const ACTIVE=new WeakSet();
const specifications={
 ADD:['ADD'],ADDVALUE:['+'],DOWN:['↓'],ENTER:['ENTER'],ESC:['ESC','DEL'],LEFT:['←'],LOAD:['LOAD'],
 LOOP_MINUS:['-'],LOOP_PLUS:['+'],MANUAL:['MANUAL'],RIGHT:['→'],SAVE:['SAVE'],SEARCH_MINUS:['-'],SEARCH_PLUS:['+'],SUBVALUE:['-'],
 TAIL_MINUS:['-'],TAIL_PLUS:['+'],UP:['↑']
};
const raw=o=>o.userData?.name??o.name;
function get(root,name){const matches=[];root.traverse(o=>{if(raw(o)===name)matches.push(o);});if(matches.length!==1)throw Error('Missing or ambiguous original keypad part: '+name);return matches[0];}
function uvMap(T,g){
 const p=g.attributes.position,b=new T.Box3().setFromBufferAttribute(p),uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){uv[i*2]=(p.getX(i)-b.min.x)/(b.max.x-b.min.x);uv[i*2+1]=(b.max.z-p.getZ(i))/(b.max.z-b.min.z);}
 g.setAttribute('uv',new T.BufferAttribute(uv,2));return g;
}
function sourceCapGeometry(T,name){
 const spec=KEYPAD_SHAPE.caps[name];
 if(!spec)throw Error('No photo-derived contour for '+name);
 const outline=spec.outlineMm.map(([x,z])=>new T.Vector2(x*.001,-z*.001));
 const bevel=.001*KEYPAD_SHAPE.virtualBevelMm,depth=.001*KEYPAD_SHAPE.virtualCapThicknessMm-2*bevel;
 const geometry=new T.ExtrudeGeometry(new T.Shape(outline),{depth,steps:1,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:1});
 // The donor keypad is mounted on the x/z plane with +Y outward.
 geometry.rotateX(-Math.PI/2);geometry.translate(0,-depth/2,0);
 return uvMap(T,geometry);
}
const PANEL_BASE=[54,58,56,255];
function membranePrint(T,mesh){
 // Replace only color UVs of the original membrane surface. No separate
 // physical decal meshes and no source photograph pixels are embedded.
 const geometry=uvMap(T,mesh.geometry.clone()),width=768,height=892,data=new Uint8Array(width*height*4);
 for(let i=0;i<data.length;i+=4)data.set(PANEL_BASE,i);
 for(const name of ['SEARCH','LOOP','TAIL']){
  const a=KEYPAD_SHAPE.caps[name+'_PLUS'],b=KEYPAD_SHAPE.caps[name+'_MINUS'];
  const cx=(a.centerMm[0]+b.centerMm[0])/2,cz=(a.centerMm[1]+b.centerMm[1])/2;
  const w=Math.round(width*24/118),h=Math.round(height*5/137),left=Math.round(width*(cx/118+.5)-w/2),bottom=Math.round(height*(.5-cz/137)-h/2);
  const label=faceLabel(T,[name],{width:w,height:h,base:PANEL_BASE,ink:[238,237,222,255],maxTextWidth:.91,maxTextHeight:.77});
  for(let y=0;y<h;y++){const offset=4*((bottom+y)*width+left);data.set(label.texture.image.data.subarray(4*y*w,4*(y+1)*w),offset);}
  label.dispose();
 }
 const texture=new T.DataTexture(data,width,height,T.RGBAFormat);
 texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=true;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.needsUpdate=true;
 const material=new T.MeshStandardMaterial({map:texture,color:0xffffff,metalness:0,roughness:.89});
 return {geometry,material,texture,dispose(){geometry.dispose();material.dispose();texture.dispose();}};
}
const triangle={UP:'▲',DOWN:'▼',LEFT:'◀',RIGHT:'▶'};
export function keypadVisual(T,parent,{photoShape=false}={}){
 if(ACTIVE.has(parent))throw Error('This original keypad already has a live visual binding.');
 const groupInk=get(parent,'Keypad • Warm white buttons'),groupMaterial=groupInk.material,oldInkVisible=groupInk.visible,items=[];
 const membrane=photoShape?get(parent,'Membrane keypad charcoal'):null,oldMembrane=membrane?{geometry:membrane.geometry,material:membrane.material}:null;
 let ownInk=null,ownMembrane=null,dead=false;
 function dispose(){if(dead)return;dead=true;for(const a of items){a.cap.geometry=a.oldGeometry;a.cap.material=a.oldMaterial;a.ink.visible=a.oldVisible;a.group.position.copy(a.oldPosition);a.geometry.dispose();a.material.dispose();a.label.dispose();}groupInk.material=groupMaterial;groupInk.visible=oldInkVisible;ownInk?.dispose();if(membrane&&oldMembrane){membrane.geometry=oldMembrane.geometry;membrane.material=oldMembrane.material;ownMembrane?.dispose();}ACTIVE.delete(parent);}
 try{
  for(const [name,text] of Object.entries(specifications)){
   const group=get(parent,'Key_'+name),cap=get(group,name+' keycap'),ink=get(group,name+' ink');
   const oldGeometry=cap.geometry,oldMaterial=cap.material,oldVisible=ink.visible,oldPosition=group.position.clone();
   // KTH hardware photograph gives light cyan/cream tactile controls;
   // preserve shape and use a contrast-corrected authored plastic finish.
   const direction=['LEFT','RIGHT','UP','DOWN','ADDVALUE','SUBVALUE'].includes(name),lower=name.includes('_PLUS')||name.includes('_MINUS');
   const base=photoShape?(lower||['ADDVALUE','SUBVALUE'].includes(name)?[140,207,228,255]:[208,239,237,255]):lower?[168,208,213,255]:direction?[198,218,211,255]:[219,220,204,255];
   const words=photoShape&&triangle[name]?[triangle[name]]:text;
   const label=faceLabel(T,words,{width:160,height:104,base,ink:[22,29,27,255],indicator:photoShape&&name==='MANUAL',indicatorPosition:[.82,.72],maxTextWidth:photoShape&&triangle[name] ? .45 : .83,maxTextHeight:photoShape&&triangle[name] ? .37 : text.length>1?.70:.65});
   const geometry=photoShape?sourceCapGeometry(T,name):uvMap(T,cap.geometry.clone()),material=new T.MeshStandardMaterial({map:label.texture,color:0xffffff,metalness:0,roughness:.82});
   items.push({group,cap,ink,oldGeometry,oldMaterial,oldVisible,oldPosition,geometry,material,label});cap.geometry=geometry;cap.material=material;ink.visible=false;
   if(photoShape){const [x,z]=KEYPAD_SHAPE.caps[name].centerMm;group.position.x=x*.001;group.position.z=z*.001;}
  }
  // Keep original printed SEARCH/LOOP/TAIL source triangle geometry,
  // simply use readable non-specular cream ink rather than washed-out white.
  if(photoShape){ownMembrane=membranePrint(T,membrane);membrane.geometry=ownMembrane.geometry;membrane.material=ownMembrane.material;groupInk.visible=false;}
  else{ownInk=new T.MeshBasicMaterial({color:0xeae7d6,toneMapped:false});groupInk.material=ownInk;}
  ACTIVE.add(parent);
 }catch(e){dispose();throw e;}
 return {items,photoShape,manualIndicator:on=>{if(photoShape)items.find(a=>a.group.name==='Key_MANUAL')?.label.paint(!!on);},dispose};
}
