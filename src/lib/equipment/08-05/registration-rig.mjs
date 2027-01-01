import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {ports,offsets,angles,targets} from './registration-ledger.mjs';
import {createGesture,pickFrontmost} from './gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
// Enlarged fictional source/receiver transverse marker arrays. The units
// are arbitrary educational coordinates, no equipment scale is implied.
export const unit=.025,centerZ=-.16,sourceY=.076,targetY=.205;
export function scenePoint(pt,receiver=false){if(!Array.isArray(pt)||Object.getPrototypeOf(pt)!==Array.prototype||Object.keys(pt).join('|')!=='0|1'||pt.length!==2||!pt.every(Number.isFinite))throw TypeError('Invalid fictional point.');return [pt[0]*unit,receiver?targetY:sourceY,centerZ-pt[1]*unit]}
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
 const palette={source:mat('#9c8060'),target:mat('#647c83'),near:mat('#d6ad6a'),link:mat('#9f9586'),base:mat('#373631',.69,.18),panel:mat('#ded0b5'),grid:mat('#968b77'),key:mat('#9c8060'),active:mat('#d6ad6a'),A:mat('#a97a39'),B:mat('#647c83'),Both:mat('#a05d39'),Neither:mat('#9e9a91'),selected:mat('#f4e6be'),ink:mat('#4c473e')};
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
 box('Fictional transverse registration base',1.24,.035,1.10,0,.018,-.03,palette.base);
 // Detached, inert teaching planes, separated vertically for visibility.
 plaque('Board identity','FICTIONAL REGISTRATION / TWO PLANES',0,.037,-.535,1.10,.068);
 plaque('Legend source','SOURCE',-.51,.044,-.16,.18,.054);
 plaque('Legend target','RECEIVER',.51,.044,-.16,.18,.054);
 box('Detached source surface',.82,.014,.36,0,.051,-.16,palette.panel);
 const sourceMarkers=new Map(),receiverMarkers=new Map(),keyMeshes=new Map();
 const up=new T.Vector3(0,1,0),aV=new T.Vector3(),bV=new T.Vector3(),vV=new T.Vector3();
 function ring(name,material,action=null){const m=new T.Mesh(new T.TorusGeometry(.023,.004,12,36),material);m.name=name;m.rotation.x=-Math.PI/2;scene.add(m);meshes.push(m);own(m,action);return m}
 function marker(id,target){
  const name=(target?'Receiver port ':'Source port ')+id,token=target?null:name;
  const body=new T.Mesh(new T.CylinderGeometry(.018,.018,.008,32),target?palette.target:palette.source);body.name=name;scene.add(body);meshes.push(body);own(body,token);
  const r=ring((target?'Receiver ring ':'Source ring ')+id,target?palette.target:palette.source,token);
  const text=plaque((target?'Receiver plaque ':'Source plaque ')+id,(target?'R ':'S ')+id,0,0,0,.102,.054,token);
  return {body,ring:r,text}
 }
 for(const id of ports){sourceMarkers.set(id,marker(id,false));receiverMarkers.set(id,marker(id,true))}
 // Open receiver-frame outline is rigid in the mathematical receiver plane.
 const frameDefs=[{xy:[0,2.2],w:.50,d:.012},{xy:[0,-2.2],w:.50,d:.012},{xy:[-9.75,0],w:.012,d:.11},{xy:[9.75,0],w:.012,d:.11}];
 const rails=frameDefs.map((f,i)=>box('Receiver frame rail '+i,f.w,.012,f.d,0,targetY-.01,0,palette.target));
 // Straight connectors represent displayed geometric differences only,
 // not beams, field strength, laser paths or predicted optical power.
 const links=ports.map(id=>{const m=new T.Mesh(new T.CylinderGeometry(.0032,.0032,1,10),palette.link);m.name='Selected geometric difference '+id;scene.add(m);meshes.push(m);return m});
 function key(name,label,x,z){
  const m=box(name,.184,.022,.074,x,.047,z,palette.key,name);
  const t=plaque('Control '+name,label,x,.060,z,.174,.064,name);keyMeshes.set(name,{m,t})
 }
 const rows=[['x-minus','X -'],['x-plus','X +'],['y-minus','Y -'],['y-plus','Y +'],['reset','RESET'],['angle-minus','TURN -'],['angle-plus','TURN +']];
 for(let i=0;i<rows.length;i++){const [id,label]=rows[i];key('Key '+id,label,-.44+(i%5)*.22,i<5?.43:.31)}
 for(let i=0;i<ports.length;i++){
  const name='Select '+ports[i];const m=box(name,.184,.022,.074,-.44+(i+2)*.22,.047,.31,palette.key,'Source port '+ports[i]);
  plaque('Control '+name,ports[i],-.44+(i+2)*.22,.060,.31,.174,.064,'Source port '+ports[i]);keyMeshes.set(name,{m})
 }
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
  const place=(q,r,target)=>{
   const p=scenePoint(q.xy,target),[x,y,z]=p;
   r.body.position.set(x,y,z);r.ring.position.set(x,y+.006,z);
   // Offset labels from the ring, never hide the marker. Each receiver
   // label translates with its port but stays readable in the viewer.
   r.text.position.set(x,y+.010,z+(target?-.060:.060));
   const selected=!target&&q.id===s.selected;r.body.material=r.ring.material=selected?palette.near:target?palette.target:palette.source;
  };
  for(const q of result.source)place(q,sourceMarkers.get(q.id),false);
  for(const q of result.target)place(q,receiverMarkers.get(q.id),true);
  const ang=s.angle*Math.PI/180,c=Math.cos(ang),sn=Math.sin(ang);
  for(const [i,f]of frameDefs.entries()){
   const p=[s.x+c*f.xy[0]-sn*f.xy[1],s.y+sn*f.xy[0]+c*f.xy[1]],q=scenePoint(p,true);
   rails[i].position.set(q[0],targetY-.015,q[2]);rails[i].rotation.y=ang
  }
  const p=result.source.find(q=>q.id===s.selected);
  for(const [i,q]of result.target.entries()){
   const m=links[i];aV.set(...scenePoint(p.xy,false));bV.set(...scenePoint(q.xy,true));vV.subVectors(bV,aV);
   m.position.copy(aV).addScaledVector(vV,.5);m.quaternion.setFromUnitVectors(up,vV.clone().normalize());m.scale.y=vV.length();
   m.material=result.selected.nearest.includes(q.id)?palette.near:palette.link
  }
  for(const [name,q]of keyMeshes){
   const step=name.match(/^Key (x|y|angle)-(minus|plus)$/);
   const values=step?.[1]==='angle'?angles:offsets;
   const limited=step&&s[step[1]]===values[step[2]==='plus'?values.length-1:0];
   q.m.material=name==='Select '+s.selected?palette.near:limited?palette.grid:palette.key;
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
