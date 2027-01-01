import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {pads,pairs,rises,alignments,fixture,targets} from './loop-ledger.mjs';
import {createGesture,pickFrontmost} from './gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
// Enlarged fictional coupon board, not an installed bonder workholder.
// Horizontal source geometry is uniform; the vertical diagram is 4× exaggerated.
export const scenePoint=([x,y,z])=>[x*.000075,.045+z*.0003,-y*.000075-.10];
export const deskViews=Object.freeze({overview:Object.freeze([Object.freeze([.91,.79,1.10]),Object.freeze([0,.10,0])]),cards:Object.freeze([Object.freeze([.015,1.35,.42]),Object.freeze([0,.06,0])])});
export function deskFov(view,aspect){
 if(!Object.hasOwn(deskViews,view)||!Number.isFinite(aspect)||aspect<=0)return null;
 const [p,t]=deskViews[view],cam=new T.PerspectiveCamera(42,aspect,.01,8);
 cam.position.set(...p);cam.lookAt(...t);cam.updateMatrixWorld();
 let tangent=0;
 for(const x of [-.62,.62])for(const y of [0,.25])for(const z of [-.53,.53]){
  const q=new T.Vector3(x,y,z).applyMatrix4(cam.matrixWorldInverse),depth=-q.z;
  if(depth<=0)return null;tangent=Math.max(tangent,Math.abs(q.x)/(depth*aspect),Math.abs(q.y)/depth);
 }
 return Math.max(42,T.MathUtils.radToDeg(2*Math.atan(tangent/.88)));
}
// One canvas texel density in both physical face axes. No baked 4:1
// texture can squash the different title, slot, card and move faces.
export function plaqueRasterSize(w,d){
 if(!Number.isFinite(w)||!Number.isFinite(d)||w<=0||d<=0||w>2||d>2)throw RangeError('Invalid fictional plaque face');
 return [Math.max(1,Math.round(w*2048)),Math.max(1,Math.round(d*2048))];
}
export function plaqueRegions(w,h,count){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<24||h<24||![1,2].includes(count))throw RangeError('Invalid fictional plaque raster');
 const px=Math.max(4,Math.round(w*.055)),py=Math.max(4,Math.round(h*.085));
 const width=w-2*px,height=h-2*py;
 if(count===1)return [{x:px,y:py,width,height}];
 const gap=Math.max(3,Math.round(h*.04)),primary=Math.floor((height-gap)*.57);
 return [{x:px,y:py,width,height:primary},{x:px,y:py+primary+gap,width,height:height-gap-primary}];
}
// Measure the actual loaded native font (and repaint after its load).
// Center the *ink*, not the advance box, and never use fillText(maxWidth)
// or independent X/Y scaling. The bounded descending integer search
// proves no larger whole-pixel canonical font fits that exact line.
export function fitPlaqueLine(g,text,region){
 if(typeof text!=='string'||!text||!Object.values(region).every(Number.isFinite)||region.width<=0||region.height<=0)throw TypeError('Invalid fictional plaque line');
 g.textAlign='left';g.textBaseline='alphabetic';
 for(let size=Math.ceil(region.height*2);size>=1;size--){
  g.font='bold '+size+'px Twentieth Century, Arial, sans-serif';const m=g.measureText(text);
  const L=m.actualBoundingBoxLeft,R=m.actualBoundingBoxRight,A=m.actualBoundingBoxAscent,D=m.actualBoundingBoxDescent;
  if(![L,R,A,D].every(Number.isFinite)||L+R<=0||A+D<=0)throw Error('Native plaque ink metrics unavailable');
  if(L+R>region.width||A+D>region.height)continue;
  return {fontSize:size,x:region.x+(region.width+L-R)/2,y:region.y+(region.height+A-D)/2,inkWidth:L+R,inkHeight:A+D};
 }
 throw Error('No fitting fictional plaque text');
}
export function createRig(canvas,action,enabled,canDraw){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.01,8),r=new T.WebGLRenderer({canvas,antialias:true});
 const removeInputGuard=guardCanvasPointers(canvas);
 const controls=new OrbitControls(cam,canvas);controls.minDistance=.38;controls.maxDistance=3.0;controls.enablePan=true;
 const ray=new T.Raycaster(),owners=new Map(),meshes=[],textures=[],labelPainters=[];
 let disposed=false,view='overview',framedView=null,currentRevision=-1,lastFrame=null,configured=null;
 const nativeLost=()=>r.getContext().isContextLost();
 const mat=(color,roughness=.64,metalness=.05)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const palette={base:mat('#373631',.69,.18),panel:mat('#ded0b5'),grid:mat('#968b77'),key:mat('#9c8060'),active:mat('#d6ad6a'),A:mat('#a97a39'),B:mat('#647c83'),Both:mat('#a05d39'),Neither:mat('#9e9a91'),selected:mat('#f4e6be'),ink:mat('#4c473e')};
 function own(mesh,name){if(name&&Object.hasOwn(targets,name))owners.set(mesh,targets[name]);return mesh}
 function box(name,w,h,d,x,y,z,material,target=null){const m=new T.Mesh(new T.BoxGeometry(w,h,d),material);m.name=name;m.position.set(x,y,z);scene.add(m);meshes.push(m);own(m,target);return m}
 function plaque(name,word,x,y,z,w,d,target=null){
  const lines=Array.isArray(word)?word:[word],c=document.createElement('canvas');[c.width,c.height]=plaqueRasterSize(w,d);const g=c.getContext('2d');
  const paint=()=>{const W=c.width,H=c.height,edge=Math.max(1,Math.round(H*.022)),inset=Math.max(2,Math.round(H*.025));
   g.fillStyle='#eee3ce';g.fillRect(0,0,W,H);g.strokeStyle='#48423a';g.lineWidth=edge;g.strokeRect(inset,inset,W-2*inset,H-2*inset);
   g.fillStyle='#282620';const regions=plaqueRegions(W,H,lines.length);
   for(const [i,text] of lines.entries()){const fit=fitPlaqueLine(g,text,regions[i]);g.fillText(text,fit.x,fit.y)}
  };
  paint();const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;textures.push(tx);labelPainters.push(()=>{paint();tx.needsUpdate=true});
  const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:tx,toneMapped:false,side:T.DoubleSide}));m.name=name;m.rotation.x=-Math.PI/2;m.position.set(x,y,z);scene.add(m);meshes.push(m);own(m,target);return m;
 }
 box('Fictional loop review base',1.24,.035,1.06,0,.018,0,palette.base);
 // Passive title only in spare rear strip, outside coupon surface.
 plaque('Board identity','FICTIONAL LOOP REVIEW / Z ×4',0,.039,-.500,1.10,.054);
 box('Detached coupon surface',.96,.012,.74,0,.039,-.10,palette.panel);
 const [fx,fy,fz]=scenePoint(fixture.min),[gx,gy,gz]=scenePoint(fixture.max);
 const obstacle=box('FRAME_TAB nominal fixture',gx-fx,gy-fy,fz-gz,(fx+gx)/2,(fy+gy)/2,(fz+gz)/2,palette.grid);
 plaque('Fixture label','FRAME TAB',.42,.05,-.285,.18,.044);
 // Exact underlying polyline uses 65 analytical sample points. Rod diameter is
 // intentionally schematic so the two curves remain inspectable at narrow screens.
 const wireMeshes=new Map(),padMeshes=new Map(),keys=new Map();
 for(const id of pairs){
  const target='Wire_'+id,list=[];
  for(let i=0;i<64;i++){
   const m=new T.Mesh(new T.CylinderGeometry(.0033,.0033,1,8),palette.A);m.name=id+' plan segment '+i;scene.add(m);meshes.push(m);own(m,target);list.push(m)
  }
  wireMeshes.set(id,list);
 }
 for(const pad of pads){
  const target='Wire_'+pairs[Math.floor(pads.indexOf(pad)/2)];
  const mesh=box('Coupon pad '+pad.id,.035,.012,.035,0,.051,0,palette.key,target);
  const plate=plaque('Coupon pad label '+pad.id,pad.id,0,.057,0,.051,.034,target);padMeshes.set(pad.id,{mesh,plate});
 }
 function key(name,label,x,z,w=.19,d=.060){
  const mesh=box(name,w,.026,d,x,.050,z,palette.key,name);
  plaque('Control '+name,label,x,.064,z,w-.008,d-.006,name);keys.set(name,mesh);
 }
 for(const [i,id]of pairs.entries())key('Wire_'+id,id,-.48+i*.18,.277,.16);
 for(const [i,h]of rises.entries())key('Rise_'+h,String(h),-.45+i*.30,.463,.24);
 for(const [i,id]of alignments.entries())key('Align_'+id,['ORIGIN','SHIFT','QUARTER'][i],-.34+i*.34,.377,.29);
 key('Seat_coupon','SEAT / REMOVE',-.03,.277,.28,.070);
 key('Confirm_alignment','CONFIRM',.33,.277,.26,.070);
 const up=new T.Vector3(0,1,0),aV=new T.Vector3(),bV=new T.Vector3(),vV=new T.Vector3();
 scene.add(new T.HemisphereLight('#fff3db','#625949',2.0));
 for(const [pos,color,intensity]of [[[.5,1.2,.7],'#fff2d6',2],[[-.6,.8,-.9],'#d8e4e2',1.4]]){const l=new T.DirectionalLight(color,intensity);l.position.set(...pos);scene.add(l)}
 const views=deskViews;
 const clear=()=>r.setClearColor(document.documentElement.dataset.theme==='dark'?'#302f2d':'#e8dfce');
 function ready(){return !disposed&&canDraw()&&!nativeLost()}
 function clearFrame(){lastFrame=null;g.clear()}
 function viewport(){
  if(!ready()){clearFrame();return null}
  const b=canvas.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,1.6);
  const v={x:b.x,y:b.y,width:b.width,height:b.height,ratio,w:Math.floor(b.width*ratio),h:Math.floor(b.height*ratio)};
  if(!Object.values(v).every(Number.isFinite)||v.width<=0||v.height<=0||v.ratio<=0||v.w<=0||v.h<=0){clearFrame();return null}return v;
 }
 const sameFrame=(a,b)=>!!a&&!!b&&Object.keys(a).every(k=>a[k]===b[k]);
 const sizeOK=v=>!!configured&&configured.width===v.width&&configured.height===v.height&&configured.ratio===v.ratio;
 const backingOK=v=>sizeOK(v)&&canvas.width===v.w&&canvas.height===v.h&&r.getPixelRatio()===v.ratio&&cam.aspect===v.width/v.height&&framedView===view;
 function render(){
  const v=viewport();if(!v)return false;
  if(!sameFrame(lastFrame,v)||!backingOK(v))clearFrame();
  if(r.getPixelRatio()!==v.ratio)r.setPixelRatio(v.ratio);
  if(!sizeOK(v)||canvas.width!==v.w||canvas.height!==v.h){r.setSize(v.width,v.height,false);configured=v}
  if(cam.aspect!==v.width/v.height||framedView!==view){cam.aspect=v.width/v.height;cam.fov=deskFov(view,cam.aspect);cam.updateProjectionMatrix();framedView=view}
  if(!sameFrame(v,viewport())||!backingOK(v)){clearFrame();return false}
  clear();if(!sameFrame(v,viewport())||!backingOK(v)){clearFrame();return false}
  r.render(scene,cam);if(!sameFrame(v,viewport())||!backingOK(v)){clearFrame();return false}
  lastFrame=v;return true;
 }
 function currentFrame(){const v=viewport();if(!v)return null;if(!sameFrame(lastFrame,v)||!backingOK(v)){if(!render())return null;const q=viewport();if(sameFrame(lastFrame,q)&&backingOK(q))return q;clearFrame();return null}return v}
 function setView(k){if(!ready()||!Object.hasOwn(views,k))return;view=k;cameraInput.retire();const [p,t]=views[k];cam.position.set(...p);controls.target.set(...t);controls.update();render()}
 function witness(){const b=currentFrame();if(!b)return null;cam.updateMatrixWorld();return {box:{x:b.x,y:b.y,width:b.width,height:b.height},camera:cam.matrixWorld.elements.slice(),projection:cam.projectionMatrix.elements.slice(),backing:[canvas.width,canvas.height],zoom:cam.zoom,view,revision:currentRevision}}
 const g=createGesture(canvas,witness,(e,w)=>{
  const b=w.box;ray.setFromCamera({x:2*(e.clientX-b.x)/b.width-1,y:1-2*(e.clientY-b.y)/b.height},cam);
  const a=pickFrontmost(ray.intersectObjects(meshes.filter(m=>m.visible),false),owners);if(a)action(...a);
 },()=>enabled()&&!!currentFrame());
 const cameraInput=bindNativeOrbitPointers(controls,canvas,g.clear,()=>ready()&&!!viewport());
 g.install();controls.addEventListener('change',render);
 const ro=new ResizeObserver(()=>{cameraInput.retire();render()});ro.observe(canvas);
 const mo=new MutationObserver(render);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 function update(s,result){
  if(!ready()){clearFrame();return}
  if(currentRevision!==s.revision){g.clear();currentRevision=s.revision}
  for(const p of result.pads){
   const [x,y,z]=scenePoint(p.position),{mesh,plate}=padMeshes.get(p.id);
   mesh.position.set(x,y+.006,z);plate.position.set(x,y+.013,z);mesh.visible=plate.visible=s.seated;
  }
  for(const w of result.wires){
   const list=wireMeshes.get(w.id),sel=w.id===s.selected;
   for(let i=0;i<list.length;i++){
    const m=list[i],A=scenePoint(w.path[i]),B=scenePoint(w.path[i+1]);
    aV.set(...A);bV.set(...B);vV.subVectors(bV,aV);m.position.copy(aV).addScaledVector(vV,.5);
    m.quaternion.setFromUnitVectors(up,vV.clone().normalize());m.scale.y=vV.length();
    m.visible=s.seated;m.material=w.overlap?(sel?palette.Both:palette.B):sel?palette.active:palette.A;
   }
  }
  for(const [name,m]of keys){const active=name==='Wire_'+s.selected||name==='Rise_'+s.rise||name==='Align_'+s.alignment||name==='Seat_coupon'&&s.seated||name==='Confirm_alignment'&&s.applied;m.material=active?palette.active:palette.key}
  render();
 }
 function dispose(){if(disposed)return;disposed=true;g.dispose();ro.disconnect();mo.disconnect();controls.removeEventListener('change',render);try{cameraInput.dispose()}finally{removeInputGuard()}for(const m of meshes)m.geometry.dispose();for(const x of textures)x.dispose();const ms=new Set([...Object.values(palette),...meshes.map(m=>m.material)]);for(const x of ms)x.dispose();r.dispose()}
 // Camera initialization occurs even before authority; only the first safe
 // publish draws the fully populated fictional coupon board.
 const [pp,tt]=views.overview;cam.position.set(...pp);controls.target.set(...tt);controls.update();
 // r182 restores a fresh WebGLState whose native viewport initially equals
 // the floored drawing buffer, even if the unchanged CSS extent is fractional.
 // The admitted post-vendor restoration task invalidates sizing explicitly;
 // the next safe render must reapply the same rounded source viewport.
 // Font completion redraws only source-owned texture text; the same native frame guard still applies.
 document.fonts?.load('bold 42px "Twentieth Century"').then(()=>{if(disposed)return;for(const paint of labelPainters)paint();render()}).catch(()=>{});
 function invalidateGraphics(){configured=null;clearFrame()}
 return {update,setView,nativeLost,invalidateGraphics,clearPointer:()=>cameraInput.retire(),dispose};
}
