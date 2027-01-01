import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {modes,offsets,steps,targets} from './tension-ledger.mjs';
import {createGesture,pickFrontmost} from './gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
// Enlarged, detached schematic plane laid flat on a teaching desk.
// The source coordinate axes and world scene scale are deliberately distinct;
// the in-plane pull and lateral directions are not real machine travel.
export const unit=.065,originZ=.06,surfaceY=.078;
export function scenePoint(pt){if(!Array.isArray(pt)||Object.getPrototypeOf(pt)!==Array.prototype||Object.keys(pt).join('|')!=='0|1'||pt.length!==2||!pt.every(Number.isFinite))throw TypeError('Invalid fictional point.');return [pt[0]*unit,surfaceY,originZ-pt[1]*unit]}
export const deskViews=Object.freeze({overview:Object.freeze([Object.freeze([.85,.92,1.16]),Object.freeze([0,.10,-.02])]),cards:Object.freeze([Object.freeze([.015,1.53,.47]),Object.freeze([0,.10,-.02])])});
export function deskFov(view,aspect){
 if(!Object.hasOwn(deskViews,view)||!Number.isFinite(aspect)||aspect<=0)return null;
 const [p,t]=deskViews[view],cam=new T.PerspectiveCamera(42,aspect,.01,8);cam.position.set(...p);cam.lookAt(...t);cam.updateMatrixWorld();
 let tangent=0;for(const x of [-.62,.62])for(const y of [0,.24])for(const z of [-.58,.52]){
  const q=new T.Vector3(x,y,z).applyMatrix4(cam.matrixWorldInverse),depth=-q.z;
  if(depth<=0)return null;tangent=Math.max(tangent,Math.abs(q.x)/(depth*aspect),Math.abs(q.y)/depth)
 }
 return Math.max(42,T.MathUtils.radToDeg(2*Math.atan(tangent/.88)))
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
 const palette={base:mat('#373631',.69,.18),panel:mat('#ded0b5'),grid:mat('#968b77'),key:mat('#9c8060'),active:mat('#d6ad6a'),anchor:mat('#9c8060'),node:mat('#647c83'),taut:mat('#a97a39'),slack:mat('#92938d'),reference:mat('#647c83'),axis:mat('#4c473e')};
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
 box('Fictional two-leg tension base',1.24,.035,1.10,0,.018,-.03,palette.base);
 plaque('Board identity','FICTIONAL TWO-LEG NETWORK',0,.037,-.535,1.10,.068);
 box('Detached dimensionless coupon plane',.90,.014,.63,0,.051,-.135,palette.panel);
 plaque('Reference legend','REFERENCE RING',-.25,.060,-.400,.29,.054);
 plaque('Leg legend','ACTIVE / SLACK LEGS',.25,.060,-.400,.29,.054);
 plaque('Pull axis legend','PULL',-.535,.044,-.16,.15,.054);
 plaque('Lateral axis legend','LATERAL',.535,.044,-.16,.15,.054);
 const up=new T.Vector3(0,1,0),aV=new T.Vector3(),bV=new T.Vector3(),vV=new T.Vector3(),keyMeshes=new Map();
 function cylinder(name,radius,material){const m=new T.Mesh(new T.CylinderGeometry(radius,radius,1,12),material);m.name=name;scene.add(m);meshes.push(m);return m}
 function disc(name,radius,height,x,y,z,material){const m=new T.Mesh(new T.CylinderGeometry(radius,radius,height,32),material);m.name=name;m.position.set(x,y,z);scene.add(m);meshes.push(m);return m}
 function ring(name,radius,tube,material){const m=new T.Mesh(new T.TorusGeometry(radius,tube,12,40),material);m.name=name;m.rotation.x=-Math.PI/2;scene.add(m);meshes.push(m);return m}
 const anchors=[[-4,0],[4,0]],labels=['A','B'];
 anchors.forEach((p,i)=>{const [x,y,z]=scenePoint(p);disc('Fixed anchor '+labels[i],.026,.018,x,y-.003,z,palette.anchor);plaque('Anchor plaque '+labels[i],'ANCHOR '+labels[i],x,.070,z+.079,.19,.052)});
 const node=disc('Moving fictional node',.023,.021,0,surfaceY,0,palette.node),nodeRing=ring('Current moving node ring',.028,.003,palette.node);
 const nodeText=plaque('Current node plaque','NODE',0,.093,0,.14,.055);
 const referenceRing=ring('Reference node ring',.041,.003,palette.reference);
 const legs=labels.map(id=>cylinder('Current leg '+id,.005,palette.taut));
 const ghost=labels.map(id=>Array.from({length:6},(_,i)=>cylinder('Reference dashed leg '+id+' '+i,.0025,palette.reference)));
 // Coordinate guide lines remain passive; no ray can trigger an action
 // from the fictional specimen or its reference geometry.
 box('Lateral coordinate guide',.70,.003,.006,0,.061,.171,palette.axis);
 box('Pull coordinate guide',.006,.003,.42,-.405,.061,-.08,palette.axis);
 function key(name,label,x,z,target=name){
  const m=box(name,.238,.022,.081,x,.047,z,palette.key,target);
  const t=plaque('Control '+name,label,x,.060,z,.228,.071,target);keyMeshes.set(name,{m,t})
 }
 const rows=[['Mode pull','PULL'],['Mode lateral','LATERAL'],['Key step-minus','STEP -'],['Key step-plus','STEP +'],['Offset -2','LEFT'],['Offset 0','CENTER'],['Offset 2','RIGHT'],['Key reset','RESET']];
 for(let i=0;i<rows.length;i++)key(rows[i][0],rows[i][1],-.42+(i%4)*.28,i<4?.43:.30);
 scene.add(new T.HemisphereLight('#fff3db','#625949',2.0));
 for(const [pos,color,intensity]of [[[.5,1.2,.7],'#fff2d6',2],[[-.6,.8,-.9],'#d8e4e2',1.4]]){const l=new T.DirectionalLight(color,intensity);l.position.set(...pos);scene.add(l)}
 const views=deskViews;
 const clear=()=>r.setClearColor(document.documentElement.dataset.theme==='dark'?'#302f2d':'#e8dfce');
 function ready(){return !disposed&&canvas.isConnected&&canvas.ownerDocument===document&&document.defaultView===window&&canDraw()&&!nativeLost()}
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
  const point=p=>scenePoint(p);
  function segment(m,a,b,height=0){aV.set(...a);bV.set(...b);aV.y+=height;bV.y+=height;vV.subVectors(bV,aV);const length=vV.length();m.position.copy(aV).addScaledVector(vV,.5);m.quaternion.setFromUnitVectors(up,vV.clone().normalize());m.scale.y=length}
  const p=point(result.node),ref=point(result.reference);
  node.position.set(...p);nodeRing.position.set(p[0],p[1]+.013,p[2]);nodeText.position.set(p[0]+(s.mode==='lateral'||p[0]>=0?.118:-.118),.093,p[2]-.015);
  referenceRing.position.set(ref[0],ref[1]-.013,ref[2]);
  for(const [i,leg]of result.legs.entries()){
   const a=point(leg.anchor);segment(legs[i],a,p);legs[i].material=leg.extension===0?palette.slack:palette.taut;
   for(let k=0;k<6;k++){const lerp=t=>a.map((v,j)=>v+(ref[j]-v)*t);segment(ghost[i][k],lerp(k/6),lerp((k+.56)/6),-.012)}
  }
  for(const [name,q]of keyMeshes){
   const limited=name==='Key step-minus'&&s.step===steps[0]||name==='Key step-plus'&&s.step===steps.at(-1),selected=name==='Mode '+s.mode||name==='Offset '+s.offset;
   q.m.material=selected?palette.active:limited?palette.grid:palette.key;
  }
  scene.updateMatrixWorld(true);render()
 }
 function dispose(){if(disposed)return;disposed=true;g.dispose();ro.disconnect();mo.disconnect();controls.removeEventListener('change',render);try{cameraInput.dispose()}finally{removeInputGuard()}for(const m of meshes)m.geometry.dispose();for(const x of textures)x.dispose();const ms=new Set([...Object.values(palette),...meshes.map(m=>m.material)]);for(const x of ms)x.dispose();r.dispose()}
 // Camera initialization occurs even before authority; only the first safe
 // publish draws the fully populated fictional registration board.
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
